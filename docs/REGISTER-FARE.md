# Half Fare · Protect the relief freighter

At Willow Harbor Station, accept **Half Fare** in Dispatch. Follow Orders from Crownwell to Greyhaven. The freighter is retracing the evacuation route that Vale disguised as a shipment of spare pumps. Cover it on the way to the recorder. Scan the recorder for Ada’s two taps, then take the recording to Greyhaven. After payment, open Dispatch for **Carbon Copy** and follow the jump hole toward Ena Senda in Scholar’s Reach.

## Repeat the flights

On Node 22, run [The Bidder](REGISTER-BID.md) first. Keep the same shell so `$root` points to the saved pilots. Both inputs come from that flight’s **--resume** runs. The stamp-first pilot reached Willow Harbor with one battery and 27,242 credits. The time-first pilot had three batteries and 26,942 credits. Both still had their stock Waylark, five nanobots, six kills and no missiles.

```sh
for branch in stamp time
do
  from="$root/$branch/resume/4-dispatch.json"
  mkdir "$root/$branch/fare" "$root/$branch/fare-resume"
  node scripts/play/register-fare.mjs --from="$from" "$root/$branch/fare"
  node scripts/play/register-fare.mjs --from="$from" --resume "$root/$branch/fare-resume"
  node scripts/play/register-fare.mjs --from="$from" --passive
  node scripts/play/register-fare.mjs --from="$from" --passive --resume
done
```

The default flight joins formation, targets the raider and fires the ship’s gun when the freighter is clear. It returns to formation when the gap widens. **--passive** stays in formation without firing. All flights use normal damage and the pilot’s existing supplies. Every checkpoint opens separately in a fresh game. **--resume** also reloads during the escort, on approach to the recorder, before docking and at Dispatch. Omit the output directory to run in memory.

## Inspect in the browser

Open a raw pilot with `play.loadSave` in the [browser driver](../scripts/play-driver.mjs). To see the briefing again, start with `4-dispatch.json` at Willow Harbor. Compare the six camera angles to the studies of [Block 14](reference/second-register/greyhaven-block.webp), the [route recorder](reference/second-register/fare-recorder.webp) and the [night register](reference/second-register/night-shift.webp).

| Pilot | What to check |
| --- | --- |
| `5-launch.json` | Use Orders to follow the best path to the Greyhaven gate. |
| `5-escort.json`, `5-formation.json` | Select the relief freighter with **N** and join with **F4**. Stay within 500 m. Use **R** to target the attacker. Watch the freighter’s flight path when resuming. |
| `5-duel.json`, `5-hit.json` | The first save captures damage to the attacker, the second to the freighter. Each exists only if the corresponding ship took a hit. Check the hulls and shields after Continue. |
| `5-withdraw.json` | Follow the freighter through the last bend while the attacker breaks away. |
| `5-scan.json`, `5-approach.json` | Use **Scan target**. Check the recorder’s bearing and remaining range after Continue. Listen for two taps on the housing. |
| `5-dock.json` | Follow Orders to Greyhaven. Look for the handwritten night register and check the lead to Ena. |
| `5-dispatch.json`, `5-carbon.json` | Accept **Carbon Copy** after the 8,800-credit payment or resume after launch. Check the first route toward Scholar’s Reach. |

To inspect the damaged freighter, pass an empty output directory to the **--passive** run. The active flights kept it at full hull.

## Results · December 22, 2026

Each row covers both starting pilots. Times run from accepting Half Fare to launching for Carbon Copy. The game simulates travel at 10 Hz and the local flight at 30 Hz. The driver advances dialogue immediately.

| Pilot action | Reloads | Lowest shield | Lowest pilot hull | Freighter hull | Hits on freighter | Seconds |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Defend | No | 53.01 | 100 | 150 | 0 | 181.77 |
| Defend | Yes | 39.60 | 100 | 150 | 0 | 184.60 |
| Hold formation | No | 0 | 99.89 | 127.06 | 20 | 181.97 |
| Hold formation | Yes | 37.73 | 100 | 132.83 | 15 | 184.73 |

Both pilots reached Greyhaven in 61.73 seconds and covered the route in another 48 seconds. All eight flights got through. The attacker survived every crossing and withdrew 1.9–2.5 km from the freighter. No ship meshes intersected in the sampled passes. Both pilots received the full payment, bringing them to 36,042 and 35,742 credits respectively. Active defense saved all remaining batteries. Holding formation cost the first pilot one battery and the second pilot two.

All 80 independent checkpoint comparisons passed. The checks covered pilot position and stores, ship positions, headings, velocities and damage, escort progress, the raider’s exit course, the recorder and the paid berth. **Continue** kept the gun lock on the raider while the relief freighter remained the objective. The freighter stayed at its endpoint with its battle damage through the scan and delivery order. The recording became available at approximately 117 m. Early **O** and **E** inputs could neither divert the escort nor release the recording.

A separate retry check forced the freighter’s loss 41 seconds into the escort, after the raider broke away. The next attempt restarted at zero progress with a fresh raider and cleared the previous escape point.

The scan requested `routeKnocks` once. Sampling the two hammer rotations at 120 Hz from a fresh save gave peaks at 0.092 and 0.508 seconds. The audio cue schedules its impacts at 0.09 and 0.51 seconds. Repeating the interaction kept the delivery order and did not replay the cue.

The driver checked the six camera assignments and reached all twelve expected voice lines, including the next briefing. It found a nonempty recording for each. Check playback, timing and visual quality in the browser. Holding formation alone still gets the freighter through this encounter. Review that level of difficulty in play.

## Shot review

Open the [Half Fare rehearsal](http://127.0.0.1:9222/vale-service/review-starts.html?start=district) on the review Mac and click the highlighted button. Let the dialogue play for a full cycle. Skip scene jumps from the district to the paperwork. The [campaign gallery](http://127.0.0.1:9222/story-cameras/) is captured from the runtime. A single still may catch the cover midway through opening.

| Built-in imagegen guide | Exact prompt and reference input | What to compare in the game |
| --- | --- | --- |
| [Block 14](reference/second-register/greyhaven-block.webp) | [District prompt](reference/second-register/greyhaven-block.json) | Follow the shuttle above the roofs. Watch the warm windows go out in two groups. Check the second angle against the same pipe, gauge and wheel. |
| [Route recorder](reference/second-register/fare-recorder.webp) | [Hardware prompt](reference/second-register/fare-recorder.json) | Match the bridge, double container stack, paired chimes and amber lamps. Use [Scan target](http://127.0.0.1:9222/vale-service/review-starts.html?start=knocks) to trigger the strikers during flight. |
| [Night shift](reference/second-register/night-shift.webp) | [Ledger prompt](reference/second-register/night-shift.json) | Read the public cargo and tally, then Kade’s empty passenger column. The spring clip lifts on Vale’s last line. Check the graphite strokes and separate prints after 1.6 seconds. |

The guides inform the live models. The opening two views share a street, the encounter uses the same hull and beacon geometry as the third shot, and all three desk cameras share a hinged document. The runtime changes the page order to keep the passenger list hidden until Vale explains it. The skyline, shadows, weathering and indirect lighting still differ from the paintings.

To compare the active and passive approaches, try [the escort](http://127.0.0.1:9222/vale-service/review-starts.html?start=relief) and [the engagement](http://127.0.0.1:9222/vale-service/review-starts.html?start=guard). [Return to Greyhaven](http://127.0.0.1:9222/vale-service/review-starts.html?start=greyhaven) to deliver the recording or [visit Dispatch](http://127.0.0.1:9222/vale-service/review-starts.html?start=carbon) to accept the next job.

### Recheck uninterrupted audio

Run the following against the generated rehearsal site with Chrome installed. The directory should contain `review-starts.html` with the district button. The review machine currently serves it from the path below.

```sh
site="$HOME/Library/Application Support/Rook Meridian/Hearth/vale-service"
uv run --with playwright python scripts/play/register-playback.py "$site" district
```

The check watches the actual browser media elements in a temporary session and preserves completion events through the rehearsal’s automatic reload. It compares the file order with the six lines in the current script. All six recordings ended in order, including Vale’s last 9.12-second clip. Muted playback cannot assess emphasis, acting or mix. A separate pass checked the Orders buttons, formation, attacker lock and Carbon Copy launch in WebGL and the district and scan in the Canvas fallback. These checks used desktop Chrome with simulated landscape viewports.
