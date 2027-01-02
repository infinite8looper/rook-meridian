# Task guidance

The player should always be able to answer two questions from the ship's own displays. What am I doing? What do I press or do now?

December 24, 2026. The order plate covers all flight on both story branches, the posted contracts and free flight. Stations have an order screen in the header, and scenes mark their keys. The first section records what the game looked like before.

## What was wrong

Frames were taken from saved pilots in the forward seat, the look-behind seat (V) and the outside view (F5), at 1440 × 900 and 667 × 375, in WebGL and Canvas.

| Where | What the player saw |
|-|-|
| Forward seat | The port screen opens on Ship. The task and its key are on the Orders tab behind it. After the last Choir ship was lost, no screen showed a task at all. |
| Forward seat, during a call | The centre screen offered TARGET on the nearest hostile while Orders, unseen, asked for F2 on a different ship. Notices were discarded while anyone was talking. |
| Look-behind seat | The instruments left the cockpit and became translucent cards over the window. On a phone the task card was not shown at all. |
| Outside view | The same cards. On a phone the ship card covered the task card, and the call covered the middle of the view. |
| Wording | One action had three names on screen at once: Pursue fighter, Track and TARGET. Orders said “Aim and fire” while Track was steering and the control was J. |
| Look-behind seat, tracking | Orders said “Aim and fire”. Track cannot fire while the pilot is facing aft. |
| Touch | Prompts named keyboard keys. |

### The rest of the game

The opening moment of all 161 story steps was run through the shipped flight code, with the default ship of each campaign. Later moments inside a step were not sampled.

- In 114 steps the port screen opens on Ship, so the Orders card is behind a tab. In 38 of those the card also has a helm button that is hidden with it.
- In 49 steps neither the card nor a helm button names a control. Examples are “Fly to the navigation fix and monitor Kade’s channel” (classic chapter 3), “Intercept the Directorate heavy fighters with Mair” (chapter 4) and “7 hostile contacts” (chapter 5).
- Some hints are only a place name, such as “Shinkaku Station” or “Kyushu” in chapter 7.

These come from reading the code and from sampled frames, not from playing each activity through.

| Area | Gap |
|-|-|
| Free flight | “F3 to dock directly” is on the Orders card, while the screen opens on Ship. In the sampled frame nothing visible names a key. |
| Docking, mining, salvage, jumps | Prompts and refusals are mostly notices that last 2.6 seconds. |
| Cutscenes | Next and Skip scene show no key, although Enter advances the scene. |
| Orders text | 40 of 120 text-building functions for orders, hints and guides never name a key. |
| Stations | The next step was marked on some pages, with no key shown and no current task. |

## The model

`currentTask()` in [task-guidance.js](../src/task-guidance.js) returns one task, or nothing. The order plate, the Orders page and the lit switch all read it, so they cannot disagree.

| Field | Meaning |
|-|-|
| goal | The current task in a few words. It stays put while the action changes. |
| state | act, hold, wait, idle or danger |
| action | A verb, an object and a command. The command names a row in `taskCommands`. |
| progress | A count, range or time |

The functions in `taskSources` are asked in turn. Each reads live flight and mission state and stores nothing.

**Priority** Danger replaces the action and keeps the goal underneath. It is limited to hazards the pilot can end with one control: a hull or shield under 30% with supplies aboard, a homing missile with decoys aboard, and guns that have run out of charge while the trigger is held. With no supplies the task keeps the plate, and the goal line says what helps: under 30% hull it is “Break off and boost away (Tab)” with a hostile within 1,500 m, “Repair at” the nearest open port in free flight, or “Go on, but stay clear of fights” inside a story flight. A timed order keeps its own goal and shows only the hull reading. While a missile is homing with no decoys aboard the plate says “No decoys left”, and for three seconds after the last one is gone it says “Missile clear”. The computer’s spoken warning keeps the center glass only while a missile is homing, and never takes it from somebody who is speaking.

**Completion** The next order appears at once. The line under it reads “Done:” and the finished goal for 1.8 seconds.

**Nothing to press** The plate says what is happening and how long it will take, such as “Hold course on autopilot” and “about 2 min”. It shows no keycap.

**Blocked actions** When a key press changes nothing, the game's own reason replaces the goal line for its usual 2.6 seconds. When the command works, the order itself changes and the confirmation is not repeated. Unrelated news, such as loose ore, waits until nothing is being asked.

**Controls** The keycap follows the last input used: keyboard, controller or touch. On touch it reads TAP or HOLD and the plate is the button. Holding it fires, as J does. Options → Edit keys swaps bindings, and `taskCommands` resolves them through `pilotKey`.

On a keyboard the plate asks for Enter when the order is Go To, Dock or Formation. Enter always presses the plate. The direct keys are 1 Go To or Track, 2 Dock or Jump, 3 Formation and 4 Change view. They are in the tooltips, the manual and the Orders text (“Choir gunboat 1 · [Enter] or [1] to track”). Option+1–9 sets a hardpoint (Alt+1–9 on Windows and Linux). A digit pressed while Shift boosts gives its usual order.

**How a key is written** Mission code and saved key maps still name the helm controls `F2`–`F5`. Those are names of controls, and `numberSeats` in [input.js](../src/input.js) gives each its number key. The real function keys stay as aliases and are never shown. `flightHint` turns every key in running text into square brackets, `keyCue(code)` does the same for one key, and `pilotKey(code)` is the bare label for keycaps and `aria-keyshortcuts`. Write hints as before, such as `Objective (N) → Dock (F3)`, and pass them through `flightHint` or `controlText`. “Sector F4” is a place on the chart and is left alone. `tests/function-key-cues.test.mjs` opens every saved order and page and fails on a function key. `scripts/play/key-cues.mjs` does the same in Chrome, canvas lettering included.

**Speech** Calls keep the centre screen. The plate is separate, so a long call cannot cover the task.

**Fit** No order is cut off. The type shrinks first, to 10 px for the goal and 11.5 px for the action, or 10 px for the few longest names. On a phone's forward plate the reading goes next, because the marker repeats it, and a long goal takes a second line. The longest actions lose words there, such as “Join” for “Join formation with”. The whole order stays in the label.

**Free flight** With no course the plate suggests one step and keeps its lamp dark: tractor loose cargo in range, act on the selected contact, or open Contacts. A plotted course, an invitation or an offered control makes it an order again.

**Ranges** A bearing is given from the ship: ahead, astern, above, below, to port or to starboard. Distance that is running down reads “to go”. In a fight the reading also counts the hostiles, and how many of them the order needs.

## Where it lives

**Forward seat** A recessed plate on the glareshield, directly under the window and above the centre screen. It is the closest metal to the sight and does not enter the aiming area. It banks with the seat. The matching switch on the rail lights amber.

**Look-behind seat and outside view** The mode rail, the order plate and the call form one console at the top edge. Ship status sits in the lower left corner, target and weapons in the lower right. The location stands on its own small screen in the upper left corner. On a landscape phone the rail stays at the foot of the view for thumbs, the location is dropped and weapons stay under Controls.

**Material** The bezels are cut from each hull's own cockpit plate, so a Lintel and a Waylark have their own metal. Amber means act. Green means an engaged mode or a held action. Grey means wait. Red means danger. Only the lamp on the plate pulses, and it holds still when reduced motion is requested.

The projector still passes in front of the instruments, as requested earlier. In the look-behind seat it crosses the metal of the consoles faintly and stops at the glass, so no line runs through text. This is painted into the projector canvas. A stylesheet mask was tried first and appeared to lower the frame rate.

## Studies

Three studies were made from in-game frames before styling the flight views. Prompts and the parts used are in [docs/reference/task-guidance](reference/task-guidance).

## How each state gets its order

`updateHUD` records the mission's Orders text and the helm control it offers in `flight.order`. The sources in [task-sources.js](../src/task-sources.js) read that together with the objective contact and the helm. The first match below wins.

1. The Choir fight has its own source, because its phases need their own wording.
2. A launch, docking, lane, jump or berth queue. The pilot waits, or skips the launch or docking.
3. An attacker. Target, track, fire. An attacker interrupts a mission control only after a hit or once the pilot has targeted it. Escape legs and races are left alone.
4. The control the mission already offers. It keeps its own key if it has one. Enter presses the rest.
5. A plotted route in progress. Naming the far contact here would cancel the route.
6. The objective contact, by kind: port, gate, ship, wreck, cargo, beacon or asteroid. If the Orders text names a key for a ship or cargo, that key is used.

Enter always presses the plate, except when the plate asks for a held control. On a controller this is LB + L3.

A berth that refuses the pilot is not asked for again for 20 seconds. The plate offers Go to instead.

Steps that only ask the pilot to listen say “No key needed”.

**Stations** [port-guide.js](../src/port-guide.js) puts the task and the next step in the station header. Pages already mark one button as the next step, and Enter already pressed it. That button now shows the key. When a page has no such button, the header offers Launch, the concourse or Dispatch. Buttons at the shop counters are not presented as the task.

**Scenes** Next shows Enter and Skip shows Esc. Skip docking and Skip launch show Enter. On touch no key is shown, and the station order reads TAP.

**Notices on touch** `flightHint` swaps a key for the name of its switch under Controls, so “B to tractor” reads “Tractor all”. Initials such as M. Fenn are left alone. The flight manual opens on a touch edition when the last input was a finger.

**Open control page** The projection stops at the page, and at the order plate once the page has lifted it. Contact names and pitch marks keep off the plate in the forward seat. On a desktop the Ship and Target readers stand on the dash below the plate.

**Markers** In the outside view a target that falls under the overhead console is treated as out of view. Its arrow, name and range are drawn below the console.

The earlier Orders helm button and red contact bar are gone. The plate carries every control they offered, except that Esc, not a second press, releases a track.

### When the order and the scene disagree

The words of the order win over the nearest contact.

| The order | The plate |
|-|-|
| Wait, listen, stand by, hold at a place | `Hold position and listen`, until somebody hits Rook |
| Hold fire, or wait for a signal to attack | `Hold fire and listen` |
| Evade, stay mobile | `Keep moving to dodge fire`, with a strafe key |
| Break away from or stay clear of a ship | `Get clear of` her: W, or X when she is ahead |
| Stay with, follow or keep near someone | Join that ship's formation, then hold it |
| An approach whose hint names only Go To | Go To, never Dock |
| Freight under a destruction order | Scan an unread seal, then fire. Tractor only the protected case |
| A timed race | `Steer through the marked gate`. Go To would stop short of it |
| Cargo already on the beam, a survey scan running | Hold steady, with nothing to press |
| A port that refuses this pilot | Find a broker, or choose another port |

Chapter 8's yard signal stays on the plate until it is sent, whoever is nearby. A ship the story keeps afloat (`spentShip`) is not offered as a target once her hull can fall no further. Name a marker as a place, never as an instruction, because the plate puts “Go to” in front of it.

In port, `missingStores` adds “No shield batteries or nanobots aboard” and a Restock button to the task strip when a story fight is within the next three steps. It never holds back Launch.

A key that cannot act says why: helm keys in a trade lane, guns and missiles in cruise, a hail with nothing selected or during a call, and Enter while there is nothing to press.

## Flight keys and instruments

Options → Edit keys swaps keyboard assignments. Keep logical codes in mission decisions and in the simulator. Resolve the physical control once when displaying it with `pilotKey`, `taskControl` or, for legacy directions, `flightHint`. Keyboard input uses the inverse mapping and remembers the held action until release. Touch and controller prompts follow the current input device.

The strip shows hull, shield state, throttle and gun power. The Ship and Target readers use the fitted hardware and geometry in the current flight. Tap a number to inspect a part. Tracking a contact's part is a separate choice. The camera angle and selection survive a brief loss of fitting detail. The reader closes when the contact itself is lost.

## Known limits

- The census follows the opening of each step for a few seconds. It does not play each step to its end. `task-follow.mjs` does, but it aims for the pilot and ignores hits on Rook, so it tests orders and not difficulty.
- A held trigger can still show the release cue at the sight while the plate gives the next order. The sight uses the current binding.

## Checking it

Run `scripts/play/hud-systems.mjs` through the play driver to swap controls, drag the two models, check readings and cross sensor range. Set `ROOK_TOUCH=1 ROOK_PHONE=1` and pass `--canvas --width 667 --height 375` to use touch gestures and software rendering. Run the fit scenario below with `ROOK_SWAP=1` to check longer key names.

`tests/task-census-early.test.mjs` and `tests/task-census-late.test.mjs` fly to every story step and one contract of each posted kind, follow the plate, and fail if a step has no task, names no control, or names one that does nothing. Once Go To has brought the ship to a contact, the plate does not ask for it again there. If the gate or berth is shut, the goal line gives the game’s own reason. While the pilot waits at a marker, a count in the order (“1 of 3 evacuation boats through”) is shown as the progress. `tests/task-old-saves.test.mjs` flies the race and the siege from the records older saves hold. `node scripts/play/task-census.mjs` prints every row.

`tests/task-phases-early.test.mjs` and `tests/task-phases-late.test.mjs` open 319 saves, one for each order met in the campaign, and compare the plate with the order (`scripts/play/task-phase-rules.mjs`). `node scripts/play/task-phases.mjs` prints them. After adding or rewording story steps, `node scripts/play/task-phases.mjs record` plays the campaign again and rewrites `tests/task-phases.json.br`. The walkthrough settles some flights without flying them, so the script then flies those with the pilot from `task-follow.mjs` and keeps any earlier order the game still gives. `fill` runs only that second half.

`tests/task-follow.test.mjs` finishes three contracts and the depot attack by doing only what the plate says. `node scripts/play/task-follow.mjs jobs`, `register` or `classic` does the same for everything else and prints each order. It starts each step fresh, so a step that needs someone rescued earlier, such as Cinder 19 in 1/9, can wait forever there. `tests/task-controls-answer.test.mjs` checks that refused keys give a reason. `tests/task-purpose.test.mjs` checks that waiting steps say no key is needed and that the Choir targets say what breaking them does.

`tests/task-guidance.test.mjs` covers the Choir fight, danger, missiles, input types, refusals, mining and free flight. `tests/port-guide.test.mjs` covers the station header and scene keys.

`task-fit.mjs` prints every order the census meets on the real plate, in all three views, and fails if any text is cut. Run it at 1440 × 900 and, with the phone settings below, at 667 × 375.

Frames come from three scenarios for `scripts/play-driver.mjs`.

| Scenario | Shows |
|-|-|
| `task-tour.mjs` | Sixteen flight states in three views. `TOUR` picks states and `SHIP` picks the cockpit. |
| `task-guidance.mjs` | The Choir fight and flight home, from a save named in `AMBER_PILOT`. |
| `port-tour.mjs` | Station rooms and a scene. |

Add `ROOK_PHONE=1 ROOK_TOUCH=1` with `--width 667 --height 375` for a phone, and `--canvas` for the software renderer.
