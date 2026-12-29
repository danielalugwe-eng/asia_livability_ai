import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FIXTURES = fileURLToPath(new URL("../../tests/fixtures/data/", import.meta.url));
const REAL = fileURLToPath(new URL("../public/data/", import.meta.url));
const SCREENS = ["/", "/?map=flat&p=IND", "/?p=SGP&by=health&y=2005", "/country/JPN", "/compare?c=JPN,IND", "/forecast?c=JPN", "/travel", "/changes", "/method"];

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
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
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
  await expect(page.getByRole("heading", { name: "Ranking, 2025" })).toBeVisible({ timeout: 15_000 });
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

test("the public files hold no draft words, and the page says they are under review", async ({ page, request }) => {
  const drafted = JSON.parse(readFileSync(REAL + "countries/JPN.json", "utf-8"));
  const served = await (await request.get("/data/countries/JPN.json")).text();
  expect(drafted.history.status).toBe("draft");
  expect(served).not.toContain(drafted.history.text.slice(0, 40));
  expect(served).not.toContain(drafted.analysis.summary.slice(0, 40));
  await page.goto("/#/country/JPN");
  await expect(page.getByText("Under review").first()).toBeVisible();
  const changes = await (await request.get("/data/changes.json")).json();
  const rate = drafted.facts.exchange_rate;
  expect(rate.status).toBe("draft");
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
