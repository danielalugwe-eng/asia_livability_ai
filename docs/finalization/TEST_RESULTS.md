# Test results

Run on 2026-12-29 on Windows 11 (Python 3.11.13, Node 24.11.1), in the working folder. A clean install from
`requirements-dev.txt` is **not tested**. CI has not run, because nothing was pushed.

| ID | What was checked | Command | Actual | Result |
|---|---|---|---|---|
| R1 | Pipeline, scoring, forecast and schema rules | `pytest` | 58 passed | PASS |
| R2 | Site logic, and Python and site scores agree on every row | `npm test` | 24 passed | PASS |
| R3 | Public and preview builds, with type check | `npm run build`, `npm run build:preview` | No errors | PASS |
| R4 | All screens at 390 and 1280 pixels, accessibility, globe | `npm run e2e` | 40 passed | PASS |
| R5 | Archived app still works beside the new code | `pytest` on 3 of its 4 test files, commit `9b9325f` | 15 passed | PASS |
| R6 | Live refresh from the World Bank and UNDP | `python -m livability refresh` | 46 countries ranked in 2025 | PASS on the third try; two earlier runs stopped on timeouts and kept the old files |

## The globe (T21)

| Requirement | Evidence |
|---|---|
| Same score and rank as the list, also after moving a slider | Browser test |
| A click picks the country under the pointer | Browser test: 15 countries, each checked by name |
| A finger tap does too | Browser test with phone touch: 1 country |
| Play moves through the years and stops at the newest; one step per press with reduced motion | Browser tests |
| Falls back to the flat map without 3D graphics | Browser test |
| Height starts at zero and is proportional to the score | Unit test |
| Score colours get lighter at every step, at least 3:1 against the sea | Unit test, with the sea colour measured on screen |
| Pictures | `evidence/T21-globe/` |

First visit, compressed: 243 kB main script, 255 kB for the globe, 197 kB of indicator data.

**Not tested:** a real phone, Safari or Firefox, a real screen reader, and speed on a slow device. The keyboard can use
the buttons, the country list and the ranking, but cannot move across the globe itself. North Korea lies flat behind
the taller South Korea, so it is easier to choose from the list.
