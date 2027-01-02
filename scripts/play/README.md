# Play driver

`scripts/play-driver.mjs` plays the game in headless Chrome with real input. The game's own
`requestAnimationFrame` loop runs at wall-clock speed; keyboard and mouse events arrive through CDP
`Input.dispatchKeyEvent` and `Input.dispatchMouseEvent`, so the game's real `keydown`, `keyup`,
`pointerdown`, `mousedown` and `wheel` listeners fire. Nothing calls `updateFlight()` by hand.

```
node scripts/play-driver.mjs --scenario scripts/play/basic-flight.mjs --output <dir>
node scripts/play-driver.mjs --scenario scripts/play/basic-flight.mjs --output <dir> --canvas
```

Options: `--canvas` (Canvas 2D fallback), `--software` (SwiftShader instead of hardware GL),
`--width 1440 --height 900`, `--max-seconds 300` (aborts a hung run), `--output <dir>`.
`CHROME_BIN` overrides the browser. Node 22 or later, no npm dependencies.

Set `ROOK_CPU_PROFILE=1` for a separate diagnostic flight. Chrome writes
`browser.cpuprofile` into the scenario output directory. Inspect the file
in the Performance panel. Measure frame rates on a second run with sampling
off. Keep the pilot, renderer, viewport and route the same.

### Film the people in a live scene

`cast-studio.mjs` keeps one Chrome open with the game loaded. `cast-film.mjs` takes films and stills from it, and `cast-portraits.mjs` takes faces. Each scene is drawn by the game's own render call, and a film has the recorded voices under it. The commands, scene names and joint measurements are in [the cast notes](../../docs/pass-2027-01/motion-cast.md).

### Check cockpit interference

Run `node scripts/play-driver.mjs --scenario scripts/play/projector-bands.mjs --width 1440 --height 900 --output dist/review/check-bands`. Repeat with 390 × 844 in a separate output directory. The scenario takes the live windshield ink in both seats, adds stripes to expose any gaps, and compares all 128 scan addresses against the unculled effect at that viewport size. Use normal motion settings so interference is enabled.

### Compare the service door and fly a patrol search

Use a freshly generated [two-camera study](../../docs/SENET-DOOR-STUDY.md) served on localhost. The comparison driver opens the recorded game, checks the frame links and writes the crop measurements and listener checks to `stance.json`. Repeat at 390 × 844 with a fresh output directory to exercise touch controls.

```sh
SENET_REVIEW=http://127.0.0.1:8942/review/dec13-door51/ \
 node scripts/play-driver.mjs --scenario scripts/play/senet-frame-review.mjs \
 --width 1440 --height 900 --output dist/review/check-door
```

Change the URL to the new capture for each take. This checks each crop against the door51 measurements and the original painting. To compare two saved runs, use `node scripts/compare-door.mjs current/stance.json previous/stance.json`. A nonzero exit calls for inspection. Keep both recordings until the change has been reviewed.

Start [the search](../../docs/CAMPAIGN-REBUILD.md#two-empty-seats-at-brass-spire) at the issuing bar with a patrol receipt. Use a copy of an earned pilot. For a known clear recorded loss, set `EXACT_SEARCH_FIX=1` to require exact coordinates. Leave it unset for practice, older saves or sites where terrain forces the marker away from the recorded loss. A long sweep through rocks can take more than five minutes.

```sh
AMBER_PILOT="$REVIEW/checkpoints/spire-filed.json" EXACT_SEARCH_FIX=1 \
 node scripts/play-driver.mjs --scenario scripts/play/relief-search.mjs \
 --max-seconds 780 --output dist/review/check-search
```

For the dense basalt crossing at Brass Spire, add `TRACE_SEARCH_LEGS=1` to the command. Start before the first reading. The driver samples the flight once per animation frame on both suggested legs. It reports the smallest gap between the ship's bounding sphere and nearby planets, stations or rocks, including newly loaded basalt. Only use the trace for local, uninterrupted flights. The check does not model every hull fitting or test other pilots’ routes. The controlled layout in `tests/relief-search.test.mjs` uses registry 85, a first Cinder letter and recorded coordinates [3900, -400, 460].

Each run starts its own static server on an ephemeral port and its own Chrome with
`--remote-debugging-port=0` and a temporary profile, so several runs can share a machine. Chrome, the
server and the profile are removed on success, error, timeout, SIGINT and SIGTERM.

Write output outside the repository (screenshots and logs are not committed).

## Scenarios

A scenario is a module that exports `default async function(play)` and optionally `name`.

|File|What it does|
|-|-|
|`basic-flight.mjs`|Free Flight with no staging: throttle (W, S, wheel), steering drag, guns (right button, J), afterburner (Tab), cockpit, rear and chase views (V, F5). Asserts telemetry changed after each input.|
|`staging-check.mjs`|Proves every helper in `staging.mjs`, then checks R, T, Q, Y, H, G, F, B and U with real keys, and round-trips a pilot record through `play.loadSave()`.|
|`weapon-views.mjs`|Fires a projectile gun and the four beam families at a parked target with the right mouse button in cockpit, chase and both look-back views, then recovers canisters with B and Shift+B in each view.|
|`turret-view.mjs`|Fits a turret hull, enters the turret view with U, swings the camera by keeping the cursor on targets astern, abeam, ahead and below, and fires a projectile turret and a beam turret.|
|`weapon-salvage.mjs`|Destroys weak raiders with gunfire until one drops its gun, flies to it with W, recovers it with B, jettisons the spare from the pause menu's cargo manifest with real clicks and recovers it with Shift+B.|
|`cover-fire.mjs`|Parks a live hostile behind a station and behind asteroids, fires a beam and a projectile gun into the cover, strafes out with D, steers onto the target with the left button and fires again.|
|`task-guidance.mjs`|Follows the order plate through the Choir gunboat fight and the flight home, with keys or with touches on the plate. Saves the forward, look-behind and outside views at each stage. Set `AMBER_PILOT`. See `docs/TASK-GUIDANCE.md`.|
|`task-follow.mjs`|Plain Node. A pilot who does only what the order plate says flies every job or story step. Arguments: `jobs`, `register` or `classic`, then a range.|
|`task-phases.mjs`|Plain Node. Prints the plate for 319 saved story orders. `record` plays the campaign and saves them again.|
|`task-tour.mjs`|Stages sixteen kinds of flight, from a dock run to mining, and captures the order plate in all three views. `TOUR=dock,mining` picks stops and `SHIP=hauler` or `SHIP=scout` changes the cockpit.|
|`key-cues.mjs`|Presses the number row, its chords, the function-key aliases and a remap, then reads every text and canvas label over the saved orders for a function key.|
|`task-fit.mjs`|Prints every order the task census meets on the real plate and fails if one is cut. `TASK_LINES` names a file that keeps the census between sizes.|
|`port-tour.mjs`|Stages station rooms and a scene and captures how each marks the next step.|
|`story-transcript.mjs`|Writes what a player sees and hears, in play order, one text file per chapter. `--slot classic` takes about seven minutes, `--slot register` about twenty seconds. `--flow` leaves out what only the Mission desk, Pause and the log show. Give `--out` a directory outside the repository.|
|`cold-read.mjs`|Gives each chapter of a transcript to a reader who has never seen the game (`--reader codex` or `--reader agy`) and counts the questions about who, why and what for that the text does not answer.|

## The `play` object

|Call|Purpose|
|-|-|
|`evaluate(expr)`|Run page-side source. For staging a scene and reading state only.|
|`stage(fn, ...args)`|Serialise a function, call it in the page with JSON arguments.|
|`freeFlight()`|Real click on Free flight from the home screen, wait for a steady frame rate, return the measured rate.|
|`loadSave(objOrPath)`|Store a pilot record (`{format, pilot}` as written by Export pilot, or a bare pilot) and start that slot through the game's menu. The record must pass the game's `validPilotRecord()`.|
|`clickSelector(css)`|Real mouse click on the centre of an element.|
|`keyDown(code)`, `keyUp(code)`|One key event. `code` is a DOM code such as `KeyW`, `Tab`, `F5`, `ShiftLeft`, `Numpad1`. `key` and `windowsVirtualKeyCode` are filled in.|
|`tap(code, holdMs=60)`, `hold(code, ms)`|Press and release.|
|`chord([codes], holdMs)`|Press several keys together, for example `['ShiftLeft','KeyB']`.|
|`mouseMove(x, y, {steps, ms})`|Move the pointer, optionally in steps over a time.|
|`mouseDown(button)`, `mouseUp(button)`|`'left'`, `'right'` or `'middle'`. Held buttons are carried in later moves.|
|`click(x, y, button)`|Move, press, release.|
|`drag(x1, y1, x2, y2, {button, steps, ms, holdMs, release})`|Press at the first point and move to the second. `release:false` keeps the button down.|
|`wheel(deltaY, x, y)`|Mouse wheel.|
|`releaseAll()`|Release every held key and button.|
|`wait(ms)`|Wall-clock wait. The game keeps running.|
|`waitFor(expr, timeoutMs)`|Poll a page expression until it is truthy.|
|`shot(name)`|PNG of the viewport, `<output>/<name>.png`.|
|`sequence(name, count, intervalMs)`|JPEG frames while the game runs. Returns `[{file, label}]`.|
|`sheet(name, frames, {cols, width})`|One labelled contact sheet, at most 2400 px wide. Composed on a canvas in a second blank tab (this machine's ffmpeg has no `drawtext`).|
|`sample(label)`|Append a telemetry row to the log and return it.|
|`startSampling(hz)`, `stopSampling()`|Periodic samples during a fight.|
|`measureRate(ms)`|rAF callbacks per wall second and `simTime` seconds per wall second. Warns loudly when the game is not running in real time.|
|`note(text)`|Add a line to the log.|
|`errors()`, `assertNoErrors()`|Page exceptions and `console.error` calls captured during the run.|
|`log`, `output`, `width`, `height`, `canvas`|Run facts.|

`<output>/log.json` holds: `renderer` (`webgl` or `canvas`), `gl` (unmasked GL renderer string, whether it
is software), `chrome`, `fps` (every rate measurement), `warmup`, `warnings`, `notes`, `inputs` (every
input event with a millisecond timestamp), `samples`, `screenshots` (with capture time) and `errors`.

A telemetry sample holds: `t` (wall ms), `simTime`, `mode`, `view`, `rearLook`, `system`, `pos`, `vel`,
`speed`, `throttle`, `yaw`, `pitch`, `roll`, `boost`, `cruise`, `charge`, `engineKill`, `mouseFlight`,
`auto`, `hull`, `maxHull`, `shield`, `maxShield`, `energy`, `ship`, `missiles`, `mines`, `cm`, `bots`,
`bats`, `credits`, `kills`, `keys` (the game's own held-key set), `mouse` (the game's steer and fire
flags), `seen` (counts of trusted events the page received), `target` (`id`, `kind`, `name`, `display`,
`dist`, `hull`, `shield`, `faction`, `hostile`, `standing`), `counts` (`ships`, `hostiles`,
`hostilesNear`, `bolts`, `playerBolts`, `enemyBolts`, `missiles`, `mines`, `lures`, `loot`, `debris`)
and `hud` (`toast`, `notice`, `speedline`, `objective`, `targetPanel`).

Entity `name` values are the internal ids the game functions take; `display` is the name shown on screen.

## Staging helpers (`staging.mjs`)

These arrange a scene with the game's own functions. They do not press keys or advance the simulation.

|Helper|Purpose|
|-|-|
|`listSystems(play)`|Every system: `name` (the id to pass on), `display`, `house`, `links`, `ports`.|
|`listHulls(play)`|Every player hull: `id`, `name`, `role`, `weaponClass`, `mounts`, `turrets`, `hull`, `shield`, `speed`.|
|`listGuns(play)`|Every gun: `id`, `name`, `kind`, `tier`, `turret`, `damage`, `range`.|
|`listOrdnance(play)`|Launchers (`secondaries`) and the `mine`, `countermeasure` and `thruster` hardware ids.|
|`localFactions(play)`|The system's lawful faction, its rival and the player's standing with each.|
|`gotoSystem(play, name)`|Jump with the game's `arrive()`.|
|`placePlayer(play, {pos, yaw, pitch, speed, throttle})`|Position the player; cancels autopilot and cruise.|
|`clearShips(play, radius)`|Remove ships, mines, lures, loot and shots near the player for a quiet arena.|
|`setStanding(play, faction, value)`|Player standing with a faction (`<= -40` is hostile).|
|`spawnShip(play, {stance, faction, ahead, side, up, model, hull, shield, passive, target})`|`hostile` uses `makeEnemy()`; `neutral` and `friendly` use `add('traffic')` + `prepareNpc()` as the faction tests do.|
|`findShip(play, {stance, faction, kind, maxDist, target})`|Nearest matching live ship, or `null`.|
|`listShips(play, maxDist)`|Every live ship in range, nearest first.|
|`setTarget(play, id)`|Select a contact.|
|`giveShip(play, hull, {gun, turret})`|Change hull as the dealer's `purchaseShip()` does, then fill mounts through `refitBank()` and `refitTurret()`. `'best'` picks the highest tier the hull accepts.|
|`giveAmmo(play, {missiles, mines, cm, bots, bats, secondary, mine, countermeasure, thruster})`|Expendables and ordnance hardware.|
|`setCondition(play, {hull, shield, energy})`|Fractions of the maximum.|
|`spawnLoot(play, {kind, count, ahead, target})`|A repair-supply canister from `repairSupplyCanister()` for tractor checks.|
|`parkTarget(play, {at, ahead, side, up, passive, hull, shield, model})`|One hostile raider from `makeEnemy()` whose position and velocity are pinned, so it stays put and needs no lead. `passive:false` leaves its guns live.|
|`screenOf(play, id)`|Screen position of a contact (default: the selected target) in CSS pixels, for pointing the real cursor at it.|

A hostile from `spawnShip` closes at once and passes the player within about three seconds; `passive:true`
only stops it firing.

## Controls

Read from `keyFlight()` and the listeners in `src/input.js`, the held-key reads in `src/simulation.js`
and the Flight manual page (`manualPage()` in `src/interface.js`). Keys marked *checked* were driven with
real events by the scenarios above and the game state changed as stated.

|Input|Action|Checked|
|-|-|-|
|Left mouse button held + drag|Steer and aim (yaw, pitch). A plain left click selects the contact under the cursor.|steering checked|
|Right mouse button|Fire guns toward the cursor|checked|
|J|Fire guns|checked|
|Mouse wheel|Throttle up (wheel up) or down, 8% a notch|checked|
|W / S|Throttle up / down|checked|
|A / D|Strafe left / right||
|I / K|Lift up / down||
|Arrow keys|Yaw and pitch||
|Tab or Shift (held)|Afterburner|Tab checked|
|C, or Shift+W|Cruise engines on / off (1.75 s charge)||
|Z|Engine kill, inertial drift||
|Space|Toggle continuous mouse flight / free aim||
|F5|Cockpit / chase view|checked|
|V (held)|Look back (cockpit rear window, or chase camera reversed)|checked|
|U|Turret view on a hull with turrets; U again returns|checked|
|Q|Launch secondary (missile, torpedo, disruptor)|checked|
|H|Drop mine|checked|
|Y|Release countermeasure|checked|
|G|Nanobots (repair hull)|checked|
|F|Shield battery|checked|
|B|Tractor all loot in range|checked|
|Shift+B|Tractor the selected target only||
|R|Select the closest hostile|checked|
|T|Select the next contact|checked|
|N|Select the mission target||
|E|Use the target (approach, dock, interact)||
|F2|Go To the selected contact or Track a hostile vessel|Press again to release|
|F3|Dock with / transit through the selected port, gate or lane||
|F4|Join formation with the selected friendly ship||
|Esc|Cancel autopilot, cruise or transit; in manual flight, pause||
|F1|Pause||
|M or F6|Navigation chart||
|L|Sensor contacts list||
|/|Flight manual||
|O / P|Scan / hail the target||
|]|Flash the signal lamp||
|\\|Cockpit projector check||
|Option+1 to 9|Toggle a hardpoint, guns first, then turrets (Alt outside macOS)||
|Numpad 0 to 9, or backquote held + 0 to 9|Fire one hardpoint||

Outside flight: arrow keys move between menu buttons, Enter chooses, Esc goes back; in a cinematic Enter or
Space advances and Esc skips. Losing window focus pauses the game, so the driver enables CDP focus
emulation.

### Repeat an escort battle from an exported pilot

Use a campaign save made during the Bellwether defense, the ambush, the three
fighters at the hole, the Greyhaven examiners, Cobalt, the Drift blockade,
the Cedar gunboats or the Sundial fight. Run both checks on the same file.

```sh
node scripts/play/escort-check.mjs pilot.json --trace orders.json
node scripts/play/escort-check.mjs pilot.json --nearest --trace nearest.json
```

The first pilot checks Orders once per second and accepts an offered combat
lock. The second uses the game's nearest-hostile command alone, which can
still prioritize a mission contact. Both aim from the flight camera and use
the saved loadout. Compare hull, stores, surviving escorts and the next
order. The driver stops on interruption, advancement or a timeout (default
240 simulated seconds, adjustable with `--seconds`). Only advancement exits
successfully. An optional new trace file records each tick as
`[frame, commands, heldKeys, mouseX, mouseY]` at 30 Hz. Keep pilot and trace
files outside the repository.

This is a seeded Node VM simulation with temporary storage. The game handles
hits and casualties. It cannot verify browser input delivery, graphics or
sound. Use the browser driver for those checks. Repeating a single save
does not establish the overall difficulty of a mission.

### Reviewing a campaign flight

`--story-log` also writes `story-log.tsv`: one row for each call, caption, order, step, notice and film line, with the time it appeared. Radio rows give the distance to the nearest hostile ship. It takes a frame whenever a "Rook / Why" caption appears. `python3 scripts/play/story-log.py OUT/story-log.tsv` prints the file with the length of each entry; `--kinds`, `--width`, `--from` and `--to` narrow it.

`node scripts/play/compare-fight.mjs --repo <checkout>` runs 60 seconds of the chapter 12 colony fight without a browser. It prints the CPU time per simulation step and a hash of the final state, so two checkouts can be compared for speed and for the same result. `--fight lair` runs the way back from the lair in 12.2 instead, with about 50 hostile ships. The starting saves are `compare-fight-colony.json` and `compare-fight-lair.json`.

Open `review.html` directly from the output directory after `campaign-driver.mjs` finishes. Each numbered frame opens its original WebP. The caption gives the chapter, elapsed time when capture was requested and game mode. Report the run directory, frame number and what should change. For a motion problem include the surrounding frames and the last checkpoint before the problem.

The recorder builds this page only from successful captures during that run. A new run against current source or a fresh `--build` is required to see a code change. Keep one directory per run so older comparisons remain valid. These local review sheets are separate from the public gallery. See the [civilian crossing and escort flights](../../docs/CAMPAIGN-REBUILD.md#milos-clearance-and-the-weigh-house) for examples.

### Measuring generated fights and pay

These three run the simulation in Node, without a browser.

- `regional-survey.mjs` prints two Markdown tables. The first has each system's raiders against the ship planned for a first visit. The second has the range of terminal and board pay.
- `regional-duels.mjs` flies one raider or a wing of three in any system. Use `--pilot=typical` or `--pilot=loose` for a hand on the mouse and `--close` to keep the whole bank in reach.
- `contract-fights.mjs` signs real terminal or board bounties and flies them, with `--pilot=track` or a pointer pilot. `--kind=leader` and the other type names fly one sort of terminal job through its scans and pickups. It reports wins, time, lowest shield, hull, repairs and net credits a minute.

### Measuring the story's own fights

`story-fights.mjs` flies the authored battles in Node with a simulated pointer pilot. First capture the fights, one chapter per process so memory is released. Give `--campaign=register` for the second campaign, or `--collect=DIR,DIR` to take them from flown pilot saves.

```sh
node scripts/play/story-fights.mjs --capture=fights.json --campaign=register --only=6.
node scripts/play/story-fights.mjs --fights=fights.json --battle --approach --supplies --decoys --clip \
  --breakoff=1.5 --passes=450 --pilot=typical --runs=3 --hz=20 --limit=200 --only=6.0 --json
```

Each `--json` line holds one flight: result, time, lowest shield, hull, repairs used, and every enemy and friend with its hull and arrival time. A phase that ends by running away or by a scripted event can reach the time limit without being too hard, so check it against a flown game.

## Motion reels

`motion-reel.mjs` records ships, docking, lanes, wreckage and close-ups one exact frame at a time. `motion-spikes.mjs` lists jumps in its telemetry. `frame-rate.mjs` counts real frames in the opening film, at a busy station and in a fight. The reels and their options are in [the motion notes](../../docs/pass-2027-01/motion-flight.md).
