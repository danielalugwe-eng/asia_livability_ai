"""Build web/src/assets/globe.json from the Natural Earth 1:50m countries file (public domain).

    python scripts/build_shapes.py ne_50m_admin_0_countries.geojson

Coastlines are simplified so that blocks look smooth. Borders are cut into the pieces that two
countries share and each piece is simplified once, so neighbours still fit together.
"""

from __future__ import annotations

import json
import sys
from collections import defaultdict
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
TOLERANCE = 0.12  # degrees
SMALLEST = 0.02  # square degrees; keeps Gaza (0.03). A country always keeps its largest piece


def area(ring) -> float:
    pairs = zip(ring, ring[1:] + ring[:1], strict=True)
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in pairs)) / 2


def simplify(line, tolerance):
    """Douglas-Peucker, without recursion."""
    keep, stack = {0, len(line) - 1}, [(0, len(line) - 1)]
    while stack:
        first, last = stack.pop()
        (ax, ay), (bx, by) = line[first], line[last]
        dx, dy = bx - ax, by - ay
        length = (dx * dx + dy * dy) ** 0.5
        far, at = 0.0, None
        for i in range(first + 1, last):
            x, y = line[i][0] - ax, line[i][1] - ay
            away = abs(x * dy - y * dx) / length if length else (x * x + y * y) ** 0.5
            if away > far:
                far, at = away, i
        if at is not None and far > tolerance:
            keep.add(at)
            stack += [(first, at), (at, last)]
    return [line[i] for i in sorted(keep)]


def main(source: str) -> None:
    ours = set(yaml.safe_load((ROOT / "config.yaml").read_text(encoding="utf-8"))["countries"])
    rings = []  # (country, polygon number, points without the repeated last one)
    for feature in json.loads(Path(source).read_text(encoding="utf-8"))["features"]:
        names = feature["properties"]
        code = names["ISO_A3_EH"] if names["ISO_A3_EH"] in ours else names["ADM0_A3"]
        shape = feature["geometry"]
        polygons = [shape["coordinates"]] if shape["type"] == "Polygon" else shape["coordinates"]
        for polygon in polygons:
            number = len(rings)
            rings += [
                (code, number, [(round(p[0], 3), round(p[1], 3)) for p in ring[:-1]])
                for ring in polygon
            ]
    around = defaultdict(set)
    for _, _, ring in rings:
        for i, point in enumerate(ring):
            around[point] |= {ring[i - 1], ring[(i + 1) % len(ring)]}
    corners = {point for point, near in around.items() if len(near) > 2}

    done: dict[tuple, list] = {}

    def piece(line):
        """Simplify a stretch the same way whichever country asks."""
        flip = line[0] > line[-1] or (line[0] == line[-1] and line[1] > line[-2])
        key = tuple(reversed(line)) if flip else tuple(line)
        if key not in done:
            done[key] = simplify(key, TOLERANCE)
        return done[key][::-1] if flip else done[key]

    result = defaultdict(lambda: defaultdict(list))
    for code, number, ring in rings:
        starts = [i for i, point in enumerate(ring) if point in corners]
        if not starts:  # an island: cut at two far points so that it cannot collapse
            low = ring.index(min(ring))
            starts = sorted({low, ring.index(max(ring))})
        out = []
        for a, b in zip(starts, starts[1:] + [starts[0] + len(ring)], strict=True):
            out += piece([ring[i % len(ring)] for i in range(a, b + 1)])[:-1]
        # A very small island can lose its shape. Keep its original points instead.
        result[code][number].append(out if len(out) > 2 else ring)

    def pieces(code):
        kept = [[r for r in polygon if len(r) > 2] for polygon in result[code].values()]
        kept = sorted((p for p in kept if p), key=lambda p: -area(p[0]))
        return [p for i, p in enumerate(kept) if i == 0 or area(p[0]) >= SMALLEST]

    missing = ours - {code for code in result if pieces(code)}
    if missing:
        raise SystemExit(f"No usable shape for {sorted(missing)}")
    globe = {
        "asia": {code: pieces(code) for code in sorted(ours)},
        "rest": [p for code in sorted(set(result) - ours) for p in pieces(code)],
    }
    target = ROOT / "web" / "src" / "assets" / "globe.json"
    target.write_text(
        json.dumps(globe, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n"
    )
    count = sum(
        len(r) for group in [*globe["asia"].values(), globe["rest"]] for p in group for r in p
    )
    print(
        f"{len(globe['asia'])} countries, {len(globe['rest'])} other pieces, {count} points, {target.stat().st_size // 1024} KB"
    )


if __name__ == "__main__":
    main(sys.argv[1])
