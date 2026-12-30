// Draws, mixes and encodes the film inside a browser page, because this computer has no video program.
export const WIDTH = 1920, HEIGHT = 1080;
export const PICTURE = 904; // the filmed page fills this height; the words stand below it and never cover it
export const BITRATE = { video: 3_300_000, audio: 192_000 };

/** Runs inside the browser. */
function studio({ W, H, P, FPS, BITRATE }) {
  const canvas = new OffscreenCanvas(W, H), g = canvas.getContext("2d", { alpha: false });
  const SEA = "#081820", PANEL = "#0f2430", SHELL = "#eef4f2", MIST = "#b4c7ca", CORAL = "#ff9466";
  const RATE = 48000;
  const between = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const settle = (t) => 1 - (1 - t) ** 4; // close to the site's own curve
  const font = (size, weight = 600) => { g.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`; };
  const code = (bytes) => { let out = ""; for (let i = 0; i < bytes.length; i += 32768) out += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(out); };
  const take = (chunk) => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); return d; };
  const configOf = (meta) => { const d = meta?.decoderConfig?.description; return d && new Uint8Array(d.slice ? d.slice(0) : d); };
  const picture = async (base64, type = "image/jpeg") => createImageBitmap(await (await fetch(`data:${type};base64,${base64}`)).blob());

  let encoder, failed, videoConfig, chunks = [], count = 0;
  let now = null, before = null, fading = 0; // the picture shown, and the last one of the shot before it

  const words = (text, key) => {
    font(46);
    const all = text.split(" "), wide = (list) => g.measureText(list.join(" ")).width;
    let lines = [all];
    if (wide(all) > 1640) { // two lines of about the same length
      const cut = all.map((_, i) => i).slice(1).reduce((a, b) => (Math.abs(wide(all.slice(0, a)) - wide(all.slice(a))) <= Math.abs(wide(all.slice(0, b)) - wide(all.slice(b))) ? a : b));
      lines = [all.slice(0, cut), all.slice(cut)];
    }
    return { lines, width: Math.max(...lines.map(wide)), key };
  };
  const caption = ({ text, key, note, show }) => {
    if (note) {
      font(22, 400); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = MIST;
      g.fillText(note, W / 2, 1055);
    }
    if (!show) return;
    const c = words(text, key), high = c.lines.length * 58 + 28, middle = (P + (note ? 1034 : H)) / 2 + 2;
    g.save();
    g.globalAlpha = show; g.translate(0, (1 - show) * 10);
    g.fillStyle = PANEL; g.beginPath(); g.roundRect(W / 2 - c.width / 2 - 34, middle - high / 2, c.width + 68, high, 10); g.fill();
    g.textAlign = "left"; g.textBaseline = "middle"; font(46);
    let used = false;
    c.lines.forEach((line, i) => {
      let x = W / 2 - g.measureText(line.join(" ")).width / 2;
      const y = middle + (i - (c.lines.length - 1) / 2) * 58 - 2;
      for (const word of line) {
        const bare = word.replace(/[.,?]/g, ""), hit = !used && bare === c.key;
        used ||= hit;
        g.fillStyle = hit ? CORAL : SHELL; g.fillText(hit ? bare : word, x, y);
        if (hit && bare !== word) { g.fillStyle = SHELL; g.fillText(word.slice(bare.length), x + g.measureText(bare).width, y); }
        x += g.measureText(word + " ").width;
      }
    });
    g.restore();
  };
  const arrow = (x, y, press) => {
    if (press < 1) {
      g.beginPath(); g.arc(x, y, 14 + 34 * settle(press), 0, 7);
      g.lineWidth = 5; g.strokeStyle = `rgba(255,148,102,${1 - press})`; g.stroke();
    }
    g.save(); g.translate(x, y); g.scale(press < 0.3 ? 1.9 : 2.1, press < 0.3 ? 1.9 : 2.1);
    g.beginPath(); [[0, 0], [0, 17], [4.4, 13.2], [7.2, 19.4], [10, 18.2], [7.3, 12.2], [13, 12.2]].forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](a, b)); g.closePath();
    g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 8; g.fillStyle = "#fff"; g.fill();
    g.shadowBlur = 0; g.lineWidth = 1.3; g.strokeStyle = SEA; g.stroke(); g.restore();
  };
  const page = (image, camera, size) => {
    const zoom = W / camera.w;
    g.drawImage(image, -camera.x * zoom, -camera.y * zoom, size.w * zoom, size.h * zoom);
  };
  const push = async () => {
    if (failed) throw failed;
    const frame = new VideoFrame(canvas, { timestamp: Math.round((count * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    encoder.encode(frame, { keyFrame: count % (FPS * 2) === 0 });
    frame.close(); count++;
    while (encoder.encodeQueueSize > 12) await new Promise((done) => setTimeout(done, 15));
  };
  const small = async (width) => { // a small copy of the frame, to look at
    const c = new OffscreenCanvas(width, Math.round((width * H) / W)), s = c.getContext("2d");
    s.imageSmoothingQuality = "high"; s.drawImage(canvas, 0, 0, c.width, c.height);
    return code(new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 0.88 })).arrayBuffer()));
  };

  // ---- sound ----
  const level = (sides, from = 0, to = sides[0].length) => { // average loudness in dB, without the silences
    const size = RATE / 20, powers = [];
    for (let i = from; i + size <= to; i += size) { let sum = 0; for (const s of sides) for (let k = i; k < i + size; k++) sum += s[k] * s[k]; powers.push(sum / size / sides.length); }
    const loud = powers.filter((p) => p > 10 ** (-5)), mean = loud.reduce((a, b) => a + b, 0) / (loud.length || 1);
    const kept = loud.filter((p) => p > mean / 10);
    return 10 * Math.log10(kept.reduce((a, b) => a + b, 0) / (kept.length || 1) || 1e-12);
  };
  const gain = (db) => 10 ** (db / 20);
  const load = async (url) => {
    const b = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await (await fetch(url)).arrayBuffer());
    const left = b.getChannelData(0);
    return [left, b.numberOfChannels > 1 ? b.getChannelData(1) : left];
  };
  let sound = null;

  return {
    start() {
      encoder = new VideoEncoder({ output: (chunk, meta) => { videoConfig ??= configOf(meta); chunks.push({ data: take(chunk), key: chunk.type === "key", at: chunk.timestamp }); }, error: (e) => { failed = e; } });
      encoder.configure({ codec: "avc1.640028", width: W, height: H, bitrate: BITRATE.video, framerate: FPS, bitrateMode: "variable", latencyMode: "quality", hardwareAcceleration: "prefer-software", avc: { format: "avc" } });
    },

    /** One frame of the filmed page. */
    async frame(f) {
      if (f.image) {
        const next = await picture(f.image);
        if (f.cut) { before?.image.close(); before = now; fading = 0; } else now?.image.close();
        now = { image: next };
      }
      Object.assign(now, { camera: f.camera, size: f.size });
      g.fillStyle = SEA; g.fillRect(0, 0, W, H);
      g.save(); g.beginPath(); g.rect(0, 0, W, P); g.clip();
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      page(now.image, f.camera, f.size);
      const zoom = W / f.camera.w, at = (p) => [(p.x - f.camera.x) * zoom, (p.y - f.camera.y) * zoom];
      for (const m of f.marks) {
        const [x, y] = at(m), show = settle(m.show);
        g.save(); g.globalAlpha = show; g.lineWidth = 4; g.strokeStyle = CORAL;
        g.beginPath(); g.roundRect(x - 10, y - 6, m.w * zoom + 20, m.h * zoom + 12, 10); g.stroke(); g.restore();
      }
      if (f.pointer) arrow(...at(f.pointer), f.pointer.press);
      if (before) { // a short soft change between two shots
        fading += 1 / (FPS * 0.2);
        if (fading < 1) { g.globalAlpha = 1 - fading; page(before.image, before.camera, before.size); g.globalAlpha = 1; }
        else { before.image.close(); before = null; }
      }
      const fade = g.createLinearGradient(0, P - 36, 0, P);
      fade.addColorStop(0, "rgba(8,24,32,0)"); fade.addColorStop(1, SEA);
      g.fillStyle = fade; g.fillRect(0, P - 36, W, 36);
      g.restore();
      caption(f.caption);
      if (f.dark) { g.globalAlpha = f.dark; g.fillStyle = SEA; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      await push();
      return f.look ? small(f.look) : null;
    },

    /** The last picture: the pin drops into the globe, then the name, the line, the address and the small print. */
    async end({ logo, frames, voice, tagline, start, address, print, looks }) {
      const tree = new DOMParser().parseFromString(logo, "image/svg+xml").documentElement;
      const box = tree.getAttribute("viewBox").split(/\s+/).map(Number), wide = 1000, high = (wide * box[3]) / box[2];
      const layer = async (keepPin) => {
        const copy = tree.cloneNode(true);
        for (const e of copy.querySelectorAll("[fill],[stroke]")) {
          const pin = [e.getAttribute("fill"), e.getAttribute("stroke")].some((c) => c?.toLowerCase() === CORAL);
          if (e.tagName !== "g" && pin !== keepPin) e.remove();
        }
        copy.setAttribute("width", wide * 2); copy.setAttribute("height", high * 2);
        const img = new Image();
        img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(copy))));
        await img.decode();
        return img;
      };
      const [rest, pin] = [await layer(false), await layer(true)];
      const x = (W - wide) / 2, y = 250, out = [];
      const mark = box[3] * 1.06 / box[2]; // the mark is as wide as the logo is high
      for (let i = 0; i < frames; i++) {
        const t = i / FPS, open = settle(between(t, 0, 0.35));
        g.fillStyle = SEA; g.fillRect(0, 0, W, H);
        g.imageSmoothingQuality = "high";
        g.globalAlpha = open;
        g.drawImage(rest, 0, 0, rest.width * mark, rest.height, x, y, wide * mark, high);
        const drop = settle(between(t, 0.15, 0.95));
        g.globalAlpha = between(t, 0.15, 0.35);
        g.drawImage(pin, x, y - (1 - drop) * 330, wide, high);
        g.globalAlpha = settle(between(t, 0.85, 1.3));
        g.drawImage(rest, rest.width * mark, 0, rest.width * (1 - mark), rest.height, x + wide * mark, y, wide * (1 - mark), high);
        g.textAlign = "center"; g.textBaseline = "middle";
        g.globalAlpha = settle(between(t, 0.3, 0.8)); font(60); g.fillStyle = SHELL; g.fillText(tagline, W / 2, 530);
        const say = settle(between(t, voice - 0.1, voice + 0.3));
        g.globalAlpha = say; font(58); g.textAlign = "left";
        const [a, b] = [g.measureText(start + " ").width, g.measureText(address).width], left = (W - a - b) / 2;
        g.fillStyle = SHELL; g.fillText(start, left, 680); g.fillStyle = CORAL; g.fillText(address, left + a, 680);
        g.textAlign = "center"; g.globalAlpha = settle(between(t, 0.5, 1)); font(32, 400); g.fillStyle = MIST;
        print.forEach((line, k) => g.fillText(line, W / 2, 868 + k * 50));
        g.globalAlpha = 1;
        if (before || now) { const k = (i + 1) / (FPS * 0.2); if (k < 1) { g.save(); g.beginPath(); g.rect(0, 0, W, P); g.clip(); g.globalAlpha = 1 - k; page(now.image, now.camera, now.size); g.restore(); } }
        const black = between(t, frames / FPS - 0.45, frames / FPS); // the film ends in the same deep blue
        if (black) { g.globalAlpha = black; g.fillStyle = SEA; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
        await push();
        if (looks.includes(i)) out.push(await small(1920));
      }
      return out;
    },

    /** Mixes the voice and, if there is any, the music. All levels are in dB. */
    async mix({ seconds, lines, music }) {
      const length = Math.round(seconds * RATE), sides = [new Float32Array(length), new Float32Array(length)], voiceOnly = new Float32Array(length);
      const VOICE = -18;
      for (const l of lines) {
        const [mono] = await load(l.url), up = gain(VOICE - level([mono])), at = Math.round(l.start * RATE);
        for (let i = 0; i < mono.length && at + i < length; i++) voiceOnly[at + i] += mono[i] * up;
      }
      for (const s of sides) s.set(voiceOnly);
      const report = { voice: VOICE, music: null };
      if (music) {
        const bed = [new Float32Array(length), new Float32Array(length)];
        for (const stem of music.stems) {
          const parts = await load(stem.url), first = Math.round(music.startAt * RATE), whole = parts[0].length - first;
          if (whole < RATE) throw new Error("The music is shorter than one second after its start point: " + stem.name);
          const seam = Math.min(RATE, Math.floor(whole / 4)), turn = whole - seam; // a loop blends over at most one second
          const slide = RATE / 5; // a change of volume takes a fifth of a second
          const volumeAt = (t) => { let db = stem.volume; for (const c of stem.changes) if (t >= c.from && t < c.to) db = c.volume; return gain(db); };
          let volume = volumeAt(0);
          for (let i = 0; i < length; i++) {
            if (i % 480 === 0) volume += (volumeAt(i / RATE) - volume) * Math.min(1, (480 / slide) * 3);
            const k = length <= whole ? i : i % turn, blend = length > whole && i >= turn && k < seam ? k / seam : 1;
            for (const c of [0, 1]) bed[c][i] += volume * (parts[c][first + k] * Math.sqrt(blend) + (blend < 1 ? parts[c][first + turn + k] * Math.sqrt(1 - blend) : 0));
          }
        }
        const natural = level(bed), [alone, under] = [music.alone + music.volume, music.underVoice + music.volume];
        const loudAt = (t) => { // lower from just before the first word until just after the last; short gaps stay low
          let up = 1;
          for (const [i, l] of lines.entries()) {
            const next = lines[i + 1], end = next && next.start - l.end < 1.4 ? next.start : l.end;
            if (t >= l.start && t <= end) return 0;
            up = Math.min(up, t < l.start ? between(l.start - t, 0, 0.35) : between(t, end, end + 0.6));
          }
          return up;
        };
        const middles = [];
        for (let i = 0; i < length; i++) {
          if (i % 48 === 0) { const t = i / RATE; middles.push(gain(under + (alone - under) * loudAt(t) - natural) * between(t, 0, music.fadeIn) * between(seconds - t, 0, music.fadeOut)); }
          for (const c of [0, 1]) bed[c][i] *= middles.at(-1);
        }
        const inWords = lines.map((l) => level(bed, Math.round(l.start * RATE), Math.round(l.end * RATE)));
        report.music = { natural, underEachLine: inWords.map((v) => Math.round((VOICE - v) * 10) / 10) };
        for (const c of [0, 1]) for (let i = 0; i < length; i++) sides[c][i] += bed[c][i];
      }
      // A gentle limiter: it looks 5 ms ahead and keeps every peak under -2 dB, so nothing clips.
      const top = gain(-2), ahead = 240; let hold = 1;
      const need = new Float32Array(length + ahead).fill(1);
      for (let i = 0; i < length; i++) { const p = Math.max(Math.abs(sides[0][i]), Math.abs(sides[1][i])); if (p > top) need[i] = top / p; }
      const lowest = new Float32Array(length), queue = [];
      for (let i = 0; i < length + ahead; i++) { while (queue.length && need[queue.at(-1)] >= need[i]) queue.pop(); queue.push(i); if (queue[0] <= i - ahead - 1) queue.shift(); if (i >= ahead) lowest[i - ahead] = need[queue[0]]; }
      let most = 1;
      for (let i = 0; i < length; i++) {
        hold = lowest[i] < hold ? hold + (lowest[i] - hold) * 0.03 : hold + (lowest[i] - hold) * 0.0002;
        const safe = Math.min(hold, need[i]); most = Math.min(most, safe);
        for (const s of sides) s[i] *= safe;
      }
      let peak = 0; for (const s of sides) for (const v of s) peak = Math.max(peak, Math.abs(v));
      sound = sides;
      return { ...report, mix: level(sides), peak: 20 * Math.log10(peak), limiterMost: 20 * Math.log10(most) };
    },

    async encodeSound() {
      const out = []; let config, broken;
      const e = new AudioEncoder({ output: (chunk, meta) => { config ??= configOf(meta); out.push({ data: code(take(chunk)), at: chunk.timestamp }); }, error: (x) => { broken = x; } });
      e.configure({ codec: "mp4a.40.2", sampleRate: RATE, numberOfChannels: 2, bitrate: BITRATE.audio });
      const size = 4800;
      for (let i = 0; i < sound[0].length; i += size) {
        const n = Math.min(size, sound[0].length - i), data = new Float32Array(n * 2);
        data.set(sound[0].subarray(i, i + n)); data.set(sound[1].subarray(i, i + n), n);
        const a = new AudioData({ format: "f32-planar", sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i * 1e6) / RATE), data });
        e.encode(a); a.close();
      }
      await e.flush(); e.close();
      if (broken) throw broken;
      return { config: code(config), rate: RATE, length: sound[0].length, samples: out };
    },

    async finish() {
      await encoder.flush(); encoder.close();
      if (failed) throw failed;
      if (chunks.some((c, i) => i && c.at <= chunks[i - 1].at)) throw new Error("Video frames came out of order");
      return { config: code(videoConfig), samples: chunks.map((c) => ({ key: c.key, data: code(c.data) })) };
    },

    /** Several small pictures on one sheet. */
    async sheet(pictures, labels, columns) {
      const w = 640, h = 360, bar = 34, rows = Math.ceil(pictures.length / columns);
      const c = new OffscreenCanvas(columns * w, rows * (h + bar)), s = c.getContext("2d");
      s.fillStyle = "#000"; s.fillRect(0, 0, c.width, c.height); s.imageSmoothingQuality = "high";
      for (const [i, p] of pictures.entries()) {
        const x = (i % columns) * w, y = Math.floor(i / columns) * (h + bar);
        s.drawImage(await picture(p), x, y, w, h);
        s.font = '20px "Segoe UI"'; s.fillStyle = "#fff"; s.textBaseline = "middle"; s.fillText(labels[i], x + 10, y + h + bar / 2);
      }
      return code(new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 0.85 })).arrayBuffer()));
    },
  };
}

/** files: address on the studio's own page -> file on disk. Nothing here reaches the internet. */
export async function openStudio(browser, files, fps) {
  const context = await browser.newContext(), page = await context.newPage();
  await page.route("https://studio.invalid/**", (route) => {
    const path = files.get(new URL(route.request().url()).pathname);
    return path ? route.fulfill({ path, contentType: "application/octet-stream" }) : route.fulfill({ contentType: "text/html", body: "<!doctype html><title>studio</title>" });
  });
  await page.goto("https://studio.invalid/");
  await page.evaluate(`window.studio = (${studio})(${JSON.stringify({ W: WIDTH, H: HEIGHT, P: PICTURE, FPS: fps, BITRATE })})`);
  const call = (name) => (...args) => page.evaluate(([n, a]) => window.studio[n](...a), [name, args]);
  return Object.fromEntries(["start", "frame", "end", "mix", "encodeSound", "finish", "sheet"].map((n) => [n, call(n)]).concat([["close", () => context.close()]]));
}
