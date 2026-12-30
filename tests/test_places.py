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


def city(name, people, kind="PPL", country="JP", region="") -> str:
    row = [""] * 19
    row[1], row[2], row[4], row[5] = name, name, "35.68951", "139.69171"
    row[7], row[8], row[10], row[14] = kind, country, region, str(people)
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
    assert places.parse_cities(text)["JPN"] == [["Town", 35.69, 139.692, 200_000, ""]]


def test_names_are_written_in_plain_letters():
    names = ["Kütahya", "Diyarbakır", "Điện Biên", "Gəncə", "Daskǝsǝn", "I‘zāz"]
    plain = ["Kutahya", "Diyarbakir", "Dien Bien", "Ganca", "Daskasan", "I'zaz"]
    assert [places.english(name) for name in names] == plain


REGIONS = "\n".join(
    [
        "ID.02\tBali\tBali\t1",
        "VN.58\tNghệ An Province\tNghe An Province\t2",
        "VN.20\tHo Chi Minh City (HCMC)\tHo Chi Minh City (HCMC)\t3",
        "UZ.13\tTashkent\tTashkent\t4",
        "UZ.14\tTashkent Region\tTashkent Region\t5",
        "KR.01\tJeju-do\tJeju-do\t9",
        "SA.06\tEastern Province\tEastern Province\t6",
        "IL.00\tJudea and Samaria Area\tJudea and Samaria Area\t7",
        "FR.11\tÎle-de-France\tIle-de-France\t8",
    ]
)


def test_regions_lose_the_word_province_unless_the_name_needs_it():
    found = places.parse_regions(REGIONS)
    assert found["VNM"] == {"58": "Nghe An", "20": "Ho Chi Minh City"}
    assert found["UZB"] == {"13": "Tashkent", "14": "Tashkent Region"}
    assert found["SAU"] == {"06": "Eastern Province"}
    assert found["KOR"] == {"01": "Jeju"}  # the name people use
    assert "ISR" not in found  # occupied land under another name


def test_a_region_stands_at_its_largest_city_and_a_famous_island_joins_it():
    centre = places.centres(city("Denpasar", 900_000, "PPLA", "ID", "02"))
    known = {
        "IDN": [
            ["Bali", "island", -8.3, 115.0, "02", ["Isle of Bali"], 1],
            ["Ubud", "town", -8.51, 115.265, "02", [], 2],
            ["Java", "island", -7.5, 110.0, None, [], 3],
        ]
    }
    areas, where = places.areas(places.parse_regions(REGIONS), centre, known)
    assert where == {"IDN": {"02": 0}}
    assert areas == {
        "IDN": [
            ["Bali", "island", 35.69, 139.692, None, ["Isle of Bali"]],
            ["Java", "island", -7.5, 110.0, None, []],
            ["Ubud", "town", -8.51, 115.265, 0, []],
        ]
    }


def test_disputed_regions_are_marked():
    text = "IN.12\tJammu and Kashmir\tJammu and Kashmir\t1"
    centre = places.centres(city("Srinagar", 900_000, "PPLA", "IN", "12"))
    assert places.areas(places.parse_regions(text), centre, {})[0]["IND"][0][1] == "disputed"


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
    assert set(data["areas"]) == set(places.ALPHA2)
    for iso3, rows in data["areas"].items():
        names = [row[0] for row in rows]
        assert len(names) == len(set(names)), iso3
        assert all(row[4] is None or rows[row[4]][4] is None for row in rows), iso3
        assert all(row[4] is None or row[4] < len(rows) for row in data["cities"][iso3]), iso3
    bali = next(row for row in data["areas"]["IDN"] if row[0] == "Bali")
    denpasar = next(row for row in data["cities"]["IDN"] if row[0] == "Denpasar")
    assert data["areas"]["IDN"][denpasar[4]] is bali


def test_every_famous_place_has_a_position_in_its_own_country():
    known = json.loads((ROOT / "config/known_places.json").read_text(encoding="utf-8"))
    data = json.loads((ROOT / "web/public/data/places.json").read_text(encoding="utf-8"))
    assert set(known) <= set(places.ALPHA2)
    for iso3, rows in known.items():
        near = [city[1:3] for city in data["cities"][iso3]]
        near += [airport[3:5] for airport in data["airports"].get(iso3, [])]
        for name, kind, lat, lon, *_ in rows:
            assert kind in {"island", "city", "town", "area"}, name
            assert min(abs(a - lat) + abs(b - lon) for a, b in near) < 6, name


def test_the_city_of_banjar_is_not_on_a_mountain():
    row = ["1650234", "Banjar", "Banjar", "", "-7.1955", "107.4313", "P", "PPL", "ID", "", "30"]
    row += ["3204", "", "", "209791", "", "1874", "Asia/Jakarta", "2026-01-01"]
    assert places.towns("\t".join(row))["IDN"][0][4] == [-7.369, 108.533]
