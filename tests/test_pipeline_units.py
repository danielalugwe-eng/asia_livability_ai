# ─────────────────────────────────────────────────────────────────────────────
# tests/test_pipeline_units.py
#
# Unit tests for individual pipeline functions (no network / large data needed)
# ─────────────────────────────────────────────────────────────────────────────

from __future__ import annotations

import importlib.util
import pathlib
import sys

import pytest
import yaml

ROOT = pathlib.Path(__file__).parent.parent
CFG = yaml.safe_load((ROOT / "config.yaml").read_text(encoding="utf-8"))


# ─────────────────────────────────────────────────────────────────────────────
# Config sanity
# ─────────────────────────────────────────────────────────────────────────────


def test_config_pillar_weights_sum_to_one():
    total = sum(CFG["pillar_weights"].values())
    assert abs(total - 1.0) < 1e-6, f"Pillar weights sum to {total}"


def test_config_years_valid():
    assert CFG["years"]["start"] < CFG["years"]["end"]
    assert CFG["years"]["end"] <= 2030


def test_config_required_keys():
    required = ["scope", "years", "sources", "pillar_weights", "pillar_indicators", "optuna"]
    for key in required:
        assert key in CFG, f"config.yaml missing key: {key}"


# ─────────────────────────────────────────────────────────────────────────────
# Harmonize helpers
# ─────────────────────────────────────────────────────────────────────────────


@pytest.mark.parametrize("name", ["harmonize", "impute", "features"])
def test_pipeline_module_imports(name):
    """Each step must import cleanly and expose its entry point."""
    spec = importlib.util.spec_from_file_location(name, ROOT / "src" / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    assert callable(mod.main)


# ─────────────────────────────────────────────────────────────────────────────
# App helpers
# ─────────────────────────────────────────────────────────────────────────────


def test_app_imports():
    """The app must import cleanly; any error here means the dashboard is broken."""
    sys.path.append(str(ROOT / "app"))
    spec = importlib.util.spec_from_file_location("app", ROOT / "app" / "app.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    assert callable(mod.main)
