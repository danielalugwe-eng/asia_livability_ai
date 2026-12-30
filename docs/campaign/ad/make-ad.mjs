// Makes the ad film with one command:   node make-ad.mjs
// It speaks the lines, writes cues.json, films the site, mixes the sound and writes ad.mp4 and contact.jpg.
//   --cues       only the voice and cues.json
//   --draft      a quick look with fewer pictures, written to the temporary folder
//   --sound      only mix the sound again, with the pictures of the last full run (the cuts must not have moved)
//   --music X    another file or folder than the one in settings.json; "none" for no music
//   --out FILE   another place for the film
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deserialize, serialize } from "node:v8";
import { openPage } from "./director.mjs";
import { mp4 } from "./mp4.mjs";
import { SCENES } from "./scenes.mjs";
import { BITRATE, HEIGHT, openStudio, WIDTH } from "./studio.mjs";
import { FPS, plan, LINES, speak } from "./timing.mjs";

const HERE = fileURLToPath(new URL("./", import.meta.url));
const AAC_FIRST = 0; // silent samples that Edge puts before the sound, measured on the finished film
const option = (name) => { const i = process.argv.indexOf("--" + name); return i < 0 ? null : process.argv[i + 1]; };
const has = (name) => process.argv.includes("--" + name);
const bytes = (base64) => Buffer.from(base64, "base64");

const settings = JSON.parse(readFileSync(HERE + "settings.json", "utf8")), TEMPORARY = settings.tools.temporary;
mkdirSync(TEMPORARY, { recursive: true });
const voices = speak(settings), cues = plan(voices, settings.beat);
writeFileSync(HERE + "cues.json", JSON.stringify(cues, null, 2) + "\n");
console.log(`Voice ready. The film is ${cues.seconds} seconds.`);
if (has("cues")) process.exit();

/** One file, or a folder with one file for each stem (drums, bass, ...), all with the same start point. */
function findMusic() {
  const wanted = option("music") ?? settings.music.path;
  const path = resolve(option("music") ? process.cwd() : HERE, wanted);
  if (wanted === "none" || !existsSync(path)) return null;
  const files = statSync(path).isDirectory() ? readdirSync(path).filter((f) => /\.(wav|mp3|m4a)$/i.test(f)).map((f) => `${path}/${f}`) : [path];
  if (!files.length) return null;
  const stems = files.map((file) => {
    const name = basename(file), key = Object.keys(settings.music.stems).find((k) => name.toLowerCase().includes(k.toLowerCase()));
    return { name, file, volume: 0, changes: [], ...settings.music.stems[key] };
  });
  console.log("Music:", stems.map((s) => `${s.name} (${s.volume} dB, ${s.changes.length} changes)`).join(", "));
  if (stems.length > 1 && stems.some((s) => /master|full|mix/i.test(s.name))) console.log("WARNING: one of these files looks like the whole song. Together with the stems it would play twice.");
  return { ...settings.music, stems };
}
const music = findMusic();
if (!music) console.log("No music found, so the film has the voice only.");

const draft = has("draft"), keep = `${TEMPORARY}/pictures.bin`;
const files = new Map(voices.map((v, i) => [`/voice/${i}`, v.file]));
music?.stems.forEach((s, i) => files.set(`/music/${i}`, s.file));
const { chromium } = createRequire(new URL("../../../web/package.json", import.meta.url))("playwright-core");
// Edge is on this computer and can write AAC sound. It opens with an empty profile of its own, never with the owner's.
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const studio = await openStudio(browser, files, FPS);
  let video;
  if (has("sound")) {
    const saved = deserialize(readFileSync(keep));
    if (saved.cues !== JSON.stringify(cues.lines)) throw new Error("The cuts have moved since the last filming. Run without --sound.");
    video = saved.video;
  } else {
    await studio.start();
    const looks = [], began = Date.now(), line = (n) => cues.lines[n - 1];
    let frames = 0;
    for (const scene of SCENES) {
      let n = scene.shots[0], d;
      const isLook = (time) => (draft ? [0.15, 0.55, 0.93] : [0.6]).some((k) => Math.round((line(n).shot.start + (line(n).shot.end - line(n).shot.start) * k) * FPS) === Math.round(time * FPS));
      d = await openPage(browser, settings.site + scene.path, {
        every: draft ? 6 : 1,
        async emit(f) {
          const show = Math.min(1, Math.max(0, (f.time - line(n).voice.start + 0.12) / 0.25)), look = isLook(f.time);
          const small = await studio.frame({ ...f, look: look && 1280, caption: { text: line(n).words, key: LINES[n - 1].key, note: scene.noteFor === n && d.note, show: 1 - (1 - show) ** 3 } });
          if (look) looks.push({ label: `Shot ${n}, ${f.time.toFixed(1)} s`, picture: small });
          frames++;
        },
      });
      await scene.film(d, {
        voice: (k) => line(k).voice.start, end: (k) => line(k).shot.end,
        shot(k) {
          if (k === scene.shots[0]) { d.time = line(k).shot.start; d.until = line(scene.shots.at(-1)).shot.end; }
          if (Math.abs(d.time - line(k).shot.start) > 0.02) throw new Error(`Shot ${k} starts at ${d.time.toFixed(2)}, not at ${line(k).shot.start}: the shot before it is too long`);
          n = k;
        },
      });
      await d.at(d.until);
      if (d.errors.length || (await d.page.getByRole("alert").count())) throw new Error(`The site showed an error in shot ${n}: ${d.errors.join("; ")}`);
      console.log(`Shot ${scene.shots.join(" and ")} filmed${d.shown ? ` (${d.shown})` : ""}, ${Math.round((Date.now() - began) / 1000)} s`);
      await d.close();
    }
    const last = cues.lines.at(-1), all = Math.round((last.shot.end - last.shot.start) * FPS), pick = draft ? [10, 24, Math.round(all * 0.6)] : [Math.round(all * 0.6)];
    const small = await studio.end({
      logo: readFileSync(HERE + "../logo/logo-dark.svg", "utf8"), frames: all, voice: last.voice.start - last.shot.start, looks: pick,
      tagline: "Know before you go.", start: "Start at", address: new URL(settings.site).host,
      print: ["Scores are country averages. Weather is estimated. Travel advice: UK government, shortened.", "Check official sources before you decide.", ...(music ? [settings.music.credit] : [])],
    });
    small.forEach((picture, i) => looks.push({ label: `Shot ${last.number}, ${(last.shot.start + pick[i] / FPS).toFixed(1)} s`, picture }));
    frames += all;
    writeFileSync(draft ? `${TEMPORARY}/draft.jpg` : HERE + "contact.jpg", bytes(await studio.sheet(looks.map((l) => l.picture), looks.map((l) => l.label), draft ? 6 : 4)));
    const done = await studio.finish();
    video = { config: bytes(done.config), samples: done.samples.map((s) => ({ key: s.key, data: bytes(s.data) })) };
    if (frames !== Math.round(cues.seconds * FPS)) throw new Error(`The film has ${frames} pictures, but needs ${Math.round(cues.seconds * FPS)}`);
    if (!draft) writeFileSync(keep, serialize({ cues: JSON.stringify(cues.lines), video }));
  }
  const levels = await studio.mix({
    seconds: cues.seconds, lines: cues.lines.map((l, i) => ({ url: `/voice/${i}`, ...l.voice })),
    music: music && { ...music, stems: music.stems.map((s, i) => ({ ...s, url: `/music/${i}` })) },
  });
  console.log("Sound:", JSON.stringify(levels));
  const audio = await studio.encodeSound();
  const film = mp4({
    video: { ...video, width: WIDTH, height: HEIGHT, fps: FPS },
    audio: { config: bytes(audio.config), rate: audio.rate, bitrate: BITRATE.audio, skip: AAC_FIRST, length: audio.length, samples: audio.samples.map((s) => ({ data: bytes(s.data) })) },
  });
  const out = option("out") ? resolve(option("out")) : draft ? `${TEMPORARY}/draft.mp4` : HERE + "ad.mp4";
  writeFileSync(out, film);
  console.log(`${out}: ${cues.seconds} s, ${(film.length / 1e6).toFixed(1)} MB`);
} finally {
  await browser.close();
}
