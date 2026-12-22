# Story coverage

**Goal** Finish both original campaigns and their consequences in free flight. Check artwork, models, motion and playability across all parts of the game, including optional stories and repeat visits. Track incomplete checks as open work. See the [Hearth and story review procedure](HEARTH-RELEASE.md).

Use Node 22 at the repository root. Run the first command for a chapter inventory and the second to exercise progression. The third command joins an existing [Chrome pilot](../scripts/play/campaign-driver.mjs) run to the current game. Give it the run’s `ledger` subdirectory.

```sh
node scripts/play/story-coverage.mjs
node scripts/play/story-coverage.mjs --walkthrough
node scripts/play/story-coverage.mjs --ledger "$run/ledger" --json
node --test tests/story-coverage.test.mjs
```

## What the checks establish

The December 21 inventory covers 121 orders and 46 landings in The Hollow Choir, plus 40 orders and eight landings in The Second Register. Rebuild the inventory after each change. The JSON includes each order’s zero-based index, the original order used by the driver, its display text, system and any named berth. It also lists images, fitted roles, hull IDs, unmatched scene cues and outstanding steps for any supplied chapter ledger.

- The game VM loads the scripts from `index.html`. Each order starts with an independent pilot at the specified mission step. The audit resolves the order, checks connectivity from the previous order through the system graph and spawns the world at each landing. It asks the game for the actual named dock target, including temporary carriers. Player knowledge, travel time and story permissions need a continuous pilot check.
- For each independent earnings interval in The Hollow Choir, the audit adds synthetic credits to land one credit below the required gain in net worth. It checks that the dispatch stays locked, then adds the final credit and checks for release. Zero indicates no required gain. Verify earning that money during normal play and receiving the actual invitation separately.
- The audit loads the starting hull and models declared directly on orders. It installs the four standing motor pool rigs and the Lantern lookout through the runtime loader. The seated handover has its own compressed package. The audit unpacks it with the live loader, checks the two UV maps and textures, stages the start, frame 114½ and the release, and collects the rig matrices sent to the mesh renderer. The JSON records both actors’ revisions, vertex and triangle counts, and texture paths. Inspect the full animation separately. It checks the WebP containers for their atlases, key illustrations and room table entries. Add any bespoke views to the `plates` list when a room bypasses those tables. An image count may include only the hull texture, particularly in The Second Register. For each backdrop the JSON gives the encoded width, height and estimated scale to cover 1440 × 900 at 1× pixel density. A value above 1 flags possible upscaling for inspection. The actual crop, browser zoom, screen density and runtime resolution can differ. A dash in the cast column means there is no fitted actor check for that chapter.
- Script cues cover only scene introductions and outros. Missing mappings appear in JSON. Broken references to mapped clips fail the check. Use [voice coverage](../scripts/audit-voice-coverage.mjs) for a separate dialogue inventory and listen through overlaps, interrupted lines and save restores.
- The optional [walkthrough](../tests/game-campaign-walkthrough.test.mjs) drives both campaigns through the runtime mission handlers. It checks chapter increments, completed step totals, rewards and the cleared mission. It advances scenes, supplies credits, bypasses incoming damage and moves the ship directly in parts of the flight. A pass applies to the two scripted paths.
- The Chrome driver covers The Hollow Choir. A matched row has the current story key, step kind and order text. Jobs and unfinished rows do not count. A dynamic or revised order can differ from the base text. Inspect `changed`, `unfinished` and `unobserved` in the JSON alongside the run’s anomalies and exceptions. A missing ledger is shown as a dash. No version or visual approval is inferred from matches. Keep the build revision with the run and recapture after edits.

## Remaining review for every chapter

Start with the [continuity notes](CAMPAIGN-CONTINUITY.md) and [campaign review](CAMPAIGN-REBUILD.md). Check the last conversation of the preceding chapter, the new invitation, the first actionable order and what happens if Rook refuses, fails, detours or reloads. Follow the actual controls until the next handoff. Confirm the pilot can see the reason, destination, required action and result. Check consequences on a return visit, including independent flight after the ending.

For each visit and flight, compare actual frames against the art at full display size. Review the complete motion between frames, speech, gaze, hand contact, equipment, silhouette, shadow, camera and transition to controls. Include the alternate branch, software rendering, WebGL and a landscape phone. Use the [cast inventory](https://github.com/infinite8looper/rook-meridian/blob/expansion/beams-and-discoveries/docs/CAST-APPEARANCES.md) and [flight checks](https://github.com/infinite8looper/rook-meridian/blob/expansion/beams-and-discoveries/docs/FLIGHT-ANIMATION.md). Keep shot IDs, the saved pilot, choice, build revision and unresolved issues beside the review. Outside the two campaigns, independent stories, contracts and ambient traffic still need separate runs.
