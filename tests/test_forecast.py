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
