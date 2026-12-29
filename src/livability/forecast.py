"""Forecast each pillar five years ahead and test the methods on the past only."""

from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge

from livability import build

HORIZON = 5
ORIGINS = range(2012, 2023)
DAMPING = 0.8
MIN_GAIN = 0.05
TEST_YEARS = 5


def no_change(series: pd.Series, horizon: int) -> list[float]:
    return [float(series.iloc[-1])] * horizon


def damped_trend(series: pd.Series, horizon: int) -> list[float]:
    """Last five years' slope, fading each year."""
    recent = series.iloc[-5:]
    slope = float(np.polyfit(recent.index, recent.to_numpy(), 1)[0]) if len(recent) > 1 else 0.0
    steps = np.cumsum([DAMPING ** (h + 1) for h in range(horizon)])
    return [float(np.clip(series.iloc[-1] + slope * s, 0, 100)) for s in steps]


def _features(wide: pd.DataFrame, year: int) -> pd.DataFrame:
    """Level and recent changes of each country's pillar, known at the end of `year`."""
    now = wide[year]
    return pd.DataFrame(
        {
            "level": now,
            "one_year": now - wide.get(year - 1, now),
            "five_year": now - wide.get(year - 5, now),
        }
    ).dropna()


def ridge(wide: pd.DataFrame, origin: int, horizon: int) -> pd.DataFrame:
    """Predict the change h years ahead, trained only on changes that ended by `origin`."""
    out = pd.DataFrame(index=_features(wide, origin).index)
    for h in range(1, horizon + 1):
        inputs, targets = [], []
        for year in (y for y in wide.columns if y + h <= origin):
            x = _features(wide, year)
            change = (wide[year + h] - wide[year]).reindex(x.index).dropna()
            inputs.append(x.loc[change.index])
            targets.append(change)
        now = _features(wide, origin)
        if not inputs or not len(pd.concat(inputs)):
            out[h] = now["level"]
            continue
        model = Ridge(alpha=10.0).fit(pd.concat(inputs), pd.concat(targets))
        out[h] = np.clip(now["level"] + model.predict(now), 0, 100)
    return out


def predict(obs, limits, countries, weights, origin: int) -> dict[str, pd.DataFrame]:
    """Overall score per method for each country and year after `origin`."""
    pillars = build.pillar_table(build.fill(obs, origin), limits, countries, origin)
    methods = {"no_change": {}, "damped_trend": {}, "ridge": {}}
    for pillar in build.PILLARS:
        wide = pillars[pillar].unstack("year")
        by_ridge = ridge(wide, origin, HORIZON)
        for name in methods:
            values = pd.DataFrame(np.nan, index=wide.index, columns=range(1, HORIZON + 1))
            for iso3, series in wide.iterrows():
                if pd.isna(series.get(origin)):
                    continue
                if name == "ridge":
                    if iso3 in by_ridge.index:
                        values.loc[iso3] = by_ridge.loc[iso3].to_numpy()
                else:
                    method = no_change if name == "no_change" else damped_trend
                    values.loc[iso3] = method(series.dropna(), HORIZON)
            methods[name][pillar] = values.stack(future_stack=True)
    result = {}
    for name, columns in methods.items():
        table = pd.DataFrame(columns)
        table.index = table.index.set_levels(table.index.levels[1] + origin, level=1)
        table.index.names = ["iso3", "year"]
        result[name] = build.score_table(table, weights)[["overall"]]
    return result


def choose_method(errors: dict[str, float]) -> str:
    """Keep "no change" unless another method is at least 5% more accurate."""
    best = min(errors, key=errors.get)
    return best if errors[best] <= errors["no_change"] * (1 - MIN_GAIN) else "no_change"


def interval(middle: float, past_errors: list[float]) -> tuple[float | None, float | None]:
    """80% range from the 10th and 90th percentile of past errors (actual minus forecast)."""
    if not len(past_errors):
        return None, None
    low, high = np.percentile(past_errors, [10, 90])
    return float(np.clip(middle + low, 0, 100)), float(np.clip(middle + high, 0, 100))


def same_indicators(truth: pd.DataFrame, start: pd.DataFrame, origin: int) -> set[tuple]:
    """Country-years whose observed indicators are exactly those the forecast started from.

    Otherwise the "error" would mostly measure a change of ingredients, not of the country.
    """

    def sets(frame: pd.DataFrame, by: list[str]) -> pd.Series:
        scored = frame["indicator"].map(lambda code: build.INDICATORS[code].pillar is not None)
        return frame[scored.astype(bool)].groupby(by)["indicator"].agg(frozenset)

    at_start = sets(start[start["year"] == origin], ["iso3"])
    seen = truth[(truth["status"] != "carried") & (truth["year"] > origin)]
    return {
        (iso3, int(year))
        for (iso3, year), codes in sets(seen, ["iso3", "year"]).items()
        if codes == at_start.get(iso3)
    }


def select(errors: pd.DataFrame) -> tuple[str, dict[str, float], int]:
    """Choose the method on earlier years and report its error on the last five."""
    year = errors["origin"] + errors["horizon"]
    first_test_year = int(year.max()) - TEST_YEARS + 1
    size = errors.assign(size=errors["error"].abs())

    def average(rows: pd.DataFrame) -> dict[str, float]:
        return rows.groupby("method")["size"].mean().to_dict()

    chosen = choose_method(average(size[year < first_test_year]))
    return chosen, average(size[year >= first_test_year]), first_test_year


def backtest(obs, limits, countries, weights, last_year: int) -> pd.DataFrame:
    """Errors of every method from each past starting year."""
    truth_fill = build.fill(obs, last_year)
    observed = truth_fill[truth_fill["status"] != "carried"]  # carried values flatter no change
    truth = build.score_table(build.pillar_table(observed, limits, countries, last_year), weights)[
        "overall"
    ]
    rows = []
    for origin in ORIGINS:
        fair = same_indicators(truth_fill, build.fill(obs, origin), origin)
        for name, table in predict(obs, limits, countries, weights, origin).items():
            error = (truth.reindex(table.index) - table["overall"]).dropna()
            rows += [
                (name, origin, year - origin, iso3, e)
                for (iso3, year), e in error.items()
                if (iso3, year) in fair
            ]
    return pd.DataFrame(rows, columns=["method", "origin", "horizon", "iso3", "error"])


def coverage(errors: pd.DataFrame) -> tuple[float | None, int]:
    """Share of actual values inside a range built only from errors known at the time."""
    hits = total = 0
    for (origin, horizon), group in errors.groupby(["origin", "horizon"]):
        known = errors[(errors["horizon"] == horizon) & (errors["origin"] + horizon <= origin)]
        if not len(known):
            continue
        low, high = np.percentile(known["error"], [10, 90])
        hits += int(group["error"].between(low, high).sum())
        total += len(group)
    return (hits / total if total else None), total


def run(obs, limits, countries, weights, last_year: int) -> tuple[list[dict], dict]:
    """Forecast rows for export, plus a report on how the methods did."""
    errors = backtest(obs, limits, countries, weights, last_year)
    chosen, mae, tested_from = select(errors)
    used = errors[errors["method"] == chosen]
    share, tested = coverage(used)
    table = predict(obs, limits, countries, weights, last_year)[chosen]["overall"]
    rows = []
    for (iso3, year), middle in table.items():
        past = used.loc[used["horizon"] == year - last_year, "error"].to_list()
        known = not pd.isna(middle)
        low, high = interval(middle, past) if known else (None, None)
        rows.append(
            {
                "iso3": iso3,
                "year": int(year),
                "middle": round(float(middle), 4) if known else None,
                "low": None if low is None else round(low, 4),
                "high": None if high is None else round(high, 4),
                "method": chosen,
                "past_error": round(float(np.mean(np.abs(past))), 4) if known and past else None,
            }
        )
    report = {
        "average_error": mae,
        "chosen": chosen,
        "range_coverage": share,
        "range_tests": tested,
        "tested_from": tested_from,
    }
    return rows, report
