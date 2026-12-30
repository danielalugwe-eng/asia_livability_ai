"""Usual weather by month for each listed place, estimated from the NASA POWER grid."""

from __future__ import annotations

import json
import math
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

from livability import places
from livability.sources import SourceError, fetch

URL = (
    "https://power.larc.nasa.gov/api/temporal/climatology/regional?parameters={name}&community=AG"
    "&latitude-min={}&latitude-max={}&longitude-min={}&longitude-max={}&format=JSON"
)
MONTHS = ("JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC")
YEARS = "2001-2025"
LAT, LON = 0.5, 0.625  # degrees between two points of the grid
ROWS, COLUMNS = 20, 16  # points in one request, whose sides may be 10 degrees at most
COLDER = 6.5 / 1000  # degrees lost with each metre of height
WET, DRY = 1.3, 0.7  # times the mean month of the place itself
DESERT = 0.25  # millimetres a day over the year
COAST = 10  # metres; the known point of an island is often the top of its mountain
PARTS = 4  # requests at the same time


def key(lat: float, lon: float) -> str:
    """The same text as JavaScript writes for the two numbers."""
    return f"{lat:g},{lon:g}"


def node(lat: float, lon: float) -> tuple[float, float]:
    return round(lat / LAT) * LAT, round(lon / LON) * LON


def box(point: tuple[float, float]) -> tuple[float, float, float, float]:
    """The request that holds a point."""
    row = math.floor(round(point[0] / LAT) / ROWS) * ROWS
    column = math.floor(round(point[1] / LON) / COLUMNS) * COLUMNS
    south = -1 if row == 0 else row  # a request that starts at the equator comes back without it
    return (
        *(south * LAT, (row + ROWS - 1) * LAT),
        *(column * LON, (column + COLUMNS - 1) * LON),
    )


def parse(text: str, name: str) -> dict[tuple[float, float], tuple[float, list[float]]]:
    """For each point its height and twelve values."""
    found = {}
    for feature in json.loads(text)["features"]:
        lon, lat, high = feature["geometry"]["coordinates"]
        values = feature["properties"]["parameter"][name]
        months = [float(values[month]) for month in MONTHS]
        if min(months) < -100 or max(months) > 100:
            raise SourceError(f"{name} at {lat}, {lon}: impossible value")
        found[lat, lon] = high, months
    if not found:
        raise SourceError(f"{name}: no points")
    return found


def temperatures(point: tuple[float, list[float]], high: int | None) -> list[int]:
    lower = 0 if high is None else (high - point[0]) * COLDER
    return [round(value - lower) for value in point[1]]


def rain(months: list[float]) -> str:
    """2 is a wetter month than usual here, 0 a drier one. In a desert no month stands out."""
    mean = sum(months) / 12
    if mean < DESERT:
        return "0" * 12
    return "".join("2" if m >= WET * mean else "0" if m <= DRY * mean else "1" for m in months)


def heights(text: str) -> dict[tuple[str, str], int]:
    """Metres above the sea of every town in the GeoNames list."""
    found = {}
    for line in text.splitlines():
        row = line.split("\t")
        iso3 = places.ALPHA3.get(row[8])
        if iso3 and row[16] not in ("", "-9999"):
            spot = places.position(row[2], row[4], row[5])
            found.setdefault((iso3, key(*spot)), int(row[16]))
    return found


def collect(cache: Path, listed: dict) -> dict[str, dict]:
    """One small file for each country. An island as large as Java has no single weather."""
    high = fetch(places.CITIES, cache / "cities500.txt", heights)
    known = json.loads(places.KNOWN.read_text(encoding="utf-8"))
    for iso3, rows in known.items():
        high |= {
            (iso3, key(lat, lon)): COAST if kind == "island" else up
            for _, kind, lat, lon, *_, up in rows
        }
    wide = {(iso3, row[0]) for iso3, rows in known.items() for row in rows if row[4] is None}
    spots = {
        iso3: sorted(
            {(row[1], row[2]) for row in listed["cities"][iso3]}
            | {(r[2], r[3]) for r in listed["areas"].get(iso3, []) if (iso3, r[0]) not in wide}
        )
        for iso3 in listed["cities"]
    }
    boxes = sorted({box(node(*spot)) for rows in spots.values() for spot in rows})

    def one(job: tuple[str, tuple]) -> dict:
        name, edges = job
        target = cache / "climate" / f"{name}_{'_'.join(map(str, edges))}.json"
        return fetch(URL.format(*edges, name=name), target, lambda text: parse(text, name))

    grid = {}
    with ThreadPoolExecutor(PARTS) as pool:
        for name in ("T2M", "PRECTOTCORR"):
            grid[name] = {}
            for part in pool.map(one, [(name, edges) for edges in boxes]):
                grid[name] |= part

    def at(iso3: str, spot: tuple[float, float]) -> list:
        point = node(*spot)
        warm = temperatures(grid["T2M"][point], high.get((iso3, key(*spot))))
        return [warm, rain(grid["PRECTOTCORR"][point][1])]

    day = date.today().isoformat()
    return {
        iso3: {"checked": day, "years": YEARS, "places": {key(*s): at(iso3, s) for s in rows}}
        for iso3, rows in spots.items()
    }
