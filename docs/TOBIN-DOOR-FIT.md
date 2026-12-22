# Mara Senet at the service door

[Review the fixed-length neck turn](http://127.0.0.1:9222/doorfit/neck/index.html) · [Earlier turn](http://127.0.0.1:9222/doorfit/motion/index.html) · [Method and checks](#check-the-arms-hands-and-neck-through-the-turn)

[Reaction study and landmarks](http://127.0.0.1:9222/doorfit/listen/index.html) · [Room](http://127.0.0.1:9222/doorfit/index.html) · [Face](http://127.0.0.1:9222/doorfit/index.html#face) · [Harness](http://127.0.0.1:9222/doorfit/index.html#strap) · [Landmarks and joints](http://127.0.0.1:9222/doorfit/senet-marks.json)

This is the first registration of [standing study 07](SENET-FITTING.md) against the [existing doorway guide](../assets/art/tobin-back-door.webp). The initial development render shows frame 67, one-based, at its midpoint at 24 fps. A separate reaction study covers samples 67, 69, 71, 73 and 75. The two renders of frame 67 were byte-identical. The earlier [service-door review](SENET-DOOR-STUDY.md) and playable dialogue remain unchanged.

## Rebuild

Use Node 22, FFmpeg and the local study and detector files from the cast and motor pool reviews. Work at the checkout root. Choose a fresh destination when changing the fit so the earlier measurements still apply to the same image.

~~~sh
study="$HOME/Library/Application Support/Rook Meridian/Reviews/senet-standing-07"
cache="$HOME/Library/Caches/Rook Meridian"
task="$cache/shoulder/models/face_landmarker.task"
root="$HOME/Library/Application Support/Rook Meridian/Hearth"
review="$root/doorfit"
node --max-old-space-size=4096 scripts/play/door-fit-study.mjs "$study" "$review"
node --test tests/door-fit-pose.test.mjs
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 --with numpy==2.5.5 --with scipy==1.18.1 python scripts/play/door-fit-measure.py "$study" "$task" --model "$review/senet.png" --out "$review/observed.json"
~~~

Omit `--model` and set `--out` to a fresh pose file to solve from the guide again. The stored [pose](reference/tobin-door/posture.json) contains the three head angles, three translations in millimetres, chosen torso pose and measured facial anchors. Pass that third argument to the Node command for a separate trial. A fourth argument of 1 gives a faster native render. The default 2 rasterizes at 3344 × 1882 and uses a denser 4 × 4 sampling tile over the head, and resolves in linear light. If the review server is down, start it with the command below.

~~~sh
server="$PWD/scripts/previews/static-server.mjs"
(cd "$root" && node "$server" 9222)
~~~

## What was measured

1. Load the complete Senet 07 geometry and materials from the frozen viewer. Its embedded fitted joints differ from the earlier stature in the adjacent joints file. Check the three reference hashes and the portrait shader functions before reading the model.
2. Detect the face in the native artwork with the same MediaPipe task used for the [motor pool](MOTOR-KEYFRAMES.md). Solve the rigid head transform by projecting 17 fitted 3D anchors through the service camera with its 0.69 radian vertical field of view. The mean distance to the guide is **4.25 px**. Re-detecting the rendered face gives **5.41 px mean and 16.11 px at the 95th percentile** across 468 points. This second check uses the same detector and a different input. Individual iris errors are 14.20 and 6.35 px. The inner lip errors are 6.50 and 1.78 px.
3. Compare torso variations with the painting while preserving the same head. The shoulder and forearm lengths in the fitted model remain within numerical precision of the neutral measurements. These lengths alone do not establish that the pose is natural. The relative rotation of the chest and head is 85.16° across all axes. Interpolate the neck on the shortest rotation arc and keep the harness rigid in the torso frame.
4. Use the game's service camera, actual room draws and depth buffer. The room uses its production texture maps. In particular, the service wall uses cropped regions of the painting for the cabinet, jamb and window. The yard has its own atlas. The actor is rasterized from the frozen neutral geometry, including individual hair strands. The old character draw is suppressed for this study. Neither the facial overlay nor the clean comparison painting is part of the rendered person.

## Tailoring the service uniform

The standing shirt joins the arm and ribs on its camera side. A separate gathered sleeve now wraps that part of the shirt. The cut follows a lateral depth chart in the body's local coordinates. A second chart follows the leather from the back over the shoulder to the chest. The outfit includes a raised and bound collar, a rolled cuff, a bib, a wider sling and five rigid buckles. The sleeve and sling use Senet's original cloth and leather samples. The portrait camera never defines the cuts.

The wide upper buckle needed a contoured backing because a straight metal roller spanned the curve of the shoulder. The renderer checks the five roller axes against the emitted keeper triangles at five points each. All sampled rollers engage the leather by 0.96 mm. That check does not test the entire harness for collision. Inspection from two 56° oblique views exposed a separate problem where a lateral sampling ray missed the sleeve and landed on the ribs. The arm now has a separate underarm return. This fitting covers the camera side only. Check the roll against the hidden forearm and the bib at its lower edge before moving the arm.

## The reaction beat

[Reaction guide](reference/tobin-door/listen.webp) · [Solved samples](reference/tobin-door/reaction.json) · [Measured track](http://127.0.0.1:9222/doorfit/listen/track.json)

The built-in imagegen tool edited the original game painting to provide a second guide. The 1672 × 941 result was encoded as WebP at quality 94. The prompt was

> Use case: identity-preserve. Input image 1 is the edit target and preceding keyframe. Generate the single next reaction keyframe of this original Rook Meridian story as a full 16:9 cinematic frame. Locked camera. Keep EXACT same woman, age, facial structure, skin tone, freckles, damp curls, bun, shirt, shoulder seam, harness, shoulder and arm silhouette, body proportions, position, rainy workshop, sky, window, yard, foreground furniture, lamp light, and photographic texture. Change only her head and expression in a subtle natural response a third of a second later. She has heard Rook standing OFF CAMERA to the LEFT of the picture. Her eyes look decisively SCREEN LEFT past the lamp, pupils aiming at the same unseen person, both irises plainly visible, absolutely no eye contact with camera. Her chin dips a little, face turns about five degrees toward screen left so nose is more centered on face. Her brows draw together slightly and her lips gently press closed in wary concentration. Leave the shoulders still. Maintain the exact same frame and lens, no crop, no zoom, no new character, no text or marks, no inset.

The guide rotated the head farther than requested. A head-only fit would require over 106° of relative rotation. The solver therefore fits a rigid torso as well as the head. It penalizes movement of six shoulder, sleeve and strap locations and excessive neck rotation. It also holds the coat back from the chin. All body dimensions stay fixed. The five fitted relative angles lie between 84.67° and 85.16°, near the original pose. This is still a large turn. The rotation and translation limits are staging choices, with no claim of a full biomechanics simulation.

At 69 the eyes have completed half their travel. At 71 they reach the game's close-shot listener mark for Rook. Each eye rotates from its own orbital centre. The brow, upper cheeks and lips tense on a separate curve. The jaw stays closed during this silent beat. The turn interpolates actual transforms in 3D. The reaction guide is held beside intermediate frames as a destination only. The room, recorded performance metadata and camera come from the corresponding gameplay clock. Sparse playback deliberately slows down the five samples for inspection.

The final 17-anchor fit averaged 3.50 px. The detector on the rendered endpoint measured 4.30 px mean and 11.52 px at the 95th percentile over 468 landmarks. The two iris offsets were 6.97 and 5.19 px. Five sample rays along the lower chin were in front of the uniform where their projections overlapped. The closest depth differences at frames 71, 73 and 75 were 11.63, 21.50 and 45.83 mm. There was no overlap at those sample points on 67 or 69. These measurements check the camera view only. They do not establish material clearance in other poses or angles.

To rebuild the reaction after the initial study, run the following at the checkout root. The first command defines the Python environment. Use the saved reaction JSON in place of the solve step to reproduce the exact poses.

~~~sh
door_measure() {
  uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 --with numpy==2.5.5 --with scipy==1.18.1 python scripts/play/door-fit-measure.py "$study" "$task" --guide docs/reference/tobin-door/listen.webp "$@"
}
door_measure --reaction docs/reference/tobin-door/posture.json --out "$review/reaction.json"
node --max-old-space-size=4096 scripts/play/door-fit-study.mjs "$study" "$review/listen" "$review/reaction.json"
door_measure --score-beat "$review/listen" --out "$review/listen/track.json"
~~~

## Open visual decisions

- Compare the jaw and exposed neckline at 75. The chin sits closer to the shoulder in projection and the top buckle has moved away from the guide. The nose lighting, hair highlights, arm folds and wet material still differ. The low errors on detected landmarks cannot resolve those questions.
- Revisit actual speech, jaw, lids, teeth, tongue and listener reactions separately. The recording pose appears in the report for context. This study tests one silent expression.
- The current fit is in camera space for the close shot. Register the feet, shoulder and contact with the cart in room coordinates before using a second camera. Use the original 25, 43, 67, 121 and 182 comparison times plus independent frames. Check the turn and gestures at normal speed before proposing a runtime change.

## The 60 fps reaction

[Normal and slow playback](http://127.0.0.1:9222/doorfit/motion/index.html) · [Video](http://127.0.0.1:9222/doorfit/motion/senet-turn.mp4) · [Geometry](http://127.0.0.1:9222/doorfit/motion/geometry.json) · [Luminance track](http://127.0.0.1:9222/doorfit/motion/shimmer.json)

The earlier studies stay available for comparison. The new turn moves between the original dialogue samples at 2.770833 and 3.104167 seconds. Render the whole 3D scene at 60 Hz. The file contains 20 distinct instants in the one-third-second interval. The slider ends on a separate exact endpoint still to avoid extending the recording. Encoding pads the 941-pixel height to 942 with a single black row for 4:2:0. The comparison has no audio.

~~~sh
work="$cache/doorfit/final"
movie="$review/motion"
DOOR_WORKERS=2 node scripts/play/door-fit-film.mjs "$study" "$work" "$movie"
uv run --no-project --with opencv-contrib-python==5.1.0.95 --with numpy==2.5.5 --with scipy==1.18.1 python scripts/play/door-fit-shimmer.py "$work" "$movie"
~~~

Use a fresh work directory when revising the lighting or fit. The optional fourth argument `assemble` re-encodes previously rendered exposures and updates just the page and video. The geometry checks run before the encoder. They check the sampling grid, timestamps, angle, sleeve fasteners and jaw. Run the luminance check again after any encode.

- The eyes accelerate toward Rook’s listener mark. They cover 94% of the angular adjustment by halfway and reach the listener by sample 13. Each orbit uses the same point in room coordinates. Head motion and brow tension settle separately. The shirt, head and equipment retain their existing dimensions.
- The frontal chin-depth check had missed intersections in the back of the collar. A second check now tests non-coplanar triangle crossings around the jaw, collar and upper harness, including their hidden sides. The rear collar yields to the jaw while its lower seam stays fixed. The 21 sampled poses and their adjacent held poses cleared this test. A separate check of the five original poses found no skin crossing the new brass frames, pins or rollers. These checks cover the named surfaces at sampled times. They cannot rule out a contact between instants.
- A warm interior light catches the nose, cheeks and lips. Cooler highlights break across the curls. The shader estimates the broad skin normal over several neighbouring samples and computes the moisture pattern in the original surface coordinates. The exact position of each hair strand still follows the head rigidly. A separate loose-strand dynamics pass remains open.
- The luminance test tracks hair, cheek and sleeve patches in both directions. It rejects points whose forward and reverse tracking disagree by more than 0.75 px. It compares each retained sample to the average of its tracked neighbours in time. This detects brief light changes, including intentional highlights. It is not a perceptual verdict. The same tracks are measured in the source images and the decoded file.

The revised 60 Hz encode measured 20 distinct decoded frames at 60/1 fps over 0.333333 seconds. The largest single-frame mean absolute luminance error after encoding was 1.21 on the 0–255 scale. The largest frame-wise 95th percentile residuals were 6 levels on hair, 3 on cheek and 3.5 on sleeve. The largest hair change occurred at sample 12. I inspected the decoded frames on either side of that sample and the sharper wet highlights remain visible. Check those moving highlights at both normal and quarter speed before approving.

### Eye timing and the edges of the shot

Gameplay data indicate no blink here. At the peak of the first glance, the upper lid obscured too much of the far iris. I checked samples 7 through 13 in close-up. I slowed the early eye travel, reducing peak yaw in the far eye from 35.1° to 32.5°. I also increased apparent iris size under the cornea and shaded the exposed sclera beneath the lid. The eyelids still need their own follow motion. Use **Eyes** and step through samples 9–13 to check both pupils.

Two adjacent samples at −1 and +21 use the actual room clock with the corresponding character pose held at rest. The geometry report lists them separately. The luminance test found zero change throughout the 111 × 149 px face region at both cuts. It leaves the weather free to move. These checks are internal to the standing 07 study. Continuity into the older playable actor remains unverified. The surrounding 07 performances still need to be fitted.

## Check the arms, hands and neck through the turn

The 20 movie frames show a short over-the-shoulder glance. The whole standing body turns and translates under Senet’s head. Her hands, elbows and legs have no independent motion. The moving mouth and eyes use soft tissue and cornea controls. The fitted study and the playable conversation still use separate models.

Use the embedded landmarks from `readStanding`. The companion `joints.json` describes a different scale. For instance the left wrist sits at 872.94 mm in the fitted page and 819.9 mm in the sidecar. The two hand roots are palmar marks, 9.07 mm and 8.06 mm from the corresponding wrist centres. Preserve those distances when checking a pose. Treating them as separate wrist joints would falsely report a detached hand.

Each arm contributes an upper arm, a forearm, a wrist-to-palm offset and five four-link digit chains. Both legs add four more links. The original 50 lengths hold to within 6.11 × 10⁻¹⁶ m over the 20 exposures, separate endpoint and two surrounding holds. The old rig blends the neck as skin between two camera fits. It has no measured cervical joints. A line traced inside the neck from the bottom of the blend at (0, 1375, −25) to the skull at (0, 1513, 0), in standing millimetres, grew by 21.715 mm at its peak relative to its 140.246 mm rest length. The earlier transverse checks missed that longitudinal drift.

### Fit a fixed support

1. Keep the two fitted head poses, eye targets, camera, timing and expressions. Treat the line above as one rigid support. Sample it in eight sections to catch a loose ring between the anchors. The individual vertebrae remain unmeasured.
2. Move the whole shoulder and its loaded sling together. A pure translation to correct length cut the jaw into the folded collar and shoulder strap. A pitch adjustment of 7.2° followed by projection of the neck base onto a sphere around the skull cleared the strap. Turn the soft collar down up to 18 mm more and tuck its binding and the cut edge of the shirt together. Check both hidden sides through the turn.
3. Interpolate the rotation of each neck ring, then translate its centre to the corresponding distance from the shoulder. A flat spot at the start of the weight curve left the bottom section as much as 4.86 mm off the shaft. The corrected weights start at the base. Taper the influence at the sides of the neck. The initial vertical mask incorrectly rotated shoulder tissue through the sleeve, confirmed by tracing the visible triangles near (715, 526) on the closing frame.
4. Compare all skin points at least 110 mm from centre against the torso. The corrected take leaves 15,650 outer shoulder and limb vertices on that transform at every sample. This also catches motion under the sling. Recheck the 17 face landmarks and compare the six sleeve marks used by the original fitter. The sleeve marks moved 13.25 px RMS across the 21 poses at 1672 × 941. The largest displacement was 30.58 px at the lowest sleeve point. These differences are against the earlier render.

### Rebuild and inspect

Use a fresh pair of directories. Restore the shell variables in the initial rebuild instructions first.

~~~sh
work="$cache/doorfit/bones/rigid"
movie="$review/neck"
ROOK_SENET_STUDY="$study" node --test tests/door-fit-pose.test.mjs
DOOR_WORKERS=4 node scripts/play/door-fit-film.mjs "$study" "$work" "$movie" render --fixed-neck
node scripts/play/skeleton-audit.mjs "$movie/skeleton.json"
uv run --no-project --with opencv-contrib-python==5.1.0.95 --with numpy==2.5.5 --with scipy==1.18.1 python scripts/play/door-fit-shimmer.py "$work" "$movie"
~~~

Omit `--fixed-neck` only when reproducing the earlier study in a different folder. For reassembly retain the flag and replace `render` with `assemble`. The audit checks projected shoulder, elbow and wrist positions in the rendered measurements before encoding. A pose from the other fit should fail. The [joint trace](http://127.0.0.1:9222/doorfit/neck/skeleton.json) starts with the leading hold at index 0. Indices 1–20 are the movie frames, 21 is the endpoint still and 22 is the trailing hold. The [length report](http://127.0.0.1:9222/doorfit/neck/lengths.json) uses metres and the shared 10⁻⁹ m numerical tolerance.

### Measured result

The corrected support held its 140.246 mm span at all 23 sample times. The largest length error among 58 checked links was below 3.31 × 10⁻¹⁵ m. The largest join error was below 1.03 × 10⁻¹⁴ m. The fitted head turn ranged from 83.34° to 83.78° relative to the torso. Face registration stayed at 4.25 px mean error for frame 67 and 3.50 px for frame 75. These measurements use the 17 fitting anchors. An independent face detection remains open.

The tested jaw region had no non-coplanar triangle crossings with the collar, shirt opening or harness. Chin rays hit cloth at 17 of 23 sample times. The smallest camera-axis clearance among those hits was 24.05 mm. A missed ray gives no clearance measurement. Other possible contacts outside the test region remain unverified.

The film decoded to 20 distinct images in one third of a second. The largest per-frame mean luminance difference from the source was 1.211 on the 0–255 scale. The face patch stayed unchanged between each hold and its adjoining frame. Local Chrome checks covered the guide, eye crop, stepping, quarter speed and transition to the separate endpoint. Compare the higher shoulder and the exposed side of the neck at the end of the turn. Visual approval and gameplay integration remain open.
