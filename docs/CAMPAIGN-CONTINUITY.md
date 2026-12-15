# Campaign continuity and player guidance

Jeremy found the opening confusing after a few minutes. For every handoff, ask what the pilot just learned, why they would act on it, what the game requires, which control does it and how they recover the instruction after skipping, taking a detour or loading a save.

## The Hollow Choir · first flight

| Moment | What Rook knows | Player action and verification |
| --- | --- | --- |
| Haven Seven → Hearth | Rook lost his ship. Silas Lonner, the partner who owes him for their shipment, is in the ward. Dr Ilyan needs a local address. | Wait for the scenes or skip both. The bar should establish the same stakes either way and point to the counter before introducing Kade. |
| Counter → last table | The last table overlooks admissions. A patrol officer might put Rook on a roster the ward can call. | Walk to the counter, then sit with Kade. Visit Equipment before the introduction, speak to a patron or look through the window. Return to the conversation without losing your place. |
| Kade → Equipment | Kade handles missing freight. Both dialogue choices lead to the loaner, with a different personal callback. | Hear the chosen question and her reply. Go to Equipment regardless of which concern came first. The ship inspection is optional. |
| Handover → launch | Kade will lend Rook the Waylark for an escort assignment. Ward and three civilian freighters are waiting. | Accept or come back later. Skipping the dialogue must still explain the bargain. Accepting returns to the concourse. Launch is the next action. |
| Launch → Ward | Ward is Gamma Six. He wants Rook alongside before heading to the transports. | The left screen starts on Orders. On Nav choose Objective (N) then Go To (F2). The hail starts within 240 m. Formation (F4) follows him during the briefing. The simulation regression flies this leg with autopilot. |
| Ward → diplomatic arrival | The freighters are loading. A diplomatic escort has right of way. | The 32-second briefing is automatic once Ward hails you. If still outside the approach, close on the Isar to within 720 m of the rendezvous site. Wait for the escort. The formation route can reach the site during the briefing. |
| Interception → recovery → lane | The convoy is still at the depot. A recovery team needs the corridor clear. | The order changes from protect to wait. The 29-second search ends on its own. Use Objective and Dock (F3) on the highlighted lane and follow Ward’s next ring call. |
| Depot → convoy | The transport captains set the departure. | Select a transport and join formation. The normal departure requires closing to 145 m. At Foundry stay for the cargo report. Inspect the damaged or lost transport branch too. |
| Foundry → search patrol | The convoy’s arrival pays 1,500 cr. Someone leaked its route. Ward wants Rook to search the near side of Foundry. | Answer Ward on the Concourse to release the ship. Launch, close to 260 m and stay within 650 m of him until the patrol call. The first payment and reply survive reload. |

**Verified scope.** The tests in `tests/hearth-guidance.test.mjs` exercise the introduction, both choices, detours, reloading, the first rendezvous and the diplomatic arrival. The landing payment, reply, reload and search are exercised in `tests/game-hearth-convoy.test.mjs`. Other entries describe the code paths. An uninterrupted human playthrough is still required, particularly for radio overlap and whether instructions fit a small cockpit display.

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

## Remaining audit

The initial inventory found 121 defined steps in 13 Hollow Choir chapters and 40 in 13 Second Register chapters. These counts exclude internal phases, optional errands and opportunities between chapters. They cannot establish playtime or quality.

| Next section | Question to resolve on screen |
| --- | --- |
| Ashby’s investigation | Check the lane change at Juniper, identification at the gate, which transport needs a scan, live pod pickup and delivery. Verify that Kade’s response to each lead connects to the next investigation. |
| The Pale Reach Incident through Out of Concord | Can a returning player identify the witness, the reason for the change of allegiance and which ports remain safe? |
| Golden Anchor through Krell’s Refuge | Trace custody of the panels, the reason for visiting Tobin, the stakes of Hollis’s wager and the reason to return to the shop. Check declined invitations. |
| The Glass Heron through Forge Vale | Follow each clue to the next person, room or flight deck. Explain access to restricted routes before a launch. |
| Into Frostline through The Hypergate | Identify what the crew needs from each operation, who received the last delivery and what remains available after the ending. |
| The Second Register | The first beacon test confirms the skipped briefing, approach, scan and handoff to the named berth. All 40 steps have a control hint. Verify the return to port, Vale’s explanation and every subsequent chapter transition in order. |

For each section, capture the actual player-facing names, briefing, radio, cockpit Orders, pause screen and log on a fresh pilot and a cold restore. Record an exact reproducible failure before changing a gate or timing. Preserve original characters, consequences and discoveries. Review the connective dialogue and pacing separately from the number of objectives.
