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

This is a non-commercial portfolio project developed under the owner's direction, following documented engineering
decisions and quality assurance procedures. The owner set the goals and approved the main decisions in
[docs/DECISIONS.md](docs/DECISIONS.md) and the [decision log](docs/finalization/DECISION_LOG.md).
Independent technical reviews identified potential faults; [their findings and the fixes](docs/finalization/QA_REVIEW.md)
are listed openly. No human expert has checked the country texts.

## How it works

```mermaid
flowchart LR
  A[World Bank and UNDP] --> B[Python: check, fill gaps, score, forecast]
  B --> C[Checked JSON files] --> D[React website, no server]
