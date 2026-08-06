# /public/assets

Drop your scroll-world media here.

## `scroll_optimized.mp4` — built and installed

| | |
| --- | --- |
| Duration | 35.6s |
| Resolution | 1280×720 |
| Frame rate | 20 fps (712 frames) |
| Keyframes | every frame (all-intra) |
| Size | 17.0 MB |

Assembled from **four** AI-generated dives:

1. **The Harvest** — rainforest canopy into a hanging açaí cluster
2. **The Blend** — frozen pulp churning in a chilled blender
3. **The Bowl** — the finished cup on the counter, van behind
4. **The Cup** — the street dissolves, the cup floats free and settles into a
   locked-off hero product shot

Crossfades are 0.6s for the tight A→B and B→C seams and **0.9s for C→D**, which
changes framing (the van swaps sides) and needs longer to read as one continuous
move. Dive A's first second and Dive D's first 1.3s were trimmed — the latter
just repeats Dive C's ending, which the crossfade already covers.

The generator's four-point-star watermark in the lower right was removed from all
four clips with ffmpeg's `delogo` filter. It sits entirely in defocused
background, so the interpolation is invisible.

If this file is ever missing or fails to decode, `ScrollCanvas.tsx` falls back to
a procedurally-animated açaí gradient canvas that is also scroll-driven — the
site never renders a black hole.

## Building the video

See `/video/` in the project root:

- `SCENE-PROMPTS.md` — the three dive prompts, the locked style block, the seam
  rule, and which screen zones must stay visually calm for overlay legibility.
- `extract-seam-frame.sh` — pulls the last frame of a clip so you can use it as
  the start frame of the next one.
- `build-scroll-video.sh` — normalises, concatenates, and all-intra encodes the
  clips straight into this folder.

```bash
chmod +x video/*.sh
./video/build-scroll-video.sh dive_a.mp4 dive_b.mp4 dive_c.mp4
```

### Why the encode settings matter

Browsers seek cheaply only to keyframes. A normal export has one keyframe every
2–10 seconds, so scrubbing snaps between distant frames and looks broken. The
build script forces `-g 1 -keyint_min 1 -sc_threshold 0`, making every frame a
keyframe. Without `-sc_threshold 0`, x264 overrides your GOP setting with its own
scene-change detection and the problem persists.

Budget: keep the result under ~15 MB. All-intra is inherently large — raise
`-crf`, drop to 1440×810, or shorten the clips if you overshoot.

## `poster.jpg` (optional)

First frame of the video, shown while metadata loads. `build-scroll-video.sh`
generates it automatically.
