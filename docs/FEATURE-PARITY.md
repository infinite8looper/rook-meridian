# Freelancer feature audit

This is a working implementation audit, not a claim of complete Freelancer parity. Reference: [Digital Anvil / Microsoft pilot manual](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf), especially flight/combat, equipment, base services, and multiplayer. Further full-speed footage comparison and a content-by-content audit remain necessary.

## Acceptance requirement: complete original plus expansion

No mission, travel leg, encounter, interaction, character arc, progression gate or task may be compressed to satisfy parity. The original campaign and systems are the baseline; added ships, weapons, missions and discoveries expand that baseline. A shortened substitute, larger enemy count or passing objective-flow test does not establish equivalence. Missing or shortened content stays unfinished until an event-by-event reference comparison and a complete playable run verify it.

Narrative is a core requirement: preserve character backgrounds, motivations, relationships, evolving interactions, reveals, consequences and deliberate pacing with renamed identities and newly written dialogue. Optional bios cannot replace enacted scenes. Chapter Thirteen now includes a flyable sphere assault, city coupling, pardons and reunion. All chapters retain open event, timing and presentation checks. See [campaign rebuild](CAMPAIGN-REBUILD.md).

The presentation target is the welcome artwork's material, lighting and detail quality throughout live gameplay, with a coherent HUD/menu visual language. Current renderer and interface improvements are intermediate work, not proof of meeting that target.

| Area | Current implementation | Remaining parity work |
| --- | --- | --- |
| Flight | Fixed station bays and planetary rings with shared player/civilian approach, berth and launch cycles, plus cargo refresh, free aim, mouse flight, throttle, cruise, afterburner, engine kill, chase/cockpit/rear view | Match acceleration, banking, camera lag and original scale against footage |
| Navigation | Go To, Dock, Formation, destructible lane brackets, 30-second lane repair and emergency release, continuous traffic/combat simulation during transit, 84 surveyed constructed gates, 136 natural jump mouths, approaches and exits that survive a save, discovery-based sector chart, purchased surveys, known-route plotting and persistent player map waypoints | Complete the lane networks and coordinated pirate interdiction. Audit the original discovery ranges, atlas placement and named campaign passages. |
| Combat | Regional patrol and contract strength, independently timed NPC guns, scannable NPC hardpoints and destructible guns and turrets on both sides, moving-pilot shield and hull hits, lead indicator, forward gun banks, individual hardpoint triggers, deck-mounted turrets with rendered hull obstruction and U turret view, projectile guns, missiles, homing missiles, torpedoes, disruptors, mines, physical missile lures and finite NPC countermeasure stocks | Other scripted torpedo tubes and capital hardpoint damage, faction-specific tactics and encounter-by-encounter calibration across difficulty settings, original missile tuning and seeker rules |
| Equipment | Per-copy gun and player launcher integrity, dockside repairs, gun/launcher inventory and classes, recoverable combat weapon drops, spare-weapon jettison/recovery, armor/shield/reactor/drive/hold upgrades, 30 shield generators with three technology interactions, four thrusters, three mine droppers, three decoy dispensers, nanobots and batteries | Shield and drive damage, original class/ship-category restrictions and hardware balance audit |
| Economy | Regional quotes, perishable cargo and loose-canister spoilage, commodity holds, purchase/sale, ship trade-in, cargo jettison/recovery, seven post-payment campaign earnings targets, 38 original free-flight wealth ranks and two additional ranks, saved dispatch ranks, purchase/mission rank and faction clearance | Late border permits, market-specific restrictions and broader smuggling consequences |
| Exploration | Mining, fixed wrecks, system travel, unique artifact archive, radiation, nebula interference, minefields and volatile gas | Original atlas-level hazard placement, equipment radiation damage, discovery persistence and more authored discoveries |
| Factions | Standing, patrol chatter, customs, hostile responses, docking denial, paid reconciliation, one-hop ally/rival reputation propagation, recorded mission employers, abandonment penalties, relationship display, neutral ceasefire, friendly support fire and hostile patrol response | Coordinated faction combat and reinforcements, full original faction relationship matrix |
| Missions | Twelve procedural contract types, lane-routed bounty sectors and incoming relief flights, calibrated relay diagnosis, three-bearing weather searches, dockside survey handoffs, formation escorts to a real receiving berth, cargo recovery by surrender or destruction and signed delivery, bonded courier cases with a weighbridge, timed formation or witness authentication, defended installation raids with civilian evacuation, bomber support or archive recovery, named commanders with drive records, an extraction tender and a contested dispatch drum, voluntary surrender, guarded transfer collars, passage intercepts and living prisoners carried to a signed handoff, persistent warrant timers, defended cargo traces, verified clinic seals and ship-to-ship archive transfers, moving border queues, cargo and permit matching, serial-based transmitter interdiction and covert tails | Broader failure/checkpoint rules, richer mission variation and original encounter staging |
| Campaign | Two thirteen-chapter scripts. The Foundry sortie includes a formation diversion to a distressed transport, a moving survivor and five pursuers, physically converging patrols, two intercept legs and an allied torpedo strike. Chapter Two’s customs patrol flies into an ongoing six-ship attack, defends pressure compartments and follows a live freighter transmitter to a cargo transfer. Four border fighters engage the pickets, pursue Ashby across 25.6 km and encounter four outriders at the far end. The ejected pilot has three minutes of air. The reference-led rebuild reaches the surface assault, the city power crystals and core delivery, the pardons and the Hearth reunion. The pilot can resume free flight after the final conversation | Uncompressed original mission/event sequences, travel, interactions, character histories/relationships, reveals, progression and consequences; complete playthrough validation |
| Presentation | Mesh flight/approach/launch, station artwork, dealer model viewer, radio/captions | Consistent animated interiors and people, original-scale environmental composition, full-speed visual QA |
| Voices | 1,793 prerecorded lines across 55 identities; optional browser fallback; offline Qwen3 and Breeze tools | Listening review of acting, identity consistency, pronunciation and cinematic timing; coverage for dynamic dialogue |
| Multiplayer | None; static single-player game | Browser networking/authority/persistence design required; GitHub Pages can host the client but supplies no authoritative server |

The Copper Reach departure opens a mission chart and follows ten individually surveyed rings. Kade and Rook resume their separate ships in transit after a reload. Border control identifies the carriers on arrival. Each missed slot can be retried from the launch pad.

Sable Passage now uses its surveyed ice-cloud boundary, eight cleared pockets, two transports, eight raiders, three reinforcement pilots and distance-based buoy calls. Three station patrol ships meet the convoy. Station control challenges the arriving flight at 3.5 km, and Rook receives the docking order inside 1.5 km. The guard battleship remains on station for the later relief fight. The first relaunch now follows the surveyed shortcut. Three fighters appear off Rook’s starboard side after he crosses 6.5 km from the station. Kade hails them twice before the fight, then calls the moon at the original approach ranges. The cruiser diversion and relief battle still need a full flight comparison.

## Mobile flight and interactive cockpit controls

Each flight deck has an amber optical signal switch. The Nav console and **]** operate the same lamps on the ship’s exterior. Inside Lantern Anchor’s western cloud, the lookout answers a returning pilot’s flash from the hoist bridge. Rook records the number of survivors in the station’s notebook entry.

The completion target is a phone-only playthrough. A pilot should be able to start a campaign on a phone, fly a mission, fight, loot, navigate, dock, trade, save and resume using the device alone.

The center glass has three touch targets aligned with the radar, hull diagram and hull-specific readout. They follow the instrument layout when a hull swaps the radar and hull positions. The radio transcript and open console take over the glass while displayed.

The two lamps in the aft cockpit report a sensed hostile astern or a recent impact. Tap either lamp or press `[` to acknowledge. The pilot stays in formation with the selected target and the lamps hold steady until another hit or threat. A marked mission ship beyond sensor range remains available in the contact readout. Both physical controls move with the banked rear frame and reserve a 44 × 44 CSS-pixel touch area.

The throttle lever and three indicator lamps accept direct touch and mouse input in all four cockpit layouts. The green navigation lamp engages Go To for the selected contact or returns control to the pilot. The amber lamp operates cruise. The red lamp opens ship status and acknowledges a caution while its lens stays lit. Adjusting the throttle takes manual control outside a locked maneuver. Desktop and landscape phone viewport tests exercised these controls through actual browser touch events with the cockpit banked.

Tilt steering now reads accelerometer data after a pilot opts in. Center resets the neutral angle. Turning the phone or resuming after a gap in readings establishes a new neutral. Touch steering works independently. Windshield taps queue a shot while the barrel traverses. A second finger can fire during a steering drag. Browser checks exercised both WebGL and Canvas at 844 × 390 with injected motion readings.

The center display and chase HUD both provide these flight controls.

For a rescue pod or neutral ship, open **Nav → Pick on windshield**, then tap the contact itself. A successful pick preserves the current flight course and leaves the guns silent. An empty patch of space leaves the selector active. **Cancel pick** restores ordinary trigger taps.

| Instrument | Pilot actions |
| --- | --- |
| Helm | Set throttle, boost, reverse, cut engines, strafe, ascend, descend, engage cruise or return to manual flight. Touch devices also offer tilt and recentering. |
| Combat | Fire the armed bank, launch a secondary weapon, release a mine or decoy, deploy a battery or nanobots, select the nearest hostile or cycle through hostiles in either direction, and operate the turret camera on equipped hulls. |
| Nav | Select the contact under the nose, cycle contacts in either direction, clear the current target, select the mission objective, approach, dock, form up, interact, scan, hail or tractor one or all items. Plot or cancel a course for bounty, freight recovery and courier jobs. Operate the field receiver on survey jobs. |
| Ship | Open contacts, map, cargo, pilot log, manual or pause. Change cockpit or chase view, look aft or toggle mouse flight. |
| Mounts | Arm or place individual guns on standby. Tap a mount to fire once, or hold it for repeated fire. |

In both views, Nav’s Previous contact and Next contact use the current sensor returns. Combat cycles hostiles separately and also provides the closest-enemy command. Changing or clearing the selected return preserves the pilot’s active maneuver and objective. The keyboard uses T and Shift+T for contacts, R for the closest hostile and Shift+R for the previous one. Period selects the next hostile and Delete clears the target, keeping the browser’s reload and new-tab shortcuts available. [Original targeting keys](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=12)

When the selected enemy falls, the receiver runs the same command as R and the closest-enemy button. It selects the nearest marked hostile it can resolve, then the nearest hostile ship if there are no eligible marks. A static installation qualifies when the mission marks it. The retail HUD records the selected contact’s hostile attitude and issues its targeting command when that contact disappears. The client scans living enemies and keeps separate nearest distances for ordinary and watch-listed contacts. Microsoft’s manual describes the closest-enemy control and the local contact list. The client code establishes watch-list priority for this command. The separate Next Target key has its own command ID. [Original HUD transition](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/hud_target_panel.cpp#L1334-L1344) · [Command dispatch](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/hud_target_panel.cpp#L1606-L1616) · [Retail key command IDs](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/menu_keymap_nicknames.inc#L7-L45) · [Scanner list, type mask and watch-list priority](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/client_gameobj.cpp#L2876-L2953) · [Original pilot manual, pp. 28–29](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=16) · [LibreLancer targeting report](https://github.com/Librelancer/Librelancer/issues/361)

Meridian uses the objective and marked city generators as its watch list. A capture order can select the ejected pilot. Losing another enemy leaves a separate manual selection or cleared display in place during the fight. In the final city, the selected contact and formation leader restore independently. This handoff covers ship destruction. A hostile leaving detection range follows the existing contact-loss behavior. In both renderers, R selected the nearer interceptor, J destroyed it and the receiver picked the surviving hostile. On a capture assignment the same controls selected the prisoner pod after ejection, and the pod remained selected after reload.

In Chrome, the selection controls preserved formation in cockpit and chase at 1280 × 800 with mouse and keyboard, and at 390 × 844 and 844 × 390 with emulated touch. On the two phone layouts, the Controls switch and tested commands measured at least 44 CSS pixels tall.

During mission flybys, **Pause** or F1 freezes the camera, ships and mission clock. **Resume** continues the same shot. **Return to flight** ends the flyby early and hands the camera back to the pilot. The `mission-broadcast-pause` browser walk covers Ward’s departure with touch and keyboard input.

The combat console reports remaining stores and socket arming. Maneuver lamps track autopilot state and destination eligibility. Touch-only pilots completed a survey in landscape and a cross-system medical delivery in both landscape and portrait Chrome emulation. The medical clock stays within reach after rotation and camera changes. [Portrait cockpit capture](https://infinite8looper.github.io/rook-meridian/previews/mobile-courier-clock.webp?capture=2898fc93a131a225)

Remaining mobile checks follow.

- Tune the motion dead zone, sensitivity and neutral calibration with physical phones in hand.
- Exercise the full HUD on physical touch screens, including simultaneous steering and firing, without stray shots from operating instruments.
- Give each cockpit control a symbol and a touch target aligned with the rendered hardware, including perspective-warped displays on each hull. A switch or illuminated mode button operates its assigned system. Its position, illumination and availability follow the actual game state, including changes initiated by autopilot, damage or another input. Alarm lamps can acknowledge or open the relevant status display while the underlying fault remains visible.
- Verify the complete flight-to-docking loop on real iOS and Android devices. Check simultaneous touches, motion permission granted and declined, recalibration after rotation, legible labels and control reach on small screens.

## Independent races and pilot notebook

The postal race, precision slalom and sector relay retain their directional timing planes through retries and saves. Race control uses the recorded countdown. The physical clock opens a touch-operated split sheet. Dispatch keeps the pilot’s personal best for each course and difficulty. The original story race still has its own grid, characters and firing platforms. [Racing guide](../README.md#board-races)

Rook’s notebook records actual first sightings and recovered articles. It also retains what a freighter scan revealed after the target leaves the system. The model inspector uses the live hull, fitted weapons for the current ship, station and passage hardware, planet material, or cargo mesh. Special narrative objects and personal field notes will continue to expand with the campaign. [Notebook and station captures](../README.md#rooks-notebook)

## Installation strikes

The board charts the listening buoy. Scanning it reveals the installation and two independently tracking gun platforms. Fighters patrol beyond the site before responding to the attack. The commissioning port, both flight fixes, defender and support-ship damage, a torpedo in flight, recorder custody and mission progress survive a save. Civilian releases require the pilot to cover the outbound launch. Voss pays for an archive recovery after signing at the issuing port. The local map retains the cleared site or fractured depot.

A Waystation Nine pilot completed all three assignments. The crew rescue used only browser touch events in an 844 × 390 viewport. A route check covered three examples at each of 199 fixed berths. The two direct outbound legs together ranged from 22.82 to 145.95 km before lane routing. Exact reference pacing and physical handset checks remain open. [Flight guide and screenshots](../README.md#installation-strikes)

## Bonded courier contracts

Each board courier collects a physical sealed case, crosses a system boundary, completes a field check and gets the receiving character’s signature. The target instrument offers release, tractor, scan, formation and witness commands as they become applicable. The cargo page carries the waybill in cockpit and chase views. A saved pilot retains the seal, cargo condition, field readings and remaining sailing time. In-progress jobs accepted under the earlier delivery rules still pay on landing.

A starter Waylark completed all three assignments from Waystation Nine to Amber Harbor Station in Chrome. Browser checks also took the case back to the issuer, missed the medical sailing and exposed a seal to a false witness. Route checks found all 176 directed exits across the 49 systems and tested the loading point at 199 fixed berths. The three field samples per system lay at least 13.86 km from their receiving port. Original freight pacing and real phone flights remain open. [Courier flight guide](../README.md#courier-contracts)

## Board escorts

New board escorts have a named captain, a manifest for each ship, and a receiving port in the issuing system. Joining formation releases the convoy. On lane routes the lead waits at each entrance until the pilot can couple. A disruption interrupts the crossing. If the route has no usable lane, the ambush takes place on the open-space leg. The pilot defends the convoy, regroups and covers its docking. When local ports lie close together, the contract routes the freight to an outer beacon. Lane Control requires a manifest scan there before the convoy can return. Haulers queue at the berth. Cargo, hull damage, formation transit and raider losses survive pilot saves. Existing accepted escort jobs retain their original contract terms.

Desktop Chrome completed Convoy watch with both transports, including a reload in a coupled lane. Landscape phone emulation completed Short-haul escort using the Canvas renderer and the cockpit controls. Individual route lengths, attacker strengths and pay are tuned for Rook. [Flight guide and screenshots](../README.md#escort-contracts)

## Freight recovery

Three board offers connect a crew’s recorded distress log to a second encounter and a named recipient at the issuing port. The carrier’s manifest identifies the freight. Surrender and destruction both release physical cases at the carrier’s position. Cases occupy hold space, retain their serials across a pilot save and can be destroyed before pickup. Clinic cargo also has a cooling deadline. The receiving register records how the pilot obtained the cases.

A WebGL flight recovered both black boxes from wreckage. A landscape touch flight on Canvas defeated the escort, hailed the carrier and recovered both chilled cases. Each pilot returned through trade lanes and received payment at Waystation Nine. [Cockpit and register](../README.md#salvage-contracts)

## Bounty contracts

The original side-job recording shows a bar board, guided trade-lane travel, combat calls identifying contacts, and an all-clear in space. Rook bounty offers now chart a fixed intercept before acceptance. One variant takes the pilot from a lookout to a second rendezvous. Both send another pair of fighters in from outside the engagement. A confirmed kill advances the contract only when the ship belongs to the assigned flight. Guns, spent countermeasures, hull damage and cleared slots survive a save. Exact original mission-generation weights, encounter difficulty and typical play times across systems remain open. [Reference recording and observed timings](RESEARCH.md#independent-bounty-flight)

## Survey and reconnaissance contracts

These expansion contracts now have separate travel, investigation, recovery and delivery objectives. Receiver arrays have fixed positions for each accepted contract. Measurements remain available on the cockpit glass, chase HUD and pilot log. Mesh contact covers the deployed panels, turning dish and recorder. The recorder leaves its bracket and occupies one cargo unit until dispatch accepts it. Destroying survey equipment fails the job. Recon uses the measured, rounded azimuth and elevation at each post to compute a search fix. The missing weather buoy becomes a contact on arrival in the search area.

The opening Freelancer convoy recording shows flight, changing orders, a return to formation, a landing and an on-foot exchange. This sequence informed the decision to keep flight, field work and dispatch handoff playable as distinct parts of each assignment. The surveys are original expansion missions. Comparative timing across the wider job board is still open. [Reference footage and timing ledger](CAMPAIGN-REBUILD.md#opening-sortie-timing-in-the-original-game-recording)

## Current expansion

- 18 regional refits built on existing hull geometry, with separate handling, cargo, armor, colors and market availability.
- Four beam families at classes 1/4/7: Sunline thermal, Ionshear shield-focused, Violet Lance long-range, Quarry cutting. Twelve additional regional projectile guns.
- Eight expedition commodities with producer/consumer markets.
- Fifteen named artifacts with persistent research records, physical cargo, bar clues and resale.
- Visible tractor tethers and traveling particles for loose cargo, wreck recovery and artifacts. Projectile weapons also gain longer tracers.
- Partial wreck recovery retains remaining cargo for a later visit.

These additions need browser visual verification before promotion to the live game. They do not close the remaining parity gaps above.

## Hardware and service verification

Added equipment-class checks, retained hardware ownership on swaps, player/enemy shield type damage, countermeasure coverage, seeker/heavy mines, cargo jettison/recovery, hostile docking denial, and broker reconciliation. Required story berths retain mission clearance to avoid reputation soft-locks. Shield relationships follow the [weapon/shield reference matrix](https://freelancer.fandom.com/wiki/Guns); catalog names and numeric capacities/prices are Rook Meridian balance, not original stat copies. Automated scenarios cover core mechanics; menu layout, effects and live combat still need browser checks.

## Environmental and transit verification

Fifteen systems now have authored hazard zones in Rook Meridian coordinates. Radiation leaks through shields, nebulae reduce sensor visibility and add gradual distance fog, and mines/gas pockets can detonate near players or enemies. Local charts mark zone boundaries. These are not reproductions of original zone positions. Reference behavior: [hazards](https://freelancer.fandom.com/wiki/Hazards), [trade lanes](https://freelancer.fandom.com/wiki/Trade_Lanes). Lane bracket collisions distinguish the solid rim from the open center, allow weapon disruption, deny offline coupling, release a traveling ship in place and repair after thirty seconds. Tests cover these transitions and frame-rate-independent radiation damage. Visual fog, warning layout and combat presentation remain pending browser checks.

## Turret pass

Twelve append-only turret weapons cover laser, pulse and beam families in classes 1/3/6/9. Turret equipment uses each hull’s existing turret count, independent inventory mounts, cooldowns and shared energy. U enters rear-facing mouse-orbit aim while retaining keyboard helm controls. Forward guns have a 60-degree firing cone. Deck and keel turrets traverse relative to the local plating. The hull mesh limits their elevation near cargo and masks fire at obstructed bearings. Original per-ship placements and firing arcs still need comparison.

## Faction consequences pass

Combat losses, unprovoked attacks, customs seizures, contract completion/abandonment and broker payments now use a shared reputation change path. Each event propagates once to recorded allies/rivals, with standings clamped to -100…100. House reputation from older saves falls back only for affiliated organizations, never unrelated factions. Generated contracts retain employer and target faction across travel. The pilot log exposes known factions and relationships.

Relationship coefficients are original provisional tuning derived from the existing regional rival assignments and authored alliance groups; they do not yet reproduce the complete Freelancer empathy matrix. Ambient ships now respond to hostile/neutral/friendly standing, with scripted mission opponents remaining hostile. Starting hostile standings are provisional original tuning; the original initial reputation table still needs auditing.

## NPC allegiance pass

Ambient ships with standing at or below -40 attack; neutral ships patrol peacefully; friendly ships at +40 or above engage nearby player hostiles unless those targets are their allies. Player attacks trigger individual retaliation, while scripted mission enemies retain authored hostility. Missile fallback, hostile cycling, mines, radar and target indicators use the same hostility predicate. NPC/environmental kills no longer grant player credits, kills or reputation changes. Full-speed combat and visual feedback remain unverified while the browser host is unavailable.

## Warrant contracts

New Assassination offers send the pilot across a border to a witness, a service tender or an archive relay. A close ship scan must match the drive serial before the command flight can be engaged. The command ship can flee to a physical tender, whose loss strands it. Two warrants settle in space. The third ejects the dispatch drum and a surviving escort tries to tow it away. The original must reach the issuing desk. The source, cleared and matched drives, and evidence custody appear in the pilot log. See the [flight guide](../README.md#warrant-contracts).

Previously accepted timed warrants retain their briefing and payment terms. Their surviving ships retain position, hull, shields and combat fittings across a reload. An accepted legacy capture keeps its 150-second intercept and 75-second pod clock.

New Prisoner recovery jobs have a named passenger, a source of coordinates, an encounter outside the jump exit, an occupied capsule and a signed handoff at the issuing port. A damaged tug pilot can yield. A moving custody transport has a physical collar that can complete a pressurized transfer or lose the capsule in a hull breakup. A payroll courier can cross an actual exit or be stopped with a cruise disruptor. Its tracker supplies passage coordinates to the chart. On two return routes a retrieval flight can intercept the pilot. The cargo manifest records the custody seal, recovery method and oxygen at pickup. [Original reference](RESEARCH.md#returning-a-live-prisoner)

## Multi-system and contraband contracts

New Border interdiction jobs put three freight ships through an outbound clearance lane. The pilot can seize a physical fuel exhibit, trace two repeaters by serial, or tail a courier and copy its buyer’s invoice. A desk at the original port settles the report. Previously accepted border jobs keep their scan, combat and return terms. [Reference flight](RESEARCH.md#reading-freight-at-a-border)

Prisoner recovery also requires travel and a return to the named berth. The rank-three disposal board now issues one local job and two cross-border jobs. All three credit the pilot in space. A 64-second relay sweep establishes the carrier’s location. Surviving fighters continue through the interception and cargo disposal. On the clinic job the serial determines which of two refrigerated cases to recover. On the archive job a second ship can finish a visible twelve-second tractor transfer. Both guns and beams can destroy loose freight. Previously accepted cache contracts keep their original destruction counts, return berth and payment terms.

## Progression pass

The Hollow Choir uses post-payment net worth for its seven independent-work intervals. The pilot log shows the remaining amount until the next private dispatch. Story handoffs have their own ranks. Free flight and post-campaign play use forty retained wealth milestones. Valuation includes cash, hull trade-in, individual owned guns, launchers, hardware, cargo, repair supplies and upgrades. The dealer checks rank and seller standing for purchases. Dispatch checks rank and employer standing. The market restrictions and free-flight wealth table still need comparison with the original. [Campaign thresholds and sources](CAMPAIGN-REBUILD.md#independent-work-between-story-assignments)

## Salvage tractor

The standard tractor reaches ordinary commodity, weapon and repair canisters within 1,500 m of the hull emitter. Its tip extends at 2,000 m/s. Once it reaches a canister, Rook reels it to the moving socket over one second and checks available space on arrival. Collect Loot engages all eligible canisters, and the target control engages one. In-flight saves retain partly reeled canisters, equipment wear, perishable age and any excess units. Mission recoveries and sealed wrecks use their own triggers. The range, reach speed and beam color come from the retail `ge_s_tractor_01` record in `misc_equip.ini`. The one-second pickup phase follows the published recreation. [Freelancer manual, printed pages 12–13](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=8) · [LibreLancer tractor implementation](https://codeberg.org/Librelancer/Librelancer/src/commit/95c9aaff01ae856efc37d5b775d91e431196336f/src/LibreLancer/World/Equipments/Tractor.cs)

Meridian's 16 authored field artifacts each require one free hold unit. Searching an uncharted wreck within 119 m releases the modeled artifact on the near side of the hull and starts a tractor pull. If that pull breaks, the artifact keeps its last position, including across a system visit. The loose piece can be picked up with the ordinary 1,500 m tractor. Its lore, notebook record and story callbacks unlock when it reaches the hold. The Night Watch Punch visit uses the discovery record after a sale, while the families’ desk still requires the Gas Fleet Counterfoil aboard. [Original tractor equipment](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/misc_equip.ini#L469-L480)

## Ship exchange

The ship dealer transfers commodities into the new hold and offers any overflow to the dealer. Before completing the exchange, the pilot can change how many units of each commodity to keep or sell. The quote shows local bids, the applied hull allowance, the net payment and the resulting credit balance. Cancel leaves the ship and cargo intact. Rook reserves space for mission freight first, then fills the remaining hold in manifest order. [Freelancer manual, printed page 11](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=7)

## Campaign flow audit

Automated tests advance all objectives in both thirteen-chapter campaigns through scan, salvage, combat, escort, race and docking handlers, checking chapter advancement and payment. Movement and damage are simulated and cinematics skipped: this is progression validation, not evidence of balanced or visually faithful play. The audit found that the Night Ferry rendezvous had been satisfied by an unrelated station. That encounter now creates a persistent dockable carrier with its own capital-ship mesh, owner and ship stock; save/reload and departure use the same berth. Missing named story destinations no longer silently fall back to another station. The earlier unnamed custody handoff remains a generic local berth pending encounter research.

## Equipment salvage pass

Destroyed non-capital ships can release their actual gun as recoverable equipment. Tractor recovery adds one inventory copy, never a commodity with a weapon name. The cargo manifest lists unmounted weapons and permits jettisoning spares while protecting mounted copies. Weapon wreck recovery honors authored quantities and persistent one-time discovery records. Floating weapons use the existing equipment meshes. Each distinct mounted gun rolls against the pilot’s worth and the number of eligible copies. The base chances per eligible copy are 8% for ordinary guns, 25% for wreck prototypes and 10% for portable Choir guns. In the four frontier patrol zones, each Choir gun has its own roll. Every portable equipment type audited has zero commodity volume. Defeated human ships also roll separately for nanobots and batteries according to the NPC’s rank. [Repair salvage and encounter grades](RESEARCH.md#repair-canister-audit)

## Missile guidance pass

The misleading acquisition timer was removed. HUD readiness and launch checks now share hostility, sensor visibility, range, forward aim and solid-obstruction rules. Missiles launch along the hull, then turn at their catalog tracking rate; the previous universal +1.7 guidance boost was removed. Guidance uses an angular limit independent of frame rate, stops on target loss and breaks when a target leaves the seeker cone. No player lock-on delay was introduced. The seventeen surveyed launchers now take their seeker range and cone, turn rate, muzzle speed, motor, flight time and fuse from the retail records, and a round inherits its carrier's velocity. Full-speed missile behavior still needs visual comparison.

## Projectile collision audit

Player and NPC projectiles now sweep their travel segment and resolve the nearest surface. NPC shots are blocked by stations, planets, rocks and wrecks, and cannot pass through an intervening ship to hit a selected target. The firing ship is excluded from its own shots. Projectile travel is clamped to remaining lifetime; collision results no longer depend on world entity insertion order. Tests compare beam/projectile station-cover behavior. Hull collision shapes remain spheres, and turret/ship component geometry still needs a separate fidelity pass.

## Weapon-bank controls

The flight HUD includes an expandable list of mounted guns and turrets with armed/standby buttons, arm-all and standby-all controls. Number keys 1–9 toggle guns; Shift+1–9 toggles turrets. Standby slots persist in pilot saves across jumps, and refitting clears old slot selections. The panel does not rebuild its markup on every HUD tick when state is unchanged. Pointer and wheel handling excludes the panel from steering/throttle input. Browser layout, scrolling and controller focus remain unverified while preview access is unavailable.

## Sector discovery pass

New pilots see their home and its connected transit destinations rather than the entire system directory. Visiting a system reveals its exits and survey details. Known-but-unvisited systems expose transit information while withholding resources and hazard summaries. Station survey brokers sell a system survey and its connecting path; accepted mission routes are learned permanently. Course plotting uses only known systems, with existing saved courses preserved. This is sector-level discovery; local contacts, jump-hole discovery and original broker availability/prices remain incomplete.

## Local discovery pass

Wrecks, artifact signals and uncharted jump holes now require sensor proximity (provisional 900/1200 units, reduced by interference). Discoveries persist by stable system/location keys; the chart retains known static locations even when live sensors are obscured. Hole-only passages become routable after discovery or supplied route information. A public gate does not automatically disclose a parallel jump hole. Mission objectives remain visible. Ordinary salvaged wrecks stay as empty physical landmarks and are skipped by automatic tractor collection. Original scanner ranges, rumor specificity and exact atlas placement still need auditing; visual chart/sensor checks remain open.

## Mine fidelity pass

A retail mine seeks the nearest eligible hull or installation surface within 400 m. The owner can trigger it after four seconds. Another ship can trigger it sooner, and the resulting blast can damage the owner. Its 16 m blast can destroy neighboring mines and cargo cases. The cartridge expires quietly after ten seconds. Player beams and projectiles can intercept mines selected from the HUD. [Source records and browser flight](RESEARCH.md#mine-audit)

The ten retail cartridges keep their deployed position, velocity, remaining life, steering tick, arming delay, owner interlock and shell condition through an ordinary pilot save. H releases the mine. Reopening the pilot restores the same cartridge, ammunition count and dropper cooldown. Untagged NPC mines retain their original shooter's damage credit even after that ship is lost. Silt, Gloaming, Walker, Claim, Saffron and Aster mine layers use their existing patrol records and carry the same physical state. An older pilot with no deployed-mine record resumes with the ammunition already recorded in that save.

On a quick return to a system, ordinary deployed cartridges coast for the intervening flight time and disappear when their ten seconds run out. A paused or closed game leaves the remaining time intact. The three workshop mines and authored campaign charges retain their encounter-specific behavior.

## Countermeasure fidelity pass

A retail cartridge burns for three seconds. Ejection spends one round and 1.88 reactor units and gives each nearby guided round belonging to another ship one diversion roll. A later flare can retarget it again. A missile that reaches the flare's physical trigger suppresses its own blast. The flare stays available for another intercept until a direct hit destroys it or its burn ends. Its two-second owner interlock allows other ships to shoot it immediately. [Countermeasure audit](RESEARCH.md#countermeasure-audit)

NPC dispensers respond to a scanned missile aimed at their own ship inside 999 m. They can cycle every 0.25 seconds and use their recorded magazine count or a three-round fallback. Workshop dispensers retain their four-second lures. Ashby retains the guaranteed diversion of Ward's disruptor.

## Repair-store capacity and salvage

Nanobots and shield batteries now have per-hull limits from the [reference ship table](https://strategywiki.org/wiki/Freelancer/Ships), ranging from ten on the starter hull to 71 on the Titan equivalent. Expansion refits inherit their base hull's capacity. The service bay supports partial purchases and selling individual units; hull trades reject excess supplies instead of silently deleting them. Existing over-limit saves retain their supplies and can use or sell them down.

Combat can drop separate repair-supply canisters. Tractor recovery fills only available repair-store space, preserves any remainder in the canister and does not occupy commodity cargo. Reference behavior: [shield-battery recovery](https://freelancer.fandom.com/wiki/Shield_Battery). Both canisters cost the retail 200 credits. A repair command consumes as many units as the damage requires, up to the supply aboard. A battery restores 300 original shield points and a nanobot restores 600 original hull points. Drop probabilities still use the Rook Meridian table. Repair supplies now count toward net worth at their resale price, so buying/selling them does not artificially change rank wealth. Tests cover partial purchase/recovery, full stores, resale and downsizing. Service-bay layout and salvage visuals still require browser verification.

## Shield collapse and recovery

Active player shields now recharge continuously instead of waiting five seconds after each hit. Depletion starts a separate ten-second rebuild timer; hits to an already exposed hull do not restart it. Batteries cancel the delay, and docking, rescue and hull replacement clear it. Remaining recovery time is stored on the pilot so flight reconstruction cannot bypass it; the HUD shows seconds remaining while offline. The new failure announcement uses browser speech until recorded.

The [shield-battery reference](https://freelancer.fandom.com/wiki/Shield_Battery) distinguishes collapse downtime from immediate battery restoration. Ten seconds and the existing recharge rates remain provisional; exact per-generator rebuild/restart behavior still needs original-data/footage verification. Automated tests cover ongoing recharge under fire, repeat hull hits, battery override and frame-rate independence. Visual HUD and combat-balance checks remain pending.

## Cruise disruption

Disruptor hits now cancel player cruise and cruise charging, with a five-second restart lockout stored on the pilot. The HUD displays remaining lockout. Fighters have three disruptor launches available against a player charging or cruising within their combat firing range; countermeasure interception prevents the disruption. The two player disruptor families now travel at 700/800 m/s so they can overtake cruise flight, and dealer statistics show those speeds.

References: [disruptor role](https://freelancer.fandom.com/wiki/Cruise_Disruptor), [missile speed table](https://strategywiki.org/wiki/Freelancer/Missiles), [engine constant reference](https://lizup.ru/wiki/KnowledgeBase/en/ini-editing/typed-inis/constants.md). NPC stock, engagement range, damage and aiming remain provisional. Damaged ambient NPCs now flee using cruise and can be interrupted by player disruptors; coordinated pursuit and scripted mission escape behavior remain incomplete. Tests cover player interruption, persistent restart lockout, finite NPC launches and decoy protection. Browser combat verification remains pending.

## Ambient NPC escape

Ambient fighters and retaliating traffic below 30% hull now break off, turn away, charge cruise for 1.75 seconds, and accelerate to 565 m/s. They stop firing during escape but can still deploy their finite countermeasure stock. Player disruptors cancel their charge/cruise and prevent restarting for five seconds, replacing the earlier generic slow effect. Target readouts show breaking off, charging, cruising or disrupted status; cruise increases engine plume intensity.

Nearby solid obstacles interrupt escape cruise and influence steering. Ships beyond 6,000 m leave the encounter without kill credit, rewards or salvage. Mission actors, escorts, installations and capitals retain their scripted behavior. Thresholds and movement are provisional; this is not a complete NPC traffic, formation, pursuit or encounter AI recreation. Tests cover escape stages, disruption and restart, mission isolation, obstacle response and no-reward departure. Full-speed visual inspection is still required.

## Escort damage and persistence

Projectiles, beams, mines and environmental explosions now share escort damage handling. A destroyed procedural-contract convoy fails the job once and awards no completion payment. Story escorts retain the existing checkpoint-retry policy; repeated hits against the removed convoy cannot spawn repeated checkpoints. Beams now collide with the escort rather than passing through it, and environmental explosions also affect civilian traffic.

Escort hull health and elapsed escort progress live in serialized mission state and survive objective rebuilding. A new escort stage starts with fresh state; an explicit story loss clears the previous checkpoint state. Automated scenarios cover all four damage sources, serialization, stage changes and story retry idempotence. Original campaign failure presentation and encounter staging remain unaudited; this fixes inconsistent gameplay rather than claiming exact campaign parity.

## Engine-kill control pass

In the original Session 2 chase view at 5:12:44–5:12:51, the speedometer reads 79 before a burn, 196 on the next sampled second and 199 at full thrust. On release it returns toward 80 as the reserve recharges. The clip shows the boost cycle. The manual and control code establish the Z engine cut and held X reverse, whose key presses are not visible in that clip. [Original playthrough at 5:12:44](https://archive.org/download/sinatar_Freelancer_2003/Freelancer%20%28PC%29%20-%20Session%202%20-%20Finale%21.mp4?start=18764) · [Pilot manual, printed pp. 14–15](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=9)

The original flyable fighter and freighter engines supply 48,000 forward force, 20% in reverse and 599 powered drag. The hull contributes one more unit of drag. A fitted afterburner adds 72,000 force at any powered throttle. That gives 120, 160 and 200 m/s for a burn at idle, half and full throttle. Holding reverse overrides the throttle setting and drops cruise. A burn from engine kill temporarily engages full drive. The velocity display measures speed along the nose, so it can read negative while drifting backward. Manual cruise takes five seconds to charge and releases its weapon interlock on engine cut. [Engine](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/engine_equip.ini#L23-L37) · [Afterburner](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/st_equip.ini#L1-L20) · [Combined force and drag](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Common/common_cship.cpp#L1080-L1142) · [Reverse and drift selection](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Common/common_gotobehavior.cpp#L1476-L1500) · [Signed instrument](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/hud_status_core.cpp#L487-L537)

Meridian applies the force ratios to each ship’s cruising-distance scale. The starter’s 94 m/s ordinary speed gives 141, 188 and 235 m/s at those three throttle settings, and 18.8 m/s astern. Engine cut retains the original world velocity and applies hull drag divided by the source frame mass while the pilot turns and fires. Manual throttle travels from idle to full in one second and the wheel moves in 20% increments. An airborne save preserves an active drift, burn velocity, cruise or partial charge. Legacy location records keep their existing defaults. NPC evasion, automatic maneuvers and the 565 m/s regional cruise scale have separate tuning. [Hull damping](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Common/common_cship.cpp#L1865-L1905) · [Throttle inputs](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/freelancer/Client/hud_maneuvers.cpp#L464-L496)

## NPC manifests and cargo salvage

Scanning a fighter or civilian now records and displays its actual commodity manifest instead of choosing an unrelated commodity from its name. When the pilot contributes the most damage, the destroyed ship can release a surviving portion of each scanned commodity. Generated merchant cargo favors local exports, stays within the hull's capacity and excludes unique artifacts; patrols begin with empty commodity holds. The recovered quantity follows the 38 original wealth intervals and the 150-unit ceiling. Generated merchant loading quantities still need an economy comparison. [Cargo survival audit](RESEARCH.md#repair-canister-audit)

Loose commodity canisters now carry quantities. Tractor recovery fills available hold space, leaves the remaining units in space and prevents repeat recovery after the container empties. Existing one-unit fragments and mission-specific cargo retain their behavior. Tests cover scan/drop consistency, duplicate destruction/recovery, partial holds and cargo validity across every system. The flight scanner now also reads fitted equipment. Fuller visual inspection remains open.

### Police cargo demands

A neutral or friendly police or naval patrol can announce a scan during independent flight. The nine lawful scanning factions each have a 30% chance. Concord Security checks artifacts. The other eight check artifacts and Nightbloom. The original faction freight table has empty entries for these nine authorities. The enforcement list comes from the separate faction properties file. Its zero-to-two commodity values are described as priorities by a 2003 modder. A later reference questions how much effect the weights have. Meridian checks any positive quantity, gives first choice to the higher weight, and breaks ties in source order. [Faction scan records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/faction_prop.ini#L1-L376) · [Faction freight table](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/commodities_per_faction.ini) · [Contemporary modding account](https://lancersreactor.com/viewtopic.php_f%3D18_t%3D24790) · [Later field reference](https://lizup.ru/wiki/KnowledgeBase/en/ini-editing/hardcoded-inis/data/missions/faction_prop.ini.md)

The pilot can keep flying during the 30-second demand. **Jettison** (F7) releases the requested stack as a normal canister. The officer approaches within tractor range and takes what fits aboard. **Decline** (F8) or an expired demand turns the patrol and allied patrol ships hostile. Allied ports deny docking while the officer has contact. Accepting a berth or entering a lane before refusal lets the pilot escape with the freight. Losing the officer also ends contact. A completed scan or refusal leaves the credit balance and faction ledger intact. Destroying a ship still carries its normal faction consequences. [GameStar, May 2003, tip 3](https://download.gamestar.de/public/30800/30880/05_2003_133f.pdf#page=1) · [GameStar, July 2003, tip 5](https://download.gamestar.de/public/30700/30797/07_2003_173f.pdf#page=1) · [Faction reactions](https://freelancer.fandom.com/wiki/Reputation) · [Hostile ports on the Manhattan route](https://freelancer.fandom.com/wiki/Trade_Routes)

Meridian checks each physical patrol once per approach within the ordinary 2 km cargo scanner range. The three-second initial scan and use of the ship’s 2.5 km sensor boundary for pursuit are local timing and range choices. The officer, unanswered demand, remaining time, surrendered canister and collected manifest survive saving in flight. Scripted mission customs continue to use their own orders.

### Pirate cargo demands

Sixteen outlaw factions in the original faction properties have an unannounced 30% cargo scan. Their 205 commodity entries include everyday supplies as well as valuable freight, and each faction has its own priorities. A Junker will ask for gold ahead of water. An Outcast looks for alien organisms and has no entry for cardamine. Meridian follows the contemporary interpretation of weights 2, 1 and 0 as high, medium and low, with source order breaking ties. The encounter and freight tables serve different purposes. [Original faction scan lists](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/faction_prop.ini#L1247-L1998) · [Contemporary priority explanation](https://lancersreactor.com/viewtopic.php_f%3D18_t%3D24790)

In independent flight, neutral pirate patrols and raiders can demand a single commodity. Friendly crews pass the pilot. Hostile crews retain their combat orders. A 2004 account describes a demand dialog that leaves flight controls active, and a pilot recalled about 20–30 seconds before the group attacked. Meridian allows 30 seconds and limits the quantity to what the caller can fit. The source material does not establish an exact quantity formula or tie-break. F7 or **Jettison** ejects a real canister. Manually dropped matching lots count as the pirate collects them. F8 or an expired demand brings the caller and its squad into pursuit. Escaping their receiver range, entering a lane or securing a berth ends the encounter. Lawful ports continue to use their own standing rules. [Original dialog account](https://gamedev.net/forums/topic/286303-text-interrupts-or-drop-your-cargo--ill-let-you-live/) · [Pilot’s timing account](https://www.gog.com/forum/general/think_i_may_install_freelancer_again_for_a_new_perspective/page3) · [Faction reactions](https://freelancer.fandom.com/wiki/Reputation) · [GameStar escape tip](https://download.gamestar.de/public/30700/30797/07_2003_173f.pdf#page=1)

The demanded stack, remaining time, jettisoned lots, collected cargo and pursuit survive an in-flight save. Destroying the caller can leave its surviving wing in pursuit. A different flight of the same faction stays on its own orders. Older Silt Sound and Gloaming Shelf saves identify individual pilots but omit their encounter group. Those existing ships act individually until fresh groups spawn. Earlier police orders keep their original numeric pilot slots. Active campaign and board contracts retain their scripted cargo and customs decisions.

## Docking camera continuity

Docking camera rotation now uses shortest-path quaternion interpolation, preserving the incoming camera bank instead of immediately rebuilding an upright view. Opposite headings no longer pass through a zero-length facing vector. The look-at helper also handles vertical and coincident targets without a degenerate camera basis. Tests verify exact starting pose, finite orthonormal intermediate poses and vertical/coincident views.

The dedicated Chrome preview host was retried and remains unavailable. These mathematical checks do not verify perceived animation quality; docking/launch, beam visibility and full-speed gameplay still need direct visual inspection before promotion.

## Beam near-plane clipping

WebGL and Canvas clip weapon and tractor beams at the camera near plane. Both retain the visible part of a crossing segment and preserve its world endpoints. Ordinary cargo projects a violet tether from the moving hull socket to the extending tip, then to the canister as it comes aboard. Canvas uses the camera lens and depth along that line to taper the shaft. A faint outer band bounds its width beside the pilot, and a narrow bright core remains visible at long range. Geometry tests cover reversed endpoints, wholly hidden segments, the near and far width limits, and high-density rendering.

## Autopilot cruise state

Go To, docking approach and formation use the same five-second charge as the manual cruise switch. A pilot who hands the helm to navigation sees the same countdown and weapon interlock. Disruption blocks automatic restart for the same five-second interval as manual flight; charging/cruise also use the existing weapon restrictions. Obstacles and large heading changes cancel automatic cruise. Formation can match a cruising leader, with a provisional 20% catch-up allowance, and cannot copy its cruise velocity while disrupted. The [pilot manual](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf), section 2 page 16, describes formation as matching speed and destination. Charge duration, catch-up allowance, braking distances and alignment thresholds remain Rook Meridian tuning pending footage comparison. Automated scenarios cover charging, disruption, restart and close-formation velocity; browser playtesting remains outstanding.

## Ambient destination travel

Unscripted, noncombat traffic now selects local stations, planets and public jump gates as destinations. It steers continuously, charges cruise on aligned clear stretches, respects disruption lockouts, brakes before arrival, waits briefly and chooses a different next stop. Hails report the current destination and previous stop when available. Combat and scripted objectives take priority. Obstacle steering and solid-body separation keep these routes from simply crossing station/planet hulls.

This supports the trader-interdiction behavior described in the [cruise disruptor reference](https://freelancer.fandom.com/wiki/Cruise_Disruptor), but the route selection, thresholds and waiting times are original Rook Meridian tuning. These are local visits, not completed NPC docking/jump/trade-lane transitions; convoy membership, physical port departures, cargo turnover, faction-specific route selection and exact patrol paths remain open. Dynamic destination hails are captioned by default because their combinations are not in the prerecorded catalog.

## Ambient trade-lane travel

Traffic destination routes can now select an online lane pair when its estimated route is shorter than direct travel. Ships approach the entrance and follow a continuous accelerated path through the lane; departure position and velocity join the next route segment without teleporting. Lane travel continues while the player uses a lane. Disabling either endpoint ejects NPC travelers at their current positions at normal-flight speed, retaining cargo and destination; used pairs are excluded for the remainder of the route leg. Automated tests and a live Chrome fixture verify endpoint selection, start/end continuity and release in place. The browser fixture measured zero position change on disruption.

Route cost, coupling distance, transit profile and exit speed remain provisional. NPC lane travel does not yet carry player formations automatically, coordinate convoy slots, traverse multi-pair lane chains or provide full docking/jump transitions. Those remain necessary for broader navigation parity.

## Player formation lane coupling

A player already following an ambient ship in formation now joins its lane when close to the leader and entrance. The player shares the NPC transit trajectory with a smoothly established wing offset, then resumes formation at exit. Manual disengagement leaves the NPC traveling; disruption of either endpoint releases both at their current positions. Losing the leader also releases control. The shared path calculation keeps position and velocity consistent at normal exit. Automated scenarios cover these cases, and a timed Chrome run confirmed coupling, transit completion and resumed following without nonfinite motion.

This covers one player following one ambient leader through one lane pair. Coupling distances, offset and alignment timing are provisional; multi-ship convoy slots, multi-pair route planning and formation continuity through NPC docking or jumps remain open.

## Multi-pair lane route planning

Ambient route selection now searches a weighted graph of live lane endpoints and direct-flight connections. It compares the complete route, includes coupling overhead and excludes offline or already-used pairs. This replaces the greedy single-pair estimate, which could miss a helpful first leg when the benefit depended on a second lane. An end-to-end automated fixture traverses two selected pairs and reaches its destination; other tests cover ordering independence, disabled pairs, completed-pair exclusion and direct-flight preference. Existing system layouts still primarily contain one generated pair: richer authored lane networks and original atlas placement remain necessary, so the multi-pair behavior is currently exercised principally by fixtures. Route weights are provisional.

## Starter-system lane connections

Meridian now replaces the generic lane pair with five authored connections: the canonical Manhattan–Fort Bush–Pittsburgh convoy chain, Manhattan–Detroit, Manhattan–West Point, and West Point–California gate. The convoy chain is documented in the [mission log](https://freelancer.fandom.com/wiki/Neural_Net_Log); the western connections are described in the [New York system reference](https://freelancer.fandom.com/wiki/New_York_system). Names are translated by the existing display-name layer. These are verified connections, not a complete reproduction of New York's original ring counts or coordinates; remaining routes and other system networks are still open.

Endpoints follow the current Rook Meridian port locations. Corridors avoid solid ports and move loose debris out of the travel path; bypass legs are available if a straight connection is obstructed. Tests verify reciprocal pairs, all five connections, clearance, repeatable placement, and a real multi-pair route from the capital to the California gate. Overlap correction now uses stable name-derived angles instead of temporary entity IDs, preventing ports and the attached network from moving on a fresh spawn. Placement changed on the expansion branch as a result; old flight coordinates may no longer line up with the previous temporary layout.

## Player local best paths

The local chart now offers **Plot best path** for visible stationary destinations. It uses the lane graph, follows useful online pairs, continues after each lane exit and finishes with a Go To approach outside the destination. It does not automatically dock or jump at the final stop. The chart draws every lane pair, marks offline lanes and highlights the selected course; the flight HUD shows its final destination. Clear course, Escape, a replacement maneuver or disruption during transit cancels the course. A lane disabled before coupling triggers replanning.

Automated tests cover a two-pair journey to arrival, replanning, cancellation and replacement. Chrome checks exercise the actual plot/clear buttons. Kepler now saves a plotted course, including the current lane ride and remaining legs, for civilian pilots and eligible board jobs. Persistence outside the surveyed regions and clearance-aware route costs still need verification. Player-created waypoints retain their system and coordinates.

## Contact scan reports

The live flight terminal offers the original five contact filters, formation members, closest enemy, hail, scan and individual tractor selection. A double-click opens the selected object’s schematic. The detailed computer view supports oblique, plan and profile projections. On scanned fighters and freighters, numbered mounts feed the same tracking key used by the flight sight and damage system. Navigation fixes have signal positions, and jump holes have fields. Reference and screenshots are in the [pilot guide](../README.md#surviving-a-firefight).

Contacts now offers an in-range cargo/equipment scan and refresh button, complementing the O hotkey. The report records the actual NPC cargo, simulated weapon, hull identity/condition and shield strength/type. Unknown shield technology is identified as such; the report does not invent equipment the NPC simulation lacks. Reports are snapshots, so cargo turnover or combat damage at a distance does not silently update old intelligence. Dead, docked, out-of-range and player-transit scans cannot refresh them.

The [original manual](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf) includes the cargo scanner in the target controls. This adds inspectable results to that interaction; internal components, scanner upgrades and the original report layout remain unfinished.

## NPC forward weapon banks

NPC fighters and traders now have a forward-gun bank matching their hull's mount count. The primary weapon retains its existing identity; additional guns are selected deterministically from the region's class-compatible forward weapons. Authored twin-battery ships track targets and fire independently to port and starboard. Other installations and capitals use a single simulated mount. Each gun fires from a separate approximate muzzle position. Beam specifications now produce actual visible NPC beams using the same nearest-surface collision rules as projectiles, excluding their source. Scans list the same bank, and equipment salvage selects a weapon from it.

NPC gun yield follows the fitted weapon and the ship’s regional power budget. Each mount spends charge from the ship’s capacitor and uses its own refire time and muzzle range during a burst. Original loadout comparisons remain open.

## NPC defensive turrets and forward arcs

NPC loadouts now include their hull's turret count, selected from class-compatible turret equipment. Forward guns require a target within a provisional 36-degree half-angle cone; rotating turrets can track behind the ship. Turret and gun muzzles use separately centered approximate positions, and scan reports identify each mount. Turrets can defend a hostile, cruise-disrupted retreat, with a 2.5-second defensive volley cooldown. Charging/cruising disables gun and turret fire. The volley damage budget still covers the entire installed bank; disabling forward fire does not redistribute its damage into turrets.

Hull masking applies to the requested bearing and the moving barrel. The mount elevates over nearby obstructions during traverse. The player’s weapon bank displays firing limits for each turret. Remaining combat work includes original loadout comparisons, damage to secondary launchers and capital batteries and original burst and capacitor tuning.

## Shooting individual fittings

Scanning a fighter or freighter exposes a tracking control for each installed gun and turret. The lead sight tracks the articulated fitting in either camera. Beams sight its current position. Bolts lead its course. An active shield intercepts fire. Once the shield falls, bolts and beams strike whichever rendered hull or fitting triangle they reach first. A fitting absorbs damage up to its remaining integrity. Excess damage reaches the hull. A destroyed mount disappears, stops firing and drops out of the salvage pool. Refreshing the scan records the new condition for that slot.

The 161 retail fixed guns and 78 portable turrets use their original equipment hit points. Justice Mk I has 400, while the class-ten wreck prototypes have 6,752. The identified train, transport, prison and platform turret records have 4,800. The D19 Nomad emitter has 6,752. Incoming fire consumes the remaining case strength before damaging the hull. A weapon keeps its damaged fraction on another hull, in a salvage canister, and in older saves. Dockside repairs cost half the weapon’s price times the fraction damaged, rounded up to a whole credit. Expansion weapons retain their existing case ratings. The two missile turrets on JFS Morning Bell can also be individually tracked and destroyed. Other capital loadouts remain open. [Retail equipment records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini)

An exposed gun, turret or secondary launcher receives guided blast damage according to its own position and size. A rack takes one case hit, regardless of the number of rounds loaded. The pilot’s attached cases use the original fivefold protection and the selected difficulty. EMP warheads also discharge the ship’s weapon capacitor. Save and reload preserve the pilot’s charge and worn fittings, together with the charge and fittings of Silt Sound patrols and pilots using the shared campaign combat record. Bespoke campaign ship records, including the Ashby pursuit and prison transport, still require a capacitor persistence audit. Original damage to ship collision groups, mine droppers, countermeasure dispensers, generator casings, thrusters, cargo pods and cloaking devices remains open. [Original blast passes](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Server/server_gameobject.cpp#L3053-L3160) · [Player equipment constants](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/constants.ini#L3-L6)

## Visible mounted equipment and flight instruments

External player views now render the fitted gun/turret models and the selected missile launcher. Guns aim with the firing solution, recoil for 250 ms and flash at the muzzle; firing uses the rendered mount's muzzle position. Missiles leave the external rack as oriented projectile meshes, including guided NPC missiles. Nearby NPCs render their scanned weapon banks with last-fired aim and recoil. Existing authored wing gun positions are exposed as sockets; baked-in barrels were replaced by mounting shoes. Extra gun slots, turret anchors and launcher positions remain provisional rather than fully authored for every hull. NPC equipment is currently drawn within 650 m.

F5 cockpit view retains its canopy/interior and adds a heading tape, pitch ladder, speed and throttle indications. The external HUD retains target brackets, lead markers, reserves, radar and weapons, with a heading tape and external-view label. Rear view suppresses the cockpit instruments. Equipment is hidden with the player hull in cockpit view.

Remaining work includes per-hull hardpoint review, mounted thrusters/mines/countermeasure models, and continued visual review of the 59 hull-specific cockpit fits. Weapon bases, yaw yokes and pitch/recoil barrels are now separate meshes; tracking smoothness and mechanical joint limits remain unfinished. These are still requirements of the requested equipment/HUD presentation work.


## Weapon mount articulation

The mounted variant of each gun omits its dealer-display mounting shoe. A separate pedestal stays aligned with the hull, a yoke turns in the hull plane, and the barrel follows the firing solution and recoils independently. Ventral mounts invert their mounting orientation. A banked or vertically aiming ship retains a finite orthonormal weapon basis. Dealer inspection models retain their complete static assembly.

Each fixed gun and turret on the 59 flyable hulls seats its 45 × 37.8 cm shoe against the actual exterior plating. Where an existing location overhangs a wing or cargo panel, the fitter searches nearby plating and casts a lower flange to the supporting triangles at the ship’s rendered scale. The flange belongs to the gun for scanning, projectile contact and damage. The pilot, ordinary NPCs, imported hulls and mounted wreck guns use the same fitting path. The original Meridian layout left 194 of 325 mounts with over 10 cm of clearance at a sampled corner. All 325 now meet that tolerance before fitting the flange. The retail hardpoint locations and traverse limits still need a hull-by-hull comparison.

Portable missile and torpedo racks keep their rails parallel to the thrust axis. Each bracket follows a continuous patch of exterior plating. Guide shoes hold the loaded rounds against the carriage and leave room for their stabilizers to slide through the reload and launch stroke. An audit of the old placements found the launching hull crossing a sampled cartridge path on 5 of 59 pilot installations and 26 of 354 NPC installations. The current test checks the Javelin and Sunslayer on every pilot hull and on both sides of the NPC hulls at scales 0.9, 1.3 and 3. It also checks banked launches from moving carriers. Named flight racks use the same hull fitter. Kiln Two points its Starkiller toward the depot during its attack pass. Ward’s disruptor and Shear’s torpedoes leave their visible rails. Selvedge keeps its empty Starkiller tube after reload and the salvaged Null Letter wreck keeps its bolted case. Cedar’s capital batteries retain their own hardpoint geometry.

## Smooth player weapon tracking

Player mounts now track in hull-relative yaw/pitch using time-based damping. Forward mounts stay inside their existing 60-degree cone; dorsal/ventral turrets retain their existing hemisphere limits. Rear-heading wrap takes the short turn, and pitch bases remain well-defined near vertical aim. Projectiles and beams use the current rendered barrel axis rather than instantly pointing at the desired target while the mesh catches up. Tracking state advances with flight simulation and pauses with menus.

Recoil adds overlapping pulses instead of resetting a barrel to rest on each shot. This preserves barrel position at a repeat shot and settles after firing stops; the same recoil helper is used for NPC weapons. NPC tracking now advances between volleys as described below; per-hull joint limits and original tracking-speed tuning remain unfinished.

## Continuous NPC weapon tracking

NPC combat and retreat updates now steer each mount between volleys. Idle mounts damp back toward the hull's forward direction. Rendering, recoil and firing share `npcMountPose`, so a shot begins at the visible muzzle along its current tracked direction. Forward mounts retain the NPC 36-degree cone, and dorsal/ventral turrets reject targets below their mounting hemisphere. These generic limits are not hull-specific obstruction geometry. Structures/capitals retain their prior simplified weapon handling.

## Visible missile ammunition

External player racks now expose loaded ammunition as separate missile meshes. A shot cycles to the next rail and leaves that rail empty; if enough reserve remains to refill it, a replacement slides forward during the existing 1.4-second cooldown. Standard launchers use four rails and torpedoes one. The final shot leaves an empty rack. The projectile starts at the loaded round's position and retains its model. These are provisional mechanical layouts; original rack capacity and hull-specific launcher placement remain unaudited.


## Pilot’s seat and transit

The 59 ship definitions select a fitted instrument deck. Four canopy and panel designs support the different hulls. Seat position, finish, switch hardware, scope and the current hull diagram vary by model. The projected panel geometry keeps readouts and click targets on the same glass as the camera banks or resizes. Six marked switches follow the flight-control state. The throttle, drive and shield warning lamps respond to the simulation. Orders, contacts, weapon controls and radio captions are available in the dash. The chase view retains its HUD.

Gate acquisition, crossing and release use the signed ring normal. The fog begins at the gate plane and stays behind the external ship. The Choir sphere uses a second architectural texture to retain district detail at the city approach. The active checkpoint and remaining work are in the [handoff](HANDOFF.md).


## Civilian docking corridors

The original flight manual describes selecting a berth and requesting docking control. The campaign playthrough shows the planetary approach using a fixed orbital ring. Rook Meridian now assigns the same physical entrance to pilots and NPCs at ordinary stations and planets. Arrival brakes the ship, brings it around the body where necessary, and finishes on the entrance normal. Launch follows the same axis outward. Five planetary surface families use additional near-field textures as the ground fills the windshield. [Freelancer flight manual, pp. 10–11](https://download.wcnews.com/files/manuals/Freelancer%20-%20Manual.pdf#page=10) · [Campaign playthrough](https://www.youtube.com/watch?v=zpTCBJeaI4Q)

Night Ferry and the Pale Reach research base have dedicated entrances, moving pressure doors and queued departures. Slate Reach, Quiet Landing and the Frostline prison also have dedicated berths. Other campaign facilities still need individual geometry, clearance and camera reviews. Collision tests cover the rendered surfaces of ordinary stations, bay hardware and orbital rings. Full moving-hull contact, travel scale and every approach under traffic remain open.


The pilot hull now has continuous mesh contact with the station and gate assemblies, trade-lane frames and ordinary rotating asteroids. Planets contact the actual moving hull against a sphere. The Go To planner accounts for surface distance and the ship’s speed when steering around a body. Fitted barrels, turret bases and yokes, launchers and visible ammunition now share those sweeps. Amber Rest’s fitting slips use their rendered trusses for fire and flight. A nearby gate, crane or fitting slip on a Go To course also gets a clearance check against the fitted ship. Moving traffic now sweeps hulls and fitted weapons against each other using relative displacement. Go To yields to transverse traffic and steers around an oncoming ship. Civilian routes arbitrate crossings, while ships on scripted formation, berth or lane tracks keep their assignments. Remaining cases include rotation during a contact, simultaneous impacts, special campaign structures and crowded multi-obstacle routes.

Regional nebulae now use a seamless second texture for thin dust and gas filaments. The large panorama supplies the location’s colors and cloud shapes. The city uses a separate architectural layer. Capture the surface at its closest playable distance when auditing additional environments.

Free-flight pitch now continues through either pole. Cockpit and chase cameras, mouse steering and saved orientation follow complete loops. Ordinary station and planet navigation targets the berth approach. System crossings check an initial free-flight corridor before releasing control. The independent courier trial now times seven longer legs after a starting ring, checks forward passage through each aperture and restores the same course on reload.

The flight computer can steer through a pole to acquire a waypoint, including while inverted. At the Battleship Wager, ships enter through physical starboard shutters. Pilots can watch the Greenwater grid, first gate and finish from inside the same gallery visible on arrival. Interior sightlines and fitted berths at other story ports remain under review.

Bellwether’s ore lane checks five forward crossings at the actual ring openings. Its mine has a working freight lock, moving ore hoists and a weighhouse overlooking the channel. Quill launches his transport through the lock before the player’s departure. Regression coverage includes hull clearance, stationary hull contact with a moving skip and a save inside the launch sequence. The comparison with the original campaign’s mine approach and interview is recorded in [Hollis’s Wager](CAMPAIGN-REBUILD.md#chapter-six--holliss-wager).


The ammunition counter supports eighteen retail missile, torpedo, disruptor and experimental warhead feeds, ten mine cartridges and three decoys, plus the Meridian Keystone. Dealer stock and onboard stores have separate views. Launcher rounds, mines and flares retain their identity after refits. Buying and selling use the same unit price, with a fifty-round limit per bin. Legacy surplus remains usable or saleable. The Hollow Dawn hunters, Hollow Crown trials and six loaded Veil fighters retain any rounds or freight a pilot could not take. The notebook records the actual cartridge and shows its rotating model.


Unshielded hits on a player’s fitted secondary launcher damage the individual case. Surviving launchers retain their condition in the locker and can be repaired at the equipment counter. Destroying a case exposes the hull to the remaining impact and leaves its ammunition available for a replacement. The 17 retail launchers use the original equipment hit points. The expansion Keystone uses the basic torpedo case rating of 1,405. NPC fighters with identified missile and cruise disruptor models expose their fitted racks to the scanner, tracking reticle and fire. Each surviving rack fires from its own position. The pilot can shoot off one without consuming its reserve rounds or disabling the other. The Silt Sound scout carries its Catapult and Hornet on separate mounts in the original loadout. Kiln Two’s scripted torpedo tube uses its retail Starkiller case and retains damage during the Foundry assault. Kiln Lead can complete a disarmed run using guns. Original hull-specific socket placement, unidentified generic NPC missiles, other scripted torpedo tubes and capital batteries remain open. [Retail NPC loadouts](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts.ini) · [Original launcher records](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/weapon_equip.ini#L269-L1523)
