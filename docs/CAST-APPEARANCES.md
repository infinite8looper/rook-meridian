# Who needs a model?

December 20 · [Review desk](http://127.0.0.1:9219/) · [Study index and restart](NEUTRAL-CAST.md) · [Fitting process](CAST-FITTING-GUIDE.md)

## Current scope

The original seven room scripts called for **32 appearances by 20 people**. The table counts roles in the [casting list](../scripts/play/cast-scenes.mjs), including silent roles. It does not count every background face in a painting. Keep a separate neutral review for each identity.

[Review 24 current game frames](http://127.0.0.1:9222/rooms/) · [Play the sixth entry](http://127.0.0.1:9222/lantern/live/#ledger)

Regenerate the private gallery with `node scripts/play/room-review.mjs "$root" --canvas` where `root` is the private motion review directory. Omit `--canvas` for WebGL. Each run builds a fresh game, captures the rooms through their controls, then writes the shot index. Cite the shot title and the 12-character image code with a note so it applies only to those pixels.

### What players see

| Room | Original roles | Gameplay presentation |
| --- | --- | --- |
| Hearth arrivals | Rook, Ilyan, Kez, father, daughter, Lonner, porter, orderly | Timed artwork of Hearth, the trolley, admissions and the bar. The original apron crowd, medical team, reader hand and blanket model are out of the shot. |
| Arrivals bar | Kade, Olin, Rook, Kez, father, daughter | Illustrated entrance, counter and booth. The view of admissions through the window is live 3D without people. |
| Motor pool | Rook, fitter, clerk, Kade | Rook 17, Kade 19, fitter 08 and clerk 08. The clerk and Kade alternate. No patients or staff from the adjoining apron. The handover uses artwork if a model fails, with the loaner, gun and tag inspections still available. |
| Tobin’s shop and return | Tobin, Rook, Senet, Kade | Workshop, service door and visitors shown in illustrations. Inspect the tin, panels and paper in 3D. No automatic cart crossing, walking or pen motion in the inspection shot. |
| Lantern | Mair, lookout, Rook, Kade | Group painting, 3D runner dial and lookout 08 at the desk. Without the model the tally and lamps remain available without a pen or hands. |
| Beckford | Van Esch, Rook, Kade | Laboratory painting. Live optical bench, lamp and stone during inspection. |
| Slate | Medic, escort, port watch | Deck painting with a 3D return-pressure gauge insert during the check. |

The game renderer routes these scenes through `presentingStory` in both WebGL and software mode. The two old figure builders also refuse to draw in a presented scene. Older geometry remains in offline tools to reproduce historical comparisons. Keep those comparisons labeled. Replacing an illustration requires a fitted cast, the scene's objects, camera and lighting matched to the guide, and review of the *rendered motion* including the transition into the next shot. A completed neutral study alone does not establish that movement works.

Run `node --test tests/{hearth-story-cast,story-workshops,lantern-lookout,slate-receiving-deck}.test.mjs` to exercise the game paths. Existing offline pose tests still measure their historical subjects. The new tests check the submitted casts and objects, including cold loads and rapid dialogue advances.

- In Arrivals, the doctor is Sima Ilyan. Silas Lonner is the patient. Check the blanket, splint and stretcher contact before his later recovery poses. Kez Marr and Olin Marr, the bartender, are different people.
- The motor pool alternates between the clerk and Kade. Test both visits. At Tobin’s, check the earlier pair and the later group with Senet and Kade.
- The Lantern lookout is the lost tow pilot’s daughter. She stayed with Mair Bell that winter. Keep her distinct from the arrivals child. The Beckford warrant screen depicts the two leads.
- Slate needs the medic and two individually fitted escorts. The old game can select the same portrait panel for both helmeted staff. Ashby speaks from a sealed pod. Verify visibility before assigning him a body.

Sources include [Arrivals](../src/hearth-arrival.js), [bar](../src/hearth-bar-room.js), [motor pool](../src/hearth-motor-pool.js), [workshop](../src/tobin-workshop.js), [Lantern](../src/lantern-workshop.js), [lookout dialogue](../src/wayfarer.js#L42-L51), [lab](../src/beckford-lab.js) and [custody](../src/ashby-custody.js). The [gallery manifest](../scripts/play/cast-gallery.mjs) gives the room assignments.

## Next scene conversions

Start with Ellis Ward, the stairs witness and the Concord officer. Captain Strider has several framing references. Verify screen time and costume for each person, including silent actions. Obtain an individual multi-angle reference set and use the same neutral review gates as Rook and Kade before animating. For each shot also mark hands, background figures and moving objects that need to move together. Keep the whole shot still until moving it preserves the painting’s quality.

The table indexes current artwork and dialogue, including uncertain identities. JS paths are under `src/` and image names refer to `assets/art/*.webp`. These are candidates for new work. The list alone does not establish a new character count.

| Section | Subjects to add if animated | Existing image and code evidence |
|---|---|---|
| Hearth, customs | **Ellis Ward**, beside Rook and Kade. | hearth-customs-key, ashby-briefing.js:4–11,235–240. Ward also has a tile and returns for night-ferry-mess, hearth-afterwatch. |
| Hearth, service stairs | **Equipment clerk witness**, older gray-haired woman handing a paper to Rook. | hearth-witness, ashby-briefing.js:24–28,228–238. The earlier Equipment clerk waiting at the motor pool is a man in docs/CLERK-FITTING.md:3 and hearth-recruitment.js:27–29. Treat the witness as visually distinct until resolved. |
| Hearth, service stairs and warning | No new identity for **Silas Lonner**. Add awake posture, gray coat, recovery gait, hand and prop work. | hearth-service-stairs and hearth-apron-warning, ashby-briefing.js:13–22,235, lonner-warning.js:5–9,101–103,122–124. The warning also appears on the canteen screen. Compare the stretcher dialogue in hearth-arrival.js:9–11 and recovery prompt in hearth-recruitment.js:115. |
| Hearth, landing apron | **Concord patrol officer**, speaker Shear One. Uniform, raised hand and standoff blocking. | hearth-officer-entrance, hearth-pad-standoff, hearth-departure.js:41–47,196–214,255–283. Other shots in the sequence use Kade, Rook and Kez, including a stone and hands insert. |
| Copper Reach and Badlands | **Captain Strider**. | strider-introduction, strider-captain, strider-canteen, strider-exit, badlands-roster. See sunward-return.js:661–689 and presidential-rescue.js:32–46,204–206. The four portrait aspect variants are alternate framings. strider-kade, strider-rook and strider-chart add the two existing leads, plus a distant canteen crowd. |
| Scholar’s Reach | **Voss**, older university freight pilot, opposite Kade and Rook. | university-table changes to voss-docket at his arrival. See quill-expedition.js:16–25,220–224,251–254. He is distinct from station bartender Milo Voss in waystation-residents.js:4–6. |
| Golden Anchor | **Nell Ives**, left of Senet at the twin panel trolley, plus loading crew. | golden-anchor-loading-cut. Explicit camera target for Nell at x 33%, Senet at 61%, golden-anchor.js:74–91 and quill-expedition.js:72–79. Sam on the hoist is mentioned but no secure face assignment. senet-field, golden-anchor-lintel, wick-darkroom, wick-observation-gallery and tobin-visitors use the leads already in the gallery. See quill-expedition.js:220–225 and wick-gallery.js:85–90,117. |
| Battleship Wager | **Local bartender**, **Denny Hollis**, background miners, spectators and table hands. | wager-bar, wager-deck, wager-payout, wager-race.js:6–19,23–30,299–305, hollis-chart.js:52–70. The moving race camera tracks ships, wager-race.js:669–675. No assignment to a particular face for the betting voices Equipment clerk and Freeport survivor. |
| Bellwether and Greyhaven | **Orla Pike**, **Rowan Quill**, at least two other mine workers in the foreground. In Greyhaven add **two Directorate visitors**, one examiner speaking. | bellwether-mine uses explicit camera targets at 30% for Pike and 79% for Quill, bellwether.js:189–201. quill-reunion, tobin-inquiry, bellwether.js:70–84,193–194. There is no evidence that links those investigators to the two men described offscreen by the Hearth witness. scripts/play/bell-apron.mjs:58–63 explicitly distinguishes the painting from the 3D lock and hoist. |
| Juniper Hollow | **Anja, relay operator** with Quill and Senet. | juniper-radio, krell-refuge.js:108–115,226–235. Addressed by first name, speaker label Bartender. No conclusive evidence she is the Amber Rest rebel Anja Reiss. |
| Verdant Gate | **Colonel Krell**, **Shear One, the sergeant?**, ground crew and case handlers together with Quill. | krell-hangar and krell-chart-room, krell-refuge.js:170–184,229–234. Image shows several people and dialogue mentions hoods. Confirm exact guard face and headgear before fitting. Do not merge the sergeant with Hearth’s Concord officer based on the call sign. |
| Azure Coast and Brass Spire | **Lord Hasumi**. | hasumi-ferry, spire-cup, spire-border-papers, spire-copy. See krell-refuge.js:205–208,235, directorate-extraction.js:10–30,180–182 and interface.js:13. |
| Slate Landing and Brass Spire | **Lieutenant Onda**, **Sumi Hara**. | slate-noodle-counter, slate-night-pass and slate-night-watch show Rook, Kade and Onda from left to right. Sumi is named but absent from the counter. In brass-spire-key, brass-spire-velvet, brass-spire-hold and brass-spire-tally, Rook, Kade and Onda inspect the case. Sumi speaks from outside the shot. At brass-spire-pegs Sumi talks to Rook beside the coat board. In arch-supper-chart and arch-bar-chart Rook is on the left with Onda on the right. The bar is for the deferred return. Also arch-empty-chair with the woman attending to the chair. See shipyard-raid.js:8–12,117–136,150–153,167–184, arch-sortie.js:137–145,152–154. |
| Cedar Spire | **Governor Takase**. Continue Onda and Rook. Hasumi enters on the upper gallery at his order. | [Gallery paintings](reference/cedar-gallery/guide.json) and `cedarGallery` in arch-sortie.js. Check Rook supporting Onda, Takase’s grip and the collar reveal. These are illustrated performances awaiting full character animation. |
| Eisenmark | **Greta and Emil Vahl**, including Emil’s silent role. | [Market shot guide](reference/market-scales/guide.json). Emil faces Rook, takes his right hand and writes his reply. Check the dressing on the left wrist and the covered brass when Rook withdraws. Emil’s part is silent on every visit. |
| Juniper Rest and Amber Rest | **Otto von Kessel**, **Anja Reiss**, printing crew and a younger assistant. | juniper-coat, juniper-wire, juniper-wet, amber-print-room, directorate-extraction.js:49–61,113–123,183–184. The pump keeper is Otto. The young figure does not have a reliable name assignment. |
| Night Ferry and Frostline infirmary | **Orrel**, **President Ivers**, **Chancellor Vey**. The lieutenant mentioned in the ward dialogue lacks an independently identifiable painted face. | night-ferry-deck, night-ferry-introduction, night-ferry-letter, night-ferry-mess, prison-ward, prison-rescue, prison-shutter. See interface.js:6–12, presidential-rescue.js:93–114,204–208,493–500, directorate-extraction.js:166–171,185. Night Ferry deck includes a crew member handling kit. Distinguish the ship’s crew from Ward and Kade in the mess. |
| Juniper Beacon | Returning **Quill**, **Ivers**, **Orrel**, Rook, Kade and Senet. Runway workers, equipment crew and apron figures. | folio-bench, folio-network, juniper-requisition, juniper-runway, juniper-evacuation. See choir-lair.js:92–99,115–117,332, juniper-evacuation.js:3–21,110–113,355–371. Rook and the yellow-shirted woman are on the runway. Resolve her identity against the dialogue before assigning her, as Kade is heard and Senet appears in similar yellow nearby. |
| Hearth homecoming | **Petra Ilan** and returning Ward, Ivers, Orrel. Additional city commuters, apron workers and bar silhouettes. | scene-manhattan, hearth-commendation, hearth-afterwatch, hearth-border-envoy, hearth-last-booth. See sphere-assault.js:72–91, juniper-evacuation.js:110,340–347 and interface.js:16–18,28–30. Orrel explicitly changes his coat. Olin is heard but does not occupy one of the three foreground seats in hearth-afterwatch. |

## Recheck the inventory

Run `node scripts/play/cast-appearances.mjs` with Node 22 from the checkout. Add `--residents` to include every roster row with its system, port and local key. This enumerates the gallery, invokes the actual cutscene function on individual campaign cues and checks the display names and resident registries in a disposable game VM. It does not reveal which conditional paths a live playthrough will take. The visual pass indexed 358 WebPs at thumbnail size and checked selected images enlarged. Recheck distant faces at full size when breaking down a shot.

- The Second Register gave 66 portrait tiles in 81 scripted cues. Kade, Kojo Vale, Ada Linn and Ena Senda have tiles. The short Rook label and Marta Yarrow have none. The first four Hollow Choir chapters gave 24 in 30 cues. Specialized rooms can replace these screens.
- In the sampled pilot, 22 resident rooms listed 181 entries, 179 names and 175 distinct local IDs. These are mostly text, initials and voice. Use system, port and local key first, then explicitly connect recurring characters. For example, Kit Avra and Kit Linn share a key. A person with the same job or family name may also have a different identity.
- The display registry previously renamed Mair Bell, Els Venn and Rika Mohn through single-word aliases. [Name checks](../tests/character-names.test.mjs) protect their authored names, the earlier aliases and pilot log conversion. Keep audio keys and study hashes separate.
