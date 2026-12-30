"""Gap filling, indicator scoring, pillar and rank rules, and the source guard."""

from __future__ import annotations

import http.client
import io
import json
import pathlib
import sys

import pandas as pd
import pytest

sys.path.append(str(pathlib.Path(__file__).parent.parent / "src"))

from livability import __main__ as main  # noqa: E402
from livability import build, sources  # noqa: E402


def obs(rows):
    return pd.DataFrame(rows, columns=["iso3", "indicator", "year", "value"])


def test_fill_interpolates_carries_three_years_and_never_backwards():
    filled = build.fill(obs([("AAA", "x", 2001, 10.0), ("AAA", "x", 2003, 30.0)]), 2008)
    got = {r.year: (r.value, r.status) for r in filled.itertuples()}
    assert got == {
        2001: (10.0, "real"),
        2002: (20.0, "interpolated"),
        2003: (30.0, "real"),
        2004: (30.0, "carried"),
        2005: (30.0, "carried"),
        2006: (30.0, "carried"),
    }


def test_fill_ignores_values_after_the_last_year():
    filled = build.fill(obs([("AAA", "x", 2001, 10.0), ("AAA", "x", 2005, 50.0)]), 2003)
    assert set(filled["status"]) == {"real", "carried"}
    assert filled["value"].max() == 10.0


def test_indicator_score_inverts_logs_and_clips():
    assert build.indicator_score(52.5, 20, 85, log=False, sign=1) == pytest.approx(50)
    assert build.indicator_score(25, 0, 100, log=False, sign=-1) == pytest.approx(75)
    assert build.indicator_score(100, 10, 1000, log=True, sign=1) == pytest.approx(50)
    assert build.indicator_score(999, 0, 100, log=False, sign=1) == 100


def test_pillar_needs_half_of_its_indicators():
    spec = {
        code: build.Indicator("health", 1, False, "u", (0, 100))
        for code in ("a", "b", "c", "d", "e")
    }
    filled = build.fill(
        obs([("AAA", c, 2000, 40.0) for c in "abc"] + [("BBB", c, 2000, 40.0) for c in "ab"]), 2000
    )
    table = build.pillar_table(
        filled, build.goalposts_for(spec, obs([])), ["AAA", "BBB"], 2000, spec
    )
    assert table.loc[("AAA", 2000), "health"] == pytest.approx(40)
    assert pd.isna(table.loc[("BBB", 2000), "health"])


def test_ranks_skip_countries_without_enough_pillars():
    index = pd.MultiIndex.from_tuples(
        [(c, 2000) for c in ("AAA", "BBB", "CCC")], names=["iso3", "year"]
    )
    pillars = pd.DataFrame({p: [40.0, 60.0, None] for p in build.PILLARS}, index=index)
    scored = build.score_table(pillars, dict.fromkeys(build.PILLARS, 0.2))
    assert scored["rank"].tolist()[:2] == [2, 1]
    assert pd.isna(scored.loc[("CCC", 2000), "rank"])


def test_latest_year_needs_forty_ranked_countries():
    index = pd.MultiIndex.from_tuples(
        [(f"C{i:02d}", y) for y in (2000, 2001) for i in range(47)], names=["iso3", "year"]
    )
    scored = pd.DataFrame({"overall": [50.0] * 47 + [50.0] * 39 + [None] * 8}, index=index)
    assert build.latest_year(scored) == 2000


def test_source_guard_rejects_lost_rows_and_empty_results():
    sources.check_rows("s", 91, {"s": 100})
    with pytest.raises(sources.SourceError, match="fewer"):
        sources.check_rows("s", 89, {"s": 100})
    with pytest.raises(sources.SourceError, match="no rows"):
        sources.check_rows("s", 0, {})


def test_world_bank_reply_without_data_is_an_error():
    with pytest.raises(sources.SourceError):
        sources.parse_world_bank([{"message": [{"value": "not found"}]}], "BAD.CODE")


def test_undp_csv_missing_column_is_an_error():
    with pytest.raises(sources.SourceError, match="column"):
        sources.parse_undp("iso3,country,hdi_2000\nAAA,A,0.5\n", ["AAA"])


def test_failed_refresh_keeps_the_last_good_files(tmp_path, monkeypatch):
    from livability import __main__ as cli

    old = tmp_path / "scores.json"
    old.write_text("[]", encoding="utf-8")

    def boom(*_args, **_kwargs):
        raise sources.SourceError("source down")

    monkeypatch.setattr(sources, "collect", boom)
    assert cli.main(["refresh", "--out", str(tmp_path), "--cache", str(tmp_path / "c")]) == 1
    assert old.read_text(encoding="utf-8") == "[]"


def test_undp_reads_only_the_total_columns():
    text = (
        "iso3,hdi_2000,hdi_rank_2000,hdi_f_2000,mys_2000,mys_f_2000,eys_2000,eys_m_2000,gnipc_2000,gnipc_f_2000\n"
        "AAA,0.5,90,0.4,6.0,5.0,10.0,11.0,900.0,800.0\n"
    )
    got = sources.parse_undp(text, ["AAA"])
    assert {code: [row[3] for row in rows] for code, rows in got.items()} == {
        "UNDP.HDI": [0.5],
        "UNDP.MYS": [6.0],
        "UNDP.EYS": [10.0],
        "UNDP.GNIPC": [900.0],
    }


def test_approve_marks_draft_text_as_approved(tmp_path):
    import json
    import shutil

    from livability import __main__ as cli

    sample = pathlib.Path(__file__).parent / "fixtures" / "data" / "countries" / "XAA.json"
    (tmp_path / "countries").mkdir()
    shutil.copy(sample, tmp_path / "countries" / "XAA.json")
    assert cli.main(["approve", "XAA", "--out", str(tmp_path)]) == 0
    country = json.loads((tmp_path / "countries" / "XAA.json").read_text(encoding="utf-8"))
    parts = [country["history"], country["analysis"], *country["fun_facts"], *country["places"]]
    assert {part["status"] for part in parts} == {"approved"}
    shown = [fact for key, fact in country["facts"].items() if key in cli.SHOWN_FACTS]
    assert shown and {fact["status"] for fact in shown} == {"approved"}


def test_expired_series_are_left_out_of_every_year_and_named():
    rows = [("AAA", "SH.MED.BEDS.ZS", 2005, 2.0), ("AAA", "SP.DYN.LE00.IN", 2009, 70.0)]
    rows += [("BBB", "SH.MED.BEDS.ZS", 2007, 3.0), ("AAA", "SP.POP.TOTL", 2001, 5.0)]
    kept, omitted = build.drop_expired(obs(rows), 2010)
    assert set(zip(kept["iso3"], kept["indicator"], strict=True)) == {
        ("AAA", "SP.DYN.LE00.IN"),
        ("BBB", "SH.MED.BEDS.ZS"),  # 2007 is still inside the three-year limit
        ("AAA", "SP.POP.TOTL"),  # not scored, so never dropped
    }
    assert [(o["iso3"], o["indicator"], o["last_year"]) for o in omitted] == [
        ("AAA", "SH.MED.BEDS.ZS", 2005)
    ]
    assert omitted[0]["name"]


def test_money_is_measured_in_constant_prices():
    assert not [code for code in build.INDICATORS if code.endswith("PCAP.PP.CD")]
    assert {"NY.GDP.PCAP.PP.KD", "UNDP.GNIPC"} <= set(build.INDICATORS)


def test_new_limits_are_added_without_moving_the_old_ones():
    data = obs([("AAA", "NY.GDP.PCAP.PP.KD", y, float(v)) for y, v in ((2000, 10), (2001, 20))])
    data = pd.concat([data, obs([("AAA", "SH.MED.BEDS.ZS", 2000, 99.0)])])
    old = {"SH.MED.BEDS.ZS": [1.0, 2.0], "GONE": [0.0, 1.0]}
    merged = build.merge_limits(old, data)
    assert merged["SH.MED.BEDS.ZS"] == [1.0, 2.0]
    assert merged["NY.GDP.PCAP.PP.KD"][0] > 10
    assert "GONE" not in merged


def test_impossible_zeros_are_set_aside_and_listed():
    rows = [("QAT", "SE.XPD.TOTL.GD.ZS", 2013, 0.0), ("QAT", "SE.XPD.TOTL.GD.ZS", 2012, 3.5)]
    rows += [("MMR", "IT.NET.USER.ZS", 2000, 0.0)]  # zero internet users is possible
    clean, rejected = sources.check_values(obs(rows), ["QAT", "MMR"])
    assert len(clean) == 2
    assert rejected == [
        {"iso3": "QAT", "indicator": "SE.XPD.TOTL.GD.ZS", "year": 2013, "value": 0.0}
    ]


@pytest.mark.parametrize(
    ("rows", "message"),
    [
        ([("AAA", "SP.DYN.LE00.IN", 2000, 1.0)] * 2, "twice"),
        ([("ZZZ", "SP.DYN.LE00.IN", 2000, 1.0)], "unknown"),
        ([("AAA", "EG.ELC.ACCS.ZS", 2000, 140.0)], "over 100"),
        ([("AAA", "IT.NET.USER.ZS", 2000, -1.0)], "below zero"),
    ],
)
def test_broken_source_values_stop_the_run(rows, message):
    with pytest.raises(sources.SourceError, match=message):
        sources.check_values(obs(rows), ["AAA"])


def test_sudden_jumps_are_reported():
    rows = [("AAA", "VC.IHR.PSRC.P5", y, 2.0 + (y % 2) * 0.1) for y in range(1900, 2000)]
    rows += [("AAA", "VC.IHR.PSRC.P5", 2000, 30.0)]
    jumps = build.sudden_jumps(obs(rows))
    assert [(j["year"], j["before"], j["after"]) for j in jumps] == [(2000, 2.1, 30.0)]


def test_country_refresh_deletes_only_its_own_downloads(tmp_path, monkeypatch):
    from livability import __main__ as cli

    ours, theirs = tmp_path / "SP.POP.TOTL.json", tmp_path / "my_notes.json"
    ours.write_text("[]")
    theirs.write_text("keep me")

    def stop(*_args):
        raise sources.SourceError("stop here")

    monkeypatch.setattr(sources, "collect", stop)
    assert cli.main(["refresh", "--country", "SYR", "--cache", str(tmp_path)]) == 1
    assert not ours.exists()
    assert theirs.read_text() == "keep me"


def test_a_slow_reply_is_tried_again_before_the_run_stops(tmp_path, monkeypatch):
    import io

    monkeypatch.setattr(sources.time, "sleep", lambda _seconds: None)
    calls = []

    def flaky(*_args, **_kwargs):
        calls.append(1)
        if len(calls) < 3:
            raise TimeoutError("The read operation timed out")
        return io.BytesIO(b"[]")

    monkeypatch.setattr(sources.urllib.request, "urlopen", flaky)
    assert sources.download("https://example.org/a", tmp_path / "a.json") == "[]"

    def dead(*_args, **_kwargs):
        calls.append(1)
        raise TimeoutError("The read operation timed out")

    calls.clear()
    monkeypatch.setattr(sources.urllib.request, "urlopen", dead)
    with pytest.raises(sources.SourceError, match="timed out"):
        sources.download("https://example.org/b", tmp_path / "b.json")
    assert len(calls) == sources.ATTEMPTS
    assert not (tmp_path / "b.json").exists()


@pytest.mark.parametrize(
    ("code", "value"),
    [
        ("SP.DYN.LE00.IN", 660),
        ("SL.UEM.TOTL.ZS", 150),
        ("SE.XPD.TOTL.GD.ZS", 400),
        ("UNDP.HDI", 5),
        ("UNDP.MYS", 70),
    ],
)
def test_values_no_country_could_have_stop_the_run(code, value):
    with pytest.raises(sources.SourceError, match="impossible"):
        sources.check_values(obs([("AAA", code, 2024, value)]), ["AAA"])


@pytest.mark.parametrize("value", [float("nan"), float("inf")])
def test_a_value_that_is_not_a_number_stops_the_run(value):
    with pytest.raises(sources.SourceError, match="not a number"):
        sources.check_values(obs([("AAA", "UNDP.HDI", 2024, value)]), ["AAA"])


def test_a_file_browsers_cannot_read_is_never_written(tmp_path):
    with pytest.raises(ValueError):
        main.write_json(tmp_path / "a.json", {"a": float("nan")})
    assert list(tmp_path.iterdir()) == []


def test_a_reply_that_is_too_large_stops_the_run(tmp_path, monkeypatch):
    monkeypatch.setattr(sources, "MAX_BYTES", 10)
    monkeypatch.setattr(sources.time, "sleep", lambda _: None)
    monkeypatch.setattr(sources.urllib.request, "urlopen", lambda *_, **__: io.BytesIO(b"0" * 11))
    with pytest.raises(sources.SourceError, match="too large"):
        sources.download("https://example.org", tmp_path / "a.json")
    assert not (tmp_path / "a.json").exists()


def test_every_indicator_has_possible_limits():
    assert sources.POSSIBLE.keys() == build.INDICATORS.keys()


def test_a_cut_off_download_is_tried_again(tmp_path, monkeypatch):
    calls = []

    class Reply:
        def __enter__(self):
            return self

        def __exit__(self, *_):
            return None

        def read(self, _size):
            calls.append(1)
            if len(calls) == 1:
                raise http.client.IncompleteRead(b"{")
            return b"ok"

    monkeypatch.setattr(sources.time, "sleep", lambda _: None)
    monkeypatch.setattr(sources.urllib.request, "urlopen", lambda *_, **__: Reply())
    assert sources.download("https://example.org", tmp_path / "a.json") == "ok"
    assert len(calls) == 2


def test_a_reply_without_its_usual_keys_is_a_clear_error(tmp_path):
    target = tmp_path / "a.json"
    target.write_text("{}", encoding="utf-8")
    with pytest.raises(sources.SourceError, match="unexpected"):
        sources.fetch("https://example.org", target, lambda text: json.loads(text)["usd"])
    assert not target.exists()


def test_an_unusable_reply_is_not_kept_for_the_day(tmp_path, monkeypatch):
    target = tmp_path / "a.json"
    target.write_text("[]", encoding="utf-8")
    with pytest.raises(sources.SourceError):
        sources.fetch("https://example.org", target, lambda text: sources.check_rows("a", 0, {}))
    assert not target.exists()


def test_a_briefly_locked_file_is_written_on_a_later_try(tmp_path, monkeypatch):
    # On Windows a virus scanner can hold a new file for a moment.
    real, tries = pathlib.Path.replace, []

    def locked_twice(self, target):
        tries.append(target)
        if len(tries) < 3:
            raise PermissionError("locked")
        return real(self, target)

    monkeypatch.setattr(pathlib.Path, "replace", locked_twice)
    main.write_json(tmp_path / "a.json", {"ok": 1})
    assert json.loads((tmp_path / "a.json").read_text(encoding="utf-8")) == {"ok": 1}
