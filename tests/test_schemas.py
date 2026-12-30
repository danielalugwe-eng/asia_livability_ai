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
    "culture.json": "culture",
    "care.json": "care",
    "life.json": "life",
    "food.json": "food",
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


def test_every_culture_tip_needs_a_source():
    culture = load("culture.json")
    del culture["countries"]["XAA"]["tips"][0]["source_url"]
    assert not validator("culture").is_valid(culture)


def test_the_published_culture_tips_match_the_schema():
    path = ROOT / "web" / "public" / "data" / "culture.json"
    validator("culture").validate(json.loads(path.read_text(encoding="utf-8")))


def test_every_warning_needs_a_source():
    care = load("care.json")
    del care["countries"]["XAA"]["cautions"][0]["source_url"]
    assert not validator("care").is_valid(care)


def test_the_published_warnings_match_the_schema():
    path = ROOT / "web" / "public" / "data" / "care.json"
    validator("care").validate(json.loads(path.read_text(encoding="utf-8")))


def test_every_life_fact_needs_a_source():
    life = load("life.json")
    del life["countries"]["XAA"][0]["source_url"]
    assert not validator("life").is_valid(life)


def test_the_published_life_facts_match_the_schema():
    path = ROOT / "web" / "public" / "data" / "life.json"
    validator("life").validate(json.loads(path.read_text(encoding="utf-8")))


def test_every_food_fact_needs_a_source_and_a_known_topic():
    food = load("food.json")
    fact = food["countries"]["XAA"]["facts"][0]
    fact["topic"] = "Cure"
    assert not validator("food").is_valid(food)
    fact["topic"] = "Water"
    del fact["source_url"]
    assert not validator("food").is_valid(food)


def test_the_published_food_facts_match_the_schema():
    path = ROOT / "web" / "public" / "data" / "food.json"
    validator("food").validate(json.loads(path.read_text(encoding="utf-8")))
