"""Download the approved sources, cache them, and refuse broken or shrunken results."""

from __future__ import annotations

import csv
import io
import json
import re
import time
import urllib.request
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
UNDP_FIELDS = {"UNDP.HDI": "hdi", "UNDP.MYS": "mys", "UNDP.EYS": "eys"}
MAX_LOSS = 0.10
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
]


class SourceError(RuntimeError):
    """A source failed, changed shape or lost rows. Nothing may be overwritten."""


def check_rows(name: str, count: int, previous: dict[str, int]) -> None:
    if count == 0:
        raise SourceError(f"{name}: no rows returned")
    before = previous.get(name)
    if before and count < before * (1 - MAX_LOSS):
        raise SourceError(f"{name}: {count} rows, over 10% fewer than the last {before}")


def download(url: str, target: Path) -> str:
    """Fetch once per day. Waits a second after each request."""
    if target.exists() and date.fromtimestamp(target.stat().st_mtime) == date.today():
        return target.read_text(encoding="utf-8")
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            raw = response.read()
    except OSError as exc:
        raise SourceError(f"{url}: {exc}") from exc
    finally:
        time.sleep(1)
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("cp1252")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text, encoding="utf-8")
    return text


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
        reply = download(url, cache / f"{code}.json")
        found = parse_world_bank(json.loads(reply), code)
        check_rows(code, len(found), previous)
        counts[code] = len(found)
        rows += found
    for code, found in parse_undp(download(UNDP, cache / "undp.csv"), countries).items():
        check_rows(code, len(found), previous)
        counts[code] = len(found)
        rows += found
    return pd.DataFrame(rows, columns=["iso3", "indicator", "year", "value"]), counts
