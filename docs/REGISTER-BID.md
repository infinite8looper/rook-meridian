# The Bidder · The auction and its receipt

Start with the Waylark that completed [Under Seal](REGISTER-SEAL.md). Accept the assignment at Willow Reach and use Orders to cross Solstice and Ironmere. In Crownwell, read the outgoing auction relay, clear the three Exchange cutters and recover the courier case. Payment arrives in space. Dock for Dispatch to accept **Half Fare** and launch toward Greyhaven.

## Repeat the flight

Run on Node 22 from the repository root. The two pilots come from the same opening. One kept the empty launcher and took the stamp first. The other bought twelve Flight Darts for 300 credits and took the time cell first.

```sh
root=$(mktemp -d)
mkdir "$root/opening" "$root/stamp" "$root/time"
node scripts/play/register-opening.mjs --shift "$root/opening"
pilot="$root/opening/2-dispatch.json"
node scripts/play/register-seal.mjs --from="$pilot" "$root/stamp"
node scripts/play/register-seal.mjs --from="$pilot" --reverse --restock "$root/time"
for branch in stamp time
do
  from="$root/$branch/3-dispatch.json"
  mkdir "$root/$branch/live" "$root/$branch/resume"
  node scripts/play/register-bid.mjs --from="$from" "$root/$branch/live"
  node scripts/play/register-bid.mjs --from="$from" --resume "$root/$branch/resume"
done
node --test tests/register-berth.test.mjs
```

Omit the output directory to run in memory. Every run opens each checkpoint in a separate game. **--resume** also reloads six times during the flight, on approach, after the first hit, with one cutter left, during the tractor pull, after payment and at the next berth.

## Inspect in the game

Use `play.loadSave` in the [browser driver](../scripts/play-driver.mjs) to open one of the exported pilots. Compare the live models and camera framing with the [exchange](reference/second-register/auction-exchange.webp) and [receipt](reference/second-register/auction-receipt.webp) studies.

| Pilot | What to check |
| --- | --- |
| `4-launch.json` | Follow Orders from Sunward to Crownwell. |
| `4-scan.json`, `4-approach.json` | Use **Scan target**. Watch the outgoing side of the relay. Check that the relay stays in place on Continue. |
| `4-kill.json`, `4-duel.json` | Press **R** to select a hostile. Check the cutters’ positions, headings and damage before and after Continue. |
| `4-two.json`, `4-last.json` | Confirm that only the surviving two cutters or the last one return. |
| `4-salvage.json`, `4-tow.json` | Choose **Recover cargo** on the first save. The case can be behind you after combat. To watch the pull, press N, then F2 and wait for the approach to finish before pressing B. On the second, leave the controls alone. Watch the beam bring the case aboard. Look for Lot 7 and listen to Vale explain his part in the filing. |
| `4-handoff.json` | Check the 7,800-credit payment. Select the nearby berth in Orders and choose **Dock for Dispatch**. Try selecting a different port before saving again. |
| `4-dispatch.json`, `4-fare.json` | Accept **Half Fare** at Dispatch or resume just after departure. Confirm that Orders offers a path to Greyhaven. |

## Why the berth changed on Continue

Dispatch honors any selected, eligible port before looking for the closest one. Without a saved selection, Continue used to select Crownwell’s first station, Glass Harbor, about 12 km from the handoff. That overrode Willow Harbor Station, less than a kilometre away in the original empty-launcher test.

Between Register assignments, Continue now leaves the target clear until a saved course or manual bearing is restored. A pilot can still choose Glass Harbor. An absent or obsolete bearing lets Dispatch find the nearest available berth. The focused tests also cover a plotted jump route, a manually selected gate, the finished campaign, Classic and free flight.

## Flight results · December 22, 2026

Both pilots started with three kills, 100 hull, 90 shields, five nanobots and five batteries. Damage was enabled. The flight driver steers toward the lead point, fires the stock gun, uses available missiles and spends batteries when shields run low. It updates travel at 10 Hz and local action at 30 Hz. Times end at the next launch and exclude dialogue and reading time.

| Starting missiles | In-flight reloads | Lowest shield | Batteries left | Willow Harbor range | Credits | Seconds |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 0 | No | 43.97 | 5 | 2,748 m | 27,242 | 143.63 |
| 0 | Yes | 36.30 | 1 | 2,768 m | 27,242 | 144.13 |
| 12 | No | 69.51 | 5 | 2,797 m | 26,942 | 138.97 |
| 12 | Yes | 32.47 | 3 | 2,953 m | 26,942 | 146.77 |

All four flights reached the relay at 1,860 m, cleared three cutters, spent all available missiles and kept full hull. Each pilot earned three 121-credit bounties in these runs. Another ship can land the last hit, so the pilot checks the actual credited kills separately from total losses. Reloading can change the subsequent fight and resource use.

All 48 independent checkpoint comparisons passed. Cutter 2 became the next objective on these four runs. In an earlier gun-only flight cutter 3 became the objective after cutter 1 fell. A separate test holds the lock on cutter 2 while Orders points to cutter 3. Checks compare the pilot's lock separately. At the receipt checkpoint the restored beam finished the pull and paid the reward once without another button press. Every payment checkpoint kept the same suggested berth and range on Continue.

An earlier flight with the initial broad-phase collision radius sampled 137 active beam frames. The nearest drawn segment stayed 62.05 m from the relay center. The full path to the case, including the part the beam had yet to reach, stayed at least 61.75 m away. The relay mesh fits within 16.54 m of its center. These routes all approached on the clear side. The obstructed case in the unit test checks acquisition, loss and a successful retry on the clear side.

The driver reached all twelve expected voice lines, including the next briefing, and found a nonempty recording for each. Check actual playback, timing, combat difficulty and camera framing in the browser.

## Camera and hardware review

| Built-in imagegen study | Prompt and reference | Check in the game |
| --- | --- | --- |
| [Exchange](reference/second-register/auction-exchange.webp) | [Production prompt](reference/second-register/auction-exchange.json) | Three unmarked cutters, copper radiators, amber sign, dish, outgoing slot |
| [Lot 07](reference/second-register/auction-receipt.webp) | [Production prompt](reference/second-register/auction-receipt.json) | Orange courier case, perforated auction slip, sale stamp, photograph |
| [Infirmary launch](reference/second-register/infirmary-launch.webp) | [Production prompt](reference/second-register/infirmary-launch.json) | Silhouette, windows, stripe, fins and four exhaust ports in flight |

Capture the actual production renderer at the start of the lid movement, then at the end of the line. Repeat at 844 × 390. Compare the cargo card with the next shot. The registration cross and the near side window should stay on the same side of frame. The case, relay and launch are native meshes. None of the three studies is a runtime background.

```sh
root=$(mktemp -d)
for age in 0.25 1.2 3.6; do
  uv run --with playwright python scripts/play/story-frames.py "$root/auction-$age" --slot register --chapter 4 --width 1440 --height 810 --age "$age"
done
node --test tests/auction-*.test.mjs tests/register-{bid,berth}.test.mjs tests/infirmary-launch.test.mjs
```

From flight, check that the courier case moves out of the rail while the cutters attack. A straight line through the exchange hull should block the tractor both on acquisition and during the pull. Move around to the outgoing side to regain the line of sight. The blocked and clear cases are covered separately in register-bid.test.mjs. If Ada is still speaking on pickup, the camera holds on the closed case until Vale takes over. Skipping the earlier instruction should skip the hold.
