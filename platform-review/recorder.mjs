// Performs one step on the page, checks the result, and keeps the pictures that the video needs.
import { BAR, HEIGHT, WIDTH } from "./video.mjs";

const RATIO = WIDTH / (HEIGHT - BAR);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export async function createRecorder(page, { closest = 2.1 } = {}) {
  const size = { w: page.viewportSize().width, h: page.viewportSize().height };
  const cast = await page.context().newCDPSession(page);
  let frames = [];
  let path = [];
  cast.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ time: metadata.timestamp * 1000, data });
    cast.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cast.send("Page.startScreencast", { format: "jpeg", quality: 85, maxWidth: size.w, maxHeight: size.h });

  const still = async () => (await page.screenshot({ type: "jpeg", quality: 85 })).toString("base64");
  const boxOf = async (what) => {
    if (!what) return { x: 0, y: 0, width: size.w, height: size.h };
    const boxes = [];
    for (const part of [what].flat()) boxes.push(await part.boundingBox());
    const x = Math.min(...boxes.map((b) => b.x));
    const y = Math.min(...boxes.map((b) => b.y));
    return { x, y, width: Math.max(...boxes.map((b) => b.x + b.width)) - x, height: Math.max(...boxes.map((b) => b.y + b.height)) - y };
  };
  const centre = async (what) => {
    if (what) await [what].flat().at(-1).evaluate((e, tall) => {
      e.style.scrollMarginTop = "90px"; // the menu stays on top of the page
      e.scrollIntoView({ block: e.getBoundingClientRect().height > tall ? "start" : "center", behavior: "instant" });
    }, size.h * 0.8);
    await wait(200);
  };
  /** The part of the page to show: the box with some air around it, never closer than the limit, never outside the page. */
  const region = (b) => {
    const w = Math.max(size.w / closest, Math.min(Math.max(b.width * 1.15 + 40, (b.height * 1.15 + 40) * RATIO), Math.max(size.w, size.h * RATIO)));
    const h = w / RATIO;
    const inside = (middle, length, whole) => (length >= whole ? (whole - length) / 2 : Math.min(Math.max(0, middle - length / 2), whole - length));
    return { x: inside(b.x + b.width / 2, w, size.w), y: inside(b.y + b.height / 2, h, size.h), w, h };
  };

  const steps = [];
  let last = region({ x: 0, y: 0, width: size.w, height: size.h });
  let pointer = null;
  const mouse = {
    async click(target, position) {
      const b = await target.boundingBox();
      const [x, y] = [b.x + (position?.x ?? b.width / 2), b.y + (position?.y ?? b.height / 2)];
      path.push({ time: Date.now(), x, y });
      await page.mouse.click(x, y);
    },
    async drag(from, to) {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      for (let i = 0; i <= 14; i++) {
        const [x, y] = [from.x + ((to.x - from.x) * i) / 14, from.y + ((to.y - from.y) * i) / 14];
        path.push({ time: Date.now(), x, y });
        await page.mouse.move(x, y);
        await wait(45);
      }
      await page.mouse.up();
    },
    async point(target) {
      const b = await target.boundingBox();
      path.push({ time: Date.now(), x: b.x + b.width / 2, y: b.y + b.height / 2 });
    },
  };

  /**
   * target: what is used. do: the action. look: where the result shows. check: returns { expected, seen, ok }.
   * act and hold are seconds in the video; the real time is squeezed into them.
   */
  async function step({ caption, target, look, action, check, act = 0.6, hold = 1, near = 0.45, wide = false, evidence }) {
    await centre(target ?? look);
    const a = region(await boxOf(target ?? look));
    const before = await still();
    frames = [];
    path = [];
    const begin = Date.now();
    if (action) await action(mouse);
    const result = await check();
    if (action) await wait(250);
    const end = Date.now();
    const seen = frames.filter((f) => f.time >= begin && f.time <= end);
    if (look) await centre(look);
    await wait(150);
    const found = await boxOf(look);
    const b = region(found);
    const after = await still();
    if (evidence) await page.screenshot({ path: evidence, type: "jpeg", quality: 82, clip: { x: Math.max(0, b.x), y: Math.max(0, b.y), width: Math.min(b.w, size.w), height: Math.min(b.h, size.h) } });

    const part = (time) => Math.min(1, Math.max(0, (time - begin) / Math.max(1, end - begin)));
    const wanted = Math.ceil(act * 30);
    const chosen = new Set(Array.from({ length: wanted }, (_, i) => seen.findLastIndex((f) => part(f.time) <= i / wanted)).filter((i) => i >= 0));
    const points = path.map((p) => ({ at: part(p.time), x: p.x, y: p.y }));
    steps.push({
      size, before, after, caption, ok: result.ok, target: a, look: b, from: last, near, act: action ? act : 0.05, hold, wide, pointer,
      frames: [...chosen].map((i) => ({ at: part(seen[i].time), data: seen[i].data })), path: points,
    });
    last = b;
    pointer = points.at(-1) ?? pointer;
    return result;
  }

  return { step, steps, stop: () => cast.send("Page.stopScreencast") };
}
