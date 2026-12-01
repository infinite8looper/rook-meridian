# Rook Meridian handoff

## Goal

Build an expanded, browser-playable Freelancer successor on GitHub Pages. Preserve the original campaign’s full sequence of play, travel, character development, decisions, services and progression with renamed original content. New ships, items and missions expand that baseline. The goal remains open. [Feature audit](FEATURE-PARITY.md) · [Campaign and timestamped playthrough comparisons](CAMPAIGN-REBUILD.md)

## December 1 checkpoint

The public release immediately preceding this session was `c57cbc1`. The rebuilt campaign reaches the physical sphere assault, city hypergate, pardons and Hearth reunion. A pilot can launch again after the ending. The audio library contains 1,316 prerecorded lines. The project has 59 purchasable hull definitions.

The current work addresses forward motion through the Frostline gate, alignment from either face, and ship-specific instrumented cockpits. The gate uses its physical plane normal, matches the chase camera to the final run, and reveals the fog at the threshold. The ship, fitted equipment and exhaust remain visible during transit. The six-second clip in the README is an actual in-game capture.

## Work queue

1. Verify each ship’s cockpit fit, legibility, animated controls, radio and instrument pages during flight, combat, docking and launch. Verify the perspective fit on both renderers and across window sizes. Continue matching the quality of the opening art in exterior models, materials, moving equipment, animations, HUD and menus.
2. Replace radial station berths. The player currently docks along a vector from the station center toward the requesting ship. Give the player and NPCs the same fixed physical port and queue, align before crossing, keep the intended view through the handoff and use the actual hull and bay for collision. Add distinct planetary docking rings. Check approaches from every side, queued traffic, manual flight and collision avoidance.
3. Compare flight distances, dimensions, travel times, mission timing and traffic with the reference footage. Track elapsed seconds per leg. Reflight every campaign chapter in order at normal speed with one saved pilot, including optional conversations, independent work, consequences, failure, reload and the post-story return. Record missing events and expand them.
4. Continue original systems and content coverage against the feature audit. Priorities include authored NPC tactics, full-shape collision and autopilot avoidance, hardpoints and moving equipment, broader jobs, ships, weapons, tractor/weapon beam variants, artifacts, economy and exploration. Multiplayer remains open.
5. Continue station, planet and system variety, subtle live surfaces, exterior views consistent with each location, cinematic lighting, animation and sound. Listen through the prerecorded cast in context. Compare system and room scores, conflict entrances, weapons, engines, jumps, missiles and explosions at play volume. Retain the reported anatomy repairs in the visual review.
6. Keep the README, controls, real screenshots, playable Pages deployment and reference media current with each accepted milestone.

## Resume

Use the `expansion/beams-and-discoveries` branch. Check the working tree and remote refs first. Run `npm test` and `npm run build`, then serve the checkout with `npm run preview`. The site uses relative URLs. Compare browser behavior with graphics acceleration enabled and disabled. The preview and QA browser can be restarted after sleep. Preserve the two local voice audition WAVs and the unrelated README whitespace edit.

## Instrument and sky follow-up

The first resumable GitHub checkpoint for this work is `018eb24`. The subsequent fitted-deck change replaces the preliminary side panels with three recessed screens painted into each cockpit. Each screen uses measured four-corner perspective mapping for live content and pointer hits. The metal rail beneath the center screen carries the six movable maneuver switches, lit indicators and engraved symbols. F5 returns to the chase HUD. The main instrument uses the actual current hull mesh. Dedicated ships also read their relevant operational data, including race telemetry, towing or liquid cargo.

The Choir city screenshot is a live flight capture from the sphere campaign, not a backdrop file. The renderer combines the panoramic structure with a smaller-scale district texture, including the view through the breached aperture. The live gate clip was checked by tracking 414 fog patches across consecutive frames. Of those, 411 moved outward and the median shift was seven pixels per frame at 1152 × 720.

For browser regression checks, start a dedicated headless Chrome with a temporary profile and remote debugging on port 9226, then run `node scripts/browser-smoke.mjs` and `node scripts/browser-smoke.mjs --canvas` against the preview. `ROOK_CDP_URL` and `ROOK_PREVIEW_URL` can point to a different QA browser or to Pages. The checks cover the projected switch hit area, mode state, the weapon panel and returning to the chase HUD.
