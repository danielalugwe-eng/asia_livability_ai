# Data assessment

> This describes the data **before** the fixes of 2026-12-29. For now, see `docs/STATE.md`.

Checked 2026-12-29 against `web/public/data/` and the downloads saved on 2026-12-25.

## Datasets

| Dataset | Publisher and licence | Covers | Used for | Known limits |
|---|---|---|---|---|
| World Bank indicators API (16 series) | World Bank, CC BY 4.0 by default. Each series' own terms were not checked | 2000 to 2023, 2024 or 2025, by series | Scores, population, price level | Late and uneven updates |
| Human Development Report 2026 time series | UNDP, CC BY 3.0 IGO | 2000 to 2025 | Schooling, HDI | Editions must not be mixed |
| Wikidata | Wikimedia, CC0 (not re-checked in this audit) | Current | Capital, language, area, currency in 5 country files | Needs a second source |
| `fawazahmed0/currency-api` | Community project, CC0 1.0 | Daily | Exchange rates in 4 country files | Quotes old Syrian pounds, about 100 times too high |
| Wikimedia Commons photos (10) | Licence and author stored per photo | n/a | Travel | Checked in the pilot |
| Natural Earth shapes | Public domain | 47 shapes | Map | Borders are illustrative |

Source addresses are in `src/livability/sources.py` and in each country file. The World Bank and
UNDP usually update yearly; that frequency is from general knowledge, not checked here.

## Kinds of value

| Kind | In this project |
|---|---|
| Real | 21,106 indicator values |
| Derived | 293 interpolated and 823 carried values, all scores and ranks |
| Model output | 235 forecast rows |
| Synthetic | Invented countries XAA to XAE in `tests/fixtures/` only, marked `sample: true` |

## Results

- No duplicate keys, no unknown countries, no score outside 0 to 100, no forecast outside its own range.
- 45 of 47 countries are ranked in 2025. PRK and YEM lack data.
- Missing completely: PSE has no CO2; PRK has no GDP, income, health spending, education spending,
  price level, HDI, mean schooling or homicide rate; IRQ has no education spending; LAO has no homicide rate.

## Values that need a decision or a note

These are what the source sent. They were not compared with a second source.

| Country | Series | Values | Concern |
|---|---|---|---|
| QAT | Education spending | 3.5% in 2012, **0.0%** in 2013, 3.1% in 2014 | Zero is almost certainly a missing value |
| PRK | Infant mortality | 57.7 in 2002, 27.3 in 2003 | Looks like a break in the series |
| KHM | Internet users | 6% in 2015, 32% in 2016, 65% in 2018, 52% in 2019 | Looks like changing survey methods |
| MMR | Homicide rate | 3.0 in 2020, 28.7 in 2021, 3.9 in 2022 | Cause unknown |
| QAT | GDP per person | 144,075 in 2014, 98,624 in 2015 | Large drop, probably current prices |

## How old the values are

| Year | Real | Carried |
|---|---|---|
| 2022 | 683 | 30 |
| 2023 | 667 | 42 |
| 2024 | 482 | 216 |
| 2025 | 259 | 430 |

Counts cover scored indicators only. No country has a real 2025 environment value.

## Experiment 1: what to do with old values

| | Today | 1. Carry without limit | 2. Drop from every year |
|---|---|---|---|
| Countries moving over 1 point, 2024 to 2025 | 8 | 1 | 1 |
| India, 2024 to 2025 | +3.22 | +0.46 | +0.46 |
| 2025 values older than 3 years | 0 | 54 | 0 |
| Oldest value used in 2025 | 3 years | **21 years** | 3 years |
| 2025 ranks changed | n/a | 29 countries, up to 6 places | none |
| Forecast error (ridge) | 1.95 | 2.03 | 1.58 |

Option 2 changes past scores instead: by 0.9 points on average, and by 6.2 at most (MMR, 2015).
It removes 54 country and indicator pairs, including the homicide rate for 24 countries, so their
safety pillar then rests on electricity and internet access. Forecast errors are measured against
slightly different actual scores in each column, so treat small differences with care.

## Experiment 2: current or constant prices

| | Published (current) | Constant GDP + UNDP constant income |
|---|---|---|
| Average economy pillar gain, 2000 to 2024 | 19.7 | 11.1 |
| Average overall gain, 2000 to 2024 | 15.3 | 13.3 |
| Countries ranked in 2025 | 45 | 46 |
| 2025 ranks changed | n/a | 28 countries, up to 3 places |

The World Bank's own constant income series has only 797 rows, against 1,162 now. The UNDP file we
already download has constant income for 46 countries (1,196 rows), so no new source is needed.
Health spending is also in current US dollars. Its effect was not measured.
Experiments 1 and 2 were not run together.

## Research behind the recommendations

Read as search summaries on 2026-12-29, not as full documents.

- The World Bank describes `NY.GDP.PCAP.PP.KD` as adjusted for price changes, reference year 2021
  ([series page](https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD?lang=en)).
- UNDP's HDI uses constant 2021 PPP income with fixed limits
  ([HDR 2025 technical notes](https://hdr.undp.org/sites/default/files/2025_HDR/HDR25_Technical_Notes.pdf)).
- The European Commission's guide says every way of handling missing data has flaws, and it lists
  leaving data out as one option
  ([step 3](https://knowledge4policy.ec.europa.eu/composite-indicators/10-step-guide/step-3-imputation-missing-data_en)).
  It does not settle which option is right here.
- Ranges built only from past errors may not reach their stated coverage
  ([arXiv 2309.07435](https://ar5iv.labs.arxiv.org/html/2309.07435)).

**What should not change:** the five pillars, their weights, the fixed limits idea and the data sources.
A high score describes these indicators, not the worth of a place or its people, and a pillar
that moves with the score is not proof that it caused anything.
