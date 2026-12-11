# SAFEAI website

Live: https://www.uasafeai.com
Root domain: https://uasafeai.com (redirects to www)
Vercel fallback: https://uasafeai.vercel.app

Static website for the University of Arizona SAFEAI club. Public assets are in `dist/`. No dependency installation or build is needed to serve it. Run `node preview.mjs [port]` for a local preview (default http://127.0.0.1:4173); it serves everything in `dist/`.

## Meetings and links

General meetings are Fridays at 5 PM in ECON 307 during the fall and spring semesters. The `TERMS` list near the bottom of `dist/index.html` holds each semester's first and last day of classes and its "no classes" holidays and recesses, copied from the University of Arizona academic calendar (https://catalog.arizona.edu/calendar). It covers Fall 2026 through Spring 2028. A Friday is a meeting day when it falls between those dates and outside every holiday or recess, so Thanksgiving, spring recess, reading days, finals, winter session and summer are skipped automatically. `firstMeeting` can push a term's first meeting later than its first Friday (Fall 2026 starts on Sep 11).

The hero line and "What we do" show the next meeting's actual date ("Today" on the day itself, "Meetings resume" between semesters), and "Add to calendar" downloads every remaining meeting of the current semester. Two more lists handle club-specific changes:

```js
const TOPICS = { '2026-09-25': 'Topic for that Friday' };   // shown under the next meeting date
const NO_MEETING = [ '2026-10-30' ];                          // a Friday the club cancels itself
```

When the university publishes the 2028-2029 calendar, add Fall 2028 and Spring 2029 to `TERMS`. Add `?now=2026-12-05` to the URL to preview the page as of another date.

Links used on the page: mailing list (the Google Form that used to be called the interest form), the reading group interest form, and Instagram @ua_safeai. One-on-one guidance points people to Instagram messages.

## Painted redesign (branch `design/painted-redesign`)

Every picture on the page is painted by code in `art/`. There are no photographs, downloaded images or image generators. The copy, the links and the meeting logic are unchanged from `main`.

What is on the page:

- Hero: a lighthouse on a headland, pinned for one screen of scrolling. It is painted twice with the same brush strokes, once at dusk and once after dark, and the page fades from one to the other as it scrolls. The lamp's two beams turn slowly the whole time. The side the words sit on is shaded so they stay readable at dusk, the painting's lightest moment. Clicking the painted lighthouse turns the lamp once, quickly; clicking the logo still sweeps its beams.
- What we do: three small studies (the keeper's cottage with its lights on, a book beside a lantern, two boats keeping company).
- What we talk about: a panel of night sky with a small, sparse painted neural network whose threads are left broken, dry-brushed and stopping short of the nodes, one path through it traced in warm light.
- Join: the headline beside the three link rows, then the same coast at sunrise (the town under the lighthouse) as the page's last picture, so the links come before it.
- Buttons sit on single brush strokes and the dividers are dry-brush lines.

Type is Young Serif for headings and Schibsted Grotesk for text, from Google Fonts; the wordmark stays Arial Bold. `--paper` in `dist/index.html` must stay equal to `PAPER` in `art/engine.js`: it is the ground colour every painting leaves bare at its ragged edges. Visitors who prefer reduced motion get the dusk painting, unpinned, with still beams.

### How the art is made

`art/engine.js` is a stroke-based painter. A scene lists layers from back to front; each layer has a mask, a colour function and a direction field, and is covered in passes of brush strokes, large ones first. A stroke is a bundle of bristles (thin lines of slightly different colour with ragged ends). The same bristles are drawn into a height map, which is lit from the upper left at the end to give the paint its relief. The scenes are in `art/scenes/`:

| File | Paints |
|---|---|
| `10-hero.js` | `hero-{desk,phone}-{dusk,night}.webp`, `beam.webp`, `og.jpg` |
| `20-night.js` | `night-{desk,phone}.webp` (the sky panel), `network-{desk,phone}.webp`, `network-{desk,phone}-{0..3}.webp` |
| `30-dawn.js` | `dawn-{desk,phone}.webp` |
| `40-brush.js` | `stroke-*.webp` (buttons), `rule-*.webp` (dividers) |
| `50-spots.js` | `spot-{meetings,reading,guidance}.webp` |

To repaint, run `node art/render.mjs` (everything) or `node art/render.mjs hero` (scenes whose name starts with "hero"). Add `--scale .5 --out some/folder` for a quick half-size proof. It needs Playwright, because the painting runs on a canvas in a headless browser; set `PLAYWRIGHT` to its folder if it is not installed here. The output is deterministic: the same code paints the same picture. If you move the lighthouse in `10-hero.js`, update `--lamp`, `--lx` and `--bw` on `.scene` in `dist/index.html` (the script prints the layout), since the beams are placed over the lamp with them.

Page weight: about 0.6 MB for the first screen on a phone and 1.0 MB for the whole page; about 1.7 MB in total on a desktop.

## September 22 redesign

Club colors (navy `#17233F`, cream `#F3F2EA`, teal `#5FC4AF`) on a visible six-column grid. On scroll, the letters S-A-F-E-A-I lock into their columns one at a time, then close up into one word and fly into the header, where they become the wordmark, while "How do we make AI go well?" grows to fill the screen. The header stays fixed with a "Mailing list" button. "What we do" sits on cream as three bordered cells (general meetings, reading group, one-on-one guidance), and the join section is teal with full-width link rows. Motion is skipped for visitors who prefer reduced motion. Type is Schibsted Grotesk from Google Fonts; the wordmark stays Arial Bold. `styles.css` was removed because all styles are now in `index.html`.

The lighthouse is copied unchanged from the canonical supplied brand asset. Club details and September 18, 2026 meeting information come from the existing SAFEAI Linktree kit. The meeting label changes to “Past meeting” after September 18 in Arizona. Update the event when the next meeting is announced.

Deployment: Vercel project `uasafeai`, team `huntslop`, account `hdelauer-9144`. Dashboard: https://vercel.com/huntslop/uasafeai . Vercel Web Analytics is wired in `dist/index.html` (`/_vercel/insights/script.js` plus custom click events via `window.va`): toggle **Analytics → Enable** in the Vercel dashboard once deployed to start recording visits, referrers, locations, devices, and clicks. Uploaded `safeai-deploy.zip` through Vercel Drop to Deploy. The ZIP contains the three files in `dist/` at its root. `vercel.json` supports deploying this directory with the Vercel CLI. The older `ua-safeai` deployment belongs to the user's friend and was left untouched; do not deploy updates there.

## Domain research — September 17, 2026

Vercel live availability check:
- safeai.com — unavailable
- uasafeai.com — available, $11.25 for one year; preferred club-specific choice
- safeaiua.com — available, $11.25 for one year
- safeaiua.org — available, $8.49 for one year
- safeaiproject.org — available, $8.49 for one year

The user purchased uasafeai.com through Porkbun for $11.08 for one year; the cart showed estimated renewal of $11.08. Domain management shows expiration September 17, 2027. No paid hosting or email extras were added.

Both uasafeai.com and www.uasafeai.com are associated with the Huntslop project. Root redirects to www with HTTP 308. Porkbun DNS was changed using the exact values from Vercel:
- Root A record: 216.198.79.1 (replaces the default Porkbun ALIAS parking record).
- www CNAME: 4a7405fea43832e6.vercel-dns-017.com (replaces the default wildcard parking record).
- TTL: 600 seconds. Existing mail forwarding and TXT records were preserved.

## Checks

- September 18, 2026: https://uasafeai.com successfully redirects to https://www.uasafeai.com/ and renders the SAFEAI website over HTTPS without a certificate warning.
- Local HTTP response: 200.
- Production Vercel deployment: READY.
- Production page loads in the browser with the original lighthouse asset.
- Narrow-screen layout checked for horizontal overflow.
- Join SAFEAI opens the real SAFEAI Interest Form without requiring a login to view it.
- Fonts load from Google Fonts with system fallbacks.

## September 18 design revision

Replaced promotional slogans, numbered topic cards, oversized sans-serif headings, and decorative orbit graphics with a simple editorial club page inspired by Tucson Effective Altruism. Retains the supplied lighthouse, actual meeting details, interest form, and Instagram. Uses system fonts without external font requests. Local asset references, section anchors, inline JavaScript syntax, and HTTP response checked.

Published the September 18 revision to production: dpl_HXRfvCeUZWagZYhiSrDxpmVKEc5t, READY, aliased to https://www.uasafeai.com. The local directory is now linked to huntslop/uasafeai through Vercel CLI; future updates use `vercel deploy --prod --yes --scope huntslop` from this directory. Keep `.env.local` and `.vercel/` ignored. The CLI login is the user's hdelauer-9144 account.
