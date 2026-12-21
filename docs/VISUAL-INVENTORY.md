# Visual refresh inventory

Use this to choose the **next physical design to fit**. A registry name, a procedural variation, a reference painting, a measured model and a reviewed in-game shot each answer different questions. This inventory makes no visual approval decisions. Follow [the fitting guide](REFERENCE-FITTING.md) for design review, held-out angles and motion checks.

See [flight animation review](FLIGHT-ANIMATION.md) for the companion checklist covering normal gameplay, scripted events and transitions.

## Next reference work

| Priority | Visible subject and current evidence | Specific next comparison |
| --- | --- | --- |
| 1 | **Hearth motor pool.** [Handover](../assets/art/hearth-handover.webp), [bench](HEARTH-BENCH-FIT.md), [tag](HANDOVER-TAG-FIT.md), [airframe sheet](art-reference/waylark/sheet-01.png), [starter laser](WAYLARK-WEAPON-FIT.md) | Reuse the bench camera and inspect the parked ship silhouette, stairs, clipped engine stand, overhead hoist, open bay and distant catwalk against the painting. Record the sightlines past both people before requesting a reverse view, measured overhead plan and cart close-up. The bench comparison also flags unidentified background figures. |
| 2 | **Waylark loadout.** [Writ sheet](art-reference/waylark-weapon/writ-mk-i.png) covers the laser. The launcher, shield and thruster below are separate objects. | First cover Flight Dart from below, both ends, loaded and empty. Check row spacing, hardpoint feet and an exiting round against the fitted wing. Then do Lookout I and Slipway at the service apron, including shield case wear and the nozzle under thrust. |
| 3 | **Waystation Nine, Silver Reach Shipyard and Juniper Reach Station.** [Station painting](../assets/art/object-station.webp) is a ring. [Yard painting](../assets/art/object-shipyard.webp) is a gantry. | These three examples cover 118 station contacts using three base forms. Measure hub, spokes, trusses, berthing mouth and fly-through from above, below and pilot height. Keep separate designs for the eight-spoke ring, six-spoke ring and four arms. Check the actual outer body before using the yard painting for a shipyard name. |
| 4 | **Hearth arrivals and bar.** [Apron](../assets/art/hearth-apron-aftermath.webp), [arrival](../assets/art/hearth-kez-arrival.webp), [booth](../assets/art/hearth-bar.webp) | Fit the stretcher, wheels, ward doorway and reader at the transfer. Check hand, wheel and sill contact over the whole crossing. Then measure the booth, glass, counter and window from the seated reverse. Keep each item tied to the shot that shows it. |
| 5 | **Oathkeeper and Broadback.** [Fighter](../assets/art/chase-patriot.webp) and [freighter](../assets/art/chase-rhino.webp) have rear-view leads. Each serves three named ship entries. | Obtain side, bow, dorsal and underside views per hull, plus a hardpoint detail. Test variant liveries, ventral turret clearance and landed feet on the common hull. Give Mainspring its own racing silhouette and cockpit brief. |
| 6 | **Hearth and Golden Hollow.** [Capital horizon](../assets/art/horizon-capital.webp), [landing ring](art-reference/golden-hollow-landing-ring.webp), [Copperfield launch example](COPPERFIELD-LAUNCH-SURVEY.md) | Align orbit, terminator, low pass and the actual apron horizon. Test the moving ring leaves at both clearances with one light ship and one freighter. Compare one unseen longitude and a different time of day. |

## How to reproduce

From the checkout root, with Node 22 and `GAME_ROOT` unset, run the following. No browser, model donor, private review site or pilot save is required. The script prints to stdout and does not edit this file.

```sh
node scripts/play/visual-inventory.mjs --check
node scripts/play/visual-inventory.mjs --find 'Flight Dart'
node scripts/play/visual-inventory.mjs --find 'Waystation Nine'
node scripts/play/visual-inventory.mjs --json > /tmp/rook-visual-inventory.json
node scripts/play/visual-inventory.mjs > /tmp/rook-visual-snapshot.md
```

The default output starts at the snapshot marker below. Review changes and replace just that section, including its marker. Update the priorities if the actual artwork, fit status or player route changes. `--check` compares the generated text, checks the listed art leads and scene files and flags unresolved station draws. New geometry can preserve the same counts. Diff the JSON for the actual position fingerprints.

- `ships` includes raw hull IDs, legacy mesh keys, display names, shared variants, cockpit frame, candidate chase path and the known Waylark sheet. `objects` holds one record per sampled equipment path. Group by **family and shape**. `--find` returns every name sharing a matched shape in that family.
- `places` includes raw and displayed system names, body keys, submitted mesh names, berth draws, apron frame and horizon. `stationModels` contains exact position fingerprints of ordinary station IDs seen on that route. Each system starts from a fresh Free Flight pilot with the primary port selected. A close software-path camera dispatches each station and globe through `drawContact` at time zero. This samples routing without rasterizing the scene.
- `leads` lists selected hand-matched art paths. `rooms` links the seven cast sources to literal landmark calls. `landmarkUses` maps all exported keys to loaded source files. An empty result may mean an indirect call, a dynamic key or a helper defined in the same module. The bar mesh, for example, is constructed in `hearth-bar-room.js` and requested in `hearth-arrival.js`.
- Exact shapes compare the ordered triangle positions as Float32 arrays. Colours, UVs, emission, animation, external imports and optional fittings are outside this comparison. Seeded barrel lengths, tiny wear details and even triangle order can split visually related forms. The catalogues cover default builders and include NPC-only records. Actual availability depends on story, market and rank.

## Where to inspect each family

| Family | Source entry points | Evidence and remaining distinctions |
| --- | --- | --- |
| Hulls, capital ships and traffic | [Universe](../src/universe.js), [ship library](../src/ship-models.js) `Models.ship`, [flight](../src/flight-view.js) `shipMesh`, [notebook](../src/notebook.js) `notebookModel` | [Waylark](../src/waylark.js) has a dedicated builder. Check patrol and command variants, stripped hulls, broken trains, detachable pods, recovery ferry sections and [armored transport](../src/armored-transport-model.js) separately. Chase lead matching uses legacy hull stems with cruiser and Choir fighter exceptions. A filename does not prove the painting covers the current mesh. |
| Cockpits and controls | [Cockpit](../src/cockpit.js) `cockpitFit`, [control inventory](../scripts/play/cockpit-control-inventory.mjs) | Four forward and aft painting pairs support per-registry seat position, zoom, switch type, panel role and accent. Test aft visibility and live instruments on each family. |
| Guns, turrets and batteries | [Equipment](../src/equipment-models.js) `weapon`, `turretHousing`, [ship equipment](../src/ship-equipment.js) `renderArticulatedWeapon`, [Writ](../src/waylark-weapon.js) | The standard mounted column samples `Items.mountedWeapon`. The player’s fixed Writ instead draws a separate articulated assembly. Compare an ordinary laser and a Hooktooth Turret, then the split emitter, crystal cradle, [gate guns](../src/built-gate-guns.js) and [ring guns](../src/planet-ring-guns.js). |
| Launchers, shields, boosters and dispensers | [Hardware](../src/hardware.js), [launcher mounts](../src/missile-rack-mounts.js), [ammunition](../src/ammunition.js), [dealer](../src/dealer.js) | The dealer assembly, base rack, fitted guides, rounds and jets have separate paths. The rack acquires guides and hull-specific brackets. Mine and flare projectile counts use cartridge-backed specs. Inspect the feed, ejection and plume clearance separately from the loose model. |
| Goods, artifacts, mission freight and salvage | [Equipment](../src/equipment-models.js) `commodity`, [critical freight](../src/critical-freight.js), [wreck search](../src/wreck-search.js), [graveyard](../src/dawn-graveyard.js) | Nine cargo names currently share the Consumer Goods geometry, including Survey Drones and Habitat Seeds. Decide whether labels and finishes suffice before requesting new shapes. Check the Ward Transfer Spool, loose cases and recovery fittings in the notebook and at pickup scale. |
| Stations, docking and port scenes | [Contacts](../src/flight-view.js) `drawContact`, [berths](../src/berths.js), [apron](../src/port-vista.js) `portVistaPlan` | Body, moving berth, foreground apron and resident room are distinct. [Silver Harbor](art-reference/silver-harbor-modules.webp) has a module reference. Wager adds a gallery to hull 36. Campaign states can introduce the Night Ferry and the compressor station at Verdant Reach. The free-flight sample also includes refinery contacts absent from the port registry. |
| Planetary bodies, rings and terrain | [Surface](../src/orbital-surface.js) `planetSurfacePath`, [planet ring](../src/planet-ring.js), [Copperfield](../src/copperfield-rendering.js) | The renderer seeds geography by system and name, with weather and special star paths. Planet, disc, cloud, orbital detail and horizon textures are separate evidence. The [Westward Isles](../src/brass-spire.js), [Silent Arch](../src/silent-arch.js) and [Veil-13](../src/veil-system.js) builders explicitly remove placeholder planets in this state. Keep those absences off the art queue. |
| Gates, jump holes, lanes and racing | [Transit](../src/portal-effects.js), [ship library](../src/ship-models.js) `builtGate`, `gateRotor`, `tradeLane`, [landmarks](../src/landmarks.js) `wagerFrame` | Check [gate art](../assets/art/object-gate.webp) against powered and idle shapes. Capture the aperture, mechanical ring, blackout state, travel effect, relay and timed race frame separately. |
| Mining, debris, structures and endgame | [Asteroid routing](../src/mesh-contact.js) `asteroidTemplate`, [flight dispatch](../src/flight-view.js), [landmarks](../src/landmarks.js), [lair](../src/lair-core.js) | Start with [rock art](../assets/art/object-rock0.webp), ice spikes, a mining cutter and the ore transfer head. Mission-only cells, generator shutters, shell districts, prison rescue and cloaked hulls need dedicated staged inspections. Fresh-pilot counts cannot establish that coverage. |

### Rooms and interaction props

Use the [cast appearance audit](CAST-APPEARANCES.md) and [neutral review index](NEUTRAL-CAST.md) for people. The following props need their own visibility and contact checks when staging the actors.

| Scene | Source and current art leads | Objects to separate |
| --- | --- | --- |
| Hearth arrival | [Route](../src/hearth-arrival.js), [landmarks](../src/landmarks.js), [painting](../assets/art/hearth-apron-aftermath.webp) | Relief boat, boarding stair, stretcher, ward leaf, admission reader, binding and service carts |
| Hearth bar | [Room](../src/hearth-bar-room.js), [painting](../assets/art/hearth-bar.webp) | Booth, table, glassware, towel, rail, pendants, window and exterior traffic |
| Motor pool | [Room](../src/hearth-motor-pool.js), [painting](../assets/art/hearth-handover.webp) | Bench, tag, stairs, landing gear, hoist, engine cradle, rolling hubs, power cart and rear catwalk |
| Tobin’s workshop | [Workshop](../src/tobin-workshop.js), [mat](../assets/art/tobin-repair-mat.webp), [docket](../assets/art/tobin-panel-docket.webp) | Panel cart, castors, ink, receiving counter, jambs, yard and rain |
| Lantern workshop | [Workshop](../src/lantern-workshop.js), [instruments](../assets/art/lantern-instruments.webp) | Seat, ratchet, press screw and rail, gauge, feeler, register and cloth |
| Beckford lab | [Lab](../src/beckford-lab.js), [painting](../assets/art/beckford-lab.webp) | Bulkhead, lamp, specimen, stage and bulletin at every stop |
| Slate custody | [Deck](../src/ashby-custody.js), [painting](../assets/art/slate-receiving-deck.webp) | Pod, pressure wheel, dial, needle, cart, berth and shutter |

Other locations include [resident rooms](../src/quiet-hollow-residents.js), [rift rooms](../src/rift-rooms.js) and additional painted campaign scenes. Encounter-specific overlays, speech-only characters, loose procedural effects and all possible combinations of damage, weather, fit and camera are outside the generated totals. Re-run a target campaign checkpoint before expanding a named scene.

<!-- visual-inventory snapshot -->
## Registry snapshot

Computed by `node scripts/play/visual-inventory.mjs`. The tables group related work. See the JSON for individual entries and full position hashes.

### Hulls and cockpits

| Starting pilot | Hull | Guns | Launcher | Shield | Thruster |
| --- | --- | --- | --- | --- | --- |
| classic | Waylark | Writ Mk I | Flight Dart | Lookout I · light fighter | Slipway thruster |
| free | Waylark | Writ Mk I | Flight Dart | Lookout I · light fighter | Slipway thruster |

59 named ship entries use 38 model IDs. 14 IDs carry multiple names. Another 14 hull IDs are outside the ship registry. All 52 base hulls produce 52 distinct position streams.

| Model ID | Ship names using that hull |
| --- | --- |
| 0 | Waylark, Waylark Surveyor |
| 5 | Oathkeeper, Lantern Interceptor, Lantern Vanguard |
| 6 | Breakwater, Breakwater Siege |
| 7 | Broadback, Broadback Pathfinder, Lantern Expedition |
| 8 | Courser, Briar Interceptor, Briar Vanguard |
| 10 | Cleveland Bay, Briar Expedition |
| 11 | Kingfisher, Kestrel Interceptor, Kestrel Vanguard |
| 13 | Silkworm, Kestrel Expedition |
| 14 | Nachtwind, Anvil Interceptor, Anvil Vanguard |
| 16 | Eisenwal, Anvil Expedition |
| 20 | Dirk, Wayfarer Interceptor, Wayfarer Vanguard |
| 23 | Salt Caravan, Wayfarer Expedition |
| 24 | Velite, Tempest Interceptor, Tempest Vanguard |
| 29 | Packhorse, Tempest Expedition |

Single-name hulls are Nightjar, Shrike, Goshawk, Crowned Kite, Banneret, River Serpent, Sturmkrone, Needlefish, Cutlassfish, Mako, Estoc, Backsword, Tribune, Colossus, Black Cur, Lurcher, Jackal Crown, Mainspring, Sounder, Capstan, Glasswing, Lintel, Bale, Morrowglass. Additional hull IDs cover CSV, Armored Transport, Transport, Train, Concord Cruiser, Concord Dreadnought, Night Ferry, Choir Fighter, Choir Battleship, Large Train, Two-pod Transport, Four-pod Transport, Breakwater Command, Larch Breakwater.

Cockpit frame use across ship entries is courier × 5, scout × 11, fighter × 26, hauler × 17.

32 IDs have a candidate chase painting by filename. Without a chase match or a linked hull study, check CSV, Armored Transport, Transport, Train, Concord Dreadnought, Night Ferry, Choir Battleship, Mainspring, Sounder, Capstan, Glasswing, Lintel, Bale, Morrowglass, Large Train, Two-pod Transport, Four-pod Transport, Breakwater Command, Larch Breakwater.

### Equipment and cargo

| Mesh path | Entries | Distinct positions | Largest identical group or first example |
| --- | --- | --- | --- |
| Gun inspection | 302 | 302 | Writ Mk I |
| Standard mounted barrel | 302 | 302 | Writ Mk I |
| Launcher inspection | 18 | 7 | Flight Dart, Slingstone, Trebuchet and 3 more |
| Base rack | 18 | 2 | Flight Dart, Slingstone, Trebuchet and 12 more |
| Missile body | 18 | 18 | Flight Dart |
| shield | 110 | 33 | Bulwark 1, Bulwark 4, Bulwark 7 and 9 more |
| thruster | 9 | 5 | Standard thruster, Longburn thruster, Flashpoint thruster and 1 more |
| mine | 13 | 2 | Mooring mine dropper, Heelhook mine dropper, Mudpike mine dropper and 7 more |
| countermeasure | 6 | 2 | Chaff dispenser, Veil dispenser, Lantern escort dispenser |
| Mine round | 10 | 9 | Mooring mine dropper, Heelhook mine dropper |
| Flare round | 3 | 1 | Spangle dispenser, Picket Flare dispenser, Whitecap dispenser |
| Cargo | 46 | 31 | Consumer Goods, Survey Drones, Habitat Seeds and 6 more |
| Artifact | 16 | 6 | Pilgrim Compass, Verdant Memory, Clockwork Pearl and 3 more |

Use these gun families to plan shared sheets. 105 gun records are turret flagged and 10 are marked NPC only.

| Weapon kind | Entries | Turret flagged | Example |
| --- | --- | --- | --- |
| laser | 68 | 31 | Writ Mk I |
| plasma | 30 | 12 | Kiln Edge Mk I |
| photon | 41 | 12 | Crossfeed Mk I |
| particle | 28 | 9 | Brawley Mk I |
| pulse | 22 | 9 | Stillwave |
| tachyon | 53 | 20 | Cutpurse 1 |
| neutron | 36 | 9 | Palisade Mk I |
| prototype | 15 | 0 | NINTH CHOIR |
| nomad | 9 | 3 | Choir Harmonic Driver |

The 16 artifact names also occur in the goods list and are counted once.

### Locations, stations and worlds

49 systems list 200 ports. 197 match a spawned body by system and registry name. Entries without a match are Chugoku I (Westward Isles), Tohoku I (Silent Arch), Sigma-13 I (Veil-13).

The free-flight sample has 174 station contacts. Groups use the first body draw after separating berth draws. Shared capital hulls use the model ID. Attachments can differ within a group.

| Body key | Contacts | Registered | First named example |
| --- | --- | --- | --- |
| s0 | 47 | 47 | Waystation Nine |
| s2 | 39 | 39 | Silver Reach Shipyard |
| s1 | 32 | 32 | Juniper Reach Station |
| Veil-19 refinery true | 28 | 1 | Golden Gate Station |
| hull 36 | 13 | 13 | Slate Reach Command |
| badlands-repair-rock | 1 | 1 | Lantern Reach Station |
| pale-reach-asteroid | 1 | 1 | Pale Reach Station |
| prison-ward | 1 | 1 | Juniper Harbor Station |
| golden harbor custody | 1 | 1 | Golden Harbor Station |
| slate-freight-works | 1 | 1 | Slate Landing Station |
| quiet-night-office | 1 | 1 | Quiet Landing Shipyard |
| brass-spire-rock | 1 | 1 | Brass Spire Station |
| silver-outcrop | 1 | 1 | Silver Spire Station |
| cedar-stone-span | 1 | 1 | Cedar Spire Station |
| amber-rest-ironstone | 1 | 1 | Amber Rest Station |
| lantern-ice-core | 1 | 1 | Lantern Anchor Station |
| verdant-basalt | 1 | 1 | Verdant Gate Station |
| s6 | 1 | 1 | Brass Hollow Station |
| juniper-processing-works | 1 | 1 | Juniper Hollow Station |
| shelf mining berth stone | 1 | 1 | Glass Hollow Station |

The 83 globe contacts include stars and moons. Texture families are terran × 15, desert × 10, ice × 14, gas × 8, redMoon × 2, blueMoon × 4, cobalt × 6, whiteStar × 1, yellowStar × 2, greyhaven × 1, redStar × 2, crater × 3, volcanic × 6, jade × 1, amethyst × 2, ocean × 2, iceGas × 1, blueStar × 2, dyson × 1.

Apron frame use for matched ports is trade × 63, surface × 49, yard × 11, naval × 37, rock × 7, ore × 21, lab × 6, race × 1, grower × 1, cedar × 1.

Transit objects by dispatch are built gate × 84, hole × 142, lane × 688, relay × 58, ring × 43, Choir gate × 2. Counts include both ends of routes and intermediate relay pieces.

Other spawned contacts by type are rock × 6722, traffic × 284, wreck × 150, beacon × 8, hazard × 490, waypoint × 169, installation × 115, enemy × 11, rangeMine × 20, kesselFrame × 63, surveyCollar × 4, kesselWreck × 28. These are instances, including logical contacts.

### Scene cross-check

7 cast scenes contain 32 appearances of 20 people. 22 port rooms have resident lists. The game exports 324 landmark keys and 311 have literal member references in the scripts loaded by index.html.
