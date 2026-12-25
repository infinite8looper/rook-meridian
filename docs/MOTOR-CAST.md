# Dressed cast in the Hearth motor pool

For new scene work start with the [reference keyframe process](MOTOR-KEYFRAMES.md). The earlier six-second performance below is a separate baseline.

[Review the actual handover](http://127.0.0.1:9220/#bench) · [Camera guide](WAYLARK-FIT.md) · [Bench](HEARTH-BENCH-FIT.md) · [Runtime](../src/motor-cast.js)

Reload an open desk after a revision. **Portraits** uses the in-game **Close-up** camera. **Fitter** has a separate inspection angle. See the [motion research and placement checks](HUMAN-ANIMATION-RESEARCH.md) for pose review. **Offer**, **Pass**, **Receipt**, **Grip** and **Release** follow the normal bench and tag cameras. **Clerk** uses the story branch where Kade is absent. A review uses the game scripts, pose solver, actor files and software renderer. The artwork at left is the goal for the room. The figures and props at right are geometry submitted by the game.

| Person | Neutral revision | Runtime triangles |
|---|---:|---:|
| Rook | 17 | 364,348 |
| Kade | 19 | 442,479 |
| Clerk | 08 | 45,878 |
| Fitter | 08 | 57,241 |

## Making another revision

1. Use the expansion checkout with the offline fitting scripts, Node 22, FFmpeg, cwebp, uv and the matching local review directories. Keep original study hashes and each character’s individual measurements. The exporters use the final landmarks in the viewer because earlier joint sidecars can describe a different pose. Preserve the native axes, including positive X on the character’s right.
2. Sample the character’s own surface colours at the neutral vertices. For Rook, refine the face and hands on the existing surface before sampling. Keep the cuff boundary, skin, hair, nails, fasteners, liners and outer garments separate. Omit duplicate inner faces where the renderer draws both sides. Cluster vertices by layer and scale in millimetres. Check the inseams and sleeve backs before posing. Each WebGL 1 draw uses local 16-bit indices. The triangle count in the table includes all batches.
3. Build into a temporary directory first. Use the following to reproduce these files from the expansion branch on the review Mac.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
out="$(mktemp -d)"
uv run --no-project --with scipy==1.18.1 --with numpy==2.5.5 node scripts/play/bake-motor-cast.mjs "$reviews" "$out" rook kade clerk fitter
for file in "$out"/*.bin; do cmp "$file" "assets/cast/$(basename "$file")"; done
MOTOR_CAST_DIR="$out" node scripts/play/bake-motor-pigment.mjs "$reviews" "$out"
for file in "$out"/*.webp; do cmp "$file" "assets/art/$(basename "$file")"; done
~~~

The receiving deck’s medic, guard and port-watch files come from the same command with those three role names. scripts/play/deck-motor-export.mjs samples their 08 standings. They have no oral cavity because they never speak in the scene. The porter in the hall at Hearth is packed the same way, with the role name porter.

4. For a new study update the revision, file name and expected hash together. Run the checks below. Rebuild a new desk and keep existing pin logs on their original archives.

~~~sh
node --test tests/motor-cast.test.mjs
ROOK_FIT_ART=1 node --test tests/airframe-review.test.mjs
npm run build:verify
node scripts/play/airframe-review.mjs "$reviews"
~~~

The game requests the four files on entering Hearth recruitment. A restored motor pool also requests them. A failed request falls back to the previous actor for that role. Both renderers share the joint transforms and material atlas. On WebGL with at least 512 vertex uniform vectors and a successful shader link, the two pilots keep static vertex and index buffers. The game uploads their joint rows and four controls per pilot, then samples the hands and a sparse set of sleeve points on the CPU for contact shadows. The other actors and the fallback path retain CPU deformation. Software recomputes normals from posed triangles while the vertex shader rotates blended bind normals. Software expands the corners and interpolates each vertex colour with perspective correction, including at the near clipping plane. Directional lighting, small curls and cloth grain can differ from the neutral study. Other game rooms retain their existing actors.

## Lighter figures

Every person also has a shorter triangle list over the same points, in assets/cast/light. Canvas and software WebGL always draw it. A graphics card draws it only for people who stay small, which is settled at each cut and kept for the whole shot. After a new study, or for a new character, make the list again:

~~~sh
npm install --no-package-lock
node scripts/lighten-cast.mjs rook
node --test tests/cast-light.test.mjs
~~~

With no name the script does everyone. It needs the meshoptimizer version pinned in package.json, which the game never loads. A list cut for another study is refused, and that person stays full. The table of triangles goes to the terminal. Compare a close shot of each side of the head, because fine strands over bare skin go first. The own table in the script gives one person a different share.

## Preserving detail in motion

The game uses the same neutral Rook 17 and Kade 19. The versions above identify the studies. Check the archive key on the comparison desk to identify a particular runtime render.

* Keep a separate vertex map for each plate, lining, fastening and webbing component while reducing the neutral mesh. The earlier single-batch export lost small garment details. The new export splits both pilots across several 16-bit index ranges. Inspect the shoulders, neckline and back of each sleeve at full resolution after every change. Mark the layers with temporary contrasting colours if an unexpected strip appears, then trace the frontmost triangle back to its original layer and joint weights.
* Use the rest coordinates from `mapPigment` for the offline bake and both renderers. Rebuild the texture after changing either the mesh or these coordinates. For every covered texel, sample the approved material at the interpolated 3D position. Compare this with interpolated samples from the triangle corners to isolate details that were lost. The 2048 × 2048 WebP maps store that correction with neutral grey at 128. Hair, face, hands, jacket and sleeves have separate regions. The rear seam fades to the original vertex colours. Hardware keeps its own base colour. An unavailable map leaves the original colours visible.
* Inspect the neutral collar and the turned head separately. Rook’s neck and face share normals along their common skin edge. His upper shoulders remain in the collar while he turns. Kade’s plate, lining, strap fittings on the shell and engraved markings turn together. The chest harness follows her torso. The sleeve lining follows her arm through the underarm instead of poking out during the reach.
* Check both ends of the animation at several distances. WebGL and software choose lower resolution versions of the same maps at distance. The comparison desk builds those texture levels from the shipped assets. The clerk and fitter still use their individual vertex colours alone.

## Comparing an animated actor with the neutral study

Hold the pose, lighting, lens and eye position fixed. Render the source and the export through the same camera before changing the light. Inspect the collar seam, eyelids, roots, ear, zipper teeth, shoulder shell and harness at full resolution. Look for small surfaces that stick together when clustered or disappear across a material boundary. Then compare the wide view at the intended screen size. A matching outline can hide an almost complete loss of a zipper or a lock of hair.

For Rook and Kade the exporter keeps the source topology of the jackets, shirts, sleeves, equipment, eyes and shoulder pieces. It also retains selected whole locks and fine strands. Simplify the other locks as a continuous lower layer, keeping the scalp covered between them. The face, hands and lower body still use reduced meshes. Preserve the individual triangles of an attachment separately from the fabric underneath. Check the eyes in motion against both the tag and the partner.

Order the triangles by material. Each batch stores its first vertex and index count. The browser uploads the local indices once and moves every attribute pointer by the same byte offset for each draw. The software renderer and inspection tools use the corresponding global indices. Test both paths and recheck performance when adding detail. The two pilot meshes now occupy about 8.50 MB before HTTP compression.

## Fitting a hand to a prop

1. Keep the approved neutral mesh fixed. Read the four measured positions per digit in millimetres, convert to metres, and fit each vertex to the nearby phalanges. Blend at the webbing. The two people need different rotations and different palm axes. Leave the rigid fallback rig on its own wrist angles.
2. Animate the shoulder toward the far end of the slide. During contact, rotate Kade’s forearm about the measured middle finger pad as the tag crosses the bench. Check the other elbow, the wrist on the worktop and the cuff beside the cup. Find the lowest point on the curved pads after rotating the hand, then solve the wrist and elbow. Check the solved pose in world space because an arm at maximum reach can stop short. The enamel is 8.8 mm above the tag origin. The nominal pad clearance is 0.8 mm.
3. Check the printed face, hole, ring and strap separately. At 1.58 s and 2.55 s check Kade’s middle finger. At 3.55 s check Rook’s index finger. Scrub through the intervening lift and turn in **Hands**. Check with Kade absent and with the old fallback hands too.
4. Project the posed hands onto the common work surface at 5 mm spacing. Give contact a narrow dark edge and project two broader shadows away from the actual bench lamps. Use that same map on the rotated tag. Check that the shadow leaves the starting position and that an unrelated object drawn next stays unshaded.

### Supporting weight

Both pilots now plant the left hand. Kade slides the key with her right fingers and Rook indicates the stamp with his right index. The fingers in the neutral studies nearly touch. During simplification split the connected skin at the thumb web and then below the knuckles. Within each small cell, collapse only vertices connected by skin edges. Otherwise opening the hand pulls triangles between neighbouring fingers.

Fit the supporting wrist in the bench frame, spread each finger from its root and solve the three bends from its measured lengths and intended pad heights. The offline Python step uses an as-rigid-as-possible surface fit, unfolds the thumb web and tapers the correction to zero at the wrist. The exporter calls `python3` or the executable in `ROOK_PYTHON`. The browser reads a compact list of vertex corrections after the index data. Apply those corrections after the texture coordinates are assigned. A different action or support height needs a new fit. For Kade, reduce the baked shadow contrast on the small repeated skin sample in the export atlas before sampling both vertices and texture detail.

Inspect all five pads, thumb thickness and the wrist join from each side. Test the actual posed triangles for strict self-intersections. Measure the low point within 12 mm of each neutral fingertip after transforming its skin to the worktop. The 8 mm limit allows for relaxed fingertips. It does not establish weight or pressure on each digit.

### Pointing at the stamp

1. Check handedness against the painting before solving the arm. In the old two-shot Rook reached with his left hand. His right hand in the reference has one extended index finger, three curled fingers and the thumb clear of the knuckles.
2. Trace both sets of knuckles on the neutral mesh. Separate the connected finger regions on each hand before reducing the triangle count. Use the actor’s measured segment lengths to turn each link into its opening and indicating pose in the bench frame. Fit each surface independently, including the thumb web. Keep the original neutral study and its pigment coordinates. Bake both endpoints with identical vertex order. Rook 17 carries 4,120 corrections per right-hand pose in addition to the planted hand.
3. Find the low point of the distal index pad once per endpoint in the actual wrist orientation. Blend the two local anchors and place the wrist so that anchor follows the intended curve. Picking a new lowest vertex every frame snapped the hand sideways. Check the other fingertips against the raised edge. The target in this shot is 6 mm left and 33 mm behind the tag origin in world X and Z.
4. Solve the shoulder, hip and elbow positions at both ends using the measured upper and lower arm lengths. Inspect the elbow from above. An earlier solution met the contact target but buried the far sleeve in the torso. Shift the planted wrist and guide that elbow clear, then recheck the whole plate path. Recompute the eye lines when moving a torso. In the last part of the pass, the eyes finish turning toward the stamp while the heads stay partly turned toward one another.
5. Carry the depth of the motion into the vertex shader. The nearest integer of `aSpeechN.z` selects the surface finish. Its signed remainder is the depth change in metres, which must stay below half a metre in magnitude. Compare all transformed positions against the software path. Also check the silhouettes and material response. Matching positions alone leaves the normals, skin lighting and frame pacing unverified.

## Fitting the sleeves under load

1. Keep the approved standing studies intact. Fit the working costume separately. Rook’s right work sleeve continues his own last intact leather ring down the measured elbow to wrist axis. Shape diagonal compression folds, flatten the bearing side and turn the end under the binding. Check the underside against the admission band, including its buckle. The stitch, piping, strap, studs and dark gusset have their own geometry.
2. Check the inside surface even if the neutral portrait hides it. The original Kade facing closed through her wrist. Project the wrist samples into the local forearm frame at several points along the transfer. Fit the inside of each facing to that envelope, keeping the outside ring sewn to the binding. Keep the cuff shape distinct from the wrist. These corrections apply only to the handover.
3. When the inside of the elbow cuts through, look at the bend weights and the distance between skin and coat. Spread the bend on the compressed side only. Recheck the outside against the counter. At rest the low point on Rook’s right sleeve is about 0.8 mm over the metal. After the reach it is about 0.7 mm. His chest moves with his breath while the working shoulder stays supported.
4. Use the sleeve test below on the exported triangles, including the neutral mesh and the full movement. It covers both wrists, Rook’s elbows and the band. It does not test the hidden join between Kade’s dark backing and the sleeve near her armpit. Those layers still intersect on the inside. Review that join from an underarm camera before changing the shoulder weights.

## Recovering facial detail in motion

Use the two fitted eye globes to measure the gap between lids at intervals of 2 mm from nose to temple. Taper the lid motion to zero at both corners. Give each pilot their own measured travel. As the eyes turn down let the upper lid follow, then use only the remaining distance for each blink. Check 3.78 seconds for Kade, 4.37 for both pilots looking down, and 5.25 for Rook. Check again after changing the neck, the framing or the target. The fitted eyes now carry separate iris, pupil and sclera colours in globe coordinates so a shadow from a neutral portrait cannot rotate onto the exposed whites.

Inspect both the same-angle head studies and the wide frame. The current pair camera is lower and closer, with a wider field of view, so both faces are visible under the brow and the parked ship occupies less of the background. The portrait fill and hair highlights have matching implementations in software and WebGL. The comparison’s current column includes the new lighting and eye paint. It cannot isolate topology by itself.

For the two principal actors the exporter estimates short-range shadowing with 64 depth views each at 0.18, 2.89 and 4.37 seconds. Retain only the weakest occlusion at each vertex across all three poses. Smooth along connected edges, keeping different surfaces separate. This keeps a passing arm from leaving a dark stripe across the chest. The browser reads the result with the existing vertex colours. The counter shadows still move in real time. Rebuild both actors and the paint maps after changing the rig, then repeat and compare all four files.

## Reviewing the arm motion

Keep the approved neutral geometry fixed. Start with the two elbow creases in the straight study. Rotate the upper arm and the start of the forearm onto a single hinge perpendicular to both posed bones. Carry palm rotation progressively through the lower arm. The measured elbow and wrist must stay fixed across the 33 rotation samples. This follows the distinction between [elbow motion and forearm rotation](https://www.ncbi.nlm.nih.gov/sites/books/NBK499980/) and addresses [the volume loss of linear skinning during twist](https://skinning.org/direct-methods.pdf#page=7).

In the top and side views, check where the middle knuckle points relative to the forearm. Move the elbow and change the angle of approach around the measured contact patch. Preserve wrist and shoulder clearance. A correct fingertip alone can hide a large sideways bend. Check both the free hand and the one bearing weight. Recheck when the hand is halfway between the two poses.

For this shot, watch Kade start lifting at 2.55 seconds. Rook starts his reach at 2.66 seconds. Check both cuffs at 2.94 seconds and the plate contact at 3.23 seconds. On earlier revisions, accelerating Rook into the gesture caused the pilots’ sleeves to cross. These are shot-specific limits and timings. Repeat the fit from the individual measurements for the next person.

~~~sh
ROOK_SWEEP=1 node --test --test-name-pattern='both fitted hands|clears her planted|points with|sleeve openings' tests/motor-cast.test.mjs
node scripts/check-scene-shaders.mjs
~~~

The first check samples 146 poses at 60 Hz in the tag region. It compares the two actors and the tag against each other. The sleeve test checks 180 successive frames at 60 Hz plus the neutral mesh and two resting poses. The fold test samples Kade’s arms through the fold at 60 Hz, plus four settled poses through a breath. It checks for sleeve crossings and probes for support by moving a copy of the upper sleeve down 3 mm. The finger test samples both of Rook’s hands together at 36 points, including the partially curled shapes between endpoints. These tests cover sampled contacts. Look separately for fingertips that float, skin stretching or a poor sense of weight. The shader check uses glslangValidator. Run both from the expansion checkout.

### Fitting a folded arm

1. Locate the elbow creases and wrists on the approved neutral study. Start from the desired contact marks in the artwork. Fit shoulder height, lean and elbow and wrist positions using the measured upper and lower arm lengths. Check the camera, both side views and the view from above. A single inspection angle hid an arm suspended several centimetres above the other.
2. Keep Kade’s left wrist planted. Swing her right hand over the other forearm in a rising arc from 2.92 to 4.26 seconds. Guide her elbow forward as she turns her wrist inward. Measure the distance to the leaned spine because the elbow passes in front of the chest. The hand can cross the body’s centre while the elbow still has ample clearance.
3. Settle the shoulders from 3.43 to 4.48 seconds. At rest the right wrist is at (93.820, 1.119, 3.595) m. Let the shoulder absorb small breathing movements without forcing one cuff through the other. Retain the bend of each relaxed finger on top of the sleeve. Include the moving cuffs when computing tabletop shadows.
4. Run the checks again from the start. Changing the support hand can break an earlier part of the gesture. The first folded pose put the tag’s leather loop under the planted fingers. The revised plate starts 123 mm farther out and curves back once the loop clears. Also check the low-detail fallback’s reach and the visual gap between the hand and sleeve.
5. Check the **Fold** pin frame at 4.37 seconds, then **Reaction** at 5.86. Test advancing the conversation at several points and reloading during the next line. Keep the same gesture clock while restarting the voice clock. Earlier saves without a recorded transfer start use the final pose on the assignment page.

## Fixed-rate motion check

Generate a new silent clip from the target checkout with Node 22 and FFmpeg. This uses the live game pose, camera, props, actor files and software rasterizer. The standard take advances by 1/30 second per frame. Use the HD take below for fine movement and close-up texture checks. It measures the authored motion independently of interactive frame rate. The review player remains the place to judge browser responsiveness. Keep the result outside Git.

~~~sh
out="$(mktemp -d)"
node scripts/play/motor-pool-frames.mjs pair 0 180 | ffmpeg -loglevel error -f rawvideo -pix_fmt rgba -s 1280x720 -r 30 -i pipe:0 -c:v libx264 -pix_fmt yuv420p -crf 15 -movflags +faststart "$out/handover.mp4"
ffprobe -v error -show_entries stream=nb_frames,duration,avg_frame_rate "$out/handover.mp4"
~~~

The expected length is 180 frames over 6 seconds. Use `tag` for the close view of the transfer. `bench`, `clerk` and `fitter` are also available. Frame ranges include the first frame and exclude the last. On a slow machine you can render consecutive ranges separately, then concatenate them in order.

For 360 full HD frames over the same 6 seconds, run the following from the gameplay checkout.

~~~sh
out="$(mktemp -d)"
ROOK_HD=1 node scripts/play/motor-pool-frames.mjs pair 0 360 | ffmpeg -loglevel error -f rawvideo -pix_fmt rgba -s 1920x1080 -r 60 -i pipe:0 -c:v libx264 -pix_fmt yuv420p -crf 15 -movflags +faststart "$out/handover.mp4"
~~~

In the [live player](http://127.0.0.1:9221/motor-pool.html), record the camera name, time, renderer, reported fps and playback speed with any feedback. The meter counts animation callbacks during playback and shows the longest gap with its start time since play or the last camera change. A long gap can include browser scheduling, loading or an inactive tab. Compare the same moment at 1× and ¼× with the fixed-rate take to separate uneven frame delivery from a bad pose.

## Review limits

The hand tests sample the reach and release and look for intersections with the tag and the opposite hand. They do not certify continuous contact or finger pressure. Inspect Rook’s rolled cuff, Kade’s shoulder plates, the fingertips at the clasp, eye direction and the fitter’s stride. The cast has a jaw cue and a blink. Full facial speech, hand articulation and the leaned poses in the painting still need refinement. A simulated WebGL submission checks buffer reuse. Actual GPU lighting, device frame rates and the phone version need separate review.

## Checking for uneven frames

Use `node scripts/play/measure-motor-pool.mjs` on the expansion checkout. To measure another revision, set `GAME_ROOT` to its absolute checkout path, including its own assets. Run the same command sequentially on each revision with the same Node version. The script warms up for 120 samples and measures 360 consecutive steps at 60 Hz. It reports CPU time for actor preparation and the moving counter shadow on the hardware path. Compare the median and the slow end of the distribution. The shadow digest should stay identical for a performance-only change. Actual display timing also depends on rendering, browser scheduling and hardware. Check the live player separately.

Rook, Kade, the clerk and the mechanic now all use the GPU pose stream when the scene shader supports it. The two smaller actors have one index batch and no finger displacement. Keep their vertex buffers resident. Update only the joint frames and shared controls. The software path still deforms all the vertices. Keep that loop independent of the high-level pose decisions so switching between a reach, a fold and a walk does not repeatedly interrupt optimized vertex processing. Inspect the shadow while a hand is in flight as well as at contact.

## Local motion review

[Play the handover](http://127.0.0.1:9221/motor-pool.html) on the review machine. Use **Hands** to follow the tag, **Portraits** for the two pilots or **Fitter** for the longer cart move. The time slider stops playback. Select the longest gap readout to stop on the last pose before that gap. When paused, copy the **Frame** link to share the exact camera and time with local feedback. Step by 1/60 second using the frame buttons, comma or period. Switch cameras while paused to check the same instant. Direct links open paused on the [reach](http://127.0.0.1:9221/motor-pool.html?view=pair&t=2.94), [index contact](http://127.0.0.1:9221/motor-pool.html?view=tag&t=3.23) and [two-shot](http://127.0.0.1:9221/motor-pool.html?view=pair&t=4.37). Use **Replay** and change the speed for a closer look. This is a silent take with a temporary pilot, independent of saved games. The pilot store is private to that page. Select **Compare & pin** to annotate the closest captured frame. Include the camera and time in a movement note.

To recreate it from the expansion checkout, choose a new empty local directory for the compiled game. The script adds a single local page, leaving the game bundle and original index untouched. To reproduce the exact main release, run the build step from that release in a clean worktree, then the last two steps from the expansion checkout.

~~~sh
site="$(mktemp -d)"
npm run build -- --output "$site"
node scripts/play/motor-pool-preview.mjs "$site"
server="$PWD/scripts/previews/static-server.mjs"
(cd "$site" && node "$server" 9221)
~~~
