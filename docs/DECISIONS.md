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
| Price level | World Bank `PA.NUS.GDP.PLI` (United States = 100). It replaces `PA.NUS.PPPC.RF`, which the API no longer serves. |
| Health coverage | World Bank `SH_UHC_SCI`. It replaces `SH.UHC.SRVS.CV.XD`, which the API no longer serves. |
| UNDP edition | HDR 2026 time series |
| Forecast range | 10th to 90th percentile of past errors (a nominal 80% range) |
| Running the pipeline | `PYTHONPATH=src python -m livability refresh`, `... approve SYR` |
| Expired indicators | Left out of that country's score in every year once the last figure is over 3 years old (2026-12-29) |
| Money | Constant prices: World Bank `NY.GDP.PCAP.PP.KD` and UNDP income (2026-12-29) |
| Headline year | Latest year with 40 ranked countries. It uses the newest figure for each indicator, and the country page shows each year (2026-12-29, replaces a stricter rule from the same day) |
| 3D | `three`, `@react-three/fiber`, `@react-three/drei`. The globe is the first view. A flat view and the numbers are always available (2026-12-29) |
| Look | Dark sea, raised countries, one colour scale for all scores. See `finalization/DESIGN.md` (2026-12-29) |
