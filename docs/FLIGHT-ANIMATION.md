# Flight animation review

[Live WebGL or Canvas flight](http://127.0.0.1:9222/practice/practice.html) · [Overhead](http://127.0.0.1:9222/strafe/) · [Rear quarter](http://127.0.0.1:9222/strafe/rear/)

Use the same process as the [motor pool](MOTOR-KEYFRAMES.md) for scripted space shots and ordinary player actions. Keep the simulation in charge of motion. A player can reverse, cut a drive or change camera midway through a shot.

1. Finish and inventory the visible models first. Record the real sockets, fitted equipment and moving parts, coordinate frame, camera, light, use of transparent surfaces, and controls. Save the opening state, first motion, maximum load, reversal, release and settled state from current code.
2. Generate the first painting with built-in imagegen using the actual model views. Feed the painting and current geometry back in for later poses. Keep the prompts and registrations. A generated change to the hull silhouette is a measurement discrepancy to review, never a reason to detach an emitter.
3. Fit in 3D. Compare the projected landmarks at the same field of view. Inspect the opposite side and independent quarter views for clipping, drift, glass occlusion and scale. Match brightness, falloff and materials as well as shape.
4. Use time since emission for particles and joint limits for hardware. Test rapid reversals, low frame rates, a paused clock, a camera change within the same tick, occlusion and a large position jump. Inspect normal speed, slow playback, keyframes and the frames in between. Include audio and controllability in the final in-game pass.
5. Review inside and outside the cockpit in the live game. Check both renderer paths with their actual lighting, glow, sky and HUD. Re-capture after code changes. The lead reviews submitted footage against the guides and records remaining defects. Tests alone never grant visual approval.

## Waylark lateral acceleration and braking

The starter craft begins with its engines cut. D engages on simulation frame 6 through 23. In the guide view the camera follows the ship 11 units up and 7 behind. The second view follows 6 right, 4 up and 12 behind. The review runs 72 simulation ticks at 60 Hz. The stills are lossless. Full captures and reports remain outside the repo.

| Beat | Guide and exact prompt | Check |
| --- | --- | --- |
| Frame 12 | [Thrust](reference/waylark-strafe/thrust.png) · [Prompt](reference/waylark-strafe/thrust-prompt.txt) | The left fore and aft valves fire, projecting to about (607,212) and (454,654) on a 1280 × 800 image. |
| Frame 24 | Change of input | The former ports have no new emission. Some old gas remains while the opposite pair opens. |
| Frame 28 | [Brake](reference/waylark-strafe/brake.png) · [Prompt](reference/waylark-strafe/brake-prompt.txt) | The right sockets project to about (673,215) and (823,663). The artist placed the rear jet about 10 px higher. Preserve the bank and actual hull attachment. |
| Frame 71 | Settled | Both pairs are dark. Main drives still run. |

The first overhead comparison exposed an instant cutoff and the quarter view revealed golden dots separating from the main drive. The current version retains per-valve gas history, tapers the weak pulses and shortens residence time on small engines. Close-up streaks follow the wake. The blue jets remain thinner than the paintings. The isolated review steps the real controls and draw code, then resolves the hull and packet profiles on a dark software surface. It excludes HUD, bloom and other traffic. Its energy column sums packet opacities before occlusion. A second check in Chrome WebGL showed starboard braking over the planet and the tractor from the seat. The illuminated engine texture when cut, visibility of the forward jet against bright horizons, and independent Canvas and phone checks remain open.

### Rebuild the full local review

Use a directory outside the checkout. This is the normal refresh command. It makes a fresh practice build and simulates both angles of all four shots, even if older movies exist. FFprobe checks each new movie. The command checks the camera pairs against the same recorded motion, regenerates the existing local motion index and stores a fingerprint of the game sources, art, reference inputs and rendered files. If inputs change during rendering, the previous review stays in place. Run again on a stable checkout.

```sh
root="$HOME/Library/Application Support/Rook Meridian/Hearth"
node scripts/play/refresh-flight-studies.mjs "$root"
node scripts/play/refresh-flight-studies.mjs "$root" --check
```

[Steering](http://127.0.0.1:9222/practice/practice.html#strafe) · [Missile](http://127.0.0.1:9222/practice/practice.html#dart) · [Shield](http://127.0.0.1:9222/practice/practice.html#impact) · [Tractor](http://127.0.0.1:9222/practice/practice.html#tractor)

The temporary flight player shares the pilot and projectile samples with the software study. It reconstructs the preceding half second of emission on a seek so brake jets and motor cutoff survive a frame jump. The pilot looks forward regardless of the inspection angle. Use Fly to return to free flight. Practice and the comparison desk run on loopback only. Published screenshots still require captures of the actual game.

### Individual rebuilds

Use Node 22 and ffmpeg. Use fresh output directories when comparing iterations. Serve the containing directory on loopback only. The practice build includes a separate unmodified game entry. Open **practice.html** for the temporary save store. Choose D for one rightward pulse, Tractor for a new water parcel, Fire for a real gun discharge, Missile for a hostile contact and a launcher attempt, Camera to change views, or Reset to reload. The hostile can fight back. The helper is excluded from the public game.

```sh
node scripts/play/maneuver-study.mjs "$root/strafe" --movie
node scripts/play/maneuver-study.mjs "$root/strafe/rear" --movie --oblique
node scripts/play/flight-lab.mjs "$root/practice"
node --test tests/{maneuver-wake,drive-exhaust,flight-lab}.test.mjs
```

## Flight Dart

[Primary profile](http://127.0.0.1:9222/dart/) · [Rear quarter](http://127.0.0.1:9222/dart/rear/) · [Full-power guide](reference/flight-dart/burn.png) · [Prompt](reference/flight-dart/burn-prompt.txt)

The guide uses two frame-12 views of the actual round before adding new effects. The study fires the Waylark’s fitted rack with a target 510 units ahead and follows that projectile for 183 ticks. The camera tracks the moving round to expose the nozzle. This view isolates the projectile from the parent hull. Also use Missile in the practice flight to see release at normal pilot scale.

The first close-up revealed the gas was briefly disconnected. The first packet now remains against the aperture throughout a burn. Geometry defines the radius and the aft limit. The nozzle of a cold round was always yellow, so it now has a recessed ceramic throat and metal rim with no baked-in incandescence. The original end positions and fin clearance remain fixed. First ignition comes after 55 ms, full power after 175 ms. The Flight Dart burns for 2.75 s, then coasts. Check frames 164, 166, 168, 171 and 182 as existing particles disperse. The remaining wisps are straighter than the guide. Review readability of the distant nozzle separately from this close-up. Include disrupters, EMP rounds, heavy torpedoes, launchers seen from below, and the scripted salvos in subsequent passes.

```sh
node scripts/play/maneuver-study.mjs "$root/dart" --movie --dart
node scripts/play/maneuver-study.mjs "$root/dart/rear" --movie --dart --oblique
node --test tests/{rocket-wake,missile-rack-seating,drive-exhaust}.test.mjs
```

## Flight Dart impact

[Frame 12 guide](reference/dart-impact/flash.png) · [Built-in imagegen prompt and input](reference/dart-impact/flash-prompt.txt) · [Profile](http://127.0.0.1:9222/impact/) · [Second angle](http://127.0.0.1:9222/impact/rear/)

A temporary pilot fires at a stationary fighter 510 units ahead. The real projectile reaches the collision surface on tick 384 at 60 Hz. The target survives with 65.55 of 90 shield. Restart the shot clock at contact and render 77 samples. Both cameras follow the same collision. Compare the center at 42.35% across and 52.10% down with the guide, the direction of the cooling fragments, the brightness on the nose, the second vent at 32 and the final one at 48. Inspect the other angle for projected streaks passing through the hull.

The strongest nearby flash warms exposed surfaces. A deterministic spray of up to 36 fragments and their trails shares the drive particle batch. The supporting vapor still uses additive textures on diverging world positions and is rounder than the painting. The isolated study uses software depth, approximates additive blending and omits secondary glare and HUD passes. [Play the same contact through the game renderer](http://127.0.0.1:9222/practice/practice.html#impact). This temporary pilot starts at frame 18. Drag the slider, play at speed or at ¼ speed, swap angles in place, or choose Fly to return to practice. This isolated strike holds the camera and target still so each frame is reproducible. Ordinary flight retains the simulation and camera controls.

### Shield response

[Frame 18 guide](reference/dart-impact/ripple.png) · [Input and exact prompt](reference/dart-impact/ripple-prompt.txt)

A shield that takes damage with a known point of contact sends a wave over the curved field. The center follows its vessel. Use the attack direction for the pole and calculate the bright limb from the intersection of the advancing wave and the visible silhouette. Do not reproduce the additional outbound missile invented in the guide. A centered or scripted effect without a surface normal keeps its original treatment. Hits on exposed hulls cannot light a shield.

I checked frame 18 from both angles in Chrome WebGL and exercised slow playback, pause, return to normal flight and a fresh shot from the launcher. The profile reads as a crescent. The reverse still looks too much like a complete hoop and the core saturates. Check cockpit exposure during incoming fire and scaled shots in the actual Canvas fallback and on a phone. The software study is useful for registration, but does not exercise those paths.

```sh
node scripts/play/maneuver-study.mjs "$root/impact" --movie --impact
node scripts/play/maneuver-study.mjs "$root/impact/rear" --movie --impact --oblique
node --test tests/{field-ripple,flight-lab,blast-motion,guided-blast*,mine-area-blast}.test.mjs
```

## Salvage tractor · Water case

[Live contact replay](http://127.0.0.1:9222/practice/practice.html#tractor) · [Frame comparison](http://127.0.0.1:9222/tractor/) · [Other side](http://127.0.0.1:9222/tractor/rear/)

The test starts a water case 500 units from the Waylark socket. Play at 60 Hz. Frame 0 checks the [drifting case](reference/tractor-contact/drift.png) and [prompt](reference/tractor-contact/drift-prompt.txt). Render it from the current game before making the next reference. Frame 18 checks the [contact guide](reference/tractor-contact/hook.png) and [prompt](reference/tractor-contact/hook-prompt.txt). Both paintings used built-in imagegen. The actual frame uses individually modeled hinge pins, journals, levers, handle rings and fasteners.

The initial ray to the center would contact the underside, near (566,415) at 1280 × 800. The desired tie point on the painted face is around (652,410). Select a side from the socket direction, aim at the edge of its lower band, test the actual mesh for occluding hardware, and carry the contact along as the case turns. Five branches trace the exposed surface while the case returns. Mission pods and unusual freight still need their own socket and surface studies.

I inspected both angles at frame 18 in Chrome WebGL, as well as the separate software frames. The far face hides the spark in WebGL. The case paint is cleaner and the spark whiter than in the guides. The software views omit the hot spot. This close camera follows the crate through the last frame before transfer, so inspect the final pickup separately in normal flight. Run Tractor in [practice](http://127.0.0.1:9222/practice/practice.html).

```sh
node scripts/play/maneuver-study.mjs "$root/tractor" --movie --tractor
node scripts/play/maneuver-study.mjs "$root/tractor/rear" --movie --tractor --oblique
node --test tests/{tractor-contact,tractor-filament,salvage-tractor,canvas-tractor-shaft}.test.mjs
```

## Remaining motion families

These are review obligations, including variants and mission-specific overrides. Use the [physical inventory](VISUAL-INVENTORY.md) for individual models and locations. Each row needs separate evidence before it can close.

| Family | Where to start | Required motion checks |
| --- | --- | --- |
| Pilot, NPC and freight drives | flight-view, drive-exhaust | Loaded and empty, lateral roll, turning, boost, engine kill, cruise spool, damage, gravity and passage lighting. Include station departures visible through windows. |
| Equipment and projectiles | ship-equipment, missile-rack-mounts, missiles, beams | Turret tracking, barrel travel, bay reload, missile release and ignition, guidance, recoil, beam paths, shield hits and surface damage. Check player and NPC facing. |
| Collection | salvage-tractor, tractor-filament | Hook, contact arc, changing emitter, parallel cargo, recovery, interruption and disappearance. Inspect through glass and around the hull. |
| Impacts | renderDetonations, debris in renderWorld | Distinct scale, fragments, flash, surface lighting and residual smoke for armor, mines, wrecks, capitals, rocks and mission destruction. |
| Navigation | portal-effects, trade-lanes, built-gate-cinema, camera-motion | Port approach, alignment, traffic, launch, gate entry and exit, travel direction, tunnel field, holes and lane breaks. Verify continuous player sightline. |
| World motion | orbital-surface, planet-ring, environment, port-vista | Weather, cloud parallax, atmosphere, lights, rings, nebulae, ice, rotating rocks, ambient vehicles, city and window views. |
| Instruments | renderFlightFrame, drawFlightSymbology, cockpit and mobile controls | Startup, contact tracking, projector interruptions, targeting, rear view, interactive equipment and damage. Preserve the accepted holosphere direction. |
| Authored action | flightCamera, renderWorld, mission-specific drawing | Exercise every camera takeover and release in the campaign and optional jobs, including traffic, formations, rescue, races and free flight. Match the actual previous and following game states. |
