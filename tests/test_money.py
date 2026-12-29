"""Currencies, exchange rates and the cost of living."""

from __future__ import annotations

import json
import pathlib

import pytest

from livability import money
from livability.sources import SourceError

ROOT = pathlib.Path(__file__).parent.parent
YEAR = 2026


def newest(rows, code="PA.NUS.PRVT.PLI"):
    return money.newest([("AAA", code, y, v) for y, v in rows], code, YEAR)


def test_newest_figure_keeps_its_own_year():
    assert newest([(2023, 40.0), (2025, 41.26), (2024, 50.0)]) == {
        "AAA": {"value": 41.3, "year": 2025}
    }


def test_a_figure_older_than_five_years_is_left_out():
    assert newest([(2020, 40.0)]) == {}
    assert newest([(2021, 40.0)]) == {"AAA": {"value": 40.0, "year": 2021}}


def test_prices_may_fall_but_an_impossible_figure_stops_the_run():
    assert newest([(2025, -4.76)], "FP.CPI.TOTL.ZG")["AAA"]["value"] == -4.8
    assert newest([(2025, 0.0)], "FP.CPI.TOTL.ZG")["AAA"]["value"] == 0
    with pytest.raises(SourceError, match="impossible"):
        newest([(2025, -90.0)], "FP.CPI.TOTL.ZG")
    with pytest.raises(SourceError, match="impossible"):
        newest([(2025, 0.0)])


CURRENCY = {"code": "AAD", "name": "Test dollar", "also": [], "note": None}


def test_a_rate_close_to_the_yearly_average_is_accepted():
    assert money.rate_for("AAA", CURRENCY, {"aad": 1.4}, {"AAD": 1.0}) == 1.4


def test_a_rate_far_from_the_yearly_average_stops_the_run_unless_it_carries_a_note():
    with pytest.raises(SourceError, match="AAA.*AAD"):
        money.rate_for("AAA", CURRENCY, {"aad": 1.6}, {"AAD": 1.0})
    noted = {**CURRENCY, "note": "Rates in local markets can be very different."}
    assert money.rate_for("AAA", noted, {"aad": 1.6}, {"AAD": 1.0}) == 1.6


def test_a_missing_rate_stops_the_run():
    with pytest.raises(SourceError, match="AAD"):
        money.rate_for("AAA", CURRENCY, {}, {"AAD": 1.0})


def test_old_pounds_become_new_pounds_only_while_the_feed_uses_old_ones():
    pound = {**CURRENCY, "code": "SYP", "old_units": {"above": 1000, "divide": 100}}
    assert money.rate_for("SYR", pound, {"syp": 13001.0}, {"SYP": 111.0}) == 130.01
    assert money.rate_for("SYR", pound, {"syp": 122.1}, {"SYP": 111.0}) == 122.1


def test_no_reliable_rate_gives_none():
    won = {**CURRENCY, "code": "KPW", "no_rate": True, "note": "No reliable rate."}
    assert money.rate_for("PRK", won, {"kpw": 900.0}, {}) is None


def test_food_uses_the_newest_edition_and_the_rate_of_the_same_year():
    def row(edition, year, value):
        ids = [("Country", "AAA"), ("Classification", edition), ("Time", f"YR{year}")]
        return {"variable": [{"concept": c, "id": i} for c, i in ids], "value": value}

    payload = {
        "source": {
            "data": [
                row("FPN 5.0", 2025, 9.0),
                row("FPN 5.1", 2025, 6.0),
                row("FPN 5.1", 2024, 5.0),
                row("FPN 5.1", 2026, None),
            ]
        }
    }
    found = money.parse_food(payload)
    assert found == [("AAA", 2024, 5.0), ("AAA", 2025, 6.0)]
    averages = {("AAD", 2025): 3.0, ("AAD", 2024): 3.0}
    assert money.food_in_dollars(found, {"AAA": "AAD"}, averages) == {
        "AAA": {"value": 2.0, "year": 2025}
    }


def test_a_food_cost_nobody_could_pay_or_live_on_is_left_out():
    assert money.food_in_dollars([("AAA", 2025, 900.0)], {"AAA": "AAD"}, {("AAD", 2025): 1.0}) == {}


def test_every_country_has_a_currency_entry():
    countries = json.loads((ROOT / "web/public/data/manifest.json").read_text())["countries"]
    listed = json.loads(money.CURRENCIES.read_text(encoding="utf-8"))
    assert list(listed) == list(countries)
    for iso3, item in listed.items():
        assert len(item["code"]) == 3 and item["name"], iso3
