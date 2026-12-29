# State

## Now (2026-12-29)

Local commits only, on `living-profiles`. Nothing has been pushed since `b1da668`.

- **Numbers:** headline year 2024, 46 of 47 countries ranked (not PRK). No country moves over 1 point
  between 2024 and 2025. 52 expired series are left out and named on the country pages.
- **Forecast:** ridge, average error 1.30 on 2019 to 2023, against 1.73 for "no change". The 80% range held 77% of the time.
- **Site:** 3D map on Explore, and no draft text in the public build. Results: `finalization/TEST_RESULTS.md`.
- **Next:** independent review, Daniel tries the 3D map (T19), then 3D on the other screens (T20) and
  new numbers in the 5 pilot analyses (T11), which still quote the old scores.

The sections below record earlier work. Where they differ, this section is right.

## Waves

- [x] Wave 0: set up
- [x] Wave 1: make the score true
- [x] Wave 2: data, forecasts and site
- [ ] Wave 3: a fresh analysis for each country (5 of 47 drafted)
- [ ] Wave 4: join it together
- [ ] Wave 5: finish (old app archived, README and CI rewritten)

## Data sources, tested 2026-12-25

One small request each. This shows the source answers, not that all its data is complete.

| Source | Result |
|---|---|
| World Bank API | Reachable |
| World Bank `PA.NUS.PPPC.RF` | Not found. Use `PA.NUS.GDP.PLI`. |
| UNDP time series CSV | Reachable |
| Wikidata SPARQL | Reachable |
| Exchange-rate feed | Reachable. Its repository licence is CC0 1.0. |
| UNESCO list | Reachable |
| Wikimedia Commons API | Reachable |

## Wave 2 progress, 2026-12-25 (not committed)

- Data collector, checks, scoring, export and commands: done. Full refresh ran and every file matched its schema.
- Forecast: done. Average error on past years: ridge 1.95, damped trend 2.18, no change 2.72. Ridge is used.
- Its 80% range held the real value only 65% of the time, so the ranges are too narrow.
- React site in `web/`: seven screens. It reads the real scores, and the tests use the sample data.
- **Gate 2: passed.** A refresh into an empty cache gave identical files, the files match their schemas,
  the site builds, and Python and TypeScript scores agree on every row.
- Browser tests: 22 passed, at 390 and 1280 pixels, with no serious accessibility faults found.
- Run in `web/`: `npm ci`, `npm test`, `npm run build`, `npm run build:preview`, `npm run e2e`.
  On Windows, use an upper-case drive letter or Vitest fails to load.

## Wave 3 pilot, 2026-12-25 (not committed)

SYR, BGD, JPN, IND and SGP are written and checked twice (`docs/checks/pilot.md`). No error
remains. All text is `draft`. The other 42 countries are not started.

- Short of the plan: SYR has no places. BGD has 2 fun facts and its history starts in 2024.
  India's history omits the May 2025 attack and ceasefire.
- BGD place pages were opened by the checker, not by the analyst.
- SGP currency and one fun fact rest on a page the checker could not open.
- The schema holds one source link per fact, so most facts stay `draft`.
- The exchange feed quotes Syrian pounds in old units. A refresh must not copy it.
- When an old indicator passes the 3-year carry limit it drops out, which moves a score
  without any real change (7 countries by more than 1 point in 2025).

## Open problems

- Latest ranked year is 2025 with 45 of 47 countries. PRK and YEM are unranked.
- 52% of the 2025 values are carried forward from earlier years.
- `refresh --country` downloads every source again, then rebuilds all countries.
- Exchange rates and Wikidata facts are not collected yet. They belong to the country files in Wave 3.
- `src/train.py` does not import where `setuptools` is missing, because `mlflow` needs `pkg_resources`.
- `README.md` still describes Docker, DVC and AWS. Wave 5 rewrites it.

- The site downloads `indicators.json` (2.9 MB) on the first visit, and one script is over 500 kB.
- Hidden drafts are still readable in the JSON files. Wave 4 should strip them from the public build.
- CI does not yet build or test `web/`. Wave 5 adds it.

## Countries

- [ ] CHN China
- [x] JPN Japan
- [ ] KOR Korea, Rep.
- [ ] MNG Mongolia
- [ ] PRK Korea, Dem. People's Rep.
- [ ] BRN Brunei Darussalam
- [ ] IDN Indonesia
- [ ] KHM Cambodia
- [ ] LAO Lao PDR
- [ ] MMR Myanmar
- [ ] MYS Malaysia
- [ ] PHL Philippines
- [x] SGP Singapore
- [ ] THA Thailand
- [ ] TLS Timor-Leste
- [ ] VNM Viet Nam
- [ ] AFG Afghanistan
- [x] BGD Bangladesh
- [ ] BTN Bhutan
- [x] IND India
- [ ] LKA Sri Lanka
- [ ] MDV Maldives
- [ ] NPL Nepal
- [ ] PAK Pakistan
- [ ] KAZ Kazakhstan
- [ ] KGZ Kyrgyz Republic
- [ ] TJK Tajikistan
- [ ] TKM Turkmenistan
- [ ] UZB Uzbekistan
- [ ] ARE United Arab Emirates
- [ ] ARM Armenia
- [ ] AZE Azerbaijan
- [ ] BHR Bahrain
- [ ] GEO Georgia
- [ ] IRN Iran, Islamic Rep.
- [ ] IRQ Iraq
- [ ] ISR Israel
- [ ] JOR Jordan
- [ ] KWT Kuwait
- [ ] LBN Lebanon
- [ ] OMN Oman
- [ ] PSE West Bank and Gaza
- [ ] QAT Qatar
- [ ] SAU Saudi Arabia
- [x] SYR Syrian Arab Republic
- [ ] TUR Turkiye
- [ ] YEM Yemen, Rep.
