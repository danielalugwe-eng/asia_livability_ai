# Continuation plan, for Daniel's approval

Status: **PROPOSED**, 2026-12-29. Building starts only after Daniel approves.

**Goal:** finish the existing plan (`CLAUDE_AGENT_PLAN.md`) with correct numbers and evidence for each
claim. The product, data sources, pillars and weights stay the same.

**Why fix the method first:** every country analysis quotes scores. Writing 42 more before D1 to D3
are settled would mean writing them twice.

| Stage | Tasks | Result |
|---|---|---|
| 1. Protect | T01, T00 | Work saved locally; audit independently checked |
| 2. Correct the numbers | T02, T03, T04, T05 | Trends and forecasts mean what they say |
| 3. Make it repeatable | T06, T07, T13 | Clean install, CI covers everything, drafts private |
| 3b. Add 3D | T19, then T20 | 3D map first. Daniel tries it, then the other screens follow |
| 4. Bring the pilot up to date | T11, T08 | Five accurate countries and a true README |
| 5. Prove it | T14, T15, T16, T17, T18 | Tests, screenshots, outside review, final report |
| 6. Complete coverage | T12, T09, T10 | All 47 countries and scheduled updates |

Stage 6 can come before stage 5. With stage 5 first, the project can be shown sooner with 5 written
analyses and scores for all 47 countries, and the site must state that clearly.

## How work is checked

- A failing test is written before each fix.
- A separate reviewer repeats every check. At most two builders work at once.
- Changed scores come with a before and after table.

## What approval covers

Tasks T00 to T08, T11 and T13 to T20, with the recommended answers to D1 to D3 and D8, and local commits on
`living-profiles`. It does **not** cover pushing, merging, publishing, spending, the 42 analyses, or
new packages other than the 3D ones in D11. Each needs its own yes.

**Target class:** PORTFOLIO READY. Nothing here aims for or supports PRODUCTION READY.
