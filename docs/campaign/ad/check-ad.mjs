// Opens a finished film in Edge and checks it: node check-ad.mjs [film.mp4] [folder for pictures]
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { speak } from "./timing.mjs";
const HERE = fileURLToPath(new URL("./", import.meta.url)), film = process.argv[2] ?? HERE + "ad.mp4", folder = process.argv[3];
const cues = JSON.parse(readFileSync(HERE + "cues.json", "utf8")), voices = speak(JSON.parse(readFileSync(HERE + "settings.json", "utf8")));
const { chromium } = createRequire(new URL("../../../web/package.json", import.meta.url))("playwright-core");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  await page.route("https://check.invalid/**", (r) => {
    const name = new URL(r.request().url()).pathname;
    if (name === "/") return r.fulfill({ contentType: "text/html", body: "<!doctype html>" });
    const all = readFileSync(name === "/film" ? film : voices[Number(name.slice(1))].file), range = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range ?? "");
    if (!range) return r.fulfill({ body: all, contentType: name === "/film" ? "video/mp4" : "audio/wav" });
    const from = Number(range[1]), to = range[2] ? Number(range[2]) : all.length - 1;
    return r.fulfill({ status: 206, body: all.subarray(from, to + 1), contentType: "video/mp4", headers: { "content-range": `bytes ${from}-${to}/${all.length}`, "accept-ranges": "bytes" } });
  });
  await page.goto("https://check.invalid/");
  const { report, pictures } = await page.evaluate(async (lines) => {
    const read = async (u) => new OfflineAudioContext(2, 1, 48000).decodeAudioData(await (await fetch(u)).arrayBuffer());
    const sound = await read("/film"), s = sound.getChannelData(0);
    let peak = 0; for (let c = 0; c < sound.numberOfChannels; c++) for (const v of sound.getChannelData(c)) peak = Math.max(peak, Math.abs(v));
    const late = []; // where each spoken line really is, against the plan, in milliseconds
    for (const [i, l] of lines.entries()) {
      const v = (await read("/" + i)).getChannelData(0), n = 48000, begin = Math.min(9600, v.length - n), at = Math.round(l.voice.start * 48000) + begin;
      let best = -Infinity, where = 0;
      const score = (k, step) => { let x = 0; for (let j = 0; j < n; j += step) x += v[begin + j] * (s[at + j + k] ?? 0); return x; };
      for (let k = -4800; k <= 4800; k += 4) { const x = score(k, 5); if (x > best) { best = x; where = k; } }
      late.push(Math.round((where / 48) * 10) / 10);
    }
    const video = Object.assign(document.createElement("video"), { src: "/film", muted: true });
    await new Promise((ok, no) => { video.onloadeddata = ok; video.onerror = () => no(new Error(video.error.message)); });
    const c = new OffscreenCanvas(1920, 1080), g = c.getContext("2d", { willReadFrequently: true }), pictures = [], blank = [];
    const show = async (t) => { video.currentTime = t; await new Promise((ok) => (video.onseeked = () => setTimeout(ok, 150))); g.drawImage(video, 0, 0); };
    const words = () => { const d = g.getImageData(300, 914, 1320, 150).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 215 && d[i + 1] > 215 && d[i + 2] > 215) n++; return n; };
    const captions = [];
    for (const [i, l] of lines.entries()) {
      if (i < lines.length - 1) { await show(l.voice.start - 0.2); const off = words(); await show(l.voice.start + 0.25); const on = words(); captions.push([off, on]); }
      await show((l.shot.start + l.shot.end) / 2);
      const d = g.getImageData(0, 0, 1920, 900).data; let bright = 0; for (let k = 0; k < d.length; k += 400) if (d[k + 1] > 90) bright++;
      if (bright < 100) blank.push(i + 1);
      const b = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 0.85 })).arrayBuffer());
      let t = ""; for (let k = 0; k < b.length; k += 32768) t += String.fromCharCode(...b.subarray(k, k + 32768)); pictures.push(btoa(t));
    }
    const ground = [...(await show(lines.at(-1).voice.end), g.getImageData(20, 20, 1, 1).data)].slice(0, 3);
    return { pictures, report: { seconds: video.duration, size: [video.videoWidth, video.videoHeight], soundSeconds: sound.duration, channels: sound.numberOfChannels, peakDb: 20 * Math.log10(peak), voiceLateMs: late, whiteCaptionPointsBeforeAndAfterVoiceStart: captions, blankShots: blank, endCardColour: ground } };
  }, cues.lines);
  console.log(JSON.stringify(report), "\nMB:", readFileSync(film).length / 1e6);
  if (folder) pictures.forEach((p, i) => writeFileSync(`${folder}/middle-${i + 1}.jpg`, Buffer.from(p, "base64")));
} finally { await browser.close(); }
