# Kez · Neutral studies

## Standing 09 · Dressed neutral model

[Viewer and pins](http://127.0.0.1:9131/) · [Standing pairs](http://127.0.0.1:9131/check.html#standing) · [Portraits](http://127.0.0.1:9131/check.html#faces) · [Details](http://127.0.0.1:9131/check.html#detail) · [Full turn](http://127.0.0.1:9131/check.html#turn) · [Audit](art-reference/hearth/kez-standing-09.json)

Use **Previous cameras** to compare the original horizontal centres and four oblique angles with the fitted 05 registration. Both settings use the same standing pose. In the comparison, **Overlay pairs** and the opacity slider work on all paired images. The previous-camera switch there changes only the eight full standing pairs. Select a caption for a rotatable view. Try [the right cuff](http://127.0.0.1:9131/?view=rear-1&focus=right&marks), [front collar](http://127.0.0.1:9131/?view=face-1&focus=collar) and [left profile](http://127.0.0.1:9131/?view=face-5&focus=ear).

### Assembly and materials

- The [exporter](../scripts/play/kez-standing.mjs) applies 04's local eyelid refinement directly to the full 05 body. It compares every oriented triangle above the 1464 mm cut against the frozen portrait, then restores the original eyes, curls, brows and moustache. This avoids a second mesh at the throat. The intact 102,790-triangle body includes both hands. Its 26,568 hand triangles receive a separate finish during rendering. The complete model contains 1,293,213 triangles across 7,545 pieces.
- The 06 jacket, 07 trousers and boots and 08 hand landmarks retain their geometry. The [material bundle](../scripts/play/kez-standing-materials.mjs) uses the original charts, cuticles, wrist shadows and cuff undersides. A 61 × 42 px patch of canvas starting at (39, 465) in the front portrait supplies extra shoulder grain. The lining uses a soft highlight along the inner fold. The exposed upper shoulder just inside the collar uses the throat blend at 45° and 315° (0.75 and 1 output pixel respectively). Covered surfaces under removable clothes stay engineering blue.
- **Stitches & snaps** and **Laces** depend on the jacket and boots respectively. **Fine hair** samples the full frame four times at rest except in outline mode or above 1.5 million canvas pixels. The viewer simplifies curls while dragging. A pin saves the view, focus, turn, zoom and 16 switches, including previous cameras and fine sampling. The local server associates notes with the frozen viewer, sheets, geometry and joint downloads. The separate comparison is read-only. Earlier archives and their notes remain independent.

### Evidence and outstanding differences

The [audit renderer](../scripts/play/kez-standing-audit.mjs) uses four samples per output pixel. It compares the native painting contour and half-coverage render mask by intersection over union. RGB error averages absolute channel differences on shared pixels. Joint errors use visible shoulder, elbow, wrist, hip, knee and ankle detections above the 0.65 confidence threshold. Each cell contributes equally within its sheet.

| Sheet | Cameras | Mean overlap | RGB error / 255 | Mean joint error |
| --- | --- | ---: | ---: | ---: |
| Standing | Original | 87.92% | 13.26 | 7.69 px |
| Standing | Fitted | 91.89% | 11.37 | 6.36 px |
| Rear | Original | 78.24% | 13.98 | 32.50 px |
| Rear | Fitted | 80.62% | 13.99 | 30.24 px |
| Portrait | Fixed 04 | 85.88% | 17.17 | — |

The fitted silhouette improves in all eight full views. Joint error increases in body 2 (7.44 to 8.49 px) and body 4 (5.93 to 6.05 px). Rear RGB error increases slightly. Rear hands remain low, and the toe directions and heels differ from the paintings. The collar sits lower and wider than the portrait, especially at the nape. The curls read as denser clumps, the ear detail is softer and face 6 has the largest portrait framing discrepancy. Portraits include cropped shoulders and use different bounds from the original head audit.

The 14 fitted views, 12 detail crops and 24 turns showed no uncovered blue samples. All ten nail beds appeared over the turn. No full standing view or turn touched the frame edge. These checks sample the neutral pose only. The prior trim intersections remain. The reference views informed the fit, and visual approval is still open. Browser layout and interactive performance need a live check. No posing or gameplay work is included.

### Reproduce 09

With Node 22, `ffmpeg`, the verified 05 donor in `ROOK_DONOR` and its Python environment in `ROOK_PYTHON`, use fresh output paths. The archived folder is `Reviews/kez-standing-09`. Use the last command only if 9131 is free.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export KEZ_DETAIL="$reviews/kez-portrait-04"
work=$(mktemp -d)
export KEZ_STANDING="$work/kez-standing-09"
node scripts/play/kez-standing.mjs "$ROOK_DONOR" "$KEZ_DETAIL" "$KEZ_STANDING"
node scripts/play/kez-standing-audit.mjs "$KEZ_STANDING" "$work/kez-standing-09.json"
cmp "$work/kez-standing-09.json" docs/art-reference/hearth/kez-standing-09.json
node --test tests/kez-standing.test.mjs
node scripts/play/serve-layers.mjs "$KEZ_STANDING" 9131
```

Two clean exports, including the comparison and report, matched byte for byte. The tests exercise a simulated viewer and a temporary local pin server. The live loopback responses were checked separately against all nine archived files.

## Hands and neck 08 · Exposed skin

[Hands](http://127.0.0.1:9128/#hands) · [Collar](http://127.0.0.1:9128/#neck) · [Portrait crops](http://127.0.0.1:9128/#portrait) · [Turnaround](http://127.0.0.1:9128/#turns) · [Audit](art-reference/hearth/kez-hands-08.json)

Select a pair to enlarge it. Try **Overlay** at 50% before switching to **Construction**. **Hand landmarks** shows gold detections on the painting and mint projections on the model. The 24 fixed hand views use the same finish, with the nearer hand shown at each 15° step. The page embeds only images and projected marks. All earlier studies remain available.

### Skin and contact

- Keep the 04 head at the 1464 mm cut, 05 standing body, fitted digit chains and camera registration, 06 jacket and 07 trousers and boots. The [renderer](../scripts/play/kez-hands-render.mjs) checks the unchanged inputs through [the audit](../scripts/play/kez-hands-audit.mjs) and uses the relevant clothing faces in the same depth test as the hands and neck. The clearance results below still apply. No additional nail mesh, arm translation or hidden pose correction was introduced.
- Trace each cuticle, free edge and transverse nail bed on Kez's own rounded hand vertices. The [finish](../scripts/play/kez-hands.mjs) follows those local axes, including the thumb rotation. Plate width runs from 7.55 to 11.73 mm and length from 6.54 to 14.36 mm in this fitting frame. The masks each cover one connected set of vertices. All ten are visible during the turn. The cuticle shape, worn edges, fine ridges, veins, tendons and transverse knuckle folds are inferred. The native artwork resolves only a few pixels per nail.
- The [patch list](../scripts/play/kez-hands-pigment.mjs) gives exact top-left positions and sizes in the full Kez 01 sheets. Use the profiles for the knuckles, rear paintings for wrists and pads, front for thumbnails, and front portrait for throat and exposed chest. Mean RGB was about (141, 98, 81) at the knuckles, (135, 94, 75) at the wrists, (169, 128, 111) and (180, 140, 126) at the thumbnails. Throat (119, 80, 53) and chest (138, 93, 68) differ enough to warrant separate samples. Keep the existing 04 finish above the cut and blend down toward the opening.
- Kez's sleeves reach the wrist. The highest exposed arm point in the comparisons is about 854 mm above the floor. Inspect the short section between hand and cuff in the front obliques. Draw the reverse faces of the original open cuff as shadowed cloth and follow the measured edge for the wrist shadow. In the left-hand crop of body cell 6 this fills 1,447.25 output pixels of lining and hides a stitch on the opposite side. It leaves the hand mask unchanged. The underlying sewn overlaps remain.

### Evidence and limitations

For each hand, compare 20 finger landmarks in native pixels. Subtracting the mean offset of the four knuckle roots is a separate diagnostic. The original cameras and pictures never move. Each colour sample compares a native pixel centre where a clothed render shows that hand and the art passes a warm-skin colour filter. The mask can reject dark fingers or include warm cloth. Colour error averages the absolute RGB channel differences per hand and then across hands.

| Sheet | Detected hands | Finger error | After knuckle alignment | Shared colour samples | Colour error out of 255 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standing | 10 | 3.94 px | 4.36 px | 11,544 | 17.51 |
| Rear | 2 | 23.88 px | 9.72 px | 5,333 | 20.84 |

The standing comparison worsens after aligning the knuckles. The rear views improve, with the largest remaining finger offset still 28.67 px. Their near fingertips remain low, and the far hands have no detections there or in either profile. Adding the wrist shadow raised average colour error from 17.47 and 18.57 to 17.51 and 20.84 on the standing and rear sets. Check the width of the index gap, the thumb opening, the fingertip curl and the raised cuff edges. Compare the front and profile portrait crops against the standing cells before judging neck colour. The prior collar and jaw silhouettes remain unchanged. The references informed the fit and are not independent holdouts.

### Reproduce 08

Use the same verified 05 donor in `ROOK_DONOR`, Node 22 and `ffmpeg` on the path. The [exporter](../scripts/play/kez-hands-review.mjs) requires new destinations. Run the last command only if 9128 is free.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export KEZ_DETAIL="$reviews/kez-portrait-04"
work=$(mktemp -d)
export KEZ_HANDS="$work/kez-hands-08"
node scripts/play/kez-hands-review.mjs "$ROOK_DONOR" "$KEZ_DETAIL" "$KEZ_HANDS" "$work/hands.json"
cmp "$work/hands.json" docs/art-reference/hearth/kez-hands-08.json
cmp "$KEZ_HANDS/index.html" "$reviews/kez-hands-08/index.html"
node --test tests/kez-hands.test.mjs
node scripts/play/kez-hands-review.mjs serve "$reviews/kez-hands-08"
```

For the full neutral assembly, reuse the head once, verify the same body and garment hashes, and preserve the two-sided cuff treatment. Inspect hand and neck shading at full standing scale under the final light. Kez 01 shows no separate external belt, tools or jewellery in these views. The jacket conceals the waistband. Keep the earlier foot, collar and hair review items open before posing.

## Lower garments 07 · Trousers and work boots

[Eight comparisons](http://127.0.0.1:9125/#lower) · [Waist and hands](http://127.0.0.1:9125/#waist) · [Ankles and boots](http://127.0.0.1:9125/#boots) · [Turnaround](http://127.0.0.1:9125/#turns) · [Audit](art-reference/hearth/kez-lower-07.json)

The read-only sheet starts at the jacket hem. Select a pair to enlarge it. **Overlay** blends the fit over the painting. **Plain cloth and leather** shows the raised details without pigment. **Base shells only** takes precedence and hides the new trim, leaving the trousers, boot uppers, soles and tread blocks. All three modes retain the blue 05 hands and the 06 jacket. The 24 fixed turns stay fully dressed.

### Cut and material

- Use the six standing cells and both rear paintings in [Kez 01](art-reference/hearth/kez-01/reference.json). Freeze the 05 body and camera registration and the 06 jacket mesh. Use the front and back for leg widths, pocket positions and toe spread. Use both profiles for seat depth, forefoot length and the slope down to each heel. Obliques inform the wear, cuff and sole checks. No view is an independent holdout.
- The [pattern](../scripts/play/kez-lower.mjs) follows the two inseams into a single seat. The right knee carries a small dark repair with frayed edges. Fit two pentagonal rear patches, a curved fly, centre seam and felled outseams. The turned hems sit over the shafts. At +110 mm the leg section runs 78–196 mm from centre and spans −137 to +37 mm in depth. At +910 mm the waistband stays within 166 mm of centre under the jacket. The front panels allow room over the actual 05 thighs.
- The [boot details](../scripts/play/kez-lower-detail.mjs) include toe caps, heel counters, lacing stays, eyelets, crossed laces, welt edging and separate tread bars. The paint shows only part of the lacing and sole. Eyelet count, hidden shaft height and underside tread are inferred. The first sole crossed the toes. Lowering it preserved the stance, with the heel and front tread now both on the floor at 0 mm.
- [Pigment masks](../scripts/play/kez-lower-pigment.mjs) isolate trousers and boots separately on the front, back and both profiles. The rear-right thigh and boot provide distinct fine grain patches. The tests check for shared source pixels between the trouser masks and the boot and jacket masks. Inspect toe scuffs and the darker area under the heel counter. The render still gives the front seams stronger highlights and the boots a shallower arch than the paintings.

### Clearance and review

The [audit](../scripts/play/kez-lower-audit.mjs) checks 155 pieces and 201,922 lower-garment triangles. The main trousers have three open loops, each boot upper one and the sole blocks none. All nine main meshes are connected with a single fan per vertex. The rounded geometry showed zero strict crossings against the skin, hands and jacket, between boots and trousers or within one piece. Separate pieces within the trousers had 34,102 triangle crossings and the boot assemblies had 28,026. These counts include overlapping seams and attached trim. Each piece crossed at least one other piece in its assembly. This does not establish a continuous attachment, a watertight solid or safe motion.

| Closest tested surfaces | Gap in mm |
| --- | ---: |
| Jacket to waistband | 3.412 |
| Waist to skin | 4.511 |
| Seat and thigh to skin | 3.306 |
| Fingers to trousers, both sides | ≥ 7 |
| Knees, calves and trouser ankles to skin | ≥ 7 |
| Hem to boot, right and left | 4.498, 5.351 |
| Boot to heel, right and left | 5.899, 4.973 |
| Boot to toe, both sides | 3.411 |

Distances use triangle edges and perpendicular projections with a 7 mm search limit. Body, jacket, hand and trim checks include the waist overlap. All eight comparisons and 24 intermediate views had zero exposed body pixels outside the hands. On each 330 × 538 turn, reversing the lower triangles exposed no additional silhouette pixels. This tests visibility from those cameras only.

Mean absolute outside-edge error in native pixels. The windows cover standing rows 447–609, 610–671 and 672–702 and rear rows 849–1189, 1190–1259 and 1260–1350. The higher resolution rear cells have about 1.92 times the pixel density. Hands and soles are excluded from the leg window.

| Views in sheet order | Leg | Ankle | Boot |
| --- | ---: | ---: | ---: |
| Front and back · 1, 4 | 1.14, 2.12 | 1.62, 2.17 | 1.85, 3.44 |
| Profiles · 3, 5 | 2.47, 1.35 | 3.62, 2.71 | 5.82, 4.34 |
| Front obliques · 2, 6 | 5.29, 2.83 | 7.08, 4.40 | 4.30, 4.10 |
| Rear obliques · 1, 2 | 12.37, 10.67 | 9.53, 14.95 | 18.90, 25.77 |

The rear boot centres are 18.82 px left and 25.77 px right of the paintings. Maximum individual edge errors reach 59.22 and 69.50 px. Compare both rear foot angles, the heel height and the thumb positions before any pose work. The original 05 cameras and body remain fixed. The views alone do not separate camera error from differences in pose and boot shape. No approval or gameplay change.

### Reproduce 07

Use Node 22, `ffmpeg` on the path and the verified 05 donor in `ROOK_DONOR`. The [exporter](../scripts/play/kez-lower-review.mjs) requires fresh output paths. Use the last command only if 9125 is free.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work=$(mktemp -d)
export KEZ_LOWER="$work/kez-lower-07"
node scripts/play/kez-lower-review.mjs "$ROOK_DONOR" "$KEZ_LOWER" "$work/lower.json"
cmp "$work/lower.json" docs/art-reference/hearth/kez-lower-07.json
cmp "$KEZ_LOWER/index.html" "$reviews/kez-lower-07/index.html"
node --test tests/kez-lower.test.mjs
node scripts/play/kez-lower-review.mjs serve "$reviews/kez-lower-07"
```

## Shirt 06 · Canvas work jacket

[Eight views](http://127.0.0.1:9122/#jacket) · [Collar and yoke](http://127.0.0.1:9122/#collar) · [Cuffs and hem](http://127.0.0.1:9122/#cuffs) · [Turnaround](http://127.0.0.1:9122/#turns) · [Audit](art-reference/hearth/kez-shirt-06.json)

Select a pair to enlarge it. **Overlay** blends the right side over the painting. **Plain cloth** isolates the cut and raised details. **Hide jacket** reveals the blue engineering silhouette. The eight pairs use the standing 05 pose and cameras and the archived 04 head. The 24 fixed thumbnails show just the clothed torso and part of the neck, with no controls. The read-only sheet embeds rendered images. No game assets or earlier fits change.

### Reading the fit

- Measure front widths and profile depths on [Kez 01](art-reference/hearth/kez-01/reference.json) in the 05 frame. The [shell](../scripts/play/kez-shirt.mjs) connects the sleeves to the body through a surface net sampled every 6 mm. Four openings follow the neckline, waist and wrists. The shoulder line allows room for the upper arm. The sleeves in this painting reach his wrists, so the [details](../scripts/play/kez-shirt-detail.mjs) include turned 43 mm cuff bands, vents and snaps. Also inspect the folded collar, open V, left chest pocket, placket, yoke, armhole seams and waist tabs. The inner facing drops between the lapels and curves around each side of the neck to keep the opposite shoulder out of view.
- The [pigment](../scripts/play/kez-shirt-pigment.mjs) uses masked front and back panels from body cells 1 and 4, sleeves from profiles 3 and 5 and a separate pocket patch from cell 1. The fine canvas grain comes from a 112 × 90 px swatch starting at (150, 356) in the rear sheet. Samples follow positions in the neutral mesh. The worn spot below the yoke and the tear remain painted details. Look for repeated grain on the shoulders, smoother collar tips and lower contrast at the fasteners than in the painting.
- The [audit](../scripts/play/kez-shirt-audit.mjs) tests all 98 pieces against the actual body and neck skin on both sides of the 1464 mm split. The strict crossing check between 815 and 1505 mm found zero skin crossings and zero self-crossings within a single piece. The closest triangle pairs measured 1.997 mm at the neck turn and 5.702 mm elsewhere outside the cuffs. Both cuffs cleared the 8 mm search limit. There were 28,169 crossings between separate pieces, including 23,760 involving thread or welts, 166 involving metal and 4,243 between other fabric parts. These include sewn overlaps. Contact between layers, attachment and freedom of movement remain unverified.
- A second check rotates the dressed skin through 24 yaw angles at 15° intervals. No skin pixels showed in the covered interior at 540 × 560 px. In mm this checks above 897, or 860 beyond 195 from centre, and below 1320, or 1415 beyond 93 from centre. It leaves the open neck, waist and wrists for visual review.

Mean absolute outer-edge error on left and right across body rows 162–350 and rear rows 310–652, in native pixels. The taller rear cells have about 1.92 times the pixel density. The five front snap centres average 0.13 px from the manual picks used to place them. All views informed fitting.

| Views in sheet order | Mean edge error | Largest error |
| --- | ---: | ---: |
| Front and back · 1, 4 | 1.60, 1.76 | 5.50, 7.00 |
| Profiles · 3, 5 | 2.50, 2.84 | 10.25, 10.58 |
| Front obliques · 2, 6 | 3.83, 4.05 | 12.13, 14.00 |
| Rear obliques · 1, 2 | 13.00, 10.53 | 36.00, 29.70 |

Check the rear shoulder width, cuff angles and hand placement against the paintings. The largest differences remain at the rear obliques. The stance and fingertips still have the limitations below. This is a static review candidate.

### Reproduce 06

Use the verified 05 donor in `ROOK_DONOR`, Node 22 and `ffmpeg` on the path. The [exporter](../scripts/play/kez-shirt-review.mjs) requires fresh destinations. Run the last command only when the port is free.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export KEZ_DETAIL="$reviews/kez-portrait-04"
work=$(mktemp -d)
export KEZ_SHIRT="$work/kez-shirt-06"
node scripts/play/kez-shirt-review.mjs "$ROOK_DONOR" "$KEZ_DETAIL" "$KEZ_SHIRT" "$work/shirt.json"
cmp "$work/shirt.json" docs/art-reference/hearth/kez-shirt-06.json
cmp "$KEZ_SHIRT/index.html" "$reviews/kez-shirt-06/index.html"
node --test tests/kez-shirt.test.mjs
node scripts/play/kez-shirt-review.mjs serve "$reviews/kez-shirt-06"
```

## Standing 05 · Posture and hands

[Eight views](http://127.0.0.1:9119/#stance) · [Hands](http://127.0.0.1:9119/#hands) · [Shoulders](http://127.0.0.1:9119/#shoulders) · [Feet](http://127.0.0.1:9119/#feet) · [Audit](art-reference/hearth/kez-stance-05.json)

The blue silhouette shows where Kez fits inside his painted clothes. Select a view to enlarge it. Try **Overlay** at 0%, 50% and 100%. **Landmarks** pairs gold detections with mint projections. **Initial body** and **Prior cameras** work independently. Turn both on for the starting pose, or both off for 05. The earlier portrait pages and their pins stay on 9114 and 9116. The standing comparison is read-only. It contains images and projected marks, with no mesh or skin material downloads.

### What changed

- [Kez 01](art-reference/hearth/kez-01/reference.json) supplies six body views and two taller rear cells. The [fit](../scripts/play/kez-stance.mjs) starts with the same verified male donor and Kez measurements used under Portrait 04. The initial body in this sheet is that unadjusted donor pose. Both versions use the exact archived 04 head, including both globes, brows, moustache and curls. Compare the skin vertices and triangles after clipping at 1464 mm and applying the expression pass. Both match 04 exactly.
- Use the placket, back centre and profile nose and neck to align the cardinal views. Give these four cameras more weight than the front obliques in the six-view joint solve. Alternate the solve with a horizontal camera fit for four passes. Fit a centre offset at each half-degree yaw sample, then adjust for visible cuffs. The two front obliques estimate +41.5° and −27.5° instead of the labelled +40° and −40°. The rear angles estimate +135.5° and −134.5° instead of +140° and −140°. Keep the crown and floor registration. The rear observations inform camera choice and visual development but supply no rays to the joint solve. No view is an independent holdout.
- In the 1743 mm frame, use +X toward Kez's right, +Y up and +Z forward. Keep the original triangulation in `xyz`. Read `rest` for the fitted targets and digit chains. The donor regularizes the two sides, especially the hips. The targets are estimates under clothing. Lower and narrow the outer shoulders, widen the wrists, ease the thumb webs and underarms with donor weights, turn the thumb pads toward the fingers and round the hands. The final `skin` from `prepareKezStance(donor)` already includes the adjustments and subdivision. Cut the lower part at 1464 mm and place [04](#portrait-04--gaze-and-skin) above it exactly once, as in the [comparison generator](../scripts/play/kez-stance-review.mjs).
- The [audit](../scripts/play/kez-stance-audit.mjs) found 350 strict crossings below the neck initially, including 345 around the hands and five at the left upper arm. The revised 39,080 tested triangles had none. Shared vertices and coplanar contact are excluded. The closest sampled hand and thigh vertices were about 22.7 mm apart on both sides. This does not establish clearance over future trousers or during movement.

### Results and review

Mean Euclidean distance to the detected marks in native cell pixels. Pose includes shoulders, elbows, wrists, hips, knees and ankles above 0.65 confidence, excluding the far side of each profile. Finger distance covers 20 marks per detected hand. The profiles and rear obliques have only near-hand detections. The taller rear cells have about 1.92 times the pixel density. Each camera in the audit lists yaw in degrees, horizontal centre in pixels, scale in pixels per mm and level in mm.

| Body and cameras | Standing pose · 60 | Standing fingers · 200 | Rear pose · 20 | Rear fingers · 40 |
| --- | ---: | ---: | ---: | ---: |
| Initial body, prior cameras | 6.924 | 6.042 | 33.451 | 33.184 |
| Initial body, current cameras | 6.489 | 6.154 | 30.842 | 32.524 |
| Fitted body, prior cameras | 7.409 | 6.729 | 32.501 | 24.479 |
| Fitted body, current cameras | 6.138 | 3.944 | 30.240 | 23.884 |

The new body alone worsens the standing pose and finger means on the prior cameras. With the new cameras, all eight finger means improve, barely in the left profile. Standing shoulder, wrist and thumb means fall from 5.11, 7.13 and 6.74 to 3.53, 6.51 and 5.14 pixels. The worst shoulder rises from 10.54 to 10.70. Overall pose regresses in the front, right oblique and left profile.

**Review the rear hands and feet.** The visible near cuffs end around row 707 in both rear paintings. Wrist targets project near row 722. The wrist may be covered. The lowest visible fingertips reach about row 813, while the fitted hand envelopes reach rows 842 and 837. Check palm rotation, the gap beside each thumb and how tightly the fingers curl. Rear shoulder targets average 13–14 pixels low and knees 40–44 low. Moving the whole picture upward would break the existing crown and sole alignment. Check leg length and foot spacing separately. In the bottom tenth of rear right, projected pixels outside the clothing mask rose from 1,182 to 1,605. The left profile rose from zero to five. The shoulder and wrist bands improved in all eight views. These bands use 17–30%, 49–62% and 90–100% of cell height with the painted contours. The mask can hide an incorrect depth.

### Rebuild 05

Use the verified donor, its Python environment, Node 22, and the archived Portrait 04. Generate into a fresh directory. The last command serves the existing review folder when the port is free.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export KEZ_DETAIL="$reviews/kez-portrait-04"
work=$(mktemp -d)
export KEZ_STANCE="$work/kez-stance-05"
node scripts/play/kez-stance-review.mjs "$ROOK_DONOR" "$KEZ_DETAIL" "$KEZ_STANCE" "$work/stance.json"
cmp "$work/stance.json" docs/art-reference/hearth/kez-stance-05.json
cmp "$KEZ_STANCE/index.html" "$reviews/kez-stance-05/index.html"
node --test tests/kez-stance.test.mjs
node scripts/play/kez-stance-review.mjs serve "$reviews/kez-stance-05"
~~~

All six tests passed with the donor and study paths set. Independent exports matched byte for byte for the page and audit. HTTP returned the same page. The checks include all 32 overlays, both references and the four control combinations in a JavaScript VM. Browser layout, visual acceptance, clothing, nail detail and pose changes remain open.


## Portrait 04 · Gaze and skin

[Compare the eyes](http://127.0.0.1:9116/check.html#eyes) · [Six portraits](http://127.0.0.1:9116/check.html#portrait) · [Turn and pin](http://127.0.0.1:9116/?view=face-1&focus=gaze) · [Measurements](art-reference/hearth/kez-portrait-04.json)

Use **Portrait 03** to switch the comparison to the previous study. The eye strips show the painting, 03 and 04 from top to bottom. Click one to open the 04 eye camera. Pins beginning `2623d538cab4251c` belong to this study on 9116. Each 04 pin stores ten switches including **Fine hair**. The earlier nine-switch export and its notes stay on 9114.

- [Reshape the lids](../scripts/play/kez-expression.mjs) around the same globes. Lift the upper middle, move both inner corners toward the nose, taper the outer openings, turn the lower rims and subdivide just the eye regions. Preserve the 03 camera registration, corneal poles and original joint data. Replace the broad right temple loop with smaller curls following the measured side depths. Fan each brow at its inner end.
- [Shade the eyes](../scripts/play/kez-detail.mjs) with a dark upper margin and the narrow horizontal catchlight in the front painting. Keep the iris and sclera on the globe. Trace the two eyelid folds and both profile neck regions separately, excluding the eye openings, jacket and hair. Use more of the original forehead and cheek colour. The nape still needs an inferred texture underneath the curls. Check skin with and without the hair.
- [Compare 03 and 04](../scripts/play/kez-detail-audit.mjs) on pixels common to the reference and both renders. Each number is the mean absolute RGB error per channel on a 0–255 scale. The six portraits cover rows 0–335. The eye strips use fixed camera-specific rectangles recorded in the audit. Both renders use four samples per pixel. Each globe area is the sum of the visible samples divided by four, in equivalent native pixels.

| View | Portrait 03 | Portrait 04 | Eye strip 03 | Eye strip 04 |
| --- | ---: | ---: | ---: | ---: |
| Front | 16.560 | 14.594 | 21.075 | 11.174 |
| Right oblique | 19.189 | 18.450 | 23.708 | 17.398 |
| Right profile | 17.562 | 16.300 | 19.618 | 16.580 |
| Back | 12.517 | 12.495 | — | — |
| Left profile | 16.097 | 15.567 | 19.268 | 19.350 |
| Left oblique | 20.097 | 18.354 | 26.068 | 19.265 |

Pooled error on 509,982 shared pixels fell from approximately 17.03 to 16.00. Front forehead error fell from 16.18 to 11.81. The right and left cheek errors fell from 9.26 to 5.57 and 8.53 to 4.96. The throat crop, measured separately below the portrait boundary, fell from 13.78 to 6.13. The left oblique outline overlap rose from 85.83% to 85.94%. The other five did not change at the reported precision.

**Review the profile eyes.** The left eye strip regressed slightly. The right and left profile openings show 51.25 and 49.25 visible globe pixels, down from 54 and 52.5. Both far eyes remain occluded. The front openings grew from 266.25 and 262.5 to 324.5 and 321 pixels. Inspect the lower rim, rectangular catchlights and brow density in both obliques. Also check the two similar forehead loops, ear detail, moustache edge, the dark line under the jaw and sideburn speckling in [the turns](http://127.0.0.1:9116/check.html#turns). The earlier chin drift is unresolved. The portraits informed development. These comparisons cannot establish visual approval.

No strict crossing was found in the 64,014 triangles of the trimmed skin. All 7,288 roots passed the 03 radial or frontal depth checks or the added side depth checks on the rounded skin and curl volume. This is a one-sided depth test at each root centre. It cannot verify full containment or ends along the strand. The complete study has 909,240 triangles. It remains an offline head and neck review.

### Rebuild 04

The [04 generator](../scripts/play/review-kez-detail.mjs) verifies and reads the exact 03 archive. Use the 03 rebuild below if the archive is missing. Keep the original page, comparison, all sheets, OBJ files and joint file together. Leave both sets of pins in place.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export KEZ_PORTRAIT="$reviews/kez-portrait-03"
work=$(mktemp -d)
export KEZ_DETAIL="$work/kez-portrait-04"
node scripts/play/review-kez-detail.mjs "$KEZ_PORTRAIT" "$KEZ_DETAIL"
node scripts/play/kez-detail-audit.mjs "$KEZ_PORTRAIT" "$KEZ_DETAIL" "$work/detail.json"
cmp "$work/detail.json" docs/art-reference/hearth/kez-portrait-04.json
node --test tests/kez-detail.test.mjs
node scripts/play/serve-layers.mjs "$reviews/kez-portrait-04" 9116
~~~

All three 04 tests passed, including replay of a synthetic pin in a JavaScript VM. Two exports matched for both pages, all OBJ files, joints and audit. HTTP returned the correct study ID and identical 63-image comparison. Browser layout and hardware performance remain untested.

## Portrait 03 · Initial head and curls

[Compare six views](http://127.0.0.1:9114/check.html#portrait) · [Turn and pin](http://127.0.0.1:9114/?view=face-1&focus=gaze) · [Hide the hair](http://127.0.0.1:9114/check.html#bare) · [Inspect 24 turns](http://127.0.0.1:9114/check.html#turns)

The study stops at the neck. The viewer keeps the head, hair volume, individual curls, brows and moustache with its small tuft on separate switches. Turn **Materials** off for plain geometry. **Gallery 02** changes just the comparison image. Click either image to inspect the new portrait. Pin notes belong to the exact study beginning `0d8a0139fd956e4d`. Leave 9114 and that export paired.

## Evidence in the paintings

The [front](art-reference/hearth/kez-01/face.png) has separate loose loops over a lined brow, wide cheekbones, a low heavy moustache, a trace of darker hair beneath the lower lip and grey jaw stubble. The profiles show a projecting nose, recessed eye openings, exposed lobes and curls covering the top of each ear. The left temple is higher. The back shows a dense, uneven curl line down to the nape. The [standing](art-reference/hearth/kez-01/body.png) and [rear](art-reference/hearth/kez-01/rear.png) sheets confirm hair over the collar, the worn olive jacket with a left chest pocket, the tear on the lower back, brown trousers and work boots. Both hands hang free. No gear, handedness or under-jacket shape was inferred from these views.

## Structure 01

[Registration](../scripts/play/kez-measure.mjs) · [Shape](../scripts/play/kez-skin.mjs) · [Audit](art-reference/hearth/kez-structure-01.json)

1. Use the 700 px front stature and 646 px eye-to-sole distance in the 1743 mm frame. Kez's specified final stature is also 1743 mm. Register the front eye row and each profile separately. The face detector missed face-5. On face-3 its chin was about 21 px above the edge. Keep those observations intact and pick the profiles by hand. The moustache obscures the upper lip. Estimate its depth behind the whiskers.
2. Triangulate the front and both near profiles. The corneal poles and deeper centres stay distinct. Reserve both three-quarter views for checks, with yaw and centring estimated from their iris pairs. They informed visual inspection. Their landmarks did not drive the surface. Refit the verified MPFB donor with those measurements, reshape the bridge, cheek volume, lids, jaw and ears, then subdivide. Check the rounded surface before trimming the neck.
3. A sharp transition behind the ears caused 27 strict crossings on an intermediate mesh. Widening that transition left zero among the 35,318 triangles tested above height 1410. The test excludes coplanar contact and pairs sharing a vertex. Hair and eye inserts are excluded from this crossing count. Eye exposure is measured separately with native depth tests.

| Mean error in portrait pixels | Gallery 02 | Structure 01 |
| --- | ---: | ---: |
| Front, 14 landmarks | 2.286 | 2.162 |
| Right oblique, 14 landmarks | 5.762 | 5.487 |
| Left oblique, 14 landmarks | 8.054 | 4.469 |
| Right profile, rows 145–350 | 7.135 | 2.305 |
| Left profile, rows 145–350 | 6.914 | 3.583 |
| Right jaw, rows 310–350 | 14.361 | 1.515 |
| Left jaw, rows 310–350 | 15.715 | 3.457 |
| Front, two lobes | 28.163 | 2.247 |
| Right profile, three ear points | 32.970 | 2.637 |
| Left profile, three ear points | 28.844 | 3.913 |

The gallery and new model each use their own cameras. The audit also includes the old geometry under the new cameras. The 14 marks cover the central face and the two corneal poles. Mean chin error on the right and left obliques rose from 3.528 and 3.749 to 4.631 and 4.008 px. Both profiles have 55 visible eye pixels on the near side and zero on the far side. Gallery 02 had 94 and 110 visible near-side pixels. The smaller opening still needs review. Excluding the moustache band, the new profile edge errors are 1.636 and 2.746 px.

## Pigment and curls

[Source maps](../scripts/play/kez-pigment.mjs) · [Shading](../scripts/play/kez-finish.mjs) · [Hair](../scripts/play/kez-hair.mjs) · [Portrait audit](art-reference/hearth/kez-portrait-03.json)

Trace twelve regions from Kez's front, profiles and back. Separate ear colour, lips, throat, moustache, hair and facial skin before padding. Keep the short stubble on the cheeks. Use a skin swatch for hidden scalp. A hair-off check exposed the frontal features wrapping onto the back of the skull during development. The final study substitutes a separate scalp fill there. The irises use local geometry and brown shading. Both obliques are excluded from colour sampling.

Fit the curl volume radially from inside the rounded head. Shape the sideburns separately around the ears. Sweep tapered groups over the bed, then add the five front lock guides, broken temple curls, finer perimeter hairs, brow hairs and whiskers. Colour stays attached to the head through turns. Contact shadows derive from enabled geometry. All 6,285 first cross-section centres passed a radial or front depth check. The front check is one-sided. These tests cannot establish closed-volume containment or clearance along the full length of each strand. The full portrait has 760,694 triangles.

| Portrait | Gallery overlap | 03 overlap | Gallery colour error | 03 colour error |
| --- | ---: | ---: | ---: | ---: |
| Front | 79.07% | 90.07% | 12.19 | 16.56 |
| Right oblique | 76.87% | 89.49% | 24.30 | 19.19 |
| Right profile | 88.81% | 92.60% | 13.53 | 17.56 |
| Back | 77.83% | 87.98% | 14.63 | 12.52 |
| Left profile | 81.16% | 92.14% | 13.29 | 16.10 |
| Left oblique | 73.40% | 85.83% | 24.76 | 20.10 |
| Pooled | 79.53% | 89.81% | 17.005 | 17.033 |

Compare the painting and the full visible silhouette above the collar on rows 0–335 with four samples per pixel and a half-coverage cutoff. Overlap is intersection over union. Colour error is the mean absolute difference per channel on shared pixels from 0 to 255. The shared area varies by version. All six outlines improved. Colour error rose on the front and both profiles. In the forehead crop at x 132–425 and y 0–159, four samples reduced visible hair coverage error 61.65% relative to one, using sixteen as a reference. The 24 free turns use one sample each.

**Open review.** Check the still gaze, weak catchlights, slim eyes in profile, softness of the left ear, spacing of the front loops, straight sideburn edge, density of the moustache, speckling near the tips and mottled texture below the jaw. The upper lip remains an estimate. Inspect visible chin drift at both obliques. The standing body, garments and hands are separate work. This is an offline study awaiting visual review. No game or animation replacement.

## Rebuild

Use Node 22.16, FFmpeg, the verified donor and Python environment from [the gallery instructions](NEUTRAL-CAST.md#reproduce-the-review). Use the existing study directory to restart 9114. Generate new work in a fresh temporary directory.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export KEZ_BASELINE="$reviews/neutral-cast-02/kez"
work=$(mktemp -d)
export KEZ_PORTRAIT="$work/kez-portrait-03"
node scripts/play/kez-structure.mjs "$ROOK_DONOR" "$KEZ_BASELINE" "$work/structure.json" "$work/structure.png"
cmp "$work/structure.json" docs/art-reference/hearth/kez-structure-01.json
node scripts/play/review-kez.mjs "$ROOK_DONOR" "$KEZ_PORTRAIT"
node scripts/play/kez-portrait-audit.mjs "$KEZ_PORTRAIT" "$KEZ_BASELINE" "$work/portrait.json"
cmp "$work/portrait.json" docs/art-reference/hearth/kez-portrait-03.json
node --test tests/kez-structure.test.mjs tests/kez-pigment.test.mjs tests/kez-portrait.test.mjs
node scripts/play/serve-layers.mjs "$reviews/kez-portrait-03" 9114
~~~

The optional structure PNG shows the painting, plain gallery head and measured head from left to right. The rows are front, right profile, left profile, both obliques and back. Two portrait exports matched byte for byte for the viewer, comparison, all OBJ files, joint measurements and audit. The loopback server returned the same comparison and study ID. All eight targeted tests passed with the three environment paths set. These include a JavaScript VM exercise of the actual page, control changes, synthetic profile pin replay and comparison overlay. A physical browser and live performance still need verification.
