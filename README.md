I want you to edit this and remove anything related to Claude writing this project or AI assisted. Make it look professional and preserve the format
And make sure it is complete as I sent it to you to the very end

# Asia Livability

Thinking of living in Asia? This site scores 47 countries and territories from 0 to 100 on health, economy,
education, environment, and safety and infrastructure. Say what matters to you and get three to look into,
with reasons for and against.

**[Open the site](https://asia-livability.vercel.app)** · [One-minute demo and review](platform-review/) · [How it works](#how-it-works) · [Limits](#limits)

![A globe with the countries of Asia raised and coloured by score, beside sliders and a ranked list](docs/images/home.png)

A Python pipeline downloads World Bank and UNDP data, checks it, scores it and forecasts five years ahead.
A React site shows the result on a 3D globe, with no server.

**Skills shown:** Python, pandas, scikit-learn, data validation, time-based model testing, TypeScript, React,
Three.js, accessibility checks, Vitest, Playwright, GitHub Actions.

**Know before you use it:** 62% of the values behind the 2025 score are carried forward from 2022 to 2024,
because nothing newer is published. For 21 countries the safety and infrastructure score has no recent crime figure. The
site says so where it matters.

## What you can do

| Screen | What it does |
|---|---|
| Explore | A globe with Asia raised from it. Play the years from 2000 to 2025, colour it by any topic, and move five sliders to say what matters to you |
| Find | Three countries that fit your weights and price limit, with reasons for and against, to copy or print |
| Cities that fit, and Check my list | Your limits for temperature, months, airport and prices, against every place on the site or against up to ten names you paste. Each answer shows its figure, and official travel warnings come first |
| Country | Picture, landmarks and short history; culture tips, such as where nobody tips; how people live, such as sport, remote work and community; food, such as known dishes, water, allergies and medicines; warnings about crime, roads, nature, health and places to stay out of; currency, exchange rate, cost of living, a money converter and a sheet for your own budget; questions to answer before a move; score, topics, trend, and the year of every figure |
| Compare | A setting for 2, 3 or 4 countries, or one country then and now |
| Money | A currency calculator between popular currencies and the Asian ones, with the date of the rates |
| Places | Search for any island, region, city or well-known small town. Each has its usual weather by month, nearest airports, and every warning or tip that names it. Also landmarks, a map, and the distance between two airports |
| Forecast | Five years ahead, with a range and how often that range was right |
| Method | The rules, sources, licences, gaps and downloads |

There is a flat map too, and a device without 3D graphics gets it automatically. Every score is also in the
ranked list. Readers who ask their device for less motion get none.

## How it was built

This is a non-commercial portfolio project, built with Claude, an AI coding assistant, under the owner's
direction. The owner set the goals and approved the main decisions in [docs/DECISIONS.md](docs/DECISIONS.md) and the
[decision log](docs/finalization/DECISION_LOG.md). Claude wrote the code and the country texts.
Separate AI reviewers then looked for faults; [their findings and the fixes](docs/finalization/QA_REVIEW.md)
are listed openly. No human expert has checked the country texts.

## How it works

```mermaid
flowchart LR
  A[World Bank and UNDP] --> B[Python: check, fill gaps, score, forecast]
  B --> C[Checked JSON files] --> D[React website, no server]
```

1. Each of 16 indicators becomes 0 to 100 between fixed limits.
2. A pillar is the average of its indicators. It needs at least half of them.
3. The score is the weighted average of the pillars: health 30%, economy 25%, environment 20%,
   education 15%, safety and infrastructure 10%. The reader can change these weights.
4. A missing year is filled from its neighbours, or carried forward for at most 3 years. An indicator
   older than that is left out of the country's score in every year, and its page says so.
5. Money is in constant prices, so inflation does not look like progress.

If a source fails, shrinks, or sends a value outside the possible range, the run stops and the last good files
stay in place. A wrong value inside that range is not caught. Large yearly jumps are listed on the Method page.

| Folder | Contents |
|---|---|
| `src/livability/` | Data pipeline and forecasts |
| `web/` | Website, its data and browser tests |
| `tests/` | Python tests |
| `schemas/`, `config/`, `config.yaml` | File rules, fixed limits, countries and weights |
| `platform-review/` | A review of every section: checklist, short videos, screenshots and a demo |
| `docs/` | Decisions, current state, reviews and test results. `docs/history/` holds old plans |
| `archive/` | The first version (Streamlit app and cloud setup), no longer used |

## Forecasts

Three simple methods compete on past years. The winner is chosen on earlier years and judged on later ones
(from 2019). Ridge regression won.

| Average error, in points | Ridge | Fading trend | Nothing changes |
|---|---|---|---|
| Normal test | 1.30 | 1.35 | 1.73 |
| Stricter test, with figures as delayed as today's | 1.48 | 1.73 | 2.14 |

The range is meant to hold the real value 80% of the time. In the normal test it did so 77% of the time. The normal test
used figures that were published later, so the stricter one is closer to real use
(`scripts/delayed_test.py`).

## Run it

You need Python 3.11 and Node.js 24. The data is already included. In PowerShell, write `npm.cmd` and `npx.cmd`
instead of `npm` and `npx`.

```
cd web
npm ci
npm run dev
```

Open the address it prints, usually <http://localhost:5173>.

To update the data, from the project folder in PowerShell:

```powershell
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
$env:PYTHONPATH = "src"
.venv\Scripts\python.exe -m livability refresh
.venv\Scripts\python.exe -m livability money         # only exchange rates and prices
.venv\Scripts\python.exe -m livability places        # places and airports, a few times a year
.venv\Scripts\python.exe -m livability climate       # usual weather, after each run of places
.venv\Scripts\python.exe -m livability approve SYR   # publish the text of one country
```

New text is saved as a draft. The public build hides drafts; `npm run build:preview` shows them with a label.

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
GitHub runs the same checks on every pull request and every change to `main`. The site is published only
after they pass. Results: [docs/finalization/TEST_RESULTS.md](docs/finalization/TEST_RESULTS.md).

## Data

| Source | Used for | Licence |
|---|---|---|
| [World Bank](https://datacatalog.worldbank.org/public-licenses) | Most indicators, population, household prices, inflation, food cost | CC BY 4.0 by default |
| [UNDP Human Development Report 2026](https://hdr.undp.org/copyright-and-terms-use) | Schooling, income, HDI | CC BY 3.0 IGO |
| [currency-api](https://github.com/fawazahmed0/exchange-api) | Exchange rates | CC0 |
| [OurAirports](https://ourairports.com/data/) | Airports | Public domain |
| [GeoNames](https://www.geonames.org/) | Cities, regions and place names, shortened | CC BY 4.0 |
| [NASA POWER](https://power.larc.nasa.gov/) | Usual weather by month, 2001 to 2025 | Free to use, with credit |
| Wikidata | Capitals, languages, currencies | CC0 |
| Wikipedia, Wikivoyage, news and research pages | Facts for the histories, landmarks, culture tips, food and how people live, in our own words | Linked on each page |
| Wikimedia Commons | Photos, made smaller | Shown with each photo |
| Natural Earth | Map shapes | Public domain |
| [Lucide](https://lucide.dev) | Icons | ISC, notice in `web/public/licences/` |
| [flag-icons](https://github.com/lipis/flag-icons) | Flags | MIT, notice in `web/public/licences/` |
| [Wikivoyage](https://en.wikivoyage.org/) | Culture tips about manners | CC BY-SA 4.0, and so are the tips taken from it |
| [UK travel advice](https://www.gov.uk/foreign-travel-advice) | Culture tips about law, and all warnings | Open Government Licence v3.0 |

No licence has been chosen yet for the code. The data and photos keep their own licences.

## Limits

- The score describes these indicators only. It does not judge a place or its people, and it does not show what
  causes what. It knows nothing about wars, visas, jobs or laws.
- For 21 countries the safety and infrastructure score shows only electricity and internet access, because there is no
  recent homicide figure.
- When an indicator starts partway through, a score can move that year only because there is more to count.
- North Korea has too little data to rank. 52 old series are left out, 24 of them homicide rates.
- Health spending is still in current US dollars.
- Money figures are national averages. Rates are from one day, not live. North Korea and Yemen have no rate we
  can trust, so none is shown.
- No flight routes are shown: we found no free and current source. Flying times are estimates from the distance.
- Histories and landmarks were checked on 2026-12-29 and are not updated by themselves. Many rest mainly on Wikipedia.
- Five countries have a written analysis. The others show strengths, weaknesses and gaps worked out from the figures.
- Tested in Chromium, Firefox and WebKit on one Windows computer. Not tested on real phones, in real Safari or with a screen reader.
