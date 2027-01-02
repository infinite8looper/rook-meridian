# Keyboard: number row instead of function keys

January 2, 2027. Branch `keys-regular`.

## What changed

- 1 Go To or Track, 2 Dock or Jump, 3 Formation, 4 Change view. Code and saved key maps still say `F2`–`F5`, which name the controls. `numberSeats` in `src/input.js` maps the digits to them. F1–F8 still work and are never shown.
- The order plate asks for Enter on Go To, Dock and Formation orders. Its tooltip and the Orders page read “[Enter] or [1] to track”.
- Shift+1–9 arms or stands by a hardpoint: guns first, then turrets, in the order of the weapon list and the number pad. Nine is the most any hull has. Numpad digits and backquote with a digit still fire one mount.
- Esc returns the helm, then pauses. On a lane that will not let go, a second Esc within five seconds of game time pauses. In a jump tunnel the first Esc pauses. F1 used to be the only way.
- 7 jettisons and 8 declines during a police cargo demand.
- Keys in running text print in square brackets on a keyboard: “Objective [N] → Dock [2]”. `flightHint` does this for raw hints, `keyCue` for one key. Keycaps, tables and `aria-keyshortcuts` use the bare label from `pilotKey`. Touch wording is unchanged, and controller text no longer lets a function key through.

## Found on the way

- Contract briefs, the pause page, the “Flight log restored” call and the order plate's screen-reader text showed raw key codes. They now go through the renderer.
- On touch, “Sector F4” would have become “Sector Formation”. Chart sectors are now left alone.

## Known limit

Shift also runs the afterburner. Holding Shift to boost and pressing 1 toggles gun 1 instead of giving an order, and the plate says so (“Gun 1 · standby”). Tab boosts without that conflict.

## Checks

- `tests/number-row-keys.test.mjs`: mapping, aliases, chords released in either order, saved maps, Esc, police answers, bracket rendering.
- `tests/function-key-cues.test.mjs`: every saved order and every chapter's pages on keyboard, touch and controller.
- `node scripts/play-driver.mjs --scenario scripts/play/key-cues.mjs --output <dir>`: the same in Chrome with real key events and canvas lettering. `ROOK_KEY_STEP=1` opens every saved order.
