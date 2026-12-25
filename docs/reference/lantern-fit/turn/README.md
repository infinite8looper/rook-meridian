# Lantern Anchor · Loaded stroke

[Open the local review](http://127.0.0.1:9222/lantern/turn/) or [play the silent clip](http://127.0.0.1:9222/lantern/turn/turn.mp4). The page starts on the last frame for a side-by-side comparison. Play runs once. Use the frame slider, slower playback, close views and overlay. Click a point in either image, then copy the marked link to identify the frame and location. The guide remains fixed.

## Refit the hands and shoulders

* [Earlier still](http://127.0.0.1:9222/lantern/prior/) and [earlier movement](http://127.0.0.1:9222/lantern/turn-prior/) preserve the wrist obscured by webbing. The [loose intermediate grip](http://127.0.0.1:9222/lantern/grip-prior/kade-main.png) has a clear wrist but almost no load on the hand.
* [Front](http://127.0.0.1:9222/lantern/turn/kade-main.png), [side](http://127.0.0.1:9222/lantern/turn/kade-side.png) and [reverse](http://127.0.0.1:9222/lantern/turn/kade-reverse.png) use Kade’s actual posed arm, palm and knurled clamp under simple vertex lighting. The main ray starts at the shot camera. The sleeve and hand are isolated for reading the grip. The separate strap depth buffer includes the harness in its original position.
* Start with Kade’s right shoulder, elbow and wrist joints in `kade-19.bin` and the four points of each fitted finger in its `digits` data. Use the measured wrist for the hinge and palm, retaining the distance to each digit root. Kade’s neutral thumb splays clear of her index. Fit its centreline to the separated thumb with all three phalanx lengths fixed. Identify the fingers as connected regions below the web. Let the palm carry the roots. Rotate successive finger segments, with blended skin weights confined to the folds and interdigital web. Check strict surface intersections and inspect the thumbnail from the side. A nearest-bone weighting across the entire hand pulled pieces of the index along with the thumb.
* Place the brace so that the palm can carry pressure and the fingers can descend along the outside of the rim. Search wrist yaw, pitch, roll and die centre, height and radius against the sampled finger and palm clearances together. Hold the chosen joint angles fixed. Test the resulting model against the actual steel triangles. The first attempt pierced the seat. Move the entire seat and fittings together until the spindle clears and the seat support no longer hides Mair’s grip. Check the hand and wrist against actual equipment triangles, then compare the nearest reciprocal camera depth at each pixel shared by the bare arm and harness.
* For Mair, use `mair-standing-08`'s own neutral shoulder, elbow, wrist and 40 digit points. Match each working finger to a separate connected region. Determine the handle axis that fits between the opposing thumb and curled fingers. Measure both arms from their independent bind lengths. The off hand bears on the existing steel base. The working wrist follows the rigid wrench while the collarbone pivots about the sternum. Choose elbow rotation, shoulder travel, crank start and palm pitch together for reach, wrist angles and the two projected guide targets. Render the geometry at every intermediate frame. Shift the iris shading separately in each orbit toward the socket as the head drops.
* Recheck the raw rest coordinates, edges and per-frame joint centres with `scripts/play/skeleton-audit.mjs`. The camera, elbow registrations, both supports, jaw and strap still require visual review. No hand vertices are projected out of the steel. The older default study retains its historical correction for reference only.

## Build from the accepted registration

1. Reproduce the [standing workshop study](../../../LANTERN-FIT.md) at take `1b3e91920d4c`. The input is its fitted `study.png`, SHA-256 `766aaf7cc76a2a69783f7d56d5550cca7d238b07688f2f3b5013ecb390531952`.
2. Use the [built-in imagegen edit prompt](PROMPT.md) on that single frame. Keep the original resolution. The resulting [loaded guide](loaded.png) has SHA-256 `692bc946acf98d366dbe28e84a7c99c1287f5a5459d1fc08f41f675a8d9ba887`. It controls the measurements only. Neither it nor the original painting supplies pixels to the movement.
3. The guide showed the fist moving from about (1175, 482) to (1240, 482), with a partly concealed elbow near (1116, 391). These are manual readings in native pixels. The solver uses change at eight detected facial points to turn and lower the skull, with a bounded correction at the neck. It projects the steel handle through the same camera to find a 26.04° pull. The game’s coarse screw descends 1.2 mm per 54° of drive, giving about 0.58 mm here.
4. The working wrist moves in wrench coordinates. The elbow lies on the circle at the intersection of the humerus and forearm reach spheres. Use the guide to select a plane of bend within a physically reachable stroke. The head leads the loaded wrist and a quintic interpolation eases into the resistance. The cuff rolls over a continuation of its original inner lining. This closes a slit found in the first moving test. The first motion frame includes that lining. Regenerating the original still separately gave byte-identical images and marks.
5. Render Mair, the ratchet, screw and gauge needle afresh at each sample. Reuse the fixed geometry’s depth and shading, including Rook and Kade. Check Rook’s supports and Kade’s fingers at construction and verify the left 960 columns are pixel-identical in the 19 uncompressed frames. Mair’s working fingers are measured in tool space while her other fingers and apron hardware are measured in world space. The strict triangle checks and sampled distances cover the selected pairs, not every possible collision.

## Reproduce

Use the Node 22 path, `lantern_python` function and fitted asset variables in the [still instructions](../../../LANTERN-FIT.md). Run in the checkout root. Set `original` to the folder with the original still images and marks. Use a new review folder for other takes.

```sh
opening="$HOME/Library/Application Support/Rook Meridian/Hearth/lantern"
original="$opening/prior"
movie="$HOME/Library/Caches/Rook Meridian/lantern/turn/rebuild"
models="$ROOK_FIT_COSTUME/../models"
mkdir -p "$movie"
lantern_python scripts/play/lantern-fit-turn/solve.py "$original" "$models" "$ROOK_FIT_MAIR" > "$movie/loaded.json"
diff -u docs/reference/lantern-fit/turn/loaded.json "$movie/loaded.json"
node scripts/play/lantern-fit-study.mjs "$movie" "$ROOK_FIT_COSTUME" "$ROOK_FIT_MAIR" --turn
lantern_python scripts/play/lantern-fit-review.py "$movie" "$models"
cp "$movie"/{game.png,study.png,reference.webp,index.html,errors.json,marks.json} "$opening/"
node scripts/play/lantern-fit-turn/hand-view.mjs "$opening/turn" "$ROOK_FIT_COSTUME"
lantern_python scripts/play/lantern-fit-turn/review.py "$movie" "$opening/turn" "$models"
node scripts/play/lantern-fit-turn/fixture.mjs "$opening/turn" "$ROOK_FIT_MAIR"
node scripts/play/skeleton-audit.mjs "$opening/turn/"{kade,mair}-skeleton.json
ROOK_LANTERN_TURN="$opening/turn" node --test tests/lantern-fit-turn.test.mjs
```

The optional renderer flags `--draft --frames=0,9,18` make a fast three-frame check in a separate folder. The review packager requires all 19 frames. Keep master frames at 1672 × 941. The MP4 adds a single black row below for 4:2:0 compatibility. Only the page’s frame images are used for measurement. The scripts and reference stay outside runtime.

## Supported grip · take 6e416d2703a5

The opening comparison `f8a727a6898b` and frame zero share the same PNG. At sample 18 the mean facial distance from the loaded guide measured 5.10 px on the eight fitted anchors and 5.37 px across the other 470 points. The measured hand-to-handle clearance remained 1.675 mm at every sample, with no surface crossings. The working fingers stayed within 0.000001 mm of their first positions in ratchet coordinates. The supporting fingers and sampled apron fittings stayed fixed. Rook’s arm-to-knee sample measured 0.769 mm.

[Side view of Mair’s brace](http://127.0.0.1:9222/lantern/turn/mair-support-side.png) · [Reverse](http://127.0.0.1:9222/lantern/turn/mair-support-reverse.png) · [Contact points](http://127.0.0.1:9222/lantern/turn/mair-support.json) · [Kade’s diagnostic](http://127.0.0.1:9222/lantern/turn/kade-audit.json) · [Kade’s joints](http://127.0.0.1:9222/lantern/turn/kade-skeleton.json) · [Mair’s joints](http://127.0.0.1:9222/lantern/turn/mair-skeleton.json)

Mair’s first contact was 1.068 mm from a bracket corner below its top. The palm had no upward support. The turquoise block in the diagnostic is now a fixed outrigger on the rail. The heel of her hand is 0.954 mm vertically above its pad. The gap along the front edge is 0.624 mm. The nearest point on the complete mug surface lies 95.153 mm from her fingers. These distances compare both sets of vertices against opposite triangle interiors and all pairs of triangle edges. A spatial window missed part of the rim in the first mug check. Use the actual construction range of all 568 triangles. Recompute these tests whenever the press geometry changes.

Kade’s palm has two samples less than 2 mm above the seat of the clamp, nearest 0.903 mm. Her index, middle and ring fingers hang 14.0, 14.3 and 14.1 mm below its lip. The thumb reaches 26.4 mm down the far side. The closest sampled distance over the complete hand is 0.709 mm. In the front diagnostic 73,142 pixel centres at 1140 × 740 sample both her skin and the shoulder harness. The forearm or hand is in front at every one, by at least 79.58 mm in camera depth. The three shaded diagnostic PNGs are downsampled to 855 × 555.

Kade’s working wrist bends 10.05° from the forearm to the middle knuckle. Mair’s working wrist ranges from 1.67° to 16.13° and the supported wrist bends 12.16°. The largest measured length change in 19 frames is below 3 × 10⁻¹⁶ m. Kade’s trace repeats the static right-arm solve used for the single cached draw. Mair’s trace includes both arms and all ten fingers. The traces cover 23 and 45 segments respectively. They do not cover the whole body. Rook retains his previously fitted knee and folded hands.

The physical grip resets the initial ratchet angle to 15.36° and retains the 26.04° pull. The socket and handle are one rigid piece. Mair now reaches less far across her torso. At full load her elbow projects to (1140, 456), 24 px right and 65 px below the painted elbow. Her hand lands left of the painted mark. This is the main remaining registration compromise. Check the armpit, cuff seam, finger mass, gaze and contact shadows in motion before integrating. The previous loaded sample, bearing only on the bracket corner, was 9f95c0c1b4e1.

## Earlier take 0c9c303f7dca

At 24 fps the sample centres span 0.75 seconds. Mean distance to the loaded guide at the end was 4.29 px at the eight fitted face points and 4.89 px across the other 470 points. The detector, camera and guide are shared. These values measure registration. In `turn.json`, use `faceToLoaded` for the new guide. The rig coordinates under `mair.points` retain the original opening targets for measuring departure from the still.

The 19 samples produced zero strict triangle crossings for Mair against the wrench and bracket. Nearest sampled separations were 0.93 mm and 1.19 mm. The fixed pairs measured 0.65 mm from Kade’s hand to the clamp and 0.77 mm from Rook’s arm to his knee. The maximum measured drift of Mair’s distal fingers in handle coordinates was below 0.000001 mm. Her supporting fingers and sampled apron fittings did not move. Both elbow chains preserved their fitted starting lengths. That historical take did not check the source skeleton. The working hand retains the still’s local grip correction of up to 10.02 mm. Check the thin fingertips, raised knuckles, elbow silhouette, chest straps and eyes directly against the guide.

This is an isolated loaded pull. The return pawl, the rest of the 54° stroke, the bowed runner, dialogue, movement from the other two actors and integration into play remain open. Generate a distinct return guide before continuing. Use the same physical pivot and preserve the screw advancement on the unloaded return. Refit the finger chains before changing the grip pressure. The contact checks do not constitute visual sign-off.
