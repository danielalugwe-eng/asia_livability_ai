# Test results

Run on 2026-12-29 on Windows 11 (Python 3.11.13, Node 24.11.1), in the working folder. A clean install from
`requirements-dev.txt`, in a fresh download of `main`, passed the same 95 Python tests.

| ID | What was checked | Command | Actual | Result |
|---|---|---|---|---|
| R1 | Pipeline, scoring, forecast and schema rules | `pytest` | 95 passed | PASS |
| R2 | Site logic, and Python and site scores agree on every row | `npm test` | 57 passed | PASS |
| R3 | Public and preview builds, with type check | `npm run build`, `npm run build:preview` | No errors | PASS |
| R4 | All screens at 390 and 1280 pixels, accessibility, globe | `npm run e2e` | 70 of 70 passed in one run (Chromium) | PASS |
| R4b | Front page, Play, airport entry and Compare in Firefox 162 and WebKit 27 on Windows | One-time browser script | No black sea in 3 and 6 loads, no console message | PASS |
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
| Every suggestion has a reason for and against, with its rank | Unit test |
| The warning is on the page, the copy and the print | Unit and browser tests |
| All 47 have cities; 46 have airports; no code twice | Unit test on the real file |
| Every place lies inside its map (5 countries, small and large) | Browser test |
| Distances within 1% of published ones for 3 pairs | Unit test |
| "Dubai" never means Dublin, and "goa" never means Genoa | Unit and browser tests |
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

**Not tested:** a real phone, real Safari, a real screen reader, and speed on a slow device. The keyboard can use
the buttons, the country list and the ranking, but cannot move across the globe itself. North Korea lies flat behind
the taller South Korea, so it is easier to choose from the list.

## After the reviews before publishing

An earlier full run had two failures, both solved before the run in R4: the Japan page was still loading after 5 seconds while other programs used the
computer; and one test loaded pictures in a way the new content policy refuses, so the test was changed, not the policy.

| Requirement | Evidence |
|---|---|
| The 3D globe opens again after the flat map | Browser test that failed before the fix |
| A broken money file never stops the scores | Browser test |
| Keyboard focus stays in place after "Not for me" and "Close" | Browser test |
| The browser refuses files from other sites | Browser test that listens for the refusal |
| Every real country text would be hidden if it were a draft | Unit test |
| A weak topic is never listed as a strength | Unit test |
| Forecast under today's delays | `scripts/delayed_test.py`: ridge 1.48, no change 2.14 |

## Places, weather, life, limits and money (2026-12-30)

| Requirement | Evidence |
|---|---|
| A place card shows the official advice for the country, however the place is spelled | Browser test with Kabul, Mosul and Davao |
| Weather agrees with a second source | `scripts/check_climate.py`: 20 places, average difference 0.4 to 1.6 °C |
| A pasted list is read as people write it, and an unclear name is asked back | Unit tests with 17 lists, 7 places outside the site and 10 unclear names |
| A place that a warning may cover is never called a match | Unit tests with 14 places, and a browser test |
| Missing weather, prices or warnings are said, never counted as a match | Unit and browser tests |
| The calculator goes from any currency to any other, and gives no result without a reliable rate | Unit and browser tests |
| All new screens at 390 and 1280 pixels: no errors, no overflow, no serious accessibility fault | Browser tests with axe |

Full run before release on 2026-12-30: 121 Python tests, 169 site tests and 107 of 107 browser tests passed (Chromium, one at a time, 8.8 minutes). Not checked: a real phone, real Safari, a screen reader.

Run the browser suite with nothing else heavy open. Three tests at a time overloaded this computer: six old screens did not load within five seconds.

## Food and logo (2026-12-30)

124 Python tests and 171 site tests passed. Browser tests: 108 of 109 passed in the full run. One failed because the test looked at the old page during the first 80 milliseconds after a click. The test now waits for the new page, and passed five times in a row. The full run was not repeated, because only that test changed.

Two separate AI reviewers checked 469 food facts against their sources: 101 were corrected and 57 removed. Not checked: the illness text by a health professional.

## Fair words (2026-12-30)

133 Python tests, 171 site tests and 109 of 109 browser tests passed (Chromium, two at a time, 10.5 minutes).

The ethics and compliance agent read every text about the countries. Its first answer was "not accepted": some softer texts hid dangers to life. After the corrections it accepted them. Then the order of the advice changed for China, North Korea, Singapore and Georgia, as it had asked; the words stayed the same. Details and what it did not check: `../../compliance/VERDICT.md`.
