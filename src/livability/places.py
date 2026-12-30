"""Cities, regions, islands and airports. A list of places only: no free source of current flight routes is reliable."""

from __future__ import annotations

import csv
import io
import json
import math
import re
import unicodedata
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

from livability.sources import SourceError, check_rows, fetch

AIRPORTS = "https://davidmegginson.github.io/ourairports-data/airports.csv"
CITIES = "https://download.geonames.org/export/dump/cities500.zip"
REGIONS = "https://download.geonames.org/export/dump/admin1CodesASCII.txt"
# Islands and small towns people ask for by name. Each position comes from the GeoNames record named.
KNOWN = Path(__file__).resolve().parents[2] / "config" / "known_places.json"
BIG_CITY, AT_LEAST = 100_000, 10  # people; cities listed for a country with few big ones
KINDS = ("airports", "areas", "cities")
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
# Letters that do not fall apart into a plain letter and an accent.
LETTERS = str.maketrans("ıəǝƏđĐÐðøŁłʻʼ‘’`–", "iaaAdDDdoLl" + 5 * "'" + "-")
KIND_OF_REGION = re.compile(
    r" (Province|Region|Governorate|District|Division|Municipality|Rayon|Oblisi|Aymag|Aimak"
    r"|State|Sahari|Prefecture)$",
    re.IGNORECASE,
)
NEEDS_ITS_KIND = re.compile(r"((North|South|East|West|Middle|Central)(ern)? ?)+", re.IGNORECASE)
OCCUPIED = {"Judea and Samaria Area"}  # the West Bank, also in the list under its own country
# fmt: off
RENAMED = {
    "Jeju-do": "Jeju", "Sejong-si": "Sejong", "P'yongan-bukto": "North Pyongan", "Baki": "Baku",
    "Soqatra": "Socotra", "Muhafazat Hadramaout": "Hadramaut", "Amanat Alasimah": "Sanaa City",
    "Baladiyat ad Dawhah": "Doha", "Baladiyat ar Rayyan": "Al Rayyan", "Central Aimak": "Tov",
    "Da Nang City": "Da Nang", "Can Tho City": "Can Tho", "East Aimak": "Dornod", "East Gobi Aymag": "Dornogovi", "Middle Govi": "Dundgovi",
}
# fmt: on
# Towns the list puts in a wrong spot. The city of Banjar stands on a mountain 120 km from itself.
MOVED = {"1650234": ("-7.3688", "108.5329")}
DISPUTED = {
    *("Jammu and Kashmir", "Ladakh", "Azad Kashmir", "Gilgit-Baltistan"),
    *("Abkhazia", "Jerusalem"),
}


def position(name: str, lat: str, lon: str) -> list[float]:
    try:
        spot = [round(float(lat), 3), round(float(lon), 3)]
    except ValueError as exc:
        raise SourceError(f"{name}: no position") from exc
    if not all(map(math.isfinite, spot)) or abs(spot[0]) > 90 or abs(spot[1]) > 180:
        raise SourceError(f"{name}: impossible position {spot}")
    return spot


def english(name: str) -> str:
    """Plain letters. The list's own version writes Kütahya as Kuetahya."""
    apart = unicodedata.normalize("NFKD", name.translate(LETTERS))
    return "".join(letter for letter in apart if not unicodedata.combining(letter)).strip()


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


def towns(text: str) -> dict[str, list]:
    """Per country, the largest first: people, name, kind, region and position."""
    found = defaultdict(list)
    for line in text.splitlines():
        row = line.split("\t")
        if len(row) != 19:
            raise SourceError(f"cities: a row with {len(row)} columns")
        iso3 = ALPHA3.get(row[8])
        if iso3 and row[7] in CITY_TYPES:
            spot = position(row[2], *MOVED.get(row[0], (row[4], row[5])))
            found[iso3].append((int(row[14]), english(row[1]), row[7], row[10], spot))
    return {iso3: sorted(rows, key=lambda r: (-r[0], r[1])) for iso3, rows in found.items()}


def parse_cities(text: str) -> dict[str, list]:
    found = towns(text)
    return {
        iso3: [
            [name, *spot, people, region]
            for place, (people, name, kind, region, spot) in enumerate(found[iso3])
            if people >= BIG_CITY or kind == "PPLC" or place < AT_LEAST
        ]
        for iso3 in ALPHA2
        if iso3 in found
    }


def centres(text: str) -> dict[str, dict[str, list[float]]]:
    """Where a region stands on the map: at its largest town."""
    return {
        iso3: {region: spot for *_, region, spot in reversed(rows)}
        for iso3, rows in towns(text).items()
    }


def parse_regions(text: str) -> dict[str, dict[str, str]]:
    found = defaultdict(dict)
    for line in text.splitlines():
        code, name, *_ = line.split("\t")
        iso3 = ALPHA3.get(code[:2])
        name = english(re.sub(r" \(.*\)$", "", name)).replace("Atholhu", "Atoll")
        if iso3 and name not in OCCUPIED:
            found[iso3][code[3:]] = RENAMED.get(name, name)
    for names in found.values():
        short = {code: KIND_OF_REGION.sub("", name) for code, name in names.items()}
        used = Counter(short.values())  # Tashkent is a city and also the region around it
        for code, name in short.items():
            if used[name] == 1 and not NEEDS_ITS_KIND.fullmatch(name):
                names[code] = name
    return dict(found)


def areas(regions: dict, centre: dict, known: dict) -> tuple[dict, dict]:
    """Rows of name, kind, position, the region it lies in, and other names. Regions come first."""
    rows, where = {}, {}
    for iso3 in ALPHA2:
        spots = centre.get(iso3, {})
        mine = sorted((name, code) for code, name in regions.get(iso3, {}).items() if code in spots)
        if not mine and iso3 not in known:
            continue
        where[iso3] = {code: place for place, (_, code) in enumerate(mine)}
        rows[iso3] = [
            [name, "disputed" if name in DISPUTED else "region", *spots[code], None, []]
            for name, code in mine
        ]
        by_name = {row[0]: row for row in rows[iso3]}
        for name, kind, lat, lon, code, other, *_ in sorted(
            known.get(iso3, []), key=lambda r: r[0]
        ):
            if name in by_name and kind == "island":  # Bali is an island and a region
                by_name[name][1], by_name[name][5] = kind, other
            elif name in by_name:  # the region has the name already, so only its other names help
                by_name[name][5] = other
            else:
                rows[iso3].append([name, kind, lat, lon, where[iso3].get(code), other])
    return rows, where


def check_countries(data: dict, old: dict) -> None:
    """The totals hide one country that vanished, so each country is compared too."""
    for kind in KINDS:
        for iso3, rows in old.get(kind, {}).items():
            now = len(data[kind].get(iso3, []))
            if now < len(rows) / 2:
                raise SourceError(f"{iso3}: {now} {kind}, but {len(rows)} before")


def collect(cache: Path, old: dict | None) -> dict:
    airports, elsewhere = fetch(AIRPORTS, cache / "airports.csv", parse_airports)
    cities, centre = fetch(
        CITIES, cache / "cities500.txt", lambda text: (parse_cities(text), centres(text))
    )
    if missing := set(ALPHA2) - set(cities):
        raise SourceError(f"no city for {sorted(missing)}")
    regions = fetch(REGIONS, cache / "regions.txt", parse_regions)
    named, where = areas(regions, centre, json.loads(KNOWN.read_text(encoding="utf-8")))
    for iso3, rows in cities.items():
        for row in rows:
            row[4] = where.get(iso3, {}).get(row[4])

    def count(data: dict) -> dict[str, int]:
        sizes = {kind: sum(map(len, data[kind].values())) for kind in KINDS}
        return {**sizes, "elsewhere": len(data["elsewhere"])}

    data = {"checked": date.today().isoformat(), "cities": cities}
    data |= {"areas": named, "airports": airports, "elsewhere": elsewhere}
    before = count({"areas": {}, **old}) if old else {}
    for name, size in count(data).items():
        check_rows(name, size, before)
    if old:
        check_countries(data, old)
    return data
