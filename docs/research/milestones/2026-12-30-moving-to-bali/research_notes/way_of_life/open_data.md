# Open data on how people live, for the 47 countries

Checked on 30 December 2026. Coverage was counted by calling each publisher's API, or by downloading its file, and matching the results to the 47 ISO3 codes. "Newest year" is the newest year any of the 47 countries has.

## My top five

| # | What it shows | Code | Coverage | Licence |
|---|---|---|---|---|
| 1 | Adults who do not move enough | WHO `NCD_PAC` | 47 of 47, 2022 | WHO data terms: free reuse "for public health purposes" (see licences) |
| 2 | People living there who were born abroad | World Bank `SM.POP.TOTL.ZS` | 47 of 47, 2024 | CC BY 4.0 |
| 3 | How people rate their own lives, 0 to 10 | World Happiness Report 2026, Figure 2.1 file | 39 of 47 for 2025; 44 of 47 with any year | CC BY 4.0 |
| 4 | Hours people work each week | ILO `HOW_TEMP_SEX_ECO_NB_A` | 38 of 47, 33 of them since 2020 | CC BY 4.0 |
| 5 | Women who work or look for work | World Bank `SL.TLF.CACT.FE.ZS` | 47 of 47, 45 of them for 2025 | CC BY 4.0 |

Reasons:

1. The closest open measure of a fitness culture that covers every country. It measures movement of all kinds, not gyms or sports clubs. A **high** number means **less** active people.
2. Shows how used a place is to people from abroad. It counts all migrants, including labourers and refugees. It does not count remote workers.
3. The only open measure found of how people feel about their lives. Show "no data" for the missing countries.
4. Shows the pace of work. Show the year next to each value, because some are old.
5. Says something real about daily life and has no gaps. Urban share (`SP.URB.TOTL.IN.ZS`) or adult obesity (`NCD_BMI_30C`) could take this place.

## Full table

| Indicator | Publisher and code | Newest year | Countries of 47 | Missing or old | Licence | Can we republish? |
|---|---|---|---|---|---|---|
| Adults not active enough, % (crude) | WHO `NCD_PAC` | 2022 | 47 | None | WHO data terms | Probably, with conditions |
| The same, adjusted for age | WHO `NCD_PAA` | 2022 | 47 | None | WHO data terms | Probably, with conditions |
| Adult obesity, % (crude) | WHO `NCD_BMI_30C` | 2024 | 47 | None | WHO data terms | Probably, with conditions |
| Teenagers active every day, % | WHO `PHYSICALACTIVITY_ADO_PREV_7DAY` | 2025 | 38 | IND IRN MDV PAK PRK SAU SGP TKM UZB | WHO data terms | Probably, with conditions |
| Adult overweight, % | World Bank `SH.STA.OWAD.ZS` (from WHO) | 2022 | 47 | None | CC BY 4.0 | Yes, with credit |
| Born abroad, % of people | World Bank `SM.POP.TOTL.ZS` (from UN) | 2024 | 47 | None | CC BY 4.0 | Yes, with credit |
| Women in the labour force, % | World Bank `SL.TLF.CACT.FE.ZS` (ILO model) | 2025 | 47 | 45 have 2025; oldest 2022 | CC BY 4.0 | Yes, with credit |
| Unemployment, % | World Bank `SL.UEM.TOTL.ZS` (ILO model) | 2025 | 47 | 45 have 2025; oldest 2022 | CC BY 4.0 | Yes, with credit |
| Youth unemployment, % | World Bank `SL.UEM.1524.ZS` (ILO model) | 2025 | 47 | 45 have 2025; oldest 2022 | Not checked for this series | Check first |
| People living in towns and cities, % | World Bank `SP.URB.TOTL.IN.ZS` | 2025 | 47 | None | CC BY 4.0 | Yes, with credit |
| People per square km | World Bank `EN.POP.DNST` | 2024 | 47 | None | Not checked for this series | Check first |
| Life expectancy | World Bank `SP.DYN.LE00.IN` | 2024 | 47 | None | Not checked for this series | Check first |
| People aged 65 or older, % | World Bank `SP.POP.65UP.TO.ZS` | 2025 | 47 | None | Not checked for this series | Check first |
| Internet users, % | World Bank `IT.NET.USER.ZS` | 2025 (12 countries) | 46 | PRK; 43 are since 2020 | CC BY 4.0 | Yes, with credit |
| Income per person, PPP | World Bank `NY.GNP.PCAP.PP.CD` | 2025 (42 countries) | 46 | PRK | Not checked for this series | Check first |
| Homicides per 100,000 | World Bank `VC.IHR.PSRC.P5` | 2023 | 45 | LAO PRK; 30 are since 2020 | Not checked for this series | Check first |
| Income inequality (Gini) | World Bank `SI.POV.GINI` | 2025 (2 countries) | 36 | List A; 28 are since 2020, oldest 2010 | CC BY 4.0 | Yes, with credit |
| Poverty at $3.00 a day | World Bank `SI.POV.DDAY` | 2025 (2 countries) | 36 | List A; 28 are since 2020 | CC BY 4.0 | Yes, with credit |
| Poverty at $4.20 and $8.30 a day | World Bank `SI.POV.LMIC`, `SI.POV.UMIC` | 2025 (2 countries) | 36 | List A; 28 are since 2020 | Not checked for these series | Check first |
| Poverty at the national line | World Bank `SI.POV.NAHC` | 2025 (4 countries) | 32 | 21 are since 2020; each country sets its own line | Not checked for this series | Check first |
| Weekly hours worked, from surveys | ILO `HOW_TEMP_SEX_ECO_NB_A` (total) | 2025 | 38 | BHR CHN KWT OMN PRK SAU SYR TKM UZB; old: YEM 2014, TJK 2016, NPL 2017 | CC BY 4.0 | Yes, with credit |
| Weekly hours worked, modelled | ILO `HOW_2EMP_SEX_NB_A` | 2025, with projections to 2027 | 45 | LBN PSE | CC BY 4.0 | Allowed, but not advised (see below) |
| Life evaluation, 0 to 10 | World Happiness Report 2026 | 2025 | 39 for 2025; 44 any year | None at all: BRN PRK TLS. Older only: BTN 2018, QAT 2018, SYR 2018, MDV 2020, TKM 2021 | CC BY 4.0 | Yes, with credit |
| Average household size | UN DESA Household Size and Composition 2022 | 2020 | 40 | ARE BHR BRN KWT LBN LKA SAU; only 25 are from 2015 or later | CC BY 3.0 IGO | Yes, with credit |
| Giving and helping strangers | CAF World Giving Report | Not measured | Not measured | No dataset download seen | "All rights reserved" | No, not without permission |

List A, the countries with no Gini or international poverty figure: AFG AZE BHR BRN KHM KWT OMN PRK SAU SGP TKM.

## Licences, as the publishers write them

**World Bank.** The API gives a licence for each series. It says "CC BY-4.0" for the eight series marked CC BY 4.0 above. The other series were not checked one by one. The World Bank's general website terms are stricter, so cite the series licence. The summary terms page returned error 403 and was not read.

**WHO.** The [data terms](https://www.who.int/about/policies/publishing/data-policy/terms-and-conditions) grant "the royalty-free, worldwide, non-exclusive right to use, reproduce, extract, download, copy, distribute, display or include the Datasets and data contained therein in other products for public health purposes". The data may not promote a commercial enterprise or suggest that WHO endorses the site, and only minimal changes are allowed without written permission.

- A free, non-commercial site showing the numbers unchanged, with credit, probably fits.
- "Public health purposes" is a real condition. Whether a site about where to live meets it is a judgement for the owner. Mixing these numbers into a score is a bigger risk than showing them as they are.
- If that is a concern, `SH.STA.OWAD.ZS` is WHO data that the World Bank publishes under CC BY 4.0.

**ILO.** The [rights page](https://www.ilo.org/rights-and-permissions) says: "As of 3 May 2023, unless otherwise indicated, ILO publications are licensed under a Creative Commons Attribution BY 4.0 licence (CC BY 4.0)". The policy covers datasets. The separate ILOSTAT data-use page returned error 403 and was not read.

**World Happiness Report.** The [data page](https://worldhappiness.report/data-sharing/) says: "This data, and all the other content on our website, is freely available under a Creative Commons Attribution (CC BY 4.0) licence." The numbers on volunteering and helping a stranger are not in the free file.

**UN DESA.** The household file says it is "made available under a Creative Commons license (CC BY 3.0 IGO)".

**CAF.** The [World Giving Report site](https://www.worldgivingreport.org/explore-the-data) says "© 2026 Charities Aid Foundation. All rights reserved."

## Warnings before use

- **Modelled working hours.** The series covers 45 countries, but ILO itself says: "Imputed observations are not based on national data, are subject to high uncertainty and should not be used for country comparisons or rankings." The site compares countries, so use the survey series and show gaps.
- **WHO inactivity figures are estimates with wide ranges.** The United Arab Emirates is 64.0, with a range of 52.0 to 75.2. Small differences between countries mean little.
- **Crude or adjusted for age.** Crude figures describe the people who live there now. Age-adjusted figures are fairer for comparing countries. Pick one and say which.
- **War.** Figures for places such as PSE, SYR, YEM, LBN and IRN may come from before the latest fighting. Always show the year.
- **Nothing here measures kindness, gyms or remote-worker communities.** No open dataset covering the 47 countries was found for these. The sourced facts in the `part*.tsv` files have to carry those topics.

## Not verified

- A 2026 edition of the UN household data exists, with dates up to 2025. Its server (population.un.org/Household) timed out from here, so its coverage is unknown. It is worth another try, because it may fix the old years.
- WHO age-adjusted obesity (`NCD_BMI_30A`) returned error 502, so its coverage was not counted.

## Where the numbers came from

- World Bank: `https://api.worldbank.org/v2/country/all/indicator/<code>?format=json` (database updated 16 December 2026)
- WHO: `https://ghoapi.azureedge.net/api/<code>`
- ILO: `https://rplumber.ilo.org/data/indicator/?id=<code>`
- World Happiness Report: `https://files.worldhappiness.report/WHR26_Data_Figure_2.1.xlsx`
- UN DESA: `https://www.un.org/development/desa/pd/data/household-size-and-composition`
