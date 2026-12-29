# State

## Now (2026-12-29)

Local commits only, on `living-profiles`. Nothing has been pushed since `b1da668`.

- **Numbers:** headline year 2025, 46 of 47 countries ranked (not PRK), from a live download on 2026-12-29.
  52 expired series are left out. Every country page shows the year of each figure.
- **Forecast:** ridge, average error 1.30 from 2019, against 1.73 for "no change". The 80% range held 77% of the time.
- **Site:** new design (`finalization/DESIGN.md`): a globe with Asia raised, a play button for the years, colour by
  topic, and small globes on Country, Compare and Forecast. Results: `finalization/TEST_RESULTS.md`.
- **Country stories:** all 47 countries have a picture, at least 3 landmarks and a short history, on the globe card and
  the country page. They are drafts, so the public build shows "under review" until Daniel approves them.
- **Money:** currency for all 47, exchange rate for 45, price level for 45, inflation for 41, food cost for 40
  (`python -m livability money` updates them in about a minute).
- **Compare:** a setting for 2, 3 or 4 countries, and Add to compare on the globe.
- **Research strategist:** ranked features in `finalization/FEATURE_RESEARCH.md`, waiting for Daniel's choice.
- **Names on the map:** bold, animated, on the globe and the flat map. They never overlap; zooming in shows more.
- **Product strategist:** who the site helps, and what is possible for places and flights, in
  `finalization/PRODUCT_USEFULNESS.md`. The main user is a person choosing where to move.
- **Find my three:** three countries for the reader's own weights and price limit, with reasons, to copy or print.
- **Places:** 3,020 cities and 1,098 airports, a map for each country, and distance with estimated flying time.
  `python -m livability places` updates them. No flight routes: no free and current source was found.
- **Independent review of the first 3D map and the number fixes:** 8 findings, all handled
  (`finalization/QA_REVIEW.md`). The new design has not had its own independent review yet.
- **Next:** Daniel looks at the new design; independent review of it (T21); new numbers in the 5 pilot
  analyses (T11), which still quote the old scores.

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

- 52% of the 2025 values are carried forward from earlier years.
- `refresh --country` downloads every source again, then rebuilds all countries.
- The site downloads `indicators.json` (2.9 MB) on the first visit, and one script is over 500 kB.
- CI has never run, because nothing was pushed since it was rewritten.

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
