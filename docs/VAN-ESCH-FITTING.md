# Van Esch · portrait 03

[Compare the six paintings with 03 and gallery 02](http://127.0.0.1:9153/check.html) or open [the rotating head and pin viewer](http://127.0.0.1:9153/?view=face-1). This is a neutral portrait for review. It has no gameplay or animation changes.

The [original researcher design](../assets/art/beckford-researcher.webp) and [Van Esch 01](art-reference/hearth/van-esch-01/reference.json) establish the heavy brow, age lines, pigmentation across the cheekbones, waved silver hair parted on his left, short moustache and beard, exposed lobes and red paisley scarf. The tan coat, lower scarf, calipers and their attachments belong to later clothing work. The three upper scarf folds here give the throat a removable boundary. They are a portrait approximation, with an opaque blue shoulder support.

## Measurements

[The audit](art-reference/hearth/van-esch-portrait-03.json) includes 26 triangulated points in millimetres, the marks in their original 512 px cells, camera frames, the 02 and 03 comparison and hashes. The 01 files are unchanged. The nominal height is 1,743 mm. Body 1 places the crown, average pupil line and floor at rows 9, 60.6 and 706, giving 1,613.963 mm for eye height. The first rear mask started at the coat. The in-memory correction follows his painted head and rejoins the detected edge at row 260. The resulting span runs from 27 to 1,385. Full-body poses and camera offsets still need their own review.

Face 3 had no automated facial landmarks. Face 5 included an impossible far iris. The profile measurements use only the visible side. Front iris coordinates are (227, 211) and (323, 208). The corresponding near-eye points are (373, 195) and (149, 191) in profiles 3 and 5. The ocular inserts are centred behind the measured surfaces. Their final centres are stored separately as `rest` in the exported joint file. Ear conchae were observed near (233, 227) and (286, 221), with lobes near (246, 272) and (272, 267). The front lip break is at (278, 306). The skin of the chin is inferred around row 359 under a beard extending to about 370.

The front and true profiles drive the landmark solve. The two pupils and glabella register the oblique cameras. Their remaining observations check the projection, so these are partial holdouts. The rear has no face landmarks. Pixel residuals measure the triangulated marks projected back into the paintings. They do not measure the final rendered contour.

| Face | Yaw | Roll | Points | Mean error px | Largest px |
|---|---:|---:|---:|---:|---:|
| 1 | 0° | −1.52° | 26 | 2.62 | 7.47 |
| 2 | 30.25° | −2.10° | 21 | 4.47 | 14.09 |
| 3 | 90° | 0° | 20 | 2.38 | 6.70 |
| 4 | 180° | 0° | 0 | — | — |
| 5 | −90° | 0° | 20 | 2.19 | 6.05 |
| 6 | −27.5° | −2.55° | 21 | 6.84 | 11.80 |

The measured male CC0 donor is fitted afresh. Local edits address the ear rims and lobes, under-eye folds, sockets, malar volume, jaw and throat. The head is subdivided twice in the detailed region. The ocular inserts have separate sclera, limbus, iris and pupil zones. An interior closure darkens the lip join. His own profile and frontal skin masks omit brows, eyes and facial hair. Separate samples supply the lip line, under-lip colour, cheek, temple, ear, lower jaw and throat. No projected face reaches the back of the head.

The swept locks and occipital curls follow hand-placed curves. The root surface conforms to this head along rays cast from inside the skull. Temple wisps, brow hairs, lashes, moustache and beard attach to independent local depth measurements. Hair-only patches on all six paintings provide lowlights. Their weights follow each lock's angle on the head, so the colour stays fixed through a turn. Root shadows and the highlight along each filament are separate. The model has 10,279 tapered fibres and 1,245,208 triangles including the head, inserts and scarf.

## Comparison

Each measurement uses rows 0–359 at four samples per pixel. IoU is silhouette intersection divided by union. RGB is mean absolute channel error on shared pixels. The original image mask also includes some collar and scarf. Higher IoU and lower RGB are preferable.

| View | IoU 02 | IoU 03 | RGB 02 | RGB 03 |
|---|---:|---:|---:|---:|
| face-1 | 0.897 | 0.915 | 16.70 | 23.47 |
| face-2 | 0.891 | 0.903 | 29.67 | 24.71 |
| face-3 | 0.860 | 0.930 | 21.23 | 25.19 |
| face-4 | 0.805 | 0.909 | 31.95 | 21.91 |
| face-5 | 0.846 | 0.935 | 21.99 | 22.62 |
| face-6 | 0.798 | 0.916 | 30.70 | 26.36 |

The fitted silhouettes improve on all six gallery views. The revised lowlights improve colour in every view over the previous fitted candidate. The six-view mean error fell from 27.92 to 24.04. Two fresh exports and their reports matched byte for byte. All seven tests passed. A scratch server accepted a matching pin and rejected the wrong study, an incomplete flag sequence and a standing view. The front and profiles still differ from the paintings in colour. His cheek beard reads more evenly trimmed and denser toward the corners than in the design. The upper lip looks darker, the exposed forehead is slightly taller and some waves are more regular through the crown and in the rear view. Fine flyaways can form a thin bright fringe. The scarf pattern stretches on the return at the back, with a narrow edge of the underlying support visible below the fold in profile. Check these visually before adopting this head.

Twenty-four rendered views at 15° intervals show no exposed skin in the tested crown and posterior regions. The two profiles show only the near eye. Iris and sclera cover 9 and 45.25 native pixels in the right profile and 8.75 and 46.25 in the left. The back shows neither iris. The rounded head and mouth closure have zero strict triangle crossings across 134,044 triangles. These checks cover the head and lip insert. The hair roots intentionally enter their support, and the scarf is still awaiting its final garment fit.

A useful guide addition would be to compare hair shade at the root separately from its highlight and to inspect a full turn after moving the nape. A silhouette can match while the ear opening is obscured or skin peeks through near the crown.

## Reproduction

Use Node 22, ffmpeg, the verified CC0 donor folder in `ROOK_DONOR` and the fitting environment's Python in `ROOK_PYTHON`. Run from the repository root. The export and audit refuse to replace a previous study.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export VAN_ESCH_BASELINE="$reviews/neutral-cast-02/van-esch"
scratch=$(mktemp -d /private/tmp/van-esch-review.XXXXXXXX)
for pass in first second
do
  node scripts/play/van-esch-portrait.mjs "$ROOK_DONOR" "$scratch/$pass"
  node scripts/play/van-esch-audit.mjs "$scratch/$pass" "$VAN_ESCH_BASELINE" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/van-esch-portrait-03.json
export VAN_ESCH_03="$scratch/first"
node scripts/play/van-esch-turns.mjs "$VAN_ESCH_03" "$scratch/turns"
node --test tests/van-esch-portrait.test.mjs
```

The archived folder is `$reviews/van-esch-portrait-03`. Serve it with `node scripts/play/serve-layers.mjs "$reviews/van-esch-portrait-03" 9153`. The workbook loads only portrait views. Six toggles separate wave volumes, combed strands, flyaways, brows and lashes, beard and moustache, and scarf. Trace, observations, outline, materials and fine sampling complete the eleven pin flags. The comparison is read-only. Pins use a separate local log keyed to the exported study. Reproduction and pin smoke tests use scratch only.

## Standing fit 04

[Read-only comparison on port 9156](http://127.0.0.1:9156/) · [Measured report](art-reference/hearth/van-esch-stance-04.json)

Compare eight clothed paintings with an opaque blue underlayer. Toggle **Initial body** and **Prior cameras** independently to see how each change affects the alignment. The page contains the painted sheets and 32 raster overlays, with enlarged shoulder, hand and boot crops. The head and fingers have relief. A flat blue fill covers the rest. The server supplies only this page.

The 03 portrait remains archived. Above 1,475 mm, the original, initial and revised cuts match at all 65,018 vertices and 129,932 triangles. All 10,279 fibres, the eyes and lip insert retain their positions. The separate scarf is omitted for the shoulder check. A few flyaways reach 1,747.911 mm compared with the nominal 1,743 mm. Shared edges across the shoulder blend give a single closed body of 101,500 vertices and 202,996 triangles. The raw donor had 270 strict crossings. At the subdivided review resolution the initial body had 494, concentrated in both thumb webs and the armpits. Opposing the thumbs, setting the palm positions, changing shoulder slope and relaxing the folds under each arm brought that count to zero below the cut. All 30 phalanx lengths are unchanged. Sampled hand-to-thigh clearance is 23.51 mm left and 32.02 mm right. Check clothing clearance separately once the coat and trousers exist.

The six main frames use yaw angles of 0°, 37.5°, 90°, 180°, −90° and −34.5°. Rear yaw is 145° and −146°. I measured each crown and sole, then compared torso, wrist and boot positions to register the cameras. Van Esch turns his head farther than his coat in the rear paintings. These cameras follow the body. The rear views check the pose with adjusted cameras. Four missing right thumb marks on rear 1, the missing far hand on rear 2 and the hidden profile limbs contribute no observations.

| Sheet | Mean pose px | Mean finger px | Mean fingertip px | Mean wrist px |
|---|---:|---:|---:|---:|
| Standing, initial | 7.15 | 6.01 | 5.48 | 4.42 |
| Standing, fitted | 6.94 | 3.36 | 2.85 | 4.77 |
| Rear, initial | 19.54 | 23.74 | 23.13 | 11.49 |
| Rear, fitted | 16.43 | 15.75 | 15.30 | 6.84 |

The measurements use native pixels. The rear cells have approximately twice the resolution. The six main images give 200 finger observations, the rear images 56. Wrist error rose slightly on the main sheet. The near fingers end 10.76 and 6.64 pixels below the two rear paintings. Rear 1 also shows more wrist spill and a far hand that sits too close to the thigh in projection. The shoulder spill count improves in every view. Rear shoulder width and knee height remain uncertain under the clothing.

Both feet reserve 36.53 mm at their lowest point, 37.52 mm at the heels and 37.43 mm at the balls for boots. Narrowing the toe-out, moving the heels apart and bringing the calves forward moved the two near rear heel edges from x259 and x275 in the early trial to x278.08 and x260.17. The painted edges are approximately x277 and x261. Maximum horizontal calf overhang in the first rear view dropped to 3.45 pixels and is zero in the second. Both profiles fit inside the boots. The far toes still project up to 19.34 and 21.87 pixels outside the rear masks. The front obliques show the reverse bias. Keep the single stance fixed and check the heel and toe separately during boot fitting.

Two independent exports and reports matched byte for byte. All four tests passed with local inputs. Rebuild with the portrait prerequisites above.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export VAN_ESCH_03="$reviews/van-esch-portrait-03"
scratch=$(mktemp -d /private/tmp/van-esch-standing.XXXXXXXX)
for pass in first second
do
  node scripts/play/van-esch-stance-review.mjs "$ROOK_DONOR" "$VAN_ESCH_03" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/van-esch-stance-04.json
VAN_ESCH_04="$scratch/first" node --test tests/van-esch-stance.test.mjs
```

The archive is `$reviews/van-esch-stance-04`. Start the viewer with `node scripts/play/van-esch-stance-review.mjs serve "$reviews/van-esch-stance-04"`.

## Field coat and paisley scarf 05

[Read-only comparison](http://127.0.0.1:9159/) · [fit report](art-reference/hearth/van-esch-shirt-05.json)

The eight paintings use the 04 cameras and continuous body, the exact 03 portrait and a fresh survey coat. The blue hands and lower form are placeholders. The 24 separate turns show the garment every 15°. Select a turn to expand it. The first study showed the shirt stopping short of the neck behind the scarf, especially at 315°. The wider shirt now clears the throat and covers that gap.

The main and profile silhouettes place the skirt around 788 mm, cuffs around 850 mm and waist tape at 1060–1087 mm. The draft uses independent transverse and sagittal limits at successive heights and 48 tangent directions per station. Sleeves include the measured difference in forearm depth. The open shell has four traced boundaries. Applied pieces include the shirt, paisley folds, pointed lapels, raised collar, shoulder boards, curved back yoke, waist tape, turned cuffs, button stand and pocket gussets. The left tool welt carries two pens and a rigid caliper with a graduated beam, jaws, slide and screw. The 416 parts contain 595,424 triangles, including turned linings. Seven bounded pigment samples come from Van Esch’s own `assets/art/beckford-researcher.webp`. Cloth coordinates stay fixed on the garment. The small shadow pass uses neighbouring depths in each rendered view.

The strict sweep tested 436,422 triangles across the covered body and garment. It found no body-to-garment or main shell self crossings. It omits duplicate reversed linings. Sewn edges, buttons and layered facings intentionally meet. This test does not check every possible attachment against every other attachment. The nearest sampled cuff-to-skin vertices are 7.94 mm apart on the left and 7.92 mm on the right. The hand-to-hem samples give 21.24 mm and 28.47 mm. Vertex measurements can overestimate continuous clearance. No blue construction surface showed between 875 and 1475 mm in the eight comparisons or the 24 turns.

| Painting | Mean outside edge error, px | 95th percentile, px |
| --- | ---: | ---: |
| Front | 2.01 | 5.00 |
| Back | 3.33 | 6.00 |
| Profiles 3 and 5 | 2.26 / 2.81 | 7.45 / 11.00 |
| Obliques 2 and 6 | 2.11 / 1.92 | 5.00 / 4.00 |
| Rear 1 and 2 | 16.86 / 14.79 | 28.00 / 25.75 |

The comparison measures the two outside edges between 1380 and 898 mm in native pixels. The larger rear paintings still disagree with the fixed shoulder and arm span. Mean absolute width errors there are 33.72 and 28.51 pixels with centre shifts under 0.6 pixel. Moving the cameras sideways would leave most of that disagreement. The painted back has stronger stress folds, the shoulder boards sit flatter in the model and the pocket corners and inner arm seams look stiff at close range. The precise scarf crossing, hardware dimensions and hidden lining are interpretations. Preserve these differences for visual review.

Two independent exports matched byte for byte. All four local tests passed. To rebuild with the same donor and portrait prerequisites as above, run the following.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export VAN_ESCH_03="$reviews/van-esch-portrait-03"
export VAN_ESCH_04="$reviews/van-esch-stance-04"
scratch=$(mktemp -d /private/tmp/van-esch-coat.XXXXXXXX)
for pass in first second
do
  node scripts/play/van-esch-shirt-review.mjs "$ROOK_DONOR" "$VAN_ESCH_03" "$VAN_ESCH_04" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/van-esch-shirt-05.json
VAN_ESCH_05="$scratch/first" node --test tests/van-esch-shirt.test.mjs
```

The archive is `$reviews/van-esch-shirt-05`. Serve the verified page with `node scripts/play/van-esch-shirt-review.mjs serve "$reviews/van-esch-shirt-05"`.

## Work trousers and walking boots 06

[Read-only comparison](http://127.0.0.1:9162/) · [fit report](art-reference/hearth/van-esch-lower-06.json)

The same 04 stance and cameras carry the complete 05 field coat. The eight paired views use the measured cell positions. Blue hands remain visible. Open a turn to inspect it, or enlarge one of the four details for eyelets, turn-ups, heel counters and the underside. The sole view isolates the boots to avoid projecting the torso behind the tread.

The leg draft follows the front and both profile contours, with extra room over the knees, a narrower hidden waist and pressure folds above the sloping turn-ups. The 905 mm waist, covered fly and waistband dimensions are inferred. Spade pockets come from the large rear cells. The worn drill and leather use seven isolated colour samples from Van Esch’s first rear painting. The uppers carry separate toe caps, quarters, heel counters, tongue, facing, six pairs of rolled eyelets per boot and crossed laces. The layered sole rises under the arch and up at the toes. Its exact tread pattern is inferred from the side and rear edges.

A sweep of 440,222 triangles found no strict intersections with the body, hands or coat, between trousers and boots, or within the main shells. The two sole meshes are closed. Applied stitches, leather overlaps and the inset sole join are deliberate contacts within each assembly, outside the cross-layer test. The nearest sampled waist gaps are 2.91 mm from the body and 7.48 mm under the coat. The hands are 19.14 and 27.38 mm from the trouser vertices on the left and right. Sampled radial gaps are 6.86 mm at the heel, 6.37 mm at the ankle and 14.02 mm underneath the turn-up. The lowest sampled foot-to-sole gap is 5.28 mm. Each boot has 12 flat tread blocks at floor height, with additional tread rising towards the toe. Sampled distances do not bound clearance everywhere.

| Camera | Outside edges, 687–78 mm | Boots only, 93–35 mm |
| --- | ---: | ---: |
| body-1 | 2.07 | 5.77 |
| body-4 | 2.59 | 3.71 |
| body-3 | 2.38 | 0.97 |
| body-5 | 2.64 | 2.34 |
| body-2 | 4.49 | 4.12 |
| body-6 | 3.6 | 5.99 |
| rear-1 | 10.67 | 20.88 |
| rear-2 | 9.32 | 10.21 |

Errors are means in native pixels. The boots are checked separately so the legs cannot hide a toe discrepancy. Narrowing the toe boxes while leaving room over the balls of the feet reduced the front boot error from 12.35 to 5.77 pixels and the first rear error from 25.71 to 20.88. The second rear error rose slightly from 10.01 to 10.21. The far toe and heel positions in the rear paintings still disagree with the single fixed stance. The painted cuffs have more pronounced diagonal folds, and the lacing and tread are more regular in the model. Keep those visible uncertainties for review.

Two independent exports matched byte for byte. All four local tests passed. Rebuild with the 04 donor prerequisites and the frozen 05 page.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export VAN_ESCH_05="$reviews/van-esch-shirt-05"
scratch=$(mktemp -d /private/tmp/van-esch-lower.XXXXXXXX)
for pass in first second
do
  node scripts/play/van-esch-lower-review.mjs "$ROOK_DONOR" "$VAN_ESCH_05" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/van-esch-lower-06.json
VAN_ESCH_06="$scratch/first" node --test tests/van-esch-lower.test.mjs
```

The archive is `$reviews/van-esch-lower-06`. Run `node scripts/play/van-esch-lower-review.mjs serve "$reviews/van-esch-lower-06"` to serve its verified page.

## Hands and exposed neck 07

[Read-only comparison](http://127.0.0.1:9165/) · [fit report](art-reference/hearth/van-esch-hands-07.json)

The hand comparison uses all 14 visible hand crops in the eight standing paintings. Each pair places the original on the left. The registered images retain the 04 cameras and wrist and finger poses. The rear-2 far hand has no reliable finger landmarks, so use its painting for visual inspection only. The upper garment and lower assemblies retain their exact 05 and 06 geometry. The detail tiles cover seven rotations and two downward nail views on each side. Six paired views check the exposed neck and scarf against 03 and 05.

Local subdivision adds 39,266 vertices at the hands. The original finger chains and the head and neck cut at 1475 mm are identical to 04. All displacements of existing vertices are confined to the arms below 856 mm and are under 0.96 mm. The knuckles and tendons follow the fitted chains. Each nail has its own 48-point outline, local depth field and curved plate. The individual rises above the measured nail bed are approximately 0.12–0.46 mm. Fine detail is inferred because the painted thumbnail patches contain only 16 and 19 accepted pixels. Ten isolated samples from Van Esch’s body and rear paintings inform the separate back, finger, palm and nail colours. The neck uses the original 03 pigment with contact shadow below the beard and above the scarf.

The sweep covers 252,246 triangles near the hands, including the actual cuffs, skirt and trouser sides. No strict hand, nail, coat, trouser or arm-to-body crossings were found. Sampled wrist-to-cuff vertex gaps are 7.92 mm right and 7.85 mm left. The nearest sampled hand distances from the skirt are 28.63 mm and 21.24 mm respectively. The distances to trousers are 27.46 mm and 19.23 mm. These samples are estimates of spacing. The downward views expose every nail, though some are barely visible in the paintings. The rendered fingers remain straighter than in the rear obliques and the thumbnail exposure differs between the two front obliques. The scarf sits lower on the back of his neck. Keep those residuals for visual review.

Two independent builds matched byte for byte. All five tests passed. Rebuild with the donor and archives described above.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export VAN_ESCH_03="$reviews/van-esch-portrait-03"
export VAN_ESCH_05="$reviews/van-esch-shirt-05"
export VAN_ESCH_06="$reviews/van-esch-lower-06"
scratch=$(mktemp -d /private/tmp/van-esch-hands.XXXXXXXX)
for pass in first second
do
  node scripts/play/van-esch-hands-review.mjs "$ROOK_DONOR" "$VAN_ESCH_03" "$VAN_ESCH_05" "$VAN_ESCH_06" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/van-esch-hands-07.json
VAN_ESCH_07="$scratch/first" node --test tests/van-esch-hands.test.mjs
```

The archive is `$reviews/van-esch-hands-07`. Serve the verified page with `node scripts/play/van-esch-hands-review.mjs serve "$reviews/van-esch-hands-07"`.

## Dressed standing comparison 08

[Pin viewer](http://127.0.0.1:9168/) · [comparison and full turn](http://127.0.0.1:9168/check.html) · [coverage and geometry](art-reference/hearth/van-esch-standing-08.json)

Select a painting, focus on the face, collar, hands or boots, and turn the same neutral model. **Previous cameras** restores the initial registration for all eight standing paintings. **Fine hair** resolves individual strands after a drag. Pins record the painting, region, angle, zoom, position, surface, materials, sampling and layer controls. Comparison links open the selected camera. The 16 flags and the review log belong to this version. The comparison has no editor. The blue surface under the clothes stays opaque even with materials enabled.

The viewer assembles the 03 portrait, 04 posture, 416 upper pieces, 416 lower pieces, 07 continuous hand surface and all ten nail plates. It checks the original head cut, complete surface, nails and both garment sets by digest. The only geometry added for 08 is a rolled silk return over the 05 scarf, a raised collar binding, two shirt points with their linings and 368 loose silver fibres behind the ears. The worn silk follows the painted paisley in the close profile. Extra stitch contrast and soft folds in the canvas are lighting details. The 118,700-triangle neck sweep covers the 08 trim, the original upper layers and the body between 1396 and 1545 mm. It excludes duplicate reversed lining triangles and hair. No strict triangle crossings were detected among the new pieces or against the old fabric and skin.

Across the eight standing paintings, mean silhouette intersection over union rises from 0.8663 with the prior cameras to 0.9027 with the fitted cameras. Mean absolute colour error on overlapping pixels goes from 22.44 to 22.41 per channel. The six portrait views average 0.8939 and 26.56 respectively. The rolled scarf and added highlights improve the visible nape and seams, with a slight tradeoff in the measurements. The earlier draft without those details averaged 0.9035 and 22.16 standing, and 0.8951 and 26.69 on portraits. The rear poses still show the largest silhouette offsets. All 14 fitted views, eight previous cameras and 24 turns at 15° intervals show no exposed blue samples with the full outfit enabled. No turn touches the frame edge. The two exports match byte for byte. All five checks passed, including replay of hand focus, previous camera, turn, zoom, layers and fine sampling. The local server returned the archived comparison and paintings. The log was empty at launch.

The first assembled review exposed a sharp upper scarf edge, a profile gap at the outer collar, excess bare nape, a shallow shirt V and indistinct curls behind the ears. The second visual review selected the revised binding and rolled silk for the archive after checking all six head pairs and the standing set. The scarf now rises into the curls behind the ears. Its roll is bulkier at the sides than in the paintings, the shirt closes higher and the front crossover is more even. The sleeve and back creases remain softer and the rear legs less staggered. The beard, nape curls, finger and nail details are interpretations of the individual paintings. This is a neutral visual review with no posing or gameplay changes.

Rebuild with the same donor and frozen archives. Run the test with the exported site to include mesh identity, the actual viewer scripts, the 24 comparison frames and pin replay. The live round trip writes only to an isolated temporary log.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export VAN_ESCH_03="$reviews/van-esch-portrait-03"
export VAN_ESCH_04="$reviews/van-esch-stance-04"
export VAN_ESCH_05="$reviews/van-esch-shirt-05"
export VAN_ESCH_06="$reviews/van-esch-lower-06"
export VAN_ESCH_07="$reviews/van-esch-hands-07"
scratch=$(mktemp -d /private/tmp/van-esch-standing.XXXXXXXX)
for pass in first second
do
  node --max-old-space-size=5900 scripts/play/van-esch-standing.mjs "$ROOK_DONOR" "$VAN_ESCH_03" "$VAN_ESCH_04" "$VAN_ESCH_05" "$VAN_ESCH_06" "$VAN_ESCH_07" "$scratch/$pass"
  node --max-old-space-size=4700 scripts/play/van-esch-standing-audit.mjs "$scratch/$pass"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first/audit.json" docs/art-reference/hearth/van-esch-standing-08.json
VAN_ESCH_08="$scratch/first" node --test tests/van-esch-standing.test.mjs
```

The verified archive is `$reviews/van-esch-standing-08`. Restart it with `node scripts/play/serve-layers.mjs "$reviews/van-esch-standing-08" 9168`. Keep the local pin log alongside the archive.
