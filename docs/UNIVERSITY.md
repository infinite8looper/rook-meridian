# From Greyhaven to Scholar’s Reach

Click the highlighted pilot on any review page. These local starts use disposable saves earned in Chrome or by the runtime flight tests. They need the private server on port 9222. Public builds omit the menu.

## Fly to the interview

* [Three seconds to noon](http://127.0.0.1:9222/print278/review-starts.html?start=noon) opens an optional visit to Greyhaven. Els has found the handwritten sheet. Choose whether to share the time with the harbour. You can also open the three clocks to see how she found it.

* [Greyhaven departure](http://127.0.0.1:9222/print234/review-starts.html?start=crossing) and [the turn at Crownwell](http://127.0.0.1:9222/print234/review-starts.html?start=gate). Open Orders to see the active leg. After each jump use the marked crossing. Orders tracks distance during the automatic approach. Cancelling returns control to the pilot.
* [University landing](http://127.0.0.1:9222/print234/review-starts.html?start=ring). Watch for approach and clearance, then choose **Join Kade at the table** on the Concourse.
* [Kade’s offer](http://127.0.0.1:9222/print234/review-starts.html?start=offer). Kade offers cover and a lead, with no fee. You can decline and return.
* [Interview Voss](http://127.0.0.1:9222/print234/review-starts.html?start=voss). Ask about the fire or about flying for Senet. The answer carries into the next flight.
* [Inspect the blue copy](http://127.0.0.1:9222/print234/review-starts.html?start=docket) or [start at the signatures](http://127.0.0.1:9222/print234/review-starts.html?start=stamps). Turn it over to check the field number and two red stamps. The notebook keeps the copy.
* [Back at the pad](http://127.0.0.1:9222/print234/review-starts.html?start=departure). Check hull and supplies, launch and follow Kade’s lead.

The university scenes use still paintings. The docket is a folded mesh with a traced burn, bent staple, two ink impressions and signatures. A later custody decision can add a pencil tally. The [front](reference/university/transfer.json) and [back](reference/university/visitors.json) have separate Imagegen source records. Recheck both orientations in WebGL and Canvas after editing the mesh or texture. The two sides must share the edge and the number should stay readable at 568 × 320.

## Reproduce

Use an empty private build path, a local HTTP server and the [course pilot earned after the telemetry job](GREYHAVEN-NOON.md). Set SITE to the build directory, URL to its served address, COURSE to the course save and OUT to a fresh working directory outside the repository.

```sh
node scripts/build.mjs --output "$SITE"
fly_university() {
  uv run --with playwright python scripts/play/greyhaven-university.py "$URL" "$@"
}
fly_university "$COURSE" "$OUT/flight"
fly_university "$OUT/flight/empty.json" "$OUT/paper" --question paper
fly_university "$OUT/flight/offer.json" "$OUT/pilot" --question pilot --phone
node scripts/play/review-university.mjs "$SITE" "$OUT/flight" "$OUT/paper" "$OUT/pilot"
```

The driver uses muted Chrome. The phone option exercises Canvas and touch in a landscape viewport. Review `guidance.jsonl` for repeated F3 prompts during automatic approaches and `route.jsonl` for flight state. Inspect the saved frames before sharing a new menu. A real phone and voice playback need separate checks.

## From the gate to Golden Anchor

The [Imagegen gate study](reference/university/gate.webp) uses two live cockpit frames. Its [source record](reference/university/gate.json) has the prompt. Check the live approaches above. See how the trusses sit between the fixed crowns, with two blue lenses per transformer, rotating segments behind them and moving filaments inside the opening. The Crownwell turn approaches from the side before the pilot aligns with the gate. Check the opposite angle on the way back.

These extra starts appear after adding the onward flight folders below.

* [Rift-3](http://127.0.0.1:9222/print234/review-starts.html?start=rift). Check Orders, pass through the gate, then listen for the Glass Anchor controller.
* [Glass Anchor hold](http://127.0.0.1:9222/print234/review-starts.html?start=hold). The four freighters waiting off the station share one amber label to keep the glass clear. Select a ship to see its name. The university has special clearance to continue when the controller finishes speaking.
* [Golden Anchor approach](http://127.0.0.1:9222/print234/review-starts.html?start=approach). Follow the landing ring marker. Hold while Kade calls the ground.
* [Four wakes](http://127.0.0.1:9222/print275/review-starts.html?start=fight). R selects a hostile. Press F2 to track it and hold J to fire. **Out of range** and **Aligning guns** mean the bank is waiting for a shot. Power stays available until the weapons fire. G uses a repair bot. This pilot starts with hull damage and no decoys or missiles. During reload the target panel reports the remaining time for a loaded launcher. Watch for the four fighters to separate and turn back for another pass. Once Kade rejoins, follow Orders to the pad.
* [The western cut](http://127.0.0.1:9222/print273/review-starts.html?start=cut) starts above the wash. Track the lower light to reach the dig. To hear from the crew first, ask Kade to check the ridge and hail Nell Ives. Let the approach play to see the landing or use **Skip landing** to cut to the workbench.

Compare the [first-frame design](reference/university/western-cut.webp) and [Imagegen inputs and prompt](reference/university/western-cut.json) with the two ships in flight. The ground, sun, work lights, dust and aircraft stay in the game renderer through the receiver check. Without WebGL, the terrain uses a lighter mesh. Dust follows the depth of the terrain, ships and landing deck. The trench and loading scenes still use paintings.

[Check the signal](http://127.0.0.1:9222/print273/review-starts.html?start=beacon) or [start beside the table](http://127.0.0.1:9222/print273/review-starts.html?start=bench). Compare the [table study](reference/golden-field-table.webp) and [ImageGen prompt](reference/golden-field-table.json) with the steam above the spout, the cores and the tags. Watch the two landing circles from the approach. The drive wash should die away as the gear settles. [Go straight to the evacuation](http://127.0.0.1:9222/print273/review-starts.html?start=evacuate) to check the worker count and launch.

## Senet and the crew

* [Meet Senet](http://127.0.0.1:9222/print234/review-starts.html?start=senet). Choose whether to show the blue copy. If you keep it, Kade answers for you.
* [Study the two panels](http://127.0.0.1:9222/print234/review-starts.html?start=worklight). Lower the light. Look for the notch on the middle crescent, then the shallow stroke just inside the crescent below. Turn the stone with a drag. The actual cuts cast shadows across a [smoother stone surface](reference/university/panels.json).
* [Check Nell’s pencil marks](http://127.0.0.1:9222/print234/review-starts.html?start=tally). You gave the paper to Senet and answered the lamp crew. Choose **Launch with Senet** to read the report.
* [Compare the other report](http://127.0.0.1:9222/print234/review-starts.html?start=evacuate). Rook kept the copy and never answered the signal. The workers and panels still get out. **Continue to launch** begins the escape.

For a menu with the landing and evacuation starts, run the following after collecting the earlier pilots. The second flight tests the restored fight instructions. Use a separate folder with the other question's departure save and `--service` to compare the radio call and a fully supplied run.

```sh
fly_anchor() {
  uv run --with playwright python scripts/play/university-yards.py "$URL" "$@"
}
fly_anchor "$OUT/paper/depart.json" "$OUT/yards"
fly_anchor "$OUT/yards/fight-4.json" "$OUT/landing"
fly_anchor "$OUT/pilot/depart.json" "$OUT/other"
uv run --with playwright python scripts/play/golden-trench.py "$URL" "$OUT/landing/arrival.json" "$OUT/give" --give --signal
uv run --with playwright python scripts/play/golden-trench.py "$URL" "$OUT/other/arrival.json" "$OUT/keep" --phone
node scripts/play/review-university.mjs "$SITE" "$OUT/flight" "$OUT/paper" "$OUT/pilot" "$OUT/yards" "$OUT/landing" "$OUT/give" "$OUT/keep"
```

## Escape to Wick Sound

* [Launch with the tally](http://127.0.0.1:9222/print234/review-starts.html?start=escape). Read the manifest and choose **Continue to launch**. The survey relay looks back at the ring. **Return to flight** hands control back immediately.
* [The first break](http://127.0.0.1:9222/print234/review-starts.html?start=fracture). Watch each seam vent and lose its lights in turn. Compare with the [orbital collar study](reference/university/orbital-collar.webp) and its [source frames and prompt](reference/university/orbital-collar.json).
* [Lose the pursuit](http://127.0.0.1:9222/print234/review-starts.html?start=pocket). Choose **Go To** for the quiet pocket in Orders. Listen for Kade to call the stop. The cockpit should keep showing the range even when several hostile bearings converge near the sill.
* [Follow Kade through the ice](http://127.0.0.1:9222/print234/review-starts.html?start=ice). Leave formation engaged. Listen for Senet to identify the abandoned station. Check the [ice study](reference/university/quiet-pocket.webp) and [source frame and prompt](reference/university/quiet-pocket.json) against the flight. The ice shelves have collision surfaces, with a clear passage between them.
* [Dock at Wick Sound](http://127.0.0.1:9222/print234/review-starts.html?start=wick). Use **Dock** in Orders. An automatic beacon brings you in.
* [Enter the darkroom with Nell’s tally](http://127.0.0.1:9222/print234/review-starts.html?start=darkroom) or [with the copy Rook kept](http://127.0.0.1:9222/print234/review-starts.html?start=kept). Put the field print on the table. When Senet describes the map, compare Kez’s stone and read Rook’s note.

Compare the [pursuit study](reference/holosphere/pursuit.webp) and its [prompt](reference/holosphere/pursuit.json) with the live chase. Select the quiet pocket. Turn away slightly to separate the lavender navigation marker from the gun sight. The open red chevrons still point toward their contacts as they slide along the sill. On short windshields, look above the marker for both name and distance.

To include the first 24 starts, continue from the two receipts above. Use fresh flight folders. Each capture saves the latest pilot autosave beside the live frame. Check flight.jsonl for the moment shown in the frame. Several frames can share one autosave.

```sh
uv run --with playwright python scripts/play/golden-escape.py "$URL" "$OUT/give/receipt.json" "$OUT/escape"
uv run --with playwright python scripts/play/golden-escape.py "$URL" "$OUT/keep/receipt.json" "$OUT/other-escape" --phone
node scripts/play/review-university.mjs "$SITE" "$OUT/flight" "$OUT/paper" "$OUT/pilot" "$OUT/yards" "$OUT/landing" "$OUT/give" "$OUT/keep" "$OUT/escape" "$OUT/other-escape"
```

## Through the observation gallery

In the darkroom, choose **Compare Kez’s stone**. If Rook has the half-ticket, turn it over, then put it away and return to Senet. Join her by the window and listen to the receiver. Carry the print back to the deck. Both runs below check the launch control after reloading the deck. The first also reloads while reading the date stamp.

```sh
uv run --with playwright python scripts/play/wick-darkroom.py "$URL" "$OUT/escape/arrival.json" "$OUT/print" --ticket
uv run --with playwright python scripts/play/wick-darkroom.py "$URL" "$OUT/other-escape/arrival.json" "$OUT/other-print" --phone
```

## The print, the attack and the return

* [Compare the two stones](http://127.0.0.1:9222/print234/review-starts.html?start=compare). Turn Kez’s specimen. The stripe crosses the chip in Senet’s photograph and misses it on the specimen. Compare the [source study](reference/university/kez-survey-pair.json) with the lit mineral at Beckford, the Wick viewer and the notebook.
* [Launch from Wick](http://127.0.0.1:9222/print234/review-starts.html?start=deck). Look for the trolley, suspended hoist, stair, drums, hooded lights and their footprints on the deck. Launch and follow the perimeter camera. Return to flight takes control immediately. Fight the gunboats, strafe across their fire and tractor supplies. [Skip to the survey hole](http://127.0.0.1:9222/print234/review-starts.html?start=passage) to review the next leg directly.
* [Voll’s approach](http://127.0.0.1:9222/print234/review-starts.html?start=intercept). Watch her wing vanish before the sentries speak. Compare the hull, bridge, shutter banks and engine pair with the [deck and battleship study](reference/university/wick-and-margravine.webp) and [generation notes](reference/university/wick-and-margravine.json).
* [The torpedo run](http://127.0.0.1:9222/print234/review-starts.html?start=broadside). Incoming fire returns the camera to your cockpit. Leave the controls alone and the remote view can resume after two quiet seconds, through the first six seconds of the breakup. Steer or choose Return to flight to keep the helm.
* [Meet Tobin](http://127.0.0.1:9222/print234/review-starts.html?start=introductions). Check the [introduction study](reference/university/tobin-introduction.json) against [the coat](http://127.0.0.1:9222/print234/review-starts.html?start=coat). Compare [Nell’s tally](http://127.0.0.1:9222/print234/review-starts.html?start=rack) with [Rook’s blue copy](http://127.0.0.1:9222/print234/review-starts.html?start=othercopy). Story paintings frame the conversation. The paper and rack are interactive 3D objects.
* [Work at Greyhaven](http://127.0.0.1:9222/print234/review-starts.html?start=work). Visit Dispatch for the rank goal and Voss’s lead. Trade and other work count too. [Low Water](http://127.0.0.1:9222/print234/review-starts.html?start=freight) starts on the way to the missing shipment. [After payment](http://127.0.0.1:9222/print234/review-starts.html?start=recording), visit Dispatch and listen to the pump line.

## From the pump room to the starting grid

* [The live pump line](http://127.0.0.1:9222/print234/review-starts.html?start=pump) opens on Voss’s call. Watch the two knocks, release of the pawl, motor pickup and pressure rise. Back disconnects without filing. Compare the [pump study](reference/university/cobalt-pump.json) and the [blank register stock](reference/university/cobalt-register.json) with the moving parts and folded paper.
* [Check the launcher](http://127.0.0.1:9222/print234/review-starts.html?start=custody) or [intercept the courier](http://127.0.0.1:9222/print234/review-starts.html?start=contact). Follow in Orders. Fire one Yellowjacket on DISRUPT. Each division of the [projected scale](reference/holosphere/courier.webp) lasts one second from impact. Close to 700 m and accept the surrender while the timer is mint. [Recover the capsule](http://127.0.0.1:9222/print234/review-starts.html?start=pod) and return to Dispatch.
* [Inspect the signed sheet](http://127.0.0.1:9222/print234/review-starts.html?start=wages) and try [the other decision](http://127.0.0.1:9222/print234/review-starts.html?start=company). Only the court receives the twelve tokens. Both routes record the outcome at Cobalt Crossing in the notebook.
* [After filing](http://127.0.0.1:9222/print234/review-starts.html?start=paid) check how far you are from rank 11. [The second battery](http://127.0.0.1:9222/print234/review-starts.html?start=battery) is behind you. Use Face in Orders. Keep the pump intact and help the shift launch get away.
* [Kade’s course](http://127.0.0.1:9222/print234/review-starts.html?start=invited) starts under fire. Watch your shields. [The last relay](http://127.0.0.1:9222/print234/review-starts.html?start=terminal) takes you past Ivory Crossing Command, with a clear sightline to the Wager.
* [Talk to Hollis](http://127.0.0.1:9222/print234/review-starts.html?start=watch), [choose a circuit](http://127.0.0.1:9222/print234/review-starts.html?start=circuit) or [start from clearance](http://127.0.0.1:9222/print234/review-starts.html?start=race). The race clock waits for acknowledgment. The two lounge choices lead to different stories about Quill.

To reproduce the full 56-start menu, use the folders above and run these commands in order. Use a fresh output folder for a combat retry. Battle outcomes vary. The second pair of flights uses the same crews, evidence and damage saved at the first crossing. The phone option exercises landscape touch and Canvas in Chrome.

```sh
uv run --with playwright python scripts/play/wick-breakout.py "$URL" "$OUT/print/depart.json" "$OUT/breakout" --reload
uv run --with playwright python scripts/play/wick-breakout.py "$URL" "$OUT/other-print/depart.json" "$OUT/other-breakout" --phone --reload
uv run --with playwright python scripts/play/greyhaven-home.py "$URL" "$OUT/breakout/homeward.json" "$OUT/home" --reload --recover
uv run --with playwright python scripts/play/greyhaven-home.py "$URL" "$OUT/other-breakout/homeward.json" "$OUT/other-home" --phone --reload --recover
uv run --with playwright python scripts/play/pump-payroll.py "$URL" "$OUT/home/filed.json" "$OUT/pay"
uv run --with playwright python scripts/play/pump-payroll.py "$URL" "$OUT/other-home/filed.json" "$OUT/company" --phone --company
uv run --with playwright python scripts/play/cobalt-work.py "$URL" "$OUT/pay/settled.json" "$OUT/work"
uv run --with playwright python scripts/play/cobalt-work.py "$URL" "$OUT/company/settled.json" "$OUT/relief" --phone --rescue
uv run --with playwright python scripts/play/cobalt-hollis.py "$URL" "$OUT/work/invited.json" "$OUT/wager" --watch --reload --safe-grid
uv run --with playwright python scripts/play/cobalt-hollis.py "$URL" "$OUT/relief/invited.json" "$OUT/other-wager" --phone --reload --safe-grid
uv run --with playwright python scripts/play/wager-lap.py "$URL" "$OUT/wager/grid.json" "$OUT/lap"
uv run --with playwright python scripts/play/wager-lap.py "$URL" "$OUT/other-wager/grid.json" "$OUT/other-lap" --phone --outer
uv run --with playwright python scripts/play/missed-wager.py "$URL" "$OUT/other-wager/grid.json" "$OUT/miss" --reload
uv run --with playwright python scripts/play/bell-mine.py "$URL" "$OUT/other-lap/route.json" "$OUT/mine" --phone --print
node scripts/play/review-university.mjs "$SITE" "$OUT/flight" "$OUT/paper" "$OUT/pilot" "$OUT/yards" "$OUT/landing" "$OUT/give" "$OUT/keep" "$OUT/escape" "$OUT/other-escape" "$OUT/print" "$OUT/other-print" "$OUT/breakout" "$OUT/other-breakout" "$OUT/home" "$OUT/other-home" "$OUT/home" "$OUT/pay" "$OUT/company" "$OUT/work" "$OUT/relief" "$OUT/wager" "$OUT/wager" "$OUT/lap" "$OUT/other-lap" "$OUT/miss" "$OUT/mine" "$OUT/mine"
```

## From the starting signal to Hollis’s chart

* [Hear the bartender announce the race](http://127.0.0.1:9222/print270/review-starts.html?start=announce). Compare the gold racer with [the second start](http://127.0.0.1:9222/print270/review-starts.html?start=rematch). Follow the reflections on the canopy and the line of sight past the wings as the camera turns. The [Mainspring study](reference/wager/mainspring.webp) and [prompt](reference/wager/mainspring.json) document the design.
* [Watch a close finish](http://127.0.0.1:9222/print270/review-starts.html?start=close). This pilot originally skipped the broadcast. The review runs the flight recorder’s **Resume at the finish line** action. Watch Hollis cross the timing plane and climb over the batteries. When the cockpit returns, request a berth with F3.

* [Watch both ships on the starting grid](http://127.0.0.1:9222/print234/review-starts.html?start=starting) or [try the cockpit](http://127.0.0.1:9222/print234/review-starts.html?start=race). Acknowledge the briefing. Hold W, C for cruise and Tab for boost. On touch use Orders → Engage cruise and Controls → Helm → Boost. The left arc measures axial speed against the course limit and the right reads the throttle. Leave Hollis room by flying high through gates one and two.
* [Recover a missed gate](http://127.0.0.1:9222/print234/review-starts.html?start=miss). Cancel cruise and go around the rim to the purple diamond. Turn back toward the gold opening. [Try the rematch](http://127.0.0.1:9222/print270/review-starts.html?start=turn) to see the return to the line.
* [Fly the final bend](http://127.0.0.1:9222/print234/review-starts.html?start=lastbend). This pilot is already moving. If cruise cuts out, boost and reengage when Orders offers cruise again. [After the flag](http://127.0.0.1:9222/print270/review-starts.html?start=finish), request a berth and let range control clear you.
* [Collect Hollis’s chart](http://127.0.0.1:9222/print234/review-starts.html?start=winner) from the landing deck. Check the four marks under Bellwether Mine in the notebook. Launch on [the surveyed approach](http://127.0.0.1:9222/print234/review-starts.html?start=survey) or [the five-ring ore lane](http://127.0.0.1:9222/print234/review-starts.html?start=outer).

Use fresh folders and fly one lap at a time. The script preserves real autosaves. A sample can lag behind the hull in the screenshot. The review menu checks which timing plane the save actually reached before it offers the last bend.

## Defend Bellwether and find Quill

* [Listen to the distress call](http://127.0.0.1:9222/print234/review-starts.html?start=distress) or [join the defense](http://127.0.0.1:9222/print234/review-starts.html?start=gunboat). Wait for the challenge before firing. Use **Combat → Track** and hold **Fire bank**. When a ship goes down, check the new target and track again. The pilot on this run has nanobots left and no shield batteries.
* [Request a berth](http://127.0.0.1:9222/print234/review-starts.html?start=pressure-doors) or [meet the crew](http://127.0.0.1:9222/print234/review-starts.html?start=quill-apron). The Directorate came looking for Quill this morning. He needs proof that Senet sent you. Describe the field print or examine the lift receipt.
* [Launch on backup power](http://127.0.0.1:9222/print234/review-starts.html?start=long-measure). Check the names on the shift roll. This particular pilot lost the primary projector in combat. Launch without repairs to see the auxiliary unit bring the sphere online, or choose **Check supplies** to repair the ship. In flight use **Form up** to take station beside Quill’s transport.

## Quill’s convoy

* [Launch after repairs](http://127.0.0.1:9222/print234/review-starts.html?start=sphere). Launch from the mine and watch the grid spread from the instrument panel. Names follow the fine lines. Hidden ships should resolve into wireframes last.
* [Check the range cue](http://127.0.0.1:9222/print234/review-starts.html?start=rendezvous). The amber lock marks the selected destination. Use Go To in Orders to resume the escort. On short windscreens the range appears beside the destination name. [The surveyed approach](http://127.0.0.1:9222/print234/review-starts.html?start=survey-glass) also shows the ore coils.
* [Read the second paper](http://127.0.0.1:9222/print234/review-starts.html?start=brake-log). Compare the date with Kez’s ticket in the notebook and show Quill both papers. At the weighhouse window, look toward the freight berth to see the Long Measure.
* [Protect the convoy](http://127.0.0.1:9222/print234/review-starts.html?start=ambush) or [cover the last jump](http://127.0.0.1:9222/print234/review-starts.html?start=outer-screen). Open Helm, select Combat, use Track and hold Fire bank. Watch the shift roll and the transport’s hull.
* [Return with the receipt](http://127.0.0.1:9222/print234/review-starts.html?start=survey-home) or [return after the outer crossing](http://127.0.0.1:9222/print234/review-starts.html?start=outer-home). Compare the surviving crew from these two flights. The outcome depends on combat. Continue to the equipment shop in Greyhaven.

## The key to the shop

* [Talk to Tobin](http://127.0.0.1:9222/print234/review-starts.html?start=key). Rook has agreed to fly with Kade. The examiners are still watching the shop. Decide what to ask Tobin to do.
* [Call the tug crews](http://127.0.0.1:9222/print234/review-starts.html?start=sunday) and [close the shop](http://127.0.0.1:9222/print234/review-starts.html?start=shutters) start after those decisions. Check supplies and launch with Kade. During the blockade, listen for the effect of Rook’s choice.

## Check the flight controls on the way to Juniper Hollow

* [Formation above Greyhaven](http://127.0.0.1:9222/print234/review-starts.html?start=roof) starts with Kade. Use Join formation from Orders if separated. Watch the gap and bank as she turns.
* [Cobalt Crossing](http://127.0.0.1:9222/print234/review-starts.html?start=cobalt-run) and [Drift passage](http://127.0.0.1:9222/print234/review-starts.html?start=drift-passage) start near the relay and jump gate. Use Dock and check the nose, direction of travel and roll through entry and release.
* [Juniper approach](http://127.0.0.1:9222/print234/review-starts.html?start=juniper-approach) follows the convoy in. [Juniper receiving gallery](http://127.0.0.1:9222/print234/review-starts.html?start=receiving) starts directly outside the lock. Watch the wing traffic and the dish above the receiving lights. [The relay counter](http://127.0.0.1:9222/print234/review-starts.html?start=juniper-relay) starts after docking.

## Follow Shear flight to Verdant Gate

* [The Sundial](http://127.0.0.1:9222/print274/review-starts.html?start=sundial) approaches the scientists. Look for the movement Quill spots behind the windows.
* [Shear flight](http://127.0.0.1:9222/print274/review-starts.html?start=shear) joins on the frequency. [The torpedo run](http://127.0.0.1:9222/print274/review-starts.html?start=salvo) follows Shear Two’s round to the hull. Watch [the strikes](http://127.0.0.1:9222/print274/review-starts.html?start=impact). At [the breach](http://127.0.0.1:9222/print274/review-starts.html?start=breach), compare the torn plate, two streams of escaping gas and emergency lights with [the lighting study](reference/sundial/breach.webp).
* [Protect the transports](http://127.0.0.1:9222/print277/review-starts.html?start=sundial-fight) returns control at the start of the battle. Track and fire from the cockpit, then [follow the survey flight through the ice](http://127.0.0.1:9222/print275/review-starts.html?start=drift-jump).
* [Verdant Gate approach](http://127.0.0.1:9222/print275/review-starts.html?start=verdant-approach) begins in the next system. Use Dock from Orders. [Follow Long Measure](http://127.0.0.1:9222/print275/review-starts.html?start=gallery-queue) starts in the queue. Let Quill enter first. Watch the shutters move and the status of the station stay friendly through capture. Compare the gallery and the tracking dish to [the cliff study](reference/verdant-gate/port.webp). [Behind the yellow line](http://127.0.0.1:9222/print276/review-starts.html?start=refuge) opens on the landing deck.

* [Two keys](http://127.0.0.1:9222/print276/review-starts.html?start=keys) opens on the chart desk. Compare it to [the study](reference/verdant-gate/ledger.webp). [Ask Krell](http://127.0.0.1:9222/print276/review-starts.html?start=choice) about the missing people to see [the register](http://127.0.0.1:9222/print276/review-starts.html?start=list), or ask about the pilots. Both conversations lead to [the museum photograph](http://127.0.0.1:9222/print276/review-starts.html?start=book).
* [A bearing from Shear](http://127.0.0.1:9222/print276/review-starts.html?start=depart) starts on the deck. Launch, then request Dock when Shear gives the course. The ship should clear the first rock and follow the survey line to the opening while the radio calls continue.

## Across Azure Coast

* [The pilot light](http://127.0.0.1:9222/print276/review-starts.html?start=pilot-light) flashes beside the opening. Wait for the guide to turn away. At [Willow Landing](http://127.0.0.1:9222/print276/review-starts.html?start=coast), watch for the exit relay ahead on each ride.
* [The island under the cloud](http://127.0.0.1:9222/print277/review-starts.html?start=island) begins at the last relay. Return to flight keeps Kade on the radio. Request landing once and wait for clearance.
* [The ferry pier](http://127.0.0.1:9222/print277/review-starts.html?start=pier) resumes under landing control. Look for the boat and its wake to port and the control tower to starboard. Compare [the approach study](reference/azure-coast/final.webp) to the in-game view as the ship passes 22 metres above the runway. [Lift off](http://127.0.0.1:9222/print277/review-starts.html?start=climb) to check the projection and outbound ring.
* [The ferry bar](http://127.0.0.1:9222/print277/review-starts.html?start=hasumi) opens on the old ticket. Watch for a change of evidence when Hasumi describes the missing case. [Waiting for Hasumi](http://127.0.0.1:9222/print277/review-starts.html?start=folio) starts the next independent flight.

## Test the helm and assisted fire

* [Tin Roof patrol](http://127.0.0.1:9222/print278/review-starts.html?start=tin-roof) starts a hard optional fight in the Waylark with the early guns. Press N to select the marked fighter, F2 to Track and hold J. With aim assistance enabled, watch the barrels wait until the target comes around. Use A and D to strafe. Tin Roof is the allied flight. [Join the second wave](http://127.0.0.1:9222/print278/review-starts.html?start=tin-reserves) to check incoming rounds against the cockpit grid.
* [Slate Landing approach](http://127.0.0.1:9222/print278/review-starts.html?start=slate-ride) resumes a separate rank 14 pilot on the line toward the station. Check the exit marker ahead, then use N and F3 to dock after release. Watch the turquoise latches on berth B-04. Compare the [flight studies](reference/tin-roof/studies.json) with the live approaches.

## Slate Landing and the night watch

* [Kade’s call](http://127.0.0.1:9222/print234/review-starts.html?start=yard-call) starts with the pilot who earned rank 14 through four Dispatch jobs. Use **N**, then **F3**. Watch the relay marker and the release heading.
* [The night shift](http://127.0.0.1:9222/print234/review-starts.html?start=night-shift) opens the conversation at Slate Landing. [Onda’s pass](http://127.0.0.1:9222/print234/review-starts.html?start=onda-pass) starts at the inspection. Turn the pass, then choose which workers to check on. You can leave and come back.
* [Serpent assembly](http://127.0.0.1:9222/print234/review-starts.html?start=serpents) resumes the approach. Let Go To finish. Check the stop beside the patrol and listen for the next bearing.
* [Launch from Slate Landing](http://127.0.0.1:9222/print279/review-starts.html?start=slate-launch) through the illuminated lock. On the scaffold warning route, press **O** once at the lamps. The relay sends both flashes while you turn toward the batteries.
* [The time clock](http://127.0.0.1:9222/print279/review-starts.html?start=watch-clock) and [the north radiator](http://127.0.0.1:9222/print279/review-starts.html?start=north-radiator) are two steps in the same roll call. Read each with **O** within 650 m. [Cover the pressure bridge](http://127.0.0.1:9222/print279/review-starts.html?start=yard-guard) starts the fight after both readings. Press **N**, **F2** and hold **J**. Reengage **F2** as each guard is marked. Release **J** when Glass Heron is selected. Check the [gantry study and surface atlas](reference/quiet-landing/studies.json) against the crane, lamps and lock during release.

The counter uses three still paintings and an interactive pass. The reference list and prompts are in [the counter guide](reference/slate-counter/guide.json). The flight and combat starts run the live game.

## Fly with Glass Heron to Brass Spire

* Start [alongside Glass Heron](http://127.0.0.1:9222/print280/review-starts.html?start=heron). Press **N** then **F4** and watch the turn out of the yard. [Four pursuers](http://127.0.0.1:9222/print280/review-starts.html?start=heron-intercept) tests the breakaway. Press **F4** or tap **Break** to leave formation. Use **N** and **F2** to track a pursuer and hold **J** to fire. Release **J** when Glass Heron is selected. [Rejoin](http://127.0.0.1:9222/print280/review-starts.html?start=heron-rejoin) tests the return to formation.
* At [the western aperture](http://127.0.0.1:9222/print283/review-starts.html?start=spire-cross) press **N** then **F3**. Watch the three flashes on Heron’s port side. During [the inbound leg](http://127.0.0.1:9222/print283/review-starts.html?start=spire-inbound) press **N** then **F4**. When you have [clearance to land](http://127.0.0.1:9222/print283/review-starts.html?start=spire-berth) use **N** then **F3**.
* [Open the case](http://127.0.0.1:9222/print283/review-starts.html?start=spire-hold) and [turn the ticket over](http://127.0.0.1:9222/print234/review-starts.html?start=spire-slip). [Choose what to send](http://127.0.0.1:9222/print234/review-starts.html?start=spire-choice) to Hasumi. [Visit Sumi at the coat pegs](http://127.0.0.1:9222/print234/review-starts.html?start=spire-bench) after rescuing both workers and keeping the signed original.

* From inside the station, watch [the receiving mast](http://127.0.0.1:9222/print283/review-starts.html?start=spire-mast) and [the freight quay](http://127.0.0.1:9222/print283/review-starts.html?start=spire-quay). [Launch from Brass Spire](http://127.0.0.1:9222/print283/review-starts.html?start=spire-launch) to check the inner faces of the doors and the cockpit projector. Compare the arriving view with the [design study](reference/brass-spire/receiving-study.webp) and [material prompts](reference/brass-spire/receiving.json).

The hold and coat board use still paintings. The ship, port light, ticket and freight quay are rendered in the game. The [reference guide](reference/brass-spire/guide.json) records the art prompts. For fresh footage, use the `spire-watch` capture or the [browser checks](BROWSER-QA.md#crossing-to-brass-spire).

## Onda’s chart and the flight to Silent Arch

* [Onda’s call](http://127.0.0.1:9222/print234/review-starts.html?start=onda-call) comes after four Dispatch contracts. At Brass Spire, compare [the anonymous berth code](http://127.0.0.1:9222/print234/review-starts.html?start=onda-code) with [the signed inspection ticket](http://127.0.0.1:9222/print234/review-starts.html?start=onda-original). If you leave Onda waiting, [the second meeting](http://127.0.0.1:9222/print234/review-starts.html?start=onda-return) moves to the end of the bar.
* [Open the chart](http://127.0.0.1:9222/print234/review-starts.html?start=onda-chart). Choose **Tower** or **Passage** to check either end, then **Route** to see the line between them. [After copying the bearing](http://127.0.0.1:9222/print234/review-starts.html?start=onda-filed), return to port. Find Brass Spire Station under Pilot log → Rook’s notebook. Restock shield batteries before combat.
* [On departure](http://127.0.0.1:9222/print234/review-starts.html?start=arch-compass) the compass holds Onda’s original pencil bearing. The contact marker follows the aperture as the ship moves. [Cross on clearance](http://127.0.0.1:9222/print234/review-starts.html?start=arch-wait) and [check the count](http://127.0.0.1:9222/print234/review-starts.html?start=silver-count) through the windshield. Press **N** then **F2** after you receive the bearing to the lift.
* [Approach the lift](http://127.0.0.1:9222/print234/review-starts.html?start=silver-lift). Listen to the desk before heading for Cedar Spire. [Watch the relief pilots join](http://127.0.0.1:9222/print234/review-starts.html?start=silver-join) and [protect Onda’s wing](http://127.0.0.1:9222/print283/review-starts.html?start=silver-screen). Stay within 3 km of Onda.

The two conversations use still paintings. The hinged chart and mine are rendered in the browser. See the [reference guide](reference/onda-chart/guide.json) for the exact art prompts, points on the print and camera checks.

## Cedar Spire

* [Fly the ridge](http://127.0.0.1:9222/print234/review-starts.html?start=cedar-wing). This pilot has already joined Onda. Watch the relative range as the wing turns. To rejoin after manual flight, press **N** then **F4**.
* [Attack the generators](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-feeds). Press **N** to select an exposed feed. Use **F2** to approach it. If rock blocks the last generator, select **Climb above the rim** in Orders or press **N** then **F2**. In [this saved climb](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-rim) the helm is already engaged. When the rock warning clears, hold **J** to fire. Release it as soon as the landing gallery becomes the target.
* [Approach the lock](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-lock). All four generators are down. Watch the docking controller turn toward the entrance and line up before it starts the final approach. Follow the flight cue to the door.
* [Enter the gallery](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-case) or [start at the valve](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-tag). Watch the chain settle. Continue to [the three punches](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-mark) under the date. Take a photograph or remember where to find the tag.
* [Wake at the desk](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-chair). Follow the closed Folio from the governor to [the pressure door](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-door). Continue once to [watch the pressure fall](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-frost). The gauge and frost follow Rook’s voice. No switch or timing challenge is required.
* [Launch](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-deck). Compare the Cedar Spire station notebook entry after [taking the photograph](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-print) and after [memorizing the location](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-memory). Both pilots have the Folio and should hear Hasumi on departure.

## The roof watch and the empty chair

* [Kade’s signal](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-call). Look for Kade in the windshield and target display as the call comes in. The flight computer releases the western course. Listen for the steady light, then [approach her flight](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-rendezvous) with **N** and **F2**.
* [The rescue](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-rescue). Clear the gunboats and escorts. Select the next pursuer with **N**, track with **F2** and fire in range. With aim assistance on, hold **J** while tracking. Your wing can finish a damaged ship. Check which contact is still moving.
* [The old yard frequency](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-west). Take the western passage with **N** then **F3**. On [the far side](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-return), request landing at Brass Spire. Sumi should clear the flight on the way in. Kade keeps any unfinished calls at the table.
* [Supper](http://127.0.0.1:9222/print284/review-starts.html?start=empty-chair). Finish the recorded calls or skip to [Sumi’s question](http://127.0.0.1:9222/print234/review-starts.html?start=chair-choice). What should the morning shift know about Onda? Compare [the photograph](http://127.0.0.1:9222/print234/review-starts.html?start=chair-photo) and [the directions](http://127.0.0.1:9222/print234/review-starts.html?start=chair-valve). Check Kade’s hand on the closed Folio and Hasumi’s position relative to the empty seat.
* [Chapter 9](http://127.0.0.1:9222/print234/review-starts.html?start=chair-filed). The book has changed hands. Read the log, then select **Meet Hasumi and Kade** for the next lead.

## Three rings on Sunday

* [Meet Hasumi and Kade](http://127.0.0.1:9222/print234/review-starts.html?start=sunday-cup). Watch [Kade dress the cut](http://127.0.0.1:9222/print234/review-starts.html?start=sunday-dressing) and listen to the offer. Accept to take [the original address](http://127.0.0.1:9222/print234/review-starts.html?start=sunday-address). Ask for time and return for [Kade’s copy](http://127.0.0.1:9222/print234/review-starts.html?start=sunday-copy). Check both sides, reload [the call record](http://127.0.0.1:9222/print234/review-starts.html?start=sunday-back) and put the paper away before [saying goodbye](http://127.0.0.1:9222/print234/review-starts.html?start=sunday-collar).
* [Form on Hasumi](http://127.0.0.1:9222/print234/review-starts.html?start=veil-join). Press **N**, then **F4** once. Check the leader’s bank and spacing during the climb and watch the scout break away. At [the clearance](http://127.0.0.1:9222/print234/review-starts.html?start=veil-cross), press **N**, then **F3**. Hasumi should stay clear of the nose until the ship is through.
* [Fight through the screen](http://127.0.0.1:9222/print234/review-starts.html?start=veil-screen). Watch for Rei on a close pass. For [the withdrawal](http://127.0.0.1:9222/print234/review-starts.html?start=veil-withdraw), request the crossing with Orders and watch the turn between Winter Chain and Switchback. This pilot came from the flight that originally hit the battleship. [The landing in Eisenmark](http://127.0.0.1:9222/print234/review-starts.html?start=eisenmark-market) resumes at the foot of Bellfoundry Row.

## The Vahls and Tin Kettle

* [Turn the chair](http://127.0.0.1:9222/print234/review-starts.html?start=emil-chair) and look at Emil. At [the reading](http://127.0.0.1:9222/print234/review-starts.html?start=emil-reading), ask what he remembers or take your hand back. Watch which hand rests on the brass and which wrist is bandaged.
* Compare [the uncovered contact](http://127.0.0.1:9222/print234/review-starts.html?start=emil-slate) with [the leather cap](http://127.0.0.1:9222/print234/review-starts.html?start=emil-cover). Emil writes in silence. Reload either save and read the same answer. [Greta’s directions](http://127.0.0.1:9222/print234/review-starts.html?start=emil-stairs) lead to the next flight.
* [Take relay 40](http://127.0.0.1:9222/print234/review-starts.html?start=marta-relay) with N then F3. Watch Tin Kettle get in line ahead. [Hold for inspection](http://127.0.0.1:9222/print234/review-starts.html?start=marta-inspection) and wait for the freighter to clear customs before the gate. [Take the freight lanes](http://127.0.0.1:9222/print234/review-starts.html?start=marta-water) after Marta marks the route or [start at Juniper Rest](http://127.0.0.1:9222/print234/review-starts.html?start=marta-landing) and climb the green stairs.
* [The empty stool](http://127.0.0.1:9222/print234/review-starts.html?start=otto-coat) and [Otto’s first courier](http://127.0.0.1:9222/print234/review-starts.html?start=otto-wire) show the coat and his response to Rook. On [the empty terrace](http://127.0.0.1:9222/print234/review-starts.html?start=otto-water), watch the spillway, the drain under the motor and the light on the paving. Check both pairs of boots on [the steps to the ship](http://127.0.0.1:9222/print234/review-starts.html?start=otto-stairs).

## Amber Rest and the night shift

* [Fly from the terraces](http://127.0.0.1:9222/print234/review-starts.html?start=amber-start) with N then F2. Keep Otto within 6 km. At [the first attack](http://127.0.0.1:9222/print234/review-starts.html?start=amber-attack), select a hostile with N, track with F2 and fire. Check Orders when [the reserves arrive](http://127.0.0.1:9222/print234/review-starts.html?start=amber-reserve).
* Use N then F3 with [four interceptors returning](http://127.0.0.1:9222/print234/review-starts.html?start=amber-berth) or [all five](http://127.0.0.1:9222/print234/review-starts.html?start=amber-five). Look for the patrol approaching the door from the other side of the station. The course should keep you clear while you wait for a berth.
* [Follow the grease stain](http://127.0.0.1:9222/print234/review-starts.html?start=amber-cuff) to Anja’s press. Compare [one unanswered call](http://127.0.0.1:9222/print234/review-starts.html?start=amber-search) with [five pencil marks](http://127.0.0.1:9222/print234/review-starts.html?start=amber-lift). Reprint the sheet, then send the tug. The numbers at the top belong to the pilots you just flew with. The names below are the crew going out next.
* Look at [Rika’s proof](http://127.0.0.1:9222/print234/review-starts.html?start=amber-ink), [the lift boy’s gloves](http://127.0.0.1:9222/print234/review-starts.html?start=amber-tin) and [Niko’s key](http://127.0.0.1:9222/print234/review-starts.html?start=amber-key). Listen for [Otto’s name on the stairs](http://127.0.0.1:9222/print234/review-starts.html?start=amber-cost). [Collect the signed copy](http://127.0.0.1:9222/print234/review-starts.html?start=amber-copy) and [launch for the yard](http://127.0.0.1:9222/print234/review-starts.html?start=amber-yard). An ejected pilot has 90 seconds of air. Use the tractor to pick them up.

## The fitting slips and the rescue detour

* [Stay with Otto](http://127.0.0.1:9222/print234/review-starts.html?start=forge-rally) through [the bend in the lights](http://127.0.0.1:9222/print234/review-starts.html?start=forge-lamps). At [the fourth slip](http://127.0.0.1:9222/print234/review-starts.html?start=forge-four), watch the tower clear the bow. Hold **J** to fire. The four lances draw heavily on the reactor. Give the bank time to recharge between shots.
* [Ira’s canopy](http://127.0.0.1:9222/print234/review-starts.html?start=forge-voigt) starts with a pod already within tractor range. Press **B** and wait for confirmation. [Lea’s signal](http://127.0.0.1:9222/print234/review-starts.html?start=forge-brand) starts with a pilot nearly four kilometres away. Use **Fly to Brand**, or **Shift+N** to select her and **F2** to approach. On touch screens the air display has a switch. **Tractor all** picks up everyone within 1.5 km. Air runs out 90 seconds after ejection. **N** returns to your previous prototype.
* [All five aboard](http://127.0.0.1:9222/print234/review-starts.html?start=forge-ribs). Hold **J** and watch the wound in the plating. When the prototype goes, look left for the gantry folding into the flash. [Anja’s last call](http://127.0.0.1:9222/print234/review-starts.html?start=forge-run) leads into [the second channel](http://127.0.0.1:9222/print234/review-starts.html?start=forge-exit). Fly each light with **N** then **F2**. Use **N** then **F3** at [the crossing](http://127.0.0.1:9222/print234/review-starts.html?start=forge-hole).
* Compare the pilot log at Tidehaven with [all five aboard](http://127.0.0.1:9222/print234/review-starts.html?start=forge-all) and [three aboard](http://127.0.0.1:9222/print234/review-starts.html?start=forge-three). The first flight diverted to pick up Lea. The second used the tractor only when a signal was already in reach. Check the harbour numbers separately from the five names.

## A landing slot on Night Ferry

* [Watch the crossing](http://127.0.0.1:9222/print236/review-starts.html?start=tidal-reveal). Wait for Hasumi to clear the approach. For [Otto’s landing slot](http://127.0.0.1:9222/print236/review-starts.html?start=tidal-otto), use **N** then **F3** once. Rook should stop below the guns, turn to see the hangar and leave Otto a clear lane.
* [Resume during the wait](http://127.0.0.1:9222/print236/review-starts.html?start=tidal-berth). Without touching the helm, watch Otto finish his approach. Rook should move onto the centreline after Otto disappears inside. **Esc** cancels the order.
* [Meet Kade on deck](http://127.0.0.1:9222/print236/review-starts.html?start=tidal-flight-deck). Compare [the full register](http://127.0.0.1:9222/print270/review-starts.html?start=plans) with [two names unconfirmed](http://127.0.0.1:9222/print236/review-starts.html?start=tidal-three). The names come from the escape pods you recovered at the yard.
* [Decide who takes Niko’s key](http://127.0.0.1:9222/print236/review-starts.html?start=tidal-key), [ask Orrel who gave the order](http://127.0.0.1:9222/print236/review-starts.html?start=tidal-order) or [catch up with Ward after the crossing](http://127.0.0.1:9222/print236/review-starts.html?start=tidal-letter).

## Kade and Ward at the Badlands crossing

* [Wake up on the flight line](http://127.0.0.1:9222/print270/review-starts.html?start=bunk). Compare the crew’s welcome in Hamburg with [Orrel’s orders](http://127.0.0.1:9222/print270/review-starts.html?start=terms) after the crossing. [Hasumi says goodbye](http://127.0.0.1:9222/print270/review-starts.html?start=sail) just before Ward asks whether everyone is going. [Rook’s answer](http://127.0.0.1:9222/print270/review-starts.html?start=lead) returns you to the flight deck.
* These four illustrations use the [flight line references and prompts](reference/night-ferry-flight-line.json). The receipt opens separately so both halves can be read before the decision.

* [Match the laundry ticket](http://127.0.0.1:9222/print270/review-starts.html?start=proof), [answer Ward](http://127.0.0.1:9222/print270/review-starts.html?start=offer) or [launch from the carrier](http://127.0.0.1:9222/print239/review-starts.html?start=wing-launch). Wait for Kade, then use **N** and **F3**.
* [Approach in formation](http://127.0.0.1:9222/print239/review-starts.html?start=wing-hold) or [start inside the crossing](http://127.0.0.1:9222/print239/review-starts.html?start=wing-cross). Kade should stay to port and Ward to starboard. On [the far side](http://127.0.0.1:9222/print239/review-starts.html?start=wing-clear) both should emerge facing the same way as Rook.
* [Engage the picket](http://127.0.0.1:9222/print239/review-starts.html?start=wing-picket). Use **N**, then **F2** to track a fighter. With aim assist on, hold **J** in range. If you get over 3 km from Kade, use **N** and **F4** to rejoin.
* [Regroup](http://127.0.0.1:9222/print239/review-starts.html?start=wing-mend) after the fight. Request landing with **N** and **F3**. At [the lower repair berth](http://127.0.0.1:9222/print239/review-starts.html?start=wing-shop), let Selvedge Two clear the approach. [Continue inside](http://127.0.0.1:9222/print239/review-starts.html?start=wing-bunk) to hear the end of the radio call before speaking to Strider.

## Strider’s reunion and the inner fold

* [Hear Kade at the counter](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-kade) or [choose a question](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-choice). You can wait on the two answers. The note depends on what Rook did at Hearth.
* Compare [the letters at the piano](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-wall) with [the laundry ticket](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-ticket). Each answer follows its own thread through the return to Night Ferry.
* [Launch from the repair berth](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-launch). At [the split](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-split), Strider takes four fighters with him. Use **N** and **F3** when Kade clears you. [Cross the fold](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-cross) or [start at the far end](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-exit).
* [Approach the collector](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-dish) with **N** and **F2**. [Start in firing range](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-fight) and take down the receiver. With aim assist enabled, hold **J** when in range. Use **N** and **F2** for the next interceptor.
* [Rejoin Greyfin](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-muster). When Strider gives the order, follow [the mine passage](http://127.0.0.1:9222/print242/review-starts.html?start=bunk-fence) with **N** and **F2**.

## Frostline gate and the visitors’ entrance

* [Listen to the sentries](http://127.0.0.1:9222/print248/review-starts.html?start=ice-sentries). Wait for Kade’s order. [Join the fight](http://127.0.0.1:9222/print248/review-starts.html?start=ice-trials) and use **N** and **F2** to track the next fighter. Hold **J** in range with aim assist on. [Cover Kade](http://127.0.0.1:9222/print248/review-starts.html?start=ice-codes) until the lock releases.
* [Approach the gate](http://127.0.0.1:9222/print248/review-starts.html?start=ice-hold), [start mid-crossing](http://127.0.0.1:9222/print248/review-starts.html?start=ice-cross) or [look around at the exit](http://127.0.0.1:9222/print248/review-starts.html?start=ice-exit). Kade should come through to port, Ward to starboard. Wait for the captain’s call.
* [Follow the beacons](http://127.0.0.1:9222/print248/review-starts.html?start=ice-approach) through the ice to Juniper Harbor Station. The light pattern runs toward the prison. Select a light for its name and range. Use **N** to recover the mission target.
* [Wait in the landing queue](http://127.0.0.1:9222/print248/review-starts.html?start=ice-queue). Let Kade go through first. [Start on the concourse](http://127.0.0.1:9222/print248/review-starts.html?start=ice-ward) and choose **Enter the infirmary**.

## The visitors’ door and the return to Night Ferry

These starts load two pilots who flew here through the inner fold. Both have their own inventories, logbooks and answers to Strider. Choose the highlighted start. The menu keeps your regular pilot separate.

* [Enter the silent ward](http://127.0.0.1:9222/print256/review-starts.html?start=ward-rail), [listen to Ivers](http://127.0.0.1:9222/print256/review-starts.html?start=ward-pairs) or [pick up the fallen radio call](http://127.0.0.1:9222/print256/review-starts.html?start=ward-radio). The scene follows the recordings. Use **Continue** to advance a line early. **Flight menu** pauses playback.
* [Watch the reflection](http://127.0.0.1:9222/print256/review-starts.html?start=ward-vey) or [go straight to Kade’s warning](http://127.0.0.1:9222/print256/review-starts.html?start=ward-alarm). The scene waits for you to **Close the visitors’ shutter**. Look for the orange lamp to turn green before Rook speaks. [Resume with the shutter down](http://127.0.0.1:9222/print256/review-starts.html?start=ward-latch) or [inspect the duty book](http://127.0.0.1:9222/print256/review-starts.html?start=ward-ledger).
* [Check your reserves](http://127.0.0.1:9222/print256/review-starts.html?start=ward-launch) under **Hangar → Repair & resupply**. This pilot has no batteries left. Alternatively [launch after service](http://127.0.0.1:9222/print256/review-starts.html?start=bail-launch) or [join the pursuit](http://127.0.0.1:9222/print256/review-starts.html?start=bail-pursuit). Wait for Ward and Strider, then follow the lights using **N** and **F2**. Use **F** to restore shields and **G** for hull repairs.
* [Close on Downriver](http://127.0.0.1:9222/print256/review-starts.html?start=bail-tender). If you fall behind, use **N** and **F2** to reach the tender. Once nearby, use **R** and **F2** to track a fighter. Fire with **J** in range with aim assist on. Watch Orders for Linnet. Flash the signal lamp twice with **]**, wait for a reply, then flash once. [Tow Little May](http://127.0.0.1:9222/print256/review-starts.html?start=bail-may) with **B** when the call arrives. Keep within 1,500 m until the cable parts.
* [Cover the boats](http://127.0.0.1:9222/print256/review-starts.html?start=bail-boats), [watch Greyfin’s bridge transmission](http://127.0.0.1:9222/print256/review-starts.html?start=bail-bridge) or [approach the return gate](http://127.0.0.1:9222/print256/review-starts.html?start=bail-gate). Press **N** and **F3** to recover the approach if interrupted. [Start during transit](http://127.0.0.1:9222/print256/review-starts.html?start=bail-cross) and check both escorts’ headings [at the exit](http://127.0.0.1:9222/print256/review-starts.html?start=bail-home).
* [Hold at the challenge](http://127.0.0.1:9222/print256/review-starts.html?start=bail-mouth), [cover Kade as Night Ferry arrives](http://127.0.0.1:9222/print256/review-starts.html?start=bail-carrier), [finish docking](http://127.0.0.1:9222/print256/review-starts.html?start=bail-dock) or [go to the concourse](http://127.0.0.1:9222/print256/review-starts.html?start=bail-report) and choose **Meet the president**.

## The open envelope

These browser starts use temporary pilots from both returns to Night Ferry. They leave your own pilot alone. The [shot list](reference/night-ferry-report.json) records the sources for the ten stills.

* [Bring Ivers aboard](http://127.0.0.1:9222/print257/review-starts.html?start=post-steps) or [join the report](http://127.0.0.1:9222/print257/review-starts.html?start=post-ward). Leave the controls alone to hear each recorded line in full. Continue resumes a line in progress.
* [Slip the plate into the letter](http://127.0.0.1:9222/print257/review-starts.html?start=post-plate) or [match the laundry ticket](http://127.0.0.1:9222/print257/review-starts.html?start=post-linen). The question you asked Strider determines who gets the reply. The scene waits for you to handle the envelope.
* [Stay with Kade](http://127.0.0.1:9222/print257/review-starts.html?start=post-saucer), [look at the fourth signature](http://127.0.0.1:9222/print257/review-starts.html?start=post-signature), or [hear Ward out](http://127.0.0.1:9222/print257/review-starts.html?start=post-bunk). From [the concourse](http://127.0.0.1:9222/print257/review-starts.html?start=post-next), visit the mess for Ward’s work order.

## Ward’s work order

The [signals office](http://127.0.0.1:9222/print259/review-starts.html?start=dispatch) leads to the watch mess. Listen through the report, then turn the order over. [Ward’s signature](http://127.0.0.1:9222/print259/review-starts.html?start=debt) explains how you got off Hearth. Decide where to send the second coffee. The [two mess stills](reference/night-ferry-mess.json) use the same table, hatch, and clothing as the recovery deck sequence.

* [Check your loadout](http://127.0.0.1:9222/print259/review-starts.html?start=offer). Inspect opens the dealer. The launcher and its rounds are separate purchases. Pick how many you want before confirming. Return via the bar to hear Ward’s response.
* [Listen to the bench recording](http://127.0.0.1:9222/print259/review-starts.html?start=signed) and [brief the deck crew](http://127.0.0.1:9222/print259/review-starts.html?start=cradle). You decide when the carrier enters the cloud.
* [On the flight line](http://127.0.0.1:9222/print259/review-starts.html?start=carrier), check the projector, weapons and reserves. The launcher inspection selects Starbreaker on this pilot. After buying it, return to the concourse and inspect torpedoes to choose a quantity.
* [Launch with a full rack](http://127.0.0.1:9222/print259/review-starts.html?start=launch). Follow Orrel’s fix. Fire guns with **J** and torpedoes with **Q**. Plan for three generators. Save batteries for the [recovery aperture](http://127.0.0.1:9222/print259/review-starts.html?start=home).

For a fresh private build, run `node scripts/play/review-night-ferry.mjs <site> <earned-pilots>` after building the site. Keep the saves and generated review menu local.

## The dry strip and the reader

* [Meet Otto under the hangar roof](http://127.0.0.1:9222/print261/review-starts.html?start=arrivals). Let the landing conversation play. On [page one](http://127.0.0.1:9222/print261/review-starts.html?start=leaf), trace the glider or give Kade the page directly.
* Compare [the night desk](http://127.0.0.1:9222/print261/review-starts.html?start=desk) with [the saved ticket](http://127.0.0.1:9222/print261/review-starts.html?start=ticket). [Release the sling](http://127.0.0.1:9222/print261/review-starts.html?start=hand) when Senet has the cell, then go to the lab from the concourse.
* Let [Rowan file the print](http://127.0.0.1:9222/print272/review-starts.html?start=print) or [Ivers identify the recording](http://127.0.0.1:9222/print272/review-starts.html?start=voice). Save before confirming. The instrument should still show what your companion found when you return.
* [Sound the glyphs](http://127.0.0.1:9222/print261/review-starts.html?start=sound). Replay the notes under [the projection](http://127.0.0.1:9222/print261/review-starts.html?start=lit), then leave the Folio in the lab. Check Quill’s map with [the photograph](http://127.0.0.1:9222/print261/review-starts.html?start=map) or [the tape](http://127.0.0.1:9222/print261/review-starts.html?start=echo).

The [six new paintings](reference/juniper-lab.json) are stills. The projection and evidence controls run in the game. Build the private menu with `node scripts/play/review-juniper-lab.mjs <site> <earned-pilots>`.

## The wind on the ridge

* [At the stores counter](http://127.0.0.1:9222/print263/review-starts.html?start=stores), sign for the Lintel or visit the dealer. Compare the punched strips on the [return visit after exchanging ships](http://127.0.0.1:9222/print263/review-starts.html?start=motor). The strip at the top is the engine the cell encountered during recovery.
* [Take Ivers’s clearance](http://127.0.0.1:9222/print263/review-starts.html?start=pass) onto the runway. Give [the school glider](http://127.0.0.1:9222/print263/review-starts.html?start=glider) a moment. Look for the repair on the fabric and the knot at the nose. Let Kade and Rook finish talking.
* [Watch the glacier](http://127.0.0.1:9222/print263/review-starts.html?start=tower). The warning, windsocks, projected ships and radar run in the browser. Follow the formation over the ice and look for a second group. Reduced motion holds a representative frame. [Quill’s decision](http://127.0.0.1:9222/print263/review-starts.html?start=tools) leads to [Kade’s launch order](http://127.0.0.1:9222/print263/review-starts.html?start=scramble).
* Fly the defense in [the Lintel](http://127.0.0.1:9222/print263/review-starts.html?start=flight) or [the Jackal Crown](http://127.0.0.1:9222/print263/review-starts.html?start=jackal). Join the screen, engage the [launch vessel](http://127.0.0.1:9222/print263/review-starts.html?start=capital) and break off on Orrel’s orders. [Return to the ring](http://127.0.0.1:9222/print263/review-starts.html?start=return) to hear any unfinished approach calls.
* [Inspect the socket](http://127.0.0.1:9222/print263/review-starts.html?start=socket). Try the live engine on [the recovery hull](http://127.0.0.1:9222/print263/review-starts.html?start=engine) and on [a different hull](http://127.0.0.1:9222/print263/review-starts.html?start=copy). Compare the lights and punches, then use the cradle copy if the engine differs. The handle must lock before Rook calls it shut.
* Read [the register](http://127.0.0.1:9222/print263/review-starts.html?start=register) and watch for the last passenger. [Escort the lighter](http://127.0.0.1:9222/print263/review-starts.html?start=lighter) to [Night Ferry’s stern](http://127.0.0.1:9222/print263/review-starts.html?start=stern). Compare the [pencil tracing](http://127.0.0.1:9222/print263/review-starts.html?start=class) with [Otto’s original page](http://127.0.0.1:9222/print263/review-starts.html?start=bunk) before [the briefing](http://127.0.0.1:9222/print263/review-starts.html?start=board).

[Reference frames and prompts](reference/juniper-runway.json) include the [tower painting](reference/juniper-runway.webp). The people are still illustrations. Compare the moving formation against the sky, the line of the ridge, and the scope. Regenerate the local menu with `node scripts/play/review-juniper-ridge.mjs <site> <earned-pilots>`.

## The school line and four flights

These private reviews run on the local server with disposable pilots. The [shot list](reference/night-ferry-school.json) records the references and prompts. The portraits are still paintings. Judge the people, the lighting and how well the controls leave their faces clear.

* Start with [the returned coffee pot](http://127.0.0.1:9222/print264/review-starts.html?start=phone) or [the ticket](http://127.0.0.1:9222/print264/review-starts.html?start=ticket). Listen until Kade explains the stitching. The crew waits for you.
* [Use the tracing](http://127.0.0.1:9222/print264/review-starts.html?start=class) or [open Otto’s page](http://127.0.0.1:9222/print264/review-starts.html?start=bunk). Knock once for each stitch on the wing, or ask Kade to finish. Take the call. Connect the teacher to Class 2 for attendance or Bunk 06 to hear Mina read. Both routes let you decide.
* [Check the six places](http://127.0.0.1:9222/print264/review-starts.html?start=board) with Orrel. Once he names Alpha, use **Deck count** and **Launch order** to compare the two sides of the board. Hear [Otto’s answer](http://127.0.0.1:9222/print264/review-starts.html?start=otto) before heading to the flight line.
* Launch in [the Lintel](http://127.0.0.1:9222/print264/review-starts.html?start=gate) or [the Jackal Crown](http://127.0.0.1:9222/print264/review-starts.html?start=echo). Join Orrel within 320 m. When the battleship marks your position, hold A or D in one direction until **Echo clear**. Watch for the escorts crossing and the alignment of the ships on both sides of the gate.

## The wall and the receiving lock

* Inspect [the Jackal exchange](http://127.0.0.1:9222/print272/review-wall.html?start=exchange). The dealer lists which guns transfer. For [an older fit](http://127.0.0.1:9222/print272/review-wall.html?start=locker), return to the Concourse and choose **Equipment dealer → Guns → Your inventory → Fill empty mounts**. This uses guns you own. Compare the 20-second test before buying anything.
* [Follow Kade](http://127.0.0.1:9222/print272/review-wall.html?start=rim) in formation with F4, or [try the free Jackal refit](http://127.0.0.1:9222/print272/review-wall.html?start=jackal). Break when the wells are marked. Use N to select the next objective.
* [First generator with shields](http://127.0.0.1:9222/print272/review-wall.html?start=charged) or [with shields down](http://127.0.0.1:9222/print272/review-wall.html?start=core) · [Second](http://127.0.0.1:9222/print272/review-wall.html?start=second) · [Third](http://127.0.0.1:9222/print272/review-wall.html?start=third) · [Fourth](http://127.0.0.1:9222/print272/review-wall.html?start=last). Strafe above a well and hit the same core repeatedly to overload it. Keep short-range guns on standby until they can hit.
* [Watch the shield drain](http://127.0.0.1:9222/print272/review-wall.html?start=field), [ride the descent](http://127.0.0.1:9222/print272/review-wall.html?start=lock) or [continue inside](http://127.0.0.1:9222/print272/review-wall.html?start=city). Follow the city through the open leaves to check alignment. Wait for Ward’s bearing before using N and F2.

The [wall painting](reference/choir-wall.webp) and [prompt](reference/choir-wall.json) are design references. The review links run the game using temporary pilots on the local server.

## Flight controls and the city battle

Click the highlighted pilot. These local starts run the real game with disposable saves.

At the wall or in the city, press **R** to select the nearest attacker and **F2** to track it. At the wall the ship brakes and turns to aim. Inside the city it can pursue. Press **N** to return to the mission target. During a radio call on a phone, tap **Target**, then **Track**. Tap **Release** for manual flight.

Check the [combat display study](reference/holosphere/lock.webp) and [ImageGen prompt](reference/holosphere/lock.json) against [a live wall approach](http://127.0.0.1:9222/print272/review-wall.html?start=charged). The line points to the selected contact. Gold segments show its remaining hull and turn red at low health. A cyan line appears for shielded targets. Your own gun power appears next to the sight while firing.

* [Launch in the Lintel](http://127.0.0.1:9222/print272/review-starts.html?start=lintel) or [the Jackal Crown](http://127.0.0.1:9222/print272/review-starts.html?start=jackal). The orders come first on the Concourse. Launch, join Orrel within 320 m and follow the formation to the battleship. Passenger enquiries can wait. On the [original single-gun Jackal](http://127.0.0.1:9222/print272/review-starts.html?start=refit), choose **Review spare guns**, then **Fill empty mounts**. The six-gun Jackal has already done this at no cost.
* For a full-power start, try [four Violet Lances](http://127.0.0.1:9222/print272/review-starts.html?start=first) or [the second supply](http://127.0.0.1:9222/print272/review-starts.html?start=second). Hold the right mouse button and strafe. The sight shows remaining gun power. When it reads **Release to charge**, let go and watch the reserve recover. Move a target across a cockpit pillar, then hold V to check the rear window.
* [Try the locker guns under fire](http://127.0.0.1:9222/print272/review-starts.html?start=well) to test survival with the shields already down. [The coupling](http://127.0.0.1:9222/print272/review-starts.html?start=commit) starts just after a volley with about 1% power left.
* [Fly through the lock](http://127.0.0.1:9222/print272/review-starts.html?start=entry). At [Ward’s bearing](http://127.0.0.1:9222/print272/review-starts.html?start=course), use N then F2. During [the perimeter pass](http://127.0.0.1:9222/print272/review-starts.html?start=orbit), listen for the shield report. When [five targets appear](http://127.0.0.1:9222/print272/review-starts.html?start=marks), take the helm, get inside weapons range and destroy two power supplies. [Try the second in the Jackal](http://127.0.0.1:9222/print272/review-starts.html?start=second). Keep moving to avoid the platforms.
* Watch [the gate open](http://127.0.0.1:9222/print272/review-starts.html?start=film), [the pursuit](http://127.0.0.1:9222/print272/review-starts.html?start=chase), [the delivery](http://127.0.0.1:9222/print272/review-starts.html?start=delivery) or [the ceasefire](http://127.0.0.1:9222/print272/review-starts.html?start=home).
* For a shorter path through the briefing, let [Rowan file the print](http://127.0.0.1:9222/print272/review-starts.html?start=print) or [Ivers identify the recording](http://127.0.0.1:9222/print272/review-starts.html?start=voice). Take [Senet’s bearing](http://127.0.0.1:9222/print272/review-starts.html?start=map), let her [fit the core](http://127.0.0.1:9222/print272/review-starts.html?start=cradle) and [have Kade signal the school](http://127.0.0.1:9222/print272/review-starts.html?start=call). You still choose who takes the call.

During the pursuit, look for the clamps under the Jackal and the moving light from the core. The pins retract as the core leaves. Listen for the radio over the score during the gate opening. Compare the [lighting study](reference/choir-heart.webp) and its [ImageGen prompt](reference/choir-heart.json) with the live scene at 21.7 seconds. The study only guides the rendering.

## The first flight home

* [Hear Orrel’s offer](http://127.0.0.1:9222/print272/review-starts.html?start=terms) or [start in free flight at Hearth](http://127.0.0.1:9222/print272/review-starts.html?start=free). Orrel’s number changes who can take your next message. Either answer lets you keep flying.
* For a longer trip, [carry the permit to Pale Reach](http://127.0.0.1:9222/print272/review-starts.html?start=pale). Launch, then choose **Best path** to take the trade lanes. Once in Sunward, select the station and choose **Best path** again. F3 goes direct. The optional **Nav → Larch tally → Scan both slips** adds the evidence to your log. You can go straight to the bar without it.
* For a short trip, [take the civilian route to Waystation Nine](http://127.0.0.1:9222/print272/review-starts.html?start=nine). Check the bar after docking.
