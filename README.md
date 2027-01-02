# Rook Meridian

A single-player spaceflight, trading, and combat game for the browser, based on Digital Anvil’s 2003 game [Freelancer](https://www.mobygames.com/game/8565/freelancer/). Fly with mouse and keyboard, a gamepad, or touch and tilt. Dock at ports, trade cargo, refit your ship, and follow two campaigns or take independent contracts.

Created by [infinite8looper studios](https://infinite8looper.github.io/). Rook Meridian is open source under the [MIT license](LICENSE). The [contributing guide](CONTRIBUTING.md) includes example prompts for designing materials, ships, missions, and locations.

[**Play Rook Meridian in your browser**](https://infinite8looper.github.io/rook-meridian/)

The MakeHuman Community’s CC0 human mesh supplies the underlying anatomy for the Hearth bar cast. The character portraits, costumes and performances were made for Rook Meridian. [Cast sources and adaptation notes](docs/HUMAN-ANIMATION-RESEARCH.md#fitted-heads-and-hands-at-the-hearth-bar)

## Play locally

Use Node.js 22 or newer. The local server supports seeking in recorded radio calls and review movies.

```sh
npm run preview
```

Open **http://127.0.0.1:8080/** to play. The game starts at `index.html`. The original single-file prototype is available in [GitHub history](https://github.com/infinite8looper/rook-meridian/blob/9296e75/Rook-Meridian.html).

In a WebGL-capable browser, choose **Options → Render resolution → Native** to draw the ship and station scenes at your display’s physical resolution. Audio starts after your first interaction. Saves are stored locally in your browser; use **Flight menu → Export pilot** for a portable backup. Saves on localhost and GitHub Pages are separate, so export/import to move between them.

To [save or restart](#named-pilot-checkpoints), press <kbd>Esc</kbd> in flight or open **Flight menu** while docked. With autopilot or cruise on, the first <kbd>Esc</kbd> returns the helm and the second pauses.

## Flight controls

The table shows the defaults. In **Options → Edit keys**, choose a flight control and press its new key. If another control uses it, the two swap. The flight prompts follow the change. Prompts print keys in square brackets: “Dock [2]” means press <kbd>2</kbd>. No control needs the function row. F1–F8 still work for anyone used to them.

**Ship** and **Target** flank the hull, shield, throttle and power readouts. Drag a model to turn it, or focus the model and use the arrow keys. Select a numbered pin or system name to see its equipment and condition. Close with Esc. On a contact, choose **Track** to aim at a particular fitting. The flight continues while you inspect it.

| Action | Controls |
| --- | --- |
| Steer | Left-drag anywhere on the flight display. Space toggles continuous mouse steering, including over the instrument panel. Hold pitch to keep looping through either pole. Go To can also cross straight over a pole. |
| Aim / fire | Aim with the mouse. Tap the right button for one volley or hold it for sustained fire while left-dragging. J also fires. |
| Throttle | W / S or mouse wheel |
| Strafe / lift | A / D, I / K |
| Afterburner / cruise | Tab / C or Shift+W |
| Engine kill / reverse | Z / X |
| Select / closest hostile | Left click or T / R |
| Go To or Track / Dock / Formation | 1 / 2 / 3, or Enter when the order plate asks |
| Cancel maneuver or leave a lane | Esc or Free flight |
| Interact / salvage / missile | E / B / Q |
| Nanobots / shield battery | G / F |
| Drop mine / launch countermeasure | H / Y |
| Map / contacts / pause | M / L / Esc |
| Cockpit ↔ chase / rear view | 4 / hold V |
| Minimize / expand target and weapon panels | Backspace closes open panels or reopens both. Tap each panel’s − / ＋ switch or use Controls → Ship to adjust it separately. |
| Turret view (equipped hulls) | U; mouse rotates aim |
| Arm or stand by a gun or turret | Option+1–9 (Alt on Windows and Linux) in the order of the Weapons list, or click the list |
| Fire one hardpoint | Hold Numpad 1–9 or 0. On a laptop, hold the backquote key and the matching number. |

**Flying with the helm.** Select a moving friendly ship and press <kbd>1</kbd> to follow astern. Press <kbd>3</kbd> to take a formation slot. The green lamp means the order is active. Pressing the same control again releases it. To cross with a wing, join before the leader reaches the lane. On your own, select the ring and use <kbd>1</kbd> to line up or <kbd>2</kbd> to request passage and cross. Check the direction of the next relay before committing.

In chase view, amber marks the active maneuver on the flight-mode strip. In the cockpit, the same six commands operate labeled switches on the rail below the central instrument. A green lamp marks an engaged switch. Select a contact to enable the applicable modes, then click an icon or use its shortcut. Pressing the active **Go To**, **Dock** or **Formation** control again cancels that maneuver when cancellation is available. The amber brackets show the navigation target or formation slot. **Mouse flight** adds a steering line from the nose to the cursor.

The in-game flight manual includes gamepad controls and weapon-mount bindings. The purple THRUST gauge shows afterburner reserve; flight status reports low reserve, cruise charging and cruise disruption countdowns alongside your active maneuver.

Launches start in the cockpit. On some departures, open **Controls → Ship** to watch the local camera feed. The flight continues while you watch. Choose **Return to flight** or press <kbd>Esc</kbd> to leave the broadcast.

The cockpit traces planetary horizons, ships, gates and weapon fire as labeled wireframes where the canopy frame blocks the view. At launch the port-side emitter draws the major grid, fills in the fine lines, then scans in windshield tags and finally the three-dimensional outlines. Two sets of curved field lines wrap around the seat, passing in front of all three instrument screens. Six fine traces run between neighboring major lines. A traveling scan leaves a short phosphor trail. The contact image refreshes in discrete steps, with visible gaps between pixels. A hit can knock a strip of the picture out of alignment. A worn projector scans more slowly and drops rows until station service restores it. Severe hull damage can take it offline. Use **Ship → Projector check** or press backslash to check its condition. If the station shows **Repair HUD**, open it and pay for **Repair hull and cockpit projector** before launch. The center sight and contact labels need a working projector. [Launch from Sable Anchor in the Kestrel](https://infinite8looper.github.io/rook-meridian/previews/sable-departure.mp4?capture=e599523071cdffb4) · [Watch the projector start up at Foundry](https://infinite8looper.github.io/rook-meridian/previews/projector-ignition.mp4?capture=ddd486ead67fac8a)

![The cockpit projector tracing a planetary horizon across the roof and instrument surround](https://infinite8looper.github.io/rook-meridian/previews/cockpit-sphere-projector.webp?capture=df12f008b95c4f7f)

Hold <kbd>V</kbd> to look through the rear window from your seat, or open **Ship → Look back**. Tap **↶ FWD** on the lower sill to face forward again. The sill identifies an aft contact and its range. The warning lamps pulse when a hostile approaches from behind or the ship takes a hit.

| Courier | Fighter |
| --- | --- |
| ![Courier rear glass with brass fasteners and restraint straps](https://infinite8looper.github.io/rook-meridian/previews/aft-courier.webp?capture=fbd7c587cdbd27d1) | ![Fighter rear glass under an armored arch with warning lamps](https://infinite8looper.github.io/rook-meridian/previews/aft-fighter.webp?capture=dee9e56bb5b356bb) |
| **Scout** | **Hauler** |
| ![Scout panoramic rear window ringed by instrument lights](https://infinite8looper.github.io/rook-meridian/previews/aft-scout.webp?capture=6a0214b8b400eb0e) | ![Hauler rear window between hydraulic lines and work lights](https://infinite8looper.github.io/rook-meridian/previews/aft-hauler.webp?capture=6fb957c64d38c461) |

In the cockpit, drag the throttle grip to set thrust. Tap the green navigation lamp to approach the selected contact or return to manual flight. The amber lamp engages or cancels cruise. The red lamp opens ship status and acknowledges a caution. An active fault keeps the lens lit.

At Golden Hollow in Hollow Crown, select the planet and press <kbd>2</kbd>. Its two orbital berths can receive two ships at once. Watch the guide lights and hinged arms on your assigned approach. [Observe the civilian landing](https://infinite8looper.github.io/rook-meridian/previews/golden-hollow-landing-berths.webp?capture=168f3266a689d520) · [See the clearance from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/golden-hollow-docking-clearance.webp?capture=93f2037f9bbf2460)

Field rocks have individual fracture planes, proportions and mineral bands. A greenstone you revisit in the Verdant belt keeps the same exposed face. Shots and hull collisions meet that surface in both renderers. [Fly the Verdant basalt approach](https://infinite8looper.github.io/rook-meridian/previews/verdant-basalt-approach.webp?capture=206952a7758b921b)

## Flying on a phone

**Hold your phone sideways.** If you turn it upright, the game pauses and releases the controls. Turn it back to resume. When available, tap **Fullscreen landscape** on the rotation prompt to ask your browser to rotate the game. If the screen stays upright, turn off rotation lock.

On your first flight the game asks how you want to steer. Tap **Use tilt**, choose **Allow** if the phone asks for motion access, and hold the phone at your preferred flying angle. The game remembers your answer. To change it, open **Controls → Helm** on the center cockpit display, or **Options**, and tap **Use tilt** or **Stop tilt**. **Center tilt** resets your flying angle. The autopilot does its own steering, so tilt has no effect during Go To, docking or lane travel.

To travel, open **Controls → Ship → Nav map → Local system**. Tap a gate label or pick a destination in **Contact directory**. **Best path + jump** takes the available freight lanes and requests transit. Choose **Best path + dock** for a station.

If the ship slows on approach, look above the compass. **Yielding** means the pilot is letting another ship cross. **Auto Dock · 2 Ahead** means two ships have priority at your berth. Keep Auto Dock engaged and the ship will move in when the corridor clears.

When the selected contact offers an action, look beside **Controls** on the center glass. Close in until the key lights up. At a wreck this might say **Copy cabin track** or **Tractor target**. For a closer look, open **Controls → Ship → Target schematic**.

Tap a point on the windshield to shoot there. Drag to steer and tap with a second finger to shoot while turning. In chase view, tap the space around your ship. You can also fire at a selected hostile from **Combat**. Hold **Fire bank** for sustained fire or open **Mounts** to fire one gun, even while it is on standby.

On an escort run, tap **Combat → Objective** to pick up the current call for help. When the mark is a hostile ship, tap **Track** to turn with it through a close pass. On a keyboard use <kbd>N</kbd> then <kbd>1</kbd>. You still choose when to fire. The amber light shows a held trigger and flashes when the bank fires. If the contact passes behind you, the bank waits for it to come back into view. Tap **Release** or press <kbd>1</kbd> again to take the helm. Changing targets ends pursuit.

When the center glass shows instruments, tap the radar for **Contacts**, the hull diagram for **Ship**, or the middle readout for that hull’s specialty. On the Waylark it opens **Helm**. On an armed fighter it opens **Mounts**. A survey ship opens its field receiver during a survey assignment.

![Waylark center glass with interactive hull diagram, drive controls and radar contacts](https://infinite8looper.github.io/rook-meridian/previews/waylark-center-glass.webp?capture=3cc2ce708f86db10)

Use **Nav** to flash your wing lights when a lookout asks for a signal. [Answering Lantern’s lookout on a phone](https://infinite8looper.github.io/rook-meridian/previews/lantern-signal-portrait.webp?capture=0fb37122fd78db81)

The other console pages stay within reach in both views. **Helm** has throttle, boost, reverse and maneuvering thrusters. **Nav** has targeting, scanning, hailing, tractor beams, formation and docking. **Ship** opens the map, contacts, cargo and log, and switches camera views. **Close** returns the center display to its instruments.

![A hostile interceptor in the Waylark’s windshield above its touch-operated weapons console](https://infinite8looper.github.io/rook-meridian/previews/mobile-combat-console.webp?capture=0c46cc72f348d675)

Chrome phone emulation covered survey work, a four-ship bounty and a cold-cargo recovery, including pursuit, gunfire, shield recovery, surrender, tractor pickup and payment. On medical courier jobs, tap the sailing clock beside **Controls** on the center glass to open the waybill. Physical iPhone and Android flight checks are still open. [Mobile checklist](docs/FEATURE-PARITY.md#mobile-flight-and-interactive-cockpit-controls)

<img src="https://infinite8looper.github.io/rook-meridian/previews/mobile-courier-clock.webp?capture=4bf782ef1e48cac1" width="844" alt="Landscape Waylark cockpit with Orla Pike on the radio and a tappable 1:12 sailing clock beside Controls">

![Landscape phone viewport with tilt enabled on the Waylark’s ship display and an interceptor in the sight](https://infinite8looper.github.io/rook-meridian/previews/mobile-flight-helm.webp?capture=8a3636ee7eda779e)

## Repairing the shield generator

In a radiation cloud the field can still read full while the generator underneath it wears down. Open **Cargo → Shield generators** to check the mounted unit and spares. If the cockpit reports **GENERATOR FAULT**, save your batteries. They restore field charge and cannot fix a failed unit.

At a port, open **Repairs** to see the ship and the fitting in worst condition. Turn the hull to follow the marker. Pay for the generator repair or choose **Fit spare · free** if a compatible spare is aboard. The failed unit stays in the locker. On a short landscape screen, scroll the repair list beside the ship and use **Station menu** for the other counters.

**Repair all** includes the hull, cockpit projector, fitted equipment and damaged items in the locker. You can still repair each part separately. On a freight run, **Replace reserves** buys only the batteries and nanobots missing from the departure load. The quote updates after each purchase. Open **Service receipt** in the pilot log for an itemized bill.

## Finding a buyer

In **Rift-3**, look for **Half Measure** or **Pearl Diver** near Glass Anchor. Hail the captain to hear where the load is going. Scan the hold on both legs of the trip. Kit takes fuel to Pale Anchor and brings diamonds back. Sella delivers fuel to Willow Anchor and returns with beryllium.

In free flight or after The Hollow Choir, **Pale Anchor** and **Willow Anchor** have local patrols. If a raider closes to within 1.8 km while you’re within 3.5 km of either station, flash **Signal lamp** on the Nav console (press `]`) to call for help. You can also select the station and press <kbd>P</kbd> to hail it. Keep moving. A patrol has to reach the raider before it can draw the pursuit away, and you may find that neither ship is available.

Select the freighter and use **Formation** (<kbd>3</kbd>) before it enters a relay. You can [save inside the lane](#named-pilot-checkpoints) and resume alongside the same ship.

At a commodity counter, choose a quantity and tap **Compare buyers**. You can also compare goods already in **Cargo**. Sort by bid or distance. A local offer shows the approximate distance along the plotted route and the number of trade lanes. Distant offers show the number of known jumps. A purchased market report reveals only the port it covers.

Use **−**, **+** or **Max** on the buyer list to try a different quantity. The counter remembers the change and waits for you to confirm the transaction. If you recently flew from this port to a listed buyer, the comparison shows the last trip time and service bill. The second figure estimates what the selected load would earn at today’s prices with those delays and expenses. It excludes combat awards and salvage.

**Pin bid** keeps one buyer in the pilot log. After launch, open the log and show the next gate or destination on the chart. Choose **Best path + jump** or **Best path + dock**. If you choose a course while emerging from a gate or jump hole, the helm waits for the exit. **Cancel course** leaves you at the exit. Check landing rights and prices before selling. The log adds up payments from that buyer, including partial deliveries.

After a detour, open **Nav** or the cargo manifest and choose **Fly to buyer** to deliver a pinned shipment in the current system. The pilot log keeps the five latest freight statements, including cargo sales, losses, combat awards, repairs and supplies. The net excludes equipment purchases and unsold cargo.

## Surviving a firefight

Open **Weapons** to see which turrets can bear on the reticle. **HULL MASK** means part of your ship blocks the shot. **OUT OF ARC** means the mount cannot turn that far. Roll the ship or change your aim to clear the barrel. Each row lists the numpad key for firing that weapon on its own, including a gun you’ve put on standby. Zero fires hardpoint ten.

![The Broadback’s turret bank in flight](https://infinite8looper.github.io/rook-meridian/previews/broadback-turret-bank.webp?capture=3db71ca1a5efdcc7)

Select a ship within 2 km of its surface and press <kbd>O</kbd> to scan its equipment. The report lists each gun’s range and firing rate, and records the ship’s weapon charge at the instant of the scan. In the example below, backing off beyond 590 m puts both Parting Saws out of reach. The interceptor can still hit you with its Gatekeeper out to 1,080 m.

![The fitted weapons on a scanned interceptor](https://infinite8looper.github.io/rook-meridian/previews/raider-equipment-scan.webp?capture=95309460e88bc837)

<kbd>L</kbd> opens Contacts. Double-click a return, or select it and choose **Target status**. Switch between oblique, plan and profile views to see the shape of a ship, station or other contact. Click a numbered mount or its equipment row to track the fitting in flight. In **Schematic**, use the two arrows, semicolon (previous) or apostrophe (next) to step through the attached guns and launchers. An equipment scan reveals the cargo manifest separately. The number identifies the same fitting in all three views. A destroyed fitting is marked **Lost**.

On approach to a surveyed wreck, the same arrows select the fittings still bolted to it. The sight stays on the selected mounting point through a turn. Three Writ Mk III guns survive on each of the Sable Watch ships. A purchased bearing guides you there; the scope resolves the fittings when the wreck comes within sensor range.

![Second external gun selected in the cockpit sight on approach to Sable Watch Two](https://infinite8looper.github.io/rook-meridian/previews/sable-watch-component-sight.webp?capture=3aa60589f91b417c)

![Broadback scanner schematic with eight selectable gun and turret positions beside their equipment readings](https://infinite8looper.github.io/rook-meridian/previews/target-status.webp?capture=a2d8058ccbad0663)

For a live display, tap **Schematic** on the cockpit’s target terminal or the chase HUD. On a phone, open **Controls → Ship → Sensor returns** on the center display. Filter the list by **Important**, **Ships**, **Solars**, **Loot** or **All**. **Formation** lists your active leader and ships following the formation. Select a return and tap **Schematic** to inspect it while flying. The center display can scan a ship, hail it, or tractor selected loot.

![Waylark cockpit showing the scanned freighter on the starboard display and Turret 3 identified on the windshield](https://infinite8looper.github.io/rook-meridian/previews/cockpit-schematic.webp?capture=bfee441486690b43)

To disarm a fighter or freighter, select a gun or turret in its scan report. The cockpit and chase sights label that fitting and lead it for projectile fire. Bring down the shields and get a clear angle on the mount. Hull plating can block a shot from the far side. A destroyed fitting disappears from the ship and stops firing. Select **Target only** in Contacts to aim at the ship again.

![A selected weapon mount on a hostile interceptor](https://infinite8looper.github.io/rook-meridian/previews/tracked-interceptor-gun.webp?capture=8cd5047620978fbd)

Enemy fire can shoot off your own guns and turrets once your shields fall. Open **Weapons** to check a damaged mount’s integrity. A surviving gun still fires. At a base, tap **🔧 Repairs** to see the price for each damaged weapon, including spares in the locker. A destroyed gun leaves an empty socket and needs a replacement from the equipment dealer.

![The equipment counter quoting a repair for a worn gun](https://infinite8looper.github.io/rook-meridian/previews/weapon-repairs.webp?capture=c4c500afed6e2dfc)

Patrols and contract opponents are equipped for the surrounding system. The local shipyards, gun dealers and security level determine which hulls and weapons you are likely to face. A fighter bought in Dublin keeps its advantage when you take it back to the starting system.

Scan a contact to see its gun bank. Incoming fire can strip your shields and strike your hull or mounted equipment. A shield battery restores the field after collapse. During the defense of Bellwether, the gunboat fires on the pressure lock while interceptors split between your ship, the mine watch and the lock. Pulling an interceptor off the doors buys the miners time.

![The Waylark tracks the gunboat as fire crosses Bellwether’s pressure lock](https://infinite8looper.github.io/rook-meridian/previews/bellwether-under-fire.webp?capture=e6faa46177f47213)

## Bounty contracts

In a station bar, open **Job board** or visit **Dispatch**. The mission terminal lists each employer, assignment, difficulty and payment. Select a posting to read its orders and inspect the target faction before accepting. Local commissions below the terminal include courier runs, surveys, races and escort work.

![A pilot inspecting a live posting at the Hearth mission terminal](https://infinite8looper.github.io/rook-meridian/previews/hearth-mission-terminal.webp?capture=5fd6765b670a742d)

At Hearth’s arrivals bar, select a person or their place on the floor. Talk to the uniformed locals about work or ask a trader for news, an introduction or a directory report. Rook can meet other patrons during his first visit and return to Kade where he left off. [Bar residents and coverage](docs/RESIDENT-BARS.md)

![The floor plan and six current residents at Hearth](https://infinite8looper.github.io/rook-meridian/previews/hearth-arrivals-residents.webp?capture=916c74a626c297b6)

At Quiet Hollow Station in Hollow Lantern, open **Bar** and select a name or a seat. The residents change between visits. Warrant Guild hunters can sign a contract with you in person, and other patrons trade stories, sell passage coordinates or arrange a faction introduction.

![The occupied seats and named residents on a visit to Quiet Hollow Station](https://infinite8looper.github.io/rook-meridian/previews/quiet-hollow-residents.webp?capture=259e0bf115b268b9)

The bounty card charts the trip from the issuing port. Blue stretches follow trade lanes. Numbered diamonds mark the reported contact sectors. Take the contract, launch, then open **Controls → Nav → Plot intercept** on the cockpit display or chase HUD. Tapping the engaged control cancels the course.

At the sector, Lane Control identifies the raiders. Some jobs lead from a lone lookout to a second rendezvous. Watch for another pair turning in after the first group goes down. Clearing the last marked ship releases the contract payment in space. You can stay and tractor salvage. Landing or jumping away during an active fight costs you the contract.

The **Combat** page lets a touch pilot hold the gun bank on a selected contact, fire the launcher and use a shield battery without leaving the cockpit.

![Waystation Nine offering the Broken formation bounty](https://infinite8looper.github.io/rook-meridian/previews/bounty-dispatch.webp?capture=001252a1df8f5ecb)

![An interceptor in the windshield above the touch weapons console](https://infinite8looper.github.io/rook-meridian/previews/mobile-combat-console.webp?capture=0c46cc72f348d675)

## Border interdiction

At rank five, the bar board can issue a border watch. Cross into the assigned system, plot a course to the outer customs post and scan the bulletin. Three freighters pass between the customs masts. Scan within 700 m and compare **both the permit and the cargo** with the bulletin. A ship can carry the right goods under a different permit, or use the listed number for another load. The marked ship can leave the sector while you investigate.

| Contract | What to do after identifying the ship |
| --- | --- |
| Across the border | Hail the carrier and watch for a sealed H-Fuel sample to leave its rack. Tractor the sample and keep one unit of hold space for it. |
| Relay interdiction | Hail the service technician for a transmitter serial. Fly to the two repeaters, scan their serials and silence the one issuing false clearances. The licensed repeater carries distress calls. |
| Foreign pursuit | Follow the courier quietly. **Helm → Nav → Trail at 900 m** holds an aft position. During the exchange, stay 340–1,600 m away until both callers are recorded. Close on the fleeing buyer and scan for its invoice. |

Return to the issuing port and select **File border inspection** to receive payment. The pilot log keeps the scanned manifests, permit and finding during the job.

![The Waylark at the first marked contact on a border inspection](https://infinite8looper.github.io/rook-meridian/previews/border-patrol.webp?capture=055281b2816e4d68)

## Prisoner recovery

Rank-six custody jobs pay for a living passenger at the station that issued the warrant. Reserve one cargo unit. Cross the border, then open **Controls → Nav → Plot custody course**. The flight record or watch officer gives you a second fix.

- **Live warrant.** Stop the yard tug. If its pilot asks for terms, hail within 700 m to accept the surrender. Breaking the hull forces an emergency ejection.
- **Prisoner transfer.** Hail the custody transport. Use **Match transport** to fly alongside while its guard brings the collar up to pressure. Stay within 230 m for twelve seconds of transfer time. The jaws open and the capsule lifts free. If the raiders break the transport first, you have 42 seconds to recover the passenger.
- **Bring them back.** The payroll courier runs for a real passage. Its tracker marks the exit on your chart. Use **Plot escape passage** to cut the courier off or follow in **Orders** with a loaded cruise disruptor. When the sight reads **DISRUPT**, fire once. Impact starts a five-second countdown. **CLOSE** means you still need to get within 700 m. When **HAIL** lights up, press P or tap **Accept surrender** to recover the original pay sheet with the witness.

Select the loose capsule and tractor it. The target display shows remaining oxygen and seal condition. The occupied capsule locks into the recovery cradle, including when the commercial hold is full. On the transfer and payroll jobs, watch for a retrieval flight near the receiving port. Dock at Dispatch and sign the transfer to collect your fee. If you recovered the original, choose whether to attach it to the testimony or return it to the company.

![The custody transport on the live prisoner warrant](https://infinite8looper.github.io/rook-meridian/previews/prisoner-flight.webp?capture=e94da1de306bc43a)

## Contraband destruction

At rank three, look for **Burn the cache**, **Contraband purge**, or **Evidence disposal** on a station’s job board. Fly to the last relay contact and cover the sweep. After 64 seconds in range, Dispatch transmits the carrier’s coordinates. You can leave the lookouts behind and follow the new course. Destroying the carrier releases its cargo. The payment arrives in flight when you finish the cargo order, and any surviving escorts can still engage you.

The pharmacy run carries two nearly identical cartons. Scan their seals within 700 m, tractor the genuine medicine into one free cargo unit, and destroy the counterfeit. On the archive run, watch the transfer ship’s tractor. If it completes the handover, follow the archive to its new carrier. Shooting either ship during the transfer drops the spindle where the beam broke.

![The cargo carrier on the contraband investigation](https://infinite8looper.github.io/rook-meridian/previews/disposal-flight.webp?capture=08a207b46b6ce30f)

## Warrant contracts

At pilot rank six, Dispatch can issue a warrant for a named commander in a neighboring system. Plot the warrant course from **Controls → Nav**. A ferry purser, a repair tender or a packet relay holds the drive registration. Use **Hail** for the purser and **Scan** for the other two. The pilot log keeps the registration and the results of your close scans.

At the rendezvous, three ships fly a holding pattern. A scan within 700 m reads the fitted drive. Hold fire until the serial matches. A commander making for the extraction tender can be stopped with a cruise disruptor or by disabling the tender. The first two warrants pay in space.

On **Command interception**, the command ship ejects the original recall drum. A surviving escort can tractor it and tow it back to the tender. Pull the drum free with your own tractor or disable the towing ship. It takes one cargo unit. Return to the issuing port and choose **Dispatch → File dispatch drum** for payment.

![The marked commander on an active warrant](https://infinite8looper.github.io/rook-meridian/previews/warrant-flight.webp?capture=c2245d7aa166e48c)

![A command interception warrant at Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/warrant-dispatch.webp?capture=eee5ee24c098b5c6)

## Rook’s notebook

Open **Pilot log → Rook’s notebook**, or tap **Controls → Ship → Notebook** in flight. A close visual identification records a hull or location. Scanning a ship reveals its equipment and cargo. Under **Scanned ships**, select an individual vessel to inspect its paint, worn panels and surviving weapon mounts. Scanning that vessel again updates its record. Dealer inspections, recovered artifacts, and equipment from your own locker also leave entries. The record stays with that pilot after a sale or a jump. Drag a model to turn it, use the zoom buttons to inspect it, and select a category to browse discoveries.

![Rook’s notebook and its interactive ship model](https://infinite8looper.github.io/rook-meridian/previews/pilot-notebook.webp?capture=ff1c929e542ffa4f)

Waystation Nine runs a passenger car between platforms on its outer gallery. The lit compartments, access hatches, wing lights and engine lines are part of the live flight models.

| Approaching Waystation Nine | Detail of the operating gallery car |
| --- | --- |
| ![Waylark in chase view above the station’s passenger gallery](https://infinite8looper.github.io/rook-meridian/previews/gallery-car-approach.webp?capture=576d4c6ee9972a2f) | ![Window frames, roof vents and rail bogies on a moving passenger car](https://infinite8looper.github.io/rook-meridian/previews/gallery-car.webp?capture=1996cf1af21349eb) |

## Board races

At Dispatch, **Courier circuit** puts you on a sixteen-gate postal circuit against Nell Sayer. **Thread the needle** scores fourteen slalom frames of varying width. **Against the clock** has three six-gate sectors with independent cutoffs. Plot the timing grid from **Controls → Nav**, slow below 45 m/s, and wait for the recorded start call. Fly through the lit frames in order. Tap the race clock to inspect your splits. File the timing card back at the issuing port to collect the fee and record your best time for that course and difficulty.

![The timing gate and active race instruments on the postal circuit](https://infinite8looper.github.io/rook-meridian/previews/postal-timing.webp?capture=175e43eca4e9aefb)

## Installation strikes

At pilot rank 5, look for **Installation strike** at Dispatch. The board charts a route to the listening buoy. Use **Controls → Nav → Plot strike course**, scan the buoy within 550 m, then plot the bearing it gives you. Two gun platforms cover the installation. If a battery is behind you, select it and use **Face** in Orders to turn toward it. The fighter pair on the far side can break patrol and attack your support ship.

| Offer | What to do after silencing the platforms |
| --- | --- |
| Silence the battery | Keep the occupied pump intact. Hail Merrit Fenn’s launch within 700 m to release the moorings, then cover its departure. Formation helps you stay with the crew. |
| Clear the siege | Approach within 550 m and use **Designate depot** on the target display. Kiln flight carries the torpedo. Protect the bomber through its run and clear the remaining fighters. **Return to flight** leaves the demolition camera. |
| Gun platform | Scan the surviving signal archive to release its recorder. Tractor it into one free hold unit and return to the commissioning port. At Dispatch, compare the distress call, office acknowledgment and first impact, then file the original with Voss. |

![The armed installation identified by the strike contract](https://infinite8looper.github.io/rook-meridian/previews/strike-flight.webp?capture=d8a81db754418ceb)

The fee reflects the assignment and distance. After the job, the surviving installation or depot wreckage remains on the local chart. You can plot a return course and scan it again.

![The installation strike contract at Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/strike-dispatch.webp?capture=fa080f2c730f1646)

## Courier contracts

Leave one unit free in your hold. At the issuing port, accept a courier job from **Dispatch**. Approach the marked lighter and tap **Request case release** on the target display. Watch the clamps open. Select the numbered case and tap **Tractor target** when it is in range. **Controls → Nav → Plot courier course** guides you to the border. Dock with the marked gate or jump hole, then plot the onward leg.

![The Waylark approaching the dispatch lighter to collect its consignment](https://infinite8looper.github.io/rook-meridian/previews/courier-flight.webp?capture=c0da9ea2c0bcd32e)

| Offer | What the recipient needs |
| --- | --- |
| Sealed manifest | Scan the freight relay. At the destination, call Merrit Fenn at Dispatch and file the counterfoil recorded on your waybill. Merrit checks the records and releases the night shift’s pay. |
| Priority courier | Join the relief tender in formation for four uninterrupted seconds to stamp Orla Pike’s roster. The sailing clock then runs through flight and docking. Tap **Sailing** to read the waybill. |
| Diplomatic pouch | Hail the registry launches and compare their spoken replies with the cover sheet in **Ship → Cargo**. Approach the matching launch, transmit the seal, then deliver the deposition to Voss. Sending the seal to the wrong witness ends the contract. |

![The local courier offer at Waystation Nine Dispatch](https://infinite8looper.github.io/rook-meridian/previews/courier-dispatch.webp?capture=f847318f72815f62)

Land at the named port and call the recipient at **Dispatch** to collect the fee. A stop elsewhere leaves the case aboard.

## Escort contracts

At pilot rank 2, the bar board and Dispatch offer **Precious freight**, **Short-haul escort** and **Convoy watch**. Copper Finch carries kiln brick, Salt Ferry carries clinic supplies, and Nine Bells and Thread Count share a mill shipment. The board names the destination before you accept. In **Convoy watch**, both transports must survive.

Launch, then use **Controls → Nav → Objective → Formation**, or press <kbd>N</kbd> and <kbd>3</kbd>. The captain waits for your ship at the lane entrance. During an ambush, select a raider and break away to defend the freighters. Once the attackers are down, select the objective and form up again. You can scan either transport within 700 m. On the return to formation after the ambush, hailing the captain within 900 m in open space orders a hold. Rejoin formation when you are ready to move.

![The Waylark attending its freight escort in external view](https://infinite8looper.github.io/rook-meridian/previews/escort-flight.webp?capture=d1f06a11ed8fd49b)

If the board lists a **freight seal checkpoint**, follow the convoy out to its inspection beacon. The captain stops there. Select **Objective → Scan** on the Nav console to send the lead ship’s manifest to Lane Control. After clearance, select **Formation** for the trip to port.

![The escort contract at the dispatch counter](https://infinite8looper.github.io/rook-meridian/previews/escort-dispatch.webp?capture=95e4e42016d117f1)

Stay near the freighters as they approach the receiving port. If another raider appears astern, you can engage it or cover the freighter through the doors. Dispatch pays when the last transport docks. Landing early, losing a transport or abandoning the convoy costs the contract.

![The receiving lock at Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/waystation-nine-berth.webp?capture=a6503948f7f78423)

## Salvage contracts

At the bar job board or Dispatch, look for **Black-box recovery**, **Cold cargo** or **Lost consignment**. Leave room in your hold for every numbered case. After launch, choose **Controls → Nav → Plot recovery course** to reach the disabled freighter. Approach within 520 m, listen to the crew’s log, and scan the ship for the departing convoy’s course.

At the intercept, scan the carrier within 700 m to match its manifest. You can destroy it, or take down its escort or shields and hail it within 900 m to demand the freight. A surviving escort can still fire while you collect the cases. Select each seal and tap **Tractor target**, or use **Tractor all** when the cases are in range. The clinic’s graft cases have three minutes of cooling from ejection until pickup.

Dispatch also issues warrants naming the missing or condemned consignment. Thirty kinds of information archive can go into the bonded locker even when the commercial hold is full. Read the disabled Pale Ledger’s log, scan the carrier, and recover the blue case. You can make the carrier surrender or recover the archive after its hull breaks up. The issuing desk signs for the numbered seal. A destruction warrant can name any of thirty-one other consignments. Stopping the carrier exposes the marked case, which must be destroyed before dispatch pays. Both kinds have a six-bar serial you can inspect in Rook’s notebook.

| Choir contact notebooks drifting free | The recovered archive in Rook’s notebook |
| --- | --- |
| ![A blue archive case released by the surrendering carrier](https://infinite8looper.github.io/rook-meridian/previews/bonded-case-flight.webp?capture=c5eeeefe63b389df) | ![The recovered archive with its six physical seal marks in the notebook model viewer](https://infinite8looper.github.io/rook-meridian/previews/bonded-case-notebook.webp?capture=94154a2eb2013b97) |

![The first contact on a sealed freight recovery](https://infinite8looper.github.io/rook-meridian/previews/recovery-flight.webp?capture=a4f772cd5eb787fd)

Plot the return course to the issuing port, dock, and open **Dispatch**. You can call the person named on the register before tapping **Sign delivery** to unload the cases and collect your fee.

![A freight recovery contract at Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/recovery-dispatch.webp?capture=c0b996a26658454d)

## Survey and reconnaissance contracts

Open **Controls → Nav → Field receiver** after accepting either assignment at dispatch. Select a site on the receiver to fly there. Get within 420 m, select **Scan selected site**, and hold receiver lock for five seconds. The instrument keeps completed measurements when you leave the area or reload your pilot.

On a **Survey**, measure the time standard and both repeaters. Compare their frequencies with the posted tolerance, return to the faulty repeater, and release its recorder. Tractor it into one free cargo unit. The recorder and antenna panels can take a hit. Destroying survey equipment costs you the contract. On a **Recon sweep**, three listening posts give you bearings to a missing weather buoy. Fly to their intersection, acquire the carrier and download the weather archive. Return to the issuing port, speak with the dispatcher, and hand in the evidence to collect payment.

![A marked survey transmitter through the Waylark windshield](https://infinite8looper.github.io/rook-meridian/previews/survey-flight.webp?capture=193a746b37bbd554)

## Current content

- 49 connected systems with renamed locations and factions, regional markets, patrols, and salvage.
- Two 13-chapter campaigns and twelve contract types: bounty, salvage, escort, courier, survey, recon sweep, installation strike, time trial, assassination, prisoner recovery, contraband destruction, and cross-border interdiction.
- 59 ship configurations (including regional refits using existing hull geometry), 194 forward weapons, 98 dedicated turrets, and 18 secondary launchers.
- Seven forward beam-weapon families, NPC forward guns and defensive turrets with visible beam volleys, visible tractor tethers, eight expedition trade goods, and 16 unique recoverable artifacts with a persistent discovery archive.
- 110 shield generators across three technologies, nine thrusters, 13 mine droppers, and six countermeasure dispensers.
- Radiation, nebula interference, explosive minefields/gas, and disruptable trade lanes.
- Cargo jettison/recovery, inspectable cargo/equipment scan reports, hostile docking restrictions, and reputation brokers.
- Continuous geometric rendering through flight, docking, launch, and dealer inspection.
- Visible fitted guns and missile rack, articulated gun bases/yokes and barrel recoil, missile projectile meshes, and cockpit/external HUD instruments.
- System-specific chamber scores with distinct flight, combat, bar, market, concourse, hangar, dispatch and cinematic arrangements. Recorded strings, winds, brass, keys and percussion play the local motifs.
- Stereo engine layers respond to thrust, boost, cruise and engine kill. Passing ships change pitch and position. Guns, short-range missiles, torpedoes, disruptors and three weights of hull breakup have distinct sounds.
- More than 2,500 prerecorded dialogue clips from the cast, flight controllers and ship computer, with optional device speech for other lines.

Repair supplies have hull-specific storage limits. Buy or sell them in the service bay, and tractor combat drops to replenish stores; excess units remain in the canister.

Switching tabs during a station conversation pauses the line. Returning resumes it at the same word. Rook and Kade use conversational reference performances for the Hearth bar and equipment bay. After a jump, the ship computer names the destination in a recording made for that system. The browser plays finished MP3s from GitHub Pages. Device speech is available in Options. The searchable cast page is rebuilt from the installed recordings on each deployment. [Listen to the cast](https://infinite8looper.github.io/rook-meridian/docs/voice-review.html) · [Voice production and individual retakes](docs/VOICE-PRODUCTION.md)

On **Pilot** and **Cadet**, a full reactor can power at least eight volleys from a fully fitted gun bank before recharge or other power draws. The sight tells you when a target is out of range or the guns are still aligning. In the battle at the Sundial, press <kbd>R</kbd> to pick up a closer fighter attacking you, <kbd>1</kbd> to track and hold <kbd>J</kbd> to fire. Press <kbd>N</kbd> to return to the mission target.

Equipment dealers sell three classes each of **Sunline**, **Ionshear**, **Violet Lance**, and **Quarry** beam weapons. Greenwater dealers also carry the class 3 **Parting Saw**. Buy a weapon, then mount it from your equipment inventory. Use <kbd>B</kbd> near cargo or wrecks to tractor salvage; **Pilot log** retains artifact discoveries after sale.

In **The Hollow Choir**, start at the Hearth arrivals bar. Ask Kade about Lonner or about work, meet her at the equipment counter, and decide when to take the Waylark. You can leave either conversation and resume it later. The pilot log keeps the exchange, and Kade remembers your concern in Chapter 2. Launch to meet Ward and witness the Isar’s arrival. You can leave the station’s exterior camera feed with **Return to flight**. After the battle and recovery sweep, ride the marked trade lane to the depot. Select the Alder, Rowan, or Larch and press <kbd>3</kbd> to take a formation slot. When the relay jams, protect the transports until the downstream ring comes back online. A second flight gives chase. Stay with the freight crews all the way to Foundry. On the landing pad you can collect your advance, ask second-watch engineer Iona why she held the tow switch, and refit for the rescue patrol.

**Cinder 19.** Join Ward with <kbd>3</kbd> outside Foundry. When the prison transport calls, stay in formation for the 12.5 km diversion. The captain reports a fire while you are still en route. A prisoner flashes a blue lamp beneath the aft pressure decks. Break formation at Ward’s call and cover the stern. Another raider section can reach Cinder while the first pair is still fighting. Stay for the captain’s damage report. Linden guards the transport while a tender comes alongside the breach.

**Kestrel Four.** Select the broken towers and use **Go To** to lead Ward on an 11.9 km sweep. Patrol cruise holds 300 m/s. Kestrel calls over the radio before you reach the towers. Look for a fighter crossing your course with five pursuers behind her. Protect her, then rendezvous to hear what happened to the other three pilots. Her position when the fighting ends determines the distance to her recorder fix.

**The depot.** Slate comes in from the east cut while Kiln brings torpedoes around the far side of Foundry. Two scouts approach the recorder fix. Follow them into the particle cloud, or follow the recorder bearing if both go down. The depot lies another 9.4 km beyond the fix. The first destroyed battery brings in relief fighters. The second gives Kiln a firing lane. Protect the bombers until a torpedo hits. **Return to flight** or <kbd>Esc</kbd> leaves the exterior camera. You can visit the broken loading gallery again on a later flight.

Form up with Ward for the trip home. Rook explains how he recognized Kestrel’s signal. Ward takes the recorder to Waystation Nine and transfers your balance. Kade calls with news of the survivor. An early landing carries the remaining radio exchange into the debrief, and the pilot log keeps a transcript. Ward remembers your answer from the landing pad in Chapter 2. The opening, convoy crews, landing replies and callbacks have prerecorded dialogue. Some later scripted exchanges still use captions alone.

**Independent flight.** After the Foundry landing you hold pilot rank 2. Open Dispatch or the pilot log to see how much you still need to earn. An increase of 3,500 credits in net worth opens rank 3. The figure includes cargo and equipment. A sale can move it again when the buyer pays more than your cargo was worth in the hold. Bounties, salvage, freight escorts, surveys, recon and time trials are available within Meridian. A job you have already accepted takes priority over Kade’s invitation.

**Ashby** starts with Kade’s call to meet her and Ward in the Hearth arrivals bar. Plotting the course leaves you free to take another job before the meeting. Kade and Ward bring up your earlier conversations. Accept Ward’s customs key, then find Silas Lonner on the service stairs. Ask him about the people on the shuttle or what he saw through its window. Kade’s response at prisoner transfer depends on the lead you send her. Launch alongside Ward and listen to what he remembers about a missing freight receipt. Dock with the marked ring to ride the 37.5 km lane to Juniper Reach, cross the yard, and take the 30 km line to the Red Mesa gate. You can also select Ward and use Formation to stay on his wing through both lanes. The Vigilant identifies your flight before the gate opens. On the far side, meet Ward at the holding point 4 km from the gate. Two freighters and their escort arrive together from the Verdant Reach side. In **Controls → Ship → Sensor returns → Watch**, select a hull and tap **Scan cargo** within 700 m, or press <kbd>O</kbd>. Ward can also read the escort’s manifest if the pilot misses it. The gray fighter breaks for the gate and fires on the patrol. Stay with it, bring down its shields and damage its drive or hull, or use a cruise disruptor. Hold fire when the pilot vents coolant. The inspection camera follows the drifting ship. Press <kbd>Esc</kbd> or **Return to flight** to leave the view while the radio exchange continues. Take the 67.5 km emergency lane to Verdant Reach, either at the controls or in formation with Ward. Six raiders are waiting at the pressure works. Two are already firing on the station as you leave the lane. Use the life-support reading and hostile count on the HUD to decide whom to intercept. Stay on the radio after the fight. A tug deckhand fitted a transmitter to the escaping Marram, and the crew can put its signal on your receiver. Follow Marram’s signal into Brasswater. Her crew passes sealed artifact cases to Sedge. Scan either hold within 700 m to read its current contents. Closing within 2 km of the pickets brings four Slate patrol fighters in from the far side of the field. Clear all four pickets with them. When Ward identifies the Lurcher by its pale cockpit stripe, follow him 25.6 km through the rocks toward the old Meridian jump hole, or interrupt his cruise drive. Four outriders are waiting. When his hull falls to 35%, Ashby ejects. His pod has three minutes of air. Select it, close to tractor range, and press **Shift+B** or tap **Tractor target**. The recovery cradle works even with a full cargo hold. If his beacon goes silent, **Retry interception** returns you to the fight with the ship and supplies you had on arrival. Bring Ashby back through the Meridian gate. He recognizes the knock in the pod’s return valve from his years hauling rescue boats. Ward has to explain to Kade why she should trust him with another prisoner. Kade checks in within 15 km of the Meridian gate. Request docking on the 2 km approach. After crossing, answer the Vigilant’s challenge with Ward and follow his fix for the Juniper lane. Kade changes the rendezvous to Slate Reach Command. Take the five-ring lane to Juniper Reach under your own helm or in formation with Ward. Four retrieval fighters approach as Ward comes off the lane. The patrol leader launches first. Four more leave the berth after Juniper answers Ward’s call. Once the prisoner is safe, dock with the ten-ring naval lane for the 67.5 km run to Slate Reach Command. Deck control calls as you leave the final ring, about 2.8 km from the battleship. Identify the prisoner and dock at bay three. The medic takes the pod before Kade pays the bounty, issues the domestic gate codes and answers the question you asked Lonner at Hearth. On the final approach, Ward receives another convoy call. Stay within 3 km of Slate Reach Command until landing. Kade signs for Ashby, explains the escort bonus and tells Rook who will hear the prisoner’s testimony.

**Rescue beacons.** If a trailer breaks apart on the first Foundry run, protect the lead transport. When space is clear, select a wreck section and approach within 700 m of its hull. Press <kbd>O</kbd> or tap **Relay bow fix** or **Relay stern fix**. If the second beacon is in sensor range, use the same control to target it. Scan that section too and check the dispatcher’s orders on the landing pad.

**The Hollow Choir** continues through the sphere assault, the city hypergate and the reunion on Hearth. After the reunion, the same pilot can launch into free flight. The full campaign still needs a continuous playthrough and pacing comparison. The campaign notes track the reference footage, playable scenes, and remaining work. [Campaign rebuild](docs/CAMPAIGN-REBUILD.md)

**The Second Copy** is an optional story after the pardon. Continue the same campaign pilot and visit Hearth’s arrivals bar. Tes has wrapped a letter around a green bulb. Follow the forwarding addresses, compare the crew’s records and decide who gets to see them. **Pilot log** keeps the correspondence between jobs. When you have no active assignment, **Plot next port** selects the next departure target. The letter requires a saved Sable Passage outcome and a reply to Orrel at the reunion.

See the [feature parity audit](docs/FEATURE-PARITY.md) for original-game systems that remain simplified or missing.

## Flight and sound previews

The cockpit recording opens over Hearth. Hearth’s limb is visible to port of the Frostline gate, and the cockpit projector traces the planet and gate as wireframes across the canopy frame. The Waylark turns into alignment and crosses the tunnel. The ship computer warns of ice and names the destination as the receiving gate brings the ship to rest. GitHub Pages records it from the game build on each deployment. Select a gate and use **Dock** (<kbd>2</kbd>). The ship lines up perpendicular to the ring from either face, then flies through its center. The fog streams outward around the hull as it crosses. Trade lanes have paired rings and running lights. Natural jump holes have a dark center and a violet field. [Watch the crossing](https://infinite8looper.github.io/rook-meridian/assets/previews/frostline-crossing.mp4?capture=2af1393b07826c70)

The score preview starts in Meridian flight. At 0:10 it moves inside a bar, at 0:21 into a hangar, and at 0:31 to a market in another system. Listen for the combat entrance at 0:49. The effects preview follows a Waylark through acceleration, boost, gunfire, two ship breakups and a gate crossing. Both tracks are recorded from the current game’s audio mixer on every deployment. [Hear the score](https://infinite8looper.github.io/rook-meridian/assets/audio/previews/score.mp3?capture=ce89c7556f93bc10) · [Hear the engines and effects](https://infinite8looper.github.io/rook-meridian/assets/audio/previews/engines-and-effects.mp3?capture=05012e8401c1e01c) · [Instrument credits](assets/audio/CREDITS.md)

In the Frostline encounter, listen for the low strings after the examiner challenges Greyfin and the battle entrance when Kade gives the order to break formation. This recording starts just outside the sentry perimeter. Each Pages build flies the approach and records the ships’ dialogue and the music together. [Hear the gate encounter](https://infinite8looper.github.io/rook-meridian/assets/audio/previews/frostline-radio.mp3?capture=4a858b9772db8bbd)

Night Ferry’s guns open fire from behind the blockade. From a cockpit beside the first cruiser, you can hear the initial impact, the engines breaking up and the explosions moving forward through its hull. Each deployment records all three ships in flight with music and dialogue turned down for this take. [Hear the carrier broadside](https://infinite8looper.github.io/rook-meridian/assets/audio/previews/carrier-battle.mp3?capture=e8118bc207a2a64f)

At Juniper, the battle music continues under Kade and von Kessel’s last exchange. When he finishes speaking, listen for the snare and short bowed notes fading under the horn. The browser records the exchange and its three-second musical handover during each Pages build. [Hear the end of the Juniper rescue](https://infinite8looper.github.io/rook-meridian/assets/audio/previews/juniper-rescue.mp3?capture=0fa67ff025a6f648)

## Screenshots

GitHub Pages captures the following scenes from the running game on every deployment. Desktop and phone views use their respective cockpit layouts.

![Hearth and the Frostline gate through the Waylark’s glass and holographic canopy](https://infinite8looper.github.io/rook-meridian/previews/frostline-gate.webp?capture=e96e918833be641d)

On **Go To**, the drive display switches to **YIELD** when another ship is crossing ahead. Here the Slate ferry is passing from port to starboard. The Waylark brakes, then continues to the selected buoy once the ferry clears its course. An oncoming ship prompts a turn to pass.

![The Waylark maneuvering alongside Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/gallery-car-approach.webp?capture=576d4c6ee9972a2f)

The **Courier Circuit** clock starts as you cross the first ring. Fly through the other seven in order. The legs vary from 840 m to 1.38 km, with climbs, descents and changes of heading. The Pilot time limit is 79 seconds. The local chart and the cockpit identify your next gate, and a saved pilot keeps the course and time remaining.

![A postal circuit gate through the Waylark’s windshield](https://infinite8looper.github.io/rook-meridian/previews/postal-timing.webp?capture=175e43eca4e9aefb)

**Go To** and **Plot best path** take you to the docking approach of a station or planet. Press <kbd>2</kbd> for clearance and final docking. Wait for port control if another ship has the corridor. At an ordinary station the flight computer takes you around the hull, turns onto the marked centerline and flies into the bay. At a planet it lines up with the orbital landing ring. The flight computer retains your cockpit or chase view. On departure, you can see the same entrance from the opposite direction.

On the concourse, you can see your own ship resting on its landing gear with its current weapons fitted. Waystation Nine opens onto Meridian traffic. The Wager has a racing pit deck inside its retired battleship hull. On Hearth the landing terrace overlooks the city. Revisiting a port brings you back to the same bay.

| Waystation Nine freight bay | Wager pit deck |
| --- | --- |
| ![A fitted Waylark in Waystation Nine’s freight bay with local space visible through the door](https://infinite8looper.github.io/rook-meridian/previews/waystation-nine-concourse.webp?capture=645d5cef604862c3) | ![The Waylark parked inside the retired race ship’s marked flight deck](https://infinite8looper.github.io/rook-meridian/previews/wager-flight-deck.webp?capture=02f072cb5228016b) |

| Pale Reach laboratory | Hearth landing terrace |
| --- | --- |
| ![Looking out from the research station’s enclosed receiving gallery](https://infinite8looper.github.io/rook-meridian/previews/pale-reach-concourse.webp?capture=1a468a974c938173) | ![The Waylark on Hearth’s terrace with the city visible beyond the floor and railings](https://infinite8looper.github.io/rook-meridian/previews/hearth-surface-concourse.webp?capture=64b3a768e0b3d402) |

Hearth is 42 km in radius. From Waystation Nine it spans 139° of sky, and the return to its ring takes about 14 seconds. Farther out, you can look back from the Juniper lane and follow the horizon across the windshield. Freighters use the same approach light and queue for clearance at the ring.

| Waystation Nine final approach | Hearth landing ring | Hearth from the Juniper lane |
| --- | --- | --- |
| ![The Waylark aligned with the illuminated ribs inside the Waystation Nine berth](https://infinite8looper.github.io/rook-meridian/previews/waystation-nine-berth.webp?capture=a6503948f7f78423) | ![Hearth’s orbital ring through the Waylark windshield](https://infinite8looper.github.io/rook-meridian/previews/hearth-landing-ring.webp?capture=04b19fe645c670fb) | ![Hearth’s blue horizon seen from the cockpit at the Juniper lane entrance](https://infinite8looper.github.io/rook-meridian/previews/hearth-from-juniper-lane.webp?capture=447ed878913cc1c0) |

Night Ferry receives ships through a pressure door below its stern engines. At Pale Reach, the route takes you through the illuminated opening in the asteroid. The shutters retract on clearance. Departures wait on the pad when an earlier arrival is still using the corridor.

| Night Ferry stern approach | Bale entering Pale Reach |
| --- | --- |
| ![The approach to Night Ferry during the extraction](https://infinite8looper.github.io/rook-meridian/previews/ferry-berth.webp?capture=4a45019ecfcb69b8) | ![Bale aligned with the lit passage inside the Pale Reach asteroid](https://infinite8looper.github.io/rook-meridian/previews/pale-reach-berth.webp?capture=35defc27a9c97baf) |

| Ashby leaving the freighters | Tractor recovery in Brasswater |
| --- | --- |
| ![The freight tender Marram during the search for Ashby](https://infinite8looper.github.io/rook-meridian/previews/marram-intercept.webp?capture=3bbe30d07ba969f8) | ![Ashby’s ejection capsule through the cockpit windshield](https://infinite8looper.github.io/rook-meridian/previews/ashby-recovery.webp?capture=bb0ead11d55f19f9) |

Slate Reach Command receives Ashby in bay three under the battleship’s starboard hull. Request docking while control checks the prisoner’s identity. Once Ward is released, your ship lines up with the shutter, lowers its landing gear and enters the receiving deck. The receiving team checks the pod before Kade signs the receipt.

| Bay three from the cockpit | Ashby on the receiving deck |
| --- | --- |
| ![Illuminated bay three through the Bale windshield](https://infinite8looper.github.io/rook-meridian/previews/slate-bay-three.webp?capture=ab07f1782bca4c1b) | ![The receiving team with Ashby’s pod](https://infinite8looper.github.io/rook-meridian/previews/slate-custody-transfer.webp?capture=6835712541060226) |

The view cuts to the pod’s return gauge. Watch the needle rise as the seal equalizes.

![The return gauge on Ashby’s pod](https://infinite8looper.github.io/rook-meridian/previews/slate-medical-inspection.webp?capture=ffaba1f4e1b59c98)

[Watch the receiving deck sequence](https://infinite8looper.github.io/rook-meridian/previews/slate-receiving-walk.mp4?capture=30d11f6bbb6fb405) · [Watch the six-second gauge check aboard Slate Reach Command](https://infinite8looper.github.io/rook-meridian/previews/slate-valve-check.mp4?capture=386fc7d0bc787bca).

During the Frostline rescue, Kade docks first at Thornwall. Select the prison and press <kbd>2</kbd> while her fighter is on final approach. Your ship waits for the corridor, flies through the circular pressure lock and enters the visitors’ ward. After the extraction, you launch through the same lock.

![A pressure lock on the prisoner handoff route](https://infinite8looper.github.io/rook-meridian/previews/slate-bay-three.webp?capture=ab07f1782bca4c1b)

Go To steers around intervening planets, asteroids and port hardware. The ship’s hull geometry determines whether its wingtip clears a ring or clips an outcrop. Rocky and icy fragments have individual shapes and surface relief.

![The Waylark with Mair’s cutters on the approach to Lantern Anchor](https://infinite8looper.github.io/rook-meridian/previews/wayfarer-ice.webp?capture=a01f84457baec670)

![Frostline approach from the Waylark flight deck, showing three recessed instruments and the maneuver switches](https://infinite8looper.github.io/rook-meridian/previews/cockpit-approach.webp?capture=17ad0edb8b3d3670)

Flight starts in the cockpit unless you have a saved camera preference. <kbd>4</kbd> switches between cockpit and chase view and remembers your choice. Each hull has a fitted cockpit based on one of four flight decks. The left screen switches between ship systems and orders. The right screen shows the selected contact or weapon banks. The center instrument carries the radar, a diagram of the current hull and its role-specific instruments. Incoming radio calls use the center screen. Switches and their lamps follow both clicks and keyboard commands.

| Capstan salvage tug | Mainspring circuit racer | Lintel strike fighter |
| --- | --- | --- |
| ![Capstan with its green wheelhouse and hold display](https://infinite8looper.github.io/rook-meridian/previews/cockpit-capstan.webp?capture=f622a43fe715eb2b) | ![Mainspring with its swept canopy and circuit telemetry](https://infinite8looper.github.io/rook-meridian/previews/cockpit-mainspring.webp?capture=62f277eb1f25bff4) | ![Lintel with its armored canopy and fire-control display](https://infinite8looper.github.io/rook-meridian/previews/cockpit-lintel.webp?capture=8928175f5486d91d) |

![A natural Red Mesa jump hole from the chase camera](https://infinite8looper.github.io/rook-meridian/previews/red-mesa-hole.webp?capture=4e811f24baec76cf)

![An active Choir gun platform at the city perimeter](https://infinite8looper.github.io/rook-meridian/previews/sphere-city-gun.webp?capture=a593dbf4163b1859)

![Orrel offering Rook his private number](https://infinite8looper.github.io/rook-meridian/previews/orrel-number.webp?capture=a2b38456e7495c2f)

![The Capstan at the Greyhaven ship dealer](https://infinite8looper.github.io/rook-meridian/previews/capstan-dealer.webp?capture=338154827f1be539)

![Kade offering Rook the Waylark at the Hearth equipment counter](https://infinite8looper.github.io/rook-meridian/previews/hearth-handover.webp?capture=69fce398dc6cde86)

![RNC Isar and her escorts on the Waystation Nine approach](https://infinite8looper.github.io/rook-meridian/previews/isar-contact.webp?capture=4f794ca0dd3945b7)

![The four-pod USV Alder forming up with the smaller transports on the Foundry freight line, seen from the Waylark cockpit](https://infinite8looper.github.io/rook-meridian/previews/foundry-freighters.webp?capture=9b87c4b35bac9759)

If a freighter goes down, its captain reports the last fix to Foundry Control. The hull sections keep drifting, and you can return to their rescue beacon. [Watch Rowan break apart from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/foundry-rescue-beacon.mp4?capture=1c412c30618802b6).

![The approach to Foundry’s orbital ring](https://infinite8looper.github.io/rook-meridian/previews/foundry-orbital-approach.webp?capture=ccfd45e95cb472a0)

![Cinder 19 on the Foundry patrol](https://infinite8looper.github.io/rook-meridian/previews/cinder-transport.webp?capture=1800ae1c00d724ad)

![The broken towers on Kestrel’s search route](https://infinite8looper.github.io/rook-meridian/previews/broken-tower-sweep.webp?capture=fa0aa91432ed2641)

![Foundry Dispatch and its local contracts](https://infinite8looper.github.io/rook-meridian/previews/foundry-dispatch.webp?capture=bbc2159915edea98)

![Ward alongside the Waylark on the departure patrol](https://infinite8looper.github.io/rook-meridian/previews/ward-departure.webp?capture=153607e32876f4d4)

![Hearth’s horizon from the Juniper lane](https://infinite8looper.github.io/rook-meridian/previews/hearth-from-juniper-lane.webp?capture=447ed878913cc1c0)

![The outer customs watch on the Red Mesa route](https://infinite8looper.github.io/rook-meridian/previews/customs-watch.webp?capture=499ca4dc3acf3696)

![The cockpit scanner and its contact report](https://infinite8looper.github.io/rook-meridian/previews/raider-equipment-scan.webp?capture=95309460e88bc837)

![Foundry’s repair tender working alongside Cinder 19](https://infinite8looper.github.io/rook-meridian/previews/cinder-repair-tender.webp?capture=5b5c1dfe7fbc542f)

![Kiln Two’s keel-mounted launcher during the Foundry strike](https://infinite8looper.github.io/rook-meridian/previews/kiln-wing.webp?capture=81dd453150098d70)

![Kiln flight’s target during the depot strike](https://infinite8looper.github.io/rook-meridian/previews/foundry-depot-fire.webp?capture=51efeec5c5c8bdb8)

[Watch Kiln’s torpedo hit the depot and the fire travel through its loading bays](https://infinite8looper.github.io/rook-meridian/previews/foundry-depot-breakup.mp4?capture=550fa76d2780ced2).

![The west battery and its mounted turrets from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/foundry-west-battery.webp?capture=0d43ad98576442ad)

![Linden flight on the Foundry patrol](https://infinite8looper.github.io/rook-meridian/previews/foundry-patrol-wing.webp?capture=5b59c7d83946eb2d)

![Ward and Kade briefing Rook at Hearth](https://infinite8looper.github.io/rook-meridian/previews/ashby-briefing.webp?capture=d2076158394be141)

![Lonner and Rook at the service stairs](https://infinite8looper.github.io/rook-meridian/previews/lonner-manifest.webp?capture=1dacd8fb82e54e61)

![The Red Mesa customs watch from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/customs-watch.webp?capture=499ca4dc3acf3696)

![The entrance to the research station at Verdant Reach](https://infinite8looper.github.io/rook-meridian/previews/pale-reach-berth.webp?capture=35defc27a9c97baf)

![The Greyfin on station at Verdant Reach](https://infinite8looper.github.io/rook-meridian/previews/reach-defense.webp?capture=6572992b92ba86f4)

![The freight lighter Sedge during the Brasswater operation](https://infinite8looper.github.io/rook-meridian/previews/sedge-intercept.webp?capture=39ec82681e4bd786)

![The freight tender Marram through the Waylark windshield](https://infinite8looper.github.io/rook-meridian/previews/marram-intercept.webp?capture=3bbe30d07ba969f8)

![Ashby recognizing the lead retrieval fighter at the Juniper lane exit](https://infinite8looper.github.io/rook-meridian/previews/juniper-retrieval.webp?capture=fe1ba79a6d45146d)

![The Waylark crossing a relay on the ten-ring lane to Slate Reach Command](https://infinite8looper.github.io/rook-meridian/previews/slate-reach-lane.webp?capture=12785c4cce9011c5)

![The last trade-lane relay framing Foundry through the Waylark windshield](https://infinite8looper.github.io/rook-meridian/previews/foundry-orbital-approach.webp?capture=ccfd45e95cb472a0)

![Ashby’s transfer to the Slate receiving team](https://infinite8looper.github.io/rook-meridian/previews/ashby-unloading.webp?capture=2e7d5571fe4dda07)

![Kade and Rook closing the custody docket while the medic takes Ashby inside](https://infinite8looper.github.io/rook-meridian/previews/ashby-receipt.webp?capture=c9b13b2cb593c3ef)

Open **News** at a port to read the local press. The papers follow the campaign as it happens. Fenn files a claim for the drive you disabled. A later bulletin names Lonner, and Rook can compare the official account to the answer Lonner actually gave him on the service stairs. File a clipping to keep the full article in your pilot log.

![News at Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/port-news.webp?capture=eaf1b037b82369c9)

**The Pale Reach Incident** opens at rank 5 after you gain another 5,200 credits in net worth following the Ashby handover. Kade’s invitation takes you back to Hearth. On the landing apron, Lonner remembers what you asked him on the service stairs. Ask the bartender where Kade went. You can check the job board first or set out for Sunward. The route uses four trade lanes, with separate crossings at the academy and Copper Junction. Another survivor hails you near the jump gate. Three naval interceptors close on his lighter. What happens to him changes what Rook tells Kade at the terraforming station on Copper Reach. You can leave her briefing for local work and come back to the same line.

![Lonner returning to warn Rook on the Hearth landing apron](https://infinite8looper.github.io/rook-meridian/previews/lonner-warning.webp?capture=22710b9e7ef075d7)

![The naval patrol fires on Rell’s lighter near the Sunward gate](https://infinite8looper.github.io/rook-meridian/previews/sunward-interception.webp?capture=b71f6cac295b8359)

At the Sunward gate, Rook picks up Milo Rell’s lighter beside the jump exit. The civilian camera follows him until the naval patrol closes within 500 m, then cuts to the patrol during its arrest order. Rook can intervene or keep listening. An active board contract stays on the docket throughout the encounter. Press <kbd>Esc</kbd> or **Return to flight** to take the controls during the interception. Disabling the patrol leader’s hull releases **Rell’s Rebuttal**, a class-three laser turret. Tractor the canister into your locker and fit it at an equipment dealer.

![The orbital ring above Copper Reach as Kade calls from the canteen](https://infinite8looper.github.io/rook-meridian/previews/copper-orbital-approach.webp?capture=d864ce1ab5039372)

Kade’s written offer names the cargo, the risk and the 3,000-credit delivery fee. Decline and she will hold Rook’s place on the roster. Return to her table to take the job. After Rook signs, the canteen television shows Lonner’s face. The equipment dealer and other port services stay available before launch.

![Kade’s escort contract with the objective, risk and payment terms](https://infinite8looper.github.io/rook-meridian/previews/copper-escort-offer.webp?capture=da1f1340e24c3b84)

![Rook and Kade hearing the official identification over the staff canteen television](https://infinite8looper.github.io/rook-meridian/previews/sunward-broadcast.webp?capture=95957ad5ae28fb53)

At launch, Kade’s chart shows the border lane and the carriers’ route through Sable Passage. Couple to ring 42 and follow the ten rings to Glass Reach. Border control identifies the two transports over the radio. Close to within 2.5 km of Alder to join the convoy.

![The launch chart plots the ten-ring lane and the carrier rendezvous](https://infinite8looper.github.io/rook-meridian/previews/border-lane-briefing.webp?capture=edaef4bdbf818ad9)

Inside Sable Passage, the cloud closes around the cockpit. Keep Alder’s stern lights in sight as the convoy passes each buoy. Eight raiders converge near the depot. A mine takes out Alder’s port drive, and the surviving Linden pilots stay in formation for the run to Pale Reach.

![Alder and Iona carrying their shipments through the ice cloud, seen from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/sable-passage-convoy.webp?capture=08db7ab4d631d3aa)

Kade takes the border lane with you to meet two familiar freight crews. Alder still commands the lead transport. Iona, the engineer who held the switch at Foundry, now has a bridge of her own. If you asked her about the Wren at Foundry, she remembers the two green bulbs her brother sent. Join Alder with <kbd>3</kbd> and scan Iona’s ship before the convoy reaches the old supply depot. If both crews get through the ambush, Iona meets you at the research station. If her ship is lost, Alder waits at the freight desk alone. You can take the surviving captain’s statement or countersign the scan you brought in. Kade follows up on your next launch.

![Flying with Alder and Iona through Sable Passage after scanning the second transport](https://infinite8looper.github.io/rook-meridian/previews/sable-passage.webp?capture=ed93a066ebacb0a3)

Pale Reach sends a three-ship patrol to meet Kade. When the lead transport closes to 3.5 km, station control asks for identification. Bring your ship within 1.5 km to receive the docking order. You can request a berth while the collars are closed and stay in formation until clearance. Kade recommends repairs if your hull took damage.

![The Pale Reach patrol meets the convoy while Kade identifies the sealed shipment](https://infinite8looper.github.io/rook-meridian/previews/pale-reach-patrol.webp?capture=c0af3e8d80747730)

![Iona discussing the altered freight receipt at Pale Reach Station](https://infinite8looper.github.io/rook-meridian/previews/sable-receipt.webp?capture=47d5dcd675ddb033)

The return flight begins with clearance from Pale Reach. Take the shortcut to Copper Reach’s landing ring while Kade tells you why her commander is in custody. At 6.5 km from the station, three Directorate fighters cross your course. You can scan them, listen through both unanswered hails or return to flight and open fire. Kade tells Strider who fired first. If the contact interrupts your private conversation, she picks it up again on the way to the moon.

![Kade hailing three unidentified Directorate fighters on the Copper Reach shortcut](https://infinite8looper.github.io/rook-meridian/previews/copper-unanswered-hail.webp?capture=4555b9769fcd1b27)

Kade keeps a chair for Rook at the Copper Reach canteen. Strider remembers the Haven evacuation through a pair of shoes his sister kept. He offers Rook a berth aboard his cruiser. You can stay on a civilian frequency or ask who signs his orders. Strider remembers your answer after the rescue, and Rook brings it up with Kade on Hearth.

![Strider remembering his sister’s work on the Haven evacuation](https://infinite8looper.github.io/rook-meridian/previews/strider-haven.webp?capture=88b20ee058db0e33)

![Strider offering Rook a commission at the Copper Reach canteen](https://infinite8looper.github.io/rook-meridian/previews/strider-offer.webp?capture=93ccc9eacf2deea8)

After Strider leaves, Kade marks the rendezvous on the table chart. [The offer on a phone](https://infinite8looper.github.io/rook-meridian/previews/strider-offer-portrait.webp?capture=58802560bd44e349)

![Kade pointing out the rendezvous beside Strider’s empty chair](https://infinite8looper.github.io/rook-meridian/previews/copper-rendezvous-chart.webp?capture=0a94d6a95d57aba1)

Fly around Copper Reach to meet **Greyfin**, **Downriver** and **Mercer** and their three fighter escorts. Ward calls within 10 km of Greyfin. Inside 1 km, Strider opens his private channel to explain why the yard has recalled his squadron. When Pale Reach calls for help, select Greyfin and press <kbd>3</kbd> to take the slot astern, or fly ahead and engage while the cruisers cross the ice. Gunboats and fighters are already engaging the station guard. Their twin Kiln plasma batteries turn and fire from the deck. Four fitting classes of the Kiln are available from equipment dealers. A second flight of four bombers approaches from roughly six kilometres out. You can intercept the bombers or shoot down their torpedoes. Keeping the guard ship and all three cruisers afloat earns the full contract payment. The rescue crews give their report in space. Follow Greyfin to see the surviving ships form up for repairs, or request a berth behind Kade. The Navy, Security and Police record the rescue on your service record. Earn another 7,000 credits in net worth to hear from Kade on Hearth.

![Rook joining the three cruisers and fighter screen beyond Copper Reach](https://infinite8looper.github.io/rook-meridian/previews/strider-squadron.webp?capture=0c69e98bd4acd67b)

**Out of Concord** begins with independent flight. At rank 7, Kade asks you to return to Hearth. When she finishes her transmission, the HUD marks your route. On the landing apron, Kade shows you a private flight plan to trace Greyfin. The proposed fee is 7,000 credits. You can sign, or decline and take independent work. Kade has news from the berth office when you return. A lift mechanic named Kez Marr finds you beside your ship. What you ask him determines what you can show Doctor Van Esch later.

![Kade’s private flight plan on the Hearth apron](https://infinite8looper.github.io/rook-meridian/previews/hearth-flight-plan.webp?capture=838a4846d5a0bd49)

![Kez Marr showing Rook the stone he carried off Haven](https://infinite8looper.github.io/rook-meridian/previews/kez-marr.webp?capture=6ed4e8cb8bf50e5b)

[Kez at the ship’s ladder on a phone](https://infinite8looper.github.io/rook-meridian/previews/kez-at-the-ladder.webp?capture=61e99f170f46890e)

Two cruisers screen Hearth’s orbital lanes, with the **Resolute** beyond them. Take Kade’s wing with <kbd>3</kbd> or fly ahead to scout. She turns back when the first cruiser closes to two kilometres. Watch above the battleship for Greyfin and listen for Ward before committing to a run. When the Resolute orders its crew to abandon ship, you can recover its lifeboats with <kbd>B</kbd> and take the survivors to Beckford.

Once the ring opens, take the academy lane with Ward and Kade. Twelve fighters are waiting at the far end. Larch Four crosses the patrol’s bows and Five covers her blind side. You can take the opening they make, or stay close and draw fire long enough for them to break away. Knock out two fighters from the same patrol and its reserve launches. <kbd>3</kbd> on Kade carries you across both lanes in formation. <kbd>2</kbd> on the marked ring lets you lead the escape yourself.

![Academy Red fighters over the interchange as Ward reports twelve contacts on the cockpit radio](https://infinite8looper.github.io/rook-meridian/previews/academy-rearguard.webp?capture=c7619cb7188337b3)

![The Resolute over Hearth as Ward arrives with the relief formation](https://infinite8looper.github.io/rook-meridian/previews/hearth-blockade.webp?capture=8d2f611da7cdad1c)

[Patrol flyby over the orbital ring](https://infinite8looper.github.io/rook-meridian/previews/hearth-patrol-flyby.webp?capture=d568d4201207ddf0) · [First cruiser screen above Hearth](https://infinite8looper.github.io/rook-meridian/previews/hearth-cruiser-screen.webp?capture=b339b6f46e086279)

At the academy, cross 3.42 km between lane entrances. Seven rings carry you 45 km into Cresset. Select the outer dust fix and press <kbd>1</kbd> to follow three navigation marks through the clouds. Visibility opens from one kilometre to five near **Beckford Research Station**. Select the station and press <kbd>2</kbd> for its berth. Kade identifies both ships on the private channel and Van Esch clears them to the lower collar. Van Esch once ran a fuel-collection experiment here. He still keeps the crew’s cups above his workbench. The Navy bulletin reaches him while you are in the room. [Beckford from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/beckford-approach.webp?capture=51fe79ee83d80058)

Van Esch keeps an optical bench beside the collector window. Turn the stone under its lamp to enter Rook’s observation in the notebook. [Watch the laboratory examination](https://infinite8looper.github.io/rook-meridian/previews/beckford-stone-examination.mp4?capture=74673d42e65b6db2) · [Examine Kez’s stone at the bench](https://infinite8looper.github.io/rook-meridian/previews/beckford-optical-bench.webp?capture=690a03d02a10905d)

![Van Esch examining Kez’s stone in the collection laboratory](https://infinite8looper.github.io/rook-meridian/previews/beckford-examination.webp?capture=8a1d9e41ba8b1b85)

Six inspection fighters are waiting outside Beckford. Behind them, the **Inquest** brings two sister cruisers and twelve more fighters through the dust. Take Kade’s wing with <kbd>3</kbd>, or fly cover while she tries to reach Van Esch. Watch the collectors when the Inquest opens fire. Van Esch has time for one last call after her second shell hits.

![The inspection flight closes on Beckford as Shear One demands the docking register](https://infinite8looper.github.io/rook-meridian/previews/beckford-inspection.webp?capture=7c14b99b21c2b7b8)

You can leave either camera shot with <kbd>Esc</kbd>. Stay within six kilometres of Kade until the station breaks apart. If you reach the wreck, <kbd>B</kbd> recovers a log you can carry to Greyhaven. Follow Kade past the first buoy and listen for the gate figures. Select the Wayfarer gate and press <kbd>2</kbd> to cross behind her. [Beckford’s pressure hull under fire](https://infinite8looper.github.io/rook-meridian/previews/beckford-broadside.webp?capture=6922dc1af6064128)

![Writ Seven and the other warrant pilots intercepting Rook in Wayfarer](https://infinite8looper.github.io/rook-meridian/previews/wayfarer-warrant.webp?capture=891c2d173b334ed5)

From the survey gate, **Slate Anchor** is 20.22 km across Wayfarer. The five-ring eastern trade lane links its traffic to Sunward. Six rings carry freighters out toward Ironmere. A kilometre past the gate, four pairs of warrant pilots start closing on you. Writ Seven hails at two kilometres. Stay near Kade. Three of the hunters have orders to take out your engines, and Mair Vale’s four cutters have to fly to you before they can help.

After the fight, select Mair and press <kbd>3</kbd> to fly to **Lantern Anchor** in formation, or request your own approach with <kbd>2</kbd>. Listen for Kade to sight the hoist and Mair to clear the lower collar. The lookout flashes once for each returning ship. Inside two kilometres, tap the cockpit’s amber signal lamp, press <kbd>]</kbd>, or use **Nav → Signal lamp** to answer. Watch for her long flash and look for Rook’s entry in the notebook. In the repair bay, Kade and Mair work on a bent ejector seat while the traffic desk counts the surviving ships. You can repair, trade and change equipment before taking off again.

If you stay outside after Kade docks, the berth offer expires and she launches to meet you. On departure, four Directorate heavies come in high over the mine. The lead fighter targets the comms gallery. Intercept it before its fifth hit to keep the gallery intact. The traffic desk calls out enemy losses and dispatches up to six boats from the lower collar. When the last heavy goes down, listen for the two exit fixes. Kade takes Scholar’s Reach. Your course leads to Greyhaven. [The gallery under fire](https://infinite8looper.github.io/rook-meridian/previews/lantern-gallery-fire.webp?capture=42d3571fbe6268d6)

Lantern Anchor is cut into the ice. Look for the ore lift above the paired galleries and approach the working collar beneath it. Visibility falls to two kilometres in the western cloud. After you discover the station, you can rotate its model in Rook’s notebook to inspect the mine face and collar. [Lantern Anchor from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/lantern-ice-berth.webp?capture=28c9299cbc3b9b6f)

![Kade and Mair at the repair press aboard Lantern Anchor](https://infinite8looper.github.io/rook-meridian/previews/lantern-repair.webp?capture=82ca1c782512d72c)

In Mair’s workshop, choose **Inspect seat press** to read the runner dial. Three sets of five ratchet pulls bring the needle from 18 mm to zero. At the traffic desk, the lookout checks the return tally against her signal board. Return to Mair to continue the conversation. [Visit the lookout](https://infinite8looper.github.io/rook-meridian/previews/lantern-traffic-desk.webp?capture=e97e5af36d2e671e) · [Follow the repair and traffic check](https://infinite8looper.github.io/rook-meridian/previews/lantern-seat-repair.mp4?capture=6c6d280aceaebcfc) · [The seat press under load](https://infinite8looper.github.io/rook-meridian/previews/lantern-press-gauge.webp?capture=0257fd6aa3b6c28d)

The Wayfarer hole opens 24 km from **Greyhaven’s landing ring**. Kade calls as you leave the eastern smog, then again within five kilometres of the orbital district. The planet has a 48 km radius. Five commercial lanes cross the system through 45 physical rings. On longer journeys, select Greyhaven on the local chart and choose **Plot best path**. From the Drift-31 gate, taking two lanes cut the 109 km trip from 209 seconds to 88 in a flight test.

| Kade clears the approach from Wayfarer | Greyhaven from the Highfell lane |
| --- | --- |
| ![Greyhaven’s industrial coastline from Rook’s cockpit during Kade’s clearance call](https://infinite8looper.github.io/rook-meridian/previews/greyhaven-approach.webp?capture=3b42e8019c5db305) | ![Orbital machinery and Greyhaven’s horizon as the Highfell lane reaches the planet](https://infinite8looper.github.io/rook-meridian/previews/greyhaven-orbital-lane.webp?capture=b884e264c715269b) |

Visit Tobin’s equipment counter to collect the 25,000 credits he kept for Rook. You can tell him about Van Esch or ask for a moment, then spend the money in his shop or keep it. When he passes the old tool tin, choose **Examine the tool tin**, release the hasp and lift the tray. The number on the first work order is still 001. Leaving the counter closes the chapter. Kade has a new lead when you reach rank 9. [Watch the tin inspection](https://infinite8looper.github.io/rook-meridian/previews/tobin-tool-tin.mp4?capture=56ee872b5ad42161) · [Inside Rook’s apprentice tin](https://infinite8looper.github.io/rook-meridian/previews/tobin-apprentice-wages.webp?capture=a0216809501a9278)

![Tobin asking Rook why he waited so long to come home](https://infinite8looper.github.io/rook-meridian/previews/tobin-reunion.webp?capture=bf1ea2b599114de9)

### Searching for Quill

At rank 9, Kade radios you in space. When she signs off, your chart plots a course to **Scholar’s Reach** through public gates and any shortcuts you have discovered. In the university bar she has kept a third chair free. The search for Quill pays no fee. You can join her at the table, come straight back, or fly other jobs while she waits.

![Kade offering Rook the unpaid search for Quill at the university table](https://infinite8looper.github.io/rook-meridian/previews/university-offer.webp?capture=b9871e4a5a4eb930)

Kade remembers a woman looking for her son’s bicycle outside the burned laboratory. To follow up, choose **Come back later**, then **Talk to the regulars → Ruth Denby** on the concourse. Compare her description with a witness’s directions. You can also help after the interview, before you leave for Golden Anchor.

Once Senet and the crew are safe, open **Pilot log → Two bells** in flight to find your way back to Ruth. Ask about the family. Rook adds the handlebars to his notebook, where you can ring the bells yourself. With voices on, choose **Hear Ruth** to hear what the two signals mean.

When Voss arrives, he believes you handle research grants. You can ask him how he got the burnt freight docket, or why he still feels responsible for bringing Doctor Senet home. Ask Ruth about him before you launch. Kade remembers which question you asked on the flight to Golden Anchor.

![Voss turning over his docket while Kade waits for Rook’s question](https://infinite8looper.github.io/rook-meridian/previews/voss-interview.webp?capture=094ebbd0340801bf)

Kade takes the first lane beside the university research yards. Eight rings carry you 51.8 km to **Amber Crossing Command**. Its watch asks where you are bound. After Kade answers and the patrol clears you, take the seven-ring lane to the Rift border. The ice thickens around the last rings. Kade leaves formation and flies through the gate herself.

![The battleship calling Rook and Kade as they emerge from the university trade lane](https://infinite8looper.github.io/rook-meridian/previews/scholars-border-patrol.webp?capture=0047fc29a02a3b54)

![The Waylark approaching the Rift gate through the blue border ice](https://infinite8looper.github.io/rook-meridian/previews/scholars-border-ice.webp?capture=a04521447f045869)

The watch at Amber Crossing has no confirmed Directorate contacts in Rift-3. At **Glass Anchor**, the traffic desk orders commercial ships into port. Kade identifies the supplies for the excavation and asks how far the patrols fly. When the exchange ends, she sends the landing coordinates to your chart.

![Glass Anchor holding commercial traffic while Kade calls from the university flight](https://infinite8looper.github.io/rook-meridian/previews/glass-anchor-hold.webp?capture=74231aa8d04a2263)

Four rings carry you 22.5 km into Glass Anchor. Beyond the station, Kade reads the handwriting on Voss’s docket and tries to raise the excavation. Three kilometres from the landing ring, four Directorate fighters appear against the planet. You can follow their decloak on the exterior camera or return to your cockpit. If you lose the fight, the flight recorder can take you back to Kade’s landing fix.

![Four Directorate fighters emerging above Golden Anchor’s orbital landing ring](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-decloak.webp?capture=9e217535a377f980)

Once the sky is clear, follow Kade below the cloud deck in your own ship. Follow the lower light to reach a receiving shed under the rock. If you ask Kade to check the ridge, she filters out the reflection so you can hail the lamp crew. Someone has left a kettle on. Deeper in the cut you can hear someone working.

![Rook and Kade descending between the sandstone banks toward the receiving shed](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-canyon.webp?capture=8ba9a9f19cc60750)

![Rook and Kade parked beside the core drill and conservation room beneath Golden Anchor’s sandstone shelf](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-landing-shelf.webp?capture=9156ee94f44b4c7f)

![Senet’s field log, core samples and kettle on the workbench at Golden Anchor](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-workbench.webp?capture=1e175e37fc8014d1)

![Tracking the lower light on the descent to Golden Anchor](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-descent.webp?capture=ae42eb7cad4196ce)

![Senet showing Rook and Kade where the inscription changed hands](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-dig.webp?capture=018473ab83b09110)

Show Senet what you brought from Hearth. Lower her work light and turn the two panels to pick out a cut that another hand corrected. Rook sketches the panels in his field notebook, where you can turn them over again later.

![The panels on their work stand during inspection](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-panels.webp?capture=e1826bcde753aaee)

Nell Ives hears twelve drives on the repeater. Senet gives the crew her seats, and Nell brings the panels to Rook’s hatch. The rack clips to the service rails even if your trading hold is full. Wait for the last worker to answer the roll call, then take Senet’s freighter into the ice.

![Nell and Senet with the panel rack at the evacuation pad](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-loading.webp?capture=ad384f885fc1362e)

The launch briefing shows Golden Anchor’s position on the Rift-3 chart. Two seconds outside the port, the collar comes apart. You can watch the breakup or take the helm immediately. Two gunboats and a cruiser pursue your ship while fighters split off after Kade and Senet. If the escape goes wrong, retry from launch with the crew and panels aboard.

![The orbital collar breaking apart beside Golden Anchor](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-collar.webp?capture=854720c3c8497bd2)

Senet knows where the ice can hide the freighter. When Kade confirms you have shaken the patrol, form up and follow her to Wick Sound. An abandoned survey station still has a working darkroom, and Senet has a reason of her own for wanting to find Quill. The flight home takes you through two jump holes. Tobin keeps a room for her while she works on the prints.

![Rook bringing the field print to Wick Sound’s light table](https://infinite8looper.github.io/rook-meridian/previews/wick-darkroom.webp?capture=2975ec62915bea5a)

Take the print from the light table to the observation gallery. Through the glass you can see the Rift star, station traffic and the two ships that brought the dig crew in. When Kade hears more engines, tap the receiver to listen. Carry the print back to the launch deck and board your own ship.

| Senet at the observation window | Your ship on Wick Sound’s deck |
| --- | --- |
| ![Senet recalling her childhood at the live observation window](https://infinite8looper.github.io/rook-meridian/previews/wick-observation.webp?capture=faaf555a55ad1005) | ![Rook’s fitted ship at the outer hatch](https://infinite8looper.github.io/rook-meridian/previews/wick-launch-deck.webp?capture=02615a58622e2a41) |

The gunboat opens fire as you clear the deck. The gallery and aerial go first. Watch from the perimeter camera or take the helm to engage the fighters. A flight-recorder checkpoint at launch lets you try the sortie again with the field print, panels and crew aboard.

![The service apron and observation gallery under fire during the station breakup](https://infinite8looper.github.io/rook-meridian/previews/wick-breakup.webp?capture=2644b2e13c905bcb)

Follow Kade through the ice while Senet asks why you came looking for her. She marks the mouth of the passage when you come within 2.5 km. On the far side, take the lead toward Amber Crossing. Two ships appear off your starboard side. Voll says her own squadron fired on her when she refused an order. Senet recognizes her voice from Wick Sound.

![Two Directorate ships breaking radio silence near Amber Crossing](https://infinite8looper.github.io/rook-meridian/previews/amber-crossing-hail.webp?capture=a7182a9c93622cf0)

Approach the battleship with Voll. The flight recorder sets a retry point 12 km out. Voll’s two ships slip past the battleship’s screen. The exterior camera follows their three pairs of torpedoes toward the armored hull. Its deck guns turn toward the pilots as they break cloak. You can return to your own ship’s view at any time.

Voll’s approach gives the examiner time to demand Senet’s panels. Watch the tower and bow separate after the torpedo hits. Five more fighters arrive off Rook’s wing as the flagship goes down.

![The Margravine breaking apart during Voll’s torpedo run](https://infinite8looper.github.io/rook-meridian/previews/margravine-breakup.webp?capture=0a17e45fecc6b0d2)

![Voll’s torpedo spread approaching the gun batteries aboard the Margravine](https://infinite8looper.github.io/rook-meridian/previews/voll-torpedo-run.webp?capture=d91474798897f860)

On the Greyhaven side of the hole, Voll turns toward the Crown patrol while Senet asks who raised Rook. Fly to relay three and take the planet-bound lane with Kade, or approach Greyhaven’s orbital ring under your own power. At the equipment shop, Senet checks the rainy service yard while Tobin finds room for the crew. [Phone gameplay capture](https://infinite8looper.github.io/rook-meridian/previews/tobin-back-door-phone.webp?capture=d51a812730adcbf2)

![Senet checking the service yard from Tobin’s back entrance](https://infinite8looper.github.io/rook-meridian/previews/tobin-back-door.webp?capture=9c83cffff282e418)

Senet wheels Nell’s panels in through the service entrance. Turn the rack under the bench lamps to find the extra cut inside the third crescent. Sign the receipt to transfer custody to Senet. Tobin lends Kade Rook’s old field coat while she stays behind to trace Quill.

![The excavation rack on Tobin’s workbench before Senet signs the receipt](https://infinite8looper.github.io/rook-meridian/previews/tobin-panel-receipt.webp?capture=3690f36065955cbd)

![Tobin’s visitors after the transfer of Nell’s finds](https://infinite8looper.github.io/rook-meridian/previews/tobin-senet-signature.webp?capture=accbd00c572071dc)

### The night shift at Cobalt Crossing

While Tobin develops the prints, you can follow Voss’s lead or earn your next rank elsewhere. At Cobalt Crossing, take **Lost consignment** and bring the missing bearings back. After signing the delivery, patch Voss through at Dispatch to watch the pump start. You can replay it from the station’s notebook entry.

On **Bring them back**, recover the original payroll with the courier. Before signing, choose **Inspect original payroll**. Compare token 047 with the marks at the end of each signature. Check the station entry again after you decide who gets the evidence.

### Hollis’s Wager

Earning 16,000 credits in net worth after Tobin’s workshop unlocks rank 11. Kade traces an old passenger to **Greenwater**. If you qualify at a port, launch and listen for her call. When she signs off, your HUD marks the first leg to the Wager. A pilot who earns the rank in flight gets the course with the call. Fly to the **Battleship Wager** and ask the bartender for Denny Hollis. On the observation deck, ask about his stopped watch or about the last fare Professor Quill paid. Hollis will give you a name if you beat him. You can leave his offer on the table and come back when you have a ship you like.

![The bartender announces the race as a gold racer clears the Wager ring](https://infinite8looper.github.io/rook-meridian/previews/wager-announcement.webp?capture=9e57d3d68f2bafff)

![Hollis’s written terms for the race and Quill’s return to Greyhaven](https://infinite8looper.github.io/rook-meridian/previews/wager-terms.webp?capture=d93dd03d8b417a1f)

![Hollis waiting for Rook’s question on the Wager observation deck](https://infinite8looper.github.io/rook-meridian/previews/hollis-wager.webp?capture=ddfe9d256642e633)

Go To brings you to the Wager’s starboard approach. Request docking to enter beneath the observation windows. From the landing deck or Hollis’s table, you can walk to the windows overlooking the starting grid, first gate and finish line.

| Approaching in a Bale freighter | Looking out over the finish line |
| --- | --- |
| ![Bale lining up with the Wager’s starboard shutters](https://infinite8looper.github.io/rook-meridian/previews/wager-starboard.webp?capture=441acfeccad2e822) | ![The Greenwater finish ring seen through the Wager’s brass-framed windows](https://infinite8looper.github.io/rook-meridian/previews/wager-finish-window.webp?capture=39d9251df3c66637) |

The **Founders’ circuit** starts nearly six kilometres from the Wager. Follow the 20.53 km course through 21 physical rings. The first ring doubles as the finish. Race control limits the ships to 300 m/s. Hollis follows the bends and lifts off cruise on the back turn. Leading him into the firing range can bring seven old gun platforms to life. You can enter the **36.83 km long circuit** from the landing deck before launch. It has 22 separate rings and allows full cruise speed.

On launch, the flight computer takes you to the grid with Hollis on your wing. Four voices carry over the gallery radio. Choose **Return to flight** to take the helm. An early crossing earns a recall. A second costs you the heat. Once you acknowledge the start signal, each crossing gives you thirty seconds to reach the next gate. Hollis can send two range fighters after you if you beat him to a firing mark.

**Flying the course.** Hold <kbd>W</kbd> and press <kbd>C</kbd> at the signal. On touch, tap **Engage cruise** in Orders to open the throttle and charge the drive. Take the first two rings high to leave Hollis room. The left blue arc shows speed against the course limit. The right arc shows throttle. Hold <kbd>Tab</kbd> or **Controls → Helm → Boost** if cruise cuts out. Missed a gate? Cancel cruise, steer around the rim to the purple diamond and turn back through the gold ring.

| Leaving the Wager in formation | Taking the start |
| --- | --- |
| ![Hollis and Rook on the way to the Greenwater grid](https://infinite8looper.github.io/rook-meridian/previews/wager-formation.webp?capture=fbd112e8693ea57a) | ![First-heat pilot briefing at the Greenwater start line](https://infinite8looper.github.io/rook-meridian/previews/wager-start-signal.webp?capture=ff0bc3417865eb98) |

![Rook and Hollis crossing the Founders’ circuit in Greenwater](https://infinite8looper.github.io/rook-meridian/previews/wager-founders-circuit.webp?capture=a6cd4d5f232b706a)

Bring your ship alongside Hollis on the grid. The starting ship can win either race. Start turning before you clear each ring to keep your speed through the bends. The gallery settles its bets after the flag. Hollis flies back to the Wager ahead of you. Request Dock on the carrier to follow him in. When he calls from the shutters, the crew brings your ship down to the landing deck for his side of the bargain.

If Hollis takes the first flag, race control marks an outside turn for the flight back. Go To flies both legs for you. Select **Return to flight** to take the helm yourself. The second heat has a shorter countdown. Crossing before its signal closes your entry. Losing both heats lets you retry from the signed flight deck with your original supplies.

![Hollis flying back to the starting grid between heats](https://infinite8looper.github.io/rook-meridian/previews/wager-flyback.webp?capture=dd95158a0f40b5d1)

![Race control follows Rook and Hollis across the finish line](https://infinite8looper.github.io/rook-meridian/previews/wager-flag.webp?capture=fe32261bbf215d53)

![Rook approaching gate sixteen in the Greenwater copper tailings](https://infinite8looper.github.io/rook-meridian/previews/wager-circuit.webp?capture=4ad88b62ed3bde61)

Switch to the chase camera to see the lamps sweep around the active timing gate. The copper seams and broken faces on the mine spoil follow the same shapes the ship can hit. The observation windows overlook the same green dust field.

![Chase camera behind Rook as Hollis clears a lit Greenwater timing gate](https://infinite8looper.github.io/rook-meridian/previews/wager-timing-heads.webp?capture=710cf811093d2f21)

On the landing deck, Hollis unfolds an old shift map. Copy it into Rook’s notebook to keep the four fixes and the mine’s model. In Greenwater, select a fix in the notebook to mark it on the navmap.

![Hollis handing Rook the Bellwether approach chart beside his ship](https://infinite8looper.github.io/rook-meridian/previews/hollis-shift-map.webp?capture=b23290842215eae2)

On the surveyed approach, **Go To** picks up the old lane fix 5.8 km from the Wager. Three broken copper coils lead toward Bellwether. You can also fly straight there. The watch hails any ship within 6 km of the mine. For the longer route, unfold Hollis’s chart and choose **Plot the outer five-ring lane** before you copy it. Fly each opening toward the ore tip, then turn at the blue channel light.

![A Waylark passing the torn rails of the first ore coil](https://infinite8looper.github.io/rook-meridian/previews/bellwether-broken-coil.webp?capture=097d709559627654)

Four mine-watch fighters answer the hail. The Directorate gunboat and its four heavy escorts hold fire while Pike talks to them. At **Bellwether Mine**, a gunboat demands that Orla Pike surrender her passenger. Get it off the pressure doors before you ask to land. Quill has already had two visitors who claimed to know him. Rook can describe Senet’s field print, or produce the lift receipt if he kept it on Hearth. Quill insists on bringing his instruments, his transport and the people who hid him.

![Quill challenging Rook to prove that Senet sent him](https://infinite8looper.github.io/rook-meridian/previews/bellwether-interrogation.webp?capture=3ea4fff85585872f)

When Bellwether gives clearance, the surviving watch pilots regroup a kilometre off the mine. They hold for twenty seconds before returning to the freight berth one by one. You can land first and watch the same ships come in through the weighhouse window. Open Bellwether in Rook’s notebook to read Pike’s shift roll and see who made it back.

![A surviving mine-watch fighter returning to Bellwether’s freight berth](https://infinite8looper.github.io/rook-meridian/previews/bellwether-watch-landing.webp?capture=b687ff48388d6cfd)

On touchdown, Pike takes you to meet Quill. The conversation plays through until Rook chooses what proof to show him. You can advance each recorded line yourself. Back on the loading apron, visit the weighhouse to watch the ore skips or look down on the freight berth. Once Quill agrees to leave, the *Long Measure* takes the first clearance. You can watch it clear the doors before launching to join it.

| Landing at Bellwether | Quill leaving with his instruments |
| --- | --- |
| ![The Bale turning into Bellwether’s illuminated pressure lock](https://infinite8looper.github.io/rook-meridian/previews/bellwether-pressure-lock.webp?capture=6b6bdae5a595aab5) | ![The Long Measure crossing the apron outside the weighhouse](https://infinite8looper.github.io/rook-meridian/previews/bellwether-freight-launch.webp?capture=e8687083e2322e3a) |

On Hollis’s surveyed route, Quill hails you nine seconds after launch. Close to **500 m** and listen for Pike to hand you the lead. The three escorts form up on the *Long Measure*. When the gunboat knocks out Quill’s cruise drive, you can see him turn away under main power. The second interception starts **3.2 km** from the Greyhaven hole. Three fighters arrive three seconds apart. Bring Quill within **1 km** of the hole to jump together.

![Quill’s survey transport and its dish outside the Bellwether loading gear, seen from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/quill-convoy-rendezvous.webp?capture=656f2b3b5a032286)

Six seconds into the ambush, Pike breaks toward the gunboat. Her wingmen cover the *Long Measure*. Destroying the gunboat gets Quill’s cruise pump back, but he stays on evasive thrust until the escorts call the flight clear.

![The Long Measure evading the Directorate gunboat as fighters and gunfire cross the cockpit view](https://infinite8looper.github.io/rook-meridian/previews/quill-gunboat-ambush.webp?capture=4e7e2846567384a2)

On the Greyhaven side, stay with Quill until he calls the approach lane. On the way in he remembers Senet’s upstairs window and the letters he kept in his map drawer. Your landing clearance comes when you reach the final relay. The watch has its own flight to finish. Quill thanks the surviving escorts over the radio, then holds 800 m off the planetary ring while they take the lane back toward Bellwether. Landing pays 7,000 credits. Tobin is waiting in his shop.

![Quill’s transport and Bellwether’s escort at the last Greyhaven relay before their courses diverge](https://infinite8looper.github.io/rook-meridian/previews/quill-greyhaven-release.webp?capture=46d08d0f21308ff0)


Escort Quill’s *Long Measure* and the mine watch through both interceptions. If a pilot dies, the survivors carry that news to Greyhaven. In Tobin’s shop, Senet finally gets to ask why Quill let her believe he was dead. Tobin has to decide whom he’ll let through his own front door.

![Senet confronting Quill about his disappearance](https://infinite8looper.github.io/rook-meridian/previews/quill-reunion.webp?capture=44ec6c82f2188821)

![Tobin keeping two Directorate officials outside the workshop](https://infinite8looper.github.io/rook-meridian/previews/tobin-inquiry.webp?capture=3e2f1f0d0da4d9ee)

The Wager’s ship dealer sells the **Mainspring** that Hollis flies, a two-engine racer with two gun mounts and a small hold. The **Sounder** is the survey transport Quill calls the *Long Measure*. Its instrument boom, receiver and armored cargo deck are visible in flight and in the dealer. You can buy one at Bellwether or on Greyhaven. The Wager sells the **Gatekeeper** shield projector and the **Parting Saw**, a twin-beam ore cutter. An abandoned survey ship near the ore tip still carries its pilot’s Transit Plate.

| Mainspring at the Wager | Sounder on Greyhaven |
| --- | --- |
| ![The Mainspring’s widely spaced engines and racing fins in the ship dealer](https://infinite8looper.github.io/rook-meridian/previews/mainspring-dealer.webp?capture=7edcf5dbba60aa3f) | ![The Sounder’s ring receiver on its port-side instrument boom](https://infinite8looper.github.io/rook-meridian/previews/sounder-dealer.webp?capture=24eed43d3c327604) |

### Krell’s Refuge

Kade leads the science transports out of Greyhaven. Stay on her wing and watch the empty space ahead as two examiners drop their cloaks. Their warrant plays over the radio before weapons go live. When one breaks contact, Senet can still see his wake. Kade gives you the Cobalt Crossing lane after he slips away.

![Two Directorate examiners revealing themselves ahead of Kade’s flight over Greyhaven](https://infinite8looper.github.io/rook-meridian/previews/greyhaven-examiners.webp?capture=67dc5e89f327d0b7)

At Cobalt Crossing, the station watch spots four fighters riding in on the gate line. Quill and Senet are still coming up behind you on the planetary line. Protect both transports until the watch clears the outbound relay.

![A Directorate interceptor emerging at Cobalt Crossing’s gate-line relay](https://infinite8looper.github.io/rook-meridian/previews/cobalt-inbound-wing.webp?capture=c3b444521bd91df9)


The Drift gate has its own blockade. Three fighters guard the cruiser while three strafe Silver Crossing Station. Drawing a fighter off the freight gallery buys the station crew time. Tobin and his tug crews ride in on the last relay. After the fight you can dock at Silver Crossing for repairs or take the transports straight through the gate.

![Silver Crossing’s damaged freight gallery under fire during the Drift gate blockade](https://infinite8looper.github.io/rook-meridian/previews/silver-crossing-gallery.webp?capture=0655ade60a4d8ddb)

Kade asks Rook to take the other wing as Quill and Senet leave Greyhaven in separate ships. You can finish business at the port before accepting. Tobin stays behind. Choose what to ask him to do with the shop key, and listen for his answer when the Sunday tug crews arrive at the blockaded gate.

At Cedar Hollow, Tobin hails the old pump watch. Watch the lamps on the outbound line as the battleship Fallow and her pickets come out of cloak. Tobin’s tugs stay behind. His work lights mark the unfinished frame at A8. Give the science boats first use of the next coil, then cover their escape with Tobin.

![The Fallow breaking cloak near Cedar Hollow’s outbound relay](https://infinite8looper.github.io/rook-meridian/previews/cedar-fallow-reveal.webp?capture=4f4ef73713a382df)

When the squadron clears the Drift-29 hole, **Juniper Hollow** is 14.5 km away. The relay comes into view behind its mining-channel lights. Request docking and watch Long Measure enter the receiving gallery ahead of you. Inside, the operator remembers the last message Quill sent his father. Choose whose evidence she should put on the wire to reach Krell.

![Quill’s Long Measure approaching the receiving gallery while Rook waits on docking clearance](https://infinite8looper.github.io/rook-meridian/previews/juniper-hollow-berth.webp?capture=fbf83f122d88e50e)

![Quill asking the operator at Juniper Hollow to send a private message](https://infinite8looper.github.io/rook-meridian/previews/juniper-relay.webp?capture=19894f71c4e84642)

On departure, Quill’s reply depends on the evidence you gave the operator. Tobin takes Sunday Best back through the Drift-31 gate. Fly 20 km with the scientists to the transmitted coordinates. The *Sundial* appears first. Look along her flanks as three cruisers, two gunboats and six fighters become visible.

| The *Sundial* breaking cloak | Shear’s torpedo run |
| --- | --- |
| ![The Sundial’s hull emerging through its violet cloak](https://infinite8looper.github.io/rook-meridian/previews/sundial-clearing.webp?capture=90be238b32bb0996) | ![A torpedo leaving Shear flight for the battleship’s port quarter](https://infinite8looper.github.io/rook-meridian/previews/shear-torpedo-run.webp?capture=4bef3ccc10bc25ae) |

Shear wing answers with the same signal you used at Juniper Hollow. Watch their rails empty on the torpedo run, or use **Return to flight** to stay in your cockpit. When the plate ruptures, Quill and Senet run beneath the fleet. Help Kade and Shear clear the escorts, find the science ships at their second fix, and bring them through the Drift-23 hole. At Verdant Gate, a photograph gets Quill past the colonel’s guard. In the chart room, ask Krell about the missing surveyors or the pilots who helped them.

| Shear flight attacking the *Sundial* | Rook questioning Krell |
| --- | --- |
| ![Shear One on the scientists’ escort flight](https://infinite8looper.github.io/rook-meridian/previews/shear-escort.webp?capture=dce36224018175c3) | ![Krell showing his records to the scientists and pilots](https://infinite8looper.github.io/rook-meridian/previews/krell-chart-room.webp?capture=88fe426d8648699d) |

| The Drift-23 basalt belt | Verdant Gate’s landing gallery |
| --- | --- |
| ![Cockpit view across the greenstone belt on approach to Verdant Gate](https://infinite8looper.github.io/rook-meridian/previews/verdant-basalt-approach.webp?capture=206952a7758b921b) | ![The colony’s terraced galleries and docking mouth cut into an asteroid](https://infinite8looper.github.io/rook-meridian/previews/verdant-landing-gallery.webp?capture=0a20df873305d814) |

Shear brings the surviving ships through the hole with their battle damage. The three lookouts challenge the convoy 4.5 km from the colony. After the watch clears the landing, follow Long Measure into the rock. Krell meets you on the landing line. His chart room opens from the bar. On the flight out, Quill can reach your radio again 7 km from the Azure Coast hole. Shear turns home there and Kade stays with you.

Kade knows the way home. From the Drift-23 hole, join the factory lane halfway along its route, watch for Vesper’s rings out the left window, and change lanes at Willow Landing. Kade reads the tide boards her father taught her to recognize. Take the harbour line to the orbital ring, 121 km along the ferry route from the hole, and find Lord Hasumi at the bar. The dispatch pays 4,000 credits. Independent work resumes while he traces the museum case.

| Vesper from the factory lane | The Azure Coast orbital ring |
| --- | --- |
| ![Flying past Vesper and its ice rings on the way to Willow Landing](https://infinite8looper.github.io/rook-meridian/previews/vesper-ferry-lane.webp?capture=da62d041e93390ce) | ![Kade calls the harbour as the orbital landing ring appears through the cockpit glass](https://infinite8looper.github.io/rook-meridian/previews/azure-harbour-ring.webp?capture=a376b2a93a536e7b) |

There are people worth going back for, too. Visit the bar or concourse at **Greyhaven**, **Juniper Hollow**, and **Verdant Gate**. Tobin remembers what you told him. Anja kept a recording for Quill. Senet has one more letter to write. You can visit them while carrying a contract, and the game remembers where you left each conversation.

Tobin flies a **Capstan** tug. Greyhaven and the frontier yards sell the same hull. Its twin tow forks, raised wheelhouse and winch are visible in the dealer and in flight. The short-range **Towline Arc** sheds shields quickly. The **Shear Repeater** fires fast particle rounds across a capital ship’s flank.

![A Capstan tug on the Greyhaven dealer’s turntable](https://infinite8looper.github.io/rook-meridian/previews/capstan-dealer.webp?capture=338154827f1be539)

### The Glass Heron

At pilot rank 14, Kade invites Rook to the noodle counter below arrivals at **Slate Landing**. Onda brings the time card from his last shift at Quiet Landing. His old colleagues can get Kade aboard the governor’s transport, but they need somebody outside watching the pressure bridge. The course from Azure Coast crosses the Hoshin gate, passes through two relay junctions, and ends under the windows of the freight concourse. Look for the icy moon alongside the green giant on approach. If you defer, Onda checks back with the night watch about the warning signal or the roll call you requested.

| Coming off the line at Slate Landing | Freight concourse above arrivals |
| --- | --- |
| ![The approach to Slate Landing through the pilot’s windshield](https://infinite8looper.github.io/rook-meridian/previews/hoshin-factory-flight.webp?capture=11312404c16b8ec2) | ![The freight trolley below the glazed concourse and two tall heat exchangers](https://infinite8looper.github.io/rook-meridian/previews/slate-freight-concourse.webp?capture=c8982eded243cea6) |

![Rook asking Onda about the workers on the scaffolding](https://infinite8looper.github.io/rook-meridian/previews/slate-night-shift.webp?capture=e5a28fcfc0984982)

Fly the eight-relay Heartwater gate line with Onda and Kade. Onda calls the turn after his fighter clears the last relay. Kaoru is on watch with two other pilots. She challenges the formation 9 km from the old freight hole. Bring the wing to its mouth and listen for clearance before crossing to Heartwater. Surviving Serpents keep their hull and shield condition through the jump.

| Heartwater gate line | Kaoru on the night-watch frequency |
| --- | --- |
| ![The Heartwater relay seen through the cockpit while Kade talks about her father](https://infinite8looper.github.io/rook-meridian/previews/serpent-gate-line.webp?capture=7b4091be77dffcce) | ![Kaoru’s fighter checking in with the Serpent wing](https://infinite8looper.github.io/rook-meridian/previews/serpent-night-wing.webp?capture=c818e949ad2eca12) |

Haruto picks up a fourth Serpent at the old oxygen siding. Glass Heron is 24.6 km beyond the hole. Follow Onda out of the cloud and watch for eight Directorate fighters shedding their cloaks around the transport. Scan the warning lamps or the watch clock, then silence the two gun platforms before the pressure bridge seals. During the fight, <kbd>B</kbd> recovers Masu and Iri within tractor range. Sumi remembers who came back.

![A Directorate guard coming into view as the Serpents identify the yard defences](https://infinite8looper.github.io/rook-meridian/previews/heartwater-yard-defenders.webp?capture=cba47e744d5ffd72)

Once Sumi clears the siding, use **Formation** to fly alongside the wheelhouse. The western hole is 43 km away. Four Directorate fighters intercept the convoy on the way. If the transport takes damage, listen to Sumi’s reports from the bridge. Bring her back to Onda and Kade for the jump.

| Alongside Glass Heron | The pursuing fighters |
| --- | --- |
| ![Flying off the transport’s wheelhouse in formation](https://infinite8looper.github.io/rook-meridian/previews/heron-wheelhouse.webp?capture=0dcffe788b1477ef) | ![Rook turning into the four-fighter interception](https://infinite8looper.github.io/rook-meridian/previews/heron-pursuit.webp?capture=2f349130dd6cbec3) |

At Brass Spire, Miki Ito challenges the governor’s crest. Hold formation through the rock field until the receiving mast clears you to land. The port pays 10,000 credits on arrival. After you open the museum shipment, the crew recovery fund pays another 1,600 for each worker you brought home. The watch gallery overlooks the quay where Sumi unloads the ship.

| The convoy on Miki’s frequency | Brass Spire receiving doors | Sumi at the freight quay |
| --- | --- | --- |
| ![Cockpit view of Glass Heron in the outer rock field](https://infinite8looper.github.io/rook-meridian/previews/spire-watch.webp?capture=60621fc8be73ee0c) | ![Approaching the receiving galleries cut into Brass Spire’s asteroid](https://infinite8looper.github.io/rook-meridian/previews/spire-rock-berth.webp?capture=ca385a9885d229df) | ![Glass Heron seen through the freight gallery window after landing](https://infinite8looper.github.io/rook-meridian/previews/spire-quay-window.webp?capture=bae06c01bedfaf5b) |

The boarding party crosses the gangway in a sealed pressure car. Watch the bridge retract into the shipyard before Glass Heron accelerates out from under the cranes.

| Boarding party on the gangway | The Heron clearing its cradle | Kade opening the museum case |
| --- | --- | --- |
| ![Sumi’s pressure car crossing the Quiet Landing gangway](https://infinite8looper.github.io/rook-meridian/previews/yard-watch.webp?capture=acde1b96eee76fc6) | ![The Glass Heron at its release berth](https://infinite8looper.github.io/rook-meridian/previews/heron-escort.webp?capture=08fce934ccee5252) | ![Rook and Kade inspecting the lining under a lamp at Brass Spire](https://infinite8looper.github.io/rook-meridian/previews/brass-spire-cargo.webp?capture=34edb15ee6087246) |

As Sumi’s crew boards Glass Heron, three hoists roll inboard. Each load block hangs on four ropes. A projecting gun or launcher can catch a rope where the hull itself clears. The cockpit identifies the fitting that struck it.

| Hoists above the boarding bridge | A Waylark’s launcher catching a hoist rope |
| --- | --- |
| ![The Quiet Landing yard from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/quiet-landing-yard.webp?capture=4818d225993b750a) | ![External weapons mounted on the Waylark hull](https://infinite8looper.github.io/rook-meridian/previews/external-equipment.webp?capture=4f3270e5285a277e) |

Visitors dock on the opposite side of Quiet Landing. If you request clearance between the cranes, the flight computer takes you out through the trusses before turning toward the receiving shed.

![The visitor berth at Quiet Landing](https://infinite8looper.github.io/rook-meridian/previews/quiet-landing-berth.webp?capture=52017e61bc329c78)

Visit Sumi after shift at Brass Spire. If you recover the **Night Watch Punch** in Heartwater, bring her the scan. You can visit while carrying a contract. Onda sends for you when his scouts return and you reach rank 16.

The **Glasswing** carries 148 units in eight sealed freight pods. Slate Landing, Quiet Landing and Brass Spire sell the hull. Quiet Landing and Brass Spire also carry its class 5 **Docklight** amber beam turret.

![Glasswing on the Quiet Landing ship dealer’s turntable](https://infinite8looper.github.io/rook-meridian/previews/glasswing-dealer.webp?capture=b26a21df09f018eb)

### The Governor’s Arch

At rank 16, return to **Brass Spire**. Onda spreads a chart on the night shift’s supper table and asks Rook to fly with him before he answers one question about Kade. The conversation remembers who received the signed inspection slip. You can take time to refit before joining him outside.

If you leave the chart on the table, Onda moves it to the end of the bar. You can return after a trade run or refit. Once you agree to go, launch and listen for his survey bearing. Select the eastern passage and use **Dock** to take your ship there. At 14 km Kade calls from Brass Spire. If you reach the aperture before Onda finishes his approach, your pilot holds there for clearance. You can disengage with **Manual flight**.

| Onda’s return offer | Kade on the yard channel |
| --- | --- |
| ![Onda beside the chart after Rook returns to the bar](https://infinite8looper.github.io/rook-meridian/previews/arch-reoffer.webp?capture=d266fe404badb508) | ![Kade transmitting to Rook’s cockpit on the approach to Silent Arch](https://infinite8looper.github.io/rook-meridian/previews/arch-yard-channel.webp?capture=75e015d1185ee0dd) |

Three Serpents meet Onda on the far side of the hole. Follow their bearing through the blue-green cloud to **Silver Spire**, 11 km from the passage. A detour can take you into one of four patrol areas. Each concealed flight has a heavy lead and three escorts. At the ore lift, Yae Morita reports that Takase’s departure launch is warming up. Aki and six other pilots join you. Seven heavy naval fighters intercept the strike on the way to the governor’s gallery.

| Yae’s ore lift | A hidden naval patrol breaks cover |
| --- | --- |
| ![Silver Spire’s inhabited rock and working ore hoist from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/silver-ore-lift.webp?capture=257d7a6c2cf807b3) | ![A patrol reveals its ships in the Silver Spire cloud](https://infinite8looper.github.io/rook-meridian/previews/silver-hidden-watch.webp?capture=c678212cf12e39f1) |

Onda holds his wing in the cloud while seven heavy fighters close in. Stay within radio range, or turn back when he calls. Haruto brings four reserve pilots if two wingmates fall. [Cockpit view of the interception](https://infinite8looper.github.io/rook-meridian/previews/silver-cloud-intercept.webp?capture=0f1dd3925a59b69e)

Beyond Silver Spire, the governor’s receiving gallery stands on a basalt arch. Four power feeds protect the landing lock. The roof watch overlooks the same terraces you flew past on approach. [Fortress and shield feeds](https://infinite8looper.github.io/rook-meridian/previews/cedar-roof-generators.webp?capture=4da0f47364cb70d3) · [View from the roof watch](https://infinite8looper.github.io/rook-meridian/previews/cedar-receiving-terrace.webp?capture=5fed09503a144799)

Free pilots can dock at Silver Spire and visit the lift desk. Both windows overlook the working station. [View from the lift desk](https://infinite8looper.github.io/rook-meridian/previews/silver-lift-desk.webp?capture=27303e13ab34088e)

Approach the gallery with the surviving flight. A Jade battleship, a cruiser and a gunboat cover four separate field generators. You can go over the rim, or select **Plot lower service bore** on the HUD and fly up through the asteroid. Watch the discharge across the shaft.

| The shielded gallery | Rendezvous with Hasumi |
| --- | --- |
| ![The Serpent attack on Morning Bell over the governor’s retreat](https://infinite8looper.github.io/rook-meridian/previews/arch-scouts.webp?capture=b505213bbf8b24b0) | ![Hasumi’s roof watch outside the receiving lock after launch](https://infinite8looper.github.io/rook-meridian/previews/arch-rendezvous.webp?capture=54af1e3e8d5f5b2b) |

Board the gallery once the field falls. In the empty receiving corridor, Onda recognizes his father’s test mark on a heating valve. You can take a photograph or remember its location. Sumi asks about it when you get back. [Onda at the valve](https://infinite8looper.github.io/rook-meridian/previews/cedar-service-tag.webp?capture=8b1f047fe95cee4e) · [Small phone](https://infinite8looper.github.io/rook-meridian/previews/cedar-service-tag-portrait.webp?capture=602e084302e097f9) · [Landscape phone](https://infinite8looper.github.io/rook-meridian/previews/cedar-service-tag-landscape.webp?capture=93e98c9f4ad17bf3) · [The Folio aboard Rook’s ship](https://infinite8looper.github.io/rook-meridian/previews/cedar-folio-launch.webp?capture=acbc90213ae14b5c)

The **Meridian Folio** changes hands in the room, aboard Rook’s ship, and at the supper table after the return flight. Its custody appears in the pilot log. Sumi remembers what Rook told her when the night shift gathered again.

| The gallery’s pressure door | Back at Brass Spire |
| --- | --- |
| ![Rook carrying the Folio across the threshold](https://infinite8looper.github.io/rook-meridian/previews/arch-pressure-door.webp?capture=15d5b80cb1f5af1d) | ![Kade and Rook seated with Sumi beside a coat and an untouched bowl](https://infinite8looper.github.io/rook-meridian/previews/arch-empty-chair.webp?capture=4165da3bfba30082) |

Hasumi’s roof watch forms on you as you leave the gallery. Two Directorate gunboats and four escorts are closing on Kade at the western passage. Bring her wing home and listen for Sumi at the mast. Surviving pilots take their own ships, with their remaining hull and shields, through the hole. [The western gunboats](https://infinite8looper.github.io/rook-meridian/previews/cedar-western-gunboats.webp?capture=8fddcae25f5142c1) · [The two flights circling Brass Spire](https://infinite8looper.github.io/rook-meridian/previews/spire-home-patrol.webp?capture=80c0ceffa2df6c5d)

Brass Spire and Silver Spire sell the **Lintel** heavy strike fighter and the class 6 **Keystone** torpedo. Aki’s flight uses the same split-nose, four-mount hull you can inspect and buy. In the showroom, rotate it to see the twin coolant feeds and the gun supports on the swept wings. In flight the exhaust collars move as the drive comes up to power.

![The Lintel strike fighter in the Silver Spire showroom](https://infinite8looper.github.io/rook-meridian/previews/lintel-dealer.webp?capture=6326fecb2067ffad)

### The Directorate extraction · Chapter Ten

After the supper at Brass Spire, meet Hasumi and Kade in the station bar. Von Kessel reached Hasumi by phone and gave him an address. You can go straight to Eisenmark or leave the table, visit Sumi and refit. When you come back, Kade has made a second copy of the address. Take time to refit, then follow the Serpents through Veil-13. An insurance counterfoil aboard a wreck in the gas-war anchorage has a second use if you bring its passenger list back to the city.

![Hasumi offers Rook the Eisenmark address at the station bar](https://infinite8looper.github.io/rook-meridian/previews/spire-border-offer.webp?capture=1a35e1abcc2bd186)

[Return to the table for Kade’s copy](https://infinite8looper.github.io/rook-meridian/previews/spire-border-reoffer.webp?capture=c7c6c5ffd33bba2b)

Five strike pilots form around Rook, Hasumi and their scout on the way out of Brass Spire. You can lead or fly on Hasumi’s wing. To join, press <kbd>N</kbd>, then <kbd>3</kbd> once. Let the flight climb above the basalt and charge for the run to the passage. At the Veil passage the scout breaks low and jumps first. Watch for her flash and listen for Hasumi’s clearance. Press <kbd>N</kbd>, then <kbd>2</kbd> when Orders says the scout is clear. [The Lintel sounding the Veil aperture](https://infinite8looper.github.io/rook-meridian/previews/veil-scout-sounding.webp?capture=8d2fb6132f2da1bc)

Veil-13 is a gas-mining system with two suns. Three trade lanes connect its two public gates with the gas yards. The eastern intakes run continuously. In the western wreck field, six old fighters still carry paired prototype guns. Radioactive debris and volatile oxygen pockets make salvage a hazardous trip. [Fly past a working intake](https://infinite8looper.github.io/rook-meridian/previews/veil-intake.webp?capture=c2a39f0d7226ba4e) · [Enter the war graveyard](https://infinite8looper.github.io/rook-meridian/previews/veil-war-grave.webp?capture=f8267a3643a33119)

Hasumi’s seven ships meet two battleships, four cruisers and eight interceptors in the clearing. You can fight through the screen, break the cruiser line or take on a flagship. Each choice can bring a different reserve division through the gas. Watch for Hasumi’s recall and the scout’s final turn for home. [The Directorate division from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/veil-division.webp?capture=4799d6acbbe3100c)

Rook crosses into Eisenmark alone. Relay 50 carries him through a naval inspection wall toward the planet’s receiving ring. Hasumi’s call changes whom Rook must look for in the market below. The capital’s eight trade lines, four mining fields and two quarantined wrecks remain available after the campaign. [Fly past the receiving patrol](https://infinite8looper.github.io/rook-meridian/previews/eisenmark-receiving-patrol.webp?capture=bd7f0d3eb3645229)

Marta takes Tin Kettle through seven freight relays. Two battleships straddle the waterworks gate, with twelve cruisers on station. Wait for Marta to give her manifest and for Salt Wren to clear both ships before jumping. [At the gate with Tin Kettle](https://infinite8looper.github.io/rook-meridian/previews/tin-kettle-inspection.webp?capture=6cacd7619e681f53)

At the Eisenmark ship dealer you can turn the Bale on its stand. Its offset bridge leaves the starboard deck clear for three removable water tanks. A service line runs along the port catwalk beside the tanks. [Inspect the Bale at the ship dealer](https://infinite8looper.github.io/rook-meridian/previews/bale-dealer.webp?capture=f4340eab36015ba0)

At the landing market, Greta speaks for her husband Emil. Rook can ask Emil what he’ll remember after he lets go, or take his hand back. Their freight pilot, Marta Seifert, has a manifest for pump seals and an explanation for the empty fighter beside her. Stay with her for the inspection and the two lanes past Brass Rest. Her ship, **Tin Kettle**, is a **Bale** utility freighter with two **Pilot Light** turrets. Both the hull and the turrets are available locally.

| The Vahls’ market stall | Inside Amber Rest |
| --- | --- |
| ![Greta and Emil at the scales when Rook decides how to answer the reading](https://infinite8looper.github.io/rook-meridian/previews/kessel-market.webp?capture=5afa43e5798883a4) | ![Von Kessel with Anja beside the printing press and his shipyard drawings](https://infinite8looper.github.io/rook-meridian/previews/kessel-print.webp?capture=43d87ddb77563373) |

In Forge Vale, Marta leads the convoy through two freight lines. At the first interchange she points out the old newspaper plant. The next stop is a locked storehouse, and the last eight kilometres to Juniper Rest are in open flight. Hasumi’s transmission comes through near the landing ring. On the next launch Otto takes Rook to defend the Amber Rest print works. Five local interceptors fly out to meet the attack. [Defense of the press quay](https://infinite8looper.github.io/rook-meridian/previews/amber-rest-defense.webp?capture=dd017fdc2d46e969) [Arrival from Eisenmark](https://infinite8looper.github.io/rook-meridian/previews/forge-vale-arrival.webp?capture=d4d9dcf651765043) · [Juniper Rest waterworks](https://infinite8looper.github.io/rook-meridian/previews/juniper-rest-waterworks.webp?capture=83eb6ff2c7dfb9f6) · [Amber Rest press quay](https://infinite8looper.github.io/rook-meridian/previews/amber-rest-print-quay.webp?capture=c1f4ca5b5cc8a22e)

Anja’s five press pilots wait at the survey light while Rook and Otto clear the harbour. Each pilot gets a separate time to enter the minefield. Three battleships, three cruisers and four gunboats defend the six occupied slips. [Riveter leaving the quay](https://infinite8looper.github.io/rook-meridian/previews/riveter-departure.webp?capture=5a167069dce3dece) · [Flying between the survey lamps](https://infinite8looper.github.io/rook-meridian/previews/forge-survey-lamps.webp?capture=7c4219eb97835672)

[Track a prototype at the fitting slip](https://infinite8looper.github.io/rook-meridian/previews/forge-fitting-slip.webp?capture=26e82d09be658023) with <kbd>N</kbd> then <kbd>1</kbd>. Hold <kbd>J</kbd> to fire. Each ejected pilot has 90 seconds of air. <kbd>Shift+N</kbd> selects a pod without changing course. <kbd>1</kbd> approaches it and <kbd>B</kbd> takes all pods within 1.5 km in tow. Keep the beam on until the pilot is aboard. On a phone, tap the named rescue switch and then **Tractor all**. Use <kbd>N</kbd> to return to the prototype you damaged.

Rika, Jens, Ira, Lea and Niko are the crew from the press floor. You can hear each pilot’s call over the yard frequency. Choose any occupied prototype berth for the first strike. Your choice changes where Anja flies and which fitting towers collapse first. The exit has eleven separate lights. Across the hole, stay with Otto and watch for a second set of running lights above the battleship. Night Ferry opens its stern bay when Hasumi finishes his transmission. Its dealer sells the **Jackal Crown** for 1,100 credits before trade-in.

| The fitting slips | Night Ferry’s flight deck |
| --- | --- |
| ![An experimental battleship at the shipyard under attack](https://infinite8looper.github.io/rook-meridian/previews/kessel-strike.webp?capture=d2a4b720ddb7317e) | ![The carrier crew meeting on the flight deck after the extraction](https://infinite8looper.github.io/rook-meridian/previews/kessel-deck.webp?capture=f123a98f0eeec28c) |

![Night Ferry during Kessel’s extraction](https://infinite8looper.github.io/rook-meridian/previews/kessel-extraction.webp?capture=374c6f51404c16ac)

Return to the market when you can. Marta leaves a letter, and Emil remembers what Rook told him at the scales.

### The presidential rescue · Chapter Eleven

A laundry ticket reaches Night Ferry with President Ivers’s signature on it. In the Badlands repair berth, Strider explains how his crew disappeared from the naval register. Ask about the missing sailors or the nurse who got the ticket out. Rook remembers the answer when he meets the president again.

You take the lead from Night Ferry. Kade and Ward form on your wings for the 15.7 km run to the Meridian jump hole. Kade listens for the far beacon while Ward tells her what happened to Strider’s cap. If you reach the hole early, one docking request holds your place until the wing is cleared. [The two escorts leaving Night Ferry](https://infinite8looper.github.io/rook-meridian/previews/vigil-departure.webp?capture=c343b5d30e0616f0)

| Strider’s repair berth | The listening station |
| --- | --- |
| ![Rook and Strider talking about the crew nameplates in the Badlands](https://infinite8looper.github.io/rook-meridian/previews/frostline-roster.webp?capture=6662277b0a4587f4) | ![Kade on the Frostline approach to the listening station](https://infinite8looper.github.io/rook-meridian/previews/frostline-fence.webp?capture=e2eac98796992e61) |

Five Concord light fighters hold the exit. Strider has posted four heavy fighters around the old repair quay. Selvedge Two works the approach frequency from her cockpit. Look for the red lamps below the crane. [The picket at the jump hole](https://infinite8looper.github.io/rook-meridian/previews/badlands-picket.webp?capture=afa62644e61e859e) · [The repair quay from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/badlands-repair-quay.webp?capture=df257043e9acbede)

Strider takes four fighters to collect the cruisers. Kade leads Rook through a shortcut whose far end is five kilometres below its entrance. Across it, a listening dish turns on the roof of a gas collector. Its guards fly Concord hulls with Choir weapons. [Selvedge flight leaving the berth](https://infinite8looper.github.io/rook-meridian/previews/selvedge-departure.webp?capture=de36f2a42fb24f5a) · [The gas collector and its platforms](https://infinite8looper.github.io/rook-meridian/previews/badlands-listening-station.webp?capture=e2eac98796992e61)

On the approach to Frostline, the Greyfin and Downriver turn into an eighteen-kilometre opening through the mine belt. Four fighters follow from a separate holding point. In free flight you can explore the belt and find the same opening on the chart. [Cruisers entering the passage](https://infinite8looper.github.io/rook-meridian/previews/frostline-cruiser-passage.webp?capture=ff97570f012cfb48) · [Mines seen from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/frostline-mine-belt.webp?capture=863751c0f0323f1f)

Two gate sentries challenge the convoy. Behind them wait six naval test ships with four captured pulse guns and a tracking turret each. Once the defenders fall, Kade needs fifty seconds to work through the old gate code while reserve fighters arrive from the mine passage. [Trials flight on the Frostline approach](https://infinite8looper.github.io/rook-meridian/previews/frostline-trials-flight.webp?capture=ce61feb5875b2bfd)

Beyond the gate, the prison lies twenty kilometres across the ice cloud. Four rows of navigation lights mark the cleared passage. Off the route, pilots can explore six open assembly cradles, the pressure works and the test laboratories at the fleet yard. [Inside the shipyard clearing](https://infinite8looper.github.io/rook-meridian/previews/frostline-prison-yard.webp?capture=c9293dcfcbe4afc6) · [Ice beyond the lights](https://infinite8looper.github.io/rook-meridian/previews/frostline-prison-ice.webp?capture=f199e0f774e01d8f)

The Badlands dealer sells a four-gun Morrowglass interceptor and its violet class 8 **Afterimage** beam. Inside Frostline, an abandoned courier launch near the prison carries a recording of six names. In the infirmary, Kade catches Rook hesitating when he recognizes the chancellor. The disturbance at the visitors’ shutter gives them seconds to get Ivers out. [Rook and Kade at the shutter](https://infinite8looper.github.io/rook-meridian/previews/prison-shutter.webp?capture=7d7d4e833173111b)

| The visitors’ ward | Greyfin at the gate |
| --- | --- |
| ![Ivers testing the chancellor’s story through the infirmary glass](https://infinite8looper.github.io/rook-meridian/previews/frostline-ward.webp?capture=0537687affc3c9de) | ![The Greyfin in the outbound Frostline corridor](https://infinite8looper.github.io/rook-meridian/previews/greyfin-escape.webp?capture=210fe53ceaea8c35) |

On departure, Greyfin and Downriver lead their surviving escorts back across the cloud. Ward patrols close on the convoy, and a gunboat appears on the gate approach just before five Choir fighters break cover. Captain Rusk tries to get three evacuation boats clear of Downriver. You can draw fighters away from the boats. When Greyfin breaks formation, keep an eye on the second dreadnought. [Downriver under fire](https://infinite8looper.github.io/rook-meridian/previews/downriver-gate-fire.webp?capture=567dda88972a1480) · [Greyfin’s final approach](https://infinite8looper.github.io/rook-meridian/previews/greyfin-final-run.webp?capture=06aed3b072f46bc8)

Back in Meridian, the mine passage opens onto three cruisers and the dreadnought Helmstead. Get Ivers through their screen and dock with Night Ferry to receive 10,000 credits. On the recovery deck, the president asks Orrel for a chair and for the names of the people who brought her home. [Night Ferry breaking cover](https://infinite8looper.github.io/rook-meridian/previews/night-ferry-recovery.webp?capture=437968335e61b84a) · [Ivers meets Orrel](https://infinite8looper.github.io/rook-meridian/previews/night-ferry-introduction.webp?capture=11f8c0383215b246)

### The Choir power cell · Chapter Twelve

Ward kept the work order from Rook’s first repair at the Hearth. Spend the evening watch with him on Night Ferry, or go straight to Kade’s briefing for the recovery flight. The visit stays open until the carrier moves. You can stop at the equipment dealer and return to your conversation, then hear what Senet measured on the lab bench before the carrier moves. [Meet Ward in the watch mess](https://infinite8looper.github.io/rook-meridian/previews/night-ferry-mess.webp?capture=c668329288800830)

Night Ferry carries Rook, Kade and Ward into a plasma cloud. The carrier has to leave before the aperture collapses. Destroy the three shield generators, climb above the open vent and fly down into the lair. Use <kbd>B</kbd> to tractor the cell from its collar. Climb back out through the vent and reach the folding passage before the countdown expires.

The launch puts you nearly ten kilometres above the lair. The camera travels along Night Ferry’s hull as dark slabs drift across the green sky. Ward and Kade form on your wing while Orrel transmits the return bearing. You can take back the camera with **Return to flight**.

| Leaving Night Ferry | The carrier engaging its cloak |
| --- | --- |
| ![The flight deck and its gun mounts seen against the green plasma bank](https://infinite8looper.github.io/rook-meridian/previews/night-ferry-flight-deck.webp?capture=2633b14dd26f5201) | ![A blue-violet cloak crossing the hull as it recedes into the asteroid field](https://infinite8looper.github.io/rook-meridian/previews/night-ferry-cloak.webp?capture=6a95f44653e62359) |

| Approach to the Choir lair | Inside the northern vent |
| --- | --- |
| ![The Waylark approaching a Choir lair shield generator](https://infinite8looper.github.io/rook-meridian/previews/choir-expedition.webp?capture=bd04327e2c13e9e7) | ![The cockpit tractor beam drawing the Choir power cell out of its field](https://infinite8looper.github.io/rook-meridian/previews/cell-homeward.webp?capture=cab52d14e7466ff4) |

On the far side of the passage, twenty fighters and five gunboats are waiting for the recovery flight. Von Kessel comes in when the first wing loses four ships. Watch where his shots land on the gunboats. Once the sky is clear, follow him to Juniper Beacon’s landing ring. The receiving crew signs for the cell and pays 10,000 credits. In the laboratory, choose the field print or the ward tape and sound the glyphs to reveal the network.

| Ambush at the folding passage | The Folio network |
| --- | --- |
| ![A gunboat decloaking near Juniper Beacon](https://infinite8looper.github.io/rook-meridian/previews/juniper-recovery-flight.webp?capture=34e939b4e134b3ae) | ![Quill's laboratory with the Folio network illuminated](https://infinite8looper.github.io/rook-meridian/previews/choir-folio-lab.webp?capture=1bf1e4bc39b4c3f6) |

### The evacuation of Juniper Beacon · Chapter Thirteen

Trace the bearing on the laboratory projection, then meet Orrel at the stores counter. The mechanic leaves the cowling open if you want to inspect the ship before signing. [Orrel at the Juniper requisition counter](https://infinite8looper.github.io/rook-meridian/previews/juniper-requisition.webp?capture=25af59507777031c) You can draw a **Jackal Crown** from the Juniper Beacon dealer at the carrier’s requisition price, or launch in the ship you brought. Join Amber flight above the planet and concentrate fire on the first Choir launch vessel. When its replacement appears, listen for the recall. Kade needs you back on the ground.

Ward leads Amber and Kiln covers the opposite side of the ridge. Four three-ship Choir formations can replace their losses while you fight. Follow the leads to the larger ship and watch the rows of lights go out as its hull fails. At half strength its starboard emitter falls silent. A second capital ship moves in while Kade calls you back to the ring. [The flagship crossing its cloak above Juniper](https://infinite8looper.github.io/rook-meridian/previews/juniper-ridge-flagship.webp?capture=bf5698576dc458ef)

| The Choir launch vessel | Senet fitting the core on the apron |
| --- | --- |
| ![The Choir siege ship over Juniper Beacon](https://infinite8looper.github.io/rook-meridian/previews/juniper-siege.webp?capture=d587461c67ca7a52) | ![The scientists preparing the evacuation at Juniper Beacon](https://infinite8looper.github.io/rook-meridian/previews/juniper-last-lighter.webp?capture=4e7fee8522fc704c) |

Quill has the helm of the last armored transport. Senet takes a page of the school register aboard in her coat. Come within 300 m of the lighter to pick up the escort. Three enemy wings are still flying over the runway. In the plasma bank, two pilots from Slate bring news of the people who escaped. Follow Quill to Night Ferry's stern. The shutters open for the lighter first. Once the scientists are aboard, you have clearance to land.

| Slate joins the escort | Quill taking the carrier's stern bay |
| --- | --- |
| ![Slate Lead meeting Kade in the glass field](https://infinite8looper.github.io/rook-meridian/previews/juniper-relief-join.webp?capture=afd9fbfbb15451f2) | ![The armored survey lighter approaching the carrier's open stern bay](https://infinite8looper.github.io/rook-meridian/previews/juniper-ferry-approach.webp?capture=a97f07cc5179617f) |

Nine independently tracking laser turrets cover the lighter’s deck and underside. They can engage the pursuit while Quill steers the ship.

The chairs are stacked in the crew mess. Join Orrel on the flight deck for the four-flight briefing. Ward gives the bomber crews their holding order and von Kessel volunteers for the crossing.

![Quill and Senet’s survey lighter in flight](https://infinite8looper.github.io/rook-meridian/previews/juniper-lighter.webp?capture=464418c146bd7d7b)

Meet Orrel off the carrier’s stern and join his formation for the 24 km crossing. The bombers hold back as two fighter wings come out of cover at the gate. Take the Choir battleship out to get jump clearance. Surviving interceptors can still shoot while you line up.

| The gate beyond the bank | The guarding battleship |
| --- | --- |
| ![The three ridges and luminous inner passage of the Choir gate](https://infinite8looper.github.io/rook-meridian/previews/juniper-home-gate.webp?capture=a3bb8ade01898d7c) | ![The Choir battleship coming into view beside the gate](https://infinite8looper.github.io/rook-meridian/previews/juniper-gate-broadside.webp?capture=e711bd358004c491) |

### Inside the sphere

Beyond the gate, Kade and Orrel follow a bearing past the ochre moon. Join formation or steer by hand. Four enemy wings break over the surface as the first friendly ship closes on the moon waypoint. Kade locates the airlock and Orrel gives Rook the four entrance generators. Sixteen turrets protect the approach. Your wingmates carry their hull damage and remaining ammunition through the gate.

| The moon over the outer wall | One of four entrance generators |
| --- | --- |
| ![The ochre moon through Rook’s forward canopy](https://infinite8looper.github.io/rook-meridian/previews/sphere-ochre-moon.webp?capture=5eca93c7535f3cf3) | ![A yellow power band between armor plates on a live generator](https://infinite8looper.github.io/rook-meridian/previews/sphere-outer-generator.webp?capture=2b6eac98f179a3df) |

| The outer airlock opening beneath Rook | A turret built into the wall |
| --- | --- |
| ![Ten pressure panels folding into the sphere during a docking approach](https://infinite8looper.github.io/rook-meridian/previews/sphere-outer-airlock.webp?capture=5f987cee1b9d20fd) | ![A surface gun on its armored emplacement](https://infinite8looper.github.io/rook-meridian/previews/sphere-wall-emplacement.webp?capture=3623be923de4e428) |

After the last generator breaks, the shield takes five seconds to drain. Select the airlock and use **Dock** to climb clear of the surface, align and descend into the well. Ten pressure panels fold inward over 3⅓ seconds. You can also fly the opening by hand. Beyond the lock, the green sun lights a field of broken mantle. Ward picks out a city nearly 20 km away. Fifteen platforms cover five power crystals, with eight tracking guns on each platform. Choose two supplies to disable. When their field falls, the Folio takes hold of Rook’s engines. Kade’s acknowledgment begins an 86.5-second sequence. You can see the Folio discharge from your fitted hull, watch the capital ship cross the mouth of the gate, and hear the surviving flight turn for Hearth. Pause during the sequence to save at that moment, or select **Skip scene** to go straight to the homecoming.

| The receiving airlock | A fragment of the inner mantle |
| --- | --- |
| ![The lock seen from the inside of the sphere](https://infinite8looper.github.io/rook-meridian/previews/sphere-inner-airlock.webp?capture=587ade4afb3af6ab) | ![A folded fragment drifting past the wing](https://infinite8looper.github.io/rook-meridian/previews/sphere-mantle.webp?capture=f7496f64bde76964) |

[See the hypergate draw power from Rook’s ship](https://infinite8looper.github.io/rook-meridian/previews/sphere-transfer.webp?capture=799df362a56109b9).

| Approaching the city | Back at the Hearth arrivals bar |
| --- | --- |
| ![A power crystal outside the Choir city](https://infinite8looper.github.io/rook-meridian/previews/sphere-crystal.webp?capture=ca319f8690b2a0f8) | ![Kade, Rook and Ward after the pardon](https://infinite8looper.github.io/rook-meridian/previews/hearth-afterwatch.webp?capture=3887cdbedcfc9ea0) |

Two weeks later, Rook returns to the bar where he first met Kade. Orrel offers him a private number. Your answer stays in the pilot log. The presidential pardon restores your standing with the Hearth navy, police and security officers, and individual companies and border factions react differently. Step outside to collect 20,000 credits and keep flying with your ship and equipment.

| The Solitary Star citation | Petra Ilan meets Rook |
| --- | --- |
| ![The evening bulletin shows President Ivers with the two decorated pilots](https://infinite8looper.github.io/rook-meridian/previews/hearth-commendation.webp?capture=c56285fa19b079b9) | ![Kade introduces the border envoy at the arrivals bar](https://infinite8looper.github.io/rook-meridian/previews/hearth-border-envoy.webp?capture=decf253c45387742) |

### Exploring beyond the story

At **Scholar’s Reach**, visit **Bar → Ruth Denby** after the evacuation or in Free Flight. For **One light less**, compare the night school’s photographs and follow your question to the archive or the mine. Bring the evidence back to Ruth. She handed out six papers and got seven back.

Ask about **The seventh paper**. Compare the accounts of the people in the pub, then choose how to teach the next class. At Amber Crossing Command, book a radio lesson or stamp the route of a mail bag. After launch, **Pilot log → The seventh paper** keeps the interviews and points you to the next stop. You can keep your current contract throughout.

Natural jump holes have local dust, smoke and electrical activity. You can see the cloud narrow as you pass it sideways. Rook records the observed entrance in the notebook, so you can compare it with the far side after crossing.

| Approaching a green jump hole | Crossing from Texas in chase view |
| --- | --- |
| ![A green jump hole seen through the cockpit windshield](https://infinite8looper.github.io/rook-meridian/previews/green-jump-hole.webp?capture=4dc54424e1399a15) | ![The ship flying between the blue walls of a natural jump tunnel](https://infinite8looper.github.io/rook-meridian/previews/natural-jump-tunnel.webp?capture=2c3cb3c346357cd4) |

[Fly the approach to an active constructed gate at 2560 × 1440](https://infinite8looper.github.io/rook-meridian/previews/forge-gate-approach.webp?capture=b524fac79fbe8bb8). The cage opens its four leaves and lights up in stages as you approach the docking fitting.

Listen to the tunnel wind through the system switch and watch the exhaust fade as the ship brakes at the far opening. [Texas–New York crossing with game audio](https://infinite8looper.github.io/rook-meridian/previews/texas-hole-crossing.mp4?capture=e61a2b0c847fb6ee)

From Hollow Lantern, Golden Hollow used to span 24° of sky on arrival. It now spans 132°. Its orbital ring is still 4.3 km from the jump exit. Amber Beacon fills 160° of sky as you enter Uncharted Dawn from Hollow Dawn. Select the ring and engage **Dock** to land.

| Golden Hollow above its orbital ring | Amber Beacon in Uncharted Dawn |
| --- | --- |
| ![The tan surface of Golden Hollow curving across the cockpit windshield](https://infinite8looper.github.io/rook-meridian/previews/golden-hollow-horizon.webp?capture=eb8421b83a538d7c) | ![The blue limb and distant clouds of Amber Beacon from orbit](https://infinite8looper.github.io/rook-meridian/previews/amber-beacon-horizon.webp?capture=bc868231633843d3) |

Seven more frontier worlds have distinct orbital profiles. Look down after entering Rift-11 from Copperfield to see the volcanic slopes of Silver Gate. In Drift-37, Sable Hollow’s cloud bands curve across the canopy. These planets range from 29 to 65 km in radius. Their landing rings still meet the established traffic routes.

| Silver Gate on arrival from Copperfield | Low orbit above Sable Hollow |
| --- | --- |
| ![The volcanic horizon of Silver Gate from the cockpit after the Copperfield jump](https://infinite8looper.github.io/rook-meridian/previews/rift-eleven-arrival.webp?capture=97507c3de6295e8a) | ![Sunlit cloud bands of Sable Hollow beyond the cockpit glazing](https://infinite8looper.github.io/rook-meridian/previews/sable-hollow-bands.webp?capture=eb7ab2a0f96dff87) |

Copperfield and Ember Rest share a 12-relay passenger line. Fly in from Eisenmark to reach Copperfield’s green and ice-covered terrain, or take the southern route from Rift-11 to the ocean at Ember Rest. The inbound lanes cover 52.5 and 75 km respectively. Select a relay and use **Dock** to ride. After release, select the planet and use **Dock** again at its landing ring. An independent pilot can save partway through the ride and Continue at the same speed. At Ember Rest, choose **View apron** to watch traffic above the water from the passenger quay. [Look out from the quay](https://infinite8looper.github.io/rook-meridian/previews/ember-rest-quay.webp?capture=f00cae82d7d4a8a1)

On Copperfield, choose **View apron** and follow the small amber-windowed launch along the warehouses. It crosses the lights on the far quay and turns back through the channel. Closer to the apron, watch the brass wave recorder after the tug passes. Its mast tips as the wake arrives. The scene guide includes the camera survey and the command to record a fresh passage from the game. [Copperfield launch and capture](docs/COPPERFIELD-LAUNCH-SURVEY.md#taking-the-launch-off-the-painting) · [Animating painted environments](docs/BACKGROUND-MOTION.md)

| Copperfield from the Eisenmark line | Ember Rest from the Rift-11 line |
| --- | --- |
| ![Copperfield's horizon and the landing ring from the cockpit after relay release](https://infinite8looper.github.io/rook-meridian/previews/copperfield-orbital-relay.webp?capture=eb8a0fc2e69df1e8) | ![The ocean and Ember Rest's ring from the Rift-11 passenger route](https://infinite8looper.github.io/rook-meridian/previews/ember-rest-orbital-relay.webp?capture=e3bf7bb3d9b0cb3a) |

From Hollow Crown, take the outer jump hole to Uncharted Crown. Slate Beacon and Lantern Beacon share its sky. One is an ice world, the other a rocky highland world. Their landing rings are about 16 km from jump arrival. Select a planet and engage Dock to follow its ring beacon. Rook keeps a model of each world he visits in his notebook.

| Low orbit over Slate Beacon | Lantern Beacon’s sunlit highlands |
| --- | --- |
| ![Cloud moving over a blue ice world outside the cockpit](https://infinite8looper.github.io/rook-meridian/previews/twin-world-ice.webp?capture=3d661d3d627b0a7e) | ![The horizon of Lantern Beacon from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/twin-world-highlands.webp?capture=6037cc425ceb8127) |

Each named planet has its own geography and weather, generated from its class and identity. Coastlines, dune fields, ice fissures, volcanic faults and gas bands persist between visits and match the globe in the notebook. Winds carry a separate cloud layer across the terrain.

### Mines and countermeasures

At Hearth, open **Equipment → Ship hardware → Mine droppers** to buy the Scentline. Buy its mines separately. Refitting a different dropper puts the unused rounds in your locker. Press <kbd>H</kbd> in flight to eject a mine from a tube under the hull. A Scentline will turn toward the nearest ship within 400 m, including a friendly ship. Once the four-second owner interlock expires, that can be you.

Press <kbd>Y</kbd> to eject a countermeasure. A Spangle decoy has three seconds to draw incoming guided fire. Each missile within 1 km gives the decoy one chance to divert it. The equipment dealer’s ammunition tab lets you inspect the cartridge and see how many you still have aboard.

| Scentline dropper | Spangle cartridge |
| --- | --- |
| ![The Scentline on the Hearth equipment counter](https://infinite8looper.github.io/rook-meridian/previews/hearth-scentline-dropper.webp?capture=1a1fecfd8d91b33a) | ![The Spangle decoy and its ammunition counter](https://infinite8looper.github.io/rook-meridian/previews/hearth-spangle-decoy.webp?capture=314dbfce30e5335e) |

### Buying and selling ammunition

At the equipment dealer, open **Ammunition** and choose a cartridge. Use the quantity slider to buy loose rounds, even for a launcher you plan to fit later. Each type has room for fifty. Switch to **Aboard** to sell rounds at the same unit price. Rook records the cartridge’s model in his notebook, including rounds recovered from wrecks.

| Trailmark missiles at Hearth | The Heelhook in Rook’s notebook |
| --- | --- |
| ![A Trailmark missile on the dealer turntable beside the quantity slider](https://infinite8looper.github.io/rook-meridian/previews/hearth-missile-counter.webp?capture=d2df7190d33d0d58) | ![The Heelhook mine with its outer shoes and sensor glass in the notebook](https://infinite8looper.github.io/rook-meridian/previews/hearth-mine-ledger.webp?capture=348e0d82f7bdd4bc) |

### Silt Sound

The Tau fold opens inside a shallow sheet of shale in Hollow Dawn. From its middle, a climb of one kilometre clears the dust. Staying in the traffic plane keeps the ship among distant dark shapes and small tumbling stones. Scanning a nearby piece identifies barren shale. The bass, mallets and clarinet give way to the combat score when the shooting starts.

Castaway sounders fly alone or in pairs. A Guild hunting flight brings two or three ships. The two groups are rivals. Your standing with each determines whether its pilots also come after you. Scan a hull and open Target status to see its guns, turret and remaining magazines. Both sides carry cruise disruptors and can drop a mine in front of a pilot chasing their tail.

| Layered shale in the dust sheet | Scanning a Castaway sounder |
| --- | --- |
| ![A tumbling shale fragment ahead of Rook in Silt Sound](https://infinite8looper.github.io/rook-meridian/previews/silt-sound-crossing.webp?capture=7037b398017014aa) | ![A Castaway sounder under scan beyond the cockpit windshield](https://infinite8looper.github.io/rook-meridian/previews/silt-sound-patrol.webp?capture=332a2258df084b37) |

### The burial flights of Hollow Dawn

In free flight or after the campaign, ask at a Hollow Dawn bar about the Castaway burial flights. Twenty-three cold fighters lie near the passage to Uncharted Dawn. Approach slowly in the Wake Cloud. Radiation damages the ship and reduces the time you can spend inspecting each hull. Nineteen have already been stripped. On a fighter with a sealed cradle, fire into the hull and watch for loose stores. Select one and press **Shift+B**, or use <kbd>B</kbd> to tractor everything in range. The flight recorder remembers what you left behind. A recovered Serration takes its own mines and fits at an equipment counter.

| Fighter 23 at the fold | The stores from fighter 16 |
| --- | --- |
| ![Castaway fighter 23 with the passage visible through the canopy](https://infinite8looper.github.io/rook-meridian/previews/hollow-dawn-burial.webp?capture=d2ed95b4c8d60ea9) | ![The released dropper, mines, and other stores around fighter 16](https://infinite8looper.github.io/rook-meridian/previews/hollow-dawn-open-cradle.webp?capture=cab9b25629dde7c4) |

### Hollow Crown and the Trial Cloud

Sixteen trial pilots lie around the green fold in Hollow Crown. Each left two Brasa guns and twenty cases of artifacts. Fire into the wreck to open its hold. If your ship has room for three cases, the tractor takes three and leaves seventeen at the wreck. You can return for them after selling your freight. The Ochre Walk hides a separate bounty hunter, the *Last Wager*. Its counterpart in Hollow Dawn is the *Sounding Line*.

Watch the scanner on either side of both green folds. Choir interceptors travel in fours. Each flies without a shield and fires three strike emitters. A veteran pilot with a valuable ship and cargo can recover portable Choir guns from these encounters.

| The trial pilot’s hold | A Choir interceptor | The Last Wager |
| --- | --- | --- |
| ![Loose artifacts and two guns seen through the cockpit after opening a trial wreck](https://infinite8looper.github.io/rook-meridian/previews/hollow-crown-trial-hold.webp?capture=592cc386477ebe07) | ![An unshielded interceptor banking past the cockpit in the Trial Cloud](https://infinite8looper.github.io/rook-meridian/previews/choir-interceptor-flight.webp?capture=999216da4f3d65f4) | ![The bounty hunter wreck inside the Ochre Walk](https://infinite8looper.github.io/rook-meridian/previews/last-wager-wreck.webp?capture=61dfbc8b961149d1) |

### The hunter’s spare rack

Deep Pocket lies a kilometre below the Drift-23 mine bank. Fire on its freight clamps to release a Yellowjacket cruise disruptor, a Mooring mine dropper and a Spangle decoy dispenser alongside its guns. Each magazine floats free. Take what fits and return for the rest. Beyond Cedar Hollow in Drift-31, Pressed Flower carries another twenty decoys and a spare dispenser.

| Deep Pocket’s disruptor rack | Pressed Flower’s decoy dispenser |
| --- | --- |
| ![A loose Yellowjacket selected beside the wreck in the mine bank](https://infinite8looper.github.io/rook-meridian/previews/drift-23-deep-pocket.webp?capture=3a4a91b2524d6f52) | ![The open escort wreck with its dispenser selected on the cockpit display](https://infinite8looper.github.io/rook-meridian/previews/drift-31-pressed-flower.webp?capture=84a561c3091668ae) |

### Four wrecks beyond the green folds

In Drift-37, take the northern ice field to find the *Pearl Diver*, or look five hundred metres above the plane in Ferrybank for the ore carrier *Long Winter*. In Hollow Lantern, the research ship *Gannet Survey* still carries twenty cases from its expedition to Sedge Sound. The hunter *Red Ledger* lies farther south in Reedmarsh. Both green fields expose the hull to radiation. Check the nearest bar for a bearing, fire into the wreck to release its stores, and record the fix for a return trip.

| Gannet Survey’s specimen cases | Pearl Diver in the ice |
| --- | --- |
| ![The open freighter hold and specimen cases in green Sedge Sound](https://infinite8looper.github.io/rook-meridian/previews/gannet-survey-hold.webp?capture=dd87999b25610ec0) | ![The lost hunter among blue ice crystals in Glasswake](https://infinite8looper.github.io/rook-meridian/previews/pearl-diver-ice.webp?capture=3c35ebe9e465598e) |

### The lost convoy in Hollow Dusk

Take the northern fold into the green cloud and listen for three hulls northeast of the station. *Mallow Finch* was carrying twenty cases of living cultures. Lark still has a pair of Cloudbursts. Petrel flew above the other ships with empty rails. Rook can identify all three for the station crew. Farther south, the lone hunter *Farrier* carries two Crown Fire guns, a turret and ten experimental warheads.

Fire on a sealed hull to free its stores. A partly full hold can take a few culture cases and return for the rest. The haze limits the scanner to 1.5 km. Its drifting nodules also yield living cultures. The large stones contain none.

| The Finch after releasing its stores | Farrier before opening its cradle |
| --- | --- |
| ![Loose culture cases above the Finch seen through Rook’s windshield](https://infinite8looper.github.io/rook-meridian/previews/mallow-finch-hold.webp?capture=3ea37c612bf753d7) | ![Two intact weapons on Farrier in the green Gloaming Shelf](https://infinite8looper.github.io/rook-meridian/previews/farrier-wreck.webp?capture=9f5e2a6642af45fd) |

### Four blue pods in the Saffron Bank

Take the eastern gate into the amber cloud. The freight train *Aster Chain* lies beyond the copper claim. Fire on its clamps and watch the four blue pods slide clear. Each holds a separate load of engine components. If your hold fills, the remaining cases stay where you left them. The silver hauler *Five Bells* lies farther north. Six of its nine turrets can be recovered. Three lost raiders mark a separate oxygen pocket to the west.

| The train releasing its freight | Five Bells in the silver field |
| --- | --- |
| ![Blue engine-component pods releasing from Aster Chain in the amber cloud](https://infinite8looper.github.io/rook-meridian/previews/aster-chain-pods.webp?capture=5f33e439145f49c2) | ![Five Bells seen from the cockpit in the Saffron Bank](https://infinite8looper.github.io/rook-meridian/previews/five-bells-silver.webp?capture=041915ef67dcdd96) |

### Copper from Slate Gate to Indigo Anchor

At the Slate Gate exchange in Rift-7, copper costs 80 credits per unit. Fly it to Indigo Anchor and the station pays 100. Your cargo hold shows the average you paid and the best bid in systems you have visited. Markets across the original sectors have their own stock and prices. Some stations pay well for supplies they never put on sale.

![Copper, cobalt and locally available salvage robotics at Indigo Anchor](https://infinite8looper.github.io/rook-meridian/previews/east-furnace-copper-counter.webp?capture=8fd1a1dba0668ce4)

### Landing on the Saffron Bank

Slate Gate has eight numbered receiving bays around its customs concourse. Request docking to get the nearest available bay. Its two pressure doors slide into side pockets while the other bays can receive their own ships. Indigo Anchor has copper settling tanks beneath the mill floor. At Amber Gate an assay dish tracks above the radiators. Look along the freight arms to see loaded ore carts running on twin rails.

![A courier approaching one of eight receiving bays at Slate Gate](https://infinite8looper.github.io/rook-meridian/previews/slate-gate-receiving.webp?capture=7bd21a9628d37545)

| Indigo Anchor copper mill | Amber Gate assay works |
| --- | --- |
| ![Copper settling vessels and ore rails at Indigo Anchor](https://infinite8looper.github.io/rook-meridian/previews/indigo-ore-gantry.webp?capture=f05768333bc973cc) | ![The assay dish and radiators at Amber Gate](https://infinite8looper.github.io/rook-meridian/previews/silversmith-assay-quay.webp?capture=677f6f401d941839) |

### Following freight through the Copperfield gate

Amber Gate ships silver. Indigo Anchor ships copper and cobalt. Follow either company’s freight line to watch a train couple to an exterior arm or an armored carrier dock inside a pressure vault. Scan the carrier to identify six Tuned Lucent turrets and three Lucent turrets. Its Shrike escorts carry four guns apiece. Each cargo panel lights in sequence as the freight changes hands. On departure the pilot backs clear of the bay, returns to the Copperfield gate and lines up with the open bore.

| Armored carrier entering Amber Gate | Loaded train crossing the Copperfield gate |
| --- | --- |
| ![The carrier’s running lights and the open pressure vault, seen from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/assay-bond-vault.webp?capture=4509a5ee4bf0742d) | ![A copper train crossing the energized gate with its cargo visible on Rook’s scanner](https://infinite8looper.github.io/rook-meridian/previews/furnace-train-gate.webp?capture=9480aca96ea845da) |

### Prospecting in Rift-11

Rift-11’s orange giant illuminates ten derelicts around the inner diamond belt. Six are stripped. The others still carry individually mounted weapons and sealed cargo. The hunter *Glass Dividend* went down a hundred metres below the flight plane. The company pilot aboard *One Carat* flew a hundred metres above it. Ask around at the stations for bearings. Scan the wrecks to keep the pilots’ stories and hull models in Rook’s notebook.

| Glass Dividend on the inner rim | Rook’s notes on One Carat |
| --- | --- |
| ![The hunter silhouetted against the red giant and diamond belt](https://infinite8looper.github.io/rook-meridian/previews/rift-11-diamond-rim.webp?capture=45a723ef3a7c7109) | ![Rook’s notebook showing the surveyed company ship](https://infinite8looper.github.io/rook-meridian/previews/rift-11-assay-record.webp?capture=478403de07eafcf3) |

Four fields of planetary fragments surround the shipping corridors. Further in, loose clinkers drift among the lava rocks. Scan a moving nodule, break a diamond-bearing one with a gun and tractor the crystal. A crystal left in space stays at its release position across saves. Watch your hull on the inner rim. The sheltered side of the mining station gives the crew a place to recover.

The *Wire Saint* works a separate lava face with two rotary cutters. Hail the crew twice to hear where Luz sent the assay shipment. The pilot’s dosimeter reports actual hull loss per minute, including shield protection. The caution lens acknowledges the light. Exposure can rise again while the ship is still in the same field.

![The Wire Saint working its lava face in Rift-11, seen through the flight instruments](https://infinite8looper.github.io/rook-meridian/previews/rift-11-wire-saint.webp?capture=375b51b574340665)

Three armed watch posts cover the approach to the outlaw base. Each has one tracking turret and a different crew transmission. Hail from friendly space, or scan one within 700 m to read its range. A pilot who destroys an emplacement can return later to see which of the three still hold the passage.

| Brindle Eye on approach | The same post under fire |
| --- | --- |
| ![Brindle Eye’s inhabited fragment from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/rift-11-brindle-eye.webp?capture=7c17530df148c072) | ![The gun tracks Rook above the closed watch-room shutters](https://infinite8looper.github.io/rook-meridian/previews/rift-11-watch-under-fire.webp?capture=76033ca87a7e1faf) |

Thirteen patrol routes cross Rift-11. The Cinder loop hunters double back along their first approach. On the Kiln perimeter, company fighters turn at the far end of the belt. Scan the leader to read its route and fittings, then use Formation to follow the flight.

| Cinder loop warrant patrol | Kiln perimeter flight |
| --- | --- |
| ![A seven-mount warrant fighter scanned from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/rift-11-warrant-flight.webp?capture=6c67c82f36fe0d42) | ![Rook alongside the five-gun company leader in the fragment belt](https://infinite8looper.github.io/rook-meridian/previews/rift-11-company-flight.webp?capture=3b1d2e78d18e1676) |

Five armed packet runs connect the outlaw base to five different folds. Scan a courier on its way in and again after launch to see what it picked up at the base.

![Black Salt courier carrying construction machinery through Rift-11](https://infinite8looper.github.io/rook-meridian/previews/rift-11-black-salt-run.webp?capture=21da36715c7eef4e)

Forgeworks freight runs three legs between the Copperfield gate and the company's diamond station. Ordinary trains use the medium moor, six-pod long trains wait for the same jaws, and the nine-gun bond carrier backs into a receiving bay. Each arrives with supplies and leaves with diamonds from the station's own stock.

![Long Forgeworks freight train taking on diamonds at the Rift-11 quay](https://infinite8looper.github.io/rook-meridian/previews/rift-11-diamond-quay.webp?capture=28b722a4b560e032)

Away from the surveyed routes, fourteen local volumes keep their own company. Scouts cross the belts, watches hold the folds, warrant flights sweep the approaches and single pickers work the wreck field on the furnace rim.

![Scanning a lone picker working the Rift-11 wreck field](https://infinite8looper.github.io/rook-meridian/previews/rift-11-rim-picker.webp?capture=7a8f54631fb1b4a3)

### Riding with the Saffron patrols

Twelve patrol routes cross the Bank. The assay and furnace companies guard the approaches to their works, and the guild tends the silver claim. Two warrant flights hunt outlaws. On the Long Return, Red Hessian flight leaders carry six guns and twenty mines. A friendly pilot can join either wing, save in formation and follow the same ship through its next turn. A ship scan gives the current patrol leg, installed weapons and magazines.

| Assay perimeter | Long Return |
| --- | --- |
| ![Patrol across the assay approaches, seen from Rook’s forward cockpit](https://infinite8looper.github.io/rook-meridian/previews/saffron-assay-patrol.webp?capture=e0e74427c1fef4a6) | ![The six-gun flight leader on the Long Return](https://infinite8looper.github.io/rook-meridian/previews/saffron-long-return.webp?capture=3806ebf83b5c05cf) |

### Following the outlaw post

The Ash Post flies the western fold and the Rill Post flies the eastern fold. Both call at Slate Gate. With friendly standing, select a courier and join formation to follow it through the dogleg in the cloud. Scan the ship to see its six guns, disruptor rounds, mines, decoys, current cargo and declared destination. Its next outbound shipment is already aboard when the ship emerges from the station.

![An Ash Post courier crossing the Saffron Bank from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/saffron-outlaw-packet.webp?capture=da7ea1fcfb4ea670)

### Taking silver aboard at the face

Ask Sal Paredes about his sister’s ship, the Five Bells. Sal flies a guild weigh train, Nell Armitage pilots the assay run, and Dara Ahn rides escort for the furnace company. Scan a ship to identify its pilot and hail again for a bearing. Two independent reports mark a search position on the chart. After you identify the wreck, you can carry the news back to each person who knew her. Rook keeps their replies alongside the wreck model in the notebook.

![Rook’s notebook showing the Five Bells wreck model and the crew’s correspondence after the search](https://infinite8looper.github.io/rook-meridian/previews/five-bells-correspondence.webp?capture=30fda4eed09b9552)

Guild weigh trains carry supplies from Slate Gate to Union Silver One and Union Copper Three. Join a train in formation, then hold clear as it couples to the excavator. Refresh the cargo scan to see supplies leave the hold and ore come aboard. On the return leg the train uses an external arm at Slate Gate while smaller ships continue through the pressure doors.

![A guild train loading silver through the jaws of an operating excavator, seen from the pilot’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/saffron-ore-transfer.webp?capture=523a4226a70d7a91)

Fly a Sounder or another ship fitted with a freight coupler to Union Silver One and request docking. The pilot lines up with one of two external moorings. Eight jaws close on the bow fitting while the cutters keep working. Use the transfer camera to watch from the outer rail. Silver costs 14 credits a unit aboard the excavator and sells for 140 at Slate Gate. Union Copper Two and Three sell copper, and Union Silver Four also sells silver.

![A Sounder latched to Union Silver One from the excavator’s transfer camera](https://infinite8looper.github.io/rook-meridian/previews/union-silver-transfer.webp?capture=683e8d8aeba70b6f)

### Working the Saffron claims

Fly south from the guild station and hail Union Silver One. Vera Keene can tell you where she last saw the missing silver hauler. Tomas Renn works the assay claim, and Luz Arroyo runs the East Furnace shift. Scan their ships to identify the working mineral and individual gun ranges. A second hail asks for news and records the lead in Rook’s log.

| The silver cutters working a face | East Furnace lifts and maintenance platform |
| --- | --- |
| ![Two articulated cutters meeting the silver asteroid beneath the excavator](https://infinite8looper.github.io/rook-meridian/previews/saffron-cutters.webp?capture=69b8557c6827281a) | ![Seven lifts and their gun crews around the East Furnace pressure deck](https://infinite8looper.github.io/rook-meridian/previews/east-furnace-platform.webp?capture=aa650d251a83b5fc) |

### Landing at Glass Hollow

Two watches guard the green folds. Each has two turrets. The four guns at Glass Hollow Station cover its excavated mining berth. Scan a watch to read its effective range. A friendly pilot can follow the approach lights between two working ore lifts, dock under the pressure gallery and trade inside the rock.

| The receiving gallery | The northern fold watch |
| --- | --- |
| ![The pressure gallery, ore lifts and crew quarters as seen from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/glass-hollow-approach.webp?capture=27bfc653adbf0fd9) | ![Both turrets of the northern fold watch and their scanner readout](https://infinite8looper.github.io/rook-meridian/previews/glass-hollow-watch.webp?capture=525e1e8f82e90ac1) |

Shelf packets run between Glass Hollow and both folds. Join one in formation, scan its hold, and watch it exchange inbound freight for Nightbloom or live cultures. Castaway patrols and Gas Guild fighters sometimes meet along the southern run. Listen for the same three-note call in the shelf score and in the quartet at the station bar.

![A Shelf packet and its cargo manifest from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/glass-hollow-packet.webp?capture=cc8b88cf9a975bca)

### The loss of Haven Seven

The campaign opens as Packet Nine leaves Haven Seven under escort. The three habitation domes, departure watch, inbound contacts and escaping rescue boat share one stretch of space. The six radio calls use prerecorded performances.

[Watch the full opening with game audio](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-last-departure.mp4?capture=038a39af2211a726)

The market, growers’ benches and residential blocks sit beneath separate pressure domes. After the strike, pieces of their frames and glazing stay visible through the escaping atmosphere.

| The three districts | Loss of pressure |
| --- | --- |
| ![The station and its inhabited domes before clearance](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-districts.webp?capture=c9863d9efc365672) | ![Haven Seven’s pressure domes rupturing around the hub](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-pressure-loss.webp?capture=cd2b78be7436df02) |

| Departure clearance | Contacts below the lane | The relief boat |
| --- | --- | --- |
| ![Packet Nine clearing the cargo arm at Haven Seven](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-departure.webp?capture=44761df2eb861515) | ![Three unidentified ships reveal themselves outside Haven Seven](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-watch.webp?capture=b7a5535e72e2d511) | ![The rescue boat pulling away from Haven Seven](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-lifeboat.webp?capture=05a89fe06db15a69) |

The relief boat reaches Hearth’s eastern apron. Doctor Ilyan asks who can sign for Silas Lonner. The arrival, the window booth, the service stairs, the ward window and the motor pool use live 3D. The other bar conversations use illustrated scenes. All of them have recorded dialogue. You can skip either opening scene or resume in the middle of a conversation.

[Watch the complete medical arrival with game audio](https://infinite8looper.github.io/rook-meridian/previews/hearth-east-apron.mp4?capture=ed3ce83de5f97518)

| Arriving at Hearth | At the trolley |
| --- | --- |
| ![The approach to Hearth](https://infinite8looper.github.io/rook-meridian/previews/hearth-rescue-apron.webp?capture=be5e550f8141dd73) | ![Rook, Kez Marr and a porter beside Silas Lonner on the trolley](https://infinite8looper.github.io/rook-meridian/previews/hearth-ambulance-team.webp?capture=439852b6ccb53c9b) |

| Signing the ward register | Doctor Ilyan at the desk |
| --- | --- |
| ![Rook and Doctor Ilyan at the admissions reader](https://infinite8looper.github.io/rook-meridian/previews/hearth-ward-admission.webp?capture=b3388962818c4cf7) | ![Doctor Ilyan tells Rook how to ask after Silas Lonner](https://infinite8looper.github.io/rook-meridian/previews/hearth-ward-departure.webp?capture=865c76424d406bd3) |

Inside the arrivals bar, Olin Pruett points out Kade at the last booth and slides Rook’s change back across the counter. Advance the conversation to join her. The window overlooks the same ward doors the rescue team used.

| Entering from the apron | Olin Pruett’s counter |
| --- | --- |
| ![The Hearth bar from its street door](https://infinite8looper.github.io/rook-meridian/previews/hearth-bar-entrance.webp?capture=9cdc9cecd8549283) | ![Olin Pruett leaning on the bar beside Rook](https://infinite8looper.github.io/rook-meridian/previews/hearth-working-counter.webp?capture=1f3e934a4621d412) |

| Crossing to Kade | The window table |
| --- | --- |
| ![The interior of the arrivals bar](https://infinite8looper.github.io/rook-meridian/previews/hearth-through-the-bar.webp?capture=bbd51192d8e900e5) | ![Meeting Kade at the last booth](https://infinite8looper.github.io/rook-meridian/previews/hearth-window-table.webp?capture=f423505a3f969ae5) |

From the booth, select **Look out at admissions** to see the ward from Rook’s seat. [Look through the bar window](https://infinite8looper.github.io/rook-meridian/previews/hearth-bar-ward-window.webp?capture=13e966c67543d436) · [Watch the 46-second bar visit with game audio](https://infinite8looper.github.io/rook-meridian/previews/hearth-first-bar-visit.mp4?capture=129693ebeed3007d)

At Equipment, Kade offers Rook a motor-pool Waylark. Walk around the parked ship, inspect its fitted gun or look at the ignition tag on the workbench before taking the assignment. [The motor-pool berth](https://infinite8looper.github.io/rook-meridian/previews/hearth-loaner-airframe.webp?capture=7ccc5a4a9560f582) · [The fitted gun](https://infinite8looper.github.io/rook-meridian/previews/hearth-loaner-gun.webp?capture=db5a616d9c44ec70) · [The loaner tag](https://infinite8looper.github.io/rook-meridian/previews/hearth-loaner-tag.webp?capture=4c29433aa7bf748d)

In free flight or after the Hearth reunion, fly about 17.5 km east-northeast from Glass Gate Station in Veil-17. Thirteen pieces of the station are still there, from the customs watch and passenger quarters to the water plant and the freight lift. Approach a piece and use <kbd>O</kbd> to read its section plates. Rook’s notebook keeps the fix, his recollection and a model you can turn to inspect the exposed decks.

| The receiving hall | Lift crew quarters |
| --- | --- |
| ![The broken decks of the Haven Seven receiving hall seen from the pilot’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-receiving-hall.webp?capture=3af24c2b385055e3) | ![The crew quarters exposed through the missing walls of Haven Seven](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-lift-quarters.webp?capture=4ae79c1f8b66b85b) |

### Inside the Alborada

The Castaways’ colony ship lies in a field of stripped heat exchangers and buckled hull plates in Hollow Dawn. Approach the *Alborada* from astern. The open drive bell leads to three rows of sleeping berths. Scan from inside to copy the register into Rook’s notebook. A breach on the starboard side gives a shorter way out. Back at port, the bartender has a story about the names on those plates.

| The Alborada in the debris field | The register aboard the sleeper |
| --- | --- |
| ![The colony ship's breached hull and open drive bell seen from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/alborada-drive-bell.webp?capture=6bdfb297bc65aa1f) | ![A cockpit scan beside three decks of sleeper berths](https://infinite8looper.github.io/rook-meridian/previews/alborada-berth-deck.webp?capture=763cfb27efc935db) |

### Five worlds under a green sun

Mauve Loom’s purple cloud bands come into view above the Hollow Lantern passage. Farther out, Pumice Cairn has overlapping impact basins, Low Orchard has oceans beneath moving cloud cover, and Kilnwake glows along its volcanic fissures. Go To will take a ship into survey range of each world. Rook can land at Copper Hollow if the Castaways grant clearance. The local chart marks four jump holes around the primary.

| The outer planets from open space | Pumice Cairn’s impact basins |
| --- | --- |
| ![Mauve Loom beside a blue planetary limb beyond the cockpit](https://infinite8looper.github.io/rook-meridian/previews/mauve-loom-orbit.webp?capture=8c8c7ed6c6e34c13) | ![The airless moon with individual impact rings and dark volcanic plains](https://infinite8looper.github.io/rook-meridian/previews/pumice-cairn-basins.webp?capture=c03b6210161d0fef) |

[See the cloud belts from the Hollow Lantern route](https://infinite8looper.github.io/rook-meridian/previews/dawn-cloud-belts.webp?capture=7900d3db9e1135ba).

### Shield generators

The **Lookout II** at Hearth has separate light-fighter, heavy-fighter and freighter casings. A Broadback takes the freighter model. On the equipment counter, switch between dealer stock, workshop fittings and your locker to inspect or install a generator. Every original shipyard hull comes with its own field generator. The Colossus carries a class-eight graviton unit available only with that hull.

When a retail field falls to 15% capacity, the emitter cuts out. Incoming fire can hit the hull while the coils recharge. Protection returns after at least twelve seconds, once the coils hold more than 15% and the reactor has supplied the charge. A shield battery can bring the field back immediately.

| Hearth freight generator | Vigil heavy generator |
| --- | --- |
| ![Four-coil freighter shield on the Hearth equipment turntable](https://infinite8looper.github.io/rook-meridian/previews/hearth-freight-shield.webp?capture=852972e4469ebb81) | ![Night Ferry heavy-fighter shield on the Juniper Beacon equipment counter](https://infinite8looper.github.io/rook-meridian/previews/vigil-field-generator.webp?capture=8fa68f6fce67ed89) |

### Afterburners

Every new Waylark carries a **Slipway**. Hold <kbd>Tab</kbd> to burn for up to 15.4 seconds. Release it to recharge. The **Long Relay** at Brass Spire Station gives the same thrust for 40 seconds. The Night Ferry quartermaster offers pilots of rank 16 a **Vigil issue** booster for 100 credits. Inspect the return lines on the equipment dealer’s turntable, or look under the keel in turret view to see the fitted booster fire.

| Long Relay at Brass Spire Station | Slipway firing beneath the Waylark |
| --- | --- |
| ![Long Relay afterburner and its four cooling lines at the equipment dealer](https://infinite8looper.github.io/rook-meridian/previews/relay-thruster-counter.webp?capture=983b5d262a0b2c10) | ![The Waylark boosting in turret view with its auxiliary nozzle lit](https://infinite8looper.github.io/rook-meridian/previews/slipway-boost.webp?capture=5273b6cbe2695190) |

### Earlier gameplay captures

![The Waylark in the Meridian system](https://infinite8looper.github.io/rook-meridian/previews/meridian-flight.webp?capture=715e37fa61194771)

![The Waylark flying under boost](https://infinite8looper.github.io/rook-meridian/previews/flight-reserves.webp?capture=2b016d1f957447b8)

![Waystation Nine concourse](https://infinite8looper.github.io/rook-meridian/previews/waystation-concourse.webp?capture=9d3af6c7c907338e)

![The fitted Waylark in external view](https://infinite8looper.github.io/rook-meridian/previews/external-equipment.webp?capture=4f3270e5285a277e)

![The Glasswing at the Quiet Landing ship dealer](https://infinite8looper.github.io/rook-meridian/previews/glasswing-dealer.webp?capture=b26a21df09f018eb)

![Jump tunnel covering the system transition](https://infinite8looper.github.io/rook-meridian/previews/jump-tunnel.webp?capture=dc64ff857d4410bb)

## Development and GitHub Pages

No package installation or runtime backend is required. Node.js 22+ is used for checks and packaging:

```sh
npm test
npm run build
```

The build creates `dist/` with relative URLs, suitable for a GitHub Pages project URL. `.github/workflows/pages.yml` tests pull requests and builds/deploys `main`. The repository's Pages source is configured as **GitHub Actions**. Do not upload only `index.html`; it needs `src/` and `assets/`.

Source files are separated by system in `src/`; image/font/audio assets are in `assets/`. Rendering and simulation regression checks are in `tests/`.

## Status and references

This is an actively developed prototype. Full campaign playthroughs, detailed gameplay-video comparison, full-speed animation comparison, and cross-browser/controller validation remain to be completed. The game is not an exact reproduction of Freelancer's physics or campaign pacing. See [research and verification notes](docs/RESEARCH.md).

The source repository includes an MIT license. Embedded font notices are retained in `assets/FONT-LICENSES.txt`. Freelancer is the reference game, developed by Digital Anvil and published by Microsoft; Rook Meridian is an independent project.

A new Hollow Choir pilot knows the Concord Police. Within 2.5 km, the scanner can identify another ship’s faction. Open the **Pilot log** to see who will defend you, who will fire, and how much goodwill you have left before a port denies clearance. All 55 original faction standings and their one-hop consequences drive the campaign. In a station **Bar**, open **View local offers** for introductions. The price depends on your standing. Buying an introduction raises it to +60 and also changes how the faction’s allies and rivals see you.

| Pilot log after a flight through Meridian traffic | A broker’s offers at Hearth |
| --- | --- |
| ![Pilot log showing factions encountered by the ship’s scanner and their standing meters](https://infinite8looper.github.io/rook-meridian/previews/meridian-faction-log.webp?capture=12319e9742800139) | ![Credits quoted for local faction introductions in the Hearth bar](https://infinite8looper.github.io/rook-meridian/previews/hearth-broker-introductions.webp?capture=ce54051c3fee2787) |

The Hollow Choir awards ranks for story assignments and independent earnings. In the last four assignments, story rank holds at 17 until the homecoming. After the campaign, rank follows net worth up to the original rank 38 at 2,409,599 credits. Two expansion ranks extend that progression. Spending credits or losing cargo leaves the highest earned rank intact. Dealers show rank and faction-standing requirements for new equipment, and dispatch checks rank and employer standing before accepting a job. Existing equipment remains available for refitting. The 31 original hulls use their individual pilot ranks. All 80 original ship-and-yard combinations are available, including the Needlefish at Liverpool Border Station. Hardware prices, commodity markets and equipment valuation are still being audited.

Hearth sells the Dead Letter EMP launcher. Its one-second firing cycle lets you strip a shield and follow up with the gun bank. The Quiet Bell and Blackout carry progressively heavier electromagnetic payloads. Galehound and Dayhound fill the gaps between the lightest and heaviest homing rounds. The dealer lists the shield and hull effects separately. A yard can sell ammunition for a launcher it does not carry.

Look for the **Writ Mk II Turret** at Hearth or the **Scribe Turret** at Lantern Reach Station. The Writ has cast armor over its bearings. The Scribe uses exposed braces on either side of the breech. Both train at 90 degrees per second. Buy one to the locker, fit it to a turret hardpoint on a compatible ship, and use <kbd>U</kbd> to aim aft. The barrel direction determines where the shot goes.

| Writ Mk II at Hearth | Scribe at Lantern Reach Station |
| --- | --- |
| ![Writ Mk II turret and cast trunnion covers on the dealer turntable](https://infinite8looper.github.io/rook-meridian/previews/writ-turret-counter.webp?capture=d935d32f3823b9c8) | ![Scribe turret with exposed trunnion braces](https://infinite8looper.github.io/rook-meridian/previews/scribe-turret-counter.webp?capture=6627a6f482070a18) |

| Dead Letter on the Hearth counter | An EMP round hitting a shield |
| --- | --- |
| ![Dead Letter launcher in the Hearth equipment dealer](https://infinite8looper.github.io/rook-meridian/previews/hearth-emp-counter.webp?capture=480166d23ec27326) | ![EMP discharge after a live missile strike](https://infinite8looper.github.io/rook-meridian/previews/emp-shield-impact.webp?capture=798f5ea72de5a43c) |


Combat salvage can include the defeated ship’s weapon. Tractor it into the equipment locker, fit it at a dealer, or jettison spare copies from the cargo manifest. Mounted copies cannot be jettisoned. Drop rates are still provisional.

The sector chart now grows through exploration, accepted assignments and purchased surveys. Unvisited transit destinations remain unsurveyed until you visit or buy their information from a station bar’s survey broker.

Wrecks, artifact signals and hidden jump holes must now be approached within sensor range before their locations are recorded. Nebula interference reduces discovery range. Recovered ordinary wrecks remain as empty landmarks.

Mines now arm after launch and can harm any nearby ship, including yours. Seekers pursue the nearest ship, and deployed mines can be targeted and destroyed with weapons.

## Player map waypoints

In **Navigation → Local system**, choose **Set waypoint**, then click an empty location. Markers use your current flight altitude and persist in your pilot save, with up to eight per system. Select a marker to **Go To**, **Plot best path** through useful trade lanes, or **Remove waypoint**. Removing the active destination cancels its course. Markers remain visible beyond sensor range; active courses themselves are session-only. **Your ship** centers the local chart on your current location, including deep-space exploration beyond the populated area. Flight no longer forces a return at 16 km. Best paths show numbered purple guides on the map; the flight HUD points to the next lane entry, exit, or destination and shows its distance.

![A player waypoint and course on the local chart](https://infinite8looper.github.io/rook-meridian/previews/waystation-course.webp?capture=68f6946dd980d6ea)

**Salvage controls:** B tractors nearby loot; Shift+B or **Tractor target** in the target panel recovers only the selected cargo or wreck. Selected recovery never switches to another canister or engages autopilot when out of range.

Perishable commodities now lose one unit at a time during flight, including lane travel and loose cargo: Luxury Food and Alien Organisms every 100 seconds, MOX every 250 seconds. These intervals are provisional balance values. Docking or pausing stops spoilage; freshness persists in saves and through jettison/recovery. The cargo manifest and commodity dealer show freshness and time to the next loss.

## Named pilot checkpoints

Press <kbd>Esc</kbd> in flight or choose **Flight menu** at a port. You can save in a lane or during a fight.

- **Quick save** creates a separate checkpoint with your location and local date and time.
- **Save / load game** lets you type a name and press Enter or select **Save checkpoint**. Leave the name blank for the same automatic label. Reusing a name keeps both copies.
- **Restart game** shows the pilot you’re about to replace. **Save and restart** backs up that pilot under **Before restart** and begins the same campaign or free flight again. If the backup fails, the game cancels the restart.
- **Saved pilots** on the title screen lets you load checkpoints and restart existing pilots. Loading keeps a recovery copy of the pilot it replaces.

Checkpoints use this browser’s storage for this site. The game keeps them until you delete them or clear that storage. Use **Export pilot** for a backup you can move between browsers.

![The pilot checkpoint console](https://infinite8looper.github.io/rook-meridian/previews/pilot-checkpoints.webp?capture=7dc2873eeba3e4d7)

Civilian merchants now approach and dock at stations/planets, leave flight sensors while berthed, refresh their cargo manifest, and launch back into local traffic. Patrols retain exterior holding patterns. Formation following disengages before a civilian leader docks; request your own docking clearance. NPC routes remain local to a system.

Ports now queue civilian arrivals and departures through one active corridor. Docked ships wait inside until departure clearance; player docking holds automatically when the corridor is occupied and continues when it clears. The HUD shows **Awaiting clearance** during the wait.
