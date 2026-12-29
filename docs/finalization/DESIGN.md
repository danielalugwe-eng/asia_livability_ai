# Design

Brief by a design strategist agent on 2026-12-29, built the same day. The code is the detailed record:
`web/src/styles.css` (colours, spacing, motion), `web/src/lib/colour.ts` (score colours) and
`web/src/screens/Globe.tsx` (light, sea, camera).

**Idea: a lamplight atlas.** A dark sea at dusk. Each country in Asia is a raised tile that gets lighter and taller as
its score rises. The rest of the world is there, but muted and flat.

## Five dimensions

| Dimension | Shown by |
|---|---|
| 1 and 2: place | Position on the globe |
| 3: overall score | Height, from zero |
| 4: any topic | Colour, in six steps. Lighter is always better |
| 5: time | The play button, from 2000 to the newest year |

## Projects on GitHub that shaped it

Stars and dates were read from GitHub on 2026-12-29. Ideas were taken from the first three. No code was copied from
them, and no new package was installed.

| Project | Licence | Used for |
|---|---|---|
| vasturiano/three-globe (1,676 stars) | MIT | Raised, curved countries and the glow around the globe |
| pqoqubbw/icons (8,464 stars) | MIT | Small icon movements |
| satnaing/shadcn-admin (17,484 stars) | MIT | Layout with one bar for navigation |
| lucide-icons/lucide (26,842 stars) | ISC | Icon shapes, copied with the licence notice |

Rejected: react-bits and animate-ui (licence bars resale), Aceternity (limits on sharing), OWID Grapher (no reuse
allowed), COBE (cannot raise countries), and libraries that need a different styling system.

## Rules

- Colour always means score. Topics have their own icon colours, never without the icon and the name.
- The darkest score colour has at least 3:1 contrast with the sea as drawn on screen.
- Icons move once when reached, never in a loop. With reduced motion, nothing moves and Play becomes "Next year".
- Every number on the globe is also in a table.

## Changed from the brief

Blocks are a little taller (7% of the globe's radius, not 5%), because heights were hard to see from far away.
All six screens fit in the phone bar, so there is no "More" menu. The heading font stays the system font.
