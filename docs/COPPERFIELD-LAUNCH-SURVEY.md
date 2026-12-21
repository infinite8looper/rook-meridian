# Copperfield’s warehouse launch

The small black cabin boat below the tobacco-coloured warehouses is visible from the ordinary apron on both desktop and portrait. At its painted position, its hull occupies about 88 × 35 screen pixels on desktop and 92 × 37 on a phone, including the wheelhouse. A replacement should first register to the source at rest. The actual painting is 2172 × 724. Coordinates below use the renderer’s 1040 × 347 design frame, origin at top left. Multiply each axis by 2172/1040 or 724/347 to sample the original without rescaling it. [Original painting](../assets/art/horizon-industrial.webp) · [Published quay film](https://infinite8looper.github.io/rook-meridian/previews/copperfield-harbor-watch.mp4?capture=fb3cd40c7591753a)

## What the painting establishes

| Landmark | Design pixels | Reading |
| --- | --- | --- |
| Hull and dark contact line | Left extremity (575, 176.5), right extremity (611.5, 176.5). Contact runs from approximately (576.5, 179.6) to (610.7, 178.3). | Dark gunwale and hull side above the seam. Broken highlights and a second dark band below belong to the water. |
| Cabin | Warm side windows across x 582–601 at y 171–176. Low deck at either end around y 175. Raised house around x 596–601, top around y 166–168. | Keep the long, glazed side and short upper house distinct. The upper rig is only a few source pixels wide against the warehouses. |
| Heading | A long, broken, pale line runs left of the hull through approximately (550, 181). A short, bright crease touches the right end near (612, 178). | A screen-right, slightly receding heading fits the longer trailing wash and the narrow right bow wave. A still cannot establish speed. No mooring line or attachment is resolved. |
| Background and foreground | The warehouse quay edge runs from about (575, 174) to (615, 172) behind the cabin. Warm water columns continue well below the boat. | The apron roof, rail and ship occupy a separate near layer. The crossing tug is also physically nearer and its upper fittings can cover the launch. Draw the launch before both. |

**Clean plate.** Remove the hull along its contour, reconstruct the missing masonry and quay lip above the water, and use adjacent water from the same row underneath. The current water polygon makes a deliberate notch through (575,174), (576,181), (612,180), (615,172). Restore the quay edge across that notch before shading the newly exposed water. Inspect the left trail in x 535–577, y 178–183, the right crease in x 610–633, y 176–180, and the reflected hull in x 575–612, y 179–183. These are inspection bounds, not rectangular erase masks. At individual pixels the old trail merges into unrelated ripples. Preserve the vertical amber columns and diagonal open-water crest below y 185. [Water mask](../src/port-water.js) · [Apron assembly](../src/port-vista.js)

## One three-dimensional fit

The existing traffic camera gives water-plane depth `Z = 4120/(v−148)` and cross-channel position `X = (u−520)Z/515`, in metres. Its camera height is 8 m. A point at height H reprojects to `(520+515X/Z, 148+515(8−H)/Z)`. The left and right waterline readings above give (X,Z) = (14.30,130.38) and (23.95,135.97). The resulting centreline is **11.15 m long**, bearing 30° away from a screen-right broadside. A one-design-pixel waterline error changes inferred depth by roughly 4.3 m here. The length, yaw and beam are coupled estimates from one image. [Projection used by the game](../src/port-air-traffic.js)

Build these sections from the left stern toward the right bow. The half-beams and submerged form are authoring choices. The last column is the centreline reprojection of the chosen visible top. It gives a reproducible registration check before fitting windows and rails.

| Distance from stern (m) | Half-beam (m) | Visible top above water (m) | Feature and projected point |
| ---: | ---: | ---: | --- |
| 0.00 | 0.40 | 0.98 | Narrow transom (576.5, 175.7) |
| 1.67 | 1.12 | 0.96 | Open aft deck (581.8, 175.6) |
| 3.34 | 1.24 | 2.02 | Lower cabin roof (587.1, 171.3) |
| 5.57 | 1.26 | 2.05 | Cabin side (594.0, 171.0) |
| 7.25 | 1.17 | 3.18 | Raised wheelhouse (599.1, 166.5) |
| 8.70 | 1.02 | 0.99 | Foredeck (603.4, 174.8) |
| 10.15 | 0.62 | 1.02 | Bow shoulder (607.7, 174.5) |
| 11.15 | 0 | 1.08 | Stem (610.7, 174.2) |

## Clear passage and screen coverage

A candidate track uses the following projected waterline centres, left to right. Unproject first and steer in metres. The points bend the launch toward the apron before it passes the larger open-framed vessel on the right.

```text
(265,214.8) (325,208)   (395,196)   (440,190)   (530,181.7)
(593,179)   (640,177.4) (675,177.3) (704,179.8) (741,186.5)
(778,191.8) (830,196.8) (905,194.5)
```

With straight joins in world space, sampling 61 positions per leg gave **10.1 m** minimum centre-to-boundary clearance from the surveyed quays and fixed hulls, including the water restored at the launch’s old seat. Across all tug phases the closest approach to its projected bow–stern axis was **11.0 m**. A conservative 5.72 m radius encloses the proposed launch at any yaw. Allowing another 3 m to either side of the tug axis leaves about 2.3 m at the closest sample. The wave recorder at (643,209) remains at least 38.6 m away. Recheck swept hulls when rounding the turns or changing the beam. Time the passage in metres per second so the near end naturally covers more pixels. The offscreen continuation and turnaround are unobserved. [Existing tug course](../src/port-atmosphere.js)

Chrome’s native 1280 × 800 WebGL apron projects (593,179) to **(709,412)**. The 390 × 844 Canvas apron gives **(183,434)**. Their visible design-x intervals are about 300–829 and 521–674 respectively. The original seat and its directional change are legible in both. The bend around the large vessel is outside the portrait crop. On a wide panorama the proposed endpoints may be visible. A service loop needs a real turn or a continuation behind an occluder before resetting there. [Harbor camera study](BACKGROUND-MOTION.md)

## Fitted hull

`copperfieldLaunchMesh()` returns cached `points` in starboard metres, height above calm water, and distance forward from the stern. Each face supplies outward-wound vertex indices and painted ink. The model spans 11.15 × 2.52 m. Four starboard strake faces also have `photoUV` coordinates in design pixels, in the same order as their vertices. To sample their original plate, multiply by the source image dimensions as above. The glazing, window reveals, shaded roof, deck rail and fittings have their own physical sections. Clip the −0.49 m submerged keel at the live water surface before drawing the visible hull or its reflection.

The fitted outline projects to x 575.56–610.79 and its mast tip to y 165.71. Each horizontal extremity lands within one design pixel of the painted hull. A cross-product check found a nonzero first triangle on every face and an outward normal on all 104 longitudinal hull panels. The lower hull and far-side glazing will first become visible from a new angle in motion. Their shape and material are inferences from the visible side. [Launch mesh](../src/copperfield-launch-mesh.js)

## Taking the launch off the painting

At six seconds of quay time the launch reaches the photographed station. At sixteen seconds it has cleared the warehouse lights, exposing the quay lip, masonry and broken reflections that were hidden behind its cabin. The reconstruction uses a generated view of the empty waterfront, registered on the warehouse windows, lamps and quay edge. A feathered alpha mask accepts only the hull, its reflection and the old wash. The final 214 × 55 source-pixel patch has about 22% average coverage. The unaltered industrial painting still supplies the launch colors, the surrounding water and the waterfronts at other ports. [Clean patch](../assets/art/copperfield-warehouse-quay.webp) · [Runtime assembly](../src/port-atmosphere.js)

The mesh has a depth map at the reference bearing. Each frame projects the original painted color onto surfaces actually visible at that bearing. Turning exposes the modeled bow, transom and cabins. The unseen port-side strakes and glazed bays borrow the painted detail from their opposite panels, blended with the port-side lighting. The waterline clips the keel. Each vertical slice of the reflected hull meets its own part of the contact line, then moves with the local wave field. The sun projects the hull onto a separate water shadow. Narrow white patches form at the bow. The stern leaves two diverging disturbances on its earlier world-space course, which bend the water underneath. Shoal reflections, propeller turbulence, diffraction around harbor walls and the vessel's mass-dependent response are still approximations. [Warehouse renderer](../src/copperfield-warehouse-launch.js)

The closed course is 310.3 m long. The launch reaches 1.70 m/s in open water. Slowing ahead of both bends and accelerating out gives a 210.0-second circuit. Both turns remain continuous even with the whole painting in view. The swept-hull regression covers independent tug phases and the restored water boundary. The measured minimum hull clearance from the shoreline is 6.85 m. A conservative launch envelope stayed at least 2.87 m clear of the tug in the sampled crossings. These are checks of the authored route. [Course and clearance tests](../tests/copperfield-launch-course.test.mjs)

Regenerate the 28-second passage with `node scripts/generate-previews.mjs --only copperfield-warehouse-launch --output dist/review/warehouse-launch`. Add `--canvas` and use a second output folder for the software view. The capture opens the running apron and compares the finished movie at six and sixteen seconds to fresh hull-visible and hull-hidden frames at the same quay clock. At eighteen seconds it checks the propeller trail against a second pair of live stills. Watch the ship clear the old berth, then turn toward the camera near the end. The distant vessels still embedded in the painting have separate art and motion work ahead.
