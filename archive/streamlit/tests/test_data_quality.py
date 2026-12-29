# ─────────────────────────────────────────────────────────────────────────────
# tests/test_data_quality.py
#
# Data engineering quality gates for the files the pipeline writes.
# The data is not stored in Git, so these are skipped where it has not been built.
# Run with:  pytest tests/test_data_quality.py -v
# ─────────────────────────────────────────────────────────────────────────────

from __future__ import annotations

import json
import pathlib

import numpy as np
import pandas as pd
import pytest
import yaml

ROOT = pathlib.Path(__file__).parent.parent
DATA = ROOT / "data"
CFG = yaml.safe_load((ROOT / "config.yaml").read_text(encoding="utf-8"))

WORLD_BANK = DATA / "raw" / "world_bank.csv"
NAMES = DATA / "raw" / "country_names.csv"
PANEL = DATA / "processed" / "panel_raw.csv"
IMPUTED = DATA / "processed" / "panel_imputed.csv"
FEATURES = DATA / "features" / "features.csv"
METRICS = ROOT / "models" / "metrics.json"

needs_data = pytest.mark.skipif(not DATA.exists(), reason="data/ not built: run the pipeline")


@needs_data
class TestRawData:
    """Validate files produced by collect.py."""

    def test_world_bank_schema(self):
        df = pd.read_csv(WORLD_BANK)
        missing = {"iso3", "year"} - set(df.columns)
        assert not missing, f"world_bank.csv missing columns: {missing}"

    def test_world_bank_iso3(self):
        df = pd.read_csv(WORLD_BANK)
        assert df["iso3"].notna().all(), "world_bank.csv contains null iso3 values"
        bad = df[df["iso3"].str.len() != 3]
        assert bad.empty, f"Non-3-char ISO3 codes found:\n{bad['iso3'].unique()}"

    def test_world_bank_year_range(self):
        df = pd.read_csv(WORLD_BANK)
        assert df["year"].min() >= CFG["years"]["start"]
        assert df["year"].max() <= CFG["years"]["end"]

    def test_country_names_schema(self):
        df = pd.read_csv(NAMES)
        assert {"iso3", "country_name"}.issubset(df.columns)


@needs_data
class TestFeatureStore:
    """Validate files produced by harmonize -> impute -> features -> target."""

    @pytest.mark.parametrize("path", [PANEL, IMPUTED, FEATURES], ids=lambda p: p.name)
    def test_file_exists(self, path):
        assert path.exists(), f"{path.name} missing"

    def test_features_no_all_nan_columns(self):
        df = pd.read_csv(FEATURES)
        all_nan = [c for c in df.columns if df[c].isna().all()]
        assert not all_nan, f"Features with 100% NaN: {all_nan}"

    def test_features_no_inf(self):
        num = pd.read_csv(FEATURES).select_dtypes("number")
        assert not np.isinf(num.to_numpy(dtype=float)).any(), "Infinite values found"

    def test_target_score_in_range(self):
        df = pd.read_csv(FEATURES)
        assert df["target_score"].between(0, 100).all(), "Scores outside [0, 100]"

    def test_target_is_weighted_sum_of_pillars(self):
        df = pd.read_csv(FEATURES)
        expected = sum(df[f"pillar_{p}"] * w for p, w in CFG["pillar_weights"].items())
        assert (df["target_score"] - expected).abs().max() < 1e-6

    def test_no_duplicate_keys(self):
        df = pd.read_csv(FEATURES)
        dupes = df[df.duplicated(subset=["iso3", "year"])]
        assert dupes.empty, f"Duplicate (iso3, year) rows:\n{dupes.head()}"

    def test_every_configured_country_present(self):
        missing = set(CFG["countries"]) - set(pd.read_csv(FEATURES)["iso3"])
        assert not missing, f"Countries with no rows: {sorted(missing)}"


@pytest.mark.skipif(not METRICS.exists(), reason="no trained model: run train.py")
class TestModelArtifacts:
    """Validate model files produced by train.py."""

    def test_model_file_exists(self):
        assert list((ROOT / "models").glob("*.pkl")), "No .pkl model files found"

    def test_r2_acceptable(self):
        r2 = json.loads(METRICS.read_text()).get("test_r2", -1)
        assert r2 >= 0.70, f"Test R²={r2:.3f} below threshold 0.70"
