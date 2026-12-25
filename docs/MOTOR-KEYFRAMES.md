# Hearth · fitting the handover to keyframes

[Latest comparison](http://127.0.0.1:9222/posture/timing.html#frame=132) · [Full shot](http://127.0.0.1:9222/posture/index.html) · [Rebuild the comparison](#rebuild-the-posture-review)

Jeremy accepted the seated handover through frame 159 as the working standard. Later poses and the production integration are still under review. Jeremy redirected the process after the earlier animated handover looked unnatural. In each scene, finish and inventory the models first. Generate a starting image from the model references. Fit the entire set, cast and camera to that image. Generate subsequent poses from the **same opening image**, fit their changes in three dimensions, then interpolate. Review the resulting animation before expanding this process to another room.

## Letting go

[Frame 180 comparison](http://127.0.0.1:9222/release/release/) · [Full take with speech](http://127.0.0.1:9222/release/voice.mp4) · [Guide](reference/motor-pool/release.png) · [Prompt](reference/motor-pool/release-prompt.txt)

Built-in imagegen used the seated slide as its input. Keep the accepted poses through frame 159. Unload the index pad first, then open the wrist and draw the elbow back. The end of this shot catches the hand in motion, before the elbow has settled. Keep the key stationary. A trial with greater elbow travel folded the cloth through the armhole. Check the shoulder, elbow, fingers, underside and rear in addition to the front silhouette.

The opening, attention, reach and slide images matched the accepted PNGs byte for byte. All 22 samples from 159 through 180 cleared the measured armhole, elbow and hand intersections. The hand finished 67.3 mm above the counter. Projected thumb, index and middle tips ended about 7, 5 and 12 pixels from the new marks at 1672 × 941. The key position and ring angle still differ from the guide. Do not reuse pins from the earlier poses. The remaining finger relaxation, listener response, pickup and full room lighting are open.

Use the same costume inputs as the posture study below. The short check covers only the lift. A full sweep covers 0 through 180.

```sh
node scripts/play/motor-blocking.mjs "$root/release" "$costume" --release --voice --supersample --workers=4
ROOK_FIT_COSTUME="$costume" node --test tests/motor-release.test.mjs
node scripts/play/motor-blocking.mjs "$root/release" "$costume" --release --audit-armhole --sweep
```

## Seated proportions and the end of the turn

[Both seats](http://127.0.0.1:9222/posture/timing.html#frame=132) · [Kade at Push](http://127.0.0.1:9222/posture/kade.html#frame=159) · [Rook at Opening](http://127.0.0.1:9222/posture/rook.html#frame=0) · [Dialogue](http://127.0.0.1:9222/posture/voice.mp4)

The columns show the selected painting, the working-shoulder take and the new take. Watch at normal speed, then step from Reach through Between and Rounded to Push. The links above the movie keep the frame when changing views. Use Mark frame and share the resulting link. A pin belongs only to the view and take where it was made.

Jeremy reported a twisted neck at the end, pinched cheeks and oversized heads on both seated figures. The pilot keeps the seat bases, chest motion and key contact fixed. It changes how the heads sit above the shoulders. It still needs visual sign-off.

1. Try the lens separately. Moving back alone barely changed the apparent proportions. The selected camera retreats 290 mm, rises 27 mm along camera up, and preserves magnification at 1.43 m. Lower and recenter the head offsets in room space. Preserve the interpolated motion through Reach. At Push the lateral offset changes from −35.9 to −10.9 mm and roll from 18.9° to 14.0°.
2. Reduce added hair loft by 23%, keep the skull dimensions, ease the cheek into the jaw on both sides and support the nape beneath the ear. Apply the shape to the rest and grip meshes together. Locate the small liner triangles in their original coordinates **before** changing the neck. Reversing that order folded two faces in the first trial.
3. Fill Rook’s jacket across the shoulders. Confine Kade’s raised collar to the neck inside the harness. A wider lift exposed liner in the rear inspection at frames 112–120. Keep the same plate mounts and solve the local shadow below the jaw separately.
4. Check facial orientation, inside-mouth intersections, the collar and guard from behind through the entire turn. The posture comparison now rejects the failed trial. The corrected sweep has positive neck orientation throughout, maximum signed area ratio 2.11 instead of 2.79, no separated paired edges, and no lining visible in the rear test. Arm paths, hand contact and dialogue controls agree with the earlier sweep when comparing in world space. The tag’s screen position changes with the lens.

**Tradeoffs.** At Push the visible head span including hair in the native material masks falls from 328 to 305 px for Rook and from 335 to 308 px for Kade. Facial landmarks sit lower and raw average offsets from the guide rise to 18 and 33 px. The tag centre misses by 18 px. Review those differences before changing the seat heights or refitting the framing. Keep the plate, hand and both faces in the same objective. The diagnostic masks also show a two-pixel opening at Rook’s sleeve near (672,496), a single collar pixel at frame 87, an isolated guard-edge pixel at 105 and small glimpses around the hair. Check the brightly lit waist lining separately from the rear seam. The original take’s fixed pixel tests are specific to its lens.

### Rebuild the posture review

Use the local roots, wardrobe, detector files, KTH archive and previous key-shoulder take from [the paired review](#rebuild-the-paired-review). The original command without --posture still builds that earlier take. Render in a fresh folder for each new revision to preserve pin coordinates. Use a separate output for the two material audits and keep the previous take available until the paired movies have been encoded.

~~~sh
take="$root/posture"
node scripts/play/motor-blocking.mjs "$take" "$costume" --posture --voice --supersample --workers=4 --sweep
for mode in reaching shoulder grip rook speech
do
  node scripts/play/motor-blocking.mjs "$take" "$costume" --posture --supersample "--inspect-$mode"
done
node scripts/play/motor-blocking.mjs "$take" "$costume" --posture --audit-armhole --sweep
node scripts/play/motor-blocking.mjs "$cache/postureids" "$costume" --posture --head-mattes
node scripts/play/motor-blocking.mjs "$cache/posturegaps" "$costume" --posture --audit-gaps --sweep
node scripts/play/motor-mouth-review.mjs "$take/jaws"
node scripts/play/motor-vowel-review.mjs "$take"
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$cache/handover.zip" --review "$take"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$root/key-shoulder" "$take" "$cache/postureids" "$cache/models" --posture --report --speech
node scripts/play/motor-timing-review.mjs "$root/key-shoulder" "$take" --posture
node --test tests/motor-posture.test.mjs
~~~

## Kade’s working shoulder

The arm on picture left passes the key. Compare [Reach](http://127.0.0.1:9222/key-shoulder/timing.html#frame=132) and [Push](http://127.0.0.1:9222/key-shoulder/timing.html#frame=159) with the [three painted poses](http://127.0.0.1:9222/key-shoulder/sleeve.html). In **Show joints**, solid dots mark the rig. Dashed rings estimate the joint centres under the painted coat. They appear only on paused frames 0, 132 and 159. Glance reuses the opening targets. At normal speed watch where the outer pocket meets the plate. The [reverse views](http://127.0.0.1:9222/key-shoulder/reaching/index.html) follow the plate, so judge displacement in the fixed main shot. Use **Mark frame** to share a point on this take only.

1. Preserve the approved neutral geometry and the existing dressing pattern. Fit the five ceramic details and sixteen outline supports against all three independent guides. Solving just for a moving rigid mount with no contact constraints allowed about 45 mm of travel relative to the shoulder. Reject that solution. Smaller fits traded a worse opening for a better push or crossed the sleeve.
2. Keep the existing rigid mount and its load-bearing roll. Sweep small changes in clavicle protraction, elevation and elbow swivel through the actual dressed pose with the wrist target fixed. Relative to 0ccc9623, the reach coefficients change by (+0.008, −0.042, +0.009) radians and the end values by (+0.014, −0.008, −0.023). These are controls of the existing continuous curves. Keep both onset and release. Check the outline, seam, armpit, lining and contact at intermediate times before committing to a movie.
3. Limiting edge stretch still let adjacent triangles hinge through one another in the posterior armpit. In the neutral mesh pair each shared edge’s opposite corners across the fold. Limit their compression to 25% before each edge relaxation. This preserves bending outside the patch. Move the lining half a millimetre farther under the rear yoke. The previous eight sampled views missed one exposed pixel at 113 and four at 114. Keep those frames in the quick audit and run the complete sweep for sign-off.
4. The new shoulder motion made the pocket hollow 14.26 pixels deep at Reach. Return 1.8 mm to the outer sleeve between the lower folds. The hollow measures 12.49 pixels with the same projected sections and the same 14-pixel limit.
5. For the visible load under the plate, use the posed shell vertices as samples for soft contact shading on the padding, sleeve and coat. The effect fades over 31 mm. The same 3D distances apply to all cameras. The sleeve and shoulder checks remain independent of the lighting.

| Guide at 1672 × 941 | Shoulder miss, px | Elbow miss, px | Mean plate detail miss, px | Mean outline miss, px |
| --- | ---: | ---: | ---: | ---: |
| Opening | 26 → 26 | 27 → 27 | 23.9 → 23.9 | 18.0 → 18.0 |
| Reach | 34 → 27 | 16 → 16 | 17.0 → 14.0 | 9.8 → 10.2 |
| Push | 42 → 40 | 36 → 33 | 27.5 → 25.2 | 15.1 → 13.2 |

The reach outline is a little worse. The shoulder is still high at full extension and the shapes of the lower rim and pocket differ visibly. The shoulder in the painting is inferred from the clothing, so a small numerical gain alone cannot settle the visual question.

Across the 160 frames the new fit moves the shoulder by at most 8.81 mm and the elbow by at most 8.85 mm. Peak elbow-angle change falls from 1.04° to 0.94° per frame at 60 Hz. The measured hand position agrees within floating point precision. The key, grip, head, chest and speech controls agree exactly. Check those independently with `--key-arm`, which permits both clavicle axes and swivel to change. Use the stricter `--shoulder` for elevation alone.

All 281 fold constraints act on the existing 870-face patch. The 245 measured upper-arm edges show up to 23.0% change from the neutral pattern, up from 21.6%. Minimum working sleeve clearance fell from 1.8 to 0.9 mm. None of the checked lining, wrist or plate crossings occurred. The rear material pass measured zero exposed lining pixels across the take. In the main view the moving plate now leaves a single diagonal exterior corner at (1135, 387) on frame 96. The previous one at (1135, 392) on frames 93–96 disappeared. Keep checking for actual enclosed holes separately.

The [motion chart](http://127.0.0.1:9222/key-shoulder/motion.html) uses the same KTH record as the original timing study. Kade’s forearm marker crosses half displacement two frames after the hand (33 ms at 60 Hz). The giver in the baton example trails by 29 samples (242 ms at 120 Hz). Kade has a shorter, supported push. Use the example to check the order of motion. For a closer timing fit seek a seated slide with continuous table contact before changing the performance clock.

### Rebuild the paired review

Use the same close-up wardrobe in both checkouts. Keep the studies outside the served game. The local review server root contains only review files. The following commands use the Mac study locations. Run each capture from its own checkout. Keep each directory tied to one revision so pins remain meaningful.

~~~sh
root="$HOME/Library/Application Support/Rook Meridian/Hearth"
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
cache="$HOME/Library/Caches/Rook Meridian/shoulder"
costume="$cache/cast"
mkdir -p "$costume" "$root"
# Rebuild once if missing. Use Node 22 with the Python tools on PATH.
MOTOR_CLOSEUP=1 ROOK_LISTENING_FIST=1 ROOK_TURNED_CUFF=1 uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 node scripts/play/bake-motor-cast.mjs "$reviews" "$costume" rook
MOTOR_CLOSEUP=1 KADE_TURNED_CUFF=1 uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 node scripts/play/bake-motor-cast.mjs "$reviews" "$costume" kade
MOTOR_CAST_DIR="$costume" node scripts/play/bake-motor-pigment.mjs "$reviews" "$costume" rook kade
# At 0ccc9623 use take="$root/sewn". On this revision use the following.
take="$root/key-shoulder"
node scripts/play/motor-blocking.mjs "$take" "$costume" --voice --supersample --workers=4 --sweep
for mode in reaching shoulder grip rook speech
do
  node scripts/play/motor-blocking.mjs "$take" "$costume" --supersample "--inspect-$mode"
done
node scripts/play/motor-mouth-review.mjs "$take/jaws"
node scripts/play/motor-vowel-review.mjs "$take"
node --max-old-space-size=6144 scripts/play/motor-neutral-review.mjs "$reviews" "$costume" "$take/neutral"
# On this revision, restore missing inputs as needed. Both Python scripts check the files.
mkdir -p "$cache/models"
mp=https://storage.googleapis.com/mediapipe-models
curl -fL "$mp/face_landmarker/face_landmarker/float16/1/face_landmarker.task" -o "$cache/models/face_landmarker.task"
curl -fL "$mp/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite" -o "$cache/models/selfie.tflite"
curl -fL https://raw.githubusercontent.com/KTH-RPL/handovers_dataset/main/one_saved_handover_New.zip -o "$cache/handover.zip"
node scripts/play/motor-blocking.mjs "$take" "$costume" --audit-armhole --sweep
node scripts/play/motor-blocking.mjs "$cache/ids" "$costume" --head-mattes
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$cache/handover.zip" --review "$take"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$root/sewn" "$take" "$cache/ids" "$cache/models" --key-arm --report --speech
node scripts/play/motor-timing-review.mjs "$root/sewn" "$take" --key-arm
server="$PWD/scripts/previews/static-server.mjs"
(cd "$root" && node "$server" 9222)
~~~

## Reproduce the study

From the expansion checkout with Node 22, FFmpeg and FFprobe available, use a fresh output directory. The fit is checked in. Python is needed for the tailored exports and for recalculating the fits.

~~~sh
out=$(mktemp -d)
node scripts/play/motor-blocking.mjs "$out/standard" --voice --sweep
~~~

For the two turned cuffs, use a separate output directory for the alternate geometry and matching pigment atlas. This variant needs Jeremy's local source studies. The longer sleeves remain the gameplay exports. Keep this directory separate from the standard exports. Providing both actors here selects the tailored pose controls.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
costume=$(mktemp -d)
MOTOR_CLOSEUP=1 ROOK_LISTENING_FIST=1 ROOK_TURNED_CUFF=1 uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 node scripts/play/bake-motor-cast.mjs "$reviews" "$costume" rook
MOTOR_CLOSEUP=1 KADE_TURNED_CUFF=1 uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 node scripts/play/bake-motor-cast.mjs "$reviews" "$costume" kade
MOTOR_CAST_DIR="$costume" node scripts/play/bake-motor-pigment.mjs "$reviews" "$costume" rook kade
node scripts/play/motor-blocking.mjs "$out/sewn" "$costume" --voice --sweep --supersample --workers=6
node scripts/play/motor-blocking.mjs "$out/sewn" "$costume" --supersample --inspect-grip
node scripts/play/motor-blocking.mjs "$out/sewn" "$costume" --supersample --inspect-rook
node scripts/play/motor-blocking.mjs "$out/sewn" "$costume" --supersample --inspect-shoulder
node scripts/play/motor-blocking.mjs "$out/sewn" "$costume" --supersample --inspect-reaching
node scripts/play/motor-mouth-review.mjs "$out/sewn/jaws"
node scripts/play/motor-neutral-review.mjs "$reviews" "$costume" "$out/sewn/neutral"
node scripts/play/motor-blocking.mjs "$out/sewn" "$costume" --inspect-speech --supersample
server="$PWD/scripts/previews/static-server.mjs"
(cd "$out" && node "$server" 9222)
~~~

The 160 frames cover 0 through 2.65 s at 60 Hz, ending during Kade's line. The --movie switch makes a silent movie. The --voice switch also muxes the matching recording from VoiceBank into a second file. Neither starts playback. Both use the audio timing for articulation. The tailored study uses --supersample for a 3344 × 1882 raster resolved to 1672 × 941. The encoder pads one row for 4:2:0 video. Omit --workers=6 for sequential rendering on smaller machines. Each worker owns a complete, separate game VM. The parent encodes the resulting frames in order. Every image on the 3D side is generated anew. Keep the reference art outside the runtime and do not use the movie as an input to the next capture.

Select the opening, glance, reach or push, then use the divider to compare the painted guide with the 3D still. Choose a close-up of either actor or the hands. Play or step one frame at a time. Each guide stays fixed during playback. Frame numbers start at zero. Compare 0, 64, 132 and 159 to the four keys. The second still is exactly 1.06 s, between video frames 63 and 64. Use Back to still for measured landmarks. Sound starts off. When giving feedback, record the study folder, reference, frame and feature so comments stay with the right version.

## Establish the first frame

1. Inventory Rook 17, Kade 19, the triangular ignition plate with leather loop, the two lamp cages, tool case, rag and bearing, torch tray, mug, worktop, Waylark with landing gear, boarding ladder, cart, gantry, chain block and bay. Compare the model versions and wardrobe before fitting. The painted frame also contains distant workers, equipment and an exterior skyline that still need attention.
2. Use imagegen with the original Hearth handover artwork as the composition and material reference, and each approved character's face and body sheets as the identity inputs. Specify the precise contact state. Rook listens, Kade touches the plate and neither has moved it. Keep all four hands in physically possible positions. Save the generated frame at its original size in docs/reference/motor-pool under a new name.
3. Mark features in the native pixel grid. The entries in targets.json are x, y and a fitting weight expressed as a pixel tolerance. Small values give more influence to measured features. Hidden shoulders, elbows, the far eye and wrist centres are estimates. Record these separately from the final projected positions. Hair uses the highest vertex, which can switch locks as the head turns.
4. Read the actual skeletons, including both fitted eye centres, from the runtime exports. Solve with a single perspective lens. The model axes are metres and radians. Local frame coordinates are relative to [93, 0, 3] m before the bench assembly moves 5.82 m down the bay. Share this offset with the contact map, lamps and floor shadows. Constrain arm lengths, hip clearance, gaze, torso angles, wrist height and elbow support. A solved elbow guides the bend plane. The in-game solver reconstructs the hinge and forearm from the original lengths.
5. Fit props as rigid groups at their seat points. The case mark is on its visible lid strap. The hook mark is near the bottom of the hanging block. Move the trolley on its rails and preserve the ladder attachment to the hull. Check the actual projected vertices after dressing the set. Treat numerical fit and visual review separately.

## Subsequent poses

Use the opening image as the edit target and the face sheets as identity references. In the second image the pilots lower their eyes to the key on the vowel in “paper”. The hands, equipment and camera remain fixed. The solver fits both the absolute screen coordinates and their changes to a rotation about each neck. The pupils lead the head, Kade leads Rook and the head angles ease in and out. The timing between stills is authored. No optical flow, photographed background, generated character card or image morph is used.

The third image uses the same opening, the downward glance and the two character sheets. Kade slides the tag and Rook waits. The target is measured in slide.json. The guide is 1671 × 941, displayed on the common 1672 × 941 canvas. Trace the centre of the plate separately from the contact patch. Locate the patch on the enamel relative to the actual pad on the pressed hand. Intersect the camera ray through the target with the bench plane. A single transform carries the plate, clasp and loop. Solve for Kade's pelvis, chest, head, arm hinges and grip rotation while preserving her left wrist and both feet. Guide her elbow over the worktop during the push. Interpolate the pose controls and re-solve the limbs on every frame.

### Check an in-between pose before fitting it

Generate an additional image from the artwork alone, then use a tracked prop to locate its closest frame in the frozen take. [The reference, prompt and results](reference/motor-pool/REACH.md) document the mid-reach check. Save a comparison before including the new marks in the solver. The current four-key solve uses this reference at 2.20 s. Another independent check requires another image.

Match the angle and angular velocity at that time with a cubic through the head turn. Use a shared tangent where both segments turn the same way and zero velocity at reversals. Add a smooth, local offset to Kade’s clavicle, elbow swivel and hand heading. Apply the same time function in the offline solve and the rehearsal. For the pushing arm, penalize individual misses over 32 px to keep the wrist from dominating the shoulder fit. Test actual deformed surfaces for intersections and check recorded head and arm controls around frame 132 for jumps.

In the [first four-key study](http://127.0.0.1:9222/curve/index.html), across the same four frames before and after the refit, 32 facial marks improved from 7.80 px mean and 25 px worst to 6.77 and 15. The 48 arm marks improved from 30.50 px mean and 45 worst to 28.96 and 44. These are projection distances. Marking a hidden shoulder is imprecise. Inspect sleeve edges and the weight on each hand as well.

In profiles.json the hair measurements are the left, top, right, minimum x+y and maximum x−y supports. The hand uses right, top, bottom, maximum x−y and maximum x+y. The oblique distances are unnormalized. These are hand-measured guides. Reproject the convex hull of the locks and the fitted palm instead of tracking a particular lock of hair or fingertip. The ear centres are estimates. The pose report also measures the deformed outlines independently of the fit. The chin pin uses the skull landmark, so inspect the moving chin separately during speech. The rolled variant solves a curled hand against the knuckles and the pinky edge using the baked finger patch. Keep the new curl exclusive to this study until the transition to receipt also passes the contact checks.

## Fit the clothing and hands in motion

1. Fit each palm separately in its own wrist frame. Separate the thumb web and digit chains before simplifying the mesh. A fist can look reasonable while the fingers cross inside it. Adjust the three link angles and the amount the fingers spread, then fit the surrounding skin to the pose while preserving local edge lengths. For the slide, bring both the index and middle finger down to the enamel. Check the bearing fingers from several angles. One rejected version had no internal crossings but rested on the thumb.
2. Use the connected right forearm under Kade’s uniform. The cuff, its facing, bindings and strap roll together. The 40 edges of the liner at the wrist meet 80 on the hand. Subdivide that boundary once, register the resulting pairs in the neutral mesh, and give the two sides identical wrist motion and shared normals. Keep their pigment charts separate.
3. Mark garment bounds in sleeves.json in left, top, right, bottom order. Use null for a hidden side. These bounds are estimates from the reference paintings. Some cover only the visible part of a garment. Compare the deformed cloth and armor after inverse kinematics, using the same lens as the shot. The Python solver sends controls to the game rig through a Node worker. It measures the actual posed vertices without drawing the hall for each trial.
4. Each shoulders.json row begins with clavicle yaw and elevation, then elbow swivel in radians. Braced hands add X and Z offsets in metres and pitch, roll and yaw changes in radians. The pushing hand adds just a yaw offset. Pin a point on the index pad in the key’s frame and pivot the hand around that point. Use the original common clock during the solve. In the final rehearsal separate the clavicle timing from the hand, which stays attached to the plate. Apply the standing collar and yoke loft after the arm solve. Sample intervening times inside the solver so the cuff clears the counter during the reach.
5. Regenerate fit.json, then grip.json, then shoulders.json, portraits.json and groom.json in that order. Each command reads the preceding **checked-in** file. If a result changes, inspect it and update the corresponding input before continuing. Verify both costumes. The optional full render tests need the study assets.

~~~sh
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-blocking.py > "$out/fit.json"
diff -u docs/reference/motor-pool/fit.json "$out/fit.json"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-blocking.py "$costume/rook-17.bin" > "$out/grip.json"
diff -u docs/reference/motor-pool/grip.json "$out/grip.json"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-sleeves.py "$costume" > "$out/shoulders.json"
diff -u docs/reference/motor-pool/shoulders.json "$out/shoulders.json"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-blocking.py --portraits > "$out/portraits.json"
diff -u docs/reference/motor-pool/portraits.json "$out/portraits.json"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-blocking.py --groom > "$out/groom.json"
diff -u docs/reference/motor-pool/groom.json "$out/groom.json"
ROOK_FIT_ART=1 ROOK_FIT_COSTUME="$costume" node --test tests/motor-blocking.test.mjs tests/motor-cast.test.mjs tests/motor-comparison.test.mjs
~~~

Inspect the new solve before replacing fit.json. The renderer writes marks.json in all four comparison folders. Compare the target pixels to the actual posed joints and separately read the minimum sleeve and hand heights above the top in millimetres. The hand on the raised plate must clear the metal table. Check contact with the enamel independently. A projection can fit while a sleeve cuts the other arm or a finger floats. With --sweep, inspect sweep.json for each of the 160 samples. The heights are in millimetres. Check the minimum gap to the table for all sleeves and palms, the lowest fingertip relative to the enamel, the clearance from Rook along the slide axis, and the triangle intersections with the raised parts of the key. The tailored sweep also measures the largest gap along the 80 wrist pairs. At each of the four keys the hands field in marks.json counts strict triangle crossings within each hand. The test excludes shared vertices and coplanar contact. Crossings between hands and sleeves and self-intersections between keys still need separate checks.

In the first three keys, the 36 projected shoulder, elbow and wrist centres averaged 40.3 px of error in the earlier [motion study](http://127.0.0.1:9222/motion/index.html), with a maximum of 62 px. In the original tailored study these values are 30.5 and 45 px. A trial with smaller error let the fingers cross. This measurement includes inferred joint centres and repeated marks between the opening and the glance. It does not quantify overall image similarity.

## Listening pose and movement timing

This take follows the [contact study](http://127.0.0.1:9222/contact/index.html). Compare the same frame on both pages. Keep the neutral exports, the camera, the handover artwork and the shot time fixed during a comparison. The two resting hands and the sliding key are three separate contact problems.

1. Check pairs of vertices that represent the same point on either side of a material split. Compare their **posed** positions. At the opening, Rook had gaps as large as 35.6 mm at the collar and 111.8 mm at the upper arm. Smoothing normals alone left the gaps open. Carry identical joint weights across the split, keep the two paint coordinates, and reapply the joins after the shoulder remap. Identify the remaining sleeve lining by connectivity above the new cuff. For each candidate inspect edge stretch around the seam as well as the seam itself. Welding an edge can pull another row of triangles out of shape.
2. Fit the actors' stance before the arms. Recompute the head pivots after the foot solve. For Rook measure the top of the far palm at x = 300, 336, 372 in the 1672 × 941 painting and the outer supports of the near knuckles. A bounding box around the hand alone rewarded poses hidden behind the other arm. Preserve the wristband, thumb web and separate rolled cuff. For Kade try several elbow bend planes around the shoulder-to-wrist axis while keeping both fingertip pads on the tag.
3. Use planes around the posed coat to discourage the forearms from passing through the chest, and leave clearance around the cup. Check actual triangles against the torso between 960 and 1120 mm above the floor at all four keys. This test covers the outer costume around the counter. It does not certify the collar, upper sleeves or internal linings. Check the counter and tag through the entire motion. A previous solve passed at the endpoints and clipped the counter by 1.2 mm on the way out.
4. Run both hand inspections. In sweep.json inspect skinGap and wristGap on the paired boundaries, armDrift for the greatest change in upper-arm or forearm length, and contacts for the lowest garment and hand samples, all in mm. Preserve separate neutral views for the face, hair and clothing. Fixed bone lengths alone cannot establish the correct silhouette.

In the listening take the 48 arm landmarks average 26.06 px versus 28.90 in contact. The 32 face marks average 7.34 px versus 6.77. Kade's working shoulder, elbow and wrist miss by 40, 17 and 25 px at frame 132. Rook's near knuckles are still 29 px short on the right. The apparent widths of the hair silhouettes in the opening are 291 vs 319 px for Rook and 278 vs 308 for Kade. At frame 132 Kade is 274 vs 321 px. Check head depth, hair volume and shoulder framing independently. Do not scale bones to compensate for the camera.

### Close-up geometry and proportions

Compare [the previous listening pose](http://127.0.0.1:9222/listening/index.html) at 5453a586 with the current opening. Use the same outfit, camera, plate, dialogue and four guide images. Preserve the neutral studies. The wardrobe is local to this rehearsal. No close-up binaries or movie are required by the shipped player.

1. Capture a diagnostic image with a solid colour per material. In this scene the apparent bare patch above Kade's brow was the hair base between locks. The triangular highlights at Rook's collar belonged to adjacent skin materials receiving different lighting. Check the label, geometry, shared weights, normal and pigment separately. Rook's body and neck now share skin response above the chest. The neck turn fades near the collar without carrying the jaw with it. Lift the collar, trim and coat together in neutral space before posing. A trial that locked the entire throat pulled the chin downward and was discarded.
2. In the first full strand export, 11,287 Rook and 14,059 Kade faces had exactly zero area on the packed 0.1 mm grid. MOTOR_CLOSEUP=1 keeps all selected strand groups. It stores the hair, locks, wisps, stud, ears and eyes about a local origin at 1.6 m using 0.005 mm units. Read the per-material fine flags before converting. Remove residual zero-area facets before compacting the final index buffer. Keep the old format for other exports. The two new files retain 528,370 and 821,666 faces. The regression test independently checks all of them on the decoded integer grid. This measures collapse in the neutral file. It cannot certify every edge, winding or animated intersection.
3. Freeze the portrait transforms, skull and camera. Fit a single set of five distances per actor to the left, top, right and two diagonal supports of all four projected hair contours. Use the shipped coarse hull for the solve, then remeasure every lock and hair vertex in the denser rehearsal. Apply the same deformation once to all three rest buffers. The hair normals turn outward toward the volume under each ribbon. The root shadow, warm edge and cooler light from above are specific to this software-rendered study. A live GPU version needs its own performance and lighting review.
4. In marks.json check skull for the peak displacement in mm from a rigidly transformed neutral head. Exclude vertices driven by speech, blinking and expression. Across 5,171 Rook and 5,217 Kade vertices at each key the maximum was under 0.00013 mm. Compare the original sources and temporary export under one lens as well. This check only establishes that the sampled rigid portion of the exported head survived posing.
5. The opening widths are now 322 vs 319 px for Rook and 316 vs 308 px for Kade. At frame 132 Kade measures 314 vs 321 px. The largest width error across the four guides is 11 px. Top errors are at most 5 px. The 48 arm marks still average 26.06 px and the 32 face marks average 7.45 px, slightly worse than 7.34. Revisit Kade's ear and head turn, both hairlines, the cheek and neck lighting, the projecting lapels and the shoulder shells. The larger hair outline leaves several sources of likeness error unresolved.

### Check connectivity before trusting the normals

The [first dense wardrobe](http://127.0.0.1:9222/groom/index.html) at 268695c8 had no collapsed triangles but still had 46 unpaired upper skin edges on Rook and 243 on Kade. These are edges, not a count of visible holes. The face used a grid for simplification and the top of Kade's underlayer used a different grid. Even keeping all original vertices exposed a finer subdivision on the head than on the liner.

1. Preserve the original vertex indices within each skin material above the collar. Match the open head and underlayer chains in neutral coordinates before moving the joints. Split a liner edge only if both ends coincide with skin vertices and one shared intermediate skin vertex lies within 0.3 mm of the midpoint. Keep the new vertex on its own material and interpolate the liner pigment. The existing skin join carries both copies through the same motion.
2. Dropping three collinear facets left nine unmatched edges near Kade's ears. Split each long edge at its existing intermediate vertex. Preserve winding. Never cover an ambiguous gap with an arbitrary triangle. Rebuild pigment and the close-up renders after a change in connectivity.
3. For both pilots check all edges with midpoint above 1.35 m in the combined head, neck, body, liner, arm and hand meshes. Group by exact decoded coordinates across paint boundaries. Require exactly two traversals in opposite directions. Both pass. Check the posed joins separately in sweep.json. This leaves the open garment panels, ear pieces, hair, eyes, mouth inserts and lower body outside the winding test. Check Kade’s shirt separately as described below.

### Compare the neutral heads before posing

Open [the neutral comparison](http://127.0.0.1:9222/reach-lag/neutral/index.html). Compare the front, ±40° and both profiles. Hold the right image or press Space with the page focused to see the original. Check the decoded export, corrected lighting and scene hair volume separately. Both sides use the same lens, plain material, light, 768 × 768 raster and 2.3 px/mm at the head centre. A cyan area extends beyond the original. An orange area lost coverage. The image shows the full crop. Numeric comparisons stop at row 588 above the lower jaw, where a raised collar can still enter. They measure mask changes and mean absolute red-channel differences on shared pixels. They do not measure whole-body likeness or animation quality.

Rook's front silhouette gained 16 pixels and lost 17 on export across 222,543 original pixels in that region. His cheek still looked faceted. Subdivision preserved the triangles' planes but replaced the original smooth light interpolation. Preserve the original 8,535 head triangles and 37,370 ordered midpoint splits in rook-17.surface.json alongside the close-up binary. Recompute normals on those parent faces from the posed positions every frame, then interpolate each split from its two parents. Leave unrefined seams alone. Verify the binary digest before using the file. Old wardrobes without this file retain the previous shading. This runs in the development software renderer only.

| Rook · mean shade difference out of 255 | Front | +40° | +90° | −40° | −90° |
| --- | ---: | ---: | ---: | ---: | ---: |
| Export | 2.083 | 1.711 | 0.906 | 1.722 | 0.845 |
| Corrected | 0.385 | 0.333 | 0.182 | 0.339 | 0.201 |

Kade's export already uses her original face triangles. Check her ear, throat and temples. The larger adjustment on both heads comes from fitting the hair to the painting. In front view the scene version adds 26,183 Rook pixels and 26,059 Kade pixels relative to the source, including the collar. Judge the extra hair volume against the accepted neutrals as well as the shot. Keep the original geometry and the view-specific changes separable.

### Seat Kade's collar and shoulder guards

1. Inspect separate material IDs at the throat before changing skin normals. The two thermal layers used the same positions with reversed rows. Give the facing a 3.1 mm inset, reverse its winding, bridge both folded edges, cap the ribs and seat the binding and trim along the same V. Carry the throat pigment over the small exposed area of the underlying mesh. This is a seated wardrobe export. Leave the archive intact. Check all 46,824 directed edges of the decoded shirt, including the binding and rib ends. All now have a partner in the opposite direction.
2. Refit the cuffs and arms first. In guard-contours.json the hand-marked points are in full 1672 × 941 image coordinates, indexed by frame and anatomical side. The glance shares the opening guide. Reuse the opening outline for the braced shoulder at the reach. These measurements describe visible outlines, including uncertain areas near straps.
3. To refit, run the following after baking the local wardrobe. Use a temporary output file, compare it to guards.json, and inspect the result before replacing the checked-in solution.

~~~sh
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-guards.py "$costume" > "$out/guards.json"
~~~

4. Mark four points along the lower cut from the inner corner to the outside and a fifth at the blue stripe in guard-details.json. In the first solution the silhouette matched reasonably well even when we were looking at the underside. Follow the same five ceramic vertices in 3D. Re-mark them if the source changes. Use the actual painted details on the braced side at frame 132, including small deviations from the shared outer contour.
5. Sample the solved movement at frames 0, 100, 120, 132, 144 and 159 in each plate's local frame. Fit the opening transform and a small rotation and slide about the padded support. The rig supplies the reach phase. Solve against both the 16 outline directions and the five details. Recompute the closest pairs on the moving cloth as the mount turns. Leave space for the lining and test the full mesh after solving. Reject excursions above 25 mm or 0.2 rad for this costume. Apply the same transform to trim, rivets, lining and padding from their unposed positions on every seek.
6. Fit a closed roll to each sleeve. The working arm has less space below the crown. Inspect both sides after posing. A dark line can be a physical void, a shadow, or the exposed underside of a thin shell. Look for scenery showing through and check winding and face pairs. The rolls share the ceramic transform so their interface only needs one triangle test. The two garments can touch the soft roll. Check the rigid ceramic against the moving sleeves, jacket and equipment at each frame. This excludes coplanar contact, individual fasteners and between-frame motion.
7. In marks.json read kadeGuardDetailsL/R in surfaces and guardCrossings in hands. Across three paintings the mean distance for 30 details fell from 37.19 to 19.41 px. The worst detail is still 43.86 px away. The mean absolute distance along 96 outline directions fell from 17.36 to 12.27 px, with a 43 px maximum. These are in-sample errors. Examine the remaining bulge on the braced shoulder, the width of the working sleeve and how the harness catches light.

To recreate the optional [shoulder comparison](http://127.0.0.1:9222/shoulder/timing.html), render the previous turn.mp4 from ee52a8d3 with that revision's wardrobe under "$out/reach-lag". The comparison reads both films and three current guides.

~~~sh
node scripts/play/motor-timing-review.mjs "$out/reach-lag" "$out/shoulder" --shoulders
~~~

### Measure sleeves under load

1. Keep the neutral body, bone lengths and contact points. Isolate each sleeve by connectivity and measure the same ring before and after posing. Use the principal spans of vertices within 6 mm of each selected bind height. The small span at the braced shoulder (1,400 mm) fell to 33% in the opening. The working elbow (1,120 mm) dropped to 57%. The middle of the upper arm retained its dimensions. Treat those as separate problems.
2. The [joint deformation study by Kavan and Sorkine](https://users.cs.utah.edu/~ladislav/kavan12elasticity/kavan12elasticity.pdf) illustrates both twist contraction and bulging on a bend. For this rig, two rotations about a shared pivot contract the plane perpendicular to their relative axis. The scale squared is 1 − 2t(1 − t)(1 − cos θ) for weight t. Restore part of that radius before accumulating normals. Limit the inverse near a half turn. The new small spans in the opening were about 89% at the shoulder and 92% at the working elbow, each relative to that garment’s own rest shape. The elbow also has additional fabric.
3. The local coat gathers below the armhole. Fade the extra material at the rib seam, the turned cuff and the pressure patch under the forearm. Keep the twill in the unposed texture chart. Rebuild the Kade pigment with the current bake script and the roll-equipped export. The guard and arm solvers keep their original cloth inputs. Run the full sweep on the final drape as a separate check.
4. Use sleeve-cuts.json for two segments across the working sleeve per painting. Intersect the projected triangle edges with each line and save both endpoint offsets in surfaces.kadeSleeve. These include pocket and trim. They do not test visibility behind other objects. Compare the upper cut and elbow cut separately. Across all six the mean absolute width error fell from approximately 36 to 19.6 px. The inner boundary still misses by up to 41 px.

| Key | Upper, painted / fitted px | Elbow, painted / fitted px |
| --- | ---: | ---: |
| Opening | 151 / 115 | 134 / 124 |
| Reach | 144 / 120 | 140 / 130 |
| Push | 141 / 114 | 142 / 131 |

5. Check sleeveHit, guardHit and contacts for every frame. The sleeve test compares the working sleeve against the lower jacket, shirt, body and equipment below 1.12 m in actor space. Exclude the sewn join above that height. A wider trial entered the counter around frames 139–147 despite clearing all four keys. The revised working sleeve cleared the counter by at least 0.6 mm. No strict crossings were detected in these tests on 160 samples. They do not cover self-intersections or motion between samples.
6. Render the earlier take at c36d552a under "$out/shoulder". Use the two films to build the [sleeve review](http://127.0.0.1:9222/sleeves/timing.html). Retain the earlier wardrobe and archive when comparing. Check the front view against both the pressure side and overhead before judging the movement.

~~~sh
node scripts/play/motor-timing-review.mjs "$out/shoulder" "$out/sleeves" --sleeves
~~~

### Check the hands under load

The [comparison](http://127.0.0.1:9222/fingers/timing.html) uses the previous sleeve study at 7ff0e246 on the left. On the right is the new take. Select Opening, Reach or Push for the corresponding painted guide. Inspect the four additional views of [Kade](http://127.0.0.1:9222/fingers/grip/index.html) and [Rook](http://127.0.0.1:9222/fingers/rook/index.html) at frame 132. Only the offline study uses these actors and poses.

1. Inspect the final depth-buffer winner for a suspect pixel before changing lighting. In the decimated right hand a dark sliver on Kade's middle finger came from a triangle with two free edges and a third edge shared with two other faces. Test the winding and count incident faces on every packed edge below 850 mm. The previous export had 71 failures on Kade's hands and 21 on Rook's. Retaining the source hand connectivity in the close-up export cleared them. Hand vertices rose from 5,515 to 13,586 for Kade and from 8,132 to 11,359 for Rook. Kade's total of 498,092 approaches the decoder limit of 500,000. Budget future additions before export.
2. Test both resting and working poses again after changing density. The newly resolved skin showed 12 crossing face pairs on Rook's fist and two on Kade's supporting hand. Locate each fold in neutral coordinates. Relax two passes over the one-ring neighbours with a 12 mm falloff. The three centres belong only to these two costumes. Refine Rook's supported left wrist from the previous shoulder fit by adding −0.020, +0.010 and −0.025 radians to pitch, roll and aim. Preserve the table contact. The painted heel residuals are now −11, +2 and +6 px. The checked-in shoulders include this refinement after the sleeve solve.
3. Mark the wrist and three cross-sections per finger on the original 1672 × 941 images. See press-marks.json. Some hidden points are estimates. Identify the matching material by shortest paths *on the neutral mesh* from each distal tip. Use bands centred 8, 32 and 57 mm from the tip, each 8 mm wide. Use the 873 mm section at the wrist. Register the original grip with the actual hand frame and camera. Fit one tilt, heading adjustment, pad contact and middle flexion for all three paintings, starting from three contact depths. Penalise wrist displacement, clearance violations, and gaps between pressure pads. The approximate hardware samples are for optimisation only.
4. Round the contact to the nearest micron. Oppose the thumb locally and repeat the exact flexion solve against the loaded index. Use the final posed mesh for diagnostics. Confirm that each pad is on an enamel triangle and test strict crossings against the raised hardware for all 160 frames. Check the actual index vertex even when the middle pad ties it for lowest point. Run self-intersection checks on all four hands at the four key poses. Never accept a result merely because the projection score improved.

~~~sh
node scripts/play/motor-blocking.mjs "$out/baseline" "$costume" --measure-press
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-press.py "$out/baseline/press-samples.json" > "$out/press.json"
node scripts/play/motor-blocking.mjs "$out/loaded" "$costume" --check-press
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-press.py "$out/loaded/press-samples.json" --check
# Supply the earlier 60 Hz movie from 7ff0e246 in the sleeves directory.
node scripts/play/motor-timing-review.mjs "$out/sleeves" "$out/fingers" --hands
~~~

The first command measures the earlier pose with the current full mesh. The check reads the current checked-in press.json. Review any candidate before installing it and running the check. Mean Euclidean distances to the same 48 manually marked positions are fit diagnostics. These are not held-out scores.

| Frame | Earlier grip, px | Revised grip, px |
| --- | ---: | ---: |
| Opening, 0 | 19.87 | 21.37 |
| Reach, 132 | 35.42 | 18.45 |
| Push, 159 | 23.23 | 15.23 |
| Combined | 26.17 | 18.35 |

Kade's wrist now travels 159 mm. The wrist and elbow reach halfway at frames 116 and 119. See [the motion data and limitations](#check-forearm-timing-against-repeated-handovers). The KTH recordings inform the sequence of arm movement. Finger placement here comes from the paintings and contact constraints. [GRAB](https://grab.is.tue.mpg.de/) has articulated hands and object poses suitable for further study. Access requires registration and acceptance of its licence. No GRAB assets were used.

Remaining mismatches include a steeper opening pose than the reference, a narrow wrist, a dark rim on the nails, weak contact shadows and a 40 px error at the reach wrist. Inspect the hand together with the cuff, entire arm and posture before approval.

### Compare lighting on a fixed performance

[Paired movies](http://127.0.0.1:9222/apron/timing.html) · [Opening and painted guide](http://127.0.0.1:9222/apron/index.html) · [Dialogue](http://127.0.0.1:9222/apron/voice.mp4). Use Opening, Glance, Reach and Push, then review the turns at normal speed. Earlier lighting is on the left. Both movies come from the same game VM, full hand meshes, clothing, camera, recorded line and poses. The painted guides are separate. The CPU study adds the following passes.

1. After skinning and normal reconstruction, project each actor's triangles from the main light and the roof onto two 1536 × 1536 depth maps. Filter the visibility around each vertex. Different responses for cloth, skin, hair, eyes and metal preserve the local pigments. Reduce highlights at the sheltered scalp and use the nearer bench lamp for warm bounce. The software rasterizer skips its second diffuse and lamp calculation for a prelit cast only. The regular renderer and installed actors retain the existing shading.
2. Project the moving hand and sleeve triangles from 23 directions against two separate receivers. The enamel is 8.8 mm above the moving key origin. The fixed worktop is at 978.5 mm. Check the pad shadow at table height and from overhead. Moving a hand must uncover its old shadow.
3. Integrate scattering from the two rear sections of the high side windows to the visible depth. Defocus the distant room while excluding foreground pixels from the filter. Reconstruct the worktop in world coordinates for the streaks and lamp reflections. A broad blue band obscured the ship when all windows contributed equally. Check for that failure when changing the camera. The shafts use the window apertures and the visible depth, with no secondary shadow rays through the rigging. The worktop response approximates reflections.
4. Rebuild the earlier take at afdaa49b into the fingers folder. Keep the v14 costume identical. Use the new commands at the top for apron. The checks below reject mismatched guides, key measurements and motion sweeps. Each crop is a fixed rectangle in the full shot. It can include background and several materials. These are manual diagnostics for this camera, with no held-out data or approval threshold.

~~~sh
node scripts/play/motor-timing-review.mjs "$out/fingers" "$out/apron" --light
uv run --no-project --with numpy==2.5.5 python scripts/play/compare-motor-light.py "$out/fingers" "$out/apron"
ROOK_FIT_ART=1 ROOK_FIT_COSTUME="$costume" node --test --test-concurrency=2 tests/{deck-room,native-render-resolution,rook-pigment,motor-light,motor-blocking,motor-cast,motor-comparison,motor-pool-preview,senet-speech}.test.mjs
~~~

The four stills give the following mean absolute RGB channel errors on a 0–255 scale. The last three columns give average luma.

| Region | Earlier error | Current error | Painting | Earlier | Current |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rook | 31.52 | 29.63 | 57.37 | 52.24 | 58.55 |
| Kade | 21.85 | 22.68 | 50.36 | 50.95 | 59.82 |
| Hangar | 47.85 | 39.78 | 84.98 | 72.75 | 71.30 |
| Bench | 55.55 | 37.01 | 113.42 | 59.20 | 81.93 |
| Jacket | 18.45 | 16.00 | 34.59 | 37.24 | 27.28 |
| Shoulder guard | 44.63 | 41.39 | 119.01 | 92.80 | 103.61 |

Kade's head region is too bright. Compare the fringe, scalp and eye highlights against the painting before tuning exposure. The bench and jacket still lack tonal range. Check the lines over Rook's temple and the abrupt transition below his jaw. The largest mean luminance changes in the head crops were at frames 37 and 45, and on the hand at 105. Inspect the frames on either side for flicker. The stationary ship patch peaked at 0.019 per step. This is a reference quality path for the review. Porting it to live browser play still needs a GPU implementation and frame timing on desktop and phone.

### Compare the temples and skin against the paintings

[Portrait comparison](http://127.0.0.1:9222/fringe/timing.html) · [Moving pair](http://127.0.0.1:9222/fringe/voice.mp4) · [Neutral export comparison](http://127.0.0.1:9222/fringe/neutral/index.html). In the paired movie Rook is above Kade. On the left is the previous apron study at d7a1746e. The right uses the same v14 bodies, pose samples, clothes and pigment. Use the commands at the top to recreate the right take. To reproduce the left, run the movie and sweep command at d7a1746e with the same costume into an adjacent apron directory.

1. Split the four painted keys into 556 × 520 crops at x = 165 and 980. Run MediaPipe multiclass segmentation on the paintings and face landmarks on both the paintings and renders. Use the selfie.tflite and face_landmarker.task files from [the character fitting workflow](REFERENCE-FITTING.md). Each SHA-256 is checked before loading. The capture machine has them in /private/tmp/rook-pigment.bEmy3XUk/ai.
2. In a separate game VM, use the real posed cast, camera, material labels and depth test. Render the two actors alone, once per key at native resolution. Disable the texture atlas and optics. Decoding red × 12 / 255 recovers the surface group. Use IDs 1–3 for roots, locks and wisps, 4–5 for head and ears. Discard the diagnostic VM after rendering. A temporary second pass encoding bind coordinates instead of IDs located the stretched locks on the positive x temple of Rook and the root cap above Kade’s brow. Her cap previously received pigment, occlusion and strong lighting attenuation together. The room is also brighter than her painted background. Keep it out of the face fit.
3. Correct the sweep in bind space with smooth offsets on the same patch of all three hair layers. Apply the same offset to both press shapes. Add tapered strands along 10 guide paths on Rook and 8 on Kade, in skull-local millimetres. Transport the cross section around each curve, stagger endpoints, fix the random seed, rotate the normals and use the true skull transform on every frame. Check roots and ends in motion. The first attempt produced rope-like locks and a floating hook. The current ribbons are an additional draw in the lit CPU scene. The neutral study shows the corrected base groom without the supplemental strands. The new strands receive lighting but do not cast individual shadows.
4. Measure both renders on exactly the same pixels, using the new matte intersected with painted class confidence above .85. This measures colour on common materials, excluding much of the silhouette disagreement. Measure mean absolute RGB error in byte levels and average equally over eight actor and key combinations. The 478 estimated facial landmarks provide a separate 2D diagnostic. Appearance changes can move the detector even when the underlying bones are identical. None of these measures establishes a percentage match or approval.

~~~sh
node scripts/play/motor-blocking.mjs "$out/mattes" "$costume" --head-mattes
node scripts/play/motor-timing-review.mjs "$out/apron" "$out/fringe" --portraits
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/apron" "$out/fringe" "$out/mattes" "$models"
~~~

| Average | Apron | Fringe |
| --- | ---: | ---: |
| Skin RGB error | 21.43 | 16.82 |
| Hair RGB error | 23.43 | 22.96 |
| Detected facial points, pixels | 6.53 | 5.87 |

The sweep is identical across all 160 frames. The glance still is at 1.06 s. The nearest movie sample is frame 64. All eight face crops improved. Kade’s hair error at the push rose from 17.19 to 17.32. Her opening landmark error rose from 5.44 to 5.78 px. The final 10.14 px discrepancy on her face remains the largest. Check her last head turn, the fine dark strokes at both temples, hair highlights, lids and neck shadows before expanding to another scene. Verify the jaw in the voice take. The pilot stops before release.

### Check facial triangles in motion

[Expression comparison](http://127.0.0.1:9222/lids/timing.html) · [Compare proportions](http://127.0.0.1:9222/lids/proportions.html) · [Dialogue](http://127.0.0.1:9222/lids/voice.mp4). Left is the wrist take at decf7971. Right is the lid correction. Rook appears above Kade. Sample the eye corner at 18, the blink at 32, the mouth at 105 and the last glance at 155. The buttons below the key poses seek these intermediate frames without substituting a different painting.

1. Inspect facial triangles **after** skinning. For every triangle whose first vertex is labelled head, at least 1.491 m high and at least .048 m forward in rest space, rotate its neutral area vector with the skull. Dot it with the posed area vector and divide by the neutral squared length. One means unchanged projected area, zero means edge-on or collapsed and negative flags a turn beyond 90 degrees. This is a local orientation diagnostic. It cannot prove absence of intersections, missing triangles or holes elsewhere. Track distinct triangle IDs as well as per-frame counts. The independent check writes folds.json alongside sweep.json.
2. During a blink Rook was still inheriting motion behind the globe and losing it abruptly across the depth threshold. Kade’s corners were also responding to the brow. Taper blink weights in socket depth. Fit weights on the connected eye patch at full, 72% and 44% closure using derivatives through the moving globe. Taper brow response separately and reduce opposite lip motions at the commissures. After skinning, apply a small local signed area constraint to the remaining expressive triangles before reconstructing normals. Keep rigid points fixed. Use lid closure to attenuate light on the globe. The optional correction runs only on the close-up CPU rig. The packaged models, GPU and gameplay lighting are unchanged.
3. Inspect all 160 frames. Rook had 150 distinct flagged triangles around the eyes across 137 frames. Kade had 62 near the eyes across 145 frames and 12 below across 76 frames. These groupings use the first vertex’s neutral height above or below 1.58 m. The corrected check covered 79,418 and 23,707 triangles per frame respectively. Neither head had a nonpositive projection. The minimum ratios were 0.160 and 0.159. The sweep including jaw gap, timing and hand contacts stayed byte-identical to wrist. The new checks test a rotated lip triangle separately.
4. To reproduce the comparison, use the same v14 costume for the wrist and lids takes, in adjacent output directories. Use the model folder from the portrait procedure. Run the following before starting the local server.

~~~sh
node scripts/play/motor-blocking.mjs "$out/lid-mattes" "$costume" --head-mattes
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/wrist" "$out/lids" "$out/lid-mattes" "$models" --report
node scripts/play/motor-timing-review.mjs "$out/wrist" "$out/lids" --lids
ROOK_FIT_ART=1 ROOK_FIT_COSTUME="$costume" node --test --test-concurrency=2 tests/{deck-room,native-render-resolution,rook-pigment,motor-light,motor-blocking,motor-face-fit,motor-cast,motor-comparison,motor-pool-preview,senet-speech}.test.mjs
~~~

5. In proportions.html choose actor and pose. Toggle Align painting to fit translation, uniform scale and in-plane rotation on 19 anchors. Toggle the dots to judge features without overlays. The tool only moves the guide in this diagnostic and never changes the shot. Mean 478-point separation in native pixels follows. The same estimated anchors contribute to both fit and score.

| Actor | Opening | Glance | Reach | Push |
| --- | --- | --- | --- | --- |
| Rook, raw / aligned | 8.44 / 2.92 | 4.84 / 4.82 | 6.15 / 4.28 | 4.69 / 3.02 |
| Kade, raw / aligned | 5.80 / 2.84 | 3.41 / 2.38 | 2.93 / 2.27 | 10.37 / 3.50 |

Kade’s push requires a 91% reference scale and −5.38° rotation. Its raw error is slightly worse than the former 10.14 px. Outer eye span after accounting for scale still differs by about 16 px at this angle and under one pixel at the reach. Check foreshortening and head yaw before changing anatomy. Rook’s opening also requires roughly 91% reference scale. The later scale corrections change sign. Compare head depth and jaw angle against the neutral sources. The open mouth still has a hard tooth highlight at 105. Verify real-time playback and review the brush-like temple strands, iris visibility, brow response, teeth and the neck-to-coat transition with Jeremy before propagation.

### Register head motion and check shading normals

[Head comparison](http://127.0.0.1:9222/surface/timing.html) · [Proportions](http://127.0.0.1:9222/surface/proportions.html) · [Whole shot](http://127.0.0.1:9222/surface/voice.mp4). At desktop width the columns show the selected guide, the previous take and the new take. The guide stays fixed between paintings. Click Opening, Glance, Reach and Push before judging the intervening movement. The final frame ends during dialogue.

1. Keep the neutral studies, head shapes, camera, shoulders, handover path and speech controls fixed. Run the four-pose solve separately for each actor. Measure 478 face landmarks in each guide and in the previous take. Estimate relative depth from the rendered crop, anchor it at the model nose and transform back into the skull's local frame. Use the combed crown’s convex hull, the projected lid midpoints, nose and lip as additional constraints. Solve the four sets of six rigid pose parameters jointly with bounds on the change from the earlier fit. Penalize differences in the travel of the annotated points. The inferred depth is approximate. Generate new frames from the resulting poses and run the detector again.
2. The close-up wardrobe reads registered-portraits.json. The standard rehearsal still uses portraits.json. For a new control render with the earlier poses and current materials pass --prior-heads. For the exact baseline below use the close-up recipe in a checkout of 1c9dcfe8, keeping the resulting directory as "$out/lids". The input textures, lighting and shirt affect the detections. Reuse the two verified detector files under "$models" from [the earlier portrait comparison](#compare-the-temples-and-skin-against-the-paintings). Run in the current checkout with the paths from [Reproduce the study](#reproduce-the-study).

~~~sh
OPENBLAS_NUM_THREADS=1 uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-portraits.py "$out/lids" "$costume" "$models" > "$out/proposed.json"
diff -u docs/reference/motor-pool/registered-portraits.json "$out/proposed.json"
node scripts/play/motor-blocking.mjs "$out/mattes" "$costume" --head-mattes
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/lids" "$out/surface" "$out/mattes" "$models" --refit --report
node scripts/play/motor-timing-review.mjs "$out/lids" "$out/surface" --refit
~~~

3. With --refit the comparison requires identical reference images, timestamps, arm and chest motion, contact, tag position and spoken controls. Only head angles, the head marker and measured lip clearance can differ. The new pose file reproduced byte for byte locally. Recheck the raw mean distance in original 1672 × 941 pixels before aligning either image for inspection.

| Earlier → fitted | Opening | Glance | Reach | Push |
| --- | --- | --- | --- | --- |
| Rook | 8.44 → 5.65 | 4.84 → 3.96 | 6.15 → 3.07 | 4.69 → 3.95 |
| Kade | 5.80 → 3.33 | 3.41 → 2.34 | 2.93 → 2.25 | 10.37 → 6.81 |

The mean fell from 5.83 to 3.92 px on the eight fitting crops. On the hand-marked lids, nose and lip, mean error on opening, glance and push fell from 7.61 to 7.49 px. The reach alone regressed from 6.98 to 7.75 px. Point travel errors fell from 5.17 to 4.51 px and from 5.25 to 4.71 px across the two primary moves. The same face detector supplies fit and evaluation, so judge silhouettes, ears and gaze by eye. These are training views. Align painting only fits the 19 anchors and can increase the average discrepancy elsewhere.

4. Sample both orientation and shading after deformation. The normal at a triangle’s centre is the sum of the three unit corner normals, normalized. Its dot product with the current geometric normal must be positive. Apply a small correction to the shared normals of offending facets, normalize again and repeat to account for neighbour changes. Across 160 frames, peak counts of reversed centre normals dropped from 31 to zero for Rook and 8 to zero for Kade. Minimum final alignment exceeded 0.020 for both. No flipped geometry was detected in 79,418 and 23,707 facial triangles per frame. See folds.json. This covers the selected facial skin only. It does not guarantee visibility, contact or the absence of holes elsewhere.
5. Inspect the close-up at frame 105. An earlier flash inside the mouth was the inner cheek, identified using material IDs. The recessed lining follows the jaw at its front. Sample light through the measured lip gap and reserve the highlight for enamel. The eye reflection uses the rotated globe frame. Pigment varies in neutral skin coordinates. Set MOTOR_PORTRAIT_GRAIN=0 during pigment baking to isolate that change. For the jagged neckline, inspect the two sides separately. The top of the jacket projected through the V. Raise and taper the knit, ribs, facing and binding together, then inspect the transition through the entire push.
6. Next assess Kade’s high ear and distant eye on Push, Rook’s near ear, hairline and jaw, the blink and the reach. Inspect sleeve bulk, fingers and open mouths against further held-out paintings. Run actual browser and GPU playback before adoption. Keep the other rooms and live assets unchanged until Jeremy approves this scene.

For speech timing, [BEAT](https://github.com/PantoMatrix/BEAT) documents paired sound, body motion and 60 Hz facial blendshape samples. This is a candidate for measuring the delay between speech, gaze and head movement. Check access and data terms before use. No BEAT data entered this take. The supported reach uses the [recorded wrist timing](#fit-the-wrist-and-unload-the-elbow) below.

### Ear placement and hair shading

[New comparison](http://127.0.0.1:9222/temples/timing.html) · [Ear close-up in Proportions](http://127.0.0.1:9222/temples/proportions.html) · [Independent vowel check](reference/motor-pool/VOWEL.md)

1. Use 5301acc8 for the previous take under "$out/surface". Render the new sequence under "$out/temples" using the recipe above. Freeze poses, camera, skull geometry, reach and voice controls. Retain both rear and front neutral profiles for diagnosing lost relief. This pass changed the seated ear attachment, hair and material shading. The complete motion sweeps were byte-identical.
2. Mark Kade’s visible piercing in each original painting in profiles.json. Keep those four marks distinct from the ear centre. Record the posed camera as a homogeneous map of millimetres in head space. Fit one translation for the entire shot, restricting the lateral axis to keep the attachment against the skull. The solver starts with the original, unshifted model points. Mirror the lateral adjustment on the unseen side. Verify the far side separately before adoption. Re-seat the stud 2 mm higher on the lobe, then check its actual projected vertices. On these four guides the ear proxy’s mean distance went from 23.02 to 6.40 px. The stud averaged 5.50 px. These are fitting views.
3. Move the hair base with the seat, tuck back the locks near each rim, and add tapered temple strands along curves in skull space. Use the tangent of each strand for the moving highlight. Check both silhouettes at 60 Hz. A narrow regular group looked like a brush. Varying length, width and bend helped. Rook’s crown still shows some noise and clumping.
4. Rook’s original ear folds are visible in the neutral clay study. Measure their occlusion by projecting the actual hair and skin geometry along 52 directions on each side of the head once per rig. Feather the mask before the cheek and jaw. Inspect the illuminated rim and the dark recess on both actors. The existing orientation check covers facial skin and excludes the ear shells and strands.
5. Repeat the measurement and export the review pages. Use the same model files as for [the portrait comparison](#compare-the-temples-and-skin-against-the-paintings). Compare raw positions in Ear close-up. It disables Align painting to preserve the common camera. The solver prints the proposed earSeat constant in metres. It does not edit the models.

~~~sh
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-ear.py "$out/temples"
node scripts/play/motor-blocking.mjs "$out/ear-mattes" "$costume" --head-mattes
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/surface" "$out/temples" "$out/ear-mattes" "$models" --report
node scripts/play/motor-vowel-review.mjs "$out/temples"
node scripts/play/motor-timing-review.mjs "$out/surface" "$out/temples" --temples
~~~

The fixed-region mean absolute RGB difference for the face fell from 16.47 to 16.03 byte levels. Hair went from 19.13 to 18.32 for Kade and worsened from 27.62 to 27.96 for Rook. Detected face distances worsened from 3.92 to 4.16 px despite unchanged head poses. Inspect these tradeoffs visually before accepting this pass. See [the additional speech and contact frame](reference/motor-pool/VOWEL.md) for observed discrepancies outside the training views.

### Speech geometry and validation

[Frame comparison](http://127.0.0.1:9222/diction/timing.html) · [Hand and lip cues](http://127.0.0.1:9222/diction/vowel.html) · [Measurements and image prompts](reference/motor-pool/VOWEL.md)

Use the tailored take from commit 04140f94 as "$out/temples". Render commit 107959c1 under "$out/diction" using that revision’s commands. Use the same model directory as the earlier portrait comparisons. No extra film or facial capture is needed by the game.

~~~sh
cmp "$out/temples/sweep.json" "$out/diction/sweep.json"
node scripts/play/motor-blocking.mjs "$out/diction-mattes" "$costume" --head-mattes
node scripts/play/motor-timing-review.mjs "$out/temples" "$out/diction" --speech
node scripts/play/motor-vowel-review.mjs "$out/diction"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/temples" "$out/diction" "$out/diction-mattes" "$models" --report --speech
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py --vowel "$out/diction" "$models"
~~~

1. Freeze the camera, head and arm poses, audio and articulation tracks. Inspect the unlit material IDs inside the mouth and the lit shot. At frame 103 the previous lower incisors were largely hidden. Pull the corners inward on the neutral skin and reduce the horizontal pull during speech. Keep the central 4 mm on either side of the lip centre unchanged. Raise the upper arch 1.8 mm and the lower arch 2.65 mm in Kade's local frame. Recess both by 2 mm. Each gum moves rigidly with its arch. Use the green-to-red ratio of the baked materials to keep gums out of enamel highlights. Shade upper teeth by depth and let the lower row catch light through the opening. The standalone jaw turntables show the base cast. Use the film to judge this fitted version.
2. Check signed area, normals and intersections separately. In motor-folds.mjs identify the outer facial triangles by testing their centroids against the frontal depth of the neutral head mesh in 4 mm cells. The inner lining naturally touches the teeth. Test strict edge crossings between the posed outer triangles and each arch, including the gum. An earlier fit without the 2 mm recession showed black flecks below the nose. The check found 70 intersecting triangle pairs at frame 103 and 117 at 110. The accepted test candidate has zero detected pairs, folds or backward centroid normals across both actors and 160 frames. This sampling does not establish watertightness, detect coplanar contact or check the back of the head.
3. Keep the rounded painting out of the fitting inputs. The new view shows that measuring lip span alone misses forward projection and chin position. Before tuning the rounding response, compare rigid nose, temples and eye corners at the last painted push against the shot. Inspect the neck, jaw and teeth in profile too. Preserve the matching lip seals and the original timing. For a new guide, record the verification frame and pose before generating art.
4. For facial motion research, [BEAT](https://pantomatrix.github.io/BEAT/) includes self-talk and conversation performances. [USC's EMA recordings](https://sail.usc.edu/ema_web/) track the tongue tip, lower lip and jaw against audio. Neither source was used to animate these actors. Check access and permitted use before working with data. Separate timing of rounding, closure and release from the actor’s physical dimensions. The handover trials below provide timing guidance for the arm only.

### Kade’s lean and rounded speech

[Compare motion](http://127.0.0.1:9222/voicing/timing.html) · [Six front and side pairs](http://127.0.0.1:9222/voicing/speech/index.html) · [Independent intermediate frame](http://127.0.0.1:9222/voicing/proportions.html#vowel-between)

Keep the tailored 107959c1 rehearsal at "$out/diction". Use bf825bb2 to rebuild "$out/voicing". Use the same wardrobe exports, face landmarker and camera for both takes. Run the commands below in the current checkout after rendering "$out/voicing" above. The solver prints a candidate for the final head pose. Check that it reproduces the committed result before changing the controls. Keep the previous controls for the other three keys.

~~~sh
OPENBLAS_NUM_THREADS=1 uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-portraits.py "$out/diction" "$costume" "$models" --push > "$out/push-head.json"
diff -u docs/reference/motor-pool/push-head.json "$out/push-head.json"
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/voicing"
node scripts/play/motor-timing-review.mjs "$out/diction" "$out/voicing" --speech
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/diction" "$out/voicing" "$out/ids" "$models" --refit --report --speech
~~~

Fit Kade’s final head to the visible features in the earlier render. A rigid marker alone can move in a different direction from the visible lip. Place the detected face at the estimated facial depth, rotate around the neck joint, and penalize drift in the eyelids, nose, mouth, chin, ear, stud, hair outline and travel from the downward glance. Limit lateral translation to 34 mm and penalize total displacement above 36 mm. Reject a fit that improves the last still by introducing an extra head swing. Check the lining against the side of the neck under load. The skin and liner now tuck together under the raised collar.

Use the existing rounding cue to draw in the corners and roll the lips forward before correcting triangle orientation. At 0.48 the forward terms peak at 2.88 and 7.2 mm for upper and lower lip. Inspect the result with cameras attached to the skull as well as through the scene camera. A larger upper displacement produced a pointed profile and hid the opening even with a large physical gap. At frame 155 the lip separation grew from 5.91 to 8.19 mm. Check for crossings, folds and the shadow under the upper lip. These checks cover the sampled faces and teeth. They cannot establish a watertight mesh or natural motion everywhere.

The mean 2D Kade landmark distance in pixels changed from 3.25 to 3.09 at opening, 2.27 to 2.36 at the glance, 2.68 to 2.64 at reach and 7.29 to 3.83 at push. Rook’s measurements were unchanged. The comparison checks the same body, contact and speech cues while allowing changes to head, neck and lip separation. Compare the decoded frames too. The rounded painting guided the revision, so treat it as a fitting example. See [the independent check at 144](reference/motor-pool/VOWEL.md#between-reach-and-push) for the remaining displacement. Check the far lip corner, neck silhouette and chin arc against another independent view or measured head motion before changing the timing.

### Follow the turn through the reach

[Turn comparison and speed traces](http://127.0.0.1:9222/follow/timing.html) · [Frame 144](http://127.0.0.1:9222/follow/proportions.html#vowel-between) · [Full shot](http://127.0.0.1:9222/follow/voice.mp4)

Render the previous tailored take with bf825bb2 in "$out/voicing" and the turn with 63e841a4 in "$out/follow". Use the [four pinned KTH archives](#check-forearm-timing-against-repeated-handovers) and the existing face models. Run the following commands from the turn revision.

~~~sh
for take in voicing follow
do
  uv run --no-project --with numpy==2.5.5 python scripts/play/compare-motor-reaches.py "$out" "$out/$take/sweep.json" --head-arc
done
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-vowel-review.mjs "$out/follow"
node scripts/play/motor-timing-review.mjs "$out/voicing" "$out/follow" --head-arc
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/voicing" "$out/follow" "$out/ids" "$models" --refit --report --speech
~~~

Kade’s wrist has covered 78.92% of its projected travel at 132. Find that crossing in each of the 224 retained wrist tracks. Starting at that time, compare head height after 200 ms with the linear interpolation from the start to 450 ms. Use the raw vertical coordinates, z for the recording and y for the game. Positive means below the chord. Compare each giver separately. The medians are +0.12, −0.41, −0.69 and −0.09 mm. The largest downward departure in this sample is 1.35 mm. The two game takes measure −0.49 and +0.93 mm. These free handovers are a useful check on a sudden mid-reach dip. They cannot specify the angle of a speaking pilot’s head in a braced slide.

In the rig’s room coordinates the fitted neck offset travels 3.60 mm along negative z from the glance to reach and 29.17 mm more by the push. The head rotation offsets about 17.21 mm of travel along this axis over the whole slide. Check the skull marker after rotation. A timing change alone cannot move its midpoint before the hand while keeping the same poses and a monotone path. The four giver median head midpoints lead their hands by 8–242 ms. Kade’s midpoint now trails her hand by 367 ms at frame 138, previously 400 ms at 140. Investigate the intermediate pose and support conditions before transferring that timing.

The previous cubic matched rotation speed across the reach but allowed a sudden change in acceleration. Fit two fifth-degree segments through the same controls, with zero speed and acceleration at the outer ends. Share slope and curvature at 132. The two timing gains in motor-reach.mjs were selected by testing the rig’s peak first, second and third differences, checking for reversals and comparing the dip with the recordings. Clamp the first free pitch control to avoid a second nod. The four key renders, measured marks and encoded audio are byte-identical between takes.

| Largest discrete difference from frame 60 through rest | Earlier | Follow |
| --- | ---: | ---: |
| Skull step in mm | 1.0117 | 1.0616 |
| Skull second difference in mm | 0.1512 | 0.1050 |
| Skull third difference in mm | 0.0798 | 0.0257 |
| Three angle step in mrad | 16.6399 | 18.3101 |
| Three angle second difference in mrad | 2.0569 | 1.6267 |
| Three angle third difference in mrad | 1.0770 | 0.3769 |

Include two copies of the endpoint to measure the transition into rest. The angle values use the norm of the three small control changes. The viewer’s gold line shows only the magnitude of yaw speed. Cyan shows 3D skull speed. The faster peak motion is a tradeoff. Judge it at normal speed first, then step 125–145. The four guide images stay fixed. The independent comparison at 144 changes from 23.09 to 20.15 px mean error for Kade. Her mouth still opens too little there, 2.87 px against 6.72. At 155 the mean drops to 4.38 px but the opening falls from 5.69 to 4.67 against 7.01 px. Recheck the far corner, lip light and the hollow at the side of the neck.

The gap check uses separate, unlit material passes of both portraits. At native resolution, group four-connected empty pixels inside each head crop. Discard regions open to the crop boundary and those bordering hair. Read the first pixel, area and neighboring material names per component in coverage/gaps.json. This detects exposed background. An occluded crack, an overlapping surface or an overbright triangle requires a different check.


Both takes share the same four stills. In the full follow sweep, Rook had zero enclosed non-hair components. Kade had 318 across 160 frames, 764 pixels in aggregate. At least one appears in every frame. None was surrounded by bare facial skin alone. The largest spans five native pixels between equipment and the jacket at (1367, 360) in frame 120. Of the 318, 163 border jacket and equipment, 110 only equipment, 26 head and equipment, and 19 shoulder plate details including one against equipment. Inspect the far collar at 91 (1187, 335) and the plate at 132 (1044, 393). Some of these are plausible spaces between separate objects. Inspect the mesh and lining in profile before adding geometry. The conspicuous sliver by the mouth at 155 has visible material in the pass. Check its lighting and contour separately.

### Collar, neck and inner cheek

[Earlier and current take](http://127.0.0.1:9222/seated/timing.html) · [Full shot](http://127.0.0.1:9222/seated/voice.mp4) · [Front and profile](http://127.0.0.1:9222/seated/speech/index.html) · [Frame 144](http://127.0.0.1:9222/seated/proportions.html#vowel-between)

Keep the 63e841a4 take at "$out/follow" and render the new take under "$out/seated" with the same v15 tailored exports as above. Recreate all close-ups from the current geometry. Set "$models" to the face analysis model directory used for the earlier comparisons. Once both films are complete run the following.

~~~sh
cmp "$out/follow/sweep.json" "$out/seated/sweep.json"
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/seated"
node scripts/play/motor-timing-review.mjs "$out/follow" "$out/seated" --seams
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/follow" "$out/seated" "$out/ids" "$models" --report --speech
ROOK_FIT_ART=1 ROOK_FIT_COSTUME="$costume" node --test --test-concurrency=2 tests/{deck-room,native-render-resolution,rook-pigment,motor-face-fit,motor-light,motor-blocking,motor-cast,motor-comparison,motor-pool-preview,senet-speech}.test.mjs
~~~

1. Inspect gaps.json. Reproject adjacent triangles from the posed mesh through the scene camera. Follow the vertex indices back to the original garment and its bind coordinates. A gap next to a face may belong to the gear behind it. In the earlier take, (1375, 358) at 0 bordered the shoulder yoke and saddle return, (1185, 336) at 91 bordered the upper adjuster and the webbing, and (1044, 393) at 132 lay between the ceramic and its raised markings.
2. Seat the harness on the padded back and fit the brass rail closer to the leather on each side. Apply the changes to all three position buffers before posing. Project the separate unit markings onto the actual tessellated ceramic along rays from inside the shell. Leave 0.15 mm of relief and apply the same rigid mount to both. Run the gap check again through all 160 frames. The previous 318 enclosed components outside the hair fell to zero in the two head crops. This check cannot see around the back or through opaque clothing.
3. Check the neck itself even if the screen has no pinholes. At the end of the turn Kade’s neck folded back toward the raised collar. Spread the rotation over the nape while retaining the skull and jaw weights at the front. The left lining fan still contained two nearly collinear triangles. Move only the shared interior point at (−53.1, 1444.7, 26.8) mm by (−2, 1, −2) mm toward its neighbors. Keep the seam paired. For another export, remeasure this corner before carrying the correction over.
4. In folds.json, compare each triangle’s oriented area to the bind normal rotated by the actual two-bone weights of each vertex. Also compare the shaded normal at the centroid with the posed face normal. The new neck check covers 3,021 triangles per frame. Across this take the projected area ratio ranged from 0.379 to 2.787 and minimum normal alignment was 0.028. No reversals were seen. There is still considerable stretching. Inspect the transition above the shirt in profile.
5. Inspect the bright wedge at the far lip in Rounded. The material pass showed continuous skin curving inside the mouth. Measure how far each inner vertex sits behind the neutral skin surface and temper apron lighting there, including the rim. Sample the decoded full-size turn.mp4 frame 155. In the five-pixel square starting at (1160, 377) mean grayscale fell from 57 to 20 on an 8-bit scale. On the adjacent lower lip at (1163, 385), seven pixels wide and six high, it changed from 69 to 70. Check the side view as well as the film.

Motion, all four marks files, physical lip clearance and recorded audio match the previous take exactly. The image detector now reads only 1.89 px of opening at 155 against 7.01 in the painting, previously 4.67. It is sensitive to shading and can no longer be used alone to judge the aperture. The lips still look angular. Compare the rounded silhouette, lower lip volume and the open mouth from the same camera before further work on expression. The independent mean face error at 144 is still 20.19 px. Keep final visual approval open.

### Lip contour and motion capture review

[Guide, previous film and new film](http://127.0.0.1:9222/contour/timing.html) · [Motion capture and film](http://127.0.0.1:9222/contour/motion.html) · [Profile](http://127.0.0.1:9222/contour/speech/index.html) · [Proportions](http://127.0.0.1:9222/contour/proportions.html#vowel-rounded)

Use a22842b6 for "$out/seated" with the same v15 wardrobe. Generate "$out/contour" from this revision with the commands above. Use the example archive in [Motion reference](#motion-reference) and the existing face analysis models. Make the motion page before the comparison so the latter includes its link.

~~~sh
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/contour"
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/contour"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/seated" "$out/contour" "$out/ids" "$models" --refit --report --speech
node scripts/play/motor-timing-review.mjs "$out/seated" "$out/contour" --contour
~~~

Use the three midpoint buttons on motion.html. Each curve is displacement along the segment’s own path from start to end, divided by that path’s net length. Align time zero at each first hand midpoint. Keep seconds equal across both plots. Read the white cursor where each trace exists. The rendered wrist, elbow and head cross halfway at frames 116, 120 and 138. The 120 Hz sample reaches the hand, forearm and head midpoints at samples 79, 108 and 68 relative to the start of the extracted span. That places the recorded head 92 ms ahead of the hand, compared with Kade’s 367 ms lag. See the [four-giver comparison](#follow-the-turn-through-the-reach) for variation. A free baton transfer and a supported key slide differ in grip, speed, loading and head pose. Use this as a diagnostic. The poses and speech controls in this take remain unchanged.

For the mouth, inspect the neutral lip seam in coordinates relative to face-13. Transform posed vertices back through the skull rotation first. At 155 the central peaks in the previous fit differed by under 1 mm in skull depth. The apparent overhang also depends on lip curvature and viewing angle. Lift the centre as a pair, draw the corners together, roll the lower lip out below the seam and taper the upper roll above the rim. Retain volume over the canines. One rejected retraction gave 128 upper arch crossings with clean winding. Verify both measures. Restrict the added tint to the outer lip. Measure the result from the front, from the side and in decoded turn.mp4.

- Check folds.json at every frame. Both faces cleared the signed area and normal tests on all 160 frames (79,418 triangles on Rook and 23,637 on Kade per frame). Test the two dental arches, inner cheek lining and tongue separately against the exterior facial triangles. No strict crossings detected. These checks do not cover coplanar contacts, every self-intersection, hidden gaps or motion between frames.
- The largest change in central lip separation was below 0.00017 mm. All other sweep fields and AAC packets match the previous film. At 155 the detector reads 2.74 px of opening, previously 1.89, with a guide value of 7.01. The physical opening is 8.19 mm. Mean landmark distance went from 4.19 to 3.91 px there. At the four main stills the changes in Kade's mean landmark distance range from −0.13 to +0.13 px. Do not infer a general improvement in proportions.
- The upper lip still peaks too sharply in profile. Check the small bright wedge at the far margin from the actual camera. At 144 the independent mean face error is 20.09 px. Revisit the movement of Kade’s head relative to the wrist and the apparent size of the faces before transferring the fit. Preserve the grip and avoid scaling either skull to compensate for a pose difference. The review remains open.

### Head and hand timing

[Earlier and revised head with synchronized hand detail](http://127.0.0.1:9222/balance/timing.html) · [Recorded movement](http://127.0.0.1:9222/balance/motion.html) · [Frame 144](http://127.0.0.1:9222/balance/proportions.html#vowel-between)

Render the earlier take from bf1ca37a under "$out/contour" and the new take under "$out/balance" with the v15 wardrobe and the commands at the top. Use the KTH example from [Motion reference](#motion-reference) and existing face analysis models. Generate motion.html first for the link in timing.html.

~~~sh
node scripts/play/motor-blocking.mjs "$out/balance-coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/balance-ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/balance"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/contour" "$out/balance" "$out/balance-ids" "$models" --refit --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/balance"
node scripts/play/motor-timing-review.mjs "$out/contour" "$out/balance" --lean
~~~

**Revising the pose**. Start from the original four controls, the actual 3D skull marker relative to the base of the neck, and the fitted camera. At each pose, undo the head rotation to locate the neck pivot. Check that projecting the neutral nose through this transform agrees with the skinned marker. For estimating small changes, unproject the detected landmarks using depth relative to the nose. Reproject those samples for each candidate, then measure the real posed vertices and the rendered result. Do not fit to frame 144.

Search a smooth additive translation over frames 68–159, allowing the skull to lean forward over the hand. Use a seventh-degree Bézier with three zero control points on either side. Penalize movement away from the observed lip, nose, lids and ear, motion reversals, abrupt changes in acceleration, and delays relative to the wrist. Measure both directions of the turn. The first translated pose reached halfway at 120 but missed the reach landmarks. Refit jointly with a small rotation over 96–159. The final translation controls in millimetres are (27, 0, 4) and (34, −12, −38). The peak yaw, pitch and bank corrections are (−39, 17, 14) mrad. Both corrections vanish with their first two derivatives. Use the v15 head and limb lengths unchanged.

| Measure from frame 60 | Contour | Balance |
| --- | ---: | ---: |
| Wrist midpoint | 116 | 116 |
| Head midpoint along net direction | 138 | 119 |
| Head midpoint along full path | 137 | 118 |
| Elbow midpoint along net direction | 120 | 120 |
| Skull path length in mm | 31.12 | 47.15 |
| Maximum lateral excursion in mm | 3.16 | 17.28 |
| Downward departure at 144 in mm | 0.93 | 0.46 |
| Peak skull step in mm | 1.062 | 0.910 |
| Peak skull third difference in mm | 0.0257 | 0.0216 |
| Peak three-angle step in mrad | 18.31 | 18.89 |

**Tradeoffs**. The head follows a longer arc for the same 29.56 mm endpoint displacement. Check the new lateral movement and slightly faster angular peak visually. Toggle path distance in motion.html. Divide each cumulative sum of Euclidean step lengths by its final value and align the clocks again at the hand midpoint. Using projected travel, Kade’s head trails by 50 ms while the one recorded example leads by 92 ms. Using path length, she trails by 33 ms and the example trails by 8 ms. They slide a key and pass a baton respectively. Do not copy the baton trajectory. The earlier and revised sweeps match outside Kade’s head controls, skull marker and measured lip separation. Finger clearances remain 0.15 mm, and the audio streams match.

**Collar coverage**. For a baseline, use the audit from this revision with the old motion and drape. A covered pixel can still show skin piercing clothing. In the 330 × 260 crop starting at (1100, 300), group disjoint skin islands, log adjacent materials and inspect the surfaces in depth. The previous take had 59 islands on 45 frames including three next to locks. The largest covered 56 pixels at 129 and 130. Move the far knit, binding and reverse together over the neck. Raise the opposite edge forward by up to 1.75 mm. No isolated cloth-enclosed patches remain. At 145 and 153 the two single pixels bordering locks and jacket are nape skin at 1543–1544 mm rest height. Keep those in the fringe records.

Keep four-connected empty components in gaps.json even for open silhouettes. A new single pixel at (1182, 340) on frame 115 reaches the exterior diagonally through (1181, 339). The visible cheek above lies about 1134 mm from the camera and the jacket below at 1262 mm. Check diagonal reachability from the crop edge separately. Test the verified location and materials and investigate any new components. This camera audit cannot detect every collision or prove a sealed mesh.

**Next review**. Mean facial landmark error at reach is 2.55 px compared with 2.59 previously. At the open vowel it increased from 2.65 to 3.22 px. The independent intermediate remains off at 20.23 px compared with 20.09. Review her downward gaze, which can look shut, and the relative movement of chin, jaw and eyes against the fixed images. Keep the upper lip profile, hair lighting and garment detail open for review. Do not infer approval from the timing or triangle checks.

### Kade’s downward gaze

[Compare both takes with the painted eyes](http://127.0.0.1:9222/gaze/timing.html) · [Motion capture](http://127.0.0.1:9222/gaze/motion.html) · [Independent frame 144](http://127.0.0.1:9222/gaze/proportions.html#vowel-between)

Render the earlier take from 64e8c283 under "$out/balance" and the revision under "$out/gaze" with the same v15 close-up wardrobe. Keep the painted guides fixed. Use the KTH archive below and the face models already used for portrait comparison.

~~~sh
cmp "$out/balance/sweep.json" "$out/gaze/sweep.json"
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/gaze"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/balance" "$out/gaze" "$out/ids" "$models" --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/gaze"
node scripts/play/motor-timing-review.mjs "$out/balance" "$out/gaze" --gaze
~~~

1. Diagnose apparent closure with unlit material IDs. Both lids hid most of each eye even before shading. The estimated lash shadow also saturated on the downward look. Red identifies the eye material, green selects the globe and blue stores radial distance in the rotating eye. Count samples inside 6 mm after depth testing at 1672 × 941. This estimates visible iris including pupil, independent of skin colour and the ceiling reflection. It does not identify the pupil in the painting.
2. Compare lifting the upper rim alone with moving the lower rim as well. An upper lift alone moved the centre upward and exposed too much white. Share about 3 mm of extra opening between the two rims at full downward gaze, fade into the pinned corners and follow the curvature from the already posed lid. Apply the correction before the signed triangle solve. Scale the occlusion with the new opening, soften the lower shadow and restore the dark brow and crease. Keep the eyes aimed at the key.
3. Pass the fraction of the downward look remaining after blink closure from the rig. The fitted rims contribute nothing at peak blink. The neutral export and normal game draw do not install this portrait callback. Kade has no full blink in this 160-frame shot. The synthetic test checks the zero contribution at closure separately.
4. For a baseline, run the new coverage audit with the prior motor-face-fit.mjs and motor-portrait.mjs. In gaps.json, eyes lists the two globes in rig order. Keep angular motion, reach, contacts, audio and voice controls fixed. Both sweep.json and the compressed audio stream matched byte for byte.

| Frame | Original iris pixels | Revised iris pixels |
| --- | ---: | ---: |
| 0 | 43 / 58 | 43 / 58 |
| 64 | 14 / 14 | 33 / 33 |
| 103 | 14 / 9 | 34 / 39 |
| 119 | 17 / 7 | 34 / 39 |
| 132 | 13 / 11 | 33 / 31 |
| 144 | 14 / 13 | 34 / 36 |
| 159 | 15 / 17 | 36 / 41 |

**Limits**. From frame 24 onward both irises expose at least 28 native pixels. The 160 frames show no flipped facial triangles, inward shading or dental, lining or tongue breakthroughs. The same diagonal opening at 115 and two hair-adjacent pixels at 145 and 153 remain. Mean detected landmark error at reach improved from 2.55 to 2.42 px and at push from 3.90 to 3.69 px. The glance went from 2.32 to 2.37 px and the open vowel from 3.22 to 3.51 px. The independent between pose still misses by 19.94 px. Inspect the lower lid line, pointed upper lip, hairline and jaw manually.

**Eye tracking lead**. [Wolak et al.](https://robot.neu.edu/publication/wolak-2024-anticipatory/) compared gaze toward the object and transfer location in over 3,600 trials with motion capture and eye tracking. Distinguish the giver and receiver when testing attention timing. No raw eye tracks from this paper entered the fit. The wrist and head comparison still uses Handovers@RPL.

### Kade’s fitted locks

[Hair and full face](http://127.0.0.1:9222/locks/timing.html) · [Check the poses](http://127.0.0.1:9222/locks/proportions.html) · [Voice take](http://127.0.0.1:9222/locks/voice.mp4)

Use c9d63c27 for "$out/gaze" and this revision for "$out/locks". Use the same close-up exports for both, and follow the commands at the top. The reference artwork, camera, wrist, skull and speech stayed fixed. Check the lighting at normal speed as well as stepping. Compare Glance and Reach for the front edge and Between through Push for the backlit crown.

~~~sh
cmp "$out/gaze/sweep.json" "$out/locks/sweep.json"
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/locks"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/gaze" "$out/locks" "$out/ids" "$models" --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/locks"
node scripts/play/motor-timing-review.mjs "$out/gaze" "$out/locks" --locks
uv run --no-project --with opencv-contrib-python==5.1.0.95 python scripts/play/measure-motor-hair.py "$out/gaze" "$out/locks"
~~~

**Fitting the next head**

1. With the full-resolution camera and the actor in place, separately inspect the scalp, thick locks, fine wisps and extra fringe. Temporarily use solid material colours for each group. Here the dense bright fringe came mostly from the wisps, the angular tips from the old locks, and the straight hairline from the additional ribbons. Keep the fitted scalp in place. Replace the two superseded groups in the close-up index buffer only. Leave the original exports intact.
2. In the reach painting, trace the root, turns and tip of each major lock. Sample the depth of nearby hair on the rendered head. Use the front of the volume, allow clearance for the lock, and seat both the roots and the shorter temple hairs. For a guide at native pixel (u,v) and depth d, its camera coordinates are ((u−836)d/f, (470.5−v)d/f, d). Undo the camera, actor and skull transforms in order. Store points in mm about (0,1600,0) on the neutral skull. The original measurement crop started at (1040,30). Always add the crop offset before back-projection.
3. Reproject onto the other three paintings. The opening exposed an uncovered wedge over the far eyebrow. Trace an underlayer with that camera and check it from all four views. Kade has 26 principal guides, 20 at the part and highlights, 12 underneath and 14 loose curls in motor-kade-hair.mjs. Generate widths and lengths from the fixed seed. Keep the same strands at every frame. Use the spline tangents to transport the ribbon orientation through bends. Subdivide to 42 segments and taper both ends. This produces 1,238 ribbons with 106,468 vertices.
4. For each view, express the three painted limits left, top and right as inward-facing planes through the camera. The signed pixel margin times depth is linear in the camera coordinates. Normalize by 1080 mm. Find the smallest margin of each lock on each plane. Solve for small translations of the guides with least squares, regularizing motion at 0.18 per mm and the closest core margin at 0.8 per px. Penalize overhang beyond 4 px for the mass and 15 px for loose strands. Keep the root in place and halve the first interior displacement. Regenerate all geometry. Check actual projected vertices, including the curves between the knots. The diagonal corners remain less well matched.
5. During the shot, transform the paths with the rigid skull and relight the individual tangents with the apron lamps. Check for false bright outlines where ribbons overlap. Shadow the strands against one another. The film renderer resolves the hair on a shifted subregion of the same camera with three samples per axis per raster pixel. Depth-test each sample against the opaque scene before resolving coverage. The opaque depth comes from the parent pixel. This can still leave a thin error where hair crosses another silhouette. The ID pass stays at native resolution.
6. In marks.json read kadeCrown for the scalp and dense locks and kadeTips for the outer strands. Never measure the obsolete geometry. In gaps.json the two single-pixel nape patches from the old locks at 145 and 153 are gone. The previously verified diagonal cheek edge at 115 remains. Visible iris coverage stayed unchanged. All 160 frames passed the facial orientation and interior checks. Compare the compressed voice streams and sweeps as well as the stills.

| Pose | Core left, top, right deltas in px | Outer left, top, right deltas in px | Hair colour error before / after |
| --- | --- | --- | --- |
| Opening | −2, −5, +5 | −15, −15, +11 | 17.30 / 17.20 |
| Glance | −2, +3, +1 | −11, −6, +1 | 20.60 / 21.06 |
| Reach | +2, +3, −2 | −8, −6, −2 | 19.84 / 20.59 |
| Push | 0, +1, −8 | −12, −9, −3 | 17.17 / 18.08 |

**Motion and light**. On each interior frame use optical flow to align both neighbours to the current crop, then measure the absolute difference from their average in 8-bit luma. The mean at the backlit front edge fell from 2.674 to 1.481. The share above 12 dropped from 6.05% to 2.43%. At the crown the mean stayed near 1.20, but in the last 40 comparisons the mean rose from 1.592 to 1.875 and the share above 12 rose from 0.74% to 1.86%. Moving curls, compression, occlusion and optical flow errors also affect these numbers. Check the decoded 149–151 sequence. The new bright loops are easy to see against the wall.

**Next**. The new shade is a little too light in the common hair mask for three views. The temple can look too dense and dark while the front and crown catch too much gold. Separate the transmitted light, cool highlight and base pigment. Compare each contribution to the same painted regions across all four views. Keep the independent Between guide outside the fit. Try a smoother light visibility calculation at the crown and measure the whole turn again. Do not blur the face. The skull and hair move together and secondary hair motion is still open.

### Kade’s hair lighting

[Compare the same turn](http://127.0.0.1:9222/sheen/timing.html) · [Recorded reach and film](http://127.0.0.1:9222/sheen/motion.html) · [Independent frame](http://127.0.0.1:9222/sheen/proportions.html#vowel-between)

Use 0d647324 for "$out/locks" and this revision for "$out/sheen" with the same wardrobe. Use the four fixed guides and keep Between outside the fit. Follow the study instructions above for the full capture. Obtain handover.zip as described under Motion reference.

~~~sh
cmp "$out/locks/sweep.json" "$out/sheen/sweep.json"
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/sheen"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/locks" "$out/sheen" "$out/ids" "$models" --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/sheen"
node scripts/play/motor-timing-review.mjs "$out/locks" "$out/sheen" --sheen
uv run --no-project --with opencv-contrib-python==5.1.0.95 python scripts/play/measure-motor-hair.py "$out/locks" "$out/sheen"
~~~

1. At each vertex split the old shading into base, tangent glint, ambient, transmission, sky and warm rim. For the fit, temporarily store each scalar after the old highlight compression and self-shadow in a float buffer. Pack three terms into RGB per render and also render with zero hair pigment to recover the background contribution. Recombine the scalars with their original warm, cool and rim colours. Check that the reconstructed image matches the old render first. Mean absolute residual was under 0.3 byte levels per channel.
2. Intersect high-confidence painted hair with visible model hair. Fit nonnegative multipliers across all four poses with a soft error threshold of 10 byte levels and a quadratic penalty for departure from the original. Try shadow-side and forelock terms separately. The fit consistently reduced the sky and warm rim. Apply the changes in the shader and compare actual renders again since the highlight compression and coverage change too.
3. Compare depths before weighting shadow samples. Use a continuous tent in light space, then integrate the fine ribbons with a Gaussian of sigma 0.5 native pixels against the opaque depth at the receiving pixel. Keep uncovered weight on the original surface. Preserve the face raster, poses and independent material passes.
4. Check colour and contrast separately. For detail, erode the shared hair mask by three pixels. Measure the mean absolute luma difference between the original and a 0.9 pixel Gaussian, then between 0.9 and 2.8 pixels. This includes effects of strand density, lighting and focus. Use the film to check stability separately.

| Pose | Colour error before → after | Fine contrast guide / before / after | Broader contrast guide / before / after |
| --- | ---: | ---: | ---: |
| Opening | 17.20 → 16.12 | 4.04 / 3.37 / 1.63 | 4.64 / 2.66 / 2.07 |
| Glance | 21.06 → 17.34 | 4.03 / 4.68 / 2.40 | 5.16 / 3.89 / 3.08 |
| Reach | 20.59 → 17.31 | 3.84 / 4.36 / 2.18 | 4.96 / 3.59 / 2.80 |
| Push | 18.08 → 16.20 | 3.41 / 3.64 / 1.75 | 4.52 / 3.00 / 2.25 |

At the front edge, the share of motion-compensated residuals above 12 luma levels fell from 2.425% to 0.272% across the film. At the crown during the final 40 comparisons it fell from 1.863% to 0.067%. Occlusion, flow and encoding all affect these values. Compare Reach and Crown detail. The lights are steadier but the hair now lacks contrast. In still trials, increasing variation within bundles and narrowing the filter recovered detail while making the hair too dark. Try measuring the width and direction of the painted bright locks before refitting pigment. Keep Rook separate.

The movement and triangle reports and compressed audio are identical to the earlier take. At 144 the raw chin offset is (+13.6, −12.2) px. After the portrait alignment it is (+1.1, +9.9) px. Distinguish the skull pose from the jaw motion before changing dimensions. The mouth, pose, proportions and visual approval remain open.

### Rounded speech and head position

[Compare the two takes](http://127.0.0.1:9222/rounding/timing.html) · [Rounded vowel](http://127.0.0.1:9222/rounding/proportions.html#vowel-rounded/lips) · [Release](http://127.0.0.1:9222/rounding/proportions.html#159/lips) · [Independent pose](http://127.0.0.1:9222/rounding/proportions.html#vowel-between/lips) · [Profile](http://127.0.0.1:9222/rounding/speech/index.html#f155)

Keep 3e9226a4 for "$out/sheen". Use the same wardrobe and this revision for "$out/rounding". After the full captures described at the top, run the following checks. The comparison accepts changed lip clearance. Compare the sweeps separately after removing only speech.gap.

~~~sh
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/rounding"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/sheen" "$out/rounding" "$out/ids" "$models" --refit --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/rounding"
node scripts/play/motor-timing-review.mjs "$out/sheen" "$out/rounding" --contour
~~~

1. Measure the projected mouth twice. Record the distance from each of 20 inner and 20 outer lip landmarks to the corresponding painted point. Then fit the 19 upper-face anchors and repeat. Keep the render fixed. In Lip contours, gold shows the guide and green shows the model. The two distances remain visible together. The painted aperture follows the alignment switch. Apparent lip separation is sensitive to angle, shadow, encoding and landmark detection.
2. To distinguish skin shape from movement, invert the posed skull transform on vertices in a 64 mm band around face-13. Compare rest and posed sections at 0, 8 and 15 mm from the midline. Check the same pose in front and profile. Raising the whole lip region produced 47 dental crossings in the opening in one trial, although every face still had positive area. Discard that result.
3. Drive the change only with the existing rounding control. Broaden the central upper roll, reduce projection below the philtrum and lift the lower lip gradually toward the corners. Preserve the common vertical movement at the centre seam. Limit the warm reflection to exposed tissue. In a twice-resolution material pass at 155 and 159 the bright lower line follows the skin at the dental boundary. No background gap showed there. The line still looks sharp close up.
4. Compare every frame. The two sweeps differ only in measured central lip clearance by at most 0.000111 mm. The AAC streams match. The opening, glance and reach stills, profile at 103 and frontal closure at 28 are byte-identical. Both faces retained positive area and outward centroid normals on the audited triangles for all 160 frames. No tested dental, tongue or cheek lining crossings were found. Review in motion as well.

| Frame | Mean contour distance in shot, px | After alignment, px | Apparent opening in original view, px before / after / guide |
| --- | ---: | ---: | ---: |
| Rounded 155 | 5.59 → 5.43 | 3.18 → 2.20 | 1.4 / 4.0 / 7.0 |
| Push 159 | 3.19 → 2.95 | 6.34 → 5.75 | 1.8 / 4.8 / 6.7 |
| Between 144 | 18.63 → 18.33 | 6.21 → 6.18 | 3.6 / 3.6 / 6.7 |

The independent frame at 144 has zero rounding. Its small measured change comes from the decoded image. Do not claim a pose improvement. At that frame the lip centre is 12.2 px right and 13.9 px high in the shot, then 0.3 px left and 6.4 px low after alignment. The chin goes from 12.7 px right and 12.9 px high to 0.9 px right and 9.4 px low. The chin and lips share much of the displacement. Check pitch and perspective with ear and nose depth constraints before shortening the jaw. Keep 144 outside the fit. The guides have inconsistent head scale and hand travel. The mean over all 478 landmarks at 155 rose from 3.75 to 3.89 px. The contour improved while the perceived upper roll and jaw are still open for review.

### Head turn and perspective

[Side by side](http://127.0.0.1:9222/axis/timing.html) · [Head and wrist timing](http://127.0.0.1:9222/axis/motion.html) · [Independent frame](http://127.0.0.1:9222/axis/proportions.html#vowel-between) · [Lip contours](http://127.0.0.1:9222/axis/proportions.html#vowel-rounded/lips)

Preserve the prior tailored take from a611be78 in "$out/rounding". Render "$out/axis" as above with the same wardrobe. Use the face models from the [character fitting notes](NEUTRAL-CAST.md), the small [motion example](#motion-reference) and the [four archives](#check-forearm-timing-against-repeated-handovers). Run the server separately.

~~~sh
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/axis"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/rounding" "$out/axis" "$out/ids" "$models" --refit --report --speech
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py --check-turn "$out/axis" "$models"
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/axis"
uv run --no-project --with numpy==2.5.5 python scripts/play/compare-motor-reaches.py "$out" "$out/axis/sweep.json" --head-arc
node scripts/play/motor-timing-review.mjs "$out/rounding" "$out/axis" --perspective
OPENBLAS_NUM_THREADS=1 uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-turn.py "$out/axis" "$models"
~~~

1. Keep the head mesh, jaw, arm path, audio, camera and actor scale fixed. Per-frame fits wanted to move Kade over 30 mm toward the lens near the end. Use a single continuous turn instead. The last command proposes one local correction around the supplied take. It never writes calibration. Read the starting measurements first. A proposal can improve the weighted objective while losing a visible feature.
2. Recover the neck pivot from the measured skull marker and rotation. Back-project each detected face at the depth of its posed nose with relative depth from the detector. Treat this as a local approximation. Fit the reach and push transforms together with the three angular and six translational lean controls. Track ear, stud, chin, lids and main hair volume separately from fine strands. Keep both the absolute landmark positions and their signed travel from the glance. Limit changes in speed, acceleration, head dip and wrist-relative timing.
3. Check small steps in the actual renderer and remeasure. Update only Kade’s reach in registered-portraits.json, push-head.json and the coefficients in headLean. The lean rows are angular counter-rotation, first translation control and second translation control. Use radians and metres. This pass took several fits with revised weights, then a damped final adjustment. A candidate with better raw scores lost a pixel at the silhouette and missed lid travel. Another exposed skin through the clothing. Keep the full 160-frame tests on every selection. A clear still is insufficient.
4. Keep Between out of the solver. The separate --check-turn command checks for a camera shift by matching features on stationary regions. It then measures 19 upper-face landmarks together relative to the segment from Reach to Push. Do not select a fit using this frame. Keep the camera check independent of facial alignment.

| Frame | Earlier mean error in px | New mean error in px |
| --- | ---: | ---: |
| Open 103 | 3.53 | 2.47 |
| Reach 132 | 2.33 | 2.15 |
| Rounded 155 | 3.89 | 3.73 |
| Push 159 | 3.41 | 3.32 |
| Independent 144 | 19.63 | 19.81 |

These are 478-point distances in the original frame. At 144 the painting places the average upper-face point 33.8 px left and 12.0 px down from Reach. The film moves it 22.0 px left and 3.6 px up. The painted deviation from the straight path is 17.54 px RMS versus 1.75 px in the film. At least 1,100 background features agreed per painting pair, with 90% of inlier displacements under 1.3 px. Changing the whole camera would shift the room. The 40 lip points at 103 improved from 4.84 to 1.69 px. At 155 and 159 their raw errors increased by 0.05 and 0.06 px. The film’s estimated rounded opening fell to 3.16 px against 7.01 painted. Check actual edges and shading in profile before adjusting articulation. Physical lip separation changed by less than 0.00013 mm throughout. The encoded audio was identical.

The four KTH sessions provided 225 forearm timings, 211 usable head timings and 224 head dip samples. The wrist, skull and elbow crossed halfway along their respective axes at 116, 118 and 120. Previously the skull crossed at 119. Its vertical dip was 0.60 mm. The largest sampled skull step was 0.953 mm, the largest angular step 18.61 mrad. The recordings show considerable variation across four people giving a baton. A supported sliding gesture and a speaking head can differ. [KIT recording 3795](https://motion-database.humanoids.kit.edu/details/motions/3795/) includes a cup pushed across a table. Its C3D link redirected to sign-in. No samples from it were used.

Next compare the filled silhouette of Kade’s collar, jacket and harness against the painted keys. Inspect the empty dark area behind her neck and the width of the neckline. Rook’s torso and upper sleeves still look too narrow. Check these regions with the same camera before changing head proportions. Preserve the separate materials, hand contacts, motion constraints and neutral models. Compare the in-between movement again using a new independent guide if the current check becomes a fitting target. Keep this study in development pending visual review.

### Arms and shoulder attachment

[Compare](http://127.0.0.1:9222/armsfit/timing.html) · [Push](http://127.0.0.1:9222/armsfit/slide/index.html) · [Left shoulder](http://127.0.0.1:9222/armsfit/shoulder/index.html) · [Rook’s hands](http://127.0.0.1:9222/armsfit/rook/index.html)

Use the original /axis/ take from 1fdab55a and its own pigment. Rebuild Rook’s atlas with this revision, even when reusing the two tailored binaries. Use the commands at the top, the local [face models](NEUTRAL-CAST.md) and the [motion archive](#motion-reference). The --arms comparison allows the sleeves’ distance above the counter to change. All four hands, the measured motion and the speech controls must still agree.

~~~sh
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/armsfit"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/axis" "$out/armsfit" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/armsfit"
node scripts/play/motor-timing-review.mjs "$out/axis" "$out/armsfit" --arms
ROOK_FIT_ART=1 ROOK_FIT_COSTUME="$costume" node --test tests/motor-blocking.test.mjs tests/rook-pigment.test.mjs
~~~

1. Select Push to recover the reported view. Compare the guide, earlier frame and new frame at the same scale. The three strips show both shoulder guards, Rook’s folded arms and Kade’s reach. Use the full frame to judge proportions. Each intermediate shortcut keeps the selected painting fixed.
2. Measure Kade’s exposed hand and forearm separately from the cuff. In the unposed mesh, right wrist width went from 39.5 to 47.8 mm and the forearm section near the cuff from 72.6 to 66.7 mm. Taper through the wrist seam in both press states. Keep the thumb, grip and fingertip anchors fixed.
3. Fit the left sleeve after bending it. Keep the shell and its paint rigid. Check for crossings against the jacket, equipment and sleeve and measure the visible padding separately. At native size, scan 70 columns from x 1460 through 1529 between the ceramic and the sleeve. The middle distance across those columns at Push fell from about 35 to 9 px. Across 160 frames it ranged from 7 to 17 px, with no background showing through the sampled join. Inspect the widest point near 112. Use the five deformed shell landmarks to aim the inspection cameras at frame 132. Look behind the arm as well as along the front edge. Coverage alone cannot establish attachment in depth.
4. For Rook, measure across each bent arm perpendicular to the elbow-to-wrist axis. Preserve the bench contact while filling the elbow. Tuck the three raised armhole threads back into the leather to avoid slivers of light. Across the four marked image columns the near forearm now covers 96–99 px of skin. The opposite elbow covers 156–166 px of sleeve in its three columns. The wrist has separate paint charts for hand and arm. Share colour and normals at the 27 left and 26 right coincident pairs. Turn the forearm chart seams away from the camera and bake the new skin detail once. Inspect the moving film for crawling grain.
5. Keep the collar, harness and upper sleeves open for review. The rear roll is still bulky and smoother than the reference. Rook’s knuckles and folds need definition. At the independent frame 144 Kade’s mean landmark error is still about 20 px. Preserve it as a separate check. This study is development only.

### Coat and harness

[Compare all three views](http://127.0.0.1:9222/webbing/timing.html) · [Shoulder cameras](http://127.0.0.1:9222/webbing/shoulder/index.html) · [Full push frame](http://127.0.0.1:9222/webbing/slide/index.html)

Keep the previous take from 74bdf83b under "$out/armsfit". Build a fresh Kade binary and matching pigment with the commands at the top. The new breast pocket flaps need the new geometry. Use the [face models](NEUTRAL-CAST.md) and [motion archive](#motion-reference) from the same earlier studies.

~~~sh
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/webbing"
cmp "$out/armsfit/sweep.json" "$out/webbing/sweep.json"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/armsfit" "$out/webbing" "$out/ids" "$models" --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/webbing"
node scripts/play/motor-timing-review.mjs "$out/armsfit" "$out/webbing" --coat
ROOK_FIT_ART=1 ROOK_FIT_COSTUME="$costume" node --test tests/motor-blocking.test.mjs
~~~

1. Trace both straps, the neckline, the zipper and pocket corners in the painted keys. Fit the layers separately. In kade-bench-coat.mjs, project the pocket pattern onto the frontmost triangles of the unposed jacket. Build the flaps, turned edges, welts and lockstitches in millimetres before articulation. Keep the jacket material and joint assignments. This coat has 499,378 vertices, close to the 500,000 decoder bound. Check the count after each export.
2. In motor-yoke.mjs, compress the left roll against the sleeve behind the ceramic. Check both the original roll and the compressed roll for triangle crossings with the plate. Reuse the jacket weave at fixed fabric coordinates, retaining the strap and metal colours. Adjust the influence of the clavicle on the front webbing so the leather follows the chest while the arm reaches. A closer apparent fit at the endpoints alone led to intersections at 112 and 132.
3. Inspect the padding under the strap separately from the plate. On each row from y 450 through 516, find the longest continuous run of equipment in x 1095–1219 on the reaching side and x 1340–1459 on the other. Store each side’s narrowest row per frame. The reaching side fell to zero at 121 on /armsfit/. It now measures 25 px there. Across 160 frames the minima are 22 and 27 px. This checks visibility from the scene camera. Use the four shoulder cameras for depth.
4. Seat the raised binding around the moving neck. A preliminary fit showed isolated skin pixels inside the shirt for frames 0 through 21. Moving the knit out by up to 5 mm on the braced side of the throat cleared these. The sweep found no isolated collar patches, no gaps between left plate and sleeve and no guard crossing. The visible band now ranges from 7 to 16 px.
5. Compare the painted opening and push at normal size before inspecting the enlarged collar. The new harness is more legible. The collar still flares out behind the neck, the brass sliders are rounder than in the painting and the guard lacks the segmented painted lip. Keep the independent 144 check outside the solver. It still differs by about 20 px. The audio track and recorded pose controls are identical to the earlier take. These checks do not establish visual approval.

### Shoulder mounts

[Earlier and revised harness](http://127.0.0.1:9222/saddle/timing.html) · [Four angles](http://127.0.0.1:9222/saddle/shoulder/index.html) · [Scene with audio](http://127.0.0.1:9222/saddle/voice.mp4)

Keep the take from cf5241b0 in "$out/webbing". Use the fresh bake and review commands at the top. Supply the same face models and motion archive as above.

~~~sh
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/saddle"
cmp "$out/webbing/sweep.json" "$out/saddle/sweep.json"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/webbing" "$out/saddle" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/saddle"
node scripts/play/motor-timing-review.mjs "$out/webbing" "$out/saddle" --mounts
ROOK_FIT_ART=1 ROOK_FIT_COSTUME="$costume" node --test tests/motor-blocking.test.mjs
~~~

1. Jeremy wants only small changes in body shape as joints bend. Fabric may stretch, hard fittings must retain their geometry. Separate the underlying skin, jacket, load-bearing leather and hard parts before fitting the pose. Preserve the arm and forearm lengths, grip, ear and neck seams. In motor-flex.mjs restore the radius lost to blended rotations on Kade’s reaching forearm, with a separate, partial correction on the sleeve. Do not apply a fabric fold to an arm or rigid component.
2. Build the straps in kade-harness.mjs in chest coordinates. Cut the binding, stitching and felt backing along the same path. At each adjuster take one local frame for the entire metal loop and roller. Check its planarity and the orientation of every edge. Assign the complete harness to the chest, bypass the jacket loft and keep the ceramic on its own rigid mount. Fit each leather socket to the underside of the actual shell. The shoulder saddle overlaps the roll underneath. The new export has 482,236 vertices.
3. For every output frame, measure the final hardware against the original chest transform. Measure the distances from four guard landmarks to all the attached vertices. Test the soft roll against both the sleeve and the harness and reject any ceramic cut through equipment or clothing. Record those diagnostics separately in mounts.json. The maximum guard distance change was 0.00035 mm or less, harness residual below 0.00007 mm. The largest change in twenty skin spans across the working forearm was 1.52 mm. These are local tests of Kade’s fit. They do not cover Rook’s wrist or establish realistic forces.
4. Compare the full turn, especially 112, 121, 128 and 159. The straps remain at least 48 and 45 pixels wide in the measurement windows. The lone background sample at (1172,339) on 129 is open diagonally between cheek and equipment. Inspected the adjoining frames. The earlier frame 115 sample is gone. Sweep and audio compare exactly with /webbing/.
5. Jeremy still sees too much space between the shell and the shoulder. Both soft seams touch, yet the top of the left shell is 26–30 mm above the sleeve peak along the chest’s vertical axis. Measure the distance and angle of the shell relative to the actual arm in several planes. Lower the shell, refit the fabric underneath and inspect in motion. He also wants physical checks on motion timing, joint loads and leverage.

### The key slide

[Earlier and revised movement](http://127.0.0.1:9222/load/timing.html) · [Handover traces](http://127.0.0.1:9222/load/motion.html) · [Four angles](http://127.0.0.1:9222/load/shoulder/index.html) · [At full speed with audio](http://127.0.0.1:9222/load/voice.mp4)

Jeremy still saw the plate riding too far above the shoulder and felt the acceleration and stops looked artificial. Account for the weight being moved, the leverage at the joint and differences in strength. Keep the shape of the body nearly constant. Fabric can take up slack. A rigid fitting must have one transform.

**Reproduction.** Keep the preceding take at 0a30c32f under "$out/saddle". Use a fresh bake and capture from the top of this document. See [motion reference](#motion-reference) for the archive. The first two commands reproduce the timing fit from the original clock. The third checks the actual revised movement. The output table is the timing array in motor-reach.mjs. Use a fresh output directory when comparing revisions.

~~~sh
node scripts/play/motor-blocking.mjs "$out/original" "$costume" --sweep --unloaded
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-effort.py "$out/original" "$out/handover.zip"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-effort.py "$out/load"
node scripts/play/motor-blocking.mjs "$out/coverage" "$costume" --audit-gaps
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/load"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/saddle" "$out/load" "$out/ids" "$models" --retimed --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/load"
node scripts/play/motor-timing-review.mjs "$out/saddle" "$out/load" --effort
ROOK_FIT_ART=1 ROOK_FIT_COSTUME="$costume" node --test tests/motor-blocking.test.mjs
~~~

**Shoulder fit.** Contact across soft layers alone is insufficient. Use a vertical axis fixed to the chest and compare the highest point of the ceramic with the highest point on the upper sleeve. These extrema describe relative height, not the shortest distance to the shell. Translating the entire assembly cut the back edge through the sleeve. Instead cut a shallower crown once in guard coordinates, with a lower front lip on the braced side. Fit the saddle, seat the unit stripe on the new surface and carry the assembled plate on a single rigid frame. Check the mounting from above and behind. Compare actual plate contours and detail landmarks to the three applicable paintings. Their mean errors are 12.38 and 18.69 pixels.

The braced crown rise was 26–30 mm on four samples before the change. It now ranges from 14.86 to 20.03 mm across the sweep. The working side ranges from 12.63 to 27.30 mm. Median projected padding across the 70 inspection columns ranges from 4 to 10 pixels. No uncovered pixels between plate and sleeve. Native masks at frames 126–129 confirm two one-pixel silhouette notches, one between the cheek and strap on 127 and one at the top slot between strap and plate trim on 128. Both are diagonally open to the background. Preserve these checks separately from full triangle tests.

**Motion and force estimates.** Use the KTH giver as a timing reference. The raised handover and the supported key slide have different distances and loads. Compare normalized marker speeds and penalize renewed acceleration near the stop. A [review of human handovers](https://pmc.ncbi.nlm.nih.gov/articles/PMC10192908/) discusses the transport peak and deceleration. [Peneque, table 1](https://fenix.tecnico.ulisboa.pt/downloadFile/1689244997259876/Extended_Abstract_RitaPeneque_81797.pdf#page=5) gives the segment mass fractions, centres and radii used for the upper arm and forearm. Represent each link by two masses with matching transverse inertia. Model the hand with one mass and estimate the glove contact at the key. Screening assumptions for this scene are 64 kg for Kade, 430 g of shoulder gear, 180 g at the forearm, a 160 g key, 0.7 N fingertip pressure, friction coefficient 0.26 and gravity 9.81 m/s². Use the counter reaction and horizontal drag. Check a stationary additional mass and a moving key against analytic lever arms before fitting.

At each joint sum the cross products of its moment arms and the downstream forces. Penalize rapid changes relative to separate shoulder, elbow and wrist budgets of 20, 12 and 3 Nm. These are design assumptions. Peak estimates in the revised take were 4.97, 2.14 and 0.15 Nm. The approximation omits individual muscle recruitment, forearm axial inertia, fatigue and strength variation by angle. It is a plausibility check for the right arm. The load ceilings were inactive in this take. The speed target and braking penalties account for much of the change.

**Playback.** Fit a quintic spline to offsets in the motion clock. Preserve the opening, glance, key midpoint, reach and push. Keep the fixed recording clock for speech. Review at normal speed before stepping through. Wrist speed peaks at 0.262 m/s on frame 110. The elbow peaks at 0.184 m/s on 111, then reaches 0.132 m/s in the final braking phase from 142. That second peak was 97 percent of the first and is now 72 percent. Watch for remaining stiffness. The contact nearest the vowel painting shifted from 110 to 111, while the speech apex remains at 103. Check frame 144 independently. The mean face landmark error increased from 19.84 to 21.34 pixels, so this is still an open review item.

### Braced arms

[Compare both actors](http://127.0.0.1:9222/brace/timing.html) · [Rook from four angles](http://127.0.0.1:9222/brace/rook/index.html) · [Painted push and 3D view](http://127.0.0.1:9222/brace/slide/index.html)

The wristband and forearm had expanded together with the sleeve. Fit the neutral wrist, elbow and both copies of the painted seam before skinning. Preserve the grip and carry all the studs and printed marks in the final forearm twist frame. Use the common elbow hinge across each section and restore the radius lost by interpolating rotations. Make room for the elbow in the rolled leather, then open the inside of the sleeve near the shoulder. Test the fold against the front jacket too.

Use the top capture commands and the h5 wardrobe. Keep /load/ at 8047bb0d for the unchanged movement check and /saddle/ at 0a30c32f for the two-actor comparison.

~~~sh
node scripts/play/motor-vowel-review.mjs "$out/brace"
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/load" "$out/brace" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/brace"
node scripts/play/motor-timing-review.mjs "$out/saddle" "$out/brace" --listener
~~~

Across 19 sections per arm sampled along two axes, the largest span changes relative to the fitted straight pattern were 5.78 mm left and 4.83 mm right or less. In the earlier pose the elbow lost up to 20 mm. Wrist seam copies coincided and no point on the band departed from the wrist transform by as much as 0.001 mm. Check all 160 rows of mounts.json. The arms in this take are stationary. These measures do not validate an animated bend. Check the support of his curled fingers in the outside view. The hand looks higher off the counter than in the painting.

### Kade’s reaching arm

[Reaching shoulder comparison](http://127.0.0.1:9222/socket/timing.html) · [Full shot with voice](http://127.0.0.1:9222/socket/voice.mp4) · [Handover traces](http://127.0.0.1:9222/socket/motion.html)

1. Evaluate the shoulder moving the key, Kade’s anatomical right on the left of the image. Jeremy saw an apparent extra joint. Compare the centres of the shoulder, elbow and wrist with the outer sleeve and guard as she begins to push. A constant upper arm length and continuous sleeve contact still allowed the hard shell to slide. In actor coordinates subtract the shoulder centre from the mean of the posed ceramic vertices. Measure how far that vector moves from its opening value. This includes rotation and is a check of apparent drift, not a direct measure of strap extension.
2. Sample both plates and the final cloth through the fitted camera. On the working side only, vary the orientation, starting position, rotation and travel around the existing mounting point. Balance crown height, drift, proximity to the sleeve, sixteen contour directions and five surface landmarks. Check actual triangle contacts after fitting. A simple reduction of travel missed the guides. Moving the arm farther down drove the cuff into the worktop. Use the checked-in guards.json and shoulders.json for this take. The earlier guard fitter alone cannot reproduce this final correction.
3. Ease the pocket and front of the sleeve under the plate. Reduce the temporary clavicle lift by 0.035 radians and the ending elevation by 0.020 radians. Solve the original two-link arm to the same contact. The hand trajectory stayed fixed to numerical precision. Measure movement and collisions again after this change.
4. In the comparison, Show joints projects the recorded joint centres over the video. Check the elbow at 119 and the shoulder high point at 131. The two recordings have their own projections. Verify them against all four measured stills before encoding the review. The four-angle inspection linked elsewhere shows the braced side.

Rebuild the /socket/ film at c15e14c7 and use /brace/ from f6d8b5f3 for the baseline. Keep the measured handover data and portrait models outside the repository.

~~~sh
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/socket"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/brace" "$out/socket" "$out/ids" "$models" --shoulder --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/socket"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-effort.py "$out/socket"
node scripts/play/motor-timing-review.mjs "$out/brace" "$out/socket" --socket
~~~

The measured displacement fell from 22.36 to 8.63 mm. The elbow now crosses halfway three frames after the wrist. Its peak speed is 0.179 m/s and the later peak is 70 percent as large. Estimated peak moments are 4.96, 2.14 and 0.15 Nm for shoulder, elbow and wrist. Both guards retain support and remain rigid throughout the 160 frames. The shoulder centre at Reach is 34 px from its guide, previously 40. Across the three distinct poses, mean plate contour error increased from 12.38 to 13.74 px and detail error from 18.69 to 20.04 px. The opening is the weakest match. The appearance of the bend still needs Jeremy’s review.

### Working guard and sleeve

[Compare the two takes](http://127.0.0.1:9222/bevel/timing.html) · [Reaching side at frame 132](http://127.0.0.1:9222/bevel/reaching/index.html) · [Braced side](http://127.0.0.1:9222/bevel/shoulder/index.html)

1. Check the limb from the shot camera and the outside. Identify the visible triangles under the ceramic using the posed mesh, the actor transform and the same camera projection. In the opening, the dark rounded projection around (1090, 520) belonged to the padded roll. The lit stepped edge farther left belonged to the sleeve pocket. They have different supports, so moving the arm as a whole would move the key without addressing either edge.
2. Fit the rim in the unposed panel. Mark the contour in sixteen directions and the five detail locations on each of the three distinct guide poses. Fit a stepped cut of up to 24 mm on the lower part of the reaching shell. Compress the front of the cushion separately, leaving the contact with the strap and sleeve. Preserve the original ceramic vertex ordering for the registered landmarks.
3. Use the 69 by 37 archive grid to build a local tangent frame for each raised feature. Sweep a beveled rim, recessed channels, broken rib and fasteners on the outer panel. Add a small navy pennant. Include the hardware in the rigid mount and collision check. Test seam pairing, orientation, decoded triangle area and contact. Keep the original neutral model separate.
4. Vary the mounting transform and travel while penalizing separation, drift and changes in the painted outlines. Evaluate actual posed intersections and inspect the supersampled frames. Keep the selected transform in guards.json. The final reach has no change in its recorded joint or hand paths from /socket/. The crown now sits up to 24.10 mm above the highest point of the upper sleeve along the chest axis, previously 20.73 mm. This compares two surface extrema and does not measure open space under the plate. The opening lower contour still extends 33 px beyond the painted guide, down from 48. For the working guard, mean absolute outline error fell from 15.35 to 14.29 px and landmark error from 23.83 to 22.83 px. Both guards together measure 13.21 and 19.54 px respectively. These are image measurements only. Judge the impression of a second bend during playback.

Rebuild /bevel/ at 845a45ba with the h7 wardrobe. Compare against /socket/ from c15e14c7 with the earlier h5 wardrobe. Use the same local landmark and motion datasets as above.

~~~sh
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/bevel"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/socket" "$out/bevel" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/bevel"
node scripts/play/motor-timing-review.mjs "$out/socket" "$out/bevel" --bevel
~~~

### Reaching sleeve

[Compare /bevel/ and /twill/](http://127.0.0.1:9222/twill/timing.html) · [Four angles at frame 132](http://127.0.0.1:9222/twill/reaching/index.html) · [Full take](http://127.0.0.1:9222/twill/voice.mp4)

1. Register to the sleeve after turning the cuff. In the neutral study, the pocket flap is up to 18 mm above the jacket, and its projecting welt catches the hangar light. Preserve that neutral study. On the seated copy use the sleeve grid, including its actual triangle diagonals, to cut an arc spanning 16.5 of the 64 sleeve columns around the outside of the upper arm. Follow the same surface for the bag, angled flap and 17 individual stitches. Close each part on the inside and check for consistent winding. Repeat the measurements for another wardrobe before transferring this cut.
2. Measure each end of the two segments in sleeve-cuts.json in Opening, Reach and Push. Intersect the projected triangle edges with each line. Do not use width alone, since the whole sleeve could move in the wrong direction. The mean absolute errors on the two ends dropped from 5.97 and 26.36 px to 4.67 and 17.04 px. The mean width error dropped from 20.40 to 13.69 px. The worst inner boundary is still 29.3 px short at Reach. A broader fit matched more closely but crossed the jacket before the push.
3. Keep the same bone transforms. Take up the excess on the front of the arm, allow the outside to fold below the pocket, and fade the changes into the upper seam and turned cuff. Keep fine contrasting yarns in the unposed atlas. Reduce the broad specular sheen on this sleeve while keeping the edge light.
4. To check strain, record the posed vertices after skinning and cloth correction. In the right sleeve index buffer, isolate the connected panels, then compare each edge length at every frame with its own opening value. Here the bag has 2,838 vertices, the flap 990 and each stitch 16. The bag edges settled between 97.03 and 100.14 percent of their initial lengths. The flap varied less than 0.02 percent. Sample nearest distances to the carrying surface on the posed triangles. The observed bag depth peaked near 5.3 mm and the flap rose about 2.4 mm above the bag at the key poses. Check both sides for exposed lining and review the movement visually.

Use the opening commands at 1472726f with the h8 exports. Keep /bevel/ from 845a45ba separate. Reuse the local portrait models and handover data.

~~~sh
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/twill"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/bevel" "$out/twill" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/twill"
node scripts/play/motor-timing-review.mjs "$out/bevel" "$out/twill" --twill
~~~

### Key arm

[Compare the takes](http://127.0.0.1:9222/keyarm/timing.html#frame=132) · [Four angles](http://127.0.0.1:9222/keyarm/reaching/index.html) · [Grip](http://127.0.0.1:9222/keyarm/grip/index.html)

1. Use the arm pushing the key, Kade’s anatomical right. Compare at the same lens with Show joints on and off. Keep timing, arm lengths, bone orientations and shoulder mount fixed. Separate sleeve, body and rigid gear. A continuous strip of rendered colour can conceal a garment passing through the skin. Check both triangle sets in posed coordinates.
2. The neutral facing narrows towards the wrist. It crossed the thicker exposed forearm when turned up. Remove this facing only on the seated copy. Recut the sleeve end and sample a closed section around the forearm with 112 angular samples. Turn both edges back under the band, add three closed welts and check the winding and seams. Use the unposed skin for pigment and fade at the wrist and hidden meridian. Reserve the vacant area below the sleeve in Kade’s atlas and fail the bake on overlap.
3. After bending, compute the plane through shoulder, elbow and wrist. Give the inner fold room on the upper arm side. Compress the underside of the roll on the posed worktop. A first fit cleared the skin but squeezed the pocket at the start of the reach. Fade the correction before its lower outside corner. Measure edges in the connected pocket against their own opening lengths. Across 160 frames the 2,838-vertex bag stayed within about 3 percent of those lengths for edges over 0.1 mm in the opening. Local compression remains larger in the soft folds and cuff. This pose correction leaves full fabric simulation open.
4. Distribute extra cloth along the inside of the upper arm as the elbow comes forward. Constant extra volume intersected the jacket in the opening. Sample the six painted cuts again. Mean absolute outer, inner and width errors in px went from 4.67, 17.04 and 13.69 to 4.67, 8.34 and 9.40. The worst inner miss is 13.24 px. Check the small folds at full speed as well as at the key poses.
5. The reviewer can select Mark frame, click the earlier or revised image and copy the resulting link into a note. The fragment carries the displayed frame and a position relative to both panels. It contains no comment text. The path identifies the take. Never reuse a path for a new review or transfer pins across takes.

Rebuild /keyarm/ with the opening commands at cb8326f6 and fresh h9 exports. Keep /twill/ from 1472726f for the comparison. Use the same local portrait models and motion data.

~~~sh
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/keyarm"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/twill" "$out/keyarm" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/keyarm"
node scripts/play/motor-timing-review.mjs "$out/twill" "$out/keyarm" --binding
~~~

### Grip and clasp

[Three-way comparison at frame 112](http://127.0.0.1:9222/clasp/timing.html#frame=112) · [Four views](http://127.0.0.1:9222/clasp/grip/index.html) · [Full take](http://127.0.0.1:9222/clasp/voice.mp4)

1. Keep the existing 1672 × 941 camera, two pressure pads and arm solve. Use --check-press to export the final mesh at Opening, Reach and Push with the tag at the origin. Compare the 48 points on the three paintings. Measure clearances in mm against the raised hardware. The previous thumb drew back from 4.84 through 10.61 to 12.87. The new gaps at those same keys are 2.53, 2.11 and 2.47. The closest sampled point occurs between paintings at 112.
2. Fit the axes in the already opposed hand. The distal centre is [211, 789, 97] and the base is [219, 816, 101] in mm. Apply distal flexion before the proximal turn. Derive weights in the neutral chart. Computing them on the rolled tissue folded the web through itself. Recompute the turn from the same source on every seek. The index and middle pads are planted, so add volume at the thin dorsal sections above the joints. Blend to the unaltered web.
3. Sample the thumb vertices against the faces, edges and corners of the hardware. This sampled gap can miss a closer point between vertices. Independently test triangle crossings of the hand against the key, and of the moving hand against itself. Inspect mounts.json and sweep.json on all 160 frames. A clear final key pose alone does not establish a clear path.
4. Map the knuckle folds, nail edges, variation in pigmentation and tendons in the hand’s own Y,Z coordinates. Check the nail edge and overlap from the four auxiliary cameras. Reduce the second exposure of the painted key surface. Fade back to full practical light across the right rail. Keep the key shadow moving with the actual hand. To check glare, project the upward enamel faces at 8.8 mm into the image, subtract the visible hand and erode the mask one pixel at its edge. At Reach the fraction of sampled pixels with red above 247 of 255 decreased from 73.4 to 0.7 percent. This measures saturation only.
5. The new average error on the 48 landmarks is 18.03 px, previously 18.30. Opening still has the largest mean error. Check the remaining negative space under the index, the actual plate outline, and the palm heel against the reference. Do not use the improved gap as a surrogate for the whole pose.

Run the current opening commands with a newly baked pigment atlas. Keep /keyarm/ from cb8326f6. The source meshes are unchanged and the fitted atlas differs.

~~~sh
node scripts/play/motor-blocking.mjs "$out/pressed" "$costume" --check-press
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-press.py "$out/pressed/press-samples.json" --check
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/clasp"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/keyarm" "$out/clasp" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/clasp"
node scripts/play/motor-timing-review.mjs "$out/keyarm" "$out/clasp" --clasp
~~~

### Rook’s gaze

[Compare both takes and the painting](http://127.0.0.1:9222/lookout/timing.html) · [Watch with dialogue](http://127.0.0.1:9222/lookout/voice.mp4)

1. Check the camera before changing contact. Use --check-press and reshape the plate into triangles. Retain the faces whose three heights are 8.8 mm. Multiply each row of vertices by the sample’s project matrix, add base and divide by homogeneous depth. At the opening the enamel spans 37 px vertically against roughly 77 in the painting. Horizontal spans are close. The camera looks down at the key at about 15 degrees. The painted key also turns differently. A change to the grip alone cannot resolve this error.
2. Measure gaze in the skull frame from each globe centre. The nearer eye opens within about one degree of its partner’s target. The observer is over 60 degrees off the eye axis. Keep convergence and head angles. Shade Rook’s iris with a shallow refractive offset in the tangent plane, a darker outer ring, a separate reflection from the overhead light and a fade at the corners. Fit lash pigment to the neutral rim so it travels with the skin.
3. When looking down, share a small amount of the opening between the upper and lower rims. Fade it to zero at the corners and through a blink. Correct the depth along the globe before the face orientation check. Test both eyes with --audit-gaps at native resolution. These counts describe the mesh exposed between the lids before lighting or refraction.

| Frame | Earlier iris pixels, near and far | Revised |
| --- | --- | --- |
| 0 | 26, 30 | 26, 30 |
| 28 | 0, 0 | 0, 0 |
| 40 | 14, 11 | 28, 19 |
| 64 | 10, 8 | 22, 16 |
| 132 | 6, 8 | 20, 12 |
| 159 | 9, 6 | 23, 12 |

Use /clasp/ at 35ca1c39 and the same wardrobe. Repeat the grip comparison commands with /clasp/ as the previous take and /lookout/ as the new take. For the final crop use the following command.

~~~sh
node scripts/play/motor-timing-review.mjs "$out/clasp" "$out/lookout" --lookout
~~~

### Shoulder seam

[Rear inspection and front comparisons](http://127.0.0.1:9222/sewn/sleeve.html#rear) · [Trace the moving arm](http://127.0.0.1:9222/sewn/timing.html#frame=159)

1. Inspect the arm that moves the key from the reverse angle. The dark break below the plate is exposed lining. At Reach the original rear crop contained 38,799 pixels of that material. No corresponding painted rear angle exists. Compare the two renders at the same scale and use the front paintings separately.
2. Inspect a section just below Kade’s armpit in her neutral wardrobe. The chest extends out to 130 mm and the upper arm begins at 134 mm on her working side. Separate their motion over a narrow band centred at 132 mm. Preserve the original shoulder weights high on the arm. Relax distances within the underlayer before settling it under the back seams. Check the resulting surface for self-intersections.
3. Project one sewing mark through the upper arm and chest transforms. As the marks separate, draw the jacket over the sleeve. Preserve fullness over the triceps and anchor the rear weave to the arm pattern. Bind the back lining separately under the yoke and sleeve. This operates in model space on each pose independently so out-of-order renders give the same result.
4. From the main camera, trace the contour below the plate. Map the notch back to the flat pattern through a diagnostic render that encodes neutral coordinates as colour. Gather the pocket and main panel over one rounded cross section before the trim is bound and the elbow solved. Smoothing the final posed surface instead introduced self-intersections. To measure the remaining notch, subtract the width at 70% down the upper arm from the mean at 60% and 80%. It changed from 15.13 to 13.78 px at Reach and from 7.11 to 7.75 px at Push. Across the six painted cuts, mean absolute width error fell from 6.76 to 6.56 px. The plate angle and sleeve shape still differ visibly from the paintings.
5. Inspect the material IDs through the entire move. An intermediate fit looked sealed at frames 0, 110, 132, 141 and 159 but still flashed at 115, 125 and 147. Those three frames now run in the short check too. The full sweep sees no exposed lining in the rear crop. Each frame retains at least 92,000 jacket, 132,000 sleeve and 95,000 ceramic pixels. Check the raw crops as well. A material test alone cannot judge the volume of the arm.
6. Across the take, 870 checked lining faces had zero strict self-crossings. The largest change from neutral among 245 sampled upper arm edges fell from 101% to 22%. This measures local edge stretch or compression in the covered mesh. The skeleton’s upper arm and forearm lengths remain 282.77 and 246.70 mm. These bounds do not test every vertex, overlap at the sewn join or the fit of the guard to the painting.

Retain /lining/ from 984d2d2b including the supersampled reaching inspection. Use the same wardrobe and opening commands above. Generate the following files before starting the local server. The rear comparison crops the same rectangle as the material check. It needs both takes at matching inspection resolution.

~~~sh
node scripts/play/motor-blocking.mjs "$out/sewn" "$costume" --audit-armhole --sweep
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/sewn"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/lining" "$out/sewn" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/sewn"
node scripts/play/motor-timing-review.mjs "$out/lining" "$out/sewn" --armhole
~~~

### Shoulder to cuff

[Compare original pixels](http://127.0.0.1:9222/lining/sleeve.html) · [Watch the reach](http://127.0.0.1:9222/lining/timing.html#frame=132)

1. Trace Kade’s right arm on picture left with Show joints. Sample the two edges separately at each station along the projected upper arm. Much of the apparent bend at Push was on the chest side. Ease the pocket into the cap and change the underarm taper without moving the ceramic or skeleton.
2. Check the material pass at Opening. The triangle above the cuff belongs to the covered upper arm. Slice through the bent elbow in planes parallel to the forearm and upper arm. Inspect the main sleeve, turned edge, lining and exposed skin separately. The previous solver cleared cloth self-intersections but pushed cloth through the lining.
3. Move the front of the turned cuff down the forearm as the elbow closes. Let the return seam clear the back of the upper arm as it straightens. Limit these changes across the width of the fold and preserve bench contact. Use the same displacement for stitches, pocket and outer fabric.
4. Test the final meshes after all adjustments. Check strict sleeve intersections with the elbow lining in its neutral height band of 0.95 to 1.26 m separately from the cuff against skin. Additional checks cover the lower jacket, plate, main panel and mobile fold. These checks exclude the sewn armhole. A broader probe including the upper armhole found overlaps near the back seam. Inspect those separately before changing the seam or treating them as intentional.
5. Compare all three poses at the same pixel scale. The generator reads two lossless renders plus the painted guide per pose. Verify each 426 × 426 tile against its source crop. The frame number links open the motion comparison for pins. Old pins stay on their own takes.

| Largest adjacent width change | Opening | Reach | Push |
| --- | ---: | ---: | ---: |
| Earlier fold | 15.84 px | 19.57 px | 27.04 px |
| Refit | 17.09 px | 18.73 px | 18.19 px |

The six painted widths now differ by 6.76 px on average, previously 6.47 px. No reach markers changed in 160 frames. The sleeve still stretches locally and the simulated cuff slide depends on elbow angle. Judge the release at speed. The plate and forearm still differ from the guide.

Use the earlier /crease/ take from debed324 and the same wardrobe. Run the opening commands, then build the comparison.

~~~sh
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/lining"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/crease" "$out/lining" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/lining"
node scripts/play/motor-timing-review.mjs "$out/crease" "$out/lining" --lining
~~~

### Elbow fold

[Opening](http://127.0.0.1:9222/crease/timing.html#frame=0) · [Reach](http://127.0.0.1:9222/crease/timing.html#frame=132) · [Push](http://127.0.0.1:9222/crease/timing.html#frame=159)

1. Use Show joints on the arm moving the key. Compare the contour just above the rolled cuff and below the guard. In the previous take the main sleeve cut through itself in 488, 80 and 50 triangle pairs at Opening, Reach and Push.
2. Identify that panel by connected faces. In the posed elbow frame, raise the inside fold above the cuff and spread it laterally. Relax neighbouring cloth, constrain edge lengths, then project signed areas onto transported rest normals. Carry the pocket and piping by their nearest cloth samples. Every pose can be evaluated independently.
3. Check strict triangle crossings on the whole panel and orientation in the active patch after deformation. In 160 frames the minimum signed area ratio was 0.046 with zero strict self-crossings. Mean absolute width error over six painted sections dropped from 8.32 to 6.47 px. The largest adjacent width step at Push remains 27.04 px. The skeleton matches the prior take throughout.
4. Inspect the other layers independently. This solver still permits local stretch. In a sampled elbow band the largest edge ratio relative to Opening fell from 3.50 to 2.30, while the 99th percentile rose from 1.14 to 1.23. The lining at Opening and the shoulder taper at Push still need attention.

Keep /seamline/ from f8f01a29. Use the same cast and atlas for both renders. Run the opening commands, then build the comparison.

~~~sh
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/crease"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/seamline" "$out/crease" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/crease"
node scripts/play/motor-timing-review.mjs "$out/seamline" "$out/crease" --crease
~~~

### Upper sleeve

[Push](http://127.0.0.1:9222/seamline/timing.html#frame=159) · [Reach](http://127.0.0.1:9222/seamline/timing.html#frame=132) · [Four views](http://127.0.0.1:9222/seamline/reaching/index.html)

1. Use Kade’s anatomical right, moving the key on picture left. First watch at normal speed without markers. Then turn on Show joints. At Reach or Push, fade the painting over the revised take. Use the same film crop and lens throughout. Never paint over an intermediate pose. A mark belongs to the exact displayed frame and take.
2. Project the actual shoulder and elbow centres. Cut the posed sleeve triangles perpendicular to the projected humerus every tenth from 30 to 80 percent of its length. Keep the pocket and seams in the envelope. The existing six painted cuts pass below the narrowest part of the sleeve. Keep those cuts too, since a smoother outline can still be too wide.
3. Spread some of the pocket fullness up the outside panel and redistribute the inner fold near the armhole. Apply one displacement to all grip shapes. Keep it off skin, hardware and cuffs. A larger outside change intersected the plate in the opening. Extending the inside fold too far caught the jacket. The final curves clear the sampled frames. Check narrow shadows against front, overhead, side and rear views.

| Pose | Earlier widths in px | Current widths in px | Largest adjacent step in px |
| --- | --- | --- | --- |
| Opening | 95, 96, 120, 141, 148, 145 | 98, 108, 124, 137, 144, 141 | 23.7 to 15.8 |
| Reach | 97, 101, 134, 149, 133, 132 | 101, 121, 136, 141, 129, 132 | 33.1 to 19.6 |
| Push | 92, 112, 144, 146, 137, 130 | 104, 131, 142, 139, 134, 130 | 32.0 to 27.0 |

Mean absolute width error against the six painted sections went from 9.40 to 8.32 px. Every set of reach markers matches /lookout/. The upper arm and forearm stay 282.77 and 246.70 mm long. Measured elbow flexion from straight varies from 128.6 to 94.1 degrees. The maximum adjacent frame change is 1.04 degrees. Maximum guard drift is 6.92 mm rounded up. The thumb samples remain 1.90–2.53 mm above the clasp.

**Limits**. The strongest crease still reads at full extension. Check the main 7,424-vertex sleeve panel separately from the pocket and cuff. Across the take, the 1st and 99th percentile ratios of edge lengths to opening lengths were 0.874 and 1.109 for edges starting over 0.1 mm. One edge near [233,1171,2] mm was 1.42 mm in the opening and 4.96 mm at frame 158. Its neutral length was about 6.62 mm. The opening already compresses this fold. Use the undeformed chart and triangle orientation when fitting the next pass. Do not turn the opening into a rigid rest shape.

Keep /lookout/ from 089e6dea with the same wardrobe. Run the opening commands and then the comparison.

~~~sh
node scripts/play/motor-blocking.mjs "$out/ids" "$costume" --head-mattes
node scripts/play/motor-vowel-review.mjs "$out/seamline"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py "$out/lookout" "$out/seamline" "$out/ids" "$models" --arms --report --speech
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip" --review "$out/seamline"
node scripts/play/motor-timing-review.mjs "$out/lookout" "$out/seamline" --seamline
~~~

## Motion reference

Use [Handovers@RPL](https://github.com/KTH-RPL/handovers_dataset) by P. Khanna, M. Björkman and C. Smith, [RO-MAN 2023](https://doi.org/10.1109/RO-MAN57019.2023.10309537). See the [license](reference/motor-pool/HANDOVERS-LICENSE.txt). Download the small example to a temporary folder. The script verifies the archive and reads only five CSV files.

~~~sh
curl -fL https://raw.githubusercontent.com/KTH-RPL/handovers_dataset/main/one_saved_handover_New.zip -o "$out/handover.zip"
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip"
~~~

The 120 Hz example is a baton exchange. Use the giver's outbound motion from samples 231 through 444. Smooth each marker over nine samples and project displacement onto its own direction of travel. The head, hand, shoulder, forearm and chest reach half displacement after 68, 79, 96, 108 and 126 samples respectively. These observations come from a single trial. Use 32% of each measured departure from symmetric timing. The hand and clavicle controls have separate time curves pinned at the start, 2.20 s and end. Interpolate the chest around its later midpoint, solving the duration to preserve the lean at 2.20 s. The head follows the painted poses and the recording still controls speech. In sweep.json the projected key first crosses its midpoint at frame 116 and Kade's chest roll at 121. The raised shoulder follows a curved path through the reach, so its physical midpoint can differ from its control clock. This is one timing observation from a different action. No captured skeleton or footage ships with the game.

An additional source for tabletop actions is [Karbouj et al., HLM-MOCAP, version 1](https://data.mendeley.com/datasets/6nwppg5syn/1) (CC BY 4.0). Its description lists finger, wrist, elbow and shoulder tracking at 200 Hz, including precision placement and planar motion. The metadata lists ptp_final_mean.csv and individual trials. The file host returned an interactive challenge. No data from this source has been used. Compare multiple single reaches and reserve some trials for validation. Check tangential speed, onset order, elbow height and deceleration independently of the final contact constraint.

[KIT motion 3773](https://motion-database.humanoids.kit.edu/details/motions/3773/?listpage=1) shows standing exchanges across a table. The XML download led to a login page and the dataset flags hand recalibration. No samples from it were used. For more evidence compare several independent examples with the same support conditions, measuring head, forearm, shoulder, hand and trunk trajectories separately.

Other leads include [HLM-MOCAP](https://data.mendeley.com/datasets/6nwppg5syn/1), with tabletop reaches, and [Talking With Hands](https://github.com/facebookresearch/TalkingWithHands32M), for conversation. The first download was blocked and the second has a [noncommercial license](https://github.com/facebookresearch/TalkingWithHands32M/blob/master/LICENSE). Neither supplied motion for this take.

Another candidate for returning a hand to the bench is [Lastrico et al.](https://github.com/lindalastrico/objectsManipulationDataset). The [Kaggle archive](https://www.kaggle.com/datasets/alessandrocarf/effects-of-object-characteristics-on-manipulations) lists about 79 GB and CC BY-NC 4.0. Only metadata and the CSV loader were inspected. No data was downloaded into the project. Keep the playable content independently authored.

### Compare wrist speed across the entire reach

The same compare-motor-reaches.py command reports travel in six equal time intervals. Find the first 5% and 95% crossings by interpolation after a 9-sample moving average at 120 Hz, or 5 samples at 60 Hz. These span the same time. Integrate projected travel within each sixth as a percentage of the distance between the two crossings. Report quartiles per person to retain the variation across givers. Four sessions contained 225 trials. One hand track failed the movement checks. The 224 retained tracks yielded the following median percentages. Medians do not have to sum to 100.

| Giver | First | Second | Third | Fourth | Fifth | Last |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1, 56 reaches | 10.2 | 10.8 | 21.9 | 25.8 | 22.5 | 12.2 |
| 2, 56 reaches | 11.3 | 18.2 | 21.8 | 21.4 | 17.0 | 9.7 |
| 3, 66 reaches | 11.1 | 22.2 | 26.0 | 21.3 | 12.9 | 6.5 |
| 4, 46 reaches | 14.8 | 21.5 | 23.2 | 20.1 | 13.4 | 6.3 |
| Kade, fringe | 15.2 | 20.8 | 19.5 | 17.0 | 15.5 | 12.0 |

Kade’s first sixth exceeds every giver median and her third and fourth fall below every giver median. These free exchanges differ from a short supported slide. Keep the observations as timing guidance. A polynomial fitted only to those six values introduced a second acceleration near the end. Reject that fit. Check velocity and jerk as well as the travel bins and keep the hand, wrist and key on one clock. Preserve the 2.20 s painted reach, contact, bone lengths, elbow delay and wrist halfway constraint.

### Fit the wrist and unload the elbow

[Moving comparison with speed traces](http://127.0.0.1:9222/wrist/timing.html) · [Full shot](http://127.0.0.1:9222/wrist/voice.mp4). The left version is fringe at c74c3ef8. The right is wrist. All four rendered guide frames and all four measurement files are byte-identical. The speed traces use the difference in world coordinates of the same marker between adjacent frames, multiplied by 60. Watch the gold elbow trace near the end of the slide, especially frames 132–150.

1. Repeat the four archive comparison below. For the fit, take the median of the four rounded median profiles and normalize the six components to 100. Give each giver equal weight. Only the timing along the slide transfers. Kade's hand travels 159.3 mm along its own path and remains supported. Use the following additional commands.

~~~sh
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/compare-motor-reaches.py "$out" "$out/wrist/sweep.json" --fit
node scripts/play/motor-timing-review.mjs "$out/fringe" "$out/wrist" --glide
~~~

2. Fit degree-ten Bézier travel. Fix the first and last three controls at their endpoints. Solve for the interior five, holding the 2.20 s painted reach and half travel at 115.2 frames. Check the screen projection independently. A previous trial at 115.9 put the projected key one frame late. Limit third differences, regularize against the original ease and require one velocity peak on a dense sampling of the fitted curve. Keep the projected key, wrist and elbow tests. The new measured wrist profile is 14.2, 20.6, 20.9, 17.7, 14.9 and 11.6 percent. This still runs ahead of the median target early and lags it in the middle.
3. Check the shoulder and elbow separately. An earlier paired ease stopped on the reach and compressed the entire return into 27 frames. Try exponents 3.6, 4.2, 4.8, 5.4 and 6 independently on the clavicle and swivel. Use the same normalized time u as the hand and the exact reach fraction k. The lift is (u/k)^p times ((1−u)/(1−k))³. The pilot uses 4.2 on both. This lets the shoulder begin settling before the guide. Check the elbow delay, upper arm displacement, speed and third differences as well as guard clearance.
4. Check all 160 frames with the real mesh. The wrist and elbow cross half travel on frames 116 and 120. The projected key reaches halfway at 116. Peak changes in position are 2.52 mm at the wrist, 11.09 mm at the elbow, 6.45 mm at the shoulder, zero at the head. Frame-to-next-frame peak speed moved from 105 to 109 at the wrist and 145 to 112 at the elbow. Peak third difference in mm per frame cubed went from .0871 to .0523 at the elbow, .0560 to .0304 at the shoulder and .0201 to .0205 at the wrist. The wrist’s whole-path third difference norm fell from .1012 to .0895. These numbers describe one shot, with real-time playback and human approval outstanding.

### Check forearm timing against repeated handovers

[Quarter-speed comparison](http://127.0.0.1:9222/reach-lag/timing.html) · [Earlier take at 4421d6ba](http://127.0.0.1:9222/guards/index.html). Keep the earlier shot available. Both sides come from the rendered 60 Hz films. Encoding the crops together at 15 frames per second keeps frames 68–149 aligned. Step around frames 110–120 and check for a natural change in bend. The two versions have byte-identical opening, attention, reach and push PNGs.

Use normal-weight giver recordings from [Handovers@RPL](https://github.com/KTH-RPL/handovers_dataset/tree/b3fbd4096cf53bf574b39d3ad8e7ee011a70f77f/dataset_pairwise) by Khanna, Björkman and Smith. The four archives total about 220 MB. The script verifies the pinned archives, reads only marker columns from the CSVs and never extracts files. Keep the downloaded recordings outside the tree.

~~~sh
base=https://raw.githubusercontent.com/KTH-RPL/handovers_dataset/b3fbd4096cf53bf574b39d3ad8e7ee011a70f77f/dataset_pairwise
for pair in 1 2 3 4
do
  suffix=
  if [ "$pair" = 1 ]; then suffix=_new; fi
  curl -fL "$base/Pair$pair/Setting1/Set1/handovers_P${pair}_S1${suffix}.zip" -o "$out/P$pair.zip"
done
uv run --no-project --with numpy==2.5.5 python scripts/play/compare-motor-reaches.py "$out" "$out/reach-lag/sweep.json"
~~~

For the elbow timing comparison use the code and wardrobe at ee52a8d3. Generate the earlier turn.mp4 from 4421d6ba in another checkout with the same wardrobe, store it under "$out/guards" and run the following command in the current checkout.

~~~sh
node scripts/play/motor-timing-review.mjs "$out/guards" "$out/reach-lag"
~~~

The repeated-trial diagnostic uses the same outbound sample window 175–425 for all markers. Smooth over nine samples and estimate endpoints from the first and last 18 smoothed samples. Project each segment origin onto its own displacement. Skip markers with nonfinite values, less than 12 mm travel (150 mm for the hand) or more than 22% reversal. In each trial subtract the first frame at half hand displacement from the first frame at half forearm displacement. Normalize by the interval between 5% and 95% hand travel. Report medians per giver so that longer sessions do not set the timing for everyone.

| Pair | Usable forearm comparisons | Median delay | Median normalized delay |
| --- | ---: | ---: | ---: |
| 1 | 57 | 200 ms | 14.9% |
| 2 | 56 | 300 ms | 21.8% |
| 3 | 66 | 183 ms | 16.7% |
| 4 | 46 | 46 ms | 3.5% |

The forearm origin followed the hand origin in each giver's median. The upper arm and chest could lead or follow. These are 225 repeated actions by four givers passing a baton, with no independent holdout. Kade's wrist travels only 163 mm along a supported surface. Keep the wrist locked to the contact solve and use a small correction to the bend plane. Measure her actual wrist, elbow, shoulder, torso and head in room coordinates starting at frame 60. The delay increased from one frame to three (50 ms, 5.7% of hand travel time). The 0.06 radian peak swivel changes the elbow path by at most 12.93 mm. The correction and its first two derivatives vanish at 1.29 and 2.20 seconds. The shoulder mount solve stays on the preceding timing for comparison. Recheck the moved triangles afterwards.

The full sweep now compares the rigid guard triangles with both upper sleeves, equipment and jacket at all 160 frames, including the intermediate motion. The moving broad phase uses 12.5 mm spatial cells and exact triangle bounds before testing both sets of edges. No strict crossing was detected. Coplanar contacts, the backing, straps against skin and crossings between consecutive samples still need separate review. This is a check on one shot. Get visual feedback before transferring it to another actor or GPU rendering.

## Two-finger contact

1. In the original hand the thumb and index overlap. Disentangle them by measuring distances along mesh edges from each tip. Reposition the thumb relative to the palm, preserve local edge lengths and smooth only the saddle at the root. Applying the same smoothing across both joints left the thumb hanging by a thin strip. Check its thickness at several cross sections. Regenerate the pigment after changing the mesh. Use the connected fingertip groups to fit the nail surface colours and mask the underside of the hand.
2. In the posed hand identify all five distal groups below the webs. Solve a small rotation about the middle knuckle with the actual wrist pitch and roll. The index is the fixed material point. The middle pad can pivot on the enamel as the hand turns. Measure both material points over the plate and check the actual triangles beneath them. A height test alone accepts a finger suspended over the cutout. Test all raised fittings separately for intersections.
3. Refit the shoulders with the new hand. Compare both starting configurations for the working arm, keeping the same surface and joint constraints. Review all four keys again. With --sweep, grasp records the two points in millimetres relative to the moving tag, with Y measured above the enamel. Across 160 samples both were supported about 0.15 mm above the enamel. The middle point moved 4.91 mm across the plate, at most 0.12 mm per frame. Minimum moving cuff clearance was 0.8 mm. The four frame arm mean was 28.9 px. The reaching shoulder remained about 39 px from the marked joint at frame 132.
4. Use --inspect-grip after the main capture to add front, overhead, thumb-side and table-height views of frame 132 to the same output directory. This requires both tailored actors. Look at the thumb bend, fingertip pressure, nail placement, contact shadows and the alignment of skin and sleeve. A clear intersection test cannot establish realism. The next release and receipt poses will require new contact constraints.

## Faces through the turn

For each actor solve all four keys together with the same camera, body poses and hands. Use --measure --heads to obtain skull pivots from the runtime. The first three numbers per pose in portraits.json are head angles in radians. The last three move the skull in room axes in metres. Distribute that translation along the neck to keep the collar fixed. Constrain gaze to the partner or plate. Drive the lids over the curved eyes, keep the brows separate, then measure the rendered opening between the deformed lid margins. The reference marks point at visible eyes, so a hidden globe centre can give a misleading score in profile.

In the [earlier three-key study](http://127.0.0.1:9222/portrait/index.html) the 24 marks include both lid midpoints, the nose and a skull-fixed upper lip pin on each actor at each key. On the 1672 × 941 canvas the mean distance fell from 14.43 px in [the prior fit](http://127.0.0.1:9222/handover/index.html) to 6.50 px. The worst fell from 23.26 to 15. Using the old globe centres with the same nose and lip pins, mean error rose from 11.21 to 12.08 px. The solver estimates where the eye opens, while the check measures actual posed lid vertices. Both use the same three paintings. Neither measures performance on new frames, a moving jaw or the whole image. Check the movement separately. For each mark, subtract its start position from its end position in the guide and in the 3D shot. Measure the distance between these two displacement vectors. Averaged across the eight facial marks, the opening to glance error fell from 11.23 to 4.63 px and the glance to push error fell from 6.93 to 4.57 px. These endpoint checks do not establish the timing between the keys. The arm measurements did not change in this pass.

## Open-mouth checks for every speaking actor

Use front and three-quarter views at rest and at half and full jaw opening, then check the actual recorded line at conversational distance. In this pilot the two dental arches, tongue, gums, lining and throat are real geometry. The donor is the existing CC0 MakeHuman dental and tongue data in src/crew-mouth-anatomy.js. The upper teeth stay on the skull. The lower arch travels with the jaw. The tongue moves more at the tip than at the root. Kade's rehearsal uses the recorded line's articulation track for tongue lift and extension. The other three mouths still need individual dialogue checks. Preserve the lip topology during decimation. The former coarse crew export fused the lips into a sheet. Check for holes or lit scenery through the corners, teeth showing through skin, and the lower lip meeting the teeth in speech. Review other character renderers in turn. The four motor-pool exports do not certify the other cast or the earlier booth and apron rigs.

In the tailored sweep inspect speech.gap in millimetres. Project the central lip edges onto the moving head's up axis. Negative means overlap along that axis. On Kade's 18 samples with press at least 0.69, the original lip compression gave up to 1.69 mm of overlap. Allowing the jaw clearance behind the lips reduced this to under 0.08 mm. At frame 64 the gap is about 4.53 mm between the two P closures. This tests central separation against the recorded cues. Inspect the corners, tongue, teeth and audible timing separately.

## Open work before adoption

* Refine the curved knuckles and check the cuff, band, forearm, case and rag in plan and profile. Match Kade's fingertip pads, shoulder guards, chest and elbow support. Verify wrist limits and cloth clearance on both costumes.
* The largest remaining arm errors include Kade's near shoulder and her far elbow. Inspect the ladder separately. The backdrop, material response, skin, eye shape, rolled sleeves, lighting, weathering, warmth and atmospheric depth still diverge from the guide. Inspect the lamp supports, reflections and worktop wear at their revised positions.
* Use the same starting frame for release, receipt, withdrawal, folded arms and return to eye contact. Enforce fixed bone lengths, planted feet and changing finger contacts between those poses. Confirm motion on the actual browser device and with the recording before accepting the sequence. The legacy six-second shot remains separate. Collect Jeremy's sign-off on the pilot before repeating it elsewhere.
