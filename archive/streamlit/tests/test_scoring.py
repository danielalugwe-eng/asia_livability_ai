"""Tests for the shared scoring function and the way the Streamlit app uses it."""

from __future__ import annotations

import pathlib
import sys

import pandas as pd
import pytest
import yaml

ROOT = pathlib.Path(__file__).parent.parent
sys.path.append(str(ROOT / "src"))
sys.path.append(str(ROOT / "app"))

WEIGHTS = yaml.safe_load((ROOT / "config.yaml").read_text(encoding="utf-8"))["pillar_weights"]


@pytest.fixture
def features() -> pd.DataFrame:
    """Invented rows shaped like features.csv, including the misleading *_score columns."""
    df = pd.DataFrame(
        {
            "iso3": ["AAA", "BBB", "CCC"],
            "year": [2024, 2024, 2024],
            "hdi_score": [9.0, 94.0, 186.0],
            "epi_score": [70.0, 50.0, 30.0],
            "pillar_health": [90.0, 50.0, 10.0],
            "pillar_economy": [80.0, 40.0, 20.0],
            "pillar_education": [70.0, 60.0, 30.0],
            "pillar_environment": [60.0, 55.0, 45.0],
            "pillar_safety_infra": [95.0, 65.0, 35.0],
        }
    )
    # Same weighted sum as src/target.py
    df["target_score"] = sum(df[f"pillar_{name}"] * w for name, w in WEIGHTS.items())
    return df


def test_overall_score_rescales_weights_when_one_pillar_is_missing():
    from livability.scoring import overall_score

    pillars = {"a": 100.0, "b": 50.0, "c": 50.0, "d": 50.0, "e": None}
    weights = {"a": 0.2, "b": 0.2, "c": 0.2, "d": 0.2, "e": 0.2}
    assert overall_score(pillars, weights) == pytest.approx(62.5)


def test_overall_score_is_none_below_four_pillars():
    from livability.scoring import overall_score

    pillars = {"a": 1.0, "b": 2.0, "c": 3.0, "d": None, "e": None}
    assert overall_score(pillars, dict.fromkeys(pillars, 0.2)) is None


def test_overall_score_is_none_when_all_weights_are_zero():
    from livability.scoring import overall_score

    pillars = dict.fromkeys("abcde", 50.0)
    assert overall_score(pillars, dict.fromkeys(pillars, 0.0)) is None


def test_overall_score_rejects_negative_weight():
    from livability.scoring import overall_score

    pillars = dict.fromkeys("abcde", 50.0)
    with pytest.raises(ValueError, match="negative"):
        overall_score(pillars, {**dict.fromkeys(pillars, 0.2), "a": -0.1})


def test_app_default_score_matches_pipeline(features):
    from app import compute_live_scores

    live = compute_live_scores(features, WEIGHTS)
    assert (live["target_score"] - features["target_score"]).abs().max() < 1e-6


def test_app_treats_empty_pillar_cell_as_missing(features):
    from app import compute_live_scores

    features.loc[0, "pillar_health"] = float("nan")
    live = compute_live_scores(features, WEIGHTS)
    expected = (80 * 0.25 + 70 * 0.15 + 60 * 0.20 + 95 * 0.10) / 0.70
    assert live.loc[0, "target_score"] == pytest.approx(expected)


def test_app_all_zero_weights_give_no_score(features):
    from app import compute_live_scores

    live = compute_live_scores(features, dict.fromkeys(WEIGHTS, 0.0))
    assert live["target_score"].isna().all()
