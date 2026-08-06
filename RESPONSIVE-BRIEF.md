# Responsive Rebuild — Self-Critique and Engineering Brief

## Part 1 — What I got wrong

I built this for a wide desktop window and never tested a height budget. Four
distinct defects, each with a real root cause, not a cosmetic one.

### Defect 1 — Cards run off the right edge on mobile (screenshots 4, 5, 6)

**Symptom.** On a ~500px window the scene cards start at the horizontal centre
and overflow the right edge. Text is guillotined mid-word.

**Root cause. This is the important one.** The card is a `motion.div` carrying
both:

```tsx
className="left-1/2 -translate-x-1/2 …"   // Tailwind writes transform: translateX(-50%)
variants={{ center: { y: 0, scale: 1 } }} // Framer writes transform: translateY(0) scale(1)
```

Framer Motion sets `transform` as an **inline style**. Inline styles beat class
styles. So `-translate-x-1/2` is silently discarded, and the card renders at
`left: 50%` with no centring correction — its *left edge* sits at the middle of
the screen.

It looked fine on desktop purely by accident: at `lg` the card switches to
`lg:left-[6%] lg:translate-x-0`, which needs no transform to be correct.

**Lesson.** Never put a Tailwind `translate-*` utility on an element Framer
Motion animates. Positioning and animation must live on different elements.

### Defect 2 — Hero title is cut off (screenshots 1, 2, 3)

**Symptom.** "AÇAÍ" sits below the fold on a 13" laptop and on phones. On the
laptop the whole block is pushed down so its *top* is at the vertical centre.

**Two root causes stacked:**

1. Same transform collision. The hero is a `motion.div` with
   `top-1/2 -translate-y-1/2` *and* animated `y`. The `-translate-y-1/2` is
   discarded, so the block hangs from the centre line instead of straddling it.
2. Type scaled off viewport **width** only: `text-[13vw]`. On a 1365×690 window
   that is 177px per line. Two lines plus a 112px logo, an eyebrow, a subtitle
   and a scroll cue is roughly 640px of content in 690px of viewport — before
   the 72px navbar. It cannot fit, and nothing in the CSS knows that.

**Lesson.** Display type in a full-bleed hero must be a function of the *smaller*
of viewport width and height. A 13" laptop is not a small screen — it is a
**short** screen, and that is the dimension nobody tests.

### Defect 3 — "Build Your Bowl" is invisible on the laptop (screenshot 10)

Same height blindness. The scene-4 card is the tallest one (title + body +
pricing tiles + CTA row). Vertically centred in 690px minus the navbar, its
bottom edge — carrying the primary conversion CTA — falls past the fold. My
earlier `max-h + overflow-y-auto` "fix" made it worse: it hid the CTA behind a
scroll region nobody would discover.

**Lesson.** A card whose content exceeds its container should *reflow*, not
scroll. Drop density, not the call to action.

### Defect 4 — Hero title is barely legible (screenshot 1)

`.text-gradient-acai` is an animated gradient clipped to text, and one of its
stops is `#a855f7` — a mid-purple. As the animation sweeps, the wordmark passes
through a dark purple phase against dark rainforest footage. Contrast drops to
roughly 2:1.

**Lesson.** Animated gradient text over photography is a contrast lottery. If a
gradient must animate, every stop has to clear the contrast floor on its own.

### Cross-cutting gaps

- `100svh` used with no `100vh` fallback for older Safari and Firefox ESR.
- No `env(safe-area-inset-*)` — content sits under the iPhone home indicator.
- `backdrop-filter` with no `-webkit-` prefix (Safari ≤ 17.6).
- `background-clip: text` with no `-webkit-` prefix.
- No `dvh` handling for mobile browser chrome collapsing on scroll.
- Nothing anywhere expresses "the navbar occupies the top 72px".

---

## Part 2 — The brief

Rebuild the layout so it is correct at **any** viewport, not at a list of
breakpoints. Target the full matrix: 320px phones through 2560px displays,
480px-tall landscape phones through 1440px-tall monitors, Chrome / Safari /
Firefox / Edge, iOS / Android / macOS / Windows.

### 1. Separate positioning from animation — everywhere

Any element Framer Motion animates gets a static, untransformed parent that owns
`position`, `left/right/top/bottom` and centring. The motion child owns only
`opacity`, `y`, `scale`, `filter`. Audit every `motion.*` in the codebase for a
`translate-*` / `-translate-*` class and remove it.

### 2. Height-aware fluid type

Every display size becomes a `clamp()` whose preferred term references **both**
axes, so short viewports shrink type the same way narrow ones do:

```css
font-size: clamp(2.5rem, min(11vw, 13vh), 8rem);
```

Publish the scale as CSS custom properties in `globals.css` and Tailwind
utilities, so no component hardcodes a `vw` value again.

### 3. A real height budget

Introduce `--nav-h` and a `--stage-h` derived from it:

```css
--stage-h: calc(100dvh - var(--nav-h) - env(safe-area-inset-bottom));
```

Cards get `max-height: var(--stage-h)` and **reflow** into a denser variant
rather than scrolling. At `≤ 720px` tall: drop stat chips, tighten leading,
shrink padding. At `≤ 600px` tall: also drop body copy to two lines.

### 4. Viewport unit strategy

Ship all three, in cascade order, so every engine takes the best it supports:

```css
height: 100vh;   /* universal fallback   */
height: 100svh;  /* small viewport       */
height: 100dvh;  /* dynamic, modern      */
```

Use `svh` for the sticky stage (so it never jumps when mobile chrome collapses)
and `dvh` for modals.

### 5. Safe areas

`viewport-fit=cover` in the viewport meta, then pad every fixed-position element
with `env(safe-area-inset-*)`. Notches, home indicators, Android gesture bars.

### 6. Vendor prefixes

`-webkit-backdrop-filter`, `-webkit-background-clip`, `-webkit-text-fill-color`.
Autoprefixer is configured but does not cover `backdrop-filter` on all targets.

### 7. Guaranteed contrast

Replace the animated gradient wordmark with a static two-tone treatment — cream
over toucan yellow — both of which clear 7:1 against the scrim. Keep the shimmer
only for headings that sit on solid backgrounds.

### 8. Touch targets and input

Minimum 44×44px hit areas on all controls. `touch-action: manipulation` to kill
the 300ms tap delay. Range inputs get a real thumb, not an invisible overlay,
because invisible overlays are undiscoverable on touch.

### 9. Landscape phones

`(max-height: 500px)` is a real case — a phone turned sideways. Collapse the
hero to a single line, hide the scroll cue, and shorten the card.

### 10. Verification

No browser is available in this environment, so verify by compositing real video
frames with the exact computed card geometry at:

| Device | Viewport |
| --- | --- |
| iPhone SE | 375 × 667 |
| iPhone 15 Pro | 393 × 852 |
| Small window | 500 × 720 |
| 13" laptop | 1366 × 690 |
| Desktop | 1920 × 1080 |
| Landscape phone | 844 × 390 |

Every composite must show: full wordmark, full card, visible CTA, no clipping,
text contrast above 4.5:1.

### Non-goals

Do not redesign the brand, the copy, the video, or the route map's data model.
This is a layout and robustness pass.
