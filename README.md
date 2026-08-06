# Amazônia Açaí — Interactive Scroll-World

Single-page marketing site for **Amazônia Açaí**, a mobile Brazilian açaí van
running San Francisco → San José, built on the `scroll-world`
concept: page scroll is bound directly to video playback time, with narrative UI
cards floating above the scrubbing background.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Framer Motion

---

## Quick start

```bash
npm install
npm run dev      # http://localhost:3000
```

```bash
npm run build    # production build
npm run start    # serve the build
npm run typecheck
npm run lint
```

Deploy to Vercel: push the repo and import it. Zero configuration required.

---

## Architecture

```
├── package.json
├── tailwind.config.js
├── next.config.js
├── tsconfig.json
├── public/
│   └── assets/              # scroll_optimized.mp4 + poster.jpg go here (optional)
├── video/
│   ├── SCENE-PROMPTS.md     # dive prompts + the seam rule
│   ├── DIVE-D-PROMPT.md     # the finale dive brief
│   ├── extract-seam-frame.sh
│   └── build-scroll-video.sh
└── src/
    ├── app/
    │   ├── layout.tsx       # fonts, metadata, JSON-LD Restaurant schema
    │   ├── page.tsx         # composition + catering modal state
    │   ├── globals.css      # design tokens, .glass / .btn-* primitives
    │   └── api/catering/route.ts   # lead intake endpoint
    ├── components/
    │   ├── Navbar.tsx       # fixed glassmorphism nav + mobile sheet
    │   ├── ScrollCanvas.tsx # the scroll → video.currentTime engine
    │   ├── ScrollOverlays.tsx  # 4 sticky scenes over 820vh
    │   ├── MenuSection.tsx  # $16 / $32 cards + bowl builder
    │   ├── RouteMap.tsx     # animated Bay Area van route, 9 AM → 6 PM
    │   ├── CateringModal.tsx   # lead-gen form, focus-trapped
    │   ├── FooterStage.tsx  # berry-field closing shot
│   └── Footer.tsx       # offers + site footer
    └── data/
        └── menuData.ts      # single source of truth, fully typed
```

### `ScrollCanvas` — the engine

- One `requestAnimationFrame` loop owns all DOM mutation. Scroll listeners only
  write a number to a ref, so scrolling stays on the compositor thread.
- `video.currentTime` is **lerped** toward the target (`LERP = 0.12`) rather than
  snapped. This masks decoder latency and produces the smooth scrub feel.
- The loop **parks itself** once the delta drops below `EPSILON` and wakes on the
  next scroll event — no idle CPU burn.
- `prefers-reduced-motion` disables the lerp (instant snap) and stops the ambient
  fallback animation.

**The video is built and installed.** `public/assets/scroll_optimized.mp4` —
35.6s, 1280×720, 20fps, all-intra (every frame a keyframe), 17.0 MB. Four AI
dives — rainforest → blender → finished cup → floating hero shot — crossfaded,
with the generator's corner watermark removed via `delogo`.

**If the video is ever missing**, `ScrollCanvas` falls back to a procedurally
animated açaí-gradient canvas that is also driven by scroll. The site never
renders a black hole.

#### Asset cache-busting — do not remove this

`next.config.js` serves `/assets/*` with
`Cache-Control: public, max-age=31536000, immutable`.

`immutable` is a **promise** to the browser: these bytes will never change, so
do not revalidate — not on refresh, not on navigation, not for a year. That is
only true for URLs containing a content hash. On a stable filename it means a
re-encoded video is permanently invisible to anyone who already loaded the page,
and no amount of normal refreshing fixes it. (This bit us going from three dives
to four: every code change shipped, but the browser kept serving the old 28.8s
mp4 from cache.)

`scripts/stamp-assets.mjs` hashes each large asset and writes
`src/data/assetVersions.ts`; `ScrollCanvas` appends `?v=<hash>`. It runs
automatically via `predev` and `prebuild`, so the URL changes whenever the bytes
do and `immutable` becomes an honest promise. Run it manually with `npm run stamp`.

**To rebuild or replace it**, see `/video/`: `SCENE-PROMPTS.md` and
`DIVE-D-PROMPT.md` have the dive prompts and the seam rule, `extract-seam-frame.sh` chains one clip into the
next, and `build-scroll-video.sh` stitches and encodes into `public/assets/`.

### `ScrollOverlays` — the narrative

Four scenes across an **820vh** runway, rendered inside a single sticky viewport
so cards cross-fade instead of pushing each other. Ranges are tuned to the actual
footage — the gaps land on the video's crossfades, so the frame is empty exactly
when the camera changes scene.

| Range       | Footage           | Scene                            |
| ----------- | ----------------- | -------------------------------- |
| 0 – 22.5%   | Rainforest canopy | **The Harvest**                  |
| 26.5 – 49%  | Blender vortex    | **The Blend**                    |
| 53 – 74.5%  | Cup on the counter| **The Bowl**                     |
| 79 – 100%   | Floating hero shot| **The Cup** + pricing and CTA    |

Copy is left-anchored throughout, editorial style — no card, just a directional
scrim. Dive D composes the cup dead-centre, so `ScrollCanvas` eases a 4% rightward
framing nudge in over the finale to clear the text. (The scale must exceed
1 + 2×shift or the translate exposes a bare edge.)

The scrim is **adaptive**: near-black on the street scenes, switching to a
narrower purple wash for the finale — Dive D ends on a light cream-to-mauve
backdrop, so cream type needs a guaranteed dark bed on the left, but a full-width
black scrim would kill the clean product shot on the right.

**Pacing knob:** the `h-[820vh]` class on the section is the only thing that
controls scrub speed. Runway ÷ video duration = scroll per second of footage —
currently ~20vh per second of footage.

`ScrollCanvas` and `ScrollOverlays` both measure against this same section
(`#our-acai`), which is what keeps the cards and the footage locked together.

Boundaries live in `scrollScenes` in `src/data/menuData.ts` — edit there, not in
the component. The gaps between ranges sit on the video's crossfades, so the
frame is empty exactly when the camera changes scene.

Progress is measured against the section (`useScroll({ target })`), not the whole
document, so the scenes always resolve inside their runway regardless of how much
content sits below.

On screens under `lg` the copy pins to the bottom of the stage; above `lg` it
anchors to the left sixth.

A named rail on the right mirrors the nav: the active scene's label shows as a
chip and the matching nav item lights up. Clicking either — or a rail dot —
seeks to that scene's position on the runway. `ScrollOverlays` broadcasts the
active scene on an `acai:scene` event; `Navbar` listens and dispatches
`acai:jump-scene` back.

---

### `RouteMap` — the van's day

A single rAF loop advances a clock from hour 9 to hour 18. The van's position is
**not** a linear walk along the road: each stop declares both a clock time and a
position `t` on each highway, and the component piecewise-lerps between them — so
the van is genuinely at Palo Alto at 1:00 PM, and it slows through the dense
mid-Peninsula stretch the way real traffic does.

- Coastlines and both highways are real geography, projected from lat/lon onto a
  900×760 viewBox. All paths are dense polylines (no `Q`/`T` curve commands),
  which renders identically everywhere and keeps `getPointAtLength()` exact.
- `getPointAtLength()` converts `t` to x/y; sampling a second point just ahead
  gives the heading, so the van banks into curves.
- Land is painted everywhere and the two water bodies are cut out as closed
  polygons. Filling each landmass instead needs open paths closed against canvas
  corners, which self-intersects and fills wrong.
- Stop labels are **HTML chips**, not SVG `<text>`. The map container is given
  the viewBox's exact aspect ratio, so SVG user units map linearly onto container
  percentages and the chips land on the same coordinates as the markers — with
  real font rendering and readable backdrops.
- Toggle US-101 / I-280, play/pause, scrub the timeline, or click any stop or
  chip to jump. Honours `prefers-reduced-motion`.

⚠️ **The schedule is a placeholder.** Times and stops in `routeStops` are a
plausible day, not the real route. Replace them before launch.

### Responsive architecture

See `RESPONSIVE-BRIEF.md` for the full self-critique. Three rules keep it working
at any viewport rather than at a list of breakpoints:

**1. Positioning and animation live on different elements.** Framer Motion writes
`transform` as an inline style, and inline styles beat class styles — so an
element carrying both a Tailwind `-translate-x-1/2` and an animated `y` silently
loses the translate and renders with its left edge on the centre line. That is
what pushed the mobile cards off the right of the screen. Every animated node is
now a static wrapper (position/inset/centring) around a `motion` child (opacity,
y, scale, filter). A guard in the verification pass greps for violations.

**2. Type is sized against both axes.** A 13" laptop is not a *narrow* screen, it
is a *short* one — ~690px. Sizing off `vw` alone knows nothing about that.

```css
--fs-hero: clamp(2.25rem, min(12vw, 16vh), 9rem);
```

**3. Cards reflow, they never scroll or clip.** `--nav-h` and `--stage-h` express
the height budget in one place. When height runs out, low-priority content is
dropped by media query (`.hide-short` at ≤760px, `.hide-shorter` at ≤620px) so the
primary CTA is always the last thing standing.

Also handled: `100vh → 100svh → 100dvh` cascade for every engine,
`env(safe-area-inset-*)` on all fixed chrome with `viewport-fit=cover`, `-webkit-`
prefixes for `backdrop-filter` and `background-clip`, 44px minimum touch targets,
16px form inputs (below that iOS Safari zooms on focus), and a real 24px slider
thumb instead of an invisible overlay.

Verified by compositing the actual card geometry over real video frames at
375×667, 393×852, 500×720, 1366×690, 1920×1080 and 844×390.

### The commercial model

Nothing on this site is free. Every tier takes cash up front or is credited
against a booking — a mobile operation lives or dies on money arriving *before*
the product does.

| Offer | Price | Why it exists |
| --- | --- | --- |
| 16 oz bowl | $16.00 | Walk-up anchor price |
| 32 oz bowl | $32.00 | Walk-up anchor price |
| Extra topping | $5.00 | Margin on the 4th+ topping |
| **The Bowl Pass** | $150 / 10 bowls | $150 cash today, $15 locked, creates a habit |
| **Office Standing Order** | $15 / bowl, 20 min/week | Predictable weekly volume, invoiced |
| **Event Activation** | $12 / person, 120+ | High volume per stop |
| **Tasting Flight** | $99 for 6 bowls | Replaces the free kit; fully credited to a booking |

**Demand routing** (`UNLOCK_THRESHOLD`, `ORDER_CUTOFF`) is the mechanic that
makes volume possible. A stop only runs once enough bowls are pre-claimed there,
so the van never burns fuel and product on a corner that will not pay — and
pre-ordered bowls can be batch-built, which is several times faster than
one-at-a-time walk-ups.

> These figures are a starting structure, not validated advice — they need to be
> checked against real COGS and permit costs before launch.

### Bowl pricing

Fresh banana is always free. The first `INCLUDED_TOPPING_COUNT` (3) optional
toppings are included in the base price; every one after that adds
`EXTRA_TOPPING_PRICE` ($5.00). `calculateBowlTotal()` is the single source of
truth, and the builder shows the math line by line.

| Bowl | Toppings | Total |
| ---- | -------- | ----- |
| 16 oz | 3 | $16.00 |
| 16 oz | 5 | $26.00 |
| 32 oz | 6 | $47.00 |

## Editing content

Everything user-facing lives in **`src/data/menuData.ts`**:

- `BRAND` — name, tagline, service area, email, phone, Instagram
- `bowlSizes` — 16 oz / $16.00 and 32 oz / $32.00
- `toppings` — all ten options plus the always-included banana
- `cateringPackages` — tasting kit, office van stop, event activation
- `routeStops` — the van's SF → Peninsula → San José run (not storefronts)
- `navLinks`, `scrollScenes`

No prices or copy are hard-coded in components.

---

## Wiring up the catering form

`POST /api/catering` validates and logs the lead today. Replace the body of
`deliverLead()` in `src/app/api/catering/route.ts` with your transport — Resend,
SendGrid, a Slack webhook, HubSpot, Airtable. The validated `CateringLead` shape
is stable, so nothing above it needs to change.

For Slack, set `SLACK_WEBHOOK_URL` in your Vercel project env and uncomment the
example block.

---

## Brand tokens

| Token           | Hex       | Tailwind    |
| --------------- | --------- | ----------- |
| Deep Amazon Green | `#055d2b` | `amazon`    |
| Toucan Yellow   | `#facc15` | `toucan`    |
| Açaí Purple     | `#3b0764` | `berry`     |
| Background Dark | `#0a0f0d` | `ink`       |
| Surface Dark    | `#121212` | `ink-soft`  |
| Off-White       | `#f8fafc` | `cream`     |

Reusable primitives in `globals.css`: `.glass`, `.glass-soft`, `.btn-primary`,
`.btn-secondary`, `.btn-green`, `.eyebrow`, `.field`, `.scrim`,
`.text-gradient-acai`.
