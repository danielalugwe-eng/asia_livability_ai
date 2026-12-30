# Brand identity: Asia Livability

30 December 2026. Drawn and written by an AI as brand strategist. It builds on [BRAND.md](BRAND.md). The first three ideas are in [logo/options.png](logo/options.png). The owner chose the first and asked for a better version: [logo/improved.png](logo/improved.png) shows before and after.

## 1. The logo

**The idea:** a map pin sits in a slot in the globe that was cut to its shape: a place that fits. Three curved lines make the disc a globe, and the pin stands in the middle. No flag, border or country is shown, so only the name says "Asia".

| File in `logo/` | Use |
|---|---|
| `logo-dark.svg` | Main version, for dark backgrounds |
| `logo-light.svg` | White paper and light pages |
| `mark.svg` | The mark alone, on dark |
| `mark-one-colour.svg` | Stamps, print, one ink. Black by default; placed directly in a page, it takes the text colour |
| `app-icon.svg` | Browser tab and app icon |
| `logo-dark-ai.svg` | Only if the owner wants "AI" in the name |

The lettering is drawn as lines in the files, so it needs no font and has no font licence.

The globe's lines hide by themselves at 28 px high or less (40 px for `app-icon.svg`), because they would only blur. This works when the file is used as a picture (`<img>` or tab icon). If you paste the SVG code into a page, the lines stay.

**"AI" in the name? I recommend no.** The scores come from fixed formulas, and "AI" could make people expect a chatbot. The site and its address also say "Asia Livability". Claude's part in the work is already explained in the README.

- **Clear space:** on every side, at least a quarter of the mark's height.
- **Smallest size:** full logo 24 px high; mark 16 px; full logo with "AI" 40 px high.

| Do | Don't |
|---|---|
| Use the files as they are | Redraw, stretch, tilt or add a shadow or glow |
| Put it on a plain, calm area | Put it on a photo or the moving globe without a dark panel |
| Keep the pin orange, or use one colour for all | Give the pin a score colour, a flag or a tick |

## 2. Colours

The first eight colours are already on the site. The number is contrast on the main background: words need at least 4.5, large signs at least 3.

| Colour | Job | Contrast on `#081820` |
|---|---|---|
| `#081820` deep sea | Background; dark ink on white | 18.1 on white |
| `#0f2430` | Panels and caption boxes | Not for words |
| `#17323f` | Raised or selected parts | Not for words |
| `#2b4c59` | Thin decorative lines | 2.0, never for words |
| `#eef4f2` shell | Main words, the globe in the logo | 16.2 (14.3 on panels, 12.1 on raised) |
| `#b4c7ca` mist | Second line | 10.3 (9.1 on panels, 7.6 on raised) |
| `#ff9466` coral | The pin, the main button, one key word | 8.3 (7.4 on panels, 6.2 on raised) |
| `#ffb08c` | Links | 10.2 (9.0 on panels, 7.6 on raised) |
| `#c2501f` burnt coral, **new** | The coral on white only | 4.7 on white |

- **Why one new colour:** coral on white has a contrast of only 2.2, too weak to see well.
- Words on a coral button are `#1d0e07` (8.7).
- In the logo, coral against the globe is only 1.9. The dark gap separates them, so never fill the gap or the lines.
- The score colours on the map, blue to pale yellow, belong to data. Do not use them as decoration.

## 3. Type, icons and movement

- **Type:** the device's own font (`system-ui`), as now. It is free and needs no download. Titles 650, text 400, sentence case. In the film use Segoe UI. The logo lettering is for the logo only.
- **Icons:** Lucide, as now: line icons with round ends. One icon beside a word, never instead of it. Do not use the logo as a button icon.
- **Movement:** one thing at a time, once, never in a loop. Use the site's curve, `cubic-bezier(.2, .8, .2, 1)`, for 160 to 420 ms on the site, and up to 900 ms in the film. When a reader asks for less motion, show the final picture at once.
- **The logo's own movement:** the globe is there first. The pin drops from above into its slot and stops, with no bounce. Then the name fades in.

## 4. In the ad

| Part | Look |
|---|---|
| Opening | The site's 3D globe and the question. No logo yet, so the question comes first |
| Captions | Segoe UI semibold, `#eef4f2`, in a `#0f2430` box with 10 px corners. At most one word in coral. At most two lines |
| Small mark | Optional: `mark.svg` in a top corner, only where it hides no warning, date or source |
| End card | `#081820`. The pin drops in, then `logo-dark.svg`, then "Know before you go." in `#eef4f2`, the address in coral, and the small print in `#b4c7ca` |

## 5. On the site: suggested changes, not made

1. **Tab icon:** replace `web/public/icon.svg` with `app-icon.svg`. `index.html` needs no change: it already points to that file, and its `theme-color` is right.
2. **Header:** copy `logo-dark.svg` to `web/public/`. In `App.tsx`, change the content of `<p className="brand">` to `<img src="./logo-dark.svg" alt="Asia Livability" width="198" height="32" />`.
3. **`styles.css`:** replace the line `.brand .icon { color: var(--accent); }`, which is then unused, with `.brand img { border-radius: 0; }`, because the site rounds the corners of every picture.
4. **Afterwards:** run the browser tests, and look at a 320 px wide phone. Print is not affected, because the site hides its header there.

## 6. Not checked

- **Trademark:** no search was done for the name, the tagline or the mark. Pins with globes are common in travel and map logos, so search before registering it or using it to sell anything.
- **People:** nobody has been asked what they see in it.
- **Screens:** it was viewed only in Chromium on Windows, at 16, 32, 64 and 512 px (the two ideas not chosen only up to 230 px). Not on paper, on a phone or in other browsers.
