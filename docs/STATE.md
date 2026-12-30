# State

## Now (2026-12-29)

- **Numbers:** headline year 2025, 46 of 47 countries ranked (not North Korea), from a live download on 2026-12-29.
  52 expired series are left out. 62% of the values behind the 2025 score are carried forward from 2022 to 2024.
- **Forecast:** ridge, average error 1.30 from 2019, against 1.73 for "no change". With figures as delayed as today's
  it is 1.48 against 2.14. The 80% range held 77% of the time.
- **Site:** Explore, Find, Country, Compare, Places, Forecast, Method and Changes. Design: `finalization/DESIGN.md`.
- **Country texts:** all 47 histories and 144 landmarks were checked by a separate AI reviewer and corrected.
  Five countries have a written analysis; the others show strengths, weaknesses and gaps worked out from the figures.
- **Money:** currency for all 47, exchange rate for 45, price level for 45 (four of them from 2021 and marked old),
  inflation for 41, food cost for 40.
- **Places:** 3,020 cities and 1,098 airports. No flight routes: no free and current source was found.
- **Reviews:** `finalization/QA_REVIEW.md`. **Tests:** `finalization/TEST_RESULTS.md`.
- **Live:** https://asia-livability.vercel.app, on the free Vercel plan. It does not follow a push by itself:
  push to `main`, then choose Redeploy in Vercel. Details: `finalization/FINAL_REPORT.md`.

## Keeping it fresh

| What | Command | How often |
|---|---|---|
| Exchange rates and prices | `python -m livability money` | Every two weeks; after that the page says "Check due" |
| Scores and forecasts | `python -m livability refresh` | A few times a year |
| Cities and airports | `python -m livability places` | A few times a year |
| Histories | Read and correct by hand, then `approve` | Monthly for Iran, Israel, Lebanon, Myanmar, the Palestinian territories and Yemen |

## Open

- Written analyses for the other 42 countries.
- `refresh --country` downloads every source again, then rebuilds all countries.
- The site downloads `indicators.json` (2.9 MB, 197 kB compressed) on the first visit.
- No licence chosen for the code. Only direct Python packages are pinned.
- scikit-learn 1.4.2 has a known advisory (CVE-2024-5206) in a class this project does not use.
- GitHub's checks have not run yet: on 2026-12-29 GitHub refused to start them because of a billing lock on the account.
- Not tested: real phones, real Safari (only its engine, WebKit, on Windows), a screen reader, and whether five real people find it useful.

Older plans and the first audit are in `history/`.
