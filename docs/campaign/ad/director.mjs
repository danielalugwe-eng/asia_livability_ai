// Films one page of the site picture by picture. The page's clock stands still between two pictures, so every movement is smooth.
import { PICTURE, WIDTH } from "./studio.mjs";
import { FPS } from "./timing.mjs";

const SIZE = { w: 1280, h: 720 };
const MENU = 62; // the menu of the site stays on top of the page
const RATIO = WIDTH / PICTURE;
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a, b, t) => a + (b - a) * t;

/** emit(frame) receives each picture. every: film only each n-th picture (for a quick look). */
export async function openPage(browser, address, { emit, every }) {
  const context = await browser.newContext({ viewport: { width: SIZE.w, height: SIZE.h }, deviceScaleFactor: 2, locale: "en-US" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install();
  await page.goto(address, { timeout: 120_000 });
  await page.locator("h1").waitFor({ timeout: 60_000 });

  const d = { page, errors, time: 0, until: Infinity, still: false }; // still: the front page keeps its globe in place, so it is not scrolled
  let camera = { x: 0, y: 0, w: SIZE.w }, moves = {}, pointer = null, press = 9, marks = [], cut = true, count = 0, scroll = 0, spin = null, dark = false, darkFrom = 0;

  const boxOf = async (what, words) => {
    const boxes = [];
    for (const one of [what].flat()) {
      boxes.push(await one.first().evaluate((e, source) => {
        let r = e.getBoundingClientRect();
        if (source) { // only these words, not the whole block
          const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), parts = [];
          for (let n, at = 0; (n = walk.nextNode()); at += n.data.length) parts.push({ n, at });
          const m = new RegExp(source).exec(parts.map((p) => p.n.data).join(""));
          if (!m) throw new Error("Words not found on the page: " + source);
          const place = (i) => { const p = parts.findLast((q) => q.at <= i); return [p.n, i - p.at]; };
          const found = document.createRange(), [last, end] = place(m.index + m[0].length - 1);
          found.setStart(...place(m.index)); found.setEnd(last, end + 1);
          r = found.getBoundingClientRect();
        }
        return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height };
      }, words?.source));
    }
    const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
    return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
  };
  /** The camera for something on the page: w is how much of the page's width is seen. */
  const view = async (what, { w = 1180, up = 0, side = 0, top } = {}) => {
    const b = what.w !== undefined ? what : await boxOf(what), h = w / RATIO;
    return { x: Math.min(SIZE.w - w, Math.max(0, b.x + b.w / 2 - w / 2 + side)), y: Math.min(d.still ? SIZE.h - h : Infinity, Math.max(0, top !== undefined ? b.y - top : b.y + b.h / 2 - h / 2 + up)), w };
  };

  async function frame() {
    if (d.time >= d.until - 0.5 / FPS) return false;
    for (const name of ["camera", "pointer"]) {
      const m = moves[name]; if (!m) continue;
      const k = ease(Math.min(1, (d.time - m.at) / m.seconds)), v = Object.fromEntries(Object.keys(m.to).map((n) => [n, mix(m.from[n], m.to[n], k)]));
      if (name === "camera") camera = v; else pointer = v;
      if (k >= 1) delete moves[name];
    }
    await page.clock.runFor(count % 3 === 1 ? 34 : 33);
    // The page follows the camera, just under its menu.
    scroll = await page.evaluate(([y, ms, turn]) => {
      scrollTo({ top: y, behavior: "instant" });
      if (turn) dispatchEvent(new PointerEvent("pointermove", { clientX: turn.x, clientY: turn.y, pointerId: 1 }));
      for (const a of document.getAnimations()) {
        a.pause();
        const next = Number(a.currentTime ?? 0) + ms;
        if (next >= Number(a.effect?.getComputedTiming().endTime)) a.finish(); else a.currentTime = next;
      }
      return scrollY;
    }, [d.still ? 0 : Math.round(Math.max(0, camera.y - MENU) * 2) / 2, 1000 / FPS, spin && { x: (spin.x += spin.speed / FPS), y: spin.y }]);
    const image = count % every === 0 || cut ? (await page.screenshot({ type: "jpeg", quality: 90 })).toString("base64") : null;
    const seen = (p) => ({ ...p, y: p.y - scroll });
    await emit({
      time: d.time, image, cut, size: SIZE, camera: seen(camera),
      pointer: pointer && { ...seen(pointer), press: Math.min(1, press / 0.35) },
      marks: marks.map((m) => ({ ...seen(m), show: Math.min(1, (d.time - m.at) / 0.4) })), dark: dark ? Math.max(0, 1 - (d.time - darkFrom) / 0.5) : 0,
    });
    cut = false; press += 1 / FPS; count++;
    d.time += 1 / FPS;
    return true;
  }

  return Object.assign(d, {
    boxOf, view,
    /** Real waiting, not filmed: the page may load its files. */
    async ready(check, words) {
      const stop = Date.now() + 30_000;
      while (!(await page.evaluate(([c, w]) => [...document.querySelectorAll(c)].some((e) => !w || new RegExp(w).test(e.textContent)), [check, words?.source]))) {
        if (Date.now() > stop) throw new Error(`Did not appear: ${check} ${words ?? ""}`);
        await page.clock.runFor(33); await new Promise((r) => setTimeout(r, 60));
      }
    },
    async stopClock() {
      await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 400));
      await page.evaluate(() => { for (const a of document.getAnimations()) a.finish(); });
    },
    skip: (ms) => page.clock.runFor(ms),
    cut(to) { camera = { ...to }; delete moves.camera; marks = []; cut = true; },
    fromDark() { dark = true; darkFrom = d.time; },
    to(goal, seconds) { moves.camera = { from: { ...camera }, at: d.time, seconds, to: goal }; },
    async at(time) { while (d.time < time - 0.5 / FPS && (await frame())); },
    async wait(seconds) { await d.at(d.time + seconds); },
    async point(what, seconds, { x = 0.5, y = 0.5 } = {}) {
      const b = await boxOf(what), to = { x: b.x + b.w * x, y: b.y + b.h * y };
      pointer ??= { x: to.x + 190, y: to.y + 130 };
      moves.pointer = { from: { ...pointer }, at: d.time, seconds, to };
      await d.wait(seconds);
      pointer = to; delete moves.pointer;
    },
    async click() {
      press = 0;
      await page.mouse.move(pointer.x, pointer.y - scroll); await page.mouse.down(); await page.mouse.up();
    },
    /** Shows a press, when the next shot is the page that it opens. */
    tap() { press = 0; },
    /** Moves a slider with the hand on the screen. */
    async slide(slider, share, seconds) {
      const b = await boxOf(slider), end = b.x + 11 + (b.w - 22) * share, frames = Math.round(seconds * FPS), begin = pointer.x;
      await page.mouse.move(pointer.x, pointer.y - scroll); await page.mouse.down(); press = 0;
      for (let i = 1; i <= frames; i++) {
        pointer = { x: mix(begin, end, ease(i / frames)), y: pointer.y };
        await page.mouse.move(pointer.x, pointer.y - scroll); await frame();
      }
      await page.mouse.up();
    },
    noPointer() { pointer = null; },
    async type(text, seconds) {
      const each = (seconds * FPS) / text.length; let due = 0;
      for (const letter of text) { await (letter === "\n" ? page.keyboard.press("Enter") : page.keyboard.type(letter)); due += each; while (due >= 1) { await frame(); due--; } }
    },
    async mark(what, words) { marks.push({ ...(await boxOf(what, words)), at: d.time }); },
    noMarks() { marks = []; },
    /** Turns the globe as a hand would, at a steady speed in points for each second. */
    async spin(speed, before) {
      const b = await page.locator("canvas").first().boundingBox();
      spin = { x: b.x + b.width / 2, y: b.y + b.height / 2, speed };
      const send = (type) => page.evaluate(([t, x, y]) => (t === "pointerdown" ? document.querySelector("canvas") : window).dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 1 })), [type, spin.x, spin.y]);
      await send("pointerdown"); spin.x += before; await send("pointermove");
      await page.clock.runFor(1500);
    },
    close: () => context.close(),
  });
}
