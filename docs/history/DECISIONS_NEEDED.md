# Decisions needed from Daniel

**D1, D2, D3, D4, D8 and D11 were approved as recommended on 2026-12-29** (`DECISION_LOG.md`, L06). They are
kept here for the reasons. D3 was then replaced
by Daniel's request for the newest data (L07). D5, D6, D7, D9 and D10 are still open. Numbers come from `DATA_ASSESSMENT.md`.

## D1. What happens to an indicator with no recent data?

1. Carry the last value without limit. Some 2025 values would be up to 21 years old.
2. **Recommended: leave it out of that country's score in every year.** This removes the false jumps,
   keeps all 2025 ranks as they are and uses nothing older than 3 years. The cost: past scores
   change by 0.9 points on average, and 24 countries lose the homicide rate from their safety pillar.
   The site must say so on those pages.
3. Keep today's rule and explain the jumps.

## D2. Should money be measured in constant prices?

**Recommended: yes.** Use World Bank `NY.GDP.PCAP.PP.KD` and UNDP's constant income, both from sources
already approved. Otherwise inflation looks like progress. Limits for these two series would be
recalculated once. 28 countries would change rank in 2025, by at most 3 places.

## D3. Which year is the headline?

Today it is 2025, where 62% of scored values are carried and no environment value is real.
**Recommended: show the latest year in which at least half of the scored values are real.** That is
2024 now (69% real). 2025 would stay selectable and be marked "Estimated".

## D4. May local commits start?

**Recommended: yes, on `living-profiles`, without pushing.** Wave 2 and the pilot exist only as
uncommitted files. The commits would leave out your `README.md` edit, the zip, `uv.lock` and
`models/best_params_rf.yaml`.

## D11. May the 3D packages be installed?

Daniel asked for a 3D map and 3D views on 2026-12-29. **Recommended: yes**, for `three`,
`@react-three/fiber`, `@react-three/drei` and, for development, `@types/three`. All are free (MIT
licence) and their stated requirements accept our React 19.3. The existing map shapes can be reused,
so no map service, account or key is needed. The cost is a larger download, so 3D loads only when opened.

## Can wait

| ID | Question | Recommendation |
|---|---|---|
| D5 | Is the product called "Asia Livability AI" or "SEA Livability AI"? | Asia. It covers 47 countries, and only 11 are in Southeast Asia |
| D6 | Who is the intended user? The README must say | People comparing countries to live in or study, and recruiters viewing the portfolio |
| D7 | When should the other 42 country analyses run? The estimate is 8 million tokens, two at a time | After D1 to D3 are built. Then approve in groups of five |
| D8 | May the old Streamlit app and model scripts move to `archive/` now, not in Wave 5? | Yes. It removes most packages with advisories from the active project |
| D9 | Which licence should the repository have? None exists | Your choice. MIT is common for portfolio code; data keeps its own licences |
| D10 | May a push happen, so CI runs for the first time on this work? | After T06 |
