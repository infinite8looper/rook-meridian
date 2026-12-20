# Lantern lookout · Portrait 03

The young adult in the rust flight jacket is the lost tow pilot’s daughter. She lived with Mair that winter and now works the traffic desk. See [the Lantern dialogue](../src/wayfarer.js#L42-L51). This is a head and neck candidate for visual review. It ends at the lower neck and has no outfit, pose, animation or game integration. The [portrait workbook](http://127.0.0.1:9154/) turns one model and records pins. The [comparison](http://127.0.0.1:9154/check.html) shows the six paintings beside the model, with a gallery 02 switch, overlay, eight details, eight extra turns and four layer checks.

## Evidence

The [reference set](art-reference/hearth/lookout-01/reference.json), its [portrait](art-reference/hearth/lookout-01/face.png), [standing](art-reference/hearth/lookout-01/body.png) and [rear](art-reference/hearth/lookout-01/rear.png) sheets and original detections are unchanged. The [audit](art-reference/hearth/lookout-portrait-03.json) identifies these inputs, the archived gallery page, this model, page, comparison and pin namespace by digest. All colour comes from the lookout's portrait cells. Gallery 02 supplies a comparison.

The standing sheets confirm the short cut, uncovered head, high ribbed collar, light reflective band and bare hands. They give no firm evidence of handedness. Keep the detached side region of body-6 and the fragmented head mask in rear-1 in mind for standing work. The shared landmark solver filters lateral mask islands. Only the head through 1470 fitting mm, its inserts and its hair enter this portrait. No vertices below the cut or limb joint records are exported. A small dark point appears on each lobe. It is a pigment mark here. The paintings do not clearly establish a jewellery shape.

### Camera observations

Each cell is 512 px square. Positive yaw shows her right side. The row column is the nominal image row for the 1615 mm eye plane before perspective and roll. The last column gives the mean distance between the observed and projected triangulation marks, in pixels.

| Cell | Evidence and exclusions | Yaw ° | px/mm | Centre x | Row | Roll ° | Mean |
|---|---|---:|---:|---:|---:|---:|---:|
| 1 | Both irises, closed lips, cheek spot on her right, fringe crossing the right brow | 0 | 1.526 | 274.8 | 191.6 | −0.24 | 1.58 |
| 2 | Right oblique, far eye partly occluded, lobe and cheek spot visible | 34.5 | 1.456 | 251.8 | 186.9 | −0.46 | 3.23 |
| 3 | Right profile, near iris at 377,183 and nose at 423,233 | 90 | 1.407 | 247.4 | 182.5 | 0.20 | 1.81 |
| 4 | Nape, ear edges and short curls, no face picks | 180 | 1.490 | 258.2 | 191.0 | 0 | — |
| 5 | Left profile, near iris at 148,180 and nose at 95,231, high part on her left | −90 | 1.413 | 273.1 | 181.1 | −0.25 | 1.85 |
| 6 | Left oblique, exposed part and temple, small mask hole near far eye | −35.4 | 1.439 | 268.5 | 184.8 | −1.84 | 4.04 |

[Registration](../scripts/play/lookout-measure.mjs) uses 18 front marks and 16 per profile. Correct the profile bridge, nose, lips, chin and visible iris in cell coordinates. Omit the far iris and far mouth corner from each profile. The eye marks refer to the front of a globe, so the solver target lies 16 mm behind the mark. The obliques supply checks on the landmark solve. Their cameras, curl masks and visual comparisons informed this work. They cannot serve as unseen validation. The small segmentation holes in the hair and face stay in the overlap metric.

## Construction

The verified CC0 donor and shared measured solver operate in 1743 mm fitting space. The export scales coordinates to her 1774 mm design stature. The [surface](../scripts/play/lookout-skin.mjs) narrows the temples and jaw, tilts the ears and adjusts the lobes, back of the skull and neck. Two subdivision passes retain continuous attachment. A profile curve controls the bridge through the chin. The lids, cheek, lip corners, closed mouth lining and orbital depth receive local adjustments. The two globes move forward with the eyelids by 1.49 fitting mm. Their final front poles project within 1.06 px of both front observations, 0.56 and 4.94 px of the profile observations, and at most 4.47 px from the oblique marks.

[Skin and hair colour](../scripts/play/lookout-pigment.mjs) use masked regions for the skin, lips, each ear and cheek, throat, nape, brow, hair and six curl charts. Clean skin fills concealed patches when brows or hair are switched off. The dark brown iris, rim, pupil and glints shade the globe under the upper lid. A darker crease, lower waterline and a separate arc of lashes give the opening depth. The front cheek spot and profile lobe points remain on their anatomical sides as the model turns.

[Hair](../scripts/play/lookout-hair.mjs) starts with a close foundation over this measured skull. A high part on her left releases waves toward her right brow. Front guides follow the painted S curves and use the actual depth of the head and surrounding curls. Other fibres grow along surface rays into overlapping loops, finer temple wisps and a tapered nape. Each point uses its angle in the resting head to blend two adjacent hair charts. Only the directional highlights change with the camera. Hair volume, curls, loose ends and brows with lashes have separate controls. The Materials switch reveals the construction surfaces. Fine hair resolves four samples per pixel at rest on supported canvas sizes. Edge mode and dragging use one.

## Checks and limits

The [comparison audit](../scripts/play/lookout-portrait-audit.mjs) uses the same source cells, four samples per pixel and rows 0 through 359 for both studies. IoU is silhouette intersection over union. RGB is mean absolute channel difference on pixels covered in both painting and rendering. The shared area changes between studies. The collar enters the last rows of the paintings. Unmodelled clothing, lighting and mask errors affect the scores.

| Cell | 02 IoU | 03 IoU | 02 RGB | 03 RGB |
|---|---:|---:|---:|---:|
| 1 | .7991 | .9230 | 10.64 | 13.18 |
| 2 | .8463 | .9207 | 20.31 | 16.05 |
| 3 | .8648 | .9364 | 11.73 | 15.41 |
| 4 | .7318 | .9051 | 16.67 | 11.34 |
| 5 | .9075 | .9125 | 12.96 | 17.98 |
| 6 | .8074 | .9355 | 22.77 | 17.66 |

All six outlines improve over the gallery. Channel error increases in front and both profiles, and decreases in both obliques and the back. The side portraits disagree about head depth. The left profile still has more hair at the back and less exposed eye than the painting. The oblique far eye, lobe shape, density of the fringe, pointed tips at the nape and pigment near the temples warrant review. Areas under the hair are inferred from nearby skin. Fine strands can break into dots at small sizes.

- The rounded cut skin has 131,142 triangles and zero detected strict self-crossings. The test excludes shared vertices and coplanar contact. The entire portrait has 2,216,098 triangles. This is an offline review mesh.
- The 15,246 fibres include 650 brow hairs and 210 lashes. The first cross-section centres sit at least 0.668 fitting mm behind the sampled skin along their placement directions. This tests attachment depth. It does not prove closed volume, collision freedom or strand separation.
- Depth tests at the six painted cameras give 436 and 438.75 px² of eye exposure in front. Profiles expose only the near eye at 65.75 and 66.25 px². The back exposes neither eye.
- The 24 single-sample turns use the frontal scale, centre x 256, zero roll and 15° steps. No samples touch the top or lateral frame edges and no gaps appear in the central 104 by 205 px test rectangle. The bottom intentionally cuts through the neck. At 120° and 240° the near eye still shows a sliver at the outer corner. A sixfold linear close render of the lids, lashes and globes showed about 6 px² there on either side. The far eye stays hidden.
- The tests exercise the exported page in a JavaScript canvas harness, including a turned gaze pin with ten flags and identical pixels on replay. A separate check calls the append/read handler against a disposable private copy. Browser layout and interaction speed remain unverified.

The archived study starts with `af97043e46d12d29`. Two clean builds produced identical folders and audit files. All six tests passed with the donor and viewer available. The live files matched the archive after accounting for the viewer’s injected comparison link and study identifier. The live notes count remained zero across a repeat pin test on a temporary copy.

## Reproduce

Use the [fitting environment](CAST-FITTING-GUIDE.md) with Node 22, ffmpeg, the verified donor directory in `ROOK_DONOR` and the fitting interpreter in `ROOK_PYTHON`. Keep the original gallery 02 review available. Run from the checkout root.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
baseline="$reviews/neutral-cast-02/lookout"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/lookout-portrait.mjs "$ROOK_DONOR" "$work/$name"
  node scripts/play/lookout-portrait-audit.mjs "$work/$name" "$baseline" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/lookout-portrait-03.json
LOOKOUT_PORTRAIT="$work/first" node --test tests/lookout-portrait.test.mjs
```

For an existing archive use `LOOKOUT_PORTRAIT="$reviews/lookout-portrait-03" node --test tests/lookout-portrait.test.mjs`. If port 9154 is free, start the archived viewer with `node scripts/play/serve-layers.mjs "$reviews/lookout-portrait-03" 9154`. Keep the pin log beside its matching review. Each changed build needs a fresh folder and its own pin namespace.

## Standing 04

The [local comparison](http://127.0.0.1:9157/) puts an opaque flat blue engineering silhouette over each of her eight standing paintings. Move the overlay slider to compare the two. Initial body and Prior cameras vary independently. Landmarks adds the observed and projected points. Select any cell to enlarge it. This is a read-only fit review. The archive contains only one HTML file with the two reference sheets, 32 blue masks, projected marks and labels. It has no 3D download, skin material or pin endpoint. Clothing geometry and posing remain future work.

### Fixed portrait and measured cameras

The [stance solve](../scripts/play/lookout-stance.mjs) keeps the [03 portrait](art-reference/hearth/lookout-portrait-03.json) in the same fitting frame. Both 04 shapes share the exact archived cut at 1470 mm. The whole surface joins there with one ring. The audit checks the cut vertices and triangles, eye centres and archived model digest, including the inserts and every hair. The highest curl reaches 1736.278 fitting mm. For a later full standing export at 1774 mm scale everything together by 1774 / 1736.278. A portrait-only OBJ uses 1774 / 1743, so assembling separately scaled OBJ files would introduce a discrepancy.

Each 362 × 724 standing cell and 543 × 1448 rear cell gets a separate registered view. Both profiles omit the far side. Confidence must exceed 0.65 for a pose mark. The rear-1 detector supplies an apparent far hand behind the pocket. I excluded its entire chain from scoring. Rear-2 has no far hand marks. The originals remain intact. The small disconnected strip in body-6 stays outside the silhouette check. I read the top of the curls and lowest visible boot soles against the paintings, especially where the rear-1 segmentation omits the face and most of the hair.

The front, back and profile centres start from the painted axes. Alternating a six-view landmark solve with a search at quarter-degree intervals estimates the front obliques. This limits the influence of outliers and keeps 21 hand points from dominating the torso. The rear views receive their own camera fits against the fixed solution. I adjusted the obliques against the cuffs, shoulders and boot axes. The rear joint and fingertip rows were consistently high in the paintings, so I raised those two projections by eight native pixels while keeping their scale. Their projected crowns are now eight pixels above the painted crowns. Rear views inform review and camera choice. They supply no points to the six-view triangulation.

| Cell | Prior yaw ° | Fitted yaw ° | Axis x | px/mm | Pose mean before → after | Finger mean before → after |
|---|---:|---:|---:|---:|---:|---:|
| Body 1 | 0 | 0 | 239.60 | .39971 | 3.88 → 3.55 | 7.61 → 1.74 |
| Body 2 | 40 | 31 | 226.78 | .39971 | 5.26 → 4.34 | 7.08 → 3.84 |
| Body 3 | 90 | 90 | 184.10 | .39971 | 3.65 → 4.60 | 1.93 → 2.31 |
| Body 4 | 180 | 180 | 165.60 | .39913 | 6.87 → 5.54 | 7.53 → 2.73 |
| Body 5 | −90 | −90 | 146.60 | .39971 | 4.26 → 4.61 | 9.12 → 3.45 |
| Body 6 | −40 | −25.5 | 121.33 | .39971 | 6.88 → 3.84 | 8.54 → 2.10 |
| Rear 1 | 140 | 143 | 250.19 | .76889 | 18.97 → 11.59 | 23.53 → 10.38 |
| Rear 2 | −140 | −144 | 287.36 | .77004 | 17.75 → 12.50 | 22.57 → 8.17 |

The rear paintings show a near-profile face on a more-turned torso. With the portrait fixed, the projected near-eye poles differ from the visible pupils by −28.1 and +22.9 px horizontally and −10.6 and −11.4 px vertically. The front pupils project 8 px high. These cross-sheet differences remain separate from torso residuals.

### Shape, articulation and limits

The initial blue form is the unadjusted lower surface from the 03 solve. The current form uses the same verified source with remeasured arm, wrist and leg targets. It narrows and lowers the shoulder caps under the flight jacket, adjusts the axillae with the donor weights, and preserves the inward bend of the fingers. The palm frame uses the wrist, middle knuckle and index-to-little direction. Both hands keep their own three-segment chains. The thumb weights and their chain move together across the palm. Local smoothing at the thumb webs and toe roots clears contacts. Moving the end markers 1–3.25 mm inward along the distal segments puts the articulated tips inside the rounded pads.

- The [audit](art-reference/hearth/lookout-stance-04.json) records one connected, consistently wound surface with 91,253 vertices, 182,502 triangles and Euler characteristic 2. Strict crossings below the cut drop from 348 to zero. The hand-to-thigh vertex gaps are 22.96 mm on her right and 24.28 mm on her left. These sample distances cannot guarantee garment clearance.
- Both wrists and all 13 samples along each of ten fingers passed odd crossing counts in both depth directions. This includes the four chain points and quarter, half and three-quarter points on each segment. These checks concern the static stance.
- Mean pose and finger errors on the standing sheet change from 5.37 / 7.26 to 4.37 / 2.66 native px. The rear means change from 18.36 / 23.05 to 12.05 / 9.27 px. Near fingertips project 8.09 and 4.46 px below the rear paintings. The profile pose means and body-3 finger mean worsen. Applying the new body under the prior cameras alone raises the standing pose mean to 6.53 px.
- Both heel minima are 33.51 mm above zero, with 34.36 mm at the forefeet. All measurable projected sole gaps exceed 6 px. The far sole in either strict profile stays unscored. The far toes still extend beyond the painted boot outline in both rear views, and the body-5 foot band gains five spill pixels. Shoulder and wrist spill decreases across all eight cells. Clothing fit, browser layout and visual acceptance remain open.

### Rebuild the standing sheet

With the same offline environment as 03, run the [exporter](../scripts/play/lookout-stance-review.mjs) twice. The [geometry audit](../scripts/play/lookout-stance-audit.mjs) uses the archived head. The [tests](../tests/lookout-stance.test.mjs) check each covered pixel in all four modes, replay the controls and verify that the server only reads the page.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export LOOKOUT_PORTRAIT="$reviews/lookout-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/lookout-stance-review.mjs "$ROOK_DONOR" "$LOOKOUT_PORTRAIT" "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/lookout-stance-04.json
LOOKOUT_STANCE="$work/first" node --test tests/lookout-stance.test.mjs
```

Both builds matched. All six tests passed against the archived copy. The served root and index matched its digest, beginning `b5e2064bf5d751b1`. The server rejected writes and returned 404 for geometry and notes. If port 9157 is free, restart with `node scripts/play/lookout-stance-review.mjs serve "$reviews/lookout-stance-04"`.

## Flight jacket 05

[Open the comparison](http://127.0.0.1:9160/) or read the [measurement report](art-reference/hearth/lookout-shirt-05.json). The painting is on the left of each pair. The page shows eight registered views, adjustable overlays and a 24-frame turn. It only serves embedded raster comparisons. The fitted form is opaque blue. Trousers and skin work are separate stages.

### What the paintings show

Body 1 gives the ribbed standing neck, pale split stripe, central zipper, two pens in a left chest pocket, slanted hand pockets and patch beneath her right pocket. Body 2 and 6 show the turn of the sleeves into the chest, the taper at the knit cuffs and folds radiating from both pocket openings. The profiles show the front zip line, sloped collar and worn gray elbow guards. The pale snap tab appears on the near shoulder in both profiles and in both rear obliques, although body 1 shows a single pale tab on her left. I used the front view to settle the side. The back and rear views show the continuous reflective stripe, double centre seam, waist tabs with dark snaps, a small repair on the right and coarse elbow stitching. I inferred hidden seams, stitch counts and the exact shape of the slider. Reflective tape has a lighter pigment and edge finish. Its optical response is an approximation.

The [shell](../scripts/play/lookout-shirt.mjs) fits horizontal sections to the 04 shoulders, forearms, wrists and waist. In the front painting the zipper begins near (241,154), the shoulder snap lies near (297,142), the stripe crosses row 179 and the hem falls near row 340. The two profiles give the changing forearm depth and the space in front of the chest. I allowed extra ease across the back yoke and just above the chest pocket. A shared surface joins the jacket at both armholes. Separate cut panels form each cuff and the ribbed neck. Matching the seam vertices yields a connected shell with 44,102 vertices, 87,153 triangles and four boundary loops. I closed the ends of raised seams and bound the neckline, cuffs and waistband.

The [panels and hardware](../scripts/play/lookout-shirt-details.mjs) follow the fitted shell in rest space. The [finish](../scripts/play/lookout-shirt-pigment.mjs) samples 14 masked areas from the lookout's own 01 paintings, including the knit, reflectors, elbow suede, metal, pens, leather and repairs. The pose and eight cameras retain 04's values. The 03 head, standing surface and source digests are checked on export.

### Inspection and limits

Mean absolute displacement of the two outer edges from 1362 to 962 fitting mm, in each painting's own pixels, is shown below. A signed centre shift records lateral drift. A positive number means the projection is farther right. The standing cells are 362 × 724, the rear cells 543 × 1448.

| View | Mean edge error | 95th percentile | Centre shift | Mean absolute width error |
|---|---:|---:|---:|---:|
| Body 1 | 1.09 | 3.00 | +0.69 | 1.47 |
| Body 2 | 3.41 | 9.50 | +2.66 | 5.22 |
| Body 3 | 1.78 | 4.93 | +1.01 | 2.97 |
| Body 4 | 1.41 | 4.00 | +1.13 | 2.09 |
| Body 5 | 3.78 | 9.00 | −3.63 | 3.31 |
| Body 6 | 2.93 | 7.00 | +1.09 | 5.46 |
| Rear 1 | 14.54 | 24.00 | −2.20 | 29.08 |
| Rear 2 | 15.13 | 24.00 | +0.34 | 30.26 |

Reducing sleeve volume improved both rear means from 16.97 and 17.66 px in an earlier trial. With extra chest clearance, both profile means rose from 1.64 and 3.62 px. The rear projection remains wider than the paintings. The rear snaps project inward and lower there, with offsets of 25.87 and 21.68 px in the two larger cells. Both back snaps are within 1.27 px in body 4. The two pen marks are within 1.66 px in body 1, the slider within 2.54 and the shoulder snap within 6.14. The ribbed neck is broader at the base than in the front painting. Sleeve grain is directional and the back waist tabs have softer edges than the art.

The [audit](../scripts/play/lookout-shirt-audit.mjs) checks each piece for duplicate directed edges, vertex fans, connectivity and openings. Strict triangle crossings were zero against 04, within each separate piece and between joined cloth panels. Stitching, hardware and pocket surfaces meet their supports. Those crossings are counted separately. The smallest triangle gaps to the form in fitting millimetres were 3.065 at chest and sleeves, 7.019 at collar and yoke, 6.138 at waist and 6.258 / 6.831 at left / right cuff. Detail-to-shell distances are vertex samples capped at 14 mm. The hardware check also counts contact between each pen and its clip, each snap and its tab, and the slider and teeth. These are neutral checks only.

All 24 turns were inspected. None clipped the jacket, exposed blue between 952 and 1372 mm, or missed silhouette pixels against a two-sided pass. The tests replay overlay and enlargement controls and verify the read-only routes. A live browser layout check and visual acceptance remain open.

### Rebuild the jacket comparison

Use the same local donor, interpreter, Node 22 and ffmpeg setup as 04.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export LOOKOUT_PORTRAIT="$reviews/lookout-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/lookout-shirt-review.mjs "$ROOK_DONOR" "$LOOKOUT_PORTRAIT" "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/lookout-shirt-05.json
LOOKOUT_SHIRT="$work/first" node --test tests/lookout-shirt.test.mjs
```

Both builds and both reports matched byte for byte. All five tests passed. The comparison digest begins `67b96abc1f1febad`. If port 9160 is free, restart the archived page with `node scripts/play/lookout-shirt-review.mjs serve "$reviews/lookout-shirt-05"`.

## Cargo trousers and boots 06

[Open the comparison](http://127.0.0.1:9163/) or read the [measurement report](art-reference/hearth/lookout-lower-06.json). The page contains eight source pairs, a 24-frame turn and six shoe plates, including the tread. The lookout retains her 04 stance and 05 jacket. The blue hands mark the next fitting area. No body geometry is served.

### Fitting and finish

The [trousers](../scripts/play/lookout-lower.mjs) use a single fork with three openings. The waist rises into the jacket to 930 fitting mm, the leg join is at 735 and the hems rise over the tongues. The [raised seams and pockets](../scripts/play/lookout-lower-details.mjs) follow each leg. The front and back cells show the fly, asymmetric creasing, two back pockets and a reinforced knee on each side. The profiles give pocket thickness and side pleats. The rear obliques resolve the hardware and cuff folds. The first trial lined the cargo pockets up with the knees. Each flap and pocket now follows the slope of its own leg with rounded returns, and the knee seams turn with the folds.

The [boots](../scripts/play/lookout-lower-boots.mjs) follow the fixed toe and heel positions. Each has a distinct toe cap, quarter panels, tongue, heel counter, seven pairs of eyelets, crossed lacing, welt and 28 tread blocks. The [finish](../scripts/play/lookout-lower-pigment.mjs) samples only her own 01 sheets. Lighter scratches and edge wear break up the cap and heel. The lace routing, exact fasteners, hidden waist, arch and tread pattern are inferred. The toes remain squarer and higher than in the paintings.

### Inspection and limits

Mean outer edge discrepancies over the sampled lower span, in the native pixels of each cell, fell in all eight views. The last column gives the signed difference between the projected and painted bottom rows. Positive means lower on the page. A dash marks an occluded foot.

| Cell | First trial | Revised | 95th percentile | Sole offset, right / left |
|---|---:|---:|---:|---:|
| Body 1 | 3.00 | 2.59 | 7.00 | +4.52 / +4.52 |
| Body 2 | 5.08 | 4.79 | 12.00 | +8.40 / +7.28 |
| Body 3 | 2.77 | 2.61 | 6.00 | +8.85 / — |
| Body 4 | 3.83 | 3.33 | 7.00 | +5.01 / +5.01 |
| Body 5 | 2.75 | 2.49 | 5.77 | — / +8.85 |
| Body 6 | 3.48 | 3.12 | 7.50 | +7.90 / +7.86 |
| Rear 1 | 6.49 | 5.60 | 14.00 | +6.46 / −3.54 |
| Rear 2 | 5.90 | 5.23 | 13.80 | −1.34 / +6.41 |

The symmetric stance hides most of the second boot in profile. The paintings show both. The 04 cameras retain their floor registration, so the projected front edge of the sole can extend below the reference floor. The [audit](../scripts/play/lookout-lower-audit.mjs) checks actual heel and forefoot contact independently. No strict triangle crossings were found against 04 or 05, within each piece or between trousers and boots. Contact between sewn parts is separate. The 277 pieces form three contact groups. All 188 closed pieces have positive signed volume.

Minimum gaps in fitting mm were 2.21 at the waist, 2.09 to the jacket, 6.42 to the hands, 4.06 to the legs, 3.38 at the upper boot and 6.51 to the footbed. Right and left hem gaps were 3.71 and 3.04. Ankle and heel checks reached the 10 mm search cap. All 24 turns were inspected. Reverse panels contribute up to 227 additional pixels. No lower-body blue showed through. These are rest-pose checks. Live browser layout and visual acceptance remain open.

### Rebuild the lower comparison

Use the same prerequisites as 05.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export LOOKOUT_PORTRAIT="$reviews/lookout-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/lookout-lower-review.mjs "$ROOK_DONOR" "$LOOKOUT_PORTRAIT" "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/lookout-lower-06.json
LOOKOUT_LOWER="$work/first" node --test tests/lookout-lower.test.mjs
```

Both exports and reports matched byte for byte. All five tests passed. The comparison digest begins `443fd6e3e7cd5299`. Restart the archived comparison on free port 9163 with `node scripts/play/lookout-lower-review.mjs serve "$reviews/lookout-lower-06"`.

## Hands and neckline 07

[Open the comparison](http://127.0.0.1:9166/) or read the [measurement report](art-reference/hearth/lookout-hands-07.json). The painting is on the left. The hand labels follow her own right and left. Use **Overlay** and **Show tips** to inspect the native detections and the projected ends of the fitted fingers. The page serves only comparison images and local controls. It has no pin log.

### Fitting and finish

The [review build](../scripts/play/lookout-hand-review.mjs) checks the source sheets, 03 portrait boundary, 04 standing surface and cameras, 05 jacket and 06 trousers and boots. All remain fixed. The registered close-ups include the jacket lining and the raised pocket flaps. In 24 isolated turns both cuffs stay in place and the pockets are hidden so that each palm can be seen. The comparison also shows each hand from below with the [nail surfaces](../scripts/play/lookout-nails.mjs) off and on, and all eight neck and collar pairs.

Each nail follows four retained donor landmarks. A depth chart on five local rings keeps the contact area on that digit, even where a curled adjacent finger overlaps in projection. The rim sinks into the cuticle and the centre rises gently. Measured widths span 5.45–10.10 fitting mm and lengths 5.77–9.58. All ten pieces have one rim and meet their own beds. There are no strict triangle crossings with another nail, distant skin or the clothes. The search for a smaller clothing gap reached the 10 mm cap. This checks neutral contact only.

The [finish](../scripts/play/lookout-hand-pigment.mjs) uses 18 pigment islands. The front gives both wrists, thumbs and pale nails. The obliques place the four distinct knuckle highlights. The profiles provide the backs of the hands, finger colour and a patch below the ear. Both rear cells supply the palm edge and heel. Each thumb nail swatch contains only 14 native samples. The other nails, cuticle edges, creases, tendons and fine highlights are inferred. Contact shading follows the neighbouring finger axes, cuff edge and collar opening. A first nape pass produced a detached horizontal shadow. The final pass follows the lower edge of the enabled curls. The 03 portrait meets the lower skin at 1470 fitting mm.

### Inspection and limits

The [audit](../scripts/play/lookout-hand-audit.mjs) projects the most distal nearby vertex along each terminal finger axis. Surface means use each cell's own pixel grid. A dash means missing or deliberately omitted detections. A hollow mint mark denotes absent depth or a model surface more than 2.5 mm in front of that point. Gold marks are detector estimates, including likely hidden joints. The last column measures absolute RGB error averaged over channels on a 0–255 scale. It samples warm reference pixels whose four central model taps are hand skin. That mask can miss heavily shaded areas and rejects the nails. Both partially visible palms still contribute colour samples.

| Cell | Right tip mean | Left tip mean | Hollow marks | RGB error |
|---|---:|---:|---:|---:|
| Body 1 | 1.75 | 1.80 | 8/10 | 17.83 |
| Body 2 | 1.93 | 4.49 | 4/10 | 19.20 |
| Body 3 | 1.73 | — | 5/5 | 12.96 |
| Body 4 | 1.79 | 3.34 | 6/10 | 22.46 |
| Body 5 | — | 2.45 | 4/5 | 18.09 |
| Body 6 | 2.13 | 1.63 | 6/10 | 19.44 |
| Rear 1 | 11.11 | — | 4/5 | 26.33 |
| Rear 2 | — | 8.56 | 4/5 | 24.15 |

Across the 50 body tips the surface projection averages 2.30 px against 2.47 for the chain ends. In the larger rear cells the surface mean increases to 9.83 px from 8.70 across ten tips. The largest residual, 15.94 px, belongs to a right thumb hidden by about 70 fitting mm of foreground depth. The static rear cuffs and fingers fall lower than the art, and the pocket flaps hide more of the far palms. Her head also turns farther in those paintings. The nearer right hand in rear 1 averages 16.81 red levels darker than the overlapping art, while the partly hidden left hand averages 16.55 lighter. The front collar opening stays broader than the painted one. All 48 hand turns and the eight registered pairs of collars were inspected. No blue pixels or clipped hands appeared. Visual acceptance and browser layout verification remain open.

### Rebuild the hand comparison

Use the same prerequisites as 05.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export LOOKOUT_PORTRAIT="$reviews/lookout-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/lookout-hand-review.mjs "$ROOK_DONOR" "$LOOKOUT_PORTRAIT" "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/lookout-hands-07.json
LOOKOUT_HANDS="$work/first" node --test tests/lookout-hands.test.mjs
```

Both builds and reports matched byte for byte. All five tests passed, including the archived controls and read-only routes. The comparison digest begins `184b9ae6cbd640e9`. Restart the archived comparison on free port 9166 with `node scripts/play/lookout-hand-review.mjs serve "$reviews/lookout-hands-07"`.

## Dressed lookout 08

[Inspect the pin viewer](http://127.0.0.1:9169/) or [compare paintings and turns](http://127.0.0.1:9169/check.html). See the [standing audit](art-reference/hearth/lookout-standing-08.json) for native measurements. This is a neutral review candidate. Posing and game integration await visual review.

### Assembly

The [standing exporter](../scripts/play/lookout-standing.mjs) keeps one indexed 04 standing surface through both wrists and the neck. The [audit](../scripts/play/lookout-standing-audit.mjs) recovers the 03 portrait above its original neck cut and checks the hashes of the original portrait, full standing surface, 05 jacket, 06 lower outfit and 07 nails. Downloads use one scale from the sole plane to the 1736.278 fitting mm crest, giving the lookout's 1774 mm design height. The same scale applies to measured joints, rest joints and eye apices.

The upright [knit roll](../scripts/play/lookout-standing-collar.mjs) follows the 05 edge. Its turned crown sits higher at the back. The two facings behind the partly opened zipper block a view onto the far shoulder. The first assembly exposed 4.25 and 2.75 blue pixels at 45° and 315°. After the lining, 51 targeted neck crops from −75° through +75° in 3° steps showed no exposed blue. The 13 added pieces have no strict triangle crossings with the standing form or within a piece. Their sewn contacts are recorded separately. The lowest curl and rolled collar overlap in height. Triangle distance checks on 54 nearby strands found 10.40 fitting mm of clearance. These checks apply to the fixed neutral frame.

The [new arcs](../scripts/play/lookout-standing-curls.mjs) add 612 flyaways around the crown and behind the ears. The [material pass](../scripts/play/lookout-standing-material.mjs) keeps her existing pigments, softens the lid line, adds an upper-lid shadow and a smaller glint on the iris, and picks out raised seams and wear at the shoulders, elbows and knees. Switching off the jacket removes its pens, facings and cuff shadow. Switching off the nails removes the cuticle shading. Covered areas stay opaque blue in the viewer with materials on or off.

### Inspection

The comparison shows six portrait pairs, eight standing pairs, 24 detail pairs and 24 fixed-scale turns at 15° intervals. Click a caption to inspect the same subject in the viewer. **Previous cameras** changes the framing of the eight standing cells. The pose stays fixed. In the hand overlays the rejected rear 1 left chain is omitted. The 01 observations remain unchanged. The on-page colour and geometry controls, opacity at 0%, 50% and 100%, and pin restoration were exercised in the script harness. The pin server was also tested on a disposable copy. No synthetic notes were submitted to the live study. Browser layout and visual acceptance remain open.

The table compares silhouette intersection over union with the 01 segmentation, and mean absolute RGB error in the overlap on a 0–255 scale. The earlier cameras use the same dressed geometry. Portrait cameras are unchanged. The shoulder crop reaches the bottom border of the portrait cells by design.

| Cell | Earlier overlap | 08 overlap | Earlier RGB | 08 RGB |
|---|---:|---:|---:|---:|
| Face 1 | — | 0.9153 | — | 17.94 |
| Face 2 | — | 0.9262 | — | 19.25 |
| Face 3 | — | 0.9257 | — | 18.00 |
| Face 4 | — | 0.9130 | — | 12.97 |
| Face 5 | — | 0.9074 | — | 21.87 |
| Face 6 | — | 0.9372 | — | 23.26 |
| Body 1 | 0.8991 | 0.9264 | 15.12 | 14.96 |
| Body 2 | 0.8435 | 0.8973 | 18.81 | 16.51 |
| Body 3 | 0.8706 | 0.9151 | 17.37 | 16.96 |
| Body 4 | 0.8979 | 0.9205 | 13.36 | 12.95 |
| Body 5 | 0.9095 | 0.9108 | 17.26 | 17.47 |
| Body 6 | 0.8531 | 0.9147 | 19.60 | 16.27 |
| Rear 1 | 0.8001 | 0.8009 | 16.28 | 15.38 |
| Rear 2 | 0.8465 | 0.8635 | 17.29 | 16.46 |

Silhouette overlap rose with the revised cameras in all eight standing views. Body 5 gained just 0.0013 in overlap and RGB error rose from 17.26 to 17.47. Compared with an initial assembly without the raised rim or extra curls, portrait 5 and both obliques gave up some silhouette overlap. Rear 1 remains the hardest angle. The paintings turn the head independently and show more of the far palm. The jacket remains wider in the rear views. The collar flares more and the curl silhouette is less irregular than in the paintings. The far boot is largely hidden in profile. Coverage was clear across all cameras, crops and turns, and all ten nails were visible somewhere in the turn.

### Rebuild the assembled study

Use the same prerequisites as 05 with the archived 03 portrait. Each destination and report must be new.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export LOOKOUT_PORTRAIT="$reviews/lookout-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/lookout-standing.mjs "$ROOK_DONOR" "$LOOKOUT_PORTRAIT" "$work/$name"
  node scripts/play/lookout-standing-audit.mjs "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/lookout-standing-08.json
LOOKOUT_STANDING="$work/first" node --test tests/lookout-standing.test.mjs
```

Both builds and reports matched byte for byte. All ten tests passed. The study ID starts with `59d85bd4bf6f75f4`. On a free port, restart with `node scripts/play/serve-layers.mjs "$reviews/lookout-standing-08" 9169`. Keep the study's append-only pin log beside the folder.
