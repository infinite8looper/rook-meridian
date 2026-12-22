# Second Register · A Minute Missing and Second Shift

## Fly from empty storage

Run from the repository root with Node 22. The default check flies **A Minute Missing**, accepts **Second Shift** at Hearth and stops after launch with Orders pointing to Red Mesa. Add `--shift` to continue to Verdant Reach Station and verify that **Under Seal** is available. Add `--resume` to reload during flight and at the first berth.

```sh
node scripts/play/register-opening.mjs
node scripts/play/register-opening.mjs --shift
node scripts/play/register-opening.mjs --shift --resume
```

Append an empty directory to export the raw pilot files, for example `node scripts/play/register-opening.mjs --shift "$root/opening"` after creating that directory. Existing files are protected from overwrites. Each run uses the game's own new-pilot path with a stock Waylark, Writ Mk I, 2,300 credits and twelve missiles. No pilot save from the browser is touched.

The pilot follows Orders for the scan, routes, formation and docking. Combat steering aims at the projected lead point and uses normal gun, missile, strafe, throttle and repair inputs. Damage stays on. The simulation advances at 30 Hz including approach and departure traffic. The test advances each dialogue line immediately. It checks the camera coordinates and that the game requested each recorded line, but the VM does not render or play audio. Flight seconds exclude time spent reading, listening and browsing menus.

## What to check in the browser

The [browser driver](../scripts/play-driver.mjs) can load a checkpoint with `play.loadSave`. These starts contain the pilot's progress, including damage and remaining stores. After a reload, issue the scan or formation order again if necessary.

| Pilot file | What to inspect |
| --- | --- |
| `1-scan.json`, `1-approach.json` | Start 410 m from the [Hearth beacon](reference/second-register/approach.webp) or resume at about 247 m. Use **Scan target**. The clock should stay put. Listen for the gap and watch for the interceptor. |
| `1-kill.json`, `1-duel.json` | Acquire the claims interceptor or resume after damaging it. The recording is already aboard. The damaged ship should retain its position, heading, velocity, hull and shields. |
| `1-dock.json`, `1-dispatch.json` | Follow the best path to Hearth or start after payment. Accept **Second Shift**. Finish the briefing and check that a busy corridor returns you to the launch queue until the ship clears the berth. |
| `1-shift.json` | Follow Orders to Red Mesa without buying upgrades. |
| `2-escort.json`, `2-formation.json` | Use **Join formation** with [Vale’s tug](reference/second-register/second-shift.webp) and keep within 500 m. The second checkpoint starts four seconds into the escort. Check both the tug and its attacker. |
| `2-kill.json`, `2-duel.json`, `2-last.json` | Compare the start of the two-cutter fight, the first damaged cutter and the lone survivor. |
| `2-dock.json`, `2-dispatch.json` | Dock at Verdant Reach or resume after filing and check the **Under Seal** invitation. |

## Watch the two transmissions

Generate the two [closing pilots](REGISTER-CROSSING.md) in `$root/resume` and use the stock pilots above to add seven opening checkpoints. Use a new directory for the site.

```sh
node scripts/play/register-review.mjs "$root/screening" "$root/resume" "" "" "" "" "" "$root/opening"
python3 -m http.server 8222 --bind 127.0.0.1 --directory "$root/screening/site"
```

Select the highlighted button to run [A Minute Missing](http://127.0.0.1:8222/review-starts.html?start=minute) or [Second Shift](http://127.0.0.1:8222/review-starts.html?start=shift). Each screening plays the opening and closing transmissions back to back. To play the missions instead, choose **Read the approach clock**, **Accept Second Shift**, or **Escort Second Shift**.

- The recorder face is the older counterpart of the harbour clock in Chapter 13. The blank span between the two amber timing marks represents a minute of lost audio. Check the [clock reference and prompt](reference/second-register/approach.json), then compare the oscilloscope in the approach shot with the close view after delivery. The full-size beacon sits clear of the nearby lane so the two targets have distinguishable silhouettes.
- Compare the [tug reference and prompt](reference/second-register/second-shift.json) against the bow, working side, four exhausts, winches, crane and wheelhouse. The same hull is used in the escort and in beam and ship contact. Valve and hose details are rigidly attached. The 27 distant ships in the recovered recording are cinematic. They become mission ships at the final reception.
- Compare the [claims desk](reference/second-register/claims.webp) and [prompt](reference/second-register/claims.json) with Ada’s readout. Keep the signature blank. The orange cartridge is a test spare in the reader, distinct from the two sealed cells that the pilot still has to recover.

## Evidence and remaining review

The first pass moved the approach beacon by 161.67 m on reload and the damaged interceptor by 145.51 m. The tug moved 105.55 m in formation and a cutter moved 137.66 m. Fresh pilots also got stuck at the end of the second briefing when another ship occupied the corridor. Reloading at Hearth could hide that failure. Keep the uninterrupted path in the checks.

Every checkpoint is reopened in an independent VM. The comparison covers pilot location and orientation, mission step, hull and stores, credits, beacon pose and scan state, objective and live mission ships including damage, velocity and escort progress. The resumed flight additionally continues after five reloads during approach, the first fight, Hearth Dispatch, formation and the last cutter.

On December 22, 2026 each run passed fourteen comparisons, requested the missing-minute sound once on scan and once in the debrief and reached all nineteen recorded scene and radio lines. The uninterrupted launch queued at 30.93 s and cleared into flight at 45.20 s.

| Flight | Simulated seconds | Lowest shields / 90 | Tug hull / 150 | Hearth credits | Verdant Reach credits |
| --- | ---: | ---: | ---: | ---: | ---: |
| Uninterrupted | 239.67 | 51.17 | 137.98 | 6,885 | 12,579 |
| Five reloads | 237.70 | 30.40 | 134.40 | 6,885 | 12,579 |

Both runs ended at full hull with three kills and no missiles left. The next Dispatch offered **Under Seal**. These results use one seed and precise aiming. Check the difficulty and pacing manually, particularly the short opening fight, the longer flight to the tug and the opportunity to restock at Verdant Reach. Review audible delivery and visual continuity separately.
