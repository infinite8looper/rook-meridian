# Hearth · fitting the handover to keyframes

[Dialogue excerpt](http://127.0.0.1:9222/motion/voice.mp4) · [Silent](http://127.0.0.1:9222/motion/turn.mp4) · [Opening](http://127.0.0.1:9222/motion/index.html) · [Look down](http://127.0.0.1:9222/motion/attention/index.html) · [Push](http://127.0.0.1:9222/motion/slide/index.html) · [Mouth studies](http://127.0.0.1:9222/jaws/index.html) · [Source studies and export](MOTOR-CAST.md)

This is an unapproved development study. Jeremy redirected the process after the earlier animated handover looked unnatural. In each scene, finish and inventory the models first. Generate a starting image from the model references. Fit the entire set, cast and camera to that image. Generate subsequent poses from the **same opening image**, fit their changes in three dimensions, then interpolate. Review the resulting animation before expanding this process to another room.

## Reproduce the study

From the expansion checkout with Node 22, FFmpeg and FFprobe available, use a fresh output directory. The fit is checked in. Python is needed only to recalculate it.

~~~sh
out=$(mktemp -d)
node scripts/play/motor-blocking.mjs "$out/standard" --voice --sweep
node scripts/play/motor-mouth-review.mjs "$out/jaws"
~~~

For the rolled sleeve, use a separate output directory for the alternate geometry and matching pigment atlas. This variant needs Jeremy's local source studies. The longer sleeve remains the gameplay export.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
costume=$(mktemp -d)
ROOK_LISTENING_FIST=1 ROOK_TURNED_CUFF=1 uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 node scripts/play/bake-motor-cast.mjs "$reviews" "$costume" rook
MOTOR_CAST_DIR="$costume" node scripts/play/bake-motor-pigment.mjs "$reviews" "$costume" rook
node scripts/play/motor-blocking.mjs "$out/motion" "$costume" --voice --sweep
server="$PWD/scripts/previews/static-server.mjs"
(cd "$out" && node "$server" 9222)
~~~

The 160 frames cover 0 through 2.65 s at 60 Hz, ending during Kade's line. The --movie switch makes a silent movie. The --voice switch also muxes the matching recording from VoiceBank into a second file. Neither starts playback. Both use the audio timing for articulation. The software renderer samples the full 1672 × 941 field, then the encoder adds one row for 4:2:0 video. Every image on the 3D side is generated anew. Keep the reference art outside the runtime and do not use the movie as an input to the next capture.

## Establish the first frame

1. Inventory Rook 17, Kade 19, the triangular ignition plate with leather loop, the two lamp cages, tool case, rag and bearing, torch tray, mug, worktop, Waylark with landing gear, boarding ladder, cart, gantry, chain block and bay. Compare the model versions and wardrobe before fitting. The painted frame also contains distant workers, equipment and an exterior skyline that still need attention.
2. Use imagegen with the original Hearth handover artwork as the composition and material reference, and each approved character's face and body sheets as the identity inputs. Specify the precise contact state. Rook listens, Kade touches the plate and neither has moved it. Keep all four hands in physically possible positions. Save the generated frame at its original size in docs/reference/motor-pool under a new name.
3. Mark features in the native pixel grid. The entries in targets.json are x, y and a fitting weight expressed as a pixel tolerance. Small values give more influence to measured features. Hidden shoulders, elbows, the far eye and wrist centres are estimates. Record these separately from the final projected positions. Hair uses the highest vertex, which can switch locks as the head turns.
4. Read the actual skeletons, including both fitted eye centres, from the runtime exports. Solve with a single perspective lens. The model axes are metres and radians. Local frame coordinates are relative to [93, 0, 3] m before the bench assembly moves 5.82 m down the bay. Share this offset with the contact map, lamps and floor shadows. Constrain arm lengths, hip clearance, gaze, torso angles, wrist height and elbow support. A solved elbow guides the bend plane. The in-game solver reconstructs the hinge and forearm from the original lengths.
5. Fit props as rigid groups at their seat points. The case mark is on its visible lid strap. The hook mark is near the bottom of the hanging block. Move the trolley on its rails and preserve the ladder attachment to the hull. Check the actual projected vertices after dressing the set. Treat numerical fit and visual review separately.

## Subsequent poses

Use the opening image as the edit target and the face sheets as identity references. In the second image the pilots lower their eyes to the key on the vowel in “paper”. The hands, equipment and camera remain fixed. The solver fits both the absolute screen coordinates and their changes to a rotation about each neck. The pupils lead the head, Kade leads Rook and the head angles ease in and out. The timing between stills is authored. No optical flow, photographed background, generated character card or image morph is used.

The third image uses the same opening, the downward glance and the two character sheets. Kade slides the tag and Rook waits. The target is measured in slide.json. The guide is 1671 × 941, displayed on the common 1672 × 941 canvas. Trace the centre of the plate separately from the contact patch. Locate the patch on the enamel relative to the actual pad on the pressed hand. Intersect the camera ray through the target with the bench plane. A single transform carries the plate, clasp and loop. Solve for Kade's pelvis, chest, head, arm hinges and grip rotation while preserving her left wrist and both feet. Guide her elbow over the worktop during the push. Interpolate the pose controls and re-solve the limbs on every frame.

In profiles.json the hair measurements are the left, top, right, minimum x+y and maximum x−y supports. The hand uses right, top, bottom, maximum x−y and maximum x+y. The oblique distances are unnormalized. These are hand-measured guides. Reproject the convex hull of the locks and the fitted palm instead of tracking a particular lock of hair or fingertip. The ear centres are estimates. The pose report also measures the deformed outlines independently of the fit. The chin pin uses the skull landmark, so inspect the moving chin separately during speech. The rolled variant solves a curled hand against the knuckles and the pinky edge using the baked finger patch. Keep the new curl exclusive to this study until the transition to receipt and self-contact checks pass.

~~~sh
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-blocking.py > "$out/fit.json"
diff -u docs/reference/motor-pool/fit.json "$out/fit.json"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 python scripts/play/fit-motor-blocking.py "$costume/rook-17.bin" > "$out/grip.json"
diff -u docs/reference/motor-pool/grip.json "$out/grip.json"
ROOK_FIT_ART=1 node --test tests/motor-blocking.test.mjs tests/motor-cast.test.mjs
~~~

Inspect the new solve before replacing fit.json. The renderer writes marks.json in all three comparison folders. Compare the target pixels to the actual posed joints and separately read the minimum sleeve and hand heights above the top in millimetres. The hand on the raised plate must clear the metal table. Check contact with the enamel independently. A projection can fit while a sleeve cuts the other arm or a finger floats. With --sweep, inspect sweep.json for each of the 160 samples. The heights are in millimetres. Check the minimum gap to the table for all sleeves and palms, the lowest fingertip relative to the enamel, the clearance from Rook along the slide axis, and the triangle intersections with the raised parts of the key. This does not establish that the fingers never cross one another or that a sleeve clears the other arm.

## Open-mouth checks for every speaking actor

Use front and three-quarter views at rest and at half and full jaw opening, then check the actual recorded line at conversational distance. In this pilot the two dental arches, tongue, gums, lining and throat are real geometry. The donor is the existing CC0 MakeHuman dental and tongue data in src/crew-mouth-anatomy.js. The upper teeth stay on the skull. The lower arch travels with the jaw. The tongue moves more at the tip than at the root. Independent phonetic tongue motion remains open. Preserve the lip topology during decimation. The former coarse crew export fused the lips into a sheet. Check for holes or lit scenery through the corners, teeth showing through skin, and the lower lip meeting the teeth in speech. Review other character renderers in turn. The four motor-pool exports do not certify the other cast or the earlier booth and apron rigs.

## Open work before adoption

* Refine the curved knuckles and check the cuff, band, forearm, case and rag in plan and profile. Match Kade's fingertip pads, shoulder guards, chest and elbow support. Verify wrist limits and cloth clearance on both costumes.
* The largest placement differences include Rook's right elbow and the ladder. The backdrop, material response, skin, eye shape, rolled sleeves, lighting, weathering, warmth and atmospheric depth still diverge from the guide. Inspect the lamp supports, reflections and worktop wear at their revised positions.
* Use the same starting frame for release, receipt, withdrawal, folded arms and return to eye contact. Enforce fixed bone lengths, planted feet and changing finger contacts between those poses. Confirm motion on the actual browser device and with the recording before accepting the sequence. The legacy six-second shot remains separate. Collect Jeremy's sign-off on the pilot before repeating it elsewhere.
