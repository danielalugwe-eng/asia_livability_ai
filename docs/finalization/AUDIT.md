# Audit: where the project stands

> This describes the project **before** the fixes of 2026-12-29. For now, see `docs/STATE.md`.

Date: 2026-12-29. Branch `living-profiles`, last commit `b1da668`, plus uncommitted work.
No application code, data or configuration was changed. This audit was written by the lead and
has not yet been checked by an independent reviewer (task T00).

## Summary

The project is in good working order and should be continued, not rebuilt. All existing checks
pass, and the published scores rebuild exactly from the saved downloads. Three method faults
affect what the numbers mean, and they should be settled before 42 more country analyses quote them:

1. **Scores jump when old data expires.** 7 countries moved more than 1 point in 2025 for this reason alone.
2. **Inflation is counted as progress.** GDP and income use current prices. With constant
   prices, the average gain of the economy pillar from 2000 to 2024 falls from 19.7 to 11.1 points.
3. **The forecast test compares unlike things in 2024.** Coverage of the "80%" range is 65% as
   published and 70% when 2024 is left out. It is too narrow either way.

## Identity

| Question | Answer | Source |
|---|---|---|
| Problem | "Which country fits what I care about, and why?" | Research plan (zip), "The React site" |
| Users | Not stated anywhere. The purpose is a non-commercial portfolio project. | `docs/DECISIONS.md` |
| Livability | A weighted average of five pillars: health, economy, education, environment, safety and infrastructure | `config.yaml` |
| Coverage | 47 Asian countries, from 2000 | `config.yaml`, `manifest.json` |
| Name | Files say "Asia Livability AI". The folder and the master prompt say "SEA Livability AI". | Decision D5 |
| Specification | The research plan (zip) and `CLAUDE_AGENT_PLAN.md`. Both survive. | |

## Where the previous session stopped

Waves 0 and 1 are committed and pushed. Wave 2 (data, forecast, site) and the five-country pilot
of Wave 3 are finished but **not committed**: 22 changed or new paths exist only on this computer.
Work paused on one unanswered question, the scoring rule for old data (D1).
**The next unfinished task is that decision and the change that follows it.** After it come the other 42
countries, Wave 4 and Wave 5.

## Components

VERIFIED means a check ran in this audit and supports it.

| Component | Class | Evidence or gap |
|---|---|---|
| Overall score function, Python and TypeScript | VERIFIED | 58 Python tests passed, 2 skipped; 5 web tests passed, including agreement on every row |
| Refresh pipeline (`src/livability/`) | VERIFIED | Scores, indicators and forecasts came out byte for byte the same. Only the build date differed. |
| Meaning of trends over time | BROKEN | Faults 1 and 2 above |
| Forecast | PARTIAL | Beats "no change" (error 1.95 against 2.72), but the test and range have faults |
| Source checks | PARTIAL | Row counts and columns only. No checks of value ranges, duplicates or sudden jumps |
| React site, 7 screens | VERIFIED | 27 browser tests passed at 390 and 1280 pixels, with no serious accessibility fault |
| Country analyses | PARTIAL | 5 of 47, all draft text. One late Bangladesh fix was never re-checked |
| Hiding drafts | PARTIAL | Hidden on screen, but 12 to 14 draft parts per country are readable in the public files |
| Exchange-rate updates | UNBUILT | No collector. The feed also quotes old Syrian pounds |
| CI | PARTIAL | Skips the data checks, never builds `web/`, installs mypy without running it, runs on pull requests to `main` only. No run seen |
| Scheduled refresh jobs, fresh-clone test | UNBUILT | Wave 5 |
| README | BROKEN | Describes the old app: 49 countries, Yale and WHO data, a model that is no longer used |
| Old Streamlit app and model scripts | UNTESTED | Kept until Wave 5. `src/train.py` could not be imported when last tried (2026-12-25) |
| Deployment | UNBUILT | No hosting. The old AWS files are in `archive/` |

There is no server, database, login or API, so those benchmark items do not apply.

## Findings

| ID | Severity | Finding | Task |
|---|---|---|---|
| F01 | High | Old indicators drop out after 3 years and move the score. PHL +3.5, SYR +3.1, IND +2.8 | T02 |
| F02 | High | `NY.GDP.PCAP.PP.CD` and `NY.GNP.PCAP.PP.CD` are current prices, but the scoring limits are fixed | T03 |
| F03 | High | The forecast test removes carried values from the actual result but not from the forecast. In 2024 the actual environment pillar rests on CO2 alone. Coverage that year is 22% | T04 |
| F04 | High | All Wave 2 and pilot work is uncommitted, with no second copy known | T01 |
| F05 | Medium | The headline year 2025 rests on 259 real and 430 carried values, with no real environment data. In 2024 it is 482 and 216 | T02 |
| F06 | Medium | Draft text can be read in the public build | T07 |
| F07 | Medium | 28 of 180 installed Python packages have known advisories, including MLflow, Streamlit and Pillow. The new pipeline uses 5 third-party packages; of these only scikit-learn is listed | T06 |
| F08 | Medium | Suspicious source values are used unchecked. See `DATA_ASSESSMENT.md` | T05 |
| F09 | Medium | `refresh --country X --cache FOLDER` deletes the files in FOLDER, whatever they are. Found by reading, not run | T05 |
| F10 | Medium | No Python lock file. `uv.lock` is an empty shell and `pyproject.toml` names a build backend that does not look valid | T06 |
| F11 | Low | The best forecast method is chosen and scored on the same past years, so its error is slightly flattering. The limits also use data up to 2023 | T04 |
| F12 | Low | The "Data and method" page does not list Wikidata, the exchange feed, map or photo sources | T08 |
| F13 | Low | The first visit downloads a 2.9 MB data file and a 721 kB script | T10 |
| F14 | Low | An older worktree on drive C no longer links to this repository. Its two commits are safe on `copilot/worktree-2026-05-10T03-58-37`. Uncommitted files there could not be checked | None, owner to look |

No key patterns were found in any commit, and `npm audit` reported 0 vulnerabilities. No `.env` file was opened.

## Must be preserved

- Decisions in `docs/DECISIONS.md`, the fixed scoring limits idea, and "missing means null".
- Rejected already: generated tourist, route, visa and safety data; Yale EPI; SHAP on a formula;
  AWS, Kestra, Terraform; a server; a chat feature. Do not bring these back.
- The owner's own uncommitted `README.md` edit, the zip and the master prompt.

Raw output: `docs/finalization/evidence/audit-2026-12-29/`.
