"""Generated travel, route, visa, safety and readiness data must not come back."""

from __future__ import annotations

import pathlib
import sys

ROOT = pathlib.Path(__file__).parent.parent
sys.path.append(str(ROOT / "app"))

GENERATED_KEYS = {
    "tourist_spots",
    "fastest_routes",
    "transport_internal",
    "move_readiness",
    "data_quality",
}


def test_profiles_carry_no_generated_data():
    from country_profiles import COUNTRY_PROFILES

    found = {key for profile in COUNTRY_PROFILES.values() for key in GENERATED_KEYS & set(profile)}
    assert not found, f"Generated sections still present: {sorted(found)}"
