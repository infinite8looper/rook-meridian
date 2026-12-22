# Hoshin customs and the public relay

## Repeat the check

Run `node scripts/play/register-midcourse.mjs 7` or `node scripts/play/register-midcourse.mjs 10` from the repository root. Add `--previous` to begin in the preceding system. Optionally append an empty directory to export a new raw pilot file for each local objective. Use the [browser driver](../scripts/play-driver.mjs) with `play.loadSave` to replay these checkpoints separately. The script refuses to overwrite saves.

Each run starts an independent Kingfisher with four Tuned Hooktooths, armor and shield at level one and full repair supplies. It calls the real mission, flight, damage, Orders, scan, formation and route handlers. It steers toward the projected lead point and uses the guns and missiles. It evaluates the camera on each dialogue cut, advances the lines immediately and skips accepted docking animations. It records calls to the voice system without playing sound. A previous-system start stages the ship in space and omits earlier campaign history.

## Baseline on 22 December 2026

| Start | Orders after reaching the objective system | Flight seconds | Hull on arrival |
| --- | --- | ---: | ---: |
| Hoshin | Clear three interceptors, join the customs tender at 158 m, dock at Slate Landing | 27.63 | 224 |
| Scholar’s Reach | Five crossings, join at 156 m, take Best path 138,747 m to Slate Landing | 752.47 | 223 |
| Forge Vale | Scan at 410 m, clear four fighters, take Best path 66,392 m to Brass Rest | 63.07 | 224 |
| Eisenmark | Cross to Forge Vale, scan at 408 m, clear four fighters, take Best path 47,854 m to Brass Rest | 87.90 | 224 |

The five crossings went through Greyhaven, Drift-31, Drift-23 and Azure Coast. Neither customs run needed a formation reset. Combat lasted 4.5–4.8 seconds at Hoshin and 9.4–9.5 seconds at Forge Vale with this loadout and automated aim. Check a less equipped pilot before deciding how challenging these fights are.

Chrome WebGL checks from `7-escort.json` and `10-scan.json` confirmed that clicking **Join formation** and **Scan target** respectively entered formation and approach. The tender dipped below the windshield, visible by its wireframe, with a raider 95 m ahead. At baseline the objective only advised staying within 500 m. The new version also identifies an active threat and shows the R key. The browser check stopped after confirming those controls. The VM completed the objectives and deliveries.

## Shot guide and revisions

These are the dramatic subjects for each cut in [the campaign](../src/campaign.js). The camera originally searched the current world for the first object of each type. The player can accept the briefing before reaching the destination. Model the remote location or explicitly label the current berth when those places differ.

| Line | The Third Vale | Proof of Life |
| --- | --- | --- |
| Opening 1 | Ena introduces her estranged brother over Hoshin customs orbit. The tender is already at Hoshin even when Rook is in Scholar’s Reach. | Ada weighs the release of the archive. Open at Brass Rest, where the archive will be filed. |
| Opening 2 | Rook asks how she got through. Follow the pilot’s actual hull. | Kade identifies herself as the authority. Keep her on the comms of the pilot’s ship. |
| Opening 3 | The childhood knock belongs to the customs tender. Use the mission Broadback, model 7, with two light pulses, a pause, then one. | Ada decides to go public. Show the relay receiver with the same light and dish as the scan target. |
| Closing 1 | The quarantine entry comes from Slate Landing Station, the actual handoff port. | Vale counts incoming replies. Show the public relay receiving signals. The missing fleet is still elsewhere. |
| Closing 2 | Kade asks about the medical team. Hold on the receiving ship at Slate Landing. | Ena isolates the infirmary launch on a single channel. Move in on the antenna and its receiving lights. |
| Closing 3 | Ena reports the absent team. Return to her brother’s transmitting tender. | Vale relays Nell’s news. Cut back to the ship receiving his call. The broken water plant leads directly to Borrowed Water. |

The [weather satellite guide](reference/second-register/relay.webp) came from the earlier shot of a trade lane. Its [imagegen prompt](reference/second-register/relay.json) is saved with it. The satellite now uses the same geometry in flight and the dialogue camera. Its position survives the uplink, attack, save and return to the system during this contract. The antenna, service drum and solar panels have collision geometry. This is a fixed, protected installation. A beam can hit a panel without destroying it.

Chapter 7’s written brief now connects the title to a third Vale signature. The tender pilot is Ena Senda’s brother. Chapter 8 attributes the cases to the infirmary launch, preserving the revelation that nobody dispatched a medical team. These changes keep the recorded dialogue intact.

## Voice and guidance

All twelve scene lines and six mission transmissions reached the speech handler in the local and previous-system tests. All eighteen original files had readable MP3 durations. Flight control's route announcements and local station traffic lacked matching recordings. Clip lookup does not establish correct pronunciation, emphasis or uninterrupted playback.

Ena's opening scan transmission lasts 3.52 seconds. Before this change, an immediate scan could interrupt it after 2.04–2.20 seconds. Orders now explain that the scanner sends the seal automatically. The interceptors spawn immediately and Kade waits for Ena’s recording to finish. In muted Chrome with the scan stage reannounced, the two calls started 3.67 seconds apart and the voice channel was clear when Kade started. Emphasis still needs a listening check.

## Verification after the changes

The local pilot finished the customs handoff in 27.63 seconds. The relay took 62.73 seconds from Forge Vale and 88.07 from Eisenmark. Each run reached all nine recorded cues. Review the approach in real time as well. A fast ship with automated aim can dispose of the interceptors in a few seconds.

The review captures use the game renderer. The [reference](reference/second-register/relay.webp) has softer metal reflections, a broader solar array in frame and more detail at the hinge. The close shot in the game crops the wing tips to show the receiver. The new cameras handle these two chapters only. Other chapters can still select a local patrol or a trade lane in place of a distant caller.

## Local review

Run each local pilot into the same new directory, first chapter 7 and then chapter 10. Supply that directory as the fourth argument to `scripts/play/register-review.mjs`, after the output directory, final escort pilots and repair pilot. Use an empty string for the repair pilot if unavailable. The two transmission buttons play opening and closing scenes consecutively. The other two buttons start in flight at the customs escort and public relay. Each button uses temporary browser storage.
