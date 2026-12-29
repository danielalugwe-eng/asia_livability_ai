import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FIXTURES = fileURLToPath(new URL("../../tests/fixtures/data/", import.meta.url));
const REAL = fileURLToPath(new URL("../public/data/", import.meta.url));
const SCREENS = ["/", "/?map=3d", "/country/JPN", "/compare?c=JPN,IND", "/forecast?c=JPN", "/travel", "/changes", "/method"];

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
      await expect(page.getByText("Loading")).toHaveCount(0);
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

test("the 3D map opens, shows the same score as the list, and follows the weights", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/#/");
  const canvas = page.locator(".stage canvas");
  await expect(canvas).toHaveCount(0); // nothing heavy loads before it is asked for
  await page.getByRole("button", { name: "3D map" }).click();
  await expect(canvas).toBeVisible();
  await expect(page).toHaveURL(/map=3d/);
  await page.getByLabel("Find a country").selectOption({ label: "Singapore" });
  const card = page.locator(".card");
  const cells = page.getByRole("row", { name: /Singapore/ }).getByRole("cell");
  const agrees = async () => {
    const [rank, , score] = await cells.allInnerTexts(); // read together, so a redraw cannot mix two states
    await expect(card).toContainText(`${score} out of 100, rank ${rank}`);
    return score;
  };
  const before = await agrees();
  await page.getByRole("slider", { name: /Environment/ }).fill("100");
  await expect(cells.nth(2)).not.toHaveText(before);
  await agrees();
  await page.getByRole("button", { name: "Flat map" }).click();
  await expect(canvas).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a country can be picked on the 3D map itself, and the buttons move the view", async ({ page }) => {
  await page.goto("/#/?map=3d");
  const canvas = page.locator(".stage canvas");
  const reset = page.getByRole("button", { name: "Reset view" });
  await expect(reset).toBeEnabled();
  await page.waitForTimeout(1500); // the blocks rise into place
  const look = async () => (await canvas.screenshot()).toString("base64");
  const start = await look();
  for (const name of ["Zoom in", "Turn left"]) {
    const before = await look();
    await page.getByRole("button", { name }).click();
    await expect.poll(look).not.toBe(before);
  }
  await reset.click();
  await expect.poll(look).toBe(start);
  const box = (await canvas.boundingBox())!;
  await canvas.click({ position: { x: box.width * 0.5, y: box.height * 0.45 } });
  await page.mouse.move(0, 0);
  await expect(page.locator(".card")).toContainText(/out of 100, rank \d+/);
  await page.getByRole("link", { name: "Open country page" }).click();
  await expect(page).toHaveURL(/country\/[A-Z]{3}/);
});

test("a device without 3D graphics gets the flat map and a reason", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = (() => null) as never;
  });
  await page.goto("/#/?map=3d");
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
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, contextOptions: { reducedMotion: "reduce" } });
  test("a finger tap on the 3D map picks a country, and the whole map fits", async ({ page }) => {
    await page.goto("/#/?map=3d");
    await expect(page.getByRole("button", { name: "Reset view" })).toBeEnabled();
    const canvas = page.locator(".stage canvas");
    await canvas.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const box = (await canvas.boundingBox())!;
    await page.touchscreen.tap(box.x + box.width * 0.5, box.y + box.height * 0.45);
    await expect(page.locator(".card")).toContainText(/out of 100, rank \d+/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
