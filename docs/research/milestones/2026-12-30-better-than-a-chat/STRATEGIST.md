# Better than a chat: what to build, and what to stop

30 December 2026. Written by an AI in the role of customer relations strategist. **No customer was asked**, and the three people below are invented. "Tested" means I ran a web search. Everything else in table 1 is my judgement.

**In short:** for most single questions, our site is not better than an AI chat or Google today. We do hold about 3,850 places with weather, nearest airport, national price level and official warnings in one fixed format. But we show them one at a time. The best next step is to let people **check the places they have in mind against their own limits**.

## 1. Fifteen questions, and who answers best today

| Person | Question | Best | Why |
|---|---|---|---|
| Remote worker, $1,500 a month, hates humid heat | Where is it never hot? | Google, partly (tested) | [Climate Finder](https://nomads.com/climate-finder) filters heat and humidity, but showed 5 cities before asking to join. We have no such filter and **no humidity** |
| | Is $1,500 enough there? | Google (tested) | It found city costs. Ours are national |
| | May I work there online? | Official page | Rules change |
| | How good is the internet? | Google | We know only the share of people online |
| | Which of my five cities fits me? | Chat | It weighs loose wishes. We could win this |
| Family, peanut allergy | Which country is safest for it? | Nobody (tested) | Search found no comparison |
| | How do I say "no peanuts"? | Chat | Any language, at once |
| | Which school, at what cost? | Google | We have nothing |
| | Is a good hospital near? | Google Maps | We have none |
| | Is there advice against this area? | Government page | We shorten it and link to it |
| Retired couple | Where is winter warm but not hot or wet? | Google, partly (tested) | We can add price, airport and warnings |
| | Is a hospital near? | Google Maps | We have none |
| | Can we get a permit? | Official page | A wrong "yes" does harm |
| | How far is the airport? | **Our site** | Shown for each place |
| | Can we show our children why? | Nobody well | Our print covers countries, not cities |

**A chat is better** at loose wishes, asking back, translating and explaining. We should not compete there.

**A chat is weak** at many limits at once, sources and repeating itself:
- GPT-4 met all limits in 0.6% of cases in [a travel planning test](https://arxiv.org/abs/2402.01622). That was 2024, and newer methods do far better. Do not advertise with it.
- 31% of AI answers about news had serious source problems, and 20% had major errors ([over 3,000 answers checked](https://www.ebu.ch/news/2025/10/ai-s-systemic-distortion-of-news-is-consistent-across-languages-and-territories-international-study-by-public-service-broadcaste)). News is not travel, so this is a hint.
- The same question about brands gave the same list less than 1% of the time ([study](https://searchengineland.com/ai-recommendation-lists-rarely-repeat-study-468076), read in search extracts only).

I did not test a live chat.

## 2. Three real answers from our data

Temperatures are averages of day and night, so afternoons are warmer.

**A. Cities of 100,000 or more, 15 to 24 °C in every month, airport within 60 km, price level at most 50.** Of about 3,040 cities, 17 pass. Many are neighbours, so they form 8 areas. Six are Bandung, Da Lat, Batu, Bukittinggi, Kuningan and Sungai Penuh. The other two have official advice against going: Marawi ("do not go") and Taunggyi ("only if you must"). The list looks right and useful, but **without the warnings we would have recommended Marawi.**

**B. 18 to 24 °C from November to March, none of them a wetter month there, other limits the same.** 16 cities pass: 7 in Hainan and south Yunnan (China), such as Haikou; 5 in Viet Nam, such as Vinh; and 4 in Myanmar or Mindanao, which have advice against travel. Good for winter, but Vinh reaches 30 °C in summer. So show all 12 months.

**C. A list I wrote myself, as a chat might give it, checked against A without the size limit:**

| Place | Passes? | Reason |
|---|---|---|
| Da Lat, Bandung | Yes | 15 to 20 °C; 22 to 24 °C |
| Chiang Mai | No | 9 months above 24 °C |
| Ubud, Penang | No | 10 and 12 months above 24 °C |
| Kandy | No | 2 months above, and the nearest airport is 84 km away |
| Baguio | No | Right weather, but our nearest listed airport is 136 km away |
| Kunming | No | 5 months below 15 °C |
| Pokhara, Tbilisi | No | Some months too hot, others too cold |

I find C the most useful: each "no" has a reason that a person can check.

**Faults to fix before any filter goes live:**
- **The example in my task gives poor answers.** 18 to 26 °C in January, few wet months, airport within 60 km and price under 45 returns 97 cities. The largest are Medan, Depok and Palembang, which are hot and humid. Start the upper limit at 24.
- **"Few wet months" misleads.** Our rain marks compare a place with itself. Kuala Lumpur has only one "wetter" month because it rains all year. Say "not one of its wetter months".
- **Three cities differ from their neighbours by 6 °C or more:** Banjar (Indonesia), Yangsan (Korea) and Aley (Lebanon). Check them.
- **Da Lat may be about 2 °C too cold:** we say 15 °C for January, and one older station record says 16.8 °C. So the result needs a "close" level.

## 3. Three features, in order

I judge that each fits in one or two days, with no new package. All of them admit the same gaps: prices are national, and we have no humidity, hospitals, permits, rents or internet speed.

### First: "Check my places"
- **Answers:** "A chat, a friend or a video gave me these cities. Which ones really fit me?"
- **Screen:** a box for up to 10 names, and four limits: temperature, months, distance to an airport, price level. A table shows each place as passes, close, does not pass or not known, with the figure, source and date. If a name has two meanings, the person can change it.
- **Safety rule:** if the country has any "do not go" or "only if you must" line, the row says "Read this first" and shows it. It never says "passes" alone.
- **Uses:** `lib/places.ts`, `lib/climate.ts`, `lib/money.ts`, `care.json`, `climate/*.json` (51 kB compressed in total), and copy and print from `Find.tsx`.
- **Afterwards:** a link that opens the same table, copy, print.
- **Proof:** automatic tests repeat table C, and Marawi never shows "passes" alone. Then five real people bring a list from a chat. It helps if at least three drop, change or double-check a place. If not, stop here.
- **Hard to match because:** the same input gives the same dated answer, and gaps are named. A chat with web search can do parts of it, but the person must check its work.

### Second: "Find places that fit"
- **Answers:** "I have no list. Where should I look?"
- **Screen:** the same limits over all places, with neighbours in one group and the largest first. It shows what each limit costs: in A, dropping the airport limit gives 21 cities instead of 17, and dropping the price limit adds none.
- **Uses:** the engine of the first feature, and a new tab in `Find.tsx`.
- **Afterwards:** send places to "Check my places", or share the link.
- **Proof:** tests repeat A and B. Five people each find a place they did not know and want to read about.
- **Hard to match because:** I found no free tool without an account that joins weather, airport, price level and warnings. I looked at only a few, and Climate Finder has humidity, which we lack.

### Third: "My decision page"
- **Answers:** "Can I show my partner why, and what we must still find out?"
- **Screen:** up to three places on one page: limits and results, dated warnings, my own budget, and the "Before you decide" questions still open.
- **Uses:** `Decide.tsx`, `lib/decide.ts`, `lib/budget.ts`, `MoneyPanel.tsx`, `lib/shortlist.ts`.
- **Afterwards:** print or copy. Budget and ticks stay out of the link, because links get passed on.
- **Proof:** a second person reads the print and can say why each place was chosen and what is open.
- **Hard to match because:** a chat can write such a page, but does not keep dated sources and the person's ticks in one fixed form.

## 4. Remove, shorten or stop (my judgement)

- **Stop:** the 42 missing country analyses, and more histories, landmarks and "known for" facts. A chat writes these at once, and each needs checking by hand.
- **Shorten:** culture tips to laws and costly mistakes, and "How people live" to facts that change a decision.
- **Food:** put water, allergy labels, emergency numbers and medicine first. Keep dishes to one line. The owner asked for general food facts too, so this is the owner's choice.
- **Move down:** Forecast and the year player. They show skill, but do not help choose a city.
- **Do not add** a chat of our own.
- **Keep:** sources, dates, warnings and "we do not know".

## 5. The strongest argument against my first choice

**It may check the wrong things.** Our own research says the permit comes first, then the real cost in the city, and then school or hospital. "Check my places" covers none of these. A place can pass every limit and still be impossible, and "passes" could give false confidence. Also, a person who already uses a chat may simply ask it to check the list.

My reply: the tool removes bad places early; it does not choose a home. So it should say "passes your 4 limits", with the open questions beside it. That is only an opinion until people try it. **Show five people a paper version of table C before building the second feature.**
