# Show general food facts and official illness advice, and never act as a doctor

Date: 2026-12-30 | Depth: deep | Status: built on the owner's request
Milestone: release 2, food for all 47 countries | How we know: `docs/STATE.md`, 2026-12-30
Recheck after: 2027-01-30 (medicines and warnings), 2027-06-30 (the rest)

## In one minute

People who travel or move ask what the food is like, whether they can drink the water, and what to do when a meal
makes them ill. The recommendation: **for each country, show what people eat, a picture of one dish, and what is
different about water, allergies and medicines. For illness, show the same short official text everywhere, with the
signs of danger first, no dose and no diagnosis.** Every line links to its source.

## The question

How can a small free site help newcomers with food, upset stomachs and food allergies in 47 countries, without giving
medical advice it cannot stand behind? The owner asked for general food information too, not only illness, for all
countries, with well-known dishes and a picture.

## What exists today

Before this work the site had one line about food in some culture tips, and nothing about water, allergies or
medicines. Now: `web/src/Food.tsx`, `web/src/lib/ill.ts`, `schemas/food.schema.json`, `web/public/data/food.json` and
one picture for a country in `web/public/dishes/`.

## Options

| | A: local facts and official text | B: a medicine guide for each country | C: links only |
|---|---|---|---|
| How it works | Food facts for each country; one shared illness text | Which medicine to buy, where, and how to use it | A list of official pages |
| Helps when ill | Yes: signs of danger, who to call | Yes, if right; harmful if wrong | A little |
| Fits our rules | Yes | No: nobody here is a doctor or pharmacist | Yes |
| Effort | Medium | Very large, and it ages fast | Small |
| Easy to undo? | Yes | No, people would rely on it | Yes |
| Evidence | Strong | Strong against it | Weak |

## Recommendation

Option A. Most of Asia is a high-risk area for travellers' diarrhoea [S1] (moderate). Losing water is the main danger,
and a drink of clean water, salt and sugar is a key treatment [S2][S3] (strong). Medicine that stops diarrhoea is not
for everyone: not for children under 12 [S3], and not with blood in the stool, strong pain or a fever [S4] (strong).
Antibiotics without a doctor can leave resistant bacteria behind [S1] (moderate). A severe allergic reaction needs
adrenaline at once, and people at risk should carry two injectors [S5] (moderate). Rules for bringing medicines differ
a lot between countries [S6], and false medicines are reported in every region [S7] (moderate).

Runner-up: C. It wins if nobody can recheck the lines about medicines and warnings.

## Strongest objection

A reader who is really ill may read our page instead of calling for help, and a wrong ambulance number would be worse
than none. The independent check found exactly that kind of fault before publication: for Israel two pages of the same
government disagree. How the risk is handled: signs of danger come first, each line has a source, unsure numbers say
so, and where no reliable number exists the page says that too. The risk is smaller, not gone.

## Challenges to a past decision

None.

## Owner must decide

1. Ask a doctor, nurse or pharmacist to read the illness text once. Advice: yes, before promoting this part.
2. Will someone recheck the medicine and warning lines every month? If not, keep the food facts and take those out.

## First small step

- Change: publish the food facts, then ask one health professional to read `web/src/lib/ill.ts`.
- Test that must stay green: the food tests in `web/src/lib/food.test.ts` and `web/e2e/site.spec.ts`.
- Not in scope: doses, brands, restaurants, prices of meals, calories.

## What we do not know

No doctor or pharmacist has read this. For several countries we found no official local statement on tap water; the
page then gives the careful advice and does not claim more. Community habits come from a few public sources, so they
are shown as habits, not as treatment. No one with an allergy has tried the page.

## Sources

- [S1] Travellers' diarrhoea, TravelHealthPro (NaTHNaC). https://travelhealthpro.org.uk/factsheet/53/travellers-diarrhoea
- [S2] Diarrhoeal disease, World Health Organization. https://www.who.int/news-room/fact-sheets/detail/diarrhoeal-disease
- [S3] Diarrhoea and vomiting, NHS. https://www.nhs.uk/symptoms/diarrhoea-and-vomiting/
- [S4] Loperamide, NHS. https://www.nhs.uk/medicines/loperamide/
- [S5] Anaphylaxis, NHS. https://www.nhs.uk/conditions/anaphylaxis/
- [S6] Medicines and travel, TravelHealthPro (NaTHNaC). https://travelhealthpro.org.uk/factsheet/43/medicines-and-travel
- [S7] Substandard and falsified medical products, World Health Organization. https://www.who.int/news-room/fact-sheets/detail/substandard-and-falsified-medical-products
