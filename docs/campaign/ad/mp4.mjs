// Writes H.264 pictures and AAC sound into one MP4 file, one second of each in turn, ready for streaming.
const u32 = (...n) => { const b = Buffer.alloc(4 * n.length); n.forEach((v, i) => b.writeUInt32BE(v, i * 4)); return b; };
const u16 = (...n) => { const b = Buffer.alloc(2 * n.length); n.forEach((v, i) => b.writeUInt16BE(v, i * 2)); return b; };
const box = (type, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(body.length + 8), Buffer.from(type, "latin1"), body]); };
const UNIT = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
const CLOCK = 1000; // ticks of the whole film for each second

/** The AAC settings, in the nested form that the MP4 standard asks for. */
function esds(config, bitrate) {
  const part = (tag, ...body) => { const b = Buffer.concat(body); return Buffer.concat([Buffer.from([tag, 0x80, 0x80, 0x80, b.length]), b]); };
  return box("esds", u32(0), part(3, u16(2), Buffer.from([0]),
    part(4, Buffer.from([0x40, 0x15, 0, 0, 0]), u32(bitrate, bitrate), part(5, config)),
    part(6, Buffer.from([2]))));
}

/**
 * video: { config, width, height, fps, samples: [{ data, key }] }
 * audio: { config, rate, bitrate, skip, length, samples: [{ data }] }; skip: silent samples that the encoder puts first.
 */
export function mp4({ video, audio }) {
  const seconds = video.samples.length / video.fps;
  const tracks = [
    { ...video, id: 1, scale: video.fps, step: 1, length: video.samples.length, skip: 0 },
    { ...audio, id: 2, scale: audio.rate, step: 1024 },
  ];
  // One chunk holds about one second.
  const order = [];
  for (const t of tracks) {
    t.chunks = [];
    const many = Math.max(1, Math.round(t.scale / t.step));
    for (let i = 0; i < t.samples.length; i += many) t.chunks.push({ samples: t.samples.slice(i, i + many), at: (i * t.step) / t.scale });
    order.push(...t.chunks);
  }
  order.sort((a, b) => a.at - b.at);

  const track = (t) => {
    const sound = t.id === 2;
    const keys = t.samples.flatMap((s, i) => (s.key ? [i + 1] : []));
    const runs = t.chunks.flatMap((c, i) => (i && t.chunks[i - 1].samples.length === c.samples.length ? [] : [[i + 1, c.samples.length, 1]])).flat();
    const entry = sound
      ? box("mp4a", Buffer.alloc(6), u16(1), u32(0, 0), u16(2, 16, 0, 0), u32(t.rate * 65536), esds(t.config, t.bitrate))
      : box("avc1", Buffer.alloc(6), u16(1), Buffer.alloc(16), u16(t.width, t.height), u32(0x480000, 0x480000, 0), u16(1), Buffer.alloc(32), u16(24, 0xffff), box("avcC", t.config));
    const all = t.samples.length * t.step;
    return box("trak",
      box("tkhd", u32(3, 0, 0, t.id, 0, Math.round(seconds * CLOCK), 0, 0), u16(0, 0, sound ? 0x100 : 0, 0), UNIT, u32(sound ? 0 : t.width * 65536, sound ? 0 : t.height * 65536)),
      box("edts", box("elst", u32(0, 1, Math.round((t.length / t.scale) * CLOCK), t.skip, 0x10000))),
      box("mdia",
        box("mdhd", u32(0, 0, 0, t.scale, all), u16(0x55c4, 0)),
        box("hdlr", u32(0, 0), Buffer.from(sound ? "soun" : "vide"), Buffer.alloc(12), Buffer.from(sound ? "sound\0" : "video\0")),
        box("minf",
          sound ? box("smhd", u32(0, 0)) : box("vmhd", u32(1, 0, 0)),
          box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
          box("stbl",
            box("stsd", u32(0, 1), entry),
            box("stts", u32(0, 1, t.samples.length, t.step)),
            ...(sound ? [] : [box("stss", u32(0, keys.length, ...keys))]),
            box("stsc", u32(0, runs.length / 3, ...runs)),
            box("stsz", u32(0, 0, t.samples.length, ...t.samples.map((s) => s.data.length))),
            box("stco", u32(0, t.chunks.length, ...t.chunks.map((c) => c.start ?? 0)))))));
  };
  const moov = () => box("moov", box("mvhd", u32(0, 0, 0, CLOCK, Math.round(seconds * CLOCK), 0x10000), u16(0x100, 0), u32(0, 0), UNIT, Buffer.alloc(24), u32(3)), ...tracks.map(track));
  const ftyp = box("ftyp", Buffer.from("isom"), u32(512), Buffer.from("isomiso2avc1mp41"));
  let at = ftyp.length + moov().length + 8;
  for (const c of order) { c.start = at; at += c.samples.reduce((n, s) => n + s.data.length, 0); }
  return Buffer.concat([ftyp, moov(), box("mdat", ...order.flatMap((c) => c.samples.map((s) => s.data)))]);
}
