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

The first complete pass measured 8 limb segments on each actor over 181 frames. Maximum length errors were 3.61 × 10⁻¹⁶ m for Kade and 1.67 × 10⁻¹⁶ m for Rook. Maximum attachment gaps were below 7.4 × 10⁻¹⁶ m. This audit covers shoulders to wrists and hips to ankles. It does not certify the finger, head or spine motion, or the shape of the dressed mesh. [Slate](SLATE-FIT.md#production-checks) uses an independent production mesh test.
