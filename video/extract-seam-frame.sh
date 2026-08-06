#!/usr/bin/env bash
#
# extract-seam-frame.sh
# -----------------------------------------------------------------------------
# Pulls the final frame of a clip as a PNG. Feed that PNG into your video
# generator as the *start frame* of the next dive — this is what makes the three
# scenes read as one continuous camera move instead of three cuts.
#
# Usage:
#   ./video/extract-seam-frame.sh dive_a.mp4 seam_ab.png
# -----------------------------------------------------------------------------

set -euo pipefail

IN="${1:?Usage: $0 <input.mp4> [output.png]}"
OUT="${2:-seam_$(basename "${IN%.*}").png}"

# -sseof -0.05 seeks 50ms from the end, then grabs one frame. Seeking to the
# literal final timestamp often lands past the last frame and outputs nothing.
ffmpeg -hide_banner -loglevel error -y \
  -sseof -0.05 -i "$IN" \
  -frames:v 1 -q:v 1 \
  "$OUT"

echo "Wrote $OUT"
echo "Use this as the start/reference image for the next dive."
