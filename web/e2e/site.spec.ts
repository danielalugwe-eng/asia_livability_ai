import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FIXTURES = fileURLToPath(new URL("../../tests/fixtures/data/", import.meta.url));
const REAL = fileURLToPath(new URL("../public/data/", import.meta.url));
const SCREENS = ["/", "/find", "/?map=flat&p=IND", "/?p=SGP&by=health&y=2005", "/country/JPN", "/compare?c=JPN,IND", "/forecast?c=JPN", "/travel", "/travel?c=JPN&from=DXB&to=HND", "/travel?p=IDN&at=island:Bali", "/?p=IDN&at=island:Bali", "/changes", "/method", "/money", "/find/places?lo=18", "/find/check?l=VNM~town:Da%20Lat|PHL~city:Davao|AFG~city:Kabul"];

async function useSample(page: Page, broken?: string) {
  await page.route("**/data/**", (route) => {
    const name = new URL(route.request().url()).pathname.split("/data/")[1];
    if (name === broken) return route.fulfill({ contentType: "application/json", body: '[{"wrong":1}]' });
    if (!existsSync(FIXTURES + name)) return route.fulfill({ status: 404 });
    return route.fulfill({ contentType: "application/json", body: readFileSync(FIXTURES + name, "utf-8") });
  });
}

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

for (const width of [390, 1280]) {
  for (const path of SCREENS) {
    test(`${path} at ${width}px: no errors, overflow or serious accessibility faults`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/#${path}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText("Loading")).toHaveCount(0, { timeout: 20_000 });
      await page.waitForTimeout(400); // the page slides into place
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const found = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
      expect(found.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}

test("a slider works by keyboard, is kept in the address, and resets", async ({ page }) => {
  await page.goto("/#/");
  const health = page.getByRole("slider", { name: /Health/ });
  await health.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/w=35(%2C|,)25/);
  await page.reload();
  await expect(health).toHaveValue("35");
  await page.getByRole("button", { name: "Reset weights" }).click();
  await expect(health).toHaveValue("30");
});

test("the ranking follows the weights", async ({ page }) => {
  const rows = JSON.parse(readFileSync(REAL + "scores/scores.json", "utf-8")) as { year: number; iso3: string; overall: number | null; pillars: { health: number | null } }[];
  const manifest = JSON.parse(readFileSync(REAL + "manifest.json", "utf-8"));
  const healthiest = rows
    .filter((r) => r.year === manifest.latest_year && r.overall !== null && r.pillars.health !== null)
    .sort((x, y) => y.pillars.health! - x.pillars.health!)[0].iso3;
  await page.goto("/#/?w=100,0,0,0,0");
  await expect(page.getByRole("table").getByRole("row").nth(1)).toContainText(manifest.countries[healthiest]);
});

test("all weights zero is explained", async ({ page }) => {
  await page.goto("/#/?w=0,0,0,0,0");
  await expect(page.getByText("Set at least one weight above zero.")).toBeVisible();
});

test("the preview build shows drafts with a label", async ({ page }) => {
  await useSample(page);
  await page.goto("http://localhost:4174/#/country/XAA");
  await expect(page.getByText("Invented history for testing.")).toBeVisible();
  await expect(page.getByText("Draft", { exact: true }).first()).toBeVisible();
});

test("sample data is announced and unranked countries say why", async ({ page }) => {
  await useSample(page);
  await page.goto("/#/");
  await expect(page.getByText("Sample data.")).toBeVisible();
  await expect(page.getByRole("row", { name: /XAE/ })).toContainText("Not enough data");
});

test("draft text is hidden in the public build", async ({ page }) => {
  await useSample(page);
  await page.goto("/#/country/XAA");
  await expect(page.getByText("Under review").first()).toBeVisible();
  await expect(page.getByText("Invented history for testing.")).toHaveCount(0);
});

for (const broken of ["scores/scores.json", "countries/XAA.json"]) {
  test(`an invalid ${broken} shows a message, never a blank page`, async ({ page }) => {
    await useSample(page, broken);
    await page.goto("/#/country/XAA");
    await expect(page.getByRole("alert")).toContainText("is not a valid data file");
    await expect(page.getByRole("navigation")).toBeVisible();
  });
}

for (const iso3 of ["SYR", "BGD", "JPN", "IND", "SGP"]) {
  test(`${iso3}: the written country file renders with its drafts`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 390, height: 800 });
    for (const path of [`/country/${iso3}`, `/travel?c=${iso3}`]) {
      await page.goto(`http://localhost:4174/#${path}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText("Loading")).toHaveCount(0);
      await expect(page.getByRole("alert")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const found = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
      expect(found.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}

const canvasOf = (page: Page) => page.locator(".stage canvas");
const ready = (page: Page) => expect(page.getByRole("button", { name: "Reset view" })).toBeEnabled({ timeout: 20_000 });
/** Waits until the globe has stopped moving. */
async function settled(page: Page) {
  let before = "";
  await expect.poll(async () => {
    const now = (await canvasOf(page).screenshot()).toString("base64");
    const same = now === before;
    before = now;
    return same;
  }, { timeout: 30_000, intervals: [300] }).toBe(true);
}

/** The share of pixels that visibly differ. Rounding on the graphics card may move a colour by one step. */
const difference = (page: Page, one: string, two: string) =>
  page.evaluate(async (pictures) => {
    const [a, b] = await Promise.all(pictures.map(async (data) => {
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]));
      const g = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
      g.drawImage(image, 0, 0);
      return g.getImageData(0, 0, image.width, image.height).data;
    }));
    return a.filter((value, i) => Math.abs(value - b[i]) > 3).length / a.length;
  }, [one, two]);

test("the globe shows the same score as the list, and follows the weights", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/#/");
  await ready(page);
  await page.getByLabel("Find a country").selectOption({ label: "Singapore" });
  const card = page.locator(".card");
  const cells = page.getByRole("row", { name: /Singapore/ }).getByRole("cell");
  const agrees = async () => {
    const [rank, , score] = await cells.allInnerTexts(); // read together, so a redraw cannot mix two states
    await expect(card).toContainText(`${score.trim()} out of 100, rank ${rank}`);
    return score;
  };
  const before = await agrees();
  await page.getByRole("slider", { name: /Environment/ }).fill("100");
  await expect(cells.nth(2)).not.toHaveText(before);
  await agrees();
  await page.getByRole("button", { name: "Flat map" }).click();
  await expect(canvasOf(page)).toHaveCount(0);
  await expect(page).toHaveURL(/map=flat/);
  await agrees();
  expect(errors).toEqual([]);
});

test("a click on the globe picks the country under the pointer", async ({ page }) => {
  test.setTimeout(120_000);
  // Flying to a country puts its middle in the middle of the view, so a click there must pick it again.
  // North Korea is not in this list: it has no score, so it lies flat behind the tall South Korea.
  const { countries } = JSON.parse(readFileSync(REAL + "manifest.json", "utf-8"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 800, height: 800 }); // the globe is not shifted to the side here
  await page.goto("/#/");
  await ready(page);
  const card = page.locator(".card");
  const wrong: string[] = [];
  for (const iso3 of ["IND", "CHN", "MNG", "IRN", "KAZ", "SAU", "TUR", "THA", "MMR", "AFG", "PAK", "SGP", "BHR", "BTN", "LKA"]) {
    await page.getByLabel("Find a country").selectOption(iso3);
    await settled(page);
    await page.getByRole("button", { name: "Close" }).click();
    await expect(card).toContainText("Tap any raised country");
    const box = (await canvasOf(page).boundingBox())!;
    await canvasOf(page).click({ position: { x: box.width / 2, y: box.height / 2 } });
    const got = await card.locator(".card-title").innerText({ timeout: 3000 }).catch(() => "nothing");
    if (got.trim() !== countries[iso3]) wrong.push(`${countries[iso3]}: ${got}`);
  }
  expect(wrong).toEqual([]);
});

test("the buttons move the globe, and Back returns to the chosen country", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/");
  await ready(page);
  await settled(page);
  const look = async () => (await canvasOf(page).screenshot()).toString("base64");
  const start = await look();
  for (const name of ["Zoom in", "Turn left"]) {
    const before = await look();
    await page.getByRole("button", { name }).click();
    await expect.poll(async () => difference(page, before, await look())).toBeGreaterThan(0.02);
  }
  await page.getByRole("button", { name: "Reset view" }).click();
  await page.mouse.move(700, 5);
  await expect.poll(async () => difference(page, start, await look())).toBeLessThan(0.001);
  await page.getByLabel("Find a country").selectOption({ label: "Mongolia" });
  await page.getByRole("link", { name: "Open country page" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mongolia" })).toBeVisible();
  await page.goBack();
  await expect(page.locator(".card-title")).toHaveText("Mongolia");
});

test("play moves through the years and stops at the newest", async ({ page }) => {
  await page.goto("/#/?y=2022");
  await page.getByRole("button", { name: /Play/ }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ranking, 2023" })).toBeVisible();
  await expect(page.locator(".big-year")).toHaveText(/20\d\d/);
  await expect(page.getByRole("heading", { name: "Ranking", exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("button", { name: /Play/ })).toBeVisible();
  await expect(page).not.toHaveURL(/y=/);
});

test("with less motion asked for, play moves one year for each press", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/?y=2010");
  await page.getByRole("button", { name: "Next year" }).click();
  await expect(page.getByRole("heading", { name: "Ranking, 2011" })).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(page.getByRole("heading", { name: "Ranking, 2011" })).toBeVisible();
});

test("the country page gives the year of every figure and names the ones left out", async ({ page }) => {
  await page.goto("/#/country/JPN");
  await expect(page.getByRole("row", { name: /Air pollution/ })).toContainText("2023");
  await expect(page.getByRole("row", { name: /GDP per person/ })).toContainText("2025");
  const { omitted } = JSON.parse(readFileSync(REAL + "quality.json", "utf-8"));
  const old = omitted[0];
  await page.goto(`/#/country/${old.iso3}`);
  await expect(page.getByRole("row", { name: new RegExp(old.name) })).toContainText(`Left out: the last figure is from ${old.last_year}`);
});

test("a device without 3D graphics gets the flat map and a reason", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = (() => null) as never;
  });
  await page.goto("/#/");
  await expect(page.getByText("This device cannot show the 3D map")).toBeVisible();
  await expect(page.getByRole("img", { name: /Map of Asia shaded/ })).toBeVisible();
});

test("the public files hold no draft words or values", async ({ request }) => {
  for (const name of readdirSync(REAL + "countries")) {
    const file = JSON.parse(readFileSync(`${REAL}countries/${name}`, "utf-8"));
    const served = await (await request.get(`/data/countries/${name}`)).json();
    if (file.history.status === "draft") expect(served.history.text).toBe("");
    else expect(served.history.text).toBe(file.history.text);
    if (file.analysis.status === "draft") expect(served.analysis.summary).toBe("");
    for (const [key, fact] of Object.entries<{ status: string }>(file.facts)) {
      if (fact.status === "draft") expect(served.facts[key].value).toBeNull();
    }
    expect(served.places.filter((p: { status: string }) => p.status === "draft")).toEqual([]);
  }
  const changes = await (await request.get("/data/changes.json")).json();
  expect(changes.filter((c: { section: string }) => c.section === "exchange_rate")).toEqual([]);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, contextOptions: { reducedMotion: "reduce" } });
  test("a finger tap on the globe picks the country under it, and a swipe can scroll the page", async ({ page }) => {
    await page.goto("/#/?p=IND");
    await ready(page);
    await settled(page);
    await page.getByRole("button", { name: "Close" }).tap();
    const canvas = canvasOf(page);
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator(".card-title")).toHaveText("India");
    expect(await canvas.evaluate((c) => getComputedStyle(c).touchAction)).toBe("pan-y");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

test("choosing a country shows its picture, landmarks and a short history", async ({ page }) => {
  await page.goto("http://localhost:4174/#/?map=flat");
  for (const iso3 of ["JPN", "PRK", "YEM"]) { // PRK and YEM have no score, but they have a story
    const { places, history } = JSON.parse(readFileSync(REAL + `countries/${iso3}.json`, "utf-8"));
    await page.getByLabel("Find a country").selectOption(iso3);
    const card = page.locator(".card");
    await expect(card.getByText(history.text)).toBeAttached();
    for (const place of places.slice(0, 3)) await expect(card.getByText(place.name, { exact: true }).first()).toBeAttached();
    const cover = card.locator(".cover img");
    await expect(cover).toBeVisible();
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(300);
    await expect(card.locator(".cover")).toContainText(places[0].photo.author);
  }
});

test("a card without published text says so and shows no picture", async ({ page }) => {
  const file = JSON.parse(readFileSync(REAL + "countries/JPN.json", "utf-8"));
  file.history = { ...file.history, status: "draft", text: "", sources: [] };
  file.places = [];
  await page.route("**/data/countries/JPN.json", (route) => route.fulfill({ json: file }));
  await page.goto("/#/?map=flat&p=JPN");
  await expect(page.locator(".card")).toContainText("under review");
  await expect(page.locator(".card img:not(.flag)")).toHaveCount(0);
});

test("the public page shows the approved history with its sources and the day it was checked", async ({ page }) => {
  const file = JSON.parse(readFileSync(REAL + "countries/ISR.json", "utf-8"));
  await page.goto("/#/country/ISR");
  await expect(page.getByText(file.history.text)).toBeVisible();
  await expect(page.locator(".panel", { has: page.getByRole("heading", { name: "Short history" }) }).getByText(`Last checked on ${file.history.checked}`)).toBeVisible();
  await expect(page.getByText("Under review")).toHaveCount(0);
});

test("the compare setting gives exactly 2, 3 or 4 boxes", async ({ page }) => {
  await page.goto("/#/compare");
  const boxes = page.getByRole("combobox", { name: /^Country \d/ });
  await expect(boxes).toHaveCount(2);
  await page.getByRole("radio", { name: "3 countries" }).click();
  await expect(page.getByRole("radio", { name: "3 countries" })).toBeChecked();
  await expect(boxes).toHaveCount(3);
  for (const [i, iso3] of ["JPN", "IND", "SGP"].entries()) await boxes.nth(i).selectOption(iso3);
  await expect(page.getByRole("region", { name: "Comparison table" }).getByRole("columnheader", { name: /Japan|India|Singapore/ })).toHaveCount(3);
  await expect(boxes.nth(1).locator("option", { hasText: "Japan" })).toHaveCount(0); // no country twice
  await page.getByRole("radio", { name: "2 countries" }).click();
  await expect(page.getByRole("radio", { name: "2 countries" })).toBeChecked();
  await expect(boxes).toHaveCount(2);
  await expect(page.getByRole("region", { name: "Comparison table" }).getByRole("columnheader", { name: /Japan|India|Singapore/ })).toHaveCount(2);
  await page.reload();
  await expect(boxes).toHaveCount(2);
});

test("countries picked on the map can be compared", async ({ page }) => {
  await page.goto("/#/?map=flat");
  for (const iso3 of ["JPN", "IND", "SGP"]) {
    await page.getByLabel("Find a country").selectOption(iso3);
    await page.getByRole("button", { name: "Add to compare" }).click();
  }
  await page.getByRole("button", { name: "Remove India from compare" }).click();
  await page.getByRole("link", { name: "Compare 2 countries" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Compare" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Comparison table" }).getByRole("columnheader", { name: /Japan|Singapore/ })).toHaveCount(2);
});

test("the country page shows currency, rate and prices, and converts money", async ({ page }) => {
  const { countries } = JSON.parse(readFileSync(REAL + "money.json", "utf-8"));
  const japan = countries.find((c: { iso3: string }) => c.iso3 === "JPN");
  await page.goto("/#/country/JPN");
  const panel = page.locator(".panel", { has: page.getByRole("heading", { name: "Money and cost of living" }) });
  await expect(panel).toContainText("Japanese yen");
  await expect(panel).toContainText(`$${Math.round(japan.prices.value)}`);
  await panel.getByLabel("Amount").fill("10");
  await expect(panel.getByRole("status")).toContainText((10 * japan.rate).toLocaleString("en", { maximumFractionDigits: 2 }));
  await panel.getByLabel("Amount").fill("");
  await expect(panel.getByRole("status")).toContainText("Type a number");
  await page.goto("/#/country/PRK"); // no rate is better than a wrong one
  await expect(panel).toContainText("No reliable rate");
  await expect(panel.getByLabel("Amount")).toHaveCount(0);
  await page.goto("/#/compare?c=JPN,THA");
  await expect(panel).toContainText(/Prices in Japan are about \d\.\d times those in Thailand/);
});

for (const map of ["", "map=flat"]) {
  test(`names lie over the ${map ? "flat map" : "globe"}, never touch, and the chosen one is always there`, async ({ page }) => {
    test.setTimeout(60_000); // the globe has to come to rest six times
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/?w=${width}#/?${map}`);
      if (!map) await ready(page);
      const shown = page.locator(".names [data-on]");
      await expect.poll(() => shown.count()).toBeGreaterThan(width > 900 ? 15 : 5);
      const clashes = () => shown.evaluateAll((all) => {
        const boxes = all.map((e) => ({ id: (e as HTMLElement).dataset.iso, r: e.getBoundingClientRect() }));
        return boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) =>
          a.r.left < b.r.right && a.r.right > b.r.left && a.r.top < b.r.bottom && a.r.bottom > b.r.top).map((b) => `${a.id} ${b.id}`));
      });
      expect(await clashes()).toEqual([]);
      for (const iso3 of ["BHR", "PRK", "IDN"]) { // the smallest, the one without a score, the widest
        await page.getByLabel("Find a country").selectOption(iso3);
        await expect(page.locator(`.names .lit[data-iso="${iso3}"][data-on]`)).toHaveCount(1);
        if (!map) await settled(page);
        await expect(page.locator(`.names .lit[data-iso="${iso3}"][data-on]`)).toHaveCount(1);
        expect(await clashes()).toEqual([]);
      }
      await expect(page.locator(".map")).not.toContainText("//");
    }
  });
}

test("the names move in letter by letter, and stand still when less motion is asked for", async ({ page }) => {
  const motion = () => page.locator('.names [data-iso="CHN"][data-on] b').first().evaluate((e) => getComputedStyle(e).animationName);
  await page.goto("/#/?map=flat");
  expect(await motion()).toBe("rise");
  await page.getByLabel("Find a country").selectOption("CHN");
  await expect.poll(motion).toBe("wave");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await motion()).toBe("none");
});

test("find my three: weights, a price limit and turning a country down change the list, and it can be compared", async ({ page }) => {
  await page.goto("/#/");
  await page.getByRole("link", { name: "Find my three" }).click();
  const names = page.locator(".three h2");
  await expect(names).toHaveCount(3);
  await expect(page.getByText("This is a starting list, not advice")).toBeVisible();
  for (const card of await page.locator(".three article").all()) {
    await expect(card.getByRole("heading", { name: "For", exact: true })).toBeVisible();
    await expect(card.getByRole("heading", { name: "Against" })).toBeVisible();
  }
  const { countries } = JSON.parse(readFileSync(REAL + "money.json", "utf-8"));
  const { countries: titles } = JSON.parse(readFileSync(REAL + "manifest.json", "utf-8"));
  await page.getByLabel(/Price limit/).selectOption("40");
  const cheap = countries.filter((c: { prices: { value: number } | null }) => c.prices && c.prices.value <= 40).map((c: { iso3: string }) => titles[c.iso3]);
  await expect.poll(async () => (await names.allInnerTexts()).every((n) => cheap.includes(n))).toBe(true);
  const before = await names.allInnerTexts();
  await page.getByRole("button", { name: `${before[0]} is not for me` }).click();
  await expect(names.first()).toHaveText(before[1]);
  await expect(names).toHaveCount(3);
  await page.reload();
  await expect(names.first()).toHaveText(before[1]);
  const wanted = await names.allInnerTexts();
  await page.getByRole("link", { name: "Compare these 3" }).click();
  const heads = page.getByRole("region", { name: "Comparison table" }).getByRole("columnheader");
  for (const name of wanted) await expect(heads.filter({ hasText: name })).toHaveCount(1);
});

test("the shortlist can be copied, and prints without buttons", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/#/find");
  await page.getByRole("button", { name: "Copy my list" }).click();
  await expect(page.getByText("Copied.")).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  for (const part of ["My shortlist", "My choices", "Against", "not advice", "/find"]) expect(text).toContain(part);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Print" })).toBeHidden();
  await expect(page.locator(".three article")).toHaveCount(3);
  await expect(page.getByText("This is a starting list, not advice")).toBeVisible();
});

test("a city and an airport can be found, seen on the map, and measured from", async ({ page }) => {
  await page.goto("/#/travel?c=JPN");
  const search = page.getByLabel(/Search a city/);
  await search.fill("sapporo");
  await page.getByRole("button", { name: /^Sapporo\s*about/ }).click();
  await expect(page.locator(".country-map text.chosen")).toHaveText("Sapporo");
  await search.fill("HND");
  await page.locator(".spots").getByRole("button", { name: /HND/ }).click();
  await page.getByRole("button", { name: "Measure to here" }).click();
  await expect(page.getByRole("combobox", { name: "To", exact: true })).toHaveValue(/\(HND\)$/);
  await search.fill("zzzz");
  await expect(page.getByText("Nothing found")).toBeVisible();
  await page.goto("/#/travel?c=PSE");
  await expect(page.getByText("lists no airport with scheduled flights here")).toBeVisible();
});

test("typing Bali on the first page finds the island, and says the score is for all of Indonesia", async ({ page }) => {
  await page.goto("/#/");
  await page.getByLabel("Or type any place").fill("bali");
  const found = page.locator(".place-search li button");
  await expect(found.first()).toContainText("Bali");
  await expect(found.first()).toContainText("Island · Indonesia");
  await found.first().click();
  await expect(page.locator(".card-title")).toHaveText("Indonesia");
  await expect(page.locator(".place-note")).toContainText("Bali is an island in Indonesia. The score is for the whole country.");
  await page.getByRole("link", { name: "More about Bali" }).click();
  const card = page.locator(".place-card");
  await expect(card).toContainText("We have no separate score for Bali.");
  await expect(card).toContainText("(DPS)");
  await expect(card.locator(".tips li").first()).toContainText("Bali");
  await card.getByRole("button", { name: "Ubud", exact: true }).click();
  await expect(card).toContainText("Ubud is a town in Bali, Indonesia.");
  await card.getByRole("button", { name: /^Measure to here: Denpasar/ }).click();
  await expect(page.getByRole("combobox", { name: "To", exact: true })).toHaveValue(/\(DPS\)$/);
});

test("the country chosen on the map stays chosen on Places, and a place nobody lists is explained", async ({ page }) => {
  await page.goto("/#/?p=THA&c=JPN,IND");
  await page.getByRole("link", { name: "Places", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Country" })).toHaveValue("THA");
  await page.getByRole("combobox", { name: "Country" }).selectOption("VNM");
  await expect(page).toHaveURL(/c=JPN%2CIND/); // the countries waiting in Compare are kept
  const search = page.getByLabel("Search any place in Asia");
  await search.fill("Koh Samui");
  await page.locator(".place-search li button").first().click();
  await expect(page.locator(".place-card")).toContainText("Ko Samui is an island in Surat Thani, Thailand.");
  await search.fill("qwerty");
  await expect(page.getByText("Try the island or region it is in.")).toBeVisible();
  await page.goto("/#/country/JPN?p=THA");
  await page.getByRole("link", { name: "Places", exact: true }).last().click();
  await expect(page.getByRole("combobox", { name: "Country" })).toHaveValue("JPN");
});

test("a country page says at the top that the score is for the whole country, and what each topic leaves out", async ({ page }) => {
  await page.goto("/#/country/IDN");
  await expect(page.locator(".hero .scope")).toContainText("One score for the whole country.");
  await expect(page.locator(".bars li").last()).toContainText("Not roads, theft, internet speed or natural disasters.");
  await expect(page.getByText("Averages for the whole country, for the people who live there.")).toBeVisible();
  await page.getByRole("link", { name: "Find a city or island" }).click();
  await expect(page.getByRole("combobox", { name: "Country" })).toHaveValue("IDN");
});

test("the distance is shown with a warning, and typing Dubai never means Dublin", async ({ page }) => {
  await page.goto("/#/travel");
  const from = page.getByRole("combobox", { name: "From", exact: true });
  await from.pressSequentially("dubai");
  await expect(page).not.toHaveURL(/from=/);
  await from.fill("dxb");
  await from.press("Enter");
  await expect(from).toHaveValue(/^Dubai International Airport, United Arab Emirates/);
  await page.getByRole("combobox", { name: "To", exact: true }).fill("sin");
  await page.getByRole("combobox", { name: "To", exact: true }).press("Tab");
  await expect(page.getByText(/5,8\d\d km/)).toBeVisible();
  await expect(page.getByText("This does not mean a direct flight exists.")).toBeVisible();
  await from.fill("nowhere");
  await expect(page.getByText(/5,8\d\d km/)).toHaveCount(0); // never a distance for another airport than the one typed
});

test("every place lies inside the map of its country, also for the smallest ones", async ({ page }) => {
  for (const iso3 of ["SGP", "MDV", "BHR", "PSE", "IDN"]) {
    await page.goto(`/#/travel?c=${iso3}`);
    await expect(page.locator(".country-map g").first()).toBeAttached();
    const outside = await page.locator(".country-map").evaluate((map) => {
      const frame = map.getBoundingClientRect();
      return [...map.querySelectorAll("g")].filter((g) => {
        const r = g.getBoundingClientRect();
        return r.left < frame.left || r.right > frame.right || r.top < frame.top || r.bottom > frame.bottom;
      }).length;
    });
    expect(`${iso3} ${outside}`).toBe(`${iso3} 0`);
  }
});

test("all three names show on the globe of Find my three", async ({ page }) => {
  await page.goto("/#/find");
  await expect(page.locator(".names [data-on]")).toHaveCount(3, { timeout: 20_000 });
});

test("a country without a written analysis is explained from its figures", async ({ page }) => {
  await page.goto("/#/country/MNG");
  await expect(page.getByRole("heading", { name: "In short" })).toBeVisible();
  await expect(page.getByText("without anyone’s opinion")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Weaknesses" })).toBeVisible();
  await page.goto("/#/country/PRK");
  await expect(page.getByText("No score for economy")).toBeVisible();
  await expect(page.getByText("Too few figures for a score.")).toBeVisible();
});

test("the site ships its library licences and lets the browser refuse outside files", async ({ page, request }) => {
  const licences = await (await request.get("/licences/third-party.md")).text();
  for (const name of ["react", "three", "recharts", "zod"]) expect(licences).toContain(name);
  await page.goto("/#/method");
  await expect(page.locator("meta[http-equiv=Content-Security-Policy]")).toHaveAttribute("content", /default-src 'self'/);
  const refused = await page.evaluate(() => new Promise((done) => {
    document.addEventListener("securitypolicyviolation", (e) => done(e.effectiveDirective));
    fetch("https://example.org/").then(() => done("reached"), () => setTimeout(done, 2000, "failed for another reason"));
  }));
  expect(refused).toBe("connect-src");
});

test("the globe comes back after the flat map", async ({ page }) => {
  await page.goto("/#/");
  await ready(page);
  await page.getByRole("button", { name: "Flat map" }).click();
  await page.waitForTimeout(1000); // the old globe is cleaned up a moment later
  await page.getByRole("button", { name: "3D globe" }).click();
  await ready(page);
  await expect(canvasOf(page)).toBeVisible();
});

test("a broken money file never stops the scores, and an old price limit cannot trap the reader", async ({ page }) => {
  await page.route("**/data/money.json", (route) => route.fulfill({ json: { wrong: true } }));
  await page.goto("/#/find?max=30");
  await expect(page.getByRole("heading", { name: "Your three" })).toBeVisible();
});

test("the keyboard keeps its place after a country is turned down or closed", async ({ page }) => {
  await page.goto("/#/find");
  await page.getByRole("button", { name: /is not for me/ }).first().press("Enter");
  await expect(page.getByRole("heading", { name: "Your three" })).toBeFocused();
  await page.goto("/#/?p=JPN&map=flat");
  await page.getByRole("button", { name: "Close" }).press("Enter");
  await expect(page.getByLabel("Find a country")).toBeFocused();
});

test("each screen has its own title, and Explore fits a very narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/#/?map=flat");
  await expect(page).toHaveTitle("Explore · Asia Livability");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.goto("/#/country/JPN");
  await expect(page).toHaveTitle("Japan · Asia Livability");
});

test("the safety topic says when it holds no crime figure, and Forecast starts with an example", async ({ page }) => {
  await page.goto("/#/?by=safety_infra");
  await expect(page.locator(".deck").getByText(/countries have no recent crime figure/)).toBeVisible();
  await page.goto("/#/forecast");
  await expect(page.getByRole("heading", { name: /^Viet/ })).toBeVisible();
  await expect(page.getByText(/real errors are probably larger/)).toBeVisible();
  await page.goto("/#/method");
  await expect(page.getByRole("link", { name: /on GitHub/ })).toBeVisible();
});

test("play from the front page runs through the years from the first one", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Play/ }).click();
  for (const year of [2000, 2001, 2002, 2003]) await expect(page.getByRole("heading", { name: `Ranking, ${year}` })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
});

test("a keyboard reader who opens a country page lands on its heading", async ({ page }) => {
  await page.goto("/#/?p=JPN");
  await page.getByRole("link", { name: "Open country page" }).press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Japan" })).toBeFocused();
});

test("a choice still arrives when the browser refuses quick address changes, as Safari does", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const slider = page.getByRole("slider", { name: "Health" });
  await expect(slider).toHaveValue("30");
  await page.evaluate(() => {
    const allowed = history.replaceState.bind(history);
    history.replaceState = () => { throw new DOMException("Attempt to use history.replaceState() more than 100 times per 10 seconds", "SecurityError"); };
    setTimeout(() => { history.replaceState = allowed; }, 1500);
  });
  await slider.fill("80");
  await expect(slider).toHaveValue("80");
  await expect(page).toHaveURL(/w=/);
  expect(errors).toEqual([]);
});

test("a decimal comma is understood in the money converter", async ({ page }) => {
  await page.goto("/#/country/JPN");
  const amount = page.getByLabel("Amount");
  await amount.fill("12,5");
  await expect(page.getByText(/^12\.5\d* US dollars =/)).toBeVisible();
});

for (const path of ["/compare?c=JPN,IND,SGP", "/forecast?c=JPN"]) {
  test(`${path}: nothing lies over the exact numbers after scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 830 });
    await page.goto(`/#${path}`);
    const table = page.getByRole("region", { name: /table$/ }).last();
    await expect(page.locator(".small-globe canvas")).toBeVisible({ timeout: 20_000 });
    await table.evaluate((e) => e.scrollIntoView({ block: "center" }));
    const covered = () => table.locator("td").evaluateAll((cells) => cells.filter((c) => {
      const b = c.getBoundingClientRect();
      return !c.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
    }).length);
    expect(await covered()).toBe(0);
  });
}

const CULTURE = JSON.parse(readFileSync(`${REAL}culture.json`, "utf-8")) as { countries: Record<string, { advice_url: string; tips: { topic: string; text: string; source_url: string }[] }> };

test("the country page shows every culture tip with its source, and the official advice", async ({ page }) => {
  await page.goto("/#/country/JPN");
  const panel = page.locator(".panel", { has: page.getByRole("heading", { name: "Culture tips" }) });
  const { tips, advice_url } = CULTURE.countries.JPN;
  await expect(panel.locator(".tips li")).toHaveCount(tips.length);
  for (const [i, tip] of tips.entries()) {
    await expect(panel.locator(".tips li").nth(i)).toContainText(tip.text);
    await expect(panel.locator(".tips li a").nth(i)).toHaveAttribute("href", tip.source_url);
  }
  await expect(panel.getByRole("link", { name: "official travel advice" })).toHaveAttribute("href", advice_url);
});

test("the map card shows two tips, and Compare puts tipping side by side", async ({ page }) => {
  await page.goto("/#/?map=flat&p=THA");
  await expect(page.getByRole("heading", { name: "Good to know" })).toBeVisible();
  await expect(page.locator("h3:has-text('Good to know') + .tips li")).toHaveCount(2);
  await page.goto("/#/compare?c=JPN,OMN,TUR");
  const sides = page.locator(".panel", { has: page.getByRole("heading", { name: "Culture tips" }) }).locator(".tips-beside > div");
  const tipping = (iso3: string) => CULTURE.countries[iso3].tips.find((t) => t.topic === "Tipping")?.text ?? "We have no checked answer yet.";
  for (const [i, iso3] of ["JPN", "OMN", "TUR"].entries()) await expect(sides.nth(i).locator("li").first()).toContainText(tipping(iso3));
});

test("a broken culture file hides the tips and nothing else", async ({ page }) => {
  await page.route("**/data/culture.json", (route) => route.fulfill({ contentType: "application/json", body: '[{"wrong":1}]' }));
  await page.goto("/#/country/JPN");
  await expect(page.getByRole("heading", { name: "Short history" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Culture tips" })).toHaveCount(0);
});

test("flags stand beside the names on the map, on the card, and on the country page with its history", async ({ page }) => {
  const flag = (iso3: string) => `img.flag[src$="flags/${iso3}.svg"]`;
  const drawn = (selector: string) => expect.poll(() => page.locator(selector).first().evaluate((e) => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.goto("/#/?map=flat&p=SYR");
  for (const iso3 of ["SYR", "CHN", "IND"]) await drawn(`.names [data-iso="${iso3}"][data-on] ${flag(iso3)}`);
  await drawn(`.card-title ${flag("SYR")}`);
  await page.goto("/#/country/NPL");
  await drawn(`h1 ${flag("NPL")}`);
  await drawn(`.panel h2:has-text("Short history") ${flag("NPL")}`);
  await page.goto("/#/compare?c=JPN,OMN");
  await drawn(`.tips-beside ${flag("OMN")}`);
});

const CARE = JSON.parse(readFileSync(`${REAL}care.json`, "utf-8")) as { countries: Record<string, { advice_url: string; stay_out: { advice: string; where: string }[]; cautions: { topic: string; text: string; source_url: string }[] }> };

test("the country page shows where not to go and every warning with its source", async ({ page }) => {
  await page.goto("/#/country/IND");
  const panel = page.locator(".panel", { has: page.getByRole("heading", { name: "Take care" }) });
  const { stay_out, cautions, advice_url } = CARE.countries.IND;
  await expect(panel.locator(".care-level")).toHaveText("UK travel advice: do not go to some parts");
  await expect(panel.locator(".stay-out li")).toHaveText(stay_out.map((s) => s.where));
  await expect(panel.locator(".tips li")).toHaveCount(cautions.length);
  for (const [i, caution] of cautions.entries()) {
    await expect(panel.locator(".tips li").nth(i)).toContainText(caution.text);
    await expect(panel.locator(".tips li a").nth(i)).toHaveAttribute("href", caution.source_url);
  }
  await expect(panel.getByRole("link", { name: "official travel advice" })).toHaveAttribute("href", advice_url);
});

test("the official travel warning stands on the map card, in the finder and in Compare", async ({ page }) => {
  await page.goto("/#/?map=flat&p=YEM");
  await expect(page.locator(".card .care-level")).toHaveText("UK travel advice: do not go");
  await expect(page.locator("h3:has-text('Take care') ~ .tips").first().locator("li")).toHaveCount(2);
  await page.goto("/#/compare?c=JPN,SAU");
  await expect(page.locator(".care-level")).toHaveText(["UK travel advice: no warning against going", "UK travel advice: go only if you must, and not at all to some parts"]);
  await page.goto("/#/find");
  await expect(page.locator(".cards.three .care-level")).toHaveCount(3);
});

test("a warnings file that does not load never looks like a safe country", async ({ page }) => {
  await page.route("**/data/care.json", (route) => route.fulfill({ contentType: "application/json", body: '[{"wrong":1}]' }));
  await page.goto("/#/country/YEM");
  await expect(page.getByText("The warnings could not be loaded.")).toBeVisible();
  await expect(page.getByText("no warning against going")).toHaveCount(0);
});

test("the homepage does not show the number 2025, except as the year of the source", async ({ page }) => {
  await page.goto("/#/?map=flat");
  await expect(page.locator(".play output")).toHaveText("Newest");
  const text = await page.locator("main").innerText();
  expect(text.split("\n").filter((line) => line.includes("2025"))).toEqual([expect.stringMatching(/^Source: /)]);
});

const LIFE = JSON.parse(readFileSync(`${REAL}life.json`, "utf-8")) as { countries: Record<string, { topic: string; text: string; source_url: string }[]> };

test("the country page shows how people live, each fact with its source, and Compare puts sport side by side", async ({ page }) => {
  await page.goto("/#/country/IDN");
  const panel = page.locator(".panel", { has: page.getByRole("heading", { name: "How people live" }) });
  await expect(panel.locator(".tips li")).toHaveCount(LIFE.countries.IDN.length);
  for (const [i, fact] of LIFE.countries.IDN.entries()) {
    await expect(panel.locator(".tips li").nth(i)).toContainText(fact.text);
    await expect(panel.locator(".tips li a").nth(i)).toHaveAttribute("href", fact.source_url);
  }
  await page.goto("/#/compare?c=IDN,JPN");
  for (const iso3 of ["IDN", "JPN"]) await expect(page.getByText(LIFE.countries[iso3].find((f) => f.topic === "Fitness")!.text)).toBeVisible();
});

test("a broken file about life hides that panel and nothing else", async ({ page }) => {
  await page.route("**/data/life.json", (route) => route.fulfill({ contentType: "application/json", body: '[{"wrong":1}]' }));
  await page.goto("/#/country/JPN");
  await expect(page.getByRole("heading", { name: "Culture tips" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "How people live" })).toHaveCount(0);
});

test("an island shows its usual weather by month, and an island as wide as Java shows none", async ({ page }) => {
  await page.goto("/#/travel?p=IDN&at=island:Bali");
  await expect(page.getByRole("heading", { name: "Usual weather" })).toBeVisible();
  await expect(page.locator(".months li")).toHaveCount(12);
  await expect(page.getByText(/Wetter months: Dec to Mar/)).toBeVisible();
  await page.goto("/#/travel?p=IDN&at=island:Java");
  await expect(page.getByRole("heading", { name: "Java", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nearest airports" })).toBeVisible();
  await expect(page.locator(".months")).toHaveCount(0);
});

test("the questions before a move change with the reader, and ticks stay after a reload", async ({ page }) => {
  await page.goto("/#/country/THA");
  const panel = page.locator(".panel", { has: page.getByRole("heading", { name: "Before you decide" }) });
  await expect(panel.getByText(/Which school has a place/)).toHaveCount(0);
  await panel.getByRole("button", { name: "With children" }).click();
  await expect(panel.getByText(/Which school has a place/)).toBeVisible();
  await panel.getByRole("checkbox", { name: /Which permit lets me stay/ }).check();
  await expect(panel.getByRole("status")).toHaveText(/^1 of \d+ answered$/);
  await expect(panel.getByRole("link", { name: /^Entry rules for Thailand/ })).toHaveAttribute("href", "https://www.gov.uk/foreign-travel-advice/thailand/entry-requirements");
  await page.reload();
  await expect(panel.getByRole("checkbox", { name: /Which permit lets me stay/ })).toBeChecked();
});

test("a reader can add up their own month in local money and dollars", async ({ page }) => {
  await page.goto("/#/country/THA");
  await page.getByText("My own budget for one month").click();
  const budget = page.locator(".budget");
  await budget.getByLabel("Rent").fill("12000");
  await budget.getByLabel("Food").fill("8000");
  await expect(budget.getByRole("status")).toHaveText(/One month: 20,000 THB, about [\d,.]+ US dollars/);
  await budget.getByLabel("Food").fill("much");
  await expect(budget.getByRole("status")).toHaveText("Type a number, zero or more, for: Food.");
});

test("a place card always shows the official advice for the country, however the place is spelled", async ({ page }) => {
  for (const [iso3, at, words] of [["AFG", "city:Kabul", "The whole country"], ["IRQ", "city:Mosul", CARE.countries.IRQ.stay_out[0].where], ["PHL", "city:Davao", CARE.countries.PHL.stay_out[0].where]]) {
    await page.goto(`/#/travel?p=${iso3}&at=${at}`);
    const card = page.locator(".place-card");
    await expect(card.locator(".care-level")).toContainText(/do not go|only if you must/);
    await expect(card.locator(".stay-out")).toContainText(words);
    await expect(card.getByRole("link", { name: "Read the official travel advice" })).toHaveAttribute("href", CARE.countries[iso3].advice_url);
  }
});

test("a place card says so when the warnings do not load", async ({ page }) => {
  await page.route("**/data/care.json", (route) => route.fulfill({ status: 500 }));
  await page.goto("/#/travel?p=AFG&at=city:Kabul");
  await expect(page.locator(".place-card .care-level")).toContainText("not loaded, so read the official page");
  await expect(page.locator(".place-card").getByRole("link", { name: "Read the official travel advice" })).toBeVisible();
});

test("choosing a place moves the keyboard to its card", async ({ page }) => {
  await page.goto("/#/travel");
  await page.getByLabel("Search any place in Asia").fill("Bali, Indonesia");
  await page.locator(".place-search li button").first().press("Enter");
  await expect(page.getByRole("group", { name: "Bali", exact: true })).toBeFocused();
});

test("a pasted list is checked against the reader's limits, and the link keeps it", async ({ page }) => {
  await page.goto("/#/find/check");
  await page.getByRole("textbox").fill("1. **Da Lat, Vietnam** - cool hills\n2. Ubud\n3. Marawi\n4. Kabul\n5. Sur\n6. Thailand\n7. Hyderabad (Pakistan)");
  await page.getByRole("button", { name: "Check these places" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "5 places checked" })).toBeFocused();
  const card = (name: string) => page.locator(".fit", { has: page.getByRole("heading", { name, exact: true }) });
  await expect(card("Da Lat").locator(".verdict")).toHaveText("Within your limits");
  await expect(card("Ubud").locator(".verdict")).toHaveText("Outside your limits");
  await expect(card("Ubud")).toContainText("too warm");
  await expect(card("Kabul").locator(".verdict")).toHaveText("Official advice: do not go");
  await expect(card("Marawi City").locator(".verdict")).toContainText("The travel advice warns about this place");
  await expect(card("Marawi City").getByText("Western and central Mindanao")).toBeVisible();
  await expect(card("Hyderabad")).toContainText("Pakistan");
  await expect(page.getByText("“Marawi” as Marawi City")).toBeVisible();
  await expect(page.getByText("Thailand: this is a whole country")).toBeVisible();
  await expect(page.getByText("We do not know “Sur”")).toBeVisible();
  await page.locator(".ask button").first().click();
  await expect(page.locator(".fit")).toHaveCount(6);
  await expect(page.getByText("We do not know “Sur”")).toHaveCount(0);
  await page.getByLabel("Never warmer than").selectOption("30");
  await expect(card("Ubud").locator(".verdict")).toHaveText("Within your limits");
  await page.reload();
  await expect(card("Ubud").locator(".verdict")).toHaveText("Within your limits");
  await page.getByRole("button", { name: "Remove Ubud" }).click();
  await expect(page.locator(".fit")).toHaveCount(5);
  await card("Hyderabad").getByRole("button", { name: /Use Hyderabad, Telangana/ }).click();
  await expect(card("Hyderabad")).toContainText("Telangana");
  await expect(page.getByRole("heading", { level: 2, name: "5 places checked" })).toBeFocused();
});

test("weather that does not load, and old travel advice, are said out loud", async ({ page }) => {
  await page.route("**/data/climate/VNM.json", (route) => route.fulfill({ status: 500 }));
  await page.route("**/data/care.json", (route) => route.fulfill({ json: { ...CARE, checked: "2026-06-01" } }));
  await page.goto("/#/find/places");
  await expect(page.getByText("The weather of Viet Nam did not load")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Our last check of the travel advice is more than 30 days old")).toBeVisible();
});

test("cities that fit are found, put on the list and checked", async ({ page }) => {
  await page.goto("/#/find");
  await page.getByRole("link", { name: "Cities that fit" }).click();
  await expect(page.getByRole("heading", { name: "Bandung", exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".fit.stop")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Marawi City" })).toHaveCount(0);
  await expect(page.getByText(/more would fit, but we leave them out/)).toBeVisible();
  await page.getByRole("button", { name: "Add to my list: Bandung" }).click();
  await page.getByRole("link", { name: "My list (1)" }).click();
  await expect(page).toHaveTitle(/^Check my list/); // the old page stays for a moment
  await expect(page.locator(".fit .verdict")).toHaveText("Within your limits");
  await page.goto("/#/find/places?lo=22&hi=18");
  await expect(page.getByText("nothing can fit")).toBeVisible();
  await expect(page.getByText("Nothing fits. Widen one limit")).toBeVisible();
});

test("a place is never called good when the warnings do not load", async ({ page }) => {
  await page.route("**/data/care.json", (route) => route.fulfill({ status: 500 }));
  await page.goto("/#/find/check?l=IDN~city:Bandung");
  await expect(page.locator(".fit .verdict")).toHaveText("Within your limits, but read the travel advice first");
  await expect(page.locator(".fit")).toContainText("The travel advice did not load");
});

test("the calculator changes popular money into Asian money and back", async ({ page }) => {
  const money = JSON.parse(readFileSync(REAL + "money.json", "utf-8"));
  const [eur, thb] = [money.popular.find((c: { code: string }) => c.code === "EUR").rate, money.countries.find((c: { code: string }) => c.code === "THB").rate];
  const plain = async () => Number((await page.locator(".result b").innerText()).replace(/[^\d.]/g, ""));
  await page.goto("/#/money");
  await page.getByLabel("Amount").fill("250");
  await page.getByRole("combobox", { name: "From", exact: true }).selectOption("EUR");
  await page.getByRole("combobox", { name: "To", exact: true }).selectOption("THB");
  await expect(page.locator(".result")).toContainText("THB");
  expect(await plain()).toBeCloseTo((250 / eur) * thb, 1);
  await page.getByRole("button", { name: "Swap" }).click();
  await expect(page.locator(".result")).toContainText("EUR");
  expect(await plain()).toBeCloseTo((250 / thb) * eur, 1);
  await page.reload();
  await expect(page.getByLabel("Amount")).toHaveValue("250");
  await page.getByRole("combobox", { name: "To", exact: true }).selectOption("KPW");
  await expect(page.locator(".result")).toContainText("no reliable public rate for the North Korean won");
  await page.getByLabel("Amount").fill("abc");
  await expect(page.locator(".rules")).toHaveCount(0);
});

test("a country page opens the calculator with its own money", async ({ page }) => {
  await page.goto("/#/country/JPN");
  await page.getByRole("link", { name: "Change euros, pounds or another currency" }).click();
  await expect(page.getByRole("combobox", { name: "To", exact: true })).toHaveValue("JPY");
});

const FOOD = JSON.parse(readFileSync(`${REAL}food.json`, "utf-8")) as { countries: Record<string, { photo: { dish: string } | null; facts: { topic: string; text: string }[] }> };
test("food facts stand on the country page, the map card and Compare, with the signs of danger open", async ({ page }) => {
  await page.goto("/#/country/THA");
  const panel = page.locator(".food");
  for (const f of FOOD.countries.THA.facts) await expect(panel).toContainText(f.text);
  await expect(panel.getByRole("heading", { name: "Get help at once" })).toBeVisible();
  await expect(panel).toContainText("not medical advice");
  await panel.getByRole("img", { name: FOOD.countries.THA.photo!.dish }).scrollIntoViewIfNeeded();
  await expect.poll(() => panel.locator("img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(200);
  await page.goto("/#/compare?c=THA,JPN");
  for (const iso3 of ["THA", "JPN"]) await expect(page.getByText(FOOD.countries[iso3].facts.find((f) => f.topic === "Water")!.text)).toBeVisible();
});

test("the signs of danger still show when the food file does not load", async ({ page }) => {
  await page.route("**/data/food.json", (route) => route.fulfill({ status: 500 }));
  await page.goto("/#/country/THA");
  await expect(page.locator(".food")).toContainText("could not be loaded");
  await expect(page.locator(".food").getByRole("heading", { name: "Get help at once" })).toBeVisible();
});
