"""The one place where pillar scores are combined into an overall score."""

from __future__ import annotations

from collections.abc import Mapping


def overall_score(
    pillars: Mapping[str, float | None],
    weights: Mapping[str, float],
    minimum: int = 4,
) -> float | None:
    """Weighted average of the available pillars, or None when too few have data."""
    if any(weight < 0 for weight in weights.values()):
        raise ValueError("Weights cannot be negative")
    ready = {name: value for name, value in pillars.items() if value is not None}
    total = sum(weights[name] for name in ready)
    if len(ready) < minimum or total <= 0:
        return None
    return sum(value * weights[name] for name, value in ready.items()) / total
