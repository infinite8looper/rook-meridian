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

## Flight controls

| Action | Controls |
| --- | --- |
| Steer | Left-drag anywhere on the flight display. Space toggles continuous mouse steering, including over the instrument panel. Hold pitch to keep looping through either pole. Go To can also cross straight over a pole. |
| Aim / fire | Aim with the mouse. Tap the right button for one volley or hold it for sustained fire while left-dragging. J also fires. |
| Throttle | W / S or mouse wheel |
| Strafe / lift | A / D, I / K |
| Afterburner / cruise | Tab / C or Shift+W |
| Engine kill / reverse | Z / X |
| Select / closest hostile | Left click or T / R |
| Go To / Dock / Formation | F2 / F3 / F4 |
| Cancel maneuver or leave a lane | Esc or Free flight |
| Interact / salvage / missile | E / B / Q |
| Nanobots / shield battery | G / F |
| Drop mine / launch countermeasure | H / Y |
| Map / contacts / pause | M / L / F1 |
| Cockpit ↔ chase / rear view | F5 / hold V |
| Minimize / expand target and weapon panels | Backspace closes open panels or reopens both. Tap each panel’s − / ＋ switch or use Controls → Ship to adjust it separately. |
| Turret view (equipped hulls) | U; mouse rotates aim |
| Toggle gun / turret mount | 1–9 / Shift+1–9, or HUD Weapons list |
| Fire one hardpoint | Hold Numpad 1–9 or 0. On a laptop, hold the backquote key and the matching number. |

In chase view, amber marks the active maneuver on the flight-mode strip. In the cockpit, the same six commands operate labeled switches on the rail below the central instrument. A green lamp marks an engaged switch. Select a contact to enable the applicable modes, then click an icon or use its shortcut. Pressing the active **Go To**, **Dock** or **Formation** control again cancels that maneuver when cancellation is available. The amber brackets show the navigation target or formation slot. **Mouse flight** adds a steering line from the nose to the cursor.

The in-game flight manual includes gamepad controls and weapon-mount bindings. The purple THRUST gauge shows afterburner reserve; flight status reports low reserve, cruise charging and cruise disruption countdowns alongside your active maneuver.

The cockpit traces planetary horizons, ships, gates and weapon fire as labeled wireframes where the canopy frame blocks the view. At launch the port-side emitter draws the major grid, fills in the fine lines, then scans in windshield tags and finally the three-dimensional outlines. Two sets of curved field lines wrap around the seat, passing in front of all three instrument screens. Six fine traces run between neighboring major lines. A traveling scan leaves a short phosphor trail. The contact image refreshes in discrete steps, with visible gaps between pixels. A hit can knock a strip of the picture out of alignment. A worn projector scans more slowly and drops rows until station service restores it. Severe hull damage can take it offline. Use **Ship → Projector check** or press backslash to check its condition. Station service repairs it. [Watch the projector start up at Foundry](https://infinite8looper.github.io/rook-meridian/previews/projector-ignition.mp4?capture=f12cdd545d4abbf0)

![The cockpit projector tracing a planetary horizon across the roof and instrument surround](https://infinite8looper.github.io/rook-meridian/previews/cockpit-sphere-projector.webp?capture=749a57f47ed2f6bc)

Hold **V** to look through the rear window from your seat, or open **Ship → Look back**. Tap **↶ FWD** on the lower sill to face forward again. The sill identifies an aft contact and its range. The warning lamps pulse when a hostile approaches from behind or the ship takes a hit.

| Courier | Fighter |
| --- | --- |
| ![Courier rear glass with brass fasteners and restraint straps](https://infinite8looper.github.io/rook-meridian/previews/aft-courier.webp?capture=1d72375d3ae0a20f) | ![Fighter rear glass under an armored arch with warning lamps](https://infinite8looper.github.io/rook-meridian/previews/aft-fighter.webp?capture=cccc902166230126) |
| **Scout** | **Hauler** |
| ![Scout panoramic rear window ringed by instrument lights](https://infinite8looper.github.io/rook-meridian/previews/aft-scout.webp?capture=57b150d84062ec64) | ![Hauler rear window between hydraulic lines and work lights](https://infinite8looper.github.io/rook-meridian/previews/aft-hauler.webp?capture=35f06a65317fe4a6) |

In the cockpit, drag the throttle grip to set thrust. Tap the green navigation lamp to approach the selected contact or return to manual flight. The amber lamp engages or cancels cruise. The red lamp opens ship status and acknowledges a caution. An active fault keeps the lens lit.

At Golden Hollow in Hollow Crown, select the planet and press F3. Its two orbital berths can receive two ships at once. Watch the guide lights and hinged arms on your assigned approach. [Observe the civilian landing](https://infinite8looper.github.io/rook-meridian/previews/golden-hollow-landing-berths.webp?capture=788b0433e0ad2c95) · [See the clearance from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/golden-hollow-docking-clearance.webp?capture=00b594369db222e7)

Field rocks have individual fracture planes, proportions and mineral bands. A greenstone you revisit in the Verdant belt keeps the same exposed face. Shots and hull collisions meet that surface in both renderers. [Fly the Verdant basalt approach](https://infinite8looper.github.io/rook-meridian/previews/verdant-basalt-approach.webp?capture=3360bdf1cf48f785)

## Flying on a phone

Open **Controls → Helm** on the center cockpit display. Landscape gives you a wider view through the windshield. Tap **Tilt off** to enable motion steering, grant motion access if prompted, and hold the phone at your preferred flying angle. Tap **Center tilt** to reset that angle. **Tilt on** switches back to drag steering.

Tap a point on the windshield to shoot there. Drag to steer and tap with a second finger to shoot while turning. In chase view, tap the space around your ship. You can also fire at a selected hostile from **Combat**. Hold **Fire bank** for sustained fire or open **Mounts** to fire one gun, even while it is on standby.

When the center glass shows instruments, tap the radar for **Contacts**, the hull diagram for **Ship**, or the middle readout for that hull’s specialty. On the Waylark it opens **Helm**. On an armed fighter it opens **Mounts**. A survey ship opens its field receiver during a survey assignment.

![Waylark center glass with interactive hull diagram, drive controls and radar contacts](https://infinite8looper.github.io/rook-meridian/previews/waylark-center-glass.webp?capture=8d30aa9724e37271)

When you turn the phone upright, the throttle and four physical controls move above the center screen. Tap **NAV** for navigation, **CRS** for cruise, **CHK** for ship status or **SIG** to flash your wing lights. [Answering Lantern’s lookout in portrait](https://infinite8looper.github.io/rook-meridian/previews/lantern-signal-portrait.webp?capture=37b2380be0f44396)

The other console pages stay within reach in both views. **Helm** has throttle, boost, reverse and maneuvering thrusters. **Nav** has targeting, scanning, hailing, tractor beams, formation and docking. **Ship** opens the map, contacts, cargo and log, and switches camera views. **Close** returns the center display to its instruments.

![A hostile interceptor in the Waylark’s windshield above its touch-operated weapons console](https://infinite8looper.github.io/rook-meridian/previews/mobile-combat-console.webp?capture=f63eee6674804c48)

Chrome phone emulation covered survey work, a four-ship bounty and a cold-cargo recovery, including pursuit, gunfire, shield recovery, surrender, tractor pickup and payment. The medical courier also paid out in portrait. Its sailing clock moves onto the center glass next to **Controls**, where a tap opens the waybill. Physical iPhone and Android flight checks are still open. [Mobile checklist](docs/FEATURE-PARITY.md#mobile-flight-and-interactive-cockpit-controls)

<img src="https://infinite8looper.github.io/rook-meridian/previews/mobile-courier-clock.webp?capture=e9764a8fc59e5f4c" width="270" alt="Portrait Waylark cockpit with Orla Pike on the radio and a tappable 1:12 sailing clock beside Controls">

![Landscape phone viewport with tilt enabled on the Waylark’s ship display and an interceptor in the sight](https://infinite8looper.github.io/rook-meridian/previews/mobile-flight-helm.webp?capture=bcfcb64a0a130b26)

## Surviving a firefight

Open **Weapons** to see which turrets can bear on the reticle. **HULL MASK** means part of your ship blocks the shot. **OUT OF ARC** means the mount cannot turn that far. Roll the ship or change your aim to clear the barrel. Each row lists the numpad key for firing that weapon on its own, including a gun you’ve put on standby. Zero fires hardpoint ten.

![The Broadback’s turret bank in flight](https://infinite8looper.github.io/rook-meridian/previews/broadback-turret-bank.webp?capture=91824ac59292cab5)

Select a ship within 2 km of its surface and press **O** to scan its equipment. The report lists each gun’s range and firing rate, and records the ship’s weapon charge at the instant of the scan. In the example below, backing off beyond 590 m puts both Parting Saws out of reach. The interceptor can still hit you with its Gatekeeper out to 1,080 m.

![The fitted weapons on a scanned interceptor](https://infinite8looper.github.io/rook-meridian/previews/raider-equipment-scan.webp?capture=0476d963d7ef3a34)

**L** opens Contacts. Double-click a return, or select it and choose **Target status**. Switch between oblique, plan and profile views to see the shape of a ship, station or other contact. Click a numbered mount or its equipment row to track the fitting in flight. In **Schematic**, use the two arrows, semicolon (previous) or apostrophe (next) to step through the attached guns and launchers. An equipment scan reveals the cargo manifest separately. The number identifies the same fitting in all three views. A destroyed fitting is marked **Lost**.

On approach to a surveyed wreck, the same arrows select the fittings still bolted to it. The sight stays on the selected mounting point through a turn. Three Writ Mk III guns survive on each of the Sable Watch ships. A purchased bearing guides you there; the scope resolves the fittings when the wreck comes within sensor range.

![Second external gun selected in the cockpit sight on approach to Sable Watch Two](https://infinite8looper.github.io/rook-meridian/previews/sable-watch-component-sight.webp)

![Broadback scanner schematic with eight selectable gun and turret positions beside their equipment readings](https://infinite8looper.github.io/rook-meridian/previews/target-status.webp?capture=454512a634dd4c4c)

For a live display, tap **Schematic** on the cockpit’s target terminal or the chase HUD. On a phone, open **Controls → Ship → Sensor returns** on the center display. Filter the list by **Important**, **Ships**, **Solars**, **Loot** or **All**. **Formation** lists your active leader and ships following the formation. Select a return and tap **Schematic** to inspect it while flying. The center display can scan a ship, hail it, or tractor selected loot.

![Waylark cockpit showing the scanned freighter on the starboard display and Turret 3 identified on the windshield](https://infinite8looper.github.io/rook-meridian/previews/cockpit-schematic.webp?capture=10d444d9de9ad610)

To disarm a fighter or freighter, select a gun or turret in its scan report. The cockpit and chase sights label that fitting and lead it for projectile fire. Bring down the shields and get a clear angle on the mount. Hull plating can block a shot from the far side. A destroyed fitting disappears from the ship and stops firing. Select **Target only** in Contacts to aim at the ship again.

![A selected weapon mount on a hostile interceptor](https://infinite8looper.github.io/rook-meridian/previews/tracked-interceptor-gun.webp?capture=f68fbc5a6c4e686f)

Enemy fire can shoot off your own guns and turrets once your shields fall. Open **Weapons** to check a damaged mount’s integrity. A surviving gun still fires. At a base, tap **🔧 Repairs** to see the price for each damaged weapon, including spares in the locker. A destroyed gun leaves an empty socket and needs a replacement from the equipment dealer.

![The equipment counter quoting a repair for a worn gun](https://infinite8looper.github.io/rook-meridian/previews/weapon-repairs.webp?capture=b5b016c3f570a1fd)

Patrols and contract opponents are equipped for the surrounding system. The local shipyards, gun dealers and security level determine which hulls and weapons you are likely to face. A fighter bought in Dublin keeps its advantage when you take it back to the starting system.

Scan a contact to see its gun bank. Incoming fire can strip your shields and strike your hull or mounted equipment. A shield battery restores the field after collapse. During the defense of Bellwether, the gunboat fires on the pressure lock while interceptors split between your ship, the mine watch and the lock. Pulling an interceptor off the doors buys the miners time.

![The Waylark tracks the gunboat as fire crosses Bellwether’s pressure lock](https://infinite8looper.github.io/rook-meridian/previews/bellwether-under-fire.webp?capture=e250396426585488)

## Bounty contracts

In a station bar, open **Job board** or visit **Dispatch**. The mission terminal lists each employer, assignment, difficulty and payment. Select a posting to read its orders and inspect the target faction before accepting. Local commissions below the terminal include courier runs, surveys, races and escort work.

![A pilot inspecting a live posting at the Hearth mission terminal](https://infinite8looper.github.io/rook-meridian/previews/hearth-mission-terminal.webp?capture=4d9d7240032b2d98)

At Hearth’s arrivals bar, select a person or their place on the floor. Talk to the uniformed locals about work or ask a trader for news, an introduction or a directory report. Rook can meet other patrons during his first visit and return to Kade where he left off. [Bar residents and coverage](docs/RESIDENT-BARS.md)

![The floor plan and six current residents at Hearth](https://infinite8looper.github.io/rook-meridian/previews/hearth-arrivals-residents.webp?capture=c4c415cfb1b961e3)

At Quiet Hollow Station in Hollow Lantern, open **Bar** and select a name or a seat. The residents change between visits. Warrant Guild hunters can sign a contract with you in person, and other patrons trade stories, sell passage coordinates or arrange a faction introduction.

![The occupied seats and named residents on a visit to Quiet Hollow Station](https://infinite8looper.github.io/rook-meridian/previews/quiet-hollow-residents.webp?capture=775651e2d991d459)

The bounty card charts the trip from the issuing port. Blue stretches follow trade lanes. Numbered diamonds mark the reported contact sectors. Take the contract, launch, then open **Controls → Nav → Plot intercept** on the cockpit display or chase HUD. Tapping the engaged control cancels the course.

At the sector, Lane Control identifies the raiders. Some jobs lead from a lone lookout to a second rendezvous. Watch for another pair turning in after the first group goes down. Clearing the last marked ship releases the contract payment in space. You can stay and tractor salvage. Landing or jumping away during an active fight costs you the contract.

The **Combat** page lets a touch pilot hold the gun bank on a selected contact, fire the launcher and use a shield battery without leaving the cockpit.

![Waystation Nine offering the Broken formation bounty](https://infinite8looper.github.io/rook-meridian/previews/bounty-dispatch.webp?capture=be28af5deb43dd8d)

![An interceptor in the windshield above the touch weapons console](https://infinite8looper.github.io/rook-meridian/previews/mobile-combat-console.webp?capture=f63eee6674804c48)

## Border interdiction

At rank five, the bar board can issue a border watch. Cross into the assigned system, plot a course to the outer customs post and scan the bulletin. Three freighters pass between the customs masts. Scan within 700 m and compare **both the permit and the cargo** with the bulletin. A ship can carry the right goods under a different permit, or use the listed number for another load. The marked ship can leave the sector while you investigate.

| Contract | What to do after identifying the ship |
| --- | --- |
| Across the border | Hail the carrier and watch for a sealed H-Fuel sample to leave its rack. Tractor the sample and keep one unit of hold space for it. |
| Relay interdiction | Hail the service technician for a transmitter serial. Fly to the two repeaters, scan their serials and silence the one issuing false clearances. The licensed repeater carries distress calls. |
| Foreign pursuit | Follow the courier quietly. **Helm → Nav → Trail at 900 m** holds an aft position. During the exchange, stay 340–1,600 m away until both callers are recorded. Close on the fleeing buyer and scan for its invoice. |

Return to the issuing port and select **File border inspection** to receive payment. The pilot log keeps the scanned manifests, permit and finding during the job.

![The Waylark at the first marked contact on a border inspection](https://infinite8looper.github.io/rook-meridian/previews/border-patrol.webp?capture=e28be63f89856895)

## Prisoner recovery

Rank-six custody jobs pay for a living passenger at the station that issued the warrant. Reserve one cargo unit. Cross the border, then open **Controls → Nav → Plot custody course**. The flight record or watch officer gives you a second fix.

- **Live warrant.** Stop the yard tug. If its pilot asks for terms, hail within 700 m to accept the surrender. Breaking the hull forces an emergency ejection.
- **Prisoner transfer.** Hail the custody transport. Use **Match transport** to fly alongside while its guard brings the collar up to pressure. Stay within 230 m for twelve seconds of transfer time. The jaws open and the capsule lifts free. If the raiders break the transport first, you have 42 seconds to recover the passenger.
- **Bring them back.** The payroll courier runs for a real passage. Its tracker marks the exit on your chart. A cruise disruptor can stop the getaway. **Plot escape passage** lets you fly ahead and cut the courier off.

Select the loose capsule and tractor it. The target display shows remaining oxygen and seal condition. The occupied capsule locks into the recovery cradle, including when the commercial hold is full. On the transfer and payroll jobs, watch for a retrieval flight near the receiving port. Dock and select **Sign live custody transfer** at Dispatch to collect your fee.

![The custody transport on the live prisoner warrant](https://infinite8looper.github.io/rook-meridian/previews/prisoner-flight.webp?capture=42b3a0a15691c92b)

## Contraband destruction

At rank three, look for **Burn the cache**, **Contraband purge**, or **Evidence disposal** on a station’s job board. Fly to the last relay contact and cover the sweep. After 64 seconds in range, Dispatch transmits the carrier’s coordinates. You can leave the lookouts behind and follow the new course. Destroying the carrier releases its cargo. The payment arrives in flight when you finish the cargo order, and any surviving escorts can still engage you.

The pharmacy run carries two nearly identical cartons. Scan their seals within 700 m, tractor the genuine medicine into one free cargo unit, and destroy the counterfeit. On the archive run, watch the transfer ship’s tractor. If it completes the handover, follow the archive to its new carrier. Shooting either ship during the transfer drops the spindle where the beam broke.

![The cargo carrier on the contraband investigation](https://infinite8looper.github.io/rook-meridian/previews/disposal-flight.webp?capture=13b9bd3415a550ac)

## Warrant contracts

At pilot rank six, Dispatch can issue a warrant for a named commander in a neighboring system. Plot the warrant course from **Controls → Nav**. A ferry purser, a repair tender or a packet relay holds the drive registration. Use **Hail** for the purser and **Scan** for the other two. The pilot log keeps the registration and the results of your close scans.

At the rendezvous, three ships fly a holding pattern. A scan within 700 m reads the fitted drive. Hold fire until the serial matches. A commander making for the extraction tender can be stopped with a cruise disruptor or by disabling the tender. The first two warrants pay in space.

On **Command interception**, the command ship ejects the original recall drum. A surviving escort can tractor it and tow it back to the tender. Pull the drum free with your own tractor or disable the towing ship. It takes one cargo unit. Return to the issuing port and choose **Dispatch → File dispatch drum** for payment.

![The marked commander on an active warrant](https://infinite8looper.github.io/rook-meridian/previews/warrant-flight.webp?capture=9921aee8fa0df281)

![A command interception warrant at Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/warrant-dispatch.webp?capture=9d4f4fcaaac93c96)

## Rook’s notebook

Open **Pilot log → Rook’s notebook**, or tap **Controls → Ship → Notebook** in flight. A close visual identification records a hull or location. Scanning a ship reveals its equipment and cargo. Under **Scanned ships**, select an individual vessel to inspect its paint, worn panels and surviving weapon mounts. Scanning that vessel again updates its record. Dealer inspections, recovered artifacts, and equipment from your own locker also leave entries. The record stays with that pilot after a sale or a jump. Drag a model to turn it, use the zoom buttons to inspect it, and select a category to browse discoveries.

![Rook’s notebook and its interactive ship model](https://infinite8looper.github.io/rook-meridian/previews/pilot-notebook.webp?capture=e5092d849b35144e)

Waystation Nine runs a passenger car between platforms on its outer gallery. The lit compartments, access hatches, wing lights and engine lines are part of the live flight models.

| Approaching Waystation Nine | Detail of the operating gallery car |
| --- | --- |
| ![Waylark in chase view above the station’s passenger gallery](https://infinite8looper.github.io/rook-meridian/previews/gallery-car-approach.webp?capture=ed64c05e66b3d253) | ![Window frames, roof vents and rail bogies on a moving passenger car](https://infinite8looper.github.io/rook-meridian/previews/gallery-car.webp?capture=3a0abd03ef6a8ae9) |

## Board races

At Dispatch, **Courier circuit** puts you on a sixteen-gate postal circuit against Nell Sayer. **Thread the needle** scores fourteen slalom frames of varying width. **Against the clock** has three six-gate sectors with independent cutoffs. Plot the timing grid from **Controls → Nav**, slow below 45 m/s, and wait for the recorded start call. Fly through the lit frames in order. Tap the race clock to inspect your splits. File the timing card back at the issuing port to collect the fee and record your best time for that course and difficulty.

![The timing gate and active race instruments on the postal circuit](https://infinite8looper.github.io/rook-meridian/previews/postal-timing.webp?capture=ea17b6ac4327b848)

## Installation strikes

At pilot rank 5, look for **Installation strike** at Dispatch. The board charts a route to the listening buoy. Use **Controls → Nav → Plot strike course**, scan the buoy within 550 m, then plot the bearing it gives you. Two gun platforms cover the installation. The fighter pair on the far side can break patrol and attack your support ship.

| Offer | What to do after silencing the platforms |
| --- | --- |
| Silence the battery | Keep the occupied pump intact. Hail Merrit Fenn’s launch within 700 m to release the moorings, then cover its departure. Formation helps you stay with the crew. |
| Clear the siege | Approach within 550 m and use **Designate depot** on the target display. Kiln flight carries the torpedo. Protect the bomber through its run and clear the remaining fighters. **Return to flight** leaves the demolition camera. |
| Gun platform | Scan the surviving signal archive to release its recorder. Tractor it into one free hold unit and return to the commissioning port. At Dispatch, compare the distress call, office acknowledgment and first impact, then file the original with Voss. |

![The armed installation identified by the strike contract](https://infinite8looper.github.io/rook-meridian/previews/strike-flight.webp?capture=0c80ab2c9348aad9)

The fee reflects the assignment and distance. After the job, the surviving installation or depot wreckage remains on the local chart. You can plot a return course and scan it again.

![The installation strike contract at Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/strike-dispatch.webp?capture=9c3df1a06a17dc1c)

## Courier contracts

Leave one unit free in your hold. At the issuing port, accept a courier job from **Dispatch**. Approach the marked lighter and tap **Request case release** on the target display. Watch the clamps open. Select the numbered case and tap **Tractor target** when it is in range. **Controls → Nav → Plot courier course** guides you to the border. Dock with the marked gate or jump hole, then plot the onward leg.

![The Waylark approaching the dispatch lighter to collect its consignment](https://infinite8looper.github.io/rook-meridian/previews/courier-flight.webp?capture=6faf665f84610b9f)

| Offer | What the recipient needs |
| --- | --- |
| Sealed manifest | Scan the freight relay. At the destination, call Merrit Fenn at Dispatch and file the counterfoil recorded on your waybill. The night shift’s pay depends on matching the two records. |
| Priority courier | Join the relief tender in formation for four uninterrupted seconds to stamp Orla Pike’s roster. The sailing clock then runs through flight and docking. Tap **Sailing** to read the waybill. |
| Diplomatic pouch | Hail the registry launches and compare their spoken replies with the cover sheet in **Ship → Cargo**. Approach the matching launch, transmit the seal, then deliver the deposition to Voss. Sending the seal to the wrong witness ends the contract. |

![The local courier offer at Waystation Nine Dispatch](https://infinite8looper.github.io/rook-meridian/previews/courier-dispatch.webp?capture=f9dfac5a0daa6e8d)

Land at the named port and call the recipient at **Dispatch** to collect the fee. A stop elsewhere leaves the case aboard.

## Escort contracts

At pilot rank 2, the bar board and Dispatch offer **Precious freight**, **Short-haul escort** and **Convoy watch**. Copper Finch carries kiln brick, Salt Ferry carries clinic supplies, and Nine Bells and Thread Count share a mill shipment. The board names the destination before you accept. In **Convoy watch**, both transports must survive.

Launch, then use **Controls → Nav → Objective → Formation**, or press **N** and **F4**. The captain waits for your ship at the lane entrance. During an ambush, select a raider and break away to defend the freighters. Once the attackers are down, select the objective and form up again. You can scan either transport within 700 m. On the return to formation after the ambush, hailing the captain within 900 m in open space orders a hold. Rejoin formation when you are ready to move.

![The Waylark attending its freight escort in external view](https://infinite8looper.github.io/rook-meridian/previews/escort-flight.webp?capture=e58ca7ef3c55501c)

If the board lists a **freight seal checkpoint**, follow the convoy out to its inspection beacon. The captain stops there. Select **Objective → Scan** on the Nav console to send the lead ship’s manifest to Lane Control. After clearance, select **Formation** for the trip to port.

![The escort contract at the dispatch counter](https://infinite8looper.github.io/rook-meridian/previews/escort-dispatch.webp?capture=d77fabb3798055d7)

Stay near the freighters as they approach the receiving port. If another raider appears astern, you can engage it or cover the freighter through the doors. Dispatch pays when the last transport docks. Landing early, losing a transport or abandoning the convoy costs the contract.

![The receiving lock at Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/waystation-nine-berth.webp?capture=7fa175a9e9a915cd)

## Salvage contracts

At the bar job board or Dispatch, look for **Black-box recovery**, **Cold cargo** or **Lost consignment**. Leave room in your hold for every numbered case. After launch, choose **Controls → Nav → Plot recovery course** to reach the disabled freighter. Approach within 520 m, listen to the crew’s log, and scan the ship for the departing convoy’s course.

At the intercept, scan the carrier within 700 m to match its manifest. You can destroy it, or take down its escort or shields and hail it within 900 m to demand the freight. A surviving escort can still fire while you collect the cases. Select each seal and tap **Tractor target**, or use **Tractor all** when the cases are in range. The clinic’s graft cases have three minutes of cooling from ejection until pickup.

Dispatch also issues warrants naming the missing or condemned consignment. Thirty kinds of information archive can go into the bonded locker even when the commercial hold is full. Read the disabled Pale Ledger’s log, scan the carrier, and recover the blue case. You can make the carrier surrender or recover the archive after its hull breaks up. The issuing desk signs for the numbered seal. A destruction warrant can name any of thirty-one other consignments. Stopping the carrier exposes the marked case, which must be destroyed before dispatch pays. Both kinds have a six-bar serial you can inspect in Rook’s notebook.

| Choir contact notebooks drifting free | The recovered archive in Rook’s notebook |
| --- | --- |
| ![A blue archive case released by the surrendering carrier](https://infinite8looper.github.io/rook-meridian/previews/bonded-case-flight.webp?capture=cf1e3c6ce7e62930) | ![The recovered archive with its six physical seal marks in the notebook model viewer](https://infinite8looper.github.io/rook-meridian/previews/bonded-case-notebook.webp?capture=36ad4c2e4785d415) |

![The first contact on a sealed freight recovery](https://infinite8looper.github.io/rook-meridian/previews/recovery-flight.webp?capture=ae8ce0a1f3dda9c9)

Plot the return course to the issuing port, dock, and open **Dispatch**. You can call the person named on the register before tapping **Sign delivery** to unload the cases and collect your fee.

![A freight recovery contract at Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/recovery-dispatch.webp?capture=e6b7c742ed0fdbdd)

## Survey and reconnaissance contracts

Open **Controls → Nav → Field receiver** after accepting either assignment at dispatch. Select a site on the receiver to fly there. Get within 420 m, select **Scan selected site**, and hold receiver lock for five seconds. The instrument keeps completed measurements when you leave the area or reload your pilot.

On a **Survey**, measure the time standard and both repeaters. Compare their frequencies with the posted tolerance, return to the faulty repeater, and release its recorder. Tractor it into one free cargo unit. The recorder and antenna panels can take a hit. Destroying survey equipment costs you the contract. On a **Recon sweep**, three listening posts give you bearings to a missing weather buoy. Fly to their intersection, acquire the carrier and download the weather archive. Return to the issuing port, speak with the dispatcher, and hand in the evidence to collect payment.

![A marked survey transmitter through the Waylark windshield](https://infinite8looper.github.io/rook-meridian/previews/survey-flight.webp?capture=15c66449eb143e81)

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

Beam weapons are sold by equipment dealers: **Sunline**, **Ionshear**, **Violet Lance**, and **Quarry** each have three classes. Greenwater dealers also carry the class 3 **Parting Saw**. Buy a weapon, then mount it from your equipment inventory. Use **B** near cargo or wrecks to tractor salvage; **Pilot log** retains artifact discoveries after sale.

In **The Hollow Choir**, start at the Hearth arrivals bar. Ask Kade about Lonner or about work, meet her at the equipment counter, and decide when to take the Waylark. You can leave either conversation and resume it later. The pilot log keeps the exchange, and Kade remembers your concern in Chapter 2. Launch to meet Ward and witness the Isar’s arrival. You can leave the station’s exterior camera feed with **Return to flight**. After the battle and recovery sweep, ride the marked trade lane to the depot. Select the Alder, Rowan, or Larch and press **F4** to take a formation slot. When the relay jams, protect the transports until the downstream ring comes back online. A second flight gives chase. Stay with the freight crews all the way to Foundry. On the landing pad you can collect your advance, ask second-watch engineer Iona why she held the tow switch, and refit for the rescue patrol.

**Cinder 19.** Join Ward with **F4** outside Foundry. When the prison transport calls, stay in formation for the 12.5 km diversion. The captain reports a fire while you are still en route. A prisoner flashes a blue lamp beneath the aft pressure decks. Break formation at Ward’s call and cover the stern. Another raider section can reach Cinder while the first pair is still fighting. Stay for the captain’s damage report. Linden guards the transport while a tender comes alongside the breach.

**Kestrel Four.** Select the broken towers and use **Go To** to lead Ward on an 11.9 km sweep. Patrol cruise holds 300 m/s. Kestrel calls over the radio before you reach the towers. Look for a fighter crossing your course with five pursuers behind her. Protect her, then rendezvous to hear what happened to the other three pilots. Her position when the fighting ends determines the distance to her recorder fix.

**The depot.** Slate comes in from the east cut while Kiln brings torpedoes around the far side of Foundry. Two scouts approach the recorder fix. Follow them into the particle cloud, or follow the recorder bearing if both go down. The depot lies another 9.4 km beyond the fix. The first destroyed battery brings in relief fighters. The second gives Kiln a firing lane. Protect the bombers until a torpedo hits. **Return to flight** or **Esc** leaves the exterior camera. You can visit the broken loading gallery again on a later flight.

Form up with Ward for the trip home. Rook explains how he recognized Kestrel’s signal. Ward takes the recorder to Waystation Nine and transfers your balance. Kade calls with news of the survivor. An early landing carries the remaining radio exchange into the debrief, and the pilot log keeps a transcript. Ward remembers your answer from the landing pad in Chapter 2. The opening, convoy crews, landing replies and callbacks have prerecorded dialogue. Some later scripted exchanges still use captions alone.

**Independent flight.** After the Foundry landing you hold pilot rank 2. Open Dispatch or the pilot log to see how much you still need to earn. An increase of 3,500 credits in net worth opens rank 3. The figure includes cargo and equipment. A sale can move it again when the buyer pays more than your cargo was worth in the hold. Bounties, salvage, freight escorts, surveys, recon and time trials are available within Meridian. A job you have already accepted takes priority over Kade’s invitation.

**Ashby** starts with Kade’s call to meet her and Ward in the Hearth arrivals bar. Plotting the course leaves you free to take another job before the meeting. Kade and Ward bring up your earlier conversations. Accept Ward’s customs key, then find Silas Lonner on the service stairs. Ask him about the people on the shuttle or what he saw through its window. Kade’s response at prisoner transfer depends on the lead you send her. Launch alongside Ward and listen to what he remembers about a missing freight receipt. Dock with the marked ring to ride the 37.5 km lane to Juniper Reach, cross the yard, and take the 30 km line to the Red Mesa gate. You can also select Ward and use Formation to stay on his wing through both lanes. The Vigilant identifies your flight before the gate opens. On the far side, meet Ward at the holding point 4 km from the gate. Two freighters and their escort arrive together from the Verdant Reach side. In **Controls → Ship → Sensor returns → Watch**, select a hull and tap **Scan cargo** within 700 m, or press **O**. Ward can also read the escort’s manifest if the pilot misses it. The gray fighter breaks for the gate and fires on the patrol. Stay with it, bring down its shields and damage its drive or hull, or use a cruise disruptor. Hold fire when the pilot vents coolant. The inspection camera follows the drifting ship. Press **Esc** or **Return to flight** to leave the view while the radio exchange continues. Take the 67.5 km emergency lane to Verdant Reach, either at the controls or in formation with Ward. Six raiders are waiting at the pressure works. Two are already firing on the station as you leave the lane. Use the life-support reading and hostile count on the HUD to decide whom to intercept. Stay on the radio after the fight. A tug deckhand fitted a transmitter to the escaping Marram, and the crew can put its signal on your receiver. Follow Marram’s signal into Brasswater. Her crew passes sealed artifact cases to Sedge. Scan either hold within 700 m to read its current contents. Closing within 2 km of the pickets brings four Slate patrol fighters in from the far side of the field. Clear all four pickets with them. When Ward identifies the Lurcher by its pale cockpit stripe, follow him 25.6 km through the rocks toward the old Meridian jump hole, or interrupt his cruise drive. Four outriders are waiting. When his hull falls to 35%, Ashby ejects. His pod has three minutes of air. Select it, close to tractor range, and press **Shift+B** or tap **Tractor target**. The recovery cradle works even with a full cargo hold. If his beacon goes silent, **Retry interception** returns you to the fight with the ship and supplies you had on arrival. Bring Ashby back through the Meridian gate. He recognizes the knock in the pod’s return valve from his years hauling rescue boats. Ward has to explain to Kade why she should trust him with another prisoner. Kade checks in within 15 km of the Meridian gate. Request docking on the 2 km approach. After crossing, answer the Vigilant’s challenge with Ward and follow his fix for the Juniper lane. Kade changes the rendezvous to Slate Reach Command. Take the five-ring lane to Juniper Reach under your own helm or in formation with Ward. Four retrieval fighters approach as Ward comes off the lane. The patrol leader launches first. Four more leave the berth after Juniper answers Ward’s call. Once the prisoner is safe, dock with the ten-ring naval lane for the 67.5 km run to Slate Reach Command. Deck control calls as you leave the final ring, about 2.8 km from the battleship. Identify the prisoner and dock at bay three. The medic takes the pod before Kade pays the bounty, issues the domestic gate codes and answers the question you asked Lonner at Hearth. On the final approach, Ward receives another convoy call. Stay within 3 km of Slate Reach Command until landing. Kade signs for Ashby, explains the escort bonus and tells Rook who will hear the prisoner’s testimony.

The original-inspired campaign now runs through the sphere assault, the city hypergate and the reunion on Hearth. After the reunion, the same pilot can launch into free flight. The full campaign still needs a continuous playthrough and pacing comparison. The campaign notes track the reference footage, playable scenes, and remaining work. [Campaign rebuild](docs/CAMPAIGN-REBUILD.md)

See the [feature parity audit](docs/FEATURE-PARITY.md) for original-game systems that remain simplified or missing.

## Flight and sound previews

The cockpit recording opens over Hearth. Hearth’s limb is visible to port of the Frostline gate, and the cockpit projector traces the planet and gate as wireframes across the canopy frame. The Waylark turns into alignment and crosses the tunnel. The ship computer warns of ice and names the destination as the receiving gate brings the ship to rest. GitHub Pages records it from the game build on each deployment. Select a gate and use **Dock** (F3). The ship lines up perpendicular to the ring from either face, then flies through its center. The fog streams outward around the hull as it crosses. Trade lanes have paired rings and running lights. Natural jump holes have a dark center and a violet field. [Watch the crossing](https://infinite8looper.github.io/rook-meridian/assets/previews/frostline-crossing.mp4?capture=2fc58641fd0ee784)

The score preview starts in Meridian flight. At 0:10 it moves inside a bar, at 0:21 into a hangar, and at 0:31 to a market in another system. Listen for the combat entrance at 0:49. The effects preview follows a Waylark through acceleration, boost, gunfire, two ship breakups and a gate crossing. Both tracks are recorded from the current game’s audio mixer on every deployment. [Hear the score](https://infinite8looper.github.io/rook-meridian/assets/audio/previews/score.mp3?capture=0bb76a6a78e0139e) · [Hear the engines and effects](https://infinite8looper.github.io/rook-meridian/assets/audio/previews/engines-and-effects.mp3?capture=06fd9c764abe073f) · [Instrument credits](assets/audio/CREDITS.md)

In the Frostline encounter, listen for the low strings after the examiner challenges Greyfin and the battle entrance when Kade gives the order to break formation. This recording starts just outside the sentry perimeter. Each Pages build flies the approach and records the ships’ dialogue and the music together. [Hear the gate encounter](https://infinite8looper.github.io/rook-meridian/assets/audio/previews/frostline-radio.mp3?capture=f32a350c434a8620)

Night Ferry’s guns open fire from behind the blockade. From a cockpit beside the first cruiser, you can hear the initial impact, the engines breaking up and the explosions moving forward through its hull. Each deployment records all three ships in flight with music and dialogue turned down for this take. [Hear the carrier broadside](https://infinite8looper.github.io/rook-meridian/assets/audio/previews/carrier-battle.mp3?capture=4df420712556e40c)

At Juniper, the battle music continues under Kade and von Kessel’s last exchange. When he finishes speaking, listen for the snare and short bowed notes fading under the horn. The browser records the exchange and its three-second musical handover during each Pages build. [Hear the end of the Juniper rescue](https://infinite8looper.github.io/rook-meridian/assets/audio/previews/juniper-rescue.mp3?capture=45455ad555393c09)

## Screenshots

GitHub Pages captures the following scenes from the running game on every deployment. Desktop and phone views use their respective cockpit layouts.

![Hearth and the Frostline gate through the Waylark’s glass and holographic canopy](https://infinite8looper.github.io/rook-meridian/previews/frostline-gate.webp?capture=7b8d0551f71f250b)

On **Go To**, the drive display switches to **YIELD** when another ship is crossing ahead. Here the Slate ferry is passing from port to starboard. The Waylark brakes, then continues to the selected buoy once the ferry clears its course. An oncoming ship prompts a turn to pass.

![The Waylark maneuvering alongside Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/gallery-car-approach.webp?capture=ed64c05e66b3d253)

The **Courier Circuit** clock starts as you cross the first ring. Fly through the other seven in order. The legs vary from 840 m to 1.38 km, with climbs, descents and changes of heading. The Pilot time limit is 79 seconds. The local chart and the cockpit identify your next gate, and a saved pilot keeps the course and time remaining.

![A postal circuit gate through the Waylark’s windshield](https://infinite8looper.github.io/rook-meridian/previews/postal-timing.webp?capture=ea17b6ac4327b848)

**Go To** and **Plot best path** take you to the docking approach of a station or planet. Press **F3** for clearance and final docking. Wait for port control if another ship has the corridor. At an ordinary station the flight computer takes you around the hull, turns onto the marked centerline and flies into the bay. At a planet it lines up with the orbital landing ring. The flight computer retains your cockpit or chase view. On departure, you can see the same entrance from the opposite direction.

On the concourse, you can see your own ship resting on its landing gear with its current weapons fitted. Waystation Nine opens onto Meridian traffic. The Wager has a racing pit deck inside its retired battleship hull. On Hearth the landing terrace overlooks the city. Revisiting a port brings you back to the same bay.

| Waystation Nine freight bay | Wager pit deck |
| --- | --- |
| ![A fitted Waylark in Waystation Nine’s freight bay with local space visible through the door](https://infinite8looper.github.io/rook-meridian/previews/waystation-nine-concourse.webp?capture=a917a45ebe8ca897) | ![The Waylark parked inside the retired race ship’s marked flight deck](https://infinite8looper.github.io/rook-meridian/previews/wager-flight-deck.webp?capture=e1f9e7945360eaa7) |

| Pale Reach laboratory | Hearth landing terrace |
| --- | --- |
| ![Looking out from the research station’s enclosed receiving gallery](https://infinite8looper.github.io/rook-meridian/previews/pale-reach-concourse.webp?capture=1fa5f60f0eee4ce7) | ![The Waylark on Hearth’s terrace with the city visible beyond the floor and railings](https://infinite8looper.github.io/rook-meridian/previews/hearth-surface-concourse.webp?capture=c40ff4d6377c3975) |

Hearth is 42 km in radius. From Waystation Nine it spans 139° of sky, and the return to its ring takes about 14 seconds. Farther out, you can look back from the Juniper lane and follow the horizon across the windshield. Freighters use the same approach light and queue for clearance at the ring.

| Waystation Nine final approach | Hearth landing ring | Hearth from the Juniper lane |
| --- | --- | --- |
| ![The Waylark aligned with the illuminated ribs inside the Waystation Nine berth](https://infinite8looper.github.io/rook-meridian/previews/waystation-nine-berth.webp?capture=7fa175a9e9a915cd) | ![Hearth’s orbital ring through the Waylark windshield](https://infinite8looper.github.io/rook-meridian/previews/hearth-landing-ring.webp?capture=8ad8a91baa5b5842) | ![Hearth’s blue horizon seen from the cockpit at the Juniper lane entrance](https://infinite8looper.github.io/rook-meridian/previews/hearth-from-juniper-lane.webp?capture=2ada7d8d9e3d6d77) |

Night Ferry receives ships through a pressure door below its stern engines. At Pale Reach, the route takes you through the illuminated opening in the asteroid. The shutters retract on clearance. Departures wait on the pad when an earlier arrival is still using the corridor.

| Night Ferry stern approach | Bale entering Pale Reach |
| --- | --- |
| ![The approach to Night Ferry during the extraction](https://infinite8looper.github.io/rook-meridian/previews/ferry-berth.webp?capture=5840ef53d7f17183) | ![Bale aligned with the lit passage inside the Pale Reach asteroid](https://infinite8looper.github.io/rook-meridian/previews/pale-reach-berth.webp?capture=65677ef7d88c5e1d) |

| Ashby leaving the freighters | Tractor recovery in Brasswater |
| --- | --- |
| ![The freight tender Marram during the search for Ashby](https://infinite8looper.github.io/rook-meridian/previews/marram-intercept.webp?capture=e7bb8a5c73d116e7) | ![Ashby’s ejection capsule through the cockpit windshield](https://infinite8looper.github.io/rook-meridian/previews/ashby-recovery.webp?capture=483aafb97c9462f2) |

Slate Reach Command receives Ashby in bay three under the battleship’s starboard hull. Request docking while control checks the prisoner’s identity. Once Ward is released, your ship lines up with the shutter, lowers its landing gear and enters the receiving deck. The medic and guards take the pod past your parked ship before Kade signs the receipt.

| Bay three from the cockpit | Ashby on the receiving deck |
| --- | --- |
| ![Illuminated bay three through the Bale windshield](https://infinite8looper.github.io/rook-meridian/previews/slate-bay-three.webp?capture=593b8887fffe88d5) | ![The medic wheeling Ashby’s pod past the parked freighter](https://infinite8looper.github.io/rook-meridian/previews/slate-custody-transfer.webp?capture=552a213c81ee6475) |

When the trolley slows, the medic takes one hand off the rail to turn the pod’s return valve. The pressure needle rises as the seal equalizes.

![The receiving medic checks the pressure on Ashby’s pod](https://infinite8looper.github.io/rook-meridian/previews/slate-medical-inspection.webp?capture=b738af9ed5584cc9)

[Watch the crew bring the pod across the receiving deck](https://infinite8looper.github.io/rook-meridian/previews/slate-receiving-walk.mp4?capture=65b76e06a84972c2) · [Watch the six-second valve check aboard Slate Reach Command](https://infinite8looper.github.io/rook-meridian/previews/slate-valve-check.mp4?capture=40c6c7a05006099a).

During the Frostline rescue, Kade docks first at Juniper Harbor. Select the prison and press **F3** while her fighter is on final approach. Your ship waits for the corridor, flies through the circular pressure lock and enters the visitors’ ward. After the extraction, you launch through the same lock.

![A pressure lock on the prisoner handoff route](https://infinite8looper.github.io/rook-meridian/previews/slate-bay-three.webp?capture=593b8887fffe88d5)

Go To steers around intervening planets, asteroids and port hardware. The ship’s hull geometry determines whether its wingtip clears a ring or clips an outcrop. Rocky and icy fragments have individual shapes and surface relief.

![The Waylark with Mair’s cutters on the approach to Lantern Anchor](https://infinite8looper.github.io/rook-meridian/previews/wayfarer-ice.webp?capture=4f0760fc78c0bb6b)

![Frostline approach from the Waylark flight deck, showing three recessed instruments and the maneuver switches](https://infinite8looper.github.io/rook-meridian/previews/cockpit-approach.webp?capture=477a702e14518482)

Flight starts in the cockpit unless you have a saved camera preference. **F5** switches between cockpit and chase view and remembers your choice. Each hull has a fitted cockpit based on one of four flight decks. The left screen switches between ship systems and orders. The right screen shows the selected contact or weapon banks. The center instrument carries the radar, a diagram of the current hull and its role-specific instruments. Incoming radio calls use the center screen. Switches and their lamps follow both clicks and keyboard commands.

| Capstan salvage tug | Mainspring circuit racer | Lintel strike fighter |
| --- | --- | --- |
| ![Capstan with its green wheelhouse and hold display](https://infinite8looper.github.io/rook-meridian/previews/cockpit-capstan.webp?capture=2ce404ab26d1a0d4) | ![Mainspring with its swept canopy and circuit telemetry](https://infinite8looper.github.io/rook-meridian/previews/cockpit-mainspring.webp?capture=cd6fed5f53797ea7) | ![Lintel with its armored canopy and fire-control display](https://infinite8looper.github.io/rook-meridian/previews/cockpit-lintel.webp?capture=ea4b2046528e0209) |

![A natural Red Mesa jump hole from the chase camera](https://infinite8looper.github.io/rook-meridian/previews/red-mesa-hole.webp?capture=d37747ffc6e463ce)

![An active Choir gun platform at the city perimeter](https://infinite8looper.github.io/rook-meridian/previews/sphere-city-gun.webp?capture=552ec6faa45a5196)

![Orrel offering Rook his private number](https://infinite8looper.github.io/rook-meridian/previews/orrel-number.webp?capture=37273b4e6ea4cee7)

![The Capstan at the Greyhaven ship dealer](https://infinite8looper.github.io/rook-meridian/previews/capstan-dealer.webp?capture=168fe4af7ce02295)

![Kade offering Rook the Waylark at the Hearth equipment counter](https://infinite8looper.github.io/rook-meridian/previews/hearth-handover.webp?capture=99177f29b97cb25b)

![RNC Isar and her escorts on the Waystation Nine approach](https://infinite8looper.github.io/rook-meridian/previews/isar-contact.webp?capture=888b1cc6c4652534)

![The four-pod USV Alder forming up with the smaller transports on the Foundry freight line, seen from the Waylark cockpit](https://infinite8looper.github.io/rook-meridian/previews/foundry-freighters.webp?capture=ab1a25261909f211)

If a freighter goes down, its captain reports the last fix to Foundry Control. The hull sections keep drifting, and you can return to their rescue beacon. [Watch Rowan break apart from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/foundry-rescue-beacon.mp4?capture=cb4854bde3b76d39).

![The approach to Foundry’s orbital ring](https://infinite8looper.github.io/rook-meridian/previews/foundry-orbital-approach.webp?capture=76856fab43466c3c)

![Cinder 19 on the Foundry patrol](https://infinite8looper.github.io/rook-meridian/previews/cinder-transport.webp?capture=e0de42167da2b2b6)

![The broken towers on Kestrel’s search route](https://infinite8looper.github.io/rook-meridian/previews/broken-tower-sweep.webp?capture=8ee85bea0cbbdf64)

![Foundry Dispatch and its local contracts](https://infinite8looper.github.io/rook-meridian/previews/foundry-dispatch.webp?capture=47f23a042825df54)

![Ward alongside the Waylark on the departure patrol](https://infinite8looper.github.io/rook-meridian/previews/ward-departure.webp?capture=d305224357780746)

![Hearth’s horizon from the Juniper lane](https://infinite8looper.github.io/rook-meridian/previews/hearth-from-juniper-lane.webp?capture=2ada7d8d9e3d6d77)

![The outer customs watch on the Red Mesa route](https://infinite8looper.github.io/rook-meridian/previews/customs-watch.webp?capture=d5e42592786e874c)

![The cockpit scanner and its contact report](https://infinite8looper.github.io/rook-meridian/previews/raider-equipment-scan.webp?capture=0476d963d7ef3a34)

![Foundry’s repair tender working alongside Cinder 19](https://infinite8looper.github.io/rook-meridian/previews/cinder-repair-tender.webp?capture=90db26bbc564e5b5)

![Kiln Two’s keel-mounted launcher during the Foundry strike](https://infinite8looper.github.io/rook-meridian/previews/kiln-wing.webp?capture=cd6ba2ebc0fd8ea3)

![Kiln flight’s target during the depot strike](https://infinite8looper.github.io/rook-meridian/previews/foundry-depot-fire.webp?capture=2b93a54ab14ebb25)

[Watch Kiln’s torpedo hit the depot and the fire travel through its loading bays](https://infinite8looper.github.io/rook-meridian/previews/foundry-depot-breakup.mp4?capture=6d46f0efd5d1c785).

![The west battery and its mounted turrets from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/foundry-west-battery.webp?capture=d4d0fdbc19f97d24)

![Linden flight on the Foundry patrol](https://infinite8looper.github.io/rook-meridian/previews/foundry-patrol-wing.webp?capture=6cd5c183560d0232)

![Ward and Kade briefing Rook at Hearth](https://infinite8looper.github.io/rook-meridian/previews/ashby-briefing.webp?capture=2c3be3faa2f144e8)

![Lonner and Rook at the service stairs](https://infinite8looper.github.io/rook-meridian/previews/lonner-manifest.webp?capture=decee2d2f77eb9ea)

![The Red Mesa customs watch from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/customs-watch.webp?capture=d5e42592786e874c)

![The entrance to the research station at Verdant Reach](https://infinite8looper.github.io/rook-meridian/previews/pale-reach-berth.webp?capture=65677ef7d88c5e1d)

![The Greyfin on station at Verdant Reach](https://infinite8looper.github.io/rook-meridian/previews/reach-defense.webp?capture=ff3e303d7066c842)

![The freight lighter Sedge during the Brasswater operation](https://infinite8looper.github.io/rook-meridian/previews/sedge-intercept.webp?capture=fcd18b900f356739)

![The freight tender Marram through the Waylark windshield](https://infinite8looper.github.io/rook-meridian/previews/marram-intercept.webp?capture=e7bb8a5c73d116e7)

![Ashby recognizing the lead retrieval fighter at the Juniper lane exit](https://infinite8looper.github.io/rook-meridian/previews/juniper-retrieval.webp?capture=2b2d529fd13f85a0)

![The Waylark crossing a relay on the ten-ring lane to Slate Reach Command](https://infinite8looper.github.io/rook-meridian/previews/slate-reach-lane.webp?capture=a8c97ad5724af6d5)

![The last trade-lane relay framing Foundry through the Waylark windshield](https://infinite8looper.github.io/rook-meridian/previews/foundry-orbital-approach.webp?capture=76856fab43466c3c)

![The medic wheeling Ashby’s pod off the receiving deck beside Rook’s fitted ship](https://infinite8looper.github.io/rook-meridian/previews/ashby-unloading.webp?capture=54289f28842f3f44)

![Kade and Rook closing the custody docket while the medic takes Ashby inside](https://infinite8looper.github.io/rook-meridian/previews/ashby-receipt.webp?capture=9fcd7d20003415a8)

Open **News** at a port to read the local press. The papers follow the campaign as it happens. Fenn files a claim for the drive you disabled. A later bulletin names Lonner, and Rook can compare the official account to the answer Lonner actually gave him on the service stairs. File a clipping to keep the full article in your pilot log.

![News at Waystation Nine](https://infinite8looper.github.io/rook-meridian/previews/port-news.webp?capture=88d3f7efd8cd9d92)

**The Pale Reach Incident** opens at rank 5 after you gain another 5,200 credits in net worth following the Ashby handover. Kade’s invitation takes you back to Hearth. On the landing apron, Lonner remembers what you asked him on the service stairs. Ask the bartender where Kade went. You can check the job board first or set out for Sunward. The route uses four trade lanes, with separate crossings at the academy and Copper Junction. Another survivor hails you near the jump gate. Three naval interceptors close on his lighter. What happens to him changes what Rook tells Kade at the terraforming station on Copper Reach. You can leave her briefing for local work and come back to the same line.

![Lonner returning to warn Rook on the Hearth landing apron](https://infinite8looper.github.io/rook-meridian/previews/lonner-warning.webp?capture=35172ae13fc02b6e)

![The naval patrol fires on Rell’s lighter near the Sunward gate](https://infinite8looper.github.io/rook-meridian/previews/sunward-interception.webp?capture=5eee7679f1993e0c)

At the Sunward gate, Rook picks up Milo Rell’s lighter beside the jump exit. The civilian camera follows him until the naval patrol closes within 500 m, then cuts to the patrol during its arrest order. Rook can intervene or keep listening. An active board contract stays on the docket throughout the encounter. Press **Esc** or **Return to flight** to take the controls during the interception. Disabling the patrol leader’s hull releases **Rell’s Rebuttal**, a class-three laser turret. Tractor the canister into your locker and fit it at an equipment dealer.

![The orbital ring above Copper Reach as Kade calls from the canteen](https://infinite8looper.github.io/rook-meridian/previews/copper-orbital-approach.webp?capture=20eaec4dadd97692)

Kade’s written offer names the cargo, the risk and the 3,000-credit delivery fee. Decline and she will hold Rook’s place on the roster. Return to her table to take the job. After Rook signs, the canteen television shows Lonner’s face. The equipment dealer and other port services stay available before launch.

![Kade’s escort contract with the objective, risk and payment terms](https://infinite8looper.github.io/rook-meridian/previews/copper-escort-offer.webp?capture=d758865b33889f74)

![Rook and Kade hearing the official identification over the staff canteen television](https://infinite8looper.github.io/rook-meridian/previews/sunward-broadcast.webp?capture=5ced2563970fcc7b)

At launch, Kade’s chart shows the border lane and the carriers’ route through Sable Passage. Couple to ring 42 and follow the ten rings to Glass Reach. Border control identifies the two transports over the radio. Close to within 2.5 km of Alder to join the convoy.

![The launch chart plots the ten-ring lane and the carrier rendezvous](https://infinite8looper.github.io/rook-meridian/previews/border-lane-briefing.webp?capture=b8759143f1d7aaed)

Inside Sable Passage, the cloud closes around the cockpit. Keep Alder’s stern lights in sight as the convoy passes each buoy. Eight raiders converge near the depot. A mine takes out Alder’s port drive, and the surviving Linden pilots stay in formation for the run to Pale Reach.

![Alder and Iona carrying their shipments through the ice cloud, seen from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/sable-passage-convoy.webp?capture=11b99c23b1de614e)

Kade takes the border lane with you to meet two familiar freight crews. Alder still commands the lead transport. Iona, the engineer who held the switch at Foundry, now has a bridge of her own. If you asked her about the Wren at Foundry, she remembers the two green bulbs her brother sent. Join Alder with **F4** and scan Iona’s ship before the convoy reaches the old supply depot. If both crews get through the ambush, Iona meets you at the research station. If her ship is lost, Alder waits at the freight desk alone. You can take the surviving captain’s statement or countersign the scan you brought in. Kade follows up on your next launch.

![Flying with Alder and Iona through Sable Passage after scanning the second transport](https://infinite8looper.github.io/rook-meridian/previews/sable-passage.webp?capture=a2bd1d2308e76722)

Pale Reach sends a three-ship patrol to meet Kade. When the lead transport closes to 3.5 km, station control asks for identification. Bring your ship within 1.5 km to receive the docking order. You can request a berth while the collars are closed and stay in formation until clearance. Kade recommends repairs if your hull took damage.

![The Pale Reach patrol meets the convoy while Kade identifies the sealed shipment](https://infinite8looper.github.io/rook-meridian/previews/pale-reach-patrol.webp?capture=cfeb2d3c0bb4cd62)

![Iona discussing the altered freight receipt at Pale Reach Station](https://infinite8looper.github.io/rook-meridian/previews/sable-receipt.webp?capture=0efe86ab33fe1ef7)

The return flight begins with clearance from Pale Reach. Take the shortcut to Copper Reach’s landing ring while Kade tells you why her commander is in custody. At 6.5 km from the station, three Directorate fighters cross your course. You can scan them, listen through both unanswered hails or return to flight and open fire. Kade tells Strider who fired first. If the contact interrupts your private conversation, she picks it up again on the way to the moon.

![Kade hailing three unidentified Directorate fighters on the Copper Reach shortcut](https://infinite8looper.github.io/rook-meridian/previews/copper-unanswered-hail.webp?capture=d000e5c6d37e0a16)

Kade keeps a chair for Rook at the Copper Reach canteen. Strider remembers the Haven evacuation through a pair of shoes his sister kept. He offers Rook a berth aboard his cruiser. You can stay on a civilian frequency or ask who signs his orders. Strider remembers your answer after the rescue, and Rook brings it up with Kade on Hearth.

![Strider remembering his sister’s work on the Haven evacuation](https://infinite8looper.github.io/rook-meridian/previews/strider-haven.webp?capture=84142f386b10bbf8)

![Strider offering Rook a commission at the Copper Reach canteen](https://infinite8looper.github.io/rook-meridian/previews/strider-offer.webp?capture=d983d85bc0f555f4)

After Strider leaves, Kade marks the rendezvous on the table chart. Turning a phone upright gives the group its own portrait framing. [Portrait view of the offer](https://infinite8looper.github.io/rook-meridian/previews/strider-offer-portrait.webp?capture=11cec8b4057b9a48)

![Kade pointing out the rendezvous beside Strider’s empty chair](https://infinite8looper.github.io/rook-meridian/previews/copper-rendezvous-chart.webp?capture=31c032c352eeb751)

Fly around Copper Reach to meet **Greyfin**, **Downriver** and **Mercer** and their three fighter escorts. Ward calls within 10 km of Greyfin. Inside 1 km, Strider opens his private channel to explain why the yard has recalled his squadron. When Pale Reach calls for help, select Greyfin and press **F4** to take the slot astern, or fly ahead and engage while the cruisers cross the ice. Gunboats and fighters are already engaging the station guard. Their twin Kiln plasma batteries turn and fire from the deck. Four fitting classes of the Kiln are available from equipment dealers. A second flight of four bombers approaches from roughly six kilometres out. You can intercept the bombers or shoot down their torpedoes. Keeping the guard ship and all three cruisers afloat earns the full contract payment. The rescue crews give their report in space. Follow Greyfin to see the surviving ships form up for repairs, or request a berth behind Kade. The Navy, Security and Police record the rescue on your service record. Earn another 7,000 credits in net worth to hear from Kade on Hearth.

![Rook joining the three cruisers and fighter screen beyond Copper Reach](https://infinite8looper.github.io/rook-meridian/previews/strider-squadron.webp?capture=059036bdaf008af7)

**Out of Concord** begins with independent flight. At rank 7, Kade asks you to return to Hearth. When she finishes her transmission, the HUD marks your route. On the landing apron, Kade shows you a private flight plan to trace Greyfin. The proposed fee is 7,000 credits. You can sign, or decline and take independent work. Kade has news from the berth office when you return. A lift mechanic named Kez Marr finds you beside your ship. What you ask him determines what you can show Doctor Van Esch later.

![Kade’s private flight plan on the Hearth apron](https://infinite8looper.github.io/rook-meridian/previews/hearth-flight-plan.webp?capture=c56d5b1cf63978e5)

![Kez Marr showing Rook the stone he carried off Haven](https://infinite8looper.github.io/rook-meridian/previews/kez-marr.webp?capture=f6542cb9e1c2bd92)

[Kez at the ship’s ladder in portrait view](https://infinite8looper.github.io/rook-meridian/previews/kez-at-the-ladder.webp?capture=b3b43c7a67e5371c)

Two cruisers screen Hearth’s orbital lanes, with the **Resolute** beyond them. Take Kade’s wing with **F4** or fly ahead to scout. She turns back when the first cruiser closes to two kilometres. Watch above the battleship for Greyfin and listen for Ward before committing to a run. When the Resolute orders its crew to abandon ship, you can recover its lifeboats with **B** and take the survivors to Beckford.

Once the ring opens, take the academy lane with Ward and Kade. Twelve fighters are waiting at the far end. Larch Four crosses the patrol’s bows and Five covers her blind side. You can take the opening they make, or stay close and draw fire long enough for them to break away. Knock out two fighters from the same patrol and its reserve launches. **F4** on Kade carries you across both lanes in formation. **F3** on the marked ring lets you lead the escape yourself.

![Academy Red fighters over the interchange as Ward reports twelve contacts on the cockpit radio](https://infinite8looper.github.io/rook-meridian/previews/academy-rearguard.webp?capture=43351aac743b0344)

![The Resolute over Hearth as Ward arrives with the relief formation](https://infinite8looper.github.io/rook-meridian/previews/hearth-blockade.webp?capture=15804e41577ece8d)

[Patrol flyby over the orbital ring](https://infinite8looper.github.io/rook-meridian/previews/hearth-patrol-flyby.webp?capture=2f2021fca8dea81d) · [First cruiser screen above Hearth](https://infinite8looper.github.io/rook-meridian/previews/hearth-cruiser-screen.webp?capture=29657a76738bc3f8)

At the academy, cross 3.42 km between lane entrances. Seven rings carry you 45 km into Cresset. Select the outer dust fix and press **F2** to follow three navigation marks through the clouds. Visibility opens from one kilometre to five near **Beckford Research Station**. Select the station and press **F3** for its berth. Kade identifies both ships on the private channel and Van Esch clears them to the lower collar. Van Esch once ran a fuel-collection experiment here. He still keeps the crew’s cups above his workbench. The Navy bulletin reaches him while you are in the room. [Beckford from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/beckford-approach.webp?capture=f094e89faec9d97e)

Van Esch keeps an optical bench beside the collector window. Turn the stone under its lamp to enter Rook’s observation in the notebook. [Watch the laboratory examination](https://infinite8looper.github.io/rook-meridian/previews/beckford-stone-examination.mp4?capture=eb2296a3193ff4ff) · [Examine Kez’s stone at the bench](https://infinite8looper.github.io/rook-meridian/previews/beckford-optical-bench.webp?capture=e8a6c36d0ec3536c)

![Van Esch examining Kez’s stone in the collection laboratory](https://infinite8looper.github.io/rook-meridian/previews/beckford-examination.webp?capture=565da4102c5e236e)

Six inspection fighters are waiting outside Beckford. Behind them, the **Inquest** brings two sister cruisers and twelve more fighters through the dust. Take Kade’s wing with **F4**, or fly cover while she tries to reach Van Esch. Watch the collectors when the Inquest opens fire. Van Esch has time for one last call after her second shell hits.

![The inspection flight closes on Beckford as Shear One demands the docking register](https://infinite8looper.github.io/rook-meridian/previews/beckford-inspection.webp?capture=4e0eb44e2301ff49)

You can leave either camera shot with **Esc**. Stay within six kilometres of Kade until the station breaks apart. If you reach the wreck, **B** recovers a log you can carry to Greyhaven. Follow Kade past the first buoy and listen for the gate figures. Select the Wayfarer gate and press **F3** to cross behind her. [Beckford’s pressure hull under fire](https://infinite8looper.github.io/rook-meridian/previews/beckford-broadside.webp?capture=38070e50f33e7725)

![Writ Seven and the other warrant pilots intercepting Rook in Wayfarer](https://infinite8looper.github.io/rook-meridian/previews/wayfarer-warrant.webp?capture=b5fea4729a869d06)

From the survey gate, **Slate Anchor** is 20.22 km across Wayfarer. The five-ring eastern trade lane links its traffic to Sunward. Six rings carry freighters out toward Ironmere. A kilometre past the gate, four pairs of warrant pilots start closing on you. Writ Seven hails at two kilometres. Stay near Kade. Three of the hunters have orders to take out your engines, and Mair Vale’s four cutters have to fly to you before they can help.

After the fight, select Mair and press **F4** to fly to **Lantern Anchor** in formation, or request your own approach with **F3**. Listen for Kade to sight the hoist and Mair to clear the lower collar. The lookout flashes once for each returning ship. Inside two kilometres, tap the cockpit’s amber signal lamp, press **]**, or use **Nav → Signal lamp** to answer. Watch for her long flash and look for Rook’s entry in the notebook. In the repair bay, Kade and Mair work on a bent ejector seat while the traffic desk counts the surviving ships. You can repair, trade and change equipment before taking off again.

If you stay outside after Kade docks, the berth offer expires and she launches to meet you. On departure, four Directorate heavies come in high over the mine. The lead fighter targets the comms gallery. Intercept it before its fifth hit to keep the gallery intact. The traffic desk calls out enemy losses and dispatches up to six boats from the lower collar. When the last heavy goes down, listen for the two exit fixes. Kade takes Scholar’s Reach. Your course leads to Greyhaven. [The gallery under fire](https://infinite8looper.github.io/rook-meridian/previews/lantern-gallery-fire.webp?capture=abd321cf77795a51)

Lantern Anchor is cut into the ice. Look for the ore lift above the paired galleries and approach the working collar beneath it. Visibility falls to two kilometres in the western cloud. After you discover the station, you can rotate its model in Rook’s notebook to inspect the mine face and collar. [Lantern Anchor from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/lantern-ice-berth.webp?capture=72dd8924b43d0be7)

![Kade and Mair at the repair press aboard Lantern Anchor](https://infinite8looper.github.io/rook-meridian/previews/lantern-repair.webp?capture=b9670a0bce50ac2b)

In Mair’s workshop, choose **Inspect seat press** to watch the bent runner, socket and gauge from the bench. Three sets of five ratchet pulls bring the runner to gauge while Kade supports the clamp. At the traffic desk, the lookout checks the return tally against her signal board. Return to Mair to continue the conversation. [Visit the lookout](https://infinite8looper.github.io/rook-meridian/previews/lantern-traffic-desk.webp?capture=3644009ee486de24) · [Watch Mair and Kade repair the seat](https://infinite8looper.github.io/rook-meridian/previews/lantern-seat-repair.mp4?capture=75b4c73eacecc7c7) · [The seat press under load](https://infinite8looper.github.io/rook-meridian/previews/lantern-press-gauge.webp?capture=f84cc186c4576bc6)

The Wayfarer hole opens 24 km from **Greyhaven’s landing ring**. Kade calls as you leave the eastern smog, then again within five kilometres of the orbital district. The planet has a 48 km radius. Five commercial lanes cross the system through 45 physical rings. On longer journeys, select Greyhaven on the local chart and choose **Plot best path**. From the Drift-31 gate, taking two lanes cut the 109 km trip from 209 seconds to 88 in a flight test.

| Kade clears the approach from Wayfarer | Greyhaven from the Highfell lane |
| --- | --- |
| ![Greyhaven’s industrial coastline from Rook’s cockpit during Kade’s clearance call](https://infinite8looper.github.io/rook-meridian/previews/greyhaven-approach.webp?capture=c01cf1cbb1e7e5be) | ![Orbital machinery and Greyhaven’s horizon as the Highfell lane reaches the planet](https://infinite8looper.github.io/rook-meridian/previews/greyhaven-orbital-lane.webp?capture=1019d7e9cc8cd9bc) |

Visit Tobin’s equipment counter to collect the 25,000 credits he kept for Rook. You can tell him about Van Esch or ask for a moment, then spend the money in his shop or keep it. When he passes the old tool tin, choose **Examine the tool tin**, release the hasp and lift the tray. The number on the first work order is still 001. Leaving the counter closes the chapter. Kade has a new lead when you reach rank 9. [Watch Tobin pass the tin to Rook](https://infinite8looper.github.io/rook-meridian/previews/tobin-tool-tin.mp4?capture=a0bcaf6875d00de2) · [Inside Rook’s apprentice tin](https://infinite8looper.github.io/rook-meridian/previews/tobin-apprentice-wages.webp?capture=5a6158f11ea0f0be)

![Tobin asking Rook why he waited so long to come home](https://infinite8looper.github.io/rook-meridian/previews/tobin-reunion.webp?capture=4a678034ed24ed79)

### Searching for Quill

At rank 9, Kade radios you in space. When she signs off, your chart plots a course to **Scholar’s Reach** through public gates and any shortcuts you have discovered. In the university bar she has kept a third chair free. The search for Quill pays no fee. You can join her at the table, come straight back, or fly other jobs while she waits.

![Kade offering Rook the unpaid search for Quill at the university table](https://infinite8looper.github.io/rook-meridian/previews/university-offer.webp?capture=a6e1ce02189f0888)

When Voss arrives, he believes you handle research grants. You can ask him how he got the burnt freight docket, or why he still feels responsible for bringing Doctor Senet home. Kade remembers which question you asked on the flight to Golden Anchor.

![Voss turning over his docket while Kade waits for Rook’s question](https://infinite8looper.github.io/rook-meridian/previews/voss-interview.webp?capture=d269d2d099edb2b0)

Kade takes the first lane beside the university research yards. Eight rings carry you 51.8 km to **Amber Crossing Command**. Its watch asks where you are bound. After Kade answers and the patrol clears you, take the seven-ring lane to the Rift border. The ice thickens around the last rings. Kade leaves formation and flies through the gate herself.

![The battleship calling Rook and Kade as they emerge from the university trade lane](https://infinite8looper.github.io/rook-meridian/previews/scholars-border-patrol.webp?capture=5a306e64f302e75f)

![The Waylark approaching the Rift gate through the blue border ice](https://infinite8looper.github.io/rook-meridian/previews/scholars-border-ice.webp?capture=667ac0f55b9dd046)

The watch at Amber Crossing has no confirmed Directorate contacts in Rift-3. At **Glass Anchor**, the traffic desk orders commercial ships into port. Kade identifies the supplies for the excavation and asks how far the patrols fly. When the exchange ends, she sends the landing coordinates to your chart.

![Glass Anchor holding commercial traffic while Kade calls from the university flight](https://infinite8looper.github.io/rook-meridian/previews/glass-anchor-hold.webp?capture=0aefa3b64cba0174)

Four rings carry you 22.5 km into Glass Anchor. Beyond the station, Kade reads the handwriting on Voss’s docket and tries to raise the excavation. Three kilometres from the landing ring, four Directorate fighters appear against the planet. You can follow their decloak on the exterior camera or return to your cockpit. If you lose the fight, the flight recorder can take you back to Kade’s landing fix.

![Four Directorate fighters emerging above Golden Anchor’s orbital landing ring](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-decloak.webp?capture=2856ca3ef22053b9)

Once the sky is clear, follow Kade below the cloud deck in your own ship. A reflection on the ridge can lead you astray. The weaker return takes you to a receiving shed under the rock. Someone has left a kettle on. Deeper in the cut you can hear someone working.

![Rook and Kade descending between the sandstone banks toward the receiving shed](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-canyon.webp?capture=e37c4a5923f6732c)

![Rook and Kade parked beside the core drill and conservation room beneath Golden Anchor’s sandstone shelf](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-landing-shelf.webp?capture=b443df5dc710e2af)

![Senet’s field log, core samples and kettle on the workbench at Golden Anchor](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-workbench.webp?capture=55e36d35edd7ea51)

![Choosing which canyon reflection to follow on the descent to Golden Anchor](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-descent.webp?capture=171542022aba7bb0)

![Senet showing Rook and Kade where the inscription changed hands](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-dig.webp?capture=948251fc4282649e)

Show Senet what you brought from Hearth. Lower her work light and turn the two panels to pick out a cut that another hand corrected. Rook sketches the panels in his field notebook, where you can turn them over again later.

![The panels on their work stand during inspection](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-panels.webp?capture=c1ec7e94a85828fa)

Nell Ives hears twelve drives on the repeater. Senet gives the crew her seats, and Nell brings the panels to Rook’s hatch. The rack clips to the service rails even if your trading hold is full. Wait for the last worker to answer the roll call, then take Senet’s freighter into the ice.

![Nell and Senet with the panel rack at the evacuation pad](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-loading.webp?capture=017c5d10f8258dc2)

The launch briefing shows Golden Anchor’s position on the Rift-3 chart. Two seconds outside the port, the collar comes apart. You can watch the breakup or take the helm immediately. Two gunboats and a cruiser pursue your ship while fighters split off after Kade and Senet. If the escape goes wrong, retry from launch with the crew and panels aboard.

![The orbital collar breaking apart beside Golden Anchor](https://infinite8looper.github.io/rook-meridian/previews/golden-anchor-collar.webp?capture=8c21df41ced1c38a)

Senet knows where the ice can hide the freighter. When Kade confirms you have shaken the patrol, form up and follow her to Wick Sound. An abandoned survey station still has a working darkroom, and Senet has a reason of her own for wanting to find Quill. The flight home takes you through two jump holes. Tobin keeps a room for her while she works on the prints.

![Rook bringing the field print to Wick Sound’s light table](https://infinite8looper.github.io/rook-meridian/previews/wick-darkroom.webp?capture=734d54c2b8532c2a)

Take the print from the light table to the observation gallery. Through the glass you can see the Rift star, station traffic and the two ships that brought the dig crew in. When Kade hears more engines, tap the receiver to listen. Carry the print back to the launch deck and board your own ship.

| Senet at the observation window | Your ship on Wick Sound’s deck |
| --- | --- |
| ![Senet recalling her childhood at the live observation window](https://infinite8looper.github.io/rook-meridian/previews/wick-observation.webp?capture=6fd1943631f60e1f) | ![Rook’s fitted ship at the outer hatch](https://infinite8looper.github.io/rook-meridian/previews/wick-launch-deck.webp?capture=d7c942a78756f05a) |

The gunboat opens fire as you clear the deck. The gallery and aerial go first. Watch from the perimeter camera or take the helm to engage the fighters. A flight-recorder checkpoint at launch lets you try the sortie again with the field print, panels and crew aboard.

![The service apron and observation gallery under fire during the station breakup](https://infinite8looper.github.io/rook-meridian/previews/wick-breakup.webp?capture=b9626169077aaee1)

Follow Kade through the ice while Senet asks why you came looking for her. She marks the mouth of the passage when you come within 2.5 km. On the far side, take the lead toward Amber Crossing. Two ships appear off your starboard side. Voll says her own squadron fired on her when she refused an order. Senet recognizes her voice from Wick Sound.

![Two Directorate ships breaking radio silence near Amber Crossing](https://infinite8looper.github.io/rook-meridian/previews/amber-crossing-hail.webp?capture=cdbe99e5bdffa4c8)

Approach the battleship with Voll. The flight recorder sets a retry point 12 km out. Voll’s two ships slip past the battleship’s screen. The exterior camera follows their three pairs of torpedoes toward the armored hull. Its deck guns turn toward the pilots as they break cloak. You can return to your own ship’s view at any time.

Voll’s approach gives the examiner time to demand Senet’s panels. Watch the tower and bow separate after the torpedo hits. Five more fighters arrive off Rook’s wing as the flagship goes down.

![The Margravine breaking apart during Voll’s torpedo run](https://infinite8looper.github.io/rook-meridian/previews/margravine-breakup.webp?capture=78c73c556b497773)

![Voll’s torpedo spread approaching the gun batteries aboard the Margravine](https://infinite8looper.github.io/rook-meridian/previews/voll-torpedo-run.webp?capture=ecf277c46609aecf)

On the Greyhaven side of the hole, Voll turns toward the Crown patrol while Senet asks who raised Rook. Fly to relay three and take the planet-bound lane with Kade, or approach Greyhaven’s orbital ring under your own power. At the equipment shop, Senet checks the rainy service yard while Tobin finds room for the crew. [Portrait gameplay capture](https://infinite8looper.github.io/rook-meridian/previews/tobin-back-door-phone.webp?capture=f53cb95e7f792056)

![Senet checking the service yard from Tobin’s back entrance](https://infinite8looper.github.io/rook-meridian/previews/tobin-back-door.webp?capture=4986d7f002cdb717)

Senet wheels Nell’s panels in through the service entrance. Turn the rack under the bench lamps to find the extra cut inside the third crescent. Sign it over and watch Senet put her name on the docket. Tobin lends Kade Rook’s old field coat while she stays behind to trace Quill.

![The excavation rack on Tobin’s workbench before Senet signs the receipt](https://infinite8looper.github.io/rook-meridian/previews/tobin-panel-receipt.webp?capture=e66f62ce946584e7)

![Senet writing the custody receipt for Nell’s finds](https://infinite8looper.github.io/rook-meridian/previews/tobin-senet-signature.webp?capture=8fce1516632b5717)

### Hollis’s Wager

Earning 16,000 credits in net worth after Tobin’s workshop unlocks rank 11. Kade traces an old passenger to **Greenwater**. If you qualify at a port, launch and listen for her call. When she signs off, your HUD marks the first leg to the Wager. A pilot who earns the rank in flight gets the course with the call. Fly to the **Battleship Wager** and ask the bartender for Denny Hollis. On the observation deck, ask about his stopped watch or about the last fare Professor Quill paid. Hollis will give you a name if you beat him. You can leave his offer on the table and come back when you have a ship you like.

![The bartender announces the race as a gold racer clears the Wager ring](https://infinite8looper.github.io/rook-meridian/previews/wager-announcement.webp?capture=35541b50791fc15f)

![Hollis’s written terms for the race and Quill’s return to Greyhaven](https://infinite8looper.github.io/rook-meridian/previews/wager-terms.webp?capture=394b79823b7e6649)

![Hollis waiting for Rook’s question on the Wager observation deck](https://infinite8looper.github.io/rook-meridian/previews/hollis-wager.webp?capture=637853e2c07f1ebc)

Go To brings you to the Wager’s starboard approach. Request docking to enter beneath the observation windows. From the landing deck or Hollis’s table, you can walk to the windows overlooking the starting grid, first gate and finish line.

| Approaching in a Bale freighter | Looking out over the finish line |
| --- | --- |
| ![Bale lining up with the Wager’s starboard shutters](https://infinite8looper.github.io/rook-meridian/previews/wager-starboard.webp?capture=1e22620f14047738) | ![The Greenwater finish ring seen through the Wager’s brass-framed windows](https://infinite8looper.github.io/rook-meridian/previews/wager-finish-window.webp?capture=b5e7ba25c2e38a32) |

The **Founders’ circuit** starts nearly six kilometres from the Wager. Follow the 20.53 km course through 21 physical rings. The first ring doubles as the finish. Race control limits the ships to 300 m/s. Hollis follows the bends and lifts off cruise on the back turn. Leading him into the firing range can bring seven old gun platforms to life. You can enter the **36.83 km long circuit** from the landing deck before launch. It has 22 separate rings and allows full cruise speed.

On launch, the flight computer takes you to the grid with Hollis on your wing. Four voices carry over the gallery radio. Choose **Return to flight** to take the helm. An early crossing earns a recall. A second costs you the heat. Once you acknowledge the start signal, each crossing gives you thirty seconds to reach the next gate. Hollis can send two range fighters after you if you beat him to a firing mark.

| Leaving the Wager in formation | Taking the start |
| --- | --- |
| ![Hollis and Rook on the way to the Greenwater grid](https://infinite8looper.github.io/rook-meridian/previews/wager-formation.webp?capture=a576880f4a767693) | ![First-heat pilot briefing at the Greenwater start line](https://infinite8looper.github.io/rook-meridian/previews/wager-start-signal.webp?capture=b1d510b9ab39f2bf) |

![Rook and Hollis crossing the Founders’ circuit in Greenwater](https://infinite8looper.github.io/rook-meridian/previews/wager-founders-circuit.webp?capture=6afd07acb5d9e23d)

Bring your ship alongside Hollis on the grid. The starting ship can win either race. Start turning before you clear each ring to keep your speed through the bends. The gallery settles its bets after the flag. Hollis flies back to the Wager ahead of you. Request Dock on the carrier to follow him in. When he calls from the shutters, the crew brings your ship down to the landing deck for his side of the bargain.

If Hollis takes the first flag, race control marks an outside turn for the flight back. Go To flies both legs for you. Select **Return to flight** to take the helm yourself. The second heat has a shorter countdown. Crossing before its signal closes your entry. Losing both heats lets you retry from the signed flight deck with your original supplies.

![Hollis flying back to the starting grid between heats](https://infinite8looper.github.io/rook-meridian/previews/wager-flyback.webp?capture=4ab6129978cf4222)

![Race control follows Rook and Hollis across the finish line](https://infinite8looper.github.io/rook-meridian/previews/wager-flag.webp?capture=d1ef5b98ad8ee264)

![Rook approaching gate sixteen in the Greenwater copper tailings](https://infinite8looper.github.io/rook-meridian/previews/wager-circuit.webp?capture=8130d1fb3a66fff6)

Switch to the chase camera to see the lamps sweep around the active timing gate. The copper seams and broken faces on the mine spoil follow the same shapes the ship can hit. The observation windows overlook the same green dust field.

![Chase camera behind Rook as Hollis clears a lit Greenwater timing gate](https://infinite8looper.github.io/rook-meridian/previews/wager-timing-heads.webp?capture=b0aeb23ebd981642)

On the landing deck, Hollis unfolds an old shift map. Copy it into Rook’s notebook to keep the four fixes and the mine’s model. In Greenwater, select a fix in the notebook to mark it on the navmap.

![Hollis handing Rook the Bellwether approach chart beside his ship](https://infinite8looper.github.io/rook-meridian/previews/hollis-shift-map.webp?capture=98135268517e54ed)

On the surveyed approach, **Go To** picks up the old lane fix 5.8 km from the Wager. Three broken copper coils lead toward Bellwether. You can also fly straight there. The watch hails any ship within 6 km of the mine. For the longer route, unfold Hollis’s chart and choose **Plot the outer five-ring lane** before you copy it. Fly each opening toward the ore tip, then turn at the blue channel light.

![A Waylark passing the torn rails of the first ore coil](https://infinite8looper.github.io/rook-meridian/previews/bellwether-broken-coil.webp?capture=3da0987bbf1a906c)

Four mine-watch fighters answer the hail. The Directorate gunboat and its four heavy escorts hold fire while Pike talks to them. At **Bellwether Mine**, a gunboat demands that Orla Pike surrender her passenger. Get it off the pressure doors before you ask to land. Quill has already had two visitors who claimed to know him. Rook can describe Senet’s field print, or produce the lift receipt if he kept it on Hearth. Quill insists on bringing his instruments, his transport and the people who hid him.

![Quill challenging Rook to prove that Senet sent him](https://infinite8looper.github.io/rook-meridian/previews/bellwether-interrogation.webp?capture=b0182570b76e9f18)

When Bellwether gives clearance, the surviving watch pilots regroup a kilometre off the mine. They hold for twenty seconds before returning to the freight berth one by one. You can land first and watch the same ships come in through the weighhouse window. Open Bellwether in Rook’s notebook to read Pike’s shift roll and see who made it back.

![A surviving mine-watch fighter returning to Bellwether’s freight berth](https://infinite8looper.github.io/rook-meridian/previews/bellwether-watch-landing.webp?capture=4c6f3c86da487128)

On touchdown, Pike takes you to meet Quill. The conversation plays through until Rook chooses what proof to show him. You can advance each recorded line yourself. Back on the loading apron, visit the weighhouse to watch the ore skips or look down on the freight berth. Once Quill agrees to leave, the *Long Measure* takes the first clearance. You can watch it clear the doors before launching to join it.

| Landing at Bellwether | Quill leaving with his instruments |
| --- | --- |
| ![The Bale turning into Bellwether’s illuminated pressure lock](https://infinite8looper.github.io/rook-meridian/previews/bellwether-pressure-lock.webp?capture=b26402e4cd01a9c1) | ![The Long Measure crossing the apron outside the weighhouse](https://infinite8looper.github.io/rook-meridian/previews/bellwether-freight-launch.webp?capture=5f41b1df5ca46b94) |

On Hollis’s surveyed route, Quill hails you nine seconds after launch. Close to **500 m** and listen for Pike to hand you the lead. The three escorts form up on the *Long Measure*. When the gunboat knocks out Quill’s cruise drive, you can see him turn away under main power. The second interception starts **3.2 km** from the Greyhaven hole. Three fighters arrive three seconds apart. Bring Quill within **1 km** of the hole to jump together.

![Quill’s survey transport and its dish outside the Bellwether loading gear, seen from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/quill-convoy-rendezvous.webp?capture=6fdf2f6a0322ea23)

Six seconds into the ambush, Pike breaks toward the gunboat. Her wingmen cover the *Long Measure*. Destroying the gunboat gets Quill’s cruise pump back, but he stays on evasive thrust until the escorts call the flight clear.

![The Long Measure evading the Directorate gunboat as fighters and gunfire cross the cockpit view](https://infinite8looper.github.io/rook-meridian/previews/quill-gunboat-ambush.webp?capture=b476a078f1edeb07)

On the Greyhaven side, stay with Quill until he calls the approach lane. On the way in he remembers Senet’s upstairs window and the letters he kept in his map drawer. Your landing clearance comes when you reach the final relay. The watch has its own flight to finish. Quill thanks the surviving escorts over the radio, then holds 800 m off the planetary ring while they take the lane back toward Bellwether. Landing pays 7,000 credits. Tobin is waiting in his shop.

![Quill’s transport and Bellwether’s escort at the last Greyhaven relay before their courses diverge](https://infinite8looper.github.io/rook-meridian/previews/quill-greyhaven-release.webp?capture=2c7ddde650fa4797)


Escort Quill’s *Long Measure* and the mine watch through both interceptions. If a pilot dies, the survivors carry that news to Greyhaven. In Tobin’s shop, Senet finally gets to ask why Quill let her believe he was dead. Tobin has to decide whom he’ll let through his own front door.

![Senet confronting Quill about his disappearance](https://infinite8looper.github.io/rook-meridian/previews/quill-reunion.webp?capture=27ecbcf60616ce7d)

![Tobin keeping two Directorate officials outside the workshop](https://infinite8looper.github.io/rook-meridian/previews/tobin-inquiry.webp?capture=4cfbc2a5331bfb2f)

The Wager’s ship dealer sells the **Mainspring** that Hollis flies, a two-engine racer with two gun mounts and a small hold. The **Sounder** is the survey transport Quill calls the *Long Measure*. Its instrument boom, receiver and armored cargo deck are visible in flight and in the dealer. You can buy one at Bellwether or on Greyhaven. The Wager sells the **Gatekeeper** shield projector and the **Parting Saw**, a twin-beam ore cutter. An abandoned survey ship near the ore tip still carries its pilot’s Transit Plate.

| Mainspring at the Wager | Sounder on Greyhaven |
| --- | --- |
| ![The Mainspring’s widely spaced engines and racing fins in the ship dealer](https://infinite8looper.github.io/rook-meridian/previews/mainspring-dealer.webp?capture=fcad1b6fbaf4d9dc) | ![The Sounder’s ring receiver on its port-side instrument boom](https://infinite8looper.github.io/rook-meridian/previews/sounder-dealer.webp?capture=1657e65823b7d3ef) |

### Krell’s Refuge

Kade leads the science transports out of Greyhaven. Stay on her wing and watch the empty space ahead as two examiners drop their cloaks. Their warrant plays over the radio before weapons go live. When one breaks contact, Senet can still see his wake. Kade gives you the Cobalt Crossing lane after he slips away.

![Two Directorate examiners revealing themselves ahead of Kade’s flight over Greyhaven](https://infinite8looper.github.io/rook-meridian/previews/greyhaven-examiners.webp?capture=ee445aac0c700ada)

At Cobalt Crossing, the station watch spots four fighters riding in on the gate line. Quill and Senet are still coming up behind you on the planetary line. Protect both transports until the watch clears the outbound relay.

![A Directorate interceptor emerging at Cobalt Crossing’s gate-line relay](https://infinite8looper.github.io/rook-meridian/previews/cobalt-inbound-wing.webp?capture=b653a43a1d283aa6)


The Drift gate has its own blockade. Three fighters guard the cruiser while three strafe Silver Crossing Station. Drawing a fighter off the freight gallery buys the station crew time. Tobin and his tug crews ride in on the last relay. After the fight you can dock at Silver Crossing for repairs or take the transports straight through the gate.

![Silver Crossing’s damaged freight gallery under fire during the Drift gate blockade](https://infinite8looper.github.io/rook-meridian/previews/silver-crossing-gallery.webp?capture=3010c67713342ebf)

Kade asks Rook to take the other wing as Quill and Senet leave Greyhaven in separate ships. You can finish business at the port before accepting. Tobin stays behind. Choose what to ask him to do with the shop key, and listen for his answer when the Sunday tug crews arrive at the blockaded gate.

At Cedar Hollow, Tobin hails the old pump watch. Watch the lamps on the outbound line as the battleship Fallow and her pickets come out of cloak. Tobin’s tugs stay behind. His work lights mark the unfinished frame at A8. Give the science boats first use of the next coil, then cover their escape with Tobin.

![The Fallow breaking cloak near Cedar Hollow’s outbound relay](https://infinite8looper.github.io/rook-meridian/previews/cedar-fallow-reveal.webp?capture=98d3ed4e6e7f2834)

When the squadron clears the Drift-29 hole, **Juniper Hollow** is 14.5 km away. The relay comes into view behind its mining-channel lights. Request docking and watch Long Measure enter the receiving gallery ahead of you. Inside, the operator remembers the last message Quill sent his father. Choose whose evidence she should put on the wire to reach Krell.

![Quill’s Long Measure approaching the receiving gallery while Rook waits on docking clearance](https://infinite8looper.github.io/rook-meridian/previews/juniper-hollow-berth.webp?capture=2bc7a6dfcfb79920)

![Quill asking the operator at Juniper Hollow to send a private message](https://infinite8looper.github.io/rook-meridian/previews/juniper-relay.webp?capture=93bd3e358054c206)

On departure, Quill’s reply depends on the evidence you gave the operator. Tobin takes Sunday Best back through the Drift-31 gate. Fly 20 km with the scientists to the transmitted coordinates. The *Sundial* appears first. Look along her flanks as three cruisers, two gunboats and six fighters become visible.

| The *Sundial* breaking cloak | Shear’s torpedo run |
| --- | --- |
| ![The Sundial’s hull emerging through its violet cloak](https://infinite8looper.github.io/rook-meridian/previews/sundial-clearing.webp?capture=4ce8ee9256f2ce6d) | ![A torpedo leaving Shear flight for the battleship’s port quarter](https://infinite8looper.github.io/rook-meridian/previews/shear-torpedo-run.webp?capture=e5c92b850bdd854e) |

Shear wing answers with the same signal you used at Juniper Hollow. Watch their rails empty on the torpedo run, or use **Return to flight** to stay in your cockpit. When the plate ruptures, Quill and Senet run beneath the fleet. Help Kade and Shear clear the escorts, find the science ships at their second fix, and bring them through the Drift-23 hole. At Verdant Gate, a photograph gets Quill past the colonel’s guard. In the chart room, ask Krell about the missing surveyors or the pilots who helped them.

| Shear flight attacking the *Sundial* | Rook questioning Krell |
| --- | --- |
| ![Shear One on the scientists’ escort flight](https://infinite8looper.github.io/rook-meridian/previews/shear-escort.webp?capture=acca2a49ce6dc26d) | ![Krell showing his records to the scientists and pilots](https://infinite8looper.github.io/rook-meridian/previews/krell-chart-room.webp?capture=83343ba477cfda16) |

| The Drift-23 basalt belt | Verdant Gate’s landing gallery |
| --- | --- |
| ![Cockpit view across the greenstone belt on approach to Verdant Gate](https://infinite8looper.github.io/rook-meridian/previews/verdant-basalt-approach.webp?capture=3360bdf1cf48f785) | ![The colony’s terraced galleries and docking mouth cut into an asteroid](https://infinite8looper.github.io/rook-meridian/previews/verdant-landing-gallery.webp?capture=00de9211bee13064) |

Shear brings the surviving ships through the hole with their battle damage. The three lookouts challenge the convoy 4.5 km from the colony. After the watch clears the landing, follow Long Measure into the rock. Krell meets you on the landing line. His chart room opens from the bar. On the flight out, Quill can reach your radio again 7 km from the Azure Coast hole. Shear turns home there and Kade stays with you.

Kade knows the way home. From the Drift-23 hole, join the factory lane halfway along its route, watch for Vesper’s rings out the left window, and change lanes at Willow Landing. Kade reads the tide boards her father taught her to recognize. Take the harbour line to the orbital ring, 121 km along the ferry route from the hole, and find Lord Hasumi at the bar. The dispatch pays 4,000 credits. Independent work resumes while he traces the museum case.

| Vesper from the factory lane | The Azure Coast orbital ring |
| --- | --- |
| ![Flying past Vesper and its ice rings on the way to Willow Landing](https://infinite8looper.github.io/rook-meridian/previews/vesper-ferry-lane.webp?capture=d9ba4b6ed5f44fc5) | ![Kade calls the harbour as the orbital landing ring appears through the cockpit glass](https://infinite8looper.github.io/rook-meridian/previews/azure-harbour-ring.webp?capture=3a9c5d525bb72178) |

There are people worth going back for, too. Visit the bar or concourse at **Greyhaven**, **Juniper Hollow**, and **Verdant Gate**. Tobin remembers what you told him. Anja kept a recording for Quill. Senet has one more letter to write. You can visit them while carrying a contract, and the game remembers where you left each conversation.

Tobin flies a **Capstan** tug. Greyhaven and the frontier yards sell the same hull. Its twin tow forks, raised wheelhouse and winch are visible in the dealer and in flight. The short-range **Towline Arc** sheds shields quickly. The **Shear Repeater** fires fast particle rounds across a capital ship’s flank.

![A Capstan tug on the Greyhaven dealer’s turntable](https://infinite8looper.github.io/rook-meridian/previews/capstan-dealer.webp?capture=168fe4af7ce02295)

### The Glass Heron

At pilot rank 14, Kade invites Rook to the noodle counter below arrivals at **Slate Landing**. Onda brings the time card from his last shift at Quiet Landing. His old colleagues can get Kade aboard the governor’s transport, but they need somebody outside watching the pressure bridge. The course from Azure Coast crosses the Hoshin gate, passes through two relay junctions, and ends under the windows of the freight concourse. Look for the icy moon alongside the green giant on approach. If you defer, Onda checks back with the night watch about the warning signal or the roll call you requested.

| Coming off the line at Slate Landing | Freight concourse above arrivals |
| --- | --- |
| ![The approach to Slate Landing through the pilot’s windshield](https://infinite8looper.github.io/rook-meridian/previews/hoshin-factory-flight.webp?capture=9754341b815272dc) | ![The freight trolley below the glazed concourse and two tall heat exchangers](https://infinite8looper.github.io/rook-meridian/previews/slate-freight-concourse.webp?capture=4cb23824616a589e) |

![Rook asking Onda about the workers on the scaffolding](https://infinite8looper.github.io/rook-meridian/previews/slate-night-shift.webp?capture=2fe73e811d406d22)

Fly the eight-relay Heartwater gate line with Onda and Kade. Onda calls the turn after his fighter clears the last relay. Kaoru is on watch with two other pilots. She challenges the formation 9 km from the old freight hole. Bring the wing to its mouth and listen for clearance before crossing to Heartwater. Surviving Serpents keep their hull and shield condition through the jump.

| Heartwater gate line | Kaoru on the night-watch frequency |
| --- | --- |
| ![The Heartwater relay seen through the cockpit while Kade talks about her father](https://infinite8looper.github.io/rook-meridian/previews/serpent-gate-line.webp?capture=f902f3669dc5c489) | ![Kaoru’s fighter checking in with the Serpent wing](https://infinite8looper.github.io/rook-meridian/previews/serpent-night-wing.webp?capture=b99fc09091954614) |

Haruto picks up a fourth Serpent at the old oxygen siding. Glass Heron is 24.6 km beyond the hole. Follow Onda out of the cloud and watch for eight Directorate fighters shedding their cloaks around the transport. Scan the warning lamps or the watch clock, then silence the two gun platforms before the pressure bridge seals. During the fight, **B** recovers Masu and Iri within tractor range. Sumi remembers who came back.

![A Directorate guard coming into view as the Serpents identify the yard defences](https://infinite8looper.github.io/rook-meridian/previews/heartwater-yard-defenders.webp?capture=f1c0d6a8684f56f3)

Once Sumi clears the siding, use **Formation** to fly alongside the wheelhouse. The western hole is 43 km away. Four Directorate fighters intercept the convoy on the way. If the transport takes damage, listen to Sumi’s reports from the bridge. Bring her back to Onda and Kade for the jump.

| Alongside Glass Heron | The pursuing fighters |
| --- | --- |
| ![Flying off the transport’s wheelhouse in formation](https://infinite8looper.github.io/rook-meridian/previews/heron-wheelhouse.webp?capture=3cc970b6b2f16ec9) | ![Rook turning into the four-fighter interception](https://infinite8looper.github.io/rook-meridian/previews/heron-pursuit.webp?capture=ad418039ac4349ac) |

At Brass Spire, Miki Ito challenges the governor’s crest. Hold formation through the rock field until the receiving mast clears you to land. The port pays 10,000 credits on arrival. After you open the museum shipment, the crew recovery fund pays another 1,600 for each worker you brought home. The watch gallery overlooks the quay where Sumi unloads the ship.

| The convoy on Miki’s frequency | Brass Spire receiving doors | Sumi at the freight quay |
| --- | --- | --- |
| ![Cockpit view of Glass Heron in the outer rock field](https://infinite8looper.github.io/rook-meridian/previews/spire-watch.webp?capture=746cd4d48b096ded) | ![Approaching the receiving galleries cut into Brass Spire’s asteroid](https://infinite8looper.github.io/rook-meridian/previews/spire-rock-berth.webp?capture=f60e0c28e930776a) | ![Glass Heron seen through the freight gallery window after landing](https://infinite8looper.github.io/rook-meridian/previews/spire-quay-window.webp?capture=3832f16ff8f7abc4) |

The boarding party crosses the gangway in a sealed pressure car. Watch the bridge retract into the shipyard before Glass Heron accelerates out from under the cranes.

| Boarding party on the gangway | The Heron clearing its cradle | Kade opening the museum case |
| --- | --- | --- |
| ![Sumi’s pressure car crossing the Quiet Landing gangway](https://infinite8looper.github.io/rook-meridian/previews/yard-watch.webp?capture=73961d8145ecfd88) | ![The Glass Heron at its release berth](https://infinite8looper.github.io/rook-meridian/previews/heron-escort.webp?capture=0daf176d4bc478d2) | ![Rook and Kade inspecting the lining under a lamp at Brass Spire](https://infinite8looper.github.io/rook-meridian/previews/brass-spire-cargo.webp?capture=7053e4698f26c840) |

As Sumi’s crew boards Glass Heron, three hoists roll inboard. Each load block hangs on four ropes. A projecting gun or launcher can catch a rope where the hull itself clears. The cockpit identifies the fitting that struck it.

| Hoists above the boarding bridge | A Waylark’s launcher catching a hoist rope |
| --- | --- |
| ![The Quiet Landing yard from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/quiet-landing-yard.webp?capture=d7092ef3a4d080e0) | ![External weapons mounted on the Waylark hull](https://infinite8looper.github.io/rook-meridian/previews/external-equipment.webp?capture=cab3c7c13640368d) |

Visitors dock on the opposite side of Quiet Landing. If you request clearance between the cranes, the flight computer takes you out through the trusses before turning toward the receiving shed.

![The visitor berth at Quiet Landing](https://infinite8looper.github.io/rook-meridian/previews/quiet-landing-berth.webp?capture=c4ce210fdb94bd72)

Visit Sumi after shift at Brass Spire. If you recover the **Night Watch Punch** in Heartwater, bring her the scan. You can visit while carrying a contract. Onda sends for you when his scouts return and you reach rank 16.

The **Glasswing** carries 148 units in eight sealed freight pods. Slate Landing, Quiet Landing and Brass Spire sell the hull. Quiet Landing and Brass Spire also carry its class 5 **Docklight** amber beam turret.

![Glasswing on the Quiet Landing ship dealer’s turntable](https://infinite8looper.github.io/rook-meridian/previews/glasswing-dealer.webp?capture=bee676af3d835c21)

### The Governor’s Arch

At rank 16, return to **Brass Spire**. Onda spreads a chart on the night shift’s supper table and asks Rook to fly with him before he answers one question about Kade. The conversation remembers who received the signed inspection slip. You can take time to refit before joining him outside.

If you leave the chart on the table, Onda moves it to the end of the bar. You can return after a trade run or refit. Once you agree to go, launch and listen for his survey bearing. Select the eastern passage and use **Dock** to take your ship there. At 14 km Kade calls from Brass Spire. If you reach the aperture before Onda finishes his approach, your pilot holds there for clearance. You can disengage with **Manual flight**.

| Onda’s return offer | Kade on the yard channel |
| --- | --- |
| ![Onda beside the chart after Rook returns to the bar](https://infinite8looper.github.io/rook-meridian/previews/arch-reoffer.webp?capture=a6371f2a76acd49c) | ![Kade transmitting to Rook’s cockpit on the approach to Silent Arch](https://infinite8looper.github.io/rook-meridian/previews/arch-yard-channel.webp?capture=e3b2d3d8dce84ae6) |

Three Serpents meet Onda on the far side of the hole. Follow their bearing through the blue-green cloud to **Silver Spire**, 11 km from the passage. A detour can take you into one of four patrol areas. Each concealed flight has a heavy lead and three escorts. At the ore lift, Yae Morita reports that Takase’s departure launch is warming up. Aki and six other pilots join you. Seven heavy naval fighters intercept the strike on the way to the governor’s gallery.

| Yae’s ore lift | A hidden naval patrol breaks cover |
| --- | --- |
| ![Silver Spire’s inhabited rock and working ore hoist from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/silver-ore-lift.webp?capture=5c1c50f7f652a538) | ![A patrol reveals its ships in the Silver Spire cloud](https://infinite8looper.github.io/rook-meridian/previews/silver-hidden-watch.webp?capture=a2526b22304ca37e) |

Onda holds his wing in the cloud while seven heavy fighters close in. Stay within radio range, or turn back when he calls. Haruto brings four reserve pilots if two wingmates fall. [Cockpit view of the interception](https://infinite8looper.github.io/rook-meridian/previews/silver-cloud-intercept.webp?capture=0e26645cd330064e)

Beyond Silver Spire, the governor’s receiving gallery stands on a basalt arch. Four power feeds protect the landing lock. The roof watch overlooks the same terraces you flew past on approach. [Fortress and shield feeds](https://infinite8looper.github.io/rook-meridian/previews/cedar-roof-generators.webp?capture=09569c1c05c690df) · [View from the roof watch](https://infinite8looper.github.io/rook-meridian/previews/cedar-receiving-terrace.webp?capture=05cb3602c981d7dd)

Free pilots can dock at Silver Spire and visit the lift desk. Both windows overlook the working station. [View from the lift desk](https://infinite8looper.github.io/rook-meridian/previews/silver-lift-desk.webp?capture=d7a2f9a336d7fffb)

Approach the gallery with the surviving flight. A Jade battleship, a cruiser and a gunboat cover four separate field generators. You can go over the rim, or select **Plot lower service bore** on the HUD and fly up through the asteroid. Watch the discharge across the shaft.

| The shielded gallery | Rendezvous with Hasumi |
| --- | --- |
| ![The Serpent attack on Morning Bell over the governor’s retreat](https://infinite8looper.github.io/rook-meridian/previews/arch-scouts.webp?capture=b13ed40d6685c3d7) | ![Hasumi’s roof watch outside the receiving lock after launch](https://infinite8looper.github.io/rook-meridian/previews/arch-rendezvous.webp?capture=2ab35fdacdcdc0d6) |

Board the gallery once the field falls. In the empty receiving corridor, Onda recognizes his father’s test mark on a heating valve. You can take a photograph or remember its location. Sumi asks about it when you get back. [Onda at the valve](https://infinite8looper.github.io/rook-meridian/previews/cedar-service-tag.webp?capture=07c544be58ad4a9d) · [Portrait](https://infinite8looper.github.io/rook-meridian/previews/cedar-service-tag-portrait.webp?capture=ea2994073997c3ea) · [Landscape phone](https://infinite8looper.github.io/rook-meridian/previews/cedar-service-tag-landscape.webp?capture=0807e5efc2822fb0) · [The Folio aboard Rook’s ship](https://infinite8looper.github.io/rook-meridian/previews/cedar-folio-launch.webp?capture=97a4a21986fd45ac)

The **Meridian Folio** changes hands in the room, aboard Rook’s ship, and at the supper table after the return flight. Its custody appears in the pilot log. Sumi remembers what Rook told her when the night shift gathered again.

| The gallery’s pressure door | Back at Brass Spire |
| --- | --- |
| ![Rook carrying the Folio across the threshold](https://infinite8looper.github.io/rook-meridian/previews/arch-pressure-door.webp?capture=cbc9cec4531dd194) | ![Kade and Rook seated with Sumi beside a coat and an untouched bowl](https://infinite8looper.github.io/rook-meridian/previews/arch-empty-chair.webp?capture=b55856932258d887) |

Hasumi’s roof watch forms on you as you leave the gallery. Two Directorate gunboats and four escorts are closing on Kade at the western passage. Bring her wing home and listen for Sumi at the mast. Surviving pilots take their own ships, with their remaining hull and shields, through the hole. [The western gunboats](https://infinite8looper.github.io/rook-meridian/previews/cedar-western-gunboats.webp?capture=303b2b9a746ce949) · [The two flights circling Brass Spire](https://infinite8looper.github.io/rook-meridian/previews/spire-home-patrol.webp?capture=3b754dd6074174fd)

Brass Spire and Silver Spire sell the **Lintel** heavy strike fighter and the class 6 **Keystone** torpedo. Aki’s flight uses the same split-nose, four-mount hull you can inspect and buy. In the showroom, rotate it to see the twin coolant feeds and the gun supports on the swept wings. In flight the exhaust collars move as the drive comes up to power.

![The Lintel strike fighter in the Silver Spire showroom](https://infinite8looper.github.io/rook-meridian/previews/lintel-dealer.webp?capture=247c7a722d759550)

### The Directorate extraction · Chapter Ten

After the supper at Brass Spire, meet Hasumi and Kade in the station bar. Von Kessel reached Hasumi by phone and gave him an address. You can go straight to Eisenmark or leave the table, visit Sumi and refit. When you come back, Kade has made a second copy of the address. Take time to refit, then follow the Serpents through Veil-13. An insurance counterfoil aboard a wreck in the gas-war anchorage has a second use if you bring its passenger list back to the city.

![Hasumi offers Rook the Eisenmark address at the station bar](https://infinite8looper.github.io/rook-meridian/previews/spire-border-offer.webp?capture=6d77b0c1bee64b43)

[Return to the table for Kade’s copy](https://infinite8looper.github.io/rook-meridian/previews/spire-border-reoffer.webp?capture=cdca632948e27686)

Five strike pilots form around Rook, Hasumi and their scout on the way out of Brass Spire. You can lead or fly on Hasumi’s wing. At the Veil passage the scout breaks low and jumps first. Watch for her flash and listen for Hasumi’s clearance. [The Lintel sounding the Veil aperture](https://infinite8looper.github.io/rook-meridian/previews/veil-scout-sounding.webp?capture=c1408a58dde0efc2)

Veil-13 is a gas-mining system with two suns. Three trade lanes connect its two public gates with the gas yards. The eastern intakes run continuously. In the western wreck field, six old fighters still carry paired prototype guns. Radioactive debris and volatile oxygen pockets make salvage a hazardous trip. [Fly past a working intake](https://infinite8looper.github.io/rook-meridian/previews/veil-intake.webp?capture=508f33692182c0cc) · [Enter the war graveyard](https://infinite8looper.github.io/rook-meridian/previews/veil-war-grave.webp?capture=e0537e2adc190e82)

Hasumi’s seven ships meet two battleships, four cruisers and eight interceptors in the clearing. You can fight through the screen, break the cruiser line or take on a flagship. Each choice can bring a different reserve division through the gas. Watch for Hasumi’s recall and the scout’s final turn for home. [The Directorate division from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/veil-division.webp?capture=64a855f6a408b1bb)

Rook crosses into Eisenmark alone. Relay 50 carries him through a naval inspection wall toward the planet’s receiving ring. Hasumi’s call changes whom Rook must look for in the market below. The capital’s eight trade lines, four mining fields and two quarantined wrecks remain available after the campaign. [Fly past the receiving patrol](https://infinite8looper.github.io/rook-meridian/previews/eisenmark-receiving-patrol.webp?capture=08424bba5e44a45e)

Marta takes Tin Kettle through seven freight relays. Two battleships straddle the waterworks gate, with twelve cruisers on station. Wait for Marta to give her manifest and for Salt Wren to clear both ships before jumping. [At the gate with Tin Kettle](https://infinite8looper.github.io/rook-meridian/previews/tin-kettle-inspection.webp?capture=90b072469d92cc83)

At the Eisenmark ship dealer you can turn the Bale on its stand. Its offset bridge leaves the starboard deck clear for three removable water tanks. A service line runs along the port catwalk beside the tanks. [Inspect the Bale at the ship dealer](https://infinite8looper.github.io/rook-meridian/previews/bale-dealer.webp?capture=19cb2eafb6a448a9)

At the landing market, Greta speaks for her husband Emil. Rook can ask Emil what he’ll remember after he lets go, or take his hand back. Their freight pilot, Marta Seifert, has a manifest for pump seals and an explanation for the empty fighter beside her. Stay with her for the inspection and the two lanes past Brass Rest. Her ship, **Tin Kettle**, is a **Bale** utility freighter with two **Pilot Light** turrets. Both the hull and the turrets are available locally.

| The Vahls’ market stall | Inside Amber Rest |
| --- | --- |
| ![Greta and Emil at the scales when Rook decides how to answer the reading](https://infinite8looper.github.io/rook-meridian/previews/kessel-market.webp?capture=cef2a4df97b936f9) | ![Von Kessel with Anja beside the printing press and his shipyard drawings](https://infinite8looper.github.io/rook-meridian/previews/kessel-print.webp?capture=8ceda025815bccfb) |

In Forge Vale, Marta leads the convoy through two freight lines. At the first interchange she points out the old newspaper plant. The next stop is a locked storehouse, and the last eight kilometres to Juniper Rest are in open flight. Hasumi’s transmission comes through near the landing ring. On the next launch Otto takes Rook to defend the Amber Rest print works. Five local interceptors fly out to meet the attack. [Defense of the press quay](https://infinite8looper.github.io/rook-meridian/previews/amber-rest-defense.webp?capture=407e28cb524d2343) [Arrival from Eisenmark](https://infinite8looper.github.io/rook-meridian/previews/forge-vale-arrival.webp?capture=56553614ba37628f) · [Juniper Rest waterworks](https://infinite8looper.github.io/rook-meridian/previews/juniper-rest-waterworks.webp?capture=ce2edb8a67bf4db4) · [Amber Rest press quay](https://infinite8looper.github.io/rook-meridian/previews/amber-rest-print-quay.webp?capture=59ed901b718f8e0d)

Anja’s five press pilots wait at the survey light while Rook and Otto clear the harbour. Each pilot gets a separate time to enter the minefield. Three battleships, three cruisers and four gunboats defend the six occupied slips. [Riveter leaving the quay](https://infinite8looper.github.io/rook-meridian/previews/riveter-departure.webp?capture=3c625d5ca2f5152c) · [Flying between the survey lamps](https://infinite8looper.github.io/rook-meridian/previews/forge-survey-lamps.webp?capture=f19095bcf18134ca)

Rika, Jens, Ira, Lea and Niko are the crew from the press floor. You can hear each pilot’s call over the yard frequency. Choose any occupied prototype berth for the first strike. Your choice changes where Anja flies and which fitting towers collapse first. The exit has eleven separate lights. Across the hole, stay with Otto and watch for a second set of running lights above the battleship. Night Ferry opens its stern bay when Hasumi finishes his transmission. Its dealer sells the **Jackal Crown** for 1,100 credits before trade-in.

| The fitting slips | Night Ferry’s flight deck |
| --- | --- |
| ![An experimental battleship at the shipyard under attack](https://infinite8looper.github.io/rook-meridian/previews/kessel-strike.webp?capture=60575413c16dc664) | ![The carrier crew meeting on the flight deck after the extraction](https://infinite8looper.github.io/rook-meridian/previews/kessel-deck.webp?capture=53fb8d1280c0b024) |

![Night Ferry during Kessel’s extraction](https://infinite8looper.github.io/rook-meridian/previews/kessel-extraction.webp?capture=0ec5c7437fc554c3)

Return to the market when you can. Marta leaves a letter, and Emil remembers what Rook told him at the scales.

### The presidential rescue · Chapter Eleven

A laundry ticket reaches Night Ferry with President Ivers’s signature on it. In the Badlands repair berth, Strider explains how his crew disappeared from the naval register. Ask about the missing sailors or the nurse who got the ticket out. Rook remembers the answer when he meets the president again.

You take the lead from Night Ferry. Kade and Ward form on your wings for the 15.7 km run to the Meridian jump hole. Kade listens for the far beacon while Ward tells her what happened to Strider’s cap. If you reach the hole early, one docking request holds your place until the wing is cleared. [The two escorts leaving Night Ferry](https://infinite8looper.github.io/rook-meridian/previews/vigil-departure.webp?capture=aff614292f4adce6)

| Strider’s repair berth | The listening station |
| --- | --- |
| ![Rook and Strider talking about the crew nameplates in the Badlands](https://infinite8looper.github.io/rook-meridian/previews/frostline-roster.webp?capture=6e040647e8cdf22f) | ![Kade on the Frostline approach to the listening station](https://infinite8looper.github.io/rook-meridian/previews/frostline-fence.webp?capture=4bf39f35a5330565) |

Five Concord light fighters hold the exit. Strider has posted four heavy fighters around the old repair quay. Selvedge Two works the approach frequency from her cockpit. Look for the red lamps below the crane. [The picket at the jump hole](https://infinite8looper.github.io/rook-meridian/previews/badlands-picket.webp?capture=d8912e45b6780020) · [The repair quay from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/badlands-repair-quay.webp?capture=9736af96abfb9b87)

Strider takes four fighters to collect the cruisers. Kade leads Rook through a shortcut whose far end is five kilometres below its entrance. Across it, a listening dish turns on the roof of a gas collector. Its guards fly Concord hulls with Choir weapons. [Selvedge flight leaving the berth](https://infinite8looper.github.io/rook-meridian/previews/selvedge-departure.webp?capture=dc658c25dc407a5c) · [The gas collector and its platforms](https://infinite8looper.github.io/rook-meridian/previews/badlands-listening-station.webp?capture=4bf39f35a5330565)

On the approach to Frostline, the Greyfin and Downriver turn into an eighteen-kilometre opening through the mine belt. Four fighters follow from a separate holding point. In free flight you can explore the belt and find the same opening on the chart. [Cruisers entering the passage](https://infinite8looper.github.io/rook-meridian/previews/frostline-cruiser-passage.webp?capture=46df21221ec88a28) · [Mines seen from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/frostline-mine-belt.webp?capture=3b47b32d1da23484)

Two gate sentries challenge the convoy. Behind them wait six naval test ships with four captured pulse guns and a tracking turret each. Once the defenders fall, Kade needs fifty seconds to work through the old gate code while reserve fighters arrive from the mine passage. [Trials flight on the Frostline approach](https://infinite8looper.github.io/rook-meridian/previews/frostline-trials-flight.webp?capture=94be48b5b6cd0b8a)

Beyond the gate, the prison lies twenty kilometres across the ice cloud. Four rows of navigation lights mark the cleared passage. Off the route, pilots can explore six open assembly cradles, the pressure works and the test laboratories at the fleet yard. [Inside the shipyard clearing](https://infinite8looper.github.io/rook-meridian/previews/frostline-prison-yard.webp?capture=72dfec122777815b) · [Ice beyond the lights](https://infinite8looper.github.io/rook-meridian/previews/frostline-prison-ice.webp?capture=cabafb2aa560d7b4)

The Badlands dealer sells a four-gun Morrowglass interceptor and its violet class 8 **Afterimage** beam. Inside Frostline, an abandoned courier launch near the prison carries a recording of six names. In the infirmary, Kade catches Rook hesitating when he recognizes the chancellor. The disturbance at the visitors’ shutter gives them seconds to get Ivers out. [Rook and Kade at the shutter](https://infinite8looper.github.io/rook-meridian/previews/prison-shutter.webp?capture=15a5e1c439e71d56)

| The visitors’ ward | Greyfin at the gate |
| --- | --- |
| ![Ivers testing the chancellor’s story through the infirmary glass](https://infinite8looper.github.io/rook-meridian/previews/frostline-ward.webp?capture=55f793ac9bd6af32) | ![The Greyfin in the outbound Frostline corridor](https://infinite8looper.github.io/rook-meridian/previews/greyfin-escape.webp?capture=6e20273bbb6a88c8) |

On departure, Greyfin and Downriver lead their surviving escorts back across the cloud. Ward patrols close on the convoy, and a gunboat appears on the gate approach just before five Choir fighters break cover. Captain Rusk tries to get three evacuation boats clear of Downriver. You can draw fighters away from the boats. When Greyfin breaks formation, keep an eye on the second dreadnought. [Downriver under fire](https://infinite8looper.github.io/rook-meridian/previews/downriver-gate-fire.webp?capture=fc76e6362106d818) · [Greyfin’s final approach](https://infinite8looper.github.io/rook-meridian/previews/greyfin-final-run.webp?capture=7a6811dbeed2ab6b)

Back in Meridian, the mine passage opens onto three cruisers and the dreadnought Helmstead. Get Ivers through their screen and dock with Night Ferry to receive 10,000 credits. On the recovery deck, the president asks Orrel for a chair and for the names of the people who brought her home. [Night Ferry breaking cover](https://infinite8looper.github.io/rook-meridian/previews/night-ferry-recovery.webp?capture=39ad461cf60eb282) · [Ivers meets Orrel](https://infinite8looper.github.io/rook-meridian/previews/night-ferry-introduction.webp?capture=84d5763654244836)

### The Choir power cell · Chapter Twelve

Ward kept the work order from Rook’s first repair at the Hearth. Join him in Night Ferry’s watch mess before Kade briefs the recovery flight. You can visit the equipment dealer and return to your conversation, then hear what Senet measured on the lab bench before the carrier moves. [Meet Ward in the watch mess](https://infinite8looper.github.io/rook-meridian/previews/night-ferry-mess.webp?capture=e815040bb7575679)

Night Ferry carries Rook, Kade and Ward into a plasma cloud. The carrier has to leave before the aperture collapses. Destroy the three shield generators, climb above the open vent and fly down into the lair. Use **B** to tractor the cell from its collar. Climb back out through the vent and reach the folding passage before the countdown expires.

The launch puts you nearly ten kilometres above the lair. The camera travels along Night Ferry’s hull as dark slabs drift across the green sky. Ward and Kade form on your wing while Orrel transmits the return bearing. You can take back the camera with **Return to flight**.

| Leaving Night Ferry | The carrier engaging its cloak |
| --- | --- |
| ![The flight deck and its gun mounts seen against the green plasma bank](https://infinite8looper.github.io/rook-meridian/previews/night-ferry-flight-deck.webp?capture=30e6687b095920ef) | ![A blue-violet cloak crossing the hull as it recedes into the asteroid field](https://infinite8looper.github.io/rook-meridian/previews/night-ferry-cloak.webp?capture=b509dbe006774a29) |

| Approach to the Choir lair | Inside the northern vent |
| --- | --- |
| ![The Waylark approaching a Choir lair shield generator](https://infinite8looper.github.io/rook-meridian/previews/choir-expedition.webp?capture=7f66b8f7bfd77666) | ![The cockpit tractor beam drawing the Choir power cell out of its field](https://infinite8looper.github.io/rook-meridian/previews/cell-homeward.webp?capture=8c2a21bf29d07da1) |

On the far side of the passage, twenty fighters and five gunboats are waiting for the recovery flight. Von Kessel comes in when the first wing loses four ships. Watch where his shots land on the gunboats. Once the sky is clear, follow him to Juniper Beacon’s landing ring. The receiving crew signs for the cell and pays 10,000 credits. In the laboratory, choose the field print or the ward tape and sound the glyphs to reveal the network.

| Ambush at the folding passage | The Folio network |
| --- | --- |
| ![A gunboat decloaking near Juniper Beacon](https://infinite8looper.github.io/rook-meridian/previews/juniper-recovery-flight.webp?capture=d1c5a62bbd472dd8) | ![Quill's laboratory with the Folio network illuminated](https://infinite8looper.github.io/rook-meridian/previews/choir-folio-lab.webp?capture=e8a0c32ec58415c8) |

### The evacuation of Juniper Beacon · Chapter Thirteen

Trace the bearing on the laboratory projection, then meet Orrel at the stores counter. The mechanic leaves the cowling open if you want to inspect the ship before signing. [Orrel at the Juniper requisition counter](https://infinite8looper.github.io/rook-meridian/previews/juniper-requisition.webp?capture=00c2cc7ee902a134) You can draw a **Jackal Crown** from the Juniper Beacon dealer at the carrier’s requisition price, or launch in the ship you brought. Join Amber flight above the planet and concentrate fire on the first Choir launch vessel. When its replacement appears, listen for the recall. Kade needs you back on the ground.

Ward leads Amber and Kiln covers the opposite side of the ridge. Four three-ship Choir formations can replace their losses while you fight. Follow the leads to the larger ship and watch the rows of lights go out as its hull fails. At half strength its starboard emitter falls silent. A second capital ship moves in while Kade calls you back to the ring. [The flagship crossing its cloak above Juniper](https://infinite8looper.github.io/rook-meridian/previews/juniper-ridge-flagship.webp?capture=859ff6e1dfbab303)

| The Choir launch vessel | Senet fitting the core on the apron |
| --- | --- |
| ![The Choir siege ship over Juniper Beacon](https://infinite8looper.github.io/rook-meridian/previews/juniper-siege.webp?capture=9fed9a5d18557fa6) | ![The scientists preparing the evacuation at Juniper Beacon](https://infinite8looper.github.io/rook-meridian/previews/juniper-last-lighter.webp?capture=d17a9abe4e7f7cbd) |

Quill has the helm of the last armored transport. Senet takes a page of the school register aboard in her coat. Come within 300 m of the lighter to pick up the escort. Three enemy wings are still flying over the runway. In the plasma bank, two pilots from Slate bring news of the people who escaped. Follow Quill to Night Ferry's stern. The shutters open for the lighter first. Once the scientists are aboard, you have clearance to land.

| Slate joins the escort | Quill taking the carrier's stern bay |
| --- | --- |
| ![Slate Lead meeting Kade in the glass field](https://infinite8looper.github.io/rook-meridian/previews/juniper-relief-join.webp?capture=533a210f95a0e9a5) | ![The armored survey lighter approaching the carrier's open stern bay](https://infinite8looper.github.io/rook-meridian/previews/juniper-ferry-approach.webp?capture=9d3eadc6278143b7) |

Nine independently tracking laser turrets cover the lighter’s deck and underside. They can engage the pursuit while Quill steers the ship.

The chairs are stacked in the crew mess. Join Orrel on the flight deck for the four-flight briefing. Ward gives the bomber crews their holding order and von Kessel volunteers for the crossing.

![Quill and Senet’s survey lighter in flight](https://infinite8looper.github.io/rook-meridian/previews/juniper-lighter.webp?capture=ac84cfdb4dad95b2)

Meet Orrel off the carrier’s stern and join his formation for the 24 km crossing. The bombers hold back as two fighter wings come out of cover at the gate. Take the Choir battleship out to get jump clearance. Surviving interceptors can still shoot while you line up.

| The gate beyond the bank | The guarding battleship |
| --- | --- |
| ![The three ridges and luminous inner passage of the Choir gate](https://infinite8looper.github.io/rook-meridian/previews/juniper-home-gate.webp?capture=918b62ec6f504f52) | ![The Choir battleship coming into view beside the gate](https://infinite8looper.github.io/rook-meridian/previews/juniper-gate-broadside.webp?capture=1acaef579f5df139) |

### Inside the sphere

Beyond the gate, Kade and Orrel follow a bearing past the ochre moon. Join formation or steer by hand. Four enemy wings break over the surface as the first friendly ship closes on the moon waypoint. Kade locates the airlock and Orrel gives Rook the four entrance generators. Sixteen turrets protect the approach. Your wingmates carry their hull damage and remaining ammunition through the gate.

| The moon over the outer wall | One of four entrance generators |
| --- | --- |
| ![The ochre moon through Rook’s forward canopy](https://infinite8looper.github.io/rook-meridian/previews/sphere-ochre-moon.webp?capture=a312b5f0c8313a0e) | ![A yellow power band between armor plates on a live generator](https://infinite8looper.github.io/rook-meridian/previews/sphere-outer-generator.webp?capture=57055cb43f580b47) |

| The outer airlock opening beneath Rook | A turret built into the wall |
| --- | --- |
| ![Ten pressure panels folding into the sphere during a docking approach](https://infinite8looper.github.io/rook-meridian/previews/sphere-outer-airlock.webp?capture=880ed2dfa8bca024) | ![A surface gun on its armored emplacement](https://infinite8looper.github.io/rook-meridian/previews/sphere-wall-emplacement.webp?capture=b5830b1ad956d2ae) |

After the last generator breaks, the shield takes five seconds to drain. Select the airlock and use **Dock** to climb clear of the surface, align and descend into the well. Ten pressure panels fold inward over 3⅓ seconds. You can also fly the opening by hand. Beyond the lock, the green sun lights a field of broken mantle. Ward picks out a city nearly 20 km away. Fifteen platforms cover five power crystals, with eight tracking guns on each platform. Choose two supplies to disable. When their field falls, the Folio takes hold of Rook’s engines. Kade’s acknowledgment begins an 86.5-second sequence. You can see the Folio discharge from your fitted hull, watch the capital ship cross the mouth of the gate, and hear the surviving flight turn for Hearth. Pause during the sequence to save at that moment, or select **Skip scene** to go straight to the homecoming.

| The receiving airlock | A fragment of the inner mantle |
| --- | --- |
| ![The lock seen from the inside of the sphere](https://infinite8looper.github.io/rook-meridian/previews/sphere-inner-airlock.webp?capture=f9f03e26f34e7f06) | ![A folded fragment drifting past the wing](https://infinite8looper.github.io/rook-meridian/previews/sphere-mantle.webp?capture=6de8bf35f7809021) |

[See the hypergate draw power from Rook’s ship](https://infinite8looper.github.io/rook-meridian/previews/sphere-transfer.webp?capture=9021d262ecdf20b1).

| Approaching the city | Back at the Hearth arrivals bar |
| --- | --- |
| ![A power crystal outside the Choir city](https://infinite8looper.github.io/rook-meridian/previews/sphere-crystal.webp?capture=0cad99cf82280bae) | ![Kade, Rook and Ward after the pardon](https://infinite8looper.github.io/rook-meridian/previews/hearth-afterwatch.webp?capture=84cae9ae6731fe33) |

Two weeks later, Rook returns to the bar where he first met Kade. Orrel offers him a private number. Your answer stays in the pilot log. The presidential pardon restores your standing with the Hearth navy, police and security officers, and individual companies and border factions react differently. Step outside to collect 20,000 credits and keep flying with your ship and equipment.

| The Solitary Star citation | Petra Ilan meets Rook |
| --- | --- |
| ![The evening bulletin shows President Ivers with the two decorated pilots](https://infinite8looper.github.io/rook-meridian/previews/hearth-commendation.webp?capture=d7ee64f63f68e491) | ![Kade introduces the border envoy at the arrivals bar](https://infinite8looper.github.io/rook-meridian/previews/hearth-border-envoy.webp?capture=360bb88abe350941) |

### Exploring beyond the story

Natural jump holes have local dust, smoke and electrical activity. You can see the cloud narrow as you pass it sideways. Rook records the observed entrance in the notebook, so you can compare it with the far side after crossing.

| Approaching a green jump hole | Crossing from Texas in chase view |
| --- | --- |
| ![A green jump hole seen through the cockpit windshield](https://infinite8looper.github.io/rook-meridian/previews/green-jump-hole.webp?capture=76c4d11b7639bf3f) | ![The ship flying between the blue walls of a natural jump tunnel](https://infinite8looper.github.io/rook-meridian/previews/natural-jump-tunnel.webp?capture=e938745770277189) |

[Fly the approach to an active constructed gate at 2560 × 1440](https://infinite8looper.github.io/rook-meridian/previews/forge-gate-approach.webp?capture=d8a24b1799891e02). The cage opens its four leaves and lights up in stages as you approach the docking fitting.

Listen to the tunnel wind through the system switch and watch the exhaust fade as the ship brakes at the far opening. [Texas–New York crossing with game audio](https://infinite8looper.github.io/rook-meridian/previews/texas-hole-crossing.mp4?capture=a528a07a3d17d9a6)

From Hollow Lantern, Golden Hollow used to span 24° of sky on arrival. It now spans 132°. Its orbital ring is still 4.3 km from the jump exit. Amber Beacon fills 160° of sky as you enter Uncharted Dawn from Hollow Dawn. Select the ring and engage **Dock** to land.

| Golden Hollow above its orbital ring | Amber Beacon in Uncharted Dawn |
| --- | --- |
| ![The tan surface of Golden Hollow curving across the cockpit windshield](https://infinite8looper.github.io/rook-meridian/previews/golden-hollow-horizon.webp?capture=40ebb690fbf60eed) | ![The blue limb and distant clouds of Amber Beacon from orbit](https://infinite8looper.github.io/rook-meridian/previews/amber-beacon-horizon.webp?capture=957835bcced59933) |

Seven more frontier worlds have distinct orbital profiles. Look down after entering Rift-11 from Copperfield to see the volcanic slopes of Silver Gate. In Drift-37, Sable Hollow’s cloud bands curve across the canopy. These planets range from 29 to 65 km in radius. Their landing rings still meet the established traffic routes.

| Silver Gate on arrival from Copperfield | Low orbit above Sable Hollow |
| --- | --- |
| ![The volcanic horizon of Silver Gate from the cockpit after the Copperfield jump](https://infinite8looper.github.io/rook-meridian/previews/rift-eleven-arrival.webp?capture=1fb1bd5a358a9cf7) | ![Sunlit cloud bands of Sable Hollow beyond the cockpit glazing](https://infinite8looper.github.io/rook-meridian/previews/sable-hollow-bands.webp?capture=7615f8fcc1eb27f5) |

Copperfield and Ember Rest share a 12-relay passenger line. Fly in from Eisenmark to reach Copperfield’s green and ice-covered terrain, or take the southern route from Rift-11 to the ocean at Ember Rest. The inbound lanes cover 52.5 and 75 km respectively. Select a relay and use **Dock** to ride. After release, select the planet and use **Dock** again at its landing ring. An independent pilot can save partway through the ride and Continue at the same speed. At Ember Rest, choose **View apron** to watch traffic above the water from the passenger quay. [Look out from the quay](https://infinite8looper.github.io/rook-meridian/previews/ember-rest-quay.webp?capture=b6c6a35d41caeda8)

On Copperfield, choose **View apron** and follow the small amber-windowed launch along the warehouses. It crosses the lights on the far quay and turns back through the channel. Closer to the apron, watch the brass wave recorder after the tug passes. Its mast tips as the wake arrives. The scene guide includes the camera survey and the command to record a fresh passage from the game. [Copperfield launch and capture](docs/COPPERFIELD-LAUNCH-SURVEY.md#taking-the-launch-off-the-painting) · [Animating painted environments](docs/BACKGROUND-MOTION.md)

| Copperfield from the Eisenmark line | Ember Rest from the Rift-11 line |
| --- | --- |
| ![Copperfield's horizon and the landing ring from the cockpit after relay release](https://infinite8looper.github.io/rook-meridian/previews/copperfield-orbital-relay.webp?capture=1be94ad9efc54a73) | ![The ocean and Ember Rest's ring from the Rift-11 passenger route](https://infinite8looper.github.io/rook-meridian/previews/ember-rest-orbital-relay.webp?capture=5603c8d75d288cc7) |

From Hollow Crown, take the outer jump hole to Uncharted Crown. Slate Beacon and Lantern Beacon share its sky. One is an ice world, the other a rocky highland world. Their landing rings are about 16 km from jump arrival. Select a planet and engage Dock to follow its ring beacon. Rook keeps a model of each world he visits in his notebook.

| Low orbit over Slate Beacon | Lantern Beacon’s sunlit highlands |
| --- | --- |
| ![Cloud moving over a blue ice world outside the cockpit](https://infinite8looper.github.io/rook-meridian/previews/twin-world-ice.webp?capture=5897d4f7cbfa6441) | ![The horizon of Lantern Beacon from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/twin-world-highlands.webp?capture=2386b1baf6fa1d77) |

Each named planet has its own geography and weather, generated from its class and identity. Coastlines, dune fields, ice fissures, volcanic faults and gas bands persist between visits and match the globe in the notebook. Winds carry a separate cloud layer across the terrain.

### Mines and countermeasures

At Hearth, open **Equipment → Ship hardware → Mine droppers** to buy the Scentline. Buy its mines separately. Refitting a different dropper puts the unused rounds in your locker. Press **H** in flight to eject a mine from a tube under the hull. A Scentline will turn toward the nearest ship within 400 m, including a friendly ship. Once the four-second owner interlock expires, that can be you.

Press **Y** to eject a countermeasure. A Spangle decoy has three seconds to draw incoming guided fire. Each missile within 1 km gives the decoy one chance to divert it. The equipment dealer’s ammunition tab lets you inspect the cartridge and see how many you still have aboard.

| Scentline dropper | Spangle cartridge |
| --- | --- |
| ![The Scentline on the Hearth equipment counter](https://infinite8looper.github.io/rook-meridian/previews/hearth-scentline-dropper.webp?capture=af9723c5ee6356ee) | ![The Spangle decoy and its ammunition counter](https://infinite8looper.github.io/rook-meridian/previews/hearth-spangle-decoy.webp?capture=43e7977e927ea8f7) |

### Buying and selling ammunition

At the equipment dealer, open **Ammunition** and choose a cartridge. Use the quantity slider to buy loose rounds, even for a launcher you plan to fit later. Each type has room for fifty. Switch to **Aboard** to sell rounds at the same unit price. Rook records the cartridge’s model in his notebook, including rounds recovered from wrecks.

| Trailmark missiles at Hearth | The Heelhook in Rook’s notebook |
| --- | --- |
| ![A Trailmark missile on the dealer turntable beside the quantity slider](https://infinite8looper.github.io/rook-meridian/previews/hearth-missile-counter.webp?capture=7acd26883cdb0ada) | ![The Heelhook mine with its outer shoes and sensor glass in the notebook](https://infinite8looper.github.io/rook-meridian/previews/hearth-mine-ledger.webp?capture=ab6a82e06d1b4a96) |

### Silt Sound

The Tau fold opens inside a shallow sheet of shale in Hollow Dawn. From its middle, a climb of one kilometre clears the dust. Staying in the traffic plane keeps the ship among distant dark shapes and small tumbling stones. Scanning a nearby piece identifies barren shale. The bass, mallets and clarinet give way to the combat score when the shooting starts.

Castaway sounders fly alone or in pairs. A Guild hunting flight brings two or three ships. The two groups are rivals. Your standing with each determines whether its pilots also come after you. Scan a hull and open Target status to see its guns, turret and remaining magazines. Both sides carry cruise disruptors and can drop a mine in front of a pilot chasing their tail.

| Layered shale in the dust sheet | Scanning a Castaway sounder |
| --- | --- |
| ![A tumbling shale fragment ahead of Rook in Silt Sound](https://infinite8looper.github.io/rook-meridian/previews/silt-sound-crossing.webp?capture=4454210899e68c39) | ![A Castaway sounder under scan beyond the cockpit windshield](https://infinite8looper.github.io/rook-meridian/previews/silt-sound-patrol.webp?capture=ba2611480822203f) |

### The burial flights of Hollow Dawn

In free flight or after the campaign, ask at a Hollow Dawn bar about the Castaway burial flights. Twenty-three cold fighters lie near the passage to Uncharted Dawn. Approach slowly in the Wake Cloud. Radiation damages the ship and reduces the time you can spend inspecting each hull. Nineteen have already been stripped. On a fighter with a sealed cradle, fire into the hull and watch for loose stores. Select one and press **Shift+B**, or use **B** to tractor everything in range. The flight recorder remembers what you left behind. A recovered Serration takes its own mines and fits at an equipment counter.

| Fighter 23 at the fold | The stores from fighter 16 |
| --- | --- |
| ![Castaway fighter 23 with the passage visible through the canopy](https://infinite8looper.github.io/rook-meridian/previews/hollow-dawn-burial.webp?capture=4e9ea96c96046848) | ![The released dropper, mines, and other stores around fighter 16](https://infinite8looper.github.io/rook-meridian/previews/hollow-dawn-open-cradle.webp?capture=f074d55c22493cad) |

### Hollow Crown and the Trial Cloud

Sixteen trial pilots lie around the green fold in Hollow Crown. Each left two Brasa guns and twenty cases of artifacts. Fire into the wreck to open its hold. If your ship has room for three cases, the tractor takes three and leaves seventeen at the wreck. You can return for them after selling your freight. The Ochre Walk hides a separate bounty hunter, the *Last Wager*. Its counterpart in Hollow Dawn is the *Sounding Line*.

Watch the scanner on either side of both green folds. Choir interceptors travel in fours. Each flies without a shield and fires three strike emitters. A veteran pilot with a valuable ship and cargo can recover portable Choir guns from these encounters.

| The trial pilot’s hold | A Choir interceptor | The Last Wager |
| --- | --- | --- |
| ![Loose artifacts and two guns seen through the cockpit after opening a trial wreck](https://infinite8looper.github.io/rook-meridian/previews/hollow-crown-trial-hold.webp?capture=b17f19f31f9d053d) | ![An unshielded interceptor banking past the cockpit in the Trial Cloud](https://infinite8looper.github.io/rook-meridian/previews/choir-interceptor-flight.webp?capture=2d7ac4dfcc5f5aaf) | ![The bounty hunter wreck inside the Ochre Walk](https://infinite8looper.github.io/rook-meridian/previews/last-wager-wreck.webp?capture=7fef09f298bd5ce1) |

### The hunter’s spare rack

Deep Pocket lies a kilometre below the Drift-23 mine bank. Fire on its freight clamps to release a Yellowjacket cruise disruptor, a Mooring mine dropper and a Spangle decoy dispenser alongside its guns. Each magazine floats free. Take what fits and return for the rest. Beyond Cedar Hollow in Drift-31, Pressed Flower carries another twenty decoys and a spare dispenser.

| Deep Pocket’s disruptor rack | Pressed Flower’s decoy dispenser |
| --- | --- |
| ![A loose Yellowjacket selected beside the wreck in the mine bank](https://infinite8looper.github.io/rook-meridian/previews/drift-23-deep-pocket.webp?capture=39baf3897fc872c5) | ![The open escort wreck with its dispenser selected on the cockpit display](https://infinite8looper.github.io/rook-meridian/previews/drift-31-pressed-flower.webp?capture=4bbd9312987bdd47) |

### Four wrecks beyond the green folds

In Drift-37, take the northern ice field to find the *Pearl Diver*, or look five hundred metres above the plane in Ferrybank for the ore carrier *Long Winter*. In Hollow Lantern, the research ship *Gannet Survey* still carries twenty cases from its expedition to Sedge Sound. The hunter *Red Ledger* lies farther south in Reedmarsh. Both green fields expose the hull to radiation. Check the nearest bar for a bearing, fire into the wreck to release its stores, and record the fix for a return trip.

| Gannet Survey’s specimen cases | Pearl Diver in the ice |
| --- | --- |
| ![The open freighter hold and specimen cases in green Sedge Sound](https://infinite8looper.github.io/rook-meridian/previews/gannet-survey-hold.webp?capture=9bc3388c28439afe) | ![The lost hunter among blue ice crystals in Glasswake](https://infinite8looper.github.io/rook-meridian/previews/pearl-diver-ice.webp?capture=2743b5bf40a1d064) |

### The lost convoy in Hollow Dusk

Take the northern fold into the green cloud and listen for three hulls northeast of the station. *Mallow Finch* was carrying twenty cases of living cultures. Lark still has a pair of Cloudbursts. Petrel flew above the other ships with empty rails. Rook can identify all three for the station crew. Farther south, the lone hunter *Farrier* carries two Crown Fire guns, a turret and ten experimental warheads.

Fire on a sealed hull to free its stores. A partly full hold can take a few culture cases and return for the rest. The haze limits the scanner to 1.5 km. Its drifting nodules also yield living cultures. The large stones contain none.

| The Finch after releasing its stores | Farrier before opening its cradle |
| --- | --- |
| ![Loose culture cases above the Finch seen through Rook’s windshield](https://infinite8looper.github.io/rook-meridian/previews/mallow-finch-hold.webp?capture=7f5e76f100017ade) | ![Two intact weapons on Farrier in the green Gloaming Shelf](https://infinite8looper.github.io/rook-meridian/previews/farrier-wreck.webp?capture=39f8a5d6fdd5395e) |

### Four blue pods in the Saffron Bank

Take the eastern gate into the amber cloud. The freight train *Aster Chain* lies beyond the copper claim. Fire on its clamps and watch the four blue pods slide clear. Each holds a separate load of engine components. If your hold fills, the remaining cases stay where you left them. The silver hauler *Five Bells* lies farther north. Six of its nine turrets can be recovered. Three lost raiders mark a separate oxygen pocket to the west.

| The train releasing its freight | Five Bells in the silver field |
| --- | --- |
| ![Blue engine-component pods releasing from Aster Chain in the amber cloud](https://infinite8looper.github.io/rook-meridian/previews/aster-chain-pods.webp?capture=171a4cd4b1674f93) | ![Five Bells seen from the cockpit in the Saffron Bank](https://infinite8looper.github.io/rook-meridian/previews/five-bells-silver.webp?capture=1c4ac03720907a87) |

### Copper from Slate Gate to Indigo Anchor

At the Slate Gate exchange in Rift-7, copper costs 80 credits per unit. Fly it to Indigo Anchor and the station pays 100. Your cargo hold shows the average you paid and the best bid in systems you have visited. Markets across the original sectors have their own stock and prices. Some stations pay well for supplies they never put on sale.

![Copper, cobalt and locally available salvage robotics at Indigo Anchor](https://infinite8looper.github.io/rook-meridian/previews/east-furnace-copper-counter.webp?capture=b7312dc950be497a)

### Landing on the Saffron Bank

Slate Gate has eight numbered receiving bays around its customs concourse. Request docking to get the nearest available bay. Its two pressure doors slide into side pockets while the other bays can receive their own ships. Indigo Anchor has copper settling tanks beneath the mill floor. At Amber Gate an assay dish tracks above the radiators. Look along the freight arms to see loaded ore carts running on twin rails.

![A courier approaching one of eight receiving bays at Slate Gate](https://infinite8looper.github.io/rook-meridian/previews/slate-gate-receiving.webp?capture=6c49b82172fd7717)

| Indigo Anchor copper mill | Amber Gate assay works |
| --- | --- |
| ![Copper settling vessels and ore rails at Indigo Anchor](https://infinite8looper.github.io/rook-meridian/previews/indigo-ore-gantry.webp?capture=475620bffcb22849) | ![The assay dish and radiators at Amber Gate](https://infinite8looper.github.io/rook-meridian/previews/silversmith-assay-quay.webp?capture=19686cfbf8239355) |

### Following freight through the Copperfield gate

Amber Gate ships silver. Indigo Anchor ships copper and cobalt. Follow either company’s freight line to watch a train couple to an exterior arm or an armored carrier dock inside a pressure vault. Scan the carrier to identify six Tuned Lucent turrets and three Lucent turrets. Its Shrike escorts carry four guns apiece. Each cargo panel lights in sequence as the freight changes hands. On departure the pilot backs clear of the bay, returns to the Copperfield gate and lines up with the open bore.

| Armored carrier entering Amber Gate | Loaded train crossing the Copperfield gate |
| --- | --- |
| ![The carrier’s running lights and the open pressure vault, seen from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/assay-bond-vault.webp?capture=d88982200da04095) | ![A copper train crossing the energized gate with its cargo visible on Rook’s scanner](https://infinite8looper.github.io/rook-meridian/previews/furnace-train-gate.webp?capture=3f0eb1fd4ed97196) |

### Prospecting in Rift-11

Rift-11’s orange giant illuminates ten derelicts around the inner diamond belt. Six are stripped. The others still carry individually mounted weapons and sealed cargo. The hunter *Glass Dividend* went down a hundred metres below the flight plane. The company pilot aboard *One Carat* flew a hundred metres above it. Ask around at the stations for bearings. Scan the wrecks to keep the pilots’ stories and hull models in Rook’s notebook.

| Glass Dividend on the inner rim | Rook’s notes on One Carat |
| --- | --- |
| ![The hunter silhouetted against the red giant and diamond belt](https://infinite8looper.github.io/rook-meridian/previews/rift-11-diamond-rim.webp?capture=a00b1a38a1f33523) | ![Rook’s notebook showing the surveyed company ship](https://infinite8looper.github.io/rook-meridian/previews/rift-11-assay-record.webp?capture=1ab930b242409be9) |

Four fields of planetary fragments surround the shipping corridors. Further in, loose clinkers drift among the lava rocks. Scan a moving nodule, break a diamond-bearing one with a gun and tractor the crystal. A crystal left in space stays at its release position across saves. Watch your hull on the inner rim. The sheltered side of the mining station gives the crew a place to recover.

The *Wire Saint* works a separate lava face with two rotary cutters. Hail the crew twice to hear where Luz sent the assay shipment. The pilot’s dosimeter reports actual hull loss per minute, including shield protection. The caution lens acknowledges the light. Exposure can rise again while the ship is still in the same field.

![The Wire Saint working its lava face in Rift-11, seen through the flight instruments](https://infinite8looper.github.io/rook-meridian/previews/rift-11-wire-saint.webp?capture=04ce567570d35734)

Three armed watch posts cover the approach to the outlaw base. Each has one tracking turret and a different crew transmission. Hail from friendly space, or scan one within 700 m to read its range. A pilot who destroys an emplacement can return later to see which of the three still hold the passage.

| Brindle Eye on approach | The same post under fire |
| --- | --- |
| ![Brindle Eye’s inhabited fragment from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/rift-11-brindle-eye.webp?capture=76ba33750c4072fd) | ![The gun tracks Rook above the closed watch-room shutters](https://infinite8looper.github.io/rook-meridian/previews/rift-11-watch-under-fire.webp?capture=3598fc896618cda7) |

Thirteen patrol routes cross Rift-11. The Cinder loop hunters double back along their first approach. On the Kiln perimeter, company fighters turn at the far end of the belt. Scan the leader to read its route and fittings, then use Formation to follow the flight.

| Cinder loop warrant patrol | Kiln perimeter flight |
| --- | --- |
| ![A seven-mount warrant fighter scanned from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/rift-11-warrant-flight.webp?capture=18663a882114f41b) | ![Rook alongside the five-gun company leader in the fragment belt](https://infinite8looper.github.io/rook-meridian/previews/rift-11-company-flight.webp?capture=5d1f426b82bd6c80) |

Five armed packet runs connect the outlaw base to five different folds. Scan a courier on its way in and again after launch to see what it picked up at the base.

![Black Salt courier carrying construction machinery through Rift-11](https://infinite8looper.github.io/rook-meridian/previews/rift-11-black-salt-run.webp?capture=8362741cf971486a)

Forgeworks freight runs three legs between the Copperfield gate and the company's diamond station. Ordinary trains use the medium moor, six-pod long trains wait for the same jaws, and the nine-gun bond carrier backs into a receiving bay. Each arrives with supplies and leaves with diamonds from the station's own stock.

![Long Forgeworks freight train taking on diamonds at the Rift-11 quay](https://infinite8looper.github.io/rook-meridian/previews/rift-11-diamond-quay.webp?capture=2d7b36ca13a4c7ff)

Away from the surveyed routes, fourteen local volumes keep their own company. Scouts cross the belts, watches hold the folds, warrant flights sweep the approaches and single pickers work the wreck field on the furnace rim.

![Scanning a lone picker working the Rift-11 wreck field](https://infinite8looper.github.io/rook-meridian/previews/rift-11-rim-picker.webp?capture=a3764d0f078ed3c2)

### Riding with the Saffron patrols

Twelve patrol routes cross the Bank. The assay and furnace companies guard the approaches to their works, and the guild tends the silver claim. Two warrant flights hunt outlaws. On the Long Return, Red Hessian flight leaders carry six guns and twenty mines. A friendly pilot can join either wing, save in formation and follow the same ship through its next turn. A ship scan gives the current patrol leg, installed weapons and magazines.

| Assay perimeter | Long Return |
| --- | --- |
| ![Patrol across the assay approaches, seen from Rook’s forward cockpit](https://infinite8looper.github.io/rook-meridian/previews/saffron-assay-patrol.webp?capture=524a96d6ab9de94c) | ![The six-gun flight leader on the Long Return](https://infinite8looper.github.io/rook-meridian/previews/saffron-long-return.webp?capture=7eb3c0390cee3d34) |

### Following the outlaw post

The Ash Post flies the western fold and the Rill Post flies the eastern fold. Both call at Slate Gate. With friendly standing, select a courier and join formation to follow it through the dogleg in the cloud. Scan the ship to see its six guns, disruptor rounds, mines, decoys, current cargo and declared destination. Its next outbound shipment is already aboard when the ship emerges from the station.

![An Ash Post courier crossing the Saffron Bank from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/saffron-outlaw-packet.webp?capture=c9f685059424dcdd)

### Taking silver aboard at the face

Ask Sal Paredes about his sister’s ship, the Five Bells. Sal flies a guild weigh train, Nell Armitage pilots the assay run, and Dara Ahn rides escort for the furnace company. Scan a ship to identify its pilot and hail again for a bearing. Two independent reports mark a search position on the chart. After you identify the wreck, you can carry the news back to each person who knew her. Rook keeps their replies alongside the wreck model in the notebook.

![Rook’s notebook showing the Five Bells wreck model and the crew’s correspondence after the search](https://infinite8looper.github.io/rook-meridian/previews/five-bells-correspondence.webp?capture=d3e4f5feca00aadd)

Guild weigh trains carry supplies from Slate Gate to Union Silver One and Union Copper Three. Join a train in formation, then hold clear as it couples to the excavator. Refresh the cargo scan to see supplies leave the hold and ore come aboard. On the return leg the train uses an external arm at Slate Gate while smaller ships continue through the pressure doors.

![A guild train loading silver through the jaws of an operating excavator, seen from the pilot’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/saffron-ore-transfer.webp?capture=981bb2043bdc2dfa)

Fly a Sounder or another ship fitted with a freight coupler to Union Silver One and request docking. The pilot lines up with one of two external moorings. Eight jaws close on the bow fitting while the cutters keep working. Use the transfer camera to watch from the outer rail. Silver costs 14 credits a unit aboard the excavator and sells for 140 at Slate Gate. Union Copper Two and Three sell copper, and Union Silver Four also sells silver.

![A Sounder latched to Union Silver One from the excavator’s transfer camera](https://infinite8looper.github.io/rook-meridian/previews/union-silver-transfer.webp?capture=5eb8a02b82aa55ee)

### Working the Saffron claims

Fly south from the guild station and hail Union Silver One. Vera Keene can tell you where she last saw the missing silver hauler. Tomas Renn works the assay claim, and Luz Arroyo runs the East Furnace shift. Scan their ships to identify the working mineral and individual gun ranges. A second hail asks for news and records the lead in Rook’s log.

| The silver cutters working a face | East Furnace lifts and maintenance platform |
| --- | --- |
| ![Two articulated cutters meeting the silver asteroid beneath the excavator](https://infinite8looper.github.io/rook-meridian/previews/saffron-cutters.webp?capture=db9168273fc23742) | ![Seven lifts and their gun crews around the East Furnace pressure deck](https://infinite8looper.github.io/rook-meridian/previews/east-furnace-platform.webp?capture=c60abf56a94d7597) |

### Landing at Glass Hollow

Two watches guard the green folds. Each has two turrets. The four guns at Glass Hollow Station cover its excavated mining berth. Scan a watch to read its effective range. A friendly pilot can follow the approach lights between two working ore lifts, dock under the pressure gallery and trade inside the rock.

| The receiving gallery | The northern fold watch |
| --- | --- |
| ![The pressure gallery, ore lifts and crew quarters as seen from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/glass-hollow-approach.webp?capture=0426621e31a2b7be) | ![Both turrets of the northern fold watch and their scanner readout](https://infinite8looper.github.io/rook-meridian/previews/glass-hollow-watch.webp?capture=73da310950612c32) |

Shelf packets run between Glass Hollow and both folds. Join one in formation, scan its hold, and watch it exchange inbound freight for Nightbloom or live cultures. Castaway patrols and Gas Guild fighters sometimes meet along the southern run. Listen for the same three-note call in the shelf score and in the quartet at the station bar.

![A Shelf packet and its cargo manifest from the cockpit](https://infinite8looper.github.io/rook-meridian/previews/glass-hollow-packet.webp?capture=51711064efc38cfb)

### The loss of Haven Seven

The campaign opens as Packet Nine leaves Haven Seven under escort. The three habitation domes, departure watch, inbound contacts and escaping rescue boat share one stretch of space. The six radio calls use prerecorded performances.

[Watch the full opening with game audio](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-last-departure.mp4?capture=ba68f373a7ac76a2)

The market, growers’ benches and residential blocks sit beneath separate pressure domes. After the strike, pieces of their frames and glazing stay visible through the escaping atmosphere.

| The three districts | Loss of pressure |
| --- | --- |
| ![The station and its inhabited domes before clearance](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-districts.webp?capture=045f26f8007dfdd9) | ![Haven Seven’s pressure domes rupturing around the hub](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-pressure-loss.webp?capture=c2e7fab069036d96) |

| Departure clearance | Contacts below the lane | The relief boat |
| --- | --- | --- |
| ![Packet Nine clearing the cargo arm at Haven Seven](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-departure.webp?capture=a725825fb3065442) | ![Three unidentified ships reveal themselves outside Haven Seven](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-watch.webp?capture=59a06789b96df584) | ![The rescue boat pulling away from Haven Seven](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-lifeboat.webp?capture=ef5401d55f322478) |

The relief boat reaches Hearth’s eastern apron. Kez accompanies the stretcher, Doctor Ilyan asks who can sign for Silas Lonner, and a family crosses toward the waiting benches. You can skip either opening scene or resume in the middle of a conversation.

[Watch the complete medical arrival with game audio](https://infinite8looper.github.io/rook-meridian/previews/hearth-east-apron.mp4?capture=493520fe7073330c)

| The rescue boat at Hearth | The stretcher team |
| --- | --- |
| ![The eastern arcade, rescue boat and public flight line](https://infinite8looper.github.io/rook-meridian/previews/hearth-rescue-apron.webp?capture=36186eaf292ccb1b) | ![Two attendants move Lonner while Kez and Rook accompany him](https://infinite8looper.github.io/rook-meridian/previews/hearth-ambulance-team.webp?capture=270d73f129b091d5) |

| Signing the ward register | Watching the stretcher leave |
| --- | --- |
| ![Rook reaches for the admissions reader across from Doctor Ilyan](https://infinite8looper.github.io/rook-meridian/previews/hearth-ward-admission.webp?capture=344f399c5e461747) | ![The party separates as the stretcher proceeds to the ward](https://infinite8looper.github.io/rook-meridian/previews/hearth-ward-departure.webp?capture=de56348aeff9d1cb) |

Inside the arrivals bar, the bartender works the counter while Kade waits at the last booth. Walk across the room to join her. The window overlooks the same ward doors the rescue team used.

| Entering from the apron | At the brass taps |
| --- | --- |
| ![The Hearth bar from its street door](https://infinite8looper.github.io/rook-meridian/previews/hearth-bar-entrance.webp?capture=59ecdda1a12725bd) | ![Rook at the working bar counter](https://infinite8looper.github.io/rook-meridian/previews/hearth-working-counter.webp?capture=ec4e27cdbc314c06) |

| Crossing to Kade | The window table |
| --- | --- |
| ![Rook crossing the occupied bar](https://infinite8looper.github.io/rook-meridian/previews/hearth-through-the-bar.webp?capture=607907ea033f27c8) | ![Meeting Kade at the last booth](https://infinite8looper.github.io/rook-meridian/previews/hearth-window-table.webp?capture=1d2e82b776b2205e) |

From the booth, select **Look out at admissions** to see the ward from Rook’s seat. [Look through the bar window](https://infinite8looper.github.io/rook-meridian/previews/hearth-bar-ward-window.webp?capture=5130ffb170b87608) · [Watch the 38-second bar visit with game audio](https://infinite8looper.github.io/rook-meridian/previews/hearth-first-bar-visit.mp4?capture=13a1b10312abbc39)

At Equipment, Kade offers Rook a motor-pool Waylark. Walk around the parked ship, inspect its fitted gun or look at the ignition tag on the workbench before taking the assignment. [The motor-pool berth](https://infinite8looper.github.io/rook-meridian/previews/hearth-loaner-airframe.webp?capture=c70ab2f756ac3f92) · [The fitted gun](https://infinite8looper.github.io/rook-meridian/previews/hearth-loaner-gun.webp?capture=bbba8a0b2b2d3d51) · [The loaner tag](https://infinite8looper.github.io/rook-meridian/previews/hearth-loaner-tag.webp?capture=b456756391d560cb)

In free flight or after the Hearth reunion, fly about 17.5 km east-northeast from Glass Gate Station in Veil-17. Thirteen pieces of the station are still there, from the customs watch and passenger quarters to the water plant and the freight lift. Approach a piece and use **O** to read its section plates. Rook’s notebook keeps the fix, his recollection and a model you can turn to inspect the exposed decks.

| The receiving hall | Lift crew quarters |
| --- | --- |
| ![The broken decks of the Haven Seven receiving hall seen from the pilot’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-receiving-hall.webp?capture=9911bc6a750413cf) | ![The crew quarters exposed through the missing walls of Haven Seven](https://infinite8looper.github.io/rook-meridian/previews/haven-seven-lift-quarters.webp?capture=3b7a4413dc3de70e) |

### Inside the Alborada

The Castaways’ colony ship lies in a field of stripped heat exchangers and buckled hull plates in Hollow Dawn. Approach the *Alborada* from astern. The open drive bell leads to three rows of sleeping berths. Scan from inside to copy the register into Rook’s notebook. A breach on the starboard side gives a shorter way out. Back at port, the bartender has a story about the names on those plates.

| The Alborada in the debris field | The register aboard the sleeper |
| --- | --- |
| ![The colony ship's breached hull and open drive bell seen from Rook’s cockpit](https://infinite8looper.github.io/rook-meridian/previews/alborada-drive-bell.webp?capture=574a545a28a2b1a0) | ![A cockpit scan beside three decks of sleeper berths](https://infinite8looper.github.io/rook-meridian/previews/alborada-berth-deck.webp?capture=26d6c4fe65ce7c5f) |

### Five worlds under a green sun

Mauve Loom’s purple cloud bands come into view above the Hollow Lantern passage. Farther out, Pumice Cairn has overlapping impact basins, Low Orchard has oceans beneath moving cloud cover, and Kilnwake glows along its volcanic fissures. Go To will take a ship into survey range of each world. Rook can land at Copper Hollow if the Castaways grant clearance. The local chart marks four jump holes around the primary.

| The outer planets from open space | Pumice Cairn’s impact basins |
| --- | --- |
| ![Mauve Loom beside a blue planetary limb beyond the cockpit](https://infinite8looper.github.io/rook-meridian/previews/mauve-loom-orbit.webp?capture=667a7d38449e6349) | ![The airless moon with individual impact rings and dark volcanic plains](https://infinite8looper.github.io/rook-meridian/previews/pumice-cairn-basins.webp?capture=fc9b431004e7a039) |

[See the cloud belts from the Hollow Lantern route](https://infinite8looper.github.io/rook-meridian/previews/dawn-cloud-belts.webp?capture=0308ec0264a9d471).

### Shield generators

The **Lookout II** at Hearth has separate light-fighter, heavy-fighter and freighter casings. A Broadback takes the freighter model. On the equipment counter, switch between dealer stock, workshop fittings and your locker to inspect or install a generator. Every original shipyard hull comes with its own field generator. The Colossus carries a class-eight graviton unit available only with that hull.

When a retail field falls to 15% capacity, the emitter cuts out. Incoming fire can hit the hull while the coils recharge. Protection returns after at least twelve seconds, once the coils hold more than 15% and the reactor has supplied the charge. A shield battery can bring the field back immediately.

| Hearth freight generator | Vigil heavy generator |
| --- | --- |
| ![Four-coil freighter shield on the Hearth equipment turntable](https://infinite8looper.github.io/rook-meridian/previews/hearth-freight-shield.webp?capture=f1cb24bbb5a038a3) | ![Night Ferry heavy-fighter shield on the Juniper Beacon equipment counter](https://infinite8looper.github.io/rook-meridian/previews/vigil-field-generator.webp?capture=c69c79c61e6290f3) |

### Afterburners

Every new Waylark carries a **Slipway**. Hold **Tab** to burn for up to 15.4 seconds. Release it to recharge. The **Long Relay** at Brass Spire Station gives the same thrust for 40 seconds. The Night Ferry quartermaster offers pilots of rank 16 a **Vigil issue** booster for 100 credits. Inspect the return lines on the equipment dealer’s turntable, or look under the keel in turret view to see the fitted booster fire.

| Long Relay at Brass Spire Station | Slipway firing beneath the Waylark |
| --- | --- |
| ![Long Relay afterburner and its four cooling lines at the equipment dealer](https://infinite8looper.github.io/rook-meridian/previews/relay-thruster-counter.webp?capture=ec6394e2f82f2c86) | ![The Waylark boosting in turret view with its auxiliary nozzle lit](https://infinite8looper.github.io/rook-meridian/previews/slipway-boost.webp?capture=9a31cfe85c4700d6) |

### Earlier gameplay captures

![The Waylark in the Meridian system](https://infinite8looper.github.io/rook-meridian/previews/meridian-flight.webp?capture=3048b12e027ef2ec)

![The Waylark flying under boost](https://infinite8looper.github.io/rook-meridian/previews/flight-reserves.webp?capture=77acf92301d42817)

![Waystation Nine concourse](https://infinite8looper.github.io/rook-meridian/previews/waystation-concourse.webp?capture=809d40a6c033188b)

![The fitted Waylark in external view](https://infinite8looper.github.io/rook-meridian/previews/external-equipment.webp?capture=cab3c7c13640368d)

![The Glasswing at the Quiet Landing ship dealer](https://infinite8looper.github.io/rook-meridian/previews/glasswing-dealer.webp?capture=bee676af3d835c21)

![Jump tunnel covering the system transition](https://infinite8looper.github.io/rook-meridian/previews/jump-tunnel.webp?capture=856a1f323528b644)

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
| ![Pilot log showing factions encountered by the ship’s scanner and their standing meters](https://infinite8looper.github.io/rook-meridian/previews/meridian-faction-log.webp?capture=12319e9742800139) | ![Credits quoted for local faction introductions in the Hearth bar](https://infinite8looper.github.io/rook-meridian/previews/hearth-broker-introductions.webp?capture=68a733ff906c78b4) |

The Hollow Choir awards ranks for story assignments and independent earnings. In the last four assignments, story rank holds at 17 until the homecoming. After the campaign, rank follows net worth up to the original rank 38 at 2,409,599 credits. Two expansion ranks extend that progression. Spending credits or losing cargo leaves the highest earned rank intact. Dealers show rank and faction-standing requirements for new equipment, and dispatch checks rank and employer standing before accepting a job. Existing equipment remains available for refitting. The 31 original hulls use their individual pilot ranks. All 80 original ship-and-yard combinations are available, including the Needlefish at Liverpool Border Station. Hardware prices, commodity markets and equipment valuation are still being audited.

Hearth sells the Dead Letter EMP launcher. Its one-second firing cycle lets you strip a shield and follow up with the gun bank. The Quiet Bell and Blackout carry progressively heavier electromagnetic payloads. Galehound and Dayhound fill the gaps between the lightest and heaviest homing rounds. The dealer lists the shield and hull effects separately. A yard can sell ammunition for a launcher it does not carry.

Look for the **Writ Mk II Turret** at Hearth or the **Scribe Turret** at Lantern Reach Station. The Writ has cast armor over its bearings. The Scribe uses exposed braces on either side of the breech. Both train at 90 degrees per second. Buy one to the locker, fit it to a turret hardpoint on a compatible ship, and use **U** to aim aft. The barrel direction determines where the shot goes.

| Writ Mk II at Hearth | Scribe at Lantern Reach Station |
| --- | --- |
| ![Writ Mk II turret and cast trunnion covers on the dealer turntable](https://infinite8looper.github.io/rook-meridian/previews/writ-turret-counter.webp?capture=35f23f585121ef6f) | ![Scribe turret with exposed trunnion braces](https://infinite8looper.github.io/rook-meridian/previews/scribe-turret-counter.webp?capture=e9a39ac61ad58cf4) |

| Dead Letter on the Hearth counter | An EMP round hitting a shield |
| --- | --- |
| ![Dead Letter launcher in the Hearth equipment dealer](https://infinite8looper.github.io/rook-meridian/previews/hearth-emp-counter.webp?capture=d53e6d33ead3011d) | ![EMP discharge after a live missile strike](https://infinite8looper.github.io/rook-meridian/previews/emp-shield-impact.webp?capture=83ad3a2969edd865) |


Combat salvage can include the defeated ship’s weapon. Tractor it into the equipment locker, fit it at a dealer, or jettison spare copies from the cargo manifest. Mounted copies cannot be jettisoned. Drop rates are still provisional.

The sector chart now grows through exploration, accepted assignments and purchased surveys. Unvisited transit destinations remain unsurveyed until you visit or buy their information from a station bar’s survey broker.

Wrecks, artifact signals and hidden jump holes must now be approached within sensor range before their locations are recorded. Nebula interference reduces discovery range. Recovered ordinary wrecks remain as empty landmarks.

Mines now arm after launch and can harm any nearby ship, including yours. Seekers pursue the nearest ship, and deployed mines can be targeted and destroyed with weapons.

## Player map waypoints

In **Navigation → Local system**, choose **Set waypoint**, then click an empty location. Markers use your current flight altitude and persist in your pilot save, with up to eight per system. Select a marker to **Go To**, **Plot best path** through useful trade lanes, or **Remove waypoint**. Removing the active destination cancels its course. Markers remain visible beyond sensor range; active courses themselves are session-only. **Your ship** centers the local chart on your current location, including deep-space exploration beyond the populated area. Flight no longer forces a return at 16 km. Best paths show numbered purple guides on the map; the flight HUD points to the next lane entry, exit, or destination and shows its distance.

![A player waypoint and course on the local chart](https://infinite8looper.github.io/rook-meridian/previews/waystation-course.webp?capture=e63947fa41360338)

**Salvage controls:** B tractors nearby loot; Shift+B or **Tractor target** in the target panel recovers only the selected cargo or wreck. Selected recovery never switches to another canister or engages autopilot when out of range.

Perishable commodities now lose one unit at a time during flight, including lane travel and loose cargo: Luxury Food and Alien Organisms every 100 seconds, MOX every 250 seconds. These intervals are provisional balance values. Docking or pausing stops spoilage; freshness persists in saves and through jettison/recovery. The cargo manifest and commodity dealer show freshness and time to the next loss.

## Named pilot checkpoints

Open **Saved pilots** from the home or pause menu. While docked, name and create a checkpoint; up to 20 are kept independently of the active autosave. Loading first retains the replaced active pilot as a recovery checkpoint, which can be loaded from the same screen. Saves remain local to this browser and site origin; use Export pilot for an external backup.

![The pilot checkpoint console](https://infinite8looper.github.io/rook-meridian/previews/pilot-checkpoints.webp?capture=38587ca3cf93c40b)

Civilian merchants now approach and dock at stations/planets, leave flight sensors while berthed, refresh their cargo manifest, and launch back into local traffic. Patrols retain exterior holding patterns. Formation following disengages before a civilian leader docks; request your own docking clearance. NPC routes remain local to a system.

Ports now queue civilian arrivals and departures through one active corridor. Docked ships wait inside until departure clearance; player docking holds automatically when the corridor is occupied and continues when it clears. The HUD shows **Awaiting clearance** during the wait.
