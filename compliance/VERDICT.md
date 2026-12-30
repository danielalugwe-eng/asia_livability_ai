# Verdict of the ethics and compliance agent

**Accepted.** Date: 2026-12-30, second look. Checked by an AI agent, not by a lawyer or a human.

This covers the texts in `care.json`, `culture.json`, `life.json` and `food.json`, the BGD analysis, and the screens `Care.tsx`, `Food.tsx` and `Method.tsx`, as they stood at 12:52 on that day. A later change to a text needs a new look.

The first look found 31 faults that had to be fixed (4 in the code, the shared words and other files, and 27 in country texts). All 31 are fixed. Of the 16 smaller points, 15 are done.

## Must fix before release

Nothing is open.

## Could be better (does not stop the release)

1. **CHN, PRK and SGP, order of the lines** (`web/public/data/care.json`). "Local law" names detention, very heavy punishment and the death penalty, but it stands behind lines such as "Payments". The map card shows two lines and the compare page one, so it does not show there for CHN and PRK, and for SGP only on the map card. Better: put "Local law" first in these three countries. The words stay the same.
2. **GEO, order of the lines** (`web/public/data/care.json`). Better: put "Protests" before "Drinks" and "Taxis", for the same reason.
3. **OMN, Fitness** (`web/public/data/life.json`). It names the smaller, negative share, while SAU names the positive one. The source must be read before it is turned round.
   - Now: "In a 2025 national health survey, about 29% of Omani adults moved less than the advised 150 minutes a week."
   - Better, if the source agrees: "In a 2025 national health survey, about 71% of Omani adults moved for at least the advised 150 minutes a week."

## Histories (approved by the owner earlier; not part of the verdict)

No history insults a people. Two points on equal treatment are open for the owner:

- **SAU** (`web/public/data/countries/SAU.json`): "the government has made limited social reforms" judges. Better: "the government has made some social reforms."
- **BHR, KWT and QAT** name the attacks of 2026, but **ARE, OMN and SAU** do not, although their care texts do. Treat them the same, with a source.

## What was checked

- Every agreed new text was compared with the files by a script, and the care and culture texts were read again.
- The two shared sentences are the same in all 47 countries, and no care text is longer than 200 characters.
- The map card and the compare page now leave out the two shared lines, so conflict, landmines and methanol show there again.
- `tests/test_fair_words.py`: 9 passed.
- `food.json` and the histories were read in full at the first look.

## What was not checked

- This agent did not open the source pages. The coordinator reports that GOV.UK confirmed these lines on 2026-12-30: methanol, the motorbike, headscarf and death sentence lines for Iran, and kidnapping in the Beqaa Valley. The other kidnapping and detention lines were compared only with the text before the rewrite.
- The ad in `docs/campaign/`, which has changed too and needs its own look before it is published.
- The other screens, the photos, and the site in a browser.
