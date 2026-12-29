# Feature research, 2026-12-29

From the research strategist Daniel asked for. The strategist opened the data services and pages, unless a line says otherwise.

## Built now

Currency, dated exchange rate, household price level, inflation, daily food cost, price rows in Compare, and a converter.

## Recommended next, in order

| # | What the reader sees | Source | Effort | Main risk | Needs Daniel's yes |
|---|---|---|---|---|---|
| 1 | Globe coloured by price level | Data we have | Small | "Cheap" may read as "good" | No |
| 2 | Practical facts: time zone, plugs, driving side, calling code | Wikidata, 47 of 47 | Medium | Wrong entries; each needs a second check | Yes |
| 3 | Weather by month | World Bank climate service, 47 of 47 | Medium | A country average hides regions; licence page could not be opened | Yes, new source |
| 4 | Official travel warning with date and link | GOV.UK, 47 of 47, Open Government Licence | Medium | Goes out of date; a British view | Yes, new source |
| 5 | A download button on each chart | Own files | Small | Low | No |

**Better exchange rates:** Frankfurter (`https://api.frankfurter.dev/v2/rates?base=USD`) blends official sources, covers every
currency here and already uses new Syrian pounds. It would replace the present feed. It is a new source, so it needs a yes.

## Do not build

| Idea | Reason |
|---|---|
| Rent and restaurant prices | No open source found. Numbeo's terms forbid automated collection without permission |
| Visa checker | The main dataset says its licence does not cover the data |
| "Tap water is safe" | No source answers this for visitors |
| Live trading rates | Not the purpose, and no free service promises to stay up |
| Cost of living inside the score | The World Bank says its price levels are not for strict rankings |

## Known gaps

- Prices for Myanmar, Nepal, Syria and Turkmenistan are from 2021. Yemen's are from 2013, so they are not shown.
- Local market rates can differ greatly from the official ones in Myanmar and Turkmenistan. Their pages say so.
