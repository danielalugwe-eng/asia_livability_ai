"""The texts about countries must be fair. The rules are in compliance/AGENT.md."""

from __future__ import annotations

import json
import pathlib
import re

import pytest

ROOT = pathlib.Path(__file__).parent.parent
DATA = ROOT / "web" / "public" / "data"
RULES = json.loads((ROOT / "config" / "fair_words.json").read_text(encoding="utf-8"))
BLOCKED = re.compile(rf"\b(?:{'|'.join(RULES['blocked'])})\b", re.IGNORECASE)


def texts(value, where=""):
    """Every sentence of a data file, without the web addresses."""
    if isinstance(value, dict):
        for key, inner in value.items():
            if not key.endswith("url"):
                yield from texts(inner, f"{where}/{key}")
    elif isinstance(value, list):
        for i, inner in enumerate(value):
            yield from texts(inner, f"{where}/{i}")
    elif isinstance(value, str):
        yield where, value


def test_no_written_analysis_speaks_badly_of_a_country():
    faults = []
    for path in sorted((DATA / "countries").glob("*.json")):
        country = json.loads(path.read_text(encoding="utf-8"))
        parts = {key: country.get(key) for key in ("analysis", "fun_facts", "places")}
        faults += [
            f"{path.stem}{where}: {text}" for where, text in texts(parts) if BLOCKED.search(text)
        ]
    assert faults == []


@pytest.mark.parametrize("name", ["care", "culture", "life", "food"])
def test_no_text_speaks_badly_of_a_country(name):
    data = json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))
    faults = [f"{where}: {text}" for where, text in texts(data) if BLOCKED.search(text)]
    assert faults == []


def test_the_word_rules_catch_what_they_are_for():
    assert BLOCKED.search("Thieves on motorbikes may try to snatch your bag.")
    assert BLOCKED.search("Driving is poor and there are many accidents.")
    assert not BLOCKED.search("Be careful with your belongings, as in any busy place.")
    assert not BLOCKED.search("Grapes grow here.")


@pytest.mark.parametrize("topic", RULES["same_everywhere"])
def test_every_country_gets_the_same_sentence(topic):
    care = json.loads((DATA / "care.json").read_text(encoding="utf-8"))["countries"]
    seen = {
        iso3: [c["text"] for c in country["cautions"] if c["topic"] == topic]
        for iso3, country in care.items()
    }
    assert seen == {iso3: [RULES["same_everywhere"][topic]] for iso3 in care}


def test_dangers_to_life_are_not_softened_away():
    care = json.loads((DATA / "care.json").read_text(encoding="utf-8"))["countries"]
    topics = {iso3: {c["topic"] for c in country["cautions"]} for iso3, country in care.items()}
    for iso3 in ["AFG", "IRN", "IRQ", "PAK", "SYR", "YEM"]:
        assert topics[iso3] & {"Official advice", "Conflict"}, iso3
    for iso3 in [
        "AZE",
        "IRQ",
        "JOR",
        "KGZ",
        "KHM",
        "KWT",
        "LAO",
        "LBN",
        "LKA",
        "MMR",
        "SYR",
        "TJK",
        "VNM",
        "YEM",
    ]:
        assert "Landmines" in topics[iso3], iso3
    for iso3 in ["IDN", "IRN", "KHM", "LAO", "THA", "TUR", "VNM"]:
        assert any("methanol" in c["text"] for c in care[iso3]["cautions"]), iso3
