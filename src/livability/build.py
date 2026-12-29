"""Turn raw observations into filled series, pillar scores, overall scores and ranks."""

from __future__ import annotations

from typing import NamedTuple

import numpy as np
import pandas as pd

from livability.scoring import overall_score

PILLARS = ["health", "economy", "education", "environment", "safety_infra"]
FIRST_YEAR = 2000
GOALPOST_YEARS = (2000, 2023)
CARRY_YEARS = 3
MIN_RANKED = 40
MIN_REAL_SHARE = 0.5
JUMP_DEVIATIONS = 8


class Indicator(NamedTuple):
    pillar: str | None  # None: exported but not scored
    sign: int  # -1 means lower is better
    log: bool
    unit: str
    fixed: tuple[float, float] | None = None
    name: str = ""


INDICATORS = {
    "SP.DYN.LE00.IN": Indicator("health", 1, False, "years", (20, 85), "Life expectancy"),
    "SP.DYN.IMRT.IN": Indicator(
        "health", -1, False, "deaths per 1,000 live births", name="Infant mortality"
    ),
    "SH.XPD.CHEX.PC.CD": Indicator(
        "health", 1, True, "current US$ per person", name="Health spending"
    ),
    "SH.MED.BEDS.ZS": Indicator("health", 1, False, "beds per 1,000 people", name="Hospital beds"),
    "SH_UHC_SCI": Indicator("health", 1, False, "index", name="Health coverage"),
    # Constant prices: with current prices, inflation would look like progress.
    "NY.GDP.PCAP.PP.KD": Indicator(
        "economy", 1, True, "constant 2021 international $ per person", name="GDP per person"
    ),
    "UNDP.GNIPC": Indicator(
        "economy", 1, True, "constant PPP $ per person", name="Income per person"
    ),
    "SL.UEM.TOTL.ZS": Indicator("economy", -1, False, "% of labour force", name="Unemployment"),
    "UNDP.MYS": Indicator("education", 1, False, "years", (0, 15), "Mean years of schooling"),
    "UNDP.EYS": Indicator("education", 1, False, "years", (0, 18), "Expected years of schooling"),
    "SE.XPD.TOTL.GD.ZS": Indicator("education", 1, False, "% of GDP", name="Education spending"),
    "EN.ATM.PM25.MC.M3": Indicator(
        "environment", -1, False, "micrograms per cubic metre", name="Air pollution"
    ),
    "EN.GHG.CO2.PC.CE.AR5": Indicator(
        "environment", -1, False, "tonnes CO2e per person", name="CO2 emissions"
    ),
    "EG.ELC.ACCS.ZS": Indicator(
        "safety_infra", 1, False, "% of population", (0, 100), "Access to electricity"
    ),
    "IT.NET.USER.ZS": Indicator(
        "safety_infra", 1, False, "% of population", (0, 100), "Internet users"
    ),
    "VC.IHR.PSRC.P5": Indicator(
        "safety_infra", -1, False, "per 100,000 people", name="Homicide rate"
    ),
    "UNDP.HDI": Indicator(None, 1, False, "index 0 to 1"),
    "SP.POP.TOTL": Indicator(None, 1, False, "people"),
    "PA.NUS.GDP.PLI": Indicator(None, 1, False, "United States = 100"),
}


def fill(obs: pd.DataFrame, last_year: int) -> pd.DataFrame:
    """Interpolate between real years and carry the last value forward. Never backwards.

    Only observations up to last_year are used, so a forecast test cannot see the future.
    """
    rows = []
    seen = obs[(obs["year"] >= FIRST_YEAR) & (obs["year"] <= last_year)].dropna(subset=["value"])
    for (iso3, code), group in seen.groupby(["iso3", "indicator"], sort=True):
        real = group.set_index("year")["value"].sort_index()
        end = min(int(real.index.max()) + CARRY_YEARS, last_year)
        series = real.reindex(range(int(real.index.min()), end + 1))
        series = series.interpolate(limit_area="inside").ffill()
        for year, value in series.items():
            if year in real.index:
                status = "real"
            else:
                status = "carried" if year > real.index.max() else "interpolated"
            rows.append((iso3, code, int(year), float(value), status))
    return pd.DataFrame(rows, columns=["iso3", "indicator", "year", "value", "status"])


def drop_expired(obs: pd.DataFrame, last_year: int) -> tuple[pd.DataFrame, list[dict]]:
    """Leave out a country's scored series, in every year, once it is too old to carry.

    Dropping it only from the newest year would move the score although nothing changed.
    """
    last = obs.dropna(subset=["value"]).groupby(["iso3", "indicator"])["year"].max()
    omitted = [
        {
            "iso3": iso3,
            "indicator": code,
            "name": INDICATORS[code].name,
            "last_year": int(year),
        }
        for (iso3, code), year in last.items()
        if INDICATORS[code].pillar and year + CARRY_YEARS < last_year
    ]
    gone = {(o["iso3"], o["indicator"]) for o in omitted}
    keep = [pair not in gone for pair in zip(obs["iso3"], obs["indicator"], strict=True)]
    return obs[keep], omitted


def sudden_jumps(obs: pd.DataFrame) -> list[dict]:
    """Yearly changes far outside what is usual for the indicator. Reported, not corrected."""
    jumps = []
    for code, group in obs.dropna(subset=["value"]).groupby("indicator"):
        if INDICATORS[code].pillar is None:
            continue
        series = group.sort_values(["iso3", "year"])
        before = series.groupby("iso3")["value"].shift()
        next_year = series.groupby("iso3")["year"].diff() == 1
        change = (series["value"] - before).where(next_year)
        far = change.abs() > JUMP_DEVIATIONS * change.std()
        jumps += [
            {
                "iso3": row.iso3,
                "indicator": code,
                "name": INDICATORS[code].name,
                "year": int(row.year),
                "before": round(float(before[row.Index]), 4),
                "after": round(float(row.value), 4),
            }
            for row in series[far].itertuples()
        ]
    return jumps


def goalposts_for(spec: dict[str, Indicator], obs: pd.DataFrame) -> dict[str, list[float]]:
    """Fixed limits where the plan names them, else the 5th and 95th percentile of real values."""
    limits = {}
    window = obs[obs["year"].between(*GOALPOST_YEARS)]
    for code, item in spec.items():
        if item.pillar is None:
            continue
        if item.fixed:
            limits[code] = [float(item.fixed[0]), float(item.fixed[1])]
            continue
        values = window.loc[window["indicator"] == code, "value"].dropna()
        if len(values):
            low, high = np.percentile(values, [5, 95])
            limits[code] = [float(low), float(high)]
    return limits


def merge_limits(saved: dict[str, list[float]], obs: pd.DataFrame) -> dict[str, list[float]]:
    """Keep every saved limit, add one for each new indicator and forget retired ones."""
    fresh = goalposts_for(INDICATORS, obs)
    return {code: saved.get(code, limits) for code, limits in fresh.items()}


def indicator_score(value, low: float, high: float, *, log: bool, sign: int):
    if log:
        value, low, high = np.log(value), np.log(low), np.log(high)
    score = np.clip((value - low) / (high - low) * 100, 0, 100)
    return score if sign > 0 else 100 - score


def pillar_table(
    filled: pd.DataFrame,
    limits: dict[str, list[float]],
    countries: list[str],
    last_year: int,
    spec: dict[str, Indicator] = INDICATORS,
) -> pd.DataFrame:
    """One row per country and year, one column per pillar."""
    index = pd.MultiIndex.from_product(
        [countries, range(FIRST_YEAR, last_year + 1)], names=["iso3", "year"]
    )
    table = pd.DataFrame(index=index)
    for pillar in PILLARS:
        codes = [c for c, item in spec.items() if item.pillar == pillar and c in limits]
        columns = []
        for code in codes:
            values = filled[filled["indicator"] == code].set_index(["iso3", "year"])["value"]
            item = spec[code]
            columns.append(
                indicator_score(values.reindex(index), *limits[code], log=item.log, sign=item.sign)
            )
        if not columns:
            table[pillar] = np.nan
            continue
        scores = pd.concat(columns, axis=1)
        needed = (len(codes) + 1) // 2
        table[pillar] = scores.mean(axis=1).where(scores.count(axis=1) >= needed)
    return table


def score_table(pillars: pd.DataFrame, weights: dict[str, float]) -> pd.DataFrame:
    """Add the overall score and the rank within each year."""
    table = pillars.round(4).copy()
    table["overall"] = [
        overall_score({p: None if pd.isna(row[p]) else row[p] for p in PILLARS}, weights)
        for row in table[PILLARS].to_dict("records")
    ]
    table["overall"] = table["overall"].astype(float)
    table["rank"] = table.groupby(level="year")["overall"].rank(ascending=False, method="min")
    return table


def headline_year(scored: pd.DataFrame, filled: pd.DataFrame) -> int:
    """Latest year with enough ranked countries whose scores rest mostly on real values."""
    used = filled[filled["indicator"].map(lambda code: INDICATORS[code].pillar is not None)]
    real = (used["status"] == "real").groupby(used["year"]).mean()
    years = scored.index.get_level_values("year")
    return latest_year(scored[years.isin(real[real >= MIN_REAL_SHARE].index)])


def latest_year(scored: pd.DataFrame) -> int:
    counts = scored["overall"].notna().groupby(level="year").sum()
    enough = counts[counts >= MIN_RANKED]
    if enough.empty:
        raise ValueError(f"No year has a score for at least {MIN_RANKED} countries")
    return int(enough.index.max())
