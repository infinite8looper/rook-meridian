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

## Standing study 04

[Compare all eight angles](http://127.0.0.1:9138/) and inspect the [measurements](art-reference/hearth/daughter-stance-04.json). Only the two clothed sheets and blue engineering overlays reach this read-only page. The underlying standing mesh stays offline. The viewer lets you compare both poses with both camera registrations, switch the marks on, enlarge any crop and vary the overlay from 0 to 100%. This is a neutral placement study awaiting review. The painted clothing, hood and footwear do not yet have corresponding fitted garments.

### Measurements and continuity

The body uses the same hash-verified child donor and 1743-unit frame as portrait 03. The 1342 / 1743 conversion gives an eye line of 1214.806 mm and a highest curl at 1340.027 mm. The nominal 1342 mm stature sets the scale. The roughly 2 mm crown difference remains visible in the record.

The 03 portrait occupies the original donor indices along a loop of 68 vertices. Only the blue shoulder support below y1360 transitions to the standing fit. The model retains all 67,501 original vertices and 134,904 triangles wholly above that boundary and all the separate portrait details, including 5,670 hair strands. The audit records digests for the fixed region, details and curls. The integrated form is a single closed surface with 92,822 vertices, 185,640 triangles, Euler characteristic 2 and no split fans. The initial 354 strict crossings comprised 314 at the hands and 40 at the feet. The adjusted rounded surface has none. Sampled hand-to-thigh gaps are 16.917 mm on her left and 21.153 mm on her right. Cloth still needs its own contact check.

I used the front and back centres, both profile axes, the first dense curls and the visible boot floor to register the six standing cameras. The obliques use visible limb and hand rays with reduced weight on individual fingers. A 2.6 px adjustment on body-6 aligns its near cuff after the point solve. The near wrist anchors each palm and the fingers follow the measured bend on their own side. Small offsets through the donor weights separate the thumbs from the index fingers. The left hand in body-2 has 21 null slots. Its outline can be inspected but it supplies no point measurements. The far sides in the two profiles are excluded.

The rear paintings differ in vertical proportions and head direction. I fitted their yaw and horizontal offsets against the fixed pose, giving less weight to the less reliable far hand. They supply no triangulation rays. Both retain the crown and floor. The painted near eyes sit roughly 36 px to either side of the common torso-aligned projections. No separate head rotation or face reshaping was applied. The hair partly covers the painted face on these two overlays. The visible eyes in the five standing views differ by at most 5.13 px horizontally and 4.30 px vertically. The hair extends beyond the paint on the obliques, particularly body-6.

### Native pixel errors

The initial form is the shared measured child fit with the 03 head attached. The columns show mean pose / finger distance to detected marks. “Cameras only” uses the initial body with the new views. “Pose only” uses the fitted body with the initial views. All four combinations use the same fixed portrait. Rear cells are nearly twice the resolution of standing cells.

| Sheet | Initial | Cameras only | Pose only | Both |
| --- | ---: | ---: | ---: | ---: |
| Six standing | 6.35 / 6.95 | 6.57 / 7.89 | 7.67 / 8.00 | 4.81 / 2.79 |
| Two rear | 19.70 / 26.10 | 23.27 / 20.20 | 18.56 / 33.14 | 18.45 / 20.08 |

| View | Fitted yaw | Pose | Fingers | Visual check |
| --- | ---: | ---: | ---: | --- |
| Front | 0° | 4.17 | 3.05 | Left fingertips a little wide. Boot sides contained. |
| Right oblique | 37.5° | 4.56 | 2.94 | Far fingers partially obscured. Compare near thumb to cuff. |
| Right profile | 90° | 4.64 | 2.41 | Hand extremes and lowest tip within 0.38 px. |
| Back | 180° | 4.69 | 2.88 | Hood hides the shoulder line. Check wrist roll. |
| Left profile | −90° | 5.10 | 2.68 | Hand extremes and lowest tip within 2.34 px. |
| Left oblique | −22° | 5.77 | 2.59 | A small part of the heel projects outside the paint. |
| Rear right | 144° | 17.06 | 21.20 | Near fingers 14.19 px low. Far boot extends inside the painted gap. |
| Rear left | −151° | 19.83 | 18.97 | Near fingers 14.88 px low. Far sleeve and calf remain uncertain. |

Standing wrist error fell from 8.20 to 6.18 px. The rear wrist mean fell from 16.52 to 10.36 px. The worst rear finger error remains 43.61 px. The rear pose mean on the left, front pose mean and right oblique pose mean worsened slightly. Shared shoulder spill counts also include the bottom of the bob. Inspect the individual hand, shoulder and foot crops before approving the fit.

### Heel and sole room

Both feet end 31.054 fitting units or 23.91 mm above the floor, leaving room for the tread. With perspective, the minimum projected gap is 3.47 px in body-2 and 5.25 px on the near shoe of each profile. The profile silhouette leaves 14.58 / 11.03 px behind the right / left heel and 13.58 / 16.12 px in front of the toes. The rear near heels improved from 7.98 / 6.04 px outside to 2.45 / 3.05 px inside the painted boot bounds at fixed current cameras. These are horizontal extents. They do not establish clearance inside a future boot mesh.

### Reproduce the overlay

Use the setup described above and the exact 03 archive. The developer scripts refuse existing output folders or report files.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DAUGHTER_03="$reviews/daughter-portrait-03"
scratch="$(mktemp -d)"
export DAUGHTER_04="$scratch/standing"
node scripts/play/daughter-stance-review.mjs "$ROOK_DONOR" "$DAUGHTER_03" "$DAUGHTER_04" "$scratch/stance.json"
node scripts/play/daughter-stance-review.mjs "$ROOK_DONOR" "$DAUGHTER_03" "$scratch/repeat" "$scratch/repeat.json"
cmp "$scratch/stance.json" "$scratch/repeat.json"
cmp "$scratch/stance.json" docs/art-reference/hearth/daughter-stance-04.json
cmp "$DAUGHTER_04/index.html" "$scratch/repeat/index.html"
node --test tests/daughter-stance.test.mjs
```

Two independent builds produced identical reports and identical pages, digest prefix `ad6643ab77493582`. Five tests cover the scale, fixed head, continuous form, all 32 blue overlays, control combinations and server. The local archive is `$reviews/daughter-stance-04`. With port 9138 free, run `node scripts/play/daughter-stance-review.mjs serve "$reviews/daughter-stance-04"`. Both page routes returned the expected digest. The comparison has no notes endpoint.

## Raincoat and knit study 05

[Compare her two layers](http://127.0.0.1:9141/) against [the measured fit](art-reference/hearth/daughter-shirt-05.json). Toggle **Knit only** to inspect the sweater on the same blue form. The overlay blends against each of the eight clothed paintings. Open any pair or turn to enlarge it. The waist below the knit remains blue for the later jeans fitting. This is a review copy. No geometry or source material for rendering skin is embedded in the page.

### What the paintings establish

The front view puts the neckline near row 158, the end of its ribbing near 171 and the ribbed waist at 317–342. The side paintings show the coat hem below that band, the backward curve of the hood, the slope of the pocket openings and the shorter inner ends of the cuffs. The rear paintings show two hood seams, a transverse back seam and the bound lower edge. The hidden back and sleeves of the knit are inferred. I chose a long sleeved pullover with narrower ribbing above the wrists, inside the raincoat cuffs.

Both patterns start from the fixed 04 surface. Horizontal support planes follow the child's own shoulder crest, arms and torso. At the tightest waist sections the arms sit about 11 mm from the sides. The separating planes rotate as the hands come forward. The sweater has a continuous neckline, two cuffs and a hem. The raincoat has an open front, shaped fastening tapes, cuff gathers and a rolled hood with its top folded forward. The collar flaps, raised slash welts, ten front snaps, two collar snaps, two pocket snaps, slider and pull ring have individual surfaces. Stitch lines, rib columns, zip tape and most small puckers use material relief. The pocket interiors and zipper teeth are unfinished. The slider and snaps are static.

All colour samples use daughter-01. Separate masks retain the golden knit, neck rib, waistband, coat front, back, sleeve, hood, hem, cuff, blue trim and bright hardware. Angled yarn and shell grain stay attached to the garment in every turn. The underlying body is the blue 04 form with the original lower curls in the crop.

### Checks and limitations

The 23 pieces have 308,464 triangles. No strict crossings were found against the fixed form, within the sweater, between garments or within the raincoat and its details. This test excludes coplanar contact and triangles sharing vertices. The lowest curl is 12.009 mm above the highest cloth sample. Nearest sampled hand vertices to the coat are 5.142 mm on her right and 5.412 mm on her left. Corresponding knit distances are 13.864 and 17.408 mm. Those distances measure sampled vertices below y834 against low garment vertices. They do not bound the full distance between triangles.

The raster check uses all eight views and 24 horizontal turns. A diagnostic strip joins the two front edges so the visible sweater and the blue jeans area can be counted separately from leaks. There were no unexpected blue samples or exposed knit outside the opening in the checked bands. The knit check runs from y930 on the torso or y863 on the arms to y1350. The coat check starts at y844 or y826, respectively. The separate knit visibility check uses y866–1347. Inspect the boundaries outside these ranges visually.

Each row compares the left and right outer coat edges between fitting levels 1320 and 856. Units are native pixels. The mean of the fourteen front snap errors is 1.714 px. The left pocket snap is farthest from its mark at 4.182 px. These anchors informed the fit.

| View | Mean edge error | Largest error | Mean centre shift |
| --- | ---: | ---: | ---: |
| Front | 1.21 | 3.97 | +0.41 |
| Right oblique | 4.37 | 13.25 | +3.24 |
| Right profile | 4.43 | 11.50 | −2.70 |
| Back | 1.38 | 5.00 | −0.55 |
| Left profile | 3.73 | 10.97 | +1.43 |
| Left oblique | 1.97 | 6.03 | +0.35 |
| Rear right | 17.02 | 42.75 | −7.09 |
| Rear left | 22.95 | 37.00 | +4.31 |

The larger rear cells remain the weakest matches. The rendered stance spans about 34 and 46 px more than the painted sleeves there. Both retain the head turn discrepancy from 04. The neutral arm gaps remain visible from the front and back, the side hood folds have a sharper contour than the painted arc and the elbow ridges are more regular. The knit shoulder line still shows some of the support shape under the coat. Keep those differences visible for review.

### Rebuild and serve

Use the donor and Python setup above. Both previous archives must be present. Choose empty destinations for the two independent exports.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DAUGHTER_03="$reviews/daughter-portrait-03"
export DAUGHTER_04="$reviews/daughter-stance-04"
scratch="$(mktemp -d)"
export DAUGHTER_05="$scratch/first"
node scripts/play/daughter-shirt-review.mjs "$ROOK_DONOR" "$DAUGHTER_03" "$DAUGHTER_04" "$DAUGHTER_05" "$scratch/first.json"
node scripts/play/daughter-shirt-review.mjs "$ROOK_DONOR" "$DAUGHTER_03" "$DAUGHTER_04" "$scratch/second" "$scratch/second.json"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/daughter-shirt-05.json
cmp "$DAUGHTER_05/index.html" "$scratch/second/index.html"
node --test tests/daughter-shirt.test.mjs tests/daughter-stance.test.mjs
```

Both exports matched byte for byte, including page digest prefix `3d07a83e3285ae8f`. The fixed review is at `$reviews/daughter-shirt-05`. With port 9141 free, use `node scripts/play/daughter-shirt-review.mjs serve "$reviews/daughter-shirt-05"`. The loopback server verifies the page digest and permits only GET and HEAD for the page.

## Jeans and boots study 06

[Open the comparison](http://127.0.0.1:9144/) or inspect [the measured fit](art-reference/hearth/daughter-lower-06.json). The read-only page contains eight clothed comparisons, ten detail views and 24 turns. The exposed hands retain their 04 blue material. The tread view isolates the bottoms of the two boots. The page contains no meshes or persistent controls.

### Reading the references

The straight jeans show their inner and outer seams on the front and back paintings. Both profile paintings supply knee depth, the rear curve of each leg and the toe and heel outlines. The front cuff ends near row 654, the back near 660. I retained their common 04 camera fit and placed the lower edge around 137 fitting units high. Behind the coat, the bottom edges of the two back pockets show a V with two rows of contrast stitching. The hidden waistband, tack, loops, pocket tops and fly construction are estimates. The openings and seams are visual details on a closed fastened garment.

The legs share one continuous denim surface from the waistband through the fork. Separate pieces supply the two pocket patches, two scoop edges, belt loops, fly shield and metal tack. The main creases cross the knees on a diagonal, with shorter folds above the turned cuffs. The side seams, fading, scuffs, stitching and cuff grain are fixed to rest coordinates. Material patches come from the clothed daughter-01 body and rear paintings.

The feet splay out from the heel centres. Each boot shares its leather and outsole edge along 144 vertices. The raised heel counter, toe wrap, welt, instep and tread relief follow the boot surface. Each tongue lies beneath two facings, six pairs of eyelets, six lace bars and five diagonal crossings. The visible lace count varies by view, and the ends are hidden. I chose the six rows and a chevron tread with lengthwise channels from the visible spacing and side grooves. The paintings do not show the underside or establish a threading route inside the shoe.

### Checks

The 63 lower pieces have 134,066 vertices and 263,612 triangles. Each has a connected surface and continuous vertex fans. The jeans have three boundary loops and each boot shell has a single opening at the top. Both heels and both forefeet touch the floor. The final build has zero strict triangle crossings within the pieces or against the standing form, hands, 05 upper garments and other lower pieces. Strict tests exclude shared vertices and coplanar contact. None of the eight pairs, ten detail frames or 24 turn renders expose the underlying blue form outside the hands.

| Sampled location | Minimum gap in mm |
| --- | ---: |
| Waist to form | 1.060 |
| Waist to sweater | 0.531 |
| Jeans to knee | 8.118 |
| Jeans to right / left hand | 13.049 / 7.397 |
| Boot to heel / ankle | 8.546 / 9.114 |
| Boot shaft to trouser cuff | 5.609 |
| Lowest foot point above the welt level | 6.201 |

The gap checks use 48 horizontal rays at successive heights, except for the closest sampled hand and outer thigh vertices and the vertical welt check. These are neutral pose samples. Check the tight waistband again before changing the pose.

The table reports the mean of the absolute left and right outer edge differences in native pixels. The measured leg band spans fitting heights 636 to 166, clear of the hands. The boot band spans heights 115 to 23 so the ground shadow stays outside the measurement.

| View | Jeans | Boots |
| --- | ---: | ---: |
| Front | 1.62 | 1.79 |
| Right oblique | 3.62 | 7.14 |
| Right profile | 2.37 | 3.29 |
| Back | 2.37 | 3.00 |
| Left profile | 1.62 | 3.28 |
| Left oblique | 4.08 | 5.33 |
| Rear right | 11.00 | 9.03 |
| Rear left | 15.54 | 12.40 |

The rear paintings have larger cells. Their jean centrelines differ from the common standing projection by −10.03 and +15.54 px. The near and far boots separate more in the model's profiles than in the paintings. The right oblique boot span differs by 14.26 px on average. The model has cleaner seams, sharper knee ridges and a more even leather finish than the painted fabric and boots. No per-view repositioning or edits to the previous studies were used to hide those differences.

### Rebuild the lower comparison

The reconstruction checks the existing 04 and 05 pages and verifies the upper and body geometry digests. Use the Python and donor environment from the portrait instructions.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DAUGHTER_03="$reviews/daughter-portrait-03"
export DAUGHTER_04="$reviews/daughter-stance-04"
export DAUGHTER_05="$reviews/daughter-shirt-05"
scratch="$(mktemp -d)"
export DAUGHTER_06="$scratch/first"
node scripts/play/daughter-lower-review.mjs "$ROOK_DONOR" "$DAUGHTER_03" "$DAUGHTER_04" "$DAUGHTER_05" "$DAUGHTER_06" "$scratch/first.json"
node scripts/play/daughter-lower-review.mjs "$ROOK_DONOR" "$DAUGHTER_03" "$DAUGHTER_04" "$DAUGHTER_05" "$scratch/second" "$scratch/second.json"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/daughter-lower-06.json
cmp "$DAUGHTER_06/index.html" "$scratch/second/index.html"
node --test tests/daughter-lower.test.mjs
```

Two independent exports produced identical reports and pages. The page SHA-256 begins `d5e4b623fd4dd4df`. The local archive is `$reviews/daughter-lower-06`. With port 9144 free, run `node scripts/play/daughter-lower-review.mjs serve "$reviews/daughter-lower-06"`. The server checks the page digest before accepting local GET or HEAD requests.

## Hands study 07

The clothed comparison keeps the eight standing cameras and the entire 04 surface, including her wrists and fingers. It checks the reconstructed upper and lower garments against 05 and 06. Only the hand finish, contact shade and ten nail plates are new. The rest of the covered form retains the blue engineering material.

The plates follow the child mesh's own nail folds. Four points on each finger set the plate direction, width and length. A depth lookup on that fingertip places each rounded plate above its bed. At the 1,342 mm character scale, the plates span 4.68–6.99 mm across and 3.62–7.33 mm along the finger. The lift at sampled vertices ranges from 0.070 to 0.287 mm along the local plate axis. Each plate has 385 vertices, 736 triangles and one open rim of 32 edges. No strict triangle crossings were found between plates, within them or against the hand or clothing. The test excludes coplanar contact.

Nine masked swatches come from the daughter’s own front, profile and rear paintings. The profile samples on the backs of her hands average RGB (182, 135, 114) and (176, 128, 108). The thumbnail samples have just 12 and 15 usable pixels. Other nail colours, edge highlights, grain, palm lines and the joint wrinkles are inferred. Joint folds follow the individual finger chains. The neutral contact pass measures occlusion from 42 directions at hand vertices using the fingers, upper garments and denim. It also darkens the narrow region directly beneath each fitted cuff. The mean field value near both cuffs is 0.498, compared with 0.232 and 0.236 at the fingers. Recompute the field if the hand pose or garment changes.

### What to inspect

The sheet has 14 painted pairs and 16 additional hand views. Use **Overlay** for placement and **Contact shade** for the effect of the fingers and sleeves on one another. The nail detail and last palm angle each use a slightly lower camera. Select any tile to enlarge it.

Each number below is the mean distance in original pixels across the 20 available finger marks for that hand. The wrist is excluded. No per-hand camera shift was applied.

| Painting | Her right hand | Her left hand |
|---|---:|---:|
| Front | 2.63 | 3.48 |
| Right oblique | 2.94 | No marks |
| Right profile | 2.41 | Hidden |
| Back | 3.21 | 2.55 |
| Left profile | Hidden | 2.68 |
| Left oblique | 2.89 | 2.30 |
| Rear right | 16.80 | 25.59 |
| Rear left | 19.84 | 18.11 |

The main painted hands average 2.79 px of error across the nine detected sets. All 21 slots on the right oblique’s far hand are null, so its pair is visual evidence only. The rear paintings have twice the height and a different stance. Their far hands are more exposed beside the jeans, and the hand marks there are less reliable. The neutral fingers spread further apart than the painted fingers in profile. Several knuckles look more angular and the smaller nail plates read more clearly from the front. The fixed pose and these differences remain visible for review.

### Rebuild the hand comparison

Use the donor and Python environment from the portrait instructions. Each export takes fresh destinations.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DAUGHTER_03="$reviews/daughter-portrait-03"
export DAUGHTER_04="$reviews/daughter-stance-04"
export DAUGHTER_05="$reviews/daughter-shirt-05"
export DAUGHTER_06="$reviews/daughter-lower-06"
scratch="$(mktemp -d)"
export DAUGHTER_07="$scratch/first"
node scripts/play/daughter-hands-review.mjs "$ROOK_DONOR" "$DAUGHTER_03" "$DAUGHTER_04" "$DAUGHTER_05" "$DAUGHTER_06" "$DAUGHTER_07" "$scratch/first.json"
node scripts/play/daughter-hands-review.mjs "$ROOK_DONOR" "$DAUGHTER_03" "$DAUGHTER_04" "$DAUGHTER_05" "$DAUGHTER_06" "$scratch/second" "$scratch/second.json"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/daughter-hands-07.json
cmp "$DAUGHTER_07/index.html" "$scratch/second/index.html"
node --test tests/daughter-hands.test.mjs
```

Two fresh exports produced byte-identical pages and audit reports. The archived page SHA-256 begins `0f612579cf5cbde2`. All 60 rendered hand images passed the blue coverage check. The other 14 embedded images are the source crops. The pinned page lives in `$reviews/daughter-hands-07`. With port 9147 free, run `node scripts/play/daughter-hands-review.mjs serve "$reviews/daughter-hands-07"` and open [the local hand comparison](http://127.0.0.1:9147/). Only the verified page is served, with GET or HEAD on loopback.

## Dressed neutral study 08

[Painting pairs and full turn](http://127.0.0.1:9150/check.html) · [Pin viewer](http://127.0.0.1:9150/) · [This build's pin log](http://127.0.0.1:9150/notes)

Select a caption to open the matched view. **Previous cameras** switches only the standing registration. Inspect the two hand frames, eyes, jaw, near ear, neck and collar. Drag or use the arrow keys to turn. A pin preserves the image, side, focus, zoom, turn, individual switches, fine sampling and camera selection. New pins belong to this 08 build.

The assembly checks the 03 portrait, 04 stance, 05 upper garments, 06 jeans and boots and 07 nail geometry against the earlier digests. The clothed viewer retains only the head and neck and the hands and wrists of the 04 surface. It includes no covered torso, leg or foot mesh. The knit, jeans and boots remain on in opaque technical blue when their materials are switched off. The clothed base OBJ also contains those garments. There are 6,477 pieces, 1,171,908 vertices and 2,295,364 triangles in the review. This is an offline neutral study.

Two contact fields use the 07 hand method. Switching off the raincoat selects the field for the underlying long-sleeved knit. The outer cuff casts a little more shade near its edge. The painted collar lining, throat and shadow below the curls use the fitted neck and garments without moving the head. All 24 angles at 15° intervals kept the boots, hair, hands and coat inside the frame. No opaque technical shell appeared in any dressed comparison or turn.

### Fit and remaining differences

The table averages per-view silhouette intersection over union and mean absolute RGB channel differences over common pixels, weighted equally by view. RGB errors are on a 0–255 scale. The audit in `docs/art-reference/hearth/daughter-standing-08.json` records all 14 paintings, both standing registrations and the turn checks.

| Paintings | Previous overlap | Current overlap | Previous RGB error | Current RGB error |
|---|---:|---:|---:|---:|
| Six main standing views | 0.8692 | 0.9148 | 22.13 | 20.60 |
| Two rear views | 0.8467 | 0.8262 | 19.52 | 19.81 |
| Six portraits | — | 0.8913 | — | 23.08 |

The two rear views fit less closely. Their painted heads turn relative to the torso, more of the far hands show, and the stance differs. The fitted head stays neutral throughout. The lower curls have a straighter edge than the painted loops, the forehead wisps look coarser and the nape is longer above the hood. Check the straighter shoulders, smaller hood, sharper sleeve folds, more open fingers and different separation of the profile boots. The review controls were exercised in a simulated browser and on local HTTP. Browser layout and responsiveness still need visual review.

### Rebuild the interactive comparison

Use the donor, Node, FFmpeg and Python setup from the preceding studies. Both export paths must be new.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DAUGHTER_03="$reviews/daughter-portrait-03"
export DAUGHTER_04="$reviews/daughter-stance-04"
export DAUGHTER_05="$reviews/daughter-shirt-05"
export DAUGHTER_06="$reviews/daughter-lower-06"
export DAUGHTER_07="$reviews/daughter-hands-07"
scratch="$(mktemp -d)"
for run in first second; do
  node scripts/play/daughter-standing.mjs "$ROOK_DONOR" "$DAUGHTER_03" "$DAUGHTER_04" "$DAUGHTER_05" "$DAUGHTER_06" "$DAUGHTER_07" "$scratch/$run"
  node scripts/play/daughter-standing-audit.mjs "$scratch/$run"
done
export DAUGHTER_08="$scratch/first"
diff -qr "$DAUGHTER_08" "$scratch/second"
cmp "$DAUGHTER_08/audit.json" docs/art-reference/hearth/daughter-standing-08.json
node --test tests/daughter-standing.test.mjs
```

Two exports matched byte for byte. The page SHA-256 begins `3f7dcc40e7fd7a72`. Preserve `$reviews/daughter-standing-08` and `$reviews/rook-layers-d13087186998b2f6.jsonl` together. With port 9150 free, run `node scripts/play/serve-layers.mjs "$reviews/daughter-standing-08" 9150`. The local pin test creates its own temporary copy and log.
