# Story causality: why each step follows the last

Both campaigns were read in play order, as a first-time player would see them. The question for every order was: does the player know what led here, what the job is for, and what is still unknown?

Line numbers marked "was" refer to commit 90160038, before this pass.

## What was wrong

1. **No screen in the main campaign said why.** Orders, Pause and the Mission log gave the action ("Dock", "Destroy crystal 5") and nothing else. The briefs for chapters 2 to 13 were in the data but never shown.
2. **Reasons arrived after the work.** In The Second Register, orders named a place before anyone connected it to the last discovery.
3. **Earning intervals cut the thread.** A player could spend an hour on freight between chapters, and nothing afterward said what Kade was looking for.
4. **Single lines dropped the link.** They are listed by chapter below.

## What changed

- `src/story-recap.js` (new) holds a reason for every main campaign order and a summary for every finished chapter, in Rook's voice. Each says what nobody knows yet where that matters.
- The reason appears on Pause, at the Mission desk, on the active assignment and on each story dispatch. The Mission log opens with "The story so far", with earlier chapters folded below it. Between chapters it says what Rook is waiting for.
- The Second Register has new briefs (13), order texts (40) and log notes. Each log note but the last ends with the next step and its reason.
- 46 spoken lines were reworded in place. They are in `lines-to-record.json` with directions, and they are silent until recorded.
- No scene was cut, moved or shortened. No fight or ending changed.

## The Hollow Choir

Each chain reads: because of this, Rook does that, but something gets in the way.

**1. Haven to Foundry.** Haven Seven burns with Rook's ship, so he needs pay and a ship, so he flies Ward's escort. But raiders know the convoy's schedule, so Ward hunts their base. Kestrel's recorder points to it.
- Kade never said why Ward wanted help. Was: "Ward wants a second pair of eyes." (`src/hearth-recruitment.js:30`). Now raiders keep hitting his convoys.
- The dead admiral was a passing fact. Was: "Meanwhile a Rheinland admiral died over Manhattan." (`src/classic-campaign.js:49`). Now he came to talk peace, and the Directorate blames Concord.
- The recorder led nowhere. Was: "While I chase the paperwork, take a freight run." (`src/patrol-sweep.js:39`). Now Kade wants to know who told the raiders which ships to rob.

**2. Ashby.** The depot held Ashby's artifacts, so Kade wants him alive to name who clears his freighters. But men with the Haven passenger list are looking for survivors.
- Ashby had no link to the depot. Was: "Rook, a man named Ashby is moving artifacts across the border." (`src/ashby-briefing.js:7`).
- The list was not explained. Was: "It's the boarding list. There's a mark by my name." (`src/ashby-briefing.js:28`).
- The order to go back to the stairs gave no reason (`src/ashby-briefing.js:223`). It now says a man in a hospital coat is waiting.

**3. Pale Reach.** Ashby gives up a warehouse of stones, so Kade takes them to a laboratory. But Strider's cruisers are ordered away before it is attacked.
- Milo Rell's death was not tied to Haven. Was: "Milo Rell sent his clearance." (`src/lonner-warning.js:28`).
- The stones had no purpose. Was: "Willard has the instruments to examine Ashby's cargo." (`src/classic-campaign.js:87`).
- The chapter ended without a question. Was: "Find me on Hearth once you've had t…" (`src/classic-campaign.js:100`). Kade now goes to find out who sent the cruisers away.
- The interval text had Kade "tracing Greyfin" before anyone knew it was missing (`src/hearth-departure.js`).
- Rook said he saw Ward leave the receiving deck (`src/sunward-return.js:12`), which no scene showed. Corrected.

**4. The stone.** Strider's ship turns out to have been written off years ago, and Kez is killed for a stone from Haven. So Rook and Kade run, to find out what it is. But the patrol follows them, and they have to split up.
- No spoken line changed. The orders gave no reason to visit Van Esch, Mair or Tobin; the reasons for steps 3, 5, 7 and 8 now do.

**5. Senet.** Quill is missing, so they look for the colleague who dug up the stone. But the Directorate has come for her too.
- Kade said "We went to Quill's lab first" (`src/quill-expedition.js:141`), though she went alone. Corrected.

**6. Quill.** Senet can read only half of the stone, so they need Quill, so Rook has to win his pilot's trust. But the Directorate finds the shop.
- Kade treated Krell as a protector before anyone called him one. Was: "He read my name from a list." (`src/bellwether.js:74`). Quill now says that Krell told him to run and offered to hide him.

**7. Krell.** The scientists need shelter, so they go to Krell. He is safe, but the stone is only half of the answer.
- Nobody said what the Folio was for. Was: "The instruction we're missing is on vellum." (`src/krell-refuge.js:189`). Now: "We can read where the stone points. What it's for is written on vellum."

**8. Glass Heron.** Takase took the Folio, so they take his ship. But the case is empty.
- Was: "We need the Meridian Folio." (`src/shipyard-raid.js:11`). Kade now says what is lost without it.
- Onda spoke before anyone introduced him (`src/shipyard-raid.js:7`). Kade now does.

**9. Takase.** The berth number leads to Takase's retreat, so Rook goes in with Onda. But something else was living in Takase, and Onda dies.
- Von Kessel had no stated value. Was: "someone in the Directorate who can tell us what happened to our ships" (`src/arch-sortie.js:148`). Now he designs ships there and has seen what the Choir is building.

**10. Von Kessel.** The Choir is building ships, so Rook brings out the man who drew the yard. But the ships are nearly finished, so they are destroyed first.
- There was no stake (`src/directorate-extraction.js:16`), no reason to go to Amber Rest (`:54`), and the ships were not identified (`:58`). All three lines now say so.

**11. Ivers.** The Choir gives Concord's orders in the president's name, so they look for the real one. But she may not be herself.
- Was: "I want you to bring her out alive." (`src/presidential-rescue.js:8`). Orrel now says first that she can stop the war.

**12. The cell.** The Folio needs power, so they steal a Choir cell. But the Choir follows it.
- Was: "One recovery flight for Senet and Quill." (`src/choir-lair.js:17`). Kade now says what the cell is for.

**13. The gate.** The Folio is a key to the gates the Choir feeds on, so Rook flies it to the lock.
- No spoken line changed. The reasons for steps 1 to 9 explain the key, the lock and what waking the gates does. The climax is an 86.5 second film without speech, so readers of the transcript cannot see it.

## The Second Register

Quotes are the old briefs in `src/campaign.js`, at the line given.

- **1. A Minute Missing** (was line 28). Because the register calls Vale dead and he has just telephoned, Kade hires Rook to read the beacon; but a minute is gone. The old brief did not say who was hiring, or that a whole convoy was lost with him.
- **2. Second Shift** (45). Because one ship escaped, its crew can testify; but someone wants them stopped. Was: "the only crew willing to testify". It never said to what, or that 27 ships were missing.
- **3. Under Seal** (63). Because the salvage rights were sold before the attack, the claim buoy can name the seller. Was: "A claims buoy broke apart". It did not say what such a buoy is.
- **4. The Bidder** (80). Because the stamp is Yarrow's, Rook goes to her auction. Was: "A Crown League underwriter", with no link to the stamp.
- **5. Half Fare** (97). Because Yarrow asks about the route, Vale admits that he lied. Was: "Vale wants to show you why", with no "why" to refer to.
- **6. Carbon Copy** (114). Because nobody is looking for the families, Ena listens for their launch. Was: "an unexpected second use for an acoustic experiment".
- **7. The Third Vale** (131). Because the launch crossed to New Tokyo, customs has a file; but it has to arrive.
- **8. The Long Ward** (148). Because the file says quarantine, Rook goes to look. Was: "The quarantine anchorage is empty", which gave away the discovery.
- **9. Bearer Bond** (165). Because Nell got them out and left word with a courier, Rook races Yarrow for the seal.
- **10. Proof of Life** (182). Because the seal opens the captains' record, they can call the convoy.
- **11. Borrowed Water** (199). Because Nell answers and their water plant has failed, Rook recovers the condenser.
- **12. Dead Reckoning** (216). Because only a ship in port cancels a claim, Yarrow blockades the way home.
- **13. In Good Order** (234). Because they are still dead on paper, a clerk has to count them in.

## Cold-reader results

A reader who knows nothing about the game gets the transcript up to the end of a chapter and answers six questions for each order: who asked, why now, what Rook wants, what failing costs, what led here and what it is for. The table counts answers marked "not stated". The same reader, `codex exec`, read both versions, in a fresh session each time.

|Chapter|Hollow Choir before|after|Second Register before|after|
|-|-|-|-|-|
|1|13|10|6|2|
|2|3|2|7|1|
|3|10|8|5|1|
|4|3|3|2|2|
|5|3|3|10|4|
|6|2|1|6|2|
|7|4|2|2|1|
|8|1|1|8|4|
|9|3|1|3|1|
|10|13|3|6|2|
|11|3|2|3|0|
|12|5|2|5|0|
|13|4|4|6|0|
|All|67|42|69|20|
|Without "what failing costs"|29|14|55|16|

What the table does not show:

- No answer was marked as invented, before or after.
- The readers also listed every confusing spot. Those totals did not fall: 732 before and 748 after in The Hollow Choir, 223 and 227 in The Second Register. Most are about staging, names and events between scenes, which wording alone does not fix.
- The reasons in The Hollow Choir are on Pause, the log, dispatch and the Mission desk. The transcript prints each one when it changes. A player has to open one of those screens to see it.
- Chapter briefs in The Second Register were always shown at dispatch, in both versions.
- A few last edits came after the final Hollow Choir read: Onda's introduction in chapter 8, added clauses in four reasons, and new reasons for orders 1.2 and 3.6. Orders 5.2, 5.3, 8.2 and 10.3 in The Second Register were reworded after its reads.
- The first read of The Second Register was also done with `agy`, which marked 83. Its quota ran out before the revised text could be read, so it is not compared here.

**Second reader.** Two fresh Claude subagents, each given only one transcript, judged all 40 orders of The Second Register with the same six questions. "Not stated" fell from 81 to 30:

|Question|Before|After|
|-|-|-|
|Who asked|0|0|
|Why now|18|7|
|What Rook wants|40|18|
|What failing costs|19|5|
|What led here|2|0|
|What it is for|2|0|

Each version had its own reader, so some of the difference may be between readers. Orders 5.2, 5.3 and 10.3 and the log note after chapter 9 were reworded afterward because this reader still found them weak. The Hollow Choir has one paired reader only.


## Round 2: the reason during play

In flight the current reason runs once as a caption where a radio call would be, headed "Rook / Why", one sentence at a time. Round 3 changed when it may run; the rules are in the Round 3 section. A sentence stays up for 1.4 s plus 0.058 s a letter, and never under 3 s. The reason is also in the Orders tab and under the title of a chapter that opens on a card. On a short screen, Pause and Dispatch show its start above the buttons. Once the next call has come, the summary between chapters no longer says that Rook is waiting for it. The captions are only in The Hollow Choir.

## Round 2: what a player learns without opening a menu

Codex read both versions again with Pause, the Mission desk and the log left out. The number is how many of the six questions an order left with no answer. Lower is better.

|Chapter|1|2|3|4|5|6|7|8|9|10|11|12|13|Total|
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
|The Hollow Choir, before|15|3|10|4|4|2|4|2|3|9|4|2|5|67|
|The Hollow Choir, after, captions the fast walkthrough had time for|13|4|6|4|3|2|4|2|3|7|3|1|5|57|
|The Hollow Choir, after, every reason due in flight|7|2|11|3|4|2|5|1|3|7|4|2|3|54|
|The Second Register, before|7|7|5|6|10|5|6|7|4|5|3|5|5|75|
|The Second Register, after|3|1|2|1|4|2|0|6|2|0|0|0|0|21|

The gain in The Hollow Choir is small, and each figure is one reading. Chapter 3 went from 6 to 11 between two readings of almost the same text, so a difference of a few points in one chapter means nothing. What remains there is mostly "what happens if he refuses or fails" (32 or 33) and "what does Rook want" (12 or 13). "How did the event before it lead here" went from 5 to 1 or 2.

The walkthrough runs faster than speech, so it skips captions that a real flight has time for. In the third row the missing ones were written into the transcript by hand, where the order begins. The two sentences about Rook's stake in chapter 1 came after the second row, and only one of them is in the third.

Notes called "confusing" were 708 before and 712 and 744 after (211 and 217 in The Second Register). Readers list about the same number whatever the text, so the count is no longer used as a measure.

## Round 2: what readers called confusing

Codex sorted the 1,480 notes of round 1 (732 before, 748 after) by cause.

|Cause|Before|After|
|-|-|-|
|Motive or link missing|192|202|
|Event between scenes not mentioned|90|95|
|Name before it is introduced|92|89|
|Order of the transcript, not of the game|85|80|
|Mystery left open on purpose|77|75|
|Other|56|60|
|Reaction to something not shown|50|49|
|Place or route|39|41|
|Rule or mechanic|31|32|
|Only visible in the picture|20|25|

The 20 most repeated, with the number of notes in the cluster:

|#|Question|Notes|What was done|
|-|-|-|-|
|1|How do they know Ivers isn't taken? (11.9)|7|Reason now says the Choir was still trying to get in when they shut it out|
|2|What is Orrel's position? (10.13)|6|Reason at 11.1 says he commands Night Ferry and Hasumi answers to him|
|3|How did Iona come to have a ship? (3.4)|6|Reason says she used to stand second watch aboard Alder and has her own ship now|
|4|What is the handwritten six for? (10.8)|6|Reason says Rook has to show it to von Kessel|
|5|Who aboard Glass Heron helps? (8.2)|6|Reason names Sumi Hara and the crew who will help her|
|6|Which ships does Hasumi mean? (10.2)|6|Reason says they are the ones the Choir is building|
|7|How do cell, Folio and key fit together? (13.1)|5|Left. The reasons at 12.2, 13.1 and 13.3 cover it, and no scene shows the cell going in|
|8|Whom did Otto bring out earlier? (12.4)|5|Left. The story never says, so naming them would be new plot|
|9|How did the leak lead to Ashby? (2.1)|5|Reason (round 1) says the depot held his artifacts; now shown in flight|
|10|Why does the patrol act on the warrant and the harbor not? (7.10)|5|Round 3: the reason says the warrant is Concord's and doesn't count in Jade space; the Directorate's patrols use it because they want the stone|
|11|Which copy does the lab have? (3.6)|5|Round 3: the reason at 3.8 says the lab has the convoy report, not Rook's record of the Directorate fighters|
|12|Why does Hollis want a race? (6.2)|5|Reason (round 1) says it; now shown in flight|
|13|Why must Onda stay behind? (9.5)|5|Reason says the handle had to be held from his side, and that he let the air out|
|14|How was Glass Heron identified? (8.2)|5|Reason says Sumi signs for cargo and saw the case go aboard|
|15|Why does the cell know Rook's engine? (13.3)|5|Reason (round 1) says his engine brought it out; now shown in flight|
|16|Why trust Krell? (7.1)|5|Reason says he told Quill to run before the laboratory burned|
|17|How did Silas get away? (2.2)|4|Reason says he came down the service stairs to warn Rook, then ran again|
|18|Where is the home gate? (13.5)|4|Round 3: the reason says it is about 24 km from Night Ferry, just outside the cloud|
|19|Commander or Colonel Kade? (10.13)|4|Round 3: the reason at 11.1 says Orrel made her a colonel and Concord's files still say commander|
|20|Who does Eisenmark belong to? (5.1, 9.2)|4|Left. The reasons at 10.1 and 10.2 place von Kessel in the Directorate|

## Round 2: the five proposals

1. **"Meet" orders in chapters 8 to 10.** The game already shows them, on the port plate and in flight, before the meeting. The transcript tool skipped the time between chapters, so readers never saw them. The tool now includes it.
2. **The stone.** Kade says "Keep the stone" when they part in chapter 4 (new recording).
3. **Amber Rest.** Anja's recorded distress call now plays when the base comes within 6 km of von Kessel. It used to wait until the pilot was within 3 km, with the fight under way.
4. **Late radio in chapter 12.** The counts of live shield feeds are dropped when the shield goes down, and the calls about the vent and the cell when the cell is taken. Calls that introduce von Kessel stay, even if they come late, because nothing else introduces him. Most of the lateness readers saw came from the tool, which runs faster than the radio.
5. **Nell.** She answers her uncle in the closing scene of chapter 10 (new recording).

No scene was moved and no fight was changed.

## Round 3: played at normal speed

`campaign-driver.mjs --story-log` played these in Chrome with real keys and mouse and wrote down every call, caption, order and film with its time:

|Part|Result|
|-|-|
|The Hollow Choir 1|Played twice, before and after the changes below. 24 and 26 minutes|
|The Hollow Choir 3|Played once, 34 minutes, before the last changes to the caption rules|
|The Hollow Choir 12|Played twice to the colony landing. The first run slowed to 1 frame a second there (see below); the second ran at 61|
|The Second Register 1 to 8|Played once each. At the start of chapter 7 the first run was stuck for 12 minutes in a fight with random raiders, which the driver could not finish in a starter ship; it was started again from the checkpoint|

What was wrong with the "Rook / Why" captions, and what changed:

- Banter cut them and they started again, one sentence up to five times. They now wait for 6 s of quiet, or 12 s after a hostile contact. A sentence counts as read after 70% of its time, or when it is cut a second time.
- They ran between two waves of a fight, with the nearest raider 3.0 km away. The limit is now 5 km. They also stay off during a landing approach.
- "The raiders wanted those prisoners badly" came 10 s after Ward had said so. A sentence that repeats a call from the last 90 s is left out.
- The reason for waiting on the Isar appeared after the Isar had blown up. It now gives way to the next reason once the ship is lost.
- "Ward's three freighters are still carrying food" appeared after Rowan and Larch were lost. It now says "Ward's convoy", which stays true with one ship left.

Von Kessel isn't late. In the chapter 12 run Kade points out his ship at 547.0 s and he introduces himself at 552.1 s, with the fight still going on. In the second run the times were 2,477.1 s and 2,481.8 s. Ward and Kade answer him, and he explains the gunships' weak point at 581 s. His timing was not changed.

The Second Register doesn't need these captions. Each flight in chapters 1 to 8 follows a film, which says why Rook is going, and the order says it again ("Kade needs proof that people were aboard the missing ships"). A caption would repeat the film.

**Slow frames over the colony.** At Toledo, in 12.4, the game ran at 1 frame a second. The wing ships' contact test against the planet went through the faces of the ship model one by one. Faces too far from the planet to touch it are now skipped (`src/mesh-contact.js`). On one 644-face model, 300 random sweeps gave the same contacts. For 300 sweeps near a planet without touching it, the time fell from 1,923 ms to 5 ms.

The driver has one gap: at the end of 12.4 it waits in front of the landing ring although the cockpit says "Enter: Request landing". Pressing Enter landed the ship. The driver was not changed.

## Round 4: the slow fight and the endless raiders

**The fight over Juniper Beacon (12.4) at 7 to 10 frames a second.** The game was slow, and the busy machine made it worse. The December 30 release (90160038) is as slow as this branch was: both took about 26 ms of CPU per simulation step without a browser. In a mission the game runs 120 steps per second of game time, so one late frame makes the next one run up to 12 steps, and it stays behind.

- Ships and shots skip field rocks that are out of reach, using an index. The 750 pieces of glass at Juniper Beacon were not in it, nor were the stones at Silver Spire, so each ship and shot checked all of them. Both are in it now (`src/traffic-contact.js`).
- The check for the "Rook / Why" captions looks for a hostile ship first and works out the current task only if there is none.
- Without a browser a step takes about half as long (25 ms before, 11 to 13 ms after). After 60 seconds of the fight the complete state is the same, byte for byte. In Chrome the CPU time per frame went from 42.5 ms (release) to 26.1 ms, of which the simulation took 28.0 and 9.1 ms.
- In free flight, a large rock field also limits the game to three steps per frame. That rule now covers these two fields too.

`scripts/play/compare-fight.mjs` repeats the comparison for any two checkouts.

Contact checks against 3,014 stations, planets, gates, lanes and large hulls in every system found no planet as slow as the one at the colony. A ship resting against a very detailed hull (a mining station, a wreck, some lane rings) costs 2 to 21 ms a step, the same order as in the release. That was left alone.

**Raiders at the start of Register 7.** The driver's aim was good: it hit steadily, and it beat six raiders in a row. Two things kept it there.

- Its pilot still had the first ship and the first gun, with 46,810 credits unspent, so each raider took about 110 seconds to drive off. Nothing was changed there.
- The clock for the next raider ran on during the fight, so the next one was due as soon as the last had fled. The clock now waits while a raider is within 6 km (`src/pirate-demands.js`, `src/simulation.js`). Raiders are as strong as before, and the wait between them is the same length.

With a pilot who needs 110 seconds for each raider, the release sends seven in ten minutes and leaves 4 seconds free of them, in all three save slots. Now it is three, with 190 seconds free. From the save where the driver was stuck for 12 minutes, it now beats one raider and flies on to the mission.

## Round 5: the way back from the lair (12.2)

The 8 frames a second were not in the raid itself, which ran at 37 to 60, but on the flight out with the cell, where 50 Choir ships are in play. The December 30 release is as slow.

- The stones in the plasma field were not in the rock index either. They are now. The ten small drifting pieces are not, because they move.
- A shot treated each rock as four to five times its real size before testing it. It now uses twice its scale. The largest of 10,005 field rocks, in every system, reaches 1.94.
- The index was rebuilt on every step, because the list of objects was copied even when nothing had been destroyed.
- The 12 gun platforms were tested in full for every shot. Each now has an outer bound, like the ships.

Without a browser a step went from 25 ms to 12 ms. After 40 seconds the complete state is the same, byte for byte, in this fight and in the one over Juniper Beacon. In Chrome the CPU time per frame went from 60.8 ms (release) to 36.6 ms, of which the simulation took 45.5 and 16.0 ms. What is left is mostly cockpit and scene drawing.

A ship resting against a detailed hull was left as it is. That check already uses a tree to skip distant faces, and its time goes into exact tests of triangles that are close to each other. On a less busy machine it took 3 to 6 ms on average and 20 ms at worst.

## Question for Jeremy

**Whom did Otto von Kessel bring out before chapter 12?** In 12.4 Kade sees a path in the snow and asks how many people he brought through. He answers that he has a book of their names. In 13.5 Rook tells him, "Otto, you have people waiting in Amber Rest. You got them home once." Nothing shows that rescue or says when it happened, or whether both scenes mean the same people. Readers asked about it five times. Nothing was changed. Should the story say who they were (the lift crew from the Amber Rest print shop, for instance), or stay quiet about it?

## Recordings

All 49 lines in `lines-to-record.json` are recorded, and `scripts/audit-voice-coverage.mjs` passes. Round 3 added no spoken lines.

## How to repeat this

`scripts/play/story-transcript.mjs` writes the play-order transcript, and `scripts/play/cold-read.mjs` gives it to a reader one chapter at a time. Both are described in `scripts/play/README.md`.
