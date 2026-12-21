# Hearth arrivals bar · Window booth

[Open the local comparison](http://127.0.0.1:9222/booth/) at the quiet four-second mark. Choose a face, cup or crossed arms, then fade the painting over the fitted view. Click in any panel and copy the marked pixel link. Each link identifies one capture by the digest of the three decoded images. A different take rejects the old mark. The full frames and measurements stay on the machine that built the study.

This is one upper-body keyframe for review. The game continues to use its existing bar cast. The middle frame uses the current game models in the software renderer. The right frame uses the close-up characters in the same room and camera. The weather pass is absent from both. The comparison has no audio or motion.

## Rebuild

Use Node 22, ffmpeg, uv, the two turned cuffs, Rook's listening fist, shading topology, both portrait charts and the pinned MediaPipe face landmarker. [The paired review instructions](MOTOR-KEYFRAMES.md#rebuild-the-paired-review) cover the local costume and model cache. Only the two actor bakes, pigment bake and face landmarker are required from that list. Run these commands from the project root.

~~~sh
root="$HOME/Library/Application Support/Rook Meridian/Hearth"
room="$root/booth"
cache="$HOME/Library/Caches/Rook Meridian/shoulder"
cast="$cache/cast"
out="$HOME/Library/Caches/Rook Meridian/booth"
mkdir -p "$out" "$room"
OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 uv run --no-project --with numpy==2.5.5 --with scipy==1.18.1 python scripts/play/bar-fit.py "$cast" > "$out/solved.json"
cmp docs/reference/hearth-booth/seated.json "$out/solved.json"
ROOK_FIT_COSTUME="$cast" node --test tests/bar-booth.test.mjs
node scripts/play/bar-booth.mjs "$room" "$cast"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/bar-review.py "$room" "$cache/models"
~~~

If the Hearth server is down, start it in a separate shell.

~~~sh
server="$PWD/scripts/previews/static-server.mjs"
(cd "$HOME/Library/Application Support/Rook Meridian/Hearth" && node "$server" 9222)
~~~

Each rebuild replaces the local images and report. For experiments use a separate directory and supply the candidate controls as a third positional argument to `bar-booth.mjs`. Append `--probe` for the posed geometry alone in probe.json or `--candidate` for the fitted image and pose.json. A full review needs both frames from the same checkout. Without the wardrobe environment variable the test runner skips the dressed cast test.

## Process

1. **Fix the scene and camera.** Use the original 1672 × 941 Hearth bar artwork in assets/art/hearth-bar.webp. Run hearthBarParty at four seconds with no speaker. Preserve the actual oak surface, cage lamps, horizon, cast eye targets and camera. The existing bar renderer samples the artwork for some of its portrait and material details.
2. **Fit the dressed actors.** Read the close-up Rook 17 and Kade 19 skeletons. Use the measured face points and starting poses in [the guide](reference/hearth-booth/guide.json). Fit eight face anchors per actor plus estimated shoulder and elbow centers. The least-squares fit penalizes bone length changes. Then the game solves its hinged arms. Calibrate the support planes and sightline depth on the actual posed mesh. These final corrections live at the end of bar-fit.py. [The resulting controls](reference/hearth-booth/seated.json) are reproducible. The camera and original skull geometry stay fixed.
3. **Fit contacts.** Cancel Rook's residual walking stride. Register the 978.5 mm workshop rest plane to 780 mm oak. Place Kade's curled upper hand across her forearm. Rotate each shoulder plate with its lining, rivets and lettering about one mount. Let the rolled leather slide over the elbow. Settle only the hem against the tabletop. Place Rook's listening fist around the bent handle, fit the finger pads around its elliptical sections and move mug and fist together by −82 mm on X and −14 mm on Z to clear his lapel.
4. **Check contact from both directions.** A hand missing the mug entirely would pass a pure collision test. Count vertices inside the handle opening, sample proximity to the strap and opposing forearm, and test actual posed triangles for strict crossings. Test the mug against Rook's arm, hand, wristband, sleeves, shirt, body and jacket. Test Kade's crossed arms against each other. Measure the minimum height over oak of each hand, arm, sleeve and band. These checks cover selected regions. They exclude coplanar faces and do not prove whole-body clearance.
5. **Check the set.** The clipped yellow area was a sandstone panel in the apron hall receiving the bar's two interior lamps. Give the exterior its own exposure and relight the caged burners. Resample contact shade from the fitted cast. Wrap the original mug geometry in a cylindrical brushed steel material with tarnish, grooves, rolled edges, and approximate window and lamp reflections. The room, pose, material and lamp changes apply only in a fresh study VM.
6. **Measure after rendering.** Check camera registration and face landmarks on the decoded files. The other 470 points come from the same frame. They test local fit and are correlated with the eight anchors. A new angle and moving footage are still needed for independent assessment.

## Capture 91bfc04267d4

| Measurement | Current game models | Fitted study |
| --- | ---: | ---: |
| Full frame mean absolute RGB difference, 0–255 | 39.43 | 33.39 |
| Red channel at 255 in the upper left 190 × 475 px | 63,855 | 6,981 |
| Rook mean distance over 470 points | 1.96 px | 5.79 px |
| Rook 95th percentile | 5.17 px | 9.73 px |
| Kade mean distance over 470 points | 5.72 px | 5.97 px |
| Kade 95th percentile | 12.43 px | 10.18 px |

The room improved the overall image metric. Both fitted faces still have larger mean errors than the live portraits. The face landmark spans are 163.7 × 183.9 px for Rook against 160.8 × 196.9 in the painting, and 155.8 × 165.7 for Kade against 163.9 × 178.1. The clipped region includes a bright lantern. Review the hair, expression and proportions directly.

The sample has zero tested crossings. Rook has 659 vertices in the handle opening and 28 within 3 mm of the strap. Kade has 19 upper hand samples within 3 mm of the opposing arm. Closest sampled vertex distances are 1.77 and 1.40 mm respectively. These are upper bounds on surface separation. Each sleeve is within one millimetre of the oak. All four regression tests passed with the close-up wardrobe.

## Next work

* Check the remaining cuff edge, Kade's fingernails and her right wrist, Rook's smile and fringe, the tight bend in his far sleeve and the position of both shoulder plates. Check the upper hand from the side. The torso and legs under the table still need a seated rig and clearance tests. The study uses a shifted standing rest plane.
* Restore the painting's depth with full patrons, rain, warm practical lights, reflections and rack detail. Check the wardrobe and mug in the changed lighting. The mug and guard calibrations are specific to this shot.
* Build the approach and listening keyframes against new approved movement guides. Follow the cup reach, wrist roll, finger closure, blink, gaze and speech separately. Preserve rigid parts, then inspect the interpolated action and run every frame through contact checks. Compare with the actual game before considering any live change.
