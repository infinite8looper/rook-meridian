# A service stop for the returning convoy

The [last two Register crossings](CAMPAIGN-CONTINUITY.md#the-return-of-second-shift) can leave a pilot short of stores. Between systems on **Dead Reckoning** and **In Good Order**, Orders offers an optional berth when a rack is at or below one quarter capacity or hull is below 75%. It prefers an eligible selected port, then the nearest known port that will admit the ship. The pilot log can show it on the local chart.

**Dock** starts the regular approach. Buy supplies at **Concourse → Repair & resupply**, then launch and return to Orders. The normal gate button stays available before committing. Neither a purchase nor a landing is required. The suggestion disappears during local objectives, custom routes and autopilot. After reloading in free flight the pilot may need to request the approach again.

## Recheck

[Temporary pilot](http://127.0.0.1:9222/vale-service/review-starts.html?start=repairs) · [Landscape layout](http://127.0.0.1:9222/vale-service/review-landscape.html?start=repairs)

This isolated pilot starts in Rift-41 with five nanobots, no batteries and 2,300 cr. Open Orders on the left. Choose **Dock · Cedar Gate Station**, buy three batteries for 600 cr, and launch. The next crossing is still Rift-5. Reload the temporary start to try the gate directly. These screens use a staged ship and inventory. Check the two escorts from a continuous pilot separately.

Run `node --test tests/register-service.test.mjs tests/register-guidance.test.mjs tests/apron-fitting-view.test.mjs` for the controls, purchase, save, launch and inspection background checks.

## Two routes from the assembly beacon

Run these from the repository root with Node 22. Each prints a JSON log of objectives, damage, stores and credits. Add the path to an existing empty directory after the route to export raw pilot saves for the [browser driver](../scripts/play-driver.mjs). The pilot refuses to overwrite those files.

```sh
runs=$(mktemp -d)
node scripts/play/register-escort.mjs direct "$runs"
node scripts/play/register-escort.mjs service "$runs"
node scripts/play/register-review.mjs "$runs/review" "$runs"
python3 -m http.server 9223 --bind 127.0.0.1 --directory "$runs/review/site"
```

Use [Watch the crossing](http://127.0.0.1:9223/review-starts.html?start=crossing) for the three production scenes back-to-back. The local player skips the intervening gameplay. Other menu choices restore playable flights into disposable slots. Stop the server and remove the temporary run directory once the review is finished.

The test starts at the Chapter 12 assembly beacon in Hollow Crown. It stages a Kingfisher with four Tuned Hooktooths, armor and shield at 3, reactor at 2, 23 nanobots and 67,389 credits. On December 29 the fully stocked pilot completed both legs with 23 batteries left. To test the stop reliably, the service pilot now starts with five batteries, at the low-stock threshold. Imported pilots keep their actual supplies. It steers toward the projected lead point, fires the ship's weapons and uses batteries and nanobots under fire, including during formation. It saves and reloads before accepting Chapter 13 by radio. The service pilot also saves and reloads at Cedar Gate after paying for repairs and replacement batteries.

The VM uses the game's combat and travel simulation. It skips cinematics and finishes approach transitions directly. The flight clock samples at 30 Hz in the objective system and 10 Hz between systems. It excludes dialogue, shopping and approach animations. Chapters 1–11, frame pacing and human reaction times remain outside this check.

| Checkpoint | Hull | Nanobots | Batteries | Projector | Credits | Lead hull at escort exit |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hollow Crown departure, direct | 305 | 23 | 23 | 100% | 89,974 | 118/150 |
| Hollow Crown departure, service | 305 | 23 | 5 | 100% | 89,974 | 118/150 |
| Cedar Gate after paying and reloading | 305 | 23 | 23 | 100% | 86,332 | — |
| Silver Harbor, direct | 285 | 23 | 23 | 100% | 121,119 | 150/150 |
| Silver Harbor via Cedar Gate | 305 | 23 | 23 | 100% | 117,477 | 150/150 |

Both runs reached Silver Harbor Shipyard with ten kills and both convoy leads alive. The Cedar Gate stop cost 3,642 credits. The pilot recovered one hull point and 18 batteries. Both endings restored the invitation and access to independent work. The two pilots started with different stores and their arrival times changed the encounter. This pair checks both routes and cannot establish which is safer.

### Before the reception and restore repairs

Use `play.loadSave` in an isolated driver session, open **Orders** and click **Join formation**. Loading an escort reconstructs nearby traffic. A replay can differ from flying straight through.

- With `direct-12-escort.json`, a Chrome WebGL run showed five hostiles. Holding formation alone lost the lead twice. The checkpoint reset the lead while the Kingfisher fell to 60 hull. Watch the missile alerts and keep repairing.
- With `service-13-escort.json`, the lead survived with 41 hull and **Scan target** appeared for the arrival beacon. With `direct-13-escort.json`, the damaged projector showed **HOLO OFF** and the right screen supplied bearings. In both views the lead moved toward the right edge of the cockpit. Only the lead is a mission escort in flight. The reception cutscene depicts the larger convoy.

An immediate restore trace of the Chapter 12 save identified one scripted Raider and four regional ships. All four local ships belonged to the Corsairs, with standing −45. In a separate seven-second VM replay, Corsairs One targeted the lead on 197 of 210 simulation ticks. The other three regional ships targeted the pilot. Check the regional traffic placement and target selection when comparing future runs, alongside the mission's own enemy spawn.

### After the repairs

The first leg covers the lead while the blockade falls. Local Corsairs can still attack Rook, but only the claims raider gets an order to attack the lead. New escort saves include the lead’s position and damage, the mission raider’s state and nearby regional ships. A defeated raider stays defeated. Docking for service suppresses a second tap on the old crossing action.

The final approach adds 27 ships to the lead. They fly in two files with the pilot's approach open in the middle. They are traffic contacts with hull collision. Rook can select one to see its label. The formation waits while Rook scans and files. In a narrow passage the simulation checks alternate alignments. It defers the followers if none are clear. The standard routes have room for both files.

Chrome WebGL loaded the serviced pilot in each escort and at the scan. The final escort showed 27 followers with the lead as objective and the scan showed 28 waiting ships with the beacon selected. Verify continuous flying separately. Run the focused formation checks with `node --test tests/register-flotilla.test.mjs`. Regenerate the cinematic review using `uv run --with playwright python scripts/play/story-frames.py "$new_gallery" --slot register --chapter 12 --chapter 13 --age 1.2`. For a short landscape phone, repeat at 5.2 seconds with `--width 844 --height 390`. Compare the lead clearance and horizon against the [composition guide](reference/second-register/two-columns.webp). The dialogue determines the exact count. The guide has a stronger rim light and more varied materials.
