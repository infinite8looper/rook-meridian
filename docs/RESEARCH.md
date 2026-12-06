# Freelancer reference and implementation notes

## Primary reference

[Digital Anvil / Microsoft pilot manual](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf), especially the HUD illustration and sections on free flight, maneuvers, travel, and combat.

Applied principles:

- Cursor aiming and left-drag steering; Space toggles continuous mouse flight.
- Distinct Go To, Dock, Formation, and Free Flight commands.
- Cruise disables weapon fire; afterburner consumes a regenerating reserve.
- Trade lanes connect local destinations; gates and holes change systems.
- Manual lane exit, inertial engine kill, lead aiming, and salvage collection.
- The keyboard diagram lists separate selection and firing controls for hardpoints 1–10. The Weapons Control section describes clicking an entry to include it in the active bank. Rook keeps its gun and turret toggle keys and offers independent hardpoint firing on the numpad or with the backquote modifier.

The printed manual’s pages 28–29 describe a double-click from the contact list to a target schematic. The same spread shows five display filters, the cargo scanner, formation members, hail, closest enemy and the single-target tractor. Rook now exposes those functions on a live flight terminal. Its expanded schematic adds three projections and selectable numbered hardpoints generated from the exterior geometry. The original component durability values still need comparison. [Pilot manual, Target Status Menu](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf)

On printed page 31, Trent describes a wrench appearing in the base maneuver menu when a damaged ship returns. It opens the equipment dealer. Rook’s docked Repairs control opens the service bay for damaged hull plating or guns. Individual prices and fitting durability still need comparison with original game data. [Pilot manual, Defensive Strategies](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf)

The original's planet interiors deliberately use separate scenes. Rook Meridian retains its port artwork, but masks the change with a full fade after a continuous 3D approach. Exterior ships and stations no longer switch from image portraits to unrelated meshes at a distance threshold. The same player mesh is used in flight, approach, launch, and dealer inspection.

## Reading freight at a border

In the recorded campaign flight, King orders the pilot into position beside the lane after crossing into Colorado. Ships arrive, the player opens the contact list and reads manifests, and one ship runs. Its pilot disputes the identification after surrender. Juni then reports that the real convoy has broken through elsewhere. [Watch the inspection and pursuit, 46:44–49:52](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=2804s)

A Chrome flight on Rook's earlier *Relay interdiction* found a scan beacon 410 m from the jump exit, followed by three unnamed threats roughly 230–350 m away. The three board variants shared that sequence. The rebuilt board borrows the campaign encounter's passing traffic and uncertain identification. Its duplicate permits, sealed H-Fuel exhibit, distress-channel serials and two-ended invoice recording are original Rook commissions. The original campaign inspection has its own [chapter ledger](CAMPAIGN-REBUILD.md).

## The defended installation

The radio and flight footage at 33:50 identify two gun platforms and an armored depot. The pilot engages a platform and a fighter call interrupts the attack. The second platform falls before the bomber crew announces its run. An exterior camera follows the destruction, then the flight HUD returns and the pilot deals with remaining ships. In Rook’s siege job the pilot clears the gun positions and designates the armored spine, a separate ship delivers a physical torpedo, and the pilot can skip the exterior camera. The inhabited pump and signal archive are new board assignments with different consequences for destroying their infrastructure. [Freelancer playthrough, 33:50–35:54](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=2030s)

## Cargo identification and the Willard approach

At 1:33:54 the pilot flies beside the transports as the crews identify the cargo over the radio. Over the next minute the ice research base comes into view. The flight HUD and destination marker guide the approach before the camera moves outside for docking. Rook’s board couriers use those separate beats for identifying the shipment in space, flying to its destination and landing to do business. The unpaid shift, sailing roster and sealed deposition are original assignments. [Freelancer playthrough, 1:33:54](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=5634s)

## Escort duty after lane disruption

We sampled the original opening convoy flight every twelve seconds from 18:44 through 20:08. The freighters first appear near the ring with the pilot in formation. At disruption, the HUD changes from lane flight to a combat objective. The pilot turns away from the transports to engage individual ships. The later sequence returns the pilot to the transports and issues a second warning on the way to the dock. [Original convoy footage](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=1124s) · [Opening sortie event ledger](CAMPAIGN-REBUILD.md#opening-sortie-timing-in-the-original-game-recording)

Rook uses that sequence in its commercial escort contracts. The named freight, seal inspections on short port pairs, optional hold by radio, clinic delivery and payment for bringing both mill transports into port are authored for the board. The deadline for rejoining after losing contact and the lane repair time are Rook tuning.

## Cargo recovery during combat

In the Ashcroft engagement the HUD calls for destruction of his ship around 56:52. By 57:04 it directs the pilot to tractor the ejected lifepod while other hostiles remain. The route then continues toward the New York jump gate. We examined frames four seconds apart from 56:44 to 57:16 for the switch from ship to pod. The pilot manual also describes targeted and area tractor use and freeing cargo space. [Ashcroft playthrough at 56:44](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=3404s) · [Pilot manual, Alternative Acquisition](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=8)

Rook’s independent Salvage jobs use that sequence of ship, ejected object and onward flight. The separate crew log, coerced surrender, cooling deadline and signed freight register are original additions. The campaign prisoner transfer has its own event ledger. [Border and prisoner transfer](CAMPAIGN-REBUILD.md#the-second-assignment-from-the-border-to-prisoner-transfer)

## Footage selected for visual comparison

- [Full unmodified-game longplay](https://www.youtube.com/watch?v=lZLymo573F8).
- [First-flight mission, HD graphics](https://www.youtube.com/watch?v=ZRWW06eDjhY).
- [HD Edition campaign](https://www.youtube.com/watch?v=JqtNN2-J1yc).

Examined sequential frames at five-second intervals from the HD first-flight video's 6:30–7:10, 13:20–14:00, and 15:40–16:30 sections. Observations are limited to those samples, not a full playback or a measurement of animation timing:

- 6:30–7:10: hangar dialogue uses deliberate camera cuts between characters and the ship, with consistent scene lighting and ship geometry.
- 13:20–13:45: the ship stays low in the chase view while a lane ring grows continuously ahead; the ring has a bright transparent perimeter and transit streaks radiate through the surrounding scene. It does not become a rectangular image panel.
- Around 13:50–14:00: lane travel gives way to combat with target brackets, small peripheral threat markers, and a largely unobstructed center view.
- 15:40–16:30: inventory/status panels overlay the flight scene; lane entry retains the same ship silhouette and chase framing. The sample does not show a completed station docking or landing.

These samples support the continuous mesh rendering, transparent effects, and unobstructed central HUD work. They do not establish matching turn response, animation smoothness, or docking timing. Full-speed comparison and a completed station docking reference remain pending. The HD footage may differ from the original release; cross-check the unmodified-game longplay before treating its visual details as original behavior. Reference frames are research material only and are not shipped as game assets or README screenshots.

## Identifying a command ship

In the Ashcroft playthrough, frames sampled every eight seconds from 56:11 to 56:51 show a named contact and a separate mission waypoint ahead of the pilot. Other contacts stay on the list. A transmission plays during the approach, and the order to engage appears as the range closes. The later pod handoff belongs to the capture story. These samples establish the approach and identification sequence in that encounter. The cross-border witness, drive checks, extraction tender and dispatch-drum tow are original Rook assignments. Original random-warrant generation, escape speed and payout timing still need separate comparison. [Ashcroft approach at 56:11](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=3371s)

## Returning a live prisoner

The original independent capture job requires the pilot to stop a specific ship, recover its escape pod and return it to the base that posted the warrant. The campaign recording shows a longer authored pursuit. The fugitive attempts cruise, the pilot gives chase, and the pod becomes a separate tractor target after breakup. The return flight includes a gate check and an attempted rescue. The board and campaign references describe different encounters. [Independent mission guide, section 5A](https://gamefaqs.gamespot.com/pc/913966-freelancer/faqs/44281) · [Recorded pursuit and ejection](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=3329s) · [Campaign transfer ledger](CAMPAIGN-REBUILD.md#the-second-assignment-from-the-border-to-prisoner-transfer)

Before the board rebuild, a Rook flight encountered its numbered smuggler 370 m from the jump exit and two escorts at 312 m and 385 m. Both escorts disappeared at pickup. The rebuilt jobs keep the return-to-issuer requirement and preserve surviving ships. The surrender offer, guarded collar transfer and payroll tracker are original board variants. Timings for a human pilot remain to be compared with the reference flight.

## A board job against a cargo carrier

Episode 9 of the no-commentary playthrough shows an independent assignment involving John Kopnicky. By 0:32 the HUD names the target. Around 2:18 the commission instructs the pilot to hold off his associates while it locates him. By 3:22 it gives the pilot a new waypoint while an associate is still in combat range. At 4:55 the target list contains the dropped contraband and an enemy ship. The next order calls for destruction of the cargo. The success display appears around 5:05, and hostile contacts remain in the fight. These are distinct playable beats. The earlier Rook job put two stationary caches 272 m and 337 m ahead on a sampled flight. Its replacement requires a preliminary defense, a second flight, a named carrier, a separate cargo order and in-space settlement. [Recorded freelance assignment](https://www.youtube.com/watch?v=Wmlfah4gFx4&t=32s) · [Second waypoint](https://www.youtube.com/watch?v=Wmlfah4gFx4&t=202s) · [Cargo order and aftermath](https://www.youtube.com/watch?v=Wmlfah4gFx4&t=295s)

## Independent bounty flight

In the HD Edition playthrough, the pilot finishes refitting, opens the bar job board at about 38:39, accepts and launches. At about 39:09 the flight display directs the pilot to a trade lane. The route continues out to the contact sector, where dispatch identifies hostile ships over the radio. The dogfight is underway at 41:43. Around 42:16 dispatch confirms the area is clear and signs off while the pilot is still in space. The payment formula and mission-generation probabilities still require a separate data comparison. [Recorded side mission, starting at the board](https://www.youtube.com/watch?v=mQ4LQzBgbjY&t=2318s)

Rook uses the board, lane travel, contact identification and in-space clearance as the structure for its new bounties. The separate lookout and rendezvous are a mission variant. An original mission-generator modder describes distinct preliminary and main encounters in the vignette parameters. [StarTrader’s account of the random mission generator](https://lancersreactor.com/viewtopic.php_f%3D18_t%3D46673.html)

## Current verification

Automated scenarios exercise all system spawns, nonintersecting bodies, 30/60/144 Hz simulation, docking and launch endpoints, skipped approaches, dockside contract launch, cruise weapons, lane cancellation, eight contract types, expansion inventory, display aliases, and speech playback/fallback/cancellation.

A local Chrome pass confirmed the unified geometric flight view and completed a dock/launch cycle. That pass exposed opaque effect squares and overlapping radio/status panels; fixes followed. A second Chrome pass at 125% browser zoom completed docking and launch, exercised dealer rotation/zoom, and verified a commodity purchase and sale (6,500 → 6,434 → 6,489 credits; cargo 0 → 1 → 0). The backgrounds, meshes, and separated HUD panels rendered correctly in the inspected frames. The current gallery is generated from the browser build on each deployment. This pass found a stale docking caption on departure; launch now clears it and cancels the old voice. A hard-reload repeat verified the caption no longer reappears; saved credits and cargo also survived reload. Automated simulation checks do not establish visual smoothness or subjective voice quality.

## Voice production

[Breeze TTS 2 official inference project](https://github.com/breezeblue-ai/breeze-tts) supports voice design and reference-guided generation. The documented runtime requires Linux, a CUDA GPU, and a checkpoint. Its model/output terms differ from its Apache-licensed source code; check the model terms before using generated takes in a commercial release.

The shipped recordings currently use local macOS system voices as preview takes. They are not Breeze output. The runtime uses a clip manifest and falls back to stable character-specific Web Speech voices, with captions in both cases. No model weights or credentials ship to the browser.

## Published prototype

[GitHub Pages game](https://infinite8looper.github.io/rook-meridian/) is enabled with the Actions workflow. Run `46522234779` passed tests, built the static artifact, and deployed revision `2b13b89`. A fresh public-origin Chrome session loaded the home artwork and entered 3D free flight with HUD, meshes, planet textures, and caption rendering. Public saves are separate from localhost. This is a prototype deployment, not completion of the remaining campaign, controller, voice-quality, or full-speed animation checks.

## Faction research and limits

The [pilot manual](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf) states that accepted missions carry reputation consequences if not completed. The [Freelancer reputation reference](https://freelancer.fandom.com/wiki/Reputation) describes changes from ship destruction, missions and bribes; the [factions reference](https://freelancer.fandom.com/wiki/Factions) describes ally/enemy empathy. These support implementing connected consequences, but do not establish the exact coefficients used here. Current weights are provisional original tuning, pending a complete matrix audit.

## Progression reference

The [original pilot manual, player status and trading sections](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf) describes skill-level requirements for purchases and net-worth-based multiplayer levels, including ships, weapons and credits. The original threshold file includes two entries for rank one. The first promotion requires 13,750 credits in net worth, and rank 38 requires 2,409,599. The original single-player rank calculation retains promotions when wealth falls and measures the next promotion from the retained rank. The last four assignments share rank 17 until the homecoming advances it. Rook Meridian applies these milestones to post-campaign and independent pilots, retains existing pilots’ earned ranks, and adds two ranks using the original multiplayer extension formula. Ship, equipment and cargo valuation still use Rook Meridian’s economy. [Rank thresholds](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/ptough.ini) · [Rank lookup, retention and extension](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/f5135a280a7b3cc84df3d1164bd37f178bc6f489/src/Content/Support.cpp#L139-L287) · [Story promotions](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/f5135a280a7b3cc84df3d1164bd37f178bc6f489/src/Content/Support.cpp#L399-L432)

The retail ship market lists 31 hull packages. Each has one rank across its yards and permits purchase at any standing once the pilot can dock. Counting the moving Order carrier as one named yard gives 80 distinct hull-and-yard combinations. The starter hull has no retail stock in the source. Manhattan offers a replacement in Rook Meridian, and the Order’s expansion anchorage also sells its carrier fighter. A comparison against the running dealer catalogue found all 80 combinations. The Crowned Kite becomes available at Freeport 9 at rank 30, the Colossus at Crete and Leon at rank 32, and the Needlefish at Liverpool Border Station at rank 4. [Original ship market](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/market_ships.ini)

The retail equipment market defines 17 launcher models for sale across 12 distinct counter inventories. It lists ammunition separately. A pilot can buy advanced EMP reloads at a berth that sells only basic launchers if the pilot has earned the required rank. High-end homing rounds also require standing with the seller. The five missing retail variants are now playable. The EMP line takes its direct energy damage plus half its small hull yield against shields. Its impact values are scaled to this game's hull strengths. The two-second firing cycle for conventional missiles and torpedoes and the one-second cycle for homing, EMP and disruptors now drive the external rack animation. Lock range is 1,000 m for missiles, 1,500 m for torpedoes and 2,500 or 3,000 m for disruptors. The class-ten Paralyzer is a separate case. The original lists its rounds for sale and puts them aboard wrecks. The launcher itself has no positive-stock market entry. [Retail equipment market](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/market_misc.ini) · [Weapon and projectile records](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/weapon_equip.ini) · [Contemporary wreck and drop observations](https://lancersreactor.com/viewtopic.php_f%3D16_t%3D19746)

The same market table identifies 142 retail forward guns and 78 turret variants. No two turrets share a saved slot or a display name. Each weapon has a single minimum rank and standing across the original stores that sold it. The early and late Night Ferry counters differ. After grouping equivalent visits to the carrier, the original table has 1,196 gun-and-turret offers in 172 port configurations. The original turret specs give traverse speed, hardpoint class, refire interval, projectile speed and lifetime. Rook Meridian retains these, and calibrates projectile yield, power and price against corresponding forward weapons in its existing economy. All 78 source turrets use one shared retail gun model. Meridian’s variants distinguish cast naval cheek armor, civilian service hatches and faction-built exposed braces. [Retail gun and turret markets](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/market_misc.ini) · [Turret and projectile specifications](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/weapon_equip.ini)



The five retail thrusters all generate 72,000 force units. Their power draws are 165, 150, 133, 125 and 150 units per second. A normal plant stores 1,000 units and returns 100 per second. That gives full burns of 15.4, 20, 30.3, 40 and 20 seconds, with a ten-second refill. Rook Meridian uses its hull-specific boost speeds to fit its local navigation scale. The five retail units give the same speed increase on a given hull. Dealers carry seven different assortments, counting the six port configurations without a thruster counter. The four existing Meridian designs retain their separate tuning. [Thruster specifications](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/st_equip.ini) · [Power-plant reservoirs](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/misc_equip.ini) · [Retail thruster comparison](https://freelancer.fandom.com/wiki/Thrusters)

The original shield market has 26 combinations of technology and tier with a light fighter, heavy fighter and freighter variant for each. The Order also sells a class-six heavy graviton generator. The Titan package includes one additional class-eight heavy graviton unit. The retail files supply each casing’s capacity, recharge rate, price and pilot rank. Rook Meridian scales capacity and recharge together by 0.15, matching the shipyard Starflier’s 600 source units to the Waylark’s 90 flight shields. The reconstructed engine takes the field offline at or below 15%, draws power while rebuilding and tests both the timer and the accumulated charge before restoring collisions. A battery clears the timer. All 31 retail pilot hulls use matching shield and weapon class ceilings. [Shield equipment](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/st_equip.ini) · [Shipyard packages](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/goods.ini) · [Engine generator and field logic](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/f5135a280a7b3cc84df3d1164bd37f178bc6f489/src/Common/common_ceshield.cpp)

## Missile guidance reference

The [pilot manual combat section](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=13) distinguishes homing missiles suited to fast targets from torpedoes suited to stationary targets. It does not establish a player acquisition countdown. The implementation therefore removes its misleading HUD countdown instead of enforcing it. Tracking rates retain the catalog values; launch/seeker angles are provisional and require further source and footage comparison.

## Mine behavior reference

The [original pilot manual, combat section](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=14) describes mines as indiscriminate and varying in homing ability. This corrects the earlier hostile-only implementation. The three workshop droppers retain their own arming delays and blast sizes. The ten restored mines have original lifetimes of ten seconds, a four-second owner interlock and a 400 m seeker. Their top speeds are 60 or 80 m/s. The three retail flares have a 1 km radius, three-second life and 70%, 80% or 90% diversion chance. Rook applies its existing combat damage scale to the listed warhead yields and uses distance falloff inside the 16 m blast. The source markets contain 820 distinct hardware offers and 2,158 ammunition offers across 172 named port configurations. [Mine and warhead specifications](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/weapon_equip.ini) · [Countermeasures](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/misc_equip.ini) · [Equipment markets](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/market_misc.ini)

The 23 Outcast fighters around the Omicron Alpha passage have specific coordinates and headings. Hulls 16 and 17 have two matching prototype guns each. Hulls 18 and 23 each have two Wyrm Type 2 guns. All four cradles also yield the Ripper dropper, five mines and ten Paralyzer rounds. The remaining nineteen wrecks have empty holds. The Wake Cloud reproduces the surveyed 1.4 km visibility and the 4 km pocket. Rook gives each hull a distinct scorch pattern. A bolt or beam releases physical lots and their individual recovery state persists. [Burial field](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/HI01/hi01.ini) · [Wreck loadouts](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/loadouts.ini) · [Cloud and exclusion zone](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/NEBULA/hi01_siniestre_edge_nebula.ini)

## Waypoint navigation follow-up

The pilot manual, printed pages 16–17, describes selectable purple waypoint diamonds, Go To, and best paths through multiple trade lanes. The current player-marker and best-path controls implement those core interactions; numbered path guides are now drawn on the map and the next step on the flight HUD; exact original behavior still needs review. An implementation audit found a conflicting 16 km forced-return boundary that canceled travel to valid player markers. That artificial boundary is now removed, with a ship-centering control for the local map. This is a consistency fix, not evidence of matching the original system scale or outer limits.

## Selected tractor command

The original [Windows readme hotkeys](https://oldgamesdownload.com/manual/freelancer-windows-readme-english/) distinguish Shift+B (Tractor Target) from B (Tractor All Loot), also listed in the pilot manual's command chart. Both commands are now available alongside a target-panel button. Selected recovery retains existing capacity limits and visible tethers; out-of-range selection reports the range problem without redirecting flight.

## Perishable trading cargo

The [community perishable reference](https://freelancer.fandom.com/wiki/Perishable) describes flat one-unit decay, independent commodity freshness, paused decay while landed, and decay of loose canisters. It identifies MOX as perishable and Alien Organisms/Luxury Food as highly perishable. The [commodity INI tutorial](https://swat-portal.com/forum/thread/12471-adding-commodities/) documents `hit_pts` and `decay_per_second`, but we have not audited original stock INIs for the exact rates. Current 100-second highly-perishable and 250-second MOX intervals are explicitly provisional. Inventory and loose-cargo aging are implemented; market prices are not discounted for partial freshness.

Mobile steering uses acceleration including gravity in device coordinates, mapped to the current screen orientation. The pilot enables the sensor through a touch gesture, which also supplies user activation for browsers that request permission. [W3C Device Orientation and Motion](https://www.w3.org/TR/orientation-event/)

## Independent race courses

In the original Dublin race, the camera moves from the battleship to the thin illuminated timing frames. The pilot sees successive frames through the active one, gets position calls during the lap, encounters firing platforms near the finish, and receives an order to fly back to the battleship. The campaign Wager remains the reference counterpart. The new independent postal circuit borrows the physical grid, competing pilot, disqualification, directional scoring and return for settlement. The shipwright slalom and sector relay are additions. [Starting grid and lap](https://www.youtube.com/watch?v=zpTCBJeaI4Q&t=12168s)

The three board courses test different decisions. A pilot can lose a postal circuit at the line, miss a narrow slalom opening, or reach the second relay past its own cutoff despite a fast first sector. The pilot can retry the same geometry. The notebook records hardware and locations the pilot has identified. The timing office keeps personal records by system, issuing port, event and difficulty.

## Chapter Ten and the Veil-13 gas yards

In the second recorded session, the Brass Spire flight leaves dark rock, emerges in blue gas and encounters long capital hulls with bright crossing fire. The player spends several minutes among them, fails an attempt and flies the approach again. The sequence from 4h33m22s through 4h42m53s includes both attempts. [Sinatar’s Freelancer playthrough](https://archive.org/details/sinatar_Freelancer_2003)

The original BW05 chart lists two stars, three public berths, eight passage mouths and thirteen trade-lane relays. Eleven guild pumps occupy the gas field. The western anchorage contains 28 capital sections across two wreck sites. The fleet pocket has an 8 km fog limit, the regular cloud 1.6 km, and the sheltered salvage basin 19 km. The three oxygen fields repeat a five-condensate cluster on a 400 m grid. [System survey](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/BW05/bw05.ini) · [Cloud and clearings](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/NEBULA/bw05_crow_nebula.ini) · [Oxygen field](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/ASTEROIDS/bw05_oxygen_pocket_field.ini)

Of eleven military fighter wrecks, six have special loadouts and five are stripped. Each armed wreck carries two matching prototypes, five disruptor rounds, twenty mines and twenty countermeasures. Rook credits the rounds to the pilot’s common missile inventory. The machinery lighter holds fifty cargo units and supports several visits with a small hold. [Wreck loadouts](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/loadouts.ini) · [Salvage inventory by sector](https://fl-guide.de/systems.php?id=41)


The battle orders release the original two battleships, four cruisers and eight fighters after the sighting and radio exchange. Loss of the eight fighters, all four cruisers or either flagship starts a six-second recall. Each reserve group has its own arrival condition. The leader enforces a 6 km formation limit. The flight back reaches the 6.5 km repair and 1.7 km clearance triggers before the scout parts company. The window for the unescorted crossing has separate 60- and 125-second calls. [Chapter Ten mission orders](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/M10/m10.ini) · [Recorded flight and retry](https://archive.org/details/sinatar_Freelancer_2003)


### Trial pilots and both sides of the green folds

The Omicron Gamma chart records sixteen trial wrecks and a separate bounty hunter. The fighter loadout carries two Salamanca Mk I guns and twenty units of artifacts. Vengeance and the Omicron Alpha hunter Viking have separate loadouts. The original charts supply each position, orientation, cloud radius and jump arrival axis. Rook uses the trial pilots, Last Wager and Sounding Line at those fixes. [Omicron Gamma chart](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/HI02/hi02.ini) · [Omicron Alpha chart](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/HI01/hi01.ini) · [Ship loadouts](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/loadouts.ini)

The native patrol encounter specifies four fighters. The D19 interceptor fits three NPC emitters. Two distinct portable weapons can drop from its cargo. Each drop scales from zero to a 10% cap as pilot worth climbs from 646,965 to 1,293,930 credits. Both rolls are independent. Rook scales emitter damage to its own hull and shield units. [Patrol formation](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/ENCOUNTERS/area_nomads.ini) · [NPC loadouts](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/npcships.ini) · [Loot parameters](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/lootprops.ini) · [Recovered loot algorithm](https://lizup.ru/wiki/KnowledgeBase/en/ini-editing/hardcoded-inis/data/missions/lootprops.ini.md#additional-information)

### Ammunition counter and magazines

The retail equipment dealer has an ammunition screen. Pilots can buy loose rounds before fitting their launcher and can sell ammunition for its purchase price. Each hull accepts fifty rounds of each kind without charging commodity hold space. The market lists all eighteen original missile, torpedo, cruise disruptor and experimental warhead cartridges at the 166 active counters, or 2,988 offers across 172 named counter configurations. The thirteen mine and flare cartridges add 2,158 offers. Six counters stock none. The silver-spire Keystone is a Meridian addition. Rook rounds half-credit unit prices once, the same way for purchasing and selling, so splitting or combining a lot cannot earn credits. [Pilot manual, equipment dealer](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=19) · [Original goods prices](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/weapon_good.ini) · [Original dealer stock](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/market_misc.ini) · [Ammunition storage](https://freelancer.fandom.com/wiki/Weapons) · [Dealer resale](https://freelancer.fandom.com/wiki/Base_Features)

The six loaded gas-war fighters in Sigma-13 each carry five Wasp rounds, twenty basic mines and twenty basic countermeasures. Those stores now go to the matching bins. A full bin leaves its surplus aboard the wreck and the pilot can return later. [Retail gas-war loadouts](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/loadouts.ini)

### Omicron Theta and Tau-37 survey wrecks

The retail charts place two hunters and two Bretonian freighters at four separate fixes. Each hunter carries a pair of prototypes, one bounty-hunter turret and ten experimental warheads. The two freighter loadouts fit four turrets, while the contemporary wrecks guide records two recoverable turrets per freighter. Gannet Survey also has twenty artifact cases. Rook uses the original fixes and orientations. The loaded freighters and fighters have their own meshes. [Tau-37 chart](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/EW01/ew01.ini) · [Omicron Theta chart](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/EW04/ew04.ini) · [2003 wreck inventory](https://gamefaqs.gamespot.com/pc/913966-freelancer/faqs/23096) · [Retail loadouts](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/loadouts.ini)

The four asteroid definitions use 400 m cubes. Bermejo has ice and water, Malvinas has metal-bearing rocks and niobium, Amarus has alien organisms, and Napo has artifacts. Their fill distances run from 1,200 to 1,600 m with empty-cell probabilities from 20% to 50%. Rocks reappear with the same shape, position and orientation on later approaches. A mined rock stays gone. Rook retains the field ellipsoids and the source fog ranges of 1,000, 1,400 or 1,800 metres. [Original asteroid fields](https://github.com/Makeshift/freelancer_binis/tree/master/fl_release/DATA/SOLAR/ASTEROIDS) · [Original nebulae](https://github.com/Makeshift/freelancer_binis/tree/master/fl_release/DATA/SOLAR/NEBULA)


## The Hispania in Omicron Alpha

The retail chart places the Hispania at (−7511, 0, 26130), rotated (−12°, 40°, 50°). The surrounding ellipsoid measures 1500, 1000 and 3000 metres along its local axes and turns 70° around the vertical. Its field definition uses 400-metre cubes and broken ship parts. The sleeper has no native loot manifest. [Retail system chart](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/HI01/hi01.ini)

A contemporary pilot describes entering through the engine. Eight published storyboard frames from 16 to 85 seconds of a flight past the wreck show the broad aft section, narrow bow, broken plating and debris against green light. The live Alborada uses those structural cues. The berth register, local family history, ship’s inspection lamp and sampled chamber score are original to Rook Meridian. [Pilot account](https://arstechnica.com/civis/threads/freelancer-things-you-should-know-may-spoil.711445/page-3) · [Flight past the Hispania](https://www.youtube.com/watch?v=68mWvY41CRE&t=13s) · [View of the stripped wreck](https://www.reddit.com/r/freelancer/comments/1v9a0ki/strippeddown_wreck_of_the_hispania_hd_quality/)


## The five Hollow Dawn worlds

The retail HI01 chart gives Malta one landing ring. Mallorca is a purple-banded giant, Prenta a cratered moon, Carinea a terrestrial planet, and Vesuvius a volcanic moon. The four holes lead to Tau-37, Omicron Beta, Omicron Theta and the uncharted system. The central star has a 2,000 m photosphere, a 7,000 m atmosphere and a 6,000 m destruction radius. [Retail chart](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/HI01/hi01.ini) · [Map and planetary infocards](https://guide.rem-freelancer.moe/systems/hi01.html)

Rook keeps the ring, folds and sleeper wreck at their surveyed fixes. Copper Hollow, Mauve Loom, Pumice Cairn, Low Orchard and Kilnwake have flight radii of 51, 73.3, 32, 82.5 and 33.3 km. Their proportions follow the infocard diameters. Each enlarged globe extends into a separate orbital volume, which leaves local passages open and keeps travel between the settlements and the folds practical. Pumice Cairn’s impact basins and ray deposits follow its own spherical terrain seed. Its airless surface has no cloud shell.


## Occupied capsules and contract freight

The retail random-mission manifest assigns one occupied escape pod to live return, thirty information parcels to tractor recovery and thirty-one cargo types to destruction. The corresponding equipment records set their commercial hold volume to zero. Ordinary freight still has a capacity cost. Rook’s occupied recovery cradle follows this rule through tractor pickup, save, reload and delivery. [Retail mission manifest](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/RANDOMMISSIONS/vignettecriticalloot.ini) · [Retail cargo definitions](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/select_equip.ini)

All sixty-one of the non-passenger cases use the blue cargo crate, 250 hit points and zero commercial volume in the release tables. The board preserves the original numbered classes. Each now has its own Meridian name and dispatch account. The six physical seal marks encode the number on both the flight and notebook models. A bonded archive goes to the issuing desk. A destruction case must be eliminated after separation. The three earlier freight commissions and the clinic and witness cases still circulate. [Retail cargo definitions](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/select_equip.ini)


## Mahon Dust Cloud

Silt Sound occupies the retail Mahon ellipsoid, centered at (−28,107, 0, 16,436) with radii of 8, 1 and 6 km and a −60° turn. The field file leaves all static mining cubes empty and specifies distant shapes 10–50 metres across, an 800 m billboard start, 1,800 m visibility, a six-part band and ten nearby drifting fragments. The system record allows 200 dust grains and identifies the field as nonlootable. Pilots place it in chart sectors C5–C6. [Retail system](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/HI01/hi01.ini) · [Retail field](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/ASTEROIDS/hi01_mahon_dust_field.ini) · [Pilot’s system guide](https://freelancer.fandom.com/wiki/Omicron_Alpha_system)

The zone has a 20-second repopulation interval and 35-second battle relief. Its encounter entries are a 0.56 Outcast scout and a 0.07 Guild assault flight. The scout table weights single and paired fighters 3:4. The hunters fly a lead and one or two wingmen. D18 Outcasts and D17–18 Guild hunters fly respectively the Sabre and Hammerhead with class-ten NPC shields. The former fits five Wyrm Type 2 guns, a Dragoon Type 2 turret and twenty Catapult rounds. The latter fits six Reaver Mk II guns and a Gunslinger Mk I turret. Both carry five disruptor rounds and twenty decoys. [Retail formations and ship records](https://github.com/Makeshift/freelancer_binis/tree/master/fl_release/DATA/MISSIONS) · [Retail loadouts](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/loadouts.ini) · [Equipment name lookup](https://lancersreactor.com/viewtopic.php_f%3D29_t%3D19291.html)

## The Omicron Beta convoy

The three wrecks in grid E4 occupy different heights. The Drone carried two advanced Starbeams, four turrets and twenty units of Alien Organisms. One Eagle carried two Skyblast Bs. Its mate has no loadout. The Hammerhead in E5 has two WILDFIREs, a Gunslinger turret and a mounted Paralyzer with ten rounds. Pilot inventories establish that the rounds can be taken and the launcher stays behind. [Retail chart](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/EW02/ew02.ini) · [Pilot’s wreck inventory](https://gamefaqs.gamespot.com/pc/913966-freelancer/faqs/23096) · [Independent convoy and empty escort inventory](https://www.supercheats.com/pc/walkthroughs/freelancer-walkthrough05.txt)

The system-wide bank spans 80 × 50 × 80 km in radii. The chart gives two fog shelters, eight stone exclusions and six fixed outcrops. The static stencil has six diameters and leaves half of its 400 m cubes empty. Only drifting nodules yield organisms. Thirty cloud puffs drift at 2 m/s, with separate foreground and background lightning. Elysium is the exposed, airless core of a former giant. Rook keeps its ring playable and gives the core a 59 km play-scale radius. [Field stencil and loot](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/ASTEROIDS/ew02_nomad_asteroids.ini) · [Nebula lighting and haze](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/NEBULA/ew02_edge_nebula.ini) · [Planet and system record](https://freelancer.fandom.com/wiki/Omicron_Beta_system)

## Inside the mining berth and fold watches

EW02 places a mining base in an organic asteroid and two weapons platforms in smaller rocks a little over 600 m from their respective folds. Both platforms have two pirate mark-three guns. The original rounds travel at 1,222.2 m/s for 0.9 s. The mining station carries four larger emplacements at 1,000 m/s for 1.2 s. Both refire at 0.5 s intervals. Glass Hollow uses these velocities, firing intervals and ranges, with mounts seated on the same mesh that stops a projectile. Both visuals and collision follow the moving barrels and ore lifts. [System chart](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/EW02/ew02.ini) · [Solar loadouts](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/loadouts.ini) · [Turret and ammunition data](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/weapon_equip.ini)

### Hollow Dusk traffic

The northern and southern trade paths bring in solo armed fighter couriers. The station, folds, mining area and outer shelf each have their own encounter probabilities and population limits. A scout can fly alone or in a pair. The five-leg Castaway patrol and four-leg Gas Guild patrol each have a leader and two or three wingmates. The miners fly Eagles or Falcons and the Castaways fly Sabres or Stilettos according to ship grade. The fourteen inbound freight types come from the faction commodity table. Glass Hollow exports Nightbloom and live cultures. [System encounter zones and routes](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/EW02/ew02.ini) · [Trader encounter](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/ENCOUNTERS/area_trade_trader.ini) · [Faction ships and grades](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/npcships.ini) · [Mounted equipment](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/loadouts.ini)

### Omega-7 and the Saffron Bank

The original chart contains two gate lanes with four and five rings, three stations, two unregulated folds, three large asteroid fields, three mining claims and three volatile pockets. The sole bank stretches 80 km from its center. At Freistadt the visibility opens from 1.7 km to 4 km. Ten drifting cloud puffs and three lightning sequences give it a different rhythm and color from Hollow Dusk. In Rook Meridian the additional settled world lies beyond the original bank. [System survey](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/BW03/bw03.ini) · [Cloud and lighting](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/NEBULA/bw03_walker_nebula.ini)

The silver hauler has nine fitted turret positions. The wreck fuse can eject turrets one through six. The train’s six industrial guns are explicitly nonlootable. The three raiders have two recoverable guns each. Their original loadout also requests a turret, but the Centurion has no turret socket. The original train carries four blue pods of engine components, with 5, 5, 5 and 4 units. Aster Chain stores, releases and saves all four separately. [Transport and train fittings](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/loadouts_utility.ini) · [Wreck release fuse](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/FX/fuse_suprise_solar.ini) · [Ship registers](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/shiparch.ini) · [Pilot’s wreck survey](https://freelancer.fandom.com/wiki/Omega-7_system)

The original oxygen condensate detects ships at 80 m, explodes over 200 m and recharges in two seconds. The three pockets have separate four-, four- and six-position stencils. The copper-bearing gas pocket can yield eight to twelve units from a drifting fragment. The neighboring mining claims yield one unit according to commodity, locality and difficulty. The large fixed blocks in these fields yield no ore. [Asteroid and mine definitions](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/asteroidarch.ini) · [Copper pocket](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/ASTEROIDS/bw03_fursten_gas_pocket.ini) · [Union mining table](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/ASTEROIDS/bw03_img_mineable.ini)

Eight of the ten mining vessels in BW03 have working cutter effects. The other two have utility-ship fittings and stationary heads. Both loadouts have ten turrets in a 4/4/2 arrangement. The maintenance platform near the eastern works has seven guns. The four guild excavators accept medium and large external moorings. Their markets sell silver or copper and buy working supplies. The other six excavators have no docking points. The crew names, identifiable machinery, shift conversations and salvage leads in Rook Meridian are original. [Omega-7 placement](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/BW03/bw03.ini) · [Solar fittings](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/loadouts.ini) · [Utility fittings](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/loadouts_utility.ini) · [Mooring classes](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/solararch.ini) · [Miner markets](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/market_commodities.ini)

### Commodity counters and trade routes

The release has 1,994 explicit commodity quotes across 178 counter records. Of those, 844 put a good on sale and 1,150 are bids for delivered cargo. The latter goods stay off the dealer’s shelves. An unlisted standard commodity sells for its base price. At Freistadt the three ore asking prices are 80 credits for copper, 120 for cobalt and 140 for silver. Briesen sells copper and cobalt. The guild’s mobile copper miners ask four credits per unit and bid 1,000 for mining machinery. Expansion goods retain their own regional supply and demand. [Release counter records](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/market_commodities.ini) · [Standard prices](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/goods.ini) · [Default-bid behavior](https://swat-portal.com/forum/thread/12471-adding-commodities/) · [Freistadt price list](https://freelancer.fandom.com/wiki/Freistadt_Base)


### Outlaw post in the Saffron Bank

The two Hessian trade paths each have two connected 750 m radius cylinders and a 30-second repopulation clock. They lead between Freistadt and the Omega-5 and Omega-11 holes. The trade encounter calls for one fighter. The faction’s level-12 pilot uses a Stiletto with three Natterturn, three RoterBlitz, a Wasp with five rounds, twenty mines and twenty countermeasures. The loadout also names a turret, but the hull has no certified turret position. Eight commodities appear in the faction’s trader pool. Rook’s return cargo is drawn from the intersection of this pool and the guild market. [System chart](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/BW03/bw03.ini) · [Trader formation](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/ENCOUNTERS/tradep_trade_trader.ini) · [NPC ships](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/MISSIONS/npcships.ini) · [Ship equipment](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SHIPS/loadouts.ini) · [Cargo by faction](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/EQUIPMENT/commodities_per_faction.ini)


The guild base uses the original outpost archetype. It has eight small receiving bays, four medium freight moors and one heavy moor. The two commercial mines use the same mining archetype, each with two small bays and one moor in each freight class. Rook uses those counts with new architectural layouts. [Solar docking records](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/SOLAR/solararch.ini) · [Station assignments](https://github.com/Makeshift/freelancer_binis/blob/master/fl_release/DATA/UNIVERSE/SYSTEMS/BW03/bw03.ini)


## Rift-11 diamond survey

The retail Omega-11 chart places ten physical hulls around the giant. Four have explicit loadouts. The hunter has two prototype guns, a turret, ten rounds for the fixed launcher and twenty diamonds. The Corsair and Hessian each carry a pair of their own guns, a turret and twenty diamonds. The company fighter has two Flashpoints and one diamond. Some published guides show twenty on the company fighter. Rook uses the one unit listed in the equipment data and gives each of the six empty ships its own flight-log entry. [Retail chart](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW04/bw04.ini#L2654-L2747) · [Retail loadouts](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini) · [Published salvage guide](https://fl-guide.de/systems.php?id=39&lang=en_US)

Four fragment shelves use 400 m cubes, 40% empty space and seven spherical dock and jump clearings across the four shelves. The two long shipping cuts stay clear of rocks. The 300 m lava cubes stop at the solar death volume. The static lava yields zero diamonds. Twenty mobile clinkers can occupy the pilot’s 120 m neighborhood, with one diamond in a successful difficulty-six mining drop. Rook applies the established hull-damage scale to the 40 km irradiation zone, the 21 km inner zone and the four shelves. All retail fixes use one translation so old contract coordinates near the station stay clear of the star. [Lava field and loot](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/ASTEROIDS/bw04_von_rohe_lava_asteroids.ini) · [Northeast fragment field](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/ASTEROIDS/bw04_nordostriemen_planetary_fragments.ini)

Three public frames from the Omega-11 gameplay recording show the blue gate tunnel followed by two flight views with a broad orange primary, dark rock silhouettes and a warning symbol in the upper HUD. The first Rook capture showed a blue cloud bank and an almost white star. The revised live view uses an ochre sky, an orange photosphere with slow convection and foreground fragments. The comparison used stills. It establishes the palette and sightline. [Gameplay recording](https://www.youtube.com/watch?v=quB721TCBcY) · [Tunnel](https://i.ytimg.com/vi/quB721TCBcY/hq1.jpg) · [First flight frame](https://i.ytimg.com/vi/quB721TCBcY/hq2.jpg) · [Second flight frame](https://i.ytimg.com/vi/quB721TCBcY/hq3.jpg)

### Wire Saint and the fragment platforms

The original company miner at (−12,266, 0, 16,532) faces the 60 m lava face at (−12,115, −40, 16,539). The excavator loadout specifies two exhausts, both dust and suction circuits, ten turrets in groups of four, four and two, six navigation lights and mining machinery audio. The owner is Daumann Heavy Construction. The three Red Hessian fragment platforms occupy separate chart objects on the approach to Freital. Each has exactly one Mk III gun. The equipment file gives its projectile 0.9 s lifetime, 1,222.2 m/s muzzle speed and 0.5 s refire. The hull has 1,600 base hit points with the 7.698679 armour multiplier before conversion to Rook's combat scale. [System chart](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW04/bw04.ini) · [Solar loadouts](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/loadouts.ini) · [Platform archetype](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/solararch.ini) · [Weapon equipment](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini) · [Faction register](https://lancersreactor.com/viewtopic.php_f%3D29_t%3D19291.html)

### Rift-11 patrol and trade paths

BW04 has thirteen combat paths across 51 distinct 750 m radius cylinders. Four extra visits traverse a cylinder backwards. Two paths have open ends. The others reconnect to their first cylinder. The company flies two paths, the warrant guild three and the two outlaw factions fly six and two respectively. The chart schedules each at 90 seconds with 30 seconds of relief. The warrant encounter uses a 40% roll and one or two wing fighters. The others use 29% and two or three wing fighters. The company leader flies difficulty 12, the others 13, and combat wings fly one lower. Each fighter’s guns, turret where fitted, mines, shields and armour come from its pilot and ship loadout. [System chart](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW04/bw04.ini) · [Encounter formations](https://github.com/Makeshift/freelancer_binis/tree/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/ENCOUNTERS) · [NPC ships](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/npcships.ini) · [Faction identifiers](https://swat-portal.com/forum/thread/12460-faction-names/)

Five outlaw trade paths call for one difficulty-13 fighter each. The company’s three-leg trade path rolls separately for transport and armoured formations at 25% and 10%. Ordinary formations can carry one or two transports, with optional fighter escorts. The armoured formation has at least one lower-level escort. The faction trade catalogue lists eight outlaw goods and seventeen company goods. [Faction trade cargo](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/commodities_per_faction.ini)

### Rift-11 area encounters

BW04 has fourteen population volumes with encounters. Five are asteroid belts, eight are 3.8 to 4 km spheres at the two ports, the gate and five holes, and one ambient ellipsoid covers the inhabited side. Each lists a level, repopulation and relief times, a battle size and weighted encounters. The eight port volumes limit one legality to four ships. [System chart](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW04/bw04.ini)

Ten encounter files are used. Scouts fly alone or in pairs at three to four odds. A hunter scout and a scavenger fly alone. Defend and hunter assault flights have a leader and one or two wings, the hunter gate watch none or one, and the outlaw assault two or three. Wings fly one level below the leader. [Encounter formations](https://github.com/Makeshift/freelancer_binis/tree/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/ENCOUNTERS)

Hunters fly the lighter hull through level 12 and the heavier from 13. The Legion uses one loadout at levels 10 and 11 and another from 12 to 14. Corsairs change at 14 to two mark-four guns, four mark-three, the mark-eight shield and one armour step up. [NPC ships](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/npcships.ini) · [Loadouts](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini)

The chart gives every volume a sort number, and the belts sit one below the port volumes they overlap. I could not confirm from the data how the engine resolves an overlap. The game uses the smallest containing volume, so a port approach governs inside a belt. The chart’s density figures are not used. The local battle size caps ships within 3 km instead. Area traders in the game join the surveyed freight paths, where the original lets them pick any destination.

### Native wreck census

On December 4 every pinned system chart was read for `suprise_` wreck objects, and each game system was spawned for a fresh free-flight pilot to count the wrecks actually present. Retail charts were paired with game systems by their jump links, starting from the five links named in the BW04 chart. Forty-three of forty-seven paired without conflict. Two pairs of independent systems have identical links and were left unpaired. [System charts](https://github.com/Makeshift/freelancer_binis/tree/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS)

The retail charts hold 151 wrecks in the paired systems. Eight game systems meet or exceed their chart: Rift-7 (5), Rift-11 (10), Drift-37 (2), Hollow Dusk (4), Hollow Lantern (3 against 2), Hollow Dawn (25 against 24), Hollow Crown (17) and Veil-13 (13 plus 28 from its war graves, against 11). Meridian, Sunward and Eisenmark also show at least the charted number, but those were counted only, and nobody compared them hull by hull.

The largest gap is Rift-5 with 27 charted wrecks and none in flight. The other shortfalls are in [the tracker](TASKS.md). A count does not show that a wreck in the game corresponds to a particular retail hull, cargo or position. The count used a new pilot, so wrecks that appear only after a story step or a purchase of survey data are not included.

## Launcher flight audit

Seventeen retail launchers are sold in the game: five missiles, five homing missiles, three EMP missiles, two torpedoes and two cruise disruptors. Each now takes these values from its retail record: seeker range, seeker cone, turn rate, firing cycle, muzzle speed, motor acceleration and burn time, flight time, proximity fuse and launcher price. Round prices and the 50-round limit already matched.

| Launchers | Range m | Cone ° | Turn rad/s | Cycle s | Muzzle m/s | Motor m/s² × s | Top m/s | Flight s | Fuse m | Blast m |
|-|-|-|-|-|-|-|-|-|-|-|
| Five missiles, three EMP | 1,000 | 35 | 2.90333 | 2 (EMP 1) | 30.3 | 22.04 × 2.75 | 91 | 13.75 | 4 | 16 |
| Five homing | 1,000 | 35 | 4.355 | 1 | 33.3 | 26.67 × 2.5 | 100 | 12.5 | 4 | 16 |
| Class-five torpedo | 1,500 | 35 | 0.58067 | 2 | 16.7 | 4.44 × 7.5 | 50 | 37.5 | 6.25 | 25 |
| Class-ten torpedo | 2,700 | 35 | 0.58067 | 2 | 20 | 3.56 × 11.25 | 60 | 56.25 | 6.25 | 25 |
| Light disruptor | 2,500 | 90 | 8.71 | 1 | 233.4 | 523.09 × 0.8925 | 700 | 4.4625 | 12.5 | 50 |
| Heavy disruptor | 3,000 | 120 | 8.71 | 1 | 266.7 | 568.89 × 0.9375 | 800 | 4.6875 | 12.5 | 50 |

Before this audit every missile flew at a constant 250 m/s (torpedoes 165), turned at 0.7 to 2.65 rad/s (torpedoes 0.28 and 0.32, disruptors 2.6 and 3), kept a seeker cone of 85°, 60° or 120° by family, and lived for at least 6.5 seconds. The class-ten torpedo locked at 1,500 m. Launcher prices were sixteen times an older round price, from 800 to 7,360 credits. Retail asks 500 to 156,620.

The engine reads the cone as an angle from the missile's axis and stores its cosine. A fired projectile starts with its owner's velocity plus the muzzle velocity. The dealer's own statistics give top speed as muzzle speed plus motor acceleration times burn time. The game follows all three. A launch along the hull now also needs the target inside the seeker cone, with the older 60° rail limit kept for the two disruptors. Flight time is long enough for each round to cover about 1.17 times its seeker range from rest.

Three things were left alone. Warhead yields stay on this game's compressed hull curve. The blast radius is recorded on each launcher, and a missile still damages only what it hits. The expansion torpedo sold at Silver Spire is this game's own design and keeps its tuning. The retail class-ten EMP missile has rounds on sale and no launcher in any store, as an earlier section notes. Its record is 1,000 m, 35°, 2.90333 rad/s, 195.6 hull and 7,824 energy. Capital and platform missile turrets were not changed.

[Launcher, munition, motor and explosion records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L225-L296) · [Launcher and round prices](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_good.ini) · [Field meanings](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/docs/ini/archetypes-weapons.md) · [Launch velocity](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Common/common_celauncher.cpp#L392-L423) · [Dealer top speed](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/dealer_equip_stats.cpp#L296-L318) · [Ammunition limit](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Common/common_misc.cpp)

## Mine audit

All ten retail mines matched before this audit and are now pinned row by row. Each has a 10-second life, a 4-second owner interlock, a 400 m seeker, 200 m/s² acceleration, 0.4 drag, a 4 m fuse, a 16 m blast, a one-second dropper cycle and a 20 m/s ejection. Top speed is 60 m/s for the five plain mines and 80 m/s for the five homing ones. Hull yields are 326, 498, 808, 1,394 and 3,260, then 408, 632, 1,054, 2,120 and 3,912, with no energy yield. The game multiplies the hull yield by 0.15 and takes half of that from a shield. Dropper prices run from 500 to 144,580 credits and rounds from 25 to 7,229. Blast damage falls off with distance in the game. I could not confirm a falloff rule from the data. The three workshop droppers are this game's own.

[Mine, dropper and explosion records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L1520-L1570) · [Prices](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_good.ini)

## Countermeasure audit

The three retail flares divert a missile 70, 80 or 90% of the time within 1,000 m, burn for 3 seconds, leave the dispenser at 10 m/s and cycle every 0.25 seconds. Dispensers cost 500, 1,500 and 2,500 credits and rounds 25, 30 and 40. All of that matched. The 0.5 drag was missing and a flare now slows as it drifts. A pilot carries at most 50 rounds of one type, which is the engine's own limit and not a value in the equipment files. The dispenser's 1.88 power draw per launch and the two-second owner interlock are not modelled. NPC ships still carry three launches with a five-second cooldown. Their retail loadouts were not audited.

[Dispensers and flares](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/misc_equip.ini) · [Prices](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/misc_good.ini) · [Field meanings](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/docs/ini/archetypes-weapons.md)

## Repair canister audit

Nanobot and battery limits are equal on every retail hull, and all 31 hulls in the game match, from 10 on the starter to 71. Both canisters cost 200 credits in retail. The game charged 60 and 48 and now charges 200. Neither takes hold space.

A battery supplies 300 original field points, or 45 on the flight gauge. A nanobot supplies 600 original hull points. The game converts that quantity using each of the 31 base hull records. For example, one canister repairs 600/1,100 of a stock Starflier and 600/12,600 of a stock Titan. Armour upgrades increase the number of kits needed to fill the larger hull. Refits inherit their donor's conversion. Bespoke hulls use 90 game points per canister. Pressing a repair key uses enough units to cover the damage, limited by stock, and a battery brings a collapsed field back immediately. The contemporary flight guide describes both behaviours. [Original hulls](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/shiparch.ini) · [Theo’s Datapad, damage and repairs](https://www.geocities.ws/gunbeard/damage.html)

Retail also lists each canister separately in the drop table for a destroyed ship. The game data do not establish whose toughness determines the roll.

| Toughness | Nanobot chance % | Nanobots | Battery chance % | Batteries |
|-|-|-|-|-|
| 0–1, 2, 3, 4, 5 | 16, 19, 15, 18, 10 | 1 | 36, 43, 38, 44, 34 | 1 |
| 6, 7 | 12, 14 | 1 | 27, 31 | 1–2 |
| 8, 9, 10 | 8, 10, 11 | 2 | 28, 32, 37 | 2 |
| 11, 12, 13 | 11, 10, 12 | 2–3, 2–4, 2–4 | 36, 34, 40 | 2–3, 2–4, 2–4 |
| 14, 15, 16 | 11, 13, 12 | 3–5, 3–5, 4–6 | 36, 42, 38 | 3–5, 3–5, 4–6 |
| 17, 18, 19+ | 11, 12, 12 | 5–7, 6–8, 6–10 | 37, 38, 38 | 5–7, 6–8, 6–10 |

The game makes one roll: 12% for nanobots, 30% for batteries, one to three units. It has no toughness level for most ships, so the table is recorded and not applied.

[Canister records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/misc_equip.ini) · [Prices](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/misc_good.ini#L1-L10) · [Hull limits](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/shiparch.ini) · [Drop table](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/lootprops.ini#L1737) · [Dealer statistic for both canisters](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/dealer_equip_stats.cpp#L381-L385)

## Shield generator audit

All 80 generators in the game were compared with their retail records: 79 from the three technologies in three casings, plus the Order's class-six unit. Capacity, recharge rate and price matched on every row. Every retail generator rebuilds for 12 seconds, goes offline at 15% of capacity, draws 10 power units a second while rebuilding and nothing while intact. The game matches on all four. The field modifiers match: 0.8, 1 and 1.2 for laser, photon and pulse against graviton, molecular and positron fields, 1.2, 0.8 and 1 for plasma and particle, and 1, 1.2 and 0.8 for tachyon and neutron. The 31 hull packages issue the same generator and reactor capacity as retail. Nothing needed correcting. Retail defines ten classes in every technology, and the game sells only those that a retail store stocks.

[Generators](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/st_equip.ini) · [Prices](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/st_good.ini) · [Field modifiers](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weaponmoddb.ini) · [Hull packages](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/goods.ini) · [Reactors](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/misc_equip.ini)

## Scanner and tractor audit

Retail has two scanners. Every one of the 31 hull packages fits the first, with a 2,500 m contact range and a 2,000 m cargo scan. The second reaches 5,000 m and is not in any package. The one tractor reaches 1,500 m and extends at 2,000 m/s. Ordinary ship equipment and cargo can now be read within 2,000 m of the ship’s surface. The flight scan command, contact list and target panel use the same range. The shorter 700 m inspection distance still applies to mission-specific permit, drive and seal readings. The ship and loot contact lists now use the equipped 2,500 m scanner range. Mine and torpedo signals use that range as well. In each case the distance runs to the object’s surface. Both radar views plot ordinary returns across the full 2.5 km. A lost moving target drops off the live displays and the autopilot releases it. Public navigation fixes, remembered wreck coordinates and scripted objectives retain their own routes to the pilot’s chart. The tractor’s original 1,500 m reach is being implemented separately. Several contested recoveries depend on the current tractor range.

[Scanners and tractor](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/misc_equip.ini) · [Hull packages](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/goods.ini) · [Field meanings](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/docs/ini/archetypes-and-equipment.md)

## Equipment volume audit

Every piece of retail equipment a pilot can buy or recover has volume 0. The zero-volume records are 269 guns and launchers, 10 droppers and 10 mines, 3 dispensers and 3 flares, 123 generators, 6 thrusters, both canisters, the scanners and the tractor. The 244 guns with volume 50 are station, platform, train, transport and capital-ship turrets. The game's hold counts commodities and mission freight only, so it already agreed. A test now holds it there.

[Weapons](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini) · [Generators and thrusters](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/st_equip.ini) · [Other equipment](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/misc_equip.ini)

## Rift-5 wrecks

The retail BW02 chart holds 27 `suprise_` hulls, twelve of the Corsair elite fighter and fifteen of the border-world elite fighter. Four have a loadout and 23 have none. None carries cargo. They lie between the two outlaw bases, inside the chart's minefield ellipsoid and around its 6 km clearing. The game now flies all 27 from `src/rift-wrecks.js`. [Retail chart, wreck objects](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2072-L2295) · [Retail bases, holes and zones](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L84-L285) · [Corsair loadouts](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L7379-L7391) · [Hessian loadouts](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L5183-L5195) · [Weapon equipment](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini) · [Published salvage guide](https://fl-guide.de/systems.php?id=37&lang=en_US)

The game's Rift-5 had no surveyed chart. Its ports were generated within 2.5 km of the main berth. One translation now moves every retail fix: game = retail + (7687, 50, −9965). It puts the retail position of the Corsair base (−7861, 0, 10585) on the existing berth at (−174, 50, 620), so the berth does not move. The second base and the five jump holes move to their retail positions under the same translation, with the retail yaw on each hole. Every wreck therefore keeps its retail offset from every base and hole. The generated planet, the 43 generated rocks and the generated minefield stay where they were, near the berth. The nearest wreck is 4.9 km from any of them. The retail minefield and ice field around the wrecks are not in the game. That is open work, and it is why the notes do not mention mines.

Hulls follow the Rift-11 rule: `suprise_co_elite` is the `Centurion` model and `suprise_bw_elite` is the `Stiletto` model. Rotations are the chart's pitch, yaw and roll in degrees.

Loot was matched on hardpoint class, refire delay and turret muzzle speed. Three of the eight models repeat the Rift-11 pairings. The registry uses its own damage scale and its own forward muzzle speed per gun family, so those two columns differ throughout the registry and were not changed. Prices were not compared, because the retail price file was not read.

| Retail model | Class | Refire | Hull damage | Muzzle speed | Registry item (shown name) | Tier | Rate | Damage | Muzzle speed |
|-|-|-|-|-|-|-|-|-|-|
| `fc_c_gun01_mark04` | 8 | 0.25 s | 318 | 600 | `Salamanca 1` (Brasa 1) | 8 | 4.00/s | 41 | 600 |
| `fc_c_gun01_mark01` | 5 | 0.25 s | 121.2 | 600 | `Angelito Mk I` (Lucero Mk I) | 5 | 4.00/s | 26 | 600 |
| `fc_c_turret01_mark01` | 5 | 0.25 s | 121.2 | 700 | `Angelito Mk I Turret` (Lucero Mk I Turret) | 5 | 4.00/s | 26 | 700 |
| `fc_c_turret01_mark02` | 7 | 0.25 s | 209.1 | 700 | `Angelito Mk II Turret` (Lucero Mk II Turret) | 7 | 4.00/s | 36 | 700 |
| `fc_rh_gun01_mark01` | 5 | 0.17 s | 53.9 | 750 | `Natter` (Kreuzotter) | 5 | 5.88/s | 18 | 760 |
| `fc_rh_gun01_mark04` | 8 | 0.17 s | 141.3 | 750 | `Natterturn` (Drehwurm) | 8 | 5.88/s | 28 | 760 |
| `fc_rh_turret01_mark01` | 5 | 0.17 s | 53.9 | 700 | `Natter Turret` (Kreuzotter Turret) | 5 | 5.88/s | 18 | 700 |
| `fc_rh_turret01_mark02` | 7 | 0.17 s | 92.9 | 700 | `Roter Blitz Turret` (Wetterrot Turret) | 7 | 5.88/s | 24 | 700 |

Each loaded wreck gives the pair of forward guns and its one turret. The published guide lists equipment on two Corsair and two Hessian fighters and nothing else, which agrees.

`scripts/research/wreck-census.mjs` now also spawns each system for a new free-flight pilot and prints the wrecks in flight. It reports 27 charted, 27 tabled and 27 in flight for Rift-5, and 2, 2 and 2 for Rift-41.

The existing survey rule applies. A free-flight pilot sees the chart on the first launch or arrival in the system. A campaign pilot sees it from chapter 13. A pilot who saved in flight on the old chart keeps that chart until the next arrival, and a pilot holding a contract in the system keeps it until the contract ends, because the holes move.

| Retail object | Retail fix and rotation | Retail loadout | Game wreck | Game fix | Hull | Recovered |
|-|-|-|-|-|-|-|
| [`Bw02_suprise_co_elite_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2072) | (1335, 0, -4994) / (0, 0, 0) | none | Salt Rind | (9022, 50, -14959) | Tribune (`Centurion`) | empty hull, flight-log note |
| [`Bw02_suprise_co_elite_2`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2080) | (3959, 0, 564) / (0, 0, 0) | `SECRET_c_co_elite_bw02b` | Borrowed Knife | (11646, 50, -9401) | Tribune (`Centurion`) | 2 × Brasa 1 (`Salamanca 1`, class 8, 4.00/s), 1 × Lucero Mk I Turret (`Angelito Mk I Turret`, class 5, 4.00/s) |
| [`Bw02_suprise_co_elite_3`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2089) | (6605, 0, 1941) / (0, 0, 0) | none | Lamp Oil | (14292, 50, -8024) | Tribune (`Centurion`) | empty hull, flight-log note |
| [`Bw02_suprise_co_elite_4`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2097) | (7340, 0, -924) / (0, 0, 0) | none | Second Helping | (15027, 50, -10889) | Tribune (`Centurion`) | empty hull, flight-log note |
| [`Bw02_suprise_co_elite_5`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2105) | (9565, 0, 3222) / (0, 0, 0) | none | Dry Well | (17252, 50, -6743) | Tribune (`Centurion`) | empty hull, flight-log note |
| [`Bw02_suprise_co_elite_9`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2113) | (7688, 300, 3298) / (70, 0, 0) | none | Plumb Bob | (15375, 350, -6667) | Tribune (`Centurion`) | empty hull, flight-log note |
| [`Bw02_suprise_co_elite_10`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2122) | (3959, 0, 3428) / (0, 0, 0) | `SECRET_c_co_elite_bw02a` | Quarter Day | (11646, 50, -6537) | Tribune (`Centurion`) | 2 × Lucero Mk I (`Angelito Mk I`, class 5, 4.00/s), 1 × Lucero Mk II Turret (`Angelito Mk II Turret`, class 7, 4.00/s) |
| [`Bw02_suprise_co_elite_12`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2131) | (10864, 0, 5936) / (0, 0, 0) | none | Far Post | (18551, 50, -4029) | Tribune (`Centurion`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2138) | (-2853, 0, 4881) / (0, 0, 0) | none | Slow Kettle | (4834, 50, -5084) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_2`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2146) | (-4224, 0, -2205) / (0, 0, 0) | none | North Peg | (3463, 50, -12170) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_3`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2154) | (2732, 0, 2222) / (0, 0, 0) | `SECRET_rh_bw_elite_bw02b` | Paid Twice | (10419, 50, -7743) | Estoc (`Stiletto`) | 2 × Kreuzotter (`Natter`, class 5, 5.88/s), 1 × Wetterrot Turret (`Roter Blitz Turret`, class 7, 5.88/s) |
| [`Bw02_suprise_bw_elite_4`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2163) | (3356, -200, 7067) / (30, 0, 50) | none | Low Stool | (11043, -150, -2898) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_5`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2171) | (468, 0, 5408) / (0, 0, 0) | none | Bent Nail | (8155, 50, -4557) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_6`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2179) | (8049, 0, 10459) / (0, 0, 0) | `SECRET_rh_bw_elite_bw02a` | Tally Stick | (15736, 50, 494) | Estoc (`Stiletto`) | 2 × Drehwurm (`Natterturn`, class 8, 5.88/s), 1 × Kreuzotter Turret (`Natter Turret`, class 5, 5.88/s) |
| [`Bw02_suprise_bw_elite_7`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2188) | (6099, 600, 14077) / (30, 0, 10) | none | High Shelf | (13786, 650, 4112) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_8`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2195) | (4511, 0, 7368) / (50, 30, 0) | none | Wet Match | (12198, 50, -2597) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_co_elite_13`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2204) | (7089, 0, 7015) / (0, 0, 0) | none | Odd Glove | (14776, 50, -2950) | Tribune (`Centurion`) | empty hull, flight-log note |
| [`Bw02_suprise_co_elite_14`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2212) | (6075, 200, 4564) / (40, 0, 20) | none | Chalk Mark | (13762, 250, -5401) | Tribune (`Centurion`) | empty hull, flight-log note |
| [`Bw02_suprise_co_elite_15`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2221) | (4557, 0, 1425) / (0, 0, 0) | none | Left Hand | (12244, 50, -8540) | Tribune (`Centurion`) | empty hull, flight-log note |
| [`Bw02_suprise_co_elite_16`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2229) | (1857, 300, 4070) / (80, 0, 0) | none | Bell Rope | (9544, 350, -5895) | Tribune (`Centurion`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_9`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2238) | (3388, 0, 9616) / (0, 0, 0) | none | Cold Supper | (11075, 50, -349) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_10`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2246) | (1492, 0, 4528) / (60, -10, 10) | none | Heel Tap | (9179, 50, -5437) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_11`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2254) | (630, -400, 525) / (25, 9, 4) | none | Coal Scuttle | (8317, -350, -9440) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_12`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2263) | (2989, 0, -2113) / (0, 0, 0) | none | Thin Soup | (10676, 50, -12078) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_13`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2271) | (5044, -200, 236) / (20, 0, 30) | none | Hat Peg | (12731, -150, -9729) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_14`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2280) | (7149, 0, 4779) / (0, 0, 90) | none | Side Saddle | (14836, 50, -5186) | Estoc (`Stiletto`) | empty hull, flight-log note |
| [`Bw02_suprise_bw_elite_15`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW02/bw02.ini#L2289) | (8936, 0, 5543) / (0, 0, 0) | `- |` | Last Rung | (16623, 50, -4422) | Estoc (`Stiletto`) | empty hull, flight-log note |

## Rift-41 wrecks

The retail EW03 chart holds two `suprise_` hulls, both with loadouts. [Retail chart, wreck objects](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/EW03/ew03.ini#L1910-L1928) · [Retail star, bases, holes and zones](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/EW03/ew03.ini#L109-L312) · [Fighter loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L8220-L8226) · [Freighter loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L6162-L6171) · [Published salvage guide](https://fl-guide.de/systems.php?id=40&lang=en_US)

The game's Rift-41 had no surveyed chart either. The translation is game = retail + (−10913, 50, −5422). It puts the retail position of the freeport (10739, 0, 6042) on the existing berth at (−174, 50, 620). The Corsair base and the four jump holes move to their retail positions under it. The base identities come from the sectors in the game's port table: the object at negative x is in column D and the one at positive x in column E. The retail neutron star, its 7 km lethal sphere and the two minefields are not in the game. The freighter lies 7,016 m from the centre of that lethal sphere in the retail chart, just outside it. In the game it is 6.2 km above the surface of the large world under the plane and outside the generated radiation zone.

Hulls: `suprise_bw_elite2` is the `Sabre` model, as in the Hollow Dawn graves. `suprise_br_freighter` is the `Clydesdale` model, as in Drift-37 and Hollow Lantern.

| Retail model | Class | Refire | Hull damage | Muzzle speed | Registry item (shown name) | Tier | Rate | Damage | Muzzle speed |
|-|-|-|-|-|-|-|-|-|-|
| `special_gun15` | 10 | 0.5 s | 978 | 600.3 | `ARCHANGEL` (NINTH CHOIR) | 10 | 2.00/s | 104 | 685 |
| `co_gun01_mark03` | 3 | 0.12 s | 22.4 | 750 | `Heavy Starbeam` (Long-barrel Lucent) | 3 | 8.33/s | 9 | 760 |
| `co_turret01_mark03` | 7 | 0.12 s | 62.7 | 700 | `Flashpoint Turret` (Strikewick Turret) | 7 | 8.33/s | 17 | 700 |
| `missile03_mark04` with 10 `missile03_mark04_ammo` | 10 | 1 s | not read | 30.3 | fixed launcher, 10 Null Letter warheads | | | | |

`special_gun15` had been the open question. The registry holds fifteen class-10 prototypes, one for each retail `special_gun`. Thirteen were already placed by earlier wreck work, which left `ARCHANGEL` and `BLUE BLAZE` for `special_gun08` and `special_gun15`. The published guide lists two of the first on the Rift-41 fighter and two of the second in Veil-17. The registry's `ARCHANGEL` also has the retail class and the retail 0.5 s refire, and `BLUE BLAZE` does not. The retail display name itself was not read from the resource DLL. The registry gives all fifteen prototypes a synthetic damage and a 685 m/s muzzle speed. The retail 978 hull damage and 600.3 m/s are not reproduced by any of them.

The fighter's launcher stays on the hull, as on the Rift-11 hunter, and its ten rounds are recovered as Null Letter warheads. The freighter gives two forward guns, four turrets and twenty diamonds, as the loadout lists. The older Drift-37 and Hollow Lantern freighters carry the same retail loadout and give two turrets. That difference was found here and not changed.

| Retail object | Retail fix and rotation | Retail loadout | Game wreck | Game fix | Hull | Recovered |
|-|-|-|-|-|-|-|
| [`Ew03_suprise_bw_elite2_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/EW03/ew03.ini#L1910) | (-13446, 100, -7547) / (-20, 30, 20) | `SECRET_rh_bw_elite2_ew03` | Lamplighter | (-24359, 150, -12969) | Backsword (`Sabre`) | 2 × NINTH CHOIR (`ARCHANGEL`, class 10, 2.00/s), 10 × Null Letter warheads |
| [`Ew03_suprise_br_freighter_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/EW03/ew03.ini#L1920) | (-115, -100, -6826) / (40, -60, 30) | `SECRET_co_br_freighter_ew03` | Slow Dowry | (-11028, -50, -12248) | Cleveland Bay (`Clydesdale`) | 2 × Long-barrel Lucent (`Heavy Starbeam`, class 3, 8.33/s), 4 × Strikewick Turret (`Flashpoint Turret`, class 7, 8.33/s), 20 × Diamonds |

### Frontier mining census

On December 4 `scripts/research/mining-census.mjs` read every pinned system chart and the field files they name. The charts hold 74 lootable zones: 39 in the frontier systems and 35 in house systems. No Kusari chart has one. Each zone names a commodity, a yield range for mobile rocks, a difficulty and a yield for static rock, which is zero in every frontier zone. The field file gives the number of mobile rocks around the pilot, their placement radius and their top speed. [Rift-3 chart](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW01/bw01.ini) [Rift-3 field file](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/ASTEROIDS/bw01_burgess_ice_crystal_field.ini)

All 39 frontier zones are now minable fields. A mobile rock is loaded one time in the difficulty figure, as in Rift-11, and a loaded rock yields a number drawn evenly from the charted range. The difficulty reading comes from the Rift-11 work and is not confirmed against the engine. Six zones were already in flight through the Rift-7, Rift-11 and Hollow Dusk code. The other 33 come from one table in `src/frontier-mining.js`.

| Chart | System | Fields | Commodity (yield at difficulty) |
|-|-|-|-|
| Bw01 | Rift-3 | 5 | Water (1 at 10; 1 at 10; 1 at 2), Hydrocarbons (1 at 3; 1 at 4) |
| Bw03 | Rift-7 | 4 | Copper (1 at 3; 1 at 2; 8 to 12 at 2), Silver (1 at 2), existing seams |
| Bw04 | Rift-11 | 1 | Diamonds (1 at 6), existing belt |
| Bw05 | Veil-13 | 2 | Scrap Metal (1 at 2; 1 at 2) |
| Bw08 | Drift-23 | 4 | Niobium (1 at 4) three times, Beryllium (1 at 4) |
| Bw09 | Drift-29 | 7 | Oxygen (1 at 2) four times, Hydrocarbons (1 at 3), Water (1 at 4; 1 at 2) |
| Bw10 | Drift-31 | 1 | Water (1 at 2) |
| Ew01 | Drift-37 | 3 | Niobium (1 at 2), Water (4 to 10 at 10; 1 at 5) |
| Ew02 | Hollow Dusk | 1 | Alien Organisms (1 at 2), existing drift |
| Ew04 | Hollow Lantern | 3 | Alien Organisms (1 at 10; 1 at 10), Artifacts (1 at 20) |
| Hi01 | Hollow Dawn | 1 | Scrap Metal (1 at 4) |
| Hi02 | Hollow Crown | 2 | Artifacts (1 at 4), Scrap Metal (3 to 7 at 2) |
| Iw03 | Wayfarer | 2 | Water (1 at 4; 1 at 10) |
| Iw04 | Solstice | 3 | Water (1 at 10) three times |

Solstice flies a generated layout, so its three fields are carried by one translation that puts the outlaw base at its charted fix. The scrap field at the Hollow Crown yard is carried by the yard, because the enlarged world covers the charted fix. Every other field stands at the charted coordinates.

Five house zones are also in the table, because Scholar’s Reach (3), Greyhaven (1) and Eisenmark (1) already fly surveyed charts. The 30 other house zones are in systems with generated layouts and are listed in [the tracker](TASKS.md).

The older fields still give ore from static rock, which the charts do not. That difference is open.

### Frontier weapon platforms

“Patrol batteries at the frontier crossings” is read here as the fixed weapon platforms that guard jump holes, gates and bases in the frontier systems, with the patrol-path flights between them. On December 4 `scripts/research/platform-census.mjs` listed every such platform in the frontier charts with its loadout. [Solar loadouts](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/loadouts.ini) [Solar archetypes](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/solararch.ini) [Weapons](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini)

Every rock platform carries one or two of the same gun: 131.8 hull damage, a 0.5 second refire, 1,222.2 m/s and a 0.9 second life. The game fires it at 13.18 damage with a 1,100 m reach, as the Rift-11 watches do. The hull is 1,600 points times the loadout’s armour multiplier, divided by ten on the same scale.

| Chart | System | Charted | Owner | Guns | Armour multiplier | Game hull | In flight |
|-|-|-|-|-|-|-|-|
| Bw02 | Rift-5 | 25 | 12 and 13 on two sides | 2 | 7.698679 | 1,231.79 | 25, added |
| Bw04 | Rift-11 | 3 | outlaws | 1 | 7.698679 | 1,231.79 | 3, existing |
| Bw08 | Drift-23 | 10 | 7 company, 3 outlaw | 8 and 2 | 6.580067 and 7.698679 | 1,052.81 and 1,231.79 | 10 at 520, open |
| Ew02 | Hollow Dusk | 2 | outlaws | 2 | 14.426456 | 2,308.23 | 2, hull corrected from 680 |
| Ew03 | Rift-41 | 3 | outlaws | 1 | 14.426456 | 2,308.23 | none, open |
| Hi01 | Hollow Dawn | 4 | outlaws | 1 | 14.426456 | 2,308.23 | 4, added |
| Hi02 | Hollow Crown | 4 | outlaws | 2 | 14.426456 | 2,308.23 | 4, added |
| Iw01 | Far Passage | 2 | Unioners | 2 | 7.698679 | 1,231.79 | 2 near the miners’ berth |
| Iw02 | Northwake | 6 | 3 and 3 | 2 | 7.698679 | 1,231.79 | none, open |
| Iw03 | Wayfarer | 3 | outlaws | 2 | 4.1084 | 657.34 | 3 at 520, open |
| Iw05 | Aster | 2 | outlaws | 1 | 4.1084 | 657.34 | none, open |
| Iw06 | Lens Reach | 6 | 3 and 3 | 2 | 4.1084 | 657.34 | none, open |

The other frontier charts hold no weapon platform. Rift-5 flies a generated layout, so its 25 platforms are carried by one translation that centres the two outlaw bases on their charted midpoint. Hollow Crown’s four keep their charted offsets from the two jump holes they guard, and one is lifted 132 m clear of the enlarged world. Hollow Dawn’s four stand at the charted coordinates.

The patrol-path comparison is not done. The census script prints each chart’s path labels and how many carry a combat encounter, from 2 in Hollow Dusk to 14 in Rift-7 and none in the two uncharted systems.

### The four independent systems

Far Passage uses the Iw01 station, gate and hole coordinates on the flight chart. One shared translation keeps the freeport on its existing berth. Six physical relays lead from the southern gate to the freeport and seven from the northern gate. The Unioners defend their own base about 43 km away. The Hawk wreck Thumbprint sits another 19 km south of their berth and 1 km above the plane. It has the two fitted particle guns from its source equipment record. Older mid-flight saves and active contracts on the generated chart retain that chart until the next eligible visit. The source chart also describes a sun, wreck interference and three connected industrial domes near the freeport. These remain future work. [Original system chart](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/IW01/iw01.ini) · [Original ship loadouts](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini)

Bering and Hudson share one set of jump links, and so do Kepler and Galileo, so the link match left the retail charts Iw01, Iw02, Iw05 and Iw06 unpaired. Their bases settle it. Each retail base position was converted to a chart cell (34,000 m divided by the system's `NavMapScale` of 2 per cell) and compared with the cell the game's base survey gives each port.

| Retail chart | Retail bases (archetype, cell) | Game system | Game survey cells | Retail wrecks |
|-|-|-|-|-|
| Iw01 | freeport F5, rock base C5 | Bering (Far Passage) | F4, C5 | 1 |
| Iw02 | rock bases F3 and F5 | Hudson (Northwake) | E3, E5 | 0 |
| Iw05 | freeport D4, fragment base B6 | Kepler (Aster) | D4, B6 | 3 |
| Iw06 | fragment bases B3 and C6 | Galileo (Lens Reach) | B2, C6 | 2 |

Iw01 and Iw05 are also the only two with a freeport, as Bering and Kepler are in the game. The Iw02 chart names its fields Wrangell and Sitka, which fits the game's Hudson ports. Cells differ by one where a base sits within a few hundred metres of a cell edge. `scripts/research/wreck-census.mjs` now seeds these four pairs and maps all 47 charts. [System charts](https://github.com/Makeshift/freelancer_binis/tree/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS) · [Universe index](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/universe.ini)

### Overlapping population volumes

The rule the retail engine uses when population volumes overlap is not confirmed. The game keeps its smallest-containing-volume rule. Four modding forum threads were read on December 4 and they disagree.

- One poster says of `sort`: “Higher the value, higher the precidence. Used to determine priority of overlapping zones.” Another in the same thread says “the smaller the number the more ‘important’ the zone is”. [Thread](https://the-starport.com/forums/post/22199)
- A second thread quotes the first poster saying the opposite: “The lower the sort value, the higher the priority.” A question there, whether only the smaller zone’s encounters spawn, has no reply. [Thread](https://the-starport.com/forums/post/21147)
- A poster who works from the disassembly writes “toughness is not used in zones, so one more thing to forget about (sort, too)”, and that the spawner “takes overlapping paths/tradelanes into account, summing all the relief times”. He gives the chance of another spawn as “(density - ships) / repop_time” on a three-second population heartbeat, and adds that he “only tested that in a non-overlapping zone”. [Thread](https://the-starport.com/forums/post/65132)

The chart data does not settle it either. Ambient volumes carry sort 50 in Bw04 and Iw03 and sort 1 in Hi01 and Ew02, so `sort` is not a consistent priority across systems. `population_additive = false` appears 122 times, in the four systems examined only on ambient or belt volumes.

The best-informed source suggests every containing volume contributes and `sort` is ignored. Nobody has shown it for overlapping volumes, so the item stays open. A test in the retail game, or a reading of the population code in `Content.dll`, would settle it.


## Veil-17 wrecks

The retail BW06 chart holds two `suprise_` hulls, both with loadouts. [Retail chart, wreck objects](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW06/bw06.ini#L1694-L1712) · [Retail base, holes and gate](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW06/bw06.ini#L213-L376) · [Freighter loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L6060-L6069) · [Hunter loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L7881-L7887) · [Wreck loot fuse](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/FX/fuse_suprise_solar.ini#L1-L123) · [Wreck archetypes](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/solararch.ini)

No wreck flew in Veil-17 before, so nothing was migrated. The game's Veil-17 had no surveyed chart, no lanes, no hazard zone and no story or contract content at a fixed position. It is the one system of this group where the ports move, as in Rift-5. The translation is game = retail + (12200, 50, 13028). It puts the retail position of the research depot (−12374, 0, −12408) on the existing berth at (−174, 50, 620). The three jump holes and the gate move to their retail positions under it, with the retail yaw. The hunter therefore lies 3.5 km from the Hollow Lantern hole, as in the chart. The retail freighter lies 7.6 km from the dockable water world. The game shows that world only as the large body under the plane, so the freighter is in open space, 12 km from its surface.

Hulls: `suprise_li_freighter` is the `Rhino` model and `suprise_bh_elite2` is the `Hammerhead` model, as in Rift-11.

| Retail model | Class | Refire | Hull damage | Muzzle speed | Registry item (shown name) | Tier | Rate | Damage | Muzzle speed |
|-|-|-|-|-|-|-|-|-|-|
| [`co_gun01_mark03`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L17589) | 3 | 0.12 s | 22.4 | 750 | `Heavy Starbeam` (Long-barrel Lucent) | 3 | 8.33/s | 9 | 760 |
| [`co_turret01_mark02`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L18012) | 3 | 0.12 s | 22.4 | 700 | `Adv. Starbeam Turret` (Tuned Lucent Turret) | 3 | 8.33/s | 9 | 700 |
| [`special_gun08`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L20243) | 10 | 0.5 s | 1075.8 | 600.3 | `BLUE BLAZE` (COBALT MATCH) | 10 | 2.00/s | 105 | 685 |
| [`gd_bh_turret01_mark01`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L7619) | 2 | 0.12 s | 20.4 | 750 | `Gunslinger Mk I Turret` (Long Draw Mk I Turret) | 2 | 8.33/s | 7 | 750 |

`special_gun08` is paired with `BLUE BLAZE` for the reason given under Rift-41: it was the last prototype without a wreck, and the published guide puts that gun here. The registry gave it 4.00 shots a second. The retail line is `refire_delay = 0.500000`, so its rate is now 2.00/s. Its damage per second is unchanged (53 × 4 became 105 × 2). The registry still gives nine other prototypes a rate that differs from their retail model. Those were not changed here. The retail 1075.8 hull damage and 600.3 m/s are not reproduced.

The shared loot fuse drops `HpWeapon01` to `HpWeapon05`, `HpTurret01` to `HpTurret06`, the mine, countermeasure, disruptor and torpedo mounts, `HpCargo01` to `HpCargo04` and the cargo. The freighter therefore gives all five turrets. The hunter's launcher stays on the hull and its ten rounds are recovered as Null Letter warheads, as on the Rift-11 and Rift-41 hunters.

| Retail object | Retail fix and rotation | Retail loadout | Game wreck | Game fix | Hull | Recovered |
|-|-|-|-|-|-|-|
| [`Bw06_suprise_li_freighter_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW06/bw06.ini#L1694) | (20785, 0, -2621) / (40, 0, 20) | [`SECRET_co_li_freighter_bw06`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L6060-L6069) | Brood Hen | (32985, 50, 10407) | Broadback (`Rhino`) | 2 × Long-barrel Lucent (`Heavy Starbeam`, class 3, 8.33/s), 5 × Tuned Lucent Turret (`Adv. Starbeam Turret`, class 3, 8.33/s), 20 × Alien Organisms |
| [`Bw06_suprise_bh_elite2_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW06/bw06.ini#L1704) | (13065, 0, 16750) / (143, 10, 57) | [`SECRET_bh_bh_elite2_bw06`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L7881-L7887) | Strike Plate | (25265, 50, 29778) | Mako (`Hammerhead`) | 2 × COBALT MATCH (`BLUE BLAZE`, class 10, 2.00/s), 1 × Long Draw Mk I Turret (`Gunslinger Mk I Turret`, class 2, 8.33/s), 10 × Null Letter warheads |

## Veil-19 wrecks

The retail BW07 chart holds three `suprise_` hulls, all with loadouts. [Retail chart, wreck objects](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW07/bw07.ini#L2983-L3011) · [Retail liner](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW07/bw07.ini#L229) · [Outcast-armed fighter](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L5205-L5210) · [Gas miner fighter](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L8973-L8977) · [Corsair fighter](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L7408-L7413)

No wreck flew in Veil-19 before. The system is generated, but it carries an authored gas pocket at a fixed position beside the berth and a second station, so no port moves. The translation is game = retail + (−460, 50, −16392). It puts the retail position of the liner (286, 0, 17012) on the existing berth. Each wreck keeps its retail offset from the liner and from nothing else. The nearest lies 20 km from the berth. The closest any comes to the large body under the plane is 5.3 km above its surface.

Hulls: `suprise_bw_elite` is `Stiletto`, `suprise_ge_fighter5` is `Falcon` and `suprise_co_elite` is `Centurion`, all as in Rift-11.

| Retail model | Class | Refire | Hull damage | Muzzle speed | Registry item (shown name) | Tier | Rate | Damage | Muzzle speed |
|-|-|-|-|-|-|-|-|-|-|
| [`fc_ou_gun01_mark04`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L2985) | 8 | 0.33 s | 424 | 700 | `Wyrm Type 1` (Tidecoil Type 1) | 8 | 3.03/s | 54 | 700 |
| [`fc_ou_turret01_mark01`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L3309) | 4 | 0.25 s | 94.8 | 701.8 | `Dragoon Type 1 Turret` (Red Spur Type 1 Turret) | 4 | 4.00/s | 24.4 | 701.8 |
| [`gd_gm_gun01_mark02`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L4761) | 7 | 0.12 s | 104.6 | 750 | `Sunblast B` (Solar Flare B) | 7 | 8.33/s | 17 | 750 |
| [`gd_gm_turret01_mark02`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L4949) | 8 | 0.12 s | 159 | 700 | `Skyblast A Turret` (Cloudburst A Turret) | 8 | 8.33/s | 19 | 700 |
| [`fc_c_gun01_mark02`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L3637) | 6 | 0.25 s | 158.1 | 600 | `Angelito Mk II` (Lucero Mk II) | 6 | 4.00/s | 30 | 600 |
| [`fc_c_turret01_mark01`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L3962) | 5 | 0.25 s | 121.2 | 700 | `Angelito Mk I Turret` (Lucero Mk I Turret) | 5 | 4.00/s | 26 | 700 |

The registry listed `Wyrm Type 1` and `Wyrm Type 2` at 3.3 shots a second. The retail lines for `fc_ou_gun01_mark04` and `fc_ou_gun01_mark05` are both `refire_delay = 0.330000`, which is 3.03/s, the figure the registry already uses for the three lighter guns of that family. Both are now 3.03/s. The registry computes damage from a fixed power budget, so their damage per shot rose from 49 to 54 and from 57 to 62. `Luger Type B`, `Luger Type C` and `Adv. Eliminator` are also listed at 3.3. Their retail models were not read.

The gas miner fighter's turret is class 8 and its guns are class 7. The registry's turret catalogue tags `Skyblast A Turret` with that retail family and class.

| Retail object | Retail fix and rotation | Retail loadout | Game wreck | Game fix | Hull | Recovered |
|-|-|-|-|-|-|-|
| [`Bw07_suprise_bw_elite_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW07/bw07.ini#L2983) | (-15952, 200, -21049) / (45, 0, 30) | [`SECRET_ou_bw_elite_bw07`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L5205-L5210) | Garden Gate | (-16412, 250, -37441) | Estoc (`Stiletto`) | 2 × Tidecoil Type 1 (`Wyrm Type 1`, class 8, 3.03/s), 1 × Red Spur Type 1 Turret (`Dragoon Type 1 Turret`, class 4, 4.00/s), 20 × Nightbloom (`Cardamine`) |
| [`Bw07_suprise_ge_fighter5_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW07/bw07.ini#L2993) | (8672, 0, -24758) / (40, 35, -30) | [`SECRET_gm_ge_fighter5_bw07`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L8973-L8977) | Gauge Glass | (8212, 50, -41150) | Goshawk (`Falcon`) | 2 × Solar Flare B (`Sunblast B`, class 7, 8.33/s), 1 × Cloudburst A Turret (`Skyblast A Turret`, class 8, 8.33/s) |
| [`Bw07_suprise_co_elite_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW07/bw07.ini#L3003) | (20803, 0, 20244) / (30, 0, 30) | [`SECRET_c_co_elite_bw07`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L7408-L7413) | Spade Work | (20343, 50, 3852) | Tribune (`Centurion`) | 2 × Lucero Mk II (`Angelito Mk II`, class 6, 4.00/s), 1 × Lucero Mk I Turret (`Angelito Mk I Turret`, class 5, 4.00/s), 20 × Artifacts |

## Drift-23 patrols

The Drift-23 survey uses the retail Tau-23 coordinate system. Four patrols cover seventeen cylinders with a 750 m radius. The Warrant Guild’s six-leg eastern circuit passes the Drift-29 and Azure Coast holes. Three Castaway patrols leave Verdant Gate Station (retail Cali). The approach to Indigo Gate Station (retail Java) reverses at each end of its two-leg run. The construction patrol flies legs 1–4 and returns along leg 1. The mining patrol flies legs 1–5 and returns along legs 2 and 1. Repeated traversals share the physical cylinder’s population timer. Six mining and industrial patrol routes and the system’s trade flights remain open. [Guild path records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW08/bw08.ini#L907-L1056) · [Outcast path records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW08/bw08.ini#L1375-L1649)

Each occupied cylinder rolls after 90 seconds of pilot presence, with a 30-second relief interval in a hostile encounter. Hunters have a 40% roll for a leader and one or two escorts. Outcasts have a 29% roll for a leader and two or three escorts. The formation enters under cruise. Its first two wing ships fly 45 m to either side and 14 m behind the leader. A fourth ship takes the next port slot, 90 m to the side and 26 m aft. The chart allows one patrol leader in a cylinder, with a local battle cap of four ships. [Guild encounter](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/ENCOUNTERS/patrolp_bh_assault.ini) · [Outcast encounter](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/ENCOUNTERS/patrolp_assault.ini) · [Guild formation](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/formations.ini#L479-L487) · [Pirate formation](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/formations.ini#L545-L553)

The D11 leader and D10 escorts use the same package within each faction. Each Barracuda carries five Winchester Mk II guns, one Mk I, a Gunslinger Mk I turret and five mines. Each Stiletto carries three Dragoon Type 3 and two Type 2 guns, a Dragoon Type 1 turret, eight Javelin missiles and twenty mines. Both packages carry five cruise disruptor rounds and twenty countermeasures. Patrols use the existing Rook flight and combat AI. [Hunter assignments](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/npcships.ini#L1126-L1143) · [Hunter equipment](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L7701-L7722) · [Outcast assignments](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/npcships.ini#L892-L909) · [Outcast equipment](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L4929-L4951)

## Drift-23 wrecks

The retail BW08 chart holds two `suprise_` hulls, both with loadouts. [Retail chart, wreck objects](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW08/bw08.ini#L2226-L2244) · [Hunter loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L7740-L7750) · [Train loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L1245-L1260)

The census pairing table had shown a one against Drift-23. That column was the chart's lootable asteroid fields. A new pilot finds no wreck in Drift-23, the old wreck registry has no entry for it, and no fixed story wreck is placed there, so nothing was migrated. The game's surveyed chart of the system (`src/verdant-gate.js`) is already in retail coordinates: the three stations, three holes and the gate are at their chart positions. The offset is zero and no port is listed. The table needs the pilot's `verdantSurvey` flag, because a pilot without it flies the older chart. The campaign flies here in its expedition chapters. Those are before chapter 13, when the wreck rule does not yet apply.

The hunter lies a kilometre under the plane inside the first of the three mine banks, 1.2 km from the nearest mine, and the train lies 1.7 km from one. Both are inside the system-wide radiation barrier at its background dose. That is where the chart puts them.

Hulls: `suprise_bh_elite` is the `Barracuda` model, the hull the Warrant Guild patrol flies in Rift-7. `suprise_ge_train` is the `Train` model at the scale of the Rift-7 train wreck.

| Retail model | Class | Refire | Hull damage | Muzzle speed | Registry item (shown name) | Tier | Rate | Damage | Muzzle speed |
|-|-|-|-|-|-|-|-|-|-|
| [`gd_bh_gun01_mark04`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L7243) | 7 | 0.12 s | 69.7 | 700.4 | `Winchester Mk II` (Bitter Creek Mk II) | 7 | 8.33/s | 17 | 760 |
| [`gd_bh_turret01_mark01`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L7619) | 2 | 0.12 s | 20.4 | 750 | `Gunslinger Mk I Turret` (Long Draw Mk I Turret) | 2 | 8.33/s | 7 | 750 |

The train's six turrets are `co_train_turret01_mark01`, which the equipment file marks `lootable = false`. It gives its four cargo pods of 4, 6, 3 and 2 beryllium, stored and saved separately as on the Rift-7 train. The hunter also carries a cruise disruptor with five rounds, a mine dropper with five mines and a countermeasure dropper with twenty flares. Deep Pocket now releases three selectable fittings and three separate magazines. All three retail fittings are marked lootable. The basic countermeasure diverts at 70%, matching Spangle. [Weapon equipment](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini) · [Countermeasure and dropper](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/misc_equip.ini#L509-L553)

| Retail object | Retail fix and rotation | Retail loadout | Game wreck | Game fix | Hull | Recovered |
|-|-|-|-|-|-|-|
| [`Bw08_suprise_bh_elite_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW08/bw08.ini#L2226) | (7302, -1000, 10479) / (45, 0, 50) | [`SECRET_bh_bh_elite_bw08`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L7740-L7750) | Deep Pocket | (7302, -1000, 10479) | Cutlassfish (`Barracuda`) | 2 × Bitter Creek Mk II (`Winchester Mk II`, class 7, 8.33/s), 1 × Long Draw Mk I Turret (`Gunslinger Mk I Turret`, class 2, 8.33/s), Yellowjacket and 5 disruptor rounds, Mooring and 5 mines, Spangle and 20 decoys |
| [`Bw08_suprise_ge_train_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW08/bw08.ini#L2236) | (21340, 0, 22673) / (30, 0, 20) | [`SECRET_train_bw08`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L1245-L1260) | Milk Run | (21340, 0, 22673) | freight train | 15 × Beryllium in pods of 4, 6, 3 and 2 |

## Drift-31 wrecks

The retail BW10 chart holds two `suprise_` hulls, both with loadouts. [Retail chart, wreck objects](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW10/bw10.ini#L2895-L2913) · [Freighter loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L6072-L6081) · [Fighter loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L342-L347)

No wreck flew in Drift-31 before. The game's surveyed chart (`src/cedar-hollow.js`) is already in retail coordinates, so the offset is zero and no port is listed. The table needs the `cedarSurvey` flag. The campaign's escape through this system is before chapter 13. Both wrecks lie inside the ice shelf. The test flies to each and checks that the ice seeded around the pilot leaves the hull clear.

Hulls: `suprise_li_freighter` is `Rhino`. The chart object is `suprise_ge_fighter4` and its loadout names `ge_fighter2`. The visible hull follows the chart object, which is the `Hawk` model.

| Retail model | Class | Refire | Hull damage | Muzzle speed | Registry item (shown name) | Tier | Rate | Damage | Muzzle speed |
|-|-|-|-|-|-|-|-|-|-|
| [`co_gun01_mark03`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L17589) | 3 | 0.12 s | 22.4 | 750 | `Heavy Starbeam` (Long-barrel Lucent) | 3 | 8.33/s | 9 | 760 |
| [`co_turret01_mark02`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L18012) | 3 | 0.12 s | 22.4 | 700 | `Adv. Starbeam Turret` (Tuned Lucent Turret) | 3 | 8.33/s | 9 | 700 |
| [`fc_g_gun01_mark04`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L9969) | 6 | 0.17 s | 87.8 | 750 | `Suncannon B` (Summer Arc B) | 6 | 5.88/s | 21 | 750 |

The fighter releases its Spangle dispenser and twenty decoys. A pilot who already emptied the gun cradle keeps both gun claims when returning for the flare rack.

| Retail object | Retail fix and rotation | Retail loadout | Game wreck | Game fix | Hull | Recovered |
|-|-|-|-|-|-|-|
| [`Bw10_suprise_li_freighter_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW10/bw10.ini#L2895) | (-2591, 0, -15716) / (30, 0, 20) | [`SECRET_co_li_freighter_bw10`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L6072-L6081) | Site Hut | (-2591, 0, -15716) | Broadback (`Rhino`) | 2 × Long-barrel Lucent (`Heavy Starbeam`, class 3, 8.33/s), 5 × Tuned Lucent Turret (`Adv. Starbeam Turret`, class 3, 8.33/s), 20 × Construction Machinery |
| [`Bw10_suprise_ge_fighter4_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW10/bw10.ini#L2905) | (-10213, 0, -28016) / (30, 30, 20) | [`SECRET_g_ge_fighter2_bw10`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L342-L347) | Pressed Flower | (-10213, 0, -28016) | Shrike (`Hawk`) | 2 × Summer Arc B (`Suncannon B`, class 6, 5.88/s), Spangle dispenser and 20 decoys |

## Copperfield wrecks

The retail RH03 chart holds five `suprise_` hulls, all with loadouts. [Retail chart, wreck objects](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH03/rh03.ini#L3466-L3514) · [Retail stations](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH03/rh03.ini#L1270-L1395) · [Patrol fighters](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L1219-L1228) · [Hessian fighter](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L5175-L5180) · [Armoured transport](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L1120-L1131) · [Transport](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L1067-L1077)

No wreck flew in Copperfield before. The system is generated, with four stations, two worlds, five gates and holes and two lane rings within 2.5 km of the berth. It is a house system that pilots cross early and often, and the retail chart is 180 km wide with a lane network the game does not have here. No port moves. The translation is game = retail + (41203, 50, 37199). It puts the retail position of the small station (−41377, 0, −36579) on the existing berth. The station was identified by elimination: the chart's other bases are two worlds, a depot and two border stations. The game's port table also puts it in sector C3, which fits. The wrecks keep their retail offset from that station only, and lie 78 to 120 km from the berth.

The campaign names no step in Copperfield, so no campaign mission flies here. The chapter rule is kept. With no port moving, a contract in the system does not hold the wrecks back, and the test checks that every station, gate, hole and world is where it was.

Hulls: `suprise_rh_fighter` is the `Banshee` model. `suprise_ge_armored` is `Armored Transport` at the Rift-7 scale. `suprise_transport` is the `Transport` model at the same scale. `suprise_bw_elite` is `Stiletto`.

| Retail model | Class | Refire | Hull damage | Muzzle speed | Registry item (shown name) | Tier | Rate | Damage | Muzzle speed |
|-|-|-|-|-|-|-|-|-|-|
| [`rh_gun01_mark02`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L15431) | 7 | 0.17 s | 92.9 | 700 | `StealthBlade Mk II` (Veilklinge Mk II) | 7 | 5.88/s | 24 | 700 |
| [`rh_gun01_mark01`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L15384) | 6 | 0.17 s | 70.3 | 700 | `Stealthblade Mk I` (Veilklinge Mk I) | 6 | 5.88/s | 21 | 700 |
| [`co_turret01_mark01`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L17965) | 1 | 0.12 s | 14.7 | 700 | `Starbeam Turret` (Lucent Turret) | 1 | 8.33/s | 6 | 700 |
| [`fc_rh_gun01_mark01`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L7948) | 5 | 0.17 s | 53.9 | 750 | `Natter` (Kreuzotter) | 5 | 5.88/s | 18 | 760 |
| [`fc_rh_turret01_mark01`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L8136) | 5 | 0.17 s | 53.9 | 700 | `Natter Turret` (Kreuzotter Turret) | 5 | 5.88/s | 18 | 700 |

The armoured transport fits nine turrets. The loot fuse drops `HpTurret01` to `HpTurret06`, so it gives six, as the Rift-7 armoured transport does. The plain transport's five turrets are `co_transport_turret01_mark01` and `co_transport_turret02_mark01` on `HpTurret_U` mounts, marked `lootable = false` and outside the fuse. It gives its two pods of ten luxury food as one lot of twenty.

| Retail object | Retail fix and rotation | Retail loadout | Game wreck | Game fix | Hull | Recovered |
|-|-|-|-|-|-|-|
| [`Rh03_suprise_rh_fighter_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH03/rh03.ini#L3466) | (-28557, 500, 42245) / (30, 45, 50) | [`SECRET_rh_p_rh_fighter_rh03b`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L1225-L1228) | Beat Book | (12646, 550, 79444) | Nachtwind (`Banshee`) | 2 × Veilklinge Mk II (`StealthBlade Mk II`, class 7, 5.88/s) |
| [`Rh03_suprise_rh_fighter_2`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH03/rh03.ini#L3476) | (-27468, 2000, 40234) / (20, 60, 40) | [`SECRET_rh_p_rh_fighter_rh03a`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L1219-L1222) | Whistle Cord | (13735, 2050, 77433) | Nachtwind (`Banshee`) | 2 × Veilklinge Mk I (`Stealthblade Mk I`, class 6, 5.88/s) |
| [`Rh03_suprise_ge_armored_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH03/rh03.ini#L3486) | (62235, -1000, 11231) / (30, 45, 70) | [`SECRET_armored_rh03`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L1120-L1131) | Hat Box | (103438, -950, 48430) | armoured transport | 6 × Lucent Turret (`Starbeam Turret`, class 1, 8.33/s), 10 × Luxury Consumer Goods |
| [`Rh03_suprise_bw_elite_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH03/rh03.ini#L3496) | (-51484, 0, 52389) / (-56, 61, 118) | [`SECRET_rh_bw_elite_rh03`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L5175-L5180) | Oiled Rag | (-10281, 50, 89588) | Estoc (`Stiletto`) | 2 × Kreuzotter (`Natter`, class 5, 5.88/s), 1 × Kreuzotter Turret (`Natter Turret`, class 5, 5.88/s), 20 × Light Arms |
| [`Rh03_suprise_transport_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH03/rh03.ini#L3506) | (77324, 0, -19531) / (20, 0, 30) | [`SECRET_transport_rh03`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L1067-L1077) | Cold Buffet | (118527, 50, 17668) | transport | 20 × Luxury Food |

## Ashenwald wrecks

The retail RH05 chart holds one `suprise_` hull, with a loadout. [Retail chart, wreck object](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH05/rh05.ini#L3315-L3323) · [Retail shipping station](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH05/rh05.ini#L935) · [Freighter loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L6458-L6466)

No wreck flew in Ashenwald before. It is generated like Copperfield, with four stations and two lane rings by the berth, and no port moves for the same reasons. The translation is game = retail + (19458, 50, −18863). It puts the retail position of the shipping station (−19632, 0, 19483) on the existing berth. The chart's four stations are a border station, a mining station, a rock base and a shipping station. The game's port table puts its main base in sector C6, the mining station in F4, the rock base in D3 and the border station in E6. Only the shipping station, at negative x and positive z, fits C6. The campaign names no step in Ashenwald.

The hull `suprise_rh_freighter` is the `Humpback` model.

| Retail model | Class | Refire | Hull damage | Muzzle speed | Registry item (shown name) | Tier | Rate | Damage | Muzzle speed |
|-|-|-|-|-|-|-|-|-|-|
| [`co_gun01_mark02`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L17542) | 2 | 0.12 s | 18.4 | 750 | `Adv. Starbeam` (Tuned Lucent) | 2 | 8.33/s | 7 | 760 |
| [`co_turret01_mark02`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L18012) | 3 | 0.12 s | 22.4 | 700 | `Adv. Starbeam Turret` (Tuned Lucent Turret) | 3 | 8.33/s | 9 | 700 |

| Retail object | Retail fix and rotation | Retail loadout | Game wreck | Game fix | Hull | Recovered |
|-|-|-|-|-|-|-|
| [`Rh05_suprise_rh_freighter_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH05/rh05.ini#L3315) | (-6314, 0, -31379) / (20, 0, 10) | [`SECRET_co_rh_freighter_rh05`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L6458-L6466) | Ring Finger | (13144, 50, -50242) | Eisenwal (`Humpback`) | 2 × Tuned Lucent (`Adv. Starbeam`, class 2, 8.33/s), 4 × Tuned Lucent Turret (`Adv. Starbeam Turret`, class 3, 8.33/s), 20 × Diamonds |

## Wayfarer wrecks

The retail IW03 chart holds one `suprise_` hull, with a loadout. [Retail chart, wreck object](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/IW03/iw03.ini#L2313-L2320) · [Large transport loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L1193-L1207)

No wreck flew in Wayfarer before. The game's surveyed chart (`src/wayfarer-survey.js`) is already in retail coordinates, so the offset is zero and no port is listed. The table needs the `wayfarerSurvey` flag. The campaign's three steps here are before chapter 13. The wreck is three kilometres above the plane, inside the bounds of the western ice field and 28 km from the nearest lane ring.

The game has no large transport model. The wreck uses the `Transport` model at a scale of 20 against the 15 of the plain transport. Its five turrets are the non-lootable transport turrets. It gives its four pods of 3, 2, 3 and 5 gate and lane parts as one lot of thirteen.

| Retail object | Retail fix and rotation | Retail loadout | Game wreck | Game fix | Hull | Recovered |
|-|-|-|-|-|-|-|
| [`Iw03_suprise_transport_large_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/IW03/iw03.ini#L2313) | (-25659, 3000, 38036) / (0, 0, 0) | [`SECRET_large_transport_iw03`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L1193-L1207) | Spare Ring | (-25659, 3000, 38036) | transport | 13 × Gate/Lane Parts |

## Solstice wrecks

The retail IW04 chart holds one `suprise_` hull, with a loadout. [Retail chart, wreck object](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/IW04/iw04.ini#L2279-L2287) · [Retail ice base](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/IW04/iw04.ini#L604) · [Armoured transport loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L1134-L1145)

The census pairing table had shown a three against Solstice. That was the lootable-field column. No wreck flew there before. The system is generated, with one base and four gates and holes by the berth. It has no authored content, but it is the short way between Sunward and Ironmere, and the chart's gates are 73 km apart with a lane the game does not have here. No port moves. The translation is game = retail + (−3092, 50, −23138). It puts the retail position of the ice base (2918, 0, 23758) on the existing berth. The chart's only other base is the dockable world, and the game's port table puts the ice base in sector E6, which fits. The wreck lies 33 km from the berth and two kilometres under the plane. The campaign names no step in Solstice.

| Retail model | Class | Refire | Hull damage | Muzzle speed | Registry item (shown name) | Tier | Rate | Damage | Muzzle speed |
|-|-|-|-|-|-|-|-|-|-|
| [`co_turret01_mark01`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L17965) | 1 | 0.12 s | 14.7 | 700 | `Starbeam Turret` (Lucent Turret) | 1 | 8.33/s | 6 | 700 |

Six of the nine turrets are recovered, as in Copperfield.

| Retail object | Retail fix and rotation | Retail loadout | Game wreck | Game fix | Hull | Recovered |
|-|-|-|-|-|-|-|
| [`Iw04_suprise_ge_armored_1`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/IW04/iw04.ini#L2279) | (-27337, -2000, 9704) / (10, 0, 20) | [`SECRET_armored_iw04`](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L1134-L1145) | Sinking Fund | (-30429, -1950, -13434) | armoured transport | 6 × Lucent Turret (`Starbeam Turret`, class 1, 8.33/s), 10 × Gold |

## Drift-37 and Hollow Lantern freighter turrets

The Rift-41 work noted that Long Winter in Drift-37 and Gannet Survey in Hollow Lantern gave two turrets. The retail loadouts `SECRET_co_br_freighter_ew01` and `SECRET_co_br_freighter_ew04` each list `equip = co_turret01_mark03` on `HpTurret01`, `HpTurret02`, `HpTurret03` and `HpTurret04`, and the loot fuse drops all four. Both wrecks now give four. A pilot who had already taken the two keeps them, and the lot stays closed. [Drift-37 freighter](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L6152-L6159) · [Hollow Lantern freighter](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini#L6173-L6181)

## Forward guns and prototype ballistics

The equipment records join each gun to its munition. Projectile range in metres is muzzle speed multiplied by munition lifetime. Four registry timing corrections affect Reedwing Type A (0.25 seconds), Keil Types B and C and the tuned Eliminator (0.33 seconds each). The starter Justice launches at 750 m/s for 0.8 seconds. The fifteen prototypes share 600.299988 m/s and 1.166 seconds of travel. Jade, Prometheus and Silver Fire cycle at 0.33 seconds and the other twelve cycle at 0.5 seconds. Each has a nominal equipment value of 115,660. The flight conversion uses 0.15 of source hull damage, 0.075 for shields and 0.1 for weapon draw on the existing gauge. [Gun and munition definitions](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini) · [Equipment values](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_good.ini)

Match equipment by its string ID, excluding mission-specific loadouts. Three existing save keys use alternate spellings. Masterthief 1 and 2 correspond to Matterthief 1 and 2, and Salamanca 1 corresponds to Salamanca Mk I. [Equipment string IDs](https://github.com/FLHDE/freelancer-text-strings-revision/blob/5aa9fb69f6a91b089abb0e7b4e2fa2d21b07ec0c/resources/equipresources.frc)

## Weapon plants and sustained gunfire

Ship packages identify the installed power plant. Capacitor capacity and charge rate are separate from afterburner reserve and thrust recharge. The starter stores 1,000 units and restores 95 per second. The Eagle stores 10,400 and restores 1,040. Justice Mk I uses 5.09 per shot; the Prometheus wreck gun uses 146.699997. These values govern both player and NPC gun mounts. Weapon groups share the same capacitor as the shield rebuilding circuit. The game retains its reactor upgrade bonus and its own power costs for original Rook Meridian inventions. [Ship packages](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/goods.ini) · [Power plant records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/misc_equip.ini) · [Emitter records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini)

## Gun and turret prices

The market has 811 stock entries for the 144 regular forward guns and 424 for the 78 sold turrets. Every entry uses a price multiplier of one. Justice Mk I costs 500 credits, Stunpulse costs 770 and Wyrm Type 2 costs 120,480. At the Order counter, Death’s Hand and Reaper Mk I cost 70 each, and their Mk II versions cost 140. The corresponding first-mark turrets also cost 70. These six offers fall below the former 160-credit floor. Justice Mk II Turret costs 1,830 credits. All prices use the ordinary equipment record, excluding mission-only duplicates. [Gun prices](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_good.ini) · [Dealer stock and multipliers](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/market_misc.ini)

## Gun impacts on shields and armour

Each of the 144 regular forward guns and 78 sold turrets now uses its own munition. The gun identifies the projectile, whose data distinguishes hull damage from energy damage. The standard shield hit combines half the hull component with the energy component before the shield technology modifier. Justice Mk I has 16.299999 hull and zero energy damage. Stunpulse has 4.6 and 153 respectively. The recovered Sunward turret has 37.400002 and zero. The flight gauge uses 0.15 units per original point. A pilot’s hull gauge uses the same ship-specific conversion for incoming rounds and nanobots. [Original weapon and munition records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini) · [Weapon calculation discussion](https://lancersreactor.com/viewtopic.php_f%3D18_t%3D20950)

The 420-m firing comparison in `scripts/play/weapon-yields.mjs` uses the real trigger, a stationary ship with neutral shield resistance, and the regional hull and generator. In New York, three starter lasers took 3.72 seconds to collapse the field and 6.55 seconds to destroy the ship. Three pulse guns took 0.83 and 20.87 seconds. Six frontier guns against a Titan took 1.93 and 3.00 seconds. These times include projectile flight. The target does not evade or fire. Moving wings, mixed loadouts and authored campaign encounters require their own checks.


## Commodities sold back during a visit

A pilot who sells cargo at a base that normally only buys it can purchase those units again until departure. The base lists the quantity on its side of the counter at its bid price. In Rook the temporary lot survives a change of room and a docked save. Leaving the port expires it. The regular inventory and inter-system price survey continue to use that base’s normal stock. [Freelancer base features](https://freelancer.fandom.com/wiki/Base_Features)

The commodity lights use the original low and high price multipliers from `goods.ini` for all 38 regular commodities. Their meanings reverse on the cargo side of the counter. The posted price and a text label accompany each colored square or circle. Rook’s additional goods use 80% and 120% of their reference value as the boundaries. [Original game manual, commodity traders](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=7)

## Cargo manifest quantity control

The original inventory allowed the pilot to choose how many units to eject using a quantity slider. The Rook manifest now exposes this control beside each stack. Ejecting a lot produces one physical canister carrying that quantity and its existing spoilage clock. Zero quantities, fractional units, stale requests exceeding the hold and docked ejections do not move cargo. [Original game manual, acquiring and discarding commodities](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=8) · [Contemporary inventory control description](https://arstechnica.com/civis/threads/freelancer-demo-is-out.713145/page-6)
