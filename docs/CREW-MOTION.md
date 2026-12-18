# Hearth motion review

Check the [Hearth reference and shot notes](SCENE-DETAIL.md) before judging a new pose. The approval decision belongs to Jeremy. This trial covers the approach to the booth, sitting down and reaching for the mug.

## Fit the body to the work

1. Capture the shoulder, elbow, wrist and hand frames passed to the renderer. Compute elbow flexion from the angle between the upper arm and forearm, with a straight arm at zero. Compare the actual wrist-to-knuckle axis with the forearm. Measure sideways deflection against the palm’s own transverse axis as the hand rolls.
2. Check both sides of each camera cut with the same harbour clock. Keep the terminal stride phase and coat width. Have Kade turn toward the admission band while Rook takes his last steps. A head target changing instantly had turned her face 42° on the cut.
3. Reposition the body before imposing limits. Kade starts leaning forward over the table so she can reach her folded hands. Rook draws his arms back around the table corner, raises both wrists above the cushion, then turns his palms while reaching. His fingers close after the palm arrives. Keep his hand attached to the same forearm length throughout the walk and sit.
4. Limit reach using the two bone lengths and elbow flexion. Transport the palm’s transverse axis into the forearm frame, roll it toward the authored hand position and permit progressively more wrist bend. Preserve the authored contact axes exactly where they are reachable. Check the rolled sleeve, thumb, mug strap and both pilots’ cuffs against the actual meshes.
5. Re-run the checks, then watch the entire sequence at game speed. Check the seat from the side for legs sliding through the edge, shoulders jumping as the torso turns, wrist roll and excessive speed at the start of the reach. An angle check cannot establish convincing acting or skin deformation.

## Pose limits and measurements

The booth uses an elbow range of 22°–138° to retain some flex and stay away from the straight-arm singularity. The wrist cone allows about 17° of lateral deviation and 35° of flexion or extension. These are animation choices for this action. [Ryu and colleagues](https://pubmed.ncbi.nlm.nih.gov/1861019/) measured functional wrist movement in everyday tasks, including distinct limits in the two lateral directions. The rig uses the narrower side in both directions. [Normative elbow motion measurements](https://pubmed.ncbi.nlm.nih.gov/31210794/) provided context for choosing an inner working range.

These are working ranges in degrees in the parent bone’s frame for the actions in this room. Zero is upright, straight or neutral. In the leg and arm, positive flexion bends forward, positive abduction moves away from the body, and a positive ankle pitch brings the shin forward relative to the foot. Head pitch is positive looking up. Compare arm roll to the elbow hinge after transporting the upper arm by the shortest arc. Use thumb up as neutral forearm roll.

| Part | Working range | How the room uses it |
| --- | --- | --- |
| Trunk | Tilt up to 38°, turn ±25° | Lean in from the pelvis before reaching. |
| Neck | Turn ±70°, pitch −45° to 50°, side tilt ±35° | Measure the head against the moving coat. Eyes can lead the turn. |
| Shoulder | Extension 55°, flexion 155°, inward 32°, outward 145°, axial rotation ±90° | Slide the bent elbow around the shoulder-to-wrist axis. The lateral test measures the sideways component up to 90°. No overhead lift occurs here. |
| Elbow and forearm | Flexion 22° to 138°, roll ±78° | Bound reach by bone lengths, leave enough bend to choose the elbow direction, then limit palm rotation. |
| Wrist | Flexion and extension ±35°, lateral ±17° | An elliptical cone reduces available bending when the wrist also tilts sideways. |
| Thumb and fingers | Thumb 50° / 55° / 75°, each finger 90° / 100° / 80° | Check successive changes of direction from the base toward each tip in 61 blends of Rook’s mug grip. These are unsigned estimates from skin landmarks. |
| Hip and knee | Extension 18°, flexion 118°, inward 15°, outward 35°, knee 0° to 132° | Solve with the actual side shift and keep the boot connected to the shin. |
| Ankle | Plantar flexion 40°, dorsiflexion 18°, lateral ±10° | Roll the boot around the toe contact, then solve the knee again. |

Use the [CDC joint motion measurements](https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index_1704899060.html), [neck motion research](https://pmc.ncbi.nlm.nih.gov/articles/PMC8684701/), [ankle reference table](https://pmc.ncbi.nlm.nih.gov/articles/PMC9218764/) and [hand assessment guide](https://assets.publishing.service.gov.uk/media/66daf5952bc43c72b0826569/wca-handbook-sept-2024.pdf#page=125) as context. The values above include animation margins for the clothing and the task. They are specific to this rig and do not predict anyone’s clinical range.

The two pilots have runtime elbow, shoulder twist, forearm, wrist and toe corrections. The other axes depend on pose design and sampled checks. The rig combines the spine and shoulder girdle into a few frames, with no separate vertebrae, toe bones or independent finger actuators. The two distant family members have rigid hands. Check their elbow and shoulder, and skip independent wrist motion. Finger splay, axial hip rotation and muscle deformation need a more detailed rig.

The bar test checks all six performers from the entrance to the counter, aisle and booth. It samples 1, 16, 7 and 13 seconds respectively at 60 Hz with both endpoints. Olin previously bent his wrist sideways by 32°. His hips now travel with 60% of the cloth’s sideways movement. His working elbow follows the stroke while both boots remain still. Check the distance from the palm centre to the cloth and the other palm to the counter. During a separate three-minute sweep at 30 Hz, lateral bend stayed under 14° on both sides.

The December 16 game VM sampled the seven-second aisle and first five seconds of the booth at 60 Hz. Before the change Rook’s wrists reached 109° and 99° while his elbows locked, and Kade’s wrists bent up to 62° during the approach.

| Pilot | Elbow flexion | Largest wrist bend | Largest lateral deviation | Largest knee flexion |
| --- | ---: | ---: | ---: | ---: |
| Rook | 22.0°–136.3° | 28.1° | 17.0° | 96.5° |
| Kade | 73.6°–92.7° | 21.8° | 13.4° | 90.8° |

Rook’s boots previously moved 418 mm and 215 mm on the cut. With the retained stride, both boots remain planted there. The largest sampled change across all measured part origins was 3.3 mm or less, with less than 0.7° of rotation. Wrist positions coincided with the end of each forearm. Through the first two seconds of the sit, sampled hand vertices cleared the cushion and the near table corner. The tests also check later grip contact. This leaves room for interpenetration between samples or between unchecked objects. On December 17 the elbow guide began moving at 1.20 seconds, ahead of the hand at 1.32 seconds. The hands settle at 2.65 seconds. A later elbow turn put the sleeve through the oak near 2 seconds. Measure each complete relative rotation from the trace of the two joint frames. The largest arm or hand turn in the booth fell from 9.04° to 5.87° per 60 Hz frame. Peak hand speed over the reach fell from 2.42 to 1.34 m/s. These are regression checks for this shot.

In the private Hearth review choose Ask Kade, then Replay at ¼ speed before selecting a question. Scrub with Pose in steps of 1/60 second. Inspect both wrists at 2.02 seconds and the grip at 2.80 with Match booth detail. Return to live restores the normal shot timing. The dialogue clock keeps running throughout. Check normal speed on a fresh start. Compare at 4 s continues to capture the same quiet frame.

Run from the project root with Node 22.

```sh
node --test --test-concurrency=2 tests/hearth-body.test.mjs tests/hearth-motion.test.mjs tests/hearth-guidance.test.mjs tests/game-hearth-convoy.test.mjs
```
