"""Compare our monthly temperatures with a second source, Open-Meteo's archive (free for non-commercial use).

python scripts/check_climate.py    prints one line for each place, and the mean and the largest error
"""

from __future__ import annotations

import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "web" / "public" / "data"
URL = (
    "https://archive-api.open-meteo.com/v1/archive?latitude={}&longitude={}"
    "&start_date=2021-01-01&end_date=2025-12-31&daily=temperature_2m_mean&timezone=UTC"
)
PLACES = {
    "IDN": ["Denpasar", "Jakarta", "Bandung"],
    "JPN": ["Tokyo", "Sapporo"],
    "CHN": ["Lhasa", "Beijing"],
    "IND": ["Chennai", "Delhi"],
    "MNG": ["Ulan Bator"],
    "ARE": ["Dubai"],
    "NPL": ["Kathmandu"],
    "IRN": ["Tehran"],
    "KAZ": ["Almaty"],
    "YEM": ["Sanaa"],
    "SGP": ["Singapore"],
}
# The second source is asked for the coast town, because the known point of an island can be a mountain.
ISLANDS = {
    ("PHL", "Camiguin"): (9.25, 124.72),
    ("JPN", "Yakushima"): (30.43, 130.57),
    ("THA", "Ko Samui"): (9.535, 100.06),
    ("KOR", "Ulleungdo"): (37.484, 130.906),
}


def monthly(lat: float, lon: float) -> list[float]:
    # curl uses the certificates of the computer. Python's own list was out of date on one.
    command = ["curl", "-sSf", "--retry", "2", "--max-time", "50", URL.format(lat, lon)]
    daily = json.loads(subprocess.run(command, check=True, capture_output=True).stdout)["daily"]
    months: list[list[float]] = [[] for _ in range(12)]
    for day, value in zip(daily["time"], daily["temperature_2m_mean"], strict=True):
        if value is not None:
            months[int(day[5:7]) - 1].append(value)
    return [sum(m) / len(m) for m in months]


def main() -> None:
    places = json.loads((DATA / "places.json").read_text(encoding="utf-8"))
    jobs = []
    for iso3, names in PLACES.items():
        for name in names:
            row = next(r for r in places["cities"][iso3] if r[0] == name)
            jobs.append((iso3, name, (row[1], row[2]), (row[1], row[2])))
    for (iso3, name), coast in ISLANDS.items():
        row = next(r for r in places["areas"][iso3] if r[0] == name)
        jobs.append((iso3, name, (row[2], row[3]), coast))

    def one(job: tuple) -> tuple[str, float, float]:
        iso3, name, ours, theirs = job
        file = json.loads((DATA / "climate" / f"{iso3}.json").read_text(encoding="utf-8"))
        mine = file["places"][f"{ours[0]:g},{ours[1]:g}"][0]
        gaps = [abs(a - b) for a, b in zip(mine, monthly(*theirs), strict=True)]
        return f"{name}, {iso3}", sum(gaps) / 12, max(gaps)

    with ThreadPoolExecutor(3) as pool:
        found = list(pool.map(one, jobs))
    for name, mean, most in found:
        print(f"{name:20} mean error {mean:.1f}  largest month {most:.1f}")
    means = [mean for _, mean, _ in found]
    print(f"{len(found)} places: {min(means):.1f} to {max(means):.1f} degrees")


if __name__ == "__main__":
    main()
