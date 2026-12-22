# Carbon Copy · Find the launch in the recording

The night register points Rook to Ena Senda. Meet her through Dispatch at Greyhaven, then cross the jump hole to Scholar’s Reach. Collect all three acoustic capsules. Scan the reference transmitter to compare the recordings with a known signal. Protect the array from three attackers and listen for the loose plate on Vale’s infirmary launch.

## Repeat the flights

Start with the two active-defense pilots from [Half Fare](REGISTER-FARE.md). Use the same shell and Node 22. The time-first pilot has three batteries and the stamp-first pilot has one. Both still fly the stock Waylark, with 100 hull, 90 shields, five nanobots and no missiles.

```sh
for branch in stamp time
do
  from="$root/$branch/fare-resume/5-dispatch.json"
  mkdir "$root/$branch/carbon" "$root/$branch/carbon-resume"
  node scripts/play/register-carbon.mjs --from="$from" "$root/$branch/carbon"
  if [ "$branch" = stamp ]; then
    node scripts/play/register-carbon.mjs --from="$from" --resume "$root/$branch/carbon-resume"
    node scripts/play/register-carbon.mjs --from="$from" --resume --reverse
  else
    node scripts/play/register-carbon.mjs --from="$from" --resume --reverse "$root/$branch/carbon-resume"
    node scripts/play/register-carbon.mjs --from="$from" --resume
  fi
  node scripts/play/register-carbon.mjs --from="$from" --reverse
done
node scripts/play/register-carbon.mjs --from="$root/stamp/fare-resume/5-dispatch.json" --station --resume
```

The normal flight follows Orders. **--reverse** selects C, B and A through Contacts. **--resume** reopens the game during tractor extension and return, after partial deliveries, on transmitter approach, during combat and after payment. Every checkpoint also opens in a fresh game. **--station** flies to the nearest eligible berth to accept **The Third Vale** through Dispatch. Omit the output directory for an in-memory run.

## Inspect in the browser

Use `play.loadSave` in the [browser driver](../scripts/play-driver.mjs). Compare the [acoustic array](reference/second-register/acoustic-array.webp), [loose plate](reference/second-register/bad-plate.webp) and [spectrum analyser](reference/second-register/carbon-analyser.webp) studies to the game.

| Pilot | What to check |
| --- | --- |
| `5-dispatch.json`, `6-launch.json` | Hear Ena’s briefing or begin in flight. Follow Orders to the Scholar’s Reach jump hole. |
| `6-salvage.json` | Use **Recover cargo** for the objective. To choose a different capsule, press **L**, select **Loot**, choose the capsule and **Target only**. Approach with **F2**, cancel autopilot with **Esc** inside 1,500 m and use **Shift+B**. **B** pulls all reachable cargo. |
| `6-extend.json`, `6-tow.json` | Watch the first tractor beam extend or pull the capsule in. No further command is needed. |
| `6-one.json`, `6-middle.json`, `6-last.json`, `6-third.json` | Check the remaining identities and the second and third tethers. |
| `6-scan.json`, `6-approach.json` | Choose **Scan target** and listen to the reference note. Compare the distance and bearing after Continue. |
| `6-kill.json`, `6-duel.json`, `6-two.json`, `6-finish.json` | Check target locks and damage with three, two and one attacker left. Use **R** to target a hostile. |
| `6-handoff.json`, `6-dispatch.json` | Check the reward and accept the next assignment by radio. The docked save is available only with **--station**. |
| `6-customs.json` | Check the first route leg for **The Third Vale**. |

## Results · December 22, 2026

All eight radio flights and the additional station flight reached the next assignment with normal damage enabled. The driver advances travel at 10 Hz, recovery at 120 Hz and local combat and docking at 30 Hz. Times below exclude the dialogue. Each row gives the results for both starting pilots in the order **one battery / three batteries**.

| Recovery | Reloads | Lowest hull | Lowest shield | Credits at payment | Seconds to next assignment |
| --- | --- | ---: | ---: | ---: | ---: |
| A, B, C | No | 69.68 / 100 | 0 / 0 | 46,677 / 46,377 | 121.32 |
| A, B, C | Yes | 98.18 / 100 | 0 / 17.19 | 46,677 / 46,377 | 121.66 |
| C, B, A | No | 100 / 100 | 30.76 / 34.34 | 46,677 / 46,377 | 116.72 |
| C, B, A | Yes | 85.02 / 100 | 0 / 28.14 | 46,532 / 46,232 | 118.39 |

All three attackers fell in each flight. Rook received three bounties in six radio flights and two in the two C-first flights with reloads when another pilot finished one attacker. The driver checks the 10,200-credit reward separately from each 145-credit bounty. All eight pilots used their remaining batteries. Check the onward trip with depleted stores.

The station flight repeated the one-battery, A-first route with reloads. It received payment at 121.52 seconds, docked at Lantern Crossing Station at 226.59 seconds and launched at 231.82 seconds. The first leg of **The Third Vale** returns through the Greyhaven jump hole. From the station the hole was 56.1 km away. Answering Ena by radio put the same pilot about 3.2 km from it.

All 145 independent checkpoint comparisons passed. The checks covered the pilot, capsule identities, beam endpoints, transmitter, attack formation, target lock, damage, payment and next order. Active pulls completed without pressing the tractor key again. An extra **B** trial recovered the only capsule in range and preserved the other two. Both recovery orders kept full hull and shields until combat, including high-speed manual approaches.

The transmitter sounded once. **O** and **E** could neither skip recovery nor replay the reference during combat. All six camera cues ran in order. The loose plate sounded on the third opening cue and the first and last closing cues, each within one 30 Hz frame of its scheduled time. All twelve voice calls reached nonempty recordings. Use a browser to assess the audio mix, speech and actual camera framing.

## Review the scene on this Mac

Open [Carbon Copy](http://127.0.0.1:9222/vale-service/review-starts.html?start=spectrum) and press the highlighted button. This rehearsal plays the opening and closing back to back on a temporary pilot. Compare the receivers at the ends of the [dish](reference/second-register/acoustic-array.webp), the three empty and loaded slots in the [reader](reference/second-register/carbon-analyser.webp) and the [loose hatch](reference/second-register/bad-plate.webp) behind the white cross. The three ImageGen briefs cover the [array](reference/second-register/acoustic-array.json), [reader](reference/second-register/carbon-analyser.json) and [launch](reference/second-register/bad-plate.json). The game draws the hardware in 3D.

For live flight, start with [the three capsules](http://127.0.0.1:9222/vale-service/review-starts.html?start=triangle), [a beam already pulling](http://127.0.0.1:9222/vale-service/review-starts.html?start=tether) or [the last sample](http://127.0.0.1:9222/vale-service/review-starts.html?start=sample). Choose **Scan target** at [the transmitter](http://127.0.0.1:9222/vale-service/review-starts.html?start=forks). Check the four flashes as the dish turns. [Defend the array](http://127.0.0.1:9222/vale-service/review-starts.html?start=protect) or [finish the last attacker](http://127.0.0.1:9222/vale-service/review-starts.html?start=bearing) and follow the signal to 073°. [After payment](http://127.0.0.1:9222/vale-service/review-starts.html?start=ena), open the pilot log to replay the recording. Accept the next job by radio or stop at Lantern Crossing for supplies.

To check that the browser finishes all six recordings in order, run the following on the review machine.

```sh
uv run --with playwright python scripts/play/register-playback.py "$HOME/Library/Application Support/Rook Meridian/Hearth/vale-service" spectrum
```

The muted Chrome run completed all six clips. I checked the camera frames at 1440 × 810 and the landscape rehearsal at 844 × 390, including the Canvas fallback. A concurrent fallback run showed a blank portrait for Ena. An isolated rerun loaded both crew sheets and showed the portraits. Check slow connections and physical phones separately. The playback check measures completion and order. It does not assess delivery or mix.
