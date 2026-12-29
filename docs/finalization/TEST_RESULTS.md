# Test results

Run on 2026-12-29 in a fresh copy of commit `9b9325f` on Windows 11 (Python 3.11.13, Node 24.11.1).
The web packages were installed fresh with `npm ci`. The Python tests used the existing environment, so
a clean install from `requirements-dev.txt` is **not tested**. CI has not run, because nothing was pushed.

| ID | What was checked | Command | Expected | Actual | Result |
|---|---|---|---|---|---|
| R1 | Pipeline, scoring, forecast and schema rules | `pytest` | All pass | 51 passed | PASS |
| R2 | Site logic, and Python and site scores agree on every row | `npm test` | All pass | 12 passed | PASS |
| R3 | Public and preview builds, with type check | `npm run build`, `npm run build:preview` | No errors | No errors | PASS |
| R4 | All screens at 390 and 1280 pixels, accessibility, errors, 3D map | `npm run e2e` | All pass | 34 passed | PASS |
| R5 | Archived app still works beside the new code | `pytest` on 3 of its 4 test files | All pass | 15 passed | PASS |
| R6 | Live refresh from the World Bank | `python -m livability refresh` | New files | Two runs stopped on timeouts and kept the old files | FAIL (source slow) |
| R7 | Refresh from downloads of 25 December plus one new series | same, with `--cache` | New files | 46 countries ranked in 2024 | PASS |

After R6, three tries per file were added. The live refresh was **not** repeated. The 14 files that did
arrive on 29 December held the same values as the earlier downloads.

## 3D map (T19)

| Requirement | Evidence |
|---|---|
| Same score and rank as the list, also after moving a slider | Browser test; repeated 5 times |
| Pick a country by click, by finger tap or from a list | Browser tests, one with phone touch |
| Falls back to the flat map without 3D graphics | Browser test |
| Loads only when opened | Browser test; 246 kB compressed |
| Block height starts at zero and is proportional to the score | Unit test |
| Pictures | `evidence/T19-3d-map/` |

Not tested: a real phone, Safari or Firefox, losing 3D graphics while the map is open, and speed on a slow device.
The keyboard can use the buttons, the country list and the ranked list, but cannot move across the map itself.
