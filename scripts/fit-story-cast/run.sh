#!/bin/sh
# Rebuilds one person from the approved sheets in docs/reference:
# assets/cast/WHO-1.bin and assets/art/story-WHO-1.webp.
# usage: scripts/fit-story-cast/run.sh witness|lonner|officer|kez|doctor|marr|orrel|strider|petra WORKDIR
# Needs uv, node and MediaPipe's face_landmarker.task (path in ../fit-story-ward/lm.py).
set -e
here=$(cd "$(dirname "$0")" && pwd); ward=$here/../fit-story-ward; who=$1
case $who in
 witness) sheets=hearth-witness; face=nell; head="nell $(ls "$here/../../assets/cast" | sed -n 's/^nell-\([0-9]*\)\.bin$/\1/p') 60";;
 lonner) sheets=hearth-lonner; face=rook; head="rook 17 30 hair";;
 strider) sheets=copper-strider; face=rook; head="rook 17 30";;
 officer) sheets=concord-officer; face=rook; head="rook 17 30 cap";;
 kez) sheets=hearth-kez; face=rook; head="rook 17 30 hair";;
 marr) sheets=hearth-marr; face=rook; head="rook 17 30 hair";;
 orrel) sheets=hearth-orrel; face=rook; head="rook 17 30";;
 petra) sheets=hearth-petra; face=nell; head="nell 2 60 covered";;
 doctor) sheets=hearth-doctor; face=nell; head="nell 2 60";;
 *) echo "usage: run.sh witness|lonner|officer|kez|doctor|marr|orrel|strider|petra WORKDIR" >&2; exit 2;;
esac
export CAST_SHEETS=$here/../../docs/reference/$sheets/
mkdir -p "$2"; cd "$2"; work=$(pwd)
py() { f=$here/$1.py; [ -f "$f" ] || f=$ward/$1.py; shift; PYTHONPATH=$here:$ward PYTHONDONTWRITEBYTECODE=1 uv run --no-project --python 3.12 --with opencv-python-headless --with numpy --with numba --with scipy --with mediapipe python "$f" "$@"; }
node "$here/dump.mjs" "$work"
py tmpl
py templates
py lm "$CAST_SHEETS/face.png" $who-face.npy
py head $who $face
py story_head $who $head
# The sheet cameras were solved once with cams2 and sheets.py, then kept.
cp "$CAST_SHEETS/cameras.npz" $who-cams.npz
py ${who}_fit
py ${who}_build
py story_export $who $face
