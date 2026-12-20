# Slate medic · Portrait 03

[Turn and annotate the portrait](http://127.0.0.1:9189/) or [compare six paintings, features, layers and free turns](http://127.0.0.1:9189/check.html). Use the overlay to compare with gallery 02. This head and neck study awaits visual review.

## Observations

The [medic](art-reference/hearth/medic-01/reference.json) aboard the transport is a middle-aged woman designed at 1675 mm. Her own [portraits](art-reference/hearth/medic-01/face.png) show a freckled face, warm dark irises, defined cheekbones, both ears exposed and two dark plaits swept back into a small wrapped bun. Silver wisps run through the side hair. No clear jewellery or eyewear appears. The [standing](art-reference/hearth/medic-01/body.png) and [rear](art-reference/hearth/medic-01/rear.png) sheets show a cream jacket with green yoke and side panels, high collar, orange opening on her left breast and an orange cross patch on the back. The green trousers have paler cargo pockets and knee panels. Boots have black laces. Both hands hang down. The paintings give no clear handedness clue. Her head turns farther toward the viewer than the shoulders in both rear obliques.

[Camera registration](../scripts/play/medic-measure.mjs) preserves the original observations. The 18 new 3D points use the front plus one or both profiles. Their coordinates use a 1631 mm fitting eye height. Each visible iris locates the globe apex with a 16 mm centre setback. In both profiles the detector invented a far eye and stopped inside the chin. Both obliques are held out of triangulation and used in camera registration, pigment and visual checks. Coordinates below are local to the six 512 px cells.

| Portrait | Yaw | Pixels/mm | Evidence |
|---|---:|---:|---|
| Front | 0° | 1.668 | Pupils around (209,187) and (309,187). Hairline meets the centre at row 72. Ear rims span x126–389. |
| Right oblique | 34.1° | 1.682 | Ear bowl, near temple and far eye exposed. Low knot behind the ear. |
| Right profile | 90° | 1.665 | Iris (377.5,188), nose (432,236), chin (388,360). Bun occupies about x54–151. |
| Rear | 180° | 1.682 | Knot near (263,244), both ear backs and irregular nape visible. |
| Left profile | −90° | 1.664 | Iris (134,186), nose (80,235), chin (124,360). Ear visible beneath the upper braid. |
| Left oblique | −34.8° | 1.650 | The near brow rises and hair reaches nearly to the top edge. Roll −1.67°. |

## Construction

The [head](../scripts/play/medic-skin.mjs) uses the verified female CC0 donor, measured bridge, mouth and chin, fitted ear rims, eyelids, globes and an inner mouth surface. The neck cut is at 1472 fitting mm. The top of the hair is at 1738.956 mm. Portrait OBJ and joint downloads retain the study convention of scaling coordinates by 1675/1743. The standing study registers sole and hair together.

The [hair](../scripts/play/medic-hair.mjs) has a separate cap and bun core. Nine swept, 14-sided locks form the two three-way plaits and wrapped knot. The material follows the curve of each lock. There are 612 fine filaments on those locks, 7,796 short strands, 876 silver strands, 930 brow hairs and 259 lashes. [Pigment](../scripts/play/medic-pigment.mjs) comes from her own masked face sheet. Separate samples cover the ear backs, outer rims and bowls. Padded areas use their own island and distant projections fade. Eighteen mask overlap checks found zero conflicts. A test replacing the brow, lip and iris pixels with magenta left the skin samples unchanged.

## Evidence and limits

The [report](art-reference/hearth/medic-portrait-03.json) measures silhouette intersection over union and mean absolute RGB error on shared foreground in rows 0–359 at four samples per pixel. Each study uses its own cameras, so the shared support changes. Bare errors use 15 projected skin or globe points for the front and obliques and the exposed face outline in rows 145–335 on profiles.

| Cell | 02 overlap | 03 overlap | 02 RGB | 03 RGB | 02 bare px | 03 bare px |
|---|---:|---:|---:|---:|---:|---:|
| Front | .7542 | .9483 | 11.00 | 11.86 | 3.10 | 2.20 |
| Right oblique | .7169 | .9189 | 24.15 | 15.82 | 4.80 | 3.29 |
| Right profile | .8143 | .9606 | 11.88 | 16.85 | 2.96 | 1.46 |
| Rear | .7301 | .9442 | 20.26 | 12.63 | — | — |
| Left profile | .7688 | .9542 | 10.98 | 15.77 | 3.22 | 1.35 |
| Left oblique | .7054 | .9283 | 22.86 | 17.57 | 4.90 | 4.00 |

All six overlaps and five measured bare errors improved. Colour error increased in the front and both profiles. Each profile shows only its near globe, with 78.25 and 77.75 px² of coverage respectively. The upper ears, lower lobe tips, temple edges and brow hairs remain more angular than the paintings. The bun looks fuller in profile and the rear ear creases are less defined.

The portrait has 1,133,178 triangles. The 132,926 rounded head triangles showed zero strict self-crossings. All nine locks intersected their supports. All three root vertices on each of the 10,473 fibres passed their local test, with depths 0.1063–1.7717 mm. The tests use a one-sided frontal or radial depth field or the local inscribed radius of a braid section. They cannot establish watertightness or fibre separation. The turn test checks top and side clipping and a central coverage rectangle. It excludes the open neck.

## Rebuild

Use Node 22, ffmpeg and Python with NumPy. Set ROOK_DONOR to the verified MPFB source folder and ROOK_PYTHON to the Python executable.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export MEDIC_BASELINE="$reviews/neutral-cast-02/medic"
work="$(mktemp -d)"
for n in first second
do
  node scripts/play/medic-portrait.mjs "$ROOK_DONOR" "$work/$n"
  node scripts/play/medic-portrait-audit.mjs "$work/$n" "$MEDIC_BASELINE" "$work/$n.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/medic-portrait-03.json
MEDIC_PORTRAIT="$work/first" node --test tests/medic-portrait.test.mjs
~~~

The builds and reports matched byte for byte, including the archive of study `6fbf0caa304cd817`. All seven tests passed. The viewer script replayed a pin with focus, angle, zoom and ten flags. The note endpoint used a disposable copy. The comparison test exercised the layer overlay at 0%, 50%, 73% and 100%. The 24 turns passed the border and central coverage checks. Browser layout and personal approval remain open.

If the review port is free, run `node scripts/play/serve-layers.mjs "$reviews/medic-portrait-03" 9189`. Preserve the separate note log.

## Standing 04

[Compare the blue construction form with eight paintings](http://127.0.0.1:9192/). The read-only comparison embeds two original sheets, 32 opaque blue masks and the landmark overlays. Initial body and Prior cameras isolate each change. No mesh or exposed anatomy is served.

### Registration and construction

The [fit](../scripts/play/medic-stance.mjs) uses her own 01 detections and verified female CC0 donor. Original observations remain intact. Each profile excludes the hidden side, pose marks use confidence above 0.65, and only the six 2172 × 724 sheet cells contribute to joint placement. Rear 1 lacks a far hand chain. Rear 2 includes the partially hidden right thumb. The two 1086 × 1448 sheet cells register cameras to the finished stance. Cuffs and boot positions inform small adjustments after the torso landmark solve. Current yaws are 0°, 37.25°, 90°, 180°, −90° and −28.25°, then 137.75° and −140.25°.

The fit pairs left and right limbs, keeps some measured asymmetry, opens the thumb web, smooths the shoulder under the padded seam and rolls the feet out toward the painted toes. Ten independent finger chains have three segments each. Their last markers sit back along the final bones to stay inside the smoothed pads. Future soles have 37.93 fitting mm under each heel and 37.16 mm under each forefoot. The final height ratio is 1675/1738.956.

The [audit](art-reference/hearth/medic-stance-04.json) checks the complete 03 geometry hash, eyes, page and source hashes. At the 1472 mm neck cut, three edge samples round onto a single donor vertex. The standing weld merges those coincident points and discards four zero-area triangles. The audit checks the remaining head geometry exactly against the archived portrait after the same merge. Its hair and inserts remain unchanged.

The closed standing surface has 92,873 vertices and 185,742 triangles with Euler characteristic 2. Strict crossings below the cut fell from 345 to zero. At both wrists and 130 digit probes, rays in both depth directions crossed the hand surface an odd number of times. The smallest digit depth distance was 1.96 mm. The minimum sampled hand-to-thigh vertex distance was 32.17 mm on her left and 32.71 mm on her right. These checks do not yet include clothing or pockets.

### Comparison

Mean distances are in native pixels. The six standing cells have 60 pose and 200 finger marks. The larger rear cells have 22 pose and 60 finger marks.

| Sheet | Fit | Pose | Fingers | Tips | Shoulders | Wrists | Thumbs |
|---|---|---:|---:|---:|---:|---:|---:|
| Standing | Initial | 5.85 | 6.18 | 5.60 | 3.31 | 6.01 | 6.91 |
| Standing | Cameras only | 7.41 | 7.62 | 7.44 | 5.67 | 8.27 | 9.82 |
| Standing | Stance only | 8.13 | 7.46 | 7.36 | 5.88 | 7.56 | 5.97 |
| Standing | Current | 5.49 | 4.14 | 4.27 | 3.03 | 5.77 | 4.01 |
| Rear | Initial | 17.32 | 14.91 | 15.89 | 9.19 | 10.78 | 14.59 |
| Rear | Cameras only | 18.05 | 11.87 | 12.07 | 8.33 | 9.62 | 14.00 |
| Rear | Stance only | 14.55 | 16.25 | 16.09 | 11.09 | 15.12 | 21.65 |
| Rear | Current | 12.47 | 12.73 | 12.22 | 6.09 | 12.50 | 21.98 |

Rear wrist and thumb means increased. The left wrist on rear 2 differs by about 27 px between pose and hand detectors. Both projected near wrists are within 9 px of the hand-picked cuff centres. The fingertips reach 4.28 px below the first rear painting and stop 2.27 px above the second. Pose errors increased in the right oblique and both profiles. Both profile finger errors increased. The front eye line is 7.9 px high even though crown rows are within one pixel on the six standing cells. Rear crown errors reach 3 px. Both rear paintings show her head turned farther than the torso, leaving horizontal eye errors of −20.85 and +25.43 px.

Some heel and toe edges remain outside the oblique boot masks. The foot spill on the back cell rose from zero to two pixels. Check the raised shoulder near the fixed portrait cut, rear calf alignment and hidden thumbs again with the clothes. Visual approval and browser layout remain open.

### Reproduce the comparison

Use the portrait prerequisites and a new workspace.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export MEDIC_PORTRAIT="$reviews/medic-portrait-03"
work="$(mktemp -d)"
for n in first second
do
  node scripts/play/medic-stance-review.mjs "$ROOK_DONOR" "$MEDIC_PORTRAIT" "$work/$n" "$work/$n.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/medic-stance-04.json
MEDIC_STANCE="$work/first" node --test tests/medic-stance.test.mjs
~~~

The two reports and builds matched byte for byte. Six tests passed on the scratch and archived versions. The live page hash starts with `c37e240c1d8974ab`. To restart on a free port, use `node scripts/play/medic-stance-review.mjs serve "$reviews/medic-stance-04"`.

## Slate uniform 05

[Read-only comparison](http://127.0.0.1:9195/) · [Measurements](art-reference/hearth/medic-shirt-05.json)

The orange welt is on her left breast. The orange patch with the ivory cross belongs on her back. Two lower pockets flank the centre zip. The dark fabric underneath is only visible in the narrow collar opening. Sixteen masks isolate colours and wear from this uniform. The back cloth mask excludes the badge and its trim. A dye substitution test checks the filtering near that hole.

I measured sections over the 04 form, joined both arms at the shoulders, and matched the cut rings at the separate collar and cuffs. The jacket ends near 981 mm and the sleeve ends near 892 mm. Snaps touch their cuff tabs and the slider, wire pull and teeth meet at the top of the zip. These details do not operate. Across 103 exterior pieces and 183,634 triangles, the scan found no strict body, self or primary shell crossings. Applied trim and seams overlap their support. Minimum sampled body clearance was 2.173 mm. The trim probes stop at 14 mm. There are 32 additional reversed faces or panels for visible undersides.

The front slider and breast welt centres differ from body-1 by 0.27 and 1.24 native pixels. The patch differs from body-4 by 0.50 px. Oblique errors reach 12.21 px at the welt and 11.63 px at the patch. Mean outside-edge error ranges from 2.48 to 4.00 px on the six small views and reaches 9.20 and 13.19 px in the two large rear views. The back yoke looks taller than painted and the olive inset broadens near the armhole. All eight drawings informed the fit. All 24 level turns passed checks for clipping, holes against a two-sided pass and blue breakthrough from 992 to 1415 mm. This is a neutral study for visual review.

Use the same setup as 04.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export MEDIC_PORTRAIT="$reviews/medic-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/medic-shirt-review.mjs "$ROOK_DONOR" "$MEDIC_PORTRAIT" "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/medic-shirt-05.json
MEDIC_SHIRT="$work/first" node --test tests/medic-shirt.test.mjs
```

Both builds and both reports matched byte for byte. All five tests passed. The comparison digest begins `503dc918c781334c`. If port 9195 is free, restart the archived page with `node scripts/play/medic-shirt-review.mjs serve "$reviews/medic-shirt-05"`.

## Cargo trousers and work boots 06

[Read-only comparison](http://127.0.0.1:9198/) · [Measurements](art-reference/hearth/medic-lower-06.json)

I measured the olive trousers and black ankle boots around the 04 body, keeping the cameras and 05 upper uniform fixed. The trouser legs share their inseam under the seat. The waist rises inside the jacket to 996 mm. The shirt hides the waist closure. The fly, two pointed rear pockets, slanted hip pockets, pale pleated cargo bags and knee reinforcements follow her standing paintings. The gathered hems overlap the shafts in height. Each boot has eight pairs of eyelets with crossed laces, a tongue, side facings, toe cap, heel counter, back stay, welt, heel and twenty tread blocks. The lowest details and the exact tread pattern underneath are inferred from the profile edges. Sixteen masked samples from her body and rear paintings supply the colours and wear.

All 266 exterior pieces connect to one of the three main shells. The scan found no strict self, body, jacket or boot-to-trouser crossings. Sewn trim and built-up soles overlap their supports. Closest measured clearances in mm were 3.16 at the leg, 4.675 to the fingers, 6.669 to the jacket and 4.75 and 5.431 from boots to hems. Both heels and forefeet reach the ground. Projected sole edges range from 0.49 px above to 13.56 px below the observed rows. The outside-edge error averages 2.02 to 4.91 native pixels in the small views. The two larger rear views reach 15.70 and 19.51 px, with mean horizontal centre offsets of −14.95 and +19.33 px. The pockets and boot creases look softer than painted. All eight views informed this fit. None of the 24 level turns showed clipping or blue breakthrough. Undersides added up to 77 pixels of coverage. Six additional plates show the boots and tread. Visual approval remains open.

### Rebuild the lower comparison

Use the same prerequisites as 05.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export MEDIC_PORTRAIT="$reviews/medic-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/medic-lower-review.mjs "$ROOK_DONOR" "$MEDIC_PORTRAIT" "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/medic-lower-06.json
MEDIC_LOWER="$work/first" node --test tests/medic-lower.test.mjs
```

Both exports and reports matched byte for byte. All five tests passed. The comparison digest begins `f7d02b66be767565`. Restart the archived comparison on free port 9198 with `node scripts/play/medic-lower-review.mjs serve "$reviews/medic-lower-06"`.

## Hands and collar 07

[Open the comparison](http://127.0.0.1:9201/) or read the [measurement report](art-reference/hearth/medic-hands-07.json). **Overlay** and **Show tips** put the detected finger ends and projected surface in one frame. The page compares 14 hand crops, eight necklines, 24 turns per hand with the cuffs, and two underside views with the nails off and on.

The 03 portrait joins the standing skin at 1472 mm. The 04 form and cameras, 05 jacket and 06 trousers and boots remain fixed. Each [nail](../scripts/play/medic-nails.mjs) uses four distal landmarks and samples bed depth within five adjacent rings of triangles. The plates measure 5.17–8.51 mm across and 6.24–9.53 mm along the fingers. Each rim enters its own bed. No strict crossings were found with remote skin, clothing or other nails. The closest measured gap to cloth is 7.082 mm from the left thumbnail to the cargo flap.

The [finish](../scripts/play/medic-hand-pigment.mjs) samples each hand independently, including the knuckles, palms, wrists and finger backs. The two thumbnail patches contain 40 and 38 native pixels. The other nails, tendons and creases are inferred. Contact shadows follow the distance to nearby digits and the actual 05 cuff and collar lines.

The [audit](../scripts/play/medic-hand-audit.mjs) projects a nearby distal surface vertex along each final finger axis. Hollow markers indicate missing depth or a difference of more than 2.5 mm between the projected point and the visible surface. The detector can infer hidden marks. Mean joint-tip and surface-tip errors are 4.27 and 3.77 native pixels across 50 tips in the six small drawings. The 15 available rear tips average 12.22 and 12.97 px. The worst surface error reaches 33.83 px. The far left palm in rear-1 is mostly hidden and has no detections. The far right hand in rear-2 has detections but its thumb projects behind the pocket. Mean absolute RGB channel error over the overlapping warm skin samples is 23.52 across 9,620 body pixels and 27.02 across 6,526 rear pixels. These comparisons exclude nail plates and may miss deep shadows. This study awaits visual review.

### Rebuild the hand comparison

Use the same prerequisites as 05.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export MEDIC_PORTRAIT="$reviews/medic-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/medic-hand-review.mjs "$ROOK_DONOR" "$MEDIC_PORTRAIT" "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/medic-hands-07.json
MEDIC_HANDS="$work/first" node --test tests/medic-hands.test.mjs
```

Both builds and reports matched byte for byte. All five tests passed, including the archived controls and read-only routes. The comparison digest begins `6c979f9307d3aa8c`. Restart the archived comparison on free port 9201 with `node scripts/play/medic-hand-review.mjs serve "$reviews/medic-hands-07"`.

## Standing assembly 08

[Open the dressed viewer](http://127.0.0.1:9204/) or the [paired paintings and turns](http://127.0.0.1:9204/check.html). The [report](art-reference/hearth/medic-standing-08.json) records the measured geometry, prior and fitted camera comparisons, close-ups and turn checks. The local study has no game integration. It awaits visual review.

### Assembly

The [export](../scripts/play/medic-standing.mjs) verifies 03–07 and keeps one continuous skin through the neck and both wrists. Rendering partitions the triangles into separate groups at the hands. Covered areas remain opaque blue when garments are switched off. The uniform, back badge, trousers, boots, nails, scalp and bun, braids, loose hairs, and brows and lashes have separate controls. Select a caption on the comparison page for detail. Pins store the original or fitted camera choice, focus, zoom, turn and all 16 flags.

The original 03 portrait had three coincident boundary samples at the 1472 mm neck cut. The [audit](../scripts/play/medic-standing-audit.mjs) can restore the exact numbering, including four collapsed triangles, to compare against the portrait digest. The exported stand uses the welded surface. The [local corrections](../scripts/play/medic-standing-trim.mjs) move 744 right-lobe points vertically by at most 0.718 fitting mm. The export records these shifts in micrometres. Restoring the unmodified vertices reproduces the 04 hash. No affected triangle changes orientation. Every hair and facial feature mesh remains as in 03.

In the first assembly the dark undershirt sat across the pale collar. I moved the knit behind the opening and lifted the zip and pull 56 fitting mm along the 05 jacket. All 17 changed details connect to the shell through the turned rim, seams and hardware. The four new colour masks sample olive cloth, the collar sides and back and the dark tape on her own portrait sheet. Both the unmodified 05 and fitted jacket digests are checked. The trousers, boots and nails retain their original digests.

### Checks and limits

The nearest of the 178 hair pieces tested within the collar height range clears the stand by 11.84 fitting mm. No strict intersections were found with the neck or hair, and no changed piece crosses itself. The ten nail plates all appear during the turn. At full dress no covered blue surface appeared in the 14 reference views, eight prior-camera views, 24 details or 24 level turns. The tests also probe the collar every three degrees between −75° and +75°. The body, wardrobe and hair exports share one scale, with floor at 0 and crown at 1675 mm.

The table gives silhouette intersection over union and mean absolute channel error on overlapping pixels, on a 0–255 scale. A dash marks a fixed portrait camera. The rear paintings turn the head farther than the torso and show more of the far palms. Those silhouettes and the straight back have slightly lower overlap with the fitted cameras. The crown and brows have firmer edges than painted. Her collar spreads wider at the shoulders. These measurements describe the neutral study and all the paintings informed it.

| View | Earlier overlap | Current overlap | Earlier RGB | Current RGB |
|---|---:|---:|---:|---:|
| Face 1 | — | 0.8273 | — | 18.07 |
| Face 2 | — | 0.9061 | — | 22.11 |
| Face 3 | — | 0.9302 | — | 19.35 |
| Face 4 | — | 0.9119 | — | 18.29 |
| Face 5 | — | 0.9268 | — | 18.62 |
| Face 6 | — | 0.8963 | — | 23.17 |
| Body 1 | 0.9012 | 0.9119 | 19.64 | 19.03 |
| Body 2 | 0.7755 | 0.8882 | 25.80 | 23.66 |
| Body 3 | 0.7236 | 0.8977 | 24.01 | 22.11 |
| Body 4 | 0.9117 | 0.9107 | 18.92 | 18.74 |
| Body 5 | 0.7752 | 0.8937 | 24.33 | 21.74 |
| Body 6 | 0.8090 | 0.9018 | 28.38 | 23.04 |
| Rear 1 | 0.8355 | 0.8207 | 21.84 | 20.83 |
| Rear 2 | 0.8148 | 0.8009 | 22.28 | 22.12 |

### Rebuild and verify

Use the same prerequisites as 07. The tests replay an in-memory viewer pin and use a disposable copy for the loopback pin check.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export MEDIC_PORTRAIT="$reviews/medic-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/medic-standing.mjs "$ROOK_DONOR" "$MEDIC_PORTRAIT" "$work/$name"
  node scripts/play/medic-standing-audit.mjs "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/medic-standing-08.json
MEDIC_STANDING="$work/first" node --test tests/medic-standing.test.mjs
```

Both builds and reports matched byte for byte. All ten tests passed. The study ID starts with `f1ef2721dc6a349c`. On a free port, restart with `node scripts/play/serve-layers.mjs "$reviews/medic-standing-08" 9204`. Keep the study's append-only pin log beside the folder.
