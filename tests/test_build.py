"""Gap filling, indicator scoring, pillar and rank rules, and the source guard."""

from __future__ import annotations

import pathlib
import sys

import pandas as pd
import pytest

sys.path.append(str(pathlib.Path(__file__).parent.parent / "src"))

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
        "iso3,hdi_2000,hdi_rank_2000,hdi_f_2000,mys_2000,mys_f_2000,eys_2000,eys_m_2000\n"
        "AAA,0.5,90,0.4,6.0,5.0,10.0,11.0\n"
    )
    got = sources.parse_undp(text, ["AAA"])
    assert {code: [row[3] for row in rows] for code, rows in got.items()} == {
        "UNDP.HDI": [0.5],
        "UNDP.MYS": [6.0],
        "UNDP.EYS": [10.0],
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
