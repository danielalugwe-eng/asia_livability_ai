# Final report: version one

**Live since 2026-12-29:** https://asia-livability.vercel.app

**Class: PORTFOLIO READY**, with the limits below. It is not production ready: there is no monitoring, no scheduled data
refresh, and the checks on GitHub have not run. It is not a source for decisions about safety, visas or money.

The 15 release gates and their evidence:

| Gates | Evidence |
|---|---|
| Purpose, audit, workflows (1 to 3) | `../../README.md`, `../history/AUDIT.md`, `TEST_RESULTS.md` |
| Sources, data quality, repeatable outputs (4 to 6) | `DATA_ASSESSMENT.md`. A reviewer reproduced all 1,222 scores with separate code |
| Evaluation and leakage (7, 8) | Time-based forecast test, and the stricter `scripts/delayed_test.py` |
| Security, tests, documentation (9 to 11) | `QA_REVIEW.md`, `TEST_RESULTS.md`, clean install below |
| Evidence and technical review (12, 13) | `evidence/`, `QA_REVIEW.md` |
| Recruiter assessment (14) | `QA_REVIEW.md`. Simulated by an AI, not a real recruiter |
| Limits stated (15) | README, the Method page and this report |

## Release checks

| Check | Result | Evidence |
|---|---|---|
| Python tests from a fresh download of `main`, with a clean install | Passed | 95 of 95, lint and format clean (Windows, Python 3.11) |
| Site logic | Passed | 57 of 57 |
| Browser tests on this computer (Chromium) | Passed | 70 of 70 in one run |
| Browser tests on the live address (Chromium) | Passed | 63 of 63. The other 7 test the private drafts preview, which is not online |
| Firefox 162 and WebKit 27 on the live address | Passed | Front page, Play, airports and Compare; no console message |
| Country pages online | Passed | 47 histories and 144 landmark pictures load; no draft value is public |
| No serious accessibility fault found by axe | Passed | 11 addresses at 390 and 1280 pixels |
| Independent reviews | Passed after fixes | Six AI reviewers, `QA_REVIEW.md`. The last fixes were tested, but not reviewed again |
| Checks on GitHub | **Not passed** | GitHub refused to start them: the account has a billing lock. No test failed there, because none ran |
| Written analysis for every country | **Not passed** | 5 of 47. The others show strengths, weaknesses and gaps worked out from the figures |
| Real phone, real Safari, screen reader, five real users | **Not done** | |

## How publishing works

The Vercel project `asia-livability` (free plan) downloads `main` from this public repository, builds the `web` folder and
publishes it. **It does not notice a push by itself.** After a change, run the tests, push to `main`, then choose
Redeploy in Vercel. To make it automatic, give the Vercel app on GitHub access to this repository and connect it to the project
with `web` as the root folder and the normal build settings.

To go back to an earlier version, open its deployment in Vercel and choose Instant Rollback.

## Next

1. Clear the billing lock on GitHub, then run the checks again.
2. Try the site on a real phone.
3. Choose a licence for the code.
4. Open items are in `../STATE.md`.
