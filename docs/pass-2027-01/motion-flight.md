# Ships, stations and machinery in motion

Work on moving objects other than people, started January 1, 2027. Scratch video is outside the repository and is named here by reel.

## How to record

`scripts/play/motion-reel.mjs` replaces the page clock after boot, so each captured frame is one exact step of the game. It writes an MP4, a contact sheet and telemetry for each reel.

```
REEL=haven node scripts/play-driver.mjs --scenario scripts/play/motion-reel.mjs --width 1280 --height 720 --max-seconds 900 --output <dir>
```

| Reel | Shows |
|-|-|
| `haven` | Opening film. `REEL_FROM` and `REEL_TO` limit it |
| `kill` | A fighter, a freighter and a warship lost in the chase view |
| `lane`, `gate` | Trade lane and jump gate from approach to release. `KIND=hole SYSTEM=Texas` takes a jump hole |
| `wing`, `convoy` | Two ships holding station on the pilot, and the pilot in formation on a freighter through a lane |
| `apron` | The Hearth arrival |
| `traffic` | A busy berth, then a ride beside three ships |
| `cargo` | A crate drawn aboard, then a glancing hit on a rock |
| `shop` | `SHOP=lantern`, `beckford` or `tobin` close-ups |
| `depot` | The Foundry depot from the torpedo launch through the breakup |
| a port key | Docking, berth and launch. `PORTS='key:System:Port;…'` adds ports |

`REEL_FPS` sets the rate. `--canvas` records the fallback renderer. `scripts/play/motion-spikes.mjs` reads the telemetry and lists jumps in speed, heading or roll.

## Inventory and defects

Ranked by how many players see each one.

| # | Sequence | Worst defects before | Change | State |
|-|-|-|-|-|
| 1 | Opening film at Haven Seven | Station separated into three clean parts with fire over them. Debris vanished. Escort fighters hung still. Rescue boat hovered in front of the wreck. Ships moved at constant speed and snapped between headings | New curved paths with eased speed and banking. Torpedoes accelerate and end on the plating. The station is cut into torn pieces which keep momentum, burn and trail smoke. The boat accelerates away with the wreck behind it. Radio times are unchanged | Fixed. The rescue boat now has the plated hull surface used by ships; its shape is unchanged |
| 2 | Any ship destroyed in flight | The hull vanished in one frame behind a stationary fireball | The hull breaks into tumbling pieces at its own velocity, for nine seconds. Fireball and sparks move with it | Fixed |
| 3 | Chase view on lanes and in cruise | The camera fell up to 94 units behind, then snapped back to 16 and out again on alternate frames | The camera rides with the ship and only trails by a limited distance (most 32, no jump over 0.5 a frame) | Fixed |
| 4 | Traffic and patrols | Ships turned flat, like cars | Hulls lean into turns by size and speed. Ships whose own controller sets the roll are untouched | Fixed |
| 5 | Player engines | Full plume while stationary or braking | The plume follows the throttle and takes a moment to spool | Fixed |
| 6 | Launch | The ship stopped for one frame when the pilot got control | The last frame flies its remainder | Fixed |
| 7 | Foundry depot breakup | Torpedoes hit, fires went out, the depot sat untouched for several seconds, then split into two clean halves | Each burst leaves a growing fire and smoke. Loose plating tumbles out of the break | Fixed |
| 8 | Seat press at Lantern | An untextured yellow box behind the press (the ore lift, without its ropes). The bent runner looked like the edge of the bench | The lift is left out of the close-up. The runner has painted hems and bolt slots, so its bow and its straightening can be seen | Fixed |
| 9 | Stone stage at Beckford | The stage snapped 45 degrees in a fifth of a second. The lamp switched in one frame | The stage starts, turns and settles in about 0.6 seconds. The lamp fades | Fixed |

## Chase view behind structure

Coming off a lane under a station, the chase lens could pass behind a beam and the pilot's ship dropped out of the picture. The lens now closes in to stay on the ship's side of any station, gate or rock, and eases back out at about 2.5 per second. It stops just outside the pilot's own hull, 5 to 7 m out depending on the ship, so only structure touching the hull can cover it. Recorded with the `lane` reel.

## Launch handover

The last frame of a launch covered only part of a frame's travel, so the ship hung for an instant as the pilot took over. The odd part is now shared over the last half second. Speed stays within 1 m/s of 35 m/s through the handover at 24, 60 and 144 frames per second, and the ship still ends at the berth exit.

## Looked at and left alone

| Sequence | Finding |
|-|-|
| Docking, berth and launch at Manhattan, Newark, Fort Bush, Norfolk, Platte, Crete, Willard and Prison Mitchell | Clean approach lines, no intersection seen. No jump over the limits in `motion-spikes.mjs` for the pilot's ship. Buffalo, Nago and a hydrogen fuel extractor were recorded in the second round with a pilot they admit |
| Jump gate and Texas hole | Continuous |
| Two wingmen in formation | They keep 50 to 90 m from the pilot. They now share the pilot's bank; before, they turned flat. In a tight turn the inner ship slides at up to 34 degrees to its nose, because it holds its slot |
| Formation on a freighter, through a lane | Spacing held. The pilot's ship enters the ring from the side as the freighter goes in |
| Hearth apron | The carts stand still. The clinic shuttle is the only moving vehicle. It banked out of its turn on half the circuit, which is fixed |
| Cargo pickup, glancing collision | Crate travels along the beam. The ship slides off the rock |
| Copperfield and Ember Rest landings and launches (published films) | Gear comes down before contact and the hull settles. At Ember Rest the ship holds off beside the tower for several seconds |
| Foundry rescue beacon, separator, valve gauge, projector ignition, Sable departure | No defect seen in eight frames from each published film. Not recorded again |

NPC ships still change speed at once at a lane ring, and when cruise is knocked out. In the Frostline recovery pursuit they reach cruise in about a second.

## Second round

| Sequence | Before | Now |
|-|-|-|
| Haven escorts | Out of view when Traffic Control says "Look behind you" | All three are in the picture from the cut at 13.65 s, 44 px wide and growing, with wing lamps lit until they join |
| NPC cruise | Full cruise speed in one frame, 1,118 m/s² | Four seconds to spool up, braking by distance. 171 m/s² at most, 285 on short legs. Arrival times within 0.3 s |
| Docking from the side | Up to 364 m/s². At an extractor the ship darted across at 133 m/s and left the picture | 132 m/s² at most over 888 starts at every fixed berth. The extractor arc peaks at 54 m/s. The slowest starts take up to 5 s more. The ship leans into the arc instead of crossing flat, and holds about 27 m/s to the berth where extractors and staged docks used to surge between 18 and 45 |
| Extractor fuel lines | The four lines began in open space below the belly | They start in a manifold fixed to the hull |
| Ships resting against a rock | A ship whose hull touched a rock stopped there for good. The cruise change made one patrol do it in 14 of 21 runs | It backs off and works round. 28 of 28 runs finished the circuit |
| Tool tin | Hasp stood out at 70 degrees | It drops and hangs. It overlaps the box by 1 mm at the pin, as before |
| Beckford clamps | One pad 2.7 mm inside the stone | 0.8 mm at most, of which 0.6 mm is the gasket giving |

## Cost

`scripts/play/frame-rate.mjs` counts real frames at wall clock speed. Both builds ran in turn on an M2 Max with the earlier build holding 60 in WebGL. Script time per frame is in brackets.

| Scene | Before | Now |
|-|-|-|
| Opening film, WebGL | 60.0 (0.6 ms) | 60.0 (0.9 ms) |
| Busy station, WebGL | 59.9 (6.3 ms) | 59.9 (6.6 ms) |
| Fight, WebGL | 60.0 (8.2 ms) | 60.0 (8.7 ms) |
| Opening film, Canvas | 38.5 (22.8 ms) | 38.4 (24.7 ms) |
| Busy station, Canvas | 41.0 (19.9 ms) | 39.2 (21.0 ms) |
| Fight, Canvas | 32.6 (27.7 ms) | 30.8 (29.4 ms) |
| 844 by 390, WebGL, all three | 59.9 to 60 | 59.9 to 60 |
| 844 by 390, Canvas: film, station, fight | 38.9, 50.1, 41.4 | 41.2, 49.7, 40.1 |

The fight loses a ship every four seconds. Recorded one frame at a time on the quiet machine, the Canvas opening costs 28.5 ms against 27.4 ms. The 42.7 ms noted in the first round came from a machine at a load of 40 to 100. The heaviest stretch, 30 to 45 s, is cheaper than it was. The stretch after the breakup costs more, because the wreck stays in view.

## Third round: lane exits

A lane used to let go at 60 m/s with the throttle open, whatever lay ahead. Thirteen routes had something on that line within 2 km. They now slow the ship to 20 m/s inside the lane and release it with the throttle closed. It comes to rest 2 to 9 m further on, depending on its mass:

- Manhattan to Detroit Munitions, and West Point to Cresset Relay
- Pueblo to Denver, both ways
- Leeds gate to Waterloo, Dublin gate to Waterloo, and Waterloo to Dublin gate
- Blackwater to New London gate, Honshu gate to Shinagawa, Yukawa to Kansai, Hudson gate to Wetterstein
- Stuttgart to Baden-Baden, both ways
- Texas gate to Atka, where the ship flew into the planet's burning air

The room is measured with the pilot's real hull against the real hulls ahead, each time a lane is boarded, so a moved station needs no list. Some rock fields are laid out only when the ship gets there. The lane looks again at release, and closes the throttle if rock has appeared. That happens on the inbound lane in Alaska. Every other lane keeps its speed, throttle and ride time.

All 202 lanes, in both directions, were flown hands off for 30 s after release with passing ships removed. One contact remains. Near the Cambridge gate in Omega-3 a drifting pebble of ice 1.5 m in radius nudges the hull without damage. Beyond 30 s or 2 km nothing was checked.

The docking collars at Haven have 24 sides instead of 12, and the hull of the fuel extractors 32 instead of 16 when seen from within 2.4 km. The freighter keeps its octagonal hull: it is the plated body shared with other ships, and its panels are fitted to the eight faces.

Frames per second at 1280 by 720, before and after the rounding, on a machine at a load of 32 to 49:

| Scene | Before | After |
|-|-|-|
| Opening film, Canvas, two runs each | 36.7, 36.3 | 36.0, 34.8 |
| Extractor, Canvas | 58.9, 58.6 | 57.8 |
| Both, WebGL | 60 | 60 |

The second Canvas film run after the change had the highest load. A first version of the collars cost 3 frames a second, so the faces nobody can see were taken out. The Haven hub now has 2% more triangles than before.

## Tests

`tests/motion-flight.test.mjs` is new. It covers the chase distance, the chase view behind a rock, banking, hull pieces and drive power. `tests/haven-opening.test.mjs` now sweeps the curved paths with real attitudes, because the old test assumed straight lines, and has two new tests for acceleration and for torpedo contact.

The opening film, a ship loss, the depot and the Beckford stage were also recorded in the Canvas fallback. The depot ran at a median of 75 ms of script per frame there, and 21 ms in WebGL. Lanes, ports and the other close-ups were recorded in WebGL only.

## Not checked

- The video reviewer watched three second-round films: the extractor docking, the wing and the Haven escorts. It then ran out of quota again. Its flat docking turn, surging approach, unbanked wingmen and floating strut were confirmed and fixed. Two claims were wrong: the escorts are level only at the instant their turn reverses, and no seam shows in the nebula. Its complaints about angular models at close range (the extractor, the Haven bay rings and the freighter's nose) are fair. The third round rounded the first two.
- Gates, the jump hole, the battleship, Buffalo, Nago, the tin and the Beckford stage were judged from frames and telemetry only.
- A real phone. The phone rows above are a phone-sized window on a desktop processor.
