# Lantern Anchor repair press

Start with [Kade’s grip](http://127.0.0.1:9222/lantern/hand/) and the [loaded stroke](http://127.0.0.1:9222/lantern/turn/). The fitted study covers one 19-frame pull at 24 fps. Kade braces a cap while Mair turns the handle. The [game recording](http://127.0.0.1:9222/lantern/live/) uses the playable crosspin and a different cast build. See [the second guide and reconstruction](reference/lantern-fit/turn/README.md) for grip contacts, the support ledge and alternate angles. The end of Mair’s elbow path is still 24 pixels right and 65 pixels below the painted mark. The return, next stroke and conversation need separate keys.

On the grip page choose a crop, click an image, type a note and use **Copy link**. Share that link explicitly. It contains the position and text in the URL fragment. No feedback is sent automatically. A pin remains associated with its take and image. If a file changes, regenerate the review index before marking the next render.

## First study

Inspect the [comparison](http://127.0.0.1:9222/lantern/) when the local Hearth review server is up, or open the generated `index.html` from disk. The three views show the original 1672 × 941 painting, the current game scene and the fitted take. The middle view uses the current game camera. The right view uses the fitted lens. Both use an isolated game VM at line 1 and 2.00 seconds, before the ratchet starts. Select a detail, adjust the painting overlay and click to mark a native pixel. The link carries the take ID so notes from an earlier render can be identified.

## Repeat the fit

Run from the root with Node 22, ffmpeg and uv. The fitted wardrobe and person sheets are private outputs of the existing character builds. See [the motor pool study](MOTOR-KEYFRAMES.md#rebuild-the-paired-review) and [Mair fitting](MAIR-FITTING.md). Use a fresh directory for trials. Archive a reviewed take outside the checkout before replacing it.

```sh
export PATH="$HOME/.nvm/versions/node/v22.16.0/bin:$PATH"
export ROOK_FIT_COSTUME="$HOME/Library/Caches/Rook Meridian/shoulder/cast"
export ROOK_FIT_MAIR="$HOME/Library/Application Support/Rook Meridian/Reviews/mair-standing-08"
out="$HOME/Library/Caches/Rook Meridian/lantern/new-take"
mkdir -p "$out"
lantern_python() {
  uv run --offline --no-project --with mediapipe==1.3.0 \
    --with opencv-contrib-python==5.1.0.95 --with numpy==2.5.5 --with scipy==1.18.1 python "$@"
}
lantern_python scripts/play/lantern-fit-guide.py "$ROOK_FIT_COSTUME" --detect > "$out/faces.json"
diff -u docs/reference/lantern-fit/faces.json "$out/faces.json"
lantern_python scripts/play/lantern-fit-guide.py "$ROOK_FIT_COSTUME" "$ROOK_FIT_MAIR" > "$out/press.json"
diff -u docs/reference/lantern-fit/press.json "$out/press.json"
node scripts/play/lantern-fit-study.mjs "$out" "$ROOK_FIT_COSTUME" "$ROOK_FIT_MAIR"
lantern_python scripts/play/lantern-fit-review.py "$out" "$ROOK_FIT_COSTUME/../models"
node --test tests/lantern-fit-pose.test.mjs
```

The detector uses the existing `face_landmarker.task` by checksum. The cast must include Rook 17 with his surface file, Kade 19 and both portrait atlases. Mair needs her registered standing page and the body, face and rear sheets. Her exported page fits a taller figure than the adjacent `joints.json`. Reading the embedded joints keeps her cuffs, face and coat on the same scale.

The renderer reads the checked-in controls. If changing the painting, inspect the new crops and replace `faces.json` before solving. After correcting the lens and measured shoulder, elbow and wrist positions, compare `press.json` and promote the new controls explicitly. The seated fit minimizes reprojection and bone-length errors. Positions are metres, angles radians. The faces use landmarks 1, 4, 6, 9, 13, 152, 468 and 473. All three actors use a shared camera. The set repositions the tool groups by their mesh construction boundaries. The wider, lower repair seat, lever direction, gauge location, desk opening, screw base, lamp, seat fittings and storeroom need review before any changes to the interactive press.

For rapid checks, add `--probe` to report geometry without shading or `--draft` for one sample per pixel. The final run samples twice per axis. Rook and Kade use the full motor pool rig, with Rook’s trouser geometry bent under his arm and Kade’s fingers returned from their pointing pose. Mair uses her own neutral surfaces and pigments with joint transforms, a hidden knit sleeve lining and independent wrist and finger poses. Her projected triangles share the workshop depth buffer. A depth pass adds local occlusion. A second detector pass measures all three final images. The painting is never drawn into the 3D render.

## Review limits

These are registration and geometry checks only. The 470 additional landmarks share a detector, frame and identities with the eight used in the solve. The profile hides one of Rook’s eyes. The checks in `marks.json` compare selected triangles of each working hand to its metal, each of Rook’s hands to the jacket and opposite arm, and parts of his bent leg to his arm. Strict crossings omit coplanar contact. The nearest clearance samples vertices against opposing triangles within 10 mm. A blank value can mean a wider gap or that only intersections were checked. No result certifies the entire scene. Review the bent fingers, wrist thickness, chest straps, seat edges, trousers, support and lamp at full resolution.

Mair’s other hand and the ratchet must remain constrained through a loaded stroke before this can move. The fitted lever starts on the opposite side from the old interactive sweep. Refit the tool path, gauge feeler, elbow bend plane and hand orientation as a linked mechanism. Compare a second painted pose, interpolate through the return and run both hand checks on every frame. The film still needs a speech pass, eyelids, moving background and the lookout’s separate close shot. The ice field, window, fasteners, upholstery, mug, sleeves and supporting props still differ from the painting. No gameplay or visual sign-off is implied.

## Measured take 1b3e91920d4c

| Character | Mean at eight projected rig points | Other 470 detected points in game | Other 470 detected points in fit |
|---|---:|---:|---:|
| Rook | 3.37 px | 70.18 px | 8.93 px |
| Kade | 1.85 px | 75.67 px | 3.35 px |
| Mair Bell | 4.01 px | 190.98 px | 7.57 px |

Mean absolute channel error against the painting changed from 37.77 to 30.63 on a 0–255 scale. This number includes the change of camera and exposure. The newest take shows Mair’s supporting wrist above and to the right of the moved dial. The sampled gap was 1.19 mm against the raised bracket and 0.93 mm at the ratchet. Kade’s fingers were 0.65 mm from the clamp and Rook’s forearm was 0.77 mm from the trouser surface. All four sets of selected triangles had zero strict crossings, as did each of Rook’s hands against his jacket and opposite sleeve, arm and hand. Four tests passed with the local assets enabled.

Two false positives for a good fit mattered. A vertex-only check missed 64 crossings of Kade’s skin with the corner of the collar. The fingertip clearance was positive because an edge could still cross a corner. The first raised knee overlapped the elbow on screen yet a 41 mm gap remained in depth. The revised fit finds the lowest point of the forearm over the leg and adjusts the hip angle at fixed thigh length. Always check separation and intersections together. For the next pose pay particular attention to the fold at the outside of the knee, Mair’s supporting fingers and Kade’s loose strap near the clamp. The largest correction of Mair’s skin against the ratchet envelope was 10.02 mm, so refine her finger joints before moving the tool.
