# Decision log

Only Daniel decides. Decisions made before 2026-12-29 stay in `docs/DECISIONS.md`.

| ID | Date | Decision | Recorded from |
|---|---|---|---|
| L01 | 2026-12-29 | Read the master prompt and start. This covers the read-only audit, documents and research | "read attached and start" |
| L02 | 2026-12-29 | The owner's other project is the engineering benchmark, not a source of features | Master prompt, sections 1 and 3 |
| L03 | 2026-12-29 | At most two builders at once, and a builder never approves its own work | Master prompt, section 7 |
| L04 | 2026-12-29 | Pushing, merging into `main`, publishing, spending and new dependencies each need explicit approval | Master prompt, section 12 |
| L05 | 2026-12-29 | Add an interactive 3D map of the Asian countries, and 3D features on the dashboard and other analysis screens. It must be simple and easy to use | Daniel's message |
| L06 | 2026-12-29 | Start the plan: save locally (D4), leave expired indicators out of every year (D1, option 2), constant prices (D2), headline year with mostly real values (D3), archive the old app (D8), install the 3D packages (D11), build the 3D map | "yes, start and build the 3D map" |
| L07 | 2026-12-29 | Use the newest figures. This replaces D3: the headline year moves from 2024 to 2025 | "our analysis should be recent. We should be using recent data as much as we can" |
| L08 | 2026-12-29 | Redesign the site: whole world shown with Asia set apart, modern look, colour grading, animated icons and buttons. A design strategist leads the look and chooses the best GitHub examples. "5D" is read as position, height, colour and time | Daniel's message |
| L09 | 2026-12-29 | Choosing a country shows its picture, a few landmarks and a brief history, for all 47. The texts stay drafts until Daniel approves them | "anytime a user clicks on a country, it should show the country's picture, a few landmarks, and a brief history" |
| L10 | 2026-12-29 | Compare has a setting for 2 or 3 countries (4 stays possible) | "They can also compare countries, 2 countries, 3 countries with a setting" |
| L11 | 2026-12-29 | Show cost of living, currencies and exchange rates, and use a research strategist for features and upgrades. Lead's reading: household price level `PA.NUS.PRVT.PLI` replaces the whole-economy `PA.NUS.GDP.PLI` on the pages, because it covers only what households buy. The score does not use either | "Make sure there's cost of living, exchange rates and their currencies ... create a research strategist" |
| L12 | 2026-12-29 | Country names in bold, animated letters over the globe and the flat map. The map uses everyday names (South Korea, Iran, Laos); lists keep the World Bank names | "I also want on the map the names of the countries to be boldly written, and that text should be animated as well, maybe overlaying" |
| L13 | 2026-12-29 | A product strategist answers "what can this help someone do?". Lead's reading of "storage locations": a stored, searchable list of places in each country | "find the role of what I just asked you ... full storage locations of the country ... connecting routes, through flights" |
| L14 | 2026-12-29 | Build all four features for people choosing where to move; add OurAirports and GeoNames as sources; show distance and estimated flying time instead of routes. Lead's choices: West Bank settlements, as GeoNames marks them, are not listed; no "capital" label is taken from GeoNames; "Travel" became "Places"; "Changes" is now reached from Method | "Yes", to the question that named these features and sources |
| L15 | 2026-12-29 | Finish version one and put it online. Lead's reading: covers correcting and approving the country texts, pushing, merging into `main` and free hosting on GitHub Pages. No money is spent, and the 42 long analyses wait for a later version | "We need to complete this as soon as possible. You have all permission", then "continue until the finished version is online" |
| L16 | 2026-12-29 | Lead's choices after the reviews: the site and README are called "Asia Livability"; the README says that Claude wrote the code and texts; old plans moved to `docs/history/` | Recruiter's view; Daniel asked for a version ready for a portfolio |
| L17 | 2026-12-29 | Publish on the free Vercel account instead of GitHub Pages, and update `main` after all tests pass on this computer, because a billing lock stops the checks on GitHub | "Yes", to the question that named both actions |
| L18 | 2026-12-29 | A review agent checks every section in order with a checklist, short zoomed recordings, screenshots and a demo. Lead's choice: the folder is `platform-review/` | "we'll have a overall review agent that reviews every section of our platform in an order ... A folder should be created for this in our repo" |
| L19 | 2026-12-29 | Culture tips for all 47 countries, for example where nobody tips. Lead's choices: one file, `culture.json`; Wikivoyage for manners and UK government travel advice for law; a source for every tip; nothing where no source can be trusted; every tip checked by a separate AI reviewer before release, so the file has no draft status | "I want us to add another feature whereby we call it culture shock or tips" |
| L20 | 2026-12-29 | Flags beside the country names on the map, the map card, the country page and its history. Lead's choices: the 47 pictures come from flag-icons 7.10.0 (MIT) and are stored with the site, because Windows does not draw flag emoji; Afghanistan has the flag that the United Nations uses | "add country flags close to the country names on the map and also on the country details in our system, our country history" |
| L21 | 2026-12-30 | Warnings about theft, scams and places to stay out of, under the name "Take care". Lead's choices: the 47 places on this site only, so no Paris or Italy; one source, the UK government's travel advice; its warning level also stands on the map card, in Find and in Compare; it never changes the score; the page says so when the last check is more than 30 days old | "places you're not allowed, like you should be cautious, maybe of theft, snatching of purse ... So things like that should be" |
| L22 | 2026-12-30 | The homepage no longer shows the number 2025: not on the map, the slider, the Play button or the ranking title. Lead's choices: an older year still shows its number while it is on the map, and the small source line under the ranking keeps its year, so a reader can see how old the figures are | "Remove 2025 for the homepage" |

L06 ended the older "no commit yet" rule for local commits. L15 covers the push and publication of version one only.

## Advice changed by the lead

On 2026-12-25 and 2026-12-26 the lead recommended scoring option 1 (keep carrying old values).
**That advice is withdrawn.** It was given without measuring how old the values would be. The
measurements in `DATA_ASSESSMENT.md` favour option 2.
