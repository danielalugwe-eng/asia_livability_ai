"""The sample data must match the JSON schemas that Python and React share."""

from __future__ import annotations

import json
import pathlib

import pytest
from jsonschema import Draft202012Validator, FormatChecker

ROOT = pathlib.Path(__file__).parent.parent
SCHEMAS = ROOT / "schemas"
SAMPLE = ROOT / "tests" / "fixtures" / "data"

FILES = {
    "manifest.json": "manifest",
    "scores/scores.json": "scores",
    "scores/indicators.json": "indicators",
    "forecasts/forecasts.json": "forecasts",
    "changes.json": "changes",
    "quality.json": "quality",
    "money.json": "money",
    "places.json": "places",
    **{f"countries/XA{letter}.json": "country" for letter in "ABCDE"},
}


def validator(name: str) -> Draft202012Validator:
    schema = json.loads((SCHEMAS / f"{name}.schema.json").read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema, format_checker=FormatChecker())


def load(path: str):
    return json.loads((SAMPLE / path).read_text(encoding="utf-8"))


@pytest.mark.parametrize(("path", "name"), FILES.items())
def test_sample_file_matches_schema(path, name):
    validator(name).validate(load(path))


def test_sample_data_is_marked_as_sample():
    assert load("manifest.json")["sample"] is True


def test_schema_rejects_a_value_without_a_source():
    country = load("countries/XAA.json")
    country["facts"]["capital"]["source_url"] = None
    assert not validator("country").is_valid(country)


def test_schema_allows_a_missing_value_without_a_source():
    country = load("countries/XAA.json")
    country["facts"]["capital"].update(value=None, source_url=None)
    assert validator("country").is_valid(country)


def test_schema_rejects_an_unknown_fact():
    country = load("countries/XAA.json")
    country["facts"]["safety_risk"] = country["facts"]["capital"]
    assert not validator("country").is_valid(country)
