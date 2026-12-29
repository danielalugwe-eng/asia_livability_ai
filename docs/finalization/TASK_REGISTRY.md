# Task registry

Loop for each task: research, build, independent QA, correct, re-test, close. After two failed
corrections, stop and ask Daniel. The lead closes a task only on QA evidence.

Status: DONE, READY (after plan approval), WAITING (needs the named decision or task), IN QA (built, not yet accepted by a reviewer), LATER.
Every task that changes code also runs the full Python, web and browser test suites.
Evidence goes in `docs/finalization/evidence/<task ID>/`.

| ID | Pri | Task | Owner | Allowed files | Needs | Accepted when | Tests | Status |
|---|---|---|---|---|---|---|---|---|
| T00 | P1 | Independent check of this audit | QA | `docs/finalization/` | Approval | A fresh reviewer repeats the main numbers and lists errors | Evidence scripts | DONE (checked by QA, `QA_REVIEW.md`) |
| T01 | P0 | Save existing work in small local commits | Lead | Git only | D4 | Work committed, owner files left out, no secrets | Full suites first | DONE |
| T02 | P1 | Old-data rule and headline year | Data | `build.py`, `__main__.py`, `test_build.py`, schemas, `web/src/lib`, `web/public/data` | D1, D3, T01 | No score moves because an indicator expired; pages name the omitted indicators | New failing test first | DONE. Expiry passed QA. Scores can still move when a series starts; now explained on the site |
| T03 | P1 | Constant prices | Data | `build.py`, `sources.py`, `config/goalposts.json`, tests, `web/public/data` | D2, T01 | Both series constant; other limits unchanged | Parser and limit tests | DONE (QA passed) |
| T04 | P1 | Fair forecast test and honest range | Forecast | `forecast.py`, `test_forecast.py`, forecasts data | T02, T03 | Forecast and actual use the same indicators; method chosen on earlier years, reported on later ones; coverage published as measured | Leakage and coverage tests | DONE (QA passed) |
| T05 | P1 | Data checks and safe cache | Data | `sources.py`, `build.py`, `__main__.py`, tests | T01 | Zero spending, duplicates and impossible values stop the run or are listed; jumps are reported; only known cache files are deleted | One test per bad input; schema and Zod agree | IN QA. QA found missing limits and an unhandled cut-off download; both fixed with tests, fixes not yet reviewed. Left: a test that the schemas and the site's checks agree on bad data |
| T06 | P1 | Dependencies and CI | Foundation | `requirements*.txt`, `pyproject.toml`, `.github/workflows/ci.yml`, `web/package.json` | T01, D8 | Pipeline installs from its own pinned list; CI runs all tests and builds the site | Clean local environment (needs install approval) | IN QA. Left: clean Python install, first CI run (D10), 2 advisories on scikit-learn 1.4.2 |
| T07 | P1 | Remove drafts from the public build | Web | `web/` except data | T01 | Built files contain no draft text; preview still shows it | Test that searches the build | IN QA. QA found 11 draft values in the list of changes; fixed with a test, fix not yet reviewed |
| T08 | P1 | README, method page, setup and test guide | Lead | `README.md`, `docs/`, `Method.tsx` | T02 to T07, D5, D6 | All 11 README points covered; steps run as written in PowerShell | Follow the guide | IN QA. Left: separate test guide |
| T09 | P2 | Scheduled refresh workflows and run record | Foundation | `.github/workflows/`, `src/livability/` | T06, D10 | Jobs open pull requests only | Dry run | LATER |
| T10 | P2 | Smaller first download | Web | `web/src`, `__main__.py` | T02 | First visit does not load all indicator history | Measured size | LATER |
| T11 | P1 | Update the 5 pilot analyses and re-check open claims | Analysts, then checker | Five country files | T02 to T04 | Numbers match the new data; BGD and SGP items settled | Schema, checker report | READY |
| T12 | P1 | Other 42 countries | Analysts, then checker | Country files, photos | T11, D7 | Gate 3 in the plan | Schema, checker per group | WAITING |
| T13 | P2 | Archive the old app and pipeline | Lead | `app/`, `src/*.py`, `archive/` | D8, T01 | Nothing active imports them | Full suites | DONE (archive tests passed in QA) |
| T14 | P1 | Security audit | QA | `docs/finalization/SECURITY_AUDIT.md` | T06, T07 | Secrets, dependencies, links and data exposure checked | Scans | LATER |
| T15 | P1 | Full test run with screenshots | Evidence agent | `docs/finalization/` | T02 to T11 | Every test records command, result and evidence | All, on real data | LATER |
| T16 | P1 | Fresh-session technical review | Reviewer | Report only | T15 | No open high finding | Reviewer's choice | LATER |
| T17 | P2 | Recruiter and job-market research, 6 reports | Research | `recruiter-intelligence/`, `RECRUITER_REVIEW.md` | None | Sources linked and dated; no LinkedIn scraping | Link check | READY |
| T19 | P1 | 3D map on Explore: countries rise with their score; turn, zoom, tap; 2D and 3D switch | Web | `web/src`, `web/e2e`, `web/package.json` | T01, D11 | Same numbers as the ranked list; works by touch; keyboard users have the list; falls back to 2D without 3D graphics or on error; loads only when opened; respects reduced motion | Unit test for heights, browser tests at 390 and 1280 pixels, measured load size | REPLACED by T21. QA found that a click usually picked the wrong country |
| T20 | P1 | 3D views for Country, Compare, Forecast and Travel | Web | Same as T19 | T19 seen and accepted by Daniel | Every 3D view shows its exact numbers and has a flat version; forecast range stays visible | Browser tests per screen | PARTLY DONE in T21: small globes on Country, Compare and Forecast |
| T21 | P1 | New design: world globe with Asia raised, years that play, colour by topic, new look on every screen | Lead, from the design strategist's brief | `web/`, `scripts/build_shapes.py` | L08 | Clicks pick the right country; same numbers as the list; contrast, keyboard and reduced motion kept; works at 390 and 1280 pixels | Unit and browser tests, screenshots | IN QA (built and self-tested; needs an independent review) |
| T22 | P1 | Picture, landmarks and short history for 47 countries, on the globe card and the country page | Lead | `web/public/data/countries`, `web/public/photos`, `web/src/Story.tsx` | L09 | Every country has 3 or more landmarks with a credited photo and a sourced history; public build hides drafts | Unit and browser tests; all 47 cards opened | IN QA (texts rest on one source each; need a checker and Daniel's approval) |
| T23 | P1 | Setting for 2, 3 or 4 countries, and Add to compare on the globe | Lead | `Compare.tsx`, `Explore.tsx`, `Map.tsx` | L10 | Exact number of boxes; no country twice; kept in the address | Browser tests | IN QA |
| T24 | P1 | Currency, exchange rate, prices, inflation, food cost and a converter | Lead, from the strategist's report | `money.py`, `config/currencies.json`, `money.json`, `MoneyPanel.tsx` | L11 | Year and source on every figure; doubtful rates stopped, noted or hidden | Unit and browser tests | IN QA |
| T25 | P2 | Choose further features from the research | Daniel | `FEATURE_RESEARCH.md` | None | Yes or no for each | n/a | WAITING FOR DANIEL |
| T26 | P1 | Bold, animated country names on both maps | Lead | `web/src/Names.tsx`, `web/src/lib/names.ts` | L12 | Names never touch each other or the buttons; the chosen name always shows; still with reduced motion | Unit and browser tests | IN QA |
| T27 | P1 | Places finder, and distance between airports | Lead | `places.py`, `places.json`, `PlacesPanel.tsx`, `CountryMap.tsx` | L14 | Every place inside its map; no route claimed; doubtful downloads stop the run | Unit and browser tests | IN QA |
| T28 | P1 | "Find my three", and a list to copy or print | Lead | `Find.tsx`, `shortlist.ts` | L14 | A reason for and against each country; gaps named; warning also on the copy and the print | Unit and browser tests | IN QA (usefulness test with 5 people not done) |
| T18 | P1 | Final report and readiness class | Lead | `FINAL_REPORT.md` | T16, T17 | Each release gate marked with evidence | n/a | LATER |
