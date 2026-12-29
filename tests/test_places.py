"""Cities and airports."""

from __future__ import annotations

import csv
import io
import json
import pathlib
import zipfile

import pytest

from livability import places, sources
from livability.sources import SourceError

ROOT = pathlib.Path(__file__).parent.parent
FIELDS = [
    *("type", "name", "latitude_deg", "longitude_deg", "iso_country"),
    *("municipality", "scheduled_service", "iata_code"),
]


def airports(*rows) -> str:
    usual = dict(
        zip(FIELDS, ["large_airport", "Test", 1.234567, 2, "JP", "Town", "yes", "AAA"], strict=True)
    )
    out = io.StringIO()
    writer = csv.DictWriter(out, FIELDS)
    writer.writeheader()
    writer.writerows([{**usual, **row} for row in rows])
    return out.getvalue()


def city(name, people, kind="PPL", country="JP") -> str:
    row = [""] * 19
    row[1], row[2], row[4], row[5] = name, name, "35.68951", "139.69171"
    row[7], row[8], row[14] = kind, country, str(people)
    return "\t".join(row)


def test_only_open_airports_with_scheduled_flights_and_a_code_are_kept():
    text = airports(
        {"iata_code": "AAA"},
        {"iata_code": "BBB", "type": "closed"},
        {"iata_code": "CCC", "scheduled_service": "no"},
        {"iata_code": ""},
        {"iata_code": "DDD", "type": "heliport"},
    )
    assert places.parse_airports(text)[0] == {"JPN": [["AAA", "Test", "Town", 1.235, 2.0]]}


def test_airports_elsewhere_are_kept_only_when_large():
    text = airports(
        {},
        {"iata_code": "LHR", "iso_country": "GB"},
        {"iata_code": "SML", "iso_country": "GB", "type": "medium_airport"},
    )
    assert places.parse_airports(text)[1] == [["LHR", "Test", "Town", 1.235, 2.0, "GB"]]


@pytest.mark.parametrize(
    "row", [{"latitude_deg": 95}, {"longitude_deg": "x"}, {"latitude_deg": "nan"}]
)
def test_an_impossible_position_stops_the_run(row):
    with pytest.raises(SourceError, match="AAA"):
        places.parse_airports(airports(row))


def test_the_same_code_twice_stops_the_run():
    with pytest.raises(SourceError, match="twice"):
        places.parse_airports(airports({}, {}))


def test_big_cities_capitals_and_the_ten_largest_are_kept():
    small = [city(f"Small {n:02}", 20_000 + n) for n in range(12)]
    text = "\n".join([*small, city("Big", 100_000), city("Capital", 16_000, "PPLC")])
    names = [row[0] for row in places.parse_cities(text)["JPN"]]
    assert names[0] == "Big"
    assert "Capital" in names
    assert "Small 03" in names and "Small 02" not in names  # ten largest: Big and nine more


def test_city_districts_and_settlements_are_left_out():
    text = "\n".join(
        [city("Town", 200_000), city("Part", 300_000, "PPLX"), city("S", 300_000, "STLMT")]
    )
    assert places.parse_cities(text) == {"JPN": [["Town", 35.69, 139.692, 200_000]]}


def test_a_zip_is_unpacked_and_a_broken_one_is_refused():
    packed = io.BytesIO()
    with zipfile.ZipFile(packed, "w") as z:
        z.writestr("a.txt", "Türkiye")
    assert sources.unpack(packed.getvalue()) == "Türkiye".encode()
    assert sources.unpack(b"plain") == b"plain"
    with pytest.raises(SourceError):
        sources.unpack(b"PK\x03\x04broken")


def test_a_zip_that_grows_too_large_is_refused(monkeypatch):
    monkeypatch.setattr(sources, "MAX_BYTES", 1000)
    packed = io.BytesIO()
    with zipfile.ZipFile(packed, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("a.txt", "0" * 1001)
    assert len(packed.getvalue()) < 1000
    with pytest.raises(SourceError, match="too large"):
        sources.unpack(packed.getvalue())


def test_one_country_losing_most_of_its_places_stops_the_run():
    old = {"airports": {"JPN": [1] * 80, "IND": [1] * 900}, "cities": {"JPN": [1], "IND": [1]}}
    places.check_countries({**old, "airports": {"JPN": [1] * 70, "IND": [1] * 900}}, old)
    with pytest.raises(SourceError, match="JPN"):
        places.check_countries({**old, "airports": {"IND": [1] * 900}}, old)


def test_the_real_file_covers_every_country():
    data = json.loads((ROOT / "web/public/data/places.json").read_text(encoding="utf-8"))
    money = json.loads((ROOT / "config/currencies.json").read_text(encoding="utf-8"))
    assert set(data["cities"]) == set(places.ALPHA2) == set(money)
    assert set(places.ALPHA2) - set(data["airports"]) == {"PSE"}
    codes = [row[0] for rows in data["airports"].values() for row in rows]
    codes += [row[0] for row in data["elsewhere"]]
    assert len(codes) == len(set(codes))
    assert {"DXB", "SIN", "HND", "LHR", "JFK", "HKG"} <= set(codes)
