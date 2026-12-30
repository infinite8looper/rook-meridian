# Story and sequencing review

December 24, 2026. Based on 2bc6e93e. File paths are under `src/`. Place names are the ones the player sees. Steps count from 1, so 4.2 is the second order of chapter 4. Every spoken line proposed for a change already has a recorded clip.

## Verdict

The main line holds together. Each chapter gives a reason for the next one, the quiet scenes earn their place and the losses have names. Neither reviewer nor the runtime walkthrough found an order that completes twice, in the wrong place or never. The trouble is in three places.

1. A new player could be stopped twice in the first twenty minutes by faults in the code. Both are fixed here.
2. Chapters 9 to 11 lean on things the player was never told, or was told differently. A few single-line changes solve most of it.
3. Space battles are central in chapters 1, 2 and 13. In chapters 6 to 9 they take 10 to 18 percent of the time, and the longest talk falls right before the finale.

## Fixed in this pass

No spoken line, scene or order was changed.

| Fault | What the player saw | Cause | Test |
|-|-|-|-|
| The first assignment had no visible way forward | At Hearth the view cuts to Kade sliding the key across. Her caption and **Ask to see the assignment** vanished, although the banner told the player to press it. Only the camera buttons remained. The way out was to guess **Return to bench**. | The close-up hid every button but the camera ones (`interface-theme.css`), and the story enters that close-up by itself (`hearth-recruitment.js`) | `tests/hearth-guidance.test.mjs`, and real clicks in Chrome at 1440 × 900 and 667 × 375 with `scripts/play/hearth-next-step.mjs` |
| The game froze in the first battle | At the Isar the picture stopped for good while the pilot looked to the side. It can happen in any cockpit flight. | `lightProjectorRaces` in `cockpit.js` drew a light along a curve with one point left on the glass, threw, and stopped the game loop | `tests/holosphere.test.mjs`, which fails with the same error on the old code |
| Second Register calls were lost on a reload | Closing or reloading during a call before or after a flight dropped the rest of it. The mission was already paid and saved, so the reveal never came back. | `settleMission` and `startMission` in `simulation.js` saved before the call and kept no place in it. Chapter 1 of The Hollow Choir already handled this. | `tests/register-continue.test.mjs`, all 13 chapters, both calls |

## Findings, by effect on the player

### High

**1. Hasumi refers to a conversation that never happened.** `arch-sortie.js:147` “At the ferry I told you I’d lost a man inside the Directorate. His name is von Kessel. He’s alive, and he’s asking to be taken out.” At the ferry (`krell-refuge.js:205`, 207, 223) he talks about Kade's father, the museum case and needing time to reach a contact. This is the whole reason for chapter 10, and a careful player will think a scene was missed. *Fix:* “I lost touch with a man inside the Directorate.” One line.

**2. The Folio is given away, then asked for.** `arch-sortie.js:146` Kade: “The scientists need time to read this. I can take it from here.” The button is “Give the Folio to Kade” (`arch-sortie.js:336`). Two lines later chapter 9 ends on `arch-sortie.js:148` “Bring the Folio to the chart table when you’re ready.” The player's last instruction is one they cannot carry out. *Fix:* “Come to the chart table when you’re ready.” One line.

**3. A wanted man walks into the enemy capital under his own name.** `krell-refuge.js:23` “I know your ship now, Mister Rook.” `krell-refuge.js:168` “Our transponders are still broadcasting the warrant.” Then `directorate-extraction.js:25` “You have a Crown League passport. They still admit League citizens on business.” and, after a delay, `directorate-extraction.js:22` “You can get through the border on your own papers.” The code resets his standing for “Hasumi’s border papers” (`simulation.js:674`), but nobody mentions false papers. *Fix:* Hasumi hands him a passport in another name. Two lines.

**4. The talk piles up just before the finale.** The runs without flying are 41 to 42 lines from the end of 11 into 12, 39 to 41 from 12 into 13, and 29 to 30 from 10 into 11 (`presidential-rescue.js:397`, `choir-lair.js:144`, `juniper-evacuation.js:240`, `directorate-extraction.js:267`). In 12.1 the job is not stated until `choir-lair.js:17`, after eleven lines about coffee and an old debt (`choir-lair.js:148`). See the timings below.

**5. The player's reward for chapters 7 to 9 is a long stretch with nothing to fight.** From Verdant Gate (7.7) to the yard raid (8.3) there is no required combat, about 11 minutes of measured story time plus a 36,000 cr earning gate. The approach to Azure Coast has no opposition although Rook has just run a fleet.

### Medium

**6. Meeting Orrel passes without comment.** Rook knew Silas Lonner, whom the news named as Orrel and declared dead (`classic-campaign.js:84`). When the real Orrel stands on the deck, Rook asks about a hatch cover (`directorate-extraction.js:167`), and nobody says his name. Orrel raises it a chapter later, to the president (`presidential-rescue.js:195`). *Fix:* two short lines before “That little star on the hatch cover.”

**7. Rook gets the fact wrong that should win Quill's trust.** `bellwether.js:28` “Wait. The stone you shipped to the university.” Senet shipped it. Quill received the river stones (`quill-expedition.js:118`–119). *Fix:* “The stone Mara shipped to you.”

**8. The Second Register never settles with Yarrow.** `campaign.js:221` “My husband is on one of those ships. Ask him who lent me the money.” and `campaign.js:222` “We'll give him a seat at the hearing too.” That follows `campaign.js:180` “Then twenty-eight claimants get to sit across a table from her.” The next chapter is the last. It has no husband, lender, hearing or Yarrow, and the optional visit afterwards has none either. Nell, the person Vale has been looking for, is also missing from the closing call. *Fix:* two lines in the closing call, or a written notice in the pilot log, which needs no recording.

**9. The finale's goal is hard to recall.** Why the gate matters is explained once, as a theory (`choir-lair.js:107`–108), a long scene and three battles earlier. The last briefing gives flights and formation. Inside the sphere the orders are to break generators and crystals. A first-time player can win without knowing what they did. *Fix:* one line in the carrier briefing: “When the cell wakes that machine, the Choir lose what they’re living on.”

**10. Kez's clue changes.** He says a girl remembered a bent rung on Rook's ladder (`hearth-departure.js:36`). In chapter 5 she “saw the handoff from a ladder” (`quill-expedition.js:108`), and in the log she is “the girl on the ladder” (`wick-gallery.js:128`, text only). *Fix:* one voiced line and one written line.

**11. Strider speaks at a table he is not at.** The last line of the canteen conversation in 3.3 is `classic-campaign.js:88` “California patrol to incoming convoy. I'll keep a channel open for you.” Kade introduces him in 3.7 (`sunward-return.js:48`). `lonner-warning.js:61` includes the row by accident of slicing. *Fix:* play the existing clip on the radio after launch. No recording.

**12. An empty station has victims.** Wick Sound's crew “moved out ten years ago” (`quill-expedition.js:116`). After it is hit, Kade says “A minute ago there were people in that station I never even learned the names of” (`quill-expedition.js:150`). The golden dig is where people were. *Fix:* one line.

**13. Five places are called Juniper.** Juniper Reach (2.7), Juniper Hollow (7.4), Juniper Rest (10.7), Juniper Harbor, the prison (11.7), and Juniper Beacon, the scientists' colony (12.3). Two are friendly bases reached under fire and one is the enemy's prison. “Set our course for Juniper Beacon” (`presidential-rescue.js:186`) comes minutes after escaping Juniper Harbor. The names come from a shared word list in `display-names.js:8`. *Fix:* rename Juniper Harbor and Juniper Rest. Any spoken use needs a new take.

**14. The scientists are in two places.** At the end of chapter 11 Quill and Senet are aboard Night Ferry and late for supper (`presidential-rescue.js:192`). In the next scene, before the ship has moved, Senet is waiting at the colony (`choir-lair.js:23`, 26). *Fix:* “Mara and Rowan went ahead on the supply boat.”

**15. Kade is praised for something she did not do.** `presidential-rescue.js:188` “I also remember you carrying a laundry ticket across four borders.” The ticket came to Orrel on the carrier and she saw it there (`presidential-rescue.js:6`). `presidential-rescue.js:187` quotes a remark “back at Hearth” that is not in the game. What she did do was keep Rook's account against the official notice in 3.3. *Fix:* two lines.

**16. The epilogue forgets Quill, Senet and von Kessel.** The scientists the player protected for six chapters are not mentioned. The log says “There’s still no word from von Kessel” (`juniper-evacuation.js:176`, text only), although he speaks in the closing film (`sphere-film-sound.js:17`). *Fix:* the log can cover all three without recording.

**17. “The Arch” and “the case” arrive unexplained.** Onda's people are “on the way to the Arch” (`shipyard-raid.js:126`) before anyone has named it. Takase “took the case” (`shipyard-raid.js:147`), but the player has the case. It is the book he took. *Fix:* two lines.

**18. Orrel picks his pilots twice.** `choir-lair.js:110` “I want you to lead the flight when we’re ready.” The next scene has `juniper-evacuation.js:8` “He asked me for the names of two pilots. I gave him yours and Kade’s.” *Fix:* cut one clause.

**19. A gambler wears a dead man's label.** “Freeport survivor” is Kez on the shuttle (`hearth-arrival.js:8`). He is shot in 4.1. The label and its voice return on a gambler aboard the Wager (`wager-race.js:25` and six more). *Fix:* another label. If the clip key follows the label, reuse the same audio.

### Low

- Rook introduces Kade to Tobin after Tobin has greeted her by name (`quill-expedition.js:176`, 192).
- Ward reports the commander's arrest as news after Kade has told Rook (`sunward-return.js:5`, 26).
- The hunt order names Ashby before Ward identifies him (`classic-campaign.js:63`, `ashby-pursuit.js:8`).
- Kade calls twice to say she arrived safely (`wayfarer.js:74`, 88).
- “we had supper with him yesterday” (`hearth-departure.js:6`) follows a 7,000 cr earning gate. The continuity notes chose “yesterday”, so this may be deliberate.
- Two unrelated Bellwethers, the guard ship in 3.9 (`pale-reach-defense.js:5`) and the mine in chapter 6. The bartender Olin Marr and Kez Marr share a surname and nobody remarks on it.
- “Freeport” is said once where every other line says Haven (`juniper-evacuation.js:14`).
- Kez stood “the whole way in” (`hearth-departure.js:28`) with Silas's boot “on my knee all the way down” (`hearth-arrival.js:8`).

## Unclear goals for the prompt work

- 13.7 and 13.8 say to open the sphere and activate the hypergate. The live orders say to break feeds and crystals. The link is never stated on screen.
- 9.7 ends by telling the player to bring something they no longer have (finding 2).
- 2.4 says “Follow the tagged cargo and bring Ashby in alive”. Attacking the cargo ship is the natural mistake.
- 1.9, 1.12 and 3.10 ask the player to hold and listen. The prompt should say that no key is needed.

## Pacing, measured

Medians per step from the campaign driver's saved ledgers, mostly December 12 to 14. They come from older builds and an automated pilot, with one to 15 runs per step, so use them to compare chapters and not as playing time. Earning gates are excluded.

| Chapter | Median time in game | In combat | Share |
|-|-|-|-|
| 1 | 26 min 22 s | 14 min 47 s | 56% |
| 2 | 25 min 11 s | 8 min 30 s | 34% |
| 3 | 21 min 26 s | 6 min 00 s | 28% |
| 4 | 20 min 10 s | 4 min 02 s | 20% |
| 5 | 22 min 58 s | 6 min 12 s | 27% |
| 6 | 14 min 13 s | 2 min 14 s | 16% |
| 7 | 24 min 44 s | 2 min 57 s | 12% |
| 8 | 11 min 32 s | 2 min 08 s | 18% |
| 9 | 13 min 02 s | 1 min 19 s | 10% |
| 10 | 22 min 35 s | 4 min 13 s | 19% |
| 11 | 19 min 07 s | 5 min 31 s | 29% |
| 12 | 9 min 14 s | 2 min 17 s | 25% |
| 13 | 26 min 36 s | 11 min 38 s | 44% |

Longest stretches with under ten seconds of combat per step: 7.7 to 8.2 (10 min 48 s, plus a gate), 2.8 to 3.3 (9 min 23 s, plus a gate), 13.3 to 13.5 (7 min 23 s), 5.9 to 6.1 (6 min 30 s, plus a gate), 6.5 to 7.1 (6 min 25 s), 8.5 to 9.2 (6 min 20 s, plus a gate), 9.6 to 10.2 (6 min 4 s), 10.4 to 10.8 (5 min 52 s).

Gates total 107,700 cr in seven intervals (`progression.js:55`). Nothing here argues against them as such. They matter when they follow a cliffhanger: 16,000 cr after Senet's rescue and 36,000 cr after the ferry.

## Proposals for Jeremy

**Status, 24 December.** Jeremy approved all four. Proposals 1, 2 and 4 are in the game, and the findings above quote the old wording. The three Kade radio calls for proposal 3 are recorded (`krellTalk.azurePatrol`, `azurePatrolHalf` and `azurePatrolClear`). The fight itself is separate work.

1. **Correct the seven factual lines** in findings 1, 2, 3, 7, 10 and 12. *Smallest change:* rewrite one sentence each. *Record:* `arch-sortie.js:147` and 148 (Hasumi), `directorate-extraction.js:22` and 25 (Hasumi), `bellwether.js:28` and `quill-expedition.js:108` (Rook), `quill-expedition.js:150` (Kade). *Recommendation:* do it. This is the best return in the list.
2. **Shorten the talk before the finale** (finding 4). *Smallest change:* open 12.1 at “That chair’s mine” (`choir-lair.js:15`) and make the work-order story an optional visit. Let chapter 11's brief wait for the player instead of opening by itself. *Record:* nothing. *Recommendation:* yes to both. Keep the scenes themselves. `docs/CAMPAIGN-REBUILD.md` calls for an uncompressed campaign.
3. **Put a fight in the quiet half of chapter 7** (finding 5). *Smallest change:* a Directorate picket at the hole to Azure Coast in 7.10, with Shear One and Kade alongside. *Record:* two to four new radio lines, or none if it uses existing patrol calls. *Recommendation:* yes, after the combat balance work.
4. **Pay off three threads** (findings 6, 8 and 9): Orrel's name, Yarrow's husband and hearing, and what the hypergate does. *Smallest change:* two lines on the carrier, a written hearing notice, one line in the last briefing. *Record:* three lines (Orrel, Rook, and Orrel or Ward). *Recommendation:* yes. Write the hearing as a log entry first.

**Status, 29 December.** Findings 11, 14, 15, 16, 17, 18 and 19 are fixed, along with the low findings about Tobin, Ward's custody call, Kade's second arrival call, “yesterday” and “Freeport”. The quotes above keep the old wording. The same pass read the walkthrough's radio and dialogue in play order and corrected these points:

- The relay operator at Juniper Hollow is Ingrid. She shared the name Anja with Anja Reiss, whom von Kessel mourns three chapters later.
- The captain of the Sundial is Moritz. “Captain Orel” sounded like Orrel, a man Rook has only heard named on the news by then.
- Hearth never burned (`presidential-rescue.js`, `fenceGlass`), no patrol was lost at Beckford (`quill-expedition.js`, `cloakService`), and Voll fired on a survey station, not lifeboats (`homeFarewell`).
- Senet asks who sent Rook after Quill. She already knew Quill was missing when she asked whether he had sent them.
- Hasumi dates the lost survey crew to the month before Haven. “Two months ago” put it after the Vigil had already attacked the Isar.
- The order to follow Mair Bell read “Follow Vale home”, because the bare surname Bell belongs to Kojo Vale in the display names.

Finding 13 is fixed by renaming the prison. The four friendlier Junipers keep their names, and Orrel calls Juniper Beacon a colony when he sets the course. Shown names changed as follows. Internal keys, save fields and file names are the same as before.

| Was | Now |
|-|-|
| Juniper Harbor Station, the prison | Thornwall Station |
| CNS Bellwether, the guard ship at Pale Reach | CNS Undaunted |
| Olin Marr, bartender | Olin Pruett |
| Tobin Vale, who shared a surname with Kojo Vale of The Second Register | Tobin Hobbs |
| Mina Olt, sister of the rescued Jori | Agnes Olt |

The mine keeps the name Bellwether, and Kez keeps Marr.

The Second Register and the side stories were read the same way. Corrections:

- Dispatch jobs borrowed Voss, Merrit Fenn, Orla Pike and Denny Hollis as stock callers, sometimes chapters before Rook meets them. Those contacts are now Tolliver Renwick, Jonah Garrick, Dilys Roe and Costa Amery (`contractNames` in `interface.js`). The clips are the same. Voss keeps his calls about the night pump.
- Els Venn was called Els Linn in the letters that follow her noon signal.
- The Choir's name is off the cargo and shop text that can appear before chapter 9.
- Notebook sightings mention Onda, Shear, Strider and Night Ferry only after the campaign has introduced them.
- Hearth news about the admiral and Milo Rell stops once Rook has seen otherwise, and news of Ashby's arrest waits for the end of chapter 2.
- Chapter 7 of The Second Register says who sent the launch papers.

The Broken Oath hideout rumour at Foundry (report 393438) now ends when Rook destroys the depot, and the Low Water job waits for Voss's introduction in chapter 5.

## The sequence · The Hollow Choir, opening to chapter 6

| chapter.step | trigger | place | present | what is said | player must do | what changes | next |
|-|-|-|-|-|-|-|-|
| 0.a film | New game | Haven Seven | Nell Armitage, lane control, Rook | Packet run; Haven Seven is destroyed | Watch or skip | Rook is a survivor with no ship | 0.b |
| 0.b film | After 0.a | Hearth apron | Rook, Dr Sima Ilyan, Silas Lonner on stretcher, Kez Marr (captioned "Freeport survivor") | Lonner needs a local address and care | Watch or skip | Rook tied to Lonner | 0.c |
| 0.c talk | After the film | Hearth arrivals bar | Olin Marr, Kade | Kade offers convoy work | Choose: ask about Lonner, or about work without a ship | `hearthConcern` = lonner or ship; called back in 2.1 | 0.d |
| 0.d talk | After the bar | Hearth equipment | Clerk | Waylark on loan | Accept, or come back later | Ship; chapter 1 starts | 1.1 |
| 1.1 meet | Launch | Meridian | Ellis Ward | Ward introduces the escort | Fly to within hail | None | 1.2 |
| 1.2 incident | Hail done | Meridian | Ward, Isar, Vigil ships | "That man cannot be allowed into the summit" | Fight; wait out the cutters' search; take lane | Isar lost | 1.3 |
| 1.3 escort | Lane exit | Meridian | Ward; transports Alder, Rowan, Larch | Convoy forms up | Escort | None | 1.4 |
| 1.4 combat | Convoy contact | Meridian | Rogues | Ambush | Destroy 6 | None | 1.5 |
| 1.5 escape | Wave down | Lane to Foundry | Convoy | Second wave coming | Take the lane | Convoy losses recorded | 1.6 |
| 1.6 dock | Arrival | Foundry | Ward | He admits leaking the schedule and using the convoy as bait | Dock; choose a reply | 1,500 cr; `wardReply`, called back in 2.1 and 3.4 | 1.7 |
| 1.7 patrol | Launch | Foundry space | Ward, patrol | Sweep orders | Fly the sweep | None | 1.8 |
| 1.8 rescue | Distress call | Foundry space | Cinder 19 | Prison ship under attack | Defeat 8, with a reserve called part-way | None | 1.9 |
| 1.9 report | Attackers down | Foundry space | Cinder 19, Ward | Relief report | Hear it | None | 1.10 |
| 1.10 search | Report done | Broken towers | Ward | Kestrel patrol is missing | Search | None | 1.11 |
| 1.11 rescue | Found | Towers | Kestrel Four | Last survivor under fire | Defeat 5 | Kestrel Four saved | 1.12 |
| 1.12 statement | Attackers down | Towers | Kestrel Four | Last fix on the depot | Hear it | Depot known | 1.13 |
| 1.13 assault | Fix given | Rogue depot | Slate and Kiln wings | Torpedo wing needs cover | Destroy the depot | None | 1.14 |
| 1.14 dock | Depot down | Foundry | Ward, Kade by radio | Ward is sent to Waystation Nine; Kade: keep the ship | Dock | Balance paid (4,500 total) | gap 1 |
| gap 1 | Chapter end | Open | Kade by radio at the end | Job offer | Earn 3,500 cr net worth | Rank unlock | 2.1 |
| 2.1 talk | Dock at Hearth | Arrivals bar, service stairs | Kade, Ward, Lonner, clerk | Ashby case. Lonner has a shuttle manifest and flees; Rook is knocked out | Accept or defer; ask "faces" or "windows" | Customs key; `ashbyQuestion` | 2.2 |
| 2.2 crossing | Launch | Juniper Reach, Red Mesa lanes | Ward, Vigilant | Gate clearance | Hold for clearance, cross | Red Mesa open | 2.3 |
| 2.3 customs | Arrival | Red Mesa, Verdant Reach | Merrit Fenn, Ward, Kade | Gray fighter is the wrong man; Ashby is at Verdant Reach | Scan; defend station; tag cargo | Cargo tagged | 2.4 |
| 2.4 hunt | Tag set | Brasswater | Ward, Soren Ashby | Ashby runs | Shadow, clear screen, chase, disable | Ashby in pod | 2.5 |
| 2.5 salvage | Pod out | Brasswater | Ashby, Ward | Pod is short of air | Tractor the pod in time; failure = retry | Ashby aboard | 2.6 |
| 2.6 crossing | Pod aboard | Lane home | Ashby, Ward | A chamber beyond the settled rim; warm relics | Fly to the Meridian gate | Relics matter | 2.7 |
| 2.7 custody | Arrival | Juniper Reach | Kade, Ward, attackers | Berth changed; someone wants the prisoner | Fight through | None | 2.8 |
| 2.8 dock | Ambush cleared | Slate Reach Command | Kade, Ashby | Receipt signed; Kade is being reassigned | Dock; watch handoff | 5,800 cr + 800 bonus; Concord gates cleared | gap 2 |
| gap 2 | Chapter end | Open | Kade by radio | New invitation | Earn 5,200 cr | Rank unlock | 3.1 |
| 3.1 dock | Dock at Hearth | Apron, then bar | Lonner, Olin | Lonner speaks to Rook; Kade has gone to Copper Reach | Follow, or "Check the job board first" | `copperWork` if deferred | 3.2 |
| 3.2 witness | Near the Sunward gate | Meridian | Milo Rell, Navy ships | Lighter carries part of the Haven ledger | Save Milo; copy permit; relay it or keep it private | Milo saved or silent | 3.3 |
| 3.3 dock | Arrival | Copper Reach canteen | Kade | Convoy offer; then news that Lonner is "dead" | Sign or withhold account; accept or decline | Rook knows the notice is false | 3.4 |
| 3.4 escort | Launch | Sunward, Sable Passage | Kade; Alder; Iona on Larch | Convoy to the lab | Escort; losing Alder or Kade = retry, Iona may be lost | Convoy losses recorded | 3.5 |
| 3.5 dock | Convoy arrives | Pale Reach Station | Kade, lab crew | Delivery | Dock; optional crew statement or scan countersign | 3,000 cr | 3.6 |
| 3.6 patrol | Launch | Pale Reach | Kade, 3 Directorate fighters | Private channel: her commander has been arrested | Fly and fight | None | 3.7 |
| 3.7 dock | Return | Copper Reach | Captain Strider, Kade | Strider's offer | Choose freedom or duty | `striderReply`, used in 4.2 | 3.8 |
| 3.8 flight | Launch | Copper Reach space | CNS Greyfin, Ward by radio | Recall, then a mayday from Pale Reach | Form up, divert | None | 3.9 |
| 3.9 defense | Arrival | Pale Reach | Greyfin, CNS Undaunted, Directorate force | Station under attack | Destroy gunboats, fighters, bombers | Capital losses recorded | 3.10 |
| 3.10 report | Attack over | Pale Reach | Strider, Kade | Kade stays behind | Hear it | 3,000 cr, or 2,000 with capital losses | gap 3 |
| gap 3 | Chapter end | Open | None | "Find me on Hearth once you've had time to get some work" | Earn 7,000 cr; optional side jobs | Rank unlock | 4.1 |
| 4.1 talk | Dock at Hearth | Apron | Kade, Kez Marr, patrol officer | Greyfin was listed lost five years ago; Kez gives Rook the stone and is shot; Kade shoots the officer | Sign or decline; ask "ledger" or "buyer" | Stone; evidence = ladder or ticket | 4.2 |
| 4.2 escape | Launch | Meridian, Ember Reach lane | Kade, Strider, Ward, Larch Four and Five | Juniper closed; the Resolute blocks the ring | Fight; optional lifeboats; two lanes | Warrant; Ward leaves | 4.3 |
| 4.3 dock | Second lane | Beckford | Dr Van Esch | He examines the stone and names Rowan Quill | Dock; optional bench and switchboard | Quill is the goal | 4.4 |
| 4.4 siege | Launch | Beckford | Navy | Beckford is destroyed | Escape | Van Esch dead | 4.5 |
| 4.5 hunters | Escape | Badlands | Writ Seven, Mair Bell | Bounty wing; Bell offers shelter | Fight | Lantern Anchor known | 4.6 |
| 4.6 dock | Fight over | Lantern Anchor | Press crew | Papers and price | Dock | None | 4.7 |
| 4.7 raid | Launch | Lantern Anchor | 4 Directorate heavies | They want the artifact | Fight; split from Kade | Kade flies on alone | 4.8 |
| 4.8 dock | Greyhaven ring | Greyhaven | Tobin Hobbs | Home; tell him or stay quiet | Dock | 25,000 cr from Tobin (chapter reward 0) | gap 4 |
| gap 4 | Chapter end | Open | Kade by radio twice | "I made it", later the invitation | Earn 10,000 cr | Rank unlock | 5.1 |
| 5.1 talk | Dock | Scholar's Reach bar | Kade, Voss | Voss flew Senet; Quill's rooms burnt | Join or defer; choose docket or flying | Senet is the lead | 5.2 |
| 5.2 travel | Launch | Two lanes, border watch | Kade | Talk only | Fly | None | 5.3 |
| 5.3 field | Border | Glass Anchor area | 4 cloaked fighters | Contact over the landing shelf | Fight | Landing open | 5.4 |
| 5.4 talk | Dock | Golden Anchor dig | Senet, Kade | Panels, stone and theft; about 36 lines | Listen; release rack | Panels carried | 5.5 |
| 5.5 flight | Launch | Ice field | Senet's freighter, pursuit | Ring destroyed | Evade to the quiet pocket | None | 5.6 |
| 5.6 talk | Dock | Wick Sound | Senet, Kade | Print matches stone; 10 lines | Listen | Theft proven | 5.7 |
| 5.7 breakout | Launch | Wick Sound | Gunboat, 6 fighters | Station lost | Protect the freighter | None | 5.8 |
| 5.8 defectors | Breakout | Golden Anchor space | Hanne Voll, the Margravine | Voll changes sides | Fight the battleship and escorts | Voll escorts them | 5.9 |
| 5.9 travel | Battle over | Road to Greyhaven | Voll, Kade, Senet | Farewells | Fly | None | 5.10 |
| 5.10 talk | Dock | Tobin's shop | Tobin, Senet, Kade | 21 lines; shelter; find paid work | Sign the panels over | Senet sheltered; reward 0 | gap 5 |
| gap 5 | Chapter end | Open | Kade by radio at the end | Quill's pilot is at the Wager | Earn 16,000 cr | Rank unlock | 6.1 |
| 6.1 talk | Dock | Battleship Wager | Denny Hollis | Race him for his passenger's address | Ask fare or watch; accept or defer | `hollisQuestion` | 6.2 |
| 6.2 race | Launch | Greenwater | Hollis, gallery voices | One lap | 22 gates; one rematch, then restart | Win required | 6.3 |
| 6.3 talk | Win and dock | Wager deck | Hollis | Quill is at Bellwether Mine | Choose surveyed or outer route | Chart | 6.4 |
| 6.4 combat | Arrival | Minefield, mine | Mine crew, gunboat, fighters | Examiners attack | Cross the mines; defend | None | 6.5 |
| 6.5 talk | Dock | Bellwether Mine | Rowan Quill, Orla Pike | Rook proves he comes from Senet | Listen | Quill agrees to come | 6.6 |
| 6.6 escort | Launch | Route home | Quill's transport, Orla's wing, gunboat | Transport disabled | Protect it to the hole | None | 6.7 |
| 6.7 travel | Hole | Greyhaven lane | Convoy | Talk only | Fly | None | 6.8 |
| 6.8 talk | Dock | Tobin's shop | Quill, Senet, Kade, Tobin | Reunion; Directorate examiners at the door | Listen | 7,000 cr | Straight into chapter 7 (Krell), no gap |

Built from code. Who stands in the optional side scenes, and the radio order in 4.6 and 5.9, were not confirmed.

## The sequence · The Hollow Choir, chapters 7 to 13

A talk scene is a room with **Continue**. Line counts come from the room order functions.

#### Carried in from chapter 6
Quill, Senet, Kade and Rook are at Tobin's shop on Greyhaven. There is no earnings gate before chapter 7, and the farewell room opens directly from chapter 6's last room (bellwether.js:255).

#### Chapter 7, Krell's Refuge (4,000 cr)

|step|trigger|place|present|said|player does|changes|next|
|-|-|-|-|-|-|-|-|
|7.1 talk|Chapter 6 ends, or return to the shop|Greyhaven, Tobin's shop|Kade, Quill, Senet, Tobin|Men outside are calling a patrol. Krell offered a bed|"Fly with Kade" or finish business first. Choose: Tobin locks up / calls the tug crew|`tobinPromise`; the mission starts at the offer|7.2|
|7.2 greyRun|Launch|Greyhaven, Cobalt Crossing, Drift-31 gate|Quill in Long Measure, Senet in Dapple Mare, Kade|Directorate examiners demand the stone and name Rook|Fight two examiners, ride two lanes, fight 4 interceptors (survivors cloak after 2 losses), break the cruiser Registry's gate blockade. Tobin's tugs join|Tobin is seen safe. Optional repair berth|Gate to Drift-31|
|7.3 iceRun|Arrival|Drift-31|Same|The battleship holds the Drift-29 gate. A dead lane leads round it|Lead the convoy along the unfinished lane, fight 2 gunboats, rally at the ice|none lasting|Hole to Drift-29|
|7.4 relayRun|Arrival|Drift-29|Same|Approach talk|Escort to the station|none|Dock|
|7.5 talk|Dock|Juniper Hollow Station bar|Bartender Ingrid, Quill, Kade, Senet|A signal must go to Krell in a form he will trust|Choose photograph or handwritten reading|`krellWire`; free batteries|7.6|
|7.6 fleetRun|Launch|Drift-29 methane field|Shear flight joins|"There you are." A Directorate fleet blocks the hole|Main battle of the chapter, battleship and cruisers with Shear flight|none|Hole to Drift-23|
|7.7 refugeRun|Arrival|Drift-23|Shear One, Kade, both transports|"Our transponders are still broadcasting the warrant"|Fly the approach, no fight|none|Dock|
|7.8 talk, 6 lines|Dock|Verdant Gate Station|Krell, Shear One|Krell greets Quill|Listen|Refuge|7.9 at once|
|7.9 talk, 11 lines|After 7.8|Chart room|Krell, Senet, Quill, Kade|Krell is Vigil. The missing instruction is the Meridian Folio. Hasumi sits on the museum board|Choose a question: missing names / rescue pilots|`krellQuestion`, shelter|7.10|
|7.10 coastRun|Launch|Drift-23|Shear One, Kade|Krell has reached Hasumi|Follow the guide, then clear eight Directorate interceptors off the hole with Kade and Shear One|none|Hole to Azure Coast|
|7.11 coastLane|Arrival|Azure Coast|Kade|Memories of her father|Two lanes, no fight|none|Dock|
|7.12 talk, 5 lines|Dock|Ferry bar|Hasumi, Kade|Takase's seal took the museum case. "Give me time to reach my contact"|Listen|Directorate standing set to -80 (azure-coast.js:215), rank 13, paid|Gate|
|Interlude|Net worth +36,000 cr since payment (progression.js:55)|Anywhere|none|Optional visits to Tobin, Ingrid, Verdant Gate|Earn|Rank 14|Kade radios the invitation|

#### Chapter 8, The Glass Heron (13,200 cr)

|step|trigger|place|present|said|player does|changes|next|
|-|-|-|-|-|-|-|-|
|8.1 talk, 13 lines|Dock after Kade's call|Slate Landing, noodle counter|Kade, Onda|Onda's yard people can hand over the governor's transport|Turn over the night pass. Choose: warning lamp / roll call. Sign or defer|`yardPromise`|8.2|
|8.2 yardOutbound|Launch|Hoshin|Onda, Kade, 3 Serpents|Meet the night shift|Fly to the old freight hole|none|Hole|
|8.3 yardRaid|Arrival|Heartwater, Quiet Landing Shipyard|Onda, Kade, Sumi by radio|Governor's ship, two batteries, eight escorts|Break both guns inside the 130 s clock, clear the escort, tractor two escape pods, cover the boarding|Masu and Iri saved or lost|8.4|
|8.4 yardConvoy|Ship freed|Heartwater|Same, Glass Heron|Search the ship. Case found sealed|Escort, fight 4 pursuers|none|Western hole|
|8.5 yardHome|Arrival|Westward Isles|Miki Ito, Onda, Kade, Sumi|Picket recognises Onda|Escort in, no fight|none|Dock|
|8.6 talk, 13 lines|Dock|Brass Spire, cargo hold|Kade, Onda, Sumi|Case is empty. A slip gives weight, hour, berth|Choose: lend the original / copy the berth code|`yardSlip`, rank 15, paid|Gate|
|Interlude|Net worth +30,000 cr|Anywhere|none|Optional visits at the coat pegs|Earn|Rank 16|Onda radios|

#### Chapter 9, The Governor's Arch (10,000 cr commission)

|step|trigger|place|present|said|player does|changes|next|
|-|-|-|-|-|-|-|-|
|9.1 talk, 10 lines|Dock after Onda's call|Brass Spire|Onda|Takase has the Folio at his retreat. Onda has not told Kade|Sign or defer. Optional chart copy|none|9.2|
|9.2 archDeparture|Launch|Westward Isles|Onda, Kade by radio|Kade finds out and asks them both to call after|Fly to the uncharted hole|none|Hole|
|9.3 archAttack|Arrival|Silent Arch|Onda, Kaoru, Yae (radio), Aki, Haruto|Plan at Silver Spire|Fight 7 heavy fighters near Onda, destroy 4 shield feeds by bore or rim, land|Lost pilots recorded|Dock|
|9.4 talk, 26 lines|Dock|Cedar Spire, the gallery|Onda, Takase, Hasumi|Gas, capture. Takase is a Choir host. Onda holds the pressure door|Photograph or remember the valve tag, take the Folio|Folio with Rook. Onda and Takase die|Launches itself|
|9.5 archEscape|Auto|Silent Arch|Hasumi, 3 pilots|Kade calls for help near the western hole|Reach Kade, destroy 2 gunboats and escorts|none|Hole|
|9.6 archReturn|Arrival|Westward Isles|Hasumi, Kade|Hasumi explains the Choir, the Vigil and the Isar|Fly 15 km while listening|Unheard lines carry to 9.7|Dock|
|9.7 talk, 12 lines and any unheard radio|Dock|Brass Spire, Onda's table|Kade, Sumi, Hasumi|What Onda did. Hasumi has a new request|Choose what to tell the shift. Give the Folio to Kade|`ondaAccount`, Folio with Kade, rank 17, paid|Chapter 10 is open at once|

#### Chapter 10, The Shipyard at Forge Vale (10,000 cr commission)

|step|trigger|place|present|said|player does|changes|next|
|-|-|-|-|-|-|-|-|
|10.1 talk, 12 lines|Return to the bar|Brass Spire|Hasumi, Kade|Collect von Kessel from an address on Eisenmark|Sign, or defer (two short extra scenes)|Directorate standing set to 0, "Hasumi’s border papers" (simulation.js:674)|10.2|
|10.2 kesselDepart|Launch|Westward Isles|Hasumi, Aki or Kaoru, strike ships, Kade by radio|The gates are taken. Use an uncharted hole|Join the wing, cross on the signal. Missing the window fails|none|Hole|
|10.3 kesselVeil|Arrival|Veil-13|Same|Two battleships, eight fighters|Draw off the screen, run through the wrecks, cross alone|none|Hole|
|10.4 kesselCapital|Arrival|Eisenmark|Hasumi by radio|Von Kessel has had to move|Inbound lane, land|none|Dock|
|10.5 talk, 11 lines|Dock|Eisenmark, scale shop|Greta and Emil Vahl|Emil reads Rook's memory|Choose: let him / stop him|`kesselReading`|10.6|
|10.6 kesselPapers|Launch|Eisenmark|Marta|Inspection at the lane|Hold formation while Marta bluffs|none|Gate|
|10.7 kesselWater|Arrival|Forge Vale|Marta|Occupied places she passes. The way home has closed|Two lanes, no fight|none|Dock|
|10.8 talk, 6 lines|Dock|Juniper Rest, pump terrace|Von Kessel|Apology for the reading|Listen|none|10.9|
|10.9 kesselRelief|Launch|Forge Vale, Amber Rest|Von Kessel, Anja, 5 print-shop pilots|Base under attack|Fight 10 fighters in two waves|none|Dock|
|10.10 talk, 12 lines|Dock|Amber Rest, print room|Anja, von Kessel, five press pilots|Prototype warships must go before they fly|Take a copy of the drawings|none|10.11|
|10.11 kesselYard|Launch|Forge Vale yard|Same|The five die one by one|Follow the lamps through mines, attack six berths, escape while Anja rams|Prototypes destroyed, Anja lost|Hole|
|10.12 kesselFerry|Arrival|Tidehaven|Von Kessel, Hasumi|A battleship waits. Night Ferry uncloaks|Survive, land|none|Dock|
|10.13 talk, 17 to 18 lines|Dock|Night Ferry deck|Kade, Hasumi, von Kessel, Ward, Orrel|Orrel's history, the Isar order, why the Choir want war|Listen|Paid|Chapter 11's room opens by itself (simulation.js:876)|

#### Chapter 11, Into Frostline (no stated reward)

|step|trigger|place|present|said|player does|changes|next|
|-|-|-|-|-|-|-|-|
|11.1 talk, 12 lines|Opens after 10.13|Night Ferry|Ward, Orrel, Kade, Hasumi|President Ivers is alive in a prison infirmary|Accept or refit. Hasumi leaves|Concord -90, Vigil +60 on the current route|11.2|
|11.2 rescueDeparture|Launch|Cinder Reach on the current route|Kade, Ward|Strider lives|Fly to the hole|none|Hole|
|11.3 rescueAmbush|Arrival|Meridian, the Badlands|Same|A flight sits on the exit|Fight, land|none|Dock|
|11.4 talk, 8 lines|Dock|Lantern Reach Station|Strider, Kade|How he survived|Choose: missing crew / laundry ticket|`plateQuestion`|11.5|
|11.5 rescueShortcut|Launch|Meridian|Kade, Ward, Strider|The listening dish must go|Take the short passage|none|11.6|
|11.6 rescueFence|Passage|Meridian|Strider's cruisers join|Dish, then the restricted gate|Destroy the dish and platforms, 6 fighters, follow marks through mines, cover Kade at the gate codes|none|Gate|
|11.7 rescuePrison|Arrival|Frostline|Same|Nobody answers|Escort, no fight|none|Dock|
|11.8 talk, 27 lines|Dock|Thornwall Station, ward|Ivers, Vey, Kade, Ward|Vey is a host. Ivers is freed|Close the shutter|Ivers and the recorder aboard Kade's ship|11.9|
|11.9 rescueEscape|Launch|Frostline|Strider, Mira Rusk, 3 boats|Blockade at the gate|Protect the president, signal Linnet, pull Little May free. Strider rams|Strider and Mira die. Boats saved vary|Gate|
|11.10 rescueHome|Arrival|Meridian|Kade, Ward, Ivers|Three cruisers. Night Ferry appears|Run to the carrier|none|Dock|
|11.11 talk, 18 lines|Dock|Night Ferry|Ivers, Orrel, Kade, Ward|Ivers and Orrel meet. Course set for Juniper Beacon|Listen|Ward records to the scientists|Chapter 12 is open at once|

#### Chapter 12, The Choir Power Cell (10,000 cr)

|step|trigger|place|present|said|player does|changes|next|
|-|-|-|-|-|-|-|-|
|12.1 talk, 23 to 24 lines|Join Ward in the mess|Night Ferry, still in Meridian|Ivers, Kade, Ward, Orrel. Senet by recording|The Folio needs a live Choir cell|Turn over the work order, sometimes choose who gets a coffee, sign or see the dealer|`wardOrder`; carrier moves into the cloud|12.2|
|12.2 cellRaid|Launch|Hollow Dusk|Kade, Ward|The hole closes in ten minutes|Destroy 3 feeds, fly inside, tractor the cell, race the clock out|Cell with Rook|Hole|
|12.3 cellHome|Arrival|Choir Verge|Kade, Ward, von Kessel|Jammed and surrounded. Von Kessel arrives|Fight gunboats and fighters, fly to the colony|none|Dock|
|12.4 talk, 5 to 7 lines|Dock|Juniper Beacon runway|Von Kessel, Kade, Ward, Senet|Who built the colony|Give Kade the page (may trace it)|`juniperLeaf`, cell to Senet|12.5|
|12.5 talk, 17 lines|After 12.4|Laboratory|Quill, Senet, Ivers, Orrel, Kade|The Folio is a map and key. Waking the network should cut the Choir's power|Choose print or tape, sound the glyphs|`lairReading`, rank 20, paid|Chapter 13 is open at once|

#### Chapter 13, The Hypergate (20,000 cr)

|step|trigger|place|present|said|player does|changes|next|
|-|-|-|-|-|-|-|-|
|13.1 talk, 17 lines|Chapter open|Juniper Beacon|Quill, Senet, Ivers, Orrel, Kade, Ward|The far door is found. Orrel offers a hull and the job|Align the marks, visit the market counter, sign or see the dealer|Clearance; standings set|Attack begins|
|13.2 juniperDefense|Launch|Choir Verge|Kade, Ward, Amber and Kiln|Defend the runway|Fight interceptors and a launch vessel until recalled|none|Dock|
|13.3 talk, 9 lines|Dock|Evacuation apron|Senet, Quill, Orrel, Kade|Fit the Folio and cell|Match the cradle and lock it|Cell and Folio on Rook's ship|13.4|
|13.4 juniperLift|Launch|Choir Verge|Lighter, Kade, Slate flight|Leaving home|Escort the lighter to Night Ferry|none|Dock|
|13.5 talk, 9 lines, 14 with the school call|Dock|Night Ferry deck|Orrel, Ward, Kade, von Kessel|Four flights and why von Kessel comes|School call choice if earned|`schoolCall`|13.6|
|13.6 choirIngress|Launch|Choir Verge|Four officers, four pairs|Decoy, then the gate|Follow Orrel, kill the battleship, lead through|Losses recorded|Gate|
|13.7 sphereBarrier|Arrival|Choir Heart, outside|Same|There is a wall round a star|Destroy 4 generators, enter|Losses recorded|Airlock|
|13.8 sphereCity|Arrival|Choir Heart, inside|Same|Streets inside a shell|Cross the city perimeter, break 2 of 5 crystals|none|Film|
|13.8b film, 86.5 s|Kade finishes "You opened it"|Choir city|Ward, Kade, Orrel, von Kessel|The cell pulls Rook in. The Choir tumble through. "Hearth"|Watch or skip (Enter, Esc)|Folio and cell gone|13.9 opens by itself|
|13.9 talk, 17 lines|After the film|Hearth, arrivals bar, two weeks on|Olin Marr, Kade, Ward, Orrel, Petra Ilan|Ceasefire, pardon, medals, Orrel's offer|Keep Orrel's number or leave it|Pardon, most standings reset, `orderContact`, paid|Concourse|

#### Handover to free flight
The concourse says "Your ship is yours again. Pick up paid work at Dispatch, check personal mail at the bar or launch on your own." (interface.js:352). The hearth log entry sums up Hasumi, Tobin, von Kessel and the losses (juniper-evacuation.js:172 to 188). At chapter 13 the code opens surveys and patrol boards, the Second Copy thread (second-copy.js:13) and the ward transfer and laundry thread, which needs the tape choice in 12.5 (folio-evidence.js:356, frostline-laundry.js:59). `meridian-return.js` is not the epilogue. It is the chapter 3 radio home.

## The sequence · The Second Register

A separate campaign with its own pilot. Every chapter runs opening call, orders, closing call. After chapter 1 the next one is accepted at Dispatch or by radio. There are no earning gates and no choices that change the story.

| Step | Trigger | Place | Present or on the radio | Said | Player does | Changes | Next |
|-|-|-|-|-|-|-|-|
| 1 opening | New pilot, slot starts by itself | Hearth, Meridian | Kade, Rook | Vale is listed dead but called this morning | Listen | Order 1 | 1.1 |
| 1.1–1.3 | Launch | Hearth | Kade, Vale | The beacon lost a minute; someone came for the recording | Scan the beacon, 1 interceptor, dock | 4,500 cr | Closing call |
| 1 closing | Dock | Hearth | Vale, Kade | 28 engines went quiet, not one | Listen | Vale found | 2 |
| 2 | Dispatch or radio | Red Mesa | Vale, Ada | Second Shift carries the witnesses | Escort, 2 cutters, dock | 5,500 cr. The salvage rights were sold in advance | 3 |
| 3 | Dispatch or radio | Sunward | Ada, Vale, Kade | The claims buoy still holds its stamp | Scan, 2 cells, dock. No fight | 6,500 cr. 28 ships sold as one lot, six hours early | 4 |
| 4 | Dispatch or radio | Crownwell | Yarrow, Kade, Vale | Yarrow sells the claim again | Scan the relay, 3 cutters, receipt | 7,800 cr. The niece's launch is lot seven. Vale lied on its route | 5 |
| 5 | Dispatch or radio | Greyhaven | Vale, Ada | Families travelled as spare pumps | Escort, scan, dock | 8,800 cr. A second register exists. Ask Ena | 6 |
| 6 | Dispatch or radio | Scholar's Reach | Ena, Vale | The launch has a loose plate that rings a B | 3 capsules, scan, 3 attackers | 10,200 cr. The convoy crossed to Jade space | 7 |
| 7 | Dispatch, or Ena still on the line | Hoshin | Ena, Kade, Vale | Ena's brother flies the tender | 3 interceptors, escort, dock | 11,500 cr. Quarantined at Azure Coast, no doctors sent | 8 |
| 8 | Dispatch or radio | Azure Coast | Vale, Ada, Ena | The niece is Nell. Her sevens have two bars | Scan, 3 cases, dock. No fight | 12,800 cr. Nell signed them out in time | 9 |
| 9 | Dispatch or radio | Eisenmark | Yarrow, Kade, Ada, Ena | Identical forged orders | Escort, 4 fighters, seal | 14,400 cr. Yarrow guaranteed the freight | 10 |
| 10 | Dispatch or radio | Forge Vale | Ada, Kade, Vale, Ena | Send it to everyone | Scan, 4 fighters, dock | 16,200 cr. Nell answers. The water plant is down | 11 |
| 11 | Dispatch or radio | Hollow Dawn | Vale, Ena | The settlers answered in four minutes | 3 modules, escort, 4 fighters | 18,500 cr. "Bring cups" | 12 |
| 12 | Dispatch or radio | Hollow Crown | Yarrow, Vale, Ada, Kade | Yarrow's husband is on one of the ships | Scan, 5 fighters, escort | 21,500 cr. All 28 through | 13 |
| 13 | Dispatch or radio | Frostline | Kade, Vale, Ena, Ada | Freight or passengers? | 5 fighters, escort, scan, dock | 30,000 cr. 28 hulls, 619 people and "Baby" | Free flight, optional visit to Vale's table at Hearth |

## Coverage

| Check | Result |
|-|-|
| Both campaigns run through the real handlers (`tests/game-campaign-walkthrough.test.mjs`) | Both complete every order |
| The same run with a save and Continue at each new step or cutscene: 124 points in The Hollow Choir, 66 in The Second Register | Both complete. Chapter, step, credits and location match every time. One cutscene was dropped, a chapter 1 film that this test starts directly and the current opening does not use |
| 121 saves from earlier recorded play, each loaded, saved, reloaded and flown for 120 ticks | No errors and nothing lost |
| Live play in Chrome by the campaign driver, new pilot, after the fixes | Opening film to the end of chapter 1 and the custody handoff, 43 minutes, two retries in 1.11. Stopped by hand in the prologue to chapter 2 |
| Quotes | Every quoted line was compared with its source line |

**Not covered.** Chapters 2 to 13 and all of The Second Register were not played live in this pass. Nobody listened to the voices, so nothing here judges delivery. The runtime walkthrough completes orders through code and does not judge whether a fight is fair or a prompt is clear. Optional bar visits, side contracts and free flight were read only where the main line uses them. The reload checks stop at the start of each step, not at each line inside every room.
