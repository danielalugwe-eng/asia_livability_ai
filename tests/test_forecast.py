"""Forecasts must use only the past and must earn their place over "no change"."""

from __future__ import annotations

import pathlib
import sys

import pandas as pd
import pytest

sys.path.append(str(pathlib.Path(__file__).parent.parent / "src"))

from livability import forecast  # noqa: E402


def test_choose_method_needs_five_percent_improvement():
    assert (
        forecast.choose_method({"no_change": 1.0, "damped_trend": 0.96, "ridge": 0.97})
        == "no_change"
    )
    assert (
        forecast.choose_method({"no_change": 1.0, "damped_trend": 0.94, "ridge": 0.90}) == "ridge"
    )


def test_no_change_repeats_the_last_value():
    series = pd.Series({2000: 10.0, 2001: 12.0})
    assert forecast.no_change(series, 3) == [12.0, 12.0, 12.0]


def test_damped_trend_slows_down_and_stays_in_range():
    series = pd.Series({y: 90.0 + 2 * (y - 2000) for y in range(2000, 2006)})
    out = forecast.damped_trend(series, 5)
    assert out[0] == 100.0
    rising = forecast.damped_trend(series - 60, 3)
    assert rising[1] - rising[0] < rising[0] - series.iloc[-1] + 60


def test_interval_comes_from_past_errors():
    low, high = forecast.interval(50.0, [-2.0, -1.0, 0.0, 1.0, 2.0])
    assert low == pytest.approx(48.4)
    assert high == pytest.approx(51.6)
    assert forecast.interval(50.0, []) == (None, None)


def test_a_target_counts_only_when_it_rests_on_the_same_indicators():
    from livability import build

    rows = [
        ("AAA", code, y, 50.0) for code in ("SP.DYN.LE00.IN", "SH_UHC_SCI") for y in (2010, 2011)
    ]
    rows += [("AAA", "SP.DYN.LE00.IN", 2012, 50.0)]  # the second series stops in 2011
    data = pd.DataFrame(rows, columns=["iso3", "indicator", "year", "value"])
    same = forecast.same_indicators(build.fill(data, 2012), build.fill(data, 2010), 2010)
    assert same == {("AAA", 2011)}


def test_the_method_is_chosen_on_earlier_years_than_it_is_reported_on():
    errors = pd.DataFrame(
        [(m, y - 1, 1, "AAA", e) for y in range(2010, 2020) for m, e in METHOD_ERRORS(y).items()],
        columns=["method", "origin", "horizon", "iso3", "error"],
    )
    chosen, reported, first_test_year = forecast.select(errors)
    assert first_test_year == 2015
    assert chosen == "ridge"  # best before 2015
    assert reported["ridge"] == pytest.approx(9.0)  # and its later, worse error is what we publish


def METHOD_ERRORS(year):  # noqa: N802
    early = year < 2015
    return {"no_change": 5.0, "damped_trend": 4.9, "ridge": 1.0 if early else 9.0}
