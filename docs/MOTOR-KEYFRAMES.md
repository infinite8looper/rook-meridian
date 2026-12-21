# Hearth · fitting the handover to keyframes

[Dialogue excerpt](http://127.0.0.1:9222/listening/voice.mp4) · [Silent](http://127.0.0.1:9222/listening/turn.mp4) · [Opening](http://127.0.0.1:9222/listening/index.html) · [Look down](http://127.0.0.1:9222/listening/attention/index.html) · [Mid-reach](http://127.0.0.1:9222/listening/reach/index.html) · [Push](http://127.0.0.1:9222/listening/slide/index.html) · [Grip close-ups](http://127.0.0.1:9222/listening/grip/index.html) · [Rook’s hands](http://127.0.0.1:9222/listening/rook/index.html) · [Mouth studies](http://127.0.0.1:9222/listening/jaws/index.html) · [Source studies and export](MOTOR-CAST.md)

This is an unapproved development study. Jeremy redirected the process after the earlier animated handover looked unnatural. In each scene, finish and inventory the models first. Generate a starting image from the model references. Fit the entire set, cast and camera to that image. Generate subsequent poses from the **same opening image**, fit their changes in three dimensions, then interpolate. Review the resulting animation before expanding this process to another room.

## Reproduce the study

From the expansion checkout with Node 22, FFmpeg and FFprobe available, use a fresh output directory. The fit is checked in. Python is needed only to recalculate it.

~~~sh
out=$(mktemp -d)
node scripts/play/motor-blocking.mjs "$out/standard" --voice --sweep
~~~

For the two turned cuffs, use a separate output directory for the alternate geometry and matching pigment atlas. This variant needs Jeremy's local source studies. The longer sleeves remain the gameplay exports. Keep this directory separate from the standard exports. Providing both actors here selects the tailored pose controls.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
costume=$(mktemp -d)
ROOK_LISTENING_FIST=1 ROOK_TURNED_CUFF=1 uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 node scripts/play/bake-motor-cast.mjs "$reviews" "$costume" rook
KADE_TURNED_CUFF=1 uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 node scripts/play/bake-motor-cast.mjs "$reviews" "$costume" kade
MOTOR_CAST_DIR="$costume" node scripts/play/bake-motor-pigment.mjs "$reviews" "$costume" rook kade
node scripts/play/motor-blocking.mjs "$out/listening" "$costume" --voice --sweep --supersample --workers=6
node scripts/play/motor-blocking.mjs "$out/listening" "$costume" --supersample --inspect-grip
node scripts/play/motor-blocking.mjs "$out/listening" "$costume" --supersample --inspect-rook
node scripts/play/motor-mouth-review.mjs "$out/listening/jaws"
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
4. Each shoulders.json row begins with clavicle yaw and elevation, then elbow swivel in radians. Braced hands add X and Z offsets in metres and pitch, roll and yaw changes in radians. The pushing hand adds just a yaw offset. Pin a point on the index pad in the key’s frame and pivot the hand around that point. Use the same smooth time curve for the moving shoulder, hand and plate. Sample intervening times inside the solver so the cuff clears the counter during the reach.
5. Regenerate fit.json, then grip.json, then shoulders.json and portraits.json in that order. Each command reads the preceding **checked-in** file. If a result changes, inspect it and update the corresponding input before continuing. Verify both costumes. The optional full render tests need the study assets.

~~~sh
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-blocking.py > "$out/fit.json"
diff -u docs/reference/motor-pool/fit.json "$out/fit.json"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-blocking.py "$costume/rook-17.bin" > "$out/grip.json"
diff -u docs/reference/motor-pool/grip.json "$out/grip.json"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-sleeves.py "$costume" > "$out/shoulders.json"
diff -u docs/reference/motor-pool/shoulders.json "$out/shoulders.json"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-blocking.py --portraits > "$out/portraits.json"
diff -u docs/reference/motor-pool/portraits.json "$out/portraits.json"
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

### Motion reference

Use [Handovers@RPL](https://github.com/KTH-RPL/handovers_dataset) by P. Khanna, M. Björkman and C. Smith, [RO-MAN 2023](https://doi.org/10.1109/RO-MAN57019.2023.10309537). See the [license](reference/motor-pool/HANDOVERS-LICENSE.txt). Download the small example to a temporary folder. The script verifies the archive and reads only five CSV files.

~~~sh
curl -fL https://raw.githubusercontent.com/KTH-RPL/handovers_dataset/main/one_saved_handover_New.zip -o "$out/handover.zip"
uv run --no-project --with numpy==2.5.5 python scripts/play/measure-handover.py "$out/handover.zip"
~~~

The 120 Hz example is a baton exchange. Use the giver's outbound motion from samples 231 through 444. Smooth each marker over nine samples and project displacement onto its own direction of travel. The head, hand, shoulder, forearm and chest reach half displacement after 68, 79, 96, 108 and 126 samples respectively. These observations come from a single trial. The game uses a deliberately smaller shift toward the observed hand midpoint of 79/213, retaining 32% of the difference from symmetric timing. The change vanishes at the three plate guides and leaves speech on the original audio clock. The exact slide trajectory remains constrained by the enamel and the artwork. No captured skeleton or footage ships with the game. Independent shoulder and torso timing still needs further fitting.

Other leads include [HLM-MOCAP](https://data.mendeley.com/datasets/6nwppg5syn/1), with tabletop reaches, and [Talking With Hands](https://github.com/facebookresearch/TalkingWithHands32M), for conversation. The first download was blocked and the second has a [noncommercial license](https://github.com/facebookresearch/TalkingWithHands32M/blob/master/LICENSE). Neither supplied motion for this take.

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
