#!/bin/sh
# Rebuilds assets/cast/ward-1.bin and assets/art/story-ward-1.webp from the
# approved sheets in docs/art-reference/hearth/ward-01.
# usage: scripts/fit-story-ward/run.sh WORKDIR
# Needs uv, node and MediaPipe's face_landmarker.task (path in lm.py).
set -e
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1"; cd "$1"; work=$(pwd)
py() { f=$1; shift; PYTHONDONTWRITEBYTECODE=1 uv run --no-project --python 3.12 --with opencv-python-headless --with numpy --with numba --with scipy --with mediapipe python "$here/$f.py" "$@"; }
node "$here/dump.mjs" "$work"
py tmpl
py lm "$here/../../docs/art-reference/hearth/ward-01/face.png" ward-face.npy
py head ward rook
py ward_head
# The sheet cameras were solved once with: cams2 ward 1560 .415
# Later head fits keep that solve, which the shipped atlas was painted from.
cp "$here/../../docs/art-reference/hearth/ward-01/cameras.npz" ward-cams.npz
py ward_body
py ward_build
py export ward
