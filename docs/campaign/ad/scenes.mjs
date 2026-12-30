// What happens in each shot. voice(n), start(n), end(n) are seconds of the film.
const GLOBE = { x: 430, y: 130, w: 400, h: 400 }; // where the front page shows it

export const SCENES = [
  {
    shots: [1, 2], path: "",
    async film(d, { shot, voice, end }) {
      const { page } = d, globe = GLOBE, intro = page.locator(".intro");
      d.still = true;
      await d.ready(".names [data-on]");
      await d.stopClock(); await d.skip(2500);
      await d.spin(-34, 240);
      shot(1);
      d.fromDark();
      d.cut(await d.view(globe, { w: 680, up: -40 }));
      d.to(await d.view(globe, { w: 1040, up: 10 }), 3.9);
      await d.at(end(1));
      shot(2);
      d.to(await d.view(intro, { w: 980, side: 300, top: 24 }), 1.3);
      await d.at(voice(2) + 0.4);
      await d.mark(intro, /47 countries and territories/);
      await d.at(voice(2) + 2.35);
      d.noMarks();
      const button = page.locator("a, button").filter({ hasText: /Check my list/ });
      d.to(await d.view(button, { w: 980, side: 300, up: -120 }), 1.3);
      await d.wait(0.4);
      await d.point(button, 1.1);
      d.tap();
    },
  },
  {
    shots: [3, 4], path: "#/find/check", noteFor: 4,
    async film(d, { shot, voice, end }) {
      const { page } = d, box = page.locator("textarea"), panel = page.locator(".panel.paste"), limits = page.locator(".panel", { hasText: "My limits" });
      await page.waitForFunction(() => !document.querySelector(".paste button.main").disabled);
      await d.stopClock();
      shot(3);
      d.cut(await d.view(panel, { w: 1240, up: -90 }));
      d.to(await d.view(panel, { w: 1130, up: 10 }), 2);
      await d.point(box, 0.6, { x: 0.25, y: 0.3 });
      await d.click();
      await d.type("Da Lat, Vietnam\nChiang Mai\nBandung", 1.5);
      await d.at(voice(3) + 2);
      await d.mark(panel, /Up to 10/);
      await d.point(page.getByRole("button", { name: /Check these places/ }), 0.8);
      await d.click();
      await d.wait(0.1);
      await d.ready(".cards > *", /your limits/);
      await d.at(end(3));
      shot(4);
      d.noMarks(); d.noPointer();
      const card = (name) => page.locator(".cards > *", { hasText: name });
      d.note = "Weather: NASA POWER, 2001–2025, estimated  ·  Airports: OurAirports  ·  Travel advice: GOV.UK, checked " + (await page.locator(".source", { hasText: "GOV.UK" }).innerText()).match(/checked (\S+)/)[1];
      d.to(await d.view(limits, { w: 1180, up: 60 }), 0.9);
      await d.at(voice(4) + 0.95);
      d.to(await d.view([card("Da Lat"), card("Chiang Mai")], { w: 1200, up: 40 }), 1);
      await d.at(voice(4) + 2.1);
      await d.mark(card("Chiang Mai"), /too warm in \d+ of 12 months/);
      d.to(await d.view(card("Chiang Mai"), { w: 980 }), 1.5);
    },
  },
  {
    shots: [5], path: "#/find",
    async film(d, { shot, voice }) {
      const { page } = d, cards = page.locator(".cards.three > article"), slider = page.getByRole("slider", { name: /Environment/ });
      await d.ready(".names [data-on]"); await d.ready(".care-level");
      await d.stopClock(); await d.skip(2500);
      shot(5);
      d.cut(await d.view(page.locator(".notice").first(), { w: 1200, top: 20 }));
      await d.point(slider, 0.55, { x: Number(await slider.inputValue()) / Number(await slider.getAttribute("max")) });
      await d.slide(slider, 1, 0.75);
      await d.at(voice(5) + 1.15);
      d.noPointer();
      const all = await d.boxOf([cards.nth(0), cards.nth(1), cards.nth(2)]);
      d.to(await d.view(all, { w: 1280, top: 8 }), 1.1);
      const reason = (n, w) => cards.nth(n).locator(".reasons h3", { hasText: w });
      await d.at(voice(5) + 2.95);
      for (const n of [0, 1, 2]) await d.mark(reason(n, "For"), /For/);
      d.to(await d.view(all, { w: 1262, top: 2 }), 1.4);
      await d.at(voice(5) + 3.4);
      for (const n of [0, 1, 2]) await d.mark(reason(n, "Against"), /Against/);
    },
  },
  {
    shots: [6], path: "#/country/JPN",
    async film(d, { shot, voice }) {
      const { page } = d, photo = page.locator("main img[src*='photos']").first(), tips = page.locator(".panel", { hasText: /^\s*Culture tips/ }).first();
      await d.ready("main", /People do not tip/);
      await page.waitForFunction(() => { const i = document.querySelector("main img[src*='photos']"); return i?.complete && i.naturalWidth > 0; });
      await d.stopClock(); await d.skip(2500);
      shot(6);
      d.cut(await d.view(photo, { w: 1240 }));
      d.to(await d.view(photo, { w: 1170, up: 10 }), 2);
      await d.at(voice(6) + 1.6);
      d.cut(await d.view(tips, { w: 1240 }));
      d.to(await d.view(tips, { w: 1160 }), 2.6);
      await d.wait(0.6);
      await d.mark(tips, /People do not tip\./);
    },
  },
  {
    shots: [7, 8], path: "#/travel",
    async film(d, { shot, voice, end }) {
      const { page } = d, search = page.getByLabel("Search any place in Asia");
      await d.stopClock();
      shot(7);
      d.cut(await d.view(search, { w: 1240, up: -30 }));
      d.to(await d.view(search, { w: 1040, up: 90, side: -60 }), 2.2);
      await d.point(search, 0.7, { x: 0.3 });
      await d.click();
      await d.type("Bali", 0.7);
      await d.ready("main", /Island · Indonesia/);
      await d.wait(0.35);
      await d.point(page.locator("main li button, main li").filter({ hasText: "Island · Indonesia" }), 0.6, { x: 0.3 });
      await d.wait(0.1);
      await d.click();
      await d.ready(".place-card", /Usual weather[\s\S]*Nearest airports/);
      await d.ready(".place-card .care-level");
      await d.at(end(7));
      shot(8);
      d.noPointer();
      const card = page.locator(".place-card"), h = (t) => card.locator("h3", { hasText: t }), source = card.locator(".source").first();
      const weather = [h("Usual weather"), source], both = [h("Usual weather"), card.locator(".near")];
      d.cut(await d.view(weather, { w: 1200 }));
      d.to(await d.view(weather, { w: 1160, up: 30 }), 1.4);
      await d.at(voice(8) + 0.5);
      await d.mark(source, /Estimated/);
      await d.at(voice(8) + 1.45);
      d.to(await d.view(both, { w: 1160, up: 20 }), 0.8);
      await d.wait(0.5);
      await d.mark(h("Nearest airports"), /Nearest airports/);
      await d.at(voice(8) + 2.75);
      d.noMarks();
      d.to(await d.view([h("Travel advice for"), card.locator(".care-level")], { w: 1160 }), 0.9);
      await d.wait(0.7);
      await d.mark(card.locator(".care-level span"));
    },
  },
  {
    shots: [9], path: "#/travel",
    async film(d, { shot, voice }) {
      const { page } = d, panel = page.locator(".panel", { hasText: "How far is it?" }).first();
      const from = page.getByLabel("From", { exact: true }), to = page.getByLabel("To", { exact: true });
      await d.ready(".panel h2", /How far is it/);
      await d.stopClock();
      shot(9);
      d.cut(await d.view(panel, { w: 1240 }));
      d.to(await d.view(panel, { w: 1160, up: 20 }), 2.4);
      for (const [box, code] of [[from, "LHR"], [to, "BKK"]]) {
        await d.point(box, 0.45, { x: 0.3 });
        await d.click();
        await page.keyboard.press("Control+A");
        await d.type(code, 0.4);
        await page.keyboard.press("Enter");
        await d.wait(0.2);
      }
      await d.ready(".far", /km/);
      d.noPointer();
      d.shown = (await panel.locator("[role=status]").innerText()).replace(/\s+/g, " ").slice(0, 110);
      d.to(await d.view(panel, { w: 1130, up: 40 }), 0.9);
      await d.at(voice(9) + 3);
      await d.mark(page.locator(".far"), /[\d,]+ km/);
      await d.at(voice(9) + 3.7);
      await d.mark(panel, /\S+ to \S+ hours/);
    },
  },
  {
    shots: [10, 11], path: "#/money",
    async film(d, { shot, voice, end }) {
      const { page } = d, panel = page.locator(".panel", { hasText: "How much is it?" }).first(), amount = page.getByLabel("Amount").first();
      await d.stopClock();
      shot(10);
      d.cut(await d.view(panel, { w: 1260, top: 170 }));
      d.to(await d.view(panel, { w: 1180 }), 2.2);
      await d.at(end(10) - 0.75);
      await d.point(amount, 0.65, { x: 0.35 });
      await d.at(end(10));
      shot(11);
      await d.click();
      await page.keyboard.press("Control+A"); await page.keyboard.press("Delete");
      await d.wait(0.15);
      await d.type("50", 0.55);
      d.to(await d.view(panel, { w: 1150 }), 3);
      const text = await panel.innerText();
      d.shown = text.match(/50 USD =\s+[\d,]+ IDR/)[0].replace(/\s+/g, " ") + ", " + text.match(/rates of \S+/)[0];
      await d.at(voice(11) + 1.5);
      await d.mark(panel, /[\d,]+ IDR/);
      await d.at(voice(11) + 2.75);
      d.noMarks();
      await d.mark(panel, /rates of \d{4}-\d\d-\d\d/);
    },
  },
  {
    shots: [12, 13], path: "#/country/THA",
    async film(d, { shot, voice, end }) {
      const { page } = d, money = page.locator(".panel", { hasText: "Money and cost of living" }).first(), tiles = money.locator(".tiles > div"), food = page.locator(".food"), dish = food.locator(".dish");
      await d.ready(".food .dish img");
      await dish.locator("img").evaluate(async (i) => { i.loading = "eager"; await i.decode(); });
      await d.stopClock(); await d.skip(2500);
      const tile = (words) => tiles.filter({ hasText: words });
      shot(12);
      d.cut(await d.view(money, { w: 1240, top: 20 }));
      d.to(await d.view(money, { w: 1180, top: 10 }), 2);
      d.shown = (await tile("costs here").innerText()).replace(/\s+/g, " ");
      await d.at(voice(12) + 1.75);
      await d.mark(tile("costs here"));
      await d.at(voice(12) + 3.6);
      await d.mark(tile("Cheapest healthy food"));
      await d.at(end(12));
      shot(13);
      d.cut(await d.view(dish, { w: 1240, top: 60 }));
      d.to(await d.view(dish, { w: 1160, top: 40 }), 2);
      await d.at(voice(13) + 2.9);
      const water = food.locator(".tips > li", { hasText: /^Water/ }).first();
      d.to(await d.view(water, { w: 1160 }), 0.9);
      await d.wait(0.7);
      await d.mark(water);
    },
  },
  {
    shots: [14], path: "#/country/VNM",
    async film(d, { shot, voice }) {
      const { page } = d, source = page.locator("main .source").first();
      await d.ready(".names [data-on]");
      await d.stopClock();
      shot(14);
      d.cut({ x: 0, y: 0, w: 1280 });
      d.to({ x: 30, y: 40, w: 1180 }, 2.2);
      await d.at(voice(14) + 2);
      d.to(await d.view([page.locator("h1"), source], { w: 960, up: 30 }), 1.4);
      await d.at(voice(14) + 3.2);
      await d.mark(source, /20\d\d/);
    },
  },
  {
    shots: [15], path: "",
    async film(d, { shot }) {
      const globe = GLOBE;
      d.still = true;
      await d.ready(".names [data-on]");
      await d.stopClock(); await d.skip(2500);
      await d.spin(-30, 60);
      shot(15);
      d.cut(await d.view(globe, { w: 1040, up: 10 }));
      d.to(await d.view(globe, { w: 700, up: -20 }), 4.2);
    },
  },
];
