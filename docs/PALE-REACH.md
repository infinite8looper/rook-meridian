# Pale Reach arrival

## Fly the freight approach

Open **Pale Reach · Freight approach** in the private review build. The pilot has already scanned Larch. Both carriers survived the depot fight. Rook has 76% hull and a working projector.

1. Resume in formation about 4.5 km from Pale Reach. At the patrol call, use **Select Pale Reach** if necessary, then **Request berth**. The equivalent keys are N and F3. The pilot stays alongside the convoy until the station has identified both ships.
2. Look for Larch dropping below Alder before they turn in. Control assigns the outer holding point to Rook. Alder has only one working drive. Larch follows, then Kade. Watch the queue count and the name on the centre instrument. An active request resumes automatically.
3. The nose should stay toward the door as the jets bring the pilot onto the rail. The two rows of blue lamps should pass to either side of the seat. The inner pressure wall has an amber observation gallery. The scene should end inside the lock.
4. Check the receipt for the 3,000-credit escort advance. Either take the captain’s statement or countersign the scan. Hear the answer to finish the record. The crew’s copy, damage slips and relief register can differ between crossings.
5. Open **Repairs**. Check the price, the ship on the stand and the name on the quote. This pilot owes 48 credits for the hull. On a short landscape screen open **Station menu** to go back to **Concourse**. The original receipt should still be there.
6. Launch with Kade. Pause during her reply. Continue and listen for the same voice and the next words of that line. Later, repeat this during the Greyfin rendezvous.

For combat, start at **Sable Passage · The second buoy**. Follow [the depot procedure](SABLE-PASSAGE.md). A pilot who took fire or spent stores may see a different bill. A pilot who lost Larch should see the loss entered on the second line of the receipt.

## Regenerate the review

From the repository root with Node 22, Chrome and uv available, choose an empty location outside the checkout. The gallery script builds the current source and runs both landings with muted Chrome. The optional `--parallel` flag runs them at the same time.

```sh
study=$(mktemp -d "${TMPDIR:-/tmp}/rook-pale.XXXXXXXX")
uv run --with playwright python scripts/play/pale-review.py "$study/site" --evidence "$study/logs"
python3 -m http.server 8094 --bind 127.0.0.1 --directory "$study/site"
```

Open [the comparison](http://127.0.0.1:8094/review.html) or [the flight](http://127.0.0.1:8094/review-starts.html?start=palefinal). The slider compares the [painted guide](reference/pale-reach/approach.webp) with the chapter camera at the same point in the shot. Compare the upper observation strip, antenna cluster, lower rim, pipes, two tanks and the position of the planet. The three inspection views place a fixed camera around the actual station. The Canvas study uses the desktop dimensions for registration. Its flight uses an emulated 844 × 390 touch screen.

The two flight galleries begin after combat so that damage, rank and arrival order are comparable. Chrome drives the controls while the simulation runs. Each capture directory contains the bundle fingerprint. The gallery rejects different builds. Preserve the raw evidence when comparing revisions, especially the queue samples in `flight.jsonl`. Retire the disposable site once superseded.

## Check the connected route and recordings

In another terminal, set `study` to the same directory. The first command flies from the second buoy through the battle and the desk in one desktop browser session. The pilot uses live controls and can lose the fight. The next two commands use separate saves to test both versions of Kade’s reply and the Greyfin radio call after Pause and after a cold Continue. Muting the output still lets Chrome verify the recording cursor and end event. Listen separately for voice casting, emphasis and lip timing.

```sh
uv run --with playwright python scripts/play/pale-flight.py "$study/site" "$study/defense"
uv run --with playwright python scripts/play/greyfin-radio.py "$study/site" "$study/radio"
uv run --with playwright python scripts/play/greyfin-radio.py "$study/site" "$study/touch" --phone --canvas
node scripts/play/defend-depot.mjs "$study/site" --from-launch
node --test tests/{pale-freight-rail,pale-reach-lab,game-camera-rendering,greyfin-radio,greyfin-freight}.test.mjs
```

The Node pilot runs the flight handlers from the ice works through the desk on a fixed simulation clock without rendering. The geometry checks sample the opening, jambs, closing leaves, traffic spacing and pilot sightline. For an interrupted approach, also verify the same carrier remains in the corridor at the same door opening. Keep the captains docked through the desk visit.

## Take the evidence to Strider

Begin at **Pale Reach · The freight desk**. Countersign the scan. Launch and wait until Kade sends coordinates. Use **N** then **F3** to request a berth on Copper Reach. The flight stops when three unidentified fighters intercept you.

Keep your guns cold while Kade calls them. Tap each call sign on the clock panel and wait two seconds for its reading before selecting the next one. Stay within 700 m. Write down which ship is eleven minutes slow. The other two readings are only seconds off.

Once the patrol fires, fight alongside Kade. After the last fighter falls, check Orders. If the berth is no longer queued, press **N** then **F3** again. Let Kade finish her report as you approach the moon. Meet Strider in the canteen, show him the matching clock when he describes the evacuation and attach the separate freight scan when he asks about the convoy.

Run either flight on the fresh site above. Chrome uses a new private pilot, real flight controls and muted sound. Each run writes a telemetry log and images to an empty directory. Check that the readings collected during the hails survive the battle, landing, conversation and next saved assignment.

```sh
uv run --with playwright python scripts/play/crossing-flight.py "$study/site" "$study/crossing"
uv run --with playwright python scripts/play/crossing-flight.py "$study/site" "$study/crossing-canvas" --canvas
```

Continue to [Greyfin’s recall, the relief battle and A borrowed suit](GREYFIN.md).
