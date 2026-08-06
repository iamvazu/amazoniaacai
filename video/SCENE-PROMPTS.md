# Scroll-World Video — Scene Prompt Sheet

Three continuous "dives" that read as **one unbroken camera move**. Generate them
in order; each clip starts from the last frame of the previous one.

Target: **~18 seconds total** (6s per dive), 1920×1080, 30fps, no audio.

---

## Locked style block

Paste this verbatim into every prompt so the three clips match. Changing it
between scenes is the single most common reason dives fail to seam.

```
Style: cinematic 3D render, soft global illumination, shallow depth of field,
volumetric light shafts, rich saturated color, film grain, no text, no people's
faces, no logos, no camera shake. Palette: deep amazon green #055d2b, açaí
purple #3b0764, warm gold #facc15, near-black #0a0f0d.
Camera: slow continuous forward dolly, no cuts, constant speed.
```

---

## Dive A — The Rainforest (0:00 → 0:06)

> Slow forward flight through a dense Amazon rainforest canopy at golden hour.
> Sun shafts cut through wet leaves. The camera pushes between two palm trunks
> and closes on a hanging cluster of deep purple açaí berries beaded with water,
> until the berries fill the frame and the image goes almost entirely dark
> purple.

**End state (matters):** frame is ~90% filled with out-of-focus dark purple
berry surface. This is the seam into Dive B.

---

## Dive B — The Blend (0:06 → 0:12)

> Starting inside a mass of dark purple açaí pulp, the camera pulls back to
> reveal frozen açaí churning in a slow-motion vortex inside a chilled steel
> blender. Frost on the metal. The purple turns glossy and velvety as it
> smooths. Camera rises up and out of the blender bowl toward the rim.

**Start state:** identical dark purple fill as Dive A's last frame.
**End state:** camera clearing the rim of a container, looking slightly down —
this becomes the top-of-cup approach in Dive C.

---

## Dive C — The Bowl (0:12 → 0:18)

> Camera descends onto a clear 16 oz cup of layered açaí sitting on a
> stainless-steel ledge. Visible vertical ribbons of condensed milk and Leite
> Ninho run down the inside of the cup. Fanned banana slices, a halved
> strawberry and crushed paçoca on top. Nutella drips slowly over the edge.
> Camera settles into a slow orbit, soft morning light, blurred street and a
> white van in the far background.

**End state:** hero product shot, roughly centered, with headroom at the top and
empty space on the lower left/right where the pricing card overlays sit.

---

## The Seam Rule — how to actually enforce it

Text-to-video alone will not seam. Do this instead:

1. Generate **Dive A** as text-to-video.
2. Export its **final frame** as a PNG:
   ```bash
   ffmpeg -sseof -0.05 -i dive_a.mp4 -frames:v 1 -q:v 1 seam_ab.png
   ```
3. Generate **Dive B** as **image-to-video**, using `seam_ab.png` as the start
   frame and the Dive B prompt as the motion description.
4. Repeat: extract Dive B's last frame as `seam_bc.png`, use it to start Dive C.

If your tool supports first-frame *and* last-frame conditioning, even better —
give it both ends and let it interpolate.

---

## Overlay-safe framing

The scroll overlay cards sit at these positions. Keep those zones visually calm
(no critical detail, no high-frequency texture) or the text will be unreadable:

| Scroll range | Card position (desktop)     |
| ------------ | --------------------------- |
| 0 – 25%      | Left third, vertically centered  |
| 30 – 60%     | Right third, vertically centered |
| 65 – 85%     | Left third, vertically centered  |
| 85 – 100%    | Center, vertically centered      |

On mobile all cards pin to the bottom ~45% of the frame, so keep the hero
subject in the **upper two-thirds**.
