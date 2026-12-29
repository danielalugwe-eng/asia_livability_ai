"""Cities and airports. A list of places only: no free source of current flight routes is reliable."""

from __future__ import annotations

import csv
import io
import math
from collections import defaultdict
from datetime import date
from pathlib import Path

from livability.sources import SourceError, check_rows, fetch

AIRPORTS = "https://davidmegginson.github.io/ourairports-data/airports.csv"
CITIES = "https://download.geonames.org/export/dump/cities15000.zip"
BIG_CITY, AT_LEAST = 100_000, 10  # people; cities listed for a country with few big ones
AIRPORT_TYPES = {"large_airport", "medium_airport", "small_airport"}
# Districts of a city, abandoned places and settlements in occupied land are not listed.
CITY_TYPES = {"PPL", "PPLC", "PPLG", "PPLA", "PPLA2", "PPLA3", "PPLA4", "PPLA5"}
# fmt: off
ALPHA2 = {
    "CHN": "CN", "JPN": "JP", "KOR": "KR", "MNG": "MN", "PRK": "KP", "BRN": "BN", "IDN": "ID",
    "KHM": "KH", "LAO": "LA", "MMR": "MM", "MYS": "MY", "PHL": "PH", "SGP": "SG", "THA": "TH",
    "TLS": "TL", "VNM": "VN", "AFG": "AF", "BGD": "BD", "BTN": "BT", "IND": "IN", "LKA": "LK",
    "MDV": "MV", "NPL": "NP", "PAK": "PK", "KAZ": "KZ", "KGZ": "KG", "TJK": "TJ", "TKM": "TM",
    "UZB": "UZ", "ARE": "AE", "ARM": "AM", "AZE": "AZ", "BHR": "BH", "GEO": "GE", "IRN": "IR",
    "IRQ": "IQ", "ISR": "IL", "JOR": "JO", "KWT": "KW", "LBN": "LB", "OMN": "OM", "PSE": "PS",
    "QAT": "QA", "SAU": "SA", "SYR": "SY", "TUR": "TR", "YEM": "YE",
}
# fmt: on
ALPHA3 = {two: three for three, two in ALPHA2.items()}


def position(name: str, lat: str, lon: str) -> list[float]:
    try:
        spot = [round(float(lat), 3), round(float(lon), 3)]
    except ValueError as exc:
        raise SourceError(f"{name}: no position") from exc
    if not all(map(math.isfinite, spot)) or abs(spot[0]) > 90 or abs(spot[1]) > 180:
        raise SourceError(f"{name}: impossible position {spot}")
    return spot


def parse_airports(text: str) -> tuple[dict[str, list], list[list]]:
    """Ours: every airport marked as having scheduled flights. Elsewhere: only the large ones."""
    ours, elsewhere, seen = defaultdict(list), [], set()
    for row in csv.DictReader(io.StringIO(text)):
        code = row["iata_code"]
        if row["scheduled_service"] != "yes" or row["type"] not in AIRPORT_TYPES or not code:
            continue
        iso3 = ALPHA3.get(row["iso_country"])
        if not iso3 and row["type"] != "large_airport":
            continue
        if code in seen:
            raise SourceError(f"airport {code} appears twice")
        seen.add(code)
        spot = position(code, row["latitude_deg"], row["longitude_deg"])
        airport = [code, row["name"].strip(), row["municipality"].strip(), *spot]
        if iso3:
            ours[iso3].append(airport)
        else:
            elsewhere.append([*airport, row["iso_country"]])
    return {iso3: sorted(ours[iso3]) for iso3 in ALPHA2 if iso3 in ours}, sorted(elsewhere)


def parse_cities(text: str) -> dict[str, list]:
    found = defaultdict(list)
    for line in text.splitlines():
        row = line.split("\t")
        if len(row) != 19:
            raise SourceError(f"cities: a row with {len(row)} columns")
        iso3 = ALPHA3.get(row[8])
        if iso3 and row[7] in CITY_TYPES:
            found[iso3].append((int(row[14]), row[2], row[7], position(row[2], row[4], row[5])))
    chosen = {}
    for iso3 in ALPHA2:
        rows = sorted(found.get(iso3, []), key=lambda r: (-r[0], r[1]))
        if rows:
            chosen[iso3] = [
                [name, *spot, people]
                for place, (people, name, kind, spot) in enumerate(rows)
                if people >= BIG_CITY or kind == "PPLC" or place < AT_LEAST
            ]
    return chosen


def check_countries(data: dict, old: dict) -> None:
    """The totals hide one country that vanished, so each country is compared too."""
    for kind in ("airports", "cities"):
        for iso3, rows in old[kind].items():
            now = len(data[kind].get(iso3, []))
            if now < len(rows) / 2:
                raise SourceError(f"{iso3}: {now} {kind}, but {len(rows)} before")


def collect(cache: Path, old: dict | None) -> dict:
    airports, elsewhere = fetch(AIRPORTS, cache / "airports.csv", parse_airports)
    cities = fetch(CITIES, cache / "cities.txt", parse_cities)
    if missing := set(ALPHA2) - set(cities):
        raise SourceError(f"no city for {sorted(missing)}")

    def count(data: dict) -> dict[str, int]:
        sizes = {kind: sum(map(len, data[kind].values())) for kind in ("airports", "cities")}
        return {**sizes, "elsewhere": len(data["elsewhere"])}

    data = {"checked": date.today().isoformat(), "cities": cities}
    data |= {"airports": airports, "elsewhere": elsewhere}
    before = count(old) if old else {}
    for name, size in count(data).items():
        check_rows(name, size, before)
    if old:
        check_countries(data, old)
    return data
