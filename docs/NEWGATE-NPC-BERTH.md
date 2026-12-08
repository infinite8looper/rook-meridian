# Golden Harbor custody transfers

In Ironmere, a prisoner transfer from Sheffield reverses its open route after servicing the prison. Its nine-turret armored carrier and its accompanying police ships use the four-leaf visitor lock, A. A two-pod transport uses one of the exterior medium posts, B or C. Each post holds one ship throughout service. Following ships wait for that post to clear. The large post is D.

Freelancer’s `DATA/UNIVERSE/SYSTEMS/BR02/Br02.ini` places `Br02_03` at (3572, 0, 30750) and `Br02_01` at (34643, 0, −13224). The two `path_bowex1` cylinders connect the station approaches. `DATA/MISSIONS/ENCOUNTERS/tradep_armored_prisoner.ini` assigns the prisoner ship and two escorts to a trade patrol guide. Both endpoint bases admit the participating faction in `DATA/MISSIONS/mbases.ini`. The reconstructed engine’s `Content/SpawnPlacement.cpp` (1543–1629) hands the guide its target pair. `Content/PatrolGuides.cpp` (1076–1157) orders the ahead target, waits 20–30 seconds after docking, then swaps the targets. `Server/server_gameobject.cpp` (2559–2566) distinguishes landing from remaining physically moored at a small, medium or large external fixture.

The receiving tunnel behind A is 78 m deep in this reconstruction. That is an allowance for the fitted carrier at the charted berth datum. The first version’s 44 m rear bulkhead intersected its bow 19.5 m before the ship reached its seat. The independent prison rescue location retains its own 44 m tunnel.

Run `node --test tests/newgate-npc-berth.test.mjs tests/newgate-patrols.test.mjs tests/newgate-perimeter.test.mjs`. The fitted test sweeps the actual hull and attached equipment against the station, sleeve and four moving door meshes during ingress and launch. The external service test exercises both medium posts and a waiting third transport. A dated save without a stored door phase falls back to its ship’s assigned berth.

The Chrome review used a Chapter 13 Capstan observer and a Free Flight observer. In a close approach staged near the visitor mouth, the signed pilot resumed with the shared lock exactly 18% open at 0.60 seconds. The Free Flight check followed the admitted encounter for 9.28 km into the prison with no mine trigger crossings. Both ships left at 167/167 hull with a Sheffield-bound order. An independent Canvas observer also witnessed docking and release. The clock/pose receipts are `/private/tmp/rook-bowex-partial-webgl.json`, `/private/tmp/rook-bowex-native-berth-canvas.json` and `/private/tmp/rook-peer-latest-berth-canvas.json`.

## Reviewing the onboard guns

[Join the Chapter 13 convoy locally](http://127.0.0.1:30795/convoy.html) to inspect the carrier from a moving formation. The first visit opens the signed Capstan checkpoint. On return it resumes the pilot saved on this local origin. The cockpit target and Contacts scanner both show nine separately identifiable Hooktooth turrets. The two escorts have different pilot grades. A checkpoint from the first convoy build now restores each work order with its grade displayed once and keeps the time of the original scan.

The physical placement still needs a ship-specific pass. On the current carrier at scale 15, the first two socket centers both lie on the centerline 16.34 m aft of its origin, one above the hull and one below. In the original compound these are a left and right pair, 18.97 m apart at the same height. The transport has ten fixtures. The police fit occupies the first nine. The table gives the compound's own coordinates, before conversion to Meridian's positive-Z-forward convention. The yaw limits are relative to each fixture's own orientation. [Original armored transport compound](https://github.com/HeIIoween/opensirius/blob/59ea961ad227433e8b51f8dff6d39c17fcba8250/DATA/SHIPS/UTILITY/TRANSPORT_ARMORED/transport_armored.cmp) · [Police transport loadout](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SHIPS/loadouts_utility.ini#L351-L371)

| Fixture | Position in original hull | Horizontal travel |
| --- | --- | --- |
| 01, 02 | (−9.49, −3.19, 8.28), (9.49, −3.19, 8.28) | −150° to +150° each |
| 03, 04 | (−1.53, −3.50, 13.42), (1.58, −3.50, 13.42) | −135° to +135° each |
| 05, 06 | (2.89, −0.26, −9.81), (−2.87, −0.26, −9.81) | −130° to +40°, −40° to +130° |
| 07 | (0.00, 5.11, 8.97) | Full circle |
| 08, 09 | (−0.57, −3.09, −2.63), (0.56, −3.09, −9.28) | −45° to +70° each |
| 10, empty | (0.07, −4.83, 7.35) | −180° to +180° |

Fit the hull’s armor under each shoe before moving the hardware. Carry the hinge normal, rest bearing and stop angles into the visible barrel, shot origin and collision checks. Compare both sides in a moving external view, then sweep all nine fittings through berth A again. Include the Juniper survey lighter, which also carries a nine-turret fit at a different model scale.
