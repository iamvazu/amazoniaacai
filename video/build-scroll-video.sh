#!/usr/bin/env bash
#
# build-scroll-video.sh
# -----------------------------------------------------------------------------
# Stitches the three generated "dive" clips into a single all-intra MP4 tuned
# for scroll scrubbing, then drops it into public/assets/.
#
# Usage:
#   ./video/build-scroll-video.sh dive_a.mp4 dive_b.mp4 dive_c.mp4
#
# Requires ffmpeg. Check with: ffmpeg -version
# -----------------------------------------------------------------------------

set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <clip1.mp4> <clip2.mp4> [clip3.mp4 ...]" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="$ROOT/public/assets"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

mkdir -p "$OUT_DIR"

# -----------------------------------------------------------------------------
# 1. Normalise every input first.
#
#    `concat -c copy` only works when all inputs share identical codec, size,
#    framerate and pixel format. AI generators rarely agree on all four, and the
#    failure is silent — you get a file that plays for six seconds and stops.
#    Re-encoding each clip to a common spec is slower but actually reliable.
# -----------------------------------------------------------------------------
echo "==> Normalising ${#} clip(s) to 1920x1080 / 30fps / yuv420p"

i=0
: > "$WORK/scenes.txt"
for clip in "$@"; do
  i=$((i + 1))
  norm="$WORK/norm_$i.mp4"
  ffmpeg -hide_banner -loglevel error -y -i "$clip" \
    -an \
    -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,format=yuv420p" \
    -c:v libx264 -preset slow -crf 18 \
    "$norm"
  echo "file '$norm'" >> "$WORK/scenes.txt"
  echo "    [$i] $clip"
done

# -----------------------------------------------------------------------------
# 2. Concatenate.
# -----------------------------------------------------------------------------
echo "==> Concatenating"
ffmpeg -hide_banner -loglevel error -y \
  -f concat -safe 0 -i "$WORK/scenes.txt" \
  -c copy "$WORK/master.mp4"

# -----------------------------------------------------------------------------
# 3. All-intra re-encode for scrubbing.
#
#    -g 1 -keyint_min 1  : every frame is a keyframe, so any seek is instant.
#    -sc_threshold 0     : REQUIRED. Without it ffmpeg still inserts its own
#                          scene-change keyframes and ignores your GOP setting.
#    -tune fastdecode    : cheaper decode, which is what scrubbing hammers.
#    +faststart          : moov atom first, so playback starts before the full
#                          file has downloaded.
# -----------------------------------------------------------------------------
echo "==> Encoding all-intra scrub master"
ffmpeg -hide_banner -loglevel error -y -i "$WORK/master.mp4" \
  -an \
  -c:v libx264 -profile:v high -level 4.1 -pix_fmt yuv420p \
  -crf 24 \
  -g 1 -keyint_min 1 -sc_threshold 0 \
  -tune fastdecode \
  -movflags +faststart \
  "$OUT_DIR/scroll_optimized.mp4"

# -----------------------------------------------------------------------------
# 4. Poster frame (shown while metadata loads).
# -----------------------------------------------------------------------------
echo "==> Extracting poster"
ffmpeg -hide_banner -loglevel error -y \
  -i "$OUT_DIR/scroll_optimized.mp4" \
  -frames:v 1 -q:v 4 "$OUT_DIR/poster.jpg"

# -----------------------------------------------------------------------------
# 5. Report.
# -----------------------------------------------------------------------------
SIZE_MB=$(du -m "$OUT_DIR/scroll_optimized.mp4" | cut -f1)
DURATION=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT_DIR/scroll_optimized.mp4")

echo
echo "==> Done"
echo "    public/assets/scroll_optimized.mp4  ${SIZE_MB} MB  ${DURATION}s"
echo "    public/assets/poster.jpg"

if [ "$SIZE_MB" -gt 15 ]; then
  echo
  echo "    WARNING: ${SIZE_MB} MB is over the 15 MB budget."
  echo "    All-intra encoding is inherently large. To shrink it, either:"
  echo "      - raise -crf to 26 or 28, or"
  echo "      - change scale to 1440:810, or"
  echo "      - shorten the clips (18s at 30fps is already 540 keyframes)."
fi
