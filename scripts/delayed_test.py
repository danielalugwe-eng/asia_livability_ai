"""Repeat the forecast test under today's conditions, where the newest figures are 1 to 3 years old.

The normal test starts each past forecast from figures that were published later. Here every series
is cut off by the delay it has now. Run: PYTHONPATH=src python scripts/delayed_test.py
"""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
import yaml

from livability import build, forecast

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "web" / "public" / "data"


def main() -> None:
    rows = pd.DataFrame(json.loads((DATA / "scores/indicators.json").read_text(encoding="utf-8")))
    scored = rows["indicator"].map(lambda code: build.INDICATORS[code].pillar is not None)
    real = rows[scored & (rows["status"] == "real")][["iso3", "indicator", "year", "value"]]
    latest = json.loads((DATA / "manifest.json").read_text(encoding="utf-8"))["latest_year"]
    limits = json.loads((ROOT / "config/goalposts.json").read_text(encoding="utf-8"))["limits"]
    config = yaml.safe_load((ROOT / "config.yaml").read_text(encoding="utf-8"))
    countries, weights = list(config["countries"]), config["pillar_weights"]

    series = ["iso3", "indicator"]
    delay = latest - real.groupby(series)["year"].transform("max")
    filled = build.fill(real, latest)
    observed = filled[filled["status"] != "carried"]
    pillars = build.pillar_table(observed, limits, countries, latest)
    truth = build.score_table(pillars, weights)["overall"]
    found = []
    for origin in forecast.ORIGINS:
        known = real[real["year"] <= origin - delay]
        fair = forecast.same_indicators(filled, build.fill(real, origin), origin)
        for method, table in forecast.predict(known, limits, countries, weights, origin).items():
            error = (truth.reindex(table.index) - table["overall"]).dropna()
            found += [
                (method, origin, year - origin, iso3, e)
                for (iso3, year), e in error.items()
                if (iso3, year) in fair
            ]
    errors = pd.DataFrame(found, columns=["method", "origin", "horizon", "iso3", "error"])
    normal = forecast.backtest(real, limits, countries, weights, latest)
    for name, table in (("Normal test", normal), ("Delayed test", errors)):
        chosen, average, first = forecast.select(table)
        share, count = forecast.coverage(table[table["method"] == chosen])
        text = ", ".join(f"{method} {value:.2f}" for method, value in sorted(average.items()))
        print(f"{name} from {first}: chosen {chosen}; average error: {text};")
        print(f"  range held {share:.0%} of {count} times")


if __name__ == "__main__":
    main()
