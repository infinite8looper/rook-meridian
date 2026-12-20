# Motor pool clerk

The ID `clerk` links the gallery to the [01 manifest](art-reference/hearth/clerk-01/reference.json). The [head](art-reference/hearth/clerk-01/face.png), [standing](art-reference/hearth/clerk-01/body.png) and [rear](art-reference/hearth/clerk-01/rear.png) paintings show a tall, lean man with a close crop, a long bridge to the nose, a level gaze, short moustache and stubble. The high navy jacket has a narrow cream stripe and two distinct breast pockets. The trousers are straight charcoal, with low, dark lace boots. The rear views turn the head further than the torso. The profiles each obscure one hand. There is no clear jewellery or eyewear.

## Portrait 03

[Compare with the paintings and gallery 02](http://127.0.0.1:9188/check.html) · [Turn and pin](http://127.0.0.1:9188/) · [Measured audit](art-reference/hearth/clerk-portrait-03.json)

The fit starts with the verified male MPFB donor in 1743 mm working space. Export scale is 1820/1743. The front standing crown, pupil and tread rows 8, 47 and 708 establish the vertical scale. I registered 28 landmarks in his 512 px portrait cells, including helix, ear bowl and lobe anchors. The pupils in face 1 are (206,175) and (313,175). Faces 3 and 5 show only the nearer eye at (378,176) and (129,176). I discarded the detector's hidden side marks in memory and replaced the high chin estimates with rows 366 and 365. The original detection files stay intact. The two oblique views inform yaw through the pupils and nose. They also guided visual adjustments and were excluded from triangulation. The rear camera uses the contour alone. Standing head crops use independent local framing.

| Face | Yaw ° | Mean / max landmark px | 02 → 03 silhouette IoU | 02 → 03 shared RGB error |
|---|---:|---:|---:|---:|
| 1 | 0 | 1.09 / 3.97 | .718 → .963 | 6.87 → 11.04 |
| 2 | 31.875 | 5.85 / 19.62 | .700 → .948 | 19.59 → 14.83 |
| 3 | 90 | .85 / 2.04 | .821 → .981 | 13.23 → 15.79 |
| 4 | 180 | — | .693 → .945 | 16.29 → 11.94 |
| 5 | −90 | .91 / 2.59 | .824 → .978 | 12.04 → 14.07 |
| 6 | −33 | 6.40 / 20.41 | .700 → .965 | 17.88 → 16.89 |

The landmark columns compare projected observations. The silhouette and colour columns compare rendered pixels above row 360. Colour error rose in the frontal and both side views. The temples have a stronger edge than the painted fade, the rear of the ear is simpler, and the upper lip still reads thinner in profile. The standing paintings show a tighter haircut. The coat and its high cream stripe belong to the next garment study.

Two refinements preserve the fitted lids, nose, cheeks, lip contact, ears and neck. The outer eyelid gap narrows to about 1.4 working mm. The skin and internal mouth seal give 141,206 triangles and zero strict crossings. All 24 turns show coverage over the crown and no exposed blue below the neck in the portrait crop. Each profile shows 23 px² of near iris and zero area from the far eye. The measured visible eye surface and fitted globe centre remain distinct.

The clipper fade follows the temples and nape. Individual tight curls, stubble, brows and lashes contribute 31,175 fibres. Twenty-four pigment regions separate facial skin, cheeks, ears, throat, lips, eyes, brows, short beard and scalp. Each region claims only source pixels inside its mask. Turn off individual layers to check the base or switch off Materials for an opaque blue inspection.

### Repeat 03

Use Node 22 and the local `ROOK_DONOR` and `ROOK_PYTHON` paths from the [fitting guide](CAST-FITTING-GUIDE.md). Run each build into a new directory. Use a disposable pin log for testing.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export CLERK_BASELINE="$reviews/neutral-cast-02/clerk"
scratch=$(mktemp -d /private/tmp/clerk-portrait.XXXXXXXX)
for pass in first second
do
  node scripts/play/clerk-portrait.mjs "$ROOK_DONOR" "$scratch/$pass"
  node --max-old-space-size=4900 scripts/play/clerk-audit.mjs "$scratch/$pass" "$CLERK_BASELINE" "$scratch/$pass.json" "$scratch/$pass-render"
done
diff -qr "$scratch/first" "$scratch/second"
diff -qr "$scratch/first-render" "$scratch/second-render"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/clerk-portrait-03.json
CLERK_03="$scratch/first" node --test tests/clerk-portrait.test.mjs
```

Serve a fresh copy with `node scripts/play/serve-layers.mjs "$scratch/first" 9188` when that loopback port is available.

## Standing 04

[Eight-view comparison](http://127.0.0.1:9191/) · [Measurements](art-reference/hearth/clerk-stance-04.json)

The four combinations of body and camera settings use the same 03 head. The central neck stays fixed from y1475 within 59 working mm of centre. Above y1523 the entire head cut is identical, including 66,233 skin vertices and 132,292 triangles. All 31,175 fibres remain. Crown height is 1743.309 in a 1743 mm working frame, within 0.33 mm of the target after scaling to 1820.

Front and back use x257 and x155. The profiles use x194.8 and x137.6. Body 2 and 6 turn +40° and −33°. The rear camera yaws are +135° and −144°. Body profile marks count only the visible side. Rear 1 lacks the left hand detection. Both rear heads turn farther than the shoulders. Their painted boots splay at different angles. The viewer lets you inspect all source cells against opaque blue static renders and switch body and cameras independently.

I lowered the outer shoulders and followed the painted wrist extension with the forearms. The thumb rays open away from the index fingers with all thirty phalanx lengths preserved. The single closed surface has 673 initial strict intersection pairs and zero after fitting across 75,618 tested triangles. Sampled hand to thigh gaps are 37.07 and 45.51 working mm before clothing. Both feet reach y29.694, the heels y30.685 and the balls y30.599. This leaves room for outsoles. Foot length is about 229 working mm.

| Native pixel mean | Initial | Cameras only | Stance only | Both |
|---|---:|---:|---:|---:|
| Body pose | 5.95 | 5.80 | 6.05 | 5.71 |
| Body fingers | 6.35 | 5.00 | 6.81 | 4.42 |
| Body tips | 5.37 | 4.16 | 5.95 | 3.56 |
| Body wrists | 5.09 | 4.28 | 5.56 | 3.78 |
| Rear pose | 17.26 | 15.36 | 16.60 | 14.77 |
| Rear fingers | 21.83 | 20.21 | 20.58 | 19.01 |
| Rear tips | 22.43 | 21.33 | 20.58 | 19.54 |
| Rear wrists | 11.06 | 10.53 | 14.03 | 13.61 |

The near rear fingertips sit 11.63 and 16.50 px low relative to the painted rows 801 and 800. Rear wrist error increased. The near heels and far toes stay within the frontal and direct back boots. Both profiles fit the nearer boot, with the far toe extending up to 5.96 px. In the larger rear obliques the nearer heels reach 23.14 and 8.97 px outside, the far toes 43.98 and 27.70 px outside. I retained the single neutral stance and foot length. The boot fit should preserve clearance in 3D even where the drawings disagree.

### Repeat 04

Run with the same donor and the 03 archive. The two study folders and JSON reports matched byte for byte. All five tests passed.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export CLERK_03="$reviews/clerk-portrait-03"
scratch=$(mktemp -d /private/tmp/clerk-stance.XXXXXXXX)
for pass in first second
do
  node --max-old-space-size=4800 scripts/play/clerk-stance-review.mjs "$ROOK_DONOR" "$CLERK_03" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/clerk-stance-04.json
CLERK_04="$scratch/first" node --test tests/clerk-stance.test.mjs
# When port 9191 is free
node scripts/play/clerk-stance-review.mjs serve "$scratch/first"
```

## Deck jacket 05

[Eight cameras and 24 turns](http://127.0.0.1:9194/) · [Construction audit](art-reference/hearth/clerk-shirt-05.json)

The frozen 04 anatomy and 03 head are the fit references. The jacket follows independently measured front and back widths and both profile depths. The standing collar has a dark raised rim and cream stripe. Its cut descends from y1556 at the nape to y1460 at the front. The inset zipper has 190 interleaved teeth, a slider, a pull wire and a lower stop. Both chest pockets have returned pointed flaps, metal rivets and snaps. The lower fronts have slanted openings. The yoke, quilting, elbow shields, waist tabs, separate cuff facings, button hardware, perimeter returns and linings use 645 meshes including reversed linings. Counts for concealed teeth and exact hardware construction are interpretations. Nineteen sampled swatches and seven source masks supply the painted colours, grain and local compression.

The shell is connected, with four openings, Euler characteristic −2 and no pinched fans. No strict crossings were found against the body, within the shell or inside an individual applied piece. There are 10,730 shell/detail contacts and 26,735 contacts among attached pieces including folded returns. Opening-to-skin vertex gaps are 17.85 working mm at the hem, 7.32 at the neck, 6.57 at the left cuff and 7.46 at the right. Both hand-to-hem vertex gaps exceed 102 mm. The turns showed no exposed construction blue in the protected area, missing reverse surfaces or centre holes.

Mean outline errors in native pixels were 1.54, 3.53, 2.87, 1.94, 2.61 and 1.69 across body 1–6. The larger rear obliques measured 7.90 and 17.54. The rear sleeves follow the shared standing wrists. The collar reads broader at the throat, and the quilt and zipper are more regular than the original. The wrist placement and rear forearm sweep remain the most visible differences. The lower garment and hands use blue inspection material.

### Repeat 05

The two exports and reports matched byte for byte. All four tests passed, including complete geometry regeneration and the read-only server checks.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export CLERK_03="$reviews/clerk-portrait-03" CLERK_04="$reviews/clerk-stance-04"
scratch=$(mktemp -d /private/tmp/clerk-shirt.XXXXXXXX)
for pass in first second
do
 node --max-old-space-size=5000 scripts/play/clerk-shirt-review.mjs "$ROOK_DONOR" "$CLERK_03" "$CLERK_04" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/clerk-shirt-05.json
CLERK_05="$scratch/first" node --max-old-space-size=5000 --test tests/clerk-shirt.test.mjs
# When port 9194 is free
node scripts/play/clerk-shirt-review.mjs serve "$scratch/first"
```

## Pressed trousers and ankle boots 06

[Eight comparisons, 24 turns and six detail angles](http://127.0.0.1:9197/) · [Fit audit](art-reference/hearth/clerk-lower-06.json)

The front and rear views set the straight charcoal trouser widths, waist and crease spacing. Both profiles supply thigh and calf depth, the hem break and the boot section. The 05 jacket and 04 stance remain fixed. A continuous trouser shell carries separate fly facing, slashed pockets, back welts, turned hems, side seams and stitches. The ankle boots have shaped toes, tongues, six pairs of eyelets each, crossed cords, double seams, heel stays, raised bindings and segmented treads. The hidden fastenings, boot throat and sole tread pattern are interpretations. Twelve swatches plus four masked clothing projections come from the clerk’s own 01 body sheet.

The audit checked 476,933 triangles. There were no strict intersections with the body, hands, jacket or feet, between boots and cuffs, within the main shells or within a single trim piece. It distinguishes 31,580 shell-to-trim and 48,466 trim-to-trim attachment contacts. Sampled gaps in working mm measured 3.71 at the waist, 6.19 beneath the jacket, 4.99 at the knees and thighs, 7.39 at the calves, 5.67 between cuffs and boots, 6.44 at the ankles and 8.73 at the heels. Each hand cleared the trousers by at least 28.29. Each sole touches y0 at 14 sampled vertices. The feet clear the sole by 8.11.

Mean leg outline errors in native pixels are 1.12, 5.78, 2.56, 1.45, 2.10 and 2.75 for body 1–6 and 13.27 and 12.90 on the larger rear cells. Boot errors are 3.42–10.20 and 14.66–17.06 respectively. The fixed cameras project the tread 4–10 px below the painted soles in the body cells and 17–18 px lower in the rear cells. The trouser folds look more regular at the ankle and the toe reads squarer from the front. The reviewed revision carries the lowest binding up over the sole arch and narrows the counter towards the welt. It retains the physical ground plane.

### Repeat 06

The independent exports and reports matched byte for byte. Four tests passed with the regeneration, geometry, embedded camera and read-only serving checks enabled.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export CLERK_05="$reviews/clerk-shirt-05"
scratch=$(mktemp -d /private/tmp/clerk-lower.XXXXXXXX)
for pass in first second
do
 node --max-old-space-size=5100 scripts/play/clerk-lower-review.mjs "$ROOK_DONOR" "$CLERK_05" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/clerk-lower-06.json
CLERK_06="$scratch/first" node --max-old-space-size=5100 --test tests/clerk-lower.test.mjs
# When port 9197 is free
node scripts/play/clerk-lower-review.mjs serve "$scratch/first"
```

## Hands and collar 07

[Fourteen painted crops, twenty close views and six collar checks](http://127.0.0.1:9200/) · [Hand audit](art-reference/hearth/clerk-hands-07.json)

The 04 joints, head cut and 05–06 uniform remain fixed. The fitted skin has 39,768 additional vertices, confined to the distal arms. The largest displacement of an existing vertex is 0.663 working mm. The dorsal tendons follow the fanned knuckles in both profiles. Each nail uses its own distal landmarks, a depth sample of the curved bed, a 60-point rim, a cuticle and a pale free edge. The nails span 6.10–10.18 working mm. Exact outlines, surface striations and the fine creases on the palms are interpretations at this resolution.

Ten separate masks capture the two sides independently. Profiles supply the backs of the hands, the larger rear cells supply wrist and palm colour, and the obliques supply the digits and thumbnails. The two nail patches contain only 29 and 28 native pixels. Finger-joint shading follows the three segments of each digit. The second-nearest finger controls the shadow between fingers. Each cuff casts shade at its own height and slope. The portrait uses its original skin and stubble with contact shade over the raised collar.

The check covered 318,831 triangles and found no strict crossings of the hands or nails with each other or with the body or clothing. Sampled right and left gaps are 7.09 and 6.58 working mm at the cuffs, 34.21 and 25.85 at the jacket hem, and 36.65 and 28.41 at the trousers. The thumbnails, fingertips and shadows read best in the low angles. His fingers are spread more evenly and the wrist grain is quieter than painted. In rear 1 the hip obscures almost the full left palm. In rear 2 it obscures part of the right. The extra palm angles preserve this shared pose. The front collar opens wider than painted and the cream braid looks brighter.

### Repeat 07

The two builds and reports matched byte for byte. Five tests passed including the donor rebuild, rendered crops and read-only server.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export CLERK_03="$reviews/clerk-portrait-03" CLERK_05="$reviews/clerk-shirt-05" CLERK_06="$reviews/clerk-lower-06"
scratch=$(mktemp -d /private/tmp/clerk-hands.XXXXXXXX)
for pass in first second
do
 node --max-old-space-size=4800 scripts/play/clerk-hands-review.mjs "$ROOK_DONOR" "$CLERK_03" "$CLERK_05" "$CLERK_06" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/clerk-hands-07.json
CLERK_07="$scratch/first" node --max-old-space-size=5000 --test tests/clerk-hands.test.mjs
# When port 9200 is free
node scripts/play/clerk-hands-review.mjs serve "$scratch/first"
```

## Dressed neutral 08

[All fourteen comparisons and 24 turns](http://127.0.0.1:9203/check.html) · [Rotate or pin](http://127.0.0.1:9203/) · [Assembly audit](art-reference/hearth/clerk-standing-08.json)

Use **Previous cameras** to restore the initial standing frames. The fitted pose remains fixed. A comparison caption opens its camera in the pin viewer. Saved pins include the study ID, side, focus, angle, zoom and sixteen switches. Hiding garments exposes opaque engineering blue under the jacket, trousers and boots.

The 03 portrait, 04 hand chains, 06 lower garments, 07 surface and nail plates are preserved. Close views resolve details missing or indistinct on the 724 px jacket paintings. The first assembly’s wide stripe and loose collar were especially visible below the ears. The 08 assembly raises and narrows the collar, recuts the braid to about 4.2 working mm, adds ribbed inner returns at the zipper and fits two buttoned shoulder tabs against the actual jacket surface. The tab edges wrap down into the jacket. The changes include additional thread contrast and shading on the ears, brows and temple. There are 52 new shoulder and inner facing parts including reverse surfaces. The tests reconstruct the exact 05 jacket from the 75 lifted pieces and the four recut stripe surfaces.

Checks around the upper jacket cover 75,767 triangles. There are no strict intersections with the body, within this skin section or within individual cloth pieces. Sewn contacts between pieces and embedded hair roots are excluded. Comparison images use four samples per pixel. No covered form appears through the clothes on the fitted or original cameras or in the 24 turns. No turn touches a frame border.

| Cell | Earlier overlap | Fitted overlap | Earlier RGB error | Fitted RGB error |
|---|---:|---:|---:|---:|
| body-1 | 0.88896 | 0.94885 | 10.256 | 9.916 |
| body-2 | 0.81655 | 0.86454 | 12.124 | 12.207 |
| body-3 | 0.92071 | 0.91314 | 11.979 | 11.883 |
| body-4 | 0.94499 | 0.95054 | 9.948 | 10.021 |
| body-5 | 0.91787 | 0.92707 | 11.361 | 11.403 |
| body-6 | 0.88552 | 0.93042 | 11.858 | 10.794 |
| rear-1 | 0.82469 | 0.82369 | 11.492 | 11.537 |
| rear-2 | 0.82275 | 0.82533 | 11.551 | 11.671 |
| face-1 | — | 0.83299 | — | 15.896 |
| face-2 | — | 0.93438 | — | 17.393 |
| face-3 | — | 0.95843 | — | 15.869 |
| face-4 | — | 0.90556 | — | 10.826 |
| face-5 | — | 0.96263 | — | 15.238 |
| face-6 | — | 0.94641 | — | 18.712 |

The overlap measures silhouette intersection divided by union. The RGB error is mean absolute error per channel in overlapping pixels. The standing fit increases overlap in six of eight views. Body 3 and rear 1 lose a small amount. The 03 face cameras have no earlier mode here. The larger rear paintings turn the head separately from the body. His neutral pose shows more nape and conceals the far palm. The brow, ears and temple read sharper than painted. The collar still opens wider, the back quilting is smoother and the toe reads squarer. The 06 floor projection and 07 grip differences remain. This is a review model. No posing, animation, gameplay replacement or sign-off is implied.

### Repeat 08

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export CLERK_03="$reviews/clerk-portrait-03"
export CLERK_04="$reviews/clerk-stance-04"
export CLERK_05="$reviews/clerk-shirt-05"
export CLERK_06="$reviews/clerk-lower-06"
export CLERK_07="$reviews/clerk-hands-07"
scratch=$(mktemp -d /private/tmp/clerk-standing.XXXXXXXX)
for pass in first second
do
  mkdir "$scratch/$pass-images"
  node --max-old-space-size=5300 scripts/play/clerk-standing.mjs "$ROOK_DONOR" "$CLERK_03" "$CLERK_04" "$CLERK_05" "$CLERK_06" "$CLERK_07" "$scratch/$pass"
  node --max-old-space-size=5300 scripts/play/clerk-standing-audit.mjs "$scratch/$pass" "$scratch/$pass-images"
done
diff -qr "$scratch/first" "$scratch/second"
diff -qr "$scratch/first-images" "$scratch/second-images"
cmp "$scratch/first/audit.json" docs/art-reference/hearth/clerk-standing-08.json
CLERK_08="$scratch/first" node --max-old-space-size=5350 --test tests/clerk-standing.test.mjs
```

Two exports reproduced the full folder and all 60 images exactly. Six tests passed including the exported page scripts and an isolated pin log. Serve with `node scripts/play/serve-layers.mjs "$scratch/first" 9203` when the port is free.
