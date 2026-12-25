# Task guidance

The player should always be able to answer two questions from the ship's own displays. What am I doing? What do I press or do now?

December 24, 2026. The first slice covers the Choir gunboat fight, from the first contact through the landing at Juniper Beacon. Every other mission still uses the older Orders card.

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
| Stations | Not sampled in frames. Check these first in the rollout. |

## The model

`currentTask()` in [task-guidance.js](../src/task-guidance.js) returns one task, or nothing. The order plate, the Orders page and the lit switch all read it, so they cannot disagree.

| Field | Meaning |
|-|-|
| goal | The current task in a few words. It stays put while the action changes. |
| state | act, hold, wait or danger |
| action | A verb, an object and a command. The command names a row in `taskCommands`. |
| progress | A count, range or time |

Each mission adds one source function to `taskSources`. It reads live flight and mission state and stores nothing.

**Priority** Danger replaces the action and keeps the goal underneath. It is limited to hazards the pilot can end with one control: a hull or shield under 30% with supplies aboard, and guns that have run out of charge while the trigger is held. With no supplies the task keeps the plate.

**Completion** The next order appears at once. The line under it reads “Done:” and the finished goal for 1.8 seconds.

**Nothing to press** The plate says what is happening and how long it will take, such as “Hold course on autopilot” and “about 2 min”. It shows no keycap.

**Blocked actions** When a key press changes nothing, the game's own reason replaces the goal line for its usual 2.6 seconds. When the command works, the order itself changes and the confirmation is not repeated. Unrelated news, such as loose ore, waits until nothing is being asked.

**Controls** The keycap follows the last input used: keyboard, controller or touch. On touch it reads TAP or HOLD and the plate is the button. Holding it fires, as J does. The game has no key remapping. If it is added, `taskCommands` is the only place the plate reads keys from.

**Speech** Calls keep the centre screen. The plate is separate, so a long call cannot cover the task.

**Free flight** With no mission source the plate is absent. When the rollout reaches it, a plotted course should use the same plate. With no course, the plate should stay dark and the Contacts control should be the only suggestion.

## Where it lives

**Forward seat** A recessed plate on the glareshield, directly under the window and above the centre screen. It is the closest metal to the sight and does not enter the aiming area. It banks with the seat. The matching switch on the rail lights amber.

**Look-behind seat and outside view** The mode rail, the order plate and the call form one console at the top edge. Ship status sits in the lower left corner, target and weapons in the lower right. On a landscape phone the rail stays at the foot of the view for thumbs, the location title is dropped and weapons stay under Controls.

**Material** The bezels are cut from each hull's own cockpit plate, so a Lintel and a Waylark have their own metal. Amber means act. Green means an engaged mode or a held action. Grey means wait. Red means danger. Only the lamp on the plate pulses, and it holds still when reduced motion is requested.

The projector still passes in front of the instruments, as requested earlier. It is thinned over the screens in the look-behind seat because its scale arcs crossed the text there. This is painted into the projector canvas. A stylesheet mask was tried first and appeared to lower the frame rate.

## Studies

Three studies were made from in-game frames before styling. Prompts and the parts used are in [docs/reference/task-guidance](reference/task-guidance).

## Rollout order

1. Free flight, plotted courses, docking and jumps, because they appear between every mission.
2. The remaining classic chapters, then the Register chapters, then optional contracts. Each existing `…Orders()` and helm control pair becomes one source.
3. Mining, salvage and tractor work, which currently rely on notices that last 2.6 seconds.
4. Cutscenes and station rooms. They need the same keycap on Next, Skip and the primary button.

Remove the older Orders card, helm button and red contact bar once every source has moved.

## Known limits of the slice

- The plate positions for the hauler and scout cockpits were measured from their artwork and have not been checked in flight.
- Holding J after the last ship is lost still shows “RELEASE J · TRACK LOST” at the sight while the plate gives the next order.
- On a phone in the outside view, the top console can cover the marker of a target in the upper left corner.
- Frame rate was compared only on a busy machine, where the old and new HUD differed by less than the noise. Repeat it on an idle one.

## Checking it

```
AMBER_PILOT=save.json node scripts/play-driver.mjs --scenario scripts/play/task-guidance.mjs --output /tmp/frames
```

Add `ROOK_PHONE=1 ROOK_TOUCH=1` with `--width 667 --height 375` to follow the plate with a finger alone. Add `--canvas` for the software renderer. The save must be from the flight home with the power cell. `tests/task-guidance.test.mjs` covers the order at each step, danger, the three input types, refusals and the landing.
