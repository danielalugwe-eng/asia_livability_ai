# Asia Livability AI

A website that scores 47 Asian countries from 0 to 100 on health, economy, education, environment,
and safety and infrastructure. You choose what matters to you, and the globe and ranking follow.

![The Explore screen: a globe with the countries of Asia raised and coloured by score](docs/finalization/evidence/T21-globe/home.png)

It answers one question: *which country fits what I care about, and why?* It is a non-commercial
portfolio project for anyone comparing countries.

## What you can do

| Screen | What it does |
|---|---|
| Explore | A globe with Asia raised from it. Play the years from 2000 to now, colour it by any topic, and move five sliders to say what matters to you |
| Country | Picture, landmarks and short history; currency, exchange rate, cost of living and a money converter; score, topics, trend, and the year of every figure |
| Find | Three countries that fit your weights and price limit, with reasons for and against, to copy or print |
| Compare | A setting for 2, 3 or 4 countries, or one country then and now. You can also collect countries on the globe |
| Forecast | Five years ahead, with a range and how often that range was right |
| Places | Cities, airports and landmarks in each country, a map, and the distance between two airports. All are still under review, so the public site shows none yet |
| Changes | Corrections to the country facts, with dates and sources |
| Method | The rules, sources, licences, gaps and downloads |

**The globe shows five things at once:** where a country is (two directions on the surface), its overall
score (height), any one topic (colour), and time (the play button). Drag to turn it, use the buttons to
zoom, tap a country to fly to it. Every score is also in the ranked list. There is a flat map too, and a
device without 3D graphics gets it automatically. Readers who ask their device for less motion get none.

## Run it (Windows, PowerShell)

You need Python 3.11 and Node.js 24. The data is already included.

```powershell
cd web
npm.cmd ci
npm.cmd run dev
```

Open the address it prints, usually <http://localhost:5173>. This view hides unapproved text. To see
drafts with a "Draft" label:

```powershell
npm.cmd run build:preview
npx.cmd vite preview --outDir dist-preview
```

## Update the data

From the project folder:

```powershell
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
$env:PYTHONPATH = "src"
.venv\Scripts\python.exe -m livability refresh
.venv\Scripts\python.exe -m livability money         # only exchange rates and prices
.venv\Scripts\python.exe -m livability places        # cities and airports, a few times a year
.venv\Scripts\python.exe -m livability approve SYR   # publish the text of one country
```

If a source fails, or sends a value outside the possible range for that indicator, the run stops and the
last good files stay in place. A wrong value inside that range is not caught. Large yearly jumps are listed
on the Method page.

The map shapes come from `scripts/build_shapes.py` and only need rebuilding if borders change.

## Test it

```powershell
.venv\Scripts\python.exe -m ruff check src tests scripts
.venv\Scripts\python.exe -m pytest
cd web
npm.cmd test
npm.cmd run build
npm.cmd run build:preview
npx.cmd playwright install chromium   # first time only
npm.cmd run e2e
```

Start PowerShell in a folder with an upper-case drive letter (`E:\`, not `e:\`), or the web tests may not load.

## How it works

```mermaid
flowchart LR
  A[World Bank and UNDP] --> B[Python: check, fill gaps, score, forecast]
  B --> C[Checked JSON files] --> D[React website, no server]
```

1. Each of 16 indicators becomes 0 to 100 between fixed limits.
2. A pillar is the average of its indicators. It needs at least half of them.
3. The score is the weighted average of the pillars: health 30%, economy 25%, environment 20%,
   education 15%, safety and infrastructure 10%.
4. A missing year is filled from its neighbours, or carried forward for at most 3 years. An indicator
   older than that is left out of the country's score in every year, and its page says so.
5. Money is in constant prices, so inflation does not look like progress.

| Folder | Contents |
|---|---|
| `src/livability/` | Data pipeline and forecasts |
| `web/` | Website, its data and browser tests |
| `schemas/`, `config/`, `config.yaml` | File rules, fixed limits, countries and weights |
| `docs/` | Decisions, state, audit, evidence |
| `archive/` | The old Streamlit app and cloud setup, no longer used |

## Data

| Source | Used for | Licence |
|---|---|---|
| [World Bank](https://datacatalog.worldbank.org/public-licenses) | Most indicators, population, household prices, inflation, food cost | CC BY 4.0 by default |
| [UNDP Human Development Report 2026](https://hdr.undp.org/copyright-and-terms-use) | Schooling, income, HDI | CC BY 3.0 IGO |
| [currency-api](https://github.com/fawazahmed0/exchange-api) | Exchange rates | CC0 |
| [OurAirports](https://ourairports.com/data/) | Airports | Public domain |
| [GeoNames](https://www.geonames.org/) | Cities, shortened | CC BY 4.0 |
| Wikidata | Capitals, languages, currencies | CC0 |
| Wikipedia | Facts for the short histories and landmarks, in our own words | Linked on each page |
| Wikimedia Commons | Photos, made smaller | Shown with each photo |
| Natural Earth | Map shapes | Public domain |
| [Lucide](https://lucide.dev) | Icons | ISC, notice in `web/public/licences/` |

## Forecasts

Three simple methods compete on past years. The winner is chosen on earlier years and judged on later ones
(from 2019). Ridge regression won, with an average error of 1.3 points against 1.7 for "nothing changes".
Its range is meant to hold the real value 80% of the time. In tests it did so 77% of the time.

## Limits

- The score describes these indicators only. It does not judge a place or its people, and it does not show what causes what.
- The headline year is 2025 and uses the newest figure for each indicator. About half of those figures are
  from 2023 or 2024, because nothing newer is published. Every country page shows the year of each one.
- When an indicator starts partway through, a score can move that year only because there is more to count.
- North Korea has too little data to rank. 52 old series are left out, 24 of them homicide rates.
- Health spending is still in current US dollars.
- Money figures are national averages. Rates are from one day, not live. North Korea and Yemen have no rate we can trust, so none is shown.
- No flight routes are shown: we found no free and current source. Flying times are estimates from the distance.
- Histories and landmarks exist for all 47 countries. They are drafts, hidden from the public build, and most rest on one source.
- Written analyses exist for 5 of 47 countries. They are drafts, hidden from the public build, and
  their numbers predate the scoring changes of 2026-12-29.
- The globe needs a fairly recent browser. It is tested in Chromium only, not on real phones, Safari or Firefox.
- The site is not hosted anywhere yet, and no licence has been chosen for the code.

## Evidence

Checks and known problems: [audit](docs/finalization/AUDIT.md), [test results](docs/finalization/TEST_RESULTS.md)
and [current state](docs/STATE.md).
