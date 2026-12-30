# Make place names and labels honest before adding more numbers

Date: 2026-12-30 | Depth: deep | Status: built on the owner's instruction "use it to upgrade our system"
Milestone: version one is live; this improves it | How we know: `docs/STATE.md`, 2026-12-30
Recheck after: 2027-01-30 (visa and price pages), 2027-06-30 (the rest)

## In one minute

A person who thinks about moving to Bali asks about permits, money, homes, schools, hospitals, roads and nature. Our
site has numbers for whole countries, so it could not answer for Bali. Worse, typing "Bali" gave Balikpapan, a city on
another island. The recommendation: **understand the names people use, say what each number covers, and lead people to
the official answer instead of inventing a score for Bali.** The same fault existed for places in most countries, so
every change works for all 47.

## The question

How can a free site with national figures help a person who thinks about one city or island, without pretending to
know more than it does? Already decided and not reopened: facts beside the score never change it, no paid sources,
and no flight routes.

## What exists today

Before this work, version `b9fe0bf`: search matched any part of a name; "Safety and infrastructure" counted
electricity, internet users and homicides but did not say so beside the score; and road accidents were missing from
the warnings. The full table with 16 factors is in `reports/Moving to Bali decision factors.md`.

Built after the research, for all 47 countries: `src/livability/places.py`, `src/livability/climate.py`,
`web/src/PlaceSearch.tsx`, `web/src/Decide.tsx`, `web/src/Life.tsx`, `web/src/lib/budget.ts`, and new lines in
`web/public/data/care.json`.

## Options

| | A: honest names, labels and links | B: a score for each city | C: a special page for Bali |
|---|---|---|---|
| How it works | Search knows places; each number says what it covers; questions link to official pages | Score cities like countries | Write one deep guide |
| Fits our rules | Yes | No: most figures exist only for whole countries | Partly: nothing for the other 46 |
| Effort | Medium | Very large | Medium, and it ages fast |
| Main risk | More lines to check by hand | False precision | A copy for each famous place |
| Easy to undo? | Yes | No, people would rely on it | Yes |
| Evidence | Moderate | Strong against it | Weak |

## Recommendation

Option A. The first question is always the permit, and the income rule for a remote worker is exact and official
[S1] (moderate: one official source). Roads are a real danger: the UK government reports a large rise in moped and
motorbike accidents in Bali [S2] (moderate). School fees at one large international school show why a national
education score cannot help a foreign family [S3] (moderate). Long stays have tax effects after 183 days [S4]
(moderate). Hospitals outside cities are a known limit [S5] (moderate). Weather for each place can be estimated from a
free NASA service [S6] (strong for temperature, weak for the amount of rain).

Runner-up: C. It wins if real visitors ask almost only about Bali.

## Strongest objection

The site now has more text that must be checked by hand each month, and one person maintains it. An old warning can be
worse than none. How the risk is handled: each file has a check date, the page says when the warnings are more than 30
days old, and every line links to its source. If the monthly check is not kept up, take the road, nature and health
lines out again.

## Challenges to a past decision

None.

## Owner must decide

1. Will someone check the warnings every month? If not, remove the newest ones. Advice: try it for two months.
2. Ask five people who think about moving to try the site. Advice: yes, before any more features.

## First small step

- Change: ask one person to find out if Bali suits them, and watch where they stop.
- Test that must stay green: "an island shows its usual weather by month" and the search tests in `web/e2e/site.spec.ts`.
- Not in scope: prices of homes, names of agents or insurers, ranking of areas.

## What we do not know

The income rule in [S1] sits in a part of the page that only a browser shows, so the link check cannot read it; it was
read by hand on 2026-12-30. No customer was interviewed. The "customer relations strategist" was an AI in that role. We found no fair open figures
for rents, internet speed that we may use freely, gyms or remote workers. Real use on a phone was not tested.

## Sources

- [S1] Remote worker permit E33G, Directorate General of Immigration of Indonesia. https://www.imigrasi.go.id/wna/daftar-visa-indonesia/E33G?lang=en-US
- [S2] Safety and security, Indonesia, UK government. https://www.gov.uk/foreign-travel-advice/indonesia/safety-and-security
- [S3] Tuition fees 2026-27, Bali Island School. https://baliinternationalschool.com/wp-content/uploads/2026/04/Tuition-fees-SY-26-27-updated-16-april.pdf
- [S4] Indonesia, individual residence, PwC. https://taxsummaries.pwc.com/indonesia/individual/residence
- [S5] Indonesia, Travelers' Health, US CDC. https://wwwnc.cdc.gov/travel/destinations/traveler/none/indonesia
- [S6] NASA POWER, NASA Langley Research Center. https://power.larc.nasa.gov/
