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
