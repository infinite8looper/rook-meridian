# Copperfield and Ember Rest

A pilot arriving from Eisenmark can take eight relays to Copperfield. The Rift-11 gate has an eleven-relay connection to Ember Rest. Both end less than 1.4 km from the planet’s receiving ring. Look past Copperfield’s ring for blue inlets, green ground and broken bright ice near the poles. Ember Rest has a turquoise ocean, small white cloud banks and a low ripple on the water. The same weather drifts over the surface in WebGL and Canvas.

| Current in-game view | Capture recipe |
| --- | --- |
| Copperfield from the Eisenmark inbound lane | `copperfield-orbital-relay` |
| Ember Rest from the Rift-11 inbound lane | `ember-rest-orbital-relay` |
| Descent from Copperfield’s receiving ring to the waterfront pad | `copperfield-surface-landing` |
| Copperfield’s industrial waterfront from the apron | `copperfield-concourse` |
| Ember Rest’s resort concourse | `ember-rest-concourse` |
| Ember Rest with the concourse controls folded away | `ember-rest-quay` |

## The original two worlds

The retail Stuttgart system places **Planet Stuttgart** at [20,577, 0, −43,746] with a 3,000 m radius. Its ring is at [20,991, 0, −40,651], facing 7°. **Planet Baden-Baden** is at [33,263, 0, 45,624] with a 2,000 m radius. Its ring is at [31,336, 0, 44,753], facing −115°. Breisgau uses the 2,000 m ice-moon model and Aalen the 1,000 m blue cratered moon. The chart’s main light radiates from its origin with RGB [252, 153, 53], a 120 km range and the dynamic-direction attenuation curve. Ambient RGB is [40, 40, 40]. Both published landing rings are on the day side. [Retail RH03 system](https://github.com/HeIIoween/opensirius/blob/59ea961ad227433e8b51f8dff6d39c17fcba8250/DATA/UNIVERSE/SYSTEMS/RH03/rh03.ini)

Stuttgart’s original Gaia material has separate green land, dark coastal water and an ice-rich polar texture over a rock detail map. Its atmosphere tint is [0.6, 0.6, 0.8]. The three blue-water material faces on Baden-Baden show turquoise ocean and clouds, including at the poles. Its close detail map shows low-contrast ripples, and the atmosphere tint is [0.45, 0.6, 0.6]. Those observations come from decoding the textures and material records. The rebuilt planets use their own seeded surface geography and artwork. [Stuttgart material](https://github.com/HeIIoween/opensirius/tree/59ea961ad227433e8b51f8dff6d39c17fcba8250/DATA/SOLAR/PLANETS/PLANET_EARTHGRNICE) · [Baden-Baden material](https://github.com/HeIIoween/opensirius/tree/59ea961ad227433e8b51f8dff6d39c17fcba8250/DATA/SOLAR/PLANETS/PLANET_WATBLUCLD)

The published Rheinland flight tour shows Stuttgart’s ring ahead of an amber-lit planet, followed by raised industrial structures against a pale sky. Baden-Baden’s ring approaches a green-blue horizon. Its resort has detached circular towers, turquoise water and a coral sunset. The recording uses ENB and HD enhancements. The retail room files independently identify the first set as the Rheinland cityscape and the second as the PL12 planetary pad, each with its own traffic, landing and launch sequence. [Stuttgart approach at 7:27](https://www.youtube.com/watch?v=rC4_T9v16DM&t=447s) · [Baden-Baden approach at 9:54](https://www.youtube.com/watch?v=rC4_T9v16DM&t=594s) · [Original room definitions](https://github.com/HeIIoween/opensirius/tree/59ea961ad227433e8b51f8dff6d39c17fcba8250/DATA/UNIVERSE/SYSTEMS/RH03/BASES/ROOMS)

## Landing control

Each planet has two working clearance lanes. The chart coordinates locate the center of each steel assembly. Its lane mouths are 198.515 m apart. When a pilot presses F3, a neighboring civilian can still use the other lane. Look for the upper and lower leaves moving around the opening assigned to your ship. O at close range identifies the four gun mounts. The police ring at Copperfield has a veteran crew with green fire. The resort ring has a civilian crew with blue fire. Each gun and door has its own state through Continue. [Copperfield cockpit on clearance](https://infinite8looper.github.io/rook-meridian/previews/copperfield-landing-control.webp) · [Incoming traffic at Ember Rest](https://infinite8looper.github.io/rook-meridian/previews/ember-rest-landing-traffic.webp) · [Original police and civilian outfits](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/loadouts.ini#L1361-L1500)

## Expanded flight scale and native checks

Meridian keeps the two published ring coordinates and headings in its translated chart and expands the worlds to radii of 39 km and 26 km. Their displaced centres keep both moons clear and permit a pilot to fly between original relays above the new horizon. The lowest vertices on the moving doors cleared the terrain throughout both four-second strokes. On two native arrivals, Continue restored lane A and its doors 1.12 seconds into docking. After landing, Launch handed control back at 35 m/s, 307 m above Copperfield and 362 m above Ember Rest. Copperfield opens on Meridian’s industrial waterfront. Ember Rest has an original resort vista composed for its open apron, with a passenger launch below the round observation tower, smaller island hotels and working piers. Its low amber sun illuminates the live ship and service cart from the same side as the painted tower. The distant buildings are painted. The pad, moving traffic and ship fittings are rendered in the game. Choose **View apron** in the Hangar card for an unobstructed view of the water and moving traffic. **Return to concourse** or Escape restores the controls. The original custom landing cinematics remain outstanding. [Current-game quay view](https://infinite8looper.github.io/rook-meridian/previews/ember-rest-quay.webp)

The foreground water moves independently below the nearest seawall. The initial water-only pass changed over 75% of sampled water pixels at desktop and phone sizes. The apron toggle preserves the camera and live traffic. The current scene also moves the palm crowns and occupied windows above that waterline.

At Ember Rest the parked canopy reflects the resort horizon when its surface faces the opening. Turning around the craft brings the darker interior lining into the reflection. Both WebGL and Canvas use the same directional map. The Canvas renderer samples once per glass triangle, so sharp reflections can appear faceted up close. The drive covers use a mipmapped metal sheet in WebGL to reduce shimmer at a distance.

Choose **View apron → Inspect ship** to examine the hull and its installed fittings. Use the arrows beside **Entire ship** or choose a fitting by name. Drag to orbit, pinch or scroll to zoom, and use **Back to apron** to return to the same berth. The view uses the pilot’s finish, equipped weapons, and loaded rounds. [Waylark gun inspection, captured in game](https://infinite8looper.github.io/rook-meridian/previews/ember-rest-gun-inspection.webp)

## Life on the quays

At Copperfield, steam shifts above four separate flues and a working tug crosses the water. At Ember Rest, gusts move individual palm crowns on the far shore and plants on the apron. A passenger launch crosses the inlet, while moored boats stay tied to the pier. Occupied windows have individual switching intervals. The films open the actual concourse and record twelve seconds of its live clock. [Copperfield harbor watch](https://infinite8looper.github.io/rook-meridian/previews/copperfield-harbor-watch.mp4) · [Ember Rest harbor watch](https://infinite8looper.github.io/rook-meridian/previews/ember-rest-harbor-watch.mp4)

## Landing and departure research

The original Copperfield city arrival lasts 15.656 seconds. The camera moves at 2.062 seconds and cuts to the lower view at 6.201. The landing wash starts at 6.687 and engine shutdown at 14.242. Departure lasts 9.250 seconds and the ship joins the outbound path at 2.000. Ember Rest has a 22.875-second arrival with cuts at 2.750 and 12.812 seconds, wash at 12.937, a final suspension movement at 18.281 and shutdown at 20.047. Its 14.687-second departure lifts off vertically and turns toward the outbound marker at 7.186. The separate ring is already playable. Copperfield’s city arrival now follows the ring capture in play. Its camera follows the inbound ship above the industrial harbor and cuts to the covered pad. The pilot’s fitted ship lowers its gear as exhaust stirs the ground. The hull settles into its concourse position while the stair moves alongside. Continue restores both the harbor clock and the current shot. The shot positions are fitted to the local apron painting. Copperfield’s departure and both Ember Rest surface sequences are still open. [Copperfield landing](https://github.com/TheStarport/freelancer-dethorned/blob/fccdd7c70e9476557f3a39215a98e5fcc1343447/RELEASE/SCRIPTS/BASES/rh_03_cityscape_land_01.thn) · [Copperfield launch](https://github.com/TheStarport/freelancer-dethorned/blob/fccdd7c70e9476557f3a39215a98e5fcc1343447/RELEASE/SCRIPTS/BASES/rh_03_cityscape_launch_01.thn) · [Ember Rest landing](https://github.com/TheStarport/freelancer-dethorned/blob/fccdd7c70e9476557f3a39215a98e5fcc1343447/RELEASE/SCRIPTS/BASES/pl_12_pad_land_01.thn) · [Ember Rest launch](https://github.com/TheStarport/freelancer-dethorned/blob/fccdd7c70e9476557f3a39215a98e5fcc1343447/RELEASE/SCRIPTS/BASES/pl_12_pad_launch_01.thn)

## Ring-to-ring flight checks

In compiled Chrome, a pilot took the constructed gate, selected the inbound lane with F3, saved mid-ride, reopened with Continue, then flew from its last relay and docked using F3. On each ride the selected contact, position, velocity and lane clock resumed exactly. The comparison cruise used the same starter hull, from rest on a parallel line 440 m above the relays. Timing measures the time to cross the far relay’s plane, including cruise charge.

| Native flight | Relay length | Lane | Manual cruise |
| --- | ---: | ---: | ---: |
| Eisenmark gate to Copperfield, WebGL | 52.50 km | 23.91 s | 98.48 s |
| Rift-11 gate to Ember Rest, Canvas | 75.00 km | 32.91 s | 138.28 s |

Choose Copperfield on the contact list and order **Dock** to fly the arrival. **Skip landing** opens the concourse immediately. Regenerate the full picture and game-mixer soundtrack with `npm run previews -- --only copperfield-surface-landing --output /tmp/copperfield-film`. [Copperfield landing recorded in game](https://infinite8looper.github.io/rook-meridian/previews/copperfield-surface-landing.mp4)
