# Uncompressed campaign rebuild

The acceptance target is the complete original experience with renamed identities and expanded content. The existing abridged `ClassicStory` is a prototype, not an acceptable final campaign. Content added elsewhere cannot compensate for omitted scenes or gameplay.

## Required evidence for each chapter

Create a reference ledger covering every scene, conversation, travel leg, trigger, encounter, objective change, failure/recovery path, landing/relaunch, reward and progression gate. Record source timestamps, participating characters, locations, entry/exit conditions and the corresponding implementation. Mark unverified details explicitly. Watch entire segments in sequence; isolated frames and speedrun shortcuts cannot establish pacing.

For each recurring character, track what they know at each point, their history and motives, relationships and loyalties, what they reveal or conceal, and how the player's relationship with them changes. Write original dialogue that carries those events and character functions. Stage interactions during travel, briefings, encounters and downtime; bios are supplementary. Record voices after the scenes and performances work, rather than locking a thin script into hundreds of audio files.

Verification must play the whole chapter with actual travel, conversations, combat, failures/checkpoints and progression. Automated stage-completion tests remain useful regression checks but are not proof of narrative, pacing or challenge parity.

## Character and interaction acceptance

A recurring character needs more than a distinctive voice and a briefing role. For each character, author a continuity sheet with their life before the opening, present obligations, private motive, loyalties, contradictions, and relationships with other cast members. Separate author-only truth from what Rook and each companion currently know; later revelations must not leak into early scenes.

Map those facts to playable encounters, not just reference prose:

- First meetings establish a personal concern as well as the immediate job.
- Travel conversations, port visits and post-mission downtime develop relationships at their own pace, with sufficient space between exchanges.
- Companions speak to one another, disagree, joke, withhold information and reconcile; they do not only address the player.
- Later scenes acknowledge shared events, losses, promises and changed loyalties. If optional player choices are added, subsequent reactions must honor them without replacing the complete baseline story.
- Major revelations have setup and consequences. A new biography paragraph does not count as a revealed backstory.
- Each conversation has a location, participants, a reason to happen now, staging, interruption/resumption rules and a defined place in the mission timeline.

The implementation needs stable character and scene identifiers, separate campaign continuity, saved event/knowledge state, and replay-safe scene effects. Loading a checkpoint must restore the corresponding relationships and knowledge; repeating a scene must not grant repeated relationship changes. Presentation skips must preserve required story consequences while keeping dialogue accessible for later review.

Acceptance requires watching and playing these interactions in sequence, checking motivation and continuity as well as technical triggers. These are requirements for the rebuild, not features already present in the current script.

## Mission 1 progress

| Reference sequence | Playable in Rook Meridian | Still to build or verify |
| --- | --- | --- |
| Arrivals bar, equipment counter and ship handover | Rook meets the bartender and Kade, chooses whether to ask about Lonner or work, then visits Equipment to hear the assignment. He may walk away, return, accept and launch from the pad. Two original scene illustrations and 18 recorded lines cover both rooms. Kade recalls the conversation during the next chapter. | Earlier Haven disaster and rescue scenes, character animation, more camera setups, and original jump-clearance rules |
| Isar’s arrival and destruction above the capital | Meet Ward in his fighter. The Isar requests clearance with its escorts alongside. Five contacts approach and launch a salvo. Patrol fighters reinforce the battle. Recovery cutters sweep the broken hull before Ward directs Rook into the depot trade lane. | Record the incident-specific cast and playtest the full sortie for difficulty and timing |
| Rendezvous at Fort Bush, flight in formation, disruption and escape | Alder, Rowan and Larch enter the lane in formation. A jammer forces them out at a relay. Clearing the first flight opens the downstream ring. Three pursuers target the transports during the escape. Surviving freighters become local traffic at Foundry. | Verify distances, battle difficulty, radio timing and wing composition against a complete normal-speed playthrough |
| Landing pad payment, hidden purpose of the convoy and refit | Intermediate landing pays 1,500 of the chapter’s 4,500 credits. Rook can challenge Ward about the crew or ask second-watch engineer Iona about her tow switch. Ward recalls the exchange on the next assignment. Rook can shop before launching the second sortie. | Character blocking, recording the full pad exchange, and original economy verification |
| Patrol and prison ship relief | Ward and Linden wing fly the outbound sweep. Cinder calls for help and the patrol diverts 12.5 km in formation. Raiders attack the venting transport and its defenders. A prisoner signals from the lower deck. A second hostile section can arrive before the first is cleared. After the fight a repair tender comes alongside. Linden guards the transport while Rook and Ward continue into the field. | Human-controlled combat and cast review |
| Second search and surviving pilot | Rook leads Ward to the broken towers and picks up Kestrel’s signal. The 11.9 km patrol course leads past two salvageable loading towers. Five fighters pursue her on a moving intercept. She reports losing the rest of her patrol in the cloud and transmits her recorder fix before leaving for Foundry. | Compare human-piloted rescue timing and pursuit choices |
| Cloud approach, depot strike and return | Two Slate fighters and two Kiln bombers converge from different sectors. Rook leads the intercept, follows the scouts to the depot and clears two tracking batteries. Relief fighters enter when the first falls. A surviving Kiln bomber fires a torpedo into the depot. Its loading galleries separate and remain in the system. Ward leads the return, diverts with the recorder and transfers the balance. | Compare a human pilot’s combat time and workload. The two original radio acknowledgments establish distinct flights but do not establish an exact ship count. |

Iona hears a faulty latch through the deck on the outbound leg. During the escape she holds the tow switch past the green signal. On the pad she can tell Rook about the Wren, her brother and the second lamp. Ward delivers her spare bulbs in Chapter 2 if Rook asked about the incident. This conversation and Ward’s family history are original writing. Payout split, flight distances, damage and the prison transport’s wave sizes are current game tuning. Exact timing and balance still require a complete playthrough comparison. The sequence above follows the [Mission 1 dialogue transcript](https://wedge009.net/freelancer/mission-1/) and [mission walkthrough](https://swat-portal.com/forum/cms/wiki/freelancer/walkthrough/).

## Footage audit status

The selected [unmodified longplay](https://www.youtube.com/watch?v=lZLymo573F8) and [first-flight footage](https://www.youtube.com/watch?v=ZRWW06eDjhY) remain the starting references. Earlier work sampled short visual segments only. That is not a full mission/story review. This rebuild has not yet verified a complete event-by-event video ledger; exact counts, triggers, dialogue beats and timing must be checked before claiming them implemented.

### Opening sortie timing in the original-game recording

The following observations use the [original-game recording](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=644s). Times are approximate. Two adjacent extracts cover 10:44–26:44. Ten-second frame samples show the camera and gameplay transitions. A local speech transcript of the audio helps locate the radio cues. The recording also contains player commentary. Combat duration and time spent in shops depend on the pilot.

| Time in recording | Event |
| --- | --- |
| 10:44–13:24 | Conversation at the bar, transfer to the hangar, ship handover and launch. Both locations have actors facing one another and several camera setups. |
| 13:29–14:01 | King introduces himself. Trent notices the diplomatic cruiser. King identifies the passenger and asks him to keep clear. |
| 14:01–14:47 | Clearance, unidentified contacts, station challenge and attackers’ reply. External cameras show the cruiser and attackers during the approach. |
| Around 14:44–16:00 | The view returns to the flight HUD for combat. The patrol calls for reinforcements. |
| 16:05–16:29 | Rescue status comes over the radio. King redirects Trent to the transports at Fort Bush. |
| 17:12–18:44 | Lane instructions, transit, rendezvous and convoy formation. |
| 18:50–20:40 | Convoy enters the lane, is disrupted and fights the ambush. |
| 20:40–22:14 | Restored lane, second hostile contact, orders to stay with the transports, escape, convoy payment and landing clearance. |
| Around 22:44–26:44 | Landing sequence, conversation on the pad, equipment dealer and return to space. |

### Foundry patrol and the transition to the second assignment

The next [twenty-minute extract](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=1604s) covers the patrol and the beginning of the following assignment. Ten-second frame samples show the objective changes, travel, battles, cinematic cuts and station visits. A local speech transcript helps locate the radio exchanges amid the player commentary. Times below are approximate.

| Time in recording | On screen | Rook Meridian comparison |
| --- | --- | --- |
| 26:44–28:14 | Delta reports a clear sweep. Four wings are searching. At about 27:24 the prison ship calls for help. The patrol diverts and the transport reports fires while the player is still en route. | Ward leads two Linden fighters toward Cinder at 300 m/s. The first two raiders approach the disabled ship while her captain reports the fire. Rook stays in formation through the diversion and breaks at contact. |
| 28:14–30:14 | Fighters engage around the smoking prison ship. After the fight the captain reports partial life-support loss and repairs inbound. King leaves Epsilon on guard and gives the player the lead. | Two attack waves engage the transport and its escort. Cinder reports dark decks after the battle. Linden guards the transport while a tender closes on the leaking compartment and begins repairs. |
| 30:14–33:24 | A separate waypoint leads into the debris field. A second battle ends, radio traffic continues, and a new waypoint takes the pilot deeper into the field. | Rook leads the next leg with Ward. At 4.8 km from the towers he can hear Kestrel’s transmitter. The pilot flies across the search course and her five pursuers split between Kestrel, Rook and Ward. Rook must return to her actual position to receive the recorder fix. |
| 33:24–35:54 | The pilot follows contacts into a darker cloud, engages weapon platforms at the base, and sees an exterior view of the installation's destruction. | Slate and Kiln answer from their own sectors. Rook fights the scouts, follows the bearing into a dense field and clears two articulated platforms. The first platform loss triggers relief fighters. The second clears the torpedo approach. A skippable exterior shot shows the impact and the fracture of the depot. |
| 35:54–38:44 | On the return leg King receives a secure message, diverts, and sends payment. Juni calls about the investigation and suggests independent work. A level notification appears after landing. The player visits a bar and a job board before the recording cuts. | The return now includes formation, Ward’s diversion, an in-flight payment, and Kade’s invitation to fly independently. The landing starts rank 2 and sets the next dispatch 3,500 credits above the pilot’s current worth. The local board, bar and traders stay open. Kade invites Rook to Hearth at rank 3. |
| 38:44–43:24 | Juni and King brief Trent on artifact smuggling. They issue the Colorado gate code, scanner and tractor, and promise other Liberty gate codes on delivery. On the pad Lonnigan describes his escape from medical and fears the passenger manifest will expose survivors. He disappears before departure. | Kade briefs Rook at the Hearth bar. Ward arrives with the customs key. Lonner shows Rook the manifest at the service stairs. A witness helps Rook recover after Lonner vanishes. Kade investigates whichever clue Rook sends. Room illustrations and recorded exchanges are in place. Character animation is outstanding. |
| 43:24–46:44 | An exterior flight passes through the docking ring. The player regains the HUD, rides a lane and approaches the Colorado gate. | Rook and Ward launch in formation while they talk about Lonner. The two surveyed lanes have six and five rings, with a 2.39 km junction crossing. The Vigilant challenges the flight at the Red Mesa gate. The pilot can dock with each marked ring or stay on Ward’s wing. The uninterrupted exterior lasts 55 seconds. [Original route coordinates](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/LI01/li01.ini) · [Mission orders](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/M02/m02.ini#L716-L928) |

### Independent work between story assignments

The original measures cash plus asset value when an assignment ends, adds the chapter’s earnings requirement and stores the resulting target. The player status screen reports the amount still to earn. The story waits for any active independent assignment to finish before it advances. The playthrough cuts between jobs, so this interval has no fixed duration. [Story accounting and threshold table](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/f5135a280a7b3cc84df3d1164bd37f178bc6f489/src/Content/Story.cpp#L95-L107) · [Mission completion and advancement](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/f5135a280a7b3cc84df3d1164bd37f178bc6f489/src/Content/Story.cpp#L176-L216) · [Microsoft’s player status explanation](https://www.betaarchive.com/wiki/index.php/Microsoft_KB_Archive/832781)

| Next assignment | Dispatch rank | Net worth to gain after payment |
| --- | ---: | ---: |
| Ashby | 3 | 3,500 cr |
| The Pale Reach Incident | 5 | 5,200 cr |
| Out of Liberty | 7 | 7,000 cr |
| The Sprague Excavation | 9 | 10,000 cr |
| Hollis’s Wager | 11 | 16,000 cr |
| The Glass Heron | 14 | 36,000 cr |
| The Governor’s Arch | 16 | 30,000 cr |

Rook’s other story transitions lead directly to the next contact. A discovered jump hole on the Meridian chart can be surveyed before the pilot has permission to use it. Ward’s customs key clears the outbound Red Mesa gate during the assignment. Ashby’s custody beacon clears the return gate. Signing his receipt opens domestic crossings. The original opening locks the departure gates and the handover releases domestic gates and holes. [Departure locks](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/M01A/m01a.ini#L906-L910) · [Handover clearances](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/M02/m02.ini#L2424-L2435)

Frame readings from the [prison transport approach](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=1671s) show 9.3 K at 27:51 and 4.7 K at 28:07. The group is already cruising with the prison ship ahead. In the [player-led sweep](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=1822s), the search waypoint reads 11.4 K at 30:22 as cruise finishes charging, 10.2 K at 30:28, 7.8 K at 30:36 and 4.5 K at 30:47. The distress call begins before the pilot reaches the waypoint. The flight display reads about 299 during cruise. Rook’s old routes covered only 1.8 and 2.2 km respectively. The new patrol uses 300 m/s for its assigned courses and lets the player leave formation to fly independently.

In the [flight starting at 32:56](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=1976s), the pilot receives two replies to a convergence order. The HUD range drops as rogue contacts approach the fix. After the turn into the dark cloud, the flight calls out an armored site and requests torpedoes. The remaining battery still covers the approach when defenders report in. Rook’s recorder-to-fix distance is 11.7 km and the fix-to-depot distance is 9.4 km. These are measured Rook routes. The recording shows the reference sequence and changing HUD ranges, but its edited footage does not establish an exact world scale.

The original recordings stay outside the game. The exact encounter composition and combat timings still need a player-paced comparison in Rook Meridian.

### The second assignment from the border to prisoner transfer

The [next twenty minutes of the recording](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=2804s) show why a scan, a dogfight and a pod pickup scarcely tell this story. The first pilot resists because the patrol has the wrong man. The real smuggler escapes an entirely different group. King and Juni disagree about waiting for support. After the arrest Juni remembers an earlier prisoner King failed to bring back alive. These are conversations to stage while the player has work to do.

| Time in recording | Observed action and consequence |
| --- | --- |
| 46:44–48:34 | Exit the gate. King orders a position beside the lane. Juni reports a trap at Pueblo. Traffic arrives, and the pilot inspects cargo using the ship list and scan panel. |
| 48:34–49:52 | The first suspect runs. The order is to disable the engines. After surrender he disputes his identification and threatens legal action. Juni interrupts with word that the real convoy broke through at Pueblo. |
| 49:52–52:53 | Fly the lane to the station under attack. After the defense, the crew reports damaged life support and explains how the ambush failed. A tracker attached during the attack gives the pilot a lead into the Silverton field. |
| 52:53–55:29 | Follow the tag into the field. Juni calls for reinforcements and asks King to wait. The drop site has transports and fighters. A navy wing arrives. The target flees at cruise speed and a disruptor misses. |
| 55:29–57:22 | Chase the target through the rocks toward a possible jump hole. He ejects after the final engagement. Recover his pod and release the supporting wing. |
| 57:22–60:46 | Carry the prisoner back to the gate. King discusses the expedition and the difference between inert and active artifacts. Juni asks whether the prisoner is alive, mentions an earlier incident, and warns about an attempted rescue. The gate controller checks the prisoner transport and clears it. |
| 60:46–62:49 | After the jump Juni changes the handoff to a battleship. Ride the first lane and fight off a rescue attempt near Fort Bush with local defenders. |
| 62:49–65:09 | Take the next lane, identify the prisoner to battleship control and dock. King diverts to another call. Juni brings armed personnel, pays the bounty and bonus, and delivers the access codes she promised at the bar. |
| 65:09–66:44 | The recording moves through dealer visits and independent combat before the invitation back to Manhattan. The edit does not establish a fixed intermission duration. |

In the current game, the invitation points to Hearth from any station. A pilot already at Hearth can visit Kade directly. The briefing can be deferred for independent work. Ward’s key opens the Red Mesa crossing and its bonded cargo scanner. The gate controller checks both hulls. At the outer lane, a casting-stock freighter, an empty courier and a fighter carrying twenty excavation pieces emerge from the inbound relay. Scans show the cargo actually held on each ship. Ward orders the third pilot to stop. Rook can disable his drive with a stern attack or a disruptor. The ship rolls under the leaking coolant. A skippable exterior shot follows the hull through surrender and returns to the pilot’s current view. The pilot produces his license, gives his name and asks Rook to enter the stop in the record. The identification error and interrupted arrest are original dialogue for this encounter.

Kade redirects the flight to Verdant Reach. The gate and station district are about 64 km apart, with a customs relay on the inbound corridor. Players can take the marked lane or fly directly. Three raiders attack when the pilot reaches the station, and two more join the fight. Rounds that hit the station reduce life support. Strikers make runs at the aerial. The crew reports what happened and transmits the locator its tug attached to a fleeing transport. In a Canvas starter-ship run, the gate approach, inspections, arrest, relief flight, battle and damage report occupied about four minutes and twenty seconds of simulation. The lane trip took about 58 seconds and the fight took 76. These are automated run timings with ordinary movement and weapons.

Rook follows the tagged Marram to its buyer and finds four fighters covering the transfer. Two border patrol ships join the engagement. Ashby launches in a Lurcher and runs through the Brasswater outcrops toward the Kepler jump hole. The player can disrupt his cruise drive early. The ejection pod appears where the Lurcher goes down and takes one unit of cargo space on the trip home. On the return leg, Ashby describes the relic his father kept on the kitchen sill. Ward tells Rook why he still has a letter from a dead pilot’s mother. At the gate, crossing control checks Ashby’s beacon against the docket. Across the border, Kade diverts the flight from Hearth to Slate Reach Command. Four retrieval ships intercept the player near Juniper Reach. Two patrol sections launch from the relay. The player can take the next lane or fly directly to the battleship. Ward leaves for Foundry once the deck officer verifies the prisoner. On deck, a medic and two guards wheel the pod past the pilot’s fitted ship. Kade delivers the bounty, bonus, domestic codes and a response to Rook’s lead on Lonner.

The transfer now uses the same receiving deck for the approach and the on-foot scene. The battleship’s numbered shutter opens at the keel after identification. The reference shows the ship passing under the Missouri just before the cut to the crew. In the game, Rook parks in bay three and the medic pushes the prisoner past the fitted ship. The reference does not establish a scale in metres for the battleship. [Approach to the Missouri](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=3851s)

In an accelerated Chrome flight on Pilot difficulty, the first return lane and approach took 40 simulated seconds, the rescue attempt 48 seconds, the next lane and approach 36 seconds, and final identification 28 seconds. The player settled the 6,600-credit account once. The flight preserves damaged or destroyed rescue ships, and a pilot saved on deck can resume at the same line after the pod has left the hold. The unloading uses live geometry. The conversation with Kade uses a still illustration. Full character animation, human-paced playthrough review and subsequent chapters remain in development.

Two accelerated Chrome runs on Pilot difficulty took the two different Lonner leads from Foundry to prisoner handoff using the starter weapons, flight controls and ordinary damage rules. From initial fix to ejection, both took approximately 168 simulated seconds. Shadowing the freighter took 36 seconds and following the full escape route took 76 seconds. This measures these two runs. Human-paced difficulty, cue timing and route choice still need comparison with the recording.

## Implementation order

1. Complete Mission 1 reference ledger and character-interaction map.
2. Implement the mission primitives required by those verified events, preserving actors and world travel rather than teleporting to short encounters.
3. Rebuild and play both Mission 1 sorties, including the intermediate landing and continuation.
4. Continue through every original chapter and intermission using the same evidence standard.
5. Integrate expanded missions and equipment into that complete progression without removing the original content.


### From the battleship to the third assignment

In the [next section of the gameplay recording](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=3890s), Juni goes back on assignment. Independent work and an invitation precede the next operation. The pilot recorded here was away from Manhattan when the invitation arrived. Travel times include that pilot’s route choices.

| Time | Observed sequence |
| --- | --- |
| 1:04:40–1:06:33 | Payment and codes appear in the neural net. After another assignment the pilot receives Juni’s request to meet on Manhattan. |
| 1:06:33–1:11:46 | A player-flown return through lanes, gates and a police scan ends at the planetary docking ring. |
| 1:11:47–1:12:30 | Lonnigan confronts Trent on the apron. He describes his escape, connects the loss of Freeport to the artifacts and the authorities, warns Trent to leave, then runs. |
| 1:12:30–1:15:10 | The bartender passes along a change of rendezvous. The player visits the dealers and saves. After launch, Juni explains the change herself over a private channel. |
| 1:15:10–1:19:00 | The pilot flies to California. A second survivor approaches in a freighter and asks for a meeting on Los Angeles. Three Navy fighters intercept him. The survivors’ exchange ends in missile fire and a warning to the player. |

Port newspapers now retain the public account of campaign events, and Rook can keep the full reports alongside his own log. The bulletin identifying Lonner becomes accessible once its broadcast is heard. After rank 5, Kade’s invitation opens a real return to Hearth. On the landing apron Lonner recognizes the lead Rook chose on the service stairs. The bartender sends Rook to Copper Reach. On launch Kade explains the change of plan. After crossing the gate, pilot Milo Rell approaches in a lighter. Three Navy ships order him to stop and fire tracking missiles. Destroying all three interceptors before the missiles hit allows Rell to escape. Rook reports the outcome to Kade on Copper Reach. The bulletin airs during their meeting. The reader keeps public reporting separate from the pilot’s private testimony.

In Chrome on Pilot difficulty, the hailing, interception and final warning lasted 64 simulated seconds. All three naval ships fired. A foreground Chrome run on GitHub Pages also completed the encounter in 64.4 wall-clock seconds and played all seven calls through to the end of their MP3s. A second check exercised the rescue outcome. The civilian Broadback joins near the pilot’s starboard bow, then cuts its engines on the arrest order. The camera eases out to follow the freighter and three incoming missiles. The pilot can dismiss the view at any time. A pilot who declines Kade’s assignment can take an independent contract and later return to the same line. The convoy, station defense and subsequent chapters still need their full sequences. Exact retail economic thresholds and a real-time comparison of the complete chapter remain open.

### Copper Reach to the Willard distress call

The [next 23 minutes of original gameplay](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=4860s) cover several distinct sorties. The new convoy covers the run from the terraforming station through the first research-station landing. The subsequent return, meeting, cruiser diversion and relief engagement are also playable.

| Time | Action visible or audible in the recording |
| --- | --- |
| 1:23:20–1:26:43 | Land on California Minor, visit the bar, discuss the suspected insider and hear the public identification of Lonnigan. Accept the assignment and launch with Juni. |
| 1:26:44–1:29:19 | Join a private radio channel, ride the lane to San Diego and identify the flight to border control. The convoy has already left. Fly on to a separate rendezvous and accompany the transports to the first buoy. |
| 1:29:38–1:33:52 | The transport leader reports each buoy. Hostiles intercept inside the passage. Juni calls for help. After the fight the survivors take flanking positions and escort the transports through the final stretch. |
| 1:33:52–1:36:45 | Identify the freight at Willard. Dock while Juni pursues her contacts. The player can use the station services and save. On relaunch she reports what happened to her commanding officer. |
| 1:36:46–1:39:19 | Unidentified contacts approach. The patrol hails the Rheinland fighters twice before the battle. Afterward Juni proposes consulting a local cruiser captain. Fly back to California Minor and land again. |
| 1:40:39–1:44:00 | Juni introduces Captain Walker on the surface. Launch and meet his cruiser group on the far side of the planet. Willard calls in distress after torpedo hits. The cruisers divert to the station. The engagement continues beyond this extract. |

In the [border crossing and escort footage](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=5204s), the transports have already passed border control when the escort arrives. Their successive reports let the pilot follow the flight as the visibility closes in. The mine contact near the abandoned supply depot precedes the distress call. A [pilot’s mission guide](https://www.speedrun.com/freelancer/guides/cq15x) identifies the lead transport as essential while the other transport can be lost.

In Rook Meridian the Copper Reach lane leads to border control. From there fly to the white pilot light to meet Alder and Iona. The passage, buoy chain and derelict loading arm also exist in independent flight. Seven raiders attack in two groups. Linden’s pair approaches from the depot side, and the flight resumes after the last hostile falls. The cargo collars cycle before the player can land with the carriers. The two captains have different arrival scenes and remember whether Rook brought an instrument reading or took a personal statement.

An accelerated Chrome flight on Pilot difficulty took 31 simulated seconds to reach the border, 19 to meet the carriers, 253 in escorted flight, 36 in combat and 29 holding for the collars. Both crews landed. The pilot scanned Iona’s cargo, countersigned the receipt and heard Kade acknowledge it on relaunch. The positions and the combat balance are authored for this game. The next sortie begins when the pilot launches from the research station.

### Return flight and rescue at Pale Reach

The [return flight and captain’s introduction](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=5760s) show three Directorate counterparts on a crossing course. The escort issues two hails before they attack. The original captain knows the escort from earlier operations, asks the pilot to join the service, then meets the pilot with his cruisers beyond the moon. On the [relief flight](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=6180s), the station reports torpedo damage to its guard ship. At about 1:44:14 the squadron breaks formation, at 1:44:56 the captain asks the fighters to engage the gunboats, and at 1:45:11 he calls out the incoming bombers. The lab occupies a hollowed asteroid. Around 1:47:00–1:48:00 the captain discusses repairs, the escort pays the pilot and grants leave in space.

Rook’s return takes him past three scannable heavy fighters. Their positions persist through the two hails, and the same ships fight with tachyon weapons. Opening fire changes Kade’s testimony. She takes Rook to meet Captain Strider on Copper Reach. The player decides how to answer his offer of a commission. The captain remembers the answer after the battle. Ward’s independent inquiry, Strider’s recall order and the distress transmission each occur on the next flight. Three physical cruisers divert around the moon and fly to the station with Rook.

The research station has an asteroid shell, a recessed dock and surface machinery. The guard ship, three gunboats, six fighters and the incoming four-bomber flight share one battle space. The large ships have tracking batteries. Torpedoes travel to individual hulls and can be destroyed by beams or projectiles. Losing a supporting cruiser or the station guard reduces payment by 1,000 credits. Losing Greyfin or the pressure hull restores the approach checkpoint. After the damage report, Kade approaches the dock and the pilot is paid in space. The routes, reward scale, numbers of initial fighters, timing and flight dynamics are authored tuning. Exact retail balance and a human-paced comparison across every branch remain open.

The canteen illustration was generated from the existing Copper Reach briefing art. The reference fixed Rook and Kade’s appearance and the room. The new scene introduces an older cruiser captain offering a brass commissioning pin at dusk, with all three faces clear of the dialogue panel.

### Out of Concord, from independent flight to Beckford

| Original gameplay | Rook Meridian implementation |
| --- | --- |
| [1:53:45–1:57:25](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=6825s). The pilot returns through a gate, a trade lane and the Manhattan docking ring. | Pale Reach grants at least rank 6. Rank 7 opens Kade’s private dispatch. Plotting a course leaves the contract slot available. The player has to land on Hearth to meet her. |
| [1:57:25–2:01:15](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=7045s). Juni discusses the erased prisoner arrest and a ship listed as lost for five years. She waits for the pilot’s answer. A second survivor produces the artifact. A patrolman shoots him, refuses to make an arrest and turns on the pilot. | Kade brings the casualty ledger. Strider’s commissioning offer changes what Rook says. Kez Marr, a mechanic who ran the Haven lifts, tells Rook what he carried. Rook can ask how Kez found his ship or who hired him. His answer determines the evidence Rook takes to the lab. |
| [2:01:40–2:04:15](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=7300s). The original escape route closes. A battleship holds the second ring, more fighters arrive, and King and Walker intervene. | The Juniper lane shuts down and the Resolute blocks the academy ring. Six interceptors arrive in two groups. Ward and the surviving Pale Reach cruisers enter the fight. Their deck batteries and the player’s weapons damage the same battleship. Its destruction opens the academy lane. |
| [2:04:15–2:07:30](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=7455s). Two escort fighters cover the change of lanes at West Point. King tells the pilot about the warrant, then leaves before the research station. | The academy and Cresset rings form two connected lanes. Larch Four and Five cover the second entry and can survive or die. The survivors’ report plays in the dust cloud, where Ward reads the warrant and leaves for the yards. Rook approaches Beckford with Kade and docks under his own clearance. |
| [2:07:30–2:10:40](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=7650s). A reclusive scientist recalls a failed fuel experiment. A bulletin interrupts, he examines the artifact and suggests a xenoarchaeologist. An approaching patrol prompts him to open an old survey route. | Van Esch has a shelf of forty cups and washes one each morning. His bench, collection booms and wanted-picture receiver appear in the laboratory. He examines the stone, discusses the evidence the player kept, and sends Rook to Rowan Quill. |

Two twenty-second-sample contact sheets cover the return, the apron and both lanes. A third covers the scientist and launch. I checked the apron, orbital radio and laboratory audio against the frame sequence. The Rook Meridian ship positions and dialogue are original. A Chrome pilot using the starting Waylark spent about 116 simulated seconds under the cordon, 23 seconds reaching and riding the academy lane and 33 seconds crossing to Cresset and riding the old lane. These are measurements from one flight.

<details id="hearth-departure-art">
<summary>Hearth and Beckford artwork prompts</summary>

The built-in ImageGen tool produced [the casualty ledger](../assets/art/hearth-casualty-roll.webp), [the handoff](../assets/art/hearth-artifact.webp), [the standoff](../assets/art/hearth-pad-standoff.webp) and [the laboratory](../assets/art/beckford-lab.webp). The original reference for Rook and Kade was the Slate receiving deck. The handoff supplied the character reference for the other scenes.

**Landing apron and the casualty ledger**

Create a new widescreen narrative film still. The reference is the Hearth landing apron at dawn. Show the same blond civilian pilot and short dark-haired commander alone a few minutes earlier, viewed from a different angle across the parked ivory ship's ramp. The commander has a faded thermal print of a cruiser casualty ledger in one hand. She is searching Rook’s face for an answer. Rook is leaning forward to read, anxious. Hangar light through rain, industrial city behind, their faces and the folded paper in the upper two thirds. Very naturalistic, grounded, no bystanders, no purple stone, no legible text or interface.

**Kez Marr’s handoff**

Widescreen cinematic photorealistic video-game story still on the Hearth spaceport landing apron at dawn. Use the reference for the blond civilian pilot Elias Rook and dark-haired commander Nami Kade, matching their faces, worn flight clothing and materials. A third man, an exhausted thin dock mechanic in his forties with dark curly hair and a patched green work coat, furtively opens the lining of his coat to show Rook a palm-sized dark faceted stone with one violet seam. Kade looks past his shoulder toward an open service door where a lone uniformed figure is approaching. Medium close three-shot, stone and faces in the upper two thirds, wet apron and ship wheel low in the frame behind the future dialogue panel. Warm low sunlight cuts through cool hangar shadow. No words, lettering, interface or watermark.

**The patrol officer**

New photorealistic 16:9 scene directly following the reference image on the same wet Hearth apron at dawn. Preserve the identities and costumes of the dark-haired female commander, blond civilian pilot and curly-haired mechanic. Shoot from behind the crouching blond pilot as he kneels beside the stricken mechanic on the ground, closing a hand over the small violet-seamed faceted stone. Above them the commander in her blue flight suit is barring the way to a uniformed male patrol officer at the service door. The officer and commander face each other in a tense standoff. The softly visible bruised sky and the large ivory spacecraft landing gear frame the group. Visual narrative, natural postures, cinematic light, all salient action in the upper two thirds, leave lower fifth dark floor. No gore, insignia text, interface or writing.

**Beckford laboratory**

Widescreen cinematic realistic video-game still. Preserve the identities and flight clothing of the blond civilian and short dark-haired female commander from the reference. Move them indoors to a dim tiny laboratory inside an abandoned gas-collection station in a green-grey nebula. They are watching a silver-haired older South Asian scientist, Doctor Van Esch, examine a palm-sized dark angular stone with one violet seam under a brass optical loupe at a well-used workbench. Behind her through a round port are dead collection booms; an analog video receiver shows two blurred wanted portraits. Soft lilac instrument light, warm incandescent task light on hands and faces, lived-in tools and a single chipped coffee mug. Compose characters and crystal in top two thirds, leave lower fifth relatively quiet for captions. No written text or UI.

**Doctor Van Esch**

Edit only the scientist at right. Doctor Van Esch is a silver-haired South Asian man about sixty, with a short silver beard, a khaki field coat and a mechanical engineer's hands. Keep the scientist holding the same loupe and crystal. Keep the other two characters, workbench, monitor, spacecraft window, composition and warm lighting identical.

</details>

<details id="receiving-deck-art">
<summary>Receiving-deck illustration prompt</summary>

Create a new widescreen 16:9 cinematic frame for Rook Meridian. Use the reference for the faces, clothing and photographic style of Elias Rook, the blond pilot at left, and Nami Kade, the dark-haired woman in the middle. Move them to the receiving deck of Slate Reach Command immediately after a difficult prisoner transfer. Rook stands beside the landing gear of his weathered ivory small fighter, tired and looking at Kade. She is returning his small scratched brass customs key in its open metal case. Behind them two uniformed shipboard guards and a medic wheel a closed, person-sized orange and graphite rescue capsule toward a pressure door. Ward has already left. Wide medium two-shot, both faces in three-quarter view in the upper two-thirds, lower edge available for in-game subtitles. Cold steel deck with warm work lights and realistic worn materials. Natural restrained expressions. No typography, logos, subtitles or UI.

ImageGen used the [Hearth customs key scene](../assets/art/hearth-customs-key.webp) as its reference. The [finished WebP](../assets/art/slate-receiving-deck.webp) ships with the game.

</details>

<details id="rendezvous-art">
<summary>Landing apron and terraforming station illustration prompts</summary>

ImageGen used the [service stairs](../assets/art/hearth-service-stairs.webp) as the reference for the [return to Hearth](../assets/art/hearth-apron-warning.webp).

Create a widescreen cinematic illustration of a second encounter between these same two men at Hearth spaceport. Preserve the reference faces and worn flight clothes. This time it is night and they stand in the shadow of the blond pilot’s parked fighter. The exhausted dark-haired survivor is on his feet, wearing the same gray coat. His shaking hand holds a small holstered-looking sci-fi sidearm low, aimed toward the decking. The blond pilot has both palms against a warm-lit hull panel. Their eyes meet across the narrow space. Show the survivor’s weight resting on his good leg, an open laundry exit behind him, and a pair of distant yellow pin lights reflected in the wet apron. Natural, conflicted expressions, no wounds or uniforms. Compose both faces in the upper center with clear space low in the frame for subtitles. Photographic light, grounded materials, original science-fiction film still, 16:9. No text or interface.

The [terraforming station](../assets/art/sunward-briefing.webp) used the [receiving deck](../assets/art/slate-receiving-deck.webp) as its reference.

Widescreen 16:9 cinematic scene for a spaceflight game. Use the reference to preserve the identities and clothes of the blond civilian pilot Elias Rook and dark-haired commander Nami Kade. Place them in a small staff canteen on a terraforming moon. Rook and Kade sit on opposite sides of the same table, in three-quarter view. A silent news terminal on the wall has just caught their attention. Both have turned toward the screen. An indistinct official speaking on the screen is small and out of focus. Beyond the windows is an ochre desert and a bank of tall atmospheric condensers. Kade has set down a pencil on a folded convoy route. A cooling cup of tea sits by Rook’s wrist. Cropped documentary composition, upper two-thirds clear on both faces, realistic industrial daylight, the material detail and quiet tension of the reference. No typography, lettering, UI, captions or readable maps.

</details>


### Beckford to Greyhaven

| Original playthrough | Playable route in Rook Meridian |
| --- | --- |
| After launch, the patrol demands custody. The officer tries to collect the scientist before the station blows apart. The crew escapes under pursuit through the old gate. [2:10:35–2:14:30](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=7835s) | The player keeps flight control. Two cruisers train their batteries on Beckford. Kade attempts a return to the collar. Van Esch reads back the gate figures, recalling the first time he let her operate it. The three collector arms and central hull separate and remain in the system. Recovering the station log gives Rook a different answer later. |
| The intended repair port changes after a bounty interception. Local pilots intervene and give the fugitives a berth. The player can shop before the next sortie. [2:14:30–2:20:33](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=8070s) | Start toward Slate Anchor. The warrant wing meets the player in the ice field. Mair Vale recognizes the pilot who previously took a member of her crew. Her own pilots can be lost in the encounter. Surviving ships fly in to Lantern Anchor, where the repair-deck conversation acknowledges casualties. |
| A second, separate fight breaks out on departure. The two fugitives take different routes. The player crosses the Leeds jump hole and lands to meet the equipment dealer. [2:20:33–2:27:45](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=8433s) | Four heavy fighters approach Lantern Anchor. Kade leaves to find Quill while Rook flies to Greyhaven. The equipment counter opens an interactive reunion. Rook can confide in Tobin or ask for time. Tobin pays the wages he kept for his apprentice. The pilot can keep the current ship, spend the money or save it. |

The original credits the pilot with 25,000 and advances the story to level 8. Greyhaven grants the same sum once, sets a rank floor of 8, and opens independent work before the next dispatch at rank 9. The next dispatch requires a further 10,000 credits in net worth. Market prices still use Rook Meridian’s economy. [Kelsper’s recorded mission walkthrough](https://gamefaqs.gamespot.com/pc/913966-freelancer/faqs/44281)

The two workshop illustrations use the Beckford laboratory as a character reference. Lantern Anchor shows Kade holding the ejector seat while Mair works the wrench. Greyhaven pairs Rook and Tobin across the parts counter with the apprentice’s tin between them. The README images show the actual dialogue and flight HUD in Chrome.

### Chapter Five · Searching for Quill

| Original playthrough | Playable route in Rook Meridian |
| --- | --- |
| Independent work after Leeds, a summons to Cambridge, and a bar interview under cover as a research funder. A transport pilot mentions two earlier museum visitors. [2:27:39–2:36:45](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=8859s) | The rank 9 dispatch plots a route from the pilot’s actual location. Rook can defer the conversation and take work. At the university bar, Kade explains her missing badge and what happened to Quill’s laboratory. Voss knows Senet from fourteen years flying the university run. The pilot can ask him about the fire or about Senet testifying at his licence hearing. Kade follows up during the next flight. Buying a replacement hull with Tobin’s contribution settles the existing Warrant Guild recognition once. |
| Two lanes past the battleship, a border warning, a jump to Omega-3, a lane to Freeport 1 and a separate ambush on the approach to the dig. [2:36:45–2:45:09](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=9405s) | Fly each ring with Kade, report the destination to the patrol, jump to Rift-3, pass Glass Anchor and clear four fighters that uncloak over Golden Anchor. Pilot and wingmate positions, hull and transit progress survive a reload. |
| The pair search the terrain for the field site. The archaeologist recognizes the stolen artifact and doubts the report of cloaked ships. The dig comes under fire. The docking ring breaks apart on departure. The fugitives escape into the ice, check for pursuit and enter a disused station. [2:45:09–2:51:40](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=9909s) | Two reflections lead Rook to a survey lamp and a trench. Senet compares the stone to a field print. Her reaction changes with the evidence brought from Hearth. Three gunboats and four fighters threaten her small freighter. The orbital collar separates into four pieces, and its wreckage persists on return. Escort the freighter to the quiet pocket, wait for the tail to pass and land at Wick Sound. |
| The fugitives discuss why the archaeologist chose her work. The abandoned station is attacked. Two defectors later offer help, use cloaking devices and torpedoes against a battleship, and accompany the fugitives toward Leeds. [2:51:40–3:08:55](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=10300s) | At the light table, Senet explains what she misses about Quill and what she saw through a window as a child. When Wick Sound breaks up, protect her freighter, clear the gunboat and its six escorts, then take the survey hole. Hanne Voll describes the order her wing refused. Both pilots can cloak and physically deliver torpedoes to the Margravine. Clear the remaining fighters, take the Greyhaven hole and join the approach lane. Tobin conceals the freighter under an engine work order and gives Senet a place to study. Independent flight reopens at rank 10. |

The descent currently plays through an illustrated canyon search. The original stages that search as a moving cinematic. The surface conversations use illustrated dialogue with player-paced replies. Shot timing, character animation, voice performances and human-played difficulty remain open comparisons. [Original field-site approach](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=9909s)


During the blockade run the original cuts to a broadside of the battleship. Two pilots break cloak, streaks cross the hull and multiple explosions travel along it. In Rook Meridian each defector launches three torpedoes. Each has its own origin, flight time, impact and damage. The Margravine’s ribbed armored hull carries two traversing batteries. The camera follows the pass and blends back to the pilot, who can also leave the exterior view at any time. A saved volley resumes with the same ships and rounds in flight. [Blockade run in the original playthrough](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=10877s)

### Chapter Six · Hollis’s Wager

| Original playthrough | Playable route in Rook Meridian |
| --- | --- |
| The pilot leaves Leeds, takes the route through New London into Dublin, lands on a retired battleship and asks its bartender for Hovis. Hovis makes the wager in front of the patrons. [Departure and interview](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=11205s) | Kade sends a rank 11 invitation. The chart offers four lane legs and two border gates from Greyhaven. A pilot who has already found the private hole can take it. Hollis remembers his sister Mae and Quill’s gift of fresh pears. The player chooses what to ask and can leave the bet open while doing independent work. |
| Two ships line up. A countdown precedes a single lap. Position calls change as the race progresses. Hovis activates the firing platforms toward the end. The winner must return aboard to collect his information in private. [The starting grid and race](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=12168s) | Hollis flies the same 22 fixed gates as the player. Each gate scores a forward crossing through the opening. Four old platforms can fire on the last stretch. A loss offers a rematch. The landing-deck conversation recalls the question Rook asked. |
| The pilot takes an old ore lane to the minefield, fights alongside its residents and docks. The professor threatens the visitor, learns that the artifact has surfaced again, and agrees to leave in his own ship. [Private payout and mine approach](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=12346s) | Fly five unpowered ore rings under manual control or ordinary ship autopilot. Twenty live mining charges line the final channel. A gunboat and five fighters hold off while the Directorate and Orla Pike trade demands, then attack Bellwether Mine. The player can open fire early. The player can lose the pressure doors. Inside, forewoman Orla Pike asks for proof, and the receipt from Hearth unlocks another answer. Quill insists on taking his instruments and the three mine-watch escorts. |
| A gunboat disables the professor’s cruise drive. Fighters contest the approach, then a separate group arrives at the jump hole. The party returns to Leeds. [Convoy departure](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=12742s) | The transport stops until the gunboat falls. Three more interceptors arrive at the hole. The player must bring the transport within jump range. Hull damage and surviving escorts carry across the border and down the Greyhaven approach. |
| The equipment dealer meets the professor, the archaeologists reunite, and the professor explains the warning that made him disappear. Two officials question the dealer. [From the landing pad to the shop](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=13220s) | Tobin jokes about Quill’s qualifications. Senet tells Quill about the coat she buried. The survivors can also have a death to report. After the officials threaten Tobin, Quill produces the coordinates Krell gave him. The pilot finishes at rank 12. |

The chapter uses six illustrated interiors. Timing belongs to the player during those conversations. The original uses animated actors, blocking and camera cuts. The circuit dimensions, rival speed and combat balance here were tuned in the browser. Matching the original’s human-played difficulty and scene direction remains open.

## Chapter Seven · Krell’s Refuge

| Playthrough sequence | Browser implementation |
| --- | --- |
| Two agents follow the launch. Another group attacks at Stokes. A cruiser holds the gate until Tobias arrives with his former flying mates. [Greyhaven departure and gate fight](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=13360s) | Rook can defer the job, refit, and return to the shop. After launch there are separate examiner, exchange, and gate encounters. The surviving examiners cloak and withdraw. Tobin’s reply at the gate depends on what Rook said at the counter. |
| The flight passes Holman, finds the next gate lane blockaded and takes a partially built lane. Two gunboats disrupt the passage. The civilians go ahead to a jump hole. [Holman and the broken lane](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=13833s) | Both freighters, Kade and the tug crews travel in the local simulation. The construction lane begins partway across the ice field. The player can save aboard the lane. Tobin stays to help the player engage the rear guard while Quill and Senet make for the rendezvous. |
| Quintain gets coordinates from the bartender. Tobias says goodbye. The group uses a methane field as cover and encounters the Schiller and its escorts. Razor wing intervenes. [Shinkaku and the methane field](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=14204s) | Juniper Hollow’s operator recognizes Quill. The player chooses between the photograph and Senet’s field reading to authenticate the message. Shear wing attacks the Sundial with independently tracked torpedoes. A rescue and a reload preserve the appropriate encounter progress. |
| The guard stops the pilots. Kress receives the scientists, explains his allegiance and names the museum manuscript. The pilots travel on to Kyushu to meet Hakkera. [Cali reception and the coast](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=14920s) | A guarded landing, a private conversation and a ferry-bar meeting give each person a reason to stay or go. The ferry meeting pays 4,000 credits. Pilots who accepted the former 12,000-credit contract keep the agreed payment. Independent work opens the next dispatch at rank 14. |

The photograph and the shop key reappear in later dialogue. After the ferry meeting, the player can go back to Tobin, Anja at the relay, and the two scientists. Anja can send a voice spool to Quill. Visiting the scientists before sending it leaves a later visit available. Senet’s letter and Tobin’s Sunday dinners have different dialogue according to the pilot’s earlier answers.

The original sortie includes more radio traffic, longer character performances, and finer encounter scripting. The browser rooms use original illustrated scenes and player-paced recorded exchanges.

## Chapter Eight · The Glass Heron

| Original sequence | Playable sequence |
| --- | --- |
| Juni explains Hakkera’s position. Ozu wants the governor aboard the same ship that interests Juni. [Shinagawa meeting](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=15828s) | Hasumi’s lead takes the pilot from Azure Coast to Slate Landing. At the noodle counter Kade explains who risks being questioned if Hasumi intervenes. Onda’s time card introduces the woman who protected his colleagues and still works at the yard. Rook can ask for a scaffold warning or a roll call, then defer departure to trade or refit. |
| The pilots head for the Honshu gate lane. Three more Blood Dragons join. Ozu diverts the party through a jump hole. [Departure and rendezvous](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=16019s) | Fly the Heartwater gate lane, rendezvous beyond the exit and take the unregistered hole. In Heartwater the yard scout reports two gun platforms and six fighters. Approach through the cloud, expose the gantry and signal the workers. |
| The boarding team crosses while the pilots clear the defenses. The transport lifts away. The boarding party reports two casualties. [Shipyard attack](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=16267s) | Both batteries aim and fire at the attacking wing. The pressure car crosses after the batteries fall. The remaining fighter escort and the release circuit have independent completion conditions. Rook can recover Masu, Iri, both, or neither. After release the camera follows the live ship and eases back into flight. |
| The captured ship flies in formation. A pursuit force intercepts near the hole. The player rejoins for the crossing, then a friendly picket challenges the transport. [Pursuit](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=16533s) · [Picket](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=16688s) | Escort Glass Heron out of the yard, turn back to fight the pursuit, rejoin, and cross together. Onda vouches for the ship’s crew. Escort her through the rock field to Brass Spire. Saving during boarding or formation restores the ships and their positions. |
| The governor and the Tome are absent. Juni recalls Ozu as a student. Independent work follows at level 15. [Kyoto debrief](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=16802s) | Kade remembers Onda reading law on the night bus. A loading slip inside the empty case keeps the search alive. Rook chooses who receives the signed original. Sumi accounts for the missing workers individually. Independent work opens Onda’s invitation at rank 16. Return visits reveal what happened to the two families and who filed the missing tooth off the Night Watch Punch. |

The branches about the scaffold crews, rescue pods, signed slip and coat pegs are original to Rook Meridian. A Chrome run using flight controls, autopilot and weapons took 951 simulated seconds from the ferry handoff to the debrief while recovering both workers. It used accelerated simulation and advanced the station dialogue by button. The timing of a first-time human pilot and the performance of the voice cast still need a listening playthrough.

## Chapter Nine · The Governor’s Arch

| Playthrough reference | Browser encounter |
| --- | --- |
| Ozu meets Trent privately, identifies the fortified retreat, offers the Tome and admits he has kept Juni out of the plan. The player can decline and refit. [Private briefing and reward screen](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=16915s) | Onda pulls out the loading slip or its rubbing from Chapter Eight. Rook can postpone his decision. After accepting, he asks what Kade knows. The Folio is the reward. Saves carrying the prototype’s 15,000-credit commission retain that payment. |
| Ozu leads Trent through the hole, joins the first strike group, picks up the next flight at Ryuku and encounters the governor’s advance patrol. [Departure and first rendezvous](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=16980s) | Fly from Brass Spire into Silent Arch. Three Serpents join at the hole. Four more launch from Silver Spire. Aki Noda, Onda’s old relief pilot, flies the lead Lintel. Eight naval fighters intercept before the retreat. |
| The arch crowns an asteroid with a vertical service bore. The Blood Dragons divert the defenses, including gunboats and a battleship. Four shield generators protect the berth. [Fortress approach](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=17133s) | Each terrace has a destructible feed. Bolts and beam weapons stop at the rock. The bore has a clear interior, wall collisions and intermittent discharges. The upper approach stays exposed to the battleship. The two gunboats maneuver around the rim. Surviving defenders keep fighting until docking. |
| Trent and Ozu find the Tome, fall into a trap, and face Tekagi inside his gallery. Hakkera intervenes. The governor’s possession is revealed, and Ozu gives his life. [Landing and gallery](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=17399s) | Search the cabinet, hear the governor address Onda by his father’s history, and take the Folio. The inner door and the pressure dump give Onda a way to kill the governor and get Rook out. The pilot log records the transfer. The gallery and pressure-door scenes have separate illustrations. |
| A mixed force cuts off the escape. Juni’s reinforcements arrive. Hakkera identifies the Nomads and explains their political infiltration and the early attack on the Donau. [Interception](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=17705s) · [The flight home](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=17890s) | Launch with Hasumi, fight the mixed pursuit at the far-side rendezvous and take the hole with Kade. Hasumi admits to ordering the attack on the Isar that Rook witnessed in Chapter One. Reaching the berth early carries the rest of his account into the station conversation. |
| Kyoto grants clearance after hearing that the Tome is recovered and Ozu is dead. Trent challenges Hakkera’s secrecy before the next operative is identified. [Kyoto return](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=18008s) | Brass Spire receives the report. Rook chooses what Sumi will tell the shift, challenges Hasumi and gives Kade the Folio. The supper visit remembers that account and whether Silver lead came home. Hasumi identifies the next contact, von Kessel. |

Chrome runs used the ship’s targeting, primary weapons, missiles, autopilot, docking and jump controls. The upper route took roughly twelve simulated minutes of flight with station conversations advanced by button. A second Chrome run on GitHub Pages took the lower route, reloaded inside the shaft, restored the surviving generators after a second reload, and reached Sumi’s supper in 748 simulated seconds. The browser decoded all 88 recordings for the sortie and its follow-up. The ten-line private briefing also ran at normal playback speed. All ten MP3s played to the end, with their matching captions, in 65 seconds. A separate normal-speed run played all 20 gallery recordings through to the escape in 137 seconds, including a tab switch during Rook’s first sentence. The MP3 held its position while the tab was hidden and continued from that position on return. The browser uses illustrated station scenes. Character animation, human difficulty, and a real-time listening pass through the entire sortie remain open.

## Chapter Ten · the Directorate extraction

The [offer at Kyoto](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=18186s) asks Trent to go to New Berlin and extract Hakkera’s informant alive. The stated reward is the survival of the colonies. A player accepting the offer has yet to learn what is in the experimental shipyard. The rebuilt chapter opens at Brass Spire. Rook can postpone the offer, visit the dealers, and return to accept. Hasumi asks him to find a missing person. The shipyard enters the story only after Rook finds von Kessel.

| Where the pilot goes | What changes there in the recording |
| --- | --- |
| [Kyoto and the uncleared passage](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=18213s) | Trent can enter Rheinland because his home colony is neutral. Juni takes the Tome to the scientists. At launch, news of the invasion closes the intended route. Hakkera and his escort take Trent through Sigma-13. A fleet spots them. They break contact, cross a radioactive graveyard from an earlier war, and leave Trent at the hole to New Berlin. |
| [The capital and the two intermediaries](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=18645s) | Hakkera calls to say the safe house has been compromised. On the ground two men offering a reading know whom Trent has come to find. One speaks for the other. Their message sends Trent to an old terraforming platform on Holstein. The player can visit a dealer before leaving. |
| [The freighter escort and Holstein](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=18850s) | A friend of the intermediaries takes Trent along the lanes, bluffs his way past the battleship Freya as a supply freighter, and identifies a station where opponents of the war have disappeared. The invasion now makes the return to Kusari impossible. Hamburg becomes the extraction point. On Holstein, von Claussen explains why he had Trent checked. Once in flight he reveals his blueprints and redirects the pair to a rebel base. |
| [Bruchsal under attack](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=19218s) | There are two attacks on the base before clearance. Inside, the rebel commander promises an attack wing despite recent losses. Von Claussen asks if Trent understands what it costs him to turn against his own side. Trent admits he doesn’t. The base has its own dealer and a separate departure. |
| [The minefield and experimental yard](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=19457s) | The wing forms outside. The passage through the irradiated mines is described as about 100 metres wide. The pilots cannot scan the installation before reaching open space. Capital ships screen alien hulls in their berths. The [on-screen attack order](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=19589s) calls for destroying the experimental battleships. The rebel commander stays behind while von Claussen and Trent escape through the far channel to warn Kusari. |
| [The Hamburg extraction and flight deck](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=19999s) | The carrier opens fire and calls both pilots aboard. Juni has moved the researchers and their work. Von Claussen delivers his plans, King welcomes Trent back, and Orillion explains how he took the ship after his own commanding officer became a host. The president’s rescue is the next assignment. |

Rook Meridian follows this route through five meetings and eight flight legs. The fight with the northern division gives way to a retreat toward a derelict tender. The screening fighters break off at the edge of the gas-war anchorage. Aki flies her Lintel if she survived the previous chapter. The Ilex carries a recoverable insurance counterfoil with a civilian passenger list.

On Eisenmark, Rook decides whether to let Emil continue a reading. Greta speaks for Emil and Marta flies her own ship through the inspection. The trade lanes take both pilots past the old newspaper works and down to the water board. Von Kessel’s history at the pump comes up again when he meets Anja at Amber Rest. Their signed drawings change hands in the print room and again on the carrier. Rook can later return to Greta for Marta’s letter and to file the Ilex names at the families’ desk.

The yard has 112 destructible mines on the two routes, separate collision geometry for each fitting slip, three experimental hulls, two guard battleships and a fighter wing. Destroying all three ends the strike early. After 210 seconds inside firing range of the yard, von Kessel calls the withdrawal even if hulls remain. The surviving rebels can stay behind. The flight-deck dialogue distinguishes a clean strike, an incomplete strike, and the loss of Anja. Older saves with the 17,000-credit commission retain their terms and their original carrier destination.

The four new illustrated locations use original generated art. The art direction called for a married couple at working brass scales under the shadow of the landing market, a displaced designer at a wet desalination pump, two former colleagues with duplicating paper in a rebel print room, and a recovered carrier’s crew gathered among the launch gear. The screenshots in the README are captures from the browser. Station conversations still use illustrations and voiced captions. Character blocking, performance quality and human combat pacing need a side-by-side playtest.

A Chrome flight with the starter Waylark took 811 simulated seconds from acceptance to delivery, with station dialogue advanced by hand controls and docking sequences skipped. It destroyed one hull, restored a save inside the minefield, and reunited both pilots on Night Ferry. In a separate real-time audio run at the scales, the incoming radio call and all ten lines of the interrupted-reading branch played through with matching captions in 91 seconds.

The published flight reached rank 18 after 814 simulated seconds in Chrome. It restored the player’s place at the Vahls’ stall and at the second survey turn, handed Anja’s plans to Hasumi and decoded all 95 chapter dialogue MP3s.

### Character artwork corrections

These built-in ImageGen edits were checked in the game at 1440 × 900. Each prompt used the existing scene as the edit target.

| Scene | Pose and staging requested |
| --- | --- |
| [Lonner’s warning](../assets/art/hearth-apron-warning.webp) | Turn Rook’s shoulders toward Lonner and relax his arms at his sides. Restore the ship panels where the hands used to be. |
| [The equipment clerk](../assets/art/hearth-witness.webp) | Seat both people on the bottom stair, with four boots resting on the hangar floor. Give Rook one hand for the paper and one resting on his thigh. |
| [The pad standoff](../assets/art/hearth-pad-standoff.webp) | Lay Kez on his side with shoulders, hips and legs aligned. Let him turn his head toward Rook and offer the stone with his free hand. |
| [Juniper Rest](../assets/art/juniper-pump.webp) | Pull back to show Rook and von Kessel standing beside the pump. Keep wet stone visible under and around both pairs of boots. |
| [Verdant Gate](../assets/art/krell-hangar.webp) | Place the case on a wheeled trolley. Separate the two men at its handles and show each man’s two boots and their contact with the floor. |
| [Quill’s reunion](../assets/art/quill-reunion.webp) | Rest Senet’s nearer hand on the case, leaving space between her fingertips and the notebook. Have Quill support the covers himself. |
| [Senet’s field prints](../assets/art/senet-field.webp) | Stand Rook in profile with his nearer hand in his pocket and his far arm behind his torso. Keep Senet holding the two prints. |

## Chapter Eleven · presidential rescue footage

The four objectives in the prototype cover only part of this trip. The mission begins aboard the carrier before the playthrough’s chapter marker. On the [flight deck](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=20186s), Juni learns who is holding the president, receives conditional orders about her rescue, and hears that Walker survived. Hakkera comes to say goodbye. The player can refit. Juni and King follow the player to a debris-field hole. A patrol intercepts them inside the Badlands. The player lands at Buffalo, where Walker and Trent meet in person and can prepare for the second departure.

| Reference sequence | What the rescue needs to account for |
| --- | --- |
| [Buffalo departure and tracking installation](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=20680s) | Walker leaves to collect his attack group. The others go after a satellite capable of detecting the cloaked carrier. Its weapons platforms cover the approach. |
| [Zone 21](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=20957s) | Walker rejoins the flight. His group and the pilot clear the gate defense. Juni needs cover while she runs the codes. The party then flies to the silent prison station in Alaska. |
| [Prison interior](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=21360s) | The recording shows the captive president and her interrogator before the rescuers reach her. The extraction aboard the station occupies its own scene. |
| [The return to the gate](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=21591s) | Nomad ships block the return. The player defends the Order ships. Walker breaks off with his cruiser. The camera stays on him while he clears the exit for the president. |
| [Pursuit and reunion](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=21802s) | Hostiles pursue the survivors on the New York side. The president meets Orillion, hears about Walker and thanks her rescuers. The scientists’ request for a power source follows. |

The rebuilt chapter begins on the same carrier where the previous chapter ended. The player can defer the invitation to refit, and can land at the Badlands repair berth before the second departure. Strider remembers Rook’s answer at Copper Reach. Their conversation about his sister or the laundry ticket changes what Rook says to Ivers after the rescue.

The inner and outer Badlands folds are distinct physical mouths in one system. Three gun platforms cover the listening dish. The cruiser rendezvous leads through five turns and 70 destructible mines to three experimental fighters with fitted Choir beams. Another flight arrives during Kade’s 48-second code entry. The player and Kade must both remain near the gate for her to finish. The return to the gate in Frostline includes two Choir capital ships, three evacuation launches, Strider’s last transmission and his cruiser’s final run. The camera can be returned to the cockpit. The carrier changes systems after the pursuit.

Older rescue contracts retain their 19,300-credit commission, previously cleared defenders, prison boarding progress and escort damage. The rebuilt chapter grants pilot rank 19 on delivery. The Ward Transfer Spool near the prison has a separate discovery recording. The four illustrated interiors and Frostline panorama use built-in ImageGen. The scene briefs called for [Strider beside an empty bunk roster](../assets/art/badlands-roster.webp), [Ivers facing Vey through infirmary glass](../assets/art/prison-ward.webp), [Kade recognizing her in the corridor](../assets/art/prison-rescue.webp), [an envelope left open beside a crew plate](../assets/art/night-ferry-letter.webp), and [a dark teal dust veil around the prison](../assets/art/sky-frostline.webp).

The prison approach recording shows Juni taking the first berth, a docking queue and a circular pressure lock in the station face. During the Frostline rescue, Kade now flies the first approach herself. The cockpit reports the wait if the pilot requests the same corridor. The two halves of the round door retract into armored pockets and the ship passes the threshold before the infirmary scene. A Chrome run through all seven legs with the new approach reached the carrier debrief and rank 19. [Prison approach and boarding](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=21300s)

A local Chrome run flew all seven legs using the Waylark, tested the deferred invitation, resumed the nurse’s story after a reload, and resumed the partially accepted gate code. It took 785 simulated seconds with the station lines advanced and the docking cameras skipped. The full set of 16 infirmary recordings also played at native speed in a separate real-time browser run, with the matching captions, in 132 seconds. The station interiors use voiced illustrated scenes. The reference uses animated character performances.

## Chapter Twelve · the power cell and the star map

| Playthrough footage | Playable sequence |
| --- | --- |
| [Aboard the carrier](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=21990s) | Ivers reports what happened to the colonists. Ward and Rook remember their first meeting. Kade proposes taking the smaller ships. The pilot can refit before accepting. |
| [Carrier withdrawal](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=22112s) and [nine-minute warning](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=22166s) | The capital ship leaves through the failing aperture. The smaller flight has ten minutes to survey the cloud, recover a cell and return. The clock starts on departure and survives saving. |
| [Lair awakening](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=22191s) and [north vent](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=22382s) | Three shield generators cover the installation. Rook descends between the ribs, tractors the cell and climbs back out while the wing holds off sentinels. The shell stops the ship, shots and tractor sightlines. |
| [Jammed communications](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=22494s) and [relief flight](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=22565s) | A second ambush awaits on the far side. Von Kessel and two gunboats join the fighting. When the way is clear, the pilot still has to fly home. |
| [Mountain runway](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=22799s), [laboratory](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=22846s) and [network reveal](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=22980s) | On the pad, Senet takes custody of the cell. In the lab, Quill compares the excavation print and ward recording with the Folio. The pilot chooses one to inspect and sounds the glyphs to reveal the gate network. |

The player can reload inside the shaft, after recovery or between lines in the lab. Expiry restores the carrier departure. Older contracts retain their 21,400-credit commission and cleared objectives. The mountain runway, laboratory, illuminated network and plasma sky use newly generated artwork. The pad and laboratory conversations use illustrated scenes with prerecorded voices. Animated performances and a normal-speed comparison of travel and encounter pacing remain open. The [post-story tracker](TASKS.md#after-the-storyline--navigation-and-presentation) covers world scale, docking, cockpit feedback and the HUD.

The lair uses a dedicated engraved shell texture, curved ribs down the chamber walls and light from the cell. The renderer measures each mesh when it enters the cache, so the vent and other large structures stay in view as the camera crosses their centers.

In local Chrome the Waylark completed the sortie, including the return ambush and landing, in 455 simulated flight seconds. That run advanced the station dialogue by button, deferred the initial offer for a dealer visit, saved inside the vent and resumed the laboratory conversation after a second reload. Playback of the 16-line laboratory branch took another 140 seconds at normal speed.

## Chapter Thirteen · Juniper Beacon to the home gate

| Playthrough sequence | Current encounter |
| --- | --- |
| [Mission offer and requisition](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=23050s) | Orrel offers a heavy fighter and time to refit. Juniper Beacon sells the same Jackal Crown at the carrier’s requisition price. The incoming contacts interrupt the otherwise quiet lab meeting. |
| [The defense flights](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=23128s) and [capital ship sighting](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=23169s) | The player joins the orbital line where Amber is already engaging Choir interceptors. A launch vessel decloaks. Its guns track the fight, its hull takes damage and its destroyable hull follows the shape of its four blades. |
| [The second heavy and recall](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=23376s) | After the flagship breaks up, the flight clears stragglers. A second capital ship appears. Orrel recalls Kade and Rook while Ward and the defense flight remain on station. |
| [Return to the runway](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=23455s) | Rook lands again. Senet shows how the core fits to his ship. Rook remembers the field print or the ward recording he examined the previous day. The player fastens the core and Quill takes the lighter. |
| [The evacuation run](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=23492s) and [arrival at the carrier](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=23616s) | The survey lighter flies roughly 60 km to the cloud, under escort. An interceptor flight can attack it. At the carrier it turns onto its final approach and enters the bay before the pilot gets clearance. Its position, hull damage and approach phase survive a reload. |
| [Four attack groups](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=23662s) and [departure for the home gate](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=23736s) | Orrel briefs Rook, Kade and von Kessel aboard Night Ferry. The bombers wait outside the firing line while the other wings clear the gate. The pilot takes Alpha across. |

The launch vessel has a curved, ribbed hull and two articulated emitters. The same meshes and mount orientations are used for rendering, weapons hits and swept player contact. The hull banks around an open gap between the forward blades. The runway illustration uses built-in ImageGen. Its brief was to depict the two scientists fitting the violet core beneath an open service hatch beside Rook, with the evacuation lighter behind them on the damaged mountain runway. [Runway art](../assets/art/juniper-evacuation.webp)

A Chrome run reached the far side of the home gate in 512 simulated flight seconds. The pilot flew the Waylark, broke off with the second capital ship alive, reloaded after fitting the core and reloaded again with the scientists in flight. During a separate native-speed run, all six runway lines on the ward-recording branch played with matching captions in 43 seconds.


### Chapter Thirteen · inside the sphere

| Sequence in the recording | Playable sequence |
| --- | --- |
| [Four outer feeds](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=23950s) | The entrance is visible from the gate. Four separate generators feed the well. Each destroyed generator extinguishes its conduit. The bombers hold off while the interceptors engage Alpha. |
| [Crossing the skin](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=24242s) | The player flies the ship through a shaft in the same flight scene. Shots and the pilot collide with the plating. The opposite sky is visible through the cleared shaft. Ward sends the city bearing. |
| [City battle and core transfer](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=24320s) | Four defensive platforms cover separate crystals. Any two crystals disable the city field. The player carries the core into the lock and stays with the flight while the gate draws the surviving interceptors through. |
| [Hearth two weeks later](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=24581s) | The evening bulletin announces the pardons. Ward and Kade join Rook at the arrivals bar. Rook can accept Orrel’s number or defer. Kade introduces the envoy, and Rook can launch from Hearth with his ship, inventory and final commission. |

The [surface material](../assets/art/material-dyson.webp) was generated from a brief for an overhead scan of weathered metal districts and bronze utility lines. The reunion art used the existing crew and Hearth interiors as references. The first brief placed Rook, Kade and Ward at the arrivals-bar window with their medals. The second placed Rook opposite Orrel in an unmarked civilian coat at the last booth. [Crew reunion](../assets/art/hearth-afterwatch.webp) · [Orrel’s offer](../assets/art/hearth-last-booth.webp)

A full-game, normal-speed comparison remains open for the campaign’s pacing, dialogue staging, scale and difficulty.

The city coupling now grows from a point above the quay into a luminous aperture, pulls surviving interceptors toward it, then contracts. The camera eases out to show the surrounding buildings and returns to the player’s current view. **Return to flight** releases the camera at any time. The visual reference was the sequence from the final approach through the disappearance of the enemy fleet. [Original city sequence](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=24320s)

The layered tunnel material and the close-up of Orrel’s private number are original generated artwork. The first was made for cylindrical projection during a jump. The second shows a worn brass transponder on the booth table and appears while Rook decides whether to keep it. [Tunnel material](../assets/art/transit-filaments.webp) · [Transponder insert](../assets/art/hearth-private-number.webp)
