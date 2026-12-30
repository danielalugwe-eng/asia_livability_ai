# Platform review

A review agent goes through every section of the live site, in menu order. It films each check, takes a screenshot as
evidence, and fills in a checklist.

- **[Watch the demo](demo.mp4)**: the whole review in about a minute. GitHub plays it in the page.
- **[See the checklist](CHECKLIST.md)**: every check, what was expected, what was seen, and its screenshot.
- **[Read the agent's verdict](AGENT_VERDICT.md)**: a separate AI looked at the evidence and tried to find faults in it.

| Folder or file | What it holds |
|---|---|
| `videos/` | One short video for each section |
| `screenshots/` | One picture for each check |
| `review.mjs` | The review itself: the sections, the steps and the checks |
| `recorder.mjs`, `video.mjs` | Do a step and film it; zoom in and write the MP4 |
| `AGENT.md` | The review agent's instructions |

The videos are speeded up and waiting time is cut. Real loading is slower. The phone is simulated.

## Run it again

It needs Node and the packages of the site, and nothing else. From the main folder:

```powershell
npm.cmd --prefix web ci
npx.cmd --prefix web playwright install chromium
node platform-review/review.mjs
```

It takes about three minutes and replaces the old videos, screenshots and checklist. Give another address to review a local
build: `node platform-review/review.mjs http://localhost:4173/`. It ends with an error if a check fails.

Then ask an AI agent to follow `AGENT.md`, so that someone other than the program looks at the pictures.
