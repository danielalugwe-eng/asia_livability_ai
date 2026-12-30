# Agent verdict

> **After this verdict.** It covers the 12:35 run on 2026-12-30. Later that day the travel advice was reworded, fault 1 (missing sources) was corrected, and the review was filmed again: 82 of 82 checks passed. The AI that made those changes looked at the new pictures of the advice and of the sources (`02-country-5.jpg`, `11-method-4.jpg`). The reviewer has not looked at the new run. File names below belong to the old one. Faults 2 to 5 are still open.

I am an AI reviewer. I did not build the site. Reviewed on 2026-12-30: the 12:35 run, 80 of 80 checks passed, 13 sections.

**Overall: accepted, with one section not accepted (11, Method).** No fault found stops a person from using the site.

| Section | Verdict | Why |
|---|---|---|
| 1. Explore | Accepted | Numbers match. The screenshot for "Play" shows only the end state. |
| 2. Country page | Accepted | Score, history, pictures, tips, warnings and converter are visible and match. |
| 3. Food and water | Accepted | Dish, 1669, danger signs and "not medical advice" are all in view. |
| 4. Find my three | Accepted | Countries, travel warnings and price limit match. |
| 5. Check my list | Accepted | Chiang Mai changes from outside to within the limits, and the travel advice stays visible. |
| 6. Compare | Accepted | Bars and table show the same numbers; nothing covers them. |
| 7. Places | Accepted | Sapporo is marked; 5,846 km and the flight warning are readable. |
| 8. Thinking about a move | Accepted | Bali, its weather, questions and budget match. |
| 9. Money | Accepted | 9,083.70 THB, 6.88 EUR and the rate date are visible. |
| 10. Forecast | Accepted | Table matches the check; the 77% test result is shown. |
| 11. Method | **Not accepted** | The source list is incomplete (fault 1). Weights and missing data are fine. |
| 12. What changed | Accepted | Two Bangladesh entries, each with a source link. |
| 13. On a phone | Accepted | Pages fit and the card opens. See fault 3. |

## Faults, worst first

1. **The source list is incomplete, but its check passes.** "Sources and licences" lists 7 sources. NASA POWER (weather) is missing from it and is only named elsewhere on the Method page, without a licence. GOV.UK, NHS and TravelHealthPro are not named on that page at all, though other pages use and link them. The check compares the page only with the site's own list of 7, so it cannot find a missing source. Proof: `screenshots/11-method-3.jpg`, `08-move-3.jpg`, `03-food-4.jpg`.
2. **Some screenshots do not prove their check.** Play shows only "Newest", not the years moving (`01-explore-2.jpg`). The slider is out of view (`01-explore-3.jpg`). The copied text is not shown, only "Copied" (`04-find-5.jpg`).
3. **On a phone, the map buttons cover Japan** on the first view of the globe (`13-phone-1.jpg`).
4. **Text is cut off in boxes.** "Dubai International Airport, United Arab Em…" (`07-places-2.jpg`), and "100,000+ people" in the size box of Find, Cities that fit (live page, 1280 px).
5. **Country names differ.** The map says South Korea and Türkiye; the ranking says "Korea, Rep." and "Turkiye" (`01-explore-2.jpg`, `01-explore-4.jpg`).

## What I looked at, and what I did not check

- I opened all 54 screenshots, joined into smaller sheets. I saw 20 still frames of `demo.mp4`: actions and results were in view, but I did not watch it play, and I did not open the 13 section videos.
- I looked at three live pages at 1280 px: Money, Cities that fit, and Food for India. They loaded with no page error or failed request. "Cities that fit" has no check in the program; I did not verify its results.
- I compared the travel advice level with GOV.UK for Indonesia, Kazakhstan, China, Japan and Thailand only. All five agreed.
- I did not run the review program again, open the source links, check facts, food or medical text against their sources, recalculate scores or forecasts, or test a real phone, a screen reader, the keyboard, other browsers or speed.
