# Storyboard: Asia Livability ad, first cut

58.6 seconds, 1920 × 1080, 30 pictures a second. Script: Version B in [MARKETING.md](../MARKETING.md). The words of the voice stand below the picture, so they cover nothing. Exact times: [cues.json](cues.json). Filmed at `https://asia-livability.vercel.app/`.

| # | Starts | Page | What moves, and where the camera goes | Words, spoken and shown |
|---|---|---|---|---|
| 1 | 0.0 | `/` | The globe turns; the camera moves back from it | Are you looking to tour Asia, or move there? |
| 2 | 4.0 | `/` | To "47 countries and territories", then down; the hand presses "Check my list" | Here are forty-seven countries and territories. So where do you start? |
| 3 | 9.0 | `/#/find/check` | Da Lat, Chiang Mai and Bandung are typed; "Check these places" | Got names from a friend, or a video? Paste up to ten. |
| 4 | 13.1 | same | Past the limits to the answers; stops on why Chiang Mai does not fit. Sources in small print | Each one is checked against your limits, and you see why. |
| 5 | 17.2 | `/#/find` | "Environment" slides up; down to the three countries, For and Against | Too many choices? Get three countries, with reasons for, and against. |
| 6 | 22.1 | `/#/country/JPN` | Himeji Castle with its credit, then Culture tips | Worried about local manners? Read the culture tips before you pack. |
| 7 | 26.8 | `/#/travel` | "Bali" is typed and chosen | Curious about one city, or one island? |
| 8 | 30.1 | same | Usual weather with "Estimated", airports, then up to the travel advice | See its usual weather by month, nearby airports, and travel advice. |
| 9 | 35.2 | `/#/money` | Closer to the calculator; the hand goes to the amount | Wondering what your dollars are worth? |
| 10 | 38.1 | same | 50 is typed, the result changes; then the date of the rate is marked | Type an amount. See it in local money, with the date of the rate. |
| 11 | 42.9 | `/#/country/VNM` | The score of Viet Nam, closer, then its year | No account. Nothing to pay. And every score shows its year. |
| 12 | 47.9 | `/` | The globe again, the camera moves in | Asia Livability. Know before you go. |
| 13 | 51.7 | End card | The pin drops, the name appears, then the address and the small print | Start at asia-livability.vercel.app. |

**Make it again:** `node make-ad.mjs` in this folder. It uses any music in `../music/`: one file, or one file for each stem. In `settings.json`, `beat.tempo` and `beat.firstBeat` move the cuts to the beat, and `music.stems` sets the volume of each stem, for example `"drums": { "volume": -3, "changes": [{ "from": 0, "to": 9, "volume": -60 }] }`. If the cuts have not moved, `node make-ad.mjs --sound` adds new music without filming again.
