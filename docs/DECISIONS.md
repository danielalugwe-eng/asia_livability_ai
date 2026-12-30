# Decisions

Settled on 2026-12-25. Change one only with the owner's agreement.

| Topic | Decision |
|---|---|
| Site | React, TypeScript, Vite, in `web/`. Static files, no server. |
| Data | Python writes JSON to `web/public/data/`. React only reads it. |
| Purpose | Non-commercial portfolio project |
| Template tourist, route, visa, safety and readiness data | Deleted. Never moved to the new site. |
| Text such as history | Saved as `draft`. The public site hides drafts until the owner approves. |
| AWS, Kestra, Terraform, Docker, DVC | Moved to `archive/`. MLflow went with the old pipeline. |
| Old Streamlit app | Moved to `archive/streamlit/` on 2026-12-29. |
| Yale EPI | Not used in the score. |
| Chat feature | Not part of the plan |
| Price level | Shown: World Bank household prices, `PA.NUS.PRVT.PLI` (United States = 100), since 2026-12-29. `PA.NUS.GDP.PLI` stays in the data file. `PA.NUS.PPPC.RF` is no longer served. |
| Money facts | Beside the score, never in it. Rates from the CC0 currency feed, checked against the World Bank yearly average. A rate more than 1.5 times away stops the run unless `config/currencies.json` has a note. No rate is shown for North Korea and Yemen. |
| Cities and airports | GeoNames (CC BY 4.0) and OurAirports (public domain), since 2026-12-29. Cities of 100,000 people or more, the capital, and at least the ten largest. Airports marked open with scheduled flights. No routes. |
| Names of places | GeoNames regions and towns, plus a list of well-known islands, areas and old names in `config/known_places.json`, since 2026-12-30. A place never gets its own score. |
| Usual weather | NASA POWER monthly means 2001 to 2025, moved to the height of the town at 6.5 °C per 1,000 m. Rain only as wetter or drier than the mean month of that place. Always marked as estimated. |
| Landmarks and short histories | All 47 countries. Written from Wikipedia in our own words, photos from Wikimedia Commons. This relaxes the pilot rule that places come only from UNESCO or official pages (2026-12-29) |
| Health coverage | World Bank `SH_UHC_SCI`. It replaces `SH.UHC.SRVS.CV.XD`, which the API no longer serves. |
| UNDP edition | HDR 2026 time series |
| Forecast range | 10th to 90th percentile of past errors (a nominal 80% range) |
| Running the pipeline | `PYTHONPATH=src python -m livability refresh`, `... money` (rates and prices only), `... approve SYR` |
| Expired indicators | Left out of that country's score in every year once the last figure is over 3 years old (2026-12-29) |
| Money | Constant prices: World Bank `NY.GDP.PCAP.PP.KD` and UNDP income (2026-12-29) |
| Headline year | Latest year with 40 ranked countries. It uses the newest figure for each indicator, and the country page shows each year (2026-12-29, replaces a stricter rule from the same day) |
| 3D | `three`, `@react-three/fiber`, `@react-three/drei`. The globe is the first view. A flat view and the numbers are always available (2026-12-29) |
| Look | Dark sea, raised countries, one colour scale for all scores. See `finalization/DESIGN.md` (2026-12-29) |
