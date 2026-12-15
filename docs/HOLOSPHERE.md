# Cockpit holosphere

**December 14 visual baseline.** Jeremy approved the revamp with “holosphere revamp looks good”. Preserve the light travelling from the shelf, the return arc below the switches, the curved scan in portrait and the order of the grid, labels and wireframes. Watch739 and Watch743 on build 729e79501af9ca2c are the reference captures. Recheck both launches against them when changing the cockpit. Physical-phone legibility and performance still need a device check.

[Desktop comparison](http://127.0.0.1:8942/canopy-729e/) · [Landscape phone](http://127.0.0.1:8942/phone-81ce/) · [Launch from Sable Anchor](http://127.0.0.1:8942/recorder-729e/review-starts.html?start=launch) · [Research and prior studies](HOLOSPHERE-RESEARCH.md)

On this Mac, the phone recording shows two consecutive landscape launches at 844 × 390. The rotation prompt and 667 × 375 cockpit are below the film. Earlier portrait recordings document the development process. For the desktop comparison, choose **Compare both starts**. Watch the corners at flight speed. Does the light feel close to the seat? Follow it from the instrument shelf, around the window posts and back under the switches. Try **Half speed for both** to see where it loses depth. You can change speed while paused without moving either picture.

Drag **From first light** to the moment you want to discuss. The arrow keys move both films by 0.05 seconds. Share **Link to this moment** and say which part of the field looks flat, slips against the cockpit or gets in the way. **Inspect the lower arc** magnifies the two places where the sparks meet.

Both departures use the same pilot save. The start times come from the compositor and simulation clocks. The player preserves the time between exposures. There can still be small differences in timing. The divider below compares nine stills by phase. See [the capture checks](BROWSER-QA.md#two-departures).

## Earlier lighting comparisons

[Light on the metal](http://127.0.0.1:8942/brass-d8d4/) · [Portrait](http://127.0.0.1:8942/brass-mobile-d8d4/) · [How the comparison works](HOLOSPHERE-RESEARCH.md#light-on-the-metal)

Select **Loop the pulse**. Follow the light across the window fasteners and then down to the switches. Use **Replay from launch** to judge whether the sphere feels close to the seat at full speed.

[Watch the circuit close](http://127.0.0.1:8942/seat-fa55/) · [Portrait](http://127.0.0.1:8942/seat-mobile-fa55/) · [Fly from Sable Anchor](http://127.0.0.1:8942/winding-fa55/review-starts.html?start=launch)

Start with **Replay from launch**, then **Loop the pulse**. Follow one spark over the brow, down the side and back under the switches. Do both sides seem to belong to one surface around you? Check the sight, side windows and navigation labels again in flight. Use **Watch the previous departure** to judge how much the lower edge adds.

## Split pulse

[Watch the light split](http://127.0.0.1:8942/rim-light-0b93/) · [Portrait](http://127.0.0.1:8942/rim-mobile-0b93/) · [Launch on this Mac](http://127.0.0.1:8942/rim-0b93/review-starts.html?start=launch)

Watch the first departure at normal speed. Then select **Loop the pulse**. The light at the top of the field divides and the nearest scale marks catch it one after another. Follow it past the window posts. Does the return sweep feel as though it comes from around the seat? Check whether the fine grid settles before the first bearings appear. Use **Replay from launch** to leave the loop.

## Earlier studies

[Launch under thrust](http://127.0.0.1:8942/load-62e4/) · [Portrait](http://127.0.0.1:8942/load-mobile-62e4/) · [Launch on this Mac](http://127.0.0.1:8942/cup-62e4/review-starts.html?start=launch)

Start at normal speed. Watch the blue scale slide against the bronze window post as the ship pulls away. At quarter speed, follow the scale back to rest. The first return should give the impression of light passing behind your head and coming forward along both sides. Look for a gap between the lamp and the virtual rim above it. Check that the aiming marks still hold their bearing.

[Watch both departures](http://127.0.0.1:8942/arc-5987/) · [Portrait view](http://127.0.0.1:8942/arc-mobile-5987/) · [Bank and pitch](http://127.0.0.1:8942/bank-5987/) · [Fly the local study](http://127.0.0.1:8942/linnet-5987/review-starts.html?start=launch) · [Optical references and the return sweep](HOLOSPHERE-RESEARCH.md)

For the December 14 comparison choose **Manual flight** and drag across the lamp over the compass. Check whether you can follow the rim from one side window to the other after ignition. Both comparisons start from the same earlier build, before the change to the upper arc. In **Bank at half speed**, follow the line against the brass lamp, then follow the selected rock over the instruments. Judge the sense of depth at normal speed.

At Sable Anchor, watch the left side of the instrument shelf as the launch starts. A bright point should spread into a ring that climbs the side posts and passes overhead. Follow one blue line from the instrument panel across the window and out past its edge. When the ship clears the bay, look back. The net should wrap around the aft glass as well.

## Ember Rest and Copperfield

[Compare ignition and lift at Ember Rest](http://127.0.0.1:8942/review/#lift). The earlier launch lost the first flash completely. Then several lines appeared to converge on the water. The harbour camera and orbital departure use different coordinate systems. Comparing their orientations swung the projector away from the pilot.

During the lift the seat faces forward. Use that local frame for the emitter, the windings and the cached path until the cloud pass ends. Use the actual view relative to the hull again in orbit. Keep the turn and aft tests. Applying the fixed frame in space would break the rear view.

Run [surface-launch.mjs](../scripts/play/surface-launch.mjs) at 1440 × 900 and 390 × 844. Compare `resort-power` and `resort-lift` against the quay at the same stages. Sample the lit area of the projection before tags appear. A clock can advance normally with a blank windshield. Watch2103 and Watch2104 measured roughly 12% of pixels above alpha 40 near the first flash and 3–4% at lift across both ports. The checks also follow the harbour transponder into the climb and verify manual control in orbit.

To see a strike, set `AMBER_PILOT` to the exported Juniper `juniper-fight-0.json` and run [canopy-impact.mjs](../scripts/play/canopy-impact.mjs) through the same driver. Wait for incoming fire. Compare the shield, interruption and recovery on the same flight. Watch2064 and Watch2065 measured 134 lit sight pixels after the last hit on both layouts. Use the trace for timing. A screenshot can land later than the initial impact.

## What gives a projection depth

- [Motive’s account of building the Squadrons cockpit](https://www.ea.com/ea-studios/motive/amp/news/the-making-of-vr-part-1) describes putting flight information into physical instruments. [The game settings](https://www.ea.com/able/resources/star-wars/star-wars-squadrons/pc/gameplay-settings) distinguish instrument feedback, outlines of concealed ships and indicators for things outside the view. Our physical instruments work through projector failure. The shell carries contacts across opaque structure. The center stays clear for steering.
- [ILM’s history of the holographic model in Return of the Jedi](https://www.ilm.com/vfx/star-wars-episode-vi-return-of-the-jedi/) is a useful example of showing shape with sparse wire geometry. [The discussion of scan lines in this Chalmers study](https://publications.lib.chalmers.se/records/fulltext/231283/231283.pdf#page=160) connects the older transmission effect to physical video displays. For Rook, the marks follow the projected hull and the signal breaks up on damage. Keep those defects off the view outside.
- [Daniel Ilett’s Unity hologram](https://github.com/daniel-ilett/shaders-hologram) couples a travelling scan with a bright rim. [Epic’s explanation of Fresnel falloff](https://dev.epicgames.com/documentation/unreal-engine/using-fresnel-in-your-unreal-engine-materials) describes the viewing angles behind that cue. With the pilot at the center of a sphere, rays meet the shell almost straight on everywhere. A physical Fresnel term alone would leave the dome unreadable. The design uses higher light output along the peripheral wires, fading toward the sight. The air between the wires stays transparent.

## How to keep the image registered

The shell in [cockpit.js](../src/cockpit.js) has a radius of 28 cm. Looking straight out from its center turns a great circle into a straight line. That made the old pattern hard to distinguish from a tilted flat display.

1. Form both families of winding lines in the same tangent plane. Compress the radius along each ray by the same function for both families, then normalize each point onto the sphere. The exponent stays below one half so increasing distance along a ray always gives increasing projected distance. Bending the two families independently made the first trial cross twice in the corners.
2. Apply the compression only to the etched pattern. Plot tracked contacts, the lead sight and their captions on their measured bearings. All layers share the existing head position, camera orientation and optics. Cache the major and minor paths together until the pose, lens or viewport changes.
3. The first pulse starts at the port emitter. The major arcs charge from 0.2 to 1.4 seconds, fine windings fill to 2.4, lettering scans to 3.75, then wire returns complete at 5.2. A brighter section follows the outer circuit during startup and takes ten seconds per lap in steady flight. Reduced motion omits the travelling light and uses fades for the scan.

## Repeat the review

Use the same earned Sable Anchor pilot, ship, resolution and graphics mode before and after each change. Build into a new directory. Run [the launch scenario](../scripts/play/sable-launch.mjs) with the play driver and `AMBER_PILOT` pointing at the saved pilot. Use [record-launch.mjs](../scripts/play/record-launch.mjs) for motion checks. Regenerate both takes from their game builds. Screenshots alone can miss the leading edge.

- Inspect the first 0.7 seconds at quarter speed. The emitter should appear before the charge reaches the opposite window. At 0.8 seconds part of the forward glass should still be dark.
- At 1.4 seconds, trace the top and bottom lines against fixed metal across the glass. Look for doubled crossings near the corners. Inspect the same bends over the rear lookout. At 1.9 seconds check that the secondary traces are filling in.
- At 3.1 seconds check the bearing scale and reticle, then at 4.4 seconds inspect occluded contacts. Check the name of the station against the illuminated console, both in daylight and a dark cloud. Recheck in portrait, landscape and the Canvas fallback.
- Fly another turn with reduced motion, take a shield hit and damage the projector. Verify that panel text stays legible, aiming still agrees with the selected contact and the dead projector leaves the physical displays available.

The [field tests](../tests/holosphere.test.mjs) cover curvature, pole continuity, radius and progression. The [existing flight tests](../tests/game-orbits-flight.test.mjs) check sight registration, raster timing, damage and recovery. Human review still decides whether the moving field feels enclosed and whether its brightness distracts from flying.

### Keep captions clear of the rear instruments

[Compare the panels](http://127.0.0.1:8942/review/#aft-cards). Run the Sable launch scenario directly with the same pilot at 1440 × 900, 1920 × 1200 and 390 × 844. For a film, add `LOOK_BACK=1` to the current capture command below. Keep the earlier launch as a control. With the rear check enabled, a build with the original bug will stop at the first collision.

* On the first frame after V, return the panels from their slanted forward mounts and set the mobile sill before measuring. Watch2121 caught “Rock 110 m” over the lower right card on the previous game. Watch2120 still reproduced it at the larger size on the first revision.
* A radio call can arrive between scans. Watch2123 caught “Rock 134 m” over the incoming message. Update the rear cards before projecting that frame. A change to the measured boxes invalidates the retained scan even within the same tick.
* The station’s display name replaces its shorter internal name. Watch2131 measured a target card that grew from 155 to 170 pixels after the range updated. Apply pending names before measuring. A fixed margin would need to anticipate every system and language.

The browser check follows actual glyphs and their outlines through both canvas transforms, retains the slower layer across frames and tests the visible DOM cards. Inspect the `aft` row in the log. A zero rock count on a narrow phone can be correct. Require a separate desktop run with a positive count before signing off on this case. Watch2133 sampled a rock in 51 of 196 frames and Watch2134 in 81 of 139. Watch2136 sampled 82 of 157 in the recorded take. Watch2139 checked 134 frames on the narrow phone with only the glass captions. No collisions in those passes. The test covers lettering. Inspect wires, leader lines and composition by eye.

### Record both flights

During ignition, requesting a separate PNG can interrupt the recording just as the two tips meet. The Sable Anchor recorder now saves the next live compositor frame for each requested launch still. It logs the frame index and time in the film, then converts the captured JPEG to PNG after the recording. Use the regular launch scenario without recording for lossless standalone screenshots. Check the longest gap during ignition in the log and inspect the film at half speed. The loop follows the new recording’s exposure times.

Include the first launch frame. The comparison starts there so the viewer can see the shell form. Choose half or quarter speed to replay from the beginning. Serve the comparison directory locally, set `IGNITION_REVIEW` to its URL and run [check-ignition.mjs](../scripts/play/check-ignition.mjs) through the play driver. Repeat at portrait width.

Use two isolated builds and an earned Sable Anchor pilot. Set `EARLIER` and `CURRENT` to the compiled directories with a copy of `scripts/play-driver.mjs` in each. Set `PILOT` to the exported JSON and `REVIEW` to a fresh directory. Run from the checkout with Node 22 and ffmpeg available.

```sh
mkdir -p "$REVIEW"
capture_ignition() {
  AMBER_PILOT="$PILOT" RELAUNCH=1 node "$1/scripts/play-driver.mjs" \
    --scenario scripts/play/record-launch.mjs --width 1600 --height 900 \
    --output "$REVIEW/$2"
}
capture_ignition "$EARLIER" before
capture_ignition "$CURRENT" after
node scripts/compare-ignition.mjs "$REVIEW/before" "$REVIEW/after" "$REVIEW/compare"
```

Open the resulting `compare/index.html`. The driver records a digest of the pilot file and the game bundle identifier. The comparison rejects different pilots, identical builds, mismatched viewport or renderer, unfinished starts and missing frames. Each film retains the compositor’s timing. The nine stills pair corresponding phases, so small differences in ship position are possible. Inspect both films as well as the divider. Capture both runs again when reviewing another change.
