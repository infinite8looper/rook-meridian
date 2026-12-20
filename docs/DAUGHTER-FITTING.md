# Arrivals daughter · portrait 03

[Review the six paintings and models](http://127.0.0.1:9135/check.html) or [turn the head and leave a pin](http://127.0.0.1:9135/?view=face-1). This neutral study covers the head and neck. The lower support stays blue. The coat, jeans and boots appear only in the original paintings. Jeremy's visual review is pending. The game and the [original source data](art-reference/hearth/daughter-01/reference.json) remain unchanged.

## Reading the paintings

The daughter is a school-age traveller. Her indicated stature is 1342 mm. Her part is on her left, at the viewer's right in the front painting. No worn equipment or earrings are apparent. Neither the hanging hands nor the portraits establish handedness.

| Cell | Visible evidence and limitations |
| --- | --- |
| face-1 | Broad cheeks, dark brown irises at (223,206) and (317,204), narrow upper lip, lower jaw at row 360. Part near x310. Curls hide most of both ears. |
| face-2 | Right cheek and near lobe under the hair, foreshortened far lid, lower bob to row 365. Used for camera registration and visual checks. |
| face-3 | Right profile with near iris at (380,201), nose tip near (435,243), ear bowl near (253,247), lobe at (257,288), chin at row 355. Far eye and far mouth corner hidden. |
| face-4 | Crown, waves crossing the centre of the back, dark tucked ends around the nape. No face marks. |
| face-5 | Left profile about 9 px higher than the right, near iris at (143,193), lobe at (259,279), chin at row 345. The diagonal part is clearest here. Far eye and far mouth corner hidden. |
| face-6 | Left cheek and partly visible ear. The painted far-side curls extend past what the other angles suggest. Used for registration and inspection. |
| body-1 | Front with a blue raincoat, silver snaps, ribbed yellow sweater, denim and brown lace-up boots. Crown at row 14, eye line near 80 and floor near 710. |
| body-2 | Right oblique. The near sleeve, cuff, hanging hand and boot overlap the torso and far leg in projection. |
| body-3 | Right profile. Hair ends above the lowered hood. The near hand and leg obscure the far ones. |
| body-4 | Rear. Hood thickness and hair width are visible. No eye measurements. |
| body-5 | Left profile. A disconnected strip at the crop edge is outside the figure. |
| body-6 | Left oblique with far arm partly concealed. Useful for the collar and shoulder outline later. |
| rear-1 | Right side of the coat and back of the hood. The face turns closer to profile than the coat. |
| rear-2 | Left side of the coat and the opposite boot. The same head-turn discrepancy prevents using the torso yaw to recover head depth. |

## Measurements

The [camera audit](art-reference/hearth/daughter-measure-03.json) records hashes, camera arrays in yaw, centre, pixels per unit, height and roll order, the original gallery framing, retained points and residuals. We use the shared 1743-unit workspace. Her eye height is (710 − 80) × 1743 / (710 − 14) = 1577.716. Gallery 02 used 1608.003. A physical millimetre in the OBJ corresponds to 1743 / 1342 fitting units. The exported joint records scale both measured points and the fitted eye centres.

The working copy removes one false gap through the right sclera and one isolated body-5 strip. It discards four far-side guesses per profile and triangulates 24 features from the front and visible sides. The obliques set yaw and horizontal alignment from the two iris centres and bridge. The other 19 detector points check each oblique and never drive triangulation. All six angles informed visual adjustments. None qualifies as an unseen test.

| View | Yaw | Mean reprojection error in 02 → 03, px | 03 maximum, px |
| --- | ---: | ---: | ---: |
| Front | 0° | 2.881 → 1.595 | 3.910 |
| Right oblique | 27.5° | 6.322 → 4.276 | 8.890 |
| Right profile | 90° | 4.671 → 1.258 | 3.971 |
| Left profile | −90° | 4.106 → 1.380 | 3.653 |
| Left oblique | −31.5° | 7.079 → 4.194 | 9.939 |

Both scores use the same corrected points, solved again with each camera set. They describe camera consistency. The largest remaining error is the outer canthus in face-6. Moving the whole face to match that eye would shift the bridge away from its painting.

## Construction and checks

The verified CC0 MPFB child target supplies the head topology and the uncompressed starting positions. The loader in `scripts/fit-rook-body.py` checks the base, weights and child target hashes. The daughter’s own jaw heights, width, eyelid openings, cheek depth, bridge, tip and ears drive the deformation. Two local subdivision passes smooth the surface. The two eyes and closed inner mouth are separate inserts. The rounded head and mouth pass a strict triangle-crossing check. The check excludes shared vertices and coplanar contact.

Both halves of the bob meet on the same vertices along the part and nape after rounding. The outward waves, short curls across the forehead, tendrils near the helix and curled-under tips start on the fitted surface. The model contains 6,374 fibres including brows and lashes and 1,689,196 triangles. It is an offline review asset. Fine hair uses four samples per pixel at rest on smaller canvases. Dragging reduces the strand count. A pin stores all ten switches including sampling.

The material maps use eleven independent regions of her own face sheet. Eye whites and irises shade on the eye inserts. Brow fibres and lip colour stay out of the cheek samples. Depth limits keep the face off the back of the head. Checks use a solid marker to exercise every padded map, compare the masks for accidental overlap, and alter the ear and temple pigments to detect projection through the head. A hair-hidden turn exposed a dark mark above the left brow and a second dark patch behind the helix. Restricting the side samples to the cheek and the ear samples to the front of the pinna removed them.

The 24 turns at 15° increments use a centred camera and the frontal scale. Both profiles show the near iris and sclera with zero far-eye samples. At 90° the visible areas are 65.50 and 40.75 px². At 270° they are 65.00 and 41.50 px². No blue support appeared in the 512 × 412 crop. No scalp sample above y1510 and behind z−30 showed through the bob.

## Visual comparison

[Portrait measurements](art-reference/hearth/daughter-portrait-03.json) cover native rows 0–359 of each cell, using half coverage for the silhouette. Overlap is intersection divided by union. Colour is the mean absolute difference per channel on the shared pixels, on a 0–255 scale. The overlap region changes with the model.

| Cell | Silhouette overlap 02 → 03 | Colour error 02 → 03 |
| --- | ---: | ---: |
| face-1 | 74.61% → 92.29% | 13.12 → 17.47 |
| face-2 | 81.20% → 87.95% | 29.66 → 22.09 |
| face-3 | 80.80% → 93.26% | 14.81 → 21.66 |
| face-4 | 80.86% → 91.69% | 12.21 → 16.22 |
| face-5 | 83.41% → 94.06% | 12.13 → 22.63 |
| face-6 | 75.38% → 86.18% | 25.93 → 21.44 |

The revised silhouette follows the paintings more closely at every angle. Only the two oblique colour scores improve. The front eyes are a little more open, the lower eyelid creases and jaw shadow are stronger, and the ear bowls are softer than the painted ones. The curls still read as coarser groups, especially in the side views. Face-6 lacks some far-side hair and the back outline flares more at the sides. Future work should check curl direction and density against both profiles before changing the head width. The clothed standing views provide context for a later collar study.

## Rebuild

Use Node 22, ffmpeg, the local verified donor and the Python interpreter from the [offline setup](REFERENCE-FITTING.md#rebuild-the-offline-review). Set `ROOK_DONOR` and `ROOK_PYTHON` there. Keep the original gallery and every frozen study intact. This rebuild writes only to a fresh scratch folder.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DAUGHTER_BASELINE="$reviews/neutral-cast-02/daughter"
scratch="$(mktemp -d)"
export DAUGHTER_03="$scratch/portrait"
node scripts/play/daughter-measure-audit.mjs "$ROOK_DONOR" "$DAUGHTER_BASELINE" "$scratch/measure.json"
node scripts/play/daughter-portrait.mjs "$ROOK_DONOR" "$DAUGHTER_03"
node scripts/play/daughter-portrait-audit.mjs "$DAUGHTER_03" "$DAUGHTER_BASELINE" "$scratch/portrait.json"
node scripts/play/daughter-turns.mjs "$DAUGHTER_03" "$scratch/turns"
cmp "$scratch/measure.json" docs/art-reference/hearth/daughter-measure-03.json
cmp "$scratch/portrait.json" docs/art-reference/hearth/daughter-portrait-03.json
node --test tests/daughter-portrait.test.mjs
```

The local archive is `$reviews/daughter-portrait-03`. With port 9135 free, run `node scripts/play/serve-layers.mjs "$reviews/daughter-portrait-03" 9135`. The comparison is read-only. Pins use a separate append-only log tied to the study digest. The viewer tests exercise the exported HTML with an isolated in-memory notes endpoint.

Two clean builds matched byte for byte, including the comparison, HTML viewer, meshes, joint measurements and source sheets. The nine tests passed with both local inputs and the frozen candidate available. The archived copy matched the candidate. Study `421ef9869383c0ee` served the expected comparison digest and had zero notes before and after the read-only checks.
