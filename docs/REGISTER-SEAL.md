# Under Seal · Flight and recovery checks

Start from the stock Waylark that flew [A Minute Missing and Second Shift](REGISTER-OPENING.md). The pilot leaves Verdant Reach Station in Red Mesa, crosses Meridian, searches for the claim recorder in Sunward and files both pieces at Willow Reach. The flight ends after accepting **The Bidder** and launching toward Solstice.

## Repeat the flight

From the repository root on Node 22, create the source pilot once. Reuse the same pilot for each branch.

```sh
root=$(mktemp -d)
mkdir "$root/opening" "$root/stamp" "$root/time"
node scripts/play/register-opening.mjs --shift "$root/opening"
pilot="$root/opening/2-dispatch.json"
node scripts/play/register-seal.mjs --from="$pilot" "$root/stamp"
node scripts/play/register-seal.mjs --from="$pilot" --reverse --restock "$root/time"
node scripts/play/register-seal.mjs --from="$pilot" --continuous --restock
node scripts/play/register-seal.mjs --from="$pilot" --continuous --reverse
```

By default the pilot takes the stamp first, keeps the empty launcher and reloads on approach, during the first beam's extension, during both return strokes, after one delivery and at Willow Reach. **--reverse** picks the time cell first. **--restock** buys twelve Flight Darts at the service counter for 300 credits. **--continuous** keeps the main flight running without reloading. Every run also opens each saved checkpoint in a fresh game and checks its state. Omit the output directory to run entirely in memory.

## Inspect in the game

Each output directory contains eleven raw pilots for the [browser driver](../scripts/play-driver.mjs). Use `play.loadSave` to open a pilot. Compare the [claim buoy](reference/second-register/claim-buoy.webp) and [witness reader](reference/second-register/witness-reader.webp) with the current game.

| Pilot | What to check |
| --- | --- |
| `3-launch.json` | Use Orders to reach Sunward through Meridian. |
| `3-scan.json`, `3-approach.json` | Start 1,980 m from the wreck or resume about 245 m away. Check the spin of the broken casing and both inserts. **B** should leave both pieces alone. Select **Scan target** and listen for the paired return. |
| `3-salvage.json` | Try **Recover cargo** twice, or press **B** once to pull both. For one specific piece, open Contacts with **L**, choose **Loot**, select Stamp or Time, choose **Target only** and press **Shift+B**. |
| `3-extend.json`, `3-tow.json` | The first beam is extending or already pulling the chosen piece. It should finish without another input. |
| `3-one.json`, `3-second.json` | The remaining piece should be Time in the stamp-first run and Stamp in the time-first run. The second save has its beam in progress. |
| `3-dock.json`, `3-dispatch.json` | Follow Orders to Willow Reach or resume after payment. Check the second date and the next offer in Dispatch. |
| `3-bid.json` | The Bidder is active. Orders should direct the pilot toward the Solstice jump gate. |

## Results · December 22, 2026

The source pilot had 12,579 credits, three kills, 100 hull, 90 shields and zero missiles. Flight used stock equipment and normal damage. Travel between systems ran at 10 Hz, local flight and berth sequences at 30 Hz and cell retrieval at 120 Hz. The VM advances dialogue immediately. Simulated seconds exclude listening and reading.

| First cell | In-flight reloads | Missiles | Willow Reach credits | Seconds to next launch |
| --- | --- | ---: | ---: | ---: |
| Stamp | Yes | 0 | 19,079 | 220.86 |
| Time | Yes | 12 | 18,779 | 220.85 |
| Stamp | No | 12 | 18,779 | 220.12 |
| Time | No | 0 | 19,079 | 220.12 |

All 44 independent checkpoint comparisons covered pilot location, objective, wreck position and roll, cell identities and orientations, active tethers, beam endpoints and payment. The live-beam checks also verified that Orders followed the attached cell and let each pull finish without extra input. The checked approaches reached the marker without hitting the wreck or either cell. One branch used only Orders after testing **B** before identification. Another used **B** once after identification and reloaded both beams during extension and again during return. Each flight requested the paired signal once and all twelve expected voice clips, including the next briefing.

Check audible delivery and visual quality in the browser. The main flights take about three minutes to reach Sunward and only two seconds to reel in both cells. Assess that pacing with a human pilot.

## Review the six camera cues

The two built-in imagegen studies are the [broken buoy](reference/second-register/claim-buoy.webp) with [its prompt and reference list](reference/second-register/claim-buoy.json) and the [witness reader](reference/second-register/witness-reader.webp) with [its prompt and reference list](reference/second-register/witness-reader.json). Both guide the models and lighting. Only the real-time scene runs in the game.

Capture all six angles from a clean browser build using the following command. Repeat at 844 × 390 with a later age to inspect landscape phone framing.

```sh
uv run --with playwright python scripts/play/story-frames.py "$root/shots" --slot register --chapter 3 --width 1440 --height 810 --age 1.2
```

- The buoy has two empty sockets. The stamp is a die-shaped emblem and the clock is a round gauge. Compare the two sets of contacts, paint bands and rails in the opening, in flight and on the bench.
- In flight, scan with Orders. The wreck should turn continuously and the two blue lamps should echo the paired signal. Watch the lower windshield during the approach. Both labeled cell markers should stay visible as the drive brakes.
- Try both **B** and **Shift+B** with a single cell locked in Contacts. Crossing behind the wreck can break the beam. Move until the casing is clear and try again.
- The first two inspection shots show live waveforms. The sale interval should first appear with Ada’s last line, above the captions. On the smallest landscape displays, the caption bar can cover the front cables.
