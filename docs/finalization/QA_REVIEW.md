# Independent review, 2026-12-29

A separate agent reviewed commits `8e2b7ec`, `3577561` and `9b9325f` in its own copy, without changing them.
It reproduced all 1,222 scores with its own code. It passed the forecast work and failed four other areas.
The lead fixed the findings below. The fixes have tests, but no independent reviewer has checked them yet.

| # | Level | Finding | What was done |
|---|---|---|---|
| 1 | High | Clicking the 3D map picked the wrong country for 40 of 46 countries. The white outlines caught the clicks, and the old test accepted any country | That map is gone. On the new globe, outlines cannot be clicked. A browser test clicks 15 countries and checks each name |
| 2 | Medium | 11 unapproved values were public in the list of changes | Those entries are left out of the public build. Unit and browser tests |
| 3 | Medium | Impossible values such as a life expectancy of 660 were accepted | Every indicator has a possible range. A value outside it stops the run |
| 4 | Medium | Scores jump in the year an indicator first appears (30 of 38 cases by over 1 point) | Not changed: filling the earlier years would invent data. The Method page explains it, and country pages show when each figure starts |
| 5 | Low | A cut-off download was not retried, and an unusable reply was kept for the day | Both fixed, with tests |
| 6 | Low | A swipe that started on the 3D map did not scroll the page | The globe leaves up and down swipes to the page. The setting is tested, a real phone is not |
| 7 | Low | Back from a country page lost the chosen country | It is kept in the address. Browser test |
| 8 | Low | Three wrong claims in the README and test results | Corrected |

The reviewer did not check live downloads, a clean Python install, CI, real phones, Safari, Firefox,
a real screen reader, package advisories or the truth of the country texts.

## Before publishing, 2026-12-29

Six separate AI agents checked the finished site. None of them could change the project. The lead made the fixes.

| Reviewer | Verdict before the fixes | Main findings | What was done |
|---|---|---|---|
| Features and design | Pass after fixes | The 3D globe could not be opened again after the flat map. "goa" became Genoa. A broken money file stopped the whole site. Prices from 2021 were called "Current". Keyboard focus was lost | Fixed, with tests that failed first |
| Security and privacy | Safe after fixes | No secrets found. Private folder names in documents, no library licences, no content policy, non-numbers accepted from sources | Fixed, except a hashed list of all Python packages and a newer scikit-learn, which stay open |
| Analyses and safety fixes | Pass after fixes | Weak topics listed as strengths. "High prices" beside prices far below the US. The publishing job had more rights than it needed | Fixed |
| Facts in 47 histories and 144 landmarks | Publish after fixes | Few wrong dates, but 14 texts left out a war, mass killing or famine | Corrected in 34 countries, then checked again by the same reviewer |
| Recruiter and hiring engineer (simulated, not a real recruiter) | Both would read on | The "Safety" label hid missing crime data. The use of AI was not stated. The forecast test was easier than real use | Label and notes corrected; AI use stated; stricter test added in `scripts/delayed_test.py` |
| Browser tester (Firefox 162, WebKit 27, Chromium) | All screens open; two faults to fix first | "Play 2000–2025" stopped at once from the front page. The sea was black in Firefox, and in 2 of 8 tries in WebKit, on an Intel graphics chip. Keyboard focus was lost on opening a country page. Safari's limit on address changes could block a slider. "12,5" was read as 125 | Fixed, with browser tests for all but the black sea, which was measured again in both browsers |
| Filmed review, `platform-review/` | All 49 checks passed after its own mistakes were corrected, but its pictures showed a fault | On wide screens the small globe slid over the exact numbers on Compare and Forecast while scrolling. Every earlier check read the text and missed that a person could not see it | The globe no longer follows the scroll. Browser tests now check that no number is covered |
| Facts in 196 culture tips, three separate AI checkers | Publish after fixes | 40 tips got a correction, large or small, among them wrong tipping advice for Bahrain and a gap in the Ramadan rule for Iraq. Some law tips rest on one source | All corrected or replaced; every link was opened and answered |
| Facts in 204 warnings, two separate AI checkers | Publish after fixes | 36 needed a correction. The worst: tension was named where attacks had already happened (five Gulf states), and parts of the Golan Heights and of north-west Pakistan were missing from the places to stay out of. 27 more important warnings were proposed | All 36 corrected and the 27 added or used in place of weaker ones; each checker then checked the new texts of the other |
| Facts in 134 road, nature and health warnings | Publish after fixes | 25 needed a correction. The worst: landmines or attacks on roads were left out for Myanmar, Syria and Yemen, and UK licence rules were written as rules for everyone | All 25 corrected |
| 257 facts about how people live, three separate AI checkers | Publish after fixes | 45 needed a correction, none was dropped. The worst: a skating rink in Kazakhstan that is closed, a permit in Armenia that does not exist, North Korea shown as open to guided tourists, and power cuts called normal in Basra | All 45 corrected |
| Code review of the place search, weather and warnings, a separate AI reviewer | 15 findings, one critical | The card of a town in a country such as Afghanistan said that none of our warnings name the town, and did not show that the whole country is under a "do not go" | All 15 fixed, with tests. The fixes were not reviewed again |
| Usual weather against a second source, `scripts/check_climate.py` | Good enough to publish as an estimate | 20 places: average difference 0.4 to 1.6 °C, largest single month 3.6 °C. Earlier the page claimed less. Banjar in Indonesia stood on a mountain in the place list | The text on the Method page and the position of Banjar are corrected |
| Customer strategist (simulated, no customer was asked) | For most single questions a chat or a search is as good | The site showed its places one at a time, so it did not use what it has: the same figures and warnings for thousands of places | "Check my list" and "Cities that fit" were built. Not tested with real people |
| Code review of Check my list, Cities that fit and Money, a separate AI reviewer with about 330 names and 80 pasted lists | Request changes: 15 findings, two critical | Places that the official advice names, such as Gaza and Peshawar, still began with "Within your limits". "Hyderabad (Pakistan)" was checked as Hyderabad in India | All 15 fixed, with the failing lists kept as tests. The region list behind the warnings, `web/src/lib/warned.ts`, was made by hand. The fixes were not reviewed again |

Still open from the browser tester: the keyboard needs 14 presses of Tab to reach the country list, changes to the
ranking are not announced to a screen reader, and the first visit is slow on a weak phone and a slow network
(one rough run: heading and ranking after about 7 seconds).
