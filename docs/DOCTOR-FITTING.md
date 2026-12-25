# Arrivals doctor · Neutral fitting

## Dressed standing study 09

[Place a pin](http://127.0.0.1:9132/) · [Compare 14 paintings](http://127.0.0.1:9132/check.html) · [24 angles](http://127.0.0.1:9132/check.html#angles) · [Audit](art-reference/hearth/doctor-standing-09.json)

Start with the [left profile](http://127.0.0.1:9132/?view=face-5), [nape and collar](http://127.0.0.1:9132/?view=face-4&focus=collar), [left palm](http://127.0.0.1:9132/?view=body-4&focus=left) and [rear right hand](http://127.0.0.1:9132/?view=rear-1&focus=right). In the comparison, each caption opens the corresponding pin viewer. **Previous cameras** restores the original framing for the eight standing views. It leaves the pose and portrait cameras alone.

To record a detail, choose **Place pin**, click either image, add a note and save it. The note restores the selected image, detail, position, turn, zoom and 16 switches, including material, camera and sampling choices. Use the same build for replay. The local server writes only to the adjacent `rook-layers-5c5454a536f03502.jsonl` when saving a note. This study uses a separate log from portraits 03 and 04.

### Assembly and lighting

* The [exporter](../scripts/play/doctor-standing.mjs) verifies the 04 portrait, 05 stance and cameras, 06 jacket, 07 trousers and boots, 08 skin and all three doctor-01 paintings against the 08 records. One continuous surface carries the face, neck, body and hands. The portrait supplies the eyes, mouth, brows and groom. All existing fitted positions stay fixed. The assembled figure contains 957,791 vertices and 1,841,698 triangles, including individual hair fibres.
* The [display](../scripts/play/doctor-standing-finish.mjs) separates hand triangles using their arm labels. This keeps the thigh beside the thumb blue when garments are removed. The collar, sleeve ends, pockets and boot trim show their reverse sides where needed. Hiding a garment hides its details. The pin viewer loads all three sheets for the fitted materials.
* The [extra hair](../scripts/play/doctor-standing-wisps.mjs) adds 294 short strands to the crown and temples and 188 to the bun. They start inside the measured 04 scalp or knot surface. **Loose strands** controls these and the earlier loose locks. The new light catches raised curls and shades the nape beneath the knot. An oblique blend below the ear softens a straight band across the left profile. Opposing depth samples at two distances provide local shadows between fingers and at folds. These shadows depend on the visible crop.
* **Fine hair** samples four times per pixel at rest on canvases up to 1.5 million pixels. Dragging, outline mode and larger canvases use one sample. The [comparison](../scripts/play/doctor-standing-audit.mjs) always uses four. It includes every painted view and a dressed turn in 15° steps. Every turn kept hair and both clothing layers visible with no contact at the image border. No blue under the clothing showed through in any turn or camera view. A separate 24-angle close inspection checked the hairline and collar.

### Comparison and open questions

Overlap measures the intersection divided by the union of the fitted silhouette and the painting's segmented foreground, using half coverage at each pixel. Colour error averages the absolute channel difference over shared foreground in the 0–255 range. Each view has equal weight in its row.

| Painting group | Original overlap | Fitted overlap | Original colour error | Fitted colour error |
| --- | ---: | ---: | ---: | ---: |
| Six standing | 88.65% | 89.63% | 17.62 | 17.67 |
| Two rear | 79.01% | 80.60% | 17.36 | 17.63 |
| Six portrait | Same camera | 84.98% | Same camera | 23.44 |

Seven standing outlines improved. The left profile dropped from 88.96% to 86.01%, and the mean colour error increased in both standing groups. In the portraits the cheek and jaw look more angular and the nose appears broader. The bun still has a pronounced lower point. The collar is higher and flatter at the front, and the base of the neck looks broad in profile. The palms remain smoother than painted. The rear poses differ most at the far fingers and feet, and the boots have wider toes and lower soles. Keep these differences open for Jeremy's review. No pose, animation or gameplay changes are part of this study.

### Rebuild and serve

Use the donor, Node 22, Python and FFmpeg setup from the preceding studies. The commands below rebuild into a new folder. To restart the archive, set `DOCTOR_09` to `$reviews/doctor-standing-09` and run only the last line. Two fresh exports matched byte for byte. Tests replayed pins in a JavaScript VM. A separate scratch server accepted all 75 supported view and detail combinations and rejected invalid flags and unavailable frames. The layout and performance in a live browser remain unverified.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DOCTOR_BASELINE="$reviews/neutral-cast-02/doctor"
export DOCTOR_PORTRAIT="$reviews/doctor-portrait-03"
export DOCTOR_04="$reviews/doctor-portrait-04"
export DOCTOR_05="$reviews/doctor-stance-05"
export DOCTOR_06="$reviews/doctor-shirt-06"
export DOCTOR_07="$reviews/doctor-lower-07"
export DOCTOR_08="$reviews/doctor-hands-08"
export DOCTOR_09="$(mktemp -d)/doctor-standing-09"
node scripts/play/doctor-standing.mjs "$ROOK_DONOR" "$DOCTOR_09"
node scripts/play/doctor-standing-audit.mjs "$DOCTOR_09"
cmp docs/art-reference/hearth/doctor-standing-09.json "$DOCTOR_09/audit.json"
node --test --test-concurrency=1 tests/doctor*.test.mjs
node scripts/play/serve-layers.mjs "$DOCTOR_09" 9132
~~~

## Hands and neck 08

[Hand comparisons](http://127.0.0.1:9129/#hands) · [Neck comparisons](http://127.0.0.1:9129/#neck) · [Both palms and backs](http://127.0.0.1:9129/#angles) · [Measurements](art-reference/hearth/doctor-hands-08.json)

Each pair shows the painting on the left and the study on the right. Select a pair to enlarge it, or fade the study over the painting. **Hide nail colour** leaves the raised nail beds in place. **05 hands and 04 neck** restores the original blue hand surface or the portrait material at the collar. **Plain geometry** shows the relief. The separate turn always shows the finished hands in isolation, with the shadow from the cuffs.

### Fit and colour

* The [hand surface](../scripts/play/doctor-hands.mjs) starts with the standing fit. One subdivision below height 865 adds 9,686 vertices and 19,372 triangles. It moves 3,206 original vertices by at most 2.167 working units. The original finger chains, stance, cameras, head and neck geometry stay fixed. The [comparisons](../scripts/play/doctor-hands-render.mjs) use the 06 cuffs and the actual 07 pockets. The collar has a shaded reverse side inside its opening.
* Four points on each recessed nail bed mark the cuticle, tip and side walls. A shallow crown and rim stay continuous with each finger. Widths run from 6.64 to 10.20 units and lengths from 4.69 to 9.83. These dimensions come from the hand geometry. The [front painting](art-reference/hearth/doctor-01/body.png) supplies only 25 and 22 usable nail pixels, both on the thumbs. The short margins, reflections and individual crease patterns are inferred.
* The [material](../scripts/play/doctor-hands-pigment.mjs) uses 9,209 pixels in nine independently masked regions. The [rear paintings](art-reference/hearth/doctor-01/rear.png) give mean RGB values of (161, 117, 100) on the right hand and (159, 116, 98) on the left. The [portrait](art-reference/hearth/doctor-01/face.png) gives (132, 94, 66) at the throat and (106, 76, 56) at the nape. These source colours include painted shadow. The throat and nape blend into the existing 04 pigment. Both sleeves cover most of the forearm. Only the short transition from the wrist into the cuff is visible.
* The first pass stretched fine lines around the fingers. The current pass samples the skin in three dimensions and softens both the wrist shadow and the relief over the four knuckles. All ten nails are visible during the turn. The [audit](../scripts/play/doctor-hands-audit.mjs) checks 94,106 triangles around the wrists, hands and collar. It found zero strict skin crossings with itself or the garments. Incident faces and coplanar contacts are excluded. These checks apply only in the standing pose.

### Remaining differences

The 280 detected finger marks are observations from the same cameras used to fit 05. Each hand contributes 20 marks, including five tips. Mean distances use native pixels. The last column subtracts the mean displacement of the four finger roots before measuring the tips. It helps distinguish differences in wrist position from finger curl. The overlays retain the original positions.

| Source | Hands | All marks | Tips | Tips after alignment |
| --- | ---: | ---: | ---: | ---: |
| Standing, 887 px tall | 10 | 3.70 | 3.27 | 4.66 |
| Rear, 1448 px tall | 4 | 20.95 | 21.32 | 12.09 |

In the two rear paintings the partly hidden hands have mean tip errors of 32.97 and 30.59 px. The pockets obscure more of these hands in the model. In profile, the fingers are more spread and the nails face the viewer more directly. Palm creases and shadows between the fingers are softer than painted. The collar sits high at the front and its top edge is flatter in profile. The nape lacks some fine stray hair. These differences remain for full-figure review.

For assembly, use the continuous 08 skin once, then the eyes, mouth, brows and hair from the remaining 04 meshes. Build both garments against the original 05 body before adding the refined skin. Check the exposed regions at full figure scale and again in close views, particularly the far fingertips, cuff interiors, collar opening and nape. This comparison is read-only and leaves earlier studies and the game unchanged.

### Rebuild and serve

Use the Node 22, donor, Python and FFmpeg setup from 06. The [exporter](../scripts/play/doctor-hands-review.mjs) requires a new directory. For a restart, point `DOCTOR_08` at `Reviews/doctor-hands-08` and run only the last two lines.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DOCTOR_BASELINE="$reviews/neutral-cast-02/doctor"
export DOCTOR_PORTRAIT="$reviews/doctor-portrait-03"
export DOCTOR_04="$reviews/doctor-portrait-04"
export DOCTOR_05="$reviews/doctor-stance-05"
export DOCTOR_06="$reviews/doctor-shirt-06"
export DOCTOR_07="$reviews/doctor-lower-07"
export DOCTOR_08="$(mktemp -d)/doctor-hands-08"
node scripts/play/doctor-hands-review.mjs "$ROOK_DONOR" "$DOCTOR_08"
cmp docs/art-reference/hearth/doctor-hands-08.json "$DOCTOR_08/audit.json"
node --test --test-concurrency=1 tests/doctor*.test.mjs
server="$PWD/scripts/previews/static-server.mjs"
(cd "$DOCTOR_08" && node "$server" 9129)
~~~

## Trousers and boots 07

[Eight comparisons](http://127.0.0.1:9126/) · [24 angles](http://127.0.0.1:9126/#angles) · [Measurements](art-reference/hearth/doctor-lower-07.json) · [Jacket 06](http://127.0.0.1:9123/)

The painting is on the left. Fade the study into the matching crop on the right, or select either image to enlarge the pair. Compare **Finished** with **Plain geometry**, **Hide laces and eyelets** and **Trousers, uppers and soles**. The last option removes the raised lower trim. The turn always shows the complete outfit below the waist. Blue identifies the fixed hand fit. The page is read-only.

### Construction and checks

* The [pattern](../scripts/play/doctor-lower.mjs) uses standing 05, all eight existing cameras and the rounded jacket 06. Their digests must match 06 before export. The front, back and both profiles of [doctor-01](art-reference/hearth/doctor-01/body.png) set the trouser widths and depths. At each height, cross sections of both legs constrain the cut in 48 directions. The leg sections blend into one seat. The waistband rises to 946 inside the jacket. Each hem turns inward over the shaft.
* The profile cargo pocket occupies approximately x707–778 and y480–573 in the body sheet. The near hand conceals the upper front corner. The [rear paintings](art-reference/hearth/doctor-01/rear.png) show the closed flap, vertical pleat and clipped seat pockets. The [raised details](../scripts/play/doctor-lower-details.mjs) include the fly, diagonal hip pockets, double needle stitching, transverse knee seams and the folds at each cargo flap.
* The profiles establish the ankle height, heel block and toe curve. The fixed feet spread wider than the painted toes. The boot upper follows the toes outward at the ball. Each outsole shares all 128 positions at its upper rim with the leather. A raised heel counter, welt, stitched toe seam, tongue, seven pairs of eyelets and twelve closed lace segments complete each boot. The crossover pattern is inferred from the small front and profile crops.
* The [shader](../scripts/play/doctor-lower-pigment.mjs) uses 14 separate swatches from her own standing and rear paintings. The first pass left a repeating pattern and a straight join down the side of each leg. The current pass blends the twill samples across depth and varies the sampling coordinates on two irregular grids. The jacket keeps its 06 material. Open hems and trim show their reverse sides in the new comparison.
* The [audit](../scripts/play/doctor-lower-audit.mjs) checks 149 lower pieces with 132,888 vertices and 251,850 triangles. Each is connected and has one continuous triangle fan per vertex. The trouser shell has three openings and Euler characteristic −1. Both uppers have two openings and both soles have one. Strict triangle tests found no crossings with the body, hands or jacket, within a piece, between trim and cloth, or at the ankle or outsole. The audit joins the exact shared outsole rim before testing. Incident faces and coplanar contacts are excluded.
* At 72 directions per sampled row, the smallest radial separations in working units were 1.905 from waist skin to trousers, 2.346 from trousers to jacket, 1.699 at the knees, 5.587 between the shaft and trouser leg, 8.099 at the ankle and 4.428 at the heel. The lowest heel and forefoot vertices sit 4.513 and 4.285 units above the outsole join plane. Both heels and forefeet touch the floor through their outsoles. These sampled separations apply to the unchanged neutral pose only.
* Every 15° turn checks visible skin below the waistband, excluding arms and hands, and compares the silhouette with a full reverse-face pass. All 24 views had zero exposed skin samples and zero missing underside samples. Rows 60–850 of both 560 × 1040 profile renders had no transparent pixels between the silhouette edges. This spans both flaps, the knees and the trouser legs. At some oblique angles small spaces are visible under the raised laces.

### Comparison and limitations

The table shows the mean and maximum absolute error of the two outer edges on rows shared with the painted outline, in native pixels. The range runs from height 916 down to −18 in the 1743-unit fitting frame. It includes the hands. The last column gives the silhouette intersection over union below height 166, including empty space between the boots in the comparison. The standing cells are 887 px tall and the rear cells 1448 px. All views informed the fit.

| View | Mean px | Maximum px | Sole below art, px | Boot overlap |
| --- | ---: | ---: | ---: | ---: |
| Front | 3.595 | 14.5 | 5 | 78.1% |
| Right oblique | 5.465 | 103.5 | 9 | 77.0% |
| Right profile | 3.321 | 57.5 | 9 | 82.2% |
| Back | 3.091 | 13.5 | 5 | 81.1% |
| Left profile | 5.116 | 23.5 | 8 | 80.4% |
| Left oblique | 4.265 | 113.5 | 9 | 77.5% |
| Rear right | 9.573 | 133 | 9 | 66.1% |
| Rear left | 10.186 | 134 | 6 | 66.9% |

The oblique maxima occur on the last few sole rows, where the source outline may include just one boot. The soles sit low and the rear paintings spread the toes differently. The model shows a lower block heel, wider toe caps and a tighter waist than the references. The new diagonal folds and seams remain more regular than the painted cloth. Revisit the near fingertips and boot direction in the full neutral comparison. This work leaves the earlier studies and game unchanged.

### Rebuild and serve

Use the same Node 22, donor, Python and FFmpeg setup as 06. The [exporter](../scripts/play/doctor-lower-review.mjs) refuses an existing destination. For a restart, set `DOCTOR_07` to the existing `Reviews/doctor-lower-07` directory and run only the final two lines.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DOCTOR_BASELINE="$reviews/neutral-cast-02/doctor"
export DOCTOR_PORTRAIT="$reviews/doctor-portrait-03"
export DOCTOR_04="$reviews/doctor-portrait-04"
export DOCTOR_05="$reviews/doctor-stance-05"
export DOCTOR_06="$reviews/doctor-shirt-06"
export DOCTOR_07="$(mktemp -d)/doctor-lower-07"
node scripts/play/doctor-lower-review.mjs "$ROOK_DONOR" "$DOCTOR_07"
cmp docs/art-reference/hearth/doctor-lower-07.json "$DOCTOR_07/audit.json"
node --test --test-concurrency=1 tests/doctor*.test.mjs
server="$PWD/scripts/previews/static-server.mjs"
(cd "$DOCTOR_07" && node "$server" 9126)
~~~

Two fresh exports matched byte for byte. All 66 served files matched the archive. I inspected the eight pairs and 24 turn renders offline. The [tests](../tests/doctor-lower.test.mjs) check the rebuild, topology, marker swatches, clearances, exported images, overlays and layer controls. Browser layout remains unverified.

## Uniform top 06

[Compare all eight paintings](http://127.0.0.1:9123/) · [Inspect 24 angles](http://127.0.0.1:9123/#angles) · [Measurements](art-reference/hearth/doctor-shirt-06.json) · [Standing fit 05](http://127.0.0.1:9120/)

Each pair has the doctor's reference on the left and the new jacket over the blue mannequin on the right. **Overlay** fades the right image into the same reference crop. Select a pair to enlarge it. **Hide studs** removes the 13 fasteners. **Plain geometry** shows the shape and raised trim in one material. **Shell only** keeps the dyed base garment. The separate turn shows the finished top every 15°. This review is read-only. The original portraits, stance, pins and game are unchanged.

### Construction

Use `prepareDoctor(donor)` followed by `doctorStance(data, weights)` once. Pass the returned `body` to [doctorShirt](../scripts/play/doctor-shirt-details.mjs). The first part is the connected jacket. The remaining parts use its fitted surface. Keep the 05 views and unscaled 1743-unit frame for further work. The [audit](../scripts/play/doctor-shirt-audit.mjs) records digests of the input stance and rounded garment.

* The [base pattern](../scripts/play/doctor-shirt.mjs) follows the front and back hem widths, both sleeve profiles and wrist lengths in [doctor-01](art-reference/hearth/doctor-01/body.png). Intersect the fixed skin with horizontal planes every four units. At each height, measure the support of the cut edges in 48 directions. Fit cloth around the torso and each arm, then join them at the shoulders. The first cut left two extra openings at the waist. Moving the lower cut between the cuffs and hem restored the four intended boundaries.
* A front placket, standing collar, two pleated patch pockets and a cream cross identify the top. Following every chest contour gave the near pocket an S-shaped profile. Suspend the outer panel across the curve and sew the lower and side gussets to its edges. The flap folds over the central pleat and closes at each side of the hinge. Both edges of the button stand turn down to the jacket and step over the hem binding. The shoulder, sleeve and armhole seams turn back to the shell too. Continue the underarm seam into the rib dart. The [rear views](art-reference/hearth/doctor-01/rear.png) show the pale band crossing the back and turning over the shoulders. Each return now shares all nine sampled endpoint positions with both adjoining panels.
* [Twelve local swatches](../scripts/play/doctor-shirt-pigment.mjs) isolate front and back fabric, sleeves, cuffs, trim, stitching, badge and fasteners. All filter taps stay in their own buffer. The initial repeated weave formed conspicuous mirrored diamonds on the back. The current surface blends two differently oriented samples with irregular wear in fixed garment coordinates. Each pixel of the remaining mannequin is flat blue.
* The seven main studs follow the highlights in the front sheet. Each pocket has one stud, and each turned cuff has two. The [fastener measurements](art-reference/hearth/doctor-shirt-06.json) use approximate highlight centres picked from the front and both profiles. The average dome-centre error is 0.863 px, with a 2.393 px maximum on the left flap. These same highlights informed the fit.

### Fit and limitations

The comparison measures the two outer edges of the visible garment between nominal heights 932 and 1410. It omits the neck opening, hem, cuffs and spaces between arms and torso. Rear cells are 1448 px tall and standing cells 887 px tall. All values below are native pixels.

| View | Mean edge error | Largest error |
| --- | ---: | ---: |
| Front | 1.67 | 7.0 |
| Right oblique | 4.59 | 12.0 |
| Right profile | 2.14 | 12.5 |
| Back | 3.11 | 8.5 |
| Left profile | 4.79 | 15.0 |
| Left oblique | 2.64 | 7.05 |
| Rear right | 14.54 | 28.0 |
| Rear left | 18.18 | 35.0 |

The 101 parts contain 103,076 vertices and 191,376 triangles. The shell is connected with four openings and Euler characteristic −2. No strict triangle crossings were detected between the jacket and skin, within the shell or among the attached parts. Shared vertices and coplanar contact are excluded. At 24 horizontal angles, no skin was visible through the bare shell between heights 925 and 1470 on the torso or 858 and 1470 on the arms. The test samples one pixel per working unit and excludes the variable edges of the openings. These neutral checks do not establish clearance in motion.

An earlier turn showed background between the button stand and jacket in profile and behind the pocket flaps at 105° and 120°. The [render check](../tests/doctor-shirt.test.mjs) counts fully transparent pixels between the left and right edges on each row of the 580 × 732 turn images. It covers rows 124–580 at 90° and 270° and the pocket area on rows 195–320 at the other 22 angles. The count across those rows fell from 2,371 to zero. Outside the tested rows a few fine gaps remain at the collar, shoulder trim and cuffs.

The back band turns up more sharply at the ends than in the painting. The elbow folds look more regular and the stitched edges cleaner. Both rear obliques retain the shoulder and cuff mismatch from the standing fit. Keep those views open for assessment before adjusting pose or sleeve length. Lower layers, nails, combined portrait and wardrobe review remain separate.

### Rebuild and serve

Use the donor, Python environment, FFmpeg and Node 22 described in [the cast setup](NEUTRAL-CAST.md#reproduce-the-review). The [exporter](../scripts/play/doctor-shirt-review.mjs) requires a new output directory. For a restart, set `DOCTOR_06` to the existing `Reviews/doctor-shirt-06` folder and run the last two lines.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DOCTOR_BASELINE="$reviews/neutral-cast-02/doctor"
export DOCTOR_PORTRAIT="$reviews/doctor-portrait-03"
export DOCTOR_04="$reviews/doctor-portrait-04"
export DOCTOR_05="$reviews/doctor-stance-05"
export DOCTOR_06="$(mktemp -d)/doctor-shirt-06"
node scripts/play/doctor-shirt-review.mjs "$ROOK_DONOR" "$DOCTOR_06"
cmp docs/art-reference/hearth/doctor-shirt-06.json "$DOCTOR_06/audit.json"
node --test --test-concurrency=1 tests/doctor*.test.mjs
server="$PWD/scripts/previews/static-server.mjs"
(cd "$DOCTOR_06" && node "$server" 9123)
~~~

Two independent 66-file exports matched byte for byte. Every served file matched its local copy. The [tests](../tests/doctor-shirt.test.mjs) exercise marker colours, the full rebuild, mesh and tape continuity, and the comparison controls in a JavaScript VM. All eight pairs and 24 turn renders were inspected offline. Browser layout remains unverified.

## Standing 05

[Compare the standing fit](http://127.0.0.1:9120/) · [Measurements](art-reference/hearth/doctor-stance-05.json) · [Frozen portrait 04](http://127.0.0.1:9117/check.html#portrait)

The blue engineering silhouette overlays her [standing turn](art-reference/hearth/doctor-01/body.png) and [rear pair](art-reference/hearth/doctor-01/rear.png). Coral highlights mannequin pixels outside the segmented clothing below the neck. Gold dots show the detector estimates, cyan dots the projected fit. Adjust **Overlay** to see the source alone or the full silhouette. Select any view or hand for a larger comparison. The isolated hands reveal the fingers behind each other and the thigh. The page is read-only and uses no portrait pins.

Start with **Initial shape** and **Prior cameras** both selected. Clear **Initial shape** to isolate the change to the body. Clear **Prior cameras** for the combined result. Reselect **Initial shape** to see the effect of the cameras alone. The initial shape combines the measured standing body with the 04 head. Only the original reference sheets show garments and hair in this study.

### Stance and hand measurements

Use `prepareDoctor(donor)` once, then pass the result and the `weights` object in `weights.game_engine.json` to [doctorStance](../scripts/play/doctor-stance.mjs). Use the returned body, joints and views together for future tailoring. Original measured coordinates remain in `xyz`. Fitted joints have `rest`. The shared working height is 1743 units. Apply the 1700/1743 scale at final export.

* The relaxed elbows sit roughly 210 units from centre, the wrists about 227. Both forearms angle forward. At height 1390 the measured shoulders extended 12.7–15.3 px past the painted front and back outlines. Taper the outer deltoids into the sleeves. The portrait crop includes part of each shoulder. The standing mesh changes 86 lateral vertices there. All 17,738 remaining vertices in that crop, including the face and central neck, match the rounded 04 skin. The archived 04 study is unchanged.
* At height 1270 both profile views placed the chest ahead of the jacket while leaving room behind the back. Recess the upper torso and taper to zero at the neck and hips. The resulting forward edges sit 4.0 and 0.94 px inside the shirt on that row. The standing head still projects forward in profile, most visibly around the nose. Check collar placement against both profiles.
* Each thumb now separates from the index finger toward the thigh. Aim the remaining fingers along the curved profile of each hand. Preserve each of the 30 digit segment lengths. Donor helper indices overlap the new face vertices after subdivision, so apply digit weights only to original skin indices. Four local smoothing passes moved 305 vertices by at most 8.482 units after shaping. The rounded, continuous skin went from 467 strict triangle crossings to zero across 53,390 triangles. Shared vertices and coplanar contact are excluded. This test covers the neutral stance only.
* Keep the observed scale and cardinal yaw. Fit horizontal centres and limit vertical corrections to 2 px on the standing turn and 7 px on the rear pair. Current obliques are 40.5°, −35.5°, 139° and −144°. The rear hand group has 35% of the joint group's weight. The far hand has 35% of the near hand's weight within that group. A horizontal sweep suggested shifting rear views by roughly +8 and −10 px to reduce silhouette spill. Apply half those offsets to limit cuff error. All eight views informed calibration.

### Results and remaining issues

The [audit](../scripts/play/doctor-stance-audit.mjs) averages Euclidean distances in native reference pixels. The standing cells are 887 px tall and the rear cells are 1448 px. Strict profiles contribute the near side only. The first rear view excludes the left wrist at 0.571 confidence. All detected finger marks on the included hands count at full weight, including obscured digits.

| Mean error | Initial | Cameras only | Shape only | Combined |
| --- | ---: | ---: | ---: | ---: |
| Standing · 60 joints | 6.469 | 5.881 | 6.700 | 6.119 |
| Standing · 200 finger marks | 5.309 | 4.161 | 4.996 | 3.702 |
| Standing · 50 tips | 4.819 | 3.983 | 4.296 | 3.270 |
| Rear · 23 joints | 16.013 | 14.774 | 15.769 | 13.925 |
| Rear · 80 finger marks | 24.100 | 20.364 | 24.500 | 20.946 |
| Rear · 20 tips | 25.219 | 21.057 | 25.453 | 21.317 |

Standing shoulder spill fell from 8.75% to 0.58% of mannequin pixels in the band from 1270 to 1415. Chest spill fell from 3.29% to 0.41% from 1090 to 1270. The audit records signed left and right overhang at two horizontal sections. Negative values indicate clearance. The six coverage bands use the nominal optical-centre heights 1415, 1270, 1090, 900, 690 and 170 as lower or upper boundaries. Clothing thickness and segmentation gaps affect these estimates.

Rear shoulder spill fell from 15.50% to 7.11%, but waist spill increased from 1.62% to 4.39%. The left ankle in rear-2 still misses by 42.04 px. Check the stance width and boot angle before dressing the legs. At the left shoulder in body-2 the worst standing joint error rose from the previous maximum of 13.21 to 13.89 px. Rear finger alignment is slightly worse than with the camera change alone. The worst rear tip error rose from 51.54 to 58.25 px at the obscured left thumb in rear-1. Its detector position is uncertain. Inspect the far hands against the thigh pockets and the angular fingertips in profile before fitting nails or making a visual decision.

### Rebuild and review

Use Node 22, FFmpeg, the verified donor and `ROOK_PYTHON` from [the cast setup](NEUTRAL-CAST.md#reproduce-the-review). The [exporter](../scripts/play/doctor-stance-review.mjs) requires a fresh directory. For a restart, set `DOCTOR_05` to the existing `Reviews/doctor-stance-05` directory and run the final two lines. The static server should run from that directory alone.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DOCTOR_BASELINE="$reviews/neutral-cast-02/doctor"
export DOCTOR_PORTRAIT="$reviews/doctor-portrait-03"
export DOCTOR_04="$reviews/doctor-portrait-04"
export DOCTOR_05="$(mktemp -d)/doctor-stance-05"
node scripts/play/doctor-stance-review.mjs "$ROOK_DONOR" "$DOCTOR_05"
cmp docs/art-reference/hearth/doctor-stance-05.json "$DOCTOR_05/audit.json"
node --test --test-concurrency=2 tests/doctor*.test.mjs
server="$PWD/scripts/previews/static-server.mjs"
(cd "$DOCTOR_05" && node "$server" 9120)
~~~

Two exports matched across all 92 files. All 92 HTTP responses matched the local files. The tests cover comparison controls in a JavaScript VM, the frozen portrait and the flat full-length masks. Browser layout remains unverified.

## Portrait 04

[Compare 04 to 03](http://127.0.0.1:9117/check.html#portrait) · [Eyes and ears](http://127.0.0.1:9117/check.html#details) · [Free turns](http://127.0.0.1:9117/check.html#turns) · [Rotate and pin](http://127.0.0.1:9117/?view=face-1&focus=gaze) · [Notes](http://127.0.0.1:9117/notes)

The doctor is ready for a visual review of her head and neck. **Portrait 03** switches the comparison to the previous study. Select a pair to open 04. The ten switches recorded with each pin now include **Fine hair**. To inspect the change in the eyebrow tails and the upper eyelid, select **Eyes & brows**. In profile, check the grey hairs reaching over the ear and the loose ends behind it. Switch off **Scalp & bun** to remove the associated shadow, then **Hide hair** to inspect the skin.

### Changes and evidence

- The 03 upper lids cut almost straight across the eyes. [Curve their margins](../scripts/play/doctor-skin.mjs) around the globes, lower both corners, seat the [lashes](../scripts/play/doctor-brows.mjs) at the visible skin and globe boundary and keep two small highlights on each cornea. The [bare head check](art-reference/hearth/doctor-structure-04.json) still found zero strict crossings. Both far eyes stayed hidden. The near eyes in profile dropped from 80 visible pixels each to 52 each, including 12 iris or pupil pixels on the right and 13 on the left. The cameras, midline, ear, jaw and profile errors stayed unchanged.
- Vary [the height of each sweep](../scripts/play/doctor-hair.mjs) and the turn of the bundled ends, reducing lift at the crown. Bring separate grey hairs out of the part and over the ear. Cut back the long nape hairs that reached the base of the neck during an early trial. Check the start of each rounded fibre and every segment length. The 04 mesh has 6,092 hair fibres, 918 brow and lash fibres and 1,297,683 triangles in total.
- Increasing the silver and changing the eye shading initially raised colour error in every angle. The darker hair regions ran about 5–8 channel levels too bright. Reduce the base brightness while retaining strand highlights. Compute a soft shadow from the actual scalp and bun vertices in rest space. The [shader](../scripts/play/doctor-pigment.mjs) reuses the 03 material masks. Switch off the hair to check that the contact shadow goes away with it.
- Inspect the [matched views](http://127.0.0.1:9117/check.html) and [layers](http://127.0.0.1:9117/check.html#layers). The crown and temple are still denser and more regular than in the artwork. The sharp turn over the ear, sparse loose hairs, smooth side neck and angular lower jaw need review. Check the apparent gaze and upper lid in the two obliques. Both of those views influenced camera registration and visual revisions. No acceptance or gameplay change is implied.

[Recorded comparison](art-reference/hearth/doctor-portrait-04.json) using the 03 method below. Both measurements improved in every view. Pooled colour error remains higher than gallery 02's 16.08. The silhouette comparison includes the top of the neck. It does not measure likeness.

| View | 03 overlap | 04 overlap | 03 colour error | 04 colour error |
| --- | ---: | ---: | ---: | ---: |
| Front | 90.09% | 91.50% | 16.16 | 15.95 |
| Right oblique | 84.79% | 85.89% | 20.03 | 19.47 |
| Right profile | 92.73% | 93.13% | 24.56 | 22.93 |
| Rear | 89.16% | 91.16% | 19.31 | 18.13 |
| Left profile | 89.47% | 89.57% | 23.33 | 22.53 |
| Left oblique | 86.20% | 88.40% | 20.80 | 20.32 |
| Pooled pixels | 88.84% | 89.97% | 21.03 | 20.19 |

### Reproduce 04

Use the same prerequisites as 03. Keep the preserved 03 study on 9115 and 04 on 9117 with separate logs. The 04 pin prefix is `421b49c01e425441`. Tests use an isolated JavaScript viewer and simulated notes. Browser layout and real-time performance remain unverified.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DOCTOR_BASELINE="$reviews/neutral-cast-02/doctor"
export DOCTOR_PORTRAIT="$reviews/doctor-portrait-03"
work=$(mktemp -d)
export DOCTOR_04="$work/doctor-portrait-04"
node scripts/play/doctor-measure-audit.mjs "$ROOK_DONOR" "$DOCTOR_BASELINE" "$work/structure04.json" 04
cmp "$work/structure04.json" docs/art-reference/hearth/doctor-structure-04.json
node scripts/play/review-doctor.mjs "$ROOK_DONOR" "$DOCTOR_04" 04
node scripts/play/doctor-portrait-audit.mjs "$DOCTOR_04" "$DOCTOR_PORTRAIT" "$work/report04.json" --compare
cmp "$work/report04.json" docs/art-reference/hearth/doctor-portrait-04.json
node --test tests/doctor*.test.mjs
node scripts/play/serve-layers.mjs "$reviews/doctor-portrait-04" 9117
~~~

## Portrait 03

[Six views and gallery comparison](http://127.0.0.1:9115/check.html#portrait) · [Eye and ear details](http://127.0.0.1:9115/check.html#details) · [Turn and pin](http://127.0.0.1:9115/?view=face-1&focus=gaze) · [Notes](http://127.0.0.1:9115/notes)

The study ends at the neck. Select **Gallery 02** on the comparison page to see the earlier doctor on the right. Select **Overlay** to align either version with the painting. Open a pair to turn the new model. **Hide hair** removes the scalp, bun, loose hair, brows and lashes. Switch off **Materials** for the underlying shape. To leave a note, select **Place pin**, click the painting or the model, enter text and select **Save note**. Keep feedback with this export, whose pin ID starts with `8256d72888bac168`.

### Anatomical fit

The [portrait](art-reference/hearth/doctor-01/face.png), [standing](art-reference/hearth/doctor-01/body.png) and [rear pair](art-reference/hearth/doctor-01/rear.png) show an older woman with a low, full knot, fine dark hair mixed with a silver wave above each ear, a few loose tendrils and a part left of her anatomical centre. Her off-white shoulder tabs, cross on the left breast, green stand collar, buttoned cuffs, thigh pockets and black lace-up boots remain for a later standing study. The two obliques show small earlobe marks. The references do not clearly establish matching jewellery. This study leaves it out.

1. [Register the cameras](../scripts/play/doctor-measure.mjs). The standing front eye row is 80.8 between crown 14 and soles 867. Work in the shared 1743-unit frame and scale the exported mesh and measured joint positions to her 1700 mm reference stature. These are head cameras. The standing and rear views still need registration for tailoring.
2. Keep the original detections. Both profile detections place the chin above its visible underside. Use separate right and left picks along the forehead, bridge, nose, mouth and chin. Only the visible eye and lip corner contribute from a profile. Triangulate the front and these profiles. The oblique cameras were calibrated using the iris pair and bridge. Neither oblique contributed rays to the head fit. Both informed visual review, so these are checks of the shape with registered cameras.
3. [Refine the connected anatomical surface](../scripts/play/doctor-skin.mjs). Bring the bridge forward, recess the underside of the nose, rotate the eyelid edges around the eye inserts and taper the jaw below each lobe. A single mirrored ear depth left 10–13 px offsets at the lobes. Moving the two attachments independently reduced both below 3 px. Ease the transition from the skull to the nape. Compare the jaw edge and eye exposure without hair.
4. Test the rounded mesh. The [structure report](art-reference/hearth/doctor-structure-01.json) counted 16 strict self-crossings on the old head and zero on the new one over 35,716 triangles with any point above 1410. The [separate mouth test](../tests/doctor-portrait.test.mjs) includes the recessed surface behind the lips. Shared vertices and coplanar contacts are excluded. The neutral tests do not establish clearance in motion.

| Bare geometry, mean native pixel error | Gallery 02 | Current |
| --- | ---: | ---: |
| Front, 12 midline marks and 2 corneal poles | 3.239 | 2.414 |
| Right oblique, same marks | 3.849 | 3.475 |
| Left oblique, same marks | 7.649 | 2.681 |
| Front jaw, both edges on rows 290–314 | 7.150 | 1.584 |
| Right profile, foreground edge on rows 145–335 | 3.619 | 0.865 |
| Left profile, same rows | 5.278 | 1.216 |
| Right lobe, one point | 31.795 | 2.558 |
| Left lobe, one point | 27.788 | 2.529 |

Both camera and geometry changed. The right profile baseline misses the chin by 60.4 px at row 335. The current front jaw still misses by up to 7.5 px. The right oblique chin error increased from 5.56 to 6.69 px. The worst central mark is the left oblique bridge at 10.2 px. In profile the visible eye covers 19 iris or pupil pixels and 61 sclera pixels on the right, 20 and 60 on the left. Both far eyes are fully hidden. Those counts use one sample per native pixel before the lashes are added.

### Materials and hair

- [Trace distinct masks](../scripts/play/doctor-pigment.mjs) on the doctor's own art. Cut out the eyes, brows, nose openings, lips and crossing hair from the skin region. Pad each map independently. A synthetic full-colour test checks overlap with colour filters disabled. The first build projected the face through to the back of the skull. Blend to a clear forehead swatch at the sides, rear and above the hairline. The regression test changes the front features and checks that posterior skin is unchanged. Inspect [the back without hair](http://127.0.0.1:9115/?view=face-4&outfit=bare).
- [Fit the scalp and low knot](../scripts/play/doctor-hair.mjs) as two masses. Build the silver sweep above the ear, waves on either side of the part, rear coils, short transition hairs and loose ends independently. [Seat the eyebrows and lashes](../scripts/play/doctor-brows.mjs) against the facial surface. The [root tests](../tests/doctor-hair.test.mjs) check the centres of the first sections after rounding and bound segment lengths. They cannot establish clearance everywhere along every strand.
- The export contains 5,428 scalp and bun fibres, 894 brow and lash fibres and 1,193,217 triangles in total. It is for close inspection. [Compare one and four samples](http://127.0.0.1:9115/check.html#layers) on the right oblique. Four samples reduce broken edges. Fine hair runs at rest up to 1.5 million canvas pixels. Dragging uses fewer strands. Actual interaction speed and browser layout remain unverified.

### Comparison with gallery 02

The [audit](art-reference/hearth/doctor-portrait-03.json) measures rows 0–359 at four samples per native pixel. Overlap is the intersection of segmented painting and model divided by their union, using half coverage. Colour error is mean absolute channel difference on shared pixels, from 0 to 255. The shared pixels change between versions. The pooled values weight by union and shared pixel counts respectively.

| View | 02 overlap | 03 overlap | 02 colour error | 03 colour error |
| --- | ---: | ---: | ---: | ---: |
| Front | 88.61% | 90.09% | 11.63 | 16.16 |
| Right oblique | 80.01% | 84.79% | 23.43 | 20.03 |
| Right profile | 82.75% | 92.73% | 12.35 | 24.56 |
| Back | 79.95% | 89.16% | 14.52 | 19.31 |
| Left profile | 75.03% | 89.47% | 11.25 | 23.33 |
| Left oblique | 74.42% | 86.20% | 23.89 | 20.80 |
| Pooled pixels | 79.72% | 88.84% | 16.08 | 21.03 |

All six silhouettes improved. Colour improved only in the obliques. Check the dark circles, gaze and lip closure at full size. The silver wave is finer and darker than in the painting. The crown remains high and the outline above the temple looks regular. Check the bun shape, softer left ear and side-to-neck colour transition during [a turn](http://127.0.0.1:9115/check.html#turns). The gallery projected painted details onto simpler forms. Its lower colour error in profile coexists with a flattened hairline and misplaced ears. Likeness and visual approval remain open. No poses, wardrobe or gameplay changed.

### Reproduce

Use the gallery's Node 22, FFmpeg, verified CC0 MPFB donor and Python environment. Set `ROOK_DONOR` and `ROOK_PYTHON` as in [the cast setup](NEUTRAL-CAST.md#reproduce-the-review). For a restart only, use the existing folder `Reviews/doctor-portrait-03` on 9115. Keep the pin log beside the folder. Rebuild in a fresh directory.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DOCTOR_BASELINE="$reviews/neutral-cast-02/doctor"
work=$(mktemp -d)
export DOCTOR_PORTRAIT="$work/doctor-portrait-03"
node scripts/play/doctor-measure-audit.mjs "$ROOK_DONOR" "$DOCTOR_BASELINE" "$work/structure.json"
cmp "$work/structure.json" docs/art-reference/hearth/doctor-structure-01.json
node scripts/play/review-doctor.mjs "$ROOK_DONOR" "$DOCTOR_PORTRAIT"
node scripts/play/doctor-portrait-audit.mjs "$DOCTOR_PORTRAIT" "$DOCTOR_BASELINE" "$work/portrait.json" --compare
cmp "$work/portrait.json" docs/art-reference/hearth/doctor-portrait-03.json
node --test tests/doctor*.test.mjs
node scripts/play/serve-layers.mjs "$reviews/doctor-portrait-03" 9115
~~~
