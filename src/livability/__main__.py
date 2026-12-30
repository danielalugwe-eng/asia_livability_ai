"""python -m livability refresh [--country SYR] | money | places | climate | approve SYR   (with PYTHONPATH=src)"""

from __future__ import annotations

import argparse
import json
import sys
import time
from datetime import date
from pathlib import Path

import yaml
from jsonschema import Draft202012Validator, FormatChecker

from livability import build, forecast, sources
from livability import climate as weather
from livability import money as prices
from livability import places as spots

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "web" / "public" / "data"
CACHE = ROOT / "data" / "cache"
# The facts a country page shows. Money has its own file with newer figures.
SHOWN_FACTS = ("capital", "population", "area_km2", "languages", "hdi")
GOALPOSTS = ROOT / "config" / "goalposts.json"


def validate(name: str, data) -> None:
    schema = json.loads((ROOT / "schemas" / f"{name}.schema.json").read_text(encoding="utf-8"))
    Draft202012Validator(schema, format_checker=FormatChecker()).validate(data)


def last_good(path: Path) -> dict | None:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def write_json(path: Path, data) -> None:
    text = json.dumps(data, separators=(",", ":"), allow_nan=False)
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(".tmp")
    temp.write_text(text + "\n", encoding="utf-8", newline="\n")
    for wait in (0.1, 0.5, 2, None):  # Windows can lock a new file for a moment
        try:
            temp.replace(path)
            return
        except PermissionError:
            if wait is None:
                raise
            time.sleep(wait)


def load_goalposts(obs) -> dict:
    """Calculated once, then reused so a refresh never moves the scale."""
    old = json.loads(GOALPOSTS.read_text(encoding="utf-8")) if GOALPOSTS.exists() else {}
    limits = build.merge_limits(old.get("limits", {}), obs)
    if limits == old.get("limits"):
        return old
    saved = {"version": date.today().isoformat(), "limits": limits}
    GOALPOSTS.parent.mkdir(exist_ok=True)
    GOALPOSTS.write_text(json.dumps(saved, indent=2) + "\n", encoding="utf-8", newline="\n")
    return saved


def refresh(out: Path, cache: Path, only: str | None) -> None:
    cfg = yaml.safe_load((ROOT / "config.yaml").read_text(encoding="utf-8"))
    countries, weights = list(cfg["countries"]), cfg["pillar_weights"]
    if only:
        if only not in countries:
            raise sources.SourceError(f"Unknown country code: {only}")
        # Sources are one file per indicator, so drop today's copies and fetch them again.
        for path in sources.cache_files(cache):
            path.unlink(missing_ok=True)
    obs, counts = sources.collect(countries, cache)
    obs, rejected = sources.check_values(obs, countries)
    goal = load_goalposts(obs)
    jumps = build.sudden_jumps(obs)
    end = int(
        obs.loc[obs["indicator"].map(lambda c: build.INDICATORS[c].pillar).notna(), "year"].max()
    )
    obs, omitted = build.drop_expired(obs, end)
    filled = build.fill(obs, end)
    scored = build.score_table(build.pillar_table(filled, goal["limits"], countries, end), weights)
    latest = build.latest_year(scored)

    def clean(value):
        return None if value != value else float(value)

    scores = [
        {
            "iso3": iso3,
            "year": int(year),
            "pillars": {p: clean(row[p]) for p in build.PILLARS},
            "overall": clean(row["overall"]),
            "rank": None if row["rank"] != row["rank"] else int(row["rank"]),
        }
        for (iso3, year), row in zip(scored.index, scored.to_dict("records"), strict=True)
    ]
    indicators = [
        {
            "iso3": r.iso3,
            "year": r.year,
            "indicator": r.indicator,
            "value": round(r.value, 4),
            "unit": build.INDICATORS[r.indicator].unit,
            "status": r.status,
            "source": "UNDP HDR 2026" if r.indicator.startswith("UNDP.") else "World Bank",
        }
        for r in filled.itertuples()
    ]
    forecasts, report = forecast.run(obs, goal["limits"], countries, weights, latest)
    manifest = {
        "build_date": date.today().isoformat(),
        "latest_year": latest,
        "goalpost_version": goal["version"],
        "sample": False,
        "sources": sources.SOURCES,
        "countries": cfg["countries"],
        "forecast_test": {
            "method": report["chosen"],
            "range_coverage": report["range_coverage"],
            "average_error": report["average_error"],
            "tested_from": report["tested_from"],
        },
    }
    quality = {"omitted": omitted, "rejected": rejected, "jumps": jumps}
    files = {
        "scores/scores.json": ("scores", scores),
        "scores/indicators.json": ("indicators", indicators),
        "forecasts/forecasts.json": ("forecasts", forecasts),
        "quality.json": ("quality", quality),
        "manifest.json": ("manifest", manifest),
        "money.json": ("money", prices.collect(cache, last_good(out / "money.json"))),
    }
    for name, data in files.values():  # check everything before replacing anything
        validate(name, data)
    for path, (_, data) in files.items():
        write_json(out / path, data)
    write_json(cache / "rowcounts.json", counts)
    ranked = sum(1 for r in scores if r["year"] == latest and r["overall"] is not None)
    print(f"Left out {len(omitted)} old series, {len(rejected)} zeros; {len(jumps)} sudden jumps")
    print(f"Headline year {latest}: {ranked} of {len(countries)} countries")
    print("Forecast test:", json.dumps(report))


def money(out: Path, cache: Path) -> None:
    """Exchange rates and the cost of living. Quick, so it can run far more often than refresh."""
    data = prices.collect(cache, last_good(out / "money.json"))
    validate("money", data)
    write_json(out / "money.json", data)
    known = {
        key: sum(row[key] is not None for row in data["countries"])
        for key in ("rate", "prices", "inflation", "food")
    }
    print(f"Rates of {data['rates_date']}. Countries with a figure: {json.dumps(known)}")


def places(out: Path, cache: Path) -> None:
    """Cities and airports. They change slowly, so a few times a year is enough."""
    path = out / "places.json"
    data = spots.collect(cache, last_good(path))
    validate("places", data)
    write_json(path, data)
    cities, airports = (sum(map(len, data[kind].values())) for kind in ("cities", "airports"))
    print(f"{cities} cities, {airports} airports in {len(data['airports'])} countries,")
    print(f"and {len(data['elsewhere'])} large airports elsewhere")


def climate(out: Path, cache: Path) -> None:
    """Usual weather by month. Run it after places, because it follows that list."""
    listed = last_good(out / "places.json")
    if not listed:
        raise sources.SourceError("Run places first")
    files = weather.collect(cache, listed)
    for data in files.values():
        validate("climate", data)
    for iso3, data in files.items():
        write_json(out / "climate" / f"{iso3}.json", data)
    print(f"{sum(len(data['places']) for data in files.values())} places in {len(files)} countries")


def approve(out: Path, iso3: str) -> None:
    path = out / "countries" / f"{iso3}.json"
    if not path.exists():
        raise sources.SourceError(f"No country file: {path}")
    country = json.loads(path.read_text(encoding="utf-8"))
    for part in [
        country["history"],
        country["analysis"],
        *country["fun_facts"],
        *country["places"],
        *(fact for key, fact in country["facts"].items() if key in SHOWN_FACTS),
    ]:
        part["status"] = "approved"
    validate("country", country)
    write_json(path, country)
    print(f"Approved the draft text for {iso3}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="livability")
    commands = parser.add_subparsers(dest="command", required=True)
    run = commands.add_parser("refresh")
    run.add_argument("--country")
    cost = commands.add_parser("money")
    where = commands.add_parser("places")
    sky = commands.add_parser("climate")
    ok = commands.add_parser("approve")
    ok.add_argument("country")
    for command in (run, cost, where, sky, ok):
        command.add_argument("--out", type=Path, default=OUT)
        command.add_argument("--cache", type=Path, default=CACHE)
    args = parser.parse_args(argv)
    try:
        if args.command == "refresh":
            refresh(args.out, args.cache, args.country)
        elif args.command == "money":
            money(args.out, args.cache)
        elif args.command == "places":
            places(args.out, args.cache)
        elif args.command == "climate":
            climate(args.out, args.cache)
        else:
            approve(args.out, args.country)
    except (sources.SourceError, ValueError) as exc:
        print(f"Stopped, the last good files are unchanged: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
