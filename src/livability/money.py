"""Currencies, exchange rates and the cost of living. Shown beside the score, never inside it."""

from __future__ import annotations

import json
from collections import defaultdict
from datetime import date
from pathlib import Path

from livability.sources import WORLD_BANK, SourceError, check_rows, fetch, parse_world_bank

CURRENCIES = Path(__file__).resolve().parents[2] / "config" / "currencies.json"
RATES = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json"
FOOD = (
    "https://api.worldbank.org/v2/sources/88/country/{codes}/series/CoHD_LCU/time/all"
    "?format=json&per_page=20000"
)
FIRST_YEAR = 2015
MAX_AGE = 5  # years; an older price says little about today
PRICES, INFLATION, YEARLY_RATE = "PA.NUS.PRVT.PLI", "FP.CPI.TOTL.ZG", "PA.NUS.ATLS"
# Wide limits. A value outside them is an error in the source.
POSSIBLE = {PRICES: (1, 500), INFLATION: (-50, 10_000)}
FOOD_LIMITS = (0.5, 20)  # US dollars a day
# Today's rate against the World Bank's average for the last year. A rate with a note may move more.
MAX_DRIFT, MAX_NOTED_DRIFT = 1.5, 10
MAX_RATE_AGE = 14  # days
# Money that people bring from outside Asia. The number is a usual rate, to notice an error in the feed.
POPULAR = {
    "EUR": ("Euro", 0.9),
    "GBP": ("British pound", 0.78),
    "AUD": ("Australian dollar", 1.5),
    "CAD": ("Canadian dollar", 1.4),
    "CHF": ("Swiss franc", 0.86),
    "NZD": ("New Zealand dollar", 1.8),
    "SEK": ("Swedish krona", 10.5),
    "NOK": ("Norwegian krone", 10.5),
    "ZAR": ("South African rand", 18),
    "BRL": ("Brazilian real", 5.6),
    "MXN": ("Mexican peso", 19),
}


def newest(rows: list[tuple], code: str, this_year: int) -> dict[str, dict]:
    """The newest real figure of each country, with its own year. Nothing is carried forward."""
    low, high = POSSIBLE[code]
    found = {}
    for iso3, _, year, value in sorted(rows, key=lambda row: row[2]):
        if not low <= value <= high:
            raise SourceError(f"impossible value: {iso3} {code} {year} {value}")
        if year >= this_year - MAX_AGE:
            found[iso3] = {"value": round(value, 1), "year": year}
    return found


def rate_for(iso3: str, currency: dict, rates: dict, averages: dict) -> float | None:
    """Local money for 1 US dollar. A surprising rate must carry a note, or the run stops."""
    if currency.get("no_rate"):
        return None
    code = currency["code"]
    rate = rates.get(code.lower())
    if not rate or rate <= 0:
        raise SourceError(f"{iso3}: no exchange rate for {code}")
    old = currency.get("old_units")
    if old and rate > old["above"]:
        rate /= old["divide"]
    usual = averages.get(code)
    drift = MAX_NOTED_DRIFT if currency["note"] else MAX_DRIFT
    if usual and not 1 / drift < rate / usual < drift:
        raise SourceError(f"{iso3}: 1 dollar is {rate} {code}, but the yearly average is {usual}")
    return float(f"{rate:.6g}")


def popular(rates: dict) -> list[dict]:
    """Rates for the calculator. None of these belongs to a country on the site."""
    rows = []
    for code, (name, usual) in POPULAR.items():
        rate = rates.get(code.lower())
        if not rate or not 1 / MAX_DRIFT < rate / usual < MAX_DRIFT:
            raise SourceError(f"{code}: 1 dollar is {rate}, but it is usually about {usual}")
        rows.append({"code": code, "name": name, "rate": float(f"{rate:.6g}")})
    return rows


def parse_food(payload: dict) -> list[tuple]:
    """Cost of a healthy diet, per person and day, in local money. Newest edition only."""
    editions = defaultdict(list)
    for item in payload["source"]["data"]:
        if item["value"] is None:
            continue
        ids = {part["concept"]: part["id"] for part in item["variable"]}
        row = (ids["Country"], int(ids["Time"].removeprefix("YR")), float(item["value"]))
        editions[ids["Classification"]].append(row)
    if not editions:
        raise SourceError("CoHD_LCU: no rows returned")
    newest_edition = max(editions, key=lambda name: [int(n) for n in name.split()[-1].split(".")])
    return sorted(editions[newest_edition])


def food_in_dollars(food: list[tuple], codes: dict, averages: dict) -> dict[str, dict]:
    found = {}
    for iso3, year, value in food:
        usual = averages.get((codes[iso3], year))
        if usual and FOOD_LIMITS[0] <= value / usual <= FOOD_LIMITS[1]:
            found[iso3] = {"value": round(value / usual, 2), "year": year}
    return found


def parse_rates(text: str, today: date) -> dict:
    feed = json.loads(text)
    if not isinstance(feed, dict) or not isinstance(feed.get("usd"), dict) or "date" not in feed:
        raise SourceError("rates: unexpected reply shape")
    age = (today - date.fromisoformat(feed["date"])).days
    if age > MAX_RATE_AGE:
        raise SourceError(f"rates: {age} days old")
    return feed


def check_counts(data: dict, old: dict) -> None:
    """Stop when far fewer countries have a figure than in the last good file."""

    def count(rows: list[dict], key: str) -> int:
        return sum(row[key] is not None for row in rows)

    for key in ("rate", "prices", "inflation", "food"):
        check_rows(key, count(data["countries"], key), {key: count(old["countries"], key)})


def collect(cache: Path, old: dict | None) -> dict:
    currencies = json.loads(CURRENCIES.read_text(encoding="utf-8"))
    joined, this_year = ";".join(currencies), date.today().year
    codes = {iso3: item["code"] for iso3, item in currencies.items()}

    def world_bank(code: str) -> list[tuple]:
        url = WORLD_BANK.format(codes=joined, code=code)
        url += f"?format=json&per_page=20000&date={FIRST_YEAR}:{this_year}"
        return fetch(
            url, cache / f"{code}.json", lambda text: parse_world_bank(json.loads(text), code)
        )

    prices = newest(world_bank(PRICES), PRICES, this_year)
    inflation = newest(world_bank(INFLATION), INFLATION, this_year)
    yearly, last = {}, {}
    # The West Bank and Gaza has no rate of its own: the first country with the same money gives it.
    order = {iso3: place for place, iso3 in enumerate(currencies)}
    for iso3, _, year, value in sorted(
        world_bank(YEARLY_RATE), key=lambda row: (order[row[0]], row[2])
    ):
        yearly.setdefault((codes[iso3], year), value)
    for (code, year), value in yearly.items():
        last[code] = max(last.get(code, (0, 0)), (year, value))
    averages = {code: value for code, (_, value) in last.items()}
    food = fetch(
        FOOD.format(codes=joined), cache / "food.json", lambda text: parse_food(json.loads(text))
    )
    feed = fetch(RATES, cache / "rates.json", lambda text: parse_rates(text, date.today()))
    meals = food_in_dollars(food, codes, yearly)
    data = {
        "checked": date.today().isoformat(),
        "rates_date": feed["date"],
        "popular": popular(feed["usd"]),
        "countries": [
            {
                "iso3": iso3,
                "code": item["code"],
                "currency": item["name"],
                "also": item["also"],
                "note": item["note"],
                "rate": rate_for(iso3, item, feed["usd"], averages),
                "prices": prices.get(iso3),
                "inflation": inflation.get(iso3),
                "food": meals.get(iso3),
            }
            for iso3, item in currencies.items()
        ],
    }
    if old:
        check_counts(data, old)
    return data
