# Dive D — DONE ✅

> Shot, stitched and live. Duration is now 35.6s across four dives; the scene
> ranges in `scrollScenes` have been retuned and `ScrollCanvas` applies a finale
> framing nudge so the centred cup clears the left-anchored copy.
>
> The brief below is kept for reference — reuse it if you ever re-shoot.

---

# Dive D — "One Perfect Cup" (the finale)

The seam frame is exported at **`video/seam_CD.png`** (1280×720, the exact last
frame of the current master). Load it as the **start / first frame** in your
image-to-video tool, then paste the prompt below as the motion description.

Do not use text-to-video for this one. It will not seam.

---

## Locked style block — paste this first, unchanged

This is the same block used for dives A–C. Changing it is the single most common
reason a fourth clip fails to match.

```
Style: cinematic 3D render, soft global illumination, shallow depth of field,
volumetric light shafts, rich saturated color, film grain, no text, no people's
faces, no logos, no camera shake. Palette: deep amazon green #055d2b, açaí
purple #3b0764, warm gold #facc15, near-black #0a0f0d.
Camera: slow continuous move, no cuts, constant speed.
```

---

## Dive D prompt (6–8 seconds)

> Starting on the layered açaí cup resting on the steel counter ledge in warm
> late-afternoon light, the camera pulls back and cranes slightly upward. The
> street, the parked van and the counter dissolve away into a soft, clean
> gradient backdrop — warm cream at the top falling to deep açaí purple at the
> bottom. The cup rises and rotates a slow quarter-turn to camera, now floating
> and fully in frame with generous empty space around it, hero product style.
> Frozen açaí berries, a few fresh banana slices, a halved strawberry and small
> leaves drift slowly around the cup, orbiting like they are suspended in air.
> A single ribbon of condensed milk trails behind it in slow motion. Everything
> settles. The final second is completely still: the whole cup centred, sharp,
> lit like a studio product shot.

---

## Framing rules — these matter more than the prose

The overlay card sits on the **left third**, so:

1. **Push the cup to the right of centre.** Target roughly 60–65% across the
   frame. The left third must stay clean gradient.
2. **Keep the entire cup inside the frame** in the last 2 seconds — lid to base,
   with headroom above and below. This is the shot people screenshot.
3. **Do not crop into the cup at any point** after the 3-second mark.
4. **End on a held frame.** The site parks on the final frame for half a
   viewport of scroll, so any drift, wobble or flicker at the end will be
   visible for a long time. Ask for the last 1s to be locked off.
5. Avoid pure white background — it blows out against the dark UI. The cream
   should stay around `#f1e6d8`, dropping to purple.

---

## After you have the clip

```bash
# 1. Sanity-check the seam: this should look like a continuation, not a cut.
./video/extract-seam-frame.sh dive_d.mp4 /tmp/dive_d_first.png

# 2. Rebuild the master with all four dives.
./video/build-scroll-video.sh dive_a.mp4 dive_b.mp4 dive_c.mp4 dive_d.mp4
```

The build script normalises, crossfades, strips the generator watermark, encodes
all-intra and writes straight into `public/assets/`. Nothing in the code needs to
change — but tell me the new duration and I will retune the scene ranges in
`scrollScenes` so the cards land on the right beats.

**Budget note:** four dives at 1280×720 all-intra will land near 20 MB. If it
overshoots, raise `-crf` to 28 in `build-scroll-video.sh` or trim dive A, which
is the least information-dense.

---

## While you generate it

The finale scene (`The Cup`) currently renders a **product stage**: the video
fades out, and the cut-out 16 oz photo rises onto a brand gradient with drifting
berries. It is built to be replaced — once Dive D is in, set
`FINALE_MODE = 'video'` in `src/components/ScrollOverlays.tsx` and the stage
steps aside for the footage. One line.
