# Second Register flight checks for Chapters 7–11

## Repeat the check

Run `node scripts/play/register-midcourse.mjs 7` from the repository root. Substitute `8`, `9`, `10` or `11` for the other chapters. Add `--previous` to begin in the preceding system. Optionally append an empty directory to export a new raw pilot file for each local objective. Use the [browser driver](../scripts/play-driver.mjs) with `play.loadSave` to replay these checkpoints separately. The script refuses to overwrite saves.

Each run starts an independent Kingfisher with four Tuned Hooktooths, armor and shield at level one and full repair supplies. It calls the real mission, flight, damage, Orders, scan, formation and route handlers. It steers toward the projected lead point and uses the guns and missiles. It evaluates the camera on each dialogue cut, advances the lines immediately and skips accepted docking animations. It records calls to the voice system without playing sound. A previous-system start omits earlier campaign history.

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

## The Long Ward and the handoff to Bearer Bond

```sh
node scripts/play/register-midcourse.mjs 8
node scripts/play/register-midcourse.mjs 8 --previous --resume-after=2
```

The local start accepts the assignment at Copper Landing Station on Azure Coast. The second starts in space in Hoshin and follows Orders to the Azure Coast gate. Both scan the quarantine intake, use **Recover cargo** three times, take **Best path** to the planet and deliver the records. The pilot saves and reloads after one case by default. Set `--resume-after=2` to repeat after the second. The script checks the remaining count and positions, the 12,800 credit payment and the next assignment after a second reload.

| Start | Flight seconds through delivery | Cases aboard at reload | Largest position change | Final hull |
| --- | ---: | ---: | ---: | ---: |
| Copper Landing | 114.73 | 1 | 0 m | 224 |
| Hoshin | 159.77 | 2 | 0 m | 224 |

In the earlier build, reloading moved a remaining case by 72.19 m locally and 56.72 m on the Hoshin route. The revised runs used three physical tethers on each route. Damage was enabled. Neither run encountered a fight.

The script branches from the first recovery checkpoint in separate simulations to test **Shift+B** for one case and **B** for all three. It compares case positions, selection, beam reach, remaining haul and the set of attached cases before and after three reloads. The first two happen during extension and return. A 120 Hz branch separates the first transfer from the next one. In the area test the renderer received three, three and two beam calls respectively. The last arm cleared on delivery. These calls verify render inputs. They do not measure how the beam looks on screen.

The exported starts are `8-scan.json`, `8-salvage.json`, `8-salvage-1.json`, `8-salvage-2.json`, `8-dock.json`, `8-dispatch.json` and `8-bond.json`. The last starts **after** accepting Chapter 9. Use the dispatch save for the briefing. In Chrome, **Dispatch → Accept & plot route** opened Bearer Bond. The VM also launched and confirmed that Hoshin was the first crossing toward Eisenmark. It stopped before traveling there.

### Dialogue and visual review

All six scene lines and all three objective calls reached the voice handler and had readable MP3 durations. Flight control route announcements, the restored-flight message and station traffic lacked matching clips. The immediate scan took about 8.5 seconds after the quarantine site moved farther out. Ada's recording lasts 5.92 seconds. Vale's 5.76-second instruction about yellow handles can outlast the entire recovery. In muted Chrome the **B** pickup let Vale finish before Ena started 5.88 seconds later. The VM reports no active audio while it runs.

In the opening, Kojo Vale describes Nell's seven with two crossbars. During recovery, look for the abandoned berths, intake recorder and three distinct yellow-handled medical cases. At delivery, both digits of 77 must carry the two crossbars that identify Nell's own transfer order. That evidence explains how the captains evacuated the crews before the cutters arrived. The next briefing should connect those orders to Yarrow's disputed copies and the bond courier.

## Bearer Bond and the handoff to Proof of Life

```sh
node scripts/play/register-midcourse.mjs 9
node scripts/play/register-midcourse.mjs 9 --previous
```

The local pilot starts in Eisenmark. The second accepts the job on Azure Coast and follows Orders via Hoshin, Heartwater and Veil-13. Both pilots joined the courier for 16 seconds, destroyed four fighters and tractored the seal. The job ends in flight. After reloading, both pilots used **Dock for Dispatch** at Pale Spire Station, reloaded there, accepted Proof of Life and launched with **Best path to Forge Vale** available.

| Start | Flight seconds to seal recovery | Courier hull after escort | Rook's hull | Further seconds to berth |
| --- | ---: | ---: | ---: | ---: |
| Eisenmark | 27.93 | 106/150 | 224 | 15.1 |
| Azure Coast | 426.93 | 68/150 | 222 | 59.2 |

Try `9-escort.json`, `9-kill.json` or `9-salvage.json` for the three objectives. The `9-tow.json` branch reloads the moving seal, verifies position, tether length, remaining haul and beam count, and finishes without another input. Another reload checks that the 14,400 credit reward was paid once. Use `9-handoff.json` for the in-flight invitation, `9-dispatch.json` for the briefing and `9-proof.json` for departure.

In separate Chrome checks, **Join formation** took the courier through to the fighter attack. **Recover cargo** showed one violet tether before the close-up of the seal, the coffee ring on page four and Yarrow's personal bond. The restored salvage target started above the windshield. All nine authored lines reached the speech handler and had recordings. Route, inspection and traffic calls still had gaps.

Restoring at the seal substitutes a flight-log message. In a separate muted Chrome check, the tester reannounced Ada's pickup instruction and clicked **Recover cargo**. Her recording advanced from 1.04 seconds in flight through 1.44 to 3.46 seconds in the closing scene without restarting. The next sample showed Ena's reply at 0.08 seconds. Listen through the fight to judge delivery and emphasis.

## Borrowed Water and the handoff to Dead Reckoning

```sh
node scripts/play/register-midcourse.mjs 11
node scripts/play/register-midcourse.mjs 11 --previous --resume-after=2
```

The local pilot starts in Hollow Dawn. The second starts at Brass Rest Station, the Chapter 10 destination, and flies via Veil-13, Veil-17 and Hollow Lantern. Both reloaded during the first pull, retained the live tether and restored the remaining modules with zero drift after one or two pickups. The tender arrived with 150/150 and 95/150 hull respectively. Both pilots destroyed four fighters, earned 820 credits in bounties and 18,500 for delivery, then accepted Dead Reckoning at Willow Hollow Station. The routes took 30.73 and 222.77 flight seconds before the handoff.

For a front view of the tractor beam, give the browser driver the previous-system saves. An example input folder is `$HOME/Library/Caches/Rook Meridian/shoulder/route16/previous`. Start with `11-salvage.json`. The local field initially lies behind the pilot. Use `11-tow.json` for a pull in progress, `11-escort.json` for the tender, `11-handoff.json` for the invitation and `11-blockade.json` for departure. After a flight reload choose **Join formation** again.

All nine authored lines reached the VM voice handler. An early Chrome run lost Vale's queued escort call when a missile warning interrupted Ada. The channel now keeps the queued instruction, and drops it if the player has already cleared the ice. A muted browser run recorded Vale starting 4.32 seconds after Ada. The warning regression test injects a priority alert. Listen separately for emphasis and timing under fire.

The [ice field guide](reference/second-register/water.webp) uses the previous opening capture as a location reference. Compare the [prompt](reference/second-register/water.json) with the physical ship. Measure length and nozzle positions first, then set the wheelhouse, twin tanks and straps against the foreground cylinder in the wide shot. The [plant study](reference/second-register/plant.webp) and [its prompt](reference/second-register/plant.json) carry the cylinder design into the ending. The same model appears three times under the couplings. Check the moving waterline and bubbles on the last line. The lighting and weathering still need attention, especially ice translucency, the tender's joins and the narrow strips on the glass in Canvas.

## Local review

Generate the five sets of pilots. For a smaller menu, omit the optional ward, bond and water folders. These examples use new output directories and require the existing final escort checkpoints described in [register-review.mjs](../scripts/play/register-review.mjs).

```sh
mkdir midcourse ward bond water
node scripts/play/register-midcourse.mjs 7 midcourse
node scripts/play/register-midcourse.mjs 10 midcourse
node scripts/play/register-midcourse.mjs 8 ward
node scripts/play/register-midcourse.mjs 9 bond
node scripts/play/register-midcourse.mjs 11 water --previous --resume-after=2
node scripts/play/register-review.mjs review "$ESCORT_PILOTS" "" midcourse ward bond water
python3 -m http.server 8128 --bind 127.0.0.1 --directory review/site
```

Open [the temporary pilot menu](http://127.0.0.1:8128/review-starts.html). Click a chapter title to watch the opening and closing together, or a task to fly it. Each button uses temporary storage. The shots run in the browser with active cameras and the game’s own models. The saved pilots are local fixtures for review, separate from normal play.

### What to inspect

- [Quarantine anchorage](reference/second-register/ward.webp) · [prompt](reference/second-register/ward.json). Check the three empty bays, intake drum, yellow handles and red bands. The opening compresses the distance to the nearest case to keep the handle legible. In flight, the station and each case have their own contacts. The same collision geometry is used for the trusses and sockets.
- [Transfer order](reference/second-register/order.webp) · [prompt](reference/second-register/order.json). The close shot starts on the number. On the wider view check Nell’s signature and the courier stamp. The document is generated from [vector strokes and type](../src/ward-order.js) and mapped onto a creased sheet. The game still lacks some of the wear and contact shadows visible in the painting.
- [Bearer Bond](reference/second-register/bond.webp) · [prompt](reference/second-register/bond.json). Kade compares two copies with the same broken coffee ring. The bearer seal and Yarrow’s personal guarantee appear after recovery. Both sheets must stay visible in the fallback Canvas renderer. Verify the next assignment in Orders after the scene.
