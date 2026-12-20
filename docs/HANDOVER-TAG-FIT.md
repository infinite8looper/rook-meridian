# Hearth ignition tag

The close-up in [the handover painting](../assets/art/hearth-handover.webp) shows a triangular metal plate with an open grip, two worn orange stripes, three dark fasteners, a round ring, a rectangular eye and a doubled fabric loop. The [mesh factory](../src/handover-tag.js) builds those parts in three dimensions. The original painting supplies the face patina, front edge and woven material. All other surfaces use vertex colours.

## Measurements

The 1672 × 941 source contains a single oblique view. For repeatable picks, take the crop from (733, 706) to (1085, 840) and enlarge it four times. Extending the long edges through their rounded corners gives (77, 307), (746, 430) and (622, 80) in that crop. I assumed a 132 mm equilateral blank to fit the existing two hand targets. The scale, reverse face, hidden clip and depth of the hardware are inferred.

Let u follow the near edge, v point to the apex and h measure height above the bench, all in millimetres. The weak-perspective registration in enlarged crop pixels is

```text
x = 481.667 + 5.06818 u + 1.84140 v
y = 272.333 + 0.93182 u - 2.52372 v - 4.67 (h - 10.3)
```

The [fixture](../tests/handover-tag.test.mjs) checks eight outer and inner rim picks. Nearest projected vertex distances span 0.12–3.13 native pixels. These are fit checks on the same source. They say little about unseen depth. The ring on the model crosses more of the opening in this projection than it does in the painting, allowing it to pass under the bridge and through both eyes.

| Part | Geometry in mm | Triangles |
| --- | --- | ---: |
| Plate | Rounded 125.50 × 109.82 outline, 10.30 face height, raised 10.52 lip, relieved bridge | 528 |
| Enamel | Two 9.5 wide oblique stripes with flecks at the rolled edge | 144 |
| Sockets | Centres (u, v) at (−47.4, −29.86), (−40.56, −17.45), (46.7, −27.15), ferrules and hex inserts | 624 |
| Contacts | Three feet and a backing with six gold pads clear of the bench | 308 |
| Ring | 31.4 centreline diameter, 4.16 wire, joining sleeve | 956 |
| Swivel | Rounded eye of 3.46 wire with a vertical pivot | 396 |
| Clasp | 21.4 × 18.4 × 18.7 core, side plates, slotted heads, ribbed latch | 408 |
| Loop | 13.02 wide webbing with a concealed return, twist and raised selvage | 1,512 |

## Runtime

`buildHandoverTag({mesh}, {swing: 0})` takes the native empty mesh constructor. The second argument is optional. A swing from −0.18 through +0.18 radians turns the clasp and loop about the pivot at construction time. The game caches the neutral build. No animation or extra load is required per frame.

The returned physical mesh has 4,876 triangles in 48 closed shells. `layers` gives contiguous vertex ranges as `{start, count}`. `anchors` records local metre positions for the plate, aperture, ring, swivel and clasp. `surfaceAtlas` points to the existing `art/hearth-handover.webp`. Negative U selects plain material. Vertex colours also provide a fallback while the atlas loads.

The local metre transform is `[−20 − v, h − 1.5, u − 4.4] / 1000`. Draw the mesh and its separate `shadow` at `room.tag`, unit scale, `V.basis(.22)`, default material. The 618 upward-facing contact triangles travel with the tag at 0.10–0.14 mm above the bench. Their opaque colour approximates the nearby patina. Both holes stay open. The shadow belongs only on this bench.

The three feet, ring and tape reach the 0.9785 m worktop. With the 390 mm slide and both stops, all tested geometry and contact tint stay within bench-local x 3.815–3.944 m and z 2.897–3.524 m. The projected grip centres land on the right rail and face. Kade pitches her palm down by 0.24 radians and raises the grip 4 mm to clear the ring. Both adjustments fade on release. Rook starts his reach at 2.40 s and completes it at 3.23 s with a 0.21 radian downward pitch. His later approach leaves room for Kade’s fingers.

## Verification

```sh
node --test tests/handover-tag.test.mjs
node scripts/audit-mesh-culling.mjs --only loanerTag --grid 64 --all
```

Six tests cover the source digest, draw budget, deterministic buffers, paired edges, winding, positive volume, fastener attachment, links, clearance and registration. The crossing check welds coincident vertices and examines each shell and the joints at five swivel angles. The culling audit found 11,084 first hits across 26 directions with zero lost surfaces.

The integration test records the real four hand meshes and the physical tag submitted by `drawMotorPool` after reach limits. Eleven samples from 1.00 through 3.55 s must clear the worktop and have no strict hand-to-hand or hand-to-tag triangle crossings. At 1.58 s for Kade and 3.55 s for Rook, translating the active hand 1.2 mm straight down in the test must find the plate. A denser check of the two active hands at 56 samples spaced 0.05 s apart found no crossings. These samples cannot prove continuous clearance between frames or rule out coplanar contacts.

For the software view, set the invited outfit stage to `hearthMeetings.outfit.length` with clock 6. Inspect `bayView` set to `tag` at ages 1.58, 2.57 and 3.55, and `bench` at 2.15. I checked those frames at 1672 × 941. The close shots show the clasp and weave clearly. The hands obscure much of the ring during transfer, and the lamps brighten the face relative to the painting. The wider shot preserves the orange stripes. Browser GPU and phone rendering remain unchecked.
