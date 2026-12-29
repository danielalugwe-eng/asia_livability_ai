"""Tests for the scoring function and the settings it reads."""

from __future__ import annotations

import pathlib
import sys

import pytest
import yaml

ROOT = pathlib.Path(__file__).parent.parent
sys.path.append(str(ROOT / "src"))

CONFIG = yaml.safe_load((ROOT / "config.yaml").read_text(encoding="utf-8"))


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


def test_config_has_47_countries_and_weights_that_add_up():
    from livability.build import PILLARS

    assert len(CONFIG["countries"]) == 47
    assert set(CONFIG["pillar_weights"]) == set(PILLARS)
    assert sum(CONFIG["pillar_weights"].values()) == pytest.approx(1)


def test_the_site_uses_the_same_default_weights():
    """The weights also live in the site, so the two copies must agree."""
    text = (ROOT / "web" / "src" / "lib" / "score.ts").read_text(encoding="utf-8")
    line = text.split("DEFAULT_WEIGHTS: Weights = {")[1].split("}")[0]
    site = {
        k.strip(): float(v) for k, v in (part.split(":") for part in line.split(",") if ":" in part)
    }
    assert site == CONFIG["pillar_weights"]
