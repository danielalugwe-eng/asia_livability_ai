# Test results

Run on 2026-12-29 on Windows 11 (Python 3.11.13, Node 24.11.1), in the working folder. A clean install from
`requirements-dev.txt` is **not tested**. CI has not run, because nothing was pushed.

| ID | What was checked | Command | Actual | Result |
|---|---|---|---|---|
| R1 | Pipeline, scoring, forecast and schema rules | `pytest` | 80 passed | PASS |
| R2 | Site logic, and Python and site scores agree on every row | `npm test` | 49 passed | PASS |
| R3 | Public and preview builds, with type check | `npm run build`, `npm run build:preview` | No errors | PASS |
| R4 | All screens at 390 and 1280 pixels, accessibility, globe | `npm run e2e` | 58 passed | PASS |
| R5 | Archived app still works beside the new code | `pytest` on 3 of its 4 test files, commit `9b9325f` | 15 passed | PASS |
| R6 | Live refresh from the World Bank and UNDP | `python -m livability refresh` | 46 countries ranked in 2025 | PASS on the third try; two earlier runs stopped on timeouts and kept the old files |
| R7 | All 47 country cards in the preview build: picture loads, 3 landmarks, history, money lines | One-time browser script | 47 of 47 | PASS |

## Stories, compare and money (T22 to T24)

| Requirement | Evidence |
|---|---|
| Every country has a sourced history and 3 credited landmark photos | Unit test on the real files |
| The public build shows no draft text or picture | Browser test |
| 2, 3 or 4 boxes exactly, no country twice, kept after a reload | Browser test |
| A doubtful exchange rate stops the run or carries a note | Unit tests |
| Scores and forecasts did not change | Files compared before and after a refresh |
| Pictures | `evidence/T22-country-stories/` |

Not checked: the histories by a second reader, and the rates against each central bank.

Earlier browser runs of this work failed. Two tests counted headings in both Compare tables, and one read the setting in
the same instant as the click; those tests were corrected. The Japan page also timed out, because the globe started before
the text had loaded. The small globe now waits for the text. That run then passed 45 of 45; with the later features there are now 58.

## Find my three, places and distance (T27, T28)

| Requirement | Evidence |
|---|---|
| Weights, price limit and "Not for me" change the list; the list can be compared | Unit and browser tests |
| Every suggestion has a reason for and against, with rank and year | Unit test |
| The warning is on the page, the copy and the print | Unit and browser tests |
| All 47 have cities; 46 have airports; no code twice | Unit test on the real file |
| Every place lies inside its map (5 countries, small and large) | Browser test |
| Distances within 1% of published ones for 3 pairs | Unit test |
| No distance is ever shown for another airport than the one typed | Browser test |
| Pictures | `evidence/T27-T28-find-and-places/` |

Known gap: Narita airport is found by "Narita" or "NRT", not by "Tokyo", because the source lists its town as Narita.

Not checked: single cities and airports against a second source, the flying-time range against many real flights, and
whether 5 people find it useful.

## Country names (T26)

| Requirement | Evidence |
|---|---|
| No two names touch, on both maps at 390 and 1280 pixels | Browser test |
| The chosen name always shows, also for Bahrain (smallest) and North Korea (no score) | Browser test |
| Letters arrive one by one; no movement with reduced motion | Browser test |
| Names stay clear of buttons and edges | Unit test |
| Pictures | `evidence/T26-names/` |

Small countries show their name after zooming in, pointing at them or choosing them.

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
