# Campaign continuity and player guidance

Jeremy found the opening confusing after a few minutes. For every handoff, ask what the pilot just learned, why they would act on it, what the game requires, which control does it and how they recover the instruction after skipping, taking a detour or loading a save.

## The Hollow Choir · first flight

| Moment | What Rook knows | Player action and verification |
| --- | --- | --- |
| Haven Seven → Hearth | Rook lost his ship. Silas Lonner, the partner who owes him for their shipment, is in the ward. Dr Ilyan needs a local address. | Wait for the scenes or skip both. The bar should establish the same stakes either way and point to the counter before introducing Kade. |
| Counter → last table | The last table overlooks admissions but someone is sitting there. The bartender identifies her. A patrol officer might put Rook on a roster the hospital can call. | Walk to the counter, then sit with Kade. Visit Equipment before the introduction, speak to a patron or look through the window. Return to the conversation without losing your place. |
| Kade → Equipment | Kade handles missing freight. Both dialogue choices lead to the loaner, with a different personal callback. | Hear the chosen question and her reply. Go to Equipment regardless of which concern came first. The ship inspection is optional. |
| Handover → launch | Kade will lend Rook the Waylark for an escort assignment. Ward and three civilian freighters are waiting. | Ask to see the assignment before accepting. Choose Come back later, reload at the bar and return to Equipment. The log keeps the hospital request and shows No ship assigned until you sign. Accepting returns to the concourse. Launch is the next action. |
| Launch → Ward | Ward is Gamma Six. He wants Rook alongside before heading to the transports. | The left screen starts on Orders. Use its button to select Ward if needed, then Go To Ward. His hail starts within 240 m. Join Ward’s formation when he calls. Nav and keyboard equivalents are Objective (N), Go To (F2) and Formation (F4). |
| Ward → diplomatic arrival | The freighters are loading. A diplomatic escort has right of way. | The 32-second briefing is automatic once Ward hails you. If still outside the approach, close on the Isar to within 720 m of the rendezvous site. Wait for the escort. The formation route can reach the site during the briefing. |
| Interception → recovery → lane | The convoy is still at the depot. A recovery team needs the corridor clear. | The order changes from protect to wait. Ward releases Rook after 29 seconds. The cutters keep searching. Use the Orders button or Objective and Dock (F3) on the highlighted lane. The current depot route has one leg. Do not wait for another ring call. |
| Isar radio → depot | Ward identifies the cruiser before it calls the station. After the attack the patrol arrives, then control sends in the cutters. | Check the pilot log during the arrival, combat and search. Radio calls share a saved queue. Even when the last attacker falls before the patrol arrives, both calls must play in order. The search lasts 29 seconds. |
| Depot → convoy | The transport captains set the departure. | Select a transport and join formation. The normal departure requires closing to 145 m. At Foundry stay for the cargo report. Inspect the damaged or lost transport branch too. |
| Foundry → search patrol | The convoy’s arrival pays 1,500 cr. Someone leaked its route. Ward wants Rook to search the near side of Foundry. | Answer Ward on the Concourse to release the ship. Launch, close to 260 m and stay within 650 m of him until the patrol call. The first payment and reply survive reload. |

**Verified scope.** The tests in `tests/hearth-guidance.test.mjs` exercise the introduction, both choices, detours, reloading, the first rendezvous and the diplomatic arrival. The landing payment, reply, reload and search are exercised in `tests/game-hearth-convoy.test.mjs`. Other entries describe the code paths. The first flight regression takes a new pilot to the convoy using the actual Orders actions, including stale and repeated taps. It supplies the combat outcomes. An uninterrupted human playthrough is still required, particularly for radio overlap and whether instructions fit a small cockpit display.

## The Hollow Choir · from the patrol to the customs key

| Moment | Connection | What the pilot can do |
| --- | --- | --- |
| Sweep → Cinder 19 | Cinder’s stern doors are failing. Ward breaks off the search for the prison transport. | Stay with Ward or use Objective and Go To on Cinder. When Ward calls the break the objective switches to a pursuer. Check hull and the actual count after loading an older save. |
| Damage report → broken towers | The tender takes over. Rook leads the search for the missing patrol. | Return within 900 m of Cinder for the report. Select the marked towers and use Go To. Listen once in range. An active approach follows the new distress signal. |
| Kestrel Four → depot | The surviving pilot has the last fix on her recorder. | Clear the pursuit and stay within 900 m to receive the fix. The depot orders follow the assault phase. Ward takes the recorder home. When he diverts, dock at Foundry. |
| Paid patrol → independent work | Kade is checking the paperwork. She lets Rook keep the Waylark. Waiting in port will not advance the story. | Increase net worth by 3,500 cr from the post-payment baseline. Check the remaining amount on the Concourse, in the log or in Pause. Complete the active contract before checking Kade’s call. Spending after unlocking the dispatch will not lock it again. |
| Kade’s call → arrivals bar | Lena is Kestrel Four. Kade needs an independent pilot to check a suspected trafficking route. | At another port choose Dispatch → Plot a course to Hearth, then launch. At Hearth meet Kade and Ward in the arrivals bar. A postponed conversation resumes at the same line. |
| Customs key → service stairs | Rook can now check bonded manifests. Lonner has slipped out of the ward with a passenger list. | Take the key. Return to the stairs, choose a question, follow Lonner and speak to the equipment clerk. Send Kade the lead. Launch with Ward. Both choices change Kade’s later reply. |

**Checks.** The convoy and investigation tests exercise both sides of the 900 m gate, the updated log text, saved progress, both leads and the earned dispatch. The [temporary pilots](BROWSER-QA.md#opening-first-orders-and-service-door) skip intervening events. The review script accepts Clear the approach and Deep-field echoes from the Foundry board. In the December 15 check, the patrol brought net worth from 10,000 to 13,235 cr. The archive was still unpaid when Rook landed. Filing at Dispatch added 2,450 cr and Kade called once. Plotting the course and reloading preserved Hearth as the target. The script moves Rook to each encounter and fast-forwards combat and readings, so a real-time flight is still needed to assess pacing and radio interference.

## The Hollow Choir · the Ashby investigation

| Moment | Reason to act | Controls and conditions |
| --- | --- | --- |
| Hearth → Juniper Reach → Red Mesa | Kade needs an outside pilot. Ward takes the lead on the customs channel. | Choose Objective and Dock at each marked lane. If interrupted, rejoin at the marked relay. Select the gate and Dock again after the second lane. Once queued, wait for the Vigilant. |
| Gate → watch | The watch covers the end of the lane opposite Verdant Reach. | Objective and Go To bring the ship to the post. Stay within 200 m until the watch opens. The three ships approach on separate schedules. Watch shows predicted exits from their live trajectories. |
| Watch → license | Ward takes the freighters. The fighter carries twenty excavation pieces. | Objective selects the gray escort even with a freighter selected. A distant scan may show cargo. Close to 700 m and Scan to read the declaration. Check Ward’s fallback if the pilot never scans. |
| Detention → Verdant Reach | Ward has stopped a licensed carrier, Merrit Fenn. Kade locates Ashby elsewhere. | The log identifies the pilot after he speaks. Wait for Kade’s call, follow the marked lane and protect the station. The crew’s locator explains where to look next. |
| Brasswater → rescue | The tug tagged a transport. Ward identifies Ashby at the loading hatch. His pod loses air. | Track the cargo, then the pilot. Rescue Orders show remaining air, approach distance and when the tractor engages. The cradle works even with a full cargo hold. |
| Return → Slate Reach | Hearth’s prisoner transport never arrived. Kade changed the transfer berth. | Follow Ward to the Meridian gate. Check in with the Vigilant. After the Juniper interception, take the naval lane and wait for bay three. Dock with Slate Reach Command. Compare the receipt with the lead sent from Hearth. |

**Verified in simulation.** Starting with the camera lead, Objective and Dock cleared both lanes and reached Red Mesa in about 109 seconds. The approach from the gate stopped 74 m from the post. The escort cleared the lane around 77 seconds after arrival. The Watch contact test saves during transit and again with a different ship selected. Before the fix the objective restored as the casting freighter. Now the tender remains selected and the fighter stays marked. The simulation read cargo at 1.26 km and verified the license only after closing. These are observations from the tested flight, not promised timings. The [23 temporary starts](http://127.0.0.1:8942/carrier-751/review-ashby.html?start=grayescort) include both scans, Fenn before and after he speaks, the live pod and the signed transfer.

**Continuing the saved Waylark.** The camera lead pilot read the license, stopped Fenn, defended Verdant Reach, followed the tagged ship and cleared the pickets. At the pickets, saving while tracking Three used to restore One as the objective and drop Track. Confirm the marked and selected ships independently before and after a reload. The tender can be in formation while a picket is marked. At the [ejection](http://127.0.0.1:8942/carrier-751/review-ashby.html?start=livepod) the pod was 165 m away. Tractor it, then follow Ward while waiting for a gate fix. Sitting still cost the ship. After retries at Juniper the Waylark reached Slate Reach with 14 hull and no reserves. Watch the medic sign, hear what Kade found and reload the log. The balance stayed at 20,346 cr and the next work interval called for 5,200 cr. Compare the passenger list reply on the explicitly substituted question. Only the camera question went through this flight. Ward’s fallback was checked separately.

These are resumed simulation legs with scripted flight inputs, the earlier work interval supplied, retries, no live renderer or sound and some skipped transitions. Desktop Firefox separately showed the scan button at 623 m, the twenty pieces and the follow action. Check the full trip with people playing, especially formation after rescue, combat difficulty and touch controls.

## The Hollow Choir · from Slate Reach to the terraformers’ canteen

| Moment | What changed | Player action |
| --- | --- | --- |
| Slate Reach → Hearth | Ashby is in custody. Kade is investigating the buyers. | Raise net worth by 5,200 cr from the paid balance. A live contract keeps its own orders. Once eligible, follow Kade’s course or request it at Dispatch. |
| Landing apron → bartender | Lonner is alive. He remembers the lead Rook asked about. He warns that someone with a patrol badge was involved at Haven. | Speak to Lonner, then ask the bartender where Kade went. Check both the boarding list and the missing footage branches. Taking local work parks the trip to Copper Reach. Resume via Dispatch or finish that work. |
| Sunward crossing → Milo | A civilian lighter has sent its clearance. The patrol is challenging it. | Use Fly alongside Milo. Stay within 230 m for six continuous seconds. On the last plea, relay the clearance or keep a private copy. The panel and Orders share the same deadline. Traffic can attest to the permit without receiving the passenger list. |
| Crossing → Kade | The handoff at the canteen depends on what happened to the lighter and what Rook wants to share. | Dock at Copper Reach and enter the terraformers’ canteen. Choose what to tell Kade, then accept or postpone the research escort. Check the return to the table after a detour. |

**Checks.** A simulation followed the 5,200 cr interval, a reload one credit short, Kade’s course, the landing apron, the bartender and the job-board detour. A separate branch activated the link, flew through the appeal, relayed the permit and docked with the resulting record. The [review starts](BROWSER-QA.md#opening-first-orders-and-service-door) deliberately skip the intervening travel. Keep the Rell and Willow decisions separate in the review.

### From the receipt to Lonner on earned credits

Follow the camera lead pilot in the [38 temporary starts](http://127.0.0.1:8942/carrier-761/review-ashby.html?start=receipt). The first interval before Ashby was supplied. The second was flown on the existing pilot, in separate simulation runs with no credit edits.

| Checkpoint | Next action | Observed result |
| --- | --- | --- |
| [Receipt](http://127.0.0.1:8942/carrier-761/review-ashby.html?start=receipt) | Buy repairs, three nanobots, three batteries and four rounds. | 20,346 cr became 18,754 cr. The hull and projector cost 292 cr. Supplies retain inventory value. The 5,200 cr gap became 5,492 cr. |
| [Loading tender](http://127.0.0.1:8942/carrier-761/review-ashby.html?start=tender) | Hail inside 700 m. Wait for the clamps, then tractor just the marked case. Follow the Sunward gate course and dock. Read the relay within 520 m. | The weighbill stayed outside until the tow completed. The counterfoil matched Fenn’s original. |
| [Receiving desk](http://127.0.0.1:8942/carrier-761/review-ashby.html?start=payroll) | Open Dispatch, call Fenn, then file the matching code. | 2,800 cr paid. After a reload, 2,692 cr remained to earn. |
| [Deep-field echoes](http://127.0.0.1:8942/carrier-761/review-ashby.html?start=firstpost) | Take the North, Deep and Rim bearings. Scan the missing buoy at the intersection. Return to Pale Reach and file the weather archive. | 3,350 cr paid. The account held 24,904 cr and the pilot was worth 27,098 cr against a target of 26,440 cr. |
| [Return leg](http://127.0.0.1:8942/carrier-761/review-ashby.html?start=returngate) | Route and dock at each mark. Docking clears the leg. The landing apron is first at Hearth. | Reached [Lonner](http://127.0.0.1:8942/carrier-761/review-ashby.html?start=lonner) with 100 hull and 24,904 cr. |

The same launch save took 351.90 simulation seconds using Objective and Dock and 223.05 using known lanes, in 50 ms steps up to the final landing sequence. Manual flight, the choice of witness and which receipt to file remain with the pilot. Repeat on desktop and phone with live graphics and radio. Check the perceived wait on each leg and whether an unfamiliar pilot finds the gate request.

### Milo’s hail and Kade’s receiver

Continue [at Hearth](http://127.0.0.1:8942/carrier-771/review-ashby.html?start=milogate) with the paid Waylark. Plot a course to the Sunward gate. At the end of the lane use the selected target to dock. The onward route appears again after the encounter. An old control from the previous leg cannot make a decision for the pilot.

* [Hail](http://127.0.0.1:8942/carrier-771/review-ashby.html?start=milohail) · Fly alongside Milo. Stay within 230 m for six seconds. The permit is copied before the patrol arrives. A copy alone does not summon traffic control.
* [Open channel](http://127.0.0.1:8942/carrier-771/review-ashby.html?start=plea) · Nine seconds remained on this pilot’s clock both before and after restoring. Relay the permit to recall Shear flight, or retain it privately. Letting the window expire also leaves the patrol free to act.
* [Traffic receipt](http://127.0.0.1:8942/carrier-771/review-ashby.html?start=canteenlive) · Control witnessed SR–539. Rook tells Kade the pilot got away and warns against naming him. [Private copy](http://127.0.0.1:8942/carrier-771/review-ashby.html?start=canteenloss) · In this run the lighter was destroyed. The lost ship used to stay on the helm in formation and orders continued to say to follow it. The loss now releases that course immediately. The receiver displays what the signature will cover. The private permit stays aboard.

Fixed-step flight simulation, no rendering or sound. Direct flight from Hearth to the crossing took 173.65 s. Using the travel controls and restoring at 45 s took 92.95 s. Onward from the receipt and private outcomes to the landing sequence took 71 and 74.5 s respectively with the same restore point in elapsed time. Actions were dispatched by the test pilot as they became available. This does not measure how long it takes a person to find the controls. Check on desktop and landscape phone. Check the second Ashby lead on its own saved run.

## Research convoy and return to Copper Reach

At the [flight plan](http://127.0.0.1:8942/carrier-777/review-ashby.html?start=plan), choose Launch and check the bank. An item in the locker leaves the mount empty until fitted. You can go straight to Equipment and use Launch again to return to the plan.

The paid pilot started with 24,904 cr and a single Writ. Passive formation lost Alder. Active defense with the starter gun also failed in this run. Compare [one gun](http://127.0.0.1:8942/carrier-777/review-ashby.html?start=single) and [a full bank](http://127.0.0.1:8942/carrier-777/review-ashby.html?start=defend). Three Violet Lance I purchases cost 4,470 cr. Flying from the pad, the pilot coupled at 42, restored in transit, reached Alder, scanned Iona and restored formation. Eight raiders paid 680 cr. Alder had 446/460 hull and Iona 340/340. The [ticket](http://127.0.0.1:8942/carrier-777/review-ashby.html?start=ticket) survived reload. Landing paid 3,000 cr for a balance of 24,114 cr. This was a fixed-step simulation with scripted aim. Check difficulty by hand before adjusting the encounter.

Cockpit Orders now follows the lane, rendezvous, formation, reported attacker and berth. A lost wing releases ordinary formation. A pending berth ticket follows a willing bridge or approaches independently. Stale buttons cannot cancel the pilot’s new order.

| Moment | What Rook knows | Action and recovery |
| --- | --- | --- |
| Canteen → border | Someone cleared the shipment before Kade filed her route. She needs an independent witness when the lab takes custody. | Decline and return to the table, or accept and launch. The first 290 seconds cover entry at ring 42. Stay coupled to 51. An uncoupled pilot gets the next usable relay and an onward clearance. |
| Border → Alder | Border control has to release the transponders. Alder leads, Iona flies the second transport. | Wait for clearance. A fresh 290 seconds starts when both appear. Get within 2.5 km of Alder. Form up using the Nav roster. Scanning Iona within 700 m is optional. |
| Sable Passage → Pale Reach | The raiders knew where to intercept the carriers. Kade wants to know who had the route. | When the station calls, request a berth. The carriers go first. Landing pays 3,000 cr once. Take the crew’s statement or countersign a scan on the Concourse. Either or neither lets you launch. |
| Private channel → Copper Reach | Kade is taking the short crossing. A Directorate flight ignores her challenges. | Wait for coordinates, then request a berth at the moon. During the hails the patrol clocks are optional. After the interception, get within 8 km of the moon. The landing release also requires Kade within 5 km and a clear channel. A queued berth resumes automatically. |
| Captain → relief | Kade wants Strider to hear your account. Firing during the hails changes what she says. Both replies to the offer let Rook remain independent. | Meet the captain from the Concourse. Launch, follow Greyfin to within 1 km and stay for the diversion. Greyfin waits for a straggler. The outer armor can fail while the pressure hull holds. Keep Kade and Greyfin alive. |
| Relief → next call | Kade stays with the rescue crews, then traces Greyfin. | Build another 7,000 cr in net worth. The call needs a quiet channel in independent flight at rank 7. A postponed plan is available again from Dispatch or the Hearth apron. |

**Checks.** One simulation started at Milo’s arrival, filed the permit, declined and resumed the offer, flew the lane, joined Alder, queued both berths, chose the duty reply and flew with Greyfin into the defense. Both groups of opponents were removed at contact to isolate progression. The flight used accelerated landing transitions. It does not establish difficulty or visual quality. [Regression tests](../tests/research-guidance.test.mjs) cover an interrupted lane, loss of Iona, payment, scan receipts, a queued berth through reload, Strider’s table, station armor and the rank threshold. The two post-combat review starts use separate fixtures.

### Continuous pilot check through Greyfin’s diversion

Use [private channel](http://127.0.0.1:8942/carrier-795/review-ashby.html?start=private), [patrol clocks](http://127.0.0.1:8942/carrier-795/review-ashby.html?start=clocks), [report](http://127.0.0.1:8942/carrier-795/review-ashby.html?start=brant), [Strider](http://127.0.0.1:8942/carrier-795/review-ashby.html?start=strider), [Greyfin](http://127.0.0.1:8942/carrier-795/review-ashby.html?start=reliefship) or [station defense](http://127.0.0.1:8942/carrier-795/review-ashby.html?start=palegate). Each uses the Waylark pilot who brought both transports through and scanned Iona.

* In the simulation the pilot took both freight desk choices in separate runs. The countersigned run waited for Kade’s coordinates, recorded all three clocks without firing first, restored during the first reading and defeated the patrol using flight controls. Pursuit canceled the queued berth. Orders now offers **Request berth** again once the patrol is clear. Reloading during the inner call kept the request. The pilot landed with 24,369 cr.
* At the table a wrong clock and a wrong eyelet survived reload. The player could still choose Brant, obtain the signature and mark the right shoe. Both the civilian reply with the sent drawing and the duty question with the pocketed drawing retained the correct records and unlocked the relief flight.
* The civilian pilot used **Form up with Greyfin** from 10.56 km. The simulation reached the private call at 970 m, restored formation through reload, heard the diversion at 84.5 seconds and entered the defense at 130.9 seconds. Outer armor had already failed. This route measures outer armor. Depleting it cannot breach the inhabited pressure hull on this version of the mission. Losing command ships can force a retry. Automated flight does not establish player difficulty.
* The same pilot used the nearest hostile command, pursuit and aimed fire. At 45 seconds the shield read about 50 of 90. The [damage report](http://127.0.0.1:8942/carrier-797/review-ashby.html?start=berthclear) started just before the independent bomber timer ran out. The [late bomber flight](http://127.0.0.1:8942/carrier-797/review-ashby.html?start=reportwing) now appears on the HUD with an optional cover order. Reloading here preserved the station objective and all three marks. Waiting through the report released [independent flight](http://127.0.0.1:8942/carrier-797/review-ashby.html?start=dispatchopen) with all three cruisers, a 3,000 cr settlement, 28,269 cr total, the signed record and the sent drawing.

### Independent rescue and the flight home

The relief pilot had 28,269 cr, 32,445 cr of net worth and a 39,445 cr target. Trading, salvage and other contracts remain valid. No course changes until the pilot chooses a control. A refused employer can leave the rescue unavailable even with permission to dock.

* [A borrowed suit](http://127.0.0.1:8942/carrier-803/review-ashby.html?start=suitlead) opens from Dispatch. Take three bearings, approach each listening post within 420 m, then tractor the pod. At the [infirmary](http://127.0.0.1:8942/carrier-803/review-ashby.html?start=infirmary) compare the issue name and identity disc. Naming Mina first, reloading and identifying Jori paid 4,600 cr once. The pilot needed 2,400 cr more.
* [Morning Rounds](http://127.0.0.1:8942/carrier-803/review-ashby.html?start=wardcrew) can share a generated listing with a named support flight. The reviewed offer paid 3,200 cr, with two Spindle pilots, two opponents and three in reserve. Review the offer before taking it. Plot the intercept and [scan a marked ship](http://127.0.0.1:8942/carrier-803/review-ashby.html?start=ferryscan) before reserves arrive. Compare [early](http://127.0.0.1:8942/carrier-803/review-ashby.html?start=ferryearly) and [missed](http://127.0.0.1:8942/carrier-803/review-ashby.html?start=ferrylate) warnings. Mina and Jori get home or sleep in the infirmary. The family message and support roll both survive.
* Both flight simulations finished at rank 7, 36,069 cr and 40,245 cr of net worth. Wait for a clear channel. Use **Route and dock** for the [Meridian gate](http://127.0.0.1:8942/carrier-803/review-ashby.html?start=aproncourse), then again for [Hearth](http://127.0.0.1:8942/carrier-803/review-ashby.html?start=lastrelay). Both legs survived reloads. Compare Strider’s signed strip with Greyfin’s casualty date. [Jori’s message](http://127.0.0.1:8942/carrier-803/review-ashby.html?start=joriletter) lets Rook tune the rescue cradle and return to Kade’s private plan.

## Hearth casualty report and escape

| Moment | What changes | Action and verification |
| --- | --- | --- |
| Casualty roll → private plan | The roll lists Greyfin as lost five years ago. Rook spoke with Strider yesterday. Rook remembers either his civilian frequency or the signature on Strider’s orders. | Read the plan to trace the cruiser from Copper Reach. A proposed fee of 7,000 cr is distinct from the rank requirement already met. Declining leaves the contract slot free. Return to Kade by the ship. |
| Kez → officer | Kez was on the rescue boat. The stone was hidden in his coat. Asking about the buyer yields half a tailor’s ticket. Asking how he found Rook yields the bent ladder rung. | After a detour use Concourse → Return to the ship. Stow the stone after the confrontation. The pilot log retains the chosen clue and explains why the trip to Sunward has to wait. |
| Warrant → diversion | Kade knows someone in the badlands who can examine the stone. The Navy closes Juniper and the Resolute blocks the academy ring. | Go To the Juniper approach with Kade. The ring refuses coupling. Stay with her until Strider answers. Check which reply from the canteen he remembers. |

**Checks.** Both Strider replies reached the diversion through a postponed plan and a save after Kez’s question. A separate flight continued to Strider’s relief. The paired review starts begin with the civilian frequency. The second uses the deferred route back to Kade with Milo alive. A full escape and comparison at Beckford remain to be reviewed.

### Continuous flight from the warrant to the night launch

* [Watch sheet](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=rubbing) → [fitter’s name](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=fitter). Reloaded with one shaded line and after the wrong ship. Greyfin had 98% hull. Leaving the signature and declining led to [Kade holding the plan](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=heldplan). Asking Kez about the buyer gave the [ticket](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=apronticket). Tearing off the name, joining immediately and asking how he found Rook gave the [ladder clue](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=ladder).
* [Juniper](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=warrant) → [Kade’s diversion](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=diversion). The Waylark started with no shield batteries. Rook can visit Repairs. Buying three batteries and three nanobots cost 1,200 cr and left 34,869 cr. Waiting at Juniper left the pilot over 6 km from the blockade. Use **Form up with Kade** on diversion. A pilot can still die in formation. Watch hull, shields and reserves.
* [Three taps](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=taps) → [mid-tow](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=winch). The tuned cradle exposes **Locate lifeboat** in Orders while the ring is closed. Tractor the selected crew within 1.5 km. Each tow is independent. The first survived a reload. Another run with fresh stores retrieved all three crews and left through the [academy lane](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=academylane).
* A disruption 1.65 seconds after coupling left the original flight stranded under fire. Each lane now shows the repair countdown, then offers re-entry. Test both legs, including Cresset after first coupling. Follow [Cresset](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=cressetlane) to the [outer fix](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=outerfix). Reloading en route preserved the approach through all three turns. Dock at Beckford and let Kade clear the berth.
* At [Beckford](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=threecrews), the rescued sailor answered Jori’s pattern. At [Ada’s switchboard](http://127.0.0.1:8942/carrier-805/review-ashby.html?start=tug) a wrong room, reload and replay all worked. Connect the cook to the chart room, the cot to the cargo flat and the twins to the drying room. The tug accepted all three after Rook called the mate. Confirmation from Ada is still due.

## Beckford and the flight to Lantern Anchor

| Moment | What Rook knows | Player action and verification |
| --- | --- | --- |
| Cresset → Beckford | Kade knows a scientist who can read Kez’s stone. Survey pilots can take a quiet route through the dust. | Use Objective and Go To on each fix. At the intake use Dock. Once the berth is queued, wait for Kade’s identification. |
| Lab → alarm | Van Esch needs to see the stone. The infirmary needs an evacuation plan. | Continue the conversation. The patient call and lamp comparison are optional. Return from either and check which account Van Esch heard from Rook. |
| Lower collar → survey gate | Van Esch has given Rook a lead on Rowan Quill. A patrol has found the lab. | Listen, then cover Kade’s turn. When the gate opens, use Dock and let Kade cross first. Continue should restore the pending crossing. Taking control should cancel it. |
| Ice → Lantern Anchor | Bell has offered shelter. Kade can only wait so long. | Request a berth. The countdown starts when Kade docks. At the press, check the missing flights or repair the seat before finishing with Mair. Stay and refit leads to the Concourse. Launch to rejoin Kade. |

**Checks.** The lab tests carry the ticket through the lamp comparison and a save, and the ladder account through a visit without the bench exam. Both reach the alarm. The approach, gate queue and Lantern landing use separate fixtures. Fly this stretch continuously to judge timing and narrative pacing.

## Lantern Anchor → Greyhaven

| Moment | What Rook knows | Player action and verification |
| --- | --- | --- |
| Launch → incoming pairs | Mair provided two fixes. Kade must clear the collar and brief Rook. | Hold near the mine. From 14 seconds into the sortie, going beyond 6 km from Kade starts a ten-second loss timer when she is in flight. Use Objective and Go To to rejoin. The countdown clears on return or on the last hostile loss. |
| Bell’s farewell → separate routes | Flying together would give away their escape. Kade will look for Quill. Rook knows someone on Greyhaven who can shelter him. | Wait for Kade’s instructions. The plotted hole leads to Greyhaven. Select Objective and Dock. At Greyhaven use Dock on the planetary ring. |
| Concourse → Tobin’s shop | Rook lived above the shop as Tobin’s apprentice. The harbour watch came looking for him twice. | Visit the equipment shop. Tell Tobin about Van Esch or take a minute. The station ledger changes the first reply. Inspecting the tin is optional. |
| Tool tin → counter | Tobin set aside Rook’s share of their first rebuild. | Release the hasp and lift the tray. Back to Tobin resumes the conversation. Open the counter, then return to the Concourse. The 25,000 credits are granted once on first entry to this shop, even when the pilot does not open the tin or buy anything. |

**Checks.** A simulation began 6.1 km away during the raid, verified that the warning preserved an existing lock and used Objective and Go To to return to Kade. A separate reload restored five remaining seconds. The shop tests follow a quiet reply through leaving the counter and a direct reply through reloading a moving tray. The two review pilots use separate setups. The landing and escape still need an uninterrupted human flight.

## Greyhaven → the university

| Moment | What Rook knows | Player action and verification |
| --- | --- | --- |
| Leaving Tobin → independent work | Kade is still tracing Quill. The money in the tin was already paid before the new earnings target started. | Increase net worth by 10,000 credits on a current pilot. Compare the log, Orders and Dispatch after each job. Older pilots without a chapter target keep their previous rank threshold. |
| Rank 9 → private dispatch | Kade has found someone who flew for the university. | While docked choose Dispatch and Plot a course to Scholar’s Reach. In flight, let Kade finish her call. Objective selects the crossing after she marks it. Dock with it. Check the route with and without the known shortcut. |
| University bar → interview | Kade is holding a seat. The interview is unpaid. | On the Concourse choose Join Kade at the table. Leave, reload and come back. Listen to Voss and check which detail from the docket Rook follows. He returns to Tobin much later with Kade and Senet. |

**Checks.** The threshold regression supplies the earnings in two increments, then uses Dispatch and launch. Separate tests verify the queued call, gate selection during combat, refusal and joining the interview after Continue. A separate market simulation bought 20 units of Pharmaceuticals on Greyhaven and sold them at Cedar Crossing Station for 800 credits profit per trip. At 9,600 earned, the log showed 400 remaining. At 10,400 it offered the university course. The test used the actual counters and accelerated travel between ports. It caught an old Ashby summary leaking into later chapters. Compare the pacing of mixed jobs with this repeated route in real flight.

## From Voss’s interview to Senet’s evacuation

| Moment | What Rook knows | Action to verify |
| --- | --- | --- |
| Empty chair → blue docket | A damaged number on the university paperwork may lead to Quill. | Try either question. Turn the docket over, check GA 4716, reload and return to the landing pad. |
| Research yards → Rift-3 | Kade has to arrange passage. The delay by the battleship is intentional. | Launch. Wait for Kade to mark the first lane. Select Objective and Dock. Wait for the watch to answer, take the second lane, then wait for gate clearance and dock with the gate. |
| Glass Anchor → landing ring | The commercial grounding order is for the freighters. Kade is asking for university clearance. | Take the marked lane. If out of radio range, use Go To and approach within 3 km of Glass Anchor. Wait for the landing fix. Use Go To for the ring, hold for contact, clear four fighters and let Kade regroup. Dock when cleared. |
| Field number → evacuation | Senet recognizes the marks. The crew fills the freighter, so Rook has to carry the stone. | Trace the lamp into the cut. Choose who keeps the docket. Lower the work light and compare the incisions. Open the hatch to mount both panels on the service rails. Check that all eight people are accounted for before launch. |

**Checks.** The automated route reads the Orders button and invokes its action, including selection and clearance waits. An old lane button must do nothing after the objective changes. Separate checks cover both questions and returning to the interview. The simulation skips cinematic playback and supplies combat losses once the attack begins. Still check whether the instructions are readable alongside the actual radio calls and whether a first-time pilot knows when to wait.

## From the broken ring to Wick Sound

| Moment | Why it matters | Orders and fallback |
| --- | --- | --- |
| Pursuit → Quiet pocket | Senet has eight people in the Dapple Mare. Rook carries the panels. More interceptors replace any destroyed wave. | Evade while Senet finds a way through the ice. Once the mark appears, use Go To Quiet pocket. |
| Listening stop → berth | Kade listens for pursuit. Senet knows a survey station with a darkroom. | Hold. Formation starts automatically. If you disengage, wait for the fix and use Go To Wick Sound. Within 1.5 km wait for Senet’s berth report. Dock when the button changes. |
| Darkroom → alarm | The photograph dates the find. Someone substituted river stones of the same weight. Quill’s notes may explain the bearings. | Place the print, optionally compare the nick on Kez’s stone and examine the half-ticket, then join Senet at the window. Listen to the receiver. Rook takes the print back to the deck. The crew is aboard Senet’s ship. |

**Checks.** A simulated flight survived from launch through docking with the starting loadout, using only the Orders buttons and no supplied combat outcomes. A second run broke formation and used Go To to recover. Continue restored the comparison, open ticket, pressure alarm and launch deck. Check the time under fire in a live playthrough. In the simulation the route appeared after 47 seconds, with hull down to 55 percent when the pilot waited in place.

## Wick Sound perimeter to the Greyhaven passage

| Moment | Information earned | How to check |
| --- | --- | --- |
| Station attack → survey hole | An unidentified pilot protests the order to fire on a survey boat. The gate has a customs transmitter. | Clear the pursuit and stay with Senet. Follow Kade automatically or approach the survey hole on ship power. Manual passage is available within 2.5 km. Orders waits for Kade to ask Rook to go first. |
| Crossing → Amber Crossing relay | All eight made it out. Kade sends the first fix while Senet explains the mark on the rim. | Use Go To relay. Approaching the relay triggers a hail. Hold fire and listen for two pilots to identify themselves. |
| Voll’s account → trust | Voll says she refused the order. Senet recognizes the voice from Wick Sound. | Before Senet speaks, check that the log only reports the pilots’ claim. Afterwards open Radio recordings to compare the perimeter call, the hail and Senet’s reply. The player does not choose a side here. |
| Passage → Greyhaven | The Margravine is blocking the route. The Dapple Mare is carrying the crew on auxiliary power. | Use Go To passage. Hold with Senet until Voll completes her pass. Clear the remaining escorts, listen for clearance, then Dock with passage. |

**Checks.** The simulation used the live Orders actions and supplied combat outcomes at Wick Sound and during the second wave. Verified both crossings and that the three calls appear together on the recorder after Senet identifies the speaker. An early crossing by hand can carry pending radio instructions across the jump. Review that route for timing.

## Coming home with the panels

| Moment | What changed | Verify on return |
| --- | --- | --- |
| Greyhaven relay → landing | Voll intends to give the Crown the flight record. Kade has arranged to meet Tobin. | Let Kade mark the lane. Take relay three on the Greyhaven side and wait for clearance in orbit. Dock at Greyhaven. The log should immediately direct you to Visit Tobin’s equipment shop on the Concourse. |
| Service door → receipt | Senet saw the crew onto the tram. The rack is still on Rook’s ship and the panels must stay in order. | Inspect GA 4716 if you have the copy. Reload while reading it. Sign the panels over. Reload again to confirm Senet has them. |
| Return to the Concourse → next call | Senet needs somewhere safe to read the panels. Kade will trace the pilot who flew Quill. Eight people need feeding. | Increase net worth by 16,000 cr on a new pilot. Take contracts, trade or sell salvage. At rank 11 look for the Wager in Dispatch. When qualifying at a port, wait for Kade’s launch call to finish before docking again. |

**Checks.** A simulated flight following the Wick departure reached Greyhaven, docked and opened the shop. Before the fix the Concourse log continued to tell the player to land. The regression follows the rack through signing and the end of the chapter. A separate pilot receives two simulated payments of 7,500 and 8,500 credits. Verify the remaining amount on reload and compare a postponed invitation at the Wager. Check the actual earning pace and make sure the repeatable local jobs fit the urgency of the search.

## The Wager and the road to Bellwether

| Moment | What Rook knows | What to check |
| --- | --- | --- |
| Bar → observation deck | Senet needs Quill’s help. Hollis flew Quill to the mines. | Ask about the watch or offer the fare. Neither commits you. Decline, leave and return to the lounge. Check that Hollis remembers Rook. |
| Wager → starting grid | Winning buys a location. Bringing Quill home is still Rook’s job. | Pick a circuit on the Concourse. Launch and let the autopilot stage the ship, or use Objective and Go To after an interruption. Acknowledge the first Founders’ start to release the clock. |
| Opening ring → last crossing | The first gate is also the Founders’ finish. | Engage Cruise and use Boost during the charge. Aim at gold, look ahead to blue and keep clear of Hollis. Watch the timer on each gate. After a loss check the outside turn and rematch. |
| Win → chart | Hollis promised an answer in person. The race has distracted the crowd. | Request docking even while the deck is closed. Wait for clearance. On the deck read the four fixes and copy either approach. Verify the notebook and next orders after Continue. |
| Chart → pressure doors | The mine is where Quill went to stay off the books. | Follow the surveyed fix or all five outer rings and the channel light. Go To hands off between marks. Listen for the examiner and Pike before the defense begins. Check the pause screen as the speaker changes. |
| Loading apron → ore loader | Senet sent Rook. Hollis supplied the route. Quill doubts another visitor with an introduction. | Describe the field print or use Kez’s receipt. If the brake log is available compare both dates. Find out why Quill’s transport has to come along. Return to the deck and launch. |

**Reproduction.** The old opening line took Hollis from the left berth through Rook’s path. A recorded steering run drew a foul before gate one. New starts keep him left at gate one. Saved laps that already have a rival position keep their former path. The same Waylark now clears all 22 gates in about 74 simulated seconds and requests a berth while the racers are returning. This checks physical clearance for one racing line. Verify the feel with manual steering.

**Review coverage.** The local starts from the watch through the ore loader use one seeded visit to the Wager. The script flies the race, docks, takes the survey route and waits through the radio challenge. It supplies the successful defense outcome before docking at Bellwether. The outer circuit, evidence variants and reloads have separate checks. Review the crew’s delivery and pacing with sound, especially Rook’s answer about Senet. Check the full defense under player control.

## The Long Measure’s departure

Wait for the shared launch corridor. Quill leaves first. Both a full launch and skipping should show him clear of Rook’s path. Before the fix, skipping put both ships at the same exit coordinates on both charts. The full sequence moved Quill toward the ore loader. Skipping now flies the remaining seconds for departing ships that have cleared port control.

Follow Quill and let his rendezvous call finish on the surveyed route. Take the lead to the survey fix. Check that the first sign of trouble is the loss of the transport’s drive. The pilot log should only identify the gunboat once the contacts appear. The checks in `tests/long-measure-departure.test.mjs` include a cold restore, immediate and partial skips and the ambush handoff.

## The Long Measure, the return to Greyhaven and Krell’s invitation

| Moment | What the player needs to know | Verification |
| --- | --- | --- |
| Quill takes the radio → survey fix | The instruments are aboard the Long Measure. Quill needs Rook to lead. | Hold alongside until the call ends, then use Go To. A recall on the outbound run changes Objective to Quill beyond 5 km. Rejoin to get the route back. A separately selected contact stays selected. |
| Drive failure → new heading | The first contact interferes with Quill’s drive. Even after the drive restarts the convoy is exposed. | Check the interceptors after the restart. When Pike has been lost, wait for Quill to give the departure order. Go To leads to the passage approach. |
| Reinforcements → passage | Clearing the hole gives Quill a chance to synchronize both ships. | Dock can queue before the call ends. If you stay outside 2.3 km on the surveyed route, the second warning period expires after 25 more seconds. Inside that range the second timer holds. Come within 1 km to join. The outer route uses the ordinary crossing without that window. |
| Jump → planetary relay | The gate request and the actual transfer are separate save states. | Continue after requesting the jump and again while crossing. Both should reach Greyhaven without another Dock. Use the planet-bound relay after Quill’s order. |
| Concourse → reunion | The delivery pays at landing. Senet believes Quill died. | Select Go to the equipment shop. Compare the names of any missing watch pilots with the flight. Hear why Quill stayed away and what Krell told him. Check that the log follows the examiners at the door. |
| Scientists’ escape → departure | The examiners are watching both exits. Krell offered shelter. | Hear Kade’s plan. Finish business here keeps the offer open under Speak to Tobin. Signing commits Rook. Choose the tug crews or ask Tobin to close. Return to port and launch. The ship joins Kade automatically. |

**Reproduction.** A save half a second into the outer crossing restored in Greenwater without a jump. Waiting 90 seconds did nothing. The save now carries the motion and resolves the mouth in the new world. A separate failure occurred when the new cockpit button sent its label instead of F3. The test uses the actual Orders button and a cold restore to catch either failure.

**Coverage.** The new review starts use the same Waylark as the race, with Greyhaven surveyed. The rehearsal supplies battle outcomes, loses Pike and chooses the tug crews. Separate tests exercise an intact escort, the other promise, the timers, interrupted flight and both routes. Verify manually flown combat, radio pacing and the readability of the header on small landscape screens.

## Greyhaven to the Drift gate

| Transition | Why the order changes | What the pilot does |
| --- | --- | --- |
| Shop → intercept | Quill and Senet have the stone and Krell’s offer of shelter. They need two ships. Kade spots the wakes while Quill explains the route. | Formation engages on launch. If you break away, use Orders to select Kade and rejoin. Hold fire through the examiner’s final warning. |
| Long Measure → Cobalt Crossing | The examiner has Quill’s drive signature. When one ship goes down, the other breaks contact. | Stay with the transports. When Kade calls the lane, select the marked relay and Dock. During the ride the timer replaces the boarding instruction. |
| Freight ledger → second lane | The glass receipt gives Quill a reason to be here. A warrant for both ships has reached the exchange. | Stay clear of the exit. Protect both transports when Kade calls. Two ships cloak after two losses. Let them go and wait for the outbound line. |
| Registry → Sunday Best | One wing guards the cruiser while another attacks the freight gallery. The tow frequency brings back the choice at the shop. | Watch the outpost. Clear the cruiser and the remaining fighters. Tobin’s identity appears with his call. Rook’s log and his reply distinguish asking him to call his crew from telling him to close up. |
| Flight sheet → Drift-31 | The outpost can clear both transports and offer repairs. | Select the outpost for repairs or Dock at the gate. An early request waits for roll call and the other ships. On the far side, wait for the first Cedar Hollow relay. |

The rehearsal flies the HUD with normal radio and navigation time. It supplies combat outcomes. Both promises lead to relief. The save check covers a coupled lane, a queued jump and an active crossing. A save half a second inside the gate used to restart the transit. Verify the actual battles and the timing of the reveal by ear.

## Through the ice to Anja’s counter

| Transition | Why the order changes | What the pilot does |
| --- | --- | --- |
| Ice water → pump watch | Tobin used to haul water here. Silence on a usually reliable channel worries him. | Ride to Cedar Hollow. Let Sunday Best hail the pump watch. Use Go To on the gate approach when Kade marks it. |
| Silent gate → construction line | The direct way to Drift-29 is blocked. Tobin knows which parts of the unfinished line have power. | Use Go To at bare frame A8. Wait for Tobin’s reading. Dock at coil A7 and give both research boats priority. Stay coupled through the last working light. |
| Forced exit → ice rendezvous | Two gunboats follow Rook while the rest of the fleet is occupied at the gate. | Stay with Tobin until the transports get clear. Rejoin Quill in the ice. Wait for roll call. Take the jump hole he found. |
| Drift-29 → receiving gallery | Quill used the station to contact his father. He wants to speak privately to Krell. | Wait for the station fix. Dock to request a place behind Long Measure. The queued approach releases once Quill lands. |
| Concourse → methane field | Anja needs something Krell will recognize. Rook can rely on the photograph or Senet’s work on the stone. | Ask the operator for Krell. Choose the detail to transmit. Return to port for Kade’s battery delivery and launch for the reply. Check that Quill reports the chosen detail before the coordinates become available. |

The ice rehearsal supplies the two pursuer losses. A save 0.7 seconds inside the hole previously returned Rook to Drift-31 with no active crossing. The rehearsal reloads at that point and again in the station queue and at the choice of messages. Verify timing and difficulty in manual flight, including the escape with both gunboats still active.

## Krell’s Refuge · Juniper Hollow to the chart room

| What the pilot knows | What to do |
| --- | --- |
| Anja passed on a personal detail. Quill hears two taps. | Use Go To on the coordinates. Hold when Senet calls out movement. The first captain to answer is trying to board Quill. Wait for a second flight to repeat the detail. |
| Quill recognizes Shear. | Let the transports break away. The combat count begins when Shear hands control back. Use Objective to select a contact. When the count reaches zero, wait for Shear’s all clear. |
| The scientists have gone on ahead. | Use Go To at the survey fix. Regroup before following Shear. Select the Drift-23 hole and Dock. An early request waits for clearance and both ships. During transit, stay aboard. |
| Three lights mark the landing watch. | Dock at the rock. Quill’s Long Measure goes first. On the concourse, approach the guard. Quill carried the photograph even if Anja sent Senet’s reading. |
| Krell offers shelter. | Rejoin the scientists in the chart room. Ask about the missing people or the rescue pilots. After Quill identifies the Meridian Folio, Krell names the museum board member. Kade travels with Rook. Senet and Quill keep the keys. |

The log used to repeat the survey marker’s name without explaining how to reach it and ask for clearance during the crossing. Check the controls, the paused log and a saved crossing. Test through `privatewire` with both messages. The thirteen follow-up starts use the field reading and rescue question. The rehearsal supplies hostile losses after `shearbreak`. A flight through combat under player control remains open.

### From the Folio to Onda’s offer

The twelve starts from `pilotlight` through `noodlemail` continue the route above. Shear One marks the tide hole. Queue the crossing, wait for the guide to turn and listen to Kade. On the far side, ride the factory line to Willow Landing and change to the harbour line. Request clearance at the orbital ring. Meet Hasumi on the concourse. She needs time to trace the case. Dispatch, trade and salvage can finance the search. The log tracks the remaining increase in net worth.

The last start supplies earnings to reach rank 14. It tests the invitation separately from earning the money. Plot Kade’s course from Dispatch, follow the crossing and inbound relays, then take the stairs below arrivals at Slate Landing. Inspect the pencil marks on Onda’s pass and decide how to protect the workers. Deferring the flight should retain that decision.

### Through the old freight hole

After the toast, launch from Slate Landing. Onda calls for Rook to take point. Join the lane and stay aboard to the last relay. Wait there for his detour, then fly to the assembly point. Using the registered gate would alert the clerks. Kaoru’s challenge identifies the three pilots from the shipyard. When Onda gives the new bearing, queue the freight hole and let the rest of the wing close up.

Listen for Haruto. Approach Glass Heron with Onda. Once the escorts reveal themselves, protect the workers as promised at the noodle counter. Within 650 m, send two long flashes with a cooling interval or read the clock and scan the north radiator for the missing apprentice. Check that the pressure countdown and both parts of the task survive a reload. The shipment and the safety of the shift are separate concerns.

The automated checks cover both signals and a save 0.7 seconds into each freight crossing. Check the actual flight in real time, especially whether there is time to understand the radio and find the controls under pressure. Follow Sumi’s account through the cargo hold and check what Hasumi knows with and without the original inspection slip.

## The two names on the roll

The [yard rehearsal](../scripts/play/yard-pilot.mjs) carries one pilot from Kade’s invitation to the return of the scouts’ dispatch condition. Earlier earnings are supplied. At Slate Landing the pilot spends 42,020 cr on a Surveyor, three Violet Lance I mounts and upgrades, leaving 7,280 cr. Follow the reroute, wait for the wing to cross, then compare the time clock with Sumi’s roll and scan the radiator.

At the radiator one shot towards a battery 546 m away hit the service hall after 156 m. The tracker now checks the yard geometry before recommending a side. Move clear of the gantry if the marked battery is obscured. The rescue control retrieves the two workers even near unrelated cargo. Check both clocks, guard the boarding car, form up on Glass Heron, break away for the four pursuers, then rejoin for the receiving mast. Scripted aim cannot establish how forgiving the fight is for a new pilot.

The pilot arrived with both workers. The 10,000 cr settlement and 3,200 cr recovery payment left 20,480 cr after the hold scene, including after reload. Compare sending the worker’s signature with copying only the berth code. Both decisions were checked separately. The rehearsal ends with the latter and the rank 16 dispatch still due. A separate check supplied the required earnings and followed Onda back to the chart table to copy the eastern bearing. Still fly the intervening contracts without supplied earnings.

## The eastern bearing

The [launch pilot](http://127.0.0.1:8942/carrier-685/review-starts.html?start=bearing) copied the bearing at the chart table. The rank interval was supplied. Listen on the yard channel. Take the marked passage with Objective and Dock. The [queued jump](http://127.0.0.1:8942/carrier-685/review-starts.html?start=ondahold) can be cancelled with Escape. Loading 0.7 seconds into either crossing now keeps the ship in transit. The return test stages the wing at the western aperture.

At the [eastern exit](http://127.0.0.1:8942/carrier-685/review-starts.html?start=orelift), wait for Onda’s bearing, use Go To and get within 1.5 km of the lift. Wait for the chart before leaving for Cedar Spire. The simulation reached the ore lift at 1,497 m, saved, reloaded, heard the relief pilots, and flew to the [seven contacts](http://127.0.0.1:8942/carrier-685/review-starts.html?start=intercept). At 3 km Onda calls his flight back. Select him and rejoin until within 2.5 km. The marker returns to a fighter without taking away a selected target. The same pilot with scripted aim reached the [landing gallery approach](http://127.0.0.1:8942/carrier-685/review-starts.html?start=gallery) after three wing losses. These five additional starts are local snapshots of a simulation run.

## At the landing gallery

Both pilots started at the shield line with the same Surveyor and ten batteries. The southern generator was 5,813 m away. Rock interrupted the sight line at 4,965 m. The eastern one was 6,071 m away in clear view. Target selection now prefers that opening. Use **Objective** (N) or **Check clear targets** after moving. In the shaft, the three route lights keep priority. Approaching within range still leaves positioning and aiming to the pilot.

**Plot lower service bore** reached all three lights, including after a save ten seconds into the run. All four generators had clear center lines at the upper light. The rehearsal had used its ten batteries by then. A straight approach and the first shaft attack both ended in ship loss. Keeping lateral motion improved survival, but the scripted pilot still needs a complete gallery run. Check in real time before changing the balance.

**Retry from Cedar Spire formation** restores the wing, losses, ship, credits and remaining supplies from the end of the patrol. The ore lift stays available if reserves were too low. Repeated retries preserve both options without nesting save files. Older saves with only the lift can still use it. The loss screen also names the actual checkpoints from Slate Landing to Quiet Landing and on leaving the gallery. These recordings carry no recovery fee.

Next check the final approach with the Surveyor and a better equipped pilot. Land, follow the gallery conversation and try Hasumi’s departure. Test Kade’s diversion during flight as well as with the targeted regression. The return to Brass Spire and debrief still need a continuous run.

## The service tag and the empty chair

[Return with the Shrike](http://127.0.0.1:8942/carrier-687/review-starts.html?start=shrike) or [pick up at the upper light](http://127.0.0.1:8942/carrier-687/review-starts.html?start=upperlight). The same rank 16 pilot traded at Brass Spire for a Shrike with four Violet Lance IV mounts and three reactor upgrades. Of the supplied balance of 50,480 cr, 12,396 cr remained. The flight reached the formation break with three wing losses. The upper light was reached at full shield with no batteries left. A scripted climb put two generators out before ship loss. A landing still needs verification.

The four starts below use **staged station visits**. They verify dialogue and saves separately from the flight.

* [The valve](http://127.0.0.1:8942/carrier-687/review-starts.html?start=valve) — Choose a photograph or remember the location for Sumi. Open the museum, inspect the seal and take the Folio. Check the pressure door prompt after restoring.
* [The landing deck](http://127.0.0.1:8942/carrier-687/review-starts.html?start=restraint) — Secure the Folio and launch with Hasumi. The service lift is behind you.
* [The empty chair](http://127.0.0.1:8942/carrier-687/review-starts.html?start=emptychair) — Sit down with Kade. Tell Sumi what Onda did or what he asked. Hand the Folio to Kade before hearing Hasumi’s next lead.
* [Hasumi’s offer](http://127.0.0.1:8942/carrier-687/review-starts.html?start=suppertable) — Defer the job, leave the table and reload. Return through the concourse. Confirm that Hasumi still has the address and Kade still has the Folio.

## From the gallery to Brass Spire

[18 local starts](http://127.0.0.1:8942/carrier-697/review-arch.html?start=shrike) from the same build as the [bar review](http://127.0.0.1:8942/carrier-697/review-hearth.html). These supersede the staged gallery and home visits for checking the route.

* **Approach.** Both the high approach and the [service bore](http://127.0.0.1:8942/carrier-697/review-arch.html?start=upperlight) reached the landing gallery in the purchased Shrike. The scripted pilot used the same starting rank and credit allowance described above. It flew with 30 Hz simulation ticks, normal steering, supply, selection and fire inputs. The pilot turned earlier and maintained lateral movement above the rim. Both attempts exhausted the batteries and repair bots. No change to enemies, damage or supplies. Surveyor success and human difficulty remain open.
* **Take the Folio.** The [valve](http://127.0.0.1:8942/carrier-697/review-arch.html?start=tag) is from the service bore landing. Remember the location, enter the gallery, inspect the museum seal, take the Folio and return through the lift. [Launch with Hasumi](http://127.0.0.1:8942/carrier-697/review-arch.html?start=hasumi). Order the western passage. At 17 km the pilot disengages while Kade gives her position.
* **Answer Kade.** On the [distress call](http://127.0.0.1:8942/carrier-697/review-arch.html?start=kade) approach within 2.5 km. Select a pursuer and close on it using the HUD or N then F2. F2 toggles tracking for these ships so the HUD drops the approach action once tracking begins. Six ships were present when the pilot reached Kade. The wing assisted through the last contact.
* **Bring the Folio home.** [Regroup](http://127.0.0.1:8942/carrier-697/review-arch.html?start=regroup), take the western passage and request landing. The pilot checked the [receiving queue](http://127.0.0.1:8942/carrier-697/review-arch.html?start=queue) and landed at Brass Spire with the Folio still in Rook’s custody. [Sit with Kade](http://127.0.0.1:8942/carrier-697/review-arch.html?start=chair) to give Sumi the account.

The route used saved pilots between segments. These were simulated flights with the renderer disabled, including a flight-camera projection for pointer aim. They establish that the route can be flown and resumed. They do not verify the visual result or the time a first-time player would take.

## The folded address and the two freight lanes

[30 local review starts](http://127.0.0.1:8942/carrier-701/review-starts.html?start=offer) follow the same Shrike pilot from Brass Spire. The original rank interval was supplied. These are segmented simulation flights with saved pilots, ordinary controls and combat damage active. Test the visuals, radio timing, first-time comprehension and mobile controls separately.

1. At [Hasumi’s offer](http://127.0.0.1:8942/carrier-701/review-starts.html?start=offer), accept for [the original](http://127.0.0.1:8942/carrier-701/review-starts.html?start=original) or defer, leave and come back for [Kade’s copy](http://127.0.0.1:8942/carrier-701/review-starts.html?start=copy). Turn it over. Read the Sunday tally, pocket the address and check the log. The handwritten six leads to the scales.
2. [Join Hasumi](http://127.0.0.1:8942/carrier-701/review-starts.html?start=hasumi) with N then F4. Stay in formation through the scout’s signal. Select the opening and cross with N then F3. In [the clearing](http://127.0.0.1:8942/carrier-701/review-starts.html?start=fleet), keep Hasumi within 6 km. The test pilot broke the screen via eight fighters. Wait for the withdrawal order. [Fly for Eisenmark](http://127.0.0.1:8942/carrier-701/review-starts.html?start=recall).
3. Take [relay 50](http://127.0.0.1:8942/carrier-701/review-starts.html?start=inbound), then dock at the receiving ring before the countdown expires. At [the Vahls’ scales](http://127.0.0.1:8942/carrier-701/review-starts.html?start=choice), both answers lead to a written reply. Reloading now returns to that reply. Check the text after accepting or withdrawing consent.
4. Launch with Marta. Take [relay 40](http://127.0.0.1:8942/carrier-701/review-starts.html?start=outbound) to relay 46 and [wait for Salt Wren](http://127.0.0.1:8942/carrier-701/review-starts.html?start=manifest). After clearance, cross to Forge Vale. The launcher checks that the Veil passage, inbound lane and waterworks gate saves restore 0.7 s into the ride with the helm action hidden.
5. Fly [the first lane](http://127.0.0.1:8942/carrier-701/review-starts.html?start=brassrest) and [the second lane](http://127.0.0.1:8942/carrier-701/review-starts.html?start=sheds). For the last 8.5 km, approach the [landing ring](http://127.0.0.1:8942/carrier-701/review-starts.html?start=shore) with N then F2. Listen for Marta. Dock with N then F3, climb the green stairs and meet [von Kessel at the pump](http://127.0.0.1:8942/carrier-701/review-starts.html?start=coat). The new checkpoint ends on [launch for Amber Rest](http://127.0.0.1:8942/carrier-701/review-starts.html?start=amber).

## Amber Rest and Night Ferry

[47 local starts](http://127.0.0.1:8942/carrier-703/review-starts.html?start=amber) extend the same simulated Shrike flight. The launcher uses temporary pilots. Review these in the browser for comprehension, pace, performance and audio. The scripted flight used regular steering, targeting, aim and tractor inputs at 30 simulation steps per second with normal damage. Prior rank credit was supplied. The pilot saved and reloaded between segments.

1. Hold within 6 km of Otto during [the harbour defence](http://127.0.0.1:8942/carrier-703/review-starts.html?start=defense). Clear both waves, dock and open the print room. At [the harbour sheet](http://127.0.0.1:8942/carrier-703/review-starts.html?start=press-watch), all five have answered. Send the tug to the lift. Reload in the conversation. Otto should have the drawings out. This sheet covers the harbour watch, a different group from the five printers who launch with Anja.
2. Launch with the plans. Formation carried the ship past all eleven [survey lights](http://127.0.0.1:8942/carrier-703/review-starts.html?start=lamps). If separated, use N then F2 for each light. At [the slips](http://127.0.0.1:8942/carrier-703/review-starts.html?start=slips), the pilot tracked prototype four and stayed within Otto’s limit. Watch the air clocks even before the first berth falls.
3. At [escape light one](http://127.0.0.1:8942/carrier-703/review-starts.html?start=pods), Voigt and Palm are within 1.5 km. Use Tractor All or B before leaving. Their air lasts until they come aboard. The other three were out of range and expired on this route. Check alternate rescues and whether there is enough time to make a meaningful choice. Follow all eleven lights and take the second aperture. [Crossing save](http://127.0.0.1:8942/carrier-703/review-starts.html?start=tunnel) resumes 0.7 s in.
4. Wait for clearance. Otto has the first [landing slot](http://127.0.0.1:8942/carrier-703/review-starts.html?start=night). Check [the register](http://127.0.0.1:8942/carrier-703/review-starts.html?start=handover) for Palm and Voigt in sick bay, three unanswered calls and no change to the earlier harbour sheet. Pass the plans to Hasumi, then choose whether to [carry or mail the key](http://127.0.0.1:8942/carrier-703/review-starts.html?start=key). The [next briefing](http://127.0.0.1:8942/carrier-703/review-starts.html?start=vigil) follows the carry choice. Refitting should leave a clear way back to Orrel.

## Night Ferry to the inner fold

The [60 temporary pilots](http://127.0.0.1:8942/carrier-705/review-starts.html?start=vigil) include 13 additional starts in the next chapter. The same Shrike used the in-game service desk and flew both legs with normal damage. These checkpoints cover a segmented simulation. Review pacing and control discovery in live play.

* Choose [refit first](http://127.0.0.1:8942/carrier-705/review-starts.html?start=refit). Rook paid 224 credits for repairs and 10,200 to replace 26 nanobots and 25 batteries. Return to the concourse and speak to Orrel. After accepting, [launch with the full stores](http://127.0.0.1:8942/carrier-705/review-starts.html?start=full).
* Wait for Kade to call. Use N then F3 at the [Meridian passage](http://127.0.0.1:8942/carrier-705/review-starts.html?start=meridian). At [the exit](http://127.0.0.1:8942/carrier-705/review-starts.html?start=pickets) stay within 3 km of Kade. Use N and F2 to track. The simulated pilot reached the repair berth with all reserves still aboard. Revisit the balance with a less heavily equipped hull.
* Request [the lower berth](http://127.0.0.1:8942/carrier-705/review-starts.html?start=selvedge) and finish the recording. [Strider’s question](http://127.0.0.1:8942/carrier-705/review-starts.html?start=muster) changes the later letter. The simulated pilot asked about the ticket. Both answers were tested across the fold.
* Wait for Strider to take his watch away, then take the [inner fold](http://127.0.0.1:8942/carrier-705/review-starts.html?start=fold). Check both the [debris passage](http://127.0.0.1:8942/carrier-705/review-starts.html?start=debris) and [fold](http://127.0.0.1:8942/carrier-705/review-starts.html?start=foldcross) mid-transit. Both restored 0.7 seconds in. [Regroup](http://127.0.0.1:8942/carrier-705/review-starts.html?start=array) to continue through the listening station.

## The prison and the three boats

[85 local starts](http://127.0.0.1:8942/carrier-711/review-starts.html?start=dish) continue the Shrike simulation with damage enabled and pauses between legs. The rescue segments used scripted inputs for batteries, the lamp and the tractor. Review human reaction time and difficulty separately.

1. Approach the collector, listen to Kade, clear the receiver and six interceptors, then fly to Greyfin. N then F2 follows [the cleared channel](http://127.0.0.1:8942/carrier-711/review-starts.html?start=corridor) to the gate. The Shrike reached the watch within 875 m of Greyfin. Defend the cruisers while Kade enters the codes. Wait for the gate objective before using N then F3.
2. [Entry](http://127.0.0.1:8942/carrier-711/review-starts.html?start=icegate) and [return](http://127.0.0.1:8942/carrier-711/review-starts.html?start=gatehome) retain elapsed crossing time, speed and gate binding. The outbound pilot previously restarted at zero and 133.74 instead of 80.31. Both directions restored at 0.7 s.
3. Follow [the prison beacons](http://127.0.0.1:8942/carrier-711/review-starts.html?start=beacons) using N then F2. An early Dock request gets a hostile transponder refusal. When Kade reaches the entrance, use N then F3. The [queued landing](http://127.0.0.1:8942/carrier-711/review-starts.html?start=holdice) survived reload. Enter the infirmary and [close the shutter](http://127.0.0.1:8942/carrier-711/review-starts.html?start=shutter).
4. Launch with Ivers aboard Kade’s ship. Follow Greyfin. [Linnet](http://127.0.0.1:8942/carrier-711/review-starts.html?start=linnet) needs two separate flashes, a wait for the answering flash, then one more signal. [Little May](http://127.0.0.1:8942/carrier-711/review-starts.html?start=littlemay) needs the tractor, then a hold within 1.5 km until the cable parts. Both starts come from a second run to capture the entire response window. All three boats crossed. This pilot spent 18 batteries, reached [the return gate](http://127.0.0.1:8942/carrier-711/review-starts.html?start=threeboats) with 311 hull and followed the white lights out of the passage.
5. Wait for [Night Ferry](http://127.0.0.1:8942/carrier-711/review-starts.html?start=berthhome). After landing, meet Ivers and [address the reply](http://127.0.0.1:8942/carrier-711/review-starts.html?start=linen). The recorder went to the Vigil, Strider’s sister left word at Hearth and the pilot had 31,972 credits. Continue in [the watch mess](http://127.0.0.1:8942/carrier-711/review-starts.html?start=mess).

## Through the vent to Juniper Beacon

[Start in the plasma cloud](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=plasma) on the development machine. Choose the highlighted temporary pilot. The simulated Shrike from the gallery signed after the paid refit. Ordinary flight, aiming, combat damage and supplies ran at 30 steps per second. Saves separate the flights. The earlier rank interval was supplied. This checks continuity, not player difficulty.

1. Hold near Night Ferry until Orrel sends the survey fix. Take Go To. The mark clears when the fighters arrive. Keep moving until Kade marks the feeds. The static firing pass died at the second generator and the long-range pass lost the ship at the first. On the successful pass alternate lateral and vertical strafes while aiming at each feed. Use Go To around the rim between them. No damage or timing reductions. [Three live generators](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=generators) → [rim clear with 2:45 left](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=rim).
2. Take the climb and vent marks in turn. Let the lock finish. Fly into the chamber. [Take the cell](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=powercell) only when it is in reach and the beam clears the walls. [Reload during the pull](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=beam). The cradle should lock and the lower exit should take over without another command.
3. At the [lower lock](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=keel) take the clearance course below Kade. Waiting here cost the ship. A turn on the far side of the patrol spent all seven remaining bots. The deeper turn kept all seven, including on the repeated flight from the rim through the passage. Follow Ward’s turn back, then [Dock when cleared](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=aperture). Also check a failed departure by letting the aperture expire. The expiry and deck receipt have automated coverage. Still review the timeout on screen.
4. [Watch Kade’s marker](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=newflight) give way to a visible attacker. The two recovery simulations cleared the attacking flights. Take Go To until the [landing order](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=juniperland), then request landing. The landing run reached Juniper receiving with the cell and 38,185 credits after payment.
5. [Trace Mina’s glider](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=glider) and give Kade the page. [Choose the print or tape](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=reader). On both branches the partial study survived reload. Turn the break toward the lamp or find Ivers counting beds. Sound the glyphs. Go to Concourse → Speak to Orrel. The print identifies a square corner, the tape an answering pulse. Both paths reached the stores counter, left for the dealer, returned, signed and received the launch order. [Next flight](http://127.0.0.1:8942/carrier-719/review-campaign.html?start=ridgeflight) has no new purchases yet. Check reserves before launching.

## Amber flight to the ochre moon

These starts use the same Shrike on Senet’s tape branch. Each link loads a disposable pilot on the development machine. The flight checks used scripted controls, simulated time, real damage and saves between legs. Test manual control, the timing of the radio and readability on a phone separately.

1. [Launch with supplies](http://127.0.0.1:8942/carrier-726/review-campaign.html?start=restocked). Protect the runway while the evacuation gets off the ground. Ward is Amber lead. The marker moves to a visible attacker as the patrols appear, then to the launch vessel. A second heavy arrives after it goes down. Hold until Orrel calls you back. [Leave the fight](http://127.0.0.1:8942/carrier-726/review-campaign.html?start=juniperrecall) and land for Senet.
2. Inspect the fitted core and first lift manifest. [Join the scientists’ lighter](http://127.0.0.1:8942/carrier-726/review-campaign.html?start=lighter) within 300 m. Keep within 800 m on the run. If the lighter loses cruise, close within 350 m. [Wait off the stern](http://127.0.0.1:8942/carrier-726/review-campaign.html?start=stern) until Quill and Senet land. Night Ferry will then take Rook.
3. Join the briefing. In this branch Ward carried the coffee and Kade kept the glider. [Complete the third tap](http://127.0.0.1:8942/carrier-726/review-campaign.html?start=twotaps) or ask Kade to finish. Take the call and pick Mina’s handset or the class speaker. The check used the speaker and continued through the flight briefing.
4. Meet Orrel within 320 m and follow him beyond the bank. [Hold fire on the lead](http://127.0.0.1:8942/carrier-726/review-campaign.html?start=waitmark) until the battleship is marked. Watch the Echo countdown. [Lead the crossing](http://127.0.0.1:8942/carrier-726/review-campaign.html?start=leadalpha) when the gate opens. A reload in transit reached [the outer wall](http://127.0.0.1:8942/carrier-726/review-campaign.html?start=ochre) with 242 hull, 26 bots, no batteries and no missiles.

## From the sphere to free flight

The same Shrike reached the first campaign’s ending using scripted controls with damage enabled, reloading between segments. The pilots below restore into a private copy on the development machine. Some of the earlier travel, rank and loadout intervals were supplied. This passage establishes continuity for this route. It leaves the manual experience, other ships, real-time pacing and balance to review.

1. [Join Kade](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=ochre) with the helm button, or select her and press F4. Outer wall interference prevents ordinary Go To. [Break formation](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=wallbreak) when she finds the airlock. Holding formation in one run left 84 hull by the first mark. Releasing at the airlock reached the mark with full shields.
2. [Follow the four marks](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=wallmarks) manually. A stationary run lost the ship at the first generator. Moving laterally and changing height brought the pilot through all four. A separate test covers taking out the first before Kade’s call, including selection after a reload.
3. [Request docking](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=walldoor) while the field drains. Wait for automatic entry. [Reloading 3.3 seconds into descent](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=walldescent) reached the receiving lock with the same 348 hull and 21 bots.
4. [Approach the city](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=cityfix) with Go To, release at the 9 km perimeter and change height. The city order follows Ward’s diversion. [Break two of five marked crystals](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=cityfive). The pilot broke five and four. Check the [handoff before](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=cityfilm) and [after the flash](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=citytransfer). The 48-second restore kept the cell at the Hypergate and reached the news bulletin.
5. [Follow the homecoming](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=wirehome) from Meridian Wire to the arrivals bar. [Orrel’s offer](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=wireterms) led to two different log entries. [Keeping the number](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=freecontact) and [leaving it](http://127.0.0.1:8942/carrier-734/review-campaign.html?start=freelater) both returned to the concourse with the pardon. The first branch launched and reloaded in the cockpit with 47,607 credits. Check Mina’s parcel, Greyfin’s post and the night list next.

## After the pardon

The Shrike that kept Orrel’s number remained on the classic save. Review links load isolated copies at the concourse or in flight. Reopen the activity at the concourse after loading.

1. [Mina’s glider](http://127.0.0.1:8942/carrier-736/review-campaign.html?start=schoolstand) tipped left at zero on the Class Two route. One notch right balanced it after reload. The pilot sent it over the mail sheds, answered [Greyfin’s post](http://127.0.0.1:8942/carrier-736/review-campaign.html?start=greyfinpost) with the clock and heard all three calls on [the night list](http://127.0.0.1:8942/carrier-736/review-campaign.html?start=nightreply). All three replies could be read after reopening. These checks used simulated controls and a stub viewer. Inspect the movement and sound separately.
2. [Fly the weather job](http://127.0.0.1:8942/carrier-736/review-campaign.html?start=nextsurvey). Follow the cockpit button or use N, F2 and O. Stay within 420 m for five seconds. The same pilot reloaded [after two bearings](http://127.0.0.1:8942/carrier-736/review-campaign.html?start=lastbearing), found [the intersection](http://127.0.0.1:8942/carrier-736/review-campaign.html?start=weatherfix) and scanned the buoy. Sending a forecast ahead from the field receiver remains optional when Night Sort is waiting.
3. [Return to Hearth](http://127.0.0.1:8942/carrier-736/review-campaign.html?start=forecast) and [file at Dispatch](http://127.0.0.1:8942/carrier-736/review-campaign.html?start=weatherfile). Asking about the mailboat left 47,607 credits. Filing raised the balance to 50,057. A repeated filing and reload preserved that balance and cleared the contract. A separate replay from the accepted job used the cockpit buttons through docking with the same result.

## Following the beacon recording

One new Second Register pilot completed the first six chapters in the simulation. This was a separate save from the Shrike. The pilot used the plotted routes, including the crossings. The rehearsal skipped scenes after inspecting their text. The combat driver projected the moving targets from the ship’s perspective using the game’s fallback camera, then returned the simulated camera for docking. A fixed test camera missed the interceptor. The auction fight needed a longer retry from a save. Combat, scene pacing and the mobile layout still need human review.

1. [Read the approach beacon](http://127.0.0.1:8942/carrier-738/review-campaign.html?start=valebeacon), defend the recording and [deliver it at Hearth](http://127.0.0.1:8942/carrier-738/review-campaign.html?start=valerecord). After loading [Rook’s log](http://127.0.0.1:8942/carrier-738/review-campaign.html?start=valenotes), check for the 27 other engines. The pilot had 6,885 credits.
2. [Form up with Second Shift](http://127.0.0.1:8942/carrier-738/review-campaign.html?start=valeshift). The two cutters left 44 shield before the flight to the freight station. Ada’s testimony took the pilot to [a wreck marker](http://127.0.0.1:8942/carrier-738/review-campaign.html?start=valewreck). Both halves of the record went to Willow Reach.
3. Take the gate route to Crownwell. [Retrieve the receipt](http://127.0.0.1:8942/carrier-738/review-campaign.html?start=valereceipt) and follow the next instruction to a berth. [Follow the relief freighter](http://127.0.0.1:8942/carrier-738/review-campaign.html?start=valerelief) and scan the recorder. The pilot reached Greyhaven with 36,042 credits.
4. [Collect the capsules](http://127.0.0.1:8942/carrier-738/review-campaign.html?start=valenote), read the transmitter and defend the array. [Ena’s recording](http://127.0.0.1:8942/carrier-738/review-campaign.html?start=valepitch) led to a research station and The Third Vale with 46,677 credits.
5. Chapters 4, 6, 9, 11 and 12 end in flight. The helm offers a selected or nearby known berth that will admit the ship. A chapter 12 test found two hostile ports and no known exit. Accept by radio now opens the next briefing in that situation, charts its route and leaves the pilot in place for the first crossing. A manual route takes precedence. Test this again with the reputation earned in the actual journey.

## The Hoshin crossing

The same Register pilot escorted the [customs tender](http://127.0.0.1:8942/carrier-741/review-campaign.html?start=valetender), took the report to Slate Landing, then recovered three cases from the [intake buoy](http://127.0.0.1:8942/carrier-741/review-campaign.html?start=valeintake). The handwriting on the transfer order answers the last chapter’s missing medical team. At Azure Coast the pilot had 71,448 credits, 68 hull and an offline projector.

- On the [Hoshin leg](http://127.0.0.1:8942/carrier-741/review-campaign.html?start=valesun) use N then F3 for direct travel. The original route destroyed the ship 9,991 m from the star with shields full. The active stellar atmosphere list now supplies the obstacles. The same pilot reached Heartwater with 100 hull and 90 shield. A separate reverse test, started by the opposite gate, stayed at least 11,096 m from the centre.
- Press **Best path** for the lane route. A Waylark reached Heartwater in 149 simulated seconds including a save and reload 4.27 seconds into the first lane. The direct crossing was still in progress after 325 seconds. Check the [Kingfisher at the same departure](http://127.0.0.1:8942/carrier-741/review-campaign.html?start=valechain). The helm offers this option over 12 km for the current Register crossing or delivery. It uses the ordinary planner and can go direct where lanes would cost more.
- The Waylark was lost twice at [the bond courier](http://127.0.0.1:8942/carrier-741/review-campaign.html?start=valebond). From the previous chapter’s [Azure Coast save](http://127.0.0.1:8942/carrier-741/review-campaign.html?start=valenell), the pilot bought a [Kingfisher](http://127.0.0.1:8942/carrier-741/review-campaign.html?start=valefit), serviced it and fitted one armor and one shield upgrade. The pilot had 52,898 credits on leaving, then 68,022 credits and 206 hull after recovering the bearer seal and docking in Eisenmark. The equipment, use of reserves and approach differed. Test manual play before changing difficulty.

## The return of Second Shift

[Local Vale review](http://127.0.0.1:8942/carrier-741/review-vale.html?start=valeradio) has 48 temporary starts. The simulation restored the pilot, slot and chapter at each. Use the highlighted pilot to play. The following is a scripted run of the remaining chapters using the same character, including retries. The simulation ran flight updates with damage, ordinary helm actions and actual purchases. It skipped scene playback and finished accepted landing sequences. Check voice, shot continuity and human difficulty separately.

- **Proof of Life.** Service at the Ring, take the archive to the relay, then check [Nell’s answer](http://127.0.0.1:8942/carrier-741/review-vale.html?start=valebroadcast). The Kingfisher reached Brass Rest with 79,442 credits.
- **Borrowed Water.** Recover [three condenser modules](http://127.0.0.1:8942/carrier-741/review-vale.html?start=valewater), fly alongside [the tender](http://127.0.0.1:8942/carrier-741/review-vale.html?start=valetea) and clear the four fighters following it. The message asking everyone to bring cups is the link to the missing convoy. The pilot reached Alborada Anchorage with 92,379 credits.
- **Dead Reckoning.** The first attempt ended at the blockade. Starting again from Alborada, the pilot fitted three more mounts, bought upgrades to armor 3, shield 3 and reactor 2 and left with 23 of each repair supply and 67,389 credits. The [blockade](http://127.0.0.1:8942/carrier-741/review-vale.html?start=valeblockade) was survivable but stopping repairs when joining [the convoy](http://127.0.0.1:8942/carrier-741/review-vale.html?start=valeescort) proved fatal. Continuing to use supplies through formation left five nanobots, no batteries and 247 hull. All 28 ships crossed. The pilot earned a balance of 89,974 credits. With no known berth in Hollow Crown the cockpit offered **Accept by radio**.
- **In Good Order.** Accept by radio, reload and follow the crossings back to Frostline. Try the [last interceptors](http://127.0.0.1:8942/carrier-741/review-vale.html?start=valeclaims), join the lead ship, scan [the arrival beacon](http://127.0.0.1:8942/carrier-741/review-vale.html?start=valeclock) and [file at Silver Harbor Shipyard](http://127.0.0.1:8942/carrier-741/review-vale.html?start=valeshipyard). The pilot arrived with one nanobot left. Check the passenger count in [Rook’s notes](http://127.0.0.1:8942/carrier-741/review-vale.html?start=valebaby) after docking. The pilot held 121,119 credits including the 30,000 final payment.

## Two drinks and a return to work

After the filing at Silver Harbor Shipyard the invitation from the last transmission used to go nowhere. [Load the completed case](http://127.0.0.1:8942/carrier-749/review-vale.html?start=valebaby). Dispatch and Rook’s log have an optional invitation. Both rehearsals below start from that same final save. The pilot paid 302 credits to repair the Kingfisher, leaving 120,817.

- [Leave Frostline](http://127.0.0.1:8942/carrier-749/review-vale.html?start=valeglass). Open the pilot log, chart the next crossing and follow it to Meridian. [Reopen the log](http://127.0.0.1:8942/carrier-749/review-vale.html?start=valehearth) for the final approach to Hearth. The log previews the selected leg on the map. The pilot still gives the order to fly. Both legs were flown in simulation using local routes with docking enabled.
- [On Hearth](http://127.0.0.1:8942/carrier-749/review-vale.html?start=valecopy) go to the bar. This is written in Rook’s voice as a receipt and a pencil list. Kade’s old debt and Vale’s invitation meet over Nell’s tea. Choose who takes the carbon. [Nell’s copy](http://127.0.0.1:8942/carrier-749/review-vale.html?start=valenellcopy) shows the result in the log. Both choices persist after reload, with no time limit, credit award or new mission. Review phrasing, visibility in the bar and the route on a real display.
- Alternatively take the [relay contract](http://127.0.0.1:8942/carrier-749/review-vale.html?start=valestartline) at the shipyard. The scripted pilot used normal flight inputs and resumed [after gate six](http://127.0.0.1:8942/carrier-749/review-vale.html?start=valesecond). The three splits came at 30.60, 57.82 and 84.76 seconds. [Dock again](http://127.0.0.1:8942/carrier-749/review-vale.html?start=valefinish) and [file the timing card](http://127.0.0.1:8942/carrier-749/review-vale.html?start=valesplit) at Dispatch. Two submissions and a reload left one personal best, one recorded contract and [125,967 credits](http://127.0.0.1:8942/carrier-749/review-vale.html?start=valejobpaid). Check manual difficulty separately.

## Remaining audit

The initial inventory found 121 defined steps in 13 Hollow Choir chapters and 40 in 13 Second Register chapters. These counts exclude internal phases, optional errands and opportunities between chapters. They cannot establish playtime or quality.

| Next section | Question to resolve on screen |
| --- | --- |
| Ashby’s investigation | Fly from Hearth through the receipt in one sitting on desktop and landscape phone. Check Ward’s fallback by ear and take both leads into the next investigation. |
| The Pale Reach Incident through Out of Concord | Review these transitions in the rendered game. Fly the defense through the casualty report and Hearth invitation. Can a returning player identify why loyalties change and which ports remain safe? |
| Krell’s Refuge | Check the relief call, repairs and gunboat pursuit in manual flight. Play the fleet battle in real time. Check the ferry route on a landscape phone. Earn the next rank through actual work and verify the invitation. |
| Silent Arch through Forge Vale | Follow each clue to the next person, room or flight deck. Explain access to restricted routes before a launch. |
| Into Frostline through The Hypergate | Identify what the crew needs from each operation, who received the last delivery and what remains available after the ending. |
| The Second Register | Review the two final escorts manually, including what a pilot hears when supplies run low, whether they can find a repair stop before Frostline and how the case reads after reloading. |

For each section, capture the actual player-facing names, briefing, radio, cockpit Orders, pause screen and log on a fresh pilot and a cold restore. Record an exact reproducible failure before changing a gate or timing. Preserve original characters, consequences and discoveries. Review the connective dialogue and pacing separately from the number of objectives.
