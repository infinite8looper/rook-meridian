#!/bin/sh
# Use a separate, empty working directory. The shared fitting stages use
# fixed intermediate names, so they must never share Ward's working files.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
export CAST_SHEETS="$here/../../docs/art-reference/university/voss-01/"
mkdir -p "${1:?supply a new working directory}"
cd "$1"
if [ -n "$(ls -A)" ]; then echo 'Expected an empty working directory' >&2; exit 1; fi
fit() {
    stage=$1; shift
    PYTHONDONTWRITEBYTECODE=1 uv run --no-project --python 3.12 --with opencv-python-headless --with numpy --with numba --with scipy --with mediapipe python "$here/$stage.py" "$@"
}
node "$here/dump.mjs" "$PWD"
fit tmpl
fit lm "${CAST_SHEETS}face.png" ward-face.npy
fit head ward rook
fit ward_head
fit cams2 ward 1560 .397
fit ward_body
fit ward_build --voss
mv ward-tex.png voss-tex.png
mv ward-mesh.pkl voss-mesh.pkl
fit export voss
cd "$here/../.."
node scripts/lighten-cast.mjs voss
