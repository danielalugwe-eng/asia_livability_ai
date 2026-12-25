# State

## Waves

- [x] Wave 0: set up
- [x] Wave 1: make the score true
- [ ] Wave 2: data, forecasts and site on sample data
- [ ] Wave 3: a fresh analysis for each country
- [ ] Wave 4: join it together
- [ ] Wave 5: finish

## Data sources, tested 2026-12-25

One small request each. This shows the source answers, not that all its data is complete.

| Source | Result |
|---|---|
| World Bank API | Reachable |
| World Bank `PA.NUS.PPPC.RF` | Not found. Use `PA.NUS.GDP.PLI`. |
| UNDP time series CSV | Reachable |
| Wikidata SPARQL | Reachable |
| Exchange-rate feed | Reachable. Its repository licence is CC0 1.0. |
| UNESCO list | Reachable |
| Wikimedia Commons API | Reachable |

## Open problems

- The old environment pillar is 50 for every country and year, so current scores are not reliable.
- The other indicator codes in the plan are not yet tested one by one.
- `src/train.py` does not import where `setuptools` is missing, because `mlflow` needs `pkg_resources`.
- `README.md` still describes Docker, DVC and AWS. Wave 5 rewrites it.

## Countries

- [ ] CHN China
- [ ] JPN Japan
- [ ] KOR Korea, Rep.
- [ ] MNG Mongolia
- [ ] PRK Korea, Dem. People's Rep.
- [ ] BRN Brunei Darussalam
- [ ] IDN Indonesia
- [ ] KHM Cambodia
- [ ] LAO Lao PDR
- [ ] MMR Myanmar
- [ ] MYS Malaysia
- [ ] PHL Philippines
- [ ] SGP Singapore
- [ ] THA Thailand
- [ ] TLS Timor-Leste
- [ ] VNM Viet Nam
- [ ] AFG Afghanistan
- [ ] BGD Bangladesh
- [ ] BTN Bhutan
- [ ] IND India
- [ ] LKA Sri Lanka
- [ ] MDV Maldives
- [ ] NPL Nepal
- [ ] PAK Pakistan
- [ ] KAZ Kazakhstan
- [ ] KGZ Kyrgyz Republic
- [ ] TJK Tajikistan
- [ ] TKM Turkmenistan
- [ ] UZB Uzbekistan
- [ ] ARE United Arab Emirates
- [ ] ARM Armenia
- [ ] AZE Azerbaijan
- [ ] BHR Bahrain
- [ ] GEO Georgia
- [ ] IRN Iran, Islamic Rep.
- [ ] IRQ Iraq
- [ ] ISR Israel
- [ ] JOR Jordan
- [ ] KWT Kuwait
- [ ] LBN Lebanon
- [ ] OMN Oman
- [ ] PSE West Bank and Gaza
- [ ] QAT Qatar
- [ ] SAU Saudi Arabia
- [ ] SYR Syrian Arab Republic
- [ ] TUR Turkiye
- [ ] YEM Yemen, Rep.
