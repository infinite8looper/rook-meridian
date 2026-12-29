# Story coverage

**Goal** Finish both original campaigns and their consequences in free flight. Check artwork, models, motion and playability across all parts of the game, including optional stories and repeat visits. Track incomplete checks as open work. See the [Hearth and story review procedure](HEARTH-RELEASE.md).

Use Node 22 at the repository root. Run the first command for a chapter inventory and the second to exercise progression. The third command compares [Chrome pilot](../scripts/play/campaign-driver.mjs) runs to the current game. Use one `--ledger` per campaign. The driver defaults to The Hollow Choir. Pass `--slot register` to fly The Second Register.

```sh
node scripts/play/story-coverage.mjs
node scripts/play/story-coverage.mjs --walkthrough
node scripts/play/story-coverage.mjs --ledger "$choir/ledger" --ledger "$register/ledger" --json
node --test tests/story-coverage.test.mjs
ROOK_REGISTER_FINISH="$register/checkpoints/last.json" node scripts/play-driver.mjs --scenario scripts/play/register-home.mjs --max-seconds 900 --output "$review/return"
```

## What the checks establish

The December 29 inventory covers 121 orders and 46 landings in The Hollow Choir, plus 40 orders and eight landings in The Second Register. Rebuild the inventory after each change. The JSON includes each order’s zero-based index, the original order used by the driver, its display text, system and any named berth. It also lists images, fitted roles, hull IDs, unmatched scene cues and outstanding steps for any supplied chapter ledger.

- The game VM loads the scripts from `index.html`. Each order starts with an independent pilot at the specified mission step. The audit resolves the order, checks connectivity from the previous order through the system graph and spawns the world at each landing. It asks the game for the actual named dock target, including temporary carriers. Player knowledge, travel time and story permissions need a continuous pilot check.
- For each independent earnings interval in The Hollow Choir, the audit adds synthetic credits to land one credit below the required gain in net worth. It checks that the dispatch stays locked, then adds the final credit and checks for release. Zero indicates no required gain. Verify earning that money during normal play and receiving the actual invitation separately.
- The audit loads the starting hull and models declared directly on orders. It installs the four standing motor pool rigs and the Lantern lookout through the runtime loader. The seated handover has its own compressed package. The JSON also lists each of the 11 story characters in fittedCast. It checks the full geometry and texture reference, then loads the lightweight triangle list against that exact model. The audit unpacks it with the live loader, checks the two UV maps and textures, stages the start, frame 114½ and the release, and collects the rig matrices sent to the mesh renderer. The JSON records both actors’ revisions, vertex and triangle counts, and texture paths. Inspect the full animation separately. It checks the WebP containers for their atlases, key illustrations and room table entries. Add any bespoke views to the `plates` list when a room bypasses those tables. An image count may include only the hull texture, particularly in The Second Register. For each backdrop the JSON gives the encoded width, height and estimated scale to cover 1440 × 900 at 1× pixel density. The story coverage test rejects a value above 1 for these inventoried plates. It checks all four frames of the Night Ferry flight line, including the farewell before launch. The actual crop, browser zoom, screen density and runtime resolution can differ. A dash in the cast column means there is no fitted actor check for that chapter.
- Script cues cover only scene introductions and outros. Missing mappings appear in JSON. Broken references to mapped clips fail the check. Use [voice coverage](../scripts/audit-voice-coverage.mjs) for a separate dialogue inventory and listen through overlaps, interrupted lines and save restores.
- The optional [walkthrough](../tests/game-campaign-walkthrough.test.mjs) drives both campaigns through the runtime mission handlers. It checks chapter increments, completed step totals, rewards and the cleared mission. It advances scenes, supplies credits, bypasses incoming damage and moves the ship directly in parts of the flight. At Juniper Beacon it runs the apron animation through the latch closure before trying Continue. An evacuation action that leaves the same step and line active now reports the room and line instead of retrying indefinitely. A pass applies to the two scripted paths.
- The Chrome driver records the campaign slot. Older runs use the saved command line and default to classic. Both campaigns reuse the same step numbers, so the audit checks the slot before matching orders and rejects conflicting evidence. A matched row has the current story key, step kind and order text. Jobs and unfinished rows do not count. A dynamic or revised order can differ from the base text. Inspect `changed`, `unfinished` and `unobserved` in the JSON alongside the run’s anomalies and exceptions. A missing ledger is shown as a dash. No version or visual approval is inferred from matches. Keep the build revision with the run and recapture after edits.

## Return to Hearth

Use the last command above with a pilot who just filed the Register and a new review directory. It uses a temporary browser profile, opens Dispatch, checks the survey and hearing notice, sets a course for Hearth, reloads the pilot, launches and uses the helm to cross and land. It branches the arrival save before signing the receipt. Each choice must survive another reload, with no second chance to sign. A completed pilot already at Hearth with an unsigned receipt starts at the branch point. See the [reunion painting and its sources](reference/second-register/two-drinks.json).

The December 29 Register browser run finished with all 40 orders matched and three deaths. The pilot stayed in the Waylark despite Kade's advice at Kyushu. A repeat of chapter 13 from the approach checkpoint with the driver following the gate marker under fire from local shipping reached the filing with 61 hull and no deaths. Both landing receipts were checked separately. The chapter result does not measure combat with the recommended refit.

## Chapter openings

Under a review directory, put one checkpoint per chapter in each of `classic/` and `register/`. Use filenames such as `chapter-05-start.json`, `chapter-05-step-00.json` or `chapter-05-seed.json`, in that order of preference. Seeds from the walkthrough include supplied credits. Keep those distinct from a continuous pilot. Run this on a fresh profile. Set `OPENINGS=classic-05,classic-06` to repeat specific calls.

```sh
ROOK_CHAPTERS="$review" ROOK_PHONE=1 ROOK_TOUCH=1 node scripts/play-driver.mjs --scenario scripts/play/chapter-openings.mjs --width 667 --height 375 --canvas --max-seconds 600 --output "$shots"
```

The tour restores each pilot through the menu, checks the chapter number and header, and takes a screenshot. At the later Choir dispatches it follows the invitation, checks that the panel responds and reloads remote courses. The screenshots still need visual inspection.

## Restore every order

Use an empty review path outside the checkout. The first command records the first pilot file written by the game at each step of the accelerated walkthrough. It checks the chapter count, payout, mission completion and one file per order. Pass `classic` or `register` after the path to limit the run to one campaign.

```sh
node scripts/play/order-checkpoints.mjs "$review/orders"
ROOK_ORDERS="$review/orders" node scripts/play-driver.mjs --scenario scripts/play/order-review.mjs --width 1280 --height 720 --max-seconds 950 --output "$review/desktop"
ROOK_ORDERS="$review/orders" ROOK_TOUCH=1 ROOK_PHONE=1 node scripts/play-driver.mjs --scenario scripts/play/order-review.mjs --width 667 --height 375 --max-seconds 950 --output "$review/phone"
```

Set `ORDER_PREFIX=classic-13-07` on a browser command for just the receiving lock. Each restore goes through the campaign menu in an isolated browser. The tour checks the slot, chapter, exact step, active mission and visible layout, including whether the order extends outside the viewport. It records a frame at each order and reports failures together. Check the screenshots for crowded text, missing models and incorrect scene transitions. A save can open on a conversation or film before the first actionable order.

On December 29 this test found a save that paired the city objective with the exterior airlock’s position. The same coordinates on the far side fell inside a star. The game now saves the city only after transforming the ship’s position. The [pressure door test](../tests/sphere-pressure-door.test.mjs) covers both the first write and recovery from an old file.

## Route and market checks

Run these with fresh output paths. The optional pilot argument takes a completed campaign checkpoint without a contract.

```sh
node scripts/play/survey-arrivals.mjs --jsonl > arrivals.jsonl
node scripts/play/port-census.mjs > free-ports.jsonl
node scripts/play/port-census.mjs --pilot "$register/checkpoints/last.json" > return-ports.jsonl
```

The first check exercises jumps and reloads. The census stages each system separately, records clearance for its ports, opens seven menus at each admitted berth and checks the dealer’s prices and local contract terms. The census leaves the input save alone and skips rendering. Use the Chrome tours for approach, landing and visual review.

## December 29 review

| Check | Evidence and limits |
| --- | --- |
| Campaign saves | Both walkthroughs reached settlement. All 121 Choir and 40 Register orders opened in Chrome at their expected steps after the lock repair. The first pass used 1280 × 720 through Choir chapter 11 and throughout Register, and 844 × 390 with touch for Choir 12–13. Repeated all 161 on a 667 × 375 emulated touch screen. Inspected frames from 87 flight orders, 61 station orders and 13 cinematics. No page errors or warnings on the repeat. Physical tilt is untested. |
| Flown routes | Chrome ledgers now match completed rows for 121 Choir and 40 Register orders across 26 chapters. These combine several builds, chapter starts, retries and equipment changes. They establish coverage of each order. A continuous playthrough on a single save remains unverified. Earlier trials retain the Larch hostility reports and a chapter 2 arrest exception, since fixed. |
| Endings | Played both choices at Orrel’s booth and checked the selected reply, pardon and credits. Switched to Free Flight, reloaded an approach, landed at Juniper Reach and restored the completed Choir pilot. Both Register choices were checked on return to Hearth. |
| Equipment | The Waylark pilot bought two Violet Lance I guns at Greyhaven, flew to the University, escorted Senet and returned to Tobin. In a separate trial a single Writ cleared the gate, generators and first crystal but the pilot lost the ship twice at the next crystal. A previously equipped Lintel cleared both city targets with 643 hull remaining. The loss screen now offers a return to Night Ferry for supplies and another sortie. |
| Combat | The target-seeking pilot advanced or cleared the area in eight of twelve isolated trials, including one quiet start. Three chapter 1 trials ran out of time at 240 seconds and the Hearth escape ended in a loss. The pilot will fight through an order to flee. The browser pilot followed those orders successfully. One trial per setup cannot establish win rates. |
| Sector map and ports | Checked both transit and reload on 220 directed crossings in 47 systems. Staged seven menus and 1,099 job offers at 158 ports for each of two pilots, one in Free Flight and one after Register. |
| Art and movement | Reviewed captures across 482 stills and frame samples from 25 films. The final setup run staged 466 scenes in the VM and classified 41 for browser rendering. The earlier browser set covered those scenes. Frame samples leave the timing between samples open for review. |
| Models | Built 2,234 meshes and components. Of those, 152 produced raw diagnostics, including intentionally one-sided surfaces. See [the mesh audit](../scripts/audit-mesh-culling.mjs) and the [handoff](HANDOFF.md) for interpretation and fixes. |
| Speech | 3,531 of 3,744 catalogue lines have recordings, including nine revised Haven calls. All mapped files resolve. The remaining 213 lines are in Quay Bakery, Night Bread, Lift Test, Second Part, Return Half and Second Seat. |

The unmodified Waylark cleared Sundial after the firing arc and shield fixes. The chapter 11 pilot lost a ship on the return from Frostline and reached Night Ferry on retry. At the chapter 12 shell, starter guns alone would take about 21 minutes of direct hits against a ten-minute clock. A refitted Lintel cleared the generators in 140 seconds, recovered the cell and made it back to Juniper Beacon. Ward’s work order now compares the fitted bank and available torpedoes with the generator health before launch.

## Further review for each chapter

Start with the [continuity notes](CAMPAIGN-CONTINUITY.md) and [campaign review](CAMPAIGN-REBUILD.md). Check the last conversation of the preceding chapter, the new invitation, the first actionable order and what happens if Rook refuses, fails, detours or reloads. Follow the actual controls until the next handoff. Confirm the pilot can see the reason, destination, required action and result. Check consequences on a return visit, including independent flight after the ending.

For each visit and flight, compare actual frames against the art at full display size. Review the complete motion between frames, speech, gaze, hand contact, equipment, silhouette, shadow, camera and transition to controls. Include the alternate branch, software rendering, WebGL and a landscape phone. Use the [cast inventory](https://github.com/infinite8looper/rook-meridian/blob/expansion/beams-and-discoveries/docs/CAST-APPEARANCES.md) and [flight checks](https://github.com/infinite8looper/rook-meridian/blob/expansion/beams-and-discoveries/docs/FLIGHT-ANIMATION.md). Keep shot IDs, the saved pilot, choice, build revision and unresolved issues beside the review. Outside the two campaigns, independent stories, contracts and ambient traffic still need separate runs.
