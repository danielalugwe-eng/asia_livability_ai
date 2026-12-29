"""Download the approved sources, cache them, and refuse broken or shrunken results."""

from __future__ import annotations

import csv
import http.client
import io
import json
import math
import re
import time
import urllib.request
import zipfile
from collections.abc import Callable
from datetime import date
from pathlib import Path

import pandas as pd

from livability.build import FIRST_YEAR, INDICATORS

USER_AGENT = "asia-livability-portfolio/0.1 (non-commercial data project)"
WORLD_BANK = "https://api.worldbank.org/v2/country/{codes}/indicator/{code}"
UNDP = (
    "https://hdr.undp.org/sites/default/files/2026_HDR/"
    "HDR26_Composite_indices_complete_time_series.csv"
)
UNDP_FIELDS = {"UNDP.HDI": "hdi", "UNDP.MYS": "mys", "UNDP.EYS": "eys", "UNDP.GNIPC": "gnipc"}
MAX_LOSS = 0.10
ATTEMPTS = 3
# Zero is a real answer for these. For any other indicator it means "missing".
ZERO_ALLOWED = {"IT.NET.USER.ZS", "EG.ELC.ACCS.ZS", "VC.IHR.PSRC.P5", "SL.UEM.TOTL.ZS"}
# Wide limits no country has ever passed. A value outside them is an error in the source.
POSSIBLE = {
    "SP.DYN.LE00.IN": (10, 100),
    "SP.DYN.IMRT.IN": (0, 400),
    "SH.XPD.CHEX.PC.CD": (0, 50_000),
    "SH.MED.BEDS.ZS": (0, 50),
    "SH_UHC_SCI": (0, 100),
    "NY.GDP.PCAP.PP.KD": (100, 500_000),
    "UNDP.GNIPC": (100, 500_000),
    "SL.UEM.TOTL.ZS": (0, 100),
    "UNDP.MYS": (0, 20),
    "UNDP.EYS": (0, 25),
    "SE.XPD.TOTL.GD.ZS": (0, 50),
    "EN.ATM.PM25.MC.M3": (0, 500),
    "EN.GHG.CO2.PC.CE.AR5": (0, 200),
    "EG.ELC.ACCS.ZS": (0, 100),
    "IT.NET.USER.ZS": (0, 100),
    "VC.IHR.PSRC.P5": (0, 500),
    "UNDP.HDI": (0, 1),
    "SP.POP.TOTL": (1_000, 3_000_000_000),
    "PA.NUS.GDP.PLI": (1, 500),
}
SOURCES = [
    {
        "name": "World Bank open data",
        "url": "https://datacatalog.worldbank.org/public-licenses",
        "licence": "CC BY 4.0 (default for World Bank datasets)",
    },
    {
        "name": "UNDP Human Development Report 2026 time series",
        "url": "https://hdr.undp.org/copyright-and-terms-use",
        "licence": "CC BY 3.0 IGO",
    },
    {
        "name": "currency-api exchange rates",
        "url": "https://github.com/fawazahmed0/exchange-api",
        "licence": "CC0 1.0",
    },
    {
        "name": "OurAirports: airports",
        "url": "https://ourairports.com/data/",
        "licence": "public domain; no guarantee of accuracy",
    },
    {
        "name": "GeoNames: cities",
        "url": "https://www.geonames.org/",
        "licence": "CC BY 4.0; shortened to large cities",
    },
    {
        "name": "Wikidata: capitals, languages and currencies",
        "url": "https://www.wikidata.org/wiki/Wikidata:Licensing",
        "licence": "CC0 1.0",
    },
    {
        "name": "Wikimedia Commons photos",
        "url": "https://commons.wikimedia.org/wiki/Commons:Licensing",
        "licence": "the author and licence stand beside each photo; photos were made smaller",
    },
]


class SourceError(RuntimeError):
    """A source failed, changed shape or lost rows. Nothing may be overwritten."""


MAX_BYTES = 100_000_000  # no source comes close; a larger file is a mistake or an attack


def check_rows(name: str, count: int, previous: dict[str, int]) -> None:
    if count == 0:
        raise SourceError(f"{name}: no rows returned")
    before = previous.get(name)
    if before and count < before * (1 - MAX_LOSS):
        raise SourceError(f"{name}: {count} rows, over 10% fewer than the last {before}")


def check_values(obs: pd.DataFrame, countries: list[str]) -> tuple[pd.DataFrame, list[dict]]:
    """Stop on impossible data. Set aside zeros that can only mean "missing"."""
    unknown = set(obs["iso3"]) - set(countries)
    if unknown:
        raise SourceError(f"unknown country codes in the data: {sorted(unknown)}")
    twice = obs[obs.duplicated(["iso3", "indicator", "year"])]
    if len(twice):
        raise SourceError(f"the same value appears twice: {twice.iloc[0].to_dict()}")
    strange = obs[~obs["value"].map(math.isfinite)]
    if len(strange):
        raise SourceError(f"not a number: {strange.iloc[0].to_dict()}")
    below = obs[obs["value"] < 0]
    if len(below):
        raise SourceError(f"value below zero: {below.iloc[0].to_dict()}")
    percent = obs["indicator"].map(lambda code: INDICATORS[code].unit == "% of population")
    over = obs[percent.astype(bool) & (obs["value"] > 100)]
    if len(over):
        raise SourceError(f"percentage over 100: {over.iloc[0].to_dict()}")
    zero = (obs["value"] == 0) & ~obs["indicator"].isin(ZERO_ALLOWED)
    rejected = [
        {"iso3": r.iso3, "indicator": r.indicator, "year": int(r.year), "value": float(r.value)}
        for r in obs[zero].itertuples()
    ]
    clean = obs[~zero]
    low = clean["indicator"].map(lambda code: POSSIBLE[code][0]).astype(float)
    high = clean["indicator"].map(lambda code: POSSIBLE[code][1]).astype(float)
    outside = clean[(clean["value"] < low) | (clean["value"] > high)]
    if len(outside):
        raise SourceError(f"impossible value: {outside.iloc[0].to_dict()}")
    return clean, rejected


def cache_files(cache: Path) -> list[Path]:
    """The downloads this module makes, and nothing else that may be in the folder."""
    names = [f"{code}.json" for code in INDICATORS if not code.startswith("UNDP.")]
    return [cache / name for name in [*names, "undp.csv"]]


def unpack(raw: bytes) -> bytes:
    """The one file inside a zip, or the bytes as they came."""
    if not raw.startswith(b"PK\x03\x04"):
        return raw
    try:
        with zipfile.ZipFile(io.BytesIO(raw)) as packed:
            first = packed.infolist()[0]
            if first.file_size > MAX_BYTES:
                raise SourceError(f"{first.filename}: too large when unpacked")
            return packed.read(first)
    except (zipfile.BadZipFile, IndexError) as exc:
        raise SourceError(f"broken zip file: {exc}") from exc


def download(url: str, target: Path) -> str:
    """Fetch once per day. Waits a second after each request."""
    if target.exists() and date.fromtimestamp(target.stat().st_mtime) == date.today():
        return target.read_text(encoding="utf-8")
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(1, ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                raw = response.read(MAX_BYTES + 1)
            break
        except (OSError, http.client.HTTPException) as exc:
            if attempt == ATTEMPTS:
                raise SourceError(f"{url}: {exc}") from exc
        finally:
            time.sleep(attempt)
    if len(raw) > MAX_BYTES:
        raise SourceError(f"{url}: too large")
    raw = unpack(raw)
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("cp1252")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text, encoding="utf-8")
    return text


def fetch(url: str, target: Path, parse: Callable):
    """Download and read a file. An unusable reply is not kept, so the next run asks again."""
    text = download(url, target)
    try:
        return parse(text)
    except (SourceError, ValueError):
        target.unlink(missing_ok=True)
        raise
    except (LookupError, TypeError, AttributeError) as exc:
        target.unlink(missing_ok=True)
        raise SourceError(f"{url}: unexpected reply shape ({exc!r})") from exc


def parse_world_bank(payload: list, code: str) -> list[tuple]:
    if len(payload) < 2 or not payload[1]:
        raise SourceError(f"{code}: the World Bank returned no data")
    if payload[0].get("pages", 1) != 1:
        raise SourceError(f"{code}: reply was split into pages")
    try:
        return [
            (row["countryiso3code"], code, int(row["date"]), float(row["value"]))
            for row in payload[1]
            if row["value"] is not None
        ]
    except (KeyError, TypeError, ValueError) as exc:
        raise SourceError(f"{code}: unexpected reply shape ({exc})") from exc


def parse_undp(text: str, countries: list[str]) -> dict[str, list[tuple]]:
    reader = csv.DictReader(io.StringIO(text))
    fields = reader.fieldnames or []
    years = {}
    for code, prefix in UNDP_FIELDS.items():
        pattern = re.compile(rf"{prefix}_(\d{{4}})")  # excludes rank and female/male columns
        years[code] = [(int(m[1]), m[0]) for name in fields if (m := pattern.fullmatch(name))]
        if "iso3" not in fields or not years[code]:
            raise SourceError(f"UNDP file has no '{prefix}_<year>' or 'iso3' column")
    out: dict[str, list[tuple]] = {code: [] for code in UNDP_FIELDS}
    for row in reader:
        if row["iso3"] not in countries:
            continue
        for code, columns in years.items():
            out[code] += [
                (row["iso3"], code, year, float(row[name]))
                for year, name in columns
                if year >= FIRST_YEAR and row[name] not in ("", "..", None)
            ]
    return out


def collect(countries: list[str], cache: Path) -> tuple[pd.DataFrame, dict[str, int]]:
    """Return raw observations and the row count of each indicator."""
    rows: list[tuple] = []
    counts: dict[str, int] = {}
    seen_file = cache / "rowcounts.json"
    previous = json.loads(seen_file.read_text()) if seen_file.exists() else {}
    codes = ";".join(countries)
    for code in INDICATORS:
        if code.startswith("UNDP."):
            continue
        url = WORLD_BANK.format(codes=codes, code=code)
        url += f"?format=json&per_page=20000&date={FIRST_YEAR}:{date.today().year}"

        def world_bank(text: str, code: str = code) -> list[tuple]:
            found = parse_world_bank(json.loads(text), code)
            check_rows(code, len(found), previous)
            return found

        found = fetch(url, cache / f"{code}.json", world_bank)
        counts[code] = len(found)
        rows += found

    def undp(text: str) -> dict[str, list[tuple]]:
        series = parse_undp(text, countries)
        for code, found in series.items():
            check_rows(code, len(found), previous)
        return series

    for code, found in fetch(UNDP, cache / "undp.csv", undp).items():
        counts[code] = len(found)
        rows += found
    return pd.DataFrame(rows, columns=["iso3", "indicator", "year", "value"]), counts
