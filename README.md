#Asia Livability

Thinking of living in Asia? This site scores 47 countries and territories from 0 to 100 on health, economy,
education, environment, and safety and infrastructure. Set your priorities and discover three countries worth exploring,
with reasons for and against each recommendation.

Open the site · One-minute demo and review · How it works · Limits

A Python data pipeline retrieves World Bank and UNDP data, validates and processes the indicators, calculates
livability scores, and generates five-year forecasts. A React application presents the results through an interactive
3D globe, with no application server required.

Technical skills demonstrated: Python, pandas, scikit-learn, data validation, time-based model testing, TypeScript,
React, Three.js, accessibility testing, Vitest, Playwright, GitHub Actions.

Data transparency: 62% of the values behind the 2025 score are carried forward from 2022 to 2024 because newer
figures have not been published. For 21 countries, the safety and infrastructure score does not include a recent crime
figure. These limitations are disclosed throughout the application where relevant.

What you can do

Screen	What it does
Explore	An interactive globe displaying Asia. Explore historical scores from 2000 to 2025, colour countries by individual indicators, and adjust five weighting sliders to reflect your priorities
Find	Discover three countries matching your selected priorities and budget, with supporting reasons for and against each recommendation. Results can be copied or printed
Cities that fit, and Check my list	Evaluate your preferences for temperature, suitable months, airports, and prices against all locations in the application or up to ten countries you enter. Every result includes its supporting figures, with official travel advisories prioritised
Country	Explore country profiles featuring photographs, landmarks, historical background, cultural guidance, lifestyle information, food, water, allergies and medicines, travel and safety warnings, currency information, exchange rates, cost of living, a budget calculator, relocation considerations, scores, indicator trends, and the publication year of each figure
Compare	Compare 2, 3, or 4 countries, or examine how one country’s indicators have changed over time
Money	Convert between popular international currencies and Asian currencies, with the date of the exchange rates displayed
Places	Search for islands, regions, cities, and smaller towns. Explore typical monthly weather, nearby airports, relevant warnings and recommendations, landmarks, maps, and distances between airports
Forecast	Examine five-year projections, prediction ranges, and historical coverage of those ranges
Method	Review the methodology, data sources, licences, limitations, and available downloads

The application also includes a flat-map alternative. Devices without adequate 3D graphics support automatically use this
option. All scores remain accessible through the ranked country list, and users who enable reduced-motion settings
are presented with an appropriately simplified experience.

How it was built

Asia Livability is an independently developed, non-commercial portfolio project focused on data engineering, applied
machine learning, interactive visualisation, and evidence-based decision support.

The development process follows documented engineering decisions, defined project requirements, structured testing,
and quality assurance procedures. Architectural choices and implementation decisions are recorded in
docs/DECISIONS.md and the decision log.

The project also incorporates independent technical reviews, with identified issues, corrective actions, and
verification results documented in the QA review.

Country information and descriptive content are provided for general research and exploration. They have not been
independently verified by country-specific subject-matter experts.

How it works

flowchart LR
  A[World Bank and UNDP] --> B[Python: check, fill gaps, score, forecast]
  B --> C[Checked JSON files] --> D[React website, no server]

1. Each of the 16 indicators is normalised to a score between 0 and 100 using predefined limits.
2. Each pillar is calculated as the average of its available indicators. At least half of the indicators must be available for a pillar to receive a score.
3. The overall score is calculated as a weighted average of the five pillars: health 30%, economy 25%, environment 20%, education 15%, and safety and infrastructure 10%. Users can customise these weights.
4. Missing yearly values are estimated using neighbouring observations or carried forward for a maximum of three years. Indicators older than this threshold are excluded from the country’s score, with the limitation disclosed on the relevant country page.
5. Monetary indicators are converted to constant prices to prevent inflation from being misinterpreted as economic progress.

The data pipeline includes validation checks to detect failed sources, unexpected data reductions, and values outside
predefined acceptable ranges. If a validation check fails, the pipeline stops and preserves the last successfully
generated datasets. Values that fall within an acceptable range but are nevertheless incorrect may not be detected.
Significant year-on-year changes are documented on the Method page.

Folder	Contents
src/livability/	Data pipeline, scoring logic, and forecasting models
web/	React application, datasets, and browser-based tests
tests/	Python automated tests
schemas/, config/, config.yaml	Data schemas, indicator limits, country definitions, and scoring weights
platform-review/	Project review materials, checklists, demonstration videos, screenshots, and walkthrough
docs/	Engineering decisions, project status, quality reviews, and test results. docs/history/ contains historical planning documents
archive/	The original implementation, including the Streamlit application and cloud infrastructure configuration. No longer actively used

Forecasts

Three forecasting approaches are evaluated against historical observations. Models are selected using earlier years
and evaluated on subsequent years, beginning with 2019. Ridge regression achieved the best overall performance.

Average error, in points	Ridge	Fading trend	Nothing changes
Normal test	1.30	1.35	1.73
Stricter test, with figures as delayed as today’s	1.48	1.73	2.14

The prediction interval is designed to contain the actual value 80% of the time. During the normal evaluation,
it achieved 77% coverage. The normal evaluation uses observations that were published later, making the stricter
evaluation a more realistic representation of actual deployment conditions
(scripts/delayed_test.py).

Run it

You need Python 3.11 and Node.js 24. The datasets are included in the repository. When using PowerShell on Windows,
use npm.cmd and npx.cmd instead of npm and npx.

cd web
npm ci
npm run dev

Open the address displayed in your terminal, usually http://localhost:5173.

To update the data, run the following commands from the project root in PowerShell:

py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
$env:PYTHONPATH = "src"
.venv\Scripts\python.exe -m livability refresh
.venv\Scripts\python.exe -m livability money         # only exchange rates and prices
.venv\Scripts\python.exe -m livability places        # places and airports, a few times a year
.venv\Scripts\python.exe -m livability climate       # usual weather, after each run of places
.venv\Scripts\python.exe -m livability approve SYR   # publish the text of one country

New country content is initially saved as a draft. Production builds exclude drafts, while
npm run build:preview includes them with an appropriate draft label.

Test it

.venv\Scripts\python.exe -m ruff check src tests scripts
.venv\Scripts\python.exe -m pytest
cd web
npm.cmd test
npm.cmd run build
npm.cmd run build:preview
npx.cmd playwright install chromium   # first time only
npm.cmd run e2e

Start PowerShell from a directory with an uppercase drive letter (E:\ rather than e:\), otherwise the web tests
may not load correctly.

GitHub Actions runs the same automated checks on every pull request and every change to main. The application is
published only after the required checks pass. Results: docs/finalization/TEST_RESULTS.md.

Data

Source	Used for	Licence
World Bank	Most indicators, population, household prices, inflation, and food costs	CC BY 4.0 by default
UNDP Human Development Report 2026	Schooling, income, and HDI	CC BY 3.0 IGO
currency-api	Exchange rates	CC0
OurAirports	Airports	Public domain
GeoNames	Cities, regions, and place names, shortened	CC BY 4.0
NASA POWER	Typical monthly weather, 2001 to 2025	Free to use, with credit
Wikidata	Capitals, languages, and currencies	CC0
Wikipedia, Wikivoyage, news and research pages	Historical information, landmarks, cultural guidance, food, and lifestyle information, rewritten in original wording	Linked on each page
Wikimedia Commons	Photographs, resized for the application	Attribution displayed with each photograph
Natural Earth	Geographic map boundaries	Public domain
Lucide	Interface icons	ISC, notice in web/public/licences/
flag-icons	Country flags	MIT, notice in web/public/licences/
Wikivoyage	Cultural guidance and local etiquette	CC BY-SA 4.0, which also applies to adapted content
UK travel advice	Legal and cultural guidance, and travel warnings	Open Government Licence v3.0

The project’s code licence has not yet been selected. Third-party datasets, photographs, and other assets retain
their respective licensing terms.

Limits

* The overall score reflects only the selected indicators. It does not assess the inherent value of a country or its people, establish causal relationships, or account for factors such as wars, visas, employment opportunities, and local legislation.
* For 21 countries, the safety and infrastructure score reflects electricity and internet access only, because a recent homicide figure is unavailable.
* When an indicator becomes available partway through the historical period, a score may change because additional information becomes available rather than because actual conditions have changed.
* North Korea has insufficient data for a reliable ranking. A total of 52 outdated data series are excluded, including 24 homicide-rate series.
* Health expenditure is still expressed in current US dollars.
* Financial indicators represent national averages. Exchange rates are based on a specific published date rather than live market data. No reliable exchange rate is available for North Korea or Yemen.
* Flight routes are not included because a sufficiently reliable, freely available, current data source could not be identified. Estimated flying times are calculated from airport distances.
* Historical profiles and landmark information were reviewed on 2026-12-29 and are not automatically updated. Many entries rely primarily on Wikipedia.
* Five countries have dedicated written analyses. Other country profiles present strengths, weaknesses, and data limitations derived from the available indicators.
* Testing has been conducted in Chromium, Firefox, and WebKit on one Windows computer. Testing on physical mobile devices, native Safari environments, and with screen readers has not yet been completed.
