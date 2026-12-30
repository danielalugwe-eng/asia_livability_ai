// The words of the film, and when each line and each shot starts and ends.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

export const FPS = 30;

// words: spoken and shown. say: only when the voice needs another spelling. key: the one coral word.
// lead: silence before the voice. tail: silence after it, before the next shot.
export const LINES = [
  { words: "Are you looking to tour Asia, or move there?", key: "Asia", moment: "opening question", lead: 1.0, tail: 0.6 },
  { words: "Here are forty-seven countries and territories. So where do you start?", key: "start", moment: "opening question", tail: 0.65 },
  { words: "Got names from a friend, or a video? Paste up to ten.", key: "ten", moment: "feature change" },
  { words: "Each one is checked against your limits, and you see why.", key: "why", moment: "same feature, result", tail: 0.8 },
  { words: "Too many choices? Get three countries, with reasons for, and against.", key: "three", moment: "feature change", tail: 0.65 },
  { words: "Worried about local manners? Read the culture tips before you pack.", key: "culture", moment: "feature change" },
  { words: "Curious about one city, or one island?", key: "island", moment: "feature change" },
  { words: "See its usual weather by month, nearby airports, and travel advice.", key: "weather", moment: "same feature, result", tail: 0.7 },
  { words: "How far is the flight? Choose two airports, and see the distance and the time.", key: "airports", moment: "feature change", tail: 0.65 },
  { words: "Wondering what your dollars are worth?", key: "dollars", moment: "feature change" },
  { words: "Type an amount. See it in local money, with the date of the rate.", key: "local", moment: "same feature, result", tail: 0.65 },
  { words: "What does life cost there? See prices next to the US, and the cost of healthy food.", key: "cost", moment: "feature change", tail: 0.65 },
  { words: "And what will you eat? See local dishes, and if the water is safe to drink.", key: "eat", moment: "feature change", tail: 0.65 },
  { words: "No account. Nothing to pay. And every score shows its year.", key: "year", moment: "lift" },
  { words: "Asia Livability. Know before you go.", key: "Know", moment: "lift", lead: 0.6, tail: 0.6 },
  { words: "Start at asia-livability.vercel.app.", say: "Start at asia livability dot ver-SELL dot app.", moment: "end card", lead: 1.2, tail: 2.7 },
];
const LEAD = 0.35, TAIL = 0.5;

/** Length of a wav file in seconds. */
function lengthOf(file) {
  const b = readFileSync(file);
  let rate = 0;
  for (let at = 12; at < b.length; at += 8 + b.readUInt32LE(at + 4) + (b.readUInt32LE(at + 4) % 2)) {
    const name = b.toString("latin1", at, at + 4);
    if (name === "fmt ") rate = b.readUInt32LE(at + 16); // bytes for each second
    if (name === "data") return b.readUInt32LE(at + 4) / rate;
  }
  throw new Error("Not a wav file: " + file);
}

export function speak({ voice, tools }) {
  mkdirSync(tools.temporary, { recursive: true });
  const lines = LINES.map((l) => {
    const say = l.say ?? l.words;
    const id = createHash("sha1").update(JSON.stringify([2, say, voice])).digest("hex").slice(0, 12);
    return { say, file: `${tools.temporary}/voice-${id}.wav` };
  });
  const missing = lines.filter((l) => !existsSync(l.file));
  if (missing.length) {
    const job = `${tools.temporary}/voice-job.json`;
    writeFileSync(job, JSON.stringify({ ...voice, model: tools.model, lines: missing }));
    const env = { ...process.env, TMP: tools.temporary, TEMP: tools.temporary, PYTHONIOENCODING: "utf-8" };
    delete env.CURL_CA_BUNDLE;
    const done = spawnSync(tools.python, [new URL("./voice.py", import.meta.url).pathname.slice(1), job], { env, encoding: "utf8" });
    if (done.status !== 0) throw new Error("The voice failed:\n" + (done.stderr || done.error));
    console.log(done.stdout.trim());
  }
  return lines.map((l) => ({ file: l.file, seconds: lengthOf(l.file) }));
}

const round = (t) => Math.round(t * 1000) / 1000;
const toFrame = (t) => Math.round(t * FPS) / FPS;

/** A cut moves to the nearest beat, if one is close and it leaves the spoken word alone. */
function onBeat(cut, spokenUntil, { tempo, firstBeat, maxShift }) {
  if (!tempo) return cut;
  const beat = 60 / tempo, n = Math.round((cut - firstBeat) / beat);
  const near = [n - 1, n, n + 1].map((k) => firstBeat + k * beat)
    .filter((t) => Math.abs(t - cut) <= maxShift && t >= spokenUntil + 0.12)
    .sort((a, b) => Math.abs(a - cut) - Math.abs(b - cut));
  return near[0] ?? cut;
}

export function plan(voices, beat) {
  let start = 0;
  const lines = LINES.map((l, i) => {
    const from = start + (l.lead ?? LEAD), to = from + voices[i].seconds;
    const wanted = to + (l.tail ?? TAIL);
    const end = toFrame(i === LINES.length - 1 ? wanted : onBeat(wanted, to, beat));
    const line = { number: i + 1, words: l.words, moment: l.moment, voice: { start: round(from), end: round(to) }, shot: { start: round(start), end: round(end) } };
    if (beat.tempo) line.cutOnBeat = i === 0 || Math.abs(((start - beat.firstBeat) / (60 / beat.tempo)) - Math.round((start - beat.firstBeat) / (60 / beat.tempo))) * (60 / beat.tempo) < 0.02;
    start = end;
    return line;
  });
  return { seconds: round(start), framesPerSecond: FPS, beat, lines };
}
