"""Weather by month: estimates for each listed town, never a forecast."""

from __future__ import annotations

import json
import pathlib

import pytest

from livability import climate
from livability.sources import SourceError

ROOT = pathlib.Path(__file__).parent.parent
MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]


def reply(name: str, values: list[float], lat=-8.5, lon=115.0, high=0.0) -> str:
    months = {**dict(zip(MONTHS, values, strict=True)), "ANN": 1}
    point = {"type": "Point", "coordinates": [lon, lat, high]}
    return json.dumps(
        {"features": [{"geometry": point, "properties": {"parameter": {name: months}}}]}
    )


def test_a_place_takes_the_nearest_point_of_the_grid():
    assert climate.node(-8.65, 115.217) == (-8.5, 115.0)
    assert climate.node(35.69, 139.692) == (35.5, 139.375 + 0.625)


def test_every_point_belongs_to_one_box_that_the_service_accepts():
    low, high, left, right = climate.box((-8.5, 115.0))
    assert low <= -8.5 <= high and left <= 115.0 <= right
    assert 2 <= high - low <= 10 and 2 <= right - left <= 10
    assert climate.box((low, left)) == climate.box((high, right)) == (low, high, left, right)


def test_a_town_above_its_grid_point_is_colder():
    found = climate.parse(reply("T2M", [25.0] * 12, high=100.0), "T2M")
    assert climate.temperatures(found[(-8.5, 115.0)], 1100) == [18] * 12  # 6.5 degrees less
    assert climate.temperatures(found[(-8.5, 115.0)], None) == [25] * 12  # height not known


def test_months_are_compared_with_the_mean_of_the_place_itself():
    wet, dry = [10.0] * 4, [1.0] * 4
    assert climate.rain([*wet, *[5.0] * 4, *dry]) == "222211110000"
    assert climate.rain([3.0] * 12) == "1" * 12  # rain all through the year
    assert climate.rain([0.1] * 11 + [0.9]) == "0" * 12  # a desert has no wet season


def test_a_missing_value_stops_the_run():
    with pytest.raises(SourceError):
        climate.parse(reply("T2M", [-999.0] * 12), "T2M")


def test_the_real_files_cover_the_listed_towns_and_look_like_the_real_world():
    places = json.loads((ROOT / "web/public/data/places.json").read_text(encoding="utf-8"))

    def at(iso3: str, name: str) -> tuple[list[int], str]:
        data = json.loads((ROOT / f"web/public/data/climate/{iso3}.json").read_text("utf-8"))
        rows = [r for r in places["cities"][iso3] if r[0] == name]
        rows += [[r[0], *r[2:4]] for r in places["areas"][iso3] if r[0] == name]
        return tuple(data["places"][climate.key(*rows[0][1:3])])

    for iso3, rows in places["cities"].items():
        data = json.loads((ROOT / f"web/public/data/climate/{iso3}.json").read_text("utf-8"))
        missing = [row[0] for row in rows if climate.key(*row[1:3]) not in data["places"]]
        assert missing == [], iso3
    bali, rain = at("IDN", "Denpasar")
    assert all(24 <= t <= 30 for t in bali)
    assert rain[0] == "2" and rain[7] == "0"  # wet in January, dry in August
    tokyo, _ = at("JPN", "Tokyo")
    assert tokyo[0] <= 8 and 24 <= tokyo[7] <= 29
    riyadh, rain = at("SAU", "Riyadh")
    assert riyadh[6] >= 33 and rain == "0" * 12
    assert at("IDN", "Ubud")
