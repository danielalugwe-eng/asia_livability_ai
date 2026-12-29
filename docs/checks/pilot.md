# Pilot check: SYR, BGD, JPN, IND, SGP (Wave 3)

Checked 2026-12-25 by the Checker. Nothing outside `docs/checks/` was changed.

## Method

- A claim is one fact, one history sentence, one analysis item (summary or bullet), one fun fact, one place, or one photo credit.
- Cited pages were fetched with the project User-Agent, at most one request per second per site. Two refused the fetch (403) and were not retried. One (MAS) returned a "service unavailable" page.
- Analysis numbers were compared with `scores.json`, `indicators.json` and `forecasts.json`.
- **Severity:** *error* = wrong, or breaks a plan rule in a way that changes what the site says. *unsupported* = the sources opened do not say it, or do not meet the two-source rule. *could not verify* = the source could not be opened. *minor* = small problem; the claim still counts as passed.

## Counts

| Country | Claims | Passed | Error | Unsupported | Could not verify |
|---|---|---|---|---|---|
| SYR | 39 | 31 | 5 | 2 | 1 |
| BGD | 39 | 35 | 4 | 0 | 0 |
| JPN | 39 | 32 | 6 | 1 | 0 |
| IND | 41 | 34 | 4 | 3 | 0 |
| SGP | 36 | 32 | 2 | 0 | 2 |
| **Total** | **194** | **164** | **21** | **6** | **3** |

## What held up

- World Bank, UNDP and feed values in `facts` match their sources (except the Syrian exchange rate below).
- All 10 photos: author and licence match the Commons file record, the picture shows the named subject, and all are 1280 px wide.
- History lengths are 92 to 110 words and summaries 30 to 47 words.
- Forecast figures, pillar values and year-on-year changes match the data files, apart from the rows below.
- **Currency, Syria:** confirmed independently. The feed gives 13,010.1 per US$. Euronews (2026-12-24) gives the new pound as 134.5 official and 157 to 158 parallel on 17 December; Al Jazeera gives about 11,000 old pounds before redenomination. The feed therefore still quotes old pounds. No other pilot country has a new currency or removed zeros in the sources opened.

## SYR

| Severity | Field | File says | Found | URL |
|---|---|---|---|---|
| error | facts.exchange_rate | 130.1, cites the feed | The feed says 13010.1. 130.1 is the analyst's own division by 100, and matches neither the official 134.5 nor the parallel 157 to 158. The conversion note sits only in `analysis.uncertain`. | https://www.euronews.com/2026/12/24/year-after-syria-cuts-two-zeros-new-pound-weakens-as-inflation-hits-38 |
| error | facts.population | approved | Only the World Bank. No second producer. | https://api.worldbank.org/v2/country/SYR/indicator/SP.POP.TOTL?format=json&date=2025 |
| error | facts.price_level | 21.54, approved | Only the World Bank. It is also a **2022** value, and the fact shows no year. | https://api.worldbank.org/v2/country/SYR/indicator/PA.NUS.GDP.PLI?format=json&mrv=1 |
| error | facts.hdi | 0.563, approved | Only UNDP. No second check. | https://hdr.undp.org/sites/default/files/2026_HDR/HDR26_Composite_indices_complete_time_series.csv |
| error | fun_facts[2] | "...is considered the oldest mosque still in use in its original form." | Copied from the source almost word for word ("It is considered to be the oldest mosque still in use in its original form"). | https://en.wikipedia.org/wiki/Umayyad_Mosque |
| unsupported | places[0] Damascus | "listed as in danger since 2013" | The cited page says endangered **2013–2018**. Wikipedia's danger list still shows the site, so the claim may be right, but the cited source contradicts it. | https://en.wikipedia.org/wiki/Old_city_of_Damascus |
| unsupported | analysis.uncertain[4] | "Arabic is reported to remain the only official language" | The cited decree article says Kurdish is a national language "alongside Arabic". It says nothing about an only official language. | https://www.aljazeera.com/news/2026/1/17/syria-decree-grants-kurds-new-rights-formally-recognising-kurdish-language |
| could not verify | history, parliament and SDF sentence | parliament met July 2026; SDF dissolved August | Each event has only one source that opens (PBS; Al Jazeera), and both say it. The second ones returned 403. The two-source rule is not met. | https://www.newarab.com/news/syrias-first-post-assad-parliament-holds-inaugural-session ; https://www.timesofisrael.com/syrian-kurdish-leader-says-armed-force-dissolved-capping-integration-with-damascus/amp/ |
| minor | facts.capital, facts.area_km2 | approved | Correct on Wikidata, but no second check is recorded. Wikidata's area equals the World Bank figure and may be copied from it. | https://www.wikidata.org/wiki/Q858 |
| minor | what_changed[1] | health rose 9.41 points | 59.7237 − 50.3071 = 9.42. | scores.json |
| minor | fun_facts[1] | "as many as 1,800 complete clay tablets" | Phrase taken from the source. | https://en.wikipedia.org/wiki/Ebla_tablets |
| minor | history | "2500 BC" and "1300 BCE" | Mixed era labels. | — |
| minor | places (all 5) | Wikipedia sources | The plan names UNESCO and official tourism sites for places. | — |

Other post-2020 events pass with two sources: Assad ousted (PBS, Al Jazeera), Caesar Act repeal (PBS, Al Jazeera), new pound (Al Jazeera, Euronews).

## BGD

| Severity | Field | File says | Found | URL |
|---|---|---|---|---|
| error | analysis.strengths[1] | "**Income** per person at PPP rose from US$6,641 to US$10,154" | Those are **GDP** per person (`NY.GDP.PCAP.PP.CD`). Income (`NY.GNP.PCAP.PP.CD`) went from 6,920 to 10,710. | indicators.json |
| error | facts.population | approved | Only the World Bank. | https://api.worldbank.org/v2/country/BGD/indicator/SP.POP.TOTL?format=json&date=2025 |
| error | facts.price_level | approved | Only the World Bank. | https://api.worldbank.org/v2/country/BGD/indicator/PA.NUS.GDP.PLI?format=json&date=2025 |
| error | facts.hdi | approved | Only UNDP. | https://hdr.undp.org/sites/default/files/2026_HDR/HDR26_Composite_indices_complete_time_series.csv |
| minor | fun_facts[2] | "A 2015 census counted about 106 Bengal tigers" | True, but out of date: the 2024 survey counted 125. | https://news.mongabay.com/2024/10/tiger-population-census-in-bangladesh-shows-a-hopeful-upward-trend-in-the-sundarbans |
| minor | facts.currency | approved | Only Wikidata is recorded. | https://www.wikidata.org/wiki/Q902 |
| minor | places (all 3), fun_facts (all 3) | Wikipedia only | The claims hold. The Checker also confirmed the three places on UNESCO (whc.unesco.org/en/list/798, /321, /322); the file should cite those. | https://whc.unesco.org/en/list/321/ |
| minor | analysis.uncertain[3] | "Wikipedia gives about 148,460" | Correct, but Wikipedia is not in `analysis.sources`. | https://en.wikipedia.org/wiki/Bangladesh |

Post-2020 events pass: 2024 uprising and February 2026 election (Al Jazeera, PBS), graduation delay (Prothom Alo, Financial Express). Capital and state language are confirmed by the Constitution pages.

## JPN

| Severity | Field | File says | Found | URL |
|---|---|---|---|---|
| error | analysis.summary | "Health and the economy are its strongest results" | By score, safety and infrastructure (95.18) is above the economy (89.39). | scores.json |
| error | analysis.strengths[0] | health "first of **45** in 2025" | 47 countries have a 2025 health score. | scores.json |
| error | analysis.weaknesses[0] | education "17th of **45**" | 46 countries have a 2025 education score. | scores.json |
| error | facts.population | approved | Only the World Bank. The official page cited for other facts gives a different figure (122,974,711, February 2026). | https://www.japan.go.jp/japan/ |
| error | facts.price_level | approved | Only the World Bank. | https://api.worldbank.org/v2/country/JPN/indicator/PA.NUS.GDP.PLI?format=json&date=2025 |
| error | facts.hdi | approved | Only UNDP. | https://hdr.undp.org/sites/default/files/2026_HDR/HDR26_Composite_indices_complete_time_series.csv |
| unsupported | history, Takaichi sentence | two sources | Not independent: both carry the same wire text (Al Jazeera is marked "By News Agencies"; PBS is AP, with identical sentences). The fact itself is stated by both. | https://www.aljazeera.com/news/2025/10/21/japans-parliament-confirms-hardliner-takaichi-as-countrys-first-female-pm |
| minor | facts.capital, area_km2, languages, currency | approved | All correct on japan.go.jp, but that is the only source recorded. | https://www.japan.go.jp/japan/ |

All three `analysis.sources` URLs open. Life expectancy and GDP values match; most other analysis numbers rest on the data files only. Fees on the Himeji and Hiroshima pages match.

## IND

| Severity | Field | File says | Found | URL |
|---|---|---|---|---|
| error | facts.exchange_rate | 92.9027, **approved** | One feed only (the other four countries mark it draft). The Embassy page cited for other facts says about **95.25** per US$. | https://www.eoibucharest.gov.in/page/india-1 |
| error | facts.population | approved | Only the World Bank is recorded. The Embassy page says about 1.47 billion but is not recorded as the check. | https://api.worldbank.org/v2/country/IND/indicator/SP.POP.TOTL;PA.NUS.GDP.PLI;AG.SRF.TOTL.K2?format=json&source=2&date=2024:2025 |
| error | facts.price_level | approved | Only the World Bank. | same URL |
| error | facts.hdi | approved | Only UNDP. | https://hdr.undp.org/sites/default/files/2026_HDR/HDR26_Composite_indices_complete_time_series.csv |
| unsupported | history, "In 2023 India passed China" | two sources | Both are **April 2023 projections** from the same UN estimate ("will be", "is projected"). Neither reports that it happened. The Moon landing half of the sentence passes. | https://www.un.org/development/desa/pd/node/4293 ; https://www.pbs.org/newshour/world/indias-population-to-become-the-worlds-largest-by-end-of-april-un-projects |
| unsupported | history, May 2025 sentence | attack, "exchanged military action", ceasefire | The ceasefire is supported by UN News and Pakistan's foreign ministry. The attack is in UN News only. The exchange of military action appears only in a UN News related-story teaser ("Indian military operations"); the ministry page does not mention it. | https://news.un.org/en/story/2025/05/1163116 ; https://mofa.gov.pk/press-releases/un-secretary-generals-remarks-regarding-the-ceasefire-agreement-and-regional-peace-2 |
| unsupported | history, "A new national census began in 2026" | | Both sources say it was **scheduled** (to begin 1 April; April to September). Neither says it began. | https://pib.gov.in/PressReleasePage.aspx?PRID=2255461 ; https://www.businesstoday.in/india/story/initial-phase-of-census-2027-to-begin-on-april-1-houselisting-to-be-done-within-30-day-period-509920-2026-01-08 |
| minor | history, Indus sentence | | Very close to the source wording. | https://en.wikipedia.org/wiki/History_of_India |
| minor | analysis.sources | World Bank licence page | It supports no claim in the analysis. | https://datacatalog.worldbank.org/public-licenses |

The India history sources all open. The Moon landing and Modi's third term have two good sources each. Taj Mahal fees and all five UNESCO descriptions match.

## SGP

| Severity | Field | File says | Found | URL |
|---|---|---|---|---|
| error | facts.price_level | approved | Only the World Bank. | https://api.worldbank.org/v2/country/SGP/indicator/PA.NUS.GDP.PLI?format=json&date=2024:2025 |
| error | facts.hdi | approved | Only UNDP. | https://hdr.undp.org/sites/default/files/2026_HDR/HDR26_Composite_indices_complete_time_series.csv |
| could not verify | facts.currency | approved, cites MAS | The page returned "service is currently unavailable". Wikidata does list the Singapore dollar. | https://www.mas.gov.sg/currency/history-of-currency-in-singapore |
| could not verify | fun_facts[2] | own notes and coins since 1967, as did Malaysia and Brunei | Same page; no other source cited. | same URL |
| minor | facts.capital, facts.languages | approved | Correct on Wikidata (four official languages), but only Wikidata is recorded. | https://www.wikidata.org/wiki/Q334 |

Population passes: the Ministry of Health table (6,111.2 thousand) independently matches the World Bank. Area figures (735.7, 744.3, and Wikidata's 719.1) are confirmed. The 2024 change of prime minister has two sources (Al Jazeera, NBC/AP).

## Mistakes in two or more countries, with proposed rules

| # | Mistake | Countries | Proposed rule for later analysts |
|---|---|---|---|
| 1 | Price level and HDI (and mostly population) marked `approved` with one producer | SYR BGD JPN IND SGP (population: not SGP) | Mark `approved` only when two different producers give the value. A second fetch, mirror or copy of the same dataset does not count. Otherwise `draft`. (If the owner wants official single-producer series to count, change the plan instead.) |
| 2 | Capital, area, languages or currency `approved` with only one source recorded | SYR BGD JPN SGP | Record both sources (the schema holds one `source_url`, so the lead must add a second field), or mark `draft`. |
| 3 | Post-2020 event without two real sources: unopened, same wire story, forecast or schedule used as proof of an event, or only part of the sentence covered | SYR JPN IND | Open both. They must not share wire copy or one underlying release. Each must report that it happened. Every part of the sentence needs both; otherwise cut that part. |
| 4 | Wikipedia used where the plan names other sources (places), or as the only source | SYR BGD | Places come from UNESCO or an official tourism page. Do not rest a fact on Wikipedia alone. |
| 5 | Wording copied or barely changed from the source | SYR IND | Read the source, close it, then write. No run of seven or more words from a source. |
| 6 | Exchange-rate source is an `@latest` URL, so it will stop showing the stored value | SYR BGD JPN IND SGP | Cite the dated feed URL, keep one status for all countries, and sanity-check the rate against one other source (redenominations, stale feeds). |

## Not checked

- Whether the exchange feed's licence allows reuse (plan section 2). `manifest.json` also lists no licence entry for the feed, Wikidata or the photos.
- Four Syrian places (Aleppo, Palmyra, Bosra, Krak) were checked against their cited Wikipedia pages only.
- Differences from `app/country_profiles.py` (analyst step 7).

## Second pass

Checked 2026-12-25 after the analysts' edits. Only new or changed claims were checked. The tables above describe the first versions.

### Result

All 21 first-pass errors and all 6 unsupported items are gone: corrected, moved to `draft`, or removed. Two new small items are unsupported, both in BGD.

| Severity | Country | Field | File says | Found | URL |
|---|---|---|---|---|---|
| unsupported | BGD | fun_facts[1] | A 1988 amendment changed Dacca to Dhaka **and** Bengali to Bangla | The cited page covers only Dacca to Dhaka. Bengali to Bangla is on section-24550, which the fun fact does not cite. Both pages together support the dates and the changes. "Two English spellings" is the analyst's wording. | http://bdlaws.minlaw.gov.bd/act-367/section-24553.html |
| unsupported | BGD | places[1] Bagerhat | "the many-domed Sixty Dome Mosque" | The cited page names the Shait-Gumbad Mosque but never says "Sixty Dome" or mentions domes. The rest of the description is supported. | https://whc.unesco.org/en/list/321/ |
| could not verify (unchanged) | SGP | facts.currency (still `approved`), fun_facts[2] | cite the MAS page | The page did not open in the first pass, and no other source was added. | https://www.mas.gov.sg/currency/history-of-currency-in-singapore |

### BGD places and the UNESCO pages

The analyst got 403 and still cited them, which plan rule 4 does not allow. The Checker did see all three pages: they were fetched once during the first pass (HTTP 200) and the saved copies were re-read now, with no new request.

- **Sundarbans (798):** supported (tidal waterways, small islands, mangrove forest, Bengal tiger, inscribed 1997).
- **Bagerhat (321):** 15th century, brick buildings and inscription in 1985 supported; "Sixty Dome" and "many-domed" are not on the page.
- **Paharpur (322):** supported (large Buddhist monastery, Pala patronage, inscribed 1985).

### New sources and claims that passed

- **SYR exchange rate 134.5 (`draft`):** Euronews gives it as the official rate in new pounds. The feed problem is avoided. The article does not date 134.5 as precisely as the parallel rate.
- **SYR history:** parliament (PBS, Al Jazeera), SDF dissolution (Al Jazeera, Euronews) and Caesar repeal (PBS, The National) each have two independent sources that say it. New summary rank, 9.42, and the reworded Ebla and Umayyad fun facts pass.
- **BGD:** rewritten history (election result, LDC delay), tiger survey, GDP label and the Bangladesh Bank currency page pass.
- **IND history:** rewritten text matches its sources. Moon landing (Space.com, Universe Today) and third term (Al Jazeera, KPBS/NPR) are independent pairs. Hampi fun fact and Ajanta description match UNESCO.
- **JPN history:** Columbia, National Diet Library and Wikipedia support the text. Takaichi now has two independent sources (Al Jazeera, CNBC). Summary, "first of 47" and "17th of 46" match `scores.json`.
- **All:** the dated exchange feed URL opens and matches BDT, JPY, INR and SGD.

### Still open (not errors or unsupported claims)

- `places` is empty for SYR; the plan asks for 3 to 5.
- BGD has 2 fun facts; the plan asks for 3.
- BGD history now starts in 2024 and leaves out 1947 and 1971.
- BGD history repeats a PBS clause: "The Bangladesh Nationalist Party and its partners won 212 seats" (minor).
- Several `approved` facts in BGD, JPN, IND and SYR still record a single source (first-pass repeated mistake 2).
- IND exchange rate is now `draft`, but 92.90 still differs from the Embassy page's 95.25.
