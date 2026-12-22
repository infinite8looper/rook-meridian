# Second Register · The last two crossings

From the repository root on Node 22, choose a fresh output directory. Omit the directory to run the checks without retaining any save files.

```sh
root=$(mktemp -d)
mkdir "$root/local" "$root/prior"
node scripts/play/register-escort.mjs direct "$root/local"
node scripts/play/register-escort.mjs service "$root/local"
node scripts/play/register-escort.mjs direct --previous "$root/prior"
node scripts/play/register-escort.mjs service --previous "$root/prior"
```

The local pilot starts at the Chapter 12 assembly field in Hollow Crown. The previous-system pilot accepts **Dead Reckoning** at Willow Hollow Station, the [Chapter 11 destination](REGISTER-MIDCOURSE.md), and flies through Hollow Lantern. Both stage the [same equipped Kingfisher](REGISTER-SERVICE.md). Earlier chapters, earnings and purchases are outside these starts.

To carry over the Chapter 11 ship, stores, damage and kills, generate a [midcourse pilot](REGISTER-MIDCOURSE.md) and load its dispatch save. This check begins at the berth with no additional upgrades.

```sh
water="$root/water"
mkdir "$water" "$root/resume"
node scripts/play/register-midcourse.mjs 11 --previous --resume-after=2 "$water"
node scripts/play/register-escort.mjs direct --from="$water/11-dispatch.json" "$root/resume"
node scripts/play/register-escort.mjs service --from="$water/11-dispatch.json" "$root/resume"
```

The pilot uses Orders, guns, missiles, batteries and nanobots, saves after the first escort and reloads to accept **In Good Order** by radio. The service route takes an optional detour to repair, buy stores and reload at the berth. Flight and damage run at 30 Hz locally and 10 Hz between systems. The pilot skips dialogue, advances accepted approaches directly and aims using the projected lead point. Flight seconds exclude those transitions.

## Checkpoints

Use the [browser driver](../scripts/play-driver.mjs) to load any exported JSON in a disposable session. Each filename starts with `direct-` or `service-`. The script refuses to overwrite existing pilots.

* **12-approach** and **13-approach** capture a moving pilot just before the scan. A separate restore check flies each scan again, verifies that the signal stays put when certified and checks the next order.
* **12-formation** and **13-formation** capture escorts underway. Restore checks compare the pilot, target, ship positions, hull, follower shields and formation progress. The reception has 27 followers and a lead in flight, then 28 waiting at the clock. Choose **Join formation** again after loading. Watch for the raider. Use **R** to acquire a hostile and **.** to cycle targets. Get a clear shot without firing through the passengers. Relying on F4 alone cost the lead in one of the previous-system flights.
* **13-dock** checks the certified clock and fleet on the final approach to Silver Harbor Shipyard.
* **13-complete** reopens Dispatch after the last payment. The pilot checks the completed log, independent flight, local work and the optional **Two drinks** invitation. **13-free** captures three seconds of ordinary forward flight after launch and checks that the next reload preserves the invitation and credits without restarting the campaign.

## Results · December 22, 2026

| Start | Route | Flight seconds | Lead hull, 12 / 13 | Final hull | Bots / batteries | Final credits |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Hollow Crown | Direct | 554 | 87 / 150 | 244 | 18 / 0 | 121,119 |
| Hollow Crown | Cedar Gate | 566 | 87 / 150 | 305 | 23 / 23 | 115,290 |
| Willow Hollow | Direct | 602 | 89 / 150 | 271 | 23 / 0 | 121,119 |
| Willow Hollow | Cedar Gate | 613 | 89 / 150 | 305 | 23 / 17 | 116,449 |
| Chapter 11 save | Direct | 602 | 89 / 150 | 197 | 17 / 0 | 118,050 |
| Chapter 11 save | Cedar Gate | 613 | 89 / 150 | 224 | 23 / 19 | 112,072 |

The carried pilot began with four kills and 64,320 credits. Both continuations ended with fourteen kills. The ten new bounties paid 2,230 credits and the two chapters paid 21,500 and 30,000. Cedar Gate charged this pilot 5,978 credits and restored a failed projector. These runs use one seed. The lead can die within seconds if a pilot delays intervening.

Before the placement fix the two signals shifted by 91–116 m on approach reload. After the fix, all 30 independent checks reported zero drift. Every route reached Silver Harbor, displayed all 13 chapter titles in the log including the final count of 619 and Baby, offered three jobs and flew 294 m in free play before reloading.

In muted Chrome with WebGL, **Scan target** on the two previous-system approaches advanced to the blockade and the shipyard respectively. The threat strip showed eight hostiles at the blockade, including nearby traffic. Orders counted only the five required fighters. These short checks did not cover voice delivery, sustained frame pacing or the entire route in a browser.

In a separate failure check the tester called the game's ship destruction handler on **Reception · 06** at formation, scan and dock. Each case cleared the clock and receipt, replaced the fleet at escort progress zero and retained the cleared fighters and credits after reloading.

## Review in the browser

After generating the two continuations in `$root/resume` above, run these commands from the repository root.

```sh
node scripts/play/register-review.mjs "$root/review" "$root/resume"
python3 -m http.server 8222 --bind 127.0.0.1 --directory "$root/review/site"
```

Open the [temporary pilots](http://127.0.0.1:8222/review-starts.html?start=assembly) and click the highlighted button. These use live models, cameras, captions and controls. The pilots are disposable. Use [the longer menu](REGISTER-MIDCOURSE.md#repeat-the-check) to include earlier checkpoints.

| Button | What to watch |
| --- | --- |
| Dead Reckoning | Yarrow has put up her own guarantee. Compare the [assembly beacon](reference/second-register/assembly.webp) and the lead ship with the view in flight. The [guide](reference/second-register/assembly.json) is an art reference only. |
| Follow the loose plate | Scan, listen for the B from the infirmary launch and press **R** to target a blockade fighter. The radio distinguishes required fighters from other hostiles in range. |
| Fly with the convoy | Join the central lane with **F4**. Use **R** to find the raider and keep the line of fire clear of both columns. Try saving close to a follower and reloading. The formation should stay put. |
| In Good Order | Compare the unlit and certified [clock](reference/second-register/clock.webp), its moving hands, two rows of fourteen lamps and the [handwritten entry](reference/second-register/ledger.webp) for passenger 619. See the [clock](reference/second-register/clock.json) and [book](reference/second-register/ledger.json) prompts. |
| Certify the arrivals | Scan the arrival beacon and look back at the waiting ships. Losing any passenger ship requires another crossing, even once the clock has been certified. |
| File the two registers | Dock at Silver Harbor. Check the count and final payment, then open Dispatch. |
| After the filing | Check the optional invitation and local work. Launch without taking a job to fly independently. |

The two release continuations from Chapter 11 reproduced the totals in the table. The WebGL cockpit at the first scan showed **5 REQUIRED +3** with the three other hostile contacts on that run. Counts depend on nearby traffic. The clock and beacon use their solid bodies for beam contact. Thin moving hands and lamps are visual details. Compare the book edges in the software renderer, where thin layered surfaces can still show seams.
