# Local browser verification

## The Vahls and Tin Kettle

Run `uv run --offline --with playwright python scripts/play/market-scales.py SITE PILOTS OUT` against a built game with earned `photograph/final-land.json` and `remember/final-land.json` pilots at Eisenmark. The recording clock must advance for each speaker. The slate must remain silent through reload. Check the printed caption against every letter and keep the hands and the edge of the plate visible on desktop and landscape touch.

On [the next flight](UNIVERSITY.md#the-vahls-and-tin-kettle), check clearance during capture, coast and release. Run `node --test tests/marta-lanes.test.mjs tests/lane-pilot-clearance.test.mjs`. Check the swept hulls between ticks as well as the distances at the ticks. At lane speed, two ships can pass through one another without a damage event.

### Inspect the water carrier

Choose [Salt Wren’s inspection](http://127.0.0.1:9222/print290/review-starts.html?start=halt) and wait for Marta’s reply. Check the carrier to the right of the sight, inside the pillar. [Visit the second relay](http://127.0.0.1:9222/print290/review-starts.html?start=second) and compare the hull after the gate. The damage and replacement plates should stay in place. A scan should update the existing vessel entry.

For close-ups, run `uv run --offline --with playwright python scripts/play/tin-kettle.py SITE PILOT OUT`. Supply the current local build and a raw classic save from the inspection hold. The script loads the pilot in an isolated browser, captures the cockpit and renders six additional angles on the same tick. Compare the result to the [design study](reference/tin-kettle/study.webp). Check the clearance above the pressure pipes, the upper turret over the starboard drive, the keel turntable, the ladder, and both flagship batteries. Recapture from the current code after changes.

On [final approach](http://127.0.0.1:9222/print290/review-starts.html?start=final), verify that the ocean comes into view through the ring. Cancel and resume Go To with **N**, **F2**. In [the cleared approach](http://127.0.0.1:9222/print290/review-starts.html?start=berth), press **N**, **F3** or tap the right-hand Dock switch. Watch the entire landing. The reticle should pass through the centre, the prompt to dock should disappear, and the concourse should show **Climb the green stairs**. Check the terrace conversation with `scripts/play/market-scales.py --terrace DIR` using a `clearance-juniper.json` pilot in each branch directory.

## Sable and Cedar counter visits

These [local station starts](http://127.0.0.1:9222/print285/review-starts.html?start=school) use staged free-flight pilots. Select the highlighted visit. At the pool, let the instructor take the line. Choose [Edda’s question](http://127.0.0.1:9222/print285/review-starts.html?start=edda), [play the invitation to Uli](http://127.0.0.1:9222/print285/review-starts.html?start=uli) or [bring his answer back](http://127.0.0.1:9222/print285/review-starts.html?start=reply). Each visit starts separately. [Uli’s bench](http://127.0.0.1:9222/print285/review-starts.html?start=pins) assumes the siblings have exchanged messages and the apprentices have learned to join the scraps. Ask about the clockwork and let him finish it.

On a fresh visit the manual controls should stay folded until requested. On the second pass try a single manual input, then let the character finish. Check that the rhythm plays in full and that leaving the counter before Uli answers cancels his voice. Also check the old partially entered saves with the resident and cylinder tests. The departure routes and survey costs are unchanged.

## Helm and Cedar Spire

Run `node --test tests/helm-*.test.mjs tests/formation-heading.test.mjs tests/stationary-pilot-contact.test.mjs tests/pilot-combat-pressure.test.mjs` for the close approaches. Check the swept hull as well as final position. A ship can finish at the right coordinates having hit the berth en route. Test both banks and both travel directions, and the heading through the stop. The scripted leader tests use the real pilot controls with a prescribed leader path.

Use [the private review starts](UNIVERSITY.md#cedar-spire) to fly the live ridge and service shaft. Verify the cockpit bearing and target labels and that the lock lines up before docking. Enter the gallery on foot. From a Chapter 8 pilot saved at the receiving deck before the first conversation, run the following command.

```sh
uv run --with playwright python scripts/play/cedar-gallery.py SITE BOARDING.json OUT
```

Both routes start from that save in separate muted Chrome contexts. Check every caption and recorded clip clock, reload after taking the book, and continue through the deck to departure. Inspect the paired desktop and touch-landscape frames under `photograph` and `remember`. A running clock cannot establish voice quality. Check on an actual phone separately. Keep pilot saves and browser captures out of the public site.

The service tag should swing from the valve and the camera should move closer before the decision. The pressure dial starts near the right tick, swings down to the lower left and settles against the stop. Compare the starting, falling and gauge frames against the [two ImageGen plates and prompts](reference/cedar-gallery/inspection.json). Test reduced motion and WebGL disabled separately. Both should leave a full painting with working dialogue. In the departure frame look for Hasumi’s orders on the centre display. No generator brackets or instructions from Onda should survive a reload at the door.

For a combat check, use [the rescue](http://127.0.0.1:9222/print284/review-starts.html?start=cedar-rescue). Press **N**, **F2** and hold **J**. Watch the gun percentage, brackets across the sill, shields and hull. Repeat when a second wingman crosses the reticle. After the battle request the western crossing. Check that the survivors form up before transit. Save at the far side, restore and request Brass Spire. On a direct flight the mast should authorize landing before the ship reaches the lock. A late wingmate or a call still in progress may require holding.

For the return, put the earned Brass Spire arrivals in `PILOTS/land.json` and `PILOTS/remember/land.json`. Use `uv run --with playwright python scripts/play/empty-chair.py SITE PILOTS OUT` to play both accounts of Onda’s death. Inspect the radio recap, key, photograph, spoken directions and transfer of custody. Check for the rank increase and the next invitation only on departure from the conversation.

## Crossing to Brass Spire

Run `uv run --with playwright python scripts/play/spire-hold.py SITE PILOT.json OUT` with a local build directory and a private Chapter 7 pilot cleared for the western aperture. A concourse save at Brass Spire skips the flight. Keep the output outside the repository. The script uses isolated, muted Chrome contexts.

* Press N then F3. Confirm that the receiving view faces Glass Heron, that relative speed settles and that only her port lamp flashes three times. Check the signal against the dark side of the hull. Use N then F4 to fall in and N then F3 at the receiving mast. Inspect the doorway, approach and release.
* Check the caption and ticket on desktop and at 667 × 375 with touch. Compare the closed case, velvet, ticket, decision and later coat board to the spoken cues. Read the back, reload, then send the code on one run and lend the original on the other. Check for clipping and early disclosure of the signature. A named recording checks the selected clip. Listen separately for performance and emphasis.
* Reload the pilot at the bench. The original is either still with Rook or already with Hasumi. Check the notebook and the actual survivor list. Use `tests/heron-slip.test.mjs` to exercise the other witness and a one-survivor outcome.

## The chart and Silver Spire

Run `uv run --with playwright python scripts/play/onda-chart.py SITE PILOTS OUT` against a local game build and the two earned rank-16 saves. PILOTS contains land-4.json for the anonymous code and lend/land-4.json for the signed original. Use an empty private output directory. The script checks the dialogue, recorded speech start, deferred meeting, both ends of the paper, copy, reload, departure and flat station notebook entry. Inspect opening.jpg, passage.jpg, filed.jpg and notebook.jpg on each device. Check the transition to the bar in lend/returnChart.jpg.

Use [the flight pilots](UNIVERSITY.md#ondas-chart-and-the-flight-to-silent-arch) to check the Onda mark, queued release, three pilots and Onda on arrival, the inbound bank, the relief crews and the patrol. Try manual thrust as well as a hands-off arrival. Run `node scripts/audit-mesh-culling.mjs --only Landmarks.silver` and `node --test tests/silver-lift.test.mjs tests/arch-guidance.test.mjs`. Re-record the five views with `node scripts/render-previews.mjs --only arch-reoffer,arch-yard-channel,silver-ore-lift,silver-lift-desk,silver-cloud-intercept --output OUT` and an absolute ROOK_CAPTURE_BUILD path to a fresh build. Inspect the steelwork, paper, display labels and lights against [the studies](reference/onda-chart/guide.json).

## Opening, first orders and service door

Select the highlighted start in [the temporary pilot list](http://127.0.0.1:8942/carrier-678/review-starts.html?start=nightdesk), revision `b74d5b9bb2075e29`. The local build keeps the pilot in memory. Refresh for another take. For a full opening, choose The Hollow Choir on a fresh profile. Regenerate all 138 starts with the [rehearsal script](../CONTRIBUTING.md#rehearse-an-opening-or-workshop-scene). See the [continuity audit](CAMPAIGN-CONTINUITY.md).

* [Compare Hearth with the painting](http://127.0.0.1:8942/carrier-678/review-hearth.html) or [start at the booth](http://127.0.0.1:8942/carrier-678/review-hearth.html?start=askkade). Hide the game interface to inspect the table. Restore it to continue the conversation.
* [At admissions](http://127.0.0.1:8942/carrier-678/review-starts.html?start=nightdesk), explain why you need the bartender before clicking anything. Visit Equipment early, try a patron, pause and read the log. Check that the game still directs you to the right table.
  * Walk to the counter. Check the voice when Olin directs Rook to Kade. He should glance towards the booth and then down at the change. Check the collar, cuffs, floor, scale of the shelves, contact with the cloth and whether the cups and bottles look grounded. Review the [installed recording](http://127.0.0.1:8942/carrier-678/assets/voices/d0ae8210f47aafb631bd.mp3) separately if needed.
* [At Kade’s table](http://127.0.0.1:8942/carrier-678/review-starts.html?start=askkade), try both questions. Check the pause before Kade replies and whether Rook sounds concerned about Lonner and hesitant about being without a ship. Inspect the speaker, mouth and text together. Look out at admissions. Check the far water, lights, moving shuttle and doctor while changing rooms.
* [The open offer](http://127.0.0.1:8942/carrier-678/review-starts.html?start=openoffer) returns to the bar after choosing Come back later. Can you tell where the offer is, how the hospital can reach you and whether you have a ship? Compare the log before and after signing.
* [Launch the Waylark](http://127.0.0.1:8942/carrier-678/review-starts.html?start=wardlaunch). Check the left Orders display and try [short landscape](http://127.0.0.1:8942/carrier-678/review-landscape.html?start=wardlaunch). Try the Orders button for selection, Go To Ward and Join Ward’s formation. Stay with Orders through the lane and Alder’s departure. Check that the reason to wait remains visible.
* [The Isar approach](http://127.0.0.1:8942/carrier-678/review-starts.html?start=isararrival) resumes on Ward’s wing six seconds before the cruiser arrives. Listen for the handoff between Ward and the port. Can you explain why the convoy is waiting and when to move again?
* [The Foundry payment](http://127.0.0.1:8942/carrier-678/review-starts.html?start=freightpay) starts after docking. Try Launch before and after answering Ward. Check that the payment appears once and the instruction changes on the Concourse.
* [Cinder 19](http://127.0.0.1:8942/carrier-678/review-starts.html?start=cinder) starts on the diversion. Compare the pilot log with Orders before and after Ward calls the break. Return to the transport for the report.
* [Independent work](http://127.0.0.1:8942/carrier-678/review-starts.html?start=freework) starts after the first chapter. Find how much net worth you still need without opening Dispatch. Try a job and make sure its orders take priority.
* [The weather archive](http://127.0.0.1:8942/carrier-678/review-starts.html?start=fileweather) starts after docking on the second independent job. Read the pilot log and check the Concourse. Follow the direction to Dispatch, ask about the mailboat and file the report. Check the receipt and listen for Kade.
* [Kade’s next call](http://127.0.0.1:8942/carrier-678/review-starts.html?start=ashbycall) starts after the patrol and survey have paid. Find the course home. After meeting Kade, take the key and check the change of destination. Save partway through Lonner’s conversation and return to it.
* [The Juniper turn](http://127.0.0.1:8942/carrier-678/review-starts.html?start=juniperturn) starts between lanes with Lonner’s camera lead. Follow the new marker. Queue a gate request during the identification call. The instructions should tell you when to wait.
* [Inbound traffic](http://127.0.0.1:8942/carrier-678/review-starts.html?start=convoyeta) starts while the ships are still in the lane. In Watch, look for three staggered estimates. Each contact should become selectable on exit. Compare the instructions with Ward’s allocation of the two freighters.
* [The gray escort](http://127.0.0.1:8942/carrier-678/review-starts.html?start=grayescort) leaves a tender selected on purpose. Try Objective, Scan from outside 700 m, Go To, then Scan again when in range. Check that the log explains why the watch changes course after the pilot gives his statement. Try [the smaller landscape view](http://127.0.0.1:8942/carrier-678/review-landscape.html?start=grayescort) too.
* [Slate Reach after the handoff](http://127.0.0.1:8942/carrier-678/review-starts.html?start=slatework) starts after the signed receipt. Compare the Concourse, Pause, pilot log and Dispatch. Can you find out what brings Kade back?
* [Milo’s clearance](http://127.0.0.1:8942/carrier-678/review-starts.html?start=rellpermit) starts just after the Sunward crossing. Fly alongside him and wait for the patrol to challenge him. Compare relaying his permit with keeping the copy aboard. Try [short landscape](http://127.0.0.1:8942/carrier-678/review-landscape.html?start=rellpermit) during the decision.
* [The canteen](http://127.0.0.1:8942/carrier-678/review-starts.html?start=copperbrief) uses the witnessed permit. Find the bartender’s contact, read the account Kade has received and postpone the escort. Check that returning to the table resumes the offer.
* [The convoy flight plan](http://127.0.0.1:8942/carrier-678/review-starts.html?start=borderlaunch) starts after accepting Kade’s offer. Launch and read the chart. Identify the first deadline and the optional scan.
* [Meet Alder](http://127.0.0.1:8942/carrier-678/review-starts.html?start=aldermeet) starts with a new clearance. Resume, close to 2.5 km and try forming up on either ship.
* [The freight desk](http://127.0.0.1:8942/carrier-678/review-starts.html?start=paledesk) assumes both crews survived and you scanned Iona. Compare leaving immediately with countersigning the receipt. Request a berth when Kade gives the coordinates.
* [Strider’s table](http://127.0.0.1:8942/carrier-678/review-starts.html?start=stridertable) assumes you let Kade finish the challenges. Try leaving the table during the offer. Resume and check how both answers lead to Greyfin.
* [The casualty roll](http://127.0.0.1:8942/carrier-678/review-starts.html?start=greyfinroll) follows the civilian frequency answer. See if the contradiction with the previous day’s flight comes through. Try declining the proposal and returning to Kade.
* [Kez at the ladder](http://127.0.0.1:8942/carrier-678/review-starts.html?start=kezladder) starts after returning to sign the plan. Take either question, leave for the Concourse and return. After the confrontation, check the clue and the reason for the new destination in the log.
* [The infirmary call](http://127.0.0.1:8942/carrier-678/review-starts.html?start=beckfordlab) begins in Van Esch’s lab. Can you tell why you came here and leave the call without losing the main conversation?
* [The optical bench](http://127.0.0.1:8942/carrier-678/review-starts.html?start=stonebench) begins with the ticket. Try the lamp at two angles, check the notebook and return to Van Esch. Listen for his reaction to your evidence.
* [Separate routes](http://127.0.0.1:8942/carrier-678/review-starts.html?start=lanternsplit) begins at Bell’s farewell after a simulated defense. Check why Kade leaves, which hole opens and who can help on the other side.
* [The apprentice’s pay](http://127.0.0.1:8942/carrier-678/review-starts.html?start=tobintin) opens the inspection. Try the hasp, the tray, Back to Tobin and leaving Equipment without spending anything.
* [While Kade is away](http://127.0.0.1:8942/carrier-678/review-starts.html?start=quillwork) continues from the tool tin through the counter to the Concourse. Check which part of the rebuild payment counts towards the next dispatch. Reopen the log after earning money.
* [The university interview](http://127.0.0.1:8942/carrier-678/review-starts.html?start=vossoffer) can be declined and resumed. Check why Kade wants you there and what the offer pays.
* [The burnt docket](http://127.0.0.1:8942/carrier-678/review-starts.html?start=bluedocket) has two sides. Check which detail puts the dig on your chart and where the log sends you next.
* [Leave with Kade](http://127.0.0.1:8942/carrier-678/review-starts.html?start=researchyards). Use Orders for the two lanes, gate and Glass Anchor approach. Check whether the commercial grounding message sounds like an instruction to you.
* [Senet’s copy](http://127.0.0.1:8942/carrier-678/review-starts.html?start=senetcopy) lets you choose who keeps the docket. Compare the record with the conversation.
* [The shallow cut](http://127.0.0.1:8942/carrier-678/review-starts.html?start=panelcut) starts at the work light. Check the crew count and who takes the panels before launch.
* [The trench departure](http://127.0.0.1:8942/carrier-678/review-starts.html?start=iceflight) begins at the launch briefing. Check whether it is clear that the goal is escape. Break formation in the ice and try to find Wick Sound again.
* [Senet’s field print](http://127.0.0.1:8942/carrier-678/review-starts.html?start=wickprint) begins in the darkroom. Check the date, the stripe on the stone and the evidence on the ticket.
* [The perimeter receiver](http://127.0.0.1:8942/carrier-678/review-starts.html?start=wickwindow) starts at the window. Follow the alarm back to the deck. Who has the print now?
* [Wick Sound’s open channel](http://127.0.0.1:8942/carrier-678/review-starts.html?start=wickexit) starts on the launch deck. Listen to the unidentified voice as the gallery breaks apart.
* [Kade at the survey hole](http://127.0.0.1:8942/carrier-678/review-starts.html?start=surveyhole) starts on her wing. Compare Orders with what she says before the crossing.
* [The two pilots](http://127.0.0.1:8942/carrier-678/review-starts.html?start=vollhail) have made a claim. Check the log before and after Senet speaks. Can you find the earlier call that made her believe them?
* [The receipt](http://127.0.0.1:8942/carrier-678/review-starts.html?start=tobinreceipt) starts with Nell’s rack in Rook’s care. Compare the field number and tally. Check the pilot log on both sides of the handover.
* [Eight breakfasts](http://127.0.0.1:8942/carrier-678/review-starts.html?start=payingflight) opens just after the handover. Check what Kade is doing, what Rook must earn, and which jobs count.
* [The stopped watch](http://127.0.0.1:8942/carrier-678/review-starts.html?start=holliswatch) offers a question before the wager. Decline, then [return to the lounge](http://127.0.0.1:8942/carrier-678/review-starts.html?start=hollisagain). What does Hollis remember? What is he promising?
* [The race entry](http://127.0.0.1:8942/carrier-678/review-starts.html?start=wagergrid) lets you switch circuits. After launch, cancel the autopilot and use the Orders button to rejoin the grid.
* [The starting signal](http://127.0.0.1:8942/carrier-678/review-starts.html?start=wagerlights) waits for acknowledgement. Engage Cruise, hold Boost during the charge and steer through the first gold frame. Check the clearance on your left. Cross the opening ring again to finish.
* [The finish line](http://127.0.0.1:8942/carrier-678/review-starts.html?start=wagerfinish) lets you request a berth before the deck is clear. Wait for clearance. [Beside the ship](http://127.0.0.1:8942/carrier-678/review-starts.html?start=wagerdeck), find out why Hollis wanted to see Rook alone.
* [Hollis’s chart](http://127.0.0.1:8942/carrier-678/review-starts.html?start=orechart) has two approaches. Read the four fixes, change the route and copy it. Compare your choice to the notebook. [The copied chart](http://127.0.0.1:8942/carrier-678/review-starts.html?start=oredeparture) uses the surveyed fix.
* [The mine hail](http://127.0.0.1:8942/carrier-678/review-starts.html?start=minehail) starts before the examiner finishes speaking. Compare the radio and the pilot log. [The pressure lock](http://127.0.0.1:8942/carrier-678/review-starts.html?start=minelock) supplies a successful defense. Use Dock and see if Quill’s first question makes sense.
* [Quill’s proof](http://127.0.0.1:8942/carrier-678/review-starts.html?start=quillproof) uses the field print. Take a detour to the weighhouse and return. [The Long Measure](http://127.0.0.1:8942/carrier-678/review-starts.html?start=longmeasure) starts on the landing deck. Wait for clearance. Compare a full launch with skipping immediately and after the shutters open. Is Quill ahead of you each time? Can you tell why he needs his own ship and where to meet him?
* [Taking the lead](http://127.0.0.1:8942/carrier-678/review-starts.html?start=leadquill) starts after Quill’s call. Use Orders to lead his transport out. If you wander more than 5 km from him, check that Objective changes to the Long Measure.
* [The silent drive](http://127.0.0.1:8942/carrier-678/review-starts.html?start=quilldrive) starts at the ambush. [The gauge](http://127.0.0.1:8942/carrier-678/review-starts.html?start=pumprestart) starts with the drive back online, Pike lost and the fight still in progress. Who gives the next order?
* [In Pike’s place](http://127.0.0.1:8942/carrier-678/review-starts.html?start=takepoint), take the lead again. [Three returns](http://127.0.0.1:8942/carrier-678/review-starts.html?start=threecontacts) puts you near the jump hole with the incoming ships already there.
* At [the open passage](http://127.0.0.1:8942/carrier-678/review-starts.html?start=passageopen), try Dock before Quill’s confirmation. At [the queued jump](http://127.0.0.1:8942/carrier-678/review-starts.html?start=quillqueue), wait. Check that you cross without another command. Save during the crossing and continue.
* At [the planet-bound lane](http://127.0.0.1:8942/carrier-678/review-starts.html?start=planetlane), dock with the relay. Listen to Quill’s memories and follow the landing order. [The delivery](http://127.0.0.1:8942/carrier-678/review-starts.html?start=quillhome) starts on the Concourse. Find the payment and the way to the equipment shop.
* [One name missing](http://127.0.0.1:8942/carrier-678/review-starts.html?start=pikesletter) follows the loss of Orla Pike. [The examiners](http://127.0.0.1:8942/carrier-678/review-starts.html?start=examinerdoor) arrive while Quill and Senet are comparing notes. Check why the scientists have to leave again.
* [Kade’s postponed offer](http://127.0.0.1:8942/carrier-678/review-starts.html?start=krellchoice) starts after choosing Finish business here. Find Kade again. [The till key](http://127.0.0.1:8942/carrier-678/review-starts.html?start=tobinkey) lets you choose what to tell Tobin. [Two notebooks](http://127.0.0.1:8942/carrier-678/review-starts.html?start=twoescorts) starts just before you launch to escort the scientists.
* [Two wakes](http://127.0.0.1:8942/carrier-678/review-starts.html?start=twowakes) and [the last warning](http://127.0.0.1:8942/carrier-678/review-starts.html?start=lastwarning) cover the intercept. When does Kade release formation? Is it clear when you can defend Quill?
* [First light to port](http://127.0.0.1:8942/carrier-678/review-starts.html?start=cobaltline) and [a crate of glass](http://127.0.0.1:8942/carrier-678/review-starts.html?start=cobaltride) cover boarding and riding the first lane. Try canceling the approach, selecting another ship, then using Orders again.
* [Inbound traffic](http://127.0.0.1:8942/carrier-678/review-starts.html?start=cobaltwatch) and [two empty returns](http://127.0.0.1:8942/carrier-678/review-starts.html?start=cobaltescape) begin during and after the fight. Check the attackers left and the wait for lane control.
* [Gate line](http://127.0.0.1:8942/carrier-678/review-starts.html?start=driftline), [the Registry](http://127.0.0.1:8942/carrier-678/review-starts.html?start=registry) and [Sunday Best](http://127.0.0.1:8942/carrier-678/review-starts.html?start=sundaybest) follow the outpost’s call for help. Can you tell why the tugs came? Check what Rook remembers promising at the shop.
* [Flight sheet](http://127.0.0.1:8942/carrier-678/review-starts.html?start=gatequeue) has an early jump request. Wait through roll call. [Crossing](http://127.0.0.1:8942/carrier-678/review-starts.html?start=driftpassage) resumes inside the gate. At [the pump frequency](http://127.0.0.1:8942/carrier-678/review-starts.html?start=cedarwake), listen for the next lane before leaving the convoy.
* [Ice water](http://127.0.0.1:8942/carrier-678/review-starts.html?start=pumpchannel) and [the silent watch](http://127.0.0.1:8942/carrier-678/review-starts.html?start=silentwatch) cover the first Cedar Hollow relay and the search for the missing response. Try the Orders button after Kade marks the gate approach.
* [The bare frame](http://127.0.0.1:8942/carrier-678/review-starts.html?start=bareframe), [work lights](http://127.0.0.1:8942/carrier-678/review-starts.html?start=worklights) and [the tow line](http://127.0.0.1:8942/carrier-678/review-starts.html?start=towline) separate Go To at A8 from Dock at A7. Can you tell when to turn away from the gate and why?
* [Rearguard](http://127.0.0.1:8942/carrier-678/review-starts.html?start=gunboats) and [one left](http://127.0.0.1:8942/carrier-678/review-starts.html?start=onegone) isolate the gunboats. Watch the objective as the transports escape. Check that Quill tells you when to rejoin.
* [Clear of the patrol](http://127.0.0.1:8942/carrier-678/review-starts.html?start=icerally), [roll call](http://127.0.0.1:8942/carrier-678/review-starts.html?start=iceroll) and [inside the hole](http://127.0.0.1:8942/carrier-678/review-starts.html?start=icecrossing) cover the ice rendezvous and crossing to Drift-29.
* [Channel lights](http://127.0.0.1:8942/carrier-678/review-starts.html?start=channelmarks) and [the receiving gallery](http://127.0.0.1:8942/carrier-678/review-starts.html?start=galleryqueue) resume before and after requesting the berth at Juniper Hollow. Wait for Quill to dock.
* At [the ship-to-shore counter](http://127.0.0.1:8942/carrier-678/review-starts.html?start=junipercounter) listen for why Quill knows Ingrid. At [the private line](http://127.0.0.1:8942/carrier-678/review-starts.html?start=privatewire), compare the photograph with the field reading. Check Kade’s battery delivery, launch and listen to how Krell answers.
* At [the coordinates](http://127.0.0.1:8942/carrier-678/review-starts.html?start=redfix), wait for Senet’s report. Does [the moving shadow](http://127.0.0.1:8942/carrier-678/review-starts.html?start=shadowline) leave the crew time to recognize the ship? Listen for [the message Shear repeats](http://127.0.0.1:8942/carrier-678/review-starts.html?start=shearreply) before [taking over from the rescue flight](http://127.0.0.1:8942/carrier-678/review-starts.html?start=shearbreak).
* The rehearsal supplies the fleet losses before [the survey fix](http://127.0.0.1:8942/carrier-678/review-starts.html?start=surveyfix). Rejoin the scientists there. [Queue the jump](http://127.0.0.1:8942/carrier-678/review-starts.html?start=darkside) and [resume in transit](http://127.0.0.1:8942/carrier-678/review-starts.html?start=shearcrossing). Watch for a stale order to request clearance.
* At [the three lights](http://127.0.0.1:8942/carrier-678/review-starts.html?start=threelights), request a berth. [Resume in the queue](http://127.0.0.1:8942/carrier-678/review-starts.html?start=yellowline), wait behind Quill, then [find the guard](http://127.0.0.1:8942/carrier-678/review-starts.html?start=krellguard).
* [Follow the scientists](http://127.0.0.1:8942/carrier-678/review-starts.html?start=bothkeys) and try [both questions](http://127.0.0.1:8942/carrier-678/review-starts.html?start=vigilquestion). From [the museum case](http://127.0.0.1:8942/carrier-678/review-starts.html?start=folio), explain who has the keys and why Kade is going to Azure Coast.
* [Find the pilot light](http://127.0.0.1:8942/carrier-678/review-starts.html?start=pilotlight), [wait for the guide](http://127.0.0.1:8942/carrier-678/review-starts.html?start=shearhold) and [restore in the crossing](http://127.0.0.1:8942/carrier-678/review-starts.html?start=tidehole). Does the log tell you when to wait? Can you cancel and rejoin?
* [Join the factory lane](http://127.0.0.1:8942/carrier-678/review-starts.html?start=factoryline), [check the first ride](http://127.0.0.1:8942/carrier-678/review-starts.html?start=vesperride), [transfer at Willow Landing](http://127.0.0.1:8942/carrier-678/review-starts.html?start=willowchange) and [ride the harbour line](http://127.0.0.1:8942/carrier-678/review-starts.html?start=harbourride). Try only the Orders buttons.
* [Ask for landing](http://127.0.0.1:8942/carrier-678/review-starts.html?start=coastring) and [resume in the queue](http://127.0.0.1:8942/carrier-678/review-starts.html?start=harbourhold). After [the ferry meeting](http://127.0.0.1:8942/carrier-678/review-starts.html?start=ferrybar), explain what Hasumi is investigating and [how much more you need](http://127.0.0.1:8942/carrier-678/review-starts.html?start=tracingcase).
* [Read Kade’s invitation](http://127.0.0.1:8942/carrier-678/review-starts.html?start=noodlemail) with earnings supplied. Plot the route through Dispatch, follow the relays and join Kade. Turn the pass over. Try delaying Onda’s offer, then return.
* [Slate Landing · Noodle counter](http://127.0.0.1:8942/carrier-678/review-starts.html?start=noodles) — Earnings supplied for the invitation. Compare the local outfitter, then talk to Kade and inspect Onda’s pass.
* [Slate Landing · Take point](http://127.0.0.1:8942/carrier-678/review-starts.html?start=slatepoint) — The pilot bought a Surveyor and promised to check the roll. Enter the gate line.
* [Hoshin · Off the record](http://127.0.0.1:8942/carrier-678/review-starts.html?start=serpents) — Wait for Onda’s detour. Find Kaoru beyond the last relay.
* [Hoshin · Kaoru’s watch](http://127.0.0.1:8942/carrier-678/review-starts.html?start=tailwatch) — Does the queued crossing wait for the other pilots?
* [Heartwater · The old freight hole](http://127.0.0.1:8942/carrier-678/review-starts.html?start=freighthole) — Resume in the crossing and listen for Sumi on the yard frequency.
* [Quiet Landing · Oxygen siding](http://127.0.0.1:8942/carrier-678/review-starts.html?start=siding) — Approach Glass Heron with Onda. Why does Four stay behind?
* [Quiet Landing · Missing from the roll](http://127.0.0.1:8942/carrier-678/review-starts.html?start=nightroll) — Compare Sumi’s list with the clock. Is anyone still inside?
* [Quiet Landing · One heat trace](http://127.0.0.1:8942/carrier-678/review-starts.html?start=radiator) — Find the apprentice. Which part of the yard is obscured by the gantry?
* [Quiet Landing · Two transponders](http://127.0.0.1:8942/carrier-678/review-starts.html?start=bridgepods) — Try the rescue button. Save during the tow and check both air clocks.
* [Quiet Landing · The pressure bridge](http://127.0.0.1:8942/carrier-678/review-starts.html?start=bridgecar) — Protect the boarding car. Check the escort count and wait for Sumi.
* [Quiet Landing · Out of the cradle](http://127.0.0.1:8942/carrier-678/review-starts.html?start=heronwing) — Join Glass Heron. Stay with Sumi through the cloud.
* [Heartwater · Aft contact](http://127.0.0.1:8942/carrier-678/review-starts.html?start=pursuit) — Break formation. Check the four pursuers and Glass Heron’s hull.
* [Heartwater · All clear](http://127.0.0.1:8942/carrier-678/review-starts.html?start=rejoinheron) — Rejoin Sumi and ride out to the western freight hole.
* [Brass Spire · Three flashes](http://127.0.0.1:8942/carrier-678/review-starts.html?start=spirewatch) — Listen to Miki and wait for the receiving mast. Who does she recognize?
* [Brass Spire · The museum case](http://127.0.0.1:8942/carrier-678/review-starts.html?start=heronhold) — Check the arrival payment. Meet Kade in the hold to look for the Folio.
* [Brass Spire · Under the lid](http://127.0.0.1:8942/carrier-678/review-starts.html?start=scaleticket) — Return to the cargo hold. Read the back of the inspection slip.
* [Brass Spire · A worker’s signature](http://127.0.0.1:8942/carrier-678/review-starts.html?start=sendticket) — Return to the hold. Choose what to send to Hasumi and check the recovery bonus.
* [Brass Spire · Scouts away](http://127.0.0.1:8942/carrier-678/review-starts.html?start=ondaswait) — The pilot sent only the berth code. Check the log and earn the next dispatch.
* [Tobin’s public counter](http://127.0.0.1:8942/carrier-678/review-starts.html?start=tobinfront) looks onto the industrial harbour. Watch the rain, water, moving traffic and reflections. The rear door overlooks a separate yard.
* [Senet’s doorway](http://127.0.0.1:8942/carrier-678/review-starts.html?start=senetdoor) is the visual sign-off shot. Compare the moving profile with [the painting](../assets/art/tobin-back-door.webp). Watch the front seam, shoulder fit, hands, rain, distant lights and reflected movement. Report the camera and line spoken at the mismatch. Keep the other cast on hold pending review.
* [The Second Register](http://127.0.0.1:8942/carrier-678/review-starts.html?start=valeclock) opens on a suspended flight just after the conversation. Resume, use Nav → Objective → Interact, then check that Orders changes after the scan.

## Calling the freight watch

Choose the highlighted temporary pilot in local build `5949900804eb644a`. The three flights start paused. These pages keep checkpoints only until refresh.

* [Pale Anchor](http://127.0.0.1:8942/carrier-607/review-landscape.html?start=palelamp) starts with a raider selected. Resume and flash **Signal lamp** in **Nav** or press `]`. The selection should stay put. Check the range report on the radio. Save and load while Cutters’ watch is still coming in.
* [Willow Anchor](http://127.0.0.1:8942/carrier-607/review-landscape.html?start=willowhail) starts with the station selected. Resume and hail it with **P** or **Nav → Hail**. Pump watch should leave its circuit and approach the raider. Repeat the call to check progress.
* [The interception](http://127.0.0.1:8942/carrier-607/review-landscape.html?start=palerelief) begins as Cutters’ watch closes. Resume and fly away without shooting. Watch the attacker turn toward a patrol ship. Check for a clean return to the circuit after the threat is gone.

Generate the pilots with `node scripts/play/rift-watch.mjs dist/review/watch` in an unused output folder. The encounter checks use the regular raider spawner, a named save and a fresh game session. They check station clearance until interception. Generate a full return flight with `node scripts/play/rift-return.mjs pale` or `node scripts/play/rift-return.mjs willow`. Each starts the player behind a loaded freighter after its actual port visit, releases and rejoins with F4, and follows it through the live mining fields to Glass Anchor.

## Saving in formation

Build `fbd03e2ba00b4243`. Choose the highlighted pilot. These local review pages keep saves only until you refresh. For a lasting checkpoint use the normal game on the same site and browser where you started your pilot.

* [Save on the relay](http://127.0.0.1:8942/carrier-605/review-landscape.html?start=riftcoupled) opens **Save / load game** while following Half Measure. Enter a name and save. Load the new entry. Look for Kit’s ship ahead as you emerge from the relay. You should still be in formation. Repeat with an empty name and check for Rift-3 and the local time.
* [Restart on approach](http://127.0.0.1:8942/carrier-605/review-landscape.html?start=riftwing) opens the flight menu on the way out of Glass Anchor. Select **Restart game**, then **Cancel**. Try again and select **Save and restart**. After the new flight starts, press **F1** and load **Before restart** from **Save / load game**. Hail Half Measure and scan the hold. Kit is taking 48 drums of fuel to Pale Anchor.

Generate both pilots from a new flight with `node scripts/play/rift-traffic.mjs dist/review/rift-traffic` in an unused output directory. Run `node --test tests/pilot-restart.test.mjs tests/rift-traffic.test.mjs` for restart, library and formation checks.

## Freight runs in Rift-3

Build `4699f2399d5a226e`. Select the highlighted pilot on each page. These local pilots use temporary storage. Reloading the review clears changes.

* [Four units or five](http://127.0.0.1:8942/carrier-603/review-landscape.html?start=willowcost) opens **Compare buyers** at Glass Anchor. Willow Anchor paid a 30 cr spread per unit. With 134 cr in service costs, four units lose 14 cr. Press **+** for a projected gain of 16 cr. Back should keep the new quantity without buying.
* [After the fight](http://127.0.0.1:8942/carrier-603/review-landscape.html?start=palebill) opens Pale Anchor after the sale. Replace reserves first and watch the net move from +383 to −617 cr. Repair all for 153 cr to reach −770 cr. Try individual repairs on [the Willow landing](http://127.0.0.1:8942/carrier-603/review-landscape.html?start=willowbill).
* [Paid receipt](http://127.0.0.1:8942/carrier-603/review-landscape.html?start=paleledger) opens the pilot log. Expand **Service receipt** to reconcile 1,153 cr against the purchase lines. On [the return to Glass Anchor](http://127.0.0.1:8942/carrier-603/review-landscape.html?start=palecost), choose **Max**. Even 20 units fall 913 cr short at the same service cost.

Reproduce each round trip in a fresh output directory.

```sh
node scripts/play/freight-exposure.mjs 3 --region=rift3 --defend=stock --buyer=douglas --return --pilots=dist/review/willow
node scripts/play/freight-exposure.mjs 3 --region=rift3 --defend=stock --buyer=rugen --reserves --return --pilots=dist/review/pale
```

Each run leaves Glass Anchor with four H-Fuel and uses the same starter ship. The optional reserves pilot deploys batteries below a quarter shield and nanobots below 45% hull. These are choices in the trial script. Players decide when to use supplies. The market history reads the actual outbound statement after a return flight and reload. Check the estimate and repair controls on a short landscape screen, especially the ship pane and the keyboard focus after changing quantities.

## Save and restart

Build `bd584e710f49e362`. Choose the highlighted temporary pilot. These local pages keep saves in memory until refresh. The regular game persists checkpoints in browser storage.

* [In pursuit](http://127.0.0.1:8942/carrier-601/review-landscape.html?start=saveflight) starts paused with an interceptor nearby. Choose **Quick save**, then **Save / load game**. Type a name, press Enter, and check both entries exist. Back out, cancel a restart and check that the original pilot remains. Confirm a restart, press **F1**, then load **Before restart**. Check the four fuel units, the contact and the pinned buyer. After a diversion, use **Nav → Fly to buyer** to rejoin the delivery.
* [In a lane](http://127.0.0.1:8942/carrier-601/review-landscape.html?start=savelane) opens the checkpoint screen in transit. Leave the name blank, save and reload. Check the system and time on the label and the ship’s position in the lane.
* [At the yard](http://127.0.0.1:8942/carrier-601/review-landscape.html?start=freightbill) opens the pilot log. The statement should show 946 cr in sales, 432 cr in cost and an 85 cr award for a 599 cr gain.

Reproduce with `node scripts/play/freight-exposure.mjs 1 --defend=lucent --resume=62 --named --pilots=dist/review/defended` and a separate run using `3 --defend=stock --resume=56 --named --pilots=dist/review/stock`. Use fresh output directories. The controls and accounting ran in the game simulation. Visual checks of the menus on desktop and landscape phones are still open.

## Brass Landing pursuit

Build `e23adae06e6ac5ae`. Select the highlighted temporary pilot. Both checkpoints came from a Best path delivery with the starter ship and four units of H-Fuel. The game supplied the interceptor. Its timing and bearing vary on other departures.

* [Last relay](http://127.0.0.1:8942/carrier-599/review-landscape.html?start=brasslane) opens in the final lane. Look for a clear exit and a single hostile contact on the way to the yard.
* [Under pursuit](http://127.0.0.1:8942/carrier-599/review-landscape.html?start=brasspursuit) opens in Contacts about six seconds later. Ships should list a hostile interceptor about 200 metres away. Choose Back to keep flying to Brass Landing. Targeting the contact is optional. Check that the shipyard approach continues and the cockpit remains readable during the attack.

Regenerate the checkpoints in separate runs of `node scripts/play/freight-exposure.mjs 1 --resume=56 --pilots=dist/review/flight` and the same command with `--resume=62`. The script exports a pilot only if the flight is still underway at the requested time. Add `--direct` to fly without the trade lanes. Prices exclude repair costs.

## Mixed freight

Local build `e0d7db41e6300d12`. Select the highlighted temporary pilot. These are separate checkpoints in a single delivery.

* [Recover the loose canister](http://127.0.0.1:8942/carrier-596/review-landscape.html?start=mixpull). At 667 × 275 the button and Brass Landing’s offer should both be visible. Select **Tractor 2 units** here or in **Target status**. Let the beam finish. Open the flight menu and choose **Cargo manifest**. Expect six H-Fuel at an average of 72 credits each.
* [Compare the mixed lot](http://127.0.0.1:8942/carrier-596/review-landscape.html?start=mixquote). The 150-credit buyer denies landing. Brass Landing Shipyard offers 126 each and a 324-credit margin. Pin that bid and plot the two-lane trip from the log.
* [Sell at Brass Landing](http://127.0.0.1:8942/carrier-596/review-landscape.html?start=mixsale). Choose **Max**. Check the 756-credit sale, 324-credit margin and 12,324-credit balance after selling.
* Run `node scripts/play/mixed-freight.mjs <empty-directory>` to regenerate these pilots. The script stages two free units, buys four at the counter, reloads with two paid units adrift, recovers those by beam and follows the pinned route through docking and sale.

## Cold freight

Local build `e0d7db41e6300d12`. Each link starts an independent review pilot. Select the highlighted flight to open it. The four luxury food cases cost 640 credits together. The ship has 38 seconds before one spoils.

* [Compare offers](http://127.0.0.1:8942/carrier-596/review-landscape.html?start=chilled). Amber Landing should show an estimated three of four arriving, with a margin of 2,720 credits. Check both sorting tabs. The estimate uses the mapped lanes and assumes a clear approach. The clock pauses in menus.
* [Sell the three surviving cases](http://127.0.0.1:8942/carrier-596/review-landscape.html?start=chilledsale). Check that the margin updates as you drag the amount control. A single unit yields 960 credits above cost. Selling all three yields 2,880 before counting the 160-credit case that spoiled.
* [Read the final receipt](http://127.0.0.1:8942/carrier-596/review-landscape.html?start=chilledbook). Look for 3,360 credits received and a net of 2,720. Verify the short view scrolls through all lines and actions.
* Recreate the pilots with `node scripts/play/cold-freight.mjs <empty-directory>`. The script starts with a preloaded paid lot. After pinning the bid it uses chart navigation and a real lane ride through docking, sells one case, reloads and sells the other two.

## Working salvage hulls

Choose the highlighted temporary pilot. Build `68a375ad813ea538` on the local review server keeps these slots separate from your normal saves. These links require the review server on this Mac.

* [Rotate the salvage ship](http://127.0.0.1:8942/carrier-591/review-starts.html?start=raiderbook). Zoom in on the four bins, hoses, deck mounts and the underside tractor ring. Look for gaps under equipment or parts poking through the cockpit. Scroll to the recorded fit. Stillwave and Crossfeed Mk I should sit on the two forward mounts, with Stillwave Turret on the deck.
* [Check the pickup on a short screen](http://127.0.0.1:8942/carrier-591/review-landscape.html?start=raiderhold). Open Contacts immediately, choose Scan selected ship, then Target status. Compare the numbered positions with the notebook. One food ration and five units of gold leave 54 of 60 units free. Scroll for the rest of the right column.
* [Follow a transfer](http://127.0.0.1:8942/carrier-591/review-starts.html?start=raidercall). Mark the caller, scan with O, then use F7 to surrender the requested cargo. Check the tractor origin and the previous reading. Scan again to see the new load.
* Run `node --test tests/trade-bids.test.mjs tests/pirate-demands.test.mjs` to check the old third socket, actual cost of mixed lots, paid canisters through Continue and sale proceeds. The mixed lot starts with four purchased units at 108 credits each, ejects two, reloads, picks up two free units and recovers the original pair. The final average is 72 credits and the sale at 126 credits each earns 324 credits above purchase cost.

The previous review below predates the physical salvage rig. Its third fixed mount and its scanner readout are historical.

## Reading the receiving ship

Choose the highlighted flight in [the local review](http://127.0.0.1:8942/carrier-588/review-starts.html?start=raideraft). The chooser uses isolated saves. Build `e49f3b3f0e798f28` includes the aft controls. Use carrier-588 to get the latest stylesheet.

* [Check the new aft call](http://127.0.0.1:8942/carrier-588/review-landscape.html?start=raideraft). Tap the caller on the left, then Jettison within 30 seconds. Watch the gold leave and the range wind down. Check for “Transferred · Scan hold” after receipt. [Try the patrol](http://127.0.0.1:8942/carrier-588/review-landscape.html?start=patrolaft) with three artifacts. The ship should stay visible in the middle of the rear window.
* [Inspect the receiver](http://127.0.0.1:8942/carrier-588/review-landscape.html?start=raiderhold). Open Contacts promptly, while the target is within 2 km. Scan the selected ship and open Target status. Expect a cargo salvage vehicle carrying one ration and five gold. The projection and equipment list should agree on three mounts. Scroll for the remaining readings.
* [Compare the registration](http://127.0.0.1:8942/carrier-588/review-starts.html?start=raiderbook). Rotate the hull and check Stillwave, Crossfeed Mk I and Lucent against the schematic. There should be no shipyard link for this utility vessel. [Check the officer](http://127.0.0.1:8942/carrier-588/review-starts.html?start=patrolbook) and follow Hull notes to the Breakwater and Latest scan back.
* [Scan before paying](http://127.0.0.1:8942/carrier-588/review-starts.html?start=raidercall). Select the caller, press O, then F7. The earlier inventory should stay marked as outdated after collection. Press O again to replace it. A pilot who never scanned the hold should only see a prompt.
* Run `node scripts/play/cargo-demand.mjs <fresh-directory>` to generate call, aft, beam, haul, clear and scan pilots. For aft, add the review action `flightcmd:rear`. For scan, use `notebook` followed by `bookgroup:vessel`. The driver also replays each refusal, accelerating on full throttle and thrust for 3.75 seconds before trying cruise and retrying through disruption. It verifies that pursuit ends, cargo stays aboard and a lawful berth allows docking.

## Cargo on the beam

Build `2eb7f08f0736b66e`. Choose the highlighted temporary pilot on each page. Reload to replay. Your regular flight log stays separate.

* [Coast past the collector](http://127.0.0.1:8942/carrier-584/review-starts.html?start=raidertow). Watch immediately. The Scrappers interceptor pulls five units of gold from your right. The ship is drifting to port at about 115 m/s with zero axial speed. The pulses should change direction when the beam reaches the case. Check the distance on the central receiver, the ring around the case and the point where the line meets the ship. Apply throttle to replace the drift reading with the throttle setting.
* [Answer an inspection](http://127.0.0.1:8942/carrier-584/review-landscape.html?start=patrolcall). Tap the caller’s name to mark the officer. A second tap clears the sight. Choose **Jettison** or F7 to hand over three artifacts. Check for a clear sightline past the upper left controls. [Resume during collection](http://127.0.0.1:8942/carrier-584/review-starts.html?start=patroltow) to check for a jump or a second pickup.
* [Negotiate a demand](http://127.0.0.1:8942/carrier-584/review-starts.html?start=raidercall). Drop two units from the cargo manifest and wait for the case to reach the ship. F7 pays the three still due. Alternatively, use **Decline** or F8 and try to escape. A partially paid demand still has a deadline.

Run `node scripts/play/cargo-demand.mjs <fresh-directory>` for the patrol and raider pilots at the call, beam extension, return and receipt. The driver starts from local encounters, turns the camera to face each caller and sets up a sideways coast for the second pickup. It reloads each save and checks the transfer against both inventories. The four review links use the call and moving case saves.

## Greyhaven escort approaches

[Local flight review](http://127.0.0.1:8942/carrier-580/review-starts.html?start=senetturn) · build `5bd4850c6a1217b5`. Pick the highlighted temporary pilot. Open **Orders** on the left panel. While riding the lane, the sight shows the numbered exit ahead. Check that the sight stays there after Continue. The amber button offers the next available action.

* [Senet on approach](http://127.0.0.1:8942/carrier-580/review-starts.html?start=senetturn) starts in chapter five with Dock active on relay three. Let the radio exchange finish. The freighter should stay with you. [Inside the lane](http://127.0.0.1:8942/carrier-580/review-starts.html?start=senetline), check that the ships are moving in the same direction. Wait for the landing objective before ordering Dock at Greyhaven.
* [Short landscape cockpit](http://127.0.0.1:8942/carrier-580/review-landscape.html?start=senetline) uses a 667 × 275 window. After the ring, check that “Hold for clearance” and “Wait for Senet and Kade” both fit. **Dock at Greyhaven** should appear when Kade finishes.
* [Quill on approach](http://127.0.0.1:8942/carrier-580/review-starts.html?start=quillturn) starts in chapter six with the Long Measure and two surviving escorts. [Inside the lane](http://127.0.0.1:8942/carrier-580/review-starts.html?start=quillline), listen for Quill’s last letter and check that each ship clears the exit. Select Greyhaven and dock when asked. Compare [the full watch](http://127.0.0.1:8942/carrier-580/review-starts.html?start=quillall) with all three escorts present.
* Try an emergency release with [Senet](http://127.0.0.1:8942/carrier-580/review-starts.html?start=senetdrop) or [Quill](http://127.0.0.1:8942/carrier-580/review-starts.html?start=quilldrop). The convoy has just dropped out. The repair takes about 30 seconds of flight. Choose Go To on the marked relay ahead, then Dock once the line is back. [Halfway along Quill’s lane](http://127.0.0.1:8942/carrier-580/review-starts.html?start=quillmiddle) the next usable entrance changes again. Continue should preserve the time left on the repair.
* [Quill’s final span](http://127.0.0.1:8942/carrier-580/review-starts.html?start=quilllast) and [Senet’s final span](http://127.0.0.1:8942/carrier-580/review-starts.html?start=senetlast) start 4.6 km from the exit. Use Go To. Dock also approaches the marked exit on ship power. The controller needs the pilot within 500 m and the transport within 850 m. Check that the ships stay together and that the landing order follows the crew’s arrival.
* Compare [Pike’s empty berth](http://127.0.0.1:8942/carrier-580/review-starts.html?start=lastwatch) with [Carrow’s](http://127.0.0.1:8942/carrier-580/review-starts.html?start=otherwatch). Check the 7,000 cr delivery receipt, choose Go to the equipment shop and advance three lines. Read the loss caption and compare Rook’s promise with Quill’s request.
* Try cancelling Dock, then reselect the highlighted relay and use Dock again. Use the temporary pilots for review only. Reloading the chooser discards that run.

Reproduce with `node scripts/play/greyhaven-escorts.mjs <new-directory>`. Each fixture starts at the passage into Greyhaven with the campaign step and survey flags set. The driver orders Dock once, reloads from the log on approach and again during lane flight, then docks at the planet. It checks the actual motion and radio history immediately across each reload. For early, middle and late emergency releases add `outage`, `middle` or `last` after a fresh directory. By default the last run starts with Pike lost and the others with Carrow lost. Append `helm` after the scenario for direct maneuver commands, or `orders` for the cockpit actions. A final optional three-digit argument runs just Quill. Each 1 marks a loss in Pike, Carrow, Holt order. For example, `direct orders 000` brings everyone home and `direct orders 111` brings Quill home alone.

At 20 Hz the driver checks for hulls crossing the solid relay meshes and measures separation between ship bounds whenever either vessel is coupled. The clearance measurement excludes external fittings and uses each hull’s orientation at the end of the tick for the frame sweep. Each Quill run checks the release order, the payment once, the conversation and the saved crew record. The tests in `tests/greyhaven-escorts.test.mjs` also exercise formation and cancellation. A full campaign playthrough with manual steering, listening and visual review is separate.

## The unsigned case

[Open Greyhaven](http://127.0.0.1:8942/carrier-577/review-starts.html?start=whistle) in local build `c8f49f4808061464`. The goal is to deliver Nell’s numbered rotor to the fitter at Greyhaven and choose the first shift. The clerk checks the scan against what actually arrives. You can stray from the flight plan without starting a new pilot.

* [Unsigned return in the cockpit](http://127.0.0.1:8942/carrier-577/review-starts.html?start=unsignedorders) starts at the refused delivery. Use Orders and wait for the loading clock. Select and scan the ferry before joining. Check that the pump comes back with 23 rations. After the next loading stop the same seal should travel on the alloy run.
* [Missing receipt](http://127.0.0.1:8942/carrier-577/review-starts.html?start=caseback) starts just after Ovenbird arrived without a scan. Wait outside for departure or go straight to [the return load](http://127.0.0.1:8942/carrier-577/review-starts.html?start=boundcase). Scan the ferry in the Pilot log. It carries 23 ration crates and NM-431. Join formation to Cobalt.
* [Second chance](http://127.0.0.1:8942/carrier-577/review-starts.html?start=caseagain) starts on the next trip down. Scan again. Check for the same seal with 16 units of alloy, then join formation. At Greyhaven wait until unloading, land and talk to Nell. The fee remains 3,600 cr.
* [Broken relay](http://127.0.0.1:8942/carrier-577/review-starts.html?start=ferrydown) opens at the moment of interruption. Choose Join formation on Ovenbird. The ferry coasts while repairs are underway and then [picks up a working relay](http://127.0.0.1:8942/carrier-577/review-starts.html?start=nextrelay). Look for the original scan after release.
* Leave the system with the pump still unsigned and check the Pilot log. Nell recalls the shipment to Cobalt. Losing the loaded ferry or the pump instead means meeting Crosshead at Silver Crossing for a spare with a fresh seal.

Run `node scripts/play/before-whistle.mjs <new-directory> wash miss` and `node scripts/play/before-whistle.mjs <another-new-directory> oven outage`. These runs use the flight simulation, including docking and reloads. The outage run deliberately damages one relay. The loss, recall and old save cases are covered separately by `node --test tests/greyhaven-lines.test.mjs`.

## Before the whistle

The [Greyhaven flight review](http://127.0.0.1:8942/carrier-577/review-starts.html?start=whistle) uses live build `c8f49f4808061464`. Select the highlighted pilot. Reload the page to try another outcome. Allow about five minutes for both ships and the follow-up.

* Meet Nell at Silver Crossing and take the two slips. Launch and open Orders on the left screen. [Pick up the first slip](http://127.0.0.1:8942/carrier-577/review-starts.html?start=sliporders) to start in flight. Wait for the rail to clear, then press Select, Scan and Join as each becomes available. The keyboard sequence is N, O, F4. Use N then F3 for the landing after the clerk signs. The Pilot log offers a separate way to fly the route. [Scan Crosshead](http://127.0.0.1:8942/carrier-577/review-starts.html?start=crosshead) within 2 km. Check for eight engine components and join formation. [Ride the line to Cobalt](http://127.0.0.1:8942/carrier-577/review-starts.html?start=pumpturn) and stay through unloading.
* [Wait at the receiving door](http://127.0.0.1:8942/carrier-577/review-starts.html?start=pumpcrate). Ovenbird takes the rotor and sixteen units of alloy. [Scan the new manifest](http://127.0.0.1:8942/carrier-577/review-starts.html?start=ovenbird) and join the ferry before it leaves. The clerk signs at Greyhaven’s ring. Take your own ship down to the concourse.
* [Choose the first shift](http://127.0.0.1:8942/carrier-577/review-starts.html?start=hotwater). The payment is 3,600 cr. Launch and scan Ovenbird on the return flight. Compare [the washhouse](http://127.0.0.1:8942/carrier-577/review-starts.html?start=washrun) with [the bakery](http://127.0.0.1:8942/carrier-577/review-starts.html?start=ovenrun). Stay for the crew’s reply after the delivery at Cobalt.
* [Continue in the lane](http://127.0.0.1:8942/carrier-577/review-starts.html?start=ovenline). Check for Ovenbird at 55 m on the right screen and in the sight. The centre display should show 2,500 m/s at zero throttle under lane power. Compare the two blue drive collars with the [Cleveland Bay model](http://127.0.0.1:8942/carrier-577/review-starts.html?start=baycab). Rotate to see the sloped wheelhouse, six strapped tanks and stern lamps.
* [Compare two trips](http://127.0.0.1:8942/carrier-577/review-starts.html?start=bayreceipts). In Rook’s notebook, check NM-431 on the hull page. Choose Latest scan for Ovenbird’s return load and both signed receipts. Hull notes takes you back to the first scan.

Run `node scripts/play/before-whistle.mjs <new-directory> wash direct orders` for the panel buttons. Replace `orders` with `cockpit` to use keyboard commands or `log` to use the Pilot log. Other combinations include `oven outage orders` and `wash miss orders`. Allow five minutes of simulated time for a direct trip and eight for a missed signature. Each checkpoint checks selection and lane controls across a reload.

Reproduce with `node scripts/play/before-whistle.mjs <new-directory> wash` and `node scripts/play/before-whistle.mjs <another-new-directory> oven`. The pilot uses the ordinary desk and log actions and reloads during all three lane rides and berth approaches. The runs include the first visit to Nell without the clock job. For the alternate opening, finish Soot on the clock and visit Silver Crossing on the same pilot.

## Engine streams and the inspection bay

[Open the four-scene review](http://127.0.0.1:8942/drive-120/site/review-starts.html) or [try the landscape layout](http://127.0.0.1:8942/drive-120/site/review-landscape.html). Choose the highlighted pilot on a direct link. These pages use a private save store. Each run starts the live game.

* [Inspect ship](http://127.0.0.1:8942/drive-120/site/review-starts.html?start=inspectbay) at Verdant Reach. Turn and zoom the hull. The hangar and view outside should stay put as you choose fittings.
* [Watch departures](http://127.0.0.1:8942/drive-120/site/review-starts.html?start=departures) for a minute. Watch the bow pass the opening and pick one nozzle. Exhaust already in flight should keep its heading as the ship turns.
* [Watch the lighter](http://127.0.0.1:8942/drive-120/site/review-starts.html?start=surfacepass) through a planetary dock window. Allow 79 seconds for a full cycle. The passing craft’s running lights and particles should keep changing.
* [Ride above the convoy](http://127.0.0.1:8942/drive-120/site/review-starts.html?start=highpass). Press F5 to switch to chase view. In clear space leave formation and cut the engines with Z. Check the last gas disperses and the new burn grows from the nozzles.

Run `node scripts/play/drive-review.mjs <new-directory>` from the repository root. Serve the resulting `site` folder and open `review-starts.html`. It builds the current game, docks at both ports and flies the Aster encounter. To check the camera, run `node scripts/play/launch-traffic.mjs 60 --watch --seed=gallery <new-directory>/station.json`. Report which start you used, elapsed time, view and screen size. The camera simulation cannot establish actual frame pacing.

## Soot on the clock

[Meet Iven Moss at Cobalt Crossing Station](http://127.0.0.1:8942/carrier-573/review-starts.html?start=soot) in build `a93b25cf3cc91052`. The pump crew lost four hours of pay. Find out whether Nell’s repair stopped the clock. In independent flight or after the campaign, take the clock, leave five cargo spaces for the full haul, launch and plot any working from the Pilot log. Inside the field use Objective (N), Scan (O), then aim at the cyan circle, fire (J) and tractor the fragments (B). With limited space, select one fragment per field and use Tractor target (Shift+B). The instrument takes one reading per field as cargo comes aboard. Buying matching goods gives no reading.

* Start just after a scan at [Greywether Drift](http://127.0.0.1:8942/carrier-573/review-starts.html?start=tooth). Try manual steering or press Track (F2) to brake and face the moving nodule. Track keeps turning until you release it, switch contacts or lose the signal. You fire and tractor separately.
* At [Lampblack Bank](http://127.0.0.1:8942/carrier-573/review-starts.html?start=lampoil), open Controls → Combat, press Track and hold Fire bank. Switch to Nav → Tractor all. Two fragments should give one reading.
* At [Washhouse Shelf](http://127.0.0.1:8942/carrier-573/review-starts.html?start=salt) the port display should read **SMOG / ICE FIELD · SENSORS 1,250 m**. Hover for location names. Track the clear ice shard, let it drift past 150 m, break it and look for the beam to the Water fragment. Check Orders for the concourse destination.
* Jump straight into a pull at [Greywether Drift](http://127.0.0.1:8942/carrier-573/review-starts.html?start=filing), [Lampblack Bank](http://127.0.0.1:8942/carrier-573/review-starts.html?start=lampblack) or [Washhouse Shelf](http://127.0.0.1:8942/carrier-573/review-starts.html?start=washhouse). After the last sample, choose Return to Greyhaven in the log.
* [At the pay window](http://127.0.0.1:8942/carrier-573/review-starts.html?start=paywindow), choose who sees the readings. Reload the page and try the other choice. Each pays 5,200 cr once. The cargo stays aboard.
* Check the lighting and surface detail outside the danger zones of [Ashwick](http://127.0.0.1:8942/carrier-573/review-starts.html?start=ashwick), [Skep](http://127.0.0.1:8942/carrier-573/review-starts.html?start=skep) and [Bobbin](http://127.0.0.1:8942/carrier-573/review-starts.html?start=bobbin).

Run `node scripts/play/shift-clock.mjs <new-directory>` for arrow and pointer steering and `node scripts/play/shift-clock.mjs <another-new-directory> track` for the console. Both runs use the cockpit sight projection and normal shot collisions, reload after each scan and during each pull, and test both endings. The VM stubs the DOM. In desktop Chrome, Track, J and B recovered the Washhouse sample and Orders confirmed the return. Try free aim and the console on a real phone in landscape. Run `node scripts/play/greyhaven-sky.mjs <third-new-directory>` to fly four separate approaches from system entry and reload at the end of each.

## Room 12 and the through post

Choose a highlighted temporary pilot in local build `002a46c5a5cb8c1f`. Reload the page to repeat. Allow about seven minutes to follow Longhand between the two Glass stations. This is a free-flight route, also open after the campaign.

* To see a ship arrive, watch [the Crownwell gate](http://127.0.0.1:8942/carrier-564/review-starts.html?start=postwest) or [the Rift gate](http://127.0.0.1:8942/carrier-564/review-starts.html?start=posteast) from inside Scholar’s Reach. Wait for the gate to open. Longhand should emerge in line with its centre and turn toward the next relay. Open the Pilot log to scan and join.
* Read [the letter at Glass Harbor](http://127.0.0.1:8942/carrier-564/review-starts.html?start=roomtwelve). Launch and wait for the post to clear the berth. You can also [join the outbound run](http://127.0.0.1:8942/carrier-564/review-starts.html?start=postscan) or [start in the opposite direction](http://127.0.0.1:8942/carrier-564/review-starts.html?start=roomreturn). Scan Longhand within 2 km and join formation. The ship takes 32 consumer goods out and carries 28 copper on the way back.
* [Follow through the first gate](http://127.0.0.1:8942/carrier-564/review-starts.html?start=crosspost) or [watch arrival from Rift-3](http://127.0.0.1:8942/carrier-564/review-starts.html?start=inletpost). Leave the helm alone to rejoin. An arrival order replaces formation. If you separate before the jump, take the same gate within 90 seconds.
* [On the middle line](http://127.0.0.1:8942/carrier-564/review-starts.html?start=secondstamp), check the forwarding stamps in the Pilot log. Stay until the third stamp, follow the second jump, wait outside for unloading, then dock at the destination. [Choose who gets the original](http://127.0.0.1:8942/carrier-564/review-starts.html?start=roomslip). Check the reply, notebook and one 4,800 cr payment.

To regenerate either direction, run `node scripts/play/longhand.mjs <new-folder> "New London"` or replace the system argument with `Omega-3`. Use `node scripts/play/watch-post.mjs <another-new-folder> "New London"` or `Omega-3` for the two gates. The scripts place a temporary pilot, run the simulation and reload the saves. Review the release angle, engine trails and motion on a real display.

## The ninth case

Choose the highlighted temporary pilot in local build `5a2402fcebe3cbd2`. Reload to repeat a flight. The regular service runs even if you leave Nel’s question unanswered.

* [At Lantern Crossing Station](http://127.0.0.1:8942/carrier-563/review-starts.html?start=ninthcase), read Nel’s note and launch. Open the Pilot log after Turnstile clears the port, or [start beside the freighter](http://127.0.0.1:8942/carrier-563/review-starts.html?start=turnstile). Scan within 2 km. Ask for a projection reader or a lettering press, then join formation.
* [Ride the eight relays](http://127.0.0.1:8942/carrier-563/review-starts.html?start=berylride). For the recovery check, [start just after a power failure](http://127.0.0.1:8942/carrier-563/review-starts.html?start=brokenrelay) and rejoin Turnstile from the log. Stay with the ship until it picks up a working relay. The failure was introduced for this check.
* [Follow the approach](http://127.0.0.1:8942/carrier-563/review-starts.html?start=flankturn). The ship should round the carrier and turn toward its receiving door. Formation releases you automatically. Wait outside until Turnstile comes back out, or [scan the return load](http://127.0.0.1:8942/carrier-563/review-starts.html?start=nightreader). Look for eight cases of mining machinery plus one of optronics for the reader or construction machinery for the press. Join again.
* After unloading, dock at Lantern Crossing Station and [give Nel the slip](http://127.0.0.1:8942/carrier-563/review-starts.html?start=nelslip). The 2,400 cr fee pays once. The last five starts use the reader.

Run `node scripts/play/mill-run.mjs <new-folder>` for the interrupted run. The two full flights in `tests/lantern-exchange.test.mjs` use the ordinary scan and formation controls and reload at both lane rides, both berths and the final desk. These checks cover simulation. Review [the engine streams](http://127.0.0.1:8942/carrier-563/review-starts.html?start=departures) and [the Inspect ship backdrop](http://127.0.0.1:8942/carrier-563/review-starts.html?start=inspectbay) on the same build.

## An eclipse at the university

Choose the highlighted temporary pilot in local build `87f809e5cb7b2cd7`. Reload to repeat a flight.

* [Borrow Ruth’s telescope](http://127.0.0.1:8942/carrier-562/review-starts.html?start=teachingboat). Take the assignment on the university concourse and launch. Use Objective (N) to select the mark, then Go To (F2). The instrument follows Daybell even when you steer away. Scan (O) within 150 m below 30 m/s.
* Start at [the first crescent](http://127.0.0.1:8942/carrier-562/review-starts.html?start=firstcrescent) or [fly into the shadow](http://127.0.0.1:8942/carrier-562/review-starts.html?start=halfshadow). Leave autopilot on. Watch the warm light fade on the hull in chase view (F5). Check that the scope stays inside the glass on a phone held in landscape.
* [At totality](http://127.0.0.1:8942/carrier-562/review-starts.html?start=daybell), expose the second plate with O, fly to the last mark with F2 and expose the third. Use N then F3 to return. [Develop the three plates](http://127.0.0.1:8942/carrier-562/review-starts.html?start=negatives) and look up Chalk in the notebook. The two crescents should face opposite directions.
* In the campaign, [launch with Kade](http://127.0.0.1:8942/carrier-562/review-starts.html?start=yardlaunch). Wait for her clearance, then use N and F3. Check [the research lane](http://127.0.0.1:8942/carrier-562/review-starts.html?start=universitylane), [the yard reply](http://127.0.0.1:8942/carrier-562/review-starts.html?start=borderhail) and [the ice crossing](http://127.0.0.1:8942/carrier-562/review-starts.html?start=iceflight). Wait for clearance between legs. The gate opens to the flight after Kade breaks away.

To regenerate the free and campaign pilots, run `node scripts/play/eclipse-class.mjs <new-folder>` and `node scripts/play/scholars-departure.mjs <another-new-folder>`. Both scripts drive the game simulation and call the flight key handlers. The saved exposures store the apparent discs measured by the ship. The instrument and developed plates draw those measurements.

## Twelve moons at Scholar’s Reach

Choose the highlighted temporary pilot in local build `8b4579924f591f06`. Reload to replay. These starts leave your regular saves alone.

* [Meet Neri on the concourse](http://127.0.0.1:8942/carrier-560/review-starts.html?start=clinic). Launch and open the Pilot log. Wait until Second Sight clears the berth. Scan within 2 km, join formation and stay until the university signs for the medicine.
* Jump to [the medicine scan](http://127.0.0.1:8942/carrier-560/review-starts.html?start=medload) or [the return flight with lenses](http://127.0.0.1:8942/carrier-560/review-starts.html?start=lensload). Scan the new load and join again. Check both receipts in the notebook. Dock at Slate Crossing Station.
* [Choose a signal code or a slower flight](http://127.0.0.1:8942/carrier-560/review-starts.html?start=twomoons). The desk pays 1,800 cr once. Look for Neri’s reply after the next medicine delivery.
* Compare [the running lights](http://127.0.0.1:8942/carrier-560/review-starts.html?start=wardlights) with [the turn past the ward](http://127.0.0.1:8942/carrier-560/review-starts.html?start=wardturn). One long flash means medicine, two short ones mean lenses. On the slower route, check that the shuttle waits to engage cruise until it has passed the ward.
* Recheck [Inspect ship](http://127.0.0.1:8942/carrier-560/review-starts.html?start=inspectbay), [Verdant Reach launches](http://127.0.0.1:8942/carrier-560/review-starts.html?start=departures) and [formation exhaust](http://127.0.0.1:8942/carrier-560/review-starts.html?start=highpass) on this same build.

## A missed convoy and gate clearance

Choose a highlighted temporary pilot in local build `a8a1e6758a2e6017`. Reload to repeat a flight.

* [Northbound diversion](http://127.0.0.1:8942/carrier-559/review-starts.html?start=divertnorth) and [southbound diversion](http://127.0.0.1:8942/carrier-559/review-starts.html?start=divertsouth) start with 26 seconds of repairs left. Keep the formation order. The carrier slows outside the lane, passes the oncoming group at Cedar Anchor and takes the next working relay. F5 shows the chase view.
* Jump straight to [the gate queue](http://127.0.0.1:8942/carrier-559/review-starts.html?start=queueaster) or [the return crossing](http://127.0.0.1:8942/carrier-559/review-starts.html?start=queuereturn). Watch the count as the escorts pass. The pilot should hold beside the approach and line up only when the last ship clears. Try taking the helm before clearance to stay in Aster.
* In [Left behind](http://127.0.0.1:8942/carrier-559/review-starts.html?start=leftbehind) the other lane failed. The faster convoy has left sensor range. The pilot has braked and can fly manually. Wait for the departure notice or [open the Pilot log at the notice](http://127.0.0.1:8942/carrier-559/review-starts.html?start=catchup). Choose **Show on chart** for the scanned load, then **Best path + jump**. On arrival open the Pilot log again, follow the same load to its receiving station with **Show on chart** and **Plot best path**, and wait for a signed waybill.

## Inspect a ship and watch its engines

Choose the highlighted temporary pilot in local build `3a6a2f478b47ca4a`. Reload to repeat a flight.

* [Inspect ship at Verdant Reach](http://127.0.0.1:8942/carrier-561/review-starts.html?start=inspectbay). Rotate the ship, select a fitting and return to the apron. Compare the hangar and the view through its opening with [Repairs at Crimson Gate](http://127.0.0.1:8942/carrier-561/review-starts.html?start=repair). The background should stay put as the hull turns and the selection changes.
* [Watch departures](http://127.0.0.1:8942/carrier-561/review-starts.html?start=departures). Follow one nozzle as the transport turns away from the rail. Look for a bright mouth, a stream that breaks up downstream and released gas continuing along the previous heading. Check for gaps at the nozzle or gas showing through the deck.
* Ride the [upper crossing](http://127.0.0.1:8942/carrier-561/review-starts.html?start=highpass) or the [lower crossing](http://127.0.0.1:8942/carrier-561/review-starts.html?start=lowpass). Press F5 for chase view and leave formation engaged. Four ships should pass on the other level as your group approaches the next ring. Look for sudden jumps in the exhaust on lane release, or a ship passing through another hull.

For a manual check, release formation in clear space and use Z to cut the engines. Watch the last gas move away after the nozzle goes dark. Restore thrust and check that the fresh stream starts at the nozzle. Pitch through vertical and look for a sudden sideways flip.

## Crossing Aster in formation

Select the highlighted pilot in local review `d8ac6ebe9c31b773`. Reload for another run. These are temporary pilots.

* [Watch Verdant Reach](http://127.0.0.1:8942/carrier-556/review-starts.html?start=departures) for a minute. Check the edge of the frame at two seconds, the transport turning off the rail at three seconds and the escort starting from rest around fourteen seconds. [Join the queue](http://127.0.0.1:8942/carrier-556/review-starts.html?start=clearexit) to follow the departure from the cockpit.
* [Cedar Anchor freight window](http://127.0.0.1:8942/carrier-556/review-starts.html?start=aproncrew) looks across two levels of berths. At about three seconds look for the upper transport and two escorts. Watch again from 24 to 33 seconds. The upper hull should reverse away from the jaws before turning. The lower ships should clear the arms above their doors.
* Leave the controls alone for [the crossing from the south](http://127.0.0.1:8942/carrier-556/review-starts.html?start=trainsouth) or [the reverse trip](http://127.0.0.1:8942/carrier-556/review-starts.html?start=trainnorth). Follow the freight through the junction and out the gate. Look for lost momentum or a hull filling the windscreen. Try [cruise charging](http://127.0.0.1:8942/carrier-556/review-starts.html?start=traincharge) and [second coupling](http://127.0.0.1:8942/carrier-556/review-starts.html?start=trainjoin) to isolate the two handoffs.

Rebuild all seventeen Aster saves in a fresh directory. Two opposing flights start at matched speed and reload after two seconds. The slower departures use a four-second checkpoint with one relay down. Both gate queues reload after a change of leader. The missed convoy also has a Pilot log checkpoint after departure. The script stages a convoy, presses F4 and flies both crossings through the normal flight controller with four reloads per trip. It also advances the freight window through 35 seconds of docked traffic. The Verdant Reach save comes from [Friday’s pay](#verdant-reach-departures).

```sh
out=$(mktemp -d)
node scripts/play/aster-interchange.mjs "$out"
for hz in 30 60 120
do
  node scripts/play/launch-traffic.mjs "$hz" --watch --seed=gallery "$out/gallery.json" dist/review/dec14-chair171/booked.json
  node scripts/play/launch-traffic.mjs "$hz" --seed=gallery dist/review/dec14-chair171/booked.json
done
```

At Verdant Reach the peak change in projected bow or stern movement dropped from 1.90 to 0.45 pixels per frame² at 1080p and 60 Hz. All 3,900 gallery updates requested a draw. At 30, 60 and 120 Hz the nearest hull bound stayed at least 46.4 m from the camera in both Verdant runs. These measurements cover the simulation and draw requests. Check actual display timing in the browser and on a landscape phone.

## Watching a departure

Review `6d6a1c88c7302200` includes 190 local pilot starts. Select the highlighted pilot. Watch for about a minute. Each gallery uses the live game.

* [Verdant Reach](http://127.0.0.1:8942/carrier-553/review-starts.html?start=departures) has a clear view of the transport approaching from beside the window. [Join its queue](http://127.0.0.1:8942/carrier-553/review-starts.html?start=clearexit) to see the cockpit take over on release.
* [Brass Gate](http://127.0.0.1:8942/carrier-553/review-starts.html?start=brasspass) has heavy traffic. Watch a ship through a course change. Five freighters previously lost a combined eleven ticks in a seeded run.
* [Cedar Anchor](http://127.0.0.1:8942/carrier-553/review-starts.html?start=guardturn) has a three-ship patrol. Watch the outside escort settle behind the leader. The sharp reversal in the earlier replay came around 52 seconds.
* [Beryl Works Two](http://127.0.0.1:8942/carrier-553/review-starts.html?start=railwatch) looks across the working collar. Watch Salt Bird back clear of the jaws and turn.
* [Sable Anchor](http://127.0.0.1:8942/carrier-553/review-starts.html?start=sablefast) launches directly into the freight tunnel. Try the [fighter doors](http://127.0.0.1:8942/carrier-553/review-starts.html?start=sablelift) as well.

Run these 65-second checks with the local pilot files. The replay counts draws requested by the simulation. It measures clearance against ship bounds, repeated positions and visible movement missed by the redraw cadence. Use a browser to assess actual presentation and frame times.

```sh
node scripts/play/launch-traffic.mjs 60 --watch --seed=gallery \
  dist/review/dec14-lift318/exam.json \
  dist/review/dec15-beryl377/rail.json \
  dist/review/dec14-chair171/booked.json \
  dist/review/dec15-windows706.json \
  dist/review/dec15-slate644/counter.json \
  dist/review/dec15-slate644/out-landing.json \
  dist/review/dec12-watch463/sable.json \
  dist/review/dec14-coils97/dock.json \
  dist/review/dec14-quay86/office.json \
  dist/review/dec15-case403/offer.json \
  dist/review/dec15-pump478/cashier.json \
  dist/review/dec15-tern528/offer.json \
  dist/review/dec14-lift318/phone.json \
  dist/review/dec15-kitchen357/kitchen-door.json \
  dist/review/dec14-bids89/start.json \
  dist/review/dec14-wins108/founders-card.json \
  dist/review/dec15-case403/hearing.json
```

All 17 ran without a moving ship repeating its position in the viewing cone, a camera entering the recorded ship bounds, or visible travel over half a pixel on a skipped draw. Sable Anchor and Battleship Wager saw no crossings in the cone. The closest clearances were 14.2 m at Crimson Gate and 46.7 m at Verdant Reach. At Cedar Anchor the largest change of projected centre velocity dropped from 3.08 to 0.09 px per frame² and the tip measurement from 4.74 to 0.44. At Brass Gate the centre measurement dropped from 1.96 to 0.74. Both Rift stations also passed at 30 and 120 Hz.

## Six windows

* [Ask Maud](http://127.0.0.1:8942/carrier-553/review-starts.html?start=windows) at Ivory Anchor. Take the camera, launch and select Objective (N). Go To (F2) and let the ship coast down. Use Scan (O) when steady.
* [Start at the west mark](http://127.0.0.1:8942/carrier-553/review-starts.html?start=expose). Scan, then use Go To for the east terrace. Scan again and Dock (F3). Find Maud by the coat hooks. A signed contract keeps Objective priority. Use the pilot log to select a camera mark directly.
* [Inspect both prints](http://127.0.0.1:8942/carrier-553/review-starts.html?start=prints). Check the six flat buttons against the lit and dark rows. Choose an ending. Repeat from the same review start to see the other outcome.

These saves used Maud’s actual flight and a pilot on good terms with the crew. The tests check 12 pane centres against the station mesh at three aspect ratios. They also check the projected depth of the glass, the route after a reload, the paid contract alongside Maud’s request and both 900 cr outcomes. Check the prints in WebGL and on a landscape phone before visual sign-off.

## Immediate launches at Sable Anchor

Local review `06cbf9c024f3a143` restores each pilot and launches on the same click. Choose the highlighted pilot. The public game has no automatic launch on restore.

* [Kestrel Expedition in the freight shaft](http://127.0.0.1:8942/carrier-550/review-starts.html?start=sablefast). Watch the illuminated rails and far lip while the coupling releases. The lining should stay still in the first second, with no seam or jump when the surrounding rock is ready.
* [Waylark at the lift](http://127.0.0.1:8942/carrier-550/review-starts.html?start=sablelift). Check the lower edge of the doors as the sky becomes visible. The nose should remain aligned with the slot. Try the [short landscape preview](http://127.0.0.1:8942/carrier-550/review-landscape.html?start=sablelift).
* [Manual release](http://127.0.0.1:8942/carrier-550/review-starts.html?start=launch). Let the deck settle before clicking Launch. For each case add `&timing=1&profile=mount` to compare Action through layout. Repeat at [Verdant Reach](http://127.0.0.1:8942/carrier-550/review-starts.html?start=clearexit) for a queued departure.

The two 60 Hz gameplay simulations returned to flight at the assigned exit with the camera pointing along its axis. The first handed over on draw 19 after simulating worker completion at 300 ms. The second switched to the full station on draw 26 before the shutters cleared the sill. `tests/launch-sightlines.test.mjs` checks 3,720 sightlines and the material and UV data of all 5,904 early triangles. In three isolated Node runs, generating the shaft took 17.0–17.6 ms compared with 448–483 ms for the 80,878-triangle assembly. Browser presentation and phone timing still need a live check.

## Station departures and the first cockpit frame

Choose the highlighted pilot in local review `1679586b8f34b214`. Each pilot uses the current game and a separate review save.

* [Verdant Reach viewing gallery](http://127.0.0.1:8942/carrier-549/review-starts.html?start=departures). Stay on the deck for a minute. Look for the bow at the window edge, the rest of the ship following it and a smooth turn into the convoy. The parked ship should stay in full view.
* [Join the departure queue](http://127.0.0.1:8942/carrier-549/review-starts.html?start=clearexit) or use the [short landscape preview](http://127.0.0.1:8942/carrier-549/review-landscape.html?start=clearexit). Watch the preceding transport clear the window. The cockpit should face out on the clearance tick. Check the major grid, minor grid, labels and contours in that order.
* [Sable Anchor](http://127.0.0.1:8942/carrier-549/review-starts.html?start=launch). Click **Launch**. Repeat immediately after opening to exercise the fallback when the station worker is still building. A cold launch can take longer. No nearby ship crossed the view in the seeded Sable run.

Desktop Chrome in the gallery sampled 120 draws/s and a maximum gap of 12 ms. The 65-second simulated Verdant run saw 12 traffic contacts at each of 30, 60 and 120 Hz. Minimum clearance from the camera to a bounding sphere was 46.3, 46.7 and 46.9 m. No skipped draws with visible travel over half a pixel, repeated moving positions or camera strikes. The direct and queued departures both reached flight. Reproduce the trajectory checks locally with

```sh
for hz in 30 60 120
do
  node scripts/play/launch-traffic.mjs "$hz" --watch --seed=window dist/review/dec14-chair171/booked.json
done
node scripts/play/launch-traffic.mjs 60 --seed=window dist/review/dec14-chair171/booked.json dist/review/dec12-watch463/sable.json
```

Append `&timing=1&profile=mount` for the first cockpit draw. The top-level **First view** includes the HUD and rail draw. For immediate clearance, **Action to draw** and **Action through layout** start at the Launch handler. They exclude the idle wait before the click. A queued departure omits those two readings so the wait behind another ship cannot inflate them. These timings end before the monitor presents the frame. **Pending style** and **Pending layout** force the remaining work after the controls are visible. During the Verdant change, the camera call dropped from 6.6 to 0.2 ms. First view took 12.1 ms, then style and layout 1.1 and 1.3 ms. The clearance gap reached 21 ms, down from 30 ms. Short landscape is a desktop simulation.

Use `&timing=1&profile=1` for the longer breakdown. Desktop Chrome at Sable Anchor originally spent 170.5–193.2 ms in the world draw on launch. Building the rock, habitation and foundations in the worker brought that down to 22.8 ms. Staging the docking fixtures and room lights brought it to 17.0 ms in this build. The peak launch gap fell from 225–254 to 44 ms. That measure can include the previous idle deck interval at 24 Hz. These are individual runs with time for the worker to finish. Repeat on a physical phone and with cold textures.

## Launch after a refit

Review `bedb83ffcbcaa640` by choosing the highlighted pilot in [Verdant Reach](http://127.0.0.1:8942/carrier-544/review-starts.html?start=departures), [queue to cockpit](http://127.0.0.1:8942/carrier-544/review-starts.html?start=clearexit) or [the short landscape preview](http://127.0.0.1:8942/carrier-544/review-landscape.html?start=clearexit). When changing ships with the same windshield, compare the silhouette on the center display with the new hull. Watch the switch bank and the paint at the edges of the glass. Also try a direct launch without visiting the dealer.

Two direct launches in desktop Chrome with `&timing=1&profile=1` measured 3.7 and 3.0 ms for Panels, previously 5.2. The overall clearance peaks were 33 and 27 ms. Mount HUD varied from 8.0 to 3.8 ms. Both sampled 120 draws/s in open flight. For a dealer test open [Quiet Reach · New cockpit](http://127.0.0.1:8942/carrier-544/review-starts.html?start=glassrefit). This isolated test pilot was placed at Quiet Reach with 50,000 cr to meet the rank gate. Select **Review exchange** for the Nightjar, **Complete exchange**, then **Launch**. In desktop Chrome this left 46,900 cr and 30 cargo spaces. The in-flight center display showed NIGHTJAR, its own hull silhouette, the contact scope and 35 m/s. The contact labels and holosphere were visible. The pilot’s old Waylark also uses courier glass. A physical phone is still outstanding.

## Rift canteens

For local build `4aa6ee1c4eadf549` click the highlighted pilot after opening a link. These are playable saves with a private pilot store. Loading a new start resets that review pilot.

* [End Stool](http://127.0.0.1:8942/carrier-543/review-starts.html?start=slateroom) and [The Red Kettle](http://127.0.0.1:8942/carrier-543/review-starts.html?start=brassroom) begin with a cook. Take the line across the Rift in the same save, ask the other cook for the answer and return. **Look around** opens the window. Escape or **Return to bar** restores the conversation.
* [Dav’s lamp](http://127.0.0.1:8942/carrier-543/review-starts.html?start=maillamp) glows above the coat hooks. Collect the 900 cr and check it again. [Nell’s drawer](http://127.0.0.1:8942/carrier-543/review-landscape.html?start=mailparcel) has a red tag until the parcel is picked up. Try **Meet the shift**. The focus should move to the first of four regulars.
* [Verdant Reach departures](http://127.0.0.1:8942/carrier-543/review-starts.html?start=departures) and [queue to cockpit](http://127.0.0.1:8942/carrier-543/review-starts.html?start=clearexit) also have a [landscape preview](http://127.0.0.1:8942/carrier-543/review-landscape.html?start=clearexit). Check that the bow enters past the jamb, the exhaust follows the stern and the parked ship stays on the floor. The count strip should clear the window. At release the next viewpoint is the pilot’s seat.
* Add `&timing=1&profile=1` to a launch URL. On desktop Chrome, staging contour work and the first text scan reduced the peak instrument draw at the label cue from 19.1 to 14.3 ms. A subsequent run of carrier-542 measured 14.1 ms at 5.43 s and a separate 32 ms launch peak at 3 s. One sampled departure window reported 120 draws/s and a 12 ms maximum gap. Those measurements precede a reduced-motion room control fix. They are draw timings on one desktop.

## First frame at clearance

Click the highlighted pilot in [Watch departures](http://127.0.0.1:8942/carrier-537/review-starts.html?start=departures), [Join the queue](http://127.0.0.1:8942/carrier-537/review-starts.html?start=clearexit) or [Landscape launch](http://127.0.0.1:8942/carrier-537/review-landscape.html?start=clearexit). At clearance, the last view of the moving transport should give way directly to the pilot’s seat. The major lines, minor lines, text and wireframes still start in sequence. The first 200 ms of the projector remain dark.

For timing add `&timing=1&profile=1` to the queue URL. In desktop Chrome the longest observed gap at clearance went from 42 ms to 36 ms with the immediate seat draw and prepared hull, then 29 ms with delayed projector work. The short landscape preview on desktop measured 35 then 29 ms. The largest texture preparation in the last two runs was 1.8 ms. Previous gate cladding samples took 15–17 ms. Those timings came from individual runs before the final broker copy change. The timing overlay counts completed draws and can itself add overhead. Test separately on a physical phone.

## Box 27

For local review `f9949f410d5be404` choose the highlighted pilot. These temporary saves have good standing at both ports. The [Verdant Reach launch queue](http://127.0.0.1:8942/carrier-537/review-starts.html?start=clearexit) is in the same build.

1. [Meet Nell](http://127.0.0.1:8942/carrier-537/review-landscape.html?start=mailbox) at Slate Gate. Ask about Bess, book Rill Post and launch. Let the courier clear the deck. Open Pilot log.
2. [Join Rill Post](http://127.0.0.1:8942/carrier-537/review-starts.html?start=mailflight) at the first scan. Scan and follow. Stay in formation through the fold. Open Pilot log, scan again and return to flight. Stay in range until the receipt arrives. Dock from the log.
3. At the bar, ask [Dav](http://127.0.0.1:8942/carrier-537/review-starts.html?start=mailchoice) about his daughter or [Nell](http://127.0.0.1:8942/carrier-537/review-starts.html?start=mailkeys) about the mess bell. Choose how to distribute mail. Buy the missing parts, book the return and repeat the two scans with those parts aboard.
4. [Wire the lamps](http://127.0.0.1:8942/carrier-537/review-starts.html?start=mailhome) or see [the first keys](http://127.0.0.1:8942/carrier-537/review-starts.html?start=mailopen). Visit either bar after another witnessed crossing. Collect the reward before sending another bag to that same office.

Rehearse with `node scripts/play/box-27.mjs dist/review/slate-mail slate lamps post` and `node scripts/play/box-27.mjs dist/review/brass-mail brass keys post`. Each run needs a fresh directory. These are 20 Hz control and save tests with graphics disabled. The two round trips took 308 and 294 simulated seconds. Desktop Chrome also showed the first action at 667 × 275. Check touch targets on hardware separately.

Append `repeat` after the seed to fly a third leg and claim the resulting fee or parcel. Full runs took 464 and 454 simulated seconds respectively with no pilot collisions. Start at [Dav’s counter](http://127.0.0.1:8942/carrier-537/review-starts.html?start=maillamp) or [Nell’s counter](http://127.0.0.1:8942/carrier-537/review-starts.html?start=mailparcel) to collect. At [ordinary standing](http://127.0.0.1:8942/carrier-537/review-starts.html?start=mailflag), choose **Review broker terms**. Check that the local Ash Legion offer opens with no deduction. A new Free Flight pilot has 6,500 cr and starts at −45 with that faction. A 100,000 cr introduction brings standing to +60, while any standing above −40 clears this particular restriction.

## Launch clearance and moving escorts

Choose the highlighted pilot in local review `faead730973fb297` under carrier-531. These links open live flight saves in temporary storage. Reload to repeat a departure.

* [Verdant Reach window](http://127.0.0.1:8942/carrier-531/review-starts.html?start=departures) gives you a full minute to watch ships enter from the edge of the opening. Check the stern and engine trails as each hull turns.
* [Join the queue](http://127.0.0.1:8942/carrier-531/review-starts.html?start=clearexit) or try the [landscape version](http://127.0.0.1:8942/carrier-531/review-landscape.html?start=clearexit). The station menu clears the window. The strip over the deck counts down the current transit. Press Escape or **Cancel launch request** before clearance to return to the counter. Otherwise watch the nose of your ship lift from the pilot seat, the grid illuminate and Verdant Reach move aft.
* [Juniper Hollow](http://127.0.0.1:8942/carrier-531/review-starts.html?start=juniperpass) has search crews that brake into formation. Look at both ends of the ships. A turn can flick the stern even if the centre moves smoothly.

To compare the same patrol roll, use `--seed=juniper-window` before the save paths in the [five-window replay](#station-traffic-and-first-landing). Omit `--watch` for actual departure. In the 60 Hz window replay at 1080p, Juniper's largest frame-to-frame change in projected velocity dropped from 2.51 to 0.75 pixels per frame² at the centre and 2.53 to 1.12 at the tips. All five passed the moving frame and camera clearance checks. Verdant Reach presented 3,900 frames with at least 46.7 m clearance from the traffic bounds.

Desktop Chrome sampled 120 draws/s at Verdant and Juniper with maximum gaps of 12 and 10 ms during motion. The switch to the cockpit took up to 41 ms on desktop and 44 ms in the 667 × 275 desktop preview. Check the final layout without timing text on an actual phone. The physical phone check remains open.

The [Brass Gate profiler](http://127.0.0.1:8942/carrier-531/review-starts.html?start=mailberth&timing=1&profile=1) now reports cumulative work by contact type during the slowest world draw. New mesh and texture costs occur inside those draws and overlap. In cold desktop samples, the initial flight step went from 260 to 105 ms and the first world draw from 269 to 171 ms. Even after caching shared mineral surfaces, a cold restore can still hesitate. Keep these costs separate from the moving frame gaps.

## Station windows and Rift couriers

Open [Verdant Reach](http://127.0.0.1:8942/carrier-524/review-starts.html?start=departures) or the [landscape preview](http://127.0.0.1:8942/carrier-524/review-landscape.html?start=departures) and click the highlighted pilot. Review `14ffafb2ad590c65` uses a temporary save. Watch the right edge as the transport emerges, then follow the stern as the ship banks away. Reload to repeat.

In the [five-window test](#station-traffic-and-first-landing), run the same command with `--watch --4k` to check both ends of the hull at 2160p. The game now requests a redraw for a turning ship or an expanding silhouette even when its centre hardly moves. All five 65-second simulations passed at 60 Hz in both resolutions. No vessel touched the camera. Verdant presented all 3,900 updates. Its minimum clearance was 46.7 m and the fastest end of a ship travelled 10.84 pixels in one frame at 1080p or 21.67 pixels at 2160p. The test checks requests to draw. Compare live browser performance separately with `&timing=1&profile=1`. In Chrome on the desktop, both the full window and the 667 × 275 landscape preview sampled 120 draws/s with a 12 ms maximum gap while ships moved. Pilot setup took 406 and 388 ms respectively. The first bay peaks were 23 and 28 ms. The room and parked hull are visible immediately. On a cold station restore the window waits up to 300 ms for the sky and brings it in with the traffic over 180 ms. A landing rail bypasses that effect.

[Brass Hollow](http://127.0.0.1:8942/carrier-524/review-starts.html?start=carbonbay) covers the first approach and cockpit launch. In earlier desktop Chrome samples on this change, the largest measured texture upload dropped from 43.4 ms to 6.9 ms after moving the sky decode to a worker. The landing gap dropped from 77 ms to 39–55 ms. Two cockpit samples measured 10.7–15.4 ms for the seat and 15.2–23.7 ms for instruments. Total startup still took 113 and 151 ms, with a 20.9 ms rock upload in one sample. Keep the startup, moving window and docking measurements separate.

### Follow the mail

* [Rill Post](http://127.0.0.1:8942/carrier-524/review-starts.html?start=rillpost) starts in Formation behind the courier. Stay with it. After the jump, press **O** to scan it again. Watch the ship take a berth and check **Rook’s notebook → Scanned ships → Rill Post 6**. [Final approach](http://127.0.0.1:8942/carrier-524/review-starts.html?start=mailberth) starts a few seconds before the handoff.
* [Crowfoot](http://127.0.0.1:8942/carrier-524/review-starts.html?start=crowfoot) opens the chart on the way back. Close it to keep following. Try **Leave courier** before the tunnel ends, or queue your own course. Cancelling a queued course also leaves you on manual control.

Regenerate each example in a fresh directory. Both pilots have friendly standing with the courier’s faction. They start at the fold with a valid outbound scan. Both tests use normal flight updates at 50 ms and keep patrols and environmental damage active. Rill Post delivered 14 engine components in 55.5 seconds. Crowfoot delivered 27 consumer goods in 96.5 seconds. Both finished with zero pilot collisions. Both final approaches also confirmed the berth after loading into fresh game instances.

```sh
node scripts/play/rift-courier.mjs dist/review/new-rill rill
node scripts/play/rift-courier.mjs dist/review/new-crowfoot crowfoot
```

Chrome showed **Leave courier** in transit and Formation active after exit with Crowfoot freight 6 at 189 m. At Brass Gate, use Escape → Pilot log → Rook’s notebook → Scanned ships → Rill Post 6. Both 14-unit scans and the berth confirmation appeared in the live notebook.

For a frame timing comparison, leave [the receiving pilot](http://127.0.0.1:8942/carrier-524/review-starts.html?start=mailberth&timing=1&profile=1) stationary for at least 35 seconds while traffic arrives. In build 522 the rate dropped to 10 draws/s. After indexing the 308 fixed rocks and limiting repeated steps in dense fields outside missions, build 523 sampled 90–115 draws/s through 33.6 seconds. The peak gap after setup was 50 ms. Cold restore still cost 260 ms for the first simulation step and 269 ms for the first world draw. Traffic is random. A separate fixed-step comparison using the same seed matched the pilot hull and entity counts at all 19 samples over 90 seconds. Those samples measure the field index alone. Different frame steps can change the actual flight.

### Three hostile exits

Try Hollow Dusk with the [standard Crowned Kite](http://127.0.0.1:8942/carrier-524/review-starts.html?start=kitehollow) and [Brigade II](http://127.0.0.1:8942/carrier-524/review-starts.html?start=brigadehollow). Select the offered dock order. Each row reports the lowest hull out of 345 in one seeded flight per fit. The starter lost all three attempts. All six Kite flights landed without collisions. In Hollow Dusk both shields failed before landing.

| Arrival | Chart ID | Standard | Brigade II |
| --- | --- | ---: | ---: |
| Rift-11 | `Rh03_to_Bw04` | 329.7 | 330.1 |
| Drift-23 | `Bw09_to_Bw08_hole` | 343.8 | 344.0 |
| Hollow Dusk | `Hi01_to_Ew02_hole` | 194.2 | 256.4 |

Run `node scripts/play/arrival-watch.mjs dist/review/new-kite Hi01_to_Ew02_hole queue 0.05 kite`. Change the output directory for every run and substitute `brigade` or `starter` for the last argument. Compare multiple seeds and manual escape before changing the patrols.

## Window motion and return flights

In local review `1806ba09c1f4a79c`, select the highlighted pilot. Each link opens a separate test save. Reload to repeat the flight. The links depend on the local review server.

* [Verdant Reach](http://127.0.0.1:8942/carrier-516/review-starts.html?start=departures) and [landscape layout](http://127.0.0.1:8942/carrier-516/review-landscape.html?start=departures). Watch the right side of the opening. The bow should enter first and the stern should clear the jamb without crossing the camera. Follow the more distant ships for a minute. Desktop Chrome sampled 120 draws/s with a maximum gap of 12 ms during movement. The initial pilot setup took 456 ms and the peak immediately afterward was 27 ms.
* [Beryl Works Two](http://127.0.0.1:8942/carrier-516/review-starts.html?start=railwatch). Salt Bird should start backing away about five seconds in. Look for a cold drive while reversing and a plume behind the ship once it turns. Chrome showed the two orientations and 12–13 ms maximum gaps during moving samples. The initial sky upload took 27 ms.
* [Juniper Gate Station](http://127.0.0.1:8942/carrier-516/review-starts.html?start=juniperrail). Watch the pilot wait well outside the bond carrier’s path. In the 50 ms replay from the passage, the ship held about 285 m from the launch endpoint. It landed after 106.15 s with no impacts. A fresh restore can change patrol timing.
* [Brass Hollow](http://127.0.0.1:8942/carrier-516/review-starts.html?start=carbonbay). Check the six towers, transition to the parked ship and [cockpit launch](http://127.0.0.1:8942/carrier-516/review-starts.html?start=clearexit). Cold Chrome approach samples fell from 213 ms to 45–53 ms in the world draw. The most recent regional sky upload still took 43 ms and the arrival took 77 ms. Compare with the earlier 39 ms arrival below. Continue measuring before claiming consistent timing.
* [Rift-11](http://127.0.0.1:8942/carrier-516/review-starts.html?start=riftreturn) and [Drift-23](http://127.0.0.1:8942/carrier-516/review-starts.html?start=driftreturn). Choose **After exit · Return** on the chart. The ship has to turn and reach the original passage under fire. A pilot can die during the turn. Keep an eye on shields. Append `&timing=1&profile=1` to inspect the meter. In Rift-11 the peak world draw fell from 355.1 to 55.3 ms after spreading preparation over the opaque tunnel. The peak frame gap was still 117 ms including cockpit work.

Run `node scripts/play/survey-arrivals.mjs --jsonl` for the chart audit. Each direction uses a fresh Free Flight pilot. Verify the actual receiving mouth, its link from the departure notebook entry and the saved scan after Continue. All 220 directions across 47 systems passed. In this seed 28 arrivals identified ships, 17 saw hostiles and 21 offered no eligible port. A quiet scan only covers the immediate sensor range.

Use `node scripts/play/arrival-watch.mjs dist/review/new-return Rh03_to_Bw04 return` with a fresh directory. Substitute `queue` to try the offered port. Of the 17 hostile exits, 14 reached the port without impacts after the rail fix. The three remaining fights destroyed the starter ship. With the return order, `Rh03_to_Bw04` reached Copperfield after 24.35 s with 54% hull, `Bw09_to_Bw08_hole` reached Drift-29 after 14.35 s and `Hi01_to_Ew02_hole` lost the ship after 6.2 s. A loss fails the route assertion. The live Chrome pilot also died on one Copperfield attempt. These are single flights, not survival probabilities.

## Station traffic and first landing

In local review `6c3b3bf643049c10`, select the highlighted pilot. Stay on [Verdant Reach](http://127.0.0.1:8942/carrier-510/review-starts.html?start=departures) for a minute. Watch the bow enter at the right jamb, the stern swing clear and the transport turn into the distance. Also try the [landscape layout](http://127.0.0.1:8942/carrier-510/review-landscape.html?start=departures) and the [pilot's launch](http://127.0.0.1:8942/carrier-510/review-starts.html?start=clearexit). These are running saves with a temporary storage area. Reload to start over.

Desktop Chrome drew the Verdant window 120 times per second in the sampled intervals, with maximum gaps of 12–13 ms during movement. The largest gap after setup was 24 ms at 0.1 s, including 15.8 ms of gate cladding upload. The initial pilot setup took 444 ms. Append `&timing=1&profile=1` to inspect the meter. Counts measure completed draws in the game. Display presentation and physical phone performance need separate checks.

The table covers 65 seconds per save at 60 Hz. It measures the separation from the camera to the nearest ship's bounding sphere and the largest bow or stern movement on a 1080p projection. None of the five runs had a stationary tick with nonzero cruising speed or a skipped redraw while the visible centre moved more than half a pixel. Background patrols can vary between visits.

| Pilot | Nearest clearance | Peak tip travel per frame |
| --- | ---: | ---: |
| [Verdant Reach](http://127.0.0.1:8942/carrier-510/review-starts.html?start=departures) | 46.7 m | 10.84 px |
| [Silver Landing](http://127.0.0.1:8942/carrier-510/review-starts.html?start=silverpass) | 76.1 m | 11.58 px |
| [Amber Hollow](http://127.0.0.1:8942/carrier-510/review-starts.html?start=amberpass) | 287.6 m | 5.66 px |
| [Juniper Hollow](http://127.0.0.1:8942/carrier-510/review-starts.html?start=juniperpass) | 118.1 m | 17.03 px |
| [Lantern Hollow](http://127.0.0.1:8942/carrier-510/review-starts.html?start=lanternpass) | 1784 m | 4.84 px |

At Amber, a Tau-31 through flight had been crossing the edge at 565 m/s. Its centre moved 59.24 px per frame at peak, now 5.67. At Juniper the search crews beyond 4.8 km used to miss draws. At Lantern four pilots repeated a position when they took the lane. Replay local saves with

```sh
node scripts/play/launch-traffic.mjs 60 --watch \
  dist/review/dec14-chair171/booked.json dist/review/dec14-lift318/phone.json \
  dist/review/dec15-case403/offer.json dist/review/dec15-pump478/cashier.json \
  dist/review/dec15-tern528/offer.json
```

For [Brass Hollow](http://127.0.0.1:8942/carrier-510/review-starts.html?start=carbonbay), let the approach finish and click **Launch**. The Chrome comparison before the final through-traffic changes used `bd82954e95787c66`. The approach peaked at 31 ms and the change to the bay at 39 ms, down from 167 ms. The first parked deck draw fell from 69.3 to 4.0 ms. Launch peaked at 16 ms. A separate cold restore into the cockpit still took 213 ms in the first world draw, with a 134 ms gap during initial flight. The glass and sky can still load late if the pilot leaves the opening menu immediately.

## Brass Hollow final approach

Use [the last kilometre](http://127.0.0.1:8942/carrier-505/review-starts.html?start=carbonbay) to see the carbon terminal as the pilot turns in. Let the docking finish, then launch. This is the approach save from the Jade Crossing chart run. [Start at the gate](http://127.0.0.1:8942/carrier-505/review-starts.html?start=jadeexit) for the whole flight. This build also has the latest [Verdant Reach](http://127.0.0.1:8942/carrier-505/review-starts.html?start=departures) and [Silver Landing](http://127.0.0.1:8942/carrier-505/review-starts.html?start=silverpass) viewing bays.

Chrome review `420b46b80bcbaaaf` showed six condensers around an open collar, completed docking, then faced outward through the opening as the holosphere started. The launch peak was 15 ms. Earlier, the first world draw on restoring the pilot took 232 ms and the handoff from approach to the bay had a 169 ms gap. These are separate startup costs. Do a cold run on a physical phone before signing off.

All four flights below were rerun at 50 ms with the larger terminal. Keep the older review for comparison. A pilot already flying the old chart stays on it through Continue. The station changes on the next eligible visit.

## Drift-29 exit traffic

Select the highlighted pilot. The chart opens during the receiving sequence. Read the amber report and choose **After exit** to request docking. Back keeps the helm free. The pilot can still cancel an order or choose another destination. On a normal flight open Nav map when the warning appears. Check the passage in the notebook afterward. The chart separates the factions seen on the last arrival from those hostile to you today.

The following 50 ms Waylark replays count from the receiving checkpoint 1.65 s into the exit. Each resumed twice, before the order and with docking queued. No ship collisions occurred. These are single seeded flights. Enemy tactics and damage can vary with timing.

| Approach | Hostile patrol | Suggested berth | Elapsed | Lowest hull |
| --- | --- | --- | ---: | ---: |
| [Blind Cut](http://127.0.0.1:8942/carrier-504/review-starts.html?start=cutexit) | 2 Castaways | Juniper Hollow | 67.0 s | 100% |
| [Oxygen Sound](http://127.0.0.1:8942/carrier-504/review-starts.html?start=oxygenexit) | 3 Castaways | Silver Hollow | 101.85 s | 94.7% |
| [Jade Crossing](http://127.0.0.1:8942/carrier-504/review-starts.html?start=jadeexit) | 2 Warrant Guild | Brass Hollow | 52.4 s | 97.3% |
| [West Crossing](http://127.0.0.1:8942/carrier-504/review-starts.html?start=westexit) | 2 Warrant Guild | Lantern Hollow | 50.8 s | 100% |

Repeat with `node scripts/play/arrival-watch.mjs dist/review/another-jade jade queue`. Use an empty output directory for each run. Choose cut, oxygen, jade or west. Replace queue with wait to leave the pilot stationary, or peace to try a friendly standing. Waiting at the two hostile gates ended in destruction at 18.0 s and 24.8 s respectively. The peaceful Jade replay retained full shields through 30 s.

Desktop Chrome review `f6e0b5286bf89e08` reached Brass Hollow from the actual chart button with 100% hull. The cold return from the map to the cockpit took 324 ms in the world renderer including mesh preparation. Check that separately from steady-state flight. The small central station tower is difficult to distinguish behind the receiving collar.

## Freight traffic through the viewing bay

Try the lower gallery at [Verdant Reach](http://127.0.0.1:8942/carrier-503/review-starts.html?start=departures) and [Silver Landing](http://127.0.0.1:8942/carrier-503/review-starts.html?start=silverpass). Choose the highlighted pilot. Check the bow as it appears beside the jamb, then watch the stern clear the aperture while the ship turns away. The camera stays on the lower deck. The actual flight path and clearance time are unchanged.

In review `3e8b215ad44ccac1`, 65 seconds of traffic at 30, 60 and 120 Hz kept at least 46 m between the lens and the nearest traffic bounding sphere in these two starts. At 60 Hz and 1080p the largest bow or stern movement fell from 13.17 to 10.29 px per frame at Verdant and from 15.20 to 11.58 at Silver. Separately, the parked long hull stayed entirely outside the view in both orientations at all 166 tested stations.

With `&timing=1&profile=1` in Chrome, the recurring 29 ms world draw at 4.89 s included 27.6 ms on one ship entering equipment detail range. Preparing the fittings at bay setup removed that spike. At 5.06 s the new mesh took 2.0 ms. Both windows reported 120 draws/s in later samples with 12–13 ms gaps. First texture uploads still caused gaps of 36 ms at Verdant and 30 ms at Silver. Check physical phones separately. The contact and mesh lines report the slowest individual calls, which can occur in different frames.

### Earlier camera and helm checks

Try [Verdant Reach](http://127.0.0.1:8942/carrier-500/review-starts.html?start=departures), [Silver Landing](http://127.0.0.1:8942/carrier-500/review-starts.html?start=silverpass) or the [cockpit queue](http://127.0.0.1:8942/carrier-500/review-landscape.html?start=clearexit). Select the highlighted card. In build `883cf049931b879a` watch the long hulls steer past the opening at 12–24 seconds. A transport used to reverse its turn in one frame. The helm now passes through neutral and the inbound crew has more time to swing the stern around.

The 65-second simulated replays of both bays at 30, 60 and 120 Hz saw no stalls, camera strikes or skipped draws during visible motion. At 60 Hz the peak change of projected travel at either end of the bounding radius at Verdant fell from 11.08 to 2.07 pixels/frame² at 1080p. Peak tip movement fell from 20.98 to 13.17 pixels/frame. To repeat, use `node scripts/play/launch-traffic.mjs 60 --watch dist/review/dec14-chair171/booked.json dist/review/dec14-lift318/phone.json`. Earlier build `611167e00162b2c7` in desktop Chrome at Verdant showed 120 draws/s with 10–13 ms gaps in the sampled later windows. It had a 44 ms gap 0.2 s after startup. Check real presentation separately from simulated movement.

Build `ba7a66da7f824615` set the viewing position from the actual berth depth. In `tests/port-launch.test.mjs` the long transport fits behind one jamb, bow or stern facing out, in 166 free-flight station views. This checks the initial pose. It does not imply a large ship can actually dock at every facility.

### Launch profiling

Add `&timing=1&profile=1` to the [desktop cockpit launch](http://127.0.0.1:8942/carrier-500/review-starts.html?start=clearexit) or a viewing bay link. Click the highlighted pilot. The timing readout is local to this review. A parent measurement includes time spent in its children. The values below are individual Chrome samples on this Mac, in milliseconds.

| Scene | Before | Build `883cf049931b879a` |
| --- | ---: | ---: |
| Verdant Reach · largest sampled bay gap | 40 | 35 |
| Silver Landing · largest sampled bay gap | 61 | 37 |
| Silver Landing · parked ship redraw | 55.5 | 21.3 |
| Verdant Reach · first cockpit panel draw | 22 | 4.7 |
| Verdant Reach · first launch gap | 69–72 | 44 |

The foreground renderer stages new texture uploads while keeping the parked ship visible. The cockpit prepares the label and projector masks and hull plot in a worker, with an immediate fallback for early release. The pilot's first control movement still uses live switch state. Check that the silhouette appears on the central instrument during the tag scan. The measured callback rate later reached 120 draws/s. The bay still had a 28–29 ms world draw around 3.85 s at Silver and 4.89 s at Verdant. A 49 ms gap occurred on entry to free flight. Recheck both and test on a physical phone.

### Tern Post

[Meet Eli](http://127.0.0.1:8942/carrier-500/review-starts.html?start=tern) · [Scan the first load](http://127.0.0.1:8942/carrier-500/review-starts.html?start=ternscan) · [Lane ride](http://127.0.0.1:8942/carrier-500/review-starts.html?start=ternwing) · [Gate crossing](http://127.0.0.1:8942/carrier-500/review-starts.html?start=terngate) · [Second scan](http://127.0.0.1:8942/carrier-500/review-starts.html?start=ternback) · [Collect](http://127.0.0.1:8942/carrier-500/review-starts.html?start=ternpay) · [Opposite origin](http://127.0.0.1:8942/carrier-500/review-starts.html?start=terncedar)

Book at the concourse and launch. Wait by the door until the carrier clears. Choose **Scan Tern Post** in the pilot log, then **Follow Tern Post**. Stay outside while the crew unloads. Read the first slip, wait for release and repeat for the return load. After both receipts, choose **Dock for payment** in the log. The two slips belong to one vessel in the notebook.

Run `node scripts/play/tern-post.mjs dist/review/another-run lantern` with a fresh output directory. Use `cedar` to reverse the order. Both 50 ms runs at friendly reputation finished with zero hull impacts at 571 and 573 simulated seconds. Each reloaded at the dock, both scans, four lane rides, both sides of both gates, both approaches, receipts and payment. Keep `dist/review/dec15-tern528` and `dist/review/dec15-tern529`. Hostile arrivals still need flight checks.

### Desktop measurements before the berth depth adjustment

[Verdant Reach](http://127.0.0.1:8942/carrier-494/review-starts.html?start=departures&timing=1) · [Silver Landing](http://127.0.0.1:8942/carrier-494/review-starts.html?start=silverpass&timing=1) · [Cockpit launch](http://127.0.0.1:8942/carrier-494/review-landscape.html?start=clearexit&timing=1)

Click the highlighted card. Watch the edge of the opening as the first ship emerges. Keep the parked Waylark and the sill in sight as the crew turns. At Silver Landing, wait at least 20 seconds. A delivery used to dismiss the view around 12 seconds in. Choose **Return to concourse** to see the newly landed goods. Reload to repeat with a temporary pilot.

Build `f8cd490b1e4e18b7` keeps the same camera. Passing ships ease down to 52 m/s within 450 m of the four freight terminals, with a gradual transition out to 950 m. Assigned flights retain their own speeds. WebGL spreads late exterior uploads over several frames and defers a parked ship repaint after expensive uploads. Add `&profile=1` to a timing link to show peak CPU times per operation. World and deck measurements include child operations. Avoid adding those figures together.

| Desktop Chrome with WebGL | Prior peak between draws | Revised peak | Later samples |
| --- | ---: | ---: | --- |
| Verdant Reach | 74 ms | 44 ms and 41 ms on replay | 120 draws/s, 10–12 ms maximum gaps |
| Silver Landing | 127 ms | 69 ms | 120 draws/s, 11–12 ms maximum gaps |

These are individual browser runs before and after staggering uploads. Startup still hitches. One Verdant world draw took 30 ms at 5.49 seconds. The Silver Landing sky seam took 55 ms on first load. The receiving desk stayed closed until requested. The display hardware's actual presentation intervals and physical phone performance need separate checks.

To measure the trajectories independently of browser performance, run `node scripts/play/launch-traffic.mjs 60 --watch dist/review/dec14-chair171/booked.json dist/review/dec14-lift318/phone.json dist/review/dec14-marketnorth139/dealer.json dist/review/dec14-bids89/start.json`. Repeat at 30 and 120 Hz. Remove `--watch` to launch after 5.5 seconds. In 65 seconds at each rate, no traffic entered the camera or missed a redraw while moving more than half a pixel. At 60 Hz the largest 1080p centre step fell from 16.75 to 12.49 pixels at Verdant and from 30.67 to 12.26 at Silver Landing. The second Silver Landing pilot reached 15.86 pixels. All four pilots cleared their queues.

## The night register

To see two more contested returns, start [Pitcher](http://127.0.0.1:8942/carrier-495/review-starts.html?start=pitcherwatch) or [Old Measure](http://127.0.0.1:8942/carrier-495/review-starts.html?start=measurewatch). Keep the shuttle alive until the receiving desk signs. The seeded formation runs ended with 4.13 and 11.85 hull left respectively, out of 120. Use `pitcher` or `measure` in place of `water` in the haulage command below. Supply the corresponding start file to the night register script and add `guard pitcher` or `guard measure` after the output folder.

[Start the watch](http://127.0.0.1:8942/carrier-494/review-starts.html?start=nightoffer) · [Answer Mara](http://127.0.0.1:8942/carrier-494/review-starts.html?start=nightclaim) · [Interception](http://127.0.0.1:8942/carrier-494/review-starts.html?start=pumpwatch) · [Find water](http://127.0.0.1:8942/carrier-494/review-starts.html?start=nightmarket) · [Buy the cans](http://127.0.0.1:8942/carrier-494/review-starts.html?start=nightshop) · [Collect payment](http://127.0.0.1:8942/carrier-494/review-starts.html?start=nightpay)

The shortest review starts at **Answer Mara**. Scan Little Rain and compare the three offers. Read the [flight instructions](POSTGAME-PORTS.md#the-night-register) before closing the log. At the cashier, delivering eight cans should change the hold from 8 to 0 and the balance from 6,020 to 7,820 cr. The alternative uses 640 cr from your fee and leaves the cans aboard. Reload and try the other outcome.

Regenerate the starting pilot with `node scripts/play/hollow-haulage.mjs <fresh-folder> water`. Run `node scripts/play/night-register.mjs <fresh-folder>/water-start.json <bond-folder> bond` and repeat from `<bond-folder>/hail.json` with separate new output folders and `guard` or `hold`. These seeded simulations restore the pilot after each step. Both loads were signed in all three runs. Little Rain reached port with 120/120 hull under bond and about 70/120 after the interception. The pledged delivery took a separate trip to Lantern Hollow and back. Eight cans cost 480 cr in this run. The actual quote depends on the market.

## Verdant Reach and Willow Landing windows

[Verdant Reach departure](http://127.0.0.1:8942/carrier-491/review-starts.html?start=departures&timing=1) · [Cockpit launch in landscape](http://127.0.0.1:8942/carrier-491/review-landscape.html?start=clearexit&timing=1)

Click the highlighted pilot. In the first link, look for the bow at the side of the opening, then the crew turning to join its escort. Watch a full minute for a second ship and incoming traffic. In the second link, Rook waits behind the first carrier. Watch for a skipped beat as the cockpit takes over. Compare the first and second plays using the frame meter. Record the renderer and longest gap. At Willow Landing, watch a complete pair of passes in the bar with motion enabled. The stern should clear the frame even on the receding leg.

In build 9ef1e263cd47aade, desktop Chrome showed the parked ship and the floor throughout the sampled gallery views. After the queue, the cockpit stayed in view through the grid, tag scan and manual flight. The 667 × 275 preview ran inside desktop Chrome. A physical phone still needs checking.

| WebGL view | Pilot setup | Largest gap in bay or queue | Largest gap during launch |
| --- | ---: | ---: | ---: |
| Watch departures | 556 ms | 112 ms | — |
| Cockpit | 619 ms | 104 ms | 70 ms |
| Landscape preview | 595 ms | 106 ms | 54 ms |

In build 838684136f00a01f Chrome reported 636 ms of pilot setup, a 76 ms peak at 0.1 s, then 120 draws/s with 10–11 ms maximum gaps in the sampled windows. A second run with the same renderer measured 72 ms at 0.1 s. Both precede the bow entering the window. Late material loads reuse the parked layout and cast shadow. Resizing, refits, moving landing shots and changes of light still invalidate the relevant layers. Browser draws do not establish how many frames a particular display actually presented.

The bay peaks came about a tenth of a second into play, before the freighter entered. Later samples showed 120 draws/s. The optional meter uses actual callback times and counts a transition into and out of launch in its launch peak. Older builds could count the preceding save restore in the first interval because the first callback carried a stale timestamp. The readings are specific to these runs. Check cold texture upload and the parked ship repaint next.

The Canvas renderer now keeps separate pictures of repeated fittings on the same object. On the booked save, a 45-sample CPU check after the initial draw took about 21 ms per Canvas finish, down from 28 ms. This ran the projection and sorting code in Node with drawing calls stubbed. Browser painting, GPU and display cadence need a separate check. The Willow window advances on every display callback during a pass. Both render paths passed the 30, 60, 90 and 120 Hz simulation checks in `tests/willow-window.test.mjs`.

## Drift-29 shift board

Start [Little Rain at Juniper Hollow](http://127.0.0.1:8942/carrier-491/review-starts.html?start=melt) or [Red Spindle at Brass Hollow](http://127.0.0.1:8942/carrier-491/review-starts.html?start=liners). Click the highlighted pilot. The game opens the log with the nearest available ship first. Scan its hold, join formation, and let the crew dock. Open the log again after release for a second scan and join the return flight. Inspect the ship under Signed waybills. Try these other points in the same flights.

- [On the Juniper line](http://127.0.0.1:8942/carrier-491/review-starts.html?start=iceline) follows Little Rain below the work lights. Look for laden traffic passing above.
- [Coupling at Carbon Works Two](http://127.0.0.1:8942/carrier-491/review-starts.html?start=spindle) starts during the automated approach. Check the turn and the clearance from the tanks.
- [Little Rain’s notebook entry](http://127.0.0.1:8942/carrier-491/review-starts.html?start=draw) has 24 Terraforming Gases and 120 Water received. [Red Spindle’s entry](http://127.0.0.1:8942/carrier-491/review-starts.html?start=tiles) has 36 Polymers and 114 Hydrocarbons.

For the later flights, the concourse stays open until the inbound ship finishes unloading. Leave the station and scan the next outbound load. Try [Sundial](http://127.0.0.1:8942/carrier-491/review-starts.html?start=sundial), [Pitcher](http://127.0.0.1:8942/carrier-491/review-starts.html?start=pitcher) and [Old Measure](http://127.0.0.1:8942/carrier-491/review-starts.html?start=measure). Their round trips took 201.4, 192.85 and 199.9 simulated seconds after the launch request.

Regenerate the pilots using `node scripts/play/hollow-haulage.mjs <new-folder> water` and repeat with `carbon`, `sundial`, `pitcher` and `measure`. Each run starts in port, launches, scans, joins, releases and follows the return delivery using game actions. It reloads each exported checkpoint before continuing. These runs used a friendly standing with the Outcasts to isolate movement and delivery. All five finished without a recorded hull impact. Desktop Chrome showed Little Rain at 201 m, its correct cargo, the formation and selection buttons, both signed quantities and the school greenhouse note.

## Drift-23 traffic watch

[Scan Bearing West](http://127.0.0.1:8942/carrier-491/review-starts.html?start=bearing) · [Fly alongside](http://127.0.0.1:8942/carrier-491/review-starts.html?start=offwing) · [Final approach](http://127.0.0.1:8942/carrier-491/review-starts.html?start=handover) · [Read the signed page](http://127.0.0.1:8942/carrier-491/review-starts.html?start=clerk) · [Check the return load](http://127.0.0.1:8942/carrier-491/review-starts.html?start=oreboat)

Under Local traffic, scan the hold and choose Follow. The ship carries 48 units of machinery. Stay outside the station while the clerk signs. Open Pilot log, expand Signed waybills and choose Inspect ship. Scan the return load and compare the beryllium with the machinery on the same page.

Rebuild the five saves with `node scripts/play/drift-watch.mjs dist/review/new-watch` using an unused output directory. The pilot starts at Amber Hollow with friendly Castaways. The driver flies a seeded shift using the normal traffic generator, log actions and formation controls. It saves and reloads at 5.25, 5.30, 24.10, 29.65 and 94.70 simulated seconds. No hull contact occurred. The driver suppresses drawing. Test a real display separately.

## Verdant Reach departure and the exchange

[Watch the opening](http://127.0.0.1:8942/carrier-484/review-starts.html?start=departures&timing=1) · [Queue for launch](http://127.0.0.1:8942/carrier-484/review-landscape.html?start=clearexit&timing=1) · [Silver Landing](http://127.0.0.1:8942/carrier-484/review-starts.html?start=liftbay&timing=1)

Click the highlighted pilot. At Verdant Reach watch the right and left edges of the opening for the first two seconds. Stay for a minute and watch the smaller craft in the distance as well as the big transport. In the second link, watch the change to Rook’s cockpit. Note the maximum frame gap in the corner when a new ship enters. Compare the first play with a reload. The live meter counts browser callbacks and completed world draws. The second line keeps the longest gap, elapsed time, renderer and stage until you hide the tab or leave the flight and window views. Actual display timing and physical phone review are still open.

Run `node scripts/play/launch-traffic.mjs 60 dist/review/dec14-lift318/phone.json dist/review/dec14-chair171/booked.json dist/review/dec14-marketnorth139/dealer.json dist/review/dec14-bids89/start.json`. The driver opens the concourse on saves from the bar. It watches other destinations through the queue and launch too. All four reached flight without a stationary sample on a moving ship in the view cone. With the 120 Hz step, the new view cleared every ship radius by at least 42.1 m across the four departures. The new far-window test uses 120 Hz and crosses the former distance cutoff at cruise. The [aperture check](#verdant-reach-departures) now projects the drive ribbons too.

Run `node scripts/play/launch-traffic.mjs 60 --watch dist/review/dec14-chair171/booked.json dist/review/dec14-marketnorth139/dealer.json` to stay at the window for 65 seconds. At Verdant Reach, 12 contacts entered the cone. The nearest hull bound stayed 73.8 m away and the fastest visible ship centre moved 16.75 px per step at 1080p. Compare that with the separate transport test in `tests/port-launch.test.mjs`, which projects 27 points across the hull. The worst step for the first departure fell from 22.4 to 12.5 px. These measurements use simulated frame intervals. A real display can still miss frames.

## The relief hand

[Read Dessa’s message](http://127.0.0.1:8942/carrier-484/review-starts.html?start=dessa) · [Inspect the water rack](http://127.0.0.1:8942/carrier-484/review-starts.html?start=flasks) · [Turn the card](http://127.0.0.1:8942/carrier-484/review-starts.html?start=shiftcard) · [Choose a route](http://127.0.0.1:8942/carrier-484/review-starts.html?start=twonames) · [Read the recorder](http://127.0.0.1:8942/carrier-484/review-starts.html?start=cabfilm) · [Amber Hollow](http://127.0.0.1:8942/carrier-484/review-starts.html?start=splitpay) · [Cedar Hollow](http://127.0.0.1:8942/carrier-484/review-starts.html?start=fileboth)

The pilot starts with friendly standing among the local pirates. Try the full flight first. Accept on the concourse, launch and open Pilot log. Choose Fly to and wait for the craft to stop. Use Inspect in the log or O on the selected contact. Follow the second bearing. Check both sides of the shift card and compare the initials with Read both sides. Try a wrong answer and make sure the card stays open. At either settlement, check the letter, money, reputation and the new notebook entry after restoring the pilot.

Use `node scripts/play/relief-hand.mjs dist/review/dessa-new private` and a separate fresh output folder with `public`. Each leg uses the flight controller with rendering suppressed and reloads the pilot between stops. In the private run, watch the shared exit at Amber Hollow. A departing civilian should wait for a pilot already on final approach. If the departure was cleared first, the returning pilot should yield outside the exit and resume automatically.

## Beryl Works shift board

[Lower rail from the upper berth](http://127.0.0.1:8942/carrier-484/review-starts.html?start=railwatch&timing=1) · [Outbound scan](http://127.0.0.1:8942/carrier-484/review-starts.html?start=beryl) · [Along the lamps](http://127.0.0.1:8942/carrier-484/review-starts.html?start=onshift) · [Arrival](http://127.0.0.1:8942/carrier-484/review-starts.html?start=railin) · [Return scan](http://127.0.0.1:8942/carrier-484/review-starts.html?start=returnore) · [Signatures](http://127.0.0.1:8942/carrier-484/review-starts.html?start=orebills)

Select the highlighted pilot. On the rail, watch for five seconds until Salt Bird releases. The engine bells stay cold while the ship backs out, then the hull turns and accelerates clear of the gallery. Look for a one-frame flip, an abrupt change of speed or any hull or plume crossing the camera. Check on a landscape phone too. At Amber Hollow compare the first play of the departure with a warm reload.

In the outbound start choose Scan Glass Finch and Join formation. Wait for the water receipt before rejoining with the ore. Compare Pilot log with the ship’s notebook entry. This review pilot starts with positive Outcasts standing to make it easier to watch the transfer. In an ordinary flight the local patrol can attack before the receipt arrives.

Run `node scripts/play/beryl-haulage.mjs dist/review/beryl-check` with an unused output directory. It runs a gallery pilot and a separate free-flight pilot, saves at six points and reloads each file. The script checks cargo, receipts and formation without drawing pixels. Confirm framing, lighting and real frame pacing in the browser.

## Night bread

[Take Kit’s call](http://127.0.0.1:8942/carrier-482/review-starts.html?start=exchange) · [Catch the outbound ship](http://127.0.0.1:8942/carrier-482/review-starts.html?start=lining) · [Meet Eli](http://127.0.0.1:8942/carrier-482/review-starts.html?start=baker) · [First trays](http://127.0.0.1:8942/carrier-482/review-landscape.html?start=firsttrays) · [All four signatures](http://127.0.0.1:8942/carrier-482/review-starts.html?start=fourbills)

1. Select the highlighted pilot. Take the order in **Pilot log**. Close the log and wait for a Longhaul Union transport to clear the door. Open **Night bread** again, scan the carrier and join formation. The outbound link starts just after release.
2. Let the ship cross into Meridian, follow it to Juniper Reach and wait for the unloading notice. Dock and meet Eli. Buy six sheets from the new delivery and hand them over. Buy four units of Construction Machinery. The rack parts already fill part of your hold.
3. Take the Red Mesa gate, dock at Verdant Reach and talk to Kit. Deliver the parts and choose a standing breakfast for the night watch or tins for travelers. Check the other cook’s response on your next visit. Try a partial delivery and a reload. With tins, bring two Food Rations to either cook and check the new cargo.
4. Alternatively stay with the freighter. Scan after each reload and rejoin for Verdant Reach and Cedar Anchor. Compare the four receipts in the notebook. A second ship’s cargo belongs on its own page.

Use fresh output folders. Generate the starting pilot with `node scripts/play/aster-through.mjs south dist/review/exchange-start exchange`. Then run `node scripts/play/meridian-exchange.mjs dist/review/exchange-start/unloaded.json dist/review/exchange-circuit` or `node scripts/play/night-bread.mjs dist/review/exchange-start/unloaded.json dist/review/exchange-kitchen tins`. The latter also accepts `watch`. The start places a commercial group near the first gate. From there the drivers advance the game controllers. They check save restoration along the way. The kitchen run took 534.3 simulated seconds from the first receipt, ending with 7,400 cr from 6,500. Traffic can change the wait.

## Cedar Anchor freight clamps

[Cedar Anchor](http://127.0.0.1:8942/carrier-481/review-starts.html?start=clamps&timing=1) · [Silver Landing concourse](http://127.0.0.1:8942/carrier-481/review-starts.html?start=liftbay&timing=1) · [Verdant Reach](http://127.0.0.1:8942/carrier-481/review-starts.html?start=departures&timing=1)

Choose the highlighted pilot. At Cedar Anchor leave the throttle at zero. Look across the track from where formation flight left you. Watch the jaws open, the bow back away from the coupling and the ship turn under its own power once it clears the station. The main engines should light only as it sets off. The hull should clear the cockpit as it accelerates away. This pilot is the `delivered` checkpoint of the witness trip below. The check measures both ends of the track and 22 seconds of clearance after reloading. It leaves the pilot’s camera and controls alone. The internal bays use a different procedure. Ships turn inside and emerge bow first.

At Silver Landing watch the active ship and the time left on its transit. Try cancelling once. At Verdant Reach give the freighter five seconds to enter the opening before launching. Record any gap along with the location, view and time on the meter. The meter counts calls to finish the world draw. It cannot measure what the display hardware presents.

## A lift of her own

[Meet Mo](http://127.0.0.1:8942/carrier-478/review-starts.html?start=lift) · [Call Pia](http://127.0.0.1:8942/carrier-478/review-landscape.html?start=liftphone) · [Wait for clearance](http://127.0.0.1:8942/carrier-478/review-landscape.html?start=liftqueue&timing=1) · [Scan the return load](http://127.0.0.1:8942/carrier-478/review-starts.html?start=liftship) · [Follow into Aster](http://127.0.0.1:8942/carrier-478/review-starts.html?start=liftgate) · [Compare tallies](http://127.0.0.1:8942/carrier-478/review-starts.html?start=liftexam) · [Recommend a post](http://127.0.0.1:8942/carrier-478/review-starts.html?start=liftchoice)

Choose the highlighted pilot. The first save follows a signed delivery of 79 units of machinery. Mo wants proof of what his daughter put back on the same ship. Take the book, ask Pia about both jobs and check the Pilot log. If you lose the carrier, ask Mo to wait for another ship. The conversation should survive the change.

Watch the ship name, direction and progress while queued. The time belongs to the current transit. Cancel, check the station title returns and rejoin. Compare with [Verdant Reach departures](http://127.0.0.1:8942/carrier-478/review-starts.html?start=departures&timing=1). Check the first few seconds, the change of ship, camera clearance, frame gaps, and the cockpit handoff on a desktop and a landscape phone.

In the outbound pilot, expand A lift of her own and scan the carrier. Join formation and stay until it unloads. At Cedar Anchor try the machinery tally first, reload, then identify the 157 units of water. Check for one payment of 1,350 cr. Launch and land at the chosen port to meet Pia on her first shift.

Reproduce with new output folders. Each step saves and reopens the pilot. The flight runs through normal simulation and game controls with drawing disabled.

```sh
node scripts/play/aster-through.mjs north dist/review/new-north independent
node scripts/play/lift-test.mjs dist/review/new-north/unloaded.json dist/review/new-lift cedar
node scripts/play/lift-test.mjs dist/review/new-north/unloaded.json dist/review/new-gantry silver
```

## Passing traffic at launch

[Verdant Reach](http://127.0.0.1:8942/carrier-477/review-starts.html?start=departures&timing=1) · [Clearance queue](http://127.0.0.1:8942/carrier-477/review-landscape.html?start=clearexit&timing=1) · [Silver Landing](http://127.0.0.1:8942/carrier-477/review-starts.html?start=crossingtraffic&timing=1) · [Slate Landing](http://127.0.0.1:8942/carrier-477/review-starts.html?start=craneflight&timing=1)

Click the highlighted pilot. At Verdant Reach watch the apron for five to six seconds before choosing Launch. Check that passing ships keep moving while you wait for clearance, when the camera switches to the cockpit and when you regain control. On Slate Landing follow April Loom above the corridor. Watch the maximum frame gap in the top corner, especially when a new hull appears.

Run `node scripts/play/launch-traffic.mjs 60 booked.json` on any docked space station save. Supply additional filenames to check other ports. Try 30 and 120 as well. The script looks at every civilian ship inside a conservative viewing cone, even if a window frame hides the ship. It measures repeated positions and the closest camera clearance to a traffic collision sphere. A zero contact count means that only the clearance check exercised that view. Use a real browser for the cost of painting the frames.

The fallback painter has a shorter projection path for untextured metal in full view of the camera. `node --test tests/canvas-patches.test.mjs` compares the exact projected coordinates, per-face colors, depths and order with the general painter at close range, in fog, on overlapping hulls and on a small distant tile. The WebGL path is separate. Check both with the timing overlay, paying attention to the first appearance of each ship.

## Registered freight ships

[Two ships](http://127.0.0.1:8942/carrier-477/review-landscape.html?start=freightplates) · [Through the gate](http://127.0.0.1:8942/carrier-477/review-starts.html?start=beforecargo) · [Two signatures](http://127.0.0.1:8942/carrier-477/review-starts.html?start=twoloads) · [Inspect ship](http://127.0.0.1:8942/carrier-477/review-starts.html?start=shipbill) · [Approach to Silver Landing](http://127.0.0.1:8942/carrier-477/review-starts.html?start=northbound) · [Its receipt](http://127.0.0.1:8942/carrier-477/review-starts.html?start=northbill)

Choose the highlighted pilot. Rotate the two scanned transports. Compare the shoulders and the repairs on the same panels. In flight, look for those details on the same hulls on the far side of the gate. At Silver Landing, try the chart button under Freight watch and check that the helm keeps its orders. In the two-signature log, open Signed waybills and use Inspect ship on each slip. Match the name and received count to the record on the ship. A new scan can change the hold and fittings without changing a signed count.

To repeat both trips use fresh output directories. The script stages the last kilometre before the gate, checks both sides of the passage and reloads saves along the route.

```sh
node scripts/play/aster-through.mjs south dist/review/new-south double
node scripts/play/aster-through.mjs north dist/review/new-north independent
```

[Verdant Reach timing](http://127.0.0.1:8942/carrier-477/review-starts.html?start=departures&timing=1) · [Cockpit departure](http://127.0.0.1:8942/carrier-477/review-landscape.html?start=clearexit&timing=1). Watch the long transport emerge from beside the frame. Check for pauses in inbound traffic when Rook requests clearance. Run `node scripts/play/launch-window.mjs path/to/booked.json` on the payroll save to measure the hull through the actual opening. Check pacing on a real display separately.

## The second seat

[At the counter](http://127.0.0.1:8942/carrier-474/review-landscape.html?start=secondseat) · [Passenger](http://127.0.0.1:8942/carrier-474/review-starts.html?start=passenger) · [Empty ship](http://127.0.0.1:8942/carrier-474/review-starts.html?start=starter) · [Transfer](http://127.0.0.1:8942/carrier-474/review-starts.html?start=capsule) · [Drifting case](http://127.0.0.1:8942/carrier-474/review-starts.html?start=bluecase) · [Night mail](http://127.0.0.1:8942/carrier-474/review-starts.html?start=nightmail) · [Saved](http://127.0.0.1:8942/carrier-474/review-starts.html?start=star) · [Lost](http://127.0.0.1:8942/carrier-474/review-starts.html?start=cuff)

Click the highlighted pilot. The court has cleared a driver you brought in. The ship is still empty at the last fix.

1. At Quiet Reach offer the driver a chair. Compare the price and the obligation for each job before signing. Kit’s job needs one nanobot. Signing launches Rook.
2. Listen for the passenger after about 18 seconds in open flight. Ask one question in Pilot log. Open Controls → Nav and plot the recovery course. Check the ship’s name, finish and location against the earlier encounter.
3. Select Objective and scan within 450 m. Stay in Formation for six seconds within 210 m and below 15 m/s relative speed. In external view watch the capsule run from one ship to the other. Break formation halfway and watch it come back. Rejoin and let the passenger restart the ship.
4. After the warning, select the blue case and tractor within 1,500 m. Save while the beam is pulling. The case fits in the seat locker even with a full hold. Alternatively hail the driver within 900 m to leave it, or let a minute pass. Rejoin formation, follow the driver through traffic, then dock after them. Check the payment and speak to Nessa or Kit. Find Ora at Quiet Reach to hear what became of the punch.
5. Check the counter and log on a landscape phone. The controls for both jobs and both questions should remain reachable. The motion of the capsule, its endpoints and the release of the blue case need a live visual review.

Use a fresh output directory and a Quiet Reach save with the corresponding live posting. These examples use local starting pilots. The driver also tests a rejected receipt and reloads the pilot at each checkpoint.

```sh
node scripts/play/return-half.mjs dist/review/dec14-duet229/home.json new-kitchen-run dora kitchen take
node scripts/play/return-half.mjs dist/review/dec14-mail237/pell250.json new-mail-run pell line timeout
```

Use `leave` instead of `timeout` to test the deliberate hail. To create a new posting save, visit the bar from another room until Dora or Pell has the prisoner job, then save the pilot before asking about the pouch.

## The return half

[Dora’s offer](http://127.0.0.1:8942/carrier-471/review-landscape.html?start=mailcheck) · [Three receipts](http://127.0.0.1:8942/carrier-471/review-starts.html?start=stub) · [Delivery](http://127.0.0.1:8942/carrier-471/review-starts.html?start=casefile) · [Court verdict](http://127.0.0.1:8942/carrier-471/review-landscape.html?start=witness)

1. Ask Ora about the pouch before taking Dora’s job. Check that her stub and the signature button are both reachable in landscape. Signing launches the ship. Plot the custody course in Controls → Nav, then read the departure buoy within 700 m.
2. In Pilot log, pick the guard’s receipt matching **both** the car number and the weight. Close the log, use Nav again, approach Tomas and hail him within 700 m. A wrong answer closes the conversation and leaves the original warrant open. An accurate one gets his cooperation. Check that the contact action changes to **Send receipt** when ready.
3. Tractor the live capsule before oxygen runs out. Plot the custody course and dock at Quiet Reach. The 3,050 credits should arrive once, after the desk acknowledges the transfer. Find Dora in the bar and the receipt in Pilot log.
4. Leave and immediately dock again. The court should still be waiting. Visit Verdant Reach, then return to Quiet Reach and check the verdict with Dora. Compare what Ora remembers when she’s on shift.

For a repeatable simulation, use the home save from the private table and shuttle recording in `scripts/play/second-part.mjs`. Run `node scripts/play/return-half.mjs home.json fresh-output-folder`. It saves the original offer, both sides of the scan, the chosen slip, contact, capsule, passenger, payment and three stages of the hearing. It branches from the actual contact save to check the wrong receipt. Rendering is disabled in this run.

## The second part

On the review Mac, open [The early boat](http://127.0.0.1:9222/print287/review-starts.html?start=early) and ask Nel for the print. Look for three lights and the local time under the image. At [Dev’s desk](http://127.0.0.1:9222/print287/review-starts.html?start=claim) decide whose pay to release. Both are staged visits.

At [the tea urn](http://127.0.0.1:9222/print287/review-starts.html?start=tune) ask Nessa to play or open the optional instrument. She can also finish [a saved lesson](http://127.0.0.1:9222/print287/review-starts.html?start=lesson). Hear the last long note before her reply about Kit. Leaving the conversation should cut both short. Use the older visits below for manual play.

[First lesson](http://127.0.0.1:8942/carrier-469/review-landscape.html?start=lesson) · [Wrong note](http://127.0.0.1:8942/carrier-469/review-landscape.html?start=waltz) · [Kit’s two takes](http://127.0.0.1:8942/carrier-469/review-starts.html?start=takes) · [The answering knock](http://127.0.0.1:8942/carrier-469/review-starts.html?start=duet) · [Between decks](http://127.0.0.1:8942/carrier-469/review-starts.html?start=boots)

Select the highlighted temporary pilot. The lesson and lift examples follow the band supper. The wrong note and shuttle duet follow the private supper.

1. At Nessa’s tea urn, press **Hear the tune**. Match the highlighted note using the push or pull row. Check that the strip, keys and feedback fit together at 667 × 275, including the sharp sign. Try again muted. Undo and Start over should keep the keys in place. Leave during a mistake and return through Continue. The three correct notes should still be marked.
2. At Kit’s counter, hear both tempos. Neither preview should commit a choice. Keep one and fly the spool down to Quiet Reach. The solo starts with one knock. Recording the duet adds the answering knock and Nessa’s low part. Check for clicks or a note continuing after you leave.
3. After another landing, listen for the duet in its new home. The lift plays it at Verdant Reach Station and the shuttle plays it at Quiet Reach. The comments about the crews should appear only after that landing. A terminal or save reload should leave the room quiet.

The simulation driver used a Free Flight pilot at Verdant Reach with no previous supper booking. It flies the launch, route and final approach in 50 ms steps and resumes each checkpoint through the pilot slot. The lift run reached the next visit at 71 simulated seconds and the shuttle run at 88. These times omit reading and playing the music. Check real sound, frame timing and touch separately.

```sh
node scripts/play/second-part.mjs dist/review/dec14-detoursouth158/counter.json dist/review/new-lift music lift
node scripts/play/second-part.mjs dist/review/dec14-detoursouth158/counter.json dist/review/new-shuttle private car
```

## Quiet Reach shuttle

[Watch the surface flight](http://127.0.0.1:8942/carrier-468/review-landscape.html?start=skyline&timing=1). Select the highlighted test pilot. The shuttle starts near the center and flies left. Check both edges in landscape. It should disappear beyond the window, with an empty interval before the next pass. The timing readout should follow browser ticks during the pass and drop to the background cadence between flights.

## Verdant Reach departures

[Watch departures](http://127.0.0.1:8942/carrier-474/review-starts.html?start=departures) · [Launch behind the freighter](http://127.0.0.1:8942/carrier-474/review-landscape.html?start=clearexit)

Select the highlighted pilot in each review. Both use the same save from **Friday’s pay**. Reload to start again. To rebuild, use the booked checkpoint from `scripts/play/spare-chair.mjs --payroll` with the `apron` or `launch` action in `scripts/play/review-starts.mjs`.

1. Watch the edge of the window. At about two seconds the transport comes into view, clears the door, turns and slows to wait for its escort. Stay for a minute to watch arrivals and another launch. Look for a visible hull at spawn, a sudden change of heading, stuttering or two crews parking on top of each other.
2. Launch from the same save. The first transport has the rail for about three seconds. Watch from the cockpit as it moves off the centerline. Keep an eye on the inbound transport and escort as well. They should keep moving through the wait and the cockpit launch. The exit should remain clear when steering returns at about eight seconds.
3. Repeat on a wide phone in landscape and a desktop. On a 32:9 monitor watch the stern on arrival. It should vanish behind the side of the window before docking. The drive should dim as the ship settles, stay dark while queued, then flare on departure. Check actual frame pacing at full resolution. The simulation checks in `tests/port-launch.test.mjs` cover the projected hull, drawing cadence, turns, braking and separation. They cannot measure presentation time on a device.

Run `node scripts/play/launch-window.mjs dist/review/dec14-chair171/booked.json` with ImageMagick available. This samples the first eight seconds of the leading ship’s projected hull through the transparent area of the actual hangar painting. The first visible pixels should enter at the side. In the booked replay, the largest silhouette occupied 4.0% of the opening on 16:9, 3.6% and 4.1% on the two landscape phone shapes and 5.8% on 32:9. Including the drive ribbons gave the same rounded peaks. The closest sampled exhaust section cleared the camera by 177 m. The check excludes glow and foreground equipment.

Check the rail exit at three seconds. At 60 Hz, adding 180 steps used to miss the end by a tiny fraction and draw the same exit pose twice. Arrivals also lost a step on requesting a berth. The regression covers both a clear and occupied corridor and five display rates. To check a longer sequence, replay the booked pilot for 100 seconds at 60 Hz. Compare the distance moved per step divided by the elapsed time with the speed at the end of the step. A vessel that repeats its position at 35 m/s is a bug. A small difference under acceleration is expected.

For a hitch, use [departures with timing](http://127.0.0.1:8942/carrier-474/review-starts.html?start=departures&timing=1). The readout counts browser animation callbacks (“ticks”) and how many of them completed a main scene draw each second. It also shows the longest gap between draws. If ticks are steady but draws lag, check the scene's redraw schedule. If both drop together, profile the frame. GPU presentation and monitor refresh are outside this measurement. Omit `&timing=1` for an unobstructed view.

## Windfall at the gate

[Hail Iven](http://127.0.0.1:8942/carrier-466/review-landscape.html?start=hailing) · [Main lane down](http://127.0.0.1:8942/carrier-466/review-landscape.html?start=redlight) · [Shuttle diversion](http://127.0.0.1:8942/carrier-466/review-landscape.html?start=shuttle) · [Lost contact](http://127.0.0.1:8942/carrier-466/review-landscape.html?start=straggler) · [One minute at the gate](http://127.0.0.1:8942/carrier-466/review-landscape.html?start=slot) · [Missed clearance](http://127.0.0.1:8942/carrier-466/review-landscape.html?start=missed) · [The mail story](http://127.0.0.1:8942/carrier-466/review-landscape.html?start=mailboat)

Choose the highlighted temporary pilot on this Mac. The log pauses the clock. Return to the cockpit to see traffic move.

1. Use **Hail Iven** or target Windfall and press P. Listen for the copper drums. Check Radio recordings in the log, then scan and join. After assembly, call again to hear about a sack of mail. Check the end of Miri’s letter and look for Iven back at Kit’s counter.
2. Try the fault twice. Wait in formation as the repair count falls, then reload the review and choose **Take the diversion**. The first route should take the long gate lane directly. The second should circle the sheds via the shuttle lane first. Try Continue at the hold and on the shuttle.
3. At **Lost contact**, choose **Meet at Meridian gate**. It should plot a course without engaging a jump. Windfall should only appear on the scanner once in range. At the gate the one-minute timer starts when Iven reaches his waiting position. Join formation and close the gap. He should resume his approach and lead the crossing.
4. Let the full minute elapse in flight. Iven should take the gate alone. From **Missed clearance**, plot the gate course and request docking to follow. The manifest, sealed case and freight credit should each survive once.

Use `node scripts/play/spare-chair.mjs <counter.json> <new-directory> --payroll` plus one flag below. Only the two repair tests introduce a staged lane fault. All four use the real flight and docking controllers, skip approach films and save and reload at checkpoints.

| Flag | First leg | Signed at Juniper Reach | Back at Miri’s desk |
| --- | --- | ---: | ---: |
| `--repair` | Wait at assembly | 212 s | 613.5 s |
| `--divert` | Take the shuttle | 232.5 s | 633.5 s |
| `--catch-up` | Rejoin at the gate | 224.5 s | 626 s |
| `--miss` | Follow on a separate clearance | 254 s | 680 s |

The December 14 timings are simulated seconds from the Verdant Reach pilot. Test on a phone before signing off touch size, scrolling, cockpit sightlines or voice mixing.

## Friday’s pay

[Book a courier job](http://127.0.0.1:8942/carrier-465/review-landscape.html?start=friday) · [Loading tender](http://127.0.0.1:8942/carrier-465/review-landscape.html?start=lighter) · [Rendezvous](http://127.0.0.1:8942/carrier-465/review-landscape.html?start=meeting) · [Freight relay](http://127.0.0.1:8942/carrier-465/review-landscape.html?start=freightrelay) · [Merrit’s desk](http://127.0.0.1:8942/carrier-465/review-landscape.html?start=register) · [Miri’s letter](http://127.0.0.1:8942/carrier-465/review-landscape.html?start=letter)

Choose the highlighted temporary pilot on this Mac. A tug crew paid twice for the same load. Prove which entry to reverse and deliver the correction before taking Miri’s tag home.

1. Choose **Review Friday’s pay** and accept the 2,650 cr dispatch with one free cargo unit. Use **Go To** on the loading tender. Hail with P within 700 m, wait for release and tractor the case with Shift+B. Windfall should launch only when you have the case.
2. Open **Pilot log** and choose **Fly to rendezvous**. Once Windfall has cleared the doors, reopen the log to scan and join. Stay with Iven to Juniper Reach. After he unloads, use **Plot relay course**, scan the relay with O within 520 m, then use **Plot Juniper Reach course** and request docking.
3. In Dispatch, call Jonah Garrick. Keep the first weighing and the unrelated charge. Try each wrong entry and verify the balance stays at 6,500 cr. This pilot’s duplicate is 02:32 · F-4132. Cancelling it once should bring the balance to 9,150 cr. Continue and check that the register stays closed.
4. At the concourse find the drum with six trays of twelve and three loose parts. Choose a home for the chair. The scan brings the balance to 10,150 cr. Return to Verdant Reach and give Miri the tag. Check her letter for both outcomes.

For a separate run, [arrive before Iven](http://127.0.0.1:8942/carrier-465/review-landscape.html?start=firstin) or [catch him in the lane](http://127.0.0.1:8942/carrier-465/review-landscape.html?start=pullingup). Stay on the concourse. Watch the gate estimate change to the distance from Juniper Reach and then the berth status. The three slips should appear without relaunching. This pilot earns 800 cr for the unscanned run.

Run `node scripts/play/spare-chair.mjs <counter.json> <empty-directory> --payroll` or use `--ahead` with a separate directory. Both start at the Verdant Reach landing below. On December 14 the courier round trip took 584.5 simulated seconds. The independent pilot docked at 134 seconds, got the slip at 189 and returned home at 300.5. The simulation skips the approach film. Check the cockpit, the register and the live board separately in a browser.

## The spare chair

[Book with Miri](http://127.0.0.1:8942/carrier-464/review-landscape.html?start=chair) · [Join Windfall](http://127.0.0.1:8942/carrier-464/review-landscape.html?start=windfall) · [Match a slip](http://127.0.0.1:8942/carrier-464/review-landscape.html?start=trays) · [Return the tag](http://127.0.0.1:8942/carrier-464/review-landscape.html?start=returntag)

Choose the highlighted temporary pilot on this Mac. Miri needs to trace an unmarked chair travelling with a consignment of relay parts. The goal is to match the shipment to one of three slips, decide where the chair belongs and bring the tag back.

1. At Verdant Reach, book with Miri and launch. Give the next ship about ten seconds to clear the doors. In **Pilot log**, scan Windfall and join formation. The second start puts you here.
2. Keep formation through the Meridian gate. Request a separate berth at Juniper Reach when Iven turns in. If you get inside first, wait on the concourse. Check that the slips appear when he docks.
3. On the third pilot, count twelve per tray plus loose parts. Try a wrong slip. Check the balance stays at 6,500 cr and the count and all three controls remain visible. Pick the matching slip, then choose a home for the chair. The balance should rise to 7,500 cr. An unscanned shipment earns 800 cr instead.
4. Launch and use the chart shortcut in **Pilot log** to take the Red Mesa gate. Open the log again for Verdant Reach. Hand Miri the tag, read her letter and look for it again after Continue. Check the small details with Alec at the watch house and with Iven or Miri at the counter when they are present.

The December 14 flight used a Verdant Reach landing from the Red Mesa shortcut. Run `node scripts/play/spare-chair.mjs <counter.json> <empty-directory>` to generate the checkpoints from a new flight. The run reloads the pilot through formation, two lanes, the crossing, Receiving, the choice and the return.

The first desktop Chrome check at 667 × 275 showed the market card pushing the slips off screen. The revised desk puts the story first and keeps the choices in one row on short screens. The final visual and touch checks remain open. Run the following in a fresh browser environment.

```sh
CHAIR_PILOT=dist/review/dec14-chair171/receiving.json ROOK_PHONE=1 ROOK_TOUCH=1 TAP=1 \
  node scripts/play-driver.mjs --scenario scripts/play/chair-slips.mjs --width 667 --height 275
```

## Through freight from Aster

[Follow the freighter](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=convoy) · [Leave the gate](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=freight) · [Watch the doors](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=unload) · [Take the southern route](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=redmesa)

Choose the highlighted temporary pilot. The goal is to follow a working transport to its delivery berth. Keep Formation engaged. Watch the carrier and escort clear Aster, then look for the same ships ahead when the tunnel clears. Check the manifest again. The cargo and hull condition should carry over and the destination should change to the receiving station. Once the transport requests its berth, watch it turn into the doors. Its delivery appears in the log when it docks. Request your own clearance if you want to land.

[Ride with two freighters](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=double) · [Check the second delivery](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=queue)

The two transports should approach in file, turn successively and receive separate entries in the pilot log. The rear ship may still be en route when the first unloads. A trade lane outage releases both the carrier and the pilot. The remaining repair time should survive Continue.

Repeat with a manual break during the approach and a different destination selected in the receiving tunnel. Neither should pull you back into formation. Try a direct half turn with a thumb on the throttle on each phone.

### Freight watch

[They left without you](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=watch) · [Catch a delivery in Red Mesa](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=inbound) · [Freight just landed](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=wharf)

Choose the highlighted pilot in the first link. In the pilot log, look for Prism Instruments transport 32–1, carrying 79 units of Construction Machinery. Use **Show on chart** to find the Four Winds gate. Choose your own course. On the other side, open the log again for the destination. The second pilot has already made an independent crossing into Red Mesa. The third pilot can check what actually arrived and locate the station.

Scan a ship before departure to see its manifest. Repeat without a scan and check that the log reveals no cargo on the way. The latest scanned group on each route remains on file after six minutes of active traffic. A very late arrival can find a signed waybill after the station has closed the lot.

### Take another route

[Connect in Lens Reach](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=detour) · [Check a signed waybill](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=signed) · [Reach Red Mesa by hole](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=hole)

From Lens Reach, select **Show on chart** in Freight watch. Request docking clearance at the Four Winds gate. Watch your hull on the way. If the freighter beat you to Silver Landing, expand **Signed waybills** below the notebook controls. Check for 79 scanned and 79 received. Dock to check the dealer's remaining stock. The second start skips the flight. The third pilot reaches Red Mesa while the shipment is still in transit from the Aster gate. The freighter is 23.6 km from your exit in this save. Check for the delivery notice before docking at Verdant Reach.

The detour script starts with a purchased jump hole fix. It follows regular chart orders and uses the pilot’s own batteries and nanobots when damaged. It saves and reloads the first occurrence of each phase through the counter visit. Local traffic and hostile encounters can change the outcome.

Checked build ffe3aae7f254247c in desktop Chrome. The initial log hid the chart action on a 667 × 275 screen. The revised card comes first, places the control beside the manifest and recovers the carrier name from the ship record. **Show on chart** selected the Four Winds gate. On the same short screen, the station now shows the receiving button beside its explanation. The market shows the carrier, price, quantity and purchase button above the model. Buying one dropped the count from 79 to 78, reduced credits from 6,500 to 6,400 and put one unit in the hold. Those values remained at 844 × 390. Recheck touch targets and cutouts on physical devices.

On December 14, desktop Chrome at 667 × 275 opened **Signed waybills** in review 127b604f3538f94f. Silver Landing Station listed Prism Instruments transport 32–1 with 79 scanned and 79 received. The same log offered **Show on chart** for the live lot. The route simulations reached the market after 473.5 seconds via Lens Reach and 221.5 via the Red Mesa hole. These times start at the Aster departure.

### Leave and return

[Turn back at Aster](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=away) · [Catch the same ship](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=again) · [Check the Silver Landing queue](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=busy)

The first pilot saw Prism Instruments transport 32–1 in Red Mesa, then left. Open **Last seen** in Freight watch and chart the Red Mesa gate. Request clearance. In the second save you have just come back. The same hull is carrying 79 units of Construction Machinery. Follow it to Verdant Reach, then check that **Signed waybills** has one entry. In the third save, the ship docked in Four Winds before you got back. Fourteen ships share that run. Check the separate approach and departure clearances and verify the dealer has received the machinery only once.

The revisit check starts inside the receiving tunnel. It cancels the plotted arrival order, takes the gate to Aster and immediately requests its own crossing back. On the northern flight the pilot returned at 53 simulated seconds to find a signed count. In the south the pilot returned at 54 seconds and saw the signature at 148. Times run from the first tunnel. Both runs saved and reloaded during the initial arrival, while away, upon returning and after receipt.

In build 461, desktop Chrome in a 667 × 275 frame showed Prism Instruments transport 32–1 and its 79 units in **Last seen**. **Show on chart** selected the Red Mesa jump gate. All 49 temporary pilots loaded in the simulation checks. Repeat on a physical phone before assessing touch accuracy or load times.

### The return load

[At the receiving desk](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=desk) · [After buying one unit](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=purchase)

Try the trade first. At Silver Landing, select **Construction Machinery** under **Just off the freighter** on the concourse. Check the name of the carrier and inspect the lot. Opening the quote should leave all 79 units of Construction Machinery on the counter. Buy one for 100 credits and use Continue. Expect 78 left, one in the hold and 6,400 credits. The second pilot has already made that purchase at Verdant Reach. Launch and land again to check that the dealer released the remaining stock.

[Watch the relaunch](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=load) · [Return in formation](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=homebound) · [Ride into Aster](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=consignment)

For the other branch stay in space. Watch for the same transport after its 24 seconds at the berth. Scan again to see what the station put aboard. Select the lead and choose **Formation** as the convoy gathers clear of the doors. Follow it through the gate and down the Aster lane. A second entry in the log should appear when the new load reaches the freeport. Try breaking off before gate clearance. An escort still fighting far behind should not pull the pilot away from the gate.

To reproduce the simulation, use fresh output directories.

```sh
node scripts/play/aster-through.mjs north dist/review/independent-north independent
node scripts/play/aster-through.mjs south dist/review/independent-south independent
node scripts/play/aster-revisit.mjs dist/review/independent-north/in.json dist/review/revisit-north
node scripts/play/aster-revisit.mjs dist/review/independent-south/in.json dist/review/revisit-south
node scripts/play/aster-detour.mjs dist/review/independent-north/departed.json dist/review/detour-north
node scripts/play/aster-detour.mjs dist/review/independent-south/departed.json dist/review/detour-south
node scripts/play/aster-through.mjs north dist/review/through-north
node scripts/play/aster-through.mjs south dist/review/through-south
node scripts/play/aster-through.mjs north dist/review/paired-north double
node scripts/play/aster-through.mjs south dist/review/paired-south double
node scripts/play/aster-return.mjs dist/review/paired-north/unloaded.json dist/review/market-north market
node scripts/play/aster-return.mjs dist/review/paired-south/unloaded.json dist/review/market-south market
node scripts/play/aster-return.mjs dist/review/paired-north/unloaded.json dist/review/home-north formation
node scripts/play/aster-return.mjs dist/review/paired-south/unloaded.json dist/review/home-south formation
```

The script places the group 1.2 km from the Aster gate and runs the normal flight loop. The independent pilot waits for both ships to leave, requests separate clearance and selects a local route to the station in the arrival tunnel. The other runs choose Formation. It exports and reloads the first save in each phase. The northern test reached Silver Landing via the Four Winds trade lane in 118 simulated seconds. The southern test took 223.5 seconds to reach Verdant Reach under cruise power in Red Mesa. With two freighters, the second delivery registered at 135 and 249.5 simulated seconds respectively. Starting from those deliveries, the return took another 239.5 seconds from Silver Landing and 324 seconds from Verdant Reach. Traffic and engagements can change these timings. The flight timings are simulation checks. The port approaches still need visual review and physical touch checks.

## The return from Donryu

[Landscape repair bay on this Mac](http://127.0.0.1:8942/coils-439/landscape.html) · [Return flight](http://127.0.0.1:8942/coils-439/review-starts.html?start=restart) · [Repairs](http://127.0.0.1:8942/coils-439/review-starts.html?start=repair) · [Equipment locker](http://127.0.0.1:8942/coils-439/review-starts.html?start=locker)

Select the highlighted temporary pilot. The return starts just after a generator failure. Check the warning, open Cargo and examine both units. The equipped Lookout II has failed. Its Lookout I spare should read 100%. The ship has an active course to Crimson Gate.

To reproduce, run `node scripts/play/donryu-return.mjs dist/review/donryu-local` in the repo with a fresh output directory. The script stages a Free Flight pilot with a bought generator at 0.2% integrity inside the cloud. It flies 120 simulation steps per second, saves after the first pulse, reloads the pilot, follows the helm to the liner and skips the final berth animation. It writes four importable saves. Use `dock.json` to compare both service choices.

1. At 667 × 275 the first version opened on station menus and hid the hull. The revised bay shows the Waylark, orbit controls, marker, hull and projector readings and the generator charge of 516 credits. **Station menu** and **Back to repairs** should keep the same pilot.
2. The paid repair should leave 9,764 credits. Hull stays at 79%, the marker moves to the 95% thruster and the generator returns to service.
3. Load the docked pilot again. Scroll the list down to **Fit spare · free**. The wallet should still show 10,280 credits and the old generator should read **Locker · Offline**. The flight field is now rated at 90 points.

Checked both payment paths in desktop Chrome with a 667 × 275 game viewport. Repeat with touch on the physical phones. The flight test stages severe prior wear to make the fault reproducible. An ordinary new generator survives this crossing.

## A buyer in Heartwater

[Try the three landscape sizes on this Mac](http://127.0.0.1:8942/bids-435/landscape.html) · [Compare buyers](http://127.0.0.1:8942/bids-435/review-starts.html?start=market) · [Resume on the receiving side](http://127.0.0.1:8942/bids-435/review-starts.html?start=flight) · [Read the receipt](http://127.0.0.1:8942/bids-435/review-starts.html?start=paid)

Choose the highlighted pilot. The review uses temporary saves. In desktop Chrome at 667 × 275 the first layout left room for one complete bid. Moving the sort buttons alongside the price gave two complete bids with 44 px controls. Clicking Quiet Landing on the second row and switching to 844 × 390 kept the buyer. The desktop frame tests layout. For touch, run the scenario below against a fresh build and repeat on hardware.

```sh
ROOK_PHONE=1 TAP=1 node scripts/play-driver.mjs --scenario scripts/play/trade-bids.mjs --width 667 --height 375 --output dist/review/phone-market
```

The test stages a Free Flight pilot at Slate Landing with Hoshin and Heartwater surveyed. Buy six Optical Chips for 480 credits and use the pilot log once on each side. Expect 672 credits on delivery and 12,192 in the wallet. The separate receiving-side start has a saved docking order. Turn upright before the tunnel ends. Nothing should advance. Return to landscape and either cancel before release or let the ship take two lanes to the orbital ring. Reopen the log after the sale. The two legs and receipt passed in the 120 Hz simulation with the launch and final approach skipped. The full touch run is outstanding.

## Wick Sound on a phone

[Launch](http://127.0.0.1:8942/wick-7ba1/review-starts.html?start=launch) · [Begin at the light table](http://127.0.0.1:8942/wick-7ba1/review-starts.html?start=darkroom) · [Compare live captures on this Mac](http://127.0.0.1:8942/wick-7ba1/bay.html)

The pressure bay uses the lab apron and Wick observation gallery paintings for the overhead ribs, worn service panels, copper pipes and caged red lamps. The bay belongs to the same physical piece of station during docking, departure and breakup. The Dapple Mare is already outside. Keep the threshold centred on the launch heading. Check the darkroom sightline above the roof and the view aft when reversing into the bay. The model still needs visual review against the paintings.

On December 14, Ink78 repeated the field comparison from Ink72 through the alarm. Watch956–959 on 7ba1541a24dc64fb checked the Waylark on desktop WebGL, 844 × 390 and 667 × 375 phone WebGL and phone Canvas. At 275 px available height both controls stayed at least 44 px tall, the hull cleared the briefing and rotating upright held the launch clock until reverse landscape. All seven contacts remained after launch. The formation tests sweep all 38 playable hull models through the opening and check roof, sides and porthole clearance. Watch960 opened all three temporary starts and verified ordinary saves were untouched.

The first landscape start revealed the print over Senet’s subtitle. After the stylesheet correction, Watch962–964 touched the print, compared the stone, used the receiver and reached the deck. Watch962 took the ladder account at 667 × 375. Watch963 and 964 opened Kez’s half-ticket at 844 × 390 and 1440 × 900. Both phone runs turned upright and back with 275 px available. The picture and controls share a 900 × 506 frame, with text in a separate column. These checks used Chrome emulation. Physical phones remain open.

With the play driver copied into the build as below, set GLASS to a campaign-driver --wick-glass output directory.

```sh
AMBER_PILOT="$GLASS/checkpoints/bench.json" ROOK_PHONE=1 TAP=1 \
  node "$SITE/scripts/play-driver.mjs" --scenario scripts/play/wick-room.mjs --width 667 --height 375 --output "$OUT/glass"
AMBER_PILOT="$GLASS/checkpoints/apron.json" ROOK_PHONE=1 TAP=1 \
  node "$SITE/scripts/play-driver.mjs" --scenario scripts/play/wick-apron.mjs --width 844 --height 390 --output "$OUT/apron"
```

## Two bells

Watch935 → Ink70–76 carried the ticket and Voss’s paper question through the Rift, the tally handoff at Golden Anchor, evacuation of eight workers, the darkroom, the perimeter fight, Amber Crossing and the handover to Senet at Tobin’s shop. The earned home-safe export still had both witnesses in the log after fifty entries. An offline run loaded the earned export with the game’s Node harness, selected both chart courses from the pilot log and advanced updateFlight at 120 steps per second, using finishApproach for launch and docking. Ruth gave the home reply when Rook spoke to her at the counter. The DOM and renderer were stubbed. The browser return from this export is still outstanding.

[Play the notebook on this Mac](http://127.0.0.1:8942/bells-4719/review-starts.html?start=bells) · [Desktop](http://127.0.0.1:8942/bells-4719/desktop.png) · [Landscape phone](http://127.0.0.1:8942/bells-4719/phone.png) · [Canvas](http://127.0.0.1:8942/bells-4719/canvas.png)

The notebook example uses a staged auction ending. Watch937 started from an older Greyhaven save with the unfinished bicycle lead added. It took the known jump hole, used two lanes to reach the university, talked to Ruth, reloaded at the counter and played back the two interviews. Watch939 and 940 repeated the arrival with the first bell model. Watch941–943 on 471997aebc98cada checked the revised finish and framing, three buttons, left and paired strikes, and the recorded demonstration on desktop WebGL, phone WebGL and phone Canvas. Watch944 checked all four temporary starts. The phone runs use Chrome emulation.

Watch945 held the phone upright during Ruth’s explanation. The recording paused, then resumed in reverse landscape and triggered the single and double strikes. To repeat, use the play driver copied below, with `AMBER_PILOT="$SHOP/checkpoints/home-safe.json" ROOK_PHONE=1 TAP=1` and `--scenario scripts/play/two-bells-return.mjs --width 844 --height 390 --max-seconds 1250`. Begin with a pilot who asked Ruth about the missing bicycle and flew the excavation. To replay only the notebook set `BELLS_ONLY=1` and start from the resulting answer.json. Keep the output directories separate.

[Compare the two interviews on this Mac](http://127.0.0.1:8942/bells-e1c1/bells.html) · [Play from the concourse](http://127.0.0.1:8942/bells-e1c1/review-starts.html?start=counter) · [Check the tickets](http://127.0.0.1:8942/bells-e1c1/review-starts.html?start=claim)

Start from a chapter five pilot who told Kade to wait. Watch934 and 935 used dec13-ink66/checkpoints/university-bar.json on build e1c1e6ced8babbbf. In each run Arlo heard the alarm. The player checked a wrong ticket, corrected it, gave the ticket to Ruth, joined Kade, interviewed Voss and came back to Ruth before the excavation. All three tickets passed touch checks at their upper and lower edges. Watch936 opened the four review starts in separate temporary storage. Tests in night-class.test.mjs cover reloading at a witness, jobs and funds, early and late replies, and both outcomes after Wick. The later return still needs a continuous flight check.

```sh
mkdir -p "$SITE/scripts/previews"
cp scripts/play-driver.mjs "$SITE/scripts/"
cp scripts/previews/static-server.mjs "$SITE/scripts/previews/"
AMBER_PILOT="$REVIEW/checkpoints/university-bar.json" ROOK_PHONE=1 TAP=1 VOSS_PATH=pilot \
  node "$SITE/scripts/play-driver.mjs" --scenario scripts/play/two-bells.mjs --width 667 --height 375 --output "$OUT/pilot"
AMBER_PILOT="$REVIEW/checkpoints/university-bar.json" ROOK_PHONE=1 TAP=1 VOSS_PATH=paper \
  node "$SITE/scripts/play-driver.mjs" --scenario scripts/play/two-bells.mjs --width 844 --height 390 --output "$OUT/paper"
```

## The seventh paper

[Review on this Mac](http://127.0.0.1:8942/scholar-92be/class.html) · [Ask Ruth](http://127.0.0.1:8942/scholar-92be/review-starts.html?start=roll) · [Compare the offers](http://127.0.0.1:8942/scholar-92be/review-starts.html?start=choice) · [Radio](http://127.0.0.1:8942/scholar-92be/review-starts.html?start=air) · [Post](http://127.0.0.1:8942/scholar-92be/review-starts.html?start=bag)

Watch917 started with the Slate Crossing receipt from dec13-watch1546. Watch918 used the Lantern Crossing receipt from dec13-watch1547. Both flew home, followed all three leads, flew to Amber Crossing, made a wrong choice on the duty board, corrected it, flew back, spoke to Ruth and replayed the ending after reload. Watch918 also reloaded after stamping the first handover. They took 227 and 254 seconds respectively, using Chrome phone touch emulation, with 6,500 credits intact. The radio and mail flights used game413. They predate the tighter layout and persistent receipt.

To repeat, run these from the repository root with a fresh build, the earlier class exports and unused output directories. The driver reads the displayed duty roster to choose a time or a route. Omitting PAPER_STOPS flies every leg.

```sh
AMBER_PILOT=dist/review/class-before/receipt.json PAPER_ROUTE=air ROOK_PHONE=1 TAP=1 node scripts/play-driver.mjs --scenario scripts/play/seventh-paper.mjs --width 844 --height 390 --max-seconds 1250 --output dist/review/lesson-air
AMBER_PILOT=dist/review/class-after/receipt.json PAPER_ROUTE=bag ROOK_PHONE=1 TAP=1 node scripts/play-driver.mjs --scenario scripts/play/seventh-paper.mjs --width 667 --height 375 --max-seconds 1250 --output dist/review/lesson-bag
```

Watch919 and 920 exposed a stale notification after an immediate reload. Keep the posted time or handover order visible on the concourse. Watch928 checked the four temporary starts on game417, JS 92be4d33c85cf205. Watch929 and 930 revisited the saved stops at 667 × 375 and 844 × 390, checking touch targets, mistakes, delivery and reload. To check only the stops set AMBER_PILOT to the flight’s university.json and PAPER_STOPS to its output directory. Desktop Watch923 used the earlier game415. These are browser checks. Listen separately to the [new recordings](VOICE-PRODUCTION.md#the-seventh-paper).

## Cedar Crossing on a short phone

At the [pit office on this Mac](http://127.0.0.1:8942/carrier-461/review-landscape.html?start=office), open the highlighted pilot. Pick East 23:45 for Evi and West 00:15 for Sol. Check that the warning appears, the clerk refuses to file and neither row moves away. Switch Sol to East 23:55. Keep the selection through both size changes. File and check the instruction to take the brass back to Wynn.

Desktop Chrome in a 667 × 275 frame measured the old card at 395 pixels tall. After a wrong answer the clocks started at y 258 and the warning was off screen. Build 441 measured 191 pixels. Each clock was 93 × 44. After selecting a time the entire filing button, both rows and the warning fit together. The same match survived 667 × 375 and 844 × 390, where the clerk issued the brass. This test used a mouse.

The trial pay button lost its bottom edge at 667 × 275 in build 460. The compact form in 461 retains 44 pixel controls and trims the fieldset and status spacing. With the wrong pair selected, both rosters, warning, trial terms and full disabled button fit together. Correcting Sol’s clock enabled filing and the clerk issued the return instruction. Checked with a mouse in Chrome using game b0bd6a8b6ac6. The full journey from Tobin’s shop and physical touch checks remain open.

For touch, run the separate build’s play driver with `ROOK_PHONE=1 TAP=1 AMBER_PILOT=dist/review/dec14-ink76/checkpoints/home-safe.json`, `--width 667 --height 375 --scenario scripts/play/quay-pair.mjs --max-seconds 1000` and a fresh output directory. The scenario checks the hit areas before scrolling to another control. Repeat with browser bars visible and check the two faces of the brass after turning the phone.

## Landscape phone flight

With a thumb on the midpoint of the Helm slider, turn directly to the opposite landscape side. Lift the old thumb. The lever should stay at half power. Turn back and tap a different power setting. Separately hold the upper detent in cruise and check that a release from the old orientation cannot disengage cruise. `tests/cockpit-throttle.test.mjs` delivers the delayed events even when a browser would cancel the original contact automatically.

In `scripts/play/phone-turn.mjs`, hold a finger over the windshield and turn directly from one landscape side to the other at the same resolution. The grip should release without firing or opening a dialog. The same flip should cancel a live chart pan. Hide the tab, turn upright and return. The rotation prompt should precede the next flight frame. These additional cases have automated input coverage in `tests/phone-layout.test.mjs`. Repeat on both physical phone platforms.

[Turn prompt and flight on this Mac](http://127.0.0.1:8942/phone-deea/) · [Try the build](http://127.0.0.1:8942/flight-deea/)

Add `TURN_FULLSCREEN=1` to the phone-turn scenario below. Watch932 on deeab0d2a49ec63e tapped **Fullscreen landscape** in Chrome phone emulation. Fullscreen opened and the orientation request failed. The prompt stayed up with manual instructions and **Exit fullscreen**. The driver left fullscreen and supplied an actual landscape viewport. Launch, the upright hold, both landscape directions, the five control pages at all three sizes and the courier waybill passed. The mock browser test also covers denied fullscreen, missing support and a successful lock before resize. Check automatic rotation on physical hardware.

[Quiet Hollow clearance on this Mac](http://127.0.0.1:8942/berth-a53c/) · [Ferry first](http://127.0.0.1:8942/berth-a53c/small-queue-2.png) · [Tug next](http://127.0.0.1:8942/berth-a53c/wide-queue-1.png)

Run scripts/play/last-orders.mjs with `ORDER_PILOT=dist/review/dec14-watch892/south.json ROOK_PHONE=1 TAP=1 BERTH_CHECK=1` at 844 × 390 to fly from the second scan. Watch906 flew the full return in 125 seconds. A civilian departed as the Lintel came in. A separate simulation yielded briefly to Civilian flight Three. Neither reproduced Watch892’s 30-second stop at 216 m. The berth entry is 216.7 m from the station center. The windshield range measures the entrance, so the readings differ.

Replace `BERTH_CHECK=1` with `STAGE_QUEUE=1` to test the display on a disposable copy. This places the Lintel 34 m beside the entrance waypoint and queues two visitors using the regular traffic controller. Watch914 and 915 on a53c23ab3796294f used 667 × 375 and 844 × 390. The center radio was occupied. The amber line on the glass named the ferry with two ahead and the tug with one ahead. Rotation held the clock and berth ticket, then docking completed without another command. The amber line disappeared at clearance. Keep these staged runs separate from the free-flying replay.

[Compare the three landscape sizes on this Mac](http://127.0.0.1:8942/phone-a53c/) · [Short Helm](http://127.0.0.1:8942/phone-a53c/short-Helm.png) · [Short Nav](http://127.0.0.1:8942/phone-a53c/short-Nav.png)

Watch907 exposed a throttle that looked full size but lost its top and bottom edges when only 275 px of height remained. The open console now takes extra height for five rows and reserves the throttle’s whole touch area. Watch909 on 0f6ec3eaaf4890b7 and Watch916 on a53c23ab3796294f repeated the Sable Anchor phone-turn scenario below. It checked the five pages at 844 × 390, 667 × 375 and reverse landscape with 667 × 275 available on a 667 × 375 screen. It hit-tested each key at its center and 21 px either side vertically, moved the throttle and opened the waybill. At 390 × 280 on an upright 390 × 844 screen, the turn prompt still fit and the simulation stayed frozen. These were emulated viewport changes. The real keyboard, browser bars and home gesture still need hardware checks.

[Landscape cockpit on this Mac](http://127.0.0.1:8942/receiver-2394/phone.html) · [Try the cabin recorder](http://127.0.0.1:8942/receiver-2394/review-starts.html?start=receiver). The temporary pilot starts beside Red Ledger with the scan rewound. The flight model runs in real time, so watch the hull in the dust. These private links use the local development server.

With Controls closed, select an unscanned wreck. The center glass should mirror the primary action on the right screen. At 650 m or less tap the amber **Copy cabin track** key. With the projector out, check the backup bearing. With a live courier deadline, the center row prioritizes the action, Controls and the clock. **Controls → Ship → Target schematic** still opens the target view.

Watch891 and 892 flew the campaign Lintel from Watch882/pell.json, one in each direction. The original right-hand key was tappable but tiny. Watch894 restored Watch891/south.json and used the new center key at Gannet Survey. For the additional staged clearance check run `scripts/play/last-orders.mjs` with `CHECK_RECEIVER=1 ROOK_PHONE=1 TAP=1` and `ORDER_PILOT=dist/review/dec14-watch891/south.json` or Watch892/east.json. This check resets a scan on a disposable pilot and adds a projector fault and a courier deadline. It is separate from the flown mission. Watch895 exposed a five-pixel-wide action alongside the timer. Watch896 caught the narrow Controls key at 568 × 320. Watch900–902 checked the revised keys on 568 × 320, 667 × 375 and 844 × 390. Watch903 and 904 checked cockpit and map rotation. Watch905 checked all four temporary pilots.

[Compare the two widths](http://127.0.0.1:8942/console-f196/) · [Helm](http://127.0.0.1:8942/console-f196/wide-Helm.png) · [Nav](http://127.0.0.1:8942/console-f196/small-Nav.png). On f1964582bcbb01b8, Watch801 opened all five pages of Controls and moved the throttle by touch at 667 × 375 and 844 × 390. Previously the bottom row of Nav extended below the glass and the tabs moved as pages changed. The open panel now reserves space for four rows below the selector. With extra job or equipment controls the list still scrolls. The closed instruments keep their original dimensions.

Repeat the phone-turn scenario below with the Sable Anchor save. It checks the top, center and bottom of the projected touch area, a minimum size of 44 × 44 CSS pixels, and the tab strip position on each page. The result covers that pilot’s equipment and orders in Chrome emulation. On hardware also check scrolling with the browser toolbar expanded, the bottom home gesture and both cutout orientations.

[Phone review on this Mac](http://127.0.0.1:8942/phone-81ce/) · [Silent launch and relaunch](http://127.0.0.1:8942/phone-81ce/launch.mp4) · [Courier clock](http://127.0.0.1:8942/phone-81ce/courier.png). The current phone layout is landscape. Earlier portrait records are historical. The two desktop and narrow-screen studies remain the approved lighting references.

On 81ce313a9ddfee85, Watch784 opened the home screen upright in Chrome phone emulation, turned to 844 × 390 and launched from Sable Anchor. Turning upright held launch time. After release, a rotation with a finger down cleared the pending tap, keyboard input and steering. Position, velocity and both simulation clocks held until the 667 × 375 view appeared. A fresh touch on the 108 × 47 sailing clock opened the matching medical waybill. Watch785 recorded 1,077 frames over 37.23 seconds at 844 × 390. The ignition gap peaked at 33 ms. The launch trace covered 482 and 487 presented frames with the sight and bearings gated until the label pass.

Use a separate build and fresh output directories. Run the play driver with `ROOK_PHONE=1` and `AMBER_PILOT=dist/review/dec12-watch463/sable.json`. Use `--scenario scripts/play/phone-turn.mjs --width 390 --height 844` for rotation. Use `RELAUNCH=1` and `--scenario scripts/play/record-launch.mjs --width 844 --height 390` for the film. The gallery run at dist/review/dec14-phones783 includes all 16 mobile recipes from scripts/previews/scenes.mjs. Old URL slugs are preserved so existing links resolve. The first run exposed a side-screen clock in landscape. Moving it into the touch row on the center instrument cleared the clock check.

The 215 targeted tests passed, including two local media tests rerun with a loopback listener. Test physical iOS and Android phones in both landscape directions, with and without rotation lock. Check audio continuation, a held touch, motion centering, safe-area insets and the sight through a second launch.

## The pressure cases

[Inspect the two latches](http://127.0.0.1:8942/alder-efa2/#latches) · [See the upper rails in shade](http://127.0.0.1:8942/alder-efa2/#upper). Repeat the bridge procedure below with Watch836, Watch851 and Watch850 in that order. Both new takes use efa22fb1fb30e8e2. Watch852 checked the 13 comparisons, slider, Canvas switch and image bounds at 667 × 375. Watch844 started at Watch823/hold-6-true-3.json with RELOAD_BERTH=1 and RELAUNCH=1. Rook arrived and left again, retaining all three ships’ paint across the queue reload.

Before this pass the replacement traffic ship had a different notebook identity and paint. The old test returned 47,119 for Alder at the berth in place of the original 51,114. Check the mission identity as well as the paint for Alder, Iona and Kade. Flight tests use each actual saved finish. The example values belong to this specific crossing.

Watch843 showed a conduit from the generic texture crossing a latch and too much wear across the white lettering. Watch845 reduced the lettering wear. Watch846 suppressed the conduit. Watch848 exposed strong grain in Canvas. The final software pass uses one shared 256-square enamel tile with nine filtered levels. WebGL uses the hull finish and the case geometry to vary streaks and roughness around locks and seals. Canvas uses the same catch positions, chipped edges and wear tags with simpler shading. Final samples at 1600 × 1000 were 59.9 and 39.9 frames per second on this M2 Max. Check slow motion in flight on lower-end hardware before extending the material.

## The bridge after the depot

[Shaded side](http://127.0.0.1:8942/alder-f53a/#wheelhouse) · [Sunward](http://127.0.0.1:8942/alder-f53a/#sunward) · [Cabin detail](http://127.0.0.1:8942/alder-f53a/#glass) · [Roof](http://127.0.0.1:8942/alder-f53a/#bow) · [Door](http://127.0.0.1:8942/alder-f53a/#latches). These captures use Watch818/clear.json, the surviving carrier at 10.65 hull. The original fight and the resumed formation gave almost the same heading. Compare opposite sides of the bridge to see a real change in illumination. The earlier renderer ran its hull material through the panes. Check the metal stops at the frames, the little red tug remains on the hull and both roof mounts sit behind the service cover.

Run scripts/play/alder-hull.mjs with FREIGHT_HOME=1 and AMBER_PILOT set to that save at 1600 × 1000. Capture an earlier WebGL build, current WebGL, then current Canvas. Watch836 used bf5df1eb283411d9. Watch835 and Watch837 used f53a487cfebe8094. Run `node scripts/compare-alder.mjs BEFORE CURRENT CANVAS --home NEW_DIRECTORY`. The comparison checks build identities, pilot, paint, hull and the failed drive. Use ALDER_REVIEW set to the served directory and FREIGHT_HOME=1 with scripts/play/check-alder.mjs. The original four-flight comparison below still covers the explosion.

The final meshes use 13,150 and 9,376 triangles. WebGL shows a reflected sky and a shader approximation of instruments and rails at two depths. Canvas uses the recessed windows, grazing highlights and sill lamps. Neither has a crewed interior. Watch838–841 checked the gallery on desktop and in landscape. Watch842 repeated phone-turn in the game. The 95 focused tests passed. The case rows retain distinct wear regions, but the clean paint and even edges still need more variation against assets/art/contact-hauler.webp. That artwork depicts a related hauler. Keep Alder’s two banks, fittings, pressure outlets and family painting.

## Alder’s two drives

[The two drives](http://127.0.0.1:8942/alder-81ce/#drives) · [After the hit](http://127.0.0.1:8942/alder-81ce/#disabled) · [Port coolant](http://127.0.0.1:8942/alder-81ce/#quarters) · [Dorsal machinery](http://127.0.0.1:8942/alder-81ce/#deck). Repeat the procedure below with the updated driver. It takes an immediate stern picture, waits for the port drive to fail and lets the blast clear before returning to that exact camera. The old bulkhead covered both throats. The new shell stops forward of the engine. Each heated surface expands with power and goes out independently.

Watch787 is the previous build. Watch786, 789 and 788 used 81ce313a9ddfee85. The review check exercised all 16 views at 1440 × 900 and 844 × 390 in Watch791 and 792. The new WebGL hull uses 12,422 triangles and 95 wear regions. Canvas uses 9,088 and 79. The M2 Max stern-quarter sample was 60.3 fps in WebGL. Canvas improved from 21.5 to 24.2 fps at 1600 × 1000 but still warned. The optimized loop preserves sampled pixel colors and depth in the deck regression. Watch779’s CPU profile points first to the triangle routine and then to local traffic route planning. Keep the resolution and occlusion tests intact when profiling further.

The 345 focused flight, story, model and software rendering tests passed. The QA flyby uses an earned Watch605 fight-4--3.json with scripts/play/alder-flyby.mjs at 1440 × 900. It breaks formation, turns toward Alder and strafes to port using keyboard input when pressure drops. Watch772 showed the release in the windshield at 93 m. [Watch790](http://127.0.0.1:8942/alder-81ce/pass.png) confirmed it on 81ce313a9ddfee85 with the Waylark travelling at 65 m/s. No camera override is used for this pass.

### Canvas flight near Alder

At 1600 × 1000 in Chrome on the M2 Max, the close stern view improved from 24.7 fps (Watch793) to 26.4 after the direct route change (Watch794) and 33.3 with flat plate shading (Watch795). Watch796 repeated it without the profiler at 33.4 fps. The last two runs used 2db07befa83b8306. Each kept 9,088 triangles and 79 wear regions. The measurement covers one inspection angle. Use the Watch605 fight-4--3.json pilot with scripts/play/alder-hull.mjs, --canvas and ROOK_CPU_PROFILE=1. Omit the environment variable for the last check.

Pilots flying direct can skip another search while even the largest possible saving from moving the endpoints would fall short. Moving or reconnecting a lane invalidates the estimate. A 10,000-decision comparison against the full planner checks the chosen route and every subsequent entry. Large evenly lit metal triangles now compute 256 grain colors once per triangle. The deck regression compares overlapping triangles against the general rasterizer byte by byte, including a fresh color buffer and the depth test.

## Alder under pressure

[Bridge comparison](http://127.0.0.1:8942/alder-0830d/) · [Door detail](http://127.0.0.1:8942/alder-0830d/#latches) · [Venting](http://127.0.0.1:8942/alder-0830d/#stream) on the review Mac. Drag across the picture. Look for the little red tug the captain mentions. Compare Canvas switches the left side to the current fallback renderer. Use Full resolution for the original PNG on the right. The warning and three vent views are successive stills from a single live encounter.

1. Keep the earned Waylark save from Watch605, fight-4--3.json. Start in formation off Alder at mark four. Use a separate output for every run. Pass that file as AMBER_PILOT to the play driver with `--scenario scripts/play/alder-hull.mjs --width 1600 --height 1000`.
2. Capture the previous and current builds in WebGL. Run the current one again with `--canvas`, then once more in WebGL with `FREIGHT_VENT=1`. The first shot uses the cockpit. Exterior shots attach a camera to the moving ship. Damage, nearby traffic, lighting and the course of the battle are independent in each take. A destroyed ship can cut the sequence short.
3. Run `node scripts/compare-alder.mjs BEFORE CURRENT CANVAS VENT NEW_DIRECTORY` with the four output paths. The generator checks the pilot digest, build IDs, hull finish, viewport, renderers, errors and required frames. It refuses to reuse a directory. Serve the result locally. Set ALDER_REVIEW to that URL and run scripts/play/check-alder.mjs at 1440 × 900 and 390 × 844.

Watch763 used 729e79501af9ca2c. Watch764, 765 and 762 used 0830d2c25403a2c2. Alder went from 6,360 triangles and nine wear regions to 10,722 and 79. Canvas used 8,516 triangles and the same wear regions. The first fallback attempt painted through the latches. Sharing a depth buffer between the hull and fittings fixed the visible overlap. The final one-second samples were 60.4 fps and 31.7 fps respectively on the M2 Max. These samples cover the stern view only. Watch768 and 769 cleared the review controls and all eleven views.

Watch760 repeated the cockpit run from Watch729 at 1440 × 900 without the tracking camera. Alder was 63 m away in both distress frames. The new run crossed the hull threshold at 58.03 s, with the call at 59.78 s. An explosion lit the windshield. Follow the release in Watch762 to separate the fading plume from the blast. The depot recorder, retry, Iona selection, bridge and attacker checks passed. The isolated regression run passed 311 tests after refreshing the checkout's stale audio stub from tests/helpers/legacy-game.mjs.

## The east apron in three takes

[The cancelled Pages job](https://github.com/infinite8looper/rook-meridian/actions/runs/49261398208/job/151577797555) last reported frame 1,681 of 2,142. On the isolated release checkout in /private/tmp/rook-choir31-site, follow CONTRIBUTING.md and pages.yml. Use a new output root and leave the source fixed. The Mac uses Metal for these takes. The hosted runners use SwiftShader.

The [local film](http://127.0.0.1:8942/apron-7911/hearth-east-apron.mp4) passed the cast, trolley, door and twelve-call checks. FFprobe counted 2,142 H.264 frames at 1080 × 676 and 18 fps, with 119 seconds of picture and 119 seconds of AAC sound. The 18 preview tests passed on release and development.

The first experiment caught a bright bar through the windows in the second camera at frame index 714. The mismatch occupied 2.67% of colour channels at a threshold of 12. On the next frame the materials had loaded. The revised worker draws the preceding frame, awaits the visible art and allows the normal fade before the mesh observer starts. In /private/tmp/rook-takes67-2 the independently captured JPEGs at indices 714 and 1428 are byte identical across both joins. The rejected first experiment also failed the recipe check after the change. Keep those checks independent. A correct join does not approve the look of the characters. The head to neck transition, stiff shoulders, grip, contacts and room detail need review after Senet.

## The last minute at the depot

[First contact](http://127.0.0.1:8942/recorder-729e/review-starts.html?start=depot) · [Review the final minute](http://127.0.0.1:8942/recorder-729e/review-starts.html?start=tape). Watch717 used the earned Watch605/fight-4--3.json with the stock Waylark in a muted 1200 × 750 Chrome session. I sent discrete keyboard, mouse and console inputs over a terminal and inspected live screenshots. No pauses, no automatic aiming driver and no changes to the simulation. Several seconds passed between inputs. These flights measure what the pilot can observe and how the checkpoint behaves. Human difficulty is still an open question.

| Approach | Farthest sampled range from Alder | Alder at last full second | Iona | Rook hull minimum | Used |
| --- | ---: | ---: | ---: | ---: | --- |
| Call cover for Alder and stay near | 169 m | 2 / 460 at 66 s | 157 / 340 | 100 | 2 batteries |
| Chase the assigned contact after retry | 842 m | 14 / 460 at 79 s | 112 / 340 | 51 | 4 batteries, 1 nanobot, 1 missile |

Alder went below 30% at the 51 and 67 second samples. In both cases the scene reset as soon as he went down. The checkpoint contained the lead formation slot but rebuilding the convoy erased it. Watch717/turn11 shows the second attempt without the slot. These two approaches differed in several other respects. They do not establish that a chase or close cover is preferable.

Use scripts/play/depot-recorder.mjs and AMBER_PILOT pointing to that same first contact to record an uninterrupted loss in formation. Watch718 showed the final range disappearing, since the ship was already marked dead at impact. Watch721 retained the range and found five simultaneous close runs at 0:32. The ship was 63 m away when contact ended at 1:07. It is this pilot’s recorder.json that supplies the review. The review window keeps up to 61 one-second samples, including both endpoints. Kade and pilot losses, repeated attempts, the old save path and equipment restoration are covered by tests/game-copper-reach.test.mjs.

Set RESERVE to lead, wing or split. Set BRIDGE to lead or wing to operate a specific physical receiver switch after retry. Watch724–726 restored Watch721’s recorder, tried all three assignments, selected the opposite bridge and marked an actual attacker without releasing formation. Desktop used WebGL. The 390 × 844 and 667 × 375 tests used TAP=1 and ROOK_TOUCH=1 with Canvas on the Mac. Watch728 ran from first contact with IN_PLACE=1, bypassing the intervening load to test a direct retry.

Watch729 recorded build 729e79501af9ca2c with IN_PLACE=1 RESERVE=wing BRIDGE=lead. Chrome first observed the critical flag at 56.73 seconds and the radio line at 57.00. Chrome was muted, so this measures caption timing. In distress.png Alder’s key is red at 27% and Iona’s is amber at 50%. The flight ended in the 67th second. The direct retry put Rook back with Alder, assigned cover to Iona, then sent Kade back to Alder and marked his attacker. Watch730 opened all 13 review pilots from this build without affecting the pilot slots. Review runs are local. Physical device testing and player judgement remain open.

For a combat retry use scripts/play/sable-research.mjs with AMBER_PILOT pointing to Watch721/recorder.json and RETRY_DEPOT set to lead, wing or split. COVER=1 asks Alder for a mark and assigns him cover from the roster after a split start. HOLD_SLOT=1 waits until the inbound mark is within 800 m. BREAK_SLOT=1 uses F4 and avoids afterburner. HOLD_REPORT=1 waits for contact within 1.6 km before opening the roster and stays with the marked ship until it goes down. A pass requires clearing the depot, checking the recorder is gone, saving and resuming at mark five.

Watch731 chased the first mark almost two kilometres ahead. Watch732 and 733 tried to steer while still in formation and scored no kills. Watch734 broke away after holding the slot, lost Alder and scored two kills. Watch735 broke early and Watch736 stayed with a nearby fighter after dropping the first inbound. Both lost Alder. Watch737 used N again when the new target was not attacking a carrier. It lasted longer but still lost him.

Watch738 repeated that last tactic with a 60 ms input interval. Set RETRY_DEPOT=split COVER=1 BREAK_SLOT=1 HOLD_REPORT=1. The stock Waylark cleared all eight and received credit for six. It used all twelve missiles and four batteries. The pilot finished with 100 hull and 83 shield. Both carriers were still flying, with Alder at 74.57 / 460 and Iona at 125.96 / 340. Kade had 250. The recorder cleared and clear.json reloaded at mark five without raiders. The driver finished with no errors or warnings. Treat these as evidence about the automation. Keep player difficulty open.

## The missed ferry

[Fly the depot, visit the freight desk or resume formation](http://127.0.0.1:8942/depot-bf5d/review-starts.html) · [Compare the in-game captures](http://127.0.0.1:8942/depot-bf5d/crossing.html). Local review uses isolated pilots. Watch826 opened each start at 844 × 390 and checked that the ordinary slots stayed untouched.

Watch813 lost Alder at 82 seconds. Watch814 traced the held bank through a close pass. Go To stopped turning when it reached the ship and the bank fired ahead after the contact passed astern. Watch816 kept turning but lost Alder at 88 seconds with two kills. The held trigger now waits for a forward solution and can keep firing across the inner half of a ship’s silhouette, up to about 2.56°. The visible barrel still sets the shot direction. Fitting selections and point taps retain the narrow tolerance.

Watch818 used Watch721/recorder.json in 1200 × 750 WebGL on build 90a4c8c4ad339028. I issued keyboard and mouse commands interactively through the play driver, without pausing or running the tactical pilot. I sent cover to Alder, stayed in his slot for about twelve seconds, then used N or R, F2 and the Combat bank, with missiles, batteries, nanobots and lateral thrust. All eight raiders were down around 2:32. Rook received credit for five and had 2,723 credits. Alder had 10.65 of 460 hull left, Iona 315.68 of 340 and Rook 10.64 of 100. I used all twelve missiles, five batteries and five nanobots. Compare with the two losses at 67 and 80 seconds above. One win gives little evidence about first-time difficulty.

Watch819 continued clear.json through the berth and the next launch. Watch823 repeated on bf5df1eb283411d9 using scripts/play/sable-research.mjs with AMBER_PILOT set to Watch818/clear.json, RELOAD_BERTH=1 and RELAUNCH=1. Check the formation, three ships’ health, worn fittings, failed projector and depleted stores, the three ships ahead after reloading the queue, 5,723 credits at the desk and Kade’s acknowledgment of the filed scan. Watch825 used scripts/play/depot-track.mjs with Watch721/recorder.json, ROOK_PHONE=1 and TAP=1 at 667 × 375. It acquired, held and released the same mark. Physical devices and first-time pilots remain open.

The saved hit list assigns 73.35 points of damage on Alder to Rook even though the bridge stayed open. Watch822 on the small landscape phone and Watch824 on desktop took both routes through scripts/play/pale-standby.mjs from Watch819/receipt.json. Watch821 showed the answer scrolling out of view. The check now verifies the answer heading is visible after each signature. Watch827 used the same decisions, staged the later archive visit, chose the 27-case tally, reloaded and carried each copy into the log. The intervening chapters were skipped in that check.

## The closed slot

Use the development [depot save](http://127.0.0.1:8942/carbon-0786/review-starts.html?start=depot) on this Mac. The Waylark has 100 hull, 90 shield and 12 missiles. In Controls → Nav → Convoy roster, call cover for Alder and mark its attacker. In Watch690, individual control inputs with inspection stops during the first 34 seconds exposed two problems. R selected the distant assignment even as the receiver warned of a close ship. F4 would only drop formation after giving up the mark. This was a control check. A full uninterrupted manual run remains open.

For the retest, use scripts/play/sable-research.mjs with AMBER_PILOT pointing to the public pilot’s depot save (Watch605/fight-4--3.json), COVER=1 and COMPARE_TARGETS=1. Watch698–700 sampled positions when the commands took effect. In landscape phone, portrait and desktop layouts, R selected a contact 60, 57 and 72 m away respectively. At that instant the priority ship was 189, 186 and 342 m away. N then selected the live assignment. F4 or Nav → Break away held the mark. Watch698 reported 27.1 fps under concurrent load. After stopping the other checks, Watch708 exercised the landscape controls at 38.1 fps with 55 m versus 180 m. This measures Chrome on the recording Mac.

Use scripts/play/convoy-refusal.mjs and the same pilot at the last buoy (Watch622/travel-6--3.json). Watch684 closed Alder’s slot with a direct hit, reloaded and joined Iona. Watch685 and 686 repeated the roster change from closed.json at 390 × 844 and 667 × 375 with ROOK_TOUCH=1, TAP=1 and JOIN_ONLY=1. The first arrival lost Alder’s place as the port handed off the bridge to ordinary traffic. Watch687 repeated queued.json after fixing this. Watch688 used BOTH=1 from joined.json. Kade, Alder and Iona retained all three earlier tickets through an airborne save in both approaches. Watch705 repeated the single refusal from the buoy through landing on build 0786534eaa3f4877. Watch706 took Watch688/queued.json with BOTH=1 and repeated the independent approach and airborne reload to landing.

[Join Iona](http://127.0.0.1:8942/carbon-0786/review-starts.html?start=refused) · [Arrive independently](http://127.0.0.1:8942/carbon-0786/review-starts.html?start=solo) · [Damage slip](http://127.0.0.1:8942/carbon-0786/review-starts.html?start=carbon) · [Two letters](http://127.0.0.1:8942/carbon-0786/review-starts.html?start=letters)

Use scripts/play/passage-slip.mjs with AMBER_PILOT pointing to landed.json. Watch701 took the crew account then wrote to Alder (REPORT=crew). Watch702 signed the scan then filed a report (REPORT=office) for both carriers. Watch704 wrote to both. All three replies survived reloading. Watch703 used the unflagged Watch622/arrival.json with REPORT=none. No slip appeared. Watch707 opened all twelve development review starts in Chrome. The later green sheet inscriptions were checked in a simulated post-campaign pilot.

## Through the ring with the rear glass open

Use a sortie-open.json as AMBER_PILOT for [gate-wing](../scripts/play/gate-wing.mjs) on Canvas, 1440 × 900. Keep GATE_TIMING_ONLY, CHECK_PREPARED_SKY and CHECK_GATE_METAL set to 1. When diagnosing a long frame, set ROOK_CPU_PROFILE=1 on a separate flight and pass the output directory to `node scripts/play/gate-profile.mjs`. The second argument is an optional threshold in milliseconds. The columns compare consecutive animation timestamps and actual times in the callback. Inspect both the long frame and its neighbor. The samples show where the main thread spent time between callbacks. They cannot account for GPU execution.

On the local M2 Max, the early look aft exposed cold triangle planes and wire returns. Precomputing formation liveries in Watch671 still gave a 100 ms frame, so that experiment was removed. The lock, dome and four feeds are now prepared separately while outbound. The sky worker fetches and decodes the panorama and sends the joined dimensions to the page. The page filters only the small cloud stamp. Filtering the filament image inside the worker changed millions of bytes and was discarded. Watch672 ran [arrival-sky](../scripts/play/arrival-sky.mjs) on b851ab8e9455fba3. All 4,317,696 pixels and three projected camera views agreed exactly with the ordinary painter.

Watch673 flew with sampling off. Approach, crossing and arrival averaged 43.5, 47.5 and 38.4 fps. Their longest intervals were 83.4, 50.1 and 66.6 ms. The first look aft is still visible in the timing trace. All twelve escorts arrived and the smallest gap was 45.5 m. Repeat on slower hardware before drawing conclusions from one run.

## A borrowed suit

Start from the two canteen courses in Watch633 and Watch634. Use the [campaign driver](../scripts/play/campaign-driver.mjs), point `--from` to the previous checkpoint and give each leg its own output directory. Use `--checkpoint-every-step` and keep the clocks at normal speed.

| Pilot | December 14 output | Chapters 3–4 | Chapter 4 |
| --- | --- | --- | --- |
| Supper | return9 → 11 → 13 → 15 → 17 | `--until-pale-diversion`, then `--pale-relief wing --watch-copy yard` | `--pale-search`, then `--pale-patrol --skip-ferry-scan`, then `--hearth-ledger` |
| Token | return10 → 12 → 14 → 16 → 18 | `--until-pale-diversion`, then `--pale-relief ahead --watch-copy control` | `--pale-search`, then `--pale-patrol`, then `--hearth-ledger` |

The first escort kept every hull. The second lost the Undaunted. Hand off at relief, serviced, infirmary and patrol-paid. Both pilots located Jori, recovered the suit, earned 4,600 credits and still needed 2,400 toward the next rank. Both drew Morning Rounds on reload. Leaving the scanner alone sent the ferry back. Warning it in time got Agnes home. Both reached Kade’s offer through the lanes and the ordinary approach.

Set AMBER_PILOT to suit-tag.json for [olt-family](../scripts/play/olt-family.mjs). Try the name on the tape, check under the stitching and listen to Agnes phone home. Watch648 and 649 tested both rescues. At private-plan.json try the same script again. Watch665 and 667 heard the pie and the chair respectively. Listen for two groups of three drops. The six marks should remain readable with sound off. After tuning, reload and replay the same recording in the log. For touch use ROOK_TOUCH=1 and TAP=1.

With the same arrivals, [brass-hooks](../scripts/play/brass-hooks.mjs) exposed G.47 and returned the drawing to Rook in Watch664 and 666. Turn it over and check for green cord. Both passengers collected the shoes. Watch668 and 669 started from the resulting return.json and finished the receiver exchange. The signed and torn copies, reversed drawing, stamp and respective greetings survived together. Watch670 checked six local review entries on 13c83572160ae543. No page errors or changes to the ordinary slots. Phone dimensions here are desktop Chrome emulation.

## Strider’s carbon copy

Fly the return with `--kade-return duty --listen-clocks` or `--kade-return freedom --listen-clocks --challenge-patrol` and save each step. For the canteen, use [third-eyelet](../scripts/play/third-eyelet.mjs) with AMBER_PILOT set to canteen.json. Try the collected stub and both opened envelopes. Check a wrong mark, leaving the table, the right mark, the recorded reply, Continue and the answer to the commission. For touch set ROOK_TOUCH=1 and EYELET_TOUCH=1.

Pass the resulting course.json to [shoe-drawing](../scripts/play/shoe-drawing.mjs). Verify the folded carbon in the notebook, the message after the turn and its transcription after reload. Use TAP=1 with ROOK_TOUCH=1. HEARTH_FIXTURE=home or queue explicitly stages a desk visit to isolate the reply. Never count that as a flight. For a real arrival, use [brass-hooks](../scripts/play/brass-hooks.mjs) from an earned Chapter Four private-plan.json. The route reads the clerk’s reply, turns the paper and returns to the departure sheet. Use RAIL_TOUCH=1 on touch.

On d248c1441160209f Watch639 checked the original ticket after sharing its punched mesh. Watch640 covered the public conversation. Watch641 checked the returned sheet from a staged arrival. Watch643 and 644 used earlier flown arrivals with and without the public fare. The first showed green thread through the punched eyelet. The other had a blue umbrella. Check that the drawing conceals the colour until the claim, the cord misses the writing on the reverse, and the notebook holds only one copy. Watch633 and 634 checked the private lines on the preceding build. All phone sizes were emulated in desktop Chrome.

## The sixth fare

Use the public account from [willow-scales](../scripts/play/willow-scales.mjs). In [small-change-home](../scripts/play/small-change-home.mjs), take Kade’s offer off the schedule for now. Sell the oxygen at Hearth. Pass that flight’s sold.json to [sixth-fare](../scripts/play/sixth-fare.mjs) as AMBER_PILOT. The route runs through the bar, the cup and the artifact viewer, then returns through Continue. Use the exported home.json with small-change-home to fly back. Start [sable-research](../scripts/play/sable-research.mjs) with signed.json. The filename means Rook took the contract. Milo’s statement can still be unsigned.

- Watch595 and 599 travelled between Copper Reach and Hearth on a pilot who saved Milo and told Kade the count. The oxygen trade left 2,298 credits. No sealed roll or letter from the private route was added.
- Watch596 caught a half-black imprint. Check all four paper corners of each face as well as the mesh bounds, turn button and pencil text. Watch614 opened a pre-notebook home.json with EARLIER=1 at 667 × 375. Watch615 used 390 × 844. Both used Canvas, TAP=1 and ROOK_TOUCH=1. Watch616 used desktop WebGL. All three kept one ticket, the note and the same account after a reload.
- [Listen to both mixes](http://127.0.0.1:8942/fare-5afc/listen.html) on the recording Mac. Run [rell-mix](../scripts/play/rell-mix.mjs) in isolated Chrome with the same answer.json as rell-voice. It records the game mix, the two radio elements and the remaining game sound without opening a microphone. It compares 20 ms windows containing speech. Watch604 caught Milo’s clipped ending. Watch608 caught a 2.81 s gap after the replacement. After cueing past the patrol’s leading silence, Watch611 measured Milo and Shear One 7.5 and 5.8 dB above the background respectively. Watch612 and 613 measured 2.61 and 2.25 s from last word to next voice on two different Continue offsets. Keep the 1.8–2.8 s check and the separate simulation deadline.

## Research convoy

Run [sable-research](../scripts/play/sable-research.mjs) against a separate build with Node 22 and the Chrome play driver. Supply a signed.json from [small-change-home](../scripts/play/small-change-home.mjs) as AMBER_PILOT. Use a new output folder for each flight and keep the pilot exports private. See [the local starts and controls](CAMPAIGN-REBUILD.md#reading-the-freight-before-pale-reach).

~~~sh
build=$(mktemp -d)
node scripts/build.mjs --output "$build"
mkdir -p "$build/scripts/previews"
cp scripts/play-driver.mjs "$build/scripts/"
cp scripts/previews/static-server.mjs "$build/scripts/previews/"
AMBER_PILOT=dist/review/mail/signed.json RELOAD=1 COVER=1 RELAUNCH=1 \
  node "$build/scripts/play-driver.mjs" --scenario scripts/play/sable-research.mjs \
  --width 1440 --height 900 --max-seconds 650 --output dist/review/escort
~~~

Use BRIEF_ONLY=1 to check the route without launching. For the touch run use TAP=1 ROOK_TOUCH=1 with --canvas and a phone viewport. It stops at the depot after checking the roster. RELOAD=1 checks Continue after scanning. COVER=1 redirects the escorts to Alder. On desktop the pilot uses the live threat marker and ordinary controls. The fight can fail. Repeat from fight-4--3.json to compare tactics. For a separate landing test use hold-6-true-3.json with RELOAD_BERTH=1 to reload at the collar. Start with arrival.json and RELAUNCH=1 to check the conversation, save, launch and verify Kade’s reply before she gives the route.

Watch575 and 577 reached the depot with the boy’s letter. Watch577 reloaded with the cargo scan filed and Alder still leading. Watch582 used the cover switch in portrait. Watch583–585 checked the route at 667 × 375, 1440 × 900 and 390 × 844. Watch589 verified the final spacing at 667 × 375. Watch579 cleared the ambush with 33 hull remaining on Alder and hit the old 300 second driver limit while waiting to dock. Watch586 resumed at the last buoy, landed and countersigned the scan. Watch580 cleared the ambush after a retry with only 2 hull left. Its stray shot closed formation. Watch587 resumed from that flight’s next buoy, landed with both carriers and took the crew’s account. Watch588 lost Alder repeatedly and exceeded the fight budget. The two successful deliveries used intermediate saves across builds. Neither establishes a reliable first attempt with a starter ship.

Watch587 showed the station issuing a pilot ticket after the patrols returned. Watch591 caught an early reservation holding the ship 520 m from the station. On f385105074eecefd Watch593 started from the same saved hold and flew from 527 m to 169 m before reloading at the collar. The queue still had just Alder, Iona and Kade ahead. After landing Rook took the statement, saved and launched again. Kade acknowledged the recording before giving the route. Watch592 used the supper letter and verified her reply to the signed scan instead. These checks confirm which lines played and their order. They do not measure the balance of voices and music.

**Public fare follow-up.** Watch605 flew the public account to the depot. The automatic pilot lost Alder repeatedly. Watch617 called for cover on the old roster, lost Alder once and then got both transports through. Alder had 92 of 460 hull and refused formation after receiving player fire. The old save kept the damage and forgot the refusal. Watch622 used its travel-5--3.json with RELOAD_BERTH=1 and RELAUNCH=1. Both carriers docked. The berth queue resumed three places back and the freight desk took the read reply. The next flight played Kade’s filed acknowledgement. The pilot still had the stub, readStub, count disclosure and unsigned statement.

The current game keeps a bridge’s refusal in the save and the driver tries Iona if Alder refuses. The Copper Reach test covers an unfriendly lead ship across Continue. The browser run with the earlier file cannot test a flag the old game never wrote. Watch619 and 620 used COVER=1 on the saved ambush in portrait and landscape Canvas. Tapping the numbered Mark switch picked one of Alder’s attackers without changing formation. The landscape run warned at 27.7 fps under load. Watch629 repeated it at 49.4 fps in desktop Chrome with a 667 × 375 Canvas. Watch618 still lost Alder under automatic steering with the reserve deployed. Replay by hand before judging the balance. Pay particular attention to crossing shots, the length of a chase and the time between seeing the request and the relief wing arriving.

## Small change

**Flying to the arrivals bar.** Use [small-change-home](../scripts/play/small-change-home.mjs) with AMBER_PILOT pointing to the account.json export from willow-scales. Run the scenario with the play driver in the built game. Use VIA_HELM=1 for the Nav shortcut or VIA_LOG=1 for the log. The default uses the chart directory. On a touch viewport set TAP=1 and ROOK_TOUCH=1 with --canvas. Run again with the resulting home.json to fly back, review the offer and sign on. A copper.json from the actual landing also works for checking just the last conversation.

Watch546 found that the gate would allow a manual crossing but the chart offered no lane approach. Watch547 and 548 flew from Copper Reach by way of two lanes on each side of the gate, sold one unit of oxygen at Hearth and read the two different letters. Each pilot paid 7 cr, recovered 5 cr and had 2,298 cr and full hull on arrival. These flights took 202 and 205 seconds including the bar and market. The original Sunward encounter used a chapter two review pilot. These trips involved no relocation or changes to the story state outside the game. The two letter starts now use their sold.json exports.

Watch549 repeated the passage from the pilot log on a 390 × 844 touch viewport. Watch552 used the Nav shortcut at that size in 186 seconds. Watch550 and 551 flew the return from the two home.json exports on desktop WebGL and 667 × 375 touch Canvas. Both saw Kade offer the held place. The driver tried to sign before reviewing the offer. Watch555 and 556 resumed the docking saves, opened the review and signed. Watch554 checked 26 private starts on 5dfda5afe7d6fce1. Physical phone review and both convoy continuations remain open.

Use [willow-change](../scripts/play/willow-change.mjs) with AMBER_PILOT set to a counted.json from [willow-scales](../scripts/play/willow-scales.mjs). Set TAP=1 and ROOK_TOUCH=1 together on the phone runs. Try a wrong weight, move the brass across, reload at 150 g, correct the balance, miscount, then read the letter. The last step stages arrival at Hearth to check the mail independently of the flight.

Watch531–532 showed the rack mirrored relative to the switches. Watch533–535 caught the balance disappearing above the short landscape window. On 097ba57d038d5a61 Watch536–538 used Canvas at 667 × 375 and 375 × 667, then WebGL at 1440 × 900. The pans, total and three choices fit together. Watch539–540 used the paid.json saves with willow-scales for the actual flight to Copper Reach, including docking, Kade’s report and keeping the passenger count private. Watch541 verified all 24 [local starts](CAMPAIGN-REBUILD.md#small-change) and the ordinary slots.

## Saved radio audio

Run [rell-voice](../scripts/play/rell-voice.mjs) with AMBER_PILOT set to an answer.json from rell-receiver and FFmpeg on the path. Set RELL_MIDDLE=1 to advance to the middle of the recording, save and load again. The scenario captures only the two voice elements in a muted profile. Listen to plea.webm separately to judge the delivery.

Watch542 caught Chrome playing from the beginning under the play driver’s former whole-file server. The mission clock still counted down from the saved time. The driver now imports the same byte-range server as the preview recorder. Watch544 resumed at 1.58 s and Watch545 at 3.68 s. The measured gaps between the last audible syllable and the patrol were 2.19 and 2.48 s respectively. Playback events alone miss the silence recorded on the takes. The pilot’s deadline still belongs to the simulation.

## Flying alongside Milo

**Onward flights.** Watch515 and 516 used [willow-scales](../scripts/play/willow-scales.mjs) with `AMBER_PILOT` pointing to the closed.json exports from Watch511 and 512. Both used the pilot log to find the weigh house, followed the chart, docked and went to the bar. One found Milo. The other got his packet and could read the private permit number. Both inspected the cup, tried the wrong counts, deduced six and paid the fare. They returned to Copper Reach, where one shared the tally and withheld a signature, and the other kept the tally private and signed. The driver checked that the corresponding voice clips started. The two market.json saves are the source of the bar starts.

**Landscape controls.** Watch517 caught the civilian transcript behind the join switch. Watch518 and 519 separated them but part of the range still fell behind a row of switches. The original windshield check only knew about the painted plate in this orientation. After including the actual switch banks, Watch520 and 521 correctly rejected both clearances. Lowering the nose slightly gives the hull and range more space above the switches. Repeat with the same 48 × 28 clearance on both short landscape and upright screens. See [the live comparisons](CAMPAIGN-REBUILD.md#milos-clearance-and-the-weigh-house).

On ee1fe4cd0b59bea7 the hull cleared the switches on all 7,594 frames in Watch523–526. In Watch524 the radio still covered the start of Milo’s name. The forward projector now reserves space for the receiver when it floats outside the console. The driver transforms the drawn name’s four corners into screen pixels and checks them against the visible receiver separately from the hull test.

On 4afbc1e460a77e3e, Watch528 at 667 × 375 kept the copy. All 1,944 hull samples cleared the glass and none of 1,884 names intersected the receiver. Watch529 at 844 × 390 saved and reloaded before filing. All 1,934 samples cleared both tests. The clock went from 7.65 to 7.20 seconds. Both ran in Chrome with Canvas and emulated touch. Watch530 opened all 20 local review starts and verified the regular pilot slots.

Use [rell-receiver](../scripts/play/rell-receiver.mjs) from the compiled play driver. Its default stages a chapter two pilot at the surveyed gate exit. The pilot joins from the actual broadcast, copies the clearance in formation and attends the patrol call. For a specific pilot use `RELL_PILOT` with an export before joining. Set `RELL_RESUME=1` to reload mid-sentence or `RELL=keep` to test the private copy. The outcome must carry the same seal as the one copied in flight.

December 14 · Watch507 and 508 exposed a course reversal and a stale notice over the broadcast. In the simulator a join after 0.85 s brought the ship centers within 8.75 m. Aiming for a moving slot that rotates with Milo also sent the helm back across him during the turn. The revised position stays on one side of the outbound track and the pilot uses reverse thrust and the lateral jets.

On ac9b7d687e9454fb Watch511 flew WebGL 1440 × 900 with reload and Watch512 tapped through Canvas 390 × 844 with `ROOK_TOUCH=1 TAP=1` and the private choice. Between the seal and reply, a 48 × 28 pixel rectangle centered on the projected lighter cleared the windshield mask on all 1,971 and 1,946 sampled frames respectively. Minimum center separations observed after joining were 24.0 and 22.7 m. The game clock read 7.69 seconds at the save and 7.29 after reload. Both outcomes passed. This checks the recording offset in code and the clock on screen. Listen to the join in the spoken line separately.

For the rear seat run [aft-calls](../scripts/play/aft-calls.mjs) with `RELL=file` or `RELL=keep`. This stages the reply at close range. Watch499 showed the manual flight notice over the receiver. Watch500–506 exercised 390 × 844, 667 × 375, 375 × 667, 844 × 390, 1440 × 900, 1024 × 768 and 768 × 1024. The desktop rerun included the notice in the overlap test.

## First view of the reserve

Watch495 and 496 used an instrumented first glance from Ink61’s sortie-open.json in Chrome Canvas. The first frame spent 54.5 and 32.7 ms in mesh drawing and 4.9 and 4.4 ms in hull wire sections respectively. Total draw time went from 99.3 to 76.6 ms in those two samples. With [gate-wing](../scripts/play/gate-wing.mjs) alone and the three timing switches below, Watch498 averaged 43.8, 47.6 and 38.2 fps over approach, transit and the moon. Maximum frame intervals were 99.9, 50.0 and 83.4 ms. The slow frames still need attention.

Run [rear-samples](../scripts/play/rear-samples.mjs) separately with the same pilot, `--canvas` and 1440 × 900. This replays each affected tile with the rejection disabled at exactly the same pose. Watch513 checked all 198,644 pixels including alpha from 505 tiles on 14 ships over the first three rear frames. Skipping 191,972 faces that missed the four sample centers changed zero pixels. This test covers the small opaque tiles only. It leaves the renderer’s existing full paths for transparent, textured and near geometry intact.

## The flyleaf

[Compare the landscape proofs](http://127.0.0.1:8942/flyleaf-18b2/) · [Reopen the two replies](http://127.0.0.1:8942/flyleaf-18b2/#reopened). On 18b243753dc0985e the open proof sits opposite the text of the letter. The original 667 × 375 layout left the lower edge of the model and all of the controls outside the visible area. The first change brought the sheet into view, but turning it scrolled past the first lines of her question. Check both ends of the sheet and the hit areas of the two answers before sending one. The next view should keep the chosen cover next to Rook’s note.

Watch810 used the signed cap letter and a finger drag at 667 × 375. Watch811 used the open letter, the kitchen clock and the turn button at 844 × 390. Both reloaded the pilot after sending a choice and again after receiving the note. Log → Notebook → Artifacts → The flyleaf must show the chosen side and her final account. Watch812 repeated the cap letter with the mouse at 1440 × 900 on Canvas. These three checks stage the landings. The earlier full flights are below.

Run scripts/play/greyfin-book.mjs with ROOK_PHONE=1 TAP=1 and AMBER_PILOT set to dist/review/dec12-pale837/checkpoints/letter-cap.json with TURN_BY_HAND=1. For the clock use letter-open.json, LETTER=clock OPEN_WITH=ship and omit TURN_BY_HAND. The touch drag uses a single contact from press through release. A physical phone is still needed for the feel of the page turn, especially near the browser’s edge gesture.

[Turn the proof](http://127.0.0.1:8942/flyleaf-f37c/review-starts.html?start=proof) · [Try the clock](http://127.0.0.1:8942/flyleaf-f37c/review-starts.html?start=clock) · [Read her note](http://127.0.0.1:8942/flyleaf-f37c/review-starts.html?start=reading)

Run [greyfin-book](../scripts/play/greyfin-book.mjs) with `AMBER_PILOT` set to a chapter eleven save after writing at Hearth. For the other opening use the open letter and `LETTER=clock OPEN_WITH=ship`. Watch464 tapped through the latter in 390 × 844 Canvas with `ROOK_TOUCH=1 TAP=1`. Watch465 used `TURN_BY_HAND=1` at 1440 × 900 WebGL. These two checks stage the landings, turn the sheet, save the choice and reload. The note must have dark ink and be visible at the top and bottom.

For normal travel add `FLY_MAIL=1` and `--max-seconds 900`. Use a pilot with clearance at both stations. Watch463 used Pale837’s letter-cap.json, plotted Cedar Reach on the local chart, launched and used F3. The envelope arrived on the concourse after 91 seconds. The pilot chose her page first and reloaded. The run hit its default 300-second deadline en route to the next port. Watch474 resumed from choice.json at Cedar Reach with a longer limit. It crossed the remaining 146 km and opened the daughter's note at Lantern Reach after 317 seconds. The proof and reading starts use the two actual arrival saves. The clock start uses the shorter staged delivery. Watch493 verified all 16 starts in the private build and checked that the ordinary pilot slots were unchanged.

## Calls in the rear glass

Run [aft-calls](../scripts/play/aft-calls.mjs) in the compiled play driver. The default is a police demand. Set `PATROL=1` for the patrol receiver. The scenario stages the mission and starts the call, holds V, checks the panel against the other instruments, and answers by clicking or tapping. [The lettering check](../scripts/play/aft-ink.mjs) measures the projected glyphs against visible controls throughout the call.

December 14 · In Watch467–470 the labels passed while the panels themselves overlapped. The first phone correction left the same problem across the short dimension in Watch476–477. Watch473 and 480 passed on desktop WebGL at 1440 × 900. Watch481–488 passed in Canvas at 844 × 390, 667 × 375, 390 × 844 and 375 × 667 with `ROOK_TOUCH=1 TAP=1`. Both replies took effect at every size. These are Chrome tests on a Mac. A physical phone and the other receiver layouts still need a look.

For first-frame work run [rear-glass](../scripts/play/rear-glass.mjs) with `--canvas` at 1440 × 900 and `AMBER_PILOT` pointing to Ink61’s sortie-open.json. Watch454 on 6019f86d took 19.6 ms and 13.4 ms to build the two masks during the first glance. Watch455 showed 0 and 0.1 ms after moving those reads to separate idle callbacks. The overall frame was 124.0 and 91.6 ms respectively. Watch475 still took 133.7 ms with both masks ready. On f37cf7ec3b59a23d Watch489 skipped invisible close terrain tiles and took 97.3 ms. These are individual observations with other activity on the machine. A hitch remains.

Watch490 and Watch491 flew the same save through the gate using aft-ink. Canvas and WebGL retained ice contrast of 91.5 and 82.25 at a projected radius of 32.5 pixels. All 7,490 label placements cleared the panels. The instrumented runs overlapped with other flights. Canvas warned at 27.7 fps and WebGL reached 59.8. Time an independent flight without measuring text before comparing rates.

Watch494 repeated [gate-wing](../scripts/play/gate-wing.mjs) alone in Canvas with the three timing switches under Portrait ignition. The approach, transit and moon legs averaged 37.1, 41.5 and 38.4 fps. The slowest frames took 133.4, 50.1 and 100 ms. Check approach frames 10 and 23 and the first frame over the moon before doing more work on the renderer.

## Portrait ignition and the Choir gate

[Compare both launches](http://127.0.0.1:8942/latitude-8025/) · [Inspect the gate](http://127.0.0.1:8942/choir-03d1/housing.html) · [Fly the crossing](http://127.0.0.1:8942/choir-03d1/review-starts.html?start=crossing)

December 14 · Watch439 and Watch440 followed the [two-flight capture procedure](HOLOSPHERE.md#record-both-flights) at 390 × 844 in Chrome WebGL on the Mac. The same Kestrel left Sable, docked and launched again. Builds 953e096e3b5e8716 and 8025607f82c656d6 recorded 1,078 and 1,076 live frames with a longest ignition interval of 33 ms each. Watch441 played the films and checked nine phase pairs. The launch comparison isolates the portrait scan before the subsequent gate projection and wire changes. Check [the side marks](HOLOSPHERE-RESEARCH.md#the-scan-on-a-narrow-helm) during the label and wire sweeps. Physical phone review remains open.

For the gate use the compiled driver with AMBER_PILOT set to Ink61’s sortie-open.json. Run [choir-housing](../scripts/play/choir-housing.mjs) at 1440 × 900 with and without --canvas. These are fixed inspection cameras in the flight renderer. Compare the central opening on both faces, then check the outside edges of the close light well. Only green sky should show beyond the bronze. The initial depth pass produced a black casting. Correcting the grazing angle restored the texture. The second pass exposed blue cloud beyond both edges, which led to the perspective correction. The near plane clips the field while the cloud expands to fill the visible opening.

Watch434 and Watch435 are the earlier fixed views. Watch446 and Watch447 use 03d12f6eeb2b82a3. For the cockpit use [aft-ink](../scripts/play/aft-ink.mjs) from the same pilot. Watch445 WebGL and Watch448 Canvas counted zero labels on reserved controls in 590 and 365 frames. Watch449 decoded all 16 comparison frames. Watch450 checked all 13 isolated starts. Automated geometry checks sweep a fitted pilot along both normals and into each cheek. The playable flight crosses from Juniper to the moon.

Watch451 ran [gate-wing](../scripts/play/gate-wing.mjs) alone with --canvas and GATE_TIMING_ONLY, CHECK_PREPARED_SKY and CHECK_GATE_METAL all set to 1. The M2 Max averaged 36.8, 40.4 and 38.1 fps on approach, in transit and at the moon. Longest frame times were 150, 50 and 100 ms. Closest separation was 45.7 m between escorts and 57.8 m from the pilot. Check the approach hitch again on the next performance pass.

## The ice planet astern

[Compare the flights](http://127.0.0.1:8942/juniper-953e/astern.html) · [Fly the crossing](http://127.0.0.1:8942/juniper-953e/review-starts.html?start=crossing)

Press N, then F3 and hold V. In the rear view, find the ice planet just right of center. Read the names over the sill and around the clearance notice. After the crossing, follow the pilots past the edges of the radio and the speed display. The viewer switches between independent flights from the same pilot. Earlier uses 393441be4123a866. Current uses 953e096e3b5e8716. The phone views are the current game on desktop Chrome with touch emulation.

To repeat, use scripts/play/aft-ink.mjs with the compiled driver and the sortie-open pilot from the next section. The script checks the transformed font bounds against the visible controls, including the fading notice, on every aft frame. It checks five CSS pixels of clearance. A contact may be counted on many frames. The script also reads the central square of the ice planet directly from the scene buffer during approach, before the projector is composited. Contrast is the 90th minus 10th percentile of brightness on a 0–255 scale. This detects a flat disc. Inspect the texture, light direction and apparent size by eye.

| Watch | View | Aft frames | Labels within 5 px of controls | Ice contrast |
| --- | --- | ---: | ---: | ---: |
| 423 | Earlier WebGL, 1440 × 900 | 589 | 289 | 1.75 |
| 424 | Earlier Canvas, 1440 × 900 | 382 | 160 | 0 |
| 428 | WebGL, 1440 × 900 | 590 | 0 | 83 |
| 429 | Canvas, 1440 × 900 | 364 | 0 | 92.25 |
| 430 | Portrait, 390 × 844 | 586 | 0 | 84.25 |
| 431 | Landscape, 844 × 390 | 583 | 0 | 75 |

The earlier flights failed as expected. Those probes counted notices while the show class was present. The final probes also count the outgoing fade. The browser flights do not exercise an inbound police demand or the Rell receiver. Check these in their own missions. The sill and warning lamps share their computed geometry with the caption layout on the first frame. The VM test covers a banked warning, the arrival of a notice and the end of its fade.

Watch418 identified the green disc as the ice world at 46.7 km of camera depth. Its material had been extinguished by the entire flight distance while the panorama used a finite foreground layer. Juniper now uses one optical column for the sunlit world and the sky. Traffic contrast, sensor limits, targeting and the clear pockets use the existing local visibility model. Other systems retain their own fog. At the comparison point the sensor read about 15 km in both builds.

## Through the Choir gate with the reserve

[Try the crossing](http://127.0.0.1:8942/wing-3934/review-starts.html?start=crossing) · [Launch from Sable](http://127.0.0.1:8942/wing-3934/review-starts.html?start=launch) · [Compare projector starts](http://127.0.0.1:8942/light-2215/)

Press N, then F3. Hold V through the crossing and watch the rear rank. Release it as the moon comes into view. Look for jumps in the formation, a missing or duplicated fitting, any freeze in the hologram and whether the wing stays clear of the pilot. The light comparisons use the two builds documented under Two departures. The playable links use 393441be4123a866.

Use the compiled play driver, scripts/play/gate-wing.mjs and Ink61’s sortie-open.json as AMBER_PILOT. Run each flight by itself at 1440 × 900. Set GATE_TIMING_ONLY=1 to omit screenshots and CHECK_GATE_METAL=1 to check that the receiving wall’s material is ready in transit. For the software path add --canvas and CHECK_PREPARED_SKY=1. These observations are from Chrome 159 on the M2 Max. Averages cover the indicated leg only. A slow first frame can disappear into the average.

| Flight | Renderer and change | Transit fps | Moon fps | Longest moon frame |
| --- | --- | ---: | ---: | ---: |
| Watch393 | Canvas baseline | 36.6 | 38.1 | 233 ms |
| Watch395 | Unpack contact faces on demand | 36.5 | 38.3 | 233 ms |
| Watch400 and 403 | Reuse retired surfaces | 41.9 and 42.6 | 39.1 and 39.2 | 117 ms each |
| Watch405 | Also prepare wall material | 42.2 | 39.4 | 83 ms |
| Watch404 | WebGL before material preparation | 60.0 | 59.7 | 100 ms |
| Watch406 | WebGL with material preparation | 60.0 | 59.8 | 67 ms |

The slowest approach frame still measured 150 ms on Canvas and 100 ms on WebGL. Both final flights kept all 12 escorts, with at least 45 m between ships. These local measurements do not establish a frame budget on a phone.

For memory, run separately with ROOK_HEAP_PROFILE=1. This deliberately forces collection at the menu, after loading, in transit, after release and three seconds after reaching the moon. The heap entries in log.json include bytes before and after collection and sampled allocation stacks. Backing storage is separate. Watch394 retained 96 MiB of JS data at the last checkpoint. Watch396 retained 82 MiB after delaying the copies of individual collision triangles. Cache misses keep the same full precision bounds. In CPU profiles from separate flights, the longest continuous block of garbage collection samples fell from 175 ms in Watch348 to 12 ms in Watch401. The timings in the table exclude profiles.

For pixels use scripts/play/wing-surfaces.mjs with the same pilot and --canvas. It takes the live rear formation, renders the same members with fresh and recycled surfaces, then changes their orientation and materials to force multiple repaints. Watch410 compared 39,989 visible pixel samples across seven passes with zero differences. It counted 354 changes between raster and path painting on a reused surface. Watch408 had no such changes, which is why the last four passes now alternate translucent and opaque materials. Keep this test separate from the normal flight.

## Through Four Winds

[Try the map on this Mac](http://127.0.0.1:8942/winds-6aba/chart.html) · [Fly the freight lanes](http://127.0.0.1:8942/winds-6aba/review-starts.html?start=winds) · [Start in Veil-17](http://127.0.0.1:8942/winds-6aba/review-starts.html?start=bar)

The three lines meet near Silver Landing. On the local map select Hoshin near the bottom, then **Best path + jump**. The Lintel should couple to the inbound line, fly between platforms under its own power, take the second line out and request transit. On a phone try turning upright mid-drag, then turning the other way. The map should drop the unfinished drag. Pan again, center the map and tap the name. Check that a finger near the gate can select it even when the last relay looks almost coincident. Zoom in or use Contact directory to select individual relays.

Watch860 used the real completed campaign checkpoint at `dist/review/dec12-watch1155/cedar-survey.json`. The pilot bought Veil-17 and Hollow Lantern charts with 3,650 credits and flew from Aster through Four Winds, Hoshin, Heartwater, Veil-13 and Veil-17. The pilot docked at Quiet Hollow and reached Oren’s offer with 77,189 credits. The original 169.9 km Four Winds crossing took 323 seconds. Watch871 and 872 flew that leg from the same incoming save with three new lines in place. The map showed two lanes and 4.7 km off lane. Both runs took about 113 seconds from plotting to the far side of the Hoshin gate, including the transition. Watch882 repeated the last jump and station visit from Veil-17 on 667 × 375 with touch input.

For the full flight use `scripts/play/amber-route.mjs`, `AMBER_RETURN=pell`, `AMBER_PILOT` set to the campaign save above and `--max-seconds 1800`. Each crossing writes a fresh checkpoint. For the short phone check set `AMBER_PILOT=dist/review/dec14-watch860/Kepler-to-Shikoku-crossed.json`, `ROOK_PHONE=1 TAP=1 AMBER_MAP_ONLY=1 TURN_MAP=1`. To fly that leg remove the last two flags and use `AMBER_UNTIL='New Tokyo'`. For the final leg start from `Sigma-13-to-Sigma-17-crossed.json` and omit AMBER_UNTIL.

Watch872 exposed a clipped plot. Watch879 reproduced a 46 px horizontal and 17 px vertical drag that survived a phone turn. Watch886–889 checked the map at 568 × 320, 667 × 375 and 844 × 390, including naming, panning, resetting and tapping controls. Watch890 checked the four private starts against the final build. These are Chrome emulation checks. Real phone rotation, edge gestures and cutouts still need review.

## Last orders

[Landscape comparison](http://127.0.0.1:8942/pell-ad1c/player.html) · [Both recordings aboard](http://127.0.0.1:8942/pell-ad1c/review-starts.html?start=both) · [Pilot instructions](POSTGAME-PORTS.md#last-orders-at-quiet-hollow)

Use **Listen together** before changing the timing. Check that each glass sounds on its own side and the nearer white line reaches the first dot on its attack. The amber marks should coincide after moving the lower strip. Choose a performance time and try the player again from the notebook. The round pickups stay put, the discs spin and each row of lamps follows its own recording. After another landing Oren can tell you who heard the song. Clip the report and look in the log.

**Landscape phones.** In muted Chrome with `ROOK_PHONE=1 TAP=1`, try `ONE_GLASS=1` with `ORDER_PILOT=dist/review/dec14-watch383/south.json` or `dist/review/dec14-watch382/east.json`. Watch853 and 855 flew each pilot home, played the solo, reloaded and launched again. Watch863 and 864 checked the revised player with the resulting one-glass saves. The two solos keep their own strip colors. The pilots docked with 81 and 76 hull respectively and kept their cargo and credits.

Use `TURN_PLAYER=1` with Watch383/desk.json and no ONE_GLASS. Watch854 exposed the hidden top strip and Watch866 caught a scroll reset on turning back. On ad1c9cd4327ac603, Watch867 and 868 turned from landscape through upright to reverse landscape during playback at 568 × 320 and 844 × 390. Both clocks held. The script checks all four corners of each strip, label and control after resuming, tests the two wrong directions and requires 44 px touch targets. Watch869 verified all four private starts and unchanged regular slots. Watch870 repeated the Sable Anchor launch and flight rotation tests. Check the actual sound on devices separately.

Run scripts/play/last-orders.mjs via the compiled driver with a 600 second limit. By default it places a fresh Free Flight Waylark at Quiet Hollow on the current patrol chart. The pilot flies both legs with the actual ship, damage, Nanobots, Scan and docking controls. SOUTH_FIRST=1 reverses the route and chooses the late performance. ORDER_PILOT can point to an intermediate checkpoint. Set ROOK_TOUCH=1 and TAP=1 for touch input, or ENCORE=1 for the subsequent launch and return via the sector chart. The latter uses the keyboard to open the map.

| Flight | What happened |
| --- | --- |
| Watch382 | A starter Waylark on the older berth reached Gannet Survey after 136 s. It saved the scan at 38 hull. Without repairs the ship was lost on the next leg. |
| Watch383 | On the newer chart the ship flew south first, then east and home. Oren received the two recordings after 446 s. The pilot used four of five canisters and returned with 60 hull. The flight did not use a jump, time compression or a reposition after launch. |
| Watch384 | The first check at 390 × 844 targeted the offscreen side instrument. The screenshot showed Copy cabin track on the center console. The driver now tests the actual touch point before sending a finger. |
| Watch385–386 and Watch388–389 | Staged both tracks at the desk to check the 3D player and controls. On the 320 × 568 display the station header crowded out the upper track during playback. Watch389 shows both marks and the buttons in the same view. |
| Watch387 | Loaded Watch382’s saved Gannet recording at 390 × 844. Tapped Combat → Nanobots, copied Red Ledger on the center screen, docked at 54 hull and set the early performance. Replayed the player in the notebook. |
| Watch390 | Restored Watch383’s returned pilot. Set the late performance, played the spare player, launched and docked. Verified the subsequent voice playhead and clipped the night circular. |
| Watch391 | Checked all thirteen review starts on the development Mac and confirmed that regular slot storage was unchanged. |
| Watch392 | Reopened Watch387’s returned pilot with touch emulation and chose first light. Launched, returned via the map, checked the greenhouse story’s recording and clipped the notice for jam jars. |

The long flights started on intermediate builds. Watch389–392 used 538ea000637c7b10. The browser was muted throughout. Verify the performances and balance by ear and check touch on a physical handset.

## What Tess said

At [Silver Anchor](http://127.0.0.1:8942/heard-de7a/review-starts.html?start=notes), speak to Vera Pike and Tess Vey in that order. Open Pilot log → Address book → Bar notes. Tess should be first. Search for **cuffs**, press Listen and stop the recording. Use the local chart. Back returns to the same single result.

Run scripts/play/bar-notes.mjs via the compiled play driver. It stages the first landing of a Free Flight pilot with hull registry 3. The game seats the regulars and assigns offers. Watch378 checked 390 × 844. Watch379 and Watch380 checked the final quote and touch treatment at 320 × 568 and 1440 × 900 on de7a59909ae569bc. All three runs checked the recorded line’s playback clock and stop, the selected berth, saved filter and unchanged shift, credits, route, history, contract, log and standing. Chrome was muted. This does not check the sound by ear.

The save carries only the port, speaker ID and topic ID for each new rumor. On an older save, recovery requires a landing, a conversation with that person, a heard flag and the exact attributed text in the surviving log. Leave missing or ambiguous entries out. Do not reassign a shared tip to another member of the same crew.

## Touch at the Choir gate

[Lintel](http://127.0.0.1:8942/strafe-dee6/review-starts.html?start=echo) · [Broadback](http://127.0.0.1:8942/strafe-dee6/review-starts.html?start=broadback). Start a review pilot. Tap Controls → Nav → Objective → Go To. Close the controls. Let the ship fly through the first mark. When the second mark appears, tap the amber **Strafe** key, hold either arrow and stay at least 165 m away until the countdown ends. On desktop, press N and F2, then hold A or D on the second mark. Repeat in the freighter and stay put to see the difference.

The old 844 × 390 and 667 × 375 glass lost the countdown below the sill. Watch362–364 also put Strafe left at the right edge and Strafe right one row lower on the left. Watch365 caught a one-tick difference between the new meter and the glass. They now use the same simulation frame. The open console excludes contact captions from its touch area. The new top line clears the freighter lamp and leaves room below for the target.

Use the compiled driver with scripts/play/gate-echo.mjs and ROOK_TOUCH=1, plus AMBER_PILOT pointing at sortie-marked.json from Ink61 or Ink64. ECHO_CLOSED=1 makes the pilot find the switch during the countdown. ECHO_LEFT=1 holds the left side. ECHO_HOLD=1 leaves the ship in place. The browser checks the actual button bounds, dispatches touch events, compares the projected text and the helm while the pilot flies, and checks release. These are emulated touch runs on the Mac.

| Take | View | Action | Distance from mark | Outcome |
| --- | --- | --- | ---: | --- |
| Watch371 | Broadback, 667 × 375 | Open and hold right | 240 m | 428 shield left |
| Watch373 | Lintel, 320 × 568 Canvas | Open and hold left | 252 m | 479 shield left |
| Watch374 | Broadback, 390 × 844 | Stay put | 1.6 m | Shield gone and hull damaged |
| Watch375 | Lintel, 844 × 390 | Open and hold left | 261 m | 479 shield left |

Build 2eec560d71e3831c for 371–373. Build dee63fdbc89a2f38 for 374–375 adds an extra high slot below the freighter’s lamp. The 553 paired readings on the stationary flight and 258 after opening the helm on the moving flight agreed. Physical phone play, motion permission, tilt and the urgency of the warning still need pilot feedback.

## Two departures

[1600 × 900](http://127.0.0.1:8942/light-2215/) · [390 × 844](http://127.0.0.1:8942/light-mobile-2215/) · [Capture procedure](HOLOSPHERE.md#record-both-flights)

Watch353 and Watch359 are the desktop pair. Watch355 and Watch356 are the portrait pair. Each follows the same Kestrel from Sable Anchor, back through the collar and out again. All four are fresh Chrome WebGL captures on the Mac. Earlier build 46c4bb64ddd44347 precedes the moving light around the seat. Only that capture used PRE_CROWN=1. Current build 221527a593007b15 checks the moving lights at both sides and below the switches. Both launches in each viewport registered all four phases in order. The longest gaps in the current films were 67 ms on desktop and 50 ms in portrait. Discarded Watch354 had a 150 ms gap.

In the first portrait comparison, using the first bookmarked frame alone put the lights roughly 0.12 seconds apart. The comparison now uses the median difference between film and simulation time over six launch bookmarks, then adds the recorded first phase time. It starts each film at its own offset and corrects drift above 65 ms. Watch360 and Watch361 exercised the paired loop, pause, resume, return to single playback, three speeds, pulse loop, lamp contrast and all nine still pairs. Check the feeling of enclosure with the pilot and repeat on actual phone hardware.

## The receiving sky

[Take the helm](http://127.0.0.1:8942/sky-2215/review-starts.html?start=crossing) in development build 221527a593007b15. Press N and F3. Hold V from the approach until the last escort is through. Release V and watch the spires as Ward speaks. Check the cloud texture on both sides of the turn.

Canvas now prepares the seam and cloud texture in a worker. The camera, fog and exposure still update in the main renderer. The worker receives a cloud stamp scaled directly from the original image. Sending a full-size bitmap and shrinking it after transfer produced a measurable filtering difference. Watch343 compared the new path to the old one on every channel of a 2811 × 1536 panorama and three 960 × 540 camera views, including the seam and near the pole. Zero differences in Chrome on this Mac. Run scripts/play/arrival-sky.mjs with --canvas and the same AMBER_PILOT used below.

| Flight at 1440 × 900 | Moon fps | Longest moon frame | When |
| --- | ---: | ---: | --- |
| Watch332 · Canvas baseline, no shots | 36.9 | 300 ms | Frame 2 |
| Watch344 · Canvas, no shots | 37.1 | 200 ms | Frame 10 |
| Watch345 · Canvas, with shots | 36.5 | 217 ms | Frame 12 |
| Watch346 · WebGL, with shots | 59.7 | 100 ms | Frame 1 |

Use CHECK_PREPARED_SKY=1 on the Canvas runs of gate-wing.mjs to require the prepared pixels before release and their use on the far side. Add GATE_TIMING_ONLY=1 to skip screenshots. Twelve escorts made the crossing in each run. Chrome was also recording Frostline in a separate software renderer during Watches344–346. Treat these as observations. Watch348 with ROOK_CPU_PROFILE=1 shows garbage collection during a remaining 217 ms pause on frame 13. Further profiling should include the first battle at the wall.

For Frostline, scripts/previews/frostline.js checks that the field reaches all three instruments, compares the composed layer with the field alone at the same pixels, and checks the planet and gate in the contact list. The old check counted the windings themselves as contact returns. It rejected the current cockpit at 11.18% coverage. Run tests/frostline-projection.test.mjs for missing returns, missing windings, excess contact ink and whole-screen tint. The actual film still requires both the complete flight and matching recorded audio.

The fresh release capture on d8d449dc6177a307 measured 178,917 field pixels and 6,791 visible return pixels. Returns covered 0.52% of the frame. Mean opacity was 2.29% and 81.78% of the frame had alpha no higher than 6 out of 255. Hearth spanned 37.57 degrees. The tunnel started at frame 106 and the flight arrived at frame 467 of 572. The pilot in this recording flies the Waylark. Use the Kestrel comparisons above for the ignition.

## Over the wall

[Fly the crossing](http://127.0.0.1:8942/wall-230f/review-starts.html?start=crossing). Press N and F3. Hold V through the gate, then release V and follow the flight down toward the ochre moon. Watch the antennas against the sky, the surface under them and the brackets around the wells. Try a turn and a retreat. The plate must stay in place when the camera moves.

Use scripts/play/gate-wing.mjs with the compiled play driver and AMBER_PILOT pointing to Ink61’s sortie-open.json. Run isolated profiles at 1440 × 900 with and without --canvas. Each run measures the approach, transit and moon leg separately, including the screenshot requests. Record the longest frames as well as the mean rate. Set ROOK_CPU_PROFILE=1 on a separate run for the browser sampling profile. To compare a reused wall with a fresh render during the same frame, use scripts/play/wall-pass.mjs with --canvas and the outside-sphere.json checkpoint.

Only the distant wall can reuse its last full painting. The drawing stays at the current render resolution. Each new view is checked against that original camera, including the near limit from the highest spire. Rebuild if the maximum displacement error exceeds 0.45 px, if the camera could reveal a new edge, or if the lighting or lens changes. Ships, doors, messages and the cockpit continue updating independently. The near trench uses the original geometry. The fast descent test in sphere-trench.test.mjs starts above the bound and ends below the mast tip in one step.

December 14 · Chrome at 1440 × 900, Apple M2 Max. Watch309 used 3c922ba73412b960. Watch327–330 used 230f0276f3d1431c. All wing flights carried twelve escorts and retained the assignment of every seat.

| Take | Approach fps | Transit fps | Moon fps | Moon 95th percentile | Longest moon frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| 309 · Canvas before | 33.8 | 35.1 | 27.6 | 50 ms | 283 ms |
| 327 · Canvas | 33.5 | 34.5 | 37.5 | 33.4 ms | 267 ms |
| 329 · Canvas repeat | 32.9 | 36.5 | 36.9 | 33.4 ms | 333 ms |
| 328 · WebGL | 58.7 | 60.0 | 59.7 | 16.8 ms | 83 ms |
| 332 · Canvas without screenshots | 33.6 | 35.2 | 36.9 | 33.4 ms | 300 ms |

Set GATE_TIMING_ONLY=1 to skip screenshots. Watch332 still took 300 ms on the second animation frame after release. Keep this as an open performance issue.

Watch330 compared 1,061,059 visible surface pixels on one frame. The mean of the largest per-pixel channel differences was 0.71 on the 255 scale. Fewer than 0.01% exceeded 24. This measures the wall alone. Check for shimmer in motion separately.

Watch312 exposed a severe stall when the wall layer was forced onto the CPU. Keep that intermediate canvas write-only. Watch322 showed a long garbage collection after staging the full geometry and the finished sky together. WebGL can prepare the destination panorama during approach. Canvas only prepares the distant mesh and the material image early, then builds the sky on arrival. Check the first two frames after release even if the average looks healthy.

## Curvature on a phone

[Compare the two flights](http://127.0.0.1:8942/arc-3c92/) with the same Kestrel pilot at 390 × 844. Follow the procedure in [Light on the metal](#light-on-the-metal) with Watch282 as the earlier take. Record a new take from the current build for every new comparison. Check both the power cycle and the second launch.

December 14 · Watch303, build 3c922ba73412b960, recorded 1,070 frames over 37.15 seconds in WebGL. The longest measured gap during ignition was 33 ms. Watch304 checked both films, nine phase pairs and the overhead lamp. Watch305 repeated the launch, return and relaunch in portrait Canvas, Watch306 in desktop WebGL. Watch307 loaded all ten local review starts and checked isolation from ordinary player slots. See [what to look for](HOLOSPHERE-RESEARCH.md#around-the-side-windows).

## In the echo

[Lintel](http://127.0.0.1:8942/helm-3c92/review-starts.html?start=echo) · [Broadback](http://127.0.0.1:8942/helm-3c92/review-starts.html?start=broadback). Select the highlighted pilot, press N and F2, then let the first echo pass. When the next countdown starts, hold A or D until ECHO CLEAR. Stay clear until the time runs out. Try it again without moving. Watch both the shield reading and the space where the ship used to be.

December 14 · Run scripts/play/gate-echo.mjs through play-driver with AMBER_PILOT set to a sortie-marked.json checkpoint from the Chapter 13 home gate run. ECHO_HOLD=1 leaves the ship at the second mark. Build 5c9da6415c2b588d, Watch299–301 used Ink61 in WebGL, Ink64 at 390 × 844 in WebGL and Ink65 in Canvas. Both strafing runs cleared the second mark without hull loss. The stationary Broadback lost its shield. Check the amber countdown against the hot edge of the ring. The original portrait take lost contrast there.

Ink68 and Ink69 flew from the earlier sighting to Omicron Major in 81 and 77 seconds. Both recorded caught. Ink67 carried the damaged Lintel through in 58 seconds on build 3023ff3b42548799, before the caption adjustment. Its record reads clear. Check the corresponding Kade entry at Hearth. The two log variants were tested in simulation. Listen to the two new cues in the full mix and try escaping on a real phone.

## Light on the metal

[Desktop comparison](http://127.0.0.1:8942/brass-d8d4/) · [Portrait comparison](http://127.0.0.1:8942/brass-mobile-d8d4/). Earlier takes 245 and 246, new takes 281 and 282. The newer build is d8d449dc6177a307. Set AMBER_PILOT to dist/review/dec12-watch463/sable.json and RELAUNCH to 1. Run scripts/play-driver.mjs with scripts/play/record-launch.mjs at 1600 × 900 and 390 × 844 in separate fresh directories. Use scripts/compare-ignition.mjs with matching pilots and viewports. Run scripts/play/check-ignition.mjs against each local IGNITION_REVIEW URL with CHECK_LAMP=1.

December 14 · Both launch and relaunch passed, with 1,049 desktop and 1,066 portrait frames recorded. Longest ignition gaps were 50 and 67 ms respectively. Watch283 and Watch284 played the comparisons and checked nine phases each. These are desktop Chrome tests at two sizes.

Watch287–290 ran scripts/play/sable-reflection.mjs with that same pilot on WebGL and Canvas. The three moving samples each showed a peak gain above 100 alpha levels and zero pixels above the threshold outside the filtered metal stencil. The fourth sample measured zero at 2.72 s. Watch286 initially missed the portrait roof because the crest had already passed at 0.97 s. Sample it at 0.82 s and use the animation clock. See [research and review criteria](HOLOSPHERE-RESEARCH.md#light-on-the-metal).

## Cedar Spire and the Serpent wing

The [failed Pages run](https://github.com/infinite8looper/rook-meridian/actions/runs/49127293475) timed out twice each at cedar-folio-launch and serpent-night-wing. Both completed locally even before the change. The gallery now submits meshes only once the pilot reaches the selected line or flight position. The crew still crosses the museum, takes the service lift, flies out of the station and meets Serpent One through the real game actions in their respective shots. The browser still draws the selected shot twice, with the second draw after image decoding. The 90 second timeout and one clean retry remain.

December 14 · Chrome with SwiftShader, build cc8d90abfd8b307d. All seven Cedar audience and Serpent sortie stills completed. The night flight prepared in 11.5 seconds. FFmpeg measured structural similarity of 0.9993 for the Folio and 0.9998 for the wing between the original and revised local captures. Look for the Folio release control, all three landing struts and the dialogue. Check the Serpent One brackets, 27 m range and the knock on the pipe. These comparisons cover the local stills. Confirm the next Pages run separately.

## Through the ring

[Fly the crossing](http://127.0.0.1:8942/wing-cc8d/review-starts.html?start=crossing) · [Start before the ambush](http://127.0.0.1:8942/wing-cc8d/review-starts.html?start=approach)

Start on the unmodified Ink61 departure. Press N, then F3. Hold V to watch the wing take its places. Check both bomber tags and look for the three channels in the gate. After the jump, follow the same ships as they accelerate away. Releasing V returns the view to the wall. There should be no long texture streaks across the distant plating.

December 14 · The two difficulty checks used modified copies of campaign pilots. Ink64 started at Night Ferry after selling the repair stock and buying a Broadback Pathfinder through the dealer. Ink65 resumed the Lintel at Ink60’s sighting with 43% hull and no nanobots. Run --home-gate with each. The driver reports the patrol count, distance from Ward to the nearest reserve, and Kade’s last aimed target once per second of the engagement. The target can persist after firing stops.

The chapter ledger recorded 51 and 19 seconds of combat. Both kept two bombers. Ward returned to 95 m of the reserve. Kade aimed at the marked ship only on the damaged run. Both pilots crossed and neither lost more hull. These checks establish the escort behavior. They leave the risk to a human pilot an open balance question.

Use [gate-wing.mjs](../scripts/play/gate-wing.mjs) with AMBER_PILOT pointing to sortie-open.json. The first fixed seats brought Lantern’s pilots within 14 m of one another. Switching seats while the ships were still in combat formation cleared the near side. Direct paths to the moon then brought Amber’s pilots within 7 m in simulation. The final approach keeps the same lanes open to the moon.

In build f9ac08b634352138, Watch268 and Watch269 flew Ink65 and Ink64 in WebGL. Watch270 flew unmodified Ink61 in Canvas. All 12 survivors kept their lanes in each flight. Across those runs the smallest observed separation exceeded 45 m before the jump and was about 64 m after it. Rook stayed at least 57 m from the wing. WebGL averaged 60.7 and 59.8 frames per second. Canvas reported a low frame rate of 25.8. The missing seat and mid-formation reload are covered separately in sphere-escort-fittings.test.mjs.

### Flight and rendering checks

The first WebGL pass in Watch271 made the lenses look like a pair of eyes. Watch273 tested narrow channels. The later pass breaks the luminous lengths into smaller sections. The shape follows the ridges of material-choir.webp. The glass stays open inside the lip. The notebook, flight model and contact checks use the same detailed frame. The distant and Canvas draws use a smaller shell.

On Canvas the CPU profile in Watch274 pointed to painting meshes. Timing by mesh in Watch275 showed 5.96 seconds in the 27,836-triangle sphere wall. Watch276 removed the distant radial streaks by repeating the wall texture at its physical scale instead of folding the coordinates at triangle corners. The new mechanism selects a filtered tile from the projected area. The close camera still gets the full pressure wells. Compare the moon views at the same zoom, especially the upper left horizon.

Final build cc8d90abfd8b307d. Watch277 flew Ink61 on Canvas at 27.9 fps with the low frame rate warning. Watch278 and Watch279 flew Ink65 and Ink64 in WebGL at 59.9 and 60.8 fps. All three logs agree on the individual seat assignments before and after the jump. The closest observed pair was just over 45 m apart. Watch280 loaded the eight temporary starts including the crossing and checked that the ordinary slots were unchanged.

## Boiler Court

December 14 · [The library stamp](http://127.0.0.1:8942/glider-2094/review-starts.html?start=book) · [Class Two](http://127.0.0.1:8942/glider-2094/review-starts.html?start=roll) · [Gate approach](http://127.0.0.1:8942/glider-2094/review-starts.html?start=approach)

1. Use the Night Ferry pilots from [The school line](#the-school-line). Ink53 took Kade's help and used the handset. Watch227 worked the key and used the speaker. Continue with the Chapter 13 driver, saving at each step. Ink54–56 and Ink57–59 each flew the gate, the outer wall and the city in fa55426c9b42e06e. Each arrived at the Hearth bulletin with the original connection. At that point the pilots had 643 and 558 hull respectively.
2. Repeat the approach with the handset pilot. The earlier two flights cleared the gate in 10 and 11 seconds of fighting. Check the orders stored at the sighting, the ambush and the open gate. Ink60 cleared the approach queue by the ambush but all the pairs rushed the marked objective. Ink61 resumed at that sighting on 2094429bc310e9b5. The driver counted 37 seconds in combat, with about 40 seconds between the ambush and the open gate. The pilot passed through to the wall. These are single runs with one loadout. A slow and damaged crossing still needs a flight.
3. On 2094429bc310e9b5, use --after-watch keep with Ink56's hearth-return.json and --after-watch later with Ink59's. Read **Hearth · After the watch**. Check for page nine on the handset route and the register on the speaker route.
4. Give each completed pilot to AMBER_PILOT for [boiler-court.mjs](../scripts/play/boiler-court.mjs). Inspect the patch, drop the wrong tip, save and reload. Correct the weight and return to the concourse. Pick the roof or sheds. Reopen the save and clip the matching local report. Reload the clipping and inspect the model from Artifacts. The weight should stay put.

Ink62 and Ink63 finished both conversations. Watch258 used Ink62 at 1440 × 900. Watch259 used Ink63 in a 390 × 844 touch viewport. Watch260 repeated Ink63 in Canvas at 1280 × 720. Watch261 repeated Ink62 with taps at 320 × 568. The three balance keys fit on one line after scrolling to the controls on the smallest screen. All four finished without page errors or warnings. Watch262 opened all eight local pilots and verified that the ordinary slots were unchanged. These were browser checks on a Mac.

## Below the switches

December 14 · [Desktop film](http://127.0.0.1:8942/seat-fa55/) · [Portrait film](http://127.0.0.1:8942/seat-mobile-fa55/) · [Fly from the berth](http://127.0.0.1:8942/winding-fa55/review-starts.html?start=launch)

Use the [same pilot procedure](HOLOSPHERE.md#record-both-flights). For an older build without the lower pass, use PRE_CROWN=1 for the earlier recording only. Compare Watch210 and Watch211 to the new films. Watch241 and Watch242 tested the first closed path. At 390 × 844 the final 15 × 15 samples had only 27 and 26 bright pixels. The revised tips keep a luminous core after the last scale mark. Sample at both sides when the index passes 32, 0 and −62. Compare the last two tips with the discharged section at −26. Require at least 32 additional bright pixels in each patch. The four traces from Watch243 and Watch244 passed. Replaying them with the last measurement removed or the bright samples replaced by the reference counts failed as expected.

While checking at half speed, watch for jumps near the light joining at the bottom. A separate request for a still interrupted the first recording. On the new recordings each launch still and its film time come from the same compositor stream. The side-by-side comparison still checks pilot, viewport, renderer and build before copying either film. The replay loop uses the recorded major grid and lettering times. Keep both local pilots and films private.

Build fa55426c9b42e06e. Watch245 logged 1,075 frames at 1600 × 900 with a maximum 50 ms gap during ignition. Watch246 logged 1,076 at 390 × 844 with a maximum 33 ms gap. Both flew out, docked and restarted. Watch247 and Watch248 checked both films, all nine still pairs, the new loop and playback speeds. Watch249 checked all eight temporary pilot links without changing the ordinary save slots.

## The school line

December 14 · [The night clerk](http://127.0.0.1:8942/school-28ef/review-starts.html?start=desk) · [The saved ticket](http://127.0.0.1:8942/school-28ef/review-starts.html?start=ticket) · [One knock sent](http://127.0.0.1:8942/school-28ef/review-starts.html?start=switch) · [Pilot log](http://127.0.0.1:8942/school-28ef/review-starts.html?start=gate) · [Eight recordings](http://127.0.0.1:8942/school-28ef/docs/voice-review.html?scene=school-line)

1. Ink47 flew Ink45’s lift-ready pilot to the carrier with the telephone desk ticket and Kade’s copy. Ink48–51 continued Ink42’s print and pencil tracing via --ridge-stores sign, --ridge-defense, --last-lighter and --lighter-escort. Use each earned four-flights.json with [school-line.mjs](../scripts/play/school-line.mjs) in AMBER_PILOT. The two original flights used build 03e2’s predecessor 0b930bcbd7ba6648.
2. Try the intercom key and the dialogue controls. Save and reload after a single strike. Listen for three higher taps and check the lamps. Try ASSIST=1 after one knock. Select the handset or use CLASS=1 for the loudspeaker. Reload the result. Continue to the board and open the log after briefing. The log should have Ward’s introduction and Kade’s report for the actual choice. Check playback and stop.
3. Watch225 exposed a portrait camera looking at Rook as Ward spoke. The mess now recognises the same full names that the voice tracks use. Watch227–229 repeated the desk line at 390 × 844, 844 × 390 and 1440 × 900. Watch230 and Watch231 took the other ticket on desktop and portrait. The tests use TAP=1 on the narrow viewports. Watch232 verified all eight starts in build 03e26ead27f0060b with the ordinary save slots unchanged. Watch233 caught a clipped Continue button on the 320 × 568 display. In 28ef68625207f643, Watch236 and Watch237 took opposite routes at that size, Watch238 used 390 × 844, and Watch239 used canvas at 1280 × 720. Watch240 repeated the eight starts with unchanged save slots. Physical phone review and listening by ear are open.

### Across the glass

[Join the relief pair](http://127.0.0.1:8942/school-28ef/review-starts.html?start=lift). The previous escort slowed down repeatedly at the near edge of each fragment. From dec14-ink47/checkpoints/lift-relief.json run --chapters 13 --lighter-escort. The pilot should keep station and still wait for the lighter to land first. Ink47 took 230 seconds from relief to the stern. Ink52 resumed the same pilot and took 165 seconds from the restored relief checkpoint to the stern, then landed. Both flights kept the radio exchange through the carrier call. The 940 m lookahead checks the same streamed stones the pilot sees. It leaves the immediate scenery, traffic, charging and wait-for-escort checks in force.

## Around the seat

December 14 · [Desktop](http://127.0.0.1:8942/rim-light-0b93/) · [Portrait](http://127.0.0.1:8942/rim-mobile-0b93/) · [Play](http://127.0.0.1:8942/rim-0b93/review-starts.html?start=launch)

Build 0b930bcbd7ba6648. Watch202 and Watch203 showed a faint streak over bright metal. Watch210 and Watch211 record the revised departure, docking and restart. Use the Kestrel save in dec12-watch463/sable.json with RELAUNCH=1 and record-launch.mjs as below. Compare against Watch160 and Watch161 using compare-ignition.mjs. Use PRE_CROWN=1 only if recapturing the older game without the moving crest. Watch217 and Watch218 checked the half-speed loop, all playback rates, both films and nine still pairs. Watch216 checked all seven temporary starts.

The crest falls between the major and minor grid stills. In sable-launch.mjs, sample two 15 × 15 patches around each projected tip at about 1.37 and 1.70 seconds. Compare each to the same graduation two divisions ahead. Require 32 extra bright pixels at each tip. Watch214 measured at least 98 extra pixels at 1600 × 900. Watch215 measured at least 66 at 390 × 844. Watch212 and Watch213 failed as expected with only the call to lightProjectorRails disabled in a private build. The unlit ticks alone gave up to 17 extra pixels. Check on real hardware and review the illusion by eye.

### Looking across the Lintel

[Compare the three films](http://127.0.0.1:8942/cradle-0b93/) · [Play](http://127.0.0.1:8942/rim-0b93/review-starts.html?start=light)

Set LOCK_VIEW to chase, chase-rear, rear or cockpit in the crossing procedure below. Watch197 and Watch206 use Ink37 in chase view, on the previous and revised builds. Watch207 looks back from ahead of Ink30. Use those three directories in order with review-lock.mjs. Watch219 and Watch220 verified playback. The old shutter passed between the chase camera and the ship. The lamps now hold steady across the transfer. Watch198–201 covered both external directions, the rear cockpit and a Canvas chase before the wide apron correction. Watch208 covered the wider seal at 2400 × 640. Watch209 entered through the upper seal. Inspect the cell, both wing tips and engine lights before and after the transfer.

### Carrying the ticket to Juniper

Ink41 used Watch191/handover with --folio-bench tape. Ink42 restarted from Ink32/checkpoints/valley-pad with --folio-bench print --trace-glider. Both reached folio-awake with Senet. Watch169/handover had already given Kade the page. Ink40 discovered this at the end of the laboratory. Ink46 verified the driver now rejects the incompatible request before opening the pilot. On the tape route Ink43 signed at stores, Ink44 defended the ridge and Ink45 reached lift-ready with the register checked. These campaign flights used the preceding builds.

## Under the keel

December 14 · [Compare the three flights](http://127.0.0.1:8942/keel-40ec/) · [Damaged projector](http://127.0.0.1:8942/bell-40ec/review-starts.html?start=dark) · [Working projector](http://127.0.0.1:8942/bell-40ec/review-starts.html?start=light) · [Give Ward the cup](http://127.0.0.1:8942/bell-40ec/review-starts.html?start=ward) · [Hear from the desk](http://127.0.0.1:8942/bell-40ec/review-starts.html?start=phones).

Both answers now have complete browser flights on separate copies of the same all-clear family ticket. Ink26–32 started after Rook pocketed the ticket. Ink33–39 picked up at the choice and sent it to the telephone desk. Each pilot deferred the job for a refit and signed on returning. The two refitted Lintels completed the three shell objectives without a loss in 261 and 263 seconds. The earlier unrefitted Lintel lost eight ships on those objectives and ran out of time. These runs establish a viable path for that pilot. A first-time player's understanding of the time pressure and the dealer is still an open question.

Ink30 reached the cell with a broken projector. Ink37 retained the projector. Both took the cell out, made the folding passage, met all five formations and landed at Juniper. The pilots had 78% and 95% hull and each had 55,334 cr. Watch169 and Watch191 checked the two answers from the earned valley-pad saves, reloaded each punched ticket, handed the cell to Senet and played both recordings. Keep the older staged examples as isolated checks only.

### Repeating the crossing

1. Run [chamber-lock.mjs](../scripts/play/chamber-lock.mjs) with `AMBER_PILOT` set to the earned cell-coreExit.json and `LOCK_SHOTS=1`. Use `UPPER_LOCK=1` with cell-lip.json for entry. Watch178 lost the ship in combat before reaching the vent. Watch183 and Watch184 used the pilot's repair supplies and cleared it on both pilots. Watch188 checked the exit on portrait Canvas. The geometry test casts rays through all six moving leaves at four times across both transfers and three lens shapes.
2. For the films, run [record-launch.mjs](../scripts/play/record-launch.mjs) with `TRACK_LOCK=1` at 1440 × 900 without taking intermediate screenshots. Watch175 used Ink30 on build 62e4361220465467. Watch189 and Watch190 captured Ink30 and Ink37 on 40ecf6a8a85959fd. The camera stayed in the cockpit. The long campaign runs supplied the pilots. The revised lock was replayed separately from those pilots. Run `node scripts/review-lock.mjs BEFORE AFTER SECOND_PILOT NEW_DIRECTORY` with the three take directories. The script checks matching pilots, build changes and viewports. Watch192 and Watch193 opened all three videos and tested seeking and replay at two speeds on desktop and portrait.
3. For timing, omit both capture options. The slowest frame in the WebGL exit went from 72 ms in Watch165 to 45 ms in Watch177. Watch182 measured 119 ms in Canvas. With partial draws during the closed interval, Watch186 and Watch187 measured 57 and 51 ms. Each pair used the same pilot. These are local Chrome measurements on an M2 Max, with other game runs in progress. A 60 Hz frame takes 16.7 ms. Profile the first exterior draws and the release to manual flight next. A portrait browser viewport still needs a physical phone check.

## Departure under thrust

December 14 · [Desktop](http://127.0.0.1:8942/load-62e4/) · [Portrait](http://127.0.0.1:8942/load-mobile-62e4/) · [Play](http://127.0.0.1:8942/cup-62e4/review-starts.html?start=launch)

Watch160 and Watch161 recorded the same Kestrel pilot in build 62e4361220465467. Run `scripts/play/record-launch.mjs` with `AMBER_PILOT=dist/review/dec12-watch463/sable.json` and `RELAUNCH=1`. Use 1600 × 900 and 390 × 844. Include the return to the berth and second launch. Compare with Watch95 and Watch96 using `scripts/compare-ignition.mjs`. Watch163 and Watch164 played both films and checked all nine pairs on the comparison pages.

The right scale moved inward 6.35 px on desktop and 1.19 px in portrait. Peak eye travel was 1.88 mm about 1.37 seconds after ignition. Travel returned to zero in all four launches. Both sizes showed the four ordered stages, a forward cockpit camera, a visible sight and bearing after startup, and no early tags. Desktop captured 823 frames over 38.44 s, portrait 1,036 over 38.19 s. Game frame rate was near 60 in both. The videos preserve elapsed time. Look at the live view for motion quality, particularly on a phone. See [the optical study](HOLOSPHERE-RESEARCH.md).

## The last cup

December 14 · [The families](http://127.0.0.1:8942/cup-62e4/review-starts.html?start=families) · [Passenger enquiries](http://127.0.0.1:8942/cup-62e4/review-starts.html?start=watch) · [The clinic](http://127.0.0.1:8942/cup-62e4/review-starts.html?start=clinic) · [The night desk](http://127.0.0.1:8942/cup-62e4/review-starts.html?start=phones) · [Ward](http://127.0.0.1:8942/cup-62e4/review-starts.html?start=ward) · [Back on deck](http://127.0.0.1:8942/cup-62e4/review-starts.html?start=refit)

1. Use [last-cup.mjs](../scripts/play/last-cup.mjs) with the Chapter 12 starts from Ink11 or Ink16. Check both `POCKET=1` and the phone desk. For the clinic, Watch141 flew the return from Watch93’s Cedar Reach receipt with `RETURN=1`. Watch149 repeated it from the saved carrier arrival. The three physical tickets, choice, bookmark, dealer and replay controls have separate checks.
2. The two landing starts are staged. They carry the watch records from Watch140 and Watch142 into the landed pilot from dec13-ink247. Watch144 and Watch148 read the two different callbacks, continued the handoff and replayed the recordings. The log shows the runway take only once heard. Check the timing and the reading of Pella’s name by ear.
3. Use [lair-recovery.mjs](../scripts/play/lair-recovery.mjs) on Ink22’s shell-1 and dec13-ink245’s cell-keel. Cause a controlled loss. Watch152 checked the paid rescue, Watch150 the free upper lock. The latter rewinds from 208 s to 236 s and requires another pickup. Watch158 and Watch159 used `DECK=1`, reloaded the restored pilot, then launched with a new clock. Check the stores and remaining time before choosing a retry. The passenger list follows the work order on deck.
4. Ink21 and Ink22 tried the unrefitted Lintel. The pilot lost eight ships during the shell objectives and ran out of time. A scripted result is only one indication of difficulty. Ink26 and Ink27 went through Ward’s refit option on a pilot who had kept the coffee ticket. Ink28 reached the same objectives. The clock and opponent strengths were unchanged.

Watch162 opened all seven private starts from the latest build, including launch, and confirmed ordinary pilot slots stayed unchanged. These review links need the local server. No test pilots belong in the public build.

## Getting within tractor range

December 14 · [Reach Little May](http://127.0.0.1:8942/reach-9596/review-starts.html?start=approach) · [Lose the line](http://127.0.0.1:8942/reach-9596/review-starts.html?start=recover). Choose Approach on the console, then Tractor when it lights. In the second flight press B immediately, let the ship drift off, then try again.

Run scripts/play/downriver-crossing.mjs at 390 × 844 with AMBER_PILOT set to dec14-watch101/cable.json, APPROACH=1 TAP=1 MAY=tap. These are separate tests starting from the same late distress call. Each places the ship once and retains the remaining time and evacuation results. The boat and the tender stay on their campaign tracks.

- Watch133 showed the approach button joining formation. Watch134 added HOLD=1 to wait for a stop on the corrected helm. The Lintel slowed to 4 m/s about 977 m from Little May with 13.7 seconds to spare. Watch135 took the line as soon as it came within reach. In both flights the boat left alone.
- RETRY=1 in Watch136 put the Lintel on an outbound heading. The beam dropped just beyond 1,500 m. The ship turned and took the cable again at 1,470 m with 17.1 seconds left on the same clock.
- HOLD=1 RELOAD=1 in Watch137 restored the pilot during the pull. All four runs on 95960a794be3b200 brought the third boat through. Watch138 opened six review pilots and checked the ordinary save slots before and after.

## Steering through Frostline

December 14 · [Start level](http://127.0.0.1:8942/helm-bf7d/review-starts.html?start=lane) · [Approach the ceiling](http://127.0.0.1:8942/helm-bf7d/review-starts.html?start=roof) · [Approach the floor](http://127.0.0.1:8942/helm-bf7d/review-starts.html?start=floor) · [Join Greyfin](http://127.0.0.1:8942/helm-bf7d/review-starts.html?start=wing).

Use scripts/play/frostline-helm.mjs in the play driver. It selects Ace in a temporary profile. For a gentle introduction choose the level start above, hold Arrow Up for about half a second, then release. The orange arrow points toward the lane center in the current view. Follow it with Arrow Down until the altitude settles. The arc gives time left on the current velocity. A turn can clear the warning before the ship levels out.

- RESTORE=1 at 1440 × 900 and FLOOR=1 RESTORE=1 at 390 × 844. Each run places the Waylark once on the axis. Watch129 climbed at 51 m/s. Watch128 descended at 51 m/s. The first warnings came at 1.99 and 1.98 seconds, then 1.59 and 1.56 on reopening the pilot. Both kept the gate selected and recovered with about 55 m left. Watch121 had silently selected Waystation Nine instead. Keep the selected bearing separate from autopilot orders.
- TURN=1 starts a right turn just before the ceiling warning. An earlier turn in Watch127 took the pilot out of the climb before the cue would appear. In Watch131 the warning appeared during the turn. The climb slowed from 50 to 13 m/s in 0.7 seconds and the timer yielded to the clearance reading. Check drift.png and bank.png alongside course.json.
- MODE=wing with AMBER_PILOT set to dec14-ink3/checkpoints/convoy-fence.json. Watch130 used Contacts to select Greyfin, toggled F4 twice near the bend, then restored crossing.json underway. The pilot reached the next encounter with at least 521 m vertical clearance at the sampled positions inside the passage. No staged relocation on this route.

Watch128–131 used bf7d27f02a45835b. The portrait test uses keyboard events in Chrome. Watch a new pilot on a physical phone before judging the touch response or the time available to read the cue.

## The last cable

December 14. [Compare both flights](http://127.0.0.1:8942/tow-dae5/) · [Try the tractor](http://127.0.0.1:8942/may-dae5/review-starts.html?start=cable).

1. Watch101 resumed Watch84’s one-flash.json with LINNET=answer, MAY=tap, RELOAD=1 and TAP=1 at 390 × 844. Touch the receiver again when Ward asks for a tractor. The driver saves cable.json before the pull and reloads latched.json during it. The three launches reached the gate.
2. Watch102 held V while pulling with B. The first metres of the field filled the rear window with jagged bends. Watch103 repeated the same pull after smoothing the disturbance along the beam and limiting the apparent width near the eye. The test in tractor-filament.test.mjs includes the kilometre span and verifies both drawing paths.
3. Record two new flights with play-driver.mjs, the record-launch.mjs scenario, AMBER_PILOT pointing at cable.json, TRACK_TOW=1 and the same viewport. Set MAY=key on the first, MAY=miss on the second. Use separate output directories. Run `node scripts/review-tow.mjs ASSISTED UNASSISTED NEW_DIRECTORY`. It checks the pilot, build, renderer, viewport and contrasting outcomes. Watch109 and Watch110 recorded 466 and 694 live frames at 1600 × 900. Watch111 checked switching flights, seeking and half speed.
4. For a different outcome start from Ink8’s outbound-blockade pilot. In Ink17 neither rescue received assistance. The checkpoint recorded the velocity and position of Linnet and the confirmed loss of Little May. Dipper made the gate. Ink18 landed at Night Ferry, Ink19 delivered the report. Watch108 corrected and sent the passenger list. Ink20 used that save with --greyfin-letter clock to fly to Hearth.
5. [Open the rope room](http://127.0.0.1:8942/may-dae5/review-starts.html?start=strip). Use night-list.mjs and Ink20’s letter-clock.json with STRIP=watch, TAP=1 and a 390 × 844 viewport. Repeat from letter-open.json with STRIP=captain at 1440 × 900. Watch112 and Watch114 verified the two recordings by their playing voice keys, restored a partial selection, sent the chosen strip and identified the same return from the two chart views. Check the clock and waveform while switching recordings. The first portrait fixture exposed a clipped send key as audio decoded. The player now reserves that height before loading.

6. Run linnet-post.mjs from each dispatched.json. Watch113 and Watch115 both landed at Cedar Reach, continued from the new save, checked that the clinic had found Linnet and that the search for the crew of Little May remained open. They verified the selected answer and the recording clock after pressing Play Ward’s reply. Compare [the one-handed knot](http://127.0.0.1:8942/may-dae5/review-starts.html?start=wards-note) with [the captain’s call](http://127.0.0.1:8942/may-dae5/review-starts.html?start=rusks-note) in **Pilot log → The night list**.

## The missing launch

December 14. [Answer Linnet](http://127.0.0.1:8942/linnet-5987/review-starts.html?start=lamp) · [File the list](http://127.0.0.1:8942/linnet-5987/review-starts.html?start=desk) · [Take the calls](http://127.0.0.1:8942/linnet-5987/review-starts.html?start=replies) · [Plot the bearing](http://127.0.0.1:8942/linnet-5987/review-starts.html?start=search) · [Fly to Cedar Reach](http://127.0.0.1:8942/linnet-5987/review-starts.html?start=post) · [Read the search return](http://127.0.0.1:8942/linnet-5987/review-starts.html?start=found).

1. Use play-driver.mjs with [downriver-crossing.mjs](../scripts/play/downriver-crossing.mjs), LINNET=answer, RELOAD=1 and AMBER_PILOT pointing at the earned dec14-ink8 outbound-blockade.json. Watch84 continued after the first flash. Watch86 used that one-flash.json with LINNET=answer and TAP=1 at 390 × 844. Check the full order above the signal key and wait for the reply before the third flash.
2. For the other route, fly from that same blockade with campaign-driver.mjs and --ward-outbound. Do not signal. Ink13 crossed with Dipper and Little May. Linnet went missing. Keep that pilot for --carrier-return and --recovery-report. Ink14 and Ink15 returned to Night Ferry. Watch87 used night-list.mjs to send the passenger list. Run --greyfin-letter clock with --chapters 12 on sent.json to fly to Hearth. Ink16 delivered the clock story.
3. Watch90 used the resulting letter-clock.json in night-list.mjs on the narrow display. Watch91 used letter-open.json on desktop. The driver reads both SVG projections, tries an echo that fits only one, reloads the held report and sends the unique intersection. Check that the separate letter is still available if open. Watch88 was a layout fixture and is excluded from this story route.
4. Run [linnet-post.mjs](../scripts/play/linnet-post.mjs) with Watch90’s dispatched.json. At this point in the campaign use **Plot best path** and request clearance with F3 on arrival. Watch93 flew the 32 km to Cedar Reach, reloaded the landing save and read the clinic report in **Pilot log → The night list**. Watch92 was the earlier fixture check.

The earlier gate pilot predates recording the velocity vector. Its bearing is recovered from the saved position and the launch’s destination. See [The last cable](#the-last-cable) for a flight with a measured velocity and a confirmed boat destruction. Inconsistent old records have separate coverage in tests/linnet.test.mjs.

## The night list

December 14. [Try the telephone board](http://127.0.0.1:8942/night-edaa/review-starts.html?start=desk) · [Read the replies](http://127.0.0.1:8942/night-edaa/review-starts.html?start=replies) · [Test a missing record](http://127.0.0.1:8942/night-edaa/review-starts.html?start=trace) · [Watch the launches](http://127.0.0.1:8942/night-edaa/review-starts.html?start=boats). Local reviews use temporary storage. Recreate the starts on another machine from the checkpoints below.

1. Run [night-list.mjs](../scripts/play/night-list.mjs) via play-driver.mjs with AMBER_PILOT set to a recovery-complete or letter-open checkpoint. The driver presses the actual keys, reloads a partial draft, tries boat drill order and corrects it. Repeat with TAP=1 at 390 × 844. Watch62 and Watch63 exposed a cropped correction. Watch66 and Watch67 checked the full message and each opened reply within the panel.
2. For the ticket pilot use dec13-ink235/checkpoints/recovery-complete.json. Watch66 exported sent.json. Continue with campaign-driver.mjs, --chapters 12 and --greyfin-letter clock. The route in dec14-ink12 followed the two lanes to Hearth. Use its letter-clock checkpoint with night-list.mjs to collect the three calls after answering Strider’s sister. Watch77 verified all three read bits in storage, the log and the preserved clock answer.
3. Watch68 used a **test copy** of the letter-open pilot with boat 2 through, 1 lost and 0 unreported. Verify three distinct results. The missing record must stay unresolved. tests/night-list.test.mjs checks every combination of the three returns, including a contradictory report. The simulation in tests/game-silver-frostline.test.mjs loses Linnet and verifies the two survivors after Continue.
4. Run [downriver-crossing.mjs](../scripts/play/downriver-crossing.mjs) from dec14-ink8/checkpoints/outbound-blockade.json. Watch75 passed the order checks but the receiver hid them during Rusk’s call. Watch76 showed the second launch can fall between calls. The test now requires the actual name on the receiver or notice strip before the boat passes through. Keep the scope available between calls and give navigation warnings priority.

Watch80 caught all three names but the unattended ship was destroyed before the last tally. The driver now uses the pilot’s shield batteries and nanobots when needed. On build edaa706be63aec42 Watch83 saw Dipper, Linnet and Little May in sequence. The orders switched to Greyfin’s bridge with three through and none lost. Watch81 collected the ticket pilot’s replies in portrait. Watch82 opened all seven local starts and checked the normal browser slots were untouched.

### The second repair berth pilot

Begin with the short-passage checkpoint in dec13-ink226. Use [ward-refit.mjs](../scripts/play/ward-refit.mjs) to buy armor and drive at the repair berth. Watch57 checked the 1,650 credit debit, the resulting 518.5 hull and a reload. The pilot asked about the missing crew. The restock on departure took the balance to 88,992.

The dec14-ink runs used muted Chrome and the real flight clock. Follow the Chapter Eleven driver switches in order. Ink1–3 flew the inner fold, receiver and convoy. Ink4 fought through the gate watch, then the browser driver timed out after the gate opened. Ink5 resumed the saved gate-open checkpoint and made the crossing. Ink6–10 took the prison approach, ward visit, escape, carrier and interview. The earlier WebGL flight build contained a discarded software renderer experiment and predated the telephone board. Watch78 checked its actual post-interview save at the new desk.

Ink8 recorded 242 flight seconds and four kills. All three boats got through. The 235 shield fell to 54 in one status sample and the hull fell from 518.5 to 499.75. A 10,000 credit payment brought the balance to 98,992. The ticket pilot had finished with full hull. The two runs differ in equipment and combat events. Keep pursuit strength unchanged until there are more trials. The machine was busy, so use the simulation clock for pacing.

Ink11 flew to Hearth after the interview. See shots/ch12/033-pre-letter-open.webp for the dent under the S and 036-pre-letter-clock.webp for the slow clock. Compare with the ticket and umbrella answers from dec13-ink236. The letter remains separate from the telephone board.

## Sable Anchor lamp

December 14. Follow [the launch procedure](HOLOSPHERE.md#record-both-flights) with RELAUNCH=1 and LOOK_BACK=1. Watch59 and Watch58 compare builds 5be1458243d8dc07 and 9aa1dde4d88d130d at 1600 × 900. Watch61 and Watch60 repeat at 390 × 844. All four reached manual control, returned to the pad and launched again. Both new runs saw the aft hardware and station label with no overlap. Only the desktop run sampled an aft rock caption. Watch64 and Watch65 exercised both [comparison pages](HOLOSPHERE-RESEARCH.md#crossing-a-bright-lamp), nine still pairs apiece and three playback speeds. The 78 holosphere, lens and orbital flight checks passed. A physical handset and visual approval are still outstanding.

## Behind the pressure works

Watch45 and Watch48 profiled the second pressure works in yard-flyby.mjs. The six trusses behind the tanks accounted for 1,253,958 face fills in 49 frames. The standalone opaque path now preserves the ordering and lighting of every triangle and samples four points per pixel. The whole frame falls back to Canvas paths if even one surface needs clipping, a projected texture or blending. The area limit keeps a large sparse truss on the path renderer.

On December 14 build 5be1458243d8dc07, Watch50 and Watch51 repeated the Canvas pass at 1440 × 900. Compare the original [works](http://127.0.0.1:8942/review/dec14-watch42/works-near.png) with [the batched trusses](http://127.0.0.1:8942/review/dec14-watch50/works-near.png) above the tanks. The closest moving section measured 41 and 41.5 fps, up from 29.8 and 31. All 21 panes remained visible on both courses. Hardware and other activity affect these timings.

Use ROOK_CPU_PROFILE=1 with play-driver.mjs on a separate diagnostic pass. On the Cedar approach Watch44 spent about a third of samples in the textured rock raster. Watch46 ran at 18.2 and 16.9 fps. An experimental change to normal lengths and panorama interpolation in Watch52 measured 17.4 and 17.9 fps. We dropped that experiment. The visual comparison in Watch55 retained the cliff grain, with 328 differing coverage pixels out of 452,007. Watch56 found substantial overlap within the opaque rock passes. Check the cost of hidden texture samples while retaining the four subpixel positions, aperture and lighting.

## Along the windows

[Fly from outside the lab](http://127.0.0.1:8942/glass-ba6b/review-starts.html?start=flyby) · [Compare cockpit views](http://127.0.0.1:8942/review/#glass)

On December 14, Watch35 caught the same missing glass on the approach in Canvas that we had seen in the notebook. The nearer edge of a long wall displaced the more distant windows in the drawing order. Watch39 checked WebGL and Watch42 checked the new local depth buffer on Canvas in build ba6b208336d2810c. Watch38 repeated the notebook check. The flight path uses a separate buffer for each nearby opaque hull in turn, with the existing sun angle and fog. Distant silhouettes still use the smaller cached images.

Run scripts/play/yard-flyby.mjs with the compiled play driver at 1440 × 900, first normally and then with --canvas. Set AMBER_PILOT to dec14-watch18/returned.json. These are three **seeded inspection flights**. The driver restores a stopped ship off the first laboratory at two angles and off the second pressure works, then uses W to approach each. Compare lab.png with lab-near.png and the same pair at broadside. Each Canvas pane must show glass at five of six sample positions to count. At least six of seven panes per section must pass. The old build in Watch41 failed with 5, 2 and 5. Watch42 passed with 7, 7 and 7 from both views. The Canvas runs varied in speed. Watch42 measured 42.8 and 51.9 fps at the lab and 36 fps off the works, dropping to 29.8 fps at the closest point.

## The test chambers

[Turn the tanks and laboratory](http://127.0.0.1:8942/works-638e/review-starts.html?start=models) · [Compare views](http://127.0.0.1:8942/review/#works) · [Fly past berth 2](http://127.0.0.1:8942/works-638e/review-starts.html?start=bells)

December 14, build 638eb937a84d98f6. The [concept painting](art-reference/silver-harbor-modules.webp) is a design reference. All game views come from the compiled game. For this study we framed two isolated industrial silhouettes against a dark backdrop. We picked out the triple tank banks and elevated bridge first, then the paired valve wheels, seams and stencilled doors from Rook’s notes. On the laboratory, count the separate window bands, the two accordion joints, the dome and the twin aerials. Check the rails, shadow beneath the raised cabin and fine plumbing against the painting. Glass reflections, weathering and density of small fittings still fall short.

1. Use the returned pilot from the music box run. In the notebook select Installations. Drag the pressure works around, select a test lab, then turn both ends toward you. Both doors should read 128 with an oxide red 8. At full zoom you can crop the ends. Back off one step to inspect the entire hull.
2. For repeatable captures run scripts/play/yard-structures.mjs with the compiled play driver at 1440 × 900 and AMBER_PILOT pointing to dec14-watch18/returned.json. Repeat with --canvas. Watch22 shows the old shapes. Watch25 caught a black wedge over each row of windows in software. Watch27 and Watch28 show the corrected windows and numbered doors in Canvas and WebGL respectively. The software notebook uses per-pixel depth and the hull atlas on these two models. Check both a broadside and a three-quarter view.
3. Run tests/yard-structures.test.mjs for contact rays and shared geometry. The pressure works and laboratory fit within their old clearance spheres. The industrial wrecks in other systems retain their original meshes. Watch24 flew the WebGL sounding route with the new geometry. Watch29 repeated it in Canvas after the material and depth changes. Both completed the house line, docking, reload and return visit. The close-up depth fix applies to the notebook. Inspect close flybys separately on the software path.

## When the crews go home

[Start with the welder](http://127.0.0.1:8942/bells-7bec/review-starts.html?start=bells) · [Try the pins](http://127.0.0.1:8942/bells-7bec/review-starts.html?start=pins) · [Compare captures](http://127.0.0.1:8942/review/#bells). These are local disposable pilots. The first start uses the repair desk to restore the damaged projector and opens Arlen’s table. A separate test flew without those repairs.

1. Run scripts/play/yard-bells.mjs with the compiled play driver, AMBER_PILOT pointing at dec13-watch2200/ticket.json and a fresh capture directory. BELL_REPAIR=1 pays for service, BELL_BOOK=1 checks the pilot log and the matching interactive installation, BELL_RETURN=1 launches and docks again to hear Arlen’s next reply. BELL_END=home or wire selects the ending.
2. With N, F2 and O, select each berth, approach and scan. Leave the target selected within 380 m for three seconds. The little lamps walk the length of the frame while the waveform grows. N and F3 return to the yard. Read the three clocks, deliberately enter the wrong tune, remove the pins and try again. Check the answer immediately, on loading the saved pilot and after the next landing.
3. Run from returned.json with TAP=1 at 390 × 844 for the touch check. The helper scrolls controls into view and checks the real hit target. This does not test a physical phone.

December 14, build 7bec041fcc6fd1a7. Watch18 repaired the ship for 142 credits at 1440 × 900 in WebGL. It recorded berths 2, 3 and 5, connected the house line, replayed the copy and the middle beam, then relaunched and landed. Watch21 at 1280 × 720 on Canvas flew with the projector out and left the box at home. Both used the actual apertures and reached the later reply without staging a position or a score. Watch19 touched the pins on the earlier returned pilot. Watch20 checked all six private starts including save isolation. Keep a listening review open. The two Kit retakes were installed between Watch18 and Watch20.


## The receiving gallery

[Compare the approach](http://127.0.0.1:8942/review/#gallery-approach) · [Take the controls](http://127.0.0.1:8942/cedar-ee8f/review-starts.html?start=gallery) · [Launch with a working projector](http://127.0.0.1:8942/cedar-ee8f/review-starts.html?start=launch)

Select Cedar Spire, press N, then F3. The saved Lintel has lost the projector in battle. Watch the windows as the ship noses up, levels off and enters the lock. The previous cyan lights had space between them and the sky showed through the building. Look for continuous framing, dark recessed panes, brass lanterns and the green pennants in cedar-receiving-corridor.webp. The painting depicts the interior. The approach is a new exterior in that style.

Run [the two Cedar flights](#silver-spire-and-the-cockpit-projector) with scripts/play/cedar-pass.mjs. In ee8f12d66423933f, Watch2262 and Watch2263 reached the desk without browser errors. The shaft and final approach measured 60 and 59.9 fps on WebGL, 38.2 and 36 fps on Canvas. At the cliff and turn Watch2261 measured 18.6 and 18.1 fps, Watch2264 measured 18.7 and 18.6. The software renderer still reports low frame rates there. Use fresh pilot loads for comparisons.

The test in game-silver-frostline.test.mjs probes the backing across both galleries in both detail levels. It also checks the central aperture at 16 bearings and sweeps a Bale through 80 steps of its actual docking route. Watch2265 opened all ten local starts and confirmed that normal save slots remained unchanged.

## Two questions for Ivers

[With the crew’s help](http://127.0.0.1:8942/willow-15bd/review-starts.html?start=assisted) · [On Rook’s own](http://127.0.0.1:8942/willow-15bd/review-starts.html?start=president)

Select the highlighted pilot and choose **Play my message** on the transfer spool. When the crew helped Rook find the cut, he thanks Ivers for pointing him to it. On the independent reading he remembers recognizing her voice. Play her answer. Both accounts end in the same signed corrections.

The assisted pilot fought through the lock in Ink281 and finished the city in Ink279. Ink280 kept the invitation after the bulletin at Hearth. Watch2197 took the resulting Lintel from Hearth to Frostline, retrieved the spool, sent the question and landed at Cedar Harbor. The outgoing clip was **ask**. Watch2233 replayed it at 390 × 844 in build 15bdf6a99487b4a9. Watch2234 replayed **found** on the independent Jackal’s Watch2156 pilot at 1440 × 900. The game’s playback clock advanced for each recording and the reply interrupted the outgoing clip. Stop and closing the notebook both silenced the reply. The players share a hull registry and differ in their Juniper reading, ship and flight history.

## The signal room at Willow Landing

[Play the window](http://127.0.0.1:8942/willow-15bd/review-starts.html?start=willow) · [Work the five switches](http://127.0.0.1:8942/willow-15bd/review-starts.html?start=neri) · [Compare the rooms](http://127.0.0.1:8942/review/#willow)

The station previously shared the ferry bar’s skyline and conversation group. The new station has a separate watch booth. The bell, tickets and abandoned jacket connect the room to Neri’s request. Lamp light falls on the stools from above, with a cool highlight on the bench facing the planet. The booth is empty. There are no frozen diners in front of the moving ships. The original ferry bar and its static figures remain on Azure Coast.

1. Compare the old and new desk frames at 1672 × 941. The new art was generated from the ferry bar reference and encoded at its native size. Check the stool supports, jacket, bell contact, glimpse of the far world and the boundary of the pressure glass.
2. Set a rocker. Choose **Look out over Azure Coast**. Traffic is drawn from local hulls with their flight liveries, surface wear, lights and engines. Each follows a straight line in three dimensions. These are staged passes on a local clock. The planet is part of the painting. Return to the bar, check the rocker and try Escape. Visit Concourse and check that the player’s ship appears again.
3. Run scripts/play/willow-window.mjs with the pilot returned by third-lamp.mjs and again with the school ferry checkpoint. Use WILLOW_BEFORE=1 only for the old build, TAP=1 for touch, and --canvas for the fallback. The local gallery uses Watch2218 for the original, Watch2225 for the station, Watch2228 for the planet and Watch2229 for portrait. Watch2229–31 exercised the switch, window, focus, Escape and hangar at 390 × 844, 844 × 390 and 1672 × 941. Watch2223–24 used third-lamp-office.mjs to check both fees and castings before the final lighting adjustment. Check on a physical phone before signing off.

## The borrowed shirt

[Turn over the cuff](http://127.0.0.1:8942/fox-d13e/review-starts.html?start=shirt) · [Choose how to send it](http://127.0.0.1:8942/fox-d13e/review-starts.html?start=parcel) · [Meet Arlen](http://127.0.0.1:8942/fox-d13e/review-starts.html?start=yard) · [Hand delivery](http://127.0.0.1:8942/fox-d13e/review-starts.html?start=fox) · [Tender receipt](http://127.0.0.1:8942/fox-d13e/review-starts.html?start=stamp)

Choose the highlighted pilot. These local review copies do not write into the main game’s slots. Try a wrong bed first. Compare the three statements and play the reply from the person who names his sister. The clerk put the wrong surname on the ticket. Check the outcome in the notebook under Ward Transfer Spool.

To repeat, use scripts/play/laundry.mjs with the play driver, an unread reply at Cedar Harbor as AMBER_PILOT, SHIRT_ROUTE=carry or tender and SHIRT_FLY=1. Allow 850 seconds per flight. Start the same driver from the resulting ticket.json to return. With SHIRT_FLY=0 it checks the conversation and saves the choice without taking off. Watch2206 and Watch2207 turned the tag over and checked the audio clock during the second bed on desktop and portrait. Watch2210 opened all twelve local pilots in the d13e build and checked slot isolation.

On the original direct route, Watch2198 had over 33 km left at 657 seconds. Watch2200 and Watch2201 flew both choices from the saved departures through the ice passage. Both arrived in about 285 seconds with 404 hull. Watch2202 and Watch2203 flew the return from each actual yard ticket, then opened Hettie’s conversation. Both kept 404 hull. One pilot spent 160 credits and the other kept the full 81,300. The flight checks preceded the illustrated ticket. The local review copies use the resulting saves with the new artwork.

## Around the brow

[December 14 desktop](http://127.0.0.1:8942/shell-638e/) · [Portrait](http://127.0.0.1:8942/shell-mobile-638e/) · [Fly the current build](http://127.0.0.1:8942/works-638e/review-starts.html?start=launch)

Build 638eb937a84d98f6. Watch31 and Watch32 repeated both launches with record-launch.mjs and RELAUNCH=1 from dec12-watch463/sable.json. At 1600 × 900 the recorder captured 1,004 live frames over 38.27 seconds. At 390 × 844 it captured 1,075 over 37.22 seconds. Both traces went from major grid to minor grid to tags to wires on each launch. At release the two layouts had 1,132 and 892 visible bearing pixels respectively and 134 reticle pixels each. Use scripts/compare-ignition.mjs with dec13-watch2157 or dec13-watch2193 as the earlier take for the matching viewport. Recheck playback and the slider with scripts/play/check-ignition.mjs. These are silent local recordings. The portrait run uses a desktop browser with a narrow viewport.

[Desktop comparison](http://127.0.0.1:8942/brow-d13e/) · [Portrait comparison](http://127.0.0.1:8942/brow-mobile-d13e/) · [Fly from Sable Anchor](http://127.0.0.1:8942/fox-d13e/review-starts.html?start=launch)

Pick **Manual flight** and drag the divider across the lamp above the compass. The graduated arcs used to run out of view. Follow the glint up one side, across the brow and down the other. Check the same curve in the second launch. Is it visible against the pipework without getting in the way of the heading? See [the optical notes](HOLOSPHERE-RESEARCH.md).

Watch2208 and Watch2209 each recorded two departures, a rear look and a docking from the Sable pilot in dec12-watch463. The desktop check found 36 frames with a rear rock caption and no instrument overlap. The narrower view had no such caption. Watch2211 checked the selected rock through the bank and back. Compare the fresh takes to Watch2183 and Watch2191 respectively.

## Spherical canopy ignition

[Desktop departures](http://127.0.0.1:8942/canopy-fe12/) · [Portrait departures](http://127.0.0.1:8942/canopy-1794/) · [Launch from Sable Anchor](http://127.0.0.1:8942/roll-1794/review-starts.html?start=launch) · [Use the backup bearing](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=lamp-watch) · [Design sources and capture procedure](HOLOSPHERE.md)

In portrait watch the NAV light below the left pair of switches. Watch2191 measured the center of the charge against the actual button on the 390 × 844 deck. The error was under 0.02 CSS pixels and the source reached full opacity. Watch2193 captured the same pilot in the earlier build. Watch2192 flew the two daylight lifts. Watch2195 and Watch2196 verified both movies and all nine pairs of stills. Use the driver from the corresponding revision when recording the old build. The current portrait test requires the new light.

Select the highlighted pilot and launch. Watch the light move up the side posts. The fine lines should fill the curved field before the tags appear. Look for the reticle and wireframes. Check the physical displays during the sweep. After release hold **V** for the aft window. The rock caption should clear the armament card. Use **F3** to return to the berth and launch again.

Watch2157 and Watch2183 used the same Kestrel pilot at 1600 × 900. The new take contains 971 live frames over 41.01 seconds. The two launch traces covered 480 and 487 frames and ran all four phases in order. The 136 frames facing aft showed no label collisions with the instrument cards. Watch2189 and Watch2190 played both films, all three speeds and nine frame pairs at desktop and portrait widths. See [the optical checks](HOLOSPHERE-RESEARCH.md). Physical phone review remains open.

[Inspect the turn and shield hit](http://127.0.0.1:8942/review/#canopy). Watch2182 followed one rock from the glass to the sill and back. The scenario checks its projected bearing against the camera in all three positions. It checks the coordinates passed to the renderer. Inspect the images for any clipping at the join. Watch2184 measured 134 lit sight pixels following the last hit.

[Compare the aft cards](http://127.0.0.1:8942/review/#aft-cards). Check the lower right corner when you first press V. Then watch the top right as the range changes. See [the rear view procedure](HOLOSPHERE.md#keep-captions-clear-of-the-rear-instruments) for the three separate failures behind these checks.

## Six names at Frostline

[From the gate](http://127.0.0.1:8942/roll-1794/review-starts.html?start=passage) · [Last 13 km](http://127.0.0.1:8942/roll-1794/review-starts.html?start=fold) · [At the signal](http://127.0.0.1:8942/roll-1794/review-starts.html?start=search) · [Open the spool](http://127.0.0.1:8942/roll-1794/review-starts.html?start=read) · [Laundry](http://127.0.0.1:8942/roll-1794/review-starts.html?start=laundry) · [Ivers](http://127.0.0.1:8942/roll-1794/review-starts.html?start=president)

The pilot survived the final sortie with a broken projector. Press **Go To** on the chart. At the bend, use **Approach launch** on the backup display. In portrait the same command appears beside **Controls**. Wait for **Tractor spool**. Open the pilot log and choose **Read the six names**. Find the missing receiving stamp. Send one copy and land at Cedar Harbor. The reply opens from the concourse and stays in the notebook.

Select **Play all** on the notebook page. Follow each lit name and the changing tape position. The nurse pauses for two pairs of knocks on bed six, then speaks again. Once the mail arrives, try switching from **Play my message** to **Play reply** before Rook finishes. Leave the page during a line. Any playing recording should stop. [Review the six mixes](http://127.0.0.1:8942/roll-1794/docs/voice-review.html?scene=ward-transfer) or [compare all five messages](http://127.0.0.1:8942/roll-1794/docs/voice-review.html?scene=ward-post).

Run [ward-recording.mjs](../scripts/play/ward-recording.mjs) with an exported `aboard.json`. Watch2169 and Watch2170 checked the real media clock, all six cuts, names, response timing, knock count and stop controls at 1440 × 900 and 390 × 844. For the correspondence use the transfer scenario below with an unread `reply.json`. Watch2171 and Watch2172 checked both recipients with the independent reading.

For a full replay set `AMBER_PILOT` to an exported classic pilot at Hearth after the reunion with the tape reading. Run [ward-transfer.mjs](../scripts/play/ward-transfer.mjs) through the play driver with `--max-seconds 1100`. The default takes the direct gate, opens Contacts and writes to the laundry. Repeat with `WARD_LANES=1 WARD_HELM=1 WARD_POST=ivers` and `--width 390 --height 844` for lanes, the center console and Ivers. Set `WARD_LAND=1` for delivery. The exported crossing, search, aboard, sent and reply saves can start shorter checks. Keep the six patients distinct from the pilot memorial.

## The engine the cell remembers

[Try the eight new starts](http://127.0.0.1:8942/review/#ridge). Take the highlighted temporary pilot. Each start loads a separate point in the flight.

1. At [Orrel’s counter](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=engine), compare the holes above and below. Visit the dealer, take the Jackal Crown, then come back. [Check the new row](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=trade). The tractor cradle has the Lintel’s original reading.
2. [Check the clearance](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=seal) for the refitted Lintel. Follow Ivers’s instruction to find the number. In Pilot log open the matching Juniper entry. The clerk’s lines total 9,416 credits, leaving 51,884 of 61,300. Ward’s earlier Night Ferry order still totals 44,478. The Jackal trade for this pilot had no remaining balance. Both the immediate signature and the exchange preserved 61,300.
3. [Join the ridge flight](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=jackal). Break off when [Orrel calls you home](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=recall). The second vessel can remain overhead.
4. On [the Jackal](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=archive), select **Live engine**. The small lamp on the open handle goes red. Select **Cradle copy** and watch the clamp close. On [the Lintel](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=live), the live engine works. **Ask Senet** lets her handle either connection. Check her entry in Rook’s log. [Fly with Quill](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=lighter).

Use [juniper-clearance.mjs](../scripts/play/juniper-clearance.mjs) in the compiled browser driver. Set `AMBER_PILOT` to a fresh `valley-pad.json` for the handover and add `JUNIPER_TRADE=1` to test the exchange. Use `ridge-ready.json` for the ledger, `apron-confirm.json` for coupling and `TAP=1` for touch input. The small landscape test starts at the concourse because its tabs used to leave less than one button’s height for the mission. On portrait check the actual position of the open handle below the slip. Watch2090–2093 and Watch2096–2099 checked both engines at 568 × 320, 320 × 568, 390 × 844 and 1440 × 900. Watch2110–2112 repeated the mismatch with touch emulation. A physical handset remains to be checked.

## The two readings

1. Follow the [escape](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=escape) and [relief wing](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=relief) to [Juniper receiving](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=runway). Look for 10,000 credits on landing and the transfer of the cell from receiving to Senet.
2. [Choose the evidence](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=evidence). On the [field print](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=negative), try a quarter turn and set it. Check the hint. Turn again to let the light through. On the [recorder](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=recorder), try Ward first. Find Ivers counting the occupied beds, mark the voice and replay the two notes. The transcript should be enough with audio off.
3. Compare the pilot log after solving each yourself and after asking for help. Check the next chapter for the matching return mark or pair of pulses. After the campaign follow the recorded lead from the log to Frostline. Only collecting the spool should resolve the missing names.

Use [folio-evidence.mjs](../scripts/play/folio-evidence.mjs) with `AMBER_PILOT` pointing to an earned `folio-choose.json`. Check 320 × 568, 568 × 320, 390 × 844 and 1440 × 900. The driver tries an incorrect answer, checks the centers of the buttons, follows the recorder head and returns both readings to the score. The temporary review gallery isolates each pilot. Use a normal campaign slot to check Continue.

## The wheel gallery

1. At [the northern vent](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=climb) select the objective with **N** and use **F2** for Go To. Follow the second light to the upper lock. Let the lock take control.
2. From [the wheel gallery](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=wheel), select the power cell chamber and use Go To. Look toward the corner where the amber blade tips sweep past two green strips. The strips stay with the wall. The hull takes the wider route at the corner. Keep an eye on the radiation warning.
3. In the vault use **B** to collect the cell. [This save](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=tow) starts during the tow. Select the lower lock and use Go To. Look for the plasma cloud and check that Rook has the cell when the shutter opens.

Ink244 and Ink245 crossed the rotating gallery, recovered the cell and left the lower lock with 95% hull. The original tips cut into the hexagonal walls by up to 2.83 m in the sampled sweep. The revised wall has a bevel on both sides of a deeper channel. [The regression test](../tests/lair-chamber.test.mjs) traces 360 bearings from each outer tip plane against the rendered walls and requires at least five metres of clearance.

For cold starts set `AMBER_PILOT` to the earned `cell-coreExit.json` and run [chamber-lock.mjs](../scripts/play/chamber-lock.mjs) in the compiled play driver. Keep the viewport at 1440 × 900. Do not take screenshots during timing. Watch2014 and Watch2015 recorded 325 and 319 ms for the slowest frame. Watch2016 attributed 274 ms to the first exterior draw. Direct buffer writes and staged drawing brought that down to 129 and 128 ms for the slowest frame of the crossing. Preparing the shell and collision data while the shutter is closed brought it to 68 and 78 ms in Watch2019 and Watch2020. These local Metal results still exceed a 60 Hz frame budget. Check slow phones and Canvas separately.

## Ward’s old work order

These temporary pilots contain Chapter Twelve spoilers. Choose the highlighted pilot after opening a link.

1. [Turn the slip over](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=slip). Look for the thumbprint at the deposit line. Advance twice. The signature should come into view on the reverse. Repeat with reduced motion. Ward should wait for Rook to state his condition before writing anything else.
2. [At the table](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=clerk) visit the dealer, then return. Spend something on the first visit, return again without paying, and sign. Compare Ward’s greeting with the accumulated charges. [Look under the signature](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=promise).
3. Compare the [paid order](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=bill) and [direct signature](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=cradle) before launching. The former spent 44,478 of 99,642 credits and has 706 hull and 479 shields. The second has all the credits, 425 hull, 235 shields and no charges. Reopen the log after buying flight supplies. Only the earlier refit belongs on this receipt.
4. [Resume the paid flight](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=survey). Follow the marker and listen for the change of course. To see startup from the beginning, launch from the deck in step 3. Check that the grid comes up before the tags.

Use [ward-order.mjs](../scripts/play/ward-order.mjs) with the play driver and `AMBER_PILOT` set to a saved slip, signature or plasma deck. Watch1997 covered reduced motion. Watch1998–2001 covered the turn, including 320 × 568 and landscape. Watch2005–2008 checked both signatures, restored an older pilot and read the paid slip on desktop and phone widths. The browser sessions ran muted. Voice and physical phone checks remain open.

## The return gate and Ward’s boat list

These [temporary pilots](http://127.0.0.1:8942/review/#cedar) contain Chapter Eleven spoilers.

1. [Leave the ward](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=outbound) or start with [Greyfin’s last transmission](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=lastwatch). Listen to Ward count the lamps. Take the gate after clearance.
2. At [Night Ferry](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=boats) compare the names with the transmission. Go back, then choose **Meet the president**. Reading the list must leave the interview at its saved line.
3. [Finish the interview](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=envelope). In **Pilot log** compare the repair berth, the ward and **The open envelope**. The address appears after the interview. The letter stays sealed until the pilot visits [passenger enquiries](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=post). Write a page and check the blue copy.

Run `scripts/play/downriver-log.mjs` with the play driver and `AMBER_PILOT` set to an earned `recovery-deck.json` and then `recovery-complete.json`. Repeat at 1440 × 900 and 390 × 844. Check widths, returns, the remembered question, unearned pages and the interview position. The ticket pilot flew the entire route. The alternate log check used a temporary copy with the question from the other earned berth conversation. Its full return flight remains open.

## Flying the cleared passage

[Free Flight](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=lane) · [Greyfin’s turn](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=cruisers) · [First contact](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=clearance) · [Prison arrival](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=infirmary)

Select the highlighted pilot. In Free Flight fly between the projected corners. **Mine lane** reports the closest wall, ceiling or floor of the charted opening. The centreline has 625 m of vertical clearance. Pitch gently upward under power. The reading turns amber near an edge and warns of drift if the present velocity would take you into the belt in the next two seconds. Level off while still in the opening. F5 switches to the chase view. Hold V to look aft. The forward guide should disappear.

In Chapter Eleven leave the helm coupled to Greyfin and watch the two stern lights through the bend. The destination stays on the gate. In Free Flight, **Go To** and **Dock** route around the outer belt and through its actual opening. Manual steering remains available. A deliberate target inside the mined area can still take you into danger.

Run `FROSTLINE_RETURN=1 node scripts/play-driver.mjs --scenario scripts/play/frostline-passage.mjs --width 1440 --height 900 --max-seconds 220 --output dist/review/mine-passage`. The driver stages a Free Flight ship near the roof to check drift and at survey point (55,800, 0, 8,000) for the F2 run. It samples the moving pilot against the field and flies back toward the shipyard until clear. Repeat at 390 × 844. Keep the resulting `lane.json` with that run’s capture.

Before the change the same direct course spent 362 physics steps of 40 ms in the field. In a separate check a trigger reached a pilot seven metres below the ceiling. The regression test rebuilds this cell and checks the actual nearest triggers. It also follows courses over and under the basin and checks for a missed drift warning near the curved opening.

## Two watches at Amber Rest

These are independent starts on this Mac. Select the highlighted pilot. To see a different rescue reflected in the paperwork, continue the same flight through the crossing and the carrier landing.

1. [Read the order](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=shift). The five harbour interceptors have already fought. Send the tug and read **Pilot log → Amber Rest · Change of watch**. Compare those numbers with the incoming crew.
2. [Follow the lamps](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=lamps). Watch the staggered clearances. There are eleven lights each way.
3. [Recover the crew](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=pods). The clock is paused in the log. Choose **Tractor** beside Jens Palm to return to flight and start his tow. **Target** selects a more distant pod. F2 engages Go To, and B attempts all pods within 1.5 km. Each bottle gives 90 seconds including tow time. Stay near Otto.
4. [Check the receiving desk](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=arrival). This flight recovered Voigt, Palm and Mohn. The other two signals expired. After handing over the plans, mail the key, then tell Orrel you need a refit. Look for **Thursday at last** in News.

Use the built play driver with `--scenario scripts/play/press-watch.mjs` and `AMBER_PILOT` pointing to the earned `shop-manifest.json`, `deck-copies.json` or `ticket-refit.json`. For `scripts/play/press-rescue.mjs` use Ink217’s `pod-Palm.json` with the adjacent checkpoints. The script looks for an actual saved pull, verifies recovery, selects another contact, saves via the flight menu and resumes the course. Its button check uses a copy with Palm’s beam released. In a new run distances and tow opportunities vary. A save with Palm in range and a more distant signal is required for this particular pair of actions.

Watch1940–1941 used 1440 × 900 and 390 × 844 Chrome viewports. They resumed the saved tow, restored a targeted course and used the individual Tractor action. Watch1943 checked all five entries on the narrow receiving sheet. Watch1946 checked the original order and the archived harbour reply. Watch1949 and Watch1950 filed the newspaper story in both layouts and checked the names against the rescue record. Use the deferred offer after choosing to refit. Reopening the chapter transition takes you straight into Ward’s conversation. Ink217 measured 41.8 flight fps with one sample below ten. Inspect the light banks and fitting slip in motion before judging performance.

## A moving harbour at Eisenmark

[At the scales](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=scale) listen to Greta or take your hand back. [At the landing](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=harbour) choose the highlighted pilot and open the apron. Watch the right side of the channel as the lighter enters. Follow the bow around the turn and behind the quay post. [At inspection](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=manifest) compare the tug’s account with the pilots who made it home.

The [16-second film](http://127.0.0.1:8942/review/dec13-watch2137/#compare) comes from bundle `0f62aa89d0c04d20`. [Capture instructions and reference checks](BACKGROUND-MOTION.md#eisenmark-channel-study). The painted post stayed intact as the lighter went behind it. Removing its foreground mask changed the sampled colours by 51.3 levels on average. In the earlier Watch1987 performance check the harbour updated 23.8 times per game second at 1600 × 900, 23.5 at 390 × 844 and 20.3 using Canvas at 1600 × 900. Check actual phone performance separately.

## Bringing strike flight home

[At the clearing](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=strike) open **Flight menu → Pilot log**. Select **Send home** next to one pilot. Resume and check that the pilot turns away without towing Rook along. In [Yae’s breakaway](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=damage) watch her head for the return passage under fire. In [Eisenmark](http://127.0.0.1:8942/aft-0f62/review-starts.html?start=signals) open **Pilot log → Veil-13 · Strike flight** to read Rook’s last signals.

Use the same earned pilot from `veil-through.json` with the campaign driver’s `--veil-fleet`. Ink205 took 250 seconds with the old protective floor. Ink206 took 242 seconds after the damage change. Neither needed a retry. Yae broke away at 165 of 430 hull. Toru and Chiyo followed under fire. Makoto and Rei covered the passage. All five return crossings were recorded by the graveyard. Ink207 reached the market in a further 51 seconds.

Run [veil-roll.mjs](../scripts/play/veil-roll.mjs) with the compiled play driver. Set `AMBER_PILOT` to a fresh `veil-screen.json` with all five ships, then to `eisenmark-inbound.json`. Use both 1440 × 900 and 390 × 844. Watch1896 and Watch1897 joined Yae’s formation, ordered her back from the menu, reloaded the saved pilot and measured at least 300 m of travel toward the hole with Rook off autopilot. Before that fix Rook followed her 6,009 m from Hasumi and failed the leg. Watch1893 and Watch1894 checked the read-only log after the crossing. Unit tests cover losses during withdrawal, late releases, rejected formation orders, independent navigation, checkpoint resets and old pilots.

## Silver Spire and the cockpit projector

[Twenty-two private starts](http://127.0.0.1:8942/review/#cedar) cover Onda’s clearance through the receiving desk on Night Ferry. Select the highlighted pilot. These copies run in memory. Watch1942 loads each pilot in Chrome, checks the restored state and captures a fresh screenshot from game `6ac380bd7b28`.

Compare the same earned pilot in [Watch1849](http://127.0.0.1:8942/review/dec13-watch1849/under.png) and [Watch1942](http://127.0.0.1:8942/review/dec13-watch1942/under.png). Inspect the cliff contour, seams over the lip, lit shaft collar and sheltered walks. The exterior shot is running in real time. Projectiles and the angle of the orbit can differ. Watch1851 measured 55.9 fps in WebGL and Watch1852 warned at 15.8 fps in Canvas. Watch1881 and 1882 repeated the 1440 × 900 flight with the revised renderer at 18.7 fps in Canvas and 55.8 fps in WebGL. These short runs on one Mac are indicative. Canvas remains darker and triggers a low rate warning. Measure close contact as well as the establishing shot on other machines.

For a repeatable comparison run `scripts/play/cedar-canvas.mjs` with the compiled play driver, `--canvas --width 1440 --height 900` and AMBER_PILOT pointing to Ink189’s `cedar-shield.json`. Use a fresh output folder. This scenario draws one live frame twice and reads both buffers, so use a separate flight for timing. Compare `paths.png` with `mixed.png` at native size. Check the shaded clifftop, lights, ledges and ring. Thin pale lines crisscrossing the original rock came from drawing adjacent triangles as separate paths. Judge the grain away from those seams. The comparison covers the projected body alone. The flight shot includes sky, effects and HUD.

Watch1870 recorded about 8,700 individual texture applications per frame on approach. Deferring the texture lookup until the full list was drawn was slower. Filtering a smaller texture lost grain. The final path interpolates the full atlas within each span and preserves four coverage samples. It stops before a clipped face, a translucent surface, a cached picture or an unsupported texture. Watch1886 measured 365 changed coverage pixels against 451,577 reference pixels at half opacity and mean absolute channel change of 3.06 out of 255. The comparison checks coverage and colour. It cannot establish how stable the image is during motion.

For timing, run the same driver with `scripts/play/cedar-pass.mjs` and the same size. Use Ink189’s siege pilot for the cliff and turn. Use Ink193’s `cedar-feed-4.json` for the last approach. The second pilot selects the lock with N and requests docking with F3. Omit `--canvas` for WebGL.

| Flight at 1440 × 900 | Before | With sparse tiles and integer lighting |
| --- | --- | --- |
| Cliff and turn in Canvas | 16.9 / 17.1 and 16.8 / 16.6 fps | 17.6 / 18.3 and 19.3 / 18.9 fps |
| Shaft and lamps in Canvas | 38.1 / 37.5 fps | 38.4 / 38.0 fps |
| Shaft and lamps in WebGL | — | 59.9 / 60 fps |

Watch2251–57 alternated builds for the slower flight. These are short local measurements, sensitive to other activity. Watch2248 compared the previous resolve with the candidate on the same three live buffers. All covered pixels matched in RGB and coverage. Against independent paths Watch2249 saw 322 coverage changes on 451,045 pixels with a mean channel difference of 3.06. Keep the slower turn open.

On December 14, Watch2 measured about 0.04 ms per frame in near clipping, 16.42 ms in triangle setup and filling spans, and 2.91 ms in resolve. Watch3 counted about 1.83 million textured sample writes, of which 371,000 landed on a covered sample. Trying to shade in reverse order did little for this view. Reading an entire RGBA texel at once and packing the opaque result reduced the cost of processing the same three buffers in Watch8 with zero visible differences. Tests exercise both aligned and misaligned byte views. On separate flights Watch9 and Watch12 measured 18.9 / 18.4 and 19.0 / 19.2 fps. Controls in Watch10 and Watch11 measured 19.1 / 18.8 and 18.6 / 18.2. The ranges overlap. Watch13 measured 37.4 and 35.1 fps on the close approach. The cliff still needs work. The play driver does not accept the campaign driver's CPU profiling flag.

Ink189 flew from the ore lift to Cedar Spire in 122 seconds, including 66 seconds of combat and 49 seconds of autopilot. The pilot stayed in range without a recall. Five other ships were lost. From that run’s `silver-intercept.json`, Ink191 and Ink192 used `--silver-patrol --cpu-profile` with 1440 × 900 Metal Chrome. Before and after simplifying the formation updates and excluding stationary field rocks from the ship loop, the driver measured mean flight rates of 34.8 and 51.0 fps and minima of 7.3 and 12.4 fps. Both pilots arrived with full hull, five wing losses and no retries. Compare the same starting file when profiling again. This is one pair of real-time runs under load. The encounters took different lengths of time, so the means alone cannot isolate the effect of each change.

Watch1842–44 caught differences when the displaced band was out of view but two trailing strokes remained on the glass. The final code checks the full extent of all three strokes including joins. Watch1846 compared all 128 addresses directly against the previous renderer. Watch1847–48 repeated the comparison with `scripts/play/projector-bands.mjs` at 1440 × 900 and 390 × 844. Both orientations used 52 copies instead of 128 with zero differing pixels in either viewport. This covers the hit effect on test canvases using live windshield ink, with extra stripes to reveal faults. It cannot establish the quality of the complete scene or physical phone performance.

## Senet’s shoulder in the moving shot

[Watch the turn](http://127.0.0.1:8942/review/dec13-door58/?frame=67&area=collar&pin=25#match) and compare the [shoulder](http://127.0.0.1:8942/review/dec13-door58/?frame=67&area=shoulder#match) to the painting. Watch1859 and 1860 caught a loss of texture in the two-camera export of Door57. Watch1862 and 1863 passed the eleven-region comparison and listener checks in Door58 at 1440 × 900 and 390 × 844. Chrome emulation cannot establish physical handset performance. See [the method and remaining problems](SENET-DOOR-STUDY.md).

At frame 67, collar brightness moved from 66.53 to 64.20 against 62.77 in the painting. Adjacent change improved from 4.90 to 5.11 against 7.33. Contrast fell from 27.27 to 25.96 against 29.70. Adjacent change around the shoulder went from 7.70 to 7.58 against 11.42. The standing collar now has an edge, but the two regions still lack texture. Passing the regression tolerances does not mean visual approval.

## Senet and the search desk

[Compare the painting and the performance](http://127.0.0.1:8942/review/#stance) or [fly a search](http://127.0.0.1:8942/review/#roster) on the review Mac. These links use game `4414c0ffd381` and JavaScript `fee17bf0f7cae3c9`. Earlier entries in the private gallery are dated comparison material. They do not establish the quality of the latest build.

Watch1831 opened all eight in-memory pilot copies and took new screenshots with the live renderer. The gallery check found 666 valid links. Watch1826–29 and Watch1833–36 exercised the two synchronized cameras, pinning, restoring a frame pair, native crop measurements and comparison controls at 1440 × 900 and 390 × 844 in Chrome. The small viewport is an emulation. Check a handset separately. See [the study process](SENET-DOOR-STUDY.md).

Watch1837 deliberately ran the comparison against the previous door50 recording. It exited with three expected differences against door51. The older take lost light on the sleeve and texture on both the sleeve and cuff. Comparing in the opposite direction also revealed a cost in the new take. [The rolled cuff](http://127.0.0.1:8942/review/dec13-door51/?frame=67&area=cuff#match) is brighter than before, reading 56.82 against 54.24 previously and 48.93 in the painting. Check the arm’s position, folds and shadows before making further lighting changes.

Watch1813 recovered a Breadline practice capsule. Watch1814 returned Cinder 1, then Watch1815 loaded that result and returned Cinder 3. These were full cockpit runs on development builds, before the final workshop edits. The suggested crossing worked in each run. The Cinder receipt predates saved last positions. Watch1830 flew both bearings, recovered Sparrow 1 by beam and signed the pilot in at Brass Spire in 343 seconds. The first marker was 0.0 m from the recorded loss. Sparrow 4 remained on the desk. Check obstructed approaches separately. See [the search procedure](CAMPAIGN-REBUILD.md#two-empty-seats-at-brass-spire).

### Checking the search route

Watch1840 returned Sparrow 4 on the same pilot as Watch1830. Both real departures used the archived build before the route change. Watch1841 used a controlled pilot copy on the new build to exercise a specific obstruction. At Brass Spire set the hull registry to 85 with the first receipt from Cinder and a loss at [3900, -400, 460]. The previous route ran 177 m inside the station bound despite having clear endpoints. Reproduce the layout in `tests/relief-search.test.mjs`. For the full flight use `EXACT_SEARCH_FIX=1 TRACE_SEARCH_LEGS=1` with the [search driver](../scripts/play/README.md).

The new layout kept the first bearing, moved the crossing and recovered the capsule in 130 seconds including the trip back and handover. The nearest measured sphere clearance was 31.6 m on the crossing over 1,786 frames and 62.5 m on the approach over 2,141 frames. Both limiting objects were pieces of basalt. These are rendered-frame observations of a single course. The driver does not measure the gaps between physics substeps. The runtime tests also check other seeds, mined basalt and a crossing through an offset stellar envelope.

## The last car

[Four playable starts on the review Mac](http://127.0.0.1:8942/review/#lastcar) use game `3b0cf0145cd32ad2`. Choose the highlighted pilot. The first two start at Cobalt Crossing after filing Tobin’s letter. Find **The last car** below Night shift. The other two begin after landing on Greyhaven and reveal the outcomes.

* Compare [the ticket](http://127.0.0.1:8942/lastcar-3b0c/review-starts.html?start=ticket) with [the shuttle witness](http://127.0.0.1:8942/lastcar-3b0c/review-starts.html?start=ladder). Try one wrong entry and check the explanation. Can you tell who travelled in the car and why the date matters?
* Compare [the crews’ copy](http://127.0.0.1:8942/lastcar-3b0c/review-starts.html?start=crews) with [the family’s copy](http://127.0.0.1:8942/lastcar-3b0c/review-starts.html?start=sister). Reply and compare News with the private letter. Reopen the Haven brake log in Rook’s notebook.

Watch1655 and 1658 flew the two deliveries. Watch1661–65 checked the final notebook, correspondence and clipping controls in desktop WebGL, portrait emulation and Canvas. Watch1666–67 check the four gallery starts. See the [flight recipe](CAMPAIGN-REBUILD.md#the-last-car) for recapture.

## Amber Crossing · art and flight

[Compare the captured hail with the painting](http://127.0.0.1:8942/review/dec13-ink135/review.html#compare) on the review Mac. Click the forward glass, intake or the lit engines to enlarge the same part of both images. Press B with a control focused or use the buttons. Give the frame number, detail and which image you prefer. [Play from the hail](http://127.0.0.1:8942/amber-083d/review-starts.html?start=hail) to judge the approach, bank and changing reflection. Choose the highlighted pilot and let the camera run through Senet’s reply.

Browser build `083d157ffb9cfabb` uses the same survey mesh on both sides of the crossing. Ink135 followed the crew from Wick Sound, heard the three pilots and compared the calls in the recorder. Watch1642–44 sampled all four points of the close shot at 412 × 886, desktop WebGL and desktop Canvas. The camera held all three hulls inside the frame. Canvas still gives a softer cloud and flatter plating. The leading ship's underside, fin angle, wear and exhaust still differ from the painting. This is an open visual review.

[More starting points](http://127.0.0.1:8942/review/#amber) include the radio log and the crew’s breakfast in Greyhaven. See [the campaign capture recipe](CAMPAIGN-REBUILD.md#the-expedition) and the preceding Amber Crossing flight for fresh captures.

## Kez’s half-ticket

[Six playable starts](http://127.0.0.1:8942/review/#ticket) on the review Mac use game `8ba3c57bfdcc2d2d`. Choose the highlighted pilot.

1. [Compare the stone at Wick Sound](http://127.0.0.1:8942/ticket-8ba3/review-starts.html?start=paper). Examine the half-ticket, turn it over and read the date. Put it away. Did the same comparison return?
2. [Hear Quill’s challenge at the mine](http://127.0.0.1:8942/ticket-8ba3/review-starts.html?start=receipt). Inspect the ticket and put it away. Choose **Show the lift receipt**. The stamped side should be visible when Rook speaks. Check both Bellwether Mine and Kez’s half-ticket in the notebook after landing.
3. [Try the ladder witness](http://127.0.0.1:8942/ticket-8ba3/review-starts.html?start=ladder). This pilot can describe the field print. Neither the half-ticket nor the lift receipt should be offered.
4. Fly the [evacuation](http://127.0.0.1:8942/ticket-8ba3/review-starts.html?start=evacuation), launch from [Wick Sound](http://127.0.0.1:8942/ticket-8ba3/review-starts.html?start=departure) or [check Voll’s story](http://127.0.0.1:8942/ticket-8ba3/review-starts.html?start=calls) in the radio log. These are separate pilots. The mine check uses an earlier ticket-bearing playthrough.

Watch1621–22 showed the first framing at the table. Watch1623–28 checked the closer fit at 1440 × 900, 412 × 886 and 844 × 390, the notebook on a pre-existing save and the Canvas fallback at desktop size. Watch1629–30 replayed the mine decision using mouse and touch, reloaded the reverse and followed the receipt into the dialogue. Watch1633–34 opened all six starts at desktop and phone sizes. The images in the review come from watch1633. The new ticket uses procedural ink and paper. The room and people in the darkroom remain illustrated.

## The Long Measure

[Five starts on the review Mac](http://127.0.0.1:8942/review/#convoy) use script `e6fcab893f427986`. Select the highlighted save. During the [ambush](http://127.0.0.1:8942/convoy-e6fc/review-starts.html?start=ambush), press **Long Measure** under the call. When the call ends, use **Controls → Nav → Convoy roster**. Selecting a ship should leave the helm and mission marker alone. Try **Form up**, then **Break away**. R follows the nearest hostile ship after the disruptor falls. N returns to the objective.

Compare [the outer route](http://127.0.0.1:8942/convoy-e6fc/review-starts.html?start=outer) with [the survey](http://127.0.0.1:8942/convoy-e6fc/review-starts.html?start=survey). In these particular flights Quill came through at 41% and 100% hull. Dinah is missing from the first and at 32% in the second. Losses depend on the fight. A separate survey flight lost Dinah too. Both arrivals paid 7,000 credits once and continued through the shop conversation.

Watch1601 cancelled the queued order three ways and reloaded each save, then crossed without issuing another order. Watch1606–09 checked selection, row fit, formation and pending jump lock with desktop clicks and portrait touch input. Watch1610–11 hit the radio button while trying to open the Nav control. Watch1612–13 scoped the selector to the console and verified all five starts at 1440 × 900 and 412 × 886. The screenshots come from those starts. Watch1616–18 checked breaking away on both layouts, keeping the ship selected and leaving a queued order alone. See [replay procedure](CAMPAIGN-REBUILD.md#the-long-measure-and-the-letters).

## The receiver and the Wager

[Open four starts](http://127.0.0.1:8942/review/#wager) on the review Mac. Choose a highlighted pilot. Build `af090f173eb78130`. [Projector offline](http://127.0.0.1:8942/warning-af09/review-starts.html?start=radio) starts in combat with four nearby hostiles. Clear the selection with Delete and press TRACK during the opening call. Check that the call keeps playing while the standby instrument acquires the fighter. [Reproduce the mouse and touch checks](CAMPAIGN-REBUILD.md#a-call-under-fire-at-latchkey).

[Return to the bar](http://127.0.0.1:8942/warning-af09/review-starts.html?start=watch), [fly the race](http://127.0.0.1:8942/warning-af09/review-starts.html?start=race) or [unfold the chart](http://127.0.0.1:8942/warning-af09/review-starts.html?start=chart). Watch the two pilots at the starting grid. After the finish, dock and listen for the callback to the story of the painted watch hand.

## A single scene for visual review

[Compare the sleeve with the painting](http://127.0.0.1:8942/review/dec13-door23/?frame=66&area=jacket&split=51#match) and [play the same line](http://127.0.0.1:8942/door-0e42/review-starts.html?start=look) on the experimental branch. Press Continue once after Kade. Build `0e4281ad6f64ff31`. [Notes on the fit and outstanding differences](SENET-DOOR-STUDY.md#december-13--wet-canvas-and-the-forward-strap).

## Sable Anchor and Four birthdays · game e507207f569f

[Play the Sable launch](http://127.0.0.1:8942/post-e507/review-starts.html?start=launch) · [Watch the two departures](http://127.0.0.1:8942/review/dec13-watch1527/launch.mp4) · [Inspect the Kestrel in Repairs](http://127.0.0.1:8942/post-e507/review-starts.html?start=repairs)

Select the highlighted pilot, then **Launch**. Let the 8.1 second departure play through. The exit stays ahead. The first lines spread at 0.2 seconds, the fine lines fill in at 1.4, the tags scan in at 2.4 and the wireframes follow at 3.75. The AFT arrow points back to Sable as the range increases. Press F3 to return. Launch again and watch for a fresh grid and sight before the end of the rail.

Watch1527 recorded 1,015 live frames in 38.13 seconds at 1600 × 900. The camera traces sampled 479 and 487 frames. Watch1528 ran both departures at 390 × 844 with 480 and 487 samples. The first release had 1,093 visible bearing pixels on desktop and 888 in portrait, with 134 sight pixels in each. Watch1530 separated the sky, lining, ship and shadow in Repairs and Concourse at 1280 × 720. The shadow occupied rows 449–493 in both, with the deck starting at 449 of 506. No polygon on the wall was reproduced in that check. Keep the report open for different craft, views or devices.

[Play Four birthdays](http://127.0.0.1:8942/review/#four-birthdays) · [Start at the counter](http://127.0.0.1:8942/post-e507/review-starts.html?start=post-tray)

Choose **Dispatch**. Check the stamp on each envelope and try Clock loft first. Match two old addresses, reload and finish. Compare the phone call with carrying a reply. Both should pay once. To deliver the reply without the flight, choose **After her shift** and open the bar.

Use the [earned counter save](CAMPAIGN-REBUILD.md#four-birthdays) as AMBER_PILOT with scripts/play/four-birthdays.mjs. Set POST_TOUCH=1 for touch and POST_REPLY=1 to carry a reply. Watch1524–1526 used 1600 × 900, 390 × 844 and 844 × 390. All reloaded halfway through and again after payment. In portrait scroll within the desk for the lower envelopes and the second decision. Watch1529 opened all seven starts from the gallery and checked their pilot states. These runs use Chrome with simulated touch. Physical phone review is open.

## Three seconds to noon

Use [the clock review](http://127.0.0.1:8942/review/#three-seconds) on this Mac. Game 03f314f3e026. Choose **The three clocks**, then Dispatch. Each clock starts on the arrival second. Reset one clock and check that the other two stay put. The letter with the early send time can be read directly. Try a printed copy first. The original stays with Els on either path. Compare **The bus ticket** in News with **A private letter** at Dispatch. Check that filing the time never puts her message in the paper.

The campaign driver saves noon-desk before a handoff. Run `scripts/play/noon-clock.mjs` with `AMBER_PILOT=dist/review/dec13-ink58/checkpoints/noon-desk.json`. Use `CLOCK_FILE=1` for the published timestamp and `CLOCK_TOUCH=1` for taps. Watch1518 was a desktop run. Watch1519 used 844 × 390. Watch1520 and Watch1521 used ink59 at 390 × 844 and 320 × 640. The script checks the three times, recovers from a wrong selection, confirms the fee and saves the readings, letter and receipt separately. Watch1522 opened the five review pilots. Phone hardware still needs player review.

## Flying on the backup bearing

Use a damaged projector save from the ice-light checkpoint, before answering the lookout. Run `scripts/play/lantern-lamp.mjs` with `AMBER_PILOT=dist/review/dec13-ink47/checkpoints/ice-light.json`. Check station name, bearing, distance, blinking HOIST LAMP and Flash back on the right glass. In portrait use the center key. Compare Watch1490 with Watch1495–1497 at 1600 × 900, 390 × 844 and 844 × 390. Set `LAMP_TOUCH=1` for the phones. The driver clicks the visible key without scrolling and checks the actual returning crew count. Ink49 replayed the approach through landing. Ink50 repaired the projector and sent the enquiry. Ink51 took the sealed option without an earlier flash.

## Sable Anchor repair and departure review

**Game 131445a3fa08** · [Watch both ignitions](http://127.0.0.1:8942/review/dec13-watch1507/launch.mp4) · [Try the same berth](http://127.0.0.1:8942/lamp-1314/review-starts.html?start=launch) · [Try the damaged projector](http://127.0.0.1:8942/lamp-1314/review-starts.html?start=lamp-watch)

Watch1507 captured 1,045 new compositor frames over 38.12 s. The cockpit trace sampled 479 and 487 frames. Watch1508 repeated both at 390 × 844 with 481 and 487 samples. First release showed 1,136 and 892 bearing pixels respectively, with 134 reticle pixels in each. On every display frame the driver checks the camera and the order of the scans, in addition to the timed stills. At 0.2 s watch the main grid, at 1.4 s the finer divisions, at 2.4 s the names and sight and at 3.75 s the first wires. Sable falls behind the ship. The green AFT arrow is the bearing back to it. Watch1505 missed the timed major-grid still under concurrent load and was discarded. Watch1504 repeated both room and shadow checks on this build.

**Kestrel hull update, game 6deee77898b9.** [Current departure and Repairs](http://127.0.0.1:8942/review/#departure) · [Cockpit recording](http://127.0.0.1:8942/review/dec13-watch1485/launch.mp4) · [Try the berth](http://127.0.0.1:8942/ward-6dee/review-starts.html?start=launch). Watch1484 checked the rotating hull, deck shadow and service actions. Watch1485 recorded 703 fresh compositor frames over 38.85 seconds, with 481 and 487 camera samples. Watch1486 covered portrait with 481 and 487 samples. At first release there were 1,142 and 893 visible bearing pixels and 134 reticle pixels in each view. Compare the alignment of the two starboard fittings with the local panel using `tests/gun-shoe-seating.test.mjs`. The previous lower footprint reached across the saddle by 0.1178 m. Both corrected seats measure under 0.002 m from their panel in the nine-point check.

On game 8a49935b3b46, [watch the 38.69 second take](http://127.0.0.1:8942/review/dec13-watch1461/launch.mp4) or [launch from the medium berth](http://127.0.0.1:8942/brass-8a49/review-starts.html?start=launch). The clip uses 1,003 fresh compositor frames with the HUD. Use F3 to dock again. Leave the view controls alone and launch a second time. The AFT tag marks the station behind the pilot.

The browser scenario samples every animation frame from first movement of the launch clock through release. It checks the camera against the berth axis, eye distance, progress along the corridor, lateral displacement, fade cover and canopy opacity. The separate pixel readback checks visible markers. Watch1461 at 1600 × 900 observed 480 and 487 frames. Watch1460 at 390 × 844 observed 481 and 487. Watch1462 on Canvas at 1280 × 720 observed 455 and 486. All six passed. The first handoffs showed 1,148, 888 and 1,154 bearing pixels respectively and 134 sight pixels each. Watch1463 played the review video and used Skip launch after the labels appeared.

Watch1467 and 1468 staged a Waylark at each fighter gate and followed 424 frames apiece. The doors should open while the fighter is stationary. Compare the shutter, guide lights, lip and release at [the cockpit review](http://127.0.0.1:8942/review/#departure). For each gate run `scripts/play/sable-gallery.mjs` with `SABLE_SLOT=0` or `SABLE_SLOT=1` and the same Kestrel export as below. The test deliberately looks back with V after release. The silent Kestrel recording keeps looking forward throughout.

On the review Mac, [watch the continuous launch and compare eight frames](http://127.0.0.1:8942/review/#departure) or [take the pilot seat](http://127.0.0.1:8942/eyelet-80ab/review-starts.html?start=launch). Select the highlighted pilot and press Launch. The belt of rock should be beyond the open end of the berth. Watch the rim move out of view as the ship accelerates. The AFT marker points back toward Sable. Hold V to confirm its location, then release V and press F3. Check the left screen reads **Skip launch** on the outbound run and **Skip docking** on the inbound run.

Watch1437 and Watch1438 ran the Kestrel twice with `RELAUNCH=1` on game 80ab06c19edc. [The silent take](http://127.0.0.1:8942/review/dec13-watch1437/launch.mp4) runs 38.26 seconds from 968 composited frames. Use `scripts/play/record-launch.mjs` at 1600 × 900 and `scripts/play/sable-launch.mjs` at 390 × 844. Release showed 1,123 and 901 visible bearing pixels respectively and 134 sight pixels each. Both runs held a forward camera with no transition cover, docked at the clamp and lit a fresh grid on departure. Check that the sight and bearing appear after the major and minor grid and before the wireframes. The port dose should match the center reading at the screen boundary. Watch1439 followed the local link and used Skip launch while labels were resolving. Check depth and motion by eye.

[Compare the Kestrel before and after](http://127.0.0.1:8942/review/#cradle). Watch1412 shows the earlier model and framing. Watch1423 WebGL and Watch1424 Canvas show the medium Kestrel on the pad, in Repairs and after service. The left and right banks each have three insulated tanks. Check numbered bays, pipes, saddle mounts, bridge glazing, tail lights and concentric seals. The label should track a fitting as the ship spins. Rotate, zoom and pay for work. The camera should stay in place. Try this on a physical phone as well. The renderer supersamples small low-density WebGL panels on the highest quality setting.

Open [Repairs](http://127.0.0.1:8942/cradle-8cf6/review-starts.html?start=repairs) to inspect the Kestrel. To diagnose a line across the opening, run the following against a damaged Kestrel saved at Sable. The driver hides one layer at a time in both rooms and measures the largest mean brightness step between adjacent columns in the unobstructed sky. Use 1280 × 720 for the regression threshold. Watch1348 failed on column 568. Watch1354 passed on the same pilot.

```sh
AMBER_PILOT=dist/review/dec12-watch463/sable.json APRON_LAYERS=1 SHADOW_PAIR=1 node scripts/play-driver.mjs --scenario scripts/play/sable-repairs.mjs --canvas --width 1280 --height 720 --output dist/review/check-aperture
```

On the review Mac, [watch the continuous cockpit take](http://127.0.0.1:8942/review/#deck) or [fly game 81be15d08cb8](http://127.0.0.1:8942/sweep-81be/review-starts.html?start=launch). Choose Launch into the Veil, then Launch. Keep facing forward through the collar. The AFT label indicates the selected station is behind you. After the controls unlock, press F3 to return and launch again. Both power cycles should show major grid, fine grid, captions with sight, then wireframes. The private chooser shows a game fingerprint as well as a script version. A stylesheet change alone can give two different layouts the same script version.

After release, read the full radiation rate on the center instrument while the Courier Veil message is still up. Then open Controls, close the helm, and tap the cargo numbers. The three instrument controls must stay aligned to their artwork. In a short touch viewport the Controls key has its own column. Rotate from portrait into landscape and back, checking the radar on the edge nearest the button. Repeat with a real phone. The Chrome checks use emulated touch.

The launch scenario measures the actual warning area and hit tests all four keys. For a long arrival message use `scripts/play/night-sort.mjs` with a Hearth weather checkpoint. Read the complete landing notice beside or above the button. For all four cockpit families run `node scripts/play/portrait-deck.mjs --build "$build" --out /tmp/rook-deck-check`.

The [local studio](http://127.0.0.1:8942/review/#ignition) links the private game and matching departure film. Check the build printed on the pilot chooser. The December 13 builds fcd9300346109590 and 54b81d481b71e188 each passed two launches separated by a real return and dock. The hangar check now reads every nontransparent shadow pixel. On the Kestrel the shadow occupied rows 500–548 of 563 at desktop size and 766–806 of 844 in portrait, below the window on both tabs. Use `SHADOW_PAIR=1` to capture a second view of each room with only the shadow layer hidden. The parked ship stays put. The dealer model and sky continue to move. Compare [the room pairs](http://127.0.0.1:8942/review/#hangar). The wall polygon remains unconfirmed. To investigate a recurrence, compare the same port, pilot, viewport, renderer and time after docking.

On the review Mac, open [Repairs](http://127.0.0.1:8942/review-starts.html?start=repairs) and rotate the fitted ship. The repair pointer should stay on the worn mount, survive a hull repair and disappear once the last damaged part is fixed. For automated checks set `AMBER_PILOT` to a damaged First Water arrival save and run `scripts/play/sable-repairs.mjs` with the browser driver at desktop and portrait widths.

Use [Launch into the Veil](http://127.0.0.1:8942/review-starts.html?start=launch) and press Launch. Watch the collar pass from the pilot seat, then check the grid, contact names, target brackets and wireframes in order. Look back after release with V. The shaft should now be behind you. These local review starts use separate copies of earned pilots.

The selected contact has two small arcs on its bearing arrow. The aiming sight settles into focus during the label scan. With reduced motion active it stays still. The Sable launch scenario checks the canopy ink against the final cockpit canvas during power-up and after the return of manual control. On a fresh pilot there should be no sight during the first two grid passes. Repeat with `--width 390 --height 844` to check the gap between the arrow and AFT range.

For the second cockpit use [Launch at Cedar](http://127.0.0.1:8942/review-starts.html?start=waylark). Launch and let the ship drift straight ahead until the controls unlock. Compare the [pitch marks](http://127.0.0.1:8942/review/#pitch) at AFT 224 m. The left −10° mark used to touch the range. Now only that half of the pitch scale fades. The opposite mark remains visible. Bank and check that the numbers come back as they clear the label. The scale uses the same bank angle and glass coordinates as its strokes. Keep testing this with an off-axis target and while the ship climbs through the harbor lights.

Measurements below belong to the specified builds. Check the build id on the private chooser before comparing it with the public game.

### Aft controls and lock

Open [the comparison](http://127.0.0.1:8942/review/#aft). Hold V after the Kestrel clears the collar. On a 390 × 844 viewport the old Nav map and Pause buttons crossed the panel from y=79 to 113. The new row ends at 54. The environment notice sits opposite the target and the meter stack starts 75 pixels below the sight, previously 14. Check the four corners around the rear door, the station name and the range. When the pilot turns, the projection should avoid the floating instruments. Try selecting the forward fragment before looking back too.

```sh
AMBER_PILOT=/path/to/sable.json node "$build/scripts/play-driver.mjs" --scenario scripts/play/sable-aft.mjs --width 390 --height 844 --output /tmp/rook-aft-phone
```

The scenario holds V and sends separate touch events to Nav map, Contacts and Pause. Watch1196, 1197 and 1198 passed in portrait, desktop and portrait Canvas. Browser touch emulation covers hit targets. Physical devices, safe areas, tilt and performance still need hands-on checks.

### Compact rear glass

[Compare the smaller screens](http://127.0.0.1:8942/review/#compact). The 320 × 568 layout used to cover the lower half of the station and lose its caption after closing the map. At 844 × 390 the status and target panels overlapped. The small layout uses shorter, scrollable readouts and leaves room for the radio, the six flight modes and the return switch. After Backspace the folded panel needs extra width for the five target actions. Check the station label again while the radio is speaking.

Repeat the aft check above at 320 × 568, 375 × 667, 390 × 844, 844 × 390 and 1440 × 900. The driver measures clearance on both axes and checks the target panel against the radio and the temporary hazard notice. The development game fingerprint begins with b889f32f. The Pages candidate begins with ed1d67af. They share a JavaScript version because the layout lives in the stylesheet. Check the full game hash before attaching a recording.

### Bank across a live target

Use the same pilot and [compare the frames](http://127.0.0.1:8942/review/#bank). Hold the left mouse button over a fragment after launch. Drag diagonally up and right, press the right button, release just the right button, then steer back with the pointer below the windshield. The lock should travel down across the switches and back up through the pane. Watch that the range follows the same fragment even when the label has moved to clear the hardware.

```sh
AMBER_PILOT=/path/to/sable.json node "$build/scripts/play-driver.mjs" --scenario scripts/play/sable-bank.mjs --output /tmp/rook-bank
```

The scenario uses projected coordinates, real button events and the pilot’s actual heading. It checks for visible track membership, active steering and firing together, a shot in flight, the same selected ID, a bank reversal and both buttons released. Repeat with `--width 390 --height 844`, then add `--canvas` with a fresh output path. Watch1224–1226 passed those three configurations on bbc5238b15035aac. These are phone dimensions with a mouse. The touch check above is separate.

## Departure previews and camera selection

Start a flight at Sable with the projector online. Expect major lines at 0.2 s, minor lines at 1.4 s, labels and the aiming sight at 2.4 s and contact wireframes at 3.75 s. The scan completes at 5.2 s. Watch1440 repeated this with Canvas at 1280 × 720. The sight and bearing survived both launches. Concurrent flights triggered an 18.3 fps warning. Watch1441 repeated the full route alone with no warnings. The three 2.2 s samples in free flight measured 58.9, 58.6 and 56.6 fps.

The Greyhaven, Wager, Riveter and Night Ferry stills require an optional camera. Each preview waits for the correct relay and selects it with the flight console command. Keep the Sable movie in the default cockpit. To exercise the five external views on a clean build, run

```sh
node scripts/generate-previews.mjs --only greyhaven-examiners,wager-formation,riveter-departure,night-ferry-flight-deck,night-ferry-cloak --output "$output"
```

## The night launch

For the Canvas comparison, run the same night-launch scenario twice at 1280 × 720 in quiet, separate browser runs. Watch1511 on the version before 53f865c8 measured 12.1 fps. Watch1512 on game 131445a3fa08 measured 29.8 fps. Both used the same pilot from ink41. These are local end-of-run samples. Use [the optimized lab](http://127.0.0.1:8942/lamp-1314/review-starts.html?start=ward-phone) for a visual check. Run `scripts/play/beckford-canvas.mjs` with `--canvas` to compare three successive poses with a fresh room and unculled actor spans. Watch1501 compared seven room meshes and 45 actor pieces. All three color and depth buffers matched exactly. Recheck after changing lamp, table shadows, clothing or hair.

At [Beckford](http://127.0.0.1:8942/review/#night-launch), choose **Three crews** and **Answer the infirmary**. Listen for the same officer who called abandon ship. Check the meter during a pause in her speech. Try assigning the cook to the drying room. Ask for the report again, then choose the quiet room. The cord should settle with both ends fixed. Reload and check that the lamp and first cord stay connected. Finish the calls and **Call the mate**. Return to Van Esch, inspect the stone and check the lab line that was interrupted.

Use an unmodified `beckford.json` from `--hearth-escape boats` or `--hearth-escape lane`. Set `AMBER_PILOT` to that export and run `scripts/play/night-launch.mjs` with the compiled play driver. Use `WARD_TOUCH=1` for taps. On game 6deee77898b9, Watch1480 used a desktop viewport, Watch1481 used 390 × 844, Watch1482 reached the lab without patients, and Watch1483 used 844 × 390. The scenario waits for the actual voice keys, misroutes a call, replays the report, hangs up, resumes, reloads after the first connection and checks the saved transfer. Test a physical phone separately. The earlier Canvas run on game 2 of the local build series completed at just 8.9 fps alongside other flights. Review its performance in isolation.

## The brass hooks

At [the Hearth investigation](http://127.0.0.1:8942/review/#brass-hooks) choose the highlighted pilot. Begin with either watch copy and select **Examine the watch sheet**. Leave after one line. Reopen the plan and check that the same mark remains. Try another surviving cruiser before matching the order. Give Kade the whole order or tear off the name. Open the hook and rotate it with the arrow keys, buttons or a drag. Read the note on the reverse and return to the flight plan.

For a repeatable check use a Chapter Four private-plan.json from `--hearth-ledger` with a surviving Greyfin and relief register. Set `AMBER_PILOT` to the file and run `scripts/play/brass-hooks.mjs` through the play driver. Set `RAIL_TOUCH=1` for taps. Keep the outputs separate. Watch1455, 1456, 1457 and 1458 cover desktop drag, portrait and landscape touch emulation, and Canvas. All four ran on 8a49935b3b46. In one pilot Greyfin came back at 68 percent and the signature was torn off. In the other she returned at 66 percent and Rook passed on the name. The reverse stamp survived the subsequent ticket and ladder interviews, including the first pilot’s refusal and return. The Selvedge callback has automated dialogue coverage. It still needs review on an earned flight.

## The third eyelet

[Start at Strider’s table](http://127.0.0.1:8942/review/#third-eyelet) on game 80ab06c19edc. Choose **Ask about the shoes**. Try the left shoe and the first hole on the right. Leave for the concourse and return. Check the last mark and the spoken clue. Choose the third ring on the right. The sketch should circle it without showing the colour of the cord. Check both answers, the pilot log and the offer of a berth.

For a fresh run, use an exported canteen checkpoint from a pilot who listened to the three clocks. Repeat with a pilot who challenged the patrol and has no trace. The script sends the drawing on the first path and keeps the pencil on the second. It checks the audio clocks, hit tests the choices and exports the question, the missed mark and the departure. For touch, set EYELET_TOUCH=1 and give the driver 390 × 844 and 844 × 390 in separate output directories.

```sh
AMBER_PILOT="$canteen" node "$build/scripts/play-driver.mjs" --scenario scripts/play/third-eyelet.mjs --max-seconds 130 --output "$output"
```

Watch1433 through Watch1435 passed all three layouts in Chrome. Watch1436 used the five links in the studio to check their saved decisions. The later answers and family letter are covered in tests/third-eyelet.test.mjs. Check the full return to Hearth and the performances in person.

## Willow Reach and Copper Reach

[Play either visit](http://127.0.0.1:8942/review/#weigh-house) on this Mac. Watch1427 opened the two market saves, the cup, Kade’s meeting and the in-flight detour on 8cf6e225e4d1. For the whole sequence see [Milo’s clearance](CAMPAIGN-REBUILD.md#milos-clearance-and-the-weigh-house). Watch1402 and Watch1403 flew the detours on c68c93bf08b5, including buttons, chart, docking, notebook rotation, both incorrect counts, fare and the meeting. Times were 182 and 186 seconds. Check the cup’s dent and return stamp from both sides on WebGL and the Canvas fallback. In the portrait run check the unfolded tickets fit side by side. Confirm the second course leads to Copper Reach. The market must not remain selected on the map after docking.

## The first turn

[Choose one of four pilots](http://127.0.0.1:8942/review/#first-turn). Select the highlighted start. For the complete conversation begin with Nell’s ledger, then ask about her father and the houses. The direct [flight invitation](http://127.0.0.1:8942/turn-95ff/review-starts.html?start=fenn-flight) lets you skip to the circuit.

Use **Launch with Merrit** at the bar. The general Launch button leaves the offer open. Use **O** on Merrit, **F4** to match him, **O** when warm and **F3** after his final call. On touch use Scan, Formation, Scan and Dock under Controls → Nav. Try taking manual control, falling back past 310 m, and coming back into range. Each second in company adds one mark. Check the money changes once on landing and that the ledger survives a reload. Compare the newspaper and private appeal replies.

```sh
AMBER_PILOT=dist/review/settle-berth/checkpoints/berth-paid.json node scripts/play-driver.mjs --scenario scripts/play/fenn-flight.mjs --output dist/review/first-turn
AMBER_PILOT=dist/review/private-berth/checkpoints/berth-paid.json FENN_TOUCH=1 node scripts/play-driver.mjs --scenario scripts/play/fenn-flight.mjs --width 390 --height 844 --output dist/review/first-turn-touch
```

Use a separate build as described in the handoff. [How to obtain the pilots](CAMPAIGN-REBUILD.md#one-berth-two-tugs). Watch1389 and Watch1390 took about 67 s each on game 95ff2e36d733, advancing the conversation as soon as the voice clock moved. At ten seconds in company Merrit was 91 m ahead on both runs. The angle between the nose and his marker was about 11°. The earlier portrait capture had put him aft. Both returned to the bar with 27,438 cr, up 420. Watch1392 checked the four gallery links. To check Kade’s invitation, use --berth-inquiry again on each home.json pilot. Both branches reached it in 34 s with 27,438 cr, the original decision and 24 marks on file. Touch emulation and playback clocks leave the physical phone and voice performances for personal review.

## Who flew past today?

The [postcard review](http://127.0.0.1:8942/review/#letter) has five independent starts. The flight driver uses the pilot saved after filing a successful weather archive. Supply your own path to that receipt. Run with `PLAIN_CARD=1` for the other ending. Omit `POST_LANES` for direct F3 flight.

```sh
AMBER_PILOT=dist/review/dec12-weather5/checkpoints/last.json POST_LANES=1 node scripts/play-driver.mjs --scenario scripts/play/postcard.mjs --max-seconds 900 --output dist/review/check-postcard
```

Check Haro’s response to the drawing, Bess’s answer, the actual audio clock and the credit balance. Reload the reply from Foundry, launch, select Foundry in Nav and scan within 700 m. A scan farther out should leave the paper blank. Select Hearth in Nav and take the lanes home. Reopen the pilot log after delivery and compare the ink with the first scan. Opening the Nav panel and then changing the target must invalidate the earlier dock button.

For a touch replay set `POST_TOUCH=1 POST_LANES=1`, use the reply saved at Foundry as the pilot and pass `--width 390 --height 844`. Watch1366 took 136 seconds to stamp and return via the lanes. The driver taps Nav and Scan. Check that accepting work hides the postal controls and the unfinished leg becomes selectable again afterward.

## Two places

The [local counter review](http://127.0.0.1:8942/review/#two-places) offers the first conversation, both slips and two independent return visits. Start with a docked pilot at Verdant Reach after the tug inquiry, with no active assignment or supper booking. Use separate output directories for each run.

```sh
AMBER_PILOT=dist/review/dec12-nell9/checkpoints/berth-paid.json node scripts/play-driver.mjs --scenario scripts/play/verdant-counter.mjs --output dist/review/check-quiet
AMBER_PILOT=dist/review/dec12-nell6/checkpoints/berth-paid.json SUPPER_TABLE=music SUPPER_TOUCH=1 node scripts/play-driver.mjs --scenario scripts/play/verdant-counter.mjs --width 390 --height 844 --output dist/review/check-band
```

Try both wrong times before booking. Make sure the whole slip and three choices fit after Back to Kit. Check the kitchen phone offers no paid work. Change tabs and reload to check that supper has yet to happen. Launch and dock again. Listen to all three accounts and compare the log. Watch1367 and Watch1368 made those flights, then Watch1370 checked the four linked pilots and the actual recorded voice clock. Kit can greet Rook and mention Nell’s clock before discussing the table. Allow time for the whole queue.

## The homeward escort

The [private Juniper review](http://127.0.0.1:8942/review/#ward) includes five starts on game f39cbbec440f. In [Cover Ward](http://127.0.0.1:8942/ward-f39c/review-starts.html?start=ward-junction) press N to select his pursuer if you have another target. The first shot marks Retrieval Two, then Four. The two remaining contacts are after the prisoner. Check that a second attempt comes back to the same fight. Watch1378 checked all five links and both recordings of Haro’s answer.

Run the campaign driver on the stamped delivery (`complete.json` from the postcard run) with `--chapters 2 --ashby-question windows --checkpoint-every-step`. Keep the pilot’s own equipment. The local run took 25 minutes and 45 seconds including the complete handover. Use a separate output for each replay.

* Start again at `chapter-02-defend.json` and pass `--until-reach-clear` to fly through the damage report. Check the ledger for friendly fire and the update to the next assignment. The earlier run lost Rook during this report.
* Start at `chapter-02-step-05.json` to check Slate’s reaction to crossfire with the pod aboard. At step 6 follow Ward to the junction. The HUD should give his hull percentage and the name of his pursuer even while the console carries a warning. Watch the amber reading turn red at 35%. Let the pilot choose a different target and check that the marker remains on Ward’s pursuer.
* Start `scripts/play/postcard.mjs` with `POST_LANES=1` on the pilot docked after the handover. The driver plots an ordinary departure from the local map. Watch1375 took 128 seconds to reach Haro from the battleship. Watch1376 flew from Hearth with a plain card in the same time. Both played Haro’s reply without changing credits or the ships on the drawing.

For the failure path, let the test fly with Ward from the Meridian side of the gate, join the lane and withhold cover at the exit. It exports an unmodified pilot at first contact as `junction.json`. Supply that file as the next input to go directly to the fight.

```sh
AMBER_PILOT=dist/review/dec12-ink1/checkpoints/chapter-02-step-06.json node scripts/play-driver.mjs --scenario scripts/play/juniper-escort.mjs --width 390 --height 844 --max-seconds 315 --output dist/review/check-junction
```

## Follow the mailboat

[Watch the bank](http://127.0.0.1:8942/review/#mailboat) or [join Night Sort](http://127.0.0.1:8942/sweep-81be/review-starts.html?start=mailboat). Choose Night Sort, press P to hail Ira Noll and F4 to join formation. The pilot starts 230 m from a working tender on the Hearth circuit. For a second angle, [look astern](http://127.0.0.1:8942/sweep-81be/review-starts.html?start=astern) and hold V as soon as flight opens. The green corners should frame the ship through the pass. Releasing V should keep the selection.

To repeat, use a Waylark pilot returning from the Hearth pressure survey with the dispatch still pending. The scenarios move the observer and select the actual mailboat. Leave its route, lighting, speed and passenger dialogue alone. Run the driver from a clean compiled game with the current driver copied into its scripts directory. Use a fresh output directory for every take.

```sh
export AMBER_PILOT=/path/to/chapter-02-step-02.json
node "$build/scripts/play-driver.mjs" --scenario scripts/play/mailboat-hull.mjs --output /tmp/rook-hull
node "$build/scripts/play-driver.mjs" --scenario scripts/play/mailboat-aft.mjs --output /tmp/rook-astern
node "$build/scripts/play-driver.mjs" --scenario scripts/play/mailboat-lock.mjs --canvas --output /tmp/rook-fallback
TRACK_MAILBOAT=1 node "$build/scripts/play-driver.mjs" --scenario scripts/play/record-launch.mjs --output /tmp/rook-moving
```

Repeat with `--width 390 --height 844`. The silent movie begins after placing the observer. The observer files `abeam.json` and `astern.json` are private practice starts. Supply `post:track` to the private chooser to select the tender on load. Never publish pilots with Pages.

Compare the four inspection views against `assets/art/contact-hauler.webp`. Check case colours, catches, cabin glazing, fixed mounting pads, pipes and drive spacing. The studio divider compares two actual flights. The painted illustration sets the detail target. The model still needs review against it.

The bank check samples the projected gold hull behind the Waylark instruments against the current ship position, including frames between background scans. Aft checks count green pixels at each corner on both output layers. On the review Mac, the development Canvas renderer averaged 33.5 fps during a 5.5 s formation pass after the change to distant object rendering. The previous private build averaged 9.8 fps. Device and scene matter. Check dense station approaches and phones separately.

## Cedar Anchor survey

Use [Orla’s shift](http://127.0.0.1:8942/review/#winter) for the full trip or review the last relay and the two endings separately. For a repeatable run start at the first Cedar arrival after Edda’s invitation. Keep the normal save slots separate from the temporary pilot.

```sh
AMBER_PILOT=/path/to/cedar-berth.json node "$build/scripts/play-driver.mjs" --scenario scripts/play/cedar-winter.mjs --max-seconds 1000 --output /tmp/rook-survey
AMBER_PILOT=/tmp/rook-survey/bench.json WINTER_USE=solid node "$build/scripts/play-driver.mjs" --scenario scripts/play/cedar-winter.mjs --width 390 --height 844 --output /tmp/rook-solid
AMBER_PILOT=/path/to/cedar-berth.json node "$build/scripts/play-driver.mjs" --scenario scripts/play/anchor-guest-voices.mjs --output /tmp/rook-guest-voices
```

To compare the same choice before and after the siblings have heard from one another, choose **Teach 12 apprentices** first from [A place at the bench](http://127.0.0.1:8942/review-starts.html?start=bench), then from [Edda’s spoon](http://127.0.0.1:8942/review-starts.html?start=spoon). Wait for Uli to finish before inspecting the ring. Only the second pilot should hear about the dents. The solid ring has no spoon line for either pilot.

```sh
AMBER_RETURN=siblings AMBER_PILOT=/path/to/sibling.json node "$build/scripts/play-driver.mjs" --scenario scripts/play/amber-route.mjs --max-seconds 1000 --output /tmp/rook-return
AMBER_PILOT=/tmp/rook-return/cedar-family.json node "$build/scripts/play-driver.mjs" --scenario scripts/play/cedar-winter.mjs --max-seconds 1000 --output /tmp/rook-family
WINTER_HULL=waylark WINTER_USE=solid AMBER_PILOT=/tmp/rook-survey/accepted.json node "$build/scripts/play-driver.mjs" --scenario scripts/play/cedar-winter.mjs --max-seconds 1000 --output /tmp/rook-waylark
```

Watch1097 returned from Sable via the Aster hole in 294 seconds with the family answer, cargo and credits unchanged. Watch1104 flew the Kestrel survey in 453 seconds including the commission, both rejected readings and Uli’s second recording. Hull fell from 375 to 276. Watch1107 sold five excess canisters for 1,000 credits and exchanged the Kestrel at Cedar. From the accepted order through inspection of the solid ring, the Waylark took 398 seconds and went from 241 hull to 151. Neither pilot spent a canister in flight. For a short launch check, use `WINTER_STOP=release` with the resulting `waylark.json`.

Watch1123 and Watch1124 caught the earlier shortage story returning on both endings, which displaced an older log entry. Check both the text and the audio queue on returning to Orla. The commission itself tells her story even when she is offering an introduction that shift. Watch1128–1130 passed on those same two pilots and the Waylark after the fix. The tests retain the complete log comparison.

The first trip took 458 seconds including the two rejected traces and the apprentice ending. Set `WINTER_STOP=accepted` to check just the offer or `WINTER_STOP=read-6` for the last scan. The voice check expects Yves to refuse and Sol to have an affordable introduction. It verifies the media playheads, Stop, Replay and one debit.

Run `scripts/play/cedar-homecoming.mjs` with `AMBER_PILOT` set to each resulting `school.json` and `solid.json`. The check returns to the bar, finds Orla and Ren on their shifts, checks their recorded responses and verifies that the ring, previous story, credits and standing are intact. This Kestrel has −61.25 standing with Ren’s yard. Her refusal is appropriate. For the alternative, use a friendly pilot or set only the yard standing to zero in a disposable fixture. Keep staged saves out of the earned flight gallery.

## The night cylinder

Open [the private review](http://127.0.0.1:8942/review/#cylinder) and choose the highlighted pilot. Ask Uli about the clockwork at **Two lengths of pipe**. Choose **Let Uli finish the cylinder** and check that Rook can carry it straight to Edda. To exercise the optional mechanism on a separate run, open **Set the pins yourself**, match the rows to Rook’s notes and let him hear it. Continue after changing three pins. Try Stop during the exchange. No verdict should arrive after Stop. For the final choice, start at **Back at Sable** and talk to Edda. The class adds spoons to the recording. Only **Play cylinder** drives the actual mechanism.

Use a real Cedar pilot after both the wedding and the reply to Edda. The route below uses the Aster hole and flies the last leg in real time. Each output directory must be new.

```sh
export AMBER_RETURN=cylinder
AMBER_PILOT=/path/to/school.json node "$build/scripts/play-driver.mjs" --scenario scripts/play/amber-route.mjs --output /tmp/rook-pins
AMBER_PILOT=/tmp/rook-pins/carry.json CYLINDER_FLY=1 node "$build/scripts/play-driver.mjs" --scenario scripts/play/amber-route.mjs --max-seconds 1000 --output /tmp/rook-pipes
AMBER_PILOT=/tmp/rook-pipes/decision.json CYLINDER_END=kept node "$build/scripts/play-driver.mjs" --scenario scripts/play/amber-route.mjs --width 390 --height 844 --output /tmp/rook-private
unset AMBER_RETURN
```

Watch1151 took the invitation pilot through the full Cedar survey and heard the extra line at 441 seconds. Watch1154 flew back to Edda with the fitted player. Watch1156–1158 and 1160 exercised the bench, including Canvas and portrait. Watch1161 and 1162 replayed the same earned arrival through both endings on bf7da1c2831cecc3. Check that Continue restores the question, credits and mission stay fixed, and the notebook offers the class only after sharing.

For an independent campaign history, use `AMBER_RETURN=cedar` with the same amber-route scenario and a pardoned pilot at Hearth. Watch1155 brought the signed slip pilot from Hearth to Cedar in 396 seconds, passing both gates. Use its cedar-survey.json for the survey driver. Watch1163 finished all three readings and the apprentice choice in 399 seconds. The Lintel returned with 401 hull and 80,839 credits. This pilot had never exchanged knocks with Edda, so Uli had no spoon line.

## Heartwater pursuit capture

The capture pilot used to fly directly between the platforms and lodge in the gantry. The second timer expired and restored the earlier watch before the pursuit. Run `node scripts/generate-previews.mjs --playable --only heron-pursuit,heron-wheelhouse,heron-escort,yard-watch --output /tmp/rook-heron-check` into a new directory. Verify boarding, departure and convoy. In the final pursuit look for four pursuers, the marked contact and a live bolt. The climb over the frame changes the capture pilot’s route only. Keep the checkpoint and time limit active. This reproduced twice before the change and passed on both the development and release games afterward.

## Keeping a recording and a playable build together

Use a fresh output directory for each private review. This command compiles the game once, opens it in the capture browser and retains that same copy with the recordings. It takes a comma-separated list of registered gallery names. Use the full publication workflow for GitHub Pages.

```sh
node scripts/generate-previews.mjs --playable --only copperfield-surface-launch,ember-rest-surface-launch,sable-departure --output /tmp/rook-departures
node scripts/play/review-starts.mjs /tmp/rook-departures /tmp/starts.json
```

The second command adds the local chooser from the manifest described below. Run it only on the private copy. It checks the SHA-256 hashes in `previews/captures.json` against the game, its assets and each recorded file before adding pilots. Serve the directory locally and use its own `previews/` URLs for movies. Rebuild into a new directory when any inputs change. The recorder also checks the rendered harbor at three seconds and 5.5 seconds. Both samples must differ from the flat waterfront and the second camera must be higher.

## Reviewing an earned pilot without changing regular saves

The chooser generator also writes `review-landscape.html` in the private build. Give it the same `?start=` value as `review-starts.html`. Change between 667 × 275, 667 × 375 and 844 × 390 while playing. Each button resizes the same game instance, so a reset of the pilot or a missed control is a bug. The small frame shows desktop Chrome with room taken up by browser bars. Use a phone for touch, tilt, calls and rotation.

Build a separate private copy and select checkpoints from actual flights. Give the generator a local JSON array. Each entry needs a title, a short note and a path to a pilot export. An optional action can open a station tab on arrival. To link to a particular button, supply a unique lowercase ID and open `/review-starts.html?start=pool` with that ID. The page scrolls to the button and waits for the reviewer to choose.

```json
[{"id":"pool","title":"The first length","note":"Read the lamps and try a wrong answer.","file":"/tmp/amber-class/sable.json","action":"dock:bar"}]
```

```sh
node scripts/build.mjs --output /tmp/rook-private
node scripts/play/review-starts.mjs /tmp/rook-private /tmp/starts.json
server="$PWD/scripts/previews/static-server.mjs"
(cd /tmp/rook-private && node "$server" 8942)
```

Run the server from the private build directory, passing the absolute path to the server script in the checkout. Open /review-starts.html. The chooser supplies an in-memory store to this page and calls the regular slot loader. Refresh to discard the temporary flight. **Never deploy this output.** It embeds the selected private pilots. The ordinary build and preview generators do not call this tool.

The chooser shows the build ID from the game bundle. The review generator checks that the script matches the ID and pins its complete SHA-256 digest in the private page. If the page asks for a refresh, reload it. If the warning persists, regenerate the chooser against the build being served.

Check all links with the same manifest. The driver launches a fresh profile, opens each pilot, checks the chosen station and ship identity, captures the game and verifies the ordinary slots remain unchanged on return.

```sh
mkdir -p /tmp/rook-private/scripts/previews
cp scripts/previews/static-server.mjs /tmp/rook-private/scripts/previews/
cp scripts/play-driver.mjs /tmp/rook-private/scripts/
REVIEW_MANIFEST=/tmp/starts.json node /tmp/rook-private/scripts/play-driver.mjs --scenario scripts/play/check-review-starts.mjs --output /tmp/rook-start-check
```

## Sable Anchor at ignition

For the dark shapes in the Canvas side panes, run [lens-liner.mjs](../scripts/play/lens-liner.mjs) in the compiled play driver with `--canvas --width 1280 --height 800` and the same Sable pilot. This is a separate geometry test. It draws the same launch instant twice, suppressing only the station’s parent rock in the second draw, then restores the normal scene. The stone is behind steel at that instant, so the upper 55 percent of the frame should be unchanged. The shorter second collar uses a copy of the pilot staged at the neighboring berth. Use the normal unmodified launch for footage.

For the README clip run `node scripts/generate-previews.mjs --only sable-departure --output /tmp/rook-sable-preview`. The recipe starts a fresh Free Flight Kestrel with visiting clearance at the freight collar and presses Launch. It checks the camera, forward velocity and transition cover on every frame, samples visible ink during each projector phase and checks the station tag after control returns. The audio comes from a second pass through the same launch with the game mixer. The Pages capture regenerates this footage on each release.

Start from a Kestrel Expedition moored at Sable Anchor with a working projector. Set `AMBER_PILOT` to that export. Run [sable-launch.mjs](../scripts/play/sable-launch.mjs) through the compiled driver on desktop and again with `--width 390 --height 844`. Keep the whole departure in frame from ignition until manual control. Watch the major and fine grid wind up, then the labels and wireframes. Sable should be marked aft on the forward glass. Look back after release, then request another approach.

Set `RELAUNCH=1` for a second departure from the same collar after the return. The new power cycle must start facing the exit, with a fresh grid sweep and visible sights before release. Include the Canvas fallback with `--canvas`.

Use the same pilot with [sable-contact.mjs](../scripts/play/sable-contact.mjs). It clicks a forward rock at handoff, holds V to check the reverse bearing and releases V. Look for **Courier Veil fragment** and its range on opposite sides of the brackets, with the amber radiation warning clear of both. A narrow display can omit the neutral caption before selection. The selected rock must stay identified through both changes of view. Compare 1440 × 900 WebGL, 1280 × 800 Canvas and 390 × 844 portrait.

Check the leading arc over the forward pane at 0.8 seconds. Labels start at 2.4 seconds, wireframes at 3.75 and the scan finishes at 5.2. The outlined arrow, station name and **AFT** range should clear the sight and the sill. Confirm that speed is positive as the range increases. On the return, look for **FINAL ALIGN** within six metres of the coupling. At rest the throttle should read zero. The two rows of latch lights close inward with the jaws and turn green with the pressure indicator. Check that the station bearing disappears before it can point behind the pilot at zero metres.

For a silent video use [record-launch.mjs](../scripts/play/record-launch.mjs) in a fresh output directory. This runs the same checks and records the real browser compositor, including the DOM, WebGL scene, glass and inner projector. The driver uses compositor timestamps to preserve elapsed time and requires FFmpeg with libx264 on PATH. It writes `launch.mp4` on success and discards temporary frames. Use the current driver beside the build. For example, from the project root with `AMBER_PILOT` exported, run

```sh
take=$(mktemp -d)
node scripts/build.mjs --output "$take/game"
mkdir -p "$take/game/scripts/previews"
cp scripts/previews/static-server.mjs "$take/game/scripts/previews"/
cp scripts/play-driver.mjs "$take/game/scripts/"
node "$take/game/scripts/play-driver.mjs" --scenario scripts/play/record-launch.mjs --output "$take/review"
```

The default recording stays in the forward seat. Set `LOOK_BACK=1` for a second take that presses V after release. Observe the amber lights between the freight jaws as the ship returns. They turn green at lock. Watch the last two seconds at quarter speed and confirm the controls stay sharp until the concourse appears. A previous camera blend passed through the asteroid after the midpoint screenshot. The latch check now samples the final stroke too.

For the bank and return through the lower switch panel use the same docked pilot. Set `BANK_TURN=1` for a fresh bank.mp4, or `LOOK_BACK=1 RELAUNCH=1` for a full round trip in launch.mp4. Always use a new output path. The bank stays on the same contact for a moment to show the wireframe. It finishes when the label returns to the clear pane. Check the phone layout separately with `--width 390 --height 844`.

Keep pilot exports and private review takes local. For publication regenerate registered media with the preview workflow.

Run [lens-decks.mjs](../scripts/play/lens-decks.mjs) with the same Sable export to inspect the occupied terraces at Sable and Ivory Anchor. After a real launch, the script stages a rear view off each terrace and lets the flight clock run. Compare A-west to A-shift. One or more ground-floor rooms should change occupancy independently. Look across both tiers of blue glass and the panes beneath. Neither the service pipes nor a connecting walkway should cross the windows.

The Veil should remain visible even from the clear berth. Check that the sky keeps its blue filaments as radiation begins. The scripted run samples transmission through release, then returns to the same collar. Repeat with `--canvas` for the fallback renderer.

For the two small craft berths, keep the same export and use [sable-gallery.mjs](../scripts/play/sable-gallery.mjs) once with `SABLE_SLOT=0` and once with `SABLE_SLOT=1`. This stages a Waylark and its berth. Launch, the shutter motion, travel and the look back use game controls and the flight clock. Look for an open path between guide lights and a lined opening under the freight collar. Keep these staged inspections separate from campaign evidence.

Run [sable-lock.mjs](../scripts/play/sable-lock.mjs) with the same pilot. This is a staged framing check. After the launch the driver positions the pilot at four known offsets from the berth. It counts mint pixels in each bracket corner. All four must appear on the inner hologram, including over the center readout, with no duplicate on the underlying windshield. Check the emergency sight over the same readout after a hit. In portrait mode the side pillar may sit outside the viewport.

The first 390 × 844 Kestrel check on 54b81d481b71e188 caught two missing upper corners over the raised throttle trays. The canopy art alone had clear glass there. On 206ad724aa310516 the portrait projector includes the same castings that support the switches. Watch1049 and 1050 counted 66/66/66/66 pixels in WebGL and 40/42/40/40 in Canvas at the sill. Watch1051 and 1052 checked desktop. All four placements passed in all four runs. The fallback reported low frame rates of 19.7 fps in portrait and 15.1 fps at 1440 × 900. WebGL ran at about 60 fps. [Compare the brackets](http://127.0.0.1:8942/review/#targeting) on the review Mac.

For a repeatable timing comparison, add `SABLE_TIMING=1` to the same command. The driver measures 6.5 seconds after release and 5.7 seconds facing the station at the pillar. The second position is staged. Use a single browser, keep viewport and renderer fixed, and compare both labelled rates in the log. A single end-of-run number can hide the slower direction.

The initial CPU profile at 1440 × 900 on Canvas showed 45.6 fps outbound and 13.3 fps facing the station. The next trace counted 4,407 individual mesh repaints in three seconds, mostly small field rocks. The cold and warm banks of the cloud illuminate these continuously, so a cache keyed only by geometry would show incorrect lighting. Four private experiments checked offscreen tile rejection, direct canvas copies, bypassing tiles for mining debris and separate storage for repeated fittings. All were around 15–16 fps facing the station. Those four experiments were discarded.

### Anchor stations in Canvas

The [local comparison](http://127.0.0.1:8942/review/#terraces) offers five views in three renderers. The earlier Canvas frames are Watch1079, current Canvas Watch1082 and WebGL Watch1089. All three use [lens-decks.mjs](../scripts/play/lens-decks.mjs). The camera faces the same terraces, with room and weather clocks still running. The close positions are staged after the launch. For a continuous approach use the regular launch and F3 route above.

The final station build a4eceef869afcbed kept the four lock corners, rear seat, live lights and both clear launch shafts. The following rates are frames per second in Chrome on the review Mac. Portrait uses a resized browser. Test a physical phone separately.

| Build and viewport | Outbound | Station at pillar |
| --- | ---: | ---: |
| Before · 1440 × 900 Canvas · Watch1068 | 46.2 | 12.7 |
| Four samples per pixel · 1440 × 900 Canvas · Watch1073 | 60 | 29.4 |
| With rock and metal textures · 1440 × 900 Canvas · Watch1083 | 60 | 27.7 |
| With textures · 390 × 844 Canvas · Watch1087 | 60 | 35.5 |

The fallback still warns on the desktop approach. Dense groups now draw in small patches with four coverage samples per pixel. Cached fittings, live lights, transparent surfaces, projected textures and clipped polygons retain their places in the depth order. The same station geometry supplies the shadows and docking surfaces. Use [sable-patches.mjs](../scripts/play/sable-patches.mjs) with `--canvas` and the Sable pilot. During calm and bright weather this paints each group a second time with the path painter. Compare colour deviation and missing or extra solid pixels in both groups. The new surface covers cracks between triangles, so partial coverage differs from the original.

The first rock wrap projected some cliffs almost edge on. The lowest projected area ratio at Sable was 0.00033. Mapping against each triangle’s geometric plane raised that to 0.588 at Sable and 0.580 at Ivory. The deck panels follow the three gallery frames. Windows and light fittings keep their emissive colours. Keep the bore unwrap intact when adding new art. Run `node --test tests/canvas-patches.test.mjs tests/lens-bases.test.mjs` for the raster, projection and lamp checks.

Repeat the lock check with `--width 2560 --height 1440`. Check the tag, range, four corners and the sight against the same positions at 1440 × 900. Count the lit corners in the composited projector layer. The window and the metal should each carry their part of the same lock. Verify the click target at the bracket edge as well as at its center.

For a waypoint, point `AMBER_PILOT` at `veil-approach.json` and use [waypoint-glass.mjs](../scripts/play/waypoint-glass.mjs). The pilot pitches up until the same violet diamond falls over the radio. The diamond should stay on the bearing and the label and range should move to the nearest clear pane. The check samples actual pixels on both sides of the cockpit mask. Repeat in portrait and Canvas.

## Two harbor departures

[late-skyline.mjs](../scripts/play/late-skyline.mjs) withholds the decoded distant image at each harbor and restores it 2.4 seconds into the climb. The first flight should stay on the original projection through the 5.35 second sample, even after the image becomes available. The next launch should use the layered skyline again. This simulates late image availability independently of connection speed. Watch1044 completed all four launches on 54b81d481b71e188.

Run [surface-launch.mjs](../scripts/play/surface-launch.mjs) against a fresh build on desktop, in portrait at `--width 390 --height 844`, and with `--canvas`. Each pass starts a new Free Flight pilot on the expanded Copperfield and Ember Rest pads and presses Launch. Keep each run’s `seat`, `power`, `lift`, `raster`, `climb`, `cloud`, `ring` and `flight` captures together.

Watch the short lights along the lip and the revolving lens out on the breakwater. During lift, the nearer lamps should drop faster than the beacon. The open trusses belong to Copperfield and the tapered pylons to Ember Rest. Portrait crops out the outer posts. The same cockpit should stay visible throughout.

At Copperfield, look to the right of the warehouse boat for the lattice crane. At Ember Rest, look below the hotel entrance for two ferry shelters and their low footbridge. The outer buildings still use the painted skyline. Compare the first two seconds against that skyline. As the pilot rises, each vessel, its wake and its reflection should move together. Check that the water stops at the foot of the far quay.

On the fresh Copperfield pilot, watch for the Nachtwind crossing the climb path at about 5.4 seconds. Its civilian transponder should show the ship name, range and brackets enclosing the bow. The distance follows the moving pilot. Check that the grid comes on before the tag, that the tag leaves with the aircraft, and that orbital targets take over beyond the clouds. Other pilots can catch gaps in the service timetable.

The driver reports `corners` and `caption` at the climb. It samples live windshield pixels after the raster pass. Within the viewport, expect four lit corners and more than 40 bright caption pixels. An aircraft outside the viewport has no bracket. Inspect the finished cockpit captures as well, since the pilot's seat or a dark transition could still cover a functioning projection.

Compare the `resort-seat` captures at desktop width. The taper on the right should show the service lines, splice collars and seams. In Canvas the texture repeats at 0.73 tiles per metre and uses a filtered tile for the distant shaft. The open lens should stay bright when the housing turns. Check it over several frames, because the two shorter lights alternate.

At orbital lock the selected shutters should already be open on an uninterrupted ascent. The ship carries its climb speed into the corridor and slows to 35 m/s by the time the pilot takes control. Skip the lift early in a separate pass. The ship should wait if the selected bay has yet to open. The [departure tests](../tests/copperfield-landing.test.mjs) cover both paths, including Continue.

## A dark windshield at Brass Spire

Use an earned chapter nine `arch-signed.json` from Onda’s table with the copied chart. Run [onda-bearing.mjs](../scripts/play/onda-bearing.mjs) with `AMBER_PILOT` pointing to that export. For a pilot with a failed projector, the script checks the cost, opens **Repair HUD** and pays for the hull and projector before departure. Keep separate captures for each pilot. Repeat at `--width 390 --height 844` and with `--canvas`.

On launch the grid must start before any names. Check the amber **ONDA 091°** against the moving compass. The fixed heading comes from the two recorded chart positions. The target arrow points at the actual passage from the ship’s current position. Its name and range should stay together on the nearest clear pane even when a freighter passes the post. F3 turns the ship. The course mark should slide toward the centre without losing the target. Also launch an unserviced copy by hand. A failed projector leaves the glass dark, with the warning on the instrument panel. Reopen the original export before testing service again.

## Yae’s reply at Brass Spire

Run [lift-reply.mjs](../scripts/play/lift-reply.mjs) with `AMBER_PILOT` pointing to a Chapter 9 `cedar-supper.json` where Kaoru returned and Aki is missing. Repeat with `--width 390 --height 844` and with a pilot saved before the rescue stamp was added. In **Pilot log → The Meridian Folio**, read Yae’s reply. It should come into view immediately. Scroll up to read Onda’s five names and Rook’s continuation in order, side by side on wide paper and one after the other on narrow paper. Only Kaoru should be stamped rescued. Back returns to the log without changing the history.

## Optional launch cameras

Set `AMBER_PILOT` to `plasma-deck.json` from Chapter 12’s `--watch-mess lintel`. Run [night-ferry-launch.mjs](../scripts/play/night-ferry-launch.mjs) at desktop width and at `--width 390 --height 844`. Stay on the controls after the shutters part. The carrier tag should move aft, the ship should settle to idle and the cockpit should stay visible as the crew takes bearings. Check **Controls → Ship → Night Ferry camera** and **Return to flight** before the flank call. Opening the relay late should join the live shot. The call and the carrier departure continue on either view.

Repeat the check for the launch cameras at Hearth with Ward, Wager on the way to the grid, Greyhaven with Kade and Riveter in formation with Otto. Listen for dialogue and check that formation and course orders still take effect without opening the relay. The start line and finish line at Wager have separate broadcasts.

## The ventral hatch and the family letter

Use the pilot from Chapter 11’s `--recovery-report`. Set `AMBER_PILOT` to `recovery-complete.json` and run [night-ferry-launch.mjs](../scripts/play/night-ferry-launch.mjs). Watch the two striped seals part and six leaves stack on each side. Both rows of lights should slide out of sight. The first two frames should have zero speed. The pilot should see the grid come up against the stars, then the carrier bearing and the wire scan. There should be no exterior camera or backwards movement.

Fly to Hearth with `--chapters 12 --greyfin-letter cap`. Set `AMBER_PILOT` to the resulting `letter-open.json`. Run [greyfin-copy.mjs](../scripts/play/greyfin-copy.mjs) with `GREYFIN_REPLY=cap` at desktop width, then with `GREYFIN_REPLY=clock` and `--width 390 --height 844`. The letter stays folded across the middle of the paper. After choosing a memory, check the blue copy and select **Read in pilot log**. The entry should open at the correct page. Escape should return to the station without asking for a second reply.

## Greyfin’s last call

Resume the earned Chapter 11 `outbound-sacrifice.json` with `--ward-outbound`. Repeat with `--viewport 390x844`. Greyfin should be visible from Kade’s first words. Watch for the slow move toward the bridge during the roll call. Greyfin’s bow should point right before and after the cut to the wide shot. Keep both ships visible as the gap closes, then follow the stern as it drifts clear. Check that the pilot regains control without a camera flight across the battlefield. On another run, choose **Return to flight** early and listen for the rest of the call.

## The visitors’ entrance

Fly from `prison-arrival.json` with `--prison-inbound`. At the end of Go To, both ships should point into the entrance, with Kade about 54 m ahead of Rook. Check the sockets around the pressure seal and the direction of the guidance lights. Run [visitors-lock.mjs](../scripts/play/visitors-lock.mjs) with `AMBER_PILOT` set to the resulting `prison-landing.json`. One F3 request while Kade is entering should queue Rook and admit the ship after Kade docks.

## Kade’s transmission

Run [collector-scope.mjs](../scripts/play/collector-scope.mjs) with `AMBER_PILOT` set to a fresh `receiver-challenge.json` from Chapter 11. Watch the upper dish in the starboard target display during Kade’s call. It should hold, turn and settle. The range should stay visible and match the selected marker. After the call the normal instrument should have all its space back. Reload during the turn to verify that the same pose returns.

## Lantern Reach

Use Chapter 11 `badlands-berth.json` and `--badlands-watch`. Press F3 to take the lower lock. Strider's line about the washing refers to three illuminated bays above the opening. The clothes move at their hems. Check the reading on the starboard instrument against the projected range while moving, and confirm that the overhead crane rails and side galleries leave room to dock. Continue from `repair-berth.json` with each of `--empty-bunks ticket` and `--empty-bunks aunt`. From `short-passage.json` launch with `--inner-fold` to check the outward view through the same doors.

## The freight lift

Run [amber-berth.mjs](../scripts/play/amber-berth.mjs) with `AMBER_PILOT` pointing to a Chapter 10 `amber-berth.json` from a flight that saved all five interceptors. Press F3 once. While the traffic ahead clears, the central instrument should name each interceptor, count down its own transit and show how many ships remain ahead. The ship should settle facing the door. Check the ironstone and the gallery windows from this position. Leave the controls alone through clearance and verify that the ship docks itself.

## Emil’s reply

Run [weighing-slate.mjs](../scripts/play/weighing-slate.mjs) using `AMBER_PILOT` with each `emil-slate.json` saved after choosing Ask or Stop. Compare the written line with the transcript, including under `--width 390 --height 844`. The room stays audible while the chalk moves. Emil has no voice track. Reduced motion shows the whole line immediately. Forced colors use the original text.

## Forge Vale gate release

With `AMBER_PILOT` set to the Chapter 10 inspector’s `kettle-clear.json`, run [forge-arrival.mjs](../scripts/play/forge-arrival.mjs). The pilot uses F3 to cross. Check that the first frame under manual control carries Marta’s green sight in the remaining mist. The old clearance and the instruction to travel to Forge Vale should both be gone. Marta calls in and the next target becomes the first lane toward Juniper Rest.

## Interrupted lane in Red Mesa

On the return from Cedar Anchor an emergency release left the ship coasting at 60 m/s with the spent entry ring selected. Reopening the lane also allowed a freight ship to hit the pilot from behind at transport speed. The controlled reproduction uses the pilot saved after the jump from Aster. It places the ship at the first relay and disables that transmitter after 55.8 km. This is a staged interruption. The next chart course runs through the game’s flight controller.

Use AMBER_PILOT pointing at Kepler-to-Colorado-crossed.json with [lane-release.mjs](../scripts/play/lane-release.mjs). Check that the drive brakes, the HUD says Manual flight, the pilot retains the destination after Continue and Replot + jump takes the ship through the gate. In a separate 390 × 844 run set AMBER_DISMISS=1 and check that dismissal leaves the ship stopped. The browser run reached Meridian 50 seconds after replotting. The separate traffic replay released an overtaking freighter 1,094 m behind Rook and left the stopped pilot stationary. This recovery applies to plotted independent trips. Scripted ambushes and formation releases keep their own orders.

### Two landings in Copperfield, December 7

Fly the built gate from Eisenmark into Copperfield. Select the entry relay on the Copperfield line and press F3. A Chrome pilot covered 52.5 km through eight relays in 23.84 simulated seconds, then docked at the planetary ring. From Rift-11, the eleven relays to Ember Rest covered 75.0 km in 32.84 seconds. The releases put the two rings 1,388 and 1,125 m away respectively. The WebGL and Canvas pilots each reloaded at 2,500 m/s, kept the exact lane position, velocity and elapsed time, and continued to touchdown. A separate fixture preserved a moon selected by the pilot during the ride. Using cruise engines for the same distances took 98.48 seconds to Copperfield and 138.28 seconds to Ember Rest, with both pilots finishing at full hull.

The source docking points, ring bearings and all 48 physical relays are covered by `tests/copperfield.test.mjs`. It also checks both moon clearances, port and cross-route delivery sites, and the local sky retained by an older airborne save. Both the terrain and the port views have live capture recipes. [Source system and landing ring records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH03/rh03.ini)

### Ship fittings far from the system origin, December 7

At 1280 × 720, draw the live Waylark and its fitted weapons in chase view with the same heading, bank, throttle, lighting and camera offset. Add a short glow and tractor shaft at fixed ship-local coordinates. Translate the ship and camera together. At the test position five Hearth radii out, 3,856 pixels used to change by more than ten channel levels. At `[933307.41,21799.67,-802412.25]` the count reached 13,524. In the repaired WebGL view the two translated frames matched the origin frame byte for byte, including the plume and beam. The buffer test covers a 3 mm offset. The images are in `dist/review/mesh-precision/`. Run the real input scenario with `node scripts/play-driver.mjs --scenario scripts/play/weapon-views.mjs --output dist/review/precision-weapon-flight` to also exercise actual guns and pickups.

### Banking above the atmosphere, December 7

At Hearth, set the chase camera above the northern hemisphere, pitch down 0.26 radians and bank 0.36 radians. The Canvas renderer now samples the sightline to the visible surface, its angle to the local normal and the direction of daylight. Ice, dust, volcanic haze and terrestrial atmosphere follow the same colour table as WebGL. Airless moons retain a hard limb. Gas giants pick up colour from the bands under the sightline. The twin-star map colours the scattered light as well as the surface.

The WebGL and Canvas flight comparison covered altitudes from 12.6 m to 3,360 m. In a 549 × 209 patch of the 42 m altitude capture, the average per-channel difference between the two renderers fell from 58.15 to 11.75 out of 255. Surface texturing and lighting still differ. Recreate a normal HUD frame at 714 m with `node scripts/generate-previews.mjs --only hearth-banked-horizon --output dist/review/orbital-daylight`. Add `--canvas` and change the output directory to photograph the software renderer. [Hearth in a banked chase view](https://infinite8looper.github.io/rook-meridian/previews/hearth-banked-horizon.webp?capture=95f7e57271948a9f)

### Flying past Hearth’s limb, December 7

Use New York free flight in chase view at 1280 × 720. Place the camera on the ray from Hearth in direction `normalize([-0.57,-0.03,-1])`, with the pilot facing +Z. Hold the simulation clock steady and move the camera from 5.00001 to 4.99999 planet radii. Repeat at 3.00001 and 2.99999 radii. The 42 km planet gives 0.84 m between the two positions in each pair. At five radii the old Canvas clip cut off the outer coast. At three radii the switch between unrelated texture grids moved coastlines across the disc.

The current Canvas horizon follows the sphere's projected tangent ellipse. New terrain grid lines grow between existing meridians and parallels. In the same 505 × 475 patch of each pair, the number of pixels with a channel change greater than 10/255 fell from 14,904 to 40 at five radii and from 54,906 to four at three radii. WebGL also showed flickering on the distant limb where the rear hemisphere could occupy the same depth values as the visible side. Culling the rear faces reduced that count from 4,205 to 747 at five radii. View the captures and actual camera coordinates under `dist/review/orbital-limb/`. The analytic regression in `tests/orbital-limb.test.mjs` compares projected points to the tangent rays in portrait and landscape, on and off the optical axis.

### Foundry freight formation, December 5

The starter pilot fought the six Rogues for 194 seconds and received credit for five kills. Covering the escape took 98 seconds and 22.66 km. All three ships arrived and the pilot spent both legs at 67 hull without a death or checkpoint reset. Later in the same flight, the pilot lost all shields and reached 62 hull while defending Kestrel Four. These timings precede the revised Rogue gun profile.

The Foundry gallery photograph checks the four cargo mounts on Alder and the two on each trailer before photographing the cockpit view. WebGL and Canvas both show the staging position outside the entry ring. The 26-view visibility audit returned zero culled first surfaces on 5,308 sampled rays for the smaller ship and 4,378 for the larger one.


### Rift-11 prospecting, December 4

The gate and station pilots used the ship’s normal Go To course to a player chart marker on the far side of the red giant. WebGL reached Glass Dividend with 109.5 of 345 hull points left. Canvas reached One Carat with 43.7 points left. Both fired on the physical wreck and restored their saves before collecting the cargo. One Carat had a foreground rock 53.6 m along the line of fire, with the company ship at 175.8 m. The first shot struck the rock. Each pilot also fractured a live diamond-bearing nodule, restored the uncollected crystal and confirmed one addition to the hold after a second reload. The two live captures show the hunter’s cockpit approach and the company hull inside the notebook.

### Slate prisoner transfer, December 4

Chrome took fresh wide and inspection captures in both WebGL and forced Canvas from game bundle `88a49609c4792dcc`. Each renderer also drew 23 samples along the 17-second shot, from the initial view of the parked ship to the medic releasing the valve. The images changed through the movement and the WebGL error flag stayed clear. This samples poses and visibility. Playback speed on a phone still needs measurement. The software close-up shows an interior depth-order problem at the hangar wall and arm. The physical regression test independently measures the articulated palm against the rotating wheel and checks the needle angle when the cinematic time is restored.

The next Canvas build replaced mesh sorting in this room with a shared depth buffer, perspective-correct textures, minification levels and smooth per-vertex lighting. In a fresh capture from bundle `af13729e7147ae1b`, the bulkhead fixtures, bolts and pressure-panel seams appear in both renderers. The depth test draws two crossing panels in both orders and clips a third across the camera. A 1200 × 750 headless Chrome check measured 15 Canvas render calls at each of five points. The old version’s median varied from 16.5 to 37.4 ms, with 90th-percentile times above five seconds at four points. The new version’s medians were 34.7–39.1 ms and its 90th-percentile times were 35.1–39.4 ms. These are main-thread measurements with a 960 × 600 depth surface on this machine.

When the browser-control host is unavailable, use a dedicated Chrome profile and the dependency-free Node 22 smoke script. Do not point it at a browser containing personal tabs.

Start a preview from the repository (`npm run preview`). In another terminal on macOS:

```sh
'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' --headless=new --user-data-dir=/tmp/rook-visual-qa-chrome --remote-debugging-port=9226 --no-first-run --no-default-browser-check about:blank
```

Then run:

```sh
node scripts/browser-smoke.mjs
```

`ROOK_CDP_URL` and `ROOK_PREVIEW_URL` override the localhost defaults. The script opens and closes its own tab, disables HTTP caching, checks parsed stylesheet rules and full-viewport dimensions, enters Free Flight through the main menu, checks WebGL and actual tractor recovery with a rendered-pixel difference assertion, runs a timed docking approach and opens the ship dealer. It fails on uncaught JavaScript exceptions. The fixture can write a free-flight save in this disposable browser profile.

This caught a stylesheet overwritten with JavaScript that the Node simulation tests missed. The build now also rejects that specific class of corruption. Passing these checks does not establish audio quality, smooth animation, beam visibility or full gameplay parity; inspect those separately.

## Mobile controls

The same smoke command taps the hull diagram and drive readout on the warped center glass, holds boost and lift with two emulated fingers, releases one while checking that the other stays active, rotates to portrait, fires a single standby mount, and changes to the chase HUD. Run it again with `--canvas` to exercise the fallback renderer. Both runs use the normal HUD pointer handlers.

Physical phone checks still include motion permission, neutral calibration in hand, orientation changes during flight and controls within thumb reach. [Mobile work tracker](TASKS.md#mobile-flight)

## Beam and docking observations

Earlier Chrome WebGL captures at 1440 × 900 recorded these flight and docking observations.

- Actual collection removes the loose canister, adds one Scrap Metal unit, and draws a turquoise tether with traveling particles.
- Normal repeated Ionshear firing draws a cyan beam from the ship toward the aim point.
- A controlled four-family fixture renders amber Sunline, cyan Ionshear, violet Lance and green Quarry beams with their respective widths. The spread in this comparison is a QA fixture, not the normal gun mount arrangement.
- Docking samples at the start, midpoint and late approach retain the same ship and station meshes. The handoff cover spans the full viewport. This is not a full-speed animation assessment.

![A cargo pod being recovered by tractor beam](https://infinite8looper.github.io/rook-meridian/previews/tractor-recovery.webp?capture=1cf73fe0fc935111)

![A fitted energy weapon firing from the player’s ship](https://infinite8looper.github.io/rook-meridian/previews/weapon-volley.webp?capture=9777460b0eb43d00)

The cockpit and Canvas checks below follow up on these captures. Full-speed docking transition smoothness still needs visual verification.

## Cockpit and turret follow-up

Near-camera tractor fixtures retained a visible tether in cockpit and rear-facing turret views. A cockpit departure exposed an 18.59-world-unit camera jump from the external approach camera to the normal cockpit camera. Departure now uses the selected flight view throughout, including the cockpit overlay. The same live-browser measurement is now zero. Automated checks verify matching eye, orientation and field of view at launch handoff for chase, cockpit and turret views.

## Canvas renderer

`node scripts/browser-smoke.mjs --canvas` disables WebGL in its own disposable tab before the game loads. It runs the same flight, tractor pixel-difference, timed docking and dealer checks using Canvas pixel reads. Both renderer modes pass.

Paired Chrome captures showed weapon fire and cargo recovery in cockpit, chase and aft views with both renderers. A direct incoming shot appeared as a point in the aft window. A second NPC firing across that window exposed the length of its beam. In moving Canvas flights at 1000 × 750 and emulated 390 × 844 (2× density), the revised tractor shaft remained visible in all three views at about 110 m and 1.35 km. An 844 × 390 landscape run also showed the extending tip and the shortening shaft during retrieval at 39–42 m/s.

The software path previously enlarged 192-pixel cached ship images and rounded viewing angles to 1/16 radian. It now projects mesh triangles continuously, including bank and nonuniform scale, clips polygons at the near plane, and sorts faces for drawing. Tests cover small-angle motion, scale and near-plane clipping. It retains simpler lighting, planet discs and approximate painter ordering; heavy scenes and slower machines still need performance assessment.

![The Waylark cockpit in the Canvas renderer](https://infinite8looper.github.io/rook-meridian/previews/canvas-waylark.webp?capture=8c2b22ab3f5fec0f)

### Software projection cost

Use `node scripts/browser-smoke.mjs --canvas --benchmark` for a repeatable local CPU render-submission measurement (5 warmups, 60 samples per scenario, 1440 × 900). It includes the normal starting scene and a fixture with twelve additional nearby ships. It does not measure presentation, full game-loop frame rate or slower devices.

On this development machine, the initial triangle implementation measured 71.3 ms median / 73.6 ms p95 for the starting scene. Combining object/camera transforms, rejecting back faces before vertex work and reducing temporary arrays lowered the same measurement to 11.9 / 14.2 ms. A repeat with the checked-in benchmark measured 11.5 / 13.8 ms (72 objects), and 21.3 / 22.9 ms with twelve additional ships (84 objects). The geometry remains continuous; no angle quantization or sprite substitution was reintroduced. The busy-scene CPU cost still exceeds a 60 Hz frame budget before simulation/compositing costs.

## Local course controls

The browser smoke check now plots and clears a course through the local chart buttons. The local chart was visually inspected with all five starter-system connections and a highlighted route.

![A plotted course on the local chart](https://infinite8looper.github.io/rook-meridian/previews/waystation-course.webp?capture=68f6946dd980d6ea)

## Player waypoints

Both WebGL and Canvas smoke runs use actual pointer input to place a marker, plot a course through its sidebar button, and remove it while the course is active. They verify marker removal and course cancellation. The chart screenshot was visually inspected at 1440 × 900. Simulation tests separately cover per-system persistence, pan/zoom coordinate conversion, sensor-independent visibility, invalid records, the eight-marker limit and multi-lane arrival without docking.

![A player waypoint and course on the local chart](https://infinite8looper.github.io/rook-meridian/previews/waystation-course.webp?capture=68f6946dd980d6ea)

## World continuity during transit

The browser smoke check measures an uncoupled trader moving during half a second of player lane travel. Simulation tests also cover projectile and lure expiry, shield/cooldown recovery and a projectile striking a lane bracket and releasing the player in the same update. Normal flight and transit now share the NPC, combat and projectile update path. Jump arrival skips that path when it has replaced the source-system world. Full-speed traffic choreography and jump/docking traffic lifecycle remain separate work.

## Player lane velocity continuity

Lane travel now uses a distance-scaled cubic path with the actual incoming velocity and a 60 m/s release velocity. The speed display and velocity vector follow the path derivative throughout. Tests compare that derivative against finite-difference displacement, verify endpoint position/velocity and initial bank, and compare 30/60/144 Hz sampling. The previous stop-then-release jump and fixed 2.25-second travel duration are removed. This verifies mathematical continuity; original-game speed tuning and full-speed perceptual review remain open.

## Deep-space navigation

Simulation tests cross the former 16 km teleport boundary without changing momentum or heading and complete a best-path journey to an 18 km player marker. Browser smoke checks click **Your ship** from a distant position and verify the local chart center maps back to that position. This does not establish original atlas scale or unlimited-coordinate rendering precision.

![The local chart centered on the ship in deep space](https://infinite8looper.github.io/rook-meridian/previews/distant-course.webp?capture=7f9ccfd9417f03c3)

## Numbered route guides

The local map now draws purple course lines with numbered lane-entry, lane-exit and destination diamonds. The flight HUD shows the next step with range and an offscreen direction indicator. Tests verify order, progression through coupling/release, cancellation and replanning around a broken lane. The map and offscreen flight guide were inspected in Chrome at 1440 × 900; these are UI observations, not a full mission playthrough.

![A numbered waypoint on the local chart](https://infinite8looper.github.io/rook-meridian/previews/waystation-course.webp?capture=68f6946dd980d6ea)

## Late planet artwork

A frozen first-frame fixture showed an untextured ice planet; live flight confirmed its texture loaded successfully with no asset faults. All five planet textures and their Canvas discs now preload at the home screen. Late images blend in over 450 ms instead of appearing in one frame. Tests verify absent/initial/half/full blend states and preload coverage. Both renderer smoke checks pass, and a forced half-loaded WebGL planet was visually inspected. This does not resolve texture seams, original planetary scale or the remaining environment-composition work.

## Planet longitude seam

A controlled 0.35-radian planet view reproduced a dotted vertical strip with mip filtering; switching the same texture to linear filtering removed it. The shader now wraps longitude derivatives before explicit gradient sampling, following the [Khronos texture-LOD extension](https://registry.khronos.org/webgl/extensions/EXT_shader_texture_lod/). This preserves mip filtering without the artificial large derivative at the longitude wrap. Power-of-two planet textures also repeat horizontally. If derivative or texture-LOD extensions are unavailable, planets use linear filtering instead; other texture filtering is unchanged.

The corrected shader compiled and rendered in Chrome with no WebGL error, and the identical view was visually inspected. Use `node scripts/browser-smoke.mjs --no-planet-gradients` to exercise the extension fallback and verify its planet filter.

Before:

The earlier build showed a longitude seam during the spin test.

After:

![The current surface projection viewed from the Greyhaven lane](https://infinite8looper.github.io/rook-meridian/previews/greyhaven-orbital-lane.webp?capture=b884e264c715269b)

## Resume from navigation and pause menus

Returning from a menu previously cleared the autopilot target while retaining the displayed local course. Resume now preserves the active maneuver, course, transit and camera, while clearing held inputs. Target selection from Contacts also leaves the active maneuver intact. Explicit new flight entry clears stale course metadata. Tests cover map return followed by arrival, nested pause/map while in formation, and pause during lane travel. Both browser renderer checks plot a course, click map Back, and verify that target/course/camera survive.

## Selected tractor recovery

The tractor browser fixture now clicks the actual **Tractor target** button with two nearby canisters. It checks that only the selected one is recovered and that the tether changes visible canvas pixels. Both WebGL and Canvas run this check. Simulation tests cover Shift+B versus B, range refusal without autopilot changes, partial recovery and transit rejection.

## Perishable cargo

Tests cover independent flat-rate losses, pause/dock behavior, saved freshness, jettison/recovery, loose canister decay, lane travel and clearing the freshness clock after selling the last unit. The browser smoke check starts cargo just before spoilage, observes a loss through the real game loop, then verifies that opening the cargo manifest pauses its clock and displays freshness. The cargo manifest was visually inspected. Exact stock-game intervals remain unaudited.

![Waystation Nine’s commodity counter](https://infinite8looper.github.io/rook-meridian/previews/waystation-cargo.webp?capture=17a0ea5a487be822)

## Named pilot checkpoints

Tests verify snapshot independence, restore/recovery swapping, docking restrictions, the 20-record cap, unique IDs, deletion isolation, malformed records and storage failures before replacement. Browser smoke checks create a checkpoint through its input/button, change the active pilot, load the snapshot, verify recovery values, and delete the test checkpoint. Both renderer modes pass this flow. The save manager was visually inspected. Checkpoints rebuild the local world on load; they do not serialize every NPC or projectile.

## Merchant port visits

A timed Chrome run followed a real traffic entity through approach, six seconds berthed, launch and resumed route selection. Samples changed from visible approach (185 → 26 units from port center), to hidden docked state (22), to visible launch (47 → 221), then route flight (265). The ship retained finite coordinates and recorded the visited port. These are simulation observations, not proof of precise hangar alignment or completed full-speed visual QA.

Tests cover approach position/velocity continuity, hidden berth state, new manifest on departure, 35 m/s launch release, next destination, immunity to exterior targeting/damage while docked, attack interruption and formation release. Ports currently use a radial approach into their existing mesh; authored berth geometry, animated doors and NPC intersystem jumps remain unfinished.

## Docking corridor queues

Tests cover ordered civilian arrivals, hidden departure waits, automatic player hold/clearance and cleanup of destroyed or aborted reservations. The campaign objective-flow tests now advance simulation while awaiting docking clearance. Browser smoke places a civilian on approach before requesting player docking, checks the waiting state, then observes station arrival. Queueing is per port rather than per authored physical berth; player departures retain priority because docked gameplay pauses exterior simulation.

## Flight reserves and drive status

The flight HUD now includes a purple thruster reserve bar and percentage. Cruise charge and disruption countdowns remain visible alongside autopilot status. Low reserve is identified below 15% outside cruise, charging and transit. Reserve meters expose their current percentage through ARIA progressbar attributes.

The browser checks hold the real afterburner input, observe reserve consumption, and compare the displayed percentage and accessible value against simulation state. Both WebGL and Canvas checks pass. Simulation tests cover autopilot charging, disruption countdown, low reserve and lane status. Desktop (1440 × 900) and compact (900 × 650) layouts were visually inspected; the compact countdown wraps without overlapping other controls. The screenshot uses controlled reserve/charge values to demonstrate both readouts, rather than an organically timed flight state.

![The Waylark flying under boost](https://infinite8looper.github.io/rook-meridian/previews/flight-reserves.webp?capture=2b016d1f957447b8)

## Jump entry motion

Jump gates and holes now preserve incoming velocity when guidance takes control. The approach and portal passage use cubic curves with a shared 40 m/s tangent at their join; displayed speed and simulation velocity come from the curve derivative. Orientation blends from the captured entry attitude. Reciprocal-portal arrival releases the ship outward at 60 m/s. Completion compares elapsed time directly with the combined duration, avoiding a floating-point phase value just below one at the exact endpoint.

Tests cover gate/hole entry position and velocity, orientation at time zero, continuity across the approach/passage join, analytic velocity versus sampled movement, exact-duration completion and forward destination release. The system scene still changes at jump completion: an authored hyperspace tunnel and arrival presentation remain unfinished.

A timed WebGL browser run sampled the real game loop every 550 ms: approach/passage speeds progressed through approximately 50, 40, 56, 87, 100, 95 and 72 m/s, followed by the destination system at 60 m/s. Every sampled position and velocity was finite. This verifies runtime progression, not full-speed visual fidelity to the original game.

## Jump tunnel and arrival reveal

A renderer-independent tunnel now fades over the portal passage, reaches full opacity before the system swap, holds for 150 ms after arrival, then reveals the destination over 850 ms. Ring/streak animation phase continues across the handoff. World target labels, lead markers and radar fade with the exterior; cockpit and DOM flight controls remain available. The visual state clears when a fresh world loads and does not apply to trade lanes.

Tests verify opacity/phase continuity, timed reveal, reset behavior and lane exclusion. Browser smoke renders the exact frames before and after the handoff and checks that a corner pixel is fully opaque in each, alongside the destination and presentation state. A WebGL tunnel frame was visually inspected. This procedural presentation is an interim replacement for the exposed scene cut, not a claim of matching the original cinematic tunnel or authored arrival choreography.

![A cockpit frame from the Frostline crossing](https://infinite8looper.github.io/rook-meridian/previews/jump-tunnel.webp?capture=88abf40285ba1171)

## Contact scan reports

Simulation tests verify current cargo/weapon identity, independent snapshot data, explicit refresh and rejection of remote/docked/transit scans. The browser check clicks Scan and Refresh in Contacts, verifies changed cargo counts, then checks the disabled control outside range. The desktop report was visually inspected. Records show flight-time age rather than wall-clock age; menus pause the simulation.

![A scanned freighter and its fitted equipment](https://infinite8looper.github.io/rook-meridian/previews/target-status.webp?capture=a8cd691766ca0f47)

## NPC weapon banks

Tests verify hull mount counts, separate muzzle positions, scanned/emitted weapon identity, total volley damage, mounted-equipment salvage, beam obstruction and source exclusion. The full 241-test suite and WebGL browser gameplay check pass. A controlled three-beam NPC volley was rendered and visually inspected in Chrome; it produced three beam records and visible separate rays. This is a fixture, not a full encounter-balance review.

![A hostile energy beam in flight](https://infinite8looper.github.io/rook-meridian/previews/enemy-volley.webp?capture=2ce7db60e9062e65)

## NPC defensive arcs

Tests verify forward-cone rejection, forward fire, rear turret-only firing, disrupted-retreat defense and weapon suppression during cruise/charge. The full suite passed 243 tests; targeted NPC checks passed again after centering each bank's muzzle offsets. A Chrome fixture placed a damaged freighter facing directly away from the player (heading dot product −1), with cruise disrupted. Its defensive volley emitted exactly five shots labeled t0–t4, matching its five turret hardpoints and including no forward guns.

## External equipment and cockpit instruments

246 tests pass, including rendered loadout identity, cockpit equipment suppression, aim/recoil return, and missile launch position/model identity. The build passes. Cockpit and external fixtures were visually inspected; the first external inspection revealed detached generic gun positions, which were moved to authored wing sockets before recapture. Screenshots show a controlled three-gun equipment fixture and cockpit pitch instruments. Full-speed joint articulation, all-hull fit and performance review remain outstanding.

![The fitted Waylark in external view](https://infinite8looper.github.io/rook-meridian/previews/external-equipment.webp?capture=57911931a4ab13c9)

![The Waylark’s instruments on approach to Frostline](https://infinite8looper.github.io/rook-meridian/previews/cockpit-approach.webp?capture=17ad0edb8b3d3670)

## Articulated weapon mounts

Weapons now draw separate fixed bases, yaw yokes and aiming/recoiling barrels. Tests record the actual mesh transforms to verify that bases/yokes remain at the attachment point while the barrel recoils, and that yaw remains in the hull plane. Orthonormal-basis tests cover banked ships, vertical aim and ventral mounts. All 248 tests and the static build pass. A close WebGL view with elevated aim and one barrel at mid-recoil was visually inspected. Mechanical limits and smoothed tracking still need further work.

![Externally mounted equipment on the Waylark in flight](https://infinite8looper.github.io/rook-meridian/previews/external-equipment.webp?capture=57911931a4ab13c9)

## Smooth mounted aim and rapid-fire recoil

252 tests pass, including 30/60/144 Hz convergence, shortest rear-heading turns, forward/turret limits, projectile-to-barrel alignment, and continuous overlapping recoil. The existing aft-turret test now allows its mount to turn before asserting aft fire; it still verifies that forward guns cannot fire through the hull. Static build passes.

A live Chrome loop with a fixed aim point produced successive mount-yaw samples of approximately 0.388, 0.445, 0.474 and 0.482 radians, converging without a reversal. Timer scheduling is not a frame-rate measurement; this confirms runtime state progression rather than perceived smoothness on all hardware.

## Continuous NPC mount tracking

254 tests pass, including between-volley tracking, barrel/projectile origin and direction agreement, idle return and banking-hull attachment. The build passes. A controlled Chrome render fixture advanced a rear-targeted turret in four 50 ms simulation steps; yaw progressed through 1.582, 2.367, 2.757 and 2.951 radians toward pi. Rendering each step produced no browser exception. This demonstrates pose progression rather than original-game tracking-speed fidelity.

## Visible missile rack loading

The player rack now uses separate rail and missile meshes. Tests cover four-rail cycling, the fired rail becoming empty, halfway/complete reload positions, remaining-ammunition limits, torpedo single-rail behavior and exact continuity between the loaded round and launch position. All 256 tests and the build passed; Canvas gameplay smoke passed. A controlled half-reload fixture was visually inspected, with the launched projectile removed from the frozen screenshot so its exhaust did not obscure the rack.

![The cockpit weapons bank after a missile launch](https://infinite8looper.github.io/rook-meridian/previews/launcher-reload.webp?capture=21862e9218a94ab5)

To exercise the Pages build locally, run `npm run build`, serve the repository, and use `ROOK_PREVIEW_URL=http://127.0.0.1:8080/dist/ node scripts/browser-smoke.mjs`. The published entry loads the gameplay scripts in one versioned request.


## Alborada engine and berth survey

In headless Chrome, both WebGL and forced Canvas flew a Maylark from 655 metres astern of the wreck to the berth deck. The exterior scan gave directions. Pressing O inside copied the two-column register and awarded zero credits. The ship flew out through the breached starboard side under engine power, and a reload restored it 173 metres off the wreck’s centreline with the register still in the notebook. The two flight legs took 11.95 simulated seconds in each renderer. The updated Hollow Dawn world measured 51 km in radius. Both current-game captures came from build `b76b24b29f50f593`.


## Hollow Dawn orbital chart

Chrome WebGL and Canvas each took Go To from 1,900 m above Mauve Loom, Pumice Cairn, Low Orchard and Kilnwake. Each stopped at 1,122 m in 6.04 simulated seconds, within notebook identification range. A pilot with Castaway clearance used the surveyed Copper Hollow ring, landed and reloaded at the same port. The return flights from Hollow Belt, Drift-37, Hollow Lantern and Uncharted Dawn cleared terrain by 18,793, 6,822, 17,743 and 21,040 m. The corresponding outbound clearances were 3,425, 3,067, 2,925 and 660 m. Both renderers returned the same numbers.

The orbital and sleeper pictures were recaptured on browser build `c928d5c585f8feac`. A separate course test sent the player across a diameter of the sun’s destruction sphere. Autopilot steered around the atmosphere and reached the waypoint. A merchant plotting that course also selected a tangent clear of the stellar surface.


### Canvas docking frame times

Headless Chrome used its normal graphics backend with WebGL disabled at 1200 × 750. At the Copper Hollow approach, the Alborada’s 25,558 faces covered about 44 screen pixels across. The comparison rotated the camera by 0.002 radians and advanced the same scene clock for each frame. Eleven warm frames took 63–81 ms with the original drawing code and 17–38 ms with projected mesh reuse, including a framebuffer readback. A stationary cockpit settled at 15–18 ms. For two orientations of the sleeper, every covered pixel in the cached image matched the original. Rotation and fog each caused a fresh raster.


## Full-hold escape pod recovery

In separate Chrome WebGL and Canvas flights, a pilot accepted Emil Vergas’s warrant at Waystation Nine carrying twenty units of water in a twenty-unit hold. The pilot scanned the lead, intercepted Vergas, brought his shield down and hailed him for surrender. The tractor recovered his occupied capsule. Reloading in flight retained Vergas, the original freight and the unpaid fee. Signing the visible custody register paid 6,300 credits once. A second signature left the balance and contract count unchanged.

## Sixty-one sealed consignments

Actual Chrome WebGL and Canvas pilots scanned the Choir contact notebooks aboard the carrier, forced its surrender, and tractored the case with all twenty commercial units occupied. The cargo page showed the bonded locker after reload. The notebook displayed the case and the linguist’s account, and the desk paid 2,750 credits. A second pilot traced the Stolen transplant chests, scanned both the carrier and its loose case, and left the case at 150 of 250 hit points. Its seal and damage survived a reload. Destroying it paid 5,600 credits. Each transit case has 800 triangles with serial marks, latches, raised handles and distinct paint wear.

The two README illustrations come from the browser’s own board, carrier surrender, tractor and notebook. Local capture build `6f0a0ee41d0501bc` produced both.


## Silt Sound crossing

Chrome WebGL and Canvas pilots entered Hollow Dawn through the Tau fold, 4,941 m from the dust field’s centre. Go To reached within 177 m of a chart waypoint in 19.8 simulated seconds. The sample contained 761 distant silhouettes inside the clipped shell and ten nearby moving rocks. Both pilots scanned a Backsword, restored its six identified gun mounts from the save, and navigated above the top of the field.

Layer-by-layer browser inspection showed that haze could replace most of a distant planet with the sky texture. Planet weather also occupied the GPU sampler used for interstellar filaments. The field now measures the dust column along each sightline. Through the centre the column is 1 km upward and 8 km along the major axis. The field pictures verify independent shader samplers on every capture. The sampled CPU submission time for a turning camera in WebGL was 2.1 ms median. In a dedicated software-rendering run the median frame took 17.5 ms and the 90th percentile 34.1 ms. These are local Chrome measurements. The README pictures came from the running game at build `55aaa127db4a1ad0`.

## Rift-11 dosimeter

At Glass Dividend a fully shielded Waylark read 74 hull/min in both desktop Chrome WebGL at 1200 × 750 and portrait Chrome Canvas at 393 × 852. A mouse click and a synthesized device touch each reached the physical caution lens, selected the ship page and acknowledged the warning. The high field relit the alarm after planetary cover. In chase view the same touch hit a 151 × 44 pixel button. The forward glass carries amber lettering in the same textured optical layer as the flight markings. The local captures are diagnostic. The documentation gallery regenerates the inner-rim view from a fresh running game.

In a separate free flight the pilot crossed the shadow at full normal throttle. The 2,303 m route took 24.47 seconds. The shielded ship entered cover at 7.43 seconds and stayed 17.03 seconds. Its instrument read 5.9 hull/min on both sides and below 0.1 hull/min in cover. The pilot returned to the open field with 99.26 hull. Fixed-dose regressions compare measured damage against the dial at 30, 60 and 144 Hz with full, half and depleted shields.

## Wire Saint assay shift

The pilot used Go To from 900 m above the rig and reached scanning range in 3.85 simulated seconds. The scanner counted ten guns. The first hail reached Luz Arroyo on the working channel, the second delivered the One Carat cargo lead, and both persisted in the pilot’s log through a save and reload. A beam fired into the pressure hull brought eight emplacements to bear. Turret fire dropped the attacker’s shield from 90 to 75.98. The irradiated pilot lost 0.52 hull during that engagement. The restored cutter clock matched the saved arm pose. Both the bore and physical collisions use the moving arms and the actual lava surface.

The live gameplay capture is `rift-11-wire-saint`. Its flight camera sits 283 m from the excavator. The wide frame includes the pressure hull, the two arms and the cutting face. A live Chrome audio element loaded the two hails and the first retaliation call. Offline English transcription recovered all seven performances, with the numeral “20” substituted for the spoken “twenty” in the assay lead. Two earlier computer warnings were rerecorded before installation.

## Brindle Eye watch engagement

A Crowned Kite with fitted Violet Lance VII banks flew 3.077 km from the outlaw base to Brindle Eye. Both WebGL and Canvas reached the approach in 9.4 simulated seconds. The captain’s friendly hail loaded as an 8.16-second local MP3. The scan found exactly one emplacement. Twelve damaging firing updates destroyed the post. Brindle Eye returned fire, reducing the attacker’s shield from 645.50 to 576.60. Last Stitch and Sixpence Watch remained on station after saving and loading. Brindle Eye remained in the pilot’s notebook. All three installations have a 1.10 km effective gun range and a physical bore check against their own rock and occupied structures.

The two documentation recipes capture the same cockpit approach before and during the attack. They require a successful scan. The second opens fire from the pilot ship, waits for the gun to answer, and captures only once the eight watch-room shutters have traveled 2.3 m. WebGL and Canvas both captured these states. A regression flies beyond the post’s alarm range and checks that the windows reopen. The public gallery regenerates both views from gameplay.

## Rift-11 patrol flights

In Chrome at 1200 × 750, a two-ship Cinder loop patrol covered 4.421 km in 30.12 simulated seconds and entered its reverse return leg. A three-ship Kiln perimeter patrol covered 15.218 km in 213.12 seconds through the fragment belt and turned at the end of its open run. Both pilots scanned the leader, joined formation, saved after the first 350 m and resumed in the same formation. The hunter carried seven weapons and the company pilot carried five. The first live flight used WebGL and the second used Canvas. The two README scenes were also regenerated separately in both renderers from bundle `055d5b1212d30740`.

## Black Salt cargo exchange

Both browser renderers followed the same scheduled armed courier in Rift-11. It arrived with 44 units of Construction Machinery and left the outlaw base with 19 units of Oxygen. Its scan showed seven mounts, five disruptors, twenty mines and twenty decoys. Reloading 0.96 seconds into the berth approach preserved the docking phase. A second reload during entry to the fold preserved the courier’s turn and passage. The ship crossed perpendicular to the plane and disappeared 25 m beyond it. The two flights took 135.36 simulated seconds. The WebGL and Canvas cockpit captures came from bundle `4fc812ab5e0d2e3a`.

A second WebGL flight joined Slate freight on its fourth cylinder near the Stuttgart hole. Rook followed the courier through all four inbound legs, watched it exchange 38 units of Consumer Goods for 24 units of Oxygen, and followed it back to the Stuttgart hole. The voyage took 775.20 simulated seconds. Rook finished with 250.44 hull after crossing the radiation field.

## Forgeworks diamond dispatch

Both browser renderers captured the company quay in Rift-11 from bundle `cf3bc36e3513d87d`. A long freight train sat on the medium moor 178 m from the cockpit. Its scan read 55 diamonds part-way through loading and six emplacements. The bond carrier was 147 m away entering a receiving bay with 184 units of Mining Machinery and nine emplacements. The scenes are `rift-11-diamond-quay` and `rift-11-diamond-vault`.

The headless simulation flew each freight type from the gate end of the third cylinder to the station and back. The long train arrived with 185 units of Pharmaceuticals, left with 185 diamonds and entered the gate after 208.1 simulated seconds. The ordinary train took 205.9 seconds and the bond carrier 197.4. None stalled for more than 0.1 seconds, and the closest pass stayed 6,960 m outside the lethal boundary. These three voyages were not flown by a human pilot or followed in a browser.

In the Canvas vault capture a distant toothed ring to the right of the sun was missing its lit front face and near band. It was the planetary landing ring. See [the area flights entry](#rift-11-area-flights) for the repair.

## Rift-11 shared traffic

A compiled Chrome pilot used F3 at the Rift-5 hole and crossed into Rift-11 in 14.65 simulated seconds. Two watches from the receiving approach, two western belt scouts and a guard group from the adjacent Rift-7 approach totaled ten ships. Reloading and choosing the Free Flight save restored all ten by name and flight, with three seconds to the next draw. A separate run saved between draws and recovered all ten ships' positions, velocities and health with 2.46 seconds remaining. See `dist/review/rift-11-traffic/passage.json` for the final compiled crossing.

Each of three locations received 24 three-second updates. At the Stuttgart gate the five successful encounters came from the approach, northeast belt and Hessian patrol. Four more came from the approach overlapping the southwest belt. The Deidus exclusion produced zero. At the Schutz boundary, existing traffic survived the blocked draw 9 m outside the sphere. At 11 m the underlying station approach and paths became eligible. The 37 regional tests and 13 earlier Rift-11 gameplay cases passed. [Underlying chart and engine rules](RESEARCH.md#overlapping-population-volumes)

## Rift-11 area flights

Both browser renderers met a scheduled flight in two population volumes from bundle `7bd42a932de74463`. On the furnace rim the scheduler produced a single picker. At the fold approach it produced a watch leader with a wing. In each scene Rook scanned the leader, joined formation, flew at least 380 m with it, saved, reloaded and was still in formation with the same scanned ship. The scans read seven emplacements and a 592-point shield at 41 m. The rim scan gave “Working the wreck field” and the fold scan “Area leader”. The scenes are `rift-11-rim-picker` and `rift-11-fold-watch`. I looked at the WebGL rim capture and the Canvas fold capture. The other two completed the same scripted checks and were not inspected by eye.

A headless pilot parked for up to four simulated minutes in eight volumes with the ordinary flight loop. Every volume produced its own encounters. The base approach showed a scout, three hunters and five couriers, and the company station four company fighters. No area flight came closer than 438 m to the lethal boundary. With default standings the Legion flights were hostile, and the parked starter ship was destroyed within 57 to 96 seconds in six of the eight volumes. Nobody has flown these engagements by hand.

The landing ring repair was re-captured in Canvas by the agent that made it. The ring is now complete in both renderers. In WebGL its front face is lit by its true normal and reads darker than before.

## Carrier hangar, mine and research berth in Canvas

A ray screen from 26 outside viewpoints counted how often the first surface hit would be culled by Canvas. The carrier hangar fell from 5,816 of 9,386 rays to none, the Frostline mine from 146 of 3,244 to none and the research berth from 145 of 3,191 to none. The hangar gained six triangles closing its rear and the berth an eighteen-triangle lining. Both are collision meshes.

`ferry-berth`, `pale-reach-berth` and `frostline-mine-belt` were captured in both renderers from bundle `bc1973dea3ade005` after the change and compared side by side at reduced size. The battleship hangar, the docking bay and the mine are drawn in both. No captures were taken before the change, so the improvement in the browser rests on the ray counts and the three regression tests.

## Quiet Hollow bar window

At Freeport 9 in Hollow Lantern, open the bar from the concourse. Watch the large shuttle in the pane above the seated patrons. It waits, travels behind a steel mullion and the dock antennae, and leaves a gap before the next approach. The second ship and the distant landing platforms are part of the still painting. Opening a patron conversation preserves the shuttle's place in the run.

Run `node scripts/play/quiet-window.mjs <build> <output> webgl --film` for the 45-second desktop film and desktop and portrait screenshots. Run the same command with `canvas` to exercise the fallback. Both runs compare the captured room pixels with the source-registered window openings, check the stationary intervals and verify motion under the normal game clock. The phone viewport uses Chrome touch-sized emulation. [Bar artwork](../assets/art/bar.webp)

## Juniper Rest pump terrace

On Juniper Rest, choose **Climb the green stairs**. Check [Otto’s invitation](../assets/art/juniper-coat.webp), his account of the wire, [the unattended pump](../assets/art/juniper-pump.webp) and the descent. Check the feet, shoulder patch, dressing, coat and stool against the [reference sequence](reference/west-terraces/guide.json). All the character shots are still illustrations. The water moves only on the empty terrace as Rook asks about Tidehaven. Reduced motion keeps that frame still too.

Use the market check above with `--terrace DIR` where DIR contains `photograph/clearance-juniper.json` and `remember/clearance-juniper.json` earned through the inspection and the two freight lanes. It verifies recorded playback starts, the caption, the terrace clock and departure on both branches. It uses reduced motion for the phone pass.

Run `node scripts/play/juniper-terrace.mjs <build> <output> webgl --film` to isolate motion on desktop and landscape mobile. Repeat with `canvas` for the fallback. Omit `--film` for three still samples and a control. Verify the stool, sleeve and parked ship stay fixed, the water changes inside each of the four regions, and the flight menu returns to the same cue. The film samples 32 frames per game second. Refraction updates 16 times per second and drips update 32 times. [Measurement procedure](BACKGROUND-MOTION.md#checking-a-conversation-against-moving-water).

## Slate Landing noodle counter

When Kade invites Rook to Slate Landing Station, take the stairs below arrivals. Check that the [meal](../assets/art/slate-noodle-counter.webp) gives way to [Onda holding up his pass](../assets/art/slate-night-pass.webp) as he names Sumi Hara. When Onda describes taking six pilots through the gate, read the 06:12 stamp. Choose **Turn the pass over** and count five close pencil marks and a sixth set apart. Choose **Read the clock stamp**. Both turns should leave Onda on the same line. Continue to the [night watch discussion](../assets/art/slate-night-watch.webp). Only the pass moves during inspection. The paintings change with the dialogue.

Run `node scripts/play/slate-counter.mjs <build> <output> webgl` and repeat with `canvas` in a separate output directory. Muted Chrome checks the scaffold warning at 1360 × 765 and the roll call at 667 × 375 in landscape. Both routes defer the offer, reload the pilot, check the promised safeguard and sign. For the earned approach, run `uv run --offline --with playwright python scripts/play/slate-offer.py <build> <pilot.json> <output>` with a Hoshin approach or Slate Landing arrival save. That run also checks the recorded lines and reloads with the pencil marks facing up.

The [gate pass preview](https://infinite8looper.github.io/rook-meridian/previews/slate-noodle-counter.mp4?capture=6f1a330f1575c0a6) runs for 7.2 seconds. Capture starts at the stamp and uses the two dialogue controls to turn the live model. The renderer checks both intermediate angles and the two inscriptions before it accepts the clip.

## Flight clearance and wing joins

From [Kade’s call](UNIVERSITY.md#slate-landing-and-the-night-watch), use **N** and **F3**. Check the escort first, then watch the approach from the cockpit. The first relay begins behind the pilot. The ship should turn before accelerating. On coupling, the target moves to the forward exit. On release, the nose and velocity point down the line at 60 m/s and Orders identify the next leg.

For ordinary single-bore relays, repeat from abeam and downstream. Approach the same entrance from both sides and confirm the pilot passes around the outside before entering. Press Esc mid-approach to check that manual flight takes over. The separate bores of a two-way relay and the numbered marks of a constructed gate retain their own approaches.

Use **F2** on a moving friendly pilot. The button should change from Follow to Release. Watch the amber cue point to the moving slot or a detour. Press **F2** again to release, then resume Follow. Watch the closing speed drop as Rook settles behind the other ship. Check the same manoeuvre with **F4** and a stopped leader. A fresh Go To on a stationary contact should still finish. For a firing comparison, use the same loadout at Tin Roof and compare shield loss from the same enemy guns on each difficulty.

Run `node --test tests/{coupling-axis,formation-heading,pilot-contact,pilot-combat-pressure,helm-clearance,serpent-passage}.test.mjs` for repeatable approaches, fitted wingtip clearance, moving contacts and damage. The fast campaign walkthrough also exercises mission state and dialogue. It skips portions of the flying and suppresses damage, so keep live combat and browser checks separate.

For a frame-by-frame check of Kade’s first relay, run `uv run --with playwright python scripts/play/yard-relay.py SITE continued.json OUT`. Use a rank 14 save after the call and before the ride. The isolated browser presses **N** and **F3**, watches the lane axis and records the selected object and the cockpit instrument on the first frame of release in `OUT/lane.json`. The screenshots can follow a frame later. Check that the new bearing and distance agree in the glass and the right instrument.

## Brass Spire bar and the Veil wing

Use two earned Chapter 9 saves from `scripts/play/empty-chair.py` and a new output folder. The following exercises the actual bar, not an injected conversation state.

```sh
uv run --offline --with playwright python scripts/play/sunday-calls.py "$site" "$chairs" "$sunday"
```

The first pilot signs immediately. The second leaves twice. Check the recorded line clock, the dialogue strip, and the paper's top and bottom edges. Compare the cream original with the blue copy in landscape touch mode. Turn each over, reload on the call record and read the address again. A turn must not restart the line or surrender keyboard focus. Verify the photograph remark separately with a pilot who both visited the wake and chose the hearing. The two ordinary supper saves do not imply a wake visit.

The Sunday and Veil inputs of `scripts/play/review-university.mjs` are that output folder and the private departure flight folder. See [the review starts](UNIVERSITY.md#three-rings-on-sunday). Test N then F4 through launch, watch for the scout to clear, then N and F3. Vary the time of the F3 request while still in formation. Check Hasumi stays beside the passage instead of seeking the pilot's new six o'clock. At the withdrawal watch the bow of Winter Chain and the stern of Switchback. Check for contact events even if the shield recharges before reaching the hole.

```sh
node --test tests/helm-approaches.test.mjs tests/formation-heading.test.mjs tests/wing-yield.test.mjs tests/veil-guidance.test.mjs tests/sunday-calls.test.mjs
```

The production gallery recipes for `spire-border-offer` and `spire-border-reoffer` must respectively show the original and the blue copy, after playing the decision. Regenerate both with the live build. Keep earned saves and review menus private.

## Amber Rest watch sheets

Fly two charted departures from Juniper Rest. Approach the harbour with Otto and defend it. Request a berth with N then F3. Check the actual flight recorder for contacts while the patrol queues. Save at the concourse before entering the shop. Keep a report with an unanswered call under PILOTS/photograph/final-arrival.json and one with all five answering under PILOTS/remember/final-arrival.json. Those directory names reflect the earlier decision at Cedar Spire. Losses depend on how the fight goes.

```sh
node --test tests/amber-berth.test.mjs tests/character-names.test.mjs tests/game-arch-prison.test.mjs
uv run --offline --with playwright python scripts/play/amber-proof.py SITE PILOTS OUT
```

The muted Chrome pilot checks the printed numbers, both orders and all six call signs at 1360 × 765 and 667 × 375 landscape with touch and reduced motion on the smaller screen. It reprints, reloads and counts dispatches. Check the captured sheets for clipping and the feeding frame for mechanical alignment. Verify the subtitles match the recordings by ear in a separate listening pass. Continue each pilot from OUT/photograph/departure.json or OUT/remember/departure.json.

The review menu accepts the scales, Marta and terrace folders after the Sunday and Veil folders. Append the relief flight directory with the saved attack, reserve and berth approaches, then OUT for the [shop and departure starts](UNIVERSITY.md#amber-rest-and-the-night-shift). Keep all pilot files private.

## Flight through the prototype yard

Use the [yard starts](UNIVERSITY.md#the-fitting-slips-and-the-rescue-detour). The private menu accepts the two pilot folders’ parent after the watch sheet output. For a continuous test, launch from the print quay and let Otto lead through all eleven lights. Compare with a restore at the fourth light. Delay entry long enough for the wing to reach the far lip. Check that the ships wait on the cleared side. Track an occupied prototype and fire.

Capture a save after picking up Ira, when Lea Brand is the nearest free signal, out of reach. Capture another with all five aboard, still tracking the damaged hull with charged guns. Keep these local.

```sh
uv run --offline --with playwright python scripts/play/forge-press.py SITE BRAND_SAVE DAMAGED_HULL_SAVE OUT
node --test tests/forge-*.test.mjs tests/press-recovery.test.mjs tests/fighter-target-dials.test.mjs
```

The muted Chrome check uses the projected switch at 667 × 375 and the port controls at 1440 × 810. Inspect the screenshots for readable air, unobstructed aim, a real tow and a return to the same prototype. The firing check holds J until detonation and captures the steelwork during and after collapse. Inspect the tower feet and piston heads. Repeat on a physical phone before signing off device behaviour.

Continue to the opposite row, follow the eleven escape lights, then check the transit path past Otto. Compare the two watches at Tidehaven and at the receiving desk. The README capture `forge-fitting-slip` runs the launch, formation, selection and tracking controls. Rerender with `forge-survey-lamps` and `riveter-departure` for comparisons.
