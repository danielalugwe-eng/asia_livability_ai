# State

## Now (2026-12-30)

- **Numbers:** headline year 2025, 46 of 47 countries ranked (not North Korea), from a live download on 2026-12-29.
  52 expired series are left out. 62% of the values behind the 2025 score are carried forward from 2022 to 2024.
- **Forecast:** ridge, average error 1.30 from 2019, against 1.73 for "no change". With figures as delayed as today's
  it is 1.48 against 2.14. The 80% range held 77% of the time.
- **Site:** Explore, Find (three countries, cities that fit, check my list), Country, Compare, Places, Money, Forecast, Method and Changes. Design: `finalization/DESIGN.md`.
- **Country texts:** all 47 histories and 144 landmarks were checked by a separate AI reviewer and corrected.
  Five countries have a written analysis; the others show strengths, weaknesses and gaps worked out from the figures.
- **Culture tips:** 3 to 6 for each of the 47 countries, each with its source, in `web/public/data/culture.json`.
  A separate AI reviewer checked them. Laws change, so check the ones marked Law twice a year.
- **Fair words:** no text may speak badly of a country or its people. The rules and the ethics and compliance agent: `../compliance/AGENT.md`;
  its last answer: `../compliance/VERDICT.md`. `tests/test_fair_words.py` blocks the words in `config/fair_words.json`. Run the agent before each release that changes a text.
- **Advice ("Take care"):** belongings, roads, nature, health and places to stay out of, for all 47 countries, in `web/public/data/care.json`.
  One source: the UK government's travel advice. A separate AI reviewer checked them. They never change the score.
- **Money:** currency for all 47, exchange rate for 45, price level for 45 (four of them from 2021 and marked old),
  inflation for 41, food cost for 40. The calculator adds 11 popular currencies from outside Asia.
- **How people live:** 3 to 6 facts for each of the 47 countries, each with its source, in `web/public/data/life.json`.
  Separate AI reviewers checked them. Visa rules and war news in it age fastest.
- **Food:** known dishes, a picture, water, allergies, medicines and habits for all 47 countries in `web/public/data/food.json`,
  and one official illness text in `web/src/lib/ill.ts`. Separate AI reviewers checked the facts; no health professional has read them.
  Research: `research/milestones/2026-12-30-food-and-allergies/`.
- **Usual weather:** 12 months for each listed place, estimated from NASA POWER, in `web/public/data/climate/`.
  Islands as wide as Java get none.
- **Before you decide:** questions for a person who may move, the same for each country, in `web/src/lib/decide.ts`.
  Research behind it: `research/milestones/2026-12-30-moving-to-bali/`.
- **Places:** 3,040 cities, 1,099 airports, and regions and well-known small places from `config/known_places.json`. No flight routes: no free and current source was found.
- **Filmed review of every section:** `../platform-review/`. Run it again after each change to the site.
- **Reviews:** `finalization/QA_REVIEW.md`. **Tests:** `finalization/TEST_RESULTS.md`.
- **Live:** https://asia-livability.vercel.app, on the free Vercel plan. It does not follow a push by itself:
  push to `main`, then choose Redeploy in Vercel. Details: `finalization/FINAL_REPORT.md`.

## Keeping it fresh

| What | Command | How often |
|---|---|---|
| Exchange rates and prices | `python -m livability money` | Every two weeks; after that the page says "Check due" |
| Scores and forecasts | `python -m livability refresh` | A few times a year |
| Cities and airports | `python -m livability places` | A few times a year |
| Usual weather | `python -m livability climate` | After each run of `places`, because it follows that list |
| How people live | Read the linked sources, correct `life.json` by hand, change its `checked` date, run the tests | Twice a year; visa lines every three months |
| Culture tips | Read the linked sources, correct `culture.json` by hand, change its `checked` date, run the tests | Twice a year |
| Warnings | Read the linked UK pages, correct `care.json` by hand, change its `checked` date, run the tests | Monthly; after 30 days every country page says the check is old. Sooner when a war starts or ends |
| Places a warning may cover | After each change of `care.json`, correct the region list in `web/src/lib/warned.ts` | With the warnings |
| Histories | Read and correct by hand, then `approve` | Monthly for Iran, Israel, Lebanon, Myanmar, the Palestinian territories and Yemen |

## Open

- Nothing tells us by itself when the UK changes its travel advice. `care.json` is checked by hand.
- Written analyses for the other 42 countries.
- `refresh --country` downloads every source again, then rebuilds all countries.
- The site downloads `indicators.json` (2.9 MB, 197 kB compressed) on the first visit.
- No licence chosen for the code. Only direct Python packages are pinned.
- scikit-learn 1.4.2 has a known advisory (CVE-2024-5206) in a class this project does not use.
- GitHub's checks have not run yet: on 2026-12-29 GitHub refused to start them because of a billing lock on the account.
- Not tested: real phones, real Safari (only its engine, WebKit, on Windows), a screen reader, and whether five real people find it useful.

Older plans and the first audit are in `history/`.
