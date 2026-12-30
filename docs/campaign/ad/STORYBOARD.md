# Storyboard: Asia Livability ad, second cut

75.2 seconds, 1920 × 1080, 30 pictures a second. Script: Version B in [MARKETING.md](../MARKETING.md), with three more scenes that the owner asked for (9, 12 and 13). The words of the voice stand below the picture, so they cover nothing. Exact times: [cues.json](cues.json). Filmed at `https://asia-livability.vercel.app/`.

| # | Starts | Page | What moves, and where the camera goes | Words, spoken and shown |
|---|---|---|---|---|
| 1 | 0.0 | `/` | The globe turns; the camera moves back from it | Are you looking to tour Asia, or move there? |
| 2 | 4.1 | `/` | To "47 countries and territories", then down; the hand presses "Check my list" | Here are forty-seven countries and territories. So where do you start? |
| 3 | 9.0 | `/#/find/check` | Da Lat, Chiang Mai and Bandung are typed; "Check these places" | Got names from a friend, or a video? Paste up to ten. |
| 4 | 13.3 | same | Past the limits to the answers; stops on why Chiang Mai does not fit. Sources in small print | Each one is checked against your limits, and you see why. |
| 5 | 17.4 | `/#/find` | "Environment" slides up; down to the three countries, For and Against | Too many choices? Get three countries, with reasons for, and against. |
| 6 | 22.3 | `/#/country/JPN` | Himeji Castle with its credit, then Culture tips | Worried about local manners? Read the culture tips before you pack. |
| 7 | 27.0 | `/#/travel` | "Bali" is typed and chosen | Curious about one city, or one island? |
| 8 | 30.2 | same | Usual weather with "Estimated", airports, then up to the travel advice | See its usual weather by month, nearby airports, and travel advice. |
| 9 | 35.1 | `/#/travel` | London Heathrow and Bangkok are typed; the distance and the estimated time are marked, with "This does not mean a direct flight exists" in view | How far is the flight? Choose two airports, and see the distance and the time. |
| 10 | 40.6 | `/#/money` | Closer to the calculator; the hand goes to the amount | Wondering what your dollars are worth? |
| 11 | 43.3 | same | 50 is typed, the result changes; then the date of the rate is marked | Type an amount. See it in local money, with the date of the rate. |
| 12 | 48.2 | `/#/country/THA` | Money and cost of living: what costs $100 in the US, then the cheapest healthy food | What does life cost there? See prices next to the US, and the cost of healthy food. |
| 13 | 54.2 | same | Som tam with its photo credit, then down to the advice about tap water | And what will you eat? See local dishes, and if the water is safe to drink. |
| 14 | 59.6 | `/#/country/VNM` | The score of Viet Nam, closer, then its year | No account. Nothing to pay. And every score shows its year. |
| 15 | 64.6 | `/` | The globe again, the camera moves in | Asia Livability. Know before you go. |
| 16 | 68.4 | End card | The pin drops, the name appears, then the address and the small print | Start at asia-livability.vercel.app. |

**Make it again:** `node make-ad.mjs` in this folder. It uses the music named in `settings.json`: one file, or a folder with one file for each stem. The song is not in this repository: download "Acacia Sunbreak" by FreeVibeVault (CC BY 4.0) from <https://freevibevault.com/genre/amapiano> and save it as `../music/acacia-sunbreak.mp3`. Its drums start with shot 3, and most cuts stand on a beat. Keep its credit on the last picture and in every post. In `settings.json`, `beat.tempo` and `beat.firstBeat` move the cuts to the beat, and `music.stems` sets the volume of each stem, for example `"drums": { "volume": -3, "changes": [{ "from": 0, "to": 9, "volume": -60 }] }`. If the cuts have not moved, `node make-ad.mjs --sound` adds new music without filming again.
