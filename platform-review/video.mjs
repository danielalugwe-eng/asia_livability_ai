// Turns recorded steps into a short MP4 that zooms to the action. The browser draws and encodes; nothing to install.
export const WIDTH = 1280;
export const HEIGHT = 720;
export const BAR = 56; // the caption under the picture
const FPS = 30;

/** Runs inside the browser. */
function studio({ W, H, B, FPS }) {
  const canvas = new OffscreenCanvas(W, H);
  const g = canvas.getContext("2d");
  const view = { w: W, h: H - B };
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const mix = (a, b, t) => a + (b - a) * t;
  const between = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
  const picture = async (base64) => createImageBitmap(await (await fetch("data:image/jpeg;base64," + base64)).blob());
  let encoder, chunks, config, count, shown = null; // shown: the last picture of the step before

  const push = () => {
    const frame = new VideoFrame(canvas, { timestamp: Math.round((count * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    encoder.encode(frame, { keyFrame: count % (FPS * 2) === 0 });
    frame.close();
    count++;
    return encoder.encodeQueueSize > 20 ? new Promise((done) => setTimeout(done, 30)) : null;
  };
  const text = (words, x, y, size, colour, weight = 600, align = "left") => {
    g.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
    g.fillStyle = colour;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillText(words, x, y);
  };

  return {
    start() {
      chunks = [];
      shown = null;
      count = 0;
      encoder = new VideoEncoder({
        output: (chunk, meta) => {
          if (meta?.decoderConfig?.description) config = new Uint8Array(meta.decoderConfig.description.slice ? meta.decoderConfig.description.slice(0) : meta.decoderConfig.description);
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          chunks.push({ data, key: chunk.type === "key", at: chunk.timestamp });
        },
        error: (e) => { throw e; },
      });
      encoder.configure({ codec: "avc1.640028", width: W, height: H, bitrate: 1_100_000, framerate: FPS, bitrateMode: "variable", latencyMode: "realtime", hardwareAcceleration: "prefer-software", avc: { format: "avc" } });
    },

    async card(lines, seconds) {
      for (let i = 0; i < seconds * FPS; i++) {
        g.fillStyle = "#07161d";
        g.fillRect(0, 0, W, H);
        lines.forEach(([words, size, colour], k) => text(words, W / 2, H / 2 + (k - (lines.length - 1) / 2) * 64, size, colour, k ? 400 : 700, "center"));
        await push();
      }
    },

    /** One step: move to the control, use it, then show the result. */
    async step(s) {
      const page = { x: 0, y: 0, w: s.size.w, h: s.size.h };
      const [before, after] = [await picture(s.before), await picture(s.after)];
      const moving = [];
      for (const f of s.frames) moving.push({ at: f.at, image: await picture(f.data) });
      const from = s.from ?? page;
      const total = { near: s.near, act: s.act, hold: s.hold };
      const frames = Math.round((total.near + total.act + total.hold) * FPS);
      for (let i = 0; i < frames; i++) {
        const t = i / FPS;
        let image = before, camera, pointer = null, done = false;
        if (t < total.near) {
          const k = ease(Math.min(1, t / total.near));
          camera = between(from, s.target, k);
          if (s.path.length) pointer = { x: mix(s.pointer?.x ?? s.path[0].x + 60, s.path[0].x, k), y: mix(s.pointer?.y ?? s.path[0].y + 60, s.path[0].y, k) };
        } else if (t < total.near + total.act) {
          const k = (t - total.near) / total.act;
          image = moving.findLast((f) => f.at <= k)?.image ?? before;
          camera = s.wide ? between(s.target, s.look, ease(Math.min(1, k * 4))) : s.target;
          if (s.path.length) {
            const next = s.path.findIndex((p) => p.at > k);
            const [a, b] = next < 0 ? [s.path.at(-1), s.path.at(-1)] : [s.path[Math.max(0, next - 1)], s.path[next]];
            const part = b.at > a.at ? Math.min(1, (k - a.at) / (b.at - a.at)) : 1;
            pointer = { x: mix(a.x, b.x, part), y: mix(a.y, b.y, part), press: k < 0.45 };
          }
        } else {
          const k = (t - total.near - total.act) / Math.min(0.4, total.hold);
          image = after;
          camera = between(s.wide ? s.look : s.target, s.look, ease(Math.min(1, k)));
          done = k > 0.6;
        }

        g.fillStyle = "#07161d";
        g.fillRect(0, 0, W, H);
        const zoom = view.w / camera.w;
        g.save();
        g.beginPath();
        g.rect(0, 0, view.w, view.h);
        g.clip();
        g.imageSmoothingQuality = "high";
        g.drawImage(image, -camera.x * zoom, -camera.y * zoom, page.w * zoom, page.h * zoom);
        if (shown && t < 0.2) { // the page may have scrolled between two steps
          g.globalAlpha = 1 - t / 0.2;
          g.drawImage(shown, -camera.x * zoom, -camera.y * zoom, page.w * zoom, page.h * zoom);
          g.globalAlpha = 1;
        }
        if (pointer) {
          const [x, y] = [(pointer.x - camera.x) * zoom, (pointer.y - camera.y) * zoom];
          g.beginPath();
          g.arc(x, y, pointer.press ? 24 : 15, 0, 7);
          g.fillStyle = pointer.press ? "rgba(255,150,100,.45)" : "rgba(255,150,100,.3)";
          g.fill();
          g.lineWidth = 3;
          g.strokeStyle = "#fff";
          g.stroke();
        }
        g.restore();

        g.fillStyle = "#0b2430";
        g.fillRect(0, H - B, W, B);
        g.fillStyle = "#ff9664";
        g.fillRect(0, H - B, W * s.progress(t / (frames / FPS)), 3);
        g.font = '700 20px "Segoe UI", system-ui, sans-serif';
        const wide = g.measureText(s.section).width;
        text(s.section, 24, H - B / 2 + 1, 20, "#ff9664", 700);
        text(s.caption, 24 + wide + 20, H - B / 2 + 1, 20, "#f2f5f3", 400);
        if (done) text(s.ok ? "✓ Passed" : "✗ Failed", W - 24, H - B / 2 + 1, 20, s.ok ? "#7fe0a3" : "#ff8f8f", 700, "right");
        await push();
      }
      for (const b of [shown, before, ...moving.map((m) => m.image)]) b?.close();
      shown = after;
    },

    async finish() {
      await encoder.flush();
      encoder.close();
      const encode = (bytes) => { let out = ""; for (let i = 0; i < bytes.length; i += 32768) out += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(out); };
      return { config: encode(config), chunks: chunks.map((c) => ({ key: c.key, at: c.at, data: encode(c.data) })) };
    },
  };
}

export async function openStudio(browser) {
  const page = await browser.newPage();
  // Video encoding needs a secure address. This one is answered here and never reaches the internet.
  await page.route("https://studio.invalid/", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>studio</title>" }));
  await page.goto("https://studio.invalid/");
  await page.evaluate(`window.studio = (${studio})(${JSON.stringify({ W: WIDTH, H: HEIGHT, B: BAR, FPS })})`);
  return {
    start: () => page.evaluate(() => window.studio.start()),
    card: (lines, seconds) => page.evaluate(([l, s]) => window.studio.card(l, s), [lines, seconds]),
    step: (step, [from, to]) => page.evaluate(([s, a, b]) => window.studio.step({ ...s, progress: (t) => a + (b - a) * t }), [step, from, to]),
    async finish() {
      const { config, chunks } = await page.evaluate(() => window.studio.finish());
      if (chunks.some((c, i) => i && c.at <= chunks[i - 1].at)) throw new Error("Video frames came out of order");
      return { config: Buffer.from(config, "base64"), samples: chunks.map((c) => ({ key: c.key, data: Buffer.from(c.data, "base64") })) };
    },
    close: () => page.close(),
  };
}

/** Writes H.264 samples into an MP4 file. Clips with the same settings can be joined: pass all their samples. */
export function mp4({ config, samples }) {
  const u32 = (...n) => { const b = Buffer.alloc(4 * n.length); n.forEach((v, i) => b.writeUInt32BE(v, i * 4)); return b; };
  const u16 = (...n) => { const b = Buffer.alloc(2 * n.length); n.forEach((v, i) => b.writeUInt16BE(v, i * 2)); return b; };
  const box = (type, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(body.length + 8), Buffer.from(type, "latin1"), body]); };
  const unit = [u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000)];
  const time = samples.length; // one tick for each frame
  const keys = samples.flatMap((s, i) => (s.key ? [i + 1] : []));
  const avc1 = box("avc1", Buffer.alloc(6), u16(1), Buffer.alloc(16), u16(WIDTH, HEIGHT), u32(0x480000, 0x480000, 0), u16(1), Buffer.alloc(32), u16(24, 0xffff), box("avcC", config));
  const moov = (start) => box("moov",
    box("mvhd", u32(0, 0, 0, FPS, time, 0x10000), u16(0x100, 0), u32(0, 0), ...unit, Buffer.alloc(24), u32(2)),
    box("trak",
      box("tkhd", u32(3, 0, 0, 1, 0, time, 0, 0), u16(0, 0, 0, 0), ...unit, u32(WIDTH * 65536, HEIGHT * 65536)),
      box("mdia",
        box("mdhd", u32(0, 0, 0, FPS, time), u16(0x55c4, 0)),
        box("hdlr", u32(0, 0), Buffer.from("vide"), Buffer.alloc(12), Buffer.from("video\0")),
        box("minf",
          box("vmhd", u32(1, 0, 0)),
          box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
          box("stbl",
            box("stsd", u32(0, 1), avc1),
            box("stts", u32(0, 1, samples.length, 1)),
            box("stss", u32(0, keys.length, ...keys)),
            box("stsc", u32(0, 1, 1, samples.length, 1)),
            box("stsz", u32(0, 0, samples.length, ...samples.map((s) => s.data.length))),
            box("stco", u32(0, 1, start)))))));
  const ftyp = box("ftyp", Buffer.from("isom"), u32(512), Buffer.from("isomiso2avc1mp41"));
  const start = ftyp.length + moov(0).length + 8;
  return Buffer.concat([ftyp, moov(start), box("mdat", ...samples.map((s) => s.data))]);
}

export const seconds = (samples) => samples.length / FPS;
