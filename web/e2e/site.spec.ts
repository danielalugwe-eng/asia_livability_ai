import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FIXTURES = fileURLToPath(new URL("../../tests/fixtures/data/", import.meta.url));
const REAL = fileURLToPath(new URL("../public/data/", import.meta.url));
const SCREENS = ["/", "/country/JPN", "/compare?c=JPN,IND", "/forecast?c=JPN", "/travel", "/changes", "/method"];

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
