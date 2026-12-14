# Cockpit holosphere

[Watch both departures](http://127.0.0.1:8942/canopy-b1c1/) · [Fly the local study](http://127.0.0.1:8942/folio-b1c1/review-starts.html?start=launch)

At Sable Anchor, watch the left side of the instrument shelf as the launch starts. A bright point should spread into a ring that climbs the side posts and passes overhead. Follow one blue line from the instrument panel across the window and out past its edge. When the ship clears the bay, look back. The net should wrap around the aft glass as well.

## Ember Rest and Copperfield

[Compare ignition and lift at Ember Rest](http://127.0.0.1:8942/review/#lift). The earlier launch lost the first flash completely. Then several lines appeared to converge on the water. The harbour camera and orbital departure use different coordinate systems. Comparing their orientations swung the projector away from the pilot.

During the lift the seat faces forward. Use that local frame for the emitter, the windings and the cached path until the cloud pass ends. Use the actual view relative to the hull again in orbit. Keep the turn and aft tests. Applying the fixed frame in space would break the rear view.

Run [surface-launch.mjs](../scripts/play/surface-launch.mjs) at 1440 × 900 and 390 × 844. Compare `resort-power` and `resort-lift` against the quay at the same stages. Sample the lit area of the projection before tags appear. A clock can advance normally with a blank windshield. Watch2059 and Watch2060 measured roughly 12% of pixels above alpha 40 near the first flash and 3–4% at lift across both ports. The checks also follow the harbour transponder into the climb and verify manual control in orbit.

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

### Record both flights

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

Open the resulting `compare/index.html`. The driver records a digest of the pilot file and the game bundle identifier. The comparison rejects different pilots, identical builds, mismatched viewport or renderer, unfinished starts and missing frames. Each film retains the compositor’s timing. The eight stills pair corresponding phases, so small differences in ship position are possible. Inspect both films as well as the divider. Capture both runs again when reviewing another change.
