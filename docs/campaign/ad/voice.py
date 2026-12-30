# Speaks each line into its own sound file with the free Kokoro voice. Called by timing.mjs.
import json, os, re, sys
import numpy as np
import soundfile
from kokoro_onnx import Kokoro


def breathe(sound, rate, breaks, wanted):
    """Kokoro reads on after a question. This makes the longest silences, one for each sentence end, as long as wanted."""
    step = rate // 100
    quiet = [abs(sound[i:i + step]).max() < 0.012 for i in range(0, len(sound), step)]
    runs, begin = [], None
    for i, q in enumerate(quiet + [False]):
        if q and begin is None:
            begin = i
        if not q and begin is not None:
            if begin > 0 and i < len(quiet):
                runs.append((i - begin, begin))
            begin = None
    longest = sorted(runs, reverse=True)[:breaks]
    for length, begin in sorted(longest, key=lambda r: -r[1]):
        more = int(wanted * rate) - length * step
        if more > 0:
            middle = (begin + length // 2) * step
            sound = np.concatenate([sound[:middle], np.zeros(more, sound.dtype), sound[middle:]])
    return sound, [(round(b / 100, 2), round(l / 100, 2)) for l, b in longest]


job = json.load(open(sys.argv[1], encoding="utf-8"))
voice = Kokoro(os.path.join(job["model"], "kokoro.onnx"), os.path.join(job["model"], "voices.bin"))
for line in job["lines"]:
    sound, rate = voice.create(line["say"], voice=job["name"], speed=job["speed"], lang=job["language"])
    sound, found = breathe(sound, rate, len(re.findall(r"[?.] ", line["say"])), job["sentencePause"])
    print("Spoken:", line["say"], "| breaths (at, natural length):", found)
    soundfile.write(line["file"], sound, rate, subtype="FLOAT")
