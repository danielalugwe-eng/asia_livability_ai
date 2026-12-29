# Architecture review

Date: 2026-12-29. **Verdict: keep the design.** It is simple, matches the size of the data and has
no server to secure. The gaps are in checks, dependencies and documentation.

## Design today

```mermaid
flowchart LR
  WB[World Bank API] --> S[sources.py: download, cache, row checks]
  UN[UNDP file] --> S
  S --> B[build.py: fill gaps, pillars, scores, ranks]
  B --> F[forecast.py: 3 methods, test on past years]
  B --> V{JSON Schema check}
  F --> V
  V -->|all pass| J[(web/public/data)]
  V -->|any fail| K[Keep the last good files]
  A[Country analyst + checker] --> J
  J --> Z[Zod check in the browser] --> R[React site, static]
```

## What is sound

- One direction of flow. Python calculates, and React only re-weights the pillars.
- The score exists in two languages, but a test compares every exported row to 0.01.
- Every output is checked before any file is replaced, and each file is replaced in one step.
- The forecast rebuilds its gaps for each past starting year, so later values do not leak in.
- An invalid file shows a message, not a blank page. This is tested.

## What needs work

| Area | Gap | Task |
|---|---|---|
| Contracts | Each shape is written twice: JSON Schema for Python and Zod for the browser. No test confirms they agree on bad data | T05 |
| Validation | No limits on values, duplicates or sudden jumps | T05 |
| File safety | `refresh --country` empties whichever cache folder it is given | T05 |
| Dependencies | One list mixes the new pipeline (5 packages) with the old app and its advisories | T06 |
| Build | CI ignores the site and the data checks | T06 |
| Privacy of drafts | The public build copies unapproved text | T07 |
| Logging | Two printed lines and no saved run record. Enough for a manual job, but not for a scheduled one | T09 |

## Compared with the owner's other project

Read from another project of the owner (its README, working agreement, architecture, test checklist,
defect and decision registers). Nothing there was changed.

| Benchmark practice | Here today | Adopt? |
|---|---|---|
| Decision register: only the owner decides, each entry dated | `docs/DECISIONS.md`, no dates per entry | Yes, `DECISION_LOG.md` |
| Defect register with severity and a proving test | Open problems listed in `STATE.md` | Yes, in the task registry |
| Independent reviewer, never the author | Used for the pilot only | Yes, for every task |
| Session evidence: commands, outputs, screenshots | Pilot report only | Yes, `evidence/` |
| Honest PASS, FAIL, BLOCKED | Yes | Keep |
| README with PowerShell steps and limits | Out of date | Yes, T08 |
| Guard review of new code: reuse first, no swallowed errors | Not recorded | Yes, in each QA review |
| CI | Exists here. The benchmark has no GitHub workflow | Keep and extend ours |
| Accounts, merchants, database, AI agents, refunds | n/a | **No**, not part of this product |

## Not recommended

A server, a database, a new model, MLflow for the new pipeline, or a user interface library. None
solves a problem found in this audit.
