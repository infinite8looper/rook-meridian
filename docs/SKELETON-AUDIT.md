# Pose and motion acceptance

Use this for **every animated person**, including a background gesture, an incidental working hand and an alternate costume. A frame can match the painting and still be physically impossible. Kade’s clamp grip at Lantern was an example. Her fingers contacted the post while the harness hid the bend between her wrist and forearm.

## Fit the pose

1. Measure the individual neutral model first. Freeze the joint centres, segment lengths, thumb base and digit paths after fitting the person. Store rest geometry separately from the first shot pose. Keep cloth, pads and the tool on separate surfaces.
2. Identify what carries the load. Place feet, support points, the tool pivot and the grip. Reposition the actor or prop if the palm cannot reach without stretching. Solve the clavicle and elbow before forearm roll, wrist bend and thumb opposition. Keep the hinge plane continuous.
3. Align each finger around the actual cross section of the prop. Inspect the palm, web spaces, fingertips and wrist from the shot camera, the reverse side and along the handle axis. Test intersections between triangles, including the harness and sleeve. Test support gaps under gravity. Moving skin vertices away from the tool cannot repair a broken joint.
4. Register the start, action, resistance, release and recovery against the reference pictures. Interpolate rotations, solve the chain again for each contact, and include each rendered intermediate frame. Keep the tool rigid. Check that acceleration and settling suit the mass, grip and leverage. Watch at speed and in slow motion and inspect directional reversals.
5. Measure each link in the **evaluated rig** against rest on every frame. Check that both adjacent transforms agree on their shared pivot. Include fingers and jaw when articulated. List any uncovered links, procedural deformations, rigid mitts or missing pivots explicitly. Validate the live renderer in addition to the study. Report visual defects separately from numerical checks.

## Trace format

Use [skeleton-audit.mjs](../scripts/play/skeleton-audit.mjs) with a full precision JSON object containing the actor name, fps, rest coordinates in metres, directed joint pairs and a contiguous array of frames. Pass the first and last intended frame to the scene test by asserting the returned frame count and endpoints. Only named edges are measured. Do not round the input or use a photographed limb length in pixels. The numerical guard is one nanometre, for floating-point arithmetic only. A constant wrong length fails even if it never changes.

```js
const report = auditSkeleton({
  name: actor.name, fps: 60, rest: bindJoints,
  edges: [['shoulder','elbow'],['elbow','wrist']],
  frames: poses.map((pose, frame) => ({frame, joints: evaluatedCentres(pose)}))
})
```

The report records the largest absolute error in metres, successive joint bends in degrees, peak segment direction speed in degrees per second and peak angular acceleration in degrees per second squared. These are diagnostics. They cannot detect twist about a bone's own axis, establish physiological limits or certify a natural pose. Check the wrist orientation, support and full motion separately.

## Repeat the motor-pool audit

Use the close wardrobe from [the keyframe guide](MOTOR-KEYFRAMES.md). This command reads the same posed matrices used for drawing before image projection. Each of the 33 forearm twist sections has to agree with the elbow and wrist. Both ends of the shin must also line up with the knee and foot.

```sh
node scripts/play/motor-blocking.mjs "$out/bone-check" "$costume" --release --audit-bones
node scripts/play/skeleton-audit.mjs "$out/bone-check/"*-skeleton.json
node --test tests/{skeleton-audit,slate-fit-live}.test.mjs
```

The fitted handover now checks ten segments per actor over 181 frames. Both collarbones pivot at measured offsets from the sternum. Check each end against the torso and arm frames, including the first and last sections of the twisting forearm. The largest length error was 3.61 × 10⁻¹⁶ m and the largest attachment gap was below 7.4 × 10⁻¹⁶ m. This does not certify finger, head or spine motion, or the shape of the dressed mesh. [Slate](SLATE-FIT.md#production-checks) uses an independent production mesh test.

Run `node --test tests/{motor-live-rig,motor-cast}.test.mjs` for the playable cast. A separate 757-sample pass at 60 Hz covers both story branches and all four actors. Previously the load and breathing offsets translated the pilots’ shoulders, changing Kade’s collarbone length by as much as 3.07 mm. They now define the rotation at the sternum before solving for elbow position. In the planted pose the pilots use matrices 3 and 9 for their shoulder yokes and 68–100 and 101–133 for the forearms. Check the hinge against 68 and 101, and verify every section at both the elbow and wrist. The fitter and clerk retain single forearm frames.

## Lantern Anchor in the game

The [playable poses and two-stroke clip](http://127.0.0.1:9222/lantern/live/) use the game cast and workshop. The fitted [three-angle comparison](http://127.0.0.1:9222/lantern/hand/) uses the separate high-detail actors. In the game Kade braces a transverse pin to keep the press steady. In the painted guide she holds a round cap. Keep the two checks separate.

* Inspect the real handle before fitting the hand. The previous game grip targeted the intersection of the hub and pin. Kade's wrist deviated about 66° sideways at the opening even though her grip target was exact. Extend the pin beyond the hub, turn it across the palm, move her feet and fit the elbow in the space between the bench and her body. The revised lateral angle is about 9°.
* Place the supporting palms by measuring the low point of the posed surface and including each actor’s scale. The bench plane is 820 mm above the floor. Check both wrists in each actor's actual forearm frame.
* Derive the clamp and lever grasps separately from the CC0 hand joint chains. Rotate each link towards its prescribed direction at fixed rest length. Blend the surface around the resulting joints. Screen the skin for self-intersections before baking. Use the existing hand nail masks and recalculate smooth area-weighted normals. Each finished grip is rigid in the hand frame for the whole operation. There is no animated finger release in this shot.
* For Mair, the shaft turns 54° per stroke. The elbow moves with it while the hand rolls about the shaft. The loaded part of the cycle takes 62% of the time and eases into resistance. The screw holds its advance during the lighter return. The pawl advances with the return angle.
* Watch [the clerk at the register](http://127.0.0.1:9222/lantern/live/#ledger). The old writer's thumb and index marker coincided with the pencil, but the mesh cut through the shaft. Fit the five digit chains with fixed lengths, place the shaft between the pads, and orient it with the palm. The measured nearest skin vertex is 0.818 mm from the pencil surface. Move the seat with the actor and check the knee and shin against the desk supports. Fit the other forearm over the edge and check the fingertips against the actual raised lines on the book.
* The clerk completes six entries in a 10.6-second loop. She finishes the stroke and lifts the pencil before her eyes and head turn to the lamps. She then looks down before her arm carries the point back to the first line. The hand poses stay rigid throughout. The ledger marks themselves are still static.
* Sample actual draw transforms on frames 0 through 684 at 60 Hz. This covers both arms and legs on Kade, Mair, Rook and the clerk, the three working hands including 15 finger links per hand, eight wrist cones, elbow ranges, joint attachment, tool centres and press shaft alignment. Check the stationary brace, four lever poses, four bench supports and selected clerk poses against the triangle surfaces. Sampled contact does not establish continuous clearance. Check the cuffs, shoulders, head, spine and other finger joints separately.
* The gameplay capture constructs the workshop without the fitted scene’s hooks. The press test compares all submitted workshop vertex positions for both the gameplay capture and the unfitted baseline to a separate game run. Regenerate the two movies and ten camera views after any cast, prop or workshop change. Inspect the pin direction in the grip and profile frames even when the video looks unchanged.

Run from the checkout root with Node 22 and ffmpeg. The first command checks the baked poses. Only use its `--write` option to regenerate after editing the grip authoring data.

```sh
node scripts/play/press-grip.mjs
node --test tests/lantern-pressure.test.mjs
root="$HOME/Library/Application Support/Rook Meridian/Hearth"
node scripts/play/press-review.mjs "$root/lantern/live"
node scripts/play/motion-review.mjs "$root"
```

The fitted comparison requires the previous reviewed PNG saved at `lantern/hand/prior.png` and the current review files. It is omitted when no distinct prior image is available. Preserve each earlier take before regenerating. Mark feedback against the displayed take ID.
