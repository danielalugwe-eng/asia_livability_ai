# Decisions

Settled on 2026-12-25. Change one only with the owner's agreement.

| Topic | Decision |
|---|---|
| Site | React, TypeScript, Vite, in `web/`. Static files, no server. |
| Data | Python writes JSON to `web/public/data/`. React only reads it. |
| Purpose | Non-commercial portfolio project |
| Template tourist, route, visa, safety and readiness data | Deleted. Never moved to the new site. |
| Text such as history | Saved as `draft`. The public site hides drafts until the owner approves. |
| AWS, Kestra, Terraform, Docker, DVC | Moved to `archive/`. MLflow stays until the old pipeline is archived. |
| Old Streamlit app | Score fixed. Kept until Wave 5, then moved to `archive/streamlit/`. |
| Yale EPI | Not used in the score. |
| Chat feature | Not part of the plan |
| Price level | World Bank `PA.NUS.GDP.PLI` (United States = 100). It replaces `PA.NUS.PPPC.RF`, which the API no longer serves. |
| Health coverage | World Bank `SH_UHC_SCI`. It replaces `SH.UHC.SRVS.CV.XD`, which the API no longer serves. |
| UNDP edition | HDR 2026 time series |
| Forecast range | 10th to 90th percentile of past errors (a nominal 80% range) |
| Running the pipeline | `PYTHONPATH=src python -m livability refresh`, `... approve SYR` |
