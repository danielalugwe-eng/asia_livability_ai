// Reviews every section of the live site in order, films each check, and writes the checklist.
//   node platform-review/review.mjs            the live site
//   node platform-review/review.mjs <address>  another address, for example http://localhost:4173/
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createRecorder } from "./recorder.mjs";
import { mp4, openStudio, seconds } from "./video.mjs";

const web = createRequire(new URL("../web/package.json", import.meta.url)); // the site already has these tools
const { chromium } = web("@playwright/test");
const { AxeBuilder } = web("@axe-core/playwright");

const SITE = (process.argv[2] ?? "https://asia-livability.vercel.app/").replace(/\/?$/, "/");
const HERE = fileURLToPath(new URL("./", import.meta.url));
const DESK = { viewport: { width: 1600, height: 830 }, deviceScaleFactor: 1.5 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

const data = async (file) => (await fetch(`${SITE}data/${file}`)).json();
const [manifest, scores, money, quality, forecasts, indicators, changes, japan, culture, care, life, climate, food, thaiWeather] = await Promise.all(
  ["manifest.json", "scores/scores.json", "money.json", "quality.json", "forecasts/forecasts.json", "scores/indicators.json", "changes.json", "countries/JPN.json", "culture.json", "care.json", "life.json", "climate/IDN.json", "food.json", "climate/THA.json"].map(data));
const name = (iso3) => manifest.countries[iso3];
const LATEST = manifest.latest_year;
const TOPICS = ["health", "economy", "education", "environment", "safety_infra"];
const DEFAULT = [30, 25, 15, 20, 10];

/** The score, worked out again here and not taken from the site's code. */
function ranking(weights, year = LATEST) {
  return scores.filter((r) => r.year === year).map((r) => {
    const known = TOPICS.map((t, i) => [r.pillars[t], weights[i]]).filter(([v]) => v !== null);
    const total = known.reduce((sum, [, w]) => sum + w, 0);
    return { iso3: r.iso3, score: known.length < 4 || !total ? null : known.reduce((sum, [v, w]) => sum + v * w, 0) / total };
  }).filter((r) => r.score !== null).sort((a, b) => b.score - a.score);
}
const weightsIn = (page) => decodeURIComponent(page.url()).match(/w=([\d,]+)/)?.[1].split(",").map(Number) ?? DEFAULT;

/** Reads the page until it shows what is expected, or 15 seconds have passed. */
async function until(expected, read, same = (seen, want) => seen === want) {
  const stop = Date.now() + 15_000;
  let seen;
  do {
    try { seen = await read(); } catch (e) { seen = `Could not read it: ${e.message.split("\n")[0]}`; }
    if (same(seen, expected)) return { expected, seen, ok: true };
    await new Promise((done) => setTimeout(done, 100));
  } while (Date.now() < stop);
  return { expected, seen, ok: false };
}
/** True when a reader can see every cell: no other part of the page lies over it. */
const uncovered = (table) => table.locator("td").evaluateAll((cells) => cells.every((c) => { const b = c.getBoundingClientRect(); return c.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); }));
const has = (seen, want) => String(seen).includes(want);
const short = (value) => { const s = String(value).replace(/\s+/g, " ").trim(); return s.length > 150 ? s.slice(0, 147) + "…" : s; };
const text = async (locator) => (await locator.innerText()).replace(/\s+/g, " ").trim();
const panel = (page, title) => page.locator(".panel", { has: page.getByRole("heading", { name: title }) });
const globeReady = async (page) => {
  await page.locator(".names [data-on]").first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(2500); // the globe turns into place
};

const SECTIONS = [
  {
    id: "explore", title: "Explore", use: "See every country on a globe, play the years, and say what matters.", path: "", ready: globeReady,
    async run(page, step) {
      const row = (n) => page.locator(".ranking tbody tr").nth(n);
      const first = () => text(row(0));
      const top = (weights) => { const [r] = ranking(weights); return `1 ${name(r.iso3)} ${r.score.toFixed(1)}`; };
      const world = page.locator(".world");
      await step("The first place in the ranking is right", { look: [page.locator("#ranking"), row(4)], check: () => until(top(DEFAULT), first, has) });
      await step("Play runs from 2000 to 2025", {
        target: page.getByRole("button", { name: /^Play/ }), look: world, wide: true, act: 2.4, hold: 0.6,
        action: (mouse) => mouse.click(page.getByRole("button", { name: /^Play/ })),
        async check() {
          const seen = new Set();
          const now = async () => { const t = await page.locator(".play output").innerText(); return t === "Newest" ? LATEST : Number(t); };
          const stop = Date.now() + 40_000;
          while (Date.now() < stop && !(seen.has(LATEST - 1) && (await page.getByRole("button", { name: /^Play/ }).count()))) {
            seen.add(await now());
            await page.waitForTimeout(80);
          }
          seen.add(await now());
          const years = [...seen].filter((y) => y < LATEST).sort();
          const missed = Array.from({ length: LATEST - 2000 }, (_, i) => 2000 + i).filter((y) => !seen.has(y));
          return { expected: `every year from 2000 to ${LATEST}`, seen: missed.length ? `years not seen: ${missed.join(", ")}` : `every year from ${years[0]} to ${LATEST}`, ok: !missed.length };
        },
      });
      const slider = page.getByRole("slider", { name: /Environment/ });
      await step("A slider changes the ranking at once", {
        target: page.locator("label.slider", { hasText: "Environment" }), look: [page.locator("#ranking"), row(4)],
        async action(mouse) {
          const b = await slider.boundingBox();
          const y = b.y + b.height / 2;
          await mouse.drag({ x: b.x + 10 + (b.width - 20) * 0.2, y }, { x: b.x + b.width - 4, y });
        },
        async check() {
          await until(true, () => page.url().includes("w="));
          return until(top(weightsIn(page)), first, (seen, want) => has(seen, want) && want !== top(DEFAULT));
        },
      });
      await step("A click on the globe picks India", {
        target: page.locator('.names [data-iso="IND"]'), look: page.locator(".card"), wide: true, act: 0.9,
        action: (mouse) => mouse.click(page.locator('.names [data-iso="IND"]')),
        check: () => until("India", () => text(page.locator(".card-title"))),
      });
      await step("The flat map shows the same choice", {
        target: page.getByRole("button", { name: "Flat map" }), look: world, wide: true,
        action: (mouse) => mouse.click(page.getByRole("button", { name: "Flat map" })),
        check: () => until("flat map, India", async () => `${(await page.locator("svg.flat").count()) ? "flat map" : "globe"}, ${await text(page.locator(".card-title"))}`),
      });
    },
  },
  {
    id: "country", title: "Country page", use: "Read one country in depth: score, history, prices, and how new each figure is.", path: "#/country/JPN",
    async run(page, step) {
      const list = ranking(DEFAULT);
      const rank = list.findIndex((r) => r.iso3 === "JPN");
      await page.getByText(japan.history.text).waitFor();
      await step("Score and rank are right", { look: page.locator(".hero > div").first(), check: () => until(`${list[rank].score.toFixed(1)}, Rank ${rank + 1}`, async () => `${(await text(page.locator(".score"))).match(/[\d.]+/)[0]}, ${(await text(page.locator(".rank"))).split(" in ")[0]}`) });
      await step("The checked history is shown", { look: page.getByText(japan.history.text), check: () => until(`Last checked on ${japan.history.checked}`, () => text(page.locator("main")), has).then((r) => ({ ...r, seen: r.ok ? r.expected : r.seen })) });
      const marks = page.locator("ul.marks").first();
      await step("Landmark pictures load", { look: marks, check: () => until(`${japan.places.length} pictures`, async () => `${await marks.locator("img").evaluateAll((all) => all.filter((i) => i.complete && i.naturalWidth > 100).length)} pictures`) });
      const tips = panel(page, "Culture tips").locator(".tips");
      await step("Every culture tip shows its source", { look: tips, check: () => until(culture.countries.JPN.tips.map((t) => t.source_url).join(" "), async () => (await tips.locator("a").evaluateAll((all) => all.map((a) => a.href))).join(" ")).then((r) => ({ expected: `${culture.countries.JPN.tips.length} tips with the right links`, seen: r.ok ? `${culture.countries.JPN.tips.length} tips with the right links` : r.seen, ok: r.ok })) });
      const warnings = panel(page, "Take care");
      await step("Every warning shows its source", { look: warnings, check: () => until(care.countries.JPN.cautions.map((c) => c.source_url).join(" "), async () => (await warnings.locator(".tips a").evaluateAll((all) => all.map((a) => a.href))).join(" ")).then((r) => ({ expected: `${care.countries.JPN.cautions.length} warnings with the right links`, seen: r.ok ? `${care.countries.JPN.cautions.length} warnings with the right links` : r.seen, ok: r.ok })) });
      const kind = "Be careful with your belongings, as in any busy place.";
      await step("The advice is calm, and the same for every country", { look: warnings, check: async () => {
        const all = Object.values(care.countries);
        const same = all.filter((c) => c.cautions.some((w) => w.text === kind)).length;
        return until(`“${kind}” for ${all.length} of ${all.length} countries`, async () => ((await text(warnings)).includes(kind) ? `“${kind}” for ${same} of ${all.length} countries` : "not on the page"));
      } });
      await step("The flag stands beside the name", { look: page.locator("h1"), check: () => until("Japan's flag, drawn", async () => (await page.locator('h1 img.flag[src$="flags/JPN.svg"]').evaluateAll((all) => all.some((i) => i.complete && i.naturalWidth > 0))) ? "Japan's flag, drawn" : "no flag") });
      const rate = money.countries.find((c) => c.iso3 === "JPN").rate;
      const box = panel(page, "Money and cost of living").locator(":scope > .converter");
      await step("The converter understands 12,5 dollars", {
        target: box, look: box,
        async action(mouse) { const input = box.getByLabel("Amount"); await mouse.click(input); await input.fill(""); await input.pressSequentially("12,5", { delay: 90 }); },
        check: () => until(`= ${(12.5 * rate).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} JPY`, () => text(box.getByRole("status")), has),
      });
      const life = indicators.filter((r) => r.iso3 === "JPN" && r.indicator === "SP.DYN.LE00.IN" && r.status === "real").at(-1);
      const row = page.getByRole("region", { name: "Newest figures" }).getByRole("row", { name: /Life expectancy/ });
      await step("Each figure shows its own year", { look: row, check: () => until(`${Number(life.value.toFixed(1))} years ${life.year}`, () => text(row), has) });
    },
  },
  {
    id: "food", title: "Food and water", use: "See what people eat, if the tap water is safe, and who to call when a meal makes you ill.", path: "#/country/THA",
    async run(page, step) {
      const box = page.locator(".food");
      await box.waitFor();
      const thai = food.countries.THA;
      const facts = `${thai.facts.length} facts with the right links`;
      const about = (topic) => thai.facts.find((f) => f.topic === topic).text;
      const dish = box.locator(".dish");
      const water = box.locator(":scope > .tips");
      await step("A known dish has its picture", { look: dish, check: () => until(thai.photo.dish, () => dish.locator("img").evaluate((i) => (i.complete && i.naturalWidth > 200 ? i.alt : "no picture"))) });
      await step("Every food fact shows its source", { look: water, check: () => until(thai.facts.map((f) => f.source_url).sort().join(" "), async () => (await box.locator(".tips a").evaluateAll((all) => all.map((a) => a.href))).sort().join(" ")).then((r) => ({ expected: facts, seen: r.ok ? facts : r.seen, ok: r.ok })) });
      const call = water.locator("li", { hasText: "Emergency" });
      await step("The ambulance number is shown", { look: call, check: () => until(about("Emergency"), () => text(call), has).then((r) => ({ ...r, seen: r.ok ? r.expected : r.seen })) });
      const danger = box.locator(".danger");
      await step("The signs of danger are open, not hidden", { look: danger, check: () => until("Get help at once, each line with a source", async () => {
        const lines = danger.locator("li");
        const count = await lines.count();
        return (await danger.isVisible()) && count > 0 && (await lines.locator("a").count()) === count ? `${await text(danger.getByRole("heading"))}, each line with a source` : `${count} lines`;
      }) });
      const limit = box.locator("p.source").last();
      await step("It says that it is not medical advice", { look: limit, check: () => until("General information, not medical advice.", () => text(limit), has).then((r) => ({ ...r, seen: r.ok ? r.expected : r.seen })) });
    },
  },
  {
    id: "find", title: "Find my three", use: "Get three countries that fit you, with reasons for and against.", path: "#/find?w=40,10,10,20,20",
    async run(page, step) {
      const names = page.locator(".three h2");
      const price = (iso3) => money.countries.find((c) => c.iso3 === iso3)?.prices?.value ?? Infinity;
      const best = (limit, without = []) => ranking([40, 10, 10, 20, 20]).filter((r) => price(r.iso3) <= limit && !without.includes(r.iso3)).slice(0, 3).map((r) => name(r.iso3)).join(", ");
      const shown = async () => (await names.allInnerTexts()).join(", ");
      const cards = page.locator(".three");
      await page.waitForTimeout(1500);
      await step("Three countries fit the weights", { look: cards, check: () => until(best(Infinity).replace(/^$/, "none"), shown) });
      const count = (iso3) => (care.countries[iso3].stay_out.length ? "warning" : "no warning");
      await step("Each one shows the official travel warning", { look: cards, check: () => until(ranking([40, 10, 10, 20, 20]).slice(0, 3).map((r) => count(r.iso3)).join(", "), async () => (await cards.locator(".care-level").allInnerTexts()).map((t) => (/no warning/.test(t) ? "no warning" : "warning")).join(", ")) });
      const limit = page.getByLabel(/Price limit/);
      await step("A price limit changes the list", { target: limit, look: cards, action: async (mouse) => { await mouse.point(limit); await limit.selectOption("50"); }, check: () => until(best(50), shown) });
      const before = ranking([40, 10, 10, 20, 20]).find((r) => price(r.iso3) <= 50).iso3;
      const no = page.getByRole("button", { name: `${name(before)} is not for me` });
      await step("“Not for me” brings the next one", { target: no, look: cards, action: (mouse) => mouse.click(no), check: () => until(best(50, [before]), shown) });
      const copy = page.getByRole("button", { name: "Copy my list" });
      await step("The list can be copied, with its warning", {
        target: copy, look: page.locator(".take"), action: (mouse) => mouse.click(copy),
        check: () => until("copied, with the warning", async () => { const t = await page.evaluate(() => navigator.clipboard.readText()); return t.includes("not advice") && t.includes(name(before)) === false ? "copied, with the warning" : t || "nothing copied"; }),
      });
    },
  },
  {
    id: "check", title: "Check my list", use: "Paste names from a friend or a video, and see which places stay inside your limits.", path: "#/find/check",
    async run(page, step) {
      const names = page.getByRole("textbox");
      const go = page.getByRole("button", { name: "Check these places" });
      const card = (place) => page.locator(".fit", { has: page.getByRole("heading", { name: place, exact: true }) });
      const cards = page.locator(".cards");
      // Chiang Mai lies at 18.79 north, 98.98 east. The weather file is read here again, apart from the site's code.
      const [, [warm]] = Object.entries(thaiWeather.places).map(([at, w]) => [at.split(",").map(Number), w]).sort(([a], [b]) => Math.hypot(a[0] - 18.79, a[1] - 98.98) - Math.hypot(b[0] - 18.79, b[1] - 98.98))[0];
      const tooWarm = (most) => warm.filter((t) => t > most).length;
      await step("Three pasted places are checked", {
        target: page.locator(".panel.paste"), look: cards, act: 1.2,
        async action(mouse) { await mouse.click(names); await names.pressSequentially("Da Lat, Vietnam\nChiang Mai\nBandung", { delay: 25 }); await mouse.click(go); },
        check: () => until("Da Lat, Chiang Mai, Bandung", async () => (await cards.locator("h3").allInnerTexts()).join(", ")),
      });
      await step("It says why Chiang Mai does not fit", { look: card("Chiang Mai"), check: () => until(`Outside your limits: too warm in ${tooWarm(24)} of 12 months`, async () => `${await text(card("Chiang Mai").locator(".verdict"))}: ${(await text(card("Chiang Mai"))).match(/too warm in \d+ of 12 months/)?.[0]}`) });
      const limit = page.getByLabel("Never warmer than");
      await step("A wider limit changes the answer", {
        target: limit, look: card("Chiang Mai"), action: async (mouse) => { await mouse.point(limit); await limit.selectOption("30"); },
        check: () => until(tooWarm(30) ? "Outside your limits" : care.countries.THA.stay_out.length ? "Within your limits, but read the travel advice first" : "Within your limits", () => text(card("Chiang Mai").locator(".verdict"))),
      });
    },
  },
  {
    id: "compare", title: "Compare", use: "Put 2, 3 or 4 countries side by side, or one country beside its past.", path: "#/compare",
    async run(page, step) {
      const three = page.getByRole("radio", { name: "3 countries" });
      const boxes = page.getByRole("combobox", { name: /^Country \d/ });
      const setting = page.locator(".panel.choose");
      await step("The setting gives three boxes", { target: page.locator("label.pill", { hasText: "3 countries" }), look: setting, action: (mouse) => mouse.click(three), check: () => until("3 boxes", async () => `${await boxes.count()} boxes`) });
      const picks = ["JPN", "IND", "SGP"];
      const all = ranking(DEFAULT);
      const numbers = (list) => list.map((n) => n.toFixed(1)).join(" ");
      const table = page.getByRole("region", { name: "Comparison table" });
      const overall = async () => (await text(table.getByRole("row", { name: /^Overall/ }))).replace("Overall ", "");
      await step("Three countries stand side by side", {
        target: setting, look: panel(page, "Side by side"), act: 0.9,
        async action(mouse) { for (const [i, iso3] of picks.entries()) { await mouse.point(boxes.nth(i)); await boxes.nth(i).selectOption(iso3); await page.waitForTimeout(250); } },
        check: () => until(numbers(picks.map((c) => all.find((r) => r.iso3 === c).score)), overall),
      });
      await step("The exact numbers agree", { look: table, check: () => until(picks.map((c) => `${name(c)} ${LATEST}`).join(" "), () => text(table), has).then((r) => ({ ...r, seen: r.ok ? r.expected : r.seen })) });
      await step("Nothing lies over the numbers", { look: table, near: 0.2, hold: 0.8, check: () => until("every number can be seen", async () => ((await uncovered(table)) ? "every number can be seen" : "part of the table is covered")) });
      const then = page.getByRole("radio", { name: /then and now/ });
      await step("One country beside its own past", {
        target: page.locator("label.pill", { hasText: "then and now" }), look: panel(page, "Side by side"), action: (mouse) => mouse.click(then),
        async check() {
          await until(true, () => page.getByRole("combobox", { name: "Then" }).isVisible());
          const past = Number(await page.getByRole("combobox", { name: "Then" }).inputValue());
          return until(numbers([past, LATEST].map((y) => ranking(DEFAULT, y).find((r) => r.iso3 === "JPN").score)), overall);
        },
      });
    },
  },
  {
    id: "places", title: "Places", use: "Find cities and airports, and see how far it is from home.", path: "#/travel?c=JPN",
    async run(page, step) {
      const search = page.getByLabel(/Search a city/);
      const finder = page.locator(".finder");
      await search.waitFor();
      await step("A city is found and shown on the map", {
        target: search, look: finder, act: 0.9,
        async action(mouse) { await mouse.click(search); await search.pressSequentially("sapporo", { delay: 50 }); await mouse.click(page.getByRole("button", { name: /^Sapporo\s*about/ })); },
        check: () => until("Sapporo", () => page.locator(".country-map text.chosen").textContent()),
      });
      const far = panel(page, "How far is it?");
      await step("Dubai to Singapore has the right distance", {
        target: far.locator(".choose"), look: far, act: 1,
        async action(mouse) { for (const [label, code] of [["From", "dxb"], ["To", "sin"]]) { const input = page.getByLabel(label, { exact: true }); await mouse.click(input); await input.fill(code); await input.press("Enter"); await page.waitForTimeout(150); } },
        check: () => until("5,841 km, within 1%", () => text(page.locator(".far")), (seen) => Math.abs(Number(String(seen).match(/[\d,]+(?= km)/)?.[0].replace(",", "")) / 5841 - 1) < 0.01), // the great circle, from public airport tables
      });
      const note = page.getByText("This does not mean a direct flight exists.");
      await step("It never promises a flight", { look: note, check: () => until("This does not mean a direct flight exists.", () => text(note)) });
    },
  },
  {
    id: "move", title: "Thinking about a move", use: "Look at one island before you move: what it is, its weather, how people live there, and what to ask.", path: "#/travel",
    async run(page, step) {
      const search = page.getByLabel("Search any place in Asia");
      const card = page.locator(".place-card");
      await search.waitFor();
      await step("Typing Bali finds the island, not Balikpapan", {
        target: search, look: page.locator(".place-search").first(),
        async action(mouse) { await mouse.click(search); await search.pressSequentially("bali", { delay: 90 }); },
        check: () => until("Bali Island · Indonesia", async () => (await text(page.locator(".place-search li").first())), has),
      });
      await step("It says that Bali has no score of its own", {
        target: page.locator(".place-search li button").first(), look: card, act: 0.8,
        action: (mouse) => mouse.click(page.locator(".place-search li button").first()),
        check: () => until("We have no separate score for Bali.", () => text(card.locator(".notice")), has),
      });
      const months = card.locator(".months");
      const words = ["Drier", "Normal", "Wetter"];
      const [warm, rain] = climate.places["-8.65,115.217"]; // where places.json puts the island
      await step("The usual weather of twelve months", { look: months, check: () => until(warm.map((w, m) => `${w}°C ${words[rain[m]]}`).join(" "), async () => (await months.locator("li").evaluateAll((all) => all.map((li) => `${li.querySelector("span").textContent} ${li.querySelector("small").textContent}`))).join(" ")) });
      await page.goto(`${SITE}#/country/IDN`);
      const people = panel(page, "How people live");
      await people.waitFor();
      await step("How people live, each fact with its source", { look: people, check: () => until(life.countries.IDN.map((f) => f.source_url).join(" "), async () => (await people.locator(".tips a").evaluateAll((all) => all.map((a) => a.href))).join(" ")).then((r) => ({ expected: `${life.countries.IDN.length} facts with the right links`, seen: r.ok ? `${life.countries.IDN.length} facts with the right links` : r.seen, ok: r.ok })) });
      const ask = panel(page, "Before you decide");
      const family = ask.getByRole("button", { name: "With children" });
      await step("Questions for a family include the school", { target: family, look: ask, action: (mouse) => mouse.click(family), check: () => until("Which school has a place", () => text(ask), has).then((r) => ({ ...r, seen: r.ok ? r.expected : r.seen })) });
      const budget = page.locator(".budget");
      const rate = money.countries.find((c) => c.iso3 === "IDN").rate;
      await step("My own budget adds up in rupiah and dollars", {
        target: budget.locator("summary"), look: budget,
        async action(mouse) { await mouse.click(budget.locator("summary")); for (const [label, value] of [["Rent", "9000000"], ["Food", "4000000"]]) { const input = budget.getByLabel(label, { exact: true }); await mouse.click(input); await input.pressSequentially(value, { delay: 30 }); } },
        check: () => until(`13,000,000 IDR, about ${(13_000_000 / rate).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} US dollars`, () => text(budget.getByRole("status")), has),
      });
    },
  },
  {
    id: "money", title: "Money", use: "Change popular money into Asian money and back, with the date of the rate.", path: "#/money",
    async run(page, step) {
      const box = page.locator(".panel.exchange");
      const amount = page.getByLabel("Amount");
      const [from, to] = ["From", "To"].map((label) => page.getByRole("combobox", { name: label, exact: true }));
      const result = box.locator(".result b");
      const [euro, baht] = [money.popular.find((c) => c.code === "EUR").rate, money.countries.find((c) => c.code === "THB").rate];
      const near = (seen, want) => { const n = (t) => Number(String(t).replace(/[^\d.]/g, "")); return String(seen).slice(-3) === want.slice(-3) && Math.abs(n(seen) - n(want)) < 0.01; };
      const round = (n, code) => `${n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${code}`;
      await step("250 euros in Thai baht", {
        target: box, look: box, act: 1,
        async action(mouse) { await mouse.click(amount); await amount.fill(""); await amount.pressSequentially("250", { delay: 80 }); await mouse.point(from); await from.selectOption("EUR"); await mouse.point(to); await to.selectOption("THB"); },
        check: () => until(round((250 / euro) * baht, "THB"), () => text(result), near),
      });
      const swap = box.getByRole("button", { name: "Swap" });
      await step("Swap turns it round", { target: swap, look: box, action: (mouse) => mouse.click(swap), check: () => until(round((250 / baht) * euro, "EUR"), () => text(result), near) });
      const source = box.locator(".source");
      await step("The date of the rate is shown", { look: source, check: () => until(`rates of ${money.rates_date}`, () => text(source), has).then((r) => ({ ...r, seen: r.ok ? r.expected : r.seen })) });
    },
  },
  {
    id: "forecast", title: "Forecast", use: "See where a score could go in five years, and how sure that is.", path: "#/forecast",
    async run(page, step) {
      const choose = page.getByRole("combobox", { name: "Country" });
      const table = page.getByRole("region", { name: "Forecast table" });
      const chart = page.locator(".panel", { has: page.locator(".recharts-wrapper") }).first();
      await chart.waitFor();
      const rows = forecasts.filter((r) => r.iso3 === "MYS");
      await step("Malaysia gets its own forecast", {
        target: choose, look: chart, action: async (mouse) => { await mouse.point(choose); await choose.selectOption("MYS"); },
        check: () => until(`Malaysia, 2000 to ${LATEST + 5}`, () => text(chart.getByRole("heading"))),
      });
      await step("Middle, low and high match the model", { look: table, check: () => until(rows.map((r) => [r.year, r.middle, r.low, r.high].map((n, i) => (i ? n.toFixed(1) : n)).join(" ")).join(" | "), async () => (await table.locator("tbody tr").allInnerTexts()).map((t) => t.split(/\s+/).slice(0, 4).join(" ")).join(" | ")) });
      await step("Nothing lies over the numbers", { look: table, near: 0.2, hold: 0.8, check: () => until("every number can be seen", async () => ((await uncovered(table)) ? "every number can be seen" : "part of the table is covered")) });
      const notice = page.locator("main .notice").first();
      await step("It says how often it was right", { look: notice, check: () => until(`${Math.round(manifest.forecast_test.range_coverage * 100)}% of the time`, () => text(notice), has) });
    },
  },
  {
    id: "method", title: "Method", use: "Check where the numbers come from and what is missing.", path: "#/method",
    async run(page, step) {
      const works = panel(page, "How the score works").locator("table");
      await step("The weights are open and add up", { look: works, check: () => until("30+25+15+20+10 = 100", async () => { const w = (await works.locator("tbody td:last-child").allInnerTexts()).map((t) => parseInt(t, 10)); return `${w.join("+")} = ${w.reduce((a, b) => a + b, 0)}`; }) });
      const gaps = panel(page, "Missing data");
      await step("Missing data is admitted", { look: gaps, check: () => until(`${quality.omitted.length} old series are left out`, () => text(gaps), has) });
      const sources = panel(page, "Sources and licences");
      await step("Every source has a link and a licence", { look: sources, check: () => until(`${manifest.sources.length} sources`, async () => { const all = await text(sources); return `${manifest.sources.filter((s) => all.includes(`${s.name}: ${s.licence}`.replace(/\s+/g, " "))).length} sources`; }) });
      const credits = ["UK government travel advice", "Open Government Licence v3.0", "NASA POWER", "Wikivoyage", "NHS", "TravelHealthPro"];
      await step("Advice, weather and health sources are credited too", { look: sources, check: () => until(credits.join(", "), async () => { const all = await text(sources); return credits.filter((c) => all.includes(c)).join(", "); }) });
    },
  },
  {
    id: "changes", title: "What changed", use: "Follow every correction to the country facts.", path: "#/changes",
    async run(page, step) {
      const items = page.locator(".timeline li");
      await items.first().waitFor();
      const choose = page.getByRole("combobox", { name: "Country" });
      const wanted = changes.filter((c) => c.iso3 === "BGD").length;
      await step("Corrections can be filtered by country", {
        target: choose, look: [items.nth(0), items.nth(1)], action: async (mouse) => { await mouse.point(choose); await choose.selectOption("BGD"); },
        check: () => until(`${wanted} for Bangladesh, each with a source`, async () => { const all = await items.allInnerTexts(); const links = await items.locator('a[href^="http"]').count(); return all.every((t) => t.includes("Bangladesh")) && links === all.length ? `${all.length} for Bangladesh, each with a source` : `${all.length} shown, ${links} with a source`; }),
      });
    },
  },
  {
    id: "phone", title: "On a phone", use: "Use the same site on a small screen (a simulated phone, 390 pixels wide).", path: "", device: PHONE, ready: globeReady,
    async run(page, step) {
      const fits = async () => `${Math.max(0, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth))} pixels too wide`;
      await step("The front page fits the screen", { check: () => until("0 pixels too wide", fits) });
      const choose = page.getByLabel("Find a country");
      await step("Choosing Japan opens its card", { target: choose, look: page.locator(".card"), action: async (mouse) => { await mouse.point(choose); await choose.selectOption("JPN"); }, check: () => until("Japan", () => text(page.locator(".card-title"))) });
      const find = page.getByRole("navigation").getByRole("link", { name: "Find" });
      await step("Find works and fits too", {
        target: find, look: page.locator(".three article").first(), action: (mouse) => mouse.click(find),
        async check() { await page.locator(".three article").first().waitFor(); return until("0 pixels too wide", fits); },
      });
    },
  },
];

const started = Date.now();
for (const folder of ["videos", "screenshots"]) {
  mkdirSync(HERE + folder, { recursive: true });
  for (const file of readdirSync(HERE + folder)) if (/^\d\d-.*\.(mp4|jpg)$/.test(file)) rmSync(`${HERE}${folder}/${file}`);
}

const browser = await chromium.launch({ channel: "chromium" }); // this mode can use the graphics chip, so the globe moves smoothly
const reports = [];
async function review(section) {
  const i = SECTIONS.indexOf(section);
  const log = [];
  const begun = Date.now();
  const id = `${String(i + 1).padStart(2, "0")}-${section.id}`;
  const context = await browser.newContext({ ...(section.device ?? DESK), permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  const faults = [];
  page.on("pageerror", (e) => faults.push(`error: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && faults.push(`console: ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && faults.push(`${r.status()}: ${r.url()}`));
  page.on("requestfailed", (r) => faults.push(`not loaded: ${r.url()}`));
  const checks = [];
  await page.goto(SITE + section.path);
  await page.getByRole("heading", { level: 1 }).waitFor({ timeout: 60_000 });
  await section.ready?.(page);
  await page.waitForTimeout(500);
  const recorder = await createRecorder(page, section.device ? { closest: 0.8 } : {});
  try {
    await section.run(page, async (caption, options) => {
      const file = `screenshots/${id}-${checks.length + 1}.jpg`;
      const result = await recorder.step({ caption, ...options, evidence: HERE + file });
      checks.push({ caption, ...result, file });
      log.push([result.ok ? "  ok  " : "  FAIL", section.title, "-", caption, result.ok ? "" : `\n       expected ${result.expected}\n       seen     ${short(result.seen)}`].join(" "));
    });
  } catch (e) {
    checks.push({ caption: "The review of this section reached its end", expected: "no interruption", seen: e.message.split("\n")[0], ok: false });
    log.push(`  FAIL ${section.title}: ${e.message}`);
  }
  await recorder.stop();
  checks.push({ caption: "No error and no missing file", expected: "none", seen: faults.length ? faults.join("; ") : "none", ok: !faults.length });
  const serious = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => ["serious", "critical"].includes(v.impact));
  checks.push({ caption: "No serious accessibility fault (axe)", expected: "none", seen: serious.length ? serious.map((v) => v.id).join(", ") : "none", ok: !serious.length });
  await context.close();
  reports[i] = { ...section, id, number: i + 1, checks, steps: recorder.steps };
  console.log(`${log.join("\n")}\n       ${section.title} took ${Math.round((Date.now() - begun) / 1000)} seconds`);
}
// The moving globe needs the whole computer. The lighter sections are recorded four at a time, the longest first.
const LONG = ["country", "move", "phone", "compare"];
await review(SECTIONS[0]);
const queue = SECTIONS.slice(1).sort((a, b) => LONG.includes(b.id) - LONG.includes(a.id));
await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await review(queue.shift()); }));

const passed = reports.flatMap((r) => r.checks).filter((c) => c.ok).length;
const total = reports.flatMap((r) => r.checks).length;
const recorded = Date.now();
const clip = async (studio, make) => { await studio.start(); await make(); return studio.finish(); };
const day = new Date().toISOString().slice(0, 10);
// Every clip stands alone, so three studios make them at the same time. The order of the film does not change.
const jobs = [
  (studio) => studio.card([["Asia Livability", 54, "#ffffff"], [`Review of ${SECTIONS.length} sections, ${day}`, 28, "#b9cbd0"], ["Speeded up. Waiting time is cut.", 22, "#b9cbd0"]], 1.4),
  ...reports.map((report) => async (studio) => {
    for (const [k, step] of report.steps.entries()) await studio.step({ ...step, section: `${report.number} ${report.title}` }, [k / report.steps.length, (k + 1) / report.steps.length]);
  }),
  (studio) => studio.card([[`${passed} of ${total} checks passed`, 54, passed === total ? "#7fe0a3" : "#ff8f8f"], [SITE.replace(/^https?:\/\/|\/$/g, ""), 28, "#b9cbd0"]], 1.8),
];
const joined = [];
const waiting = [...jobs.keys()];
await Promise.all([1, 2, 3].map(async () => {
  const studio = await openStudio(browser);
  while (waiting.length) { const n = waiting.shift(); joined[n] = await clip(studio, () => jobs[n](studio)); }
}));
for (const [i, report] of reports.entries()) {
  writeFileSync(`${HERE}videos/${report.id}.mp4`, mp4(joined[i + 1]));
  report.length = seconds(joined[i + 1].samples);
}
if (joined.some((f) => !f.config.equals(joined[0].config))) throw new Error("The clips have different settings and cannot be joined");
const demo = { config: joined[0].config, samples: joined.flatMap((f) => f.samples) };
writeFileSync(HERE + "demo.mp4", mp4(demo));
await browser.close();

const cell = (value) => short(value).replaceAll("|", "\\|");
writeFileSync(HERE + "CHECKLIST.md", `# Review checklist

**${passed} of ${total} checks passed** on ${day}, at ${SITE}

[Watch the whole review (${Math.round(seconds(demo.samples))} seconds)](demo.mp4). Written by \`review.mjs\`; do not edit by hand.

${reports.map((r) => `## ${r.number}. ${r.title}

${r.use} [Video, ${Math.round(r.length ?? 0)} seconds](videos/${r.id}.mp4)

${r.checks[0].file ? `[![${r.title}](${r.checks.findLast((c) => c.file).file})](videos/${r.id}.mp4)\n` : ""}
| | Check | Expected | Seen | Screenshot |
|---|---|---|---|---|
${r.checks.map((c) => `| ${c.ok ? "✅" : "❌"} | ${c.caption} | ${cell(c.expected)} | ${cell(c.seen)} | ${c.file ? `[Open](${c.file})` : "Checked by program"} |`).join("\n")}
`).join("\n")}`);
console.log(`\n${passed} of ${total} checks passed. Demo: ${seconds(demo.samples).toFixed(0)} seconds. Took ${Math.round((Date.now() - started) / 1000)} seconds, ${Math.round((recorded - started) / 1000)} of them for the checks.`);
process.exitCode = passed === total ? 0 : 1;
