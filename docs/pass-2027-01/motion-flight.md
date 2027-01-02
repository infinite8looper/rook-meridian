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
| `lane`, `gate` | Trade lane and jump gate from approach to release |
| `traffic` | A busy berth, then a ride beside three ships |
| `cargo` | A crate drawn aboard, then a glancing hit on a rock |
| `shop` | `SHOP=lantern`, `beckford` or `tobin` close-ups |
| a port key | Docking, berth and launch. `PORTS='key:System:Port;…'` adds ports |

`REEL_FPS` sets the rate. `--canvas` records the fallback renderer. `scripts/play/motion-spikes.mjs` reads the telemetry and lists jumps in speed, heading or roll.

## Inventory and defects

Ranked by how many players see each one.

| # | Sequence | Worst defects before | Change | State |
|-|-|-|-|-|
| 1 | Opening film at Haven Seven | Station separated into three clean parts with fire over them. Debris vanished. Escort fighters hung still. Rescue boat hovered in front of the wreck. Ships moved at constant speed and snapped between headings | New curved paths with eased speed and banking. Torpedoes accelerate and end on the plating. The station is cut into torn pieces which keep momentum, burn and trail smoke. The boat accelerates away with the wreck behind it. Radio times are unchanged | Fixed. The rescue boat model is still plain |
| 2 | Any ship destroyed in flight | The hull vanished in one frame behind a stationary fireball | The hull breaks into tumbling pieces at its own velocity, for nine seconds. Fireball and sparks move with it | Fixed |
| 3 | Chase view on lanes and in cruise | The camera fell up to 94 units behind, then snapped back to 16 and out again on alternate frames | The camera rides with the ship and only trails by a limited distance (most 32, no jump over 0.5 a frame) | Fixed |
| 4 | Traffic and patrols | Ships turned flat, like cars | Hulls lean into turns by size and speed. Ships whose own controller sets the roll are untouched | Fixed |
| 5 | Player engines | Full plume while stationary or braking | The plume follows the throttle and takes a moment to spool | Fixed |
| 6 | Launch | The ship stopped for one frame when the pilot got control | The last frame flies its remainder | Fixed |
| 7 | Foundry depot breakup | Torpedoes hit, fires went out, the depot sat untouched for several seconds, then split into two clean halves | Each burst leaves a growing fire and smoke. Loose plating tumbles out of the break | Changed |
| 8 | Seat press at Lantern | An untextured yellow box behind the press (the ore lift, without its ropes). The bent runner looked like the edge of the bench | The lift is left out of the close-up. The runner has painted hems and bolt slots, so its bow and its straightening can be seen | Fixed |
| 9 | Stone stage at Beckford | The stage snapped 45 degrees in a fifth of a second. The lamp switched in one frame | The stage starts, turns and settles in about a second. The lamp fades | Fixed |
