# Hearth arrivals orderly · Portrait 03

[Turn and annotate the portrait](http://127.0.0.1:9171/) or [compare the six paintings, details, turns and layers](http://127.0.0.1:9171/check.html). The comparison can overlay gallery 02 or this candidate on the original art. This is a head and neck study. Visual review is open.

## Source observations

The [orderly](art-reference/hearth/orderly-01/reference.json) is the male medical orderly carrying the arrivals stretcher, designed in his mid-forties at 1750 mm. His own [portraits](art-reference/hearth/orderly-01/face.png) show a short receding crop with silver flecks, a thinning crown, a close moustache, a narrow goatee and shorter cheek stubble. No clear part, glasses, jewellery or other accessory appears. The [standing](art-reference/hearth/orderly-01/body.png) and [rear](art-reference/hearth/orderly-01/rear.png) sheets confirm the olive and cream medical jacket, orange patch with pale cross on the wearer's right and back, orange breast opening on the left, taupe cargo trousers and dark lace-up boots. Both hands hang open and give no reliable handedness clue. In the rear obliques he turns his head farther toward the viewer than his torso.

[Registration](../scripts/play/orderly-measure.mjs) checks all three sheets against the unchanged detections and uses six native 512 × 512 portrait cells. Pupil height is 1638 fitting mm. Each mark uses the front plus one or both visible profiles. The eyes use a setback of 16 mm from the measured apex to the centre before the socket fit. Both profile detections put a second eye through the skull and stop short of the chin. The two obliques are excluded from triangulation. They informed camera placement, pigment and subsequent visual review.

| Portrait | Yaw | Pixels/mm | Observation or correction |
|---|---:|---:|---|
| Front | 0° | 1.746 | Pupil pair near (211,183) and (321,185). Ear rims span about x113–405. A sparse tuft reaches the forehead above three creases. |
| Right oblique | 35.7° | 1.754 | Near brow, right ear and temple exposed. Far eye narrowed. Jaw runs toward the lobe. |
| Right profile | 90° | 1.747 | Visible iris (374,188), nose (433,244), chin (389,381) in place of the interior prediction (405,355). Near lobe ends around row 274. |
| Rear | 180° | 1.709 | No eye marks. Thinner crown, tapered nape and both pinnae. Jacket covers the lower neck. |
| Left profile | −90° | 1.744 | Visible iris (141,186), nose (80,242), chin (116,379) in place of (108,364). Near lobe ends around row 270. |
| Left oblique | −31.7° | 1.765 | Left ear clear, far temple hidden. The cheek, goatee and mouth corner remain visible. |

## Construction and verification

The [fitted skin](../scripts/play/orderly-skin.mjs) starts with the hash-verified male CC0 donor and these observations. The skull and pinnae change before two local subdivisions. Depth corrections follow the profile at the bridge, nasal wings, lips and chin. A separate lining closes the sightline between the lips. The two globes fit behind the shaped lids. The portrait ends at 1478 fitting mm. Only the head and neck, inserts and hair appear in the viewer and OBJ geometry. Downloads scale fitting coordinates by 1750/1743, including eye apex and centre coordinates. The crest is at 1738.947 fitting mm, leaving the full height and sole registration to the standing fit.

The [groom](../scripts/play/orderly-hair.mjs) follows the measured skull between the temples and around the ears to the nape. The scalp and 8,938 black or greying coils have separate controls. The 10,369 facial hairs include short bristles on the cheek and jaw attached from each side. The 486 brow hairs and 210 lashes form another switch. Upper lash starts follow the opening between the refined skin and the visible globe.

[Materials](../scripts/play/orderly-pigment.mjs) separate the front, cheeks, ear bowls, nose wings, throat, nape, sides of the neck, lips, iris, brow, beard and six scalp patches. Padding stays within its material. Thinly observed surfaces use nearby skin from his own sheet. The angle of the hair in the resting frame picks adjacent captures. The iris glint sits on the globe and the lid shades the top edge. All 15 mask conflict checks returned zero, including tests between skin and hair samples in the same cell. The masks are conservative selections. They cannot exclude all lighting or stubble from the skin.

The [report](art-reference/hearth/orderly-portrait-03.json) compares each study in its own registered camera. Silhouette intersection over union and mean absolute RGB error on the 0–255 scale use rows 0–359 at four samples per pixel. The RGB support changes with silhouette. The lowest rows in profile can contain a little jacket. The separate bare checks measure 15 projected skin or globe marks on the front and obliques and the silhouette at every row 145–335 on each profile.

| Cell | 02 overlap | 03 overlap | 02 RGB | 03 RGB | 02 bare px | 03 bare px |
|---|---:|---:|---:|---:|---:|---:|
| Front | .7147 | .9659 | 7.10 | 12.16 | 4.07 | 3.44 |
| Right oblique | .7161 | .9430 | 20.16 | 17.87 | 6.63 | 6.37 |
| Right profile | .8500 | .9723 | 15.48 | 13.20 | 2.26 | 1.40 |
| Rear | .6956 | .9587 | 19.67 | 12.65 | — | — |
| Left profile | .7825 | .9623 | 13.54 | 11.80 | 3.65 | 2.36 |
| Left oblique | .6942 | .9514 | 18.72 | 16.55 | 8.00 | 5.25 |

Front colour error increased. All six overlaps and five measured bare means improved. The bare chin still misses the left oblique mark by 14.1 px. The profile eye openings show 134.25 and 132.5 px² with zero far eye coverage. The eyelids look more angular in profile, the back of each ear smoother and the stubble more broken into points than in the paintings. Compare the transition around the ears and the nape in free turns.

The portrait has 849,795 triangles. The 131,272 rounded skin triangles had zero strict self-crossings, excluding shared vertices and coplanar contact. All three rounded root vertices on each of 20,003 fibres sat behind their corresponding scalp, front or cheek sample by 0.0413–2.3583 fitting mm. These are local signed depth checks. They do not establish closed volume or fibre separation.

## Rebuild

Use Node 22, ffmpeg and Python with NumPy. Set ROOK_DONOR to the verified MPFB source folder and ROOK_PYTHON to the Python executable.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export ORDERLY_BASELINE="$reviews/neutral-cast-02/orderly"
work="$(mktemp -d)"
for n in first second
do
  node scripts/play/orderly-portrait.mjs "$ROOK_DONOR" "$work/$n"
  node scripts/play/orderly-portrait-audit.mjs "$work/$n" "$ORDERLY_BASELINE" "$work/$n.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/orderly-portrait-03.json
ORDERLY_PORTRAIT="$work/first" node --test tests/orderly-portrait.test.mjs
~~~

Both builds and reports matched byte for byte, including the archived copy of study `a1261ed192b3fc55`. All seven tests passed. The viewer script replayed a pin with ten switches, angle, focus and zoom. The notes endpoint was tested on a disposable copy, leaving the live log untouched. The comparison script exercised 0%, 50% and 100% overlays. All 24 sampled turns passed the inner coverage and border checks. Browser layout and personal approval are still open. Revisit the angular edge above each ear and the nose tip in the dressed review.

If the review port is free, use `node scripts/play/serve-layers.mjs "$reviews/orderly-portrait-03" 9171`. Preserve the pin log next to the archive.

## Standing 04

[Compare the blue standing form against the eight paintings](http://127.0.0.1:9174/). The read-only page includes 32 opaque blue silhouette overlays, the original two standing sheets and projected marks. It contains no body mesh or exposed anatomy. The two switches isolate the effect of camera registration and the change in stance. This is a neutral fitting study. Browser layout and visual approval remain open.

### Registration and posture

The [fit](../scripts/play/orderly-stance.mjs) uses his own 01 observations and the verified donor. The initial form carries the 03 head at the original automatic standing cameras. The new fit estimates the two front oblique yaws and centres from the body landmarks before a small correction for the zip and cuffs. The body turns are 0°, 41°, 90°, 180°, −90° and −26.5°. The two rear cameras fit the already fixed pose at 142.25° and −144.75°. Rear marks never enter the joint solve. The outlines cover 2172 × 724 and 1086 × 1448 source sheets with six different cell widths in the first sheet. The shared contour selector removes a large false background component in body 5. The originals are unchanged.

Each profile omits the invisible side. Pose points require confidence above 0.65. Rear 1 lacks a far hand chain. Rear 2 has one, including a partly hidden thumb. Its locations are diagnostic. The new stance pairs shoulder and hip centres, preserves differences in wrist height and turns the thumbs toward the palm with their own bone weights. The finger axes follow the sampled bends, with the last marker recessed along each terminal bone to stay inside the smoothed pad. The arm and trunk separate below the deltoid, with local smoothing at the underarm and thumb web. Future boots have a heel gap of 39.87 fitting mm and a forefoot gap of 37.70 fitting mm above the sole plane. The scale for final assembly is 1750/1738.947.

The [audit](art-reference/hearth/orderly-stance-04.json) checks the 03 portrait page, all source hashes, every original hair layer, both eye centres and the exact cut at 1478 mm. The rounded standing surface is connected with 92,124 vertices, 184,244 triangles and Euler characteristic 2. Strict crossings below the cut fell from 299 to zero. Both wrists and all 130 finger samples are inside their corresponding hands by odd crossing counts in both depth directions. The minimum depth gap to a finger sample is 1.85 mm. The minimum sampled hand-to-thigh vertex distances are 20.97 mm on his left and 22.49 mm on his right. These checks cannot establish clearance to future pockets or sleeves.

### Comparison

All means below are native pixel distances. The six standing cells provide 60 pose and 200 finger marks. The two higher resolution rear cells provide 23 pose and 60 finger marks.

| Sheet | Fit | Pose | Fingers | Tips | Shoulders | Wrists | Thumbs |
|---|---|---:|---:|---:|---:|---:|---:|
| Standing | Initial | 6.24 | 5.92 | 5.41 | 3.81 | 6.11 | 7.76 |
| Standing | Cameras only | 6.75 | 6.00 | 5.66 | 4.56 | 6.90 | 9.39 |
| Standing | Stance only | 7.26 | 6.27 | 5.86 | 5.81 | 6.61 | 5.64 |
| Standing | Current | 5.55 | 3.43 | 3.55 | 3.02 | 4.82 | 3.65 |
| Rear | Initial | 16.17 | 18.80 | 21.49 | 9.69 | 10.04 | 11.07 |
| Rear | Cameras only | 16.01 | 13.73 | 15.48 | 12.57 | 7.12 | 10.14 |
| Rear | Stance only | 12.56 | 16.54 | 16.78 | 6.93 | 9.05 | 15.69 |
| Rear | Current | 11.54 | 10.50 | 10.85 | 6.90 | 5.50 | 10.18 |

The current near fingertips extend 2.77 and 5.58 px below the rear paintings, down from 10.18 and 13.52 px. Crest rows are within one pixel in every view. The rear paintings turn the head farther than the torso. The model follows the torso, leaving projected eye offsets of −30.56 and +22.15 px horizontally. Body 2 pose error rose from 4.77 to 6.02 px. Wrist-band spill increased in body 6 and foot spill increased in bodies 1 and 3. Some toes and heels still project outside the rear boot shapes. The shoulder and boot boundaries measure the clothing as painted. They do not directly establish the shape underneath.

### Reproduce the standing view

Use the portrait prerequisites and a fresh workspace.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export ORDERLY_PORTRAIT="$reviews/orderly-portrait-03"
work="$(mktemp -d)"
for n in first second
do
  node scripts/play/orderly-stance-review.mjs "$ROOK_DONOR" "$ORDERLY_PORTRAIT" "$work/$n" "$work/$n.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/orderly-stance-04.json
ORDERLY_STANCE="$work/first" node --test tests/orderly-stance.test.mjs
~~~

Both builds and reports were byte-identical. The six tests passed on the fresh and archived pages. The live page hash starts with `79929d00cdd3586a`. To restart on a free port, use `node scripts/play/orderly-stance-review.mjs serve "$reviews/orderly-stance-04"`.

## Medical uniform 05

[Read-only comparison](http://127.0.0.1:9177/) · [Measurements](art-reference/hearth/orderly-shirt-05.json)

The chest patch sits on his right. The slim orange pocket opening sits on his left. A second cross sits just below the curved rear yoke. In front the ivory collar dips into the zipper. From behind the collar stands higher and the top edge turns back over the olive seam. The profile drawings show a slim side pocket and the forward slope of the cuffs. No extra equipment is visible.

I used the eight standing views to measure the waistband, jacket sections and sleeves over the exact 04 frame. The elastic waist ends near 963 mm and the cuff edges near 902 mm. A sampled surface joins the two arms through the shoulder. The separate turned collar and wrist pieces fit the panel cuts exactly. Each cross, orange square, welt, seam, zipper pull and band binding has geometry. The yoke and side inserts follow stitched boundaries on the main cloth. Thirteen masks isolate this uniform's colour samples. The test marks the back patch cutout with a contrasting dye and checks all filtering taps on the padded back.

The joined jacket has four openings and Euler characteristic −2. Across 93 exterior pieces and 175,408 triangles, the scan found no strict body, self or main panel crossings. Stitches, patch borders, pocket lips, zipper hardware and their supporting cloth overlap intentionally. Minimum recorded skin clearance was 3.479 mm. Shell distances for trim vertices are capped at 14 mm. The free lower zip loop hangs below the hem. The openings and teeth are visible details and do not operate.

The chest patch and orange welt centres are 0.88 and 0.32 native pixels from body-1. The back patch centre differs by 2.04 pixels on body-4 and 7.48 and 4.01 on the larger rear paintings. Mean absolute outside-edge error ranges from 1.84 to 4.17 px on the six smaller paintings and reaches 18.55 and 14.99 px on the rear obliques. The rear arm span still looks broad and some sleeve folds and seams are softer than in the paintings. All eight views informed the fit. All 24 level turns passed the checks for clipping, missing coverage against the two-sided pass and blue breakthrough between 977 and 1430 mm. This neutral study awaits visual review.

Use the same local donor, interpreter, Node 22 and ffmpeg setup as 04.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export ORDERLY_PORTRAIT="$reviews/orderly-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/orderly-shirt-review.mjs "$ROOK_DONOR" "$ORDERLY_PORTRAIT" "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/orderly-shirt-05.json
ORDERLY_SHIRT="$work/first" node --test tests/orderly-shirt.test.mjs
```

Both builds and both reports matched byte for byte. All five tests passed. The comparison digest begins `2d8d246584fdf77d`. If port 9177 is free, restart the archived page with `node scripts/play/orderly-shirt-review.mjs serve "$reviews/orderly-shirt-05"`.

## Cargo trousers and boots 06

[Read-only comparison](http://127.0.0.1:9180/) · [Measurements](art-reference/hearth/orderly-lower-06.json)

The taupe trouser legs join beneath the seat. The waist rises inside 05 to 983 mm. The lower fly, two plain pointed rear pockets, slanted hip openings and separate thigh boxes follow the orderly's body and rear sheets. The top closure is hidden. I reduced the flap depth after checking the right thumb. Both cuffs sit over the black boots. Each boot has a shaped tongue, six paired eyelets, crossed laces, separate toe and heel panels, side stitching, heel block and twenty tread blocks. The paintings show tread from the side. Its pattern underneath and the final eyelet count under the cuff are inferred. Sixteen masked regions from 01 supply the fabric, seam, boot, tread and hardware colours.

The scan checks all 218 lower pieces and their links back to the trouser shell or either boot. No strict self, skin, jacket or boot-to-trouser crossings remained. Sewn and built-up details intersect their supports. Closest clearances in millimetres were 4.711 to fingers, 3.438 to seat, 8.772 to jacket and 3.061 and 3.208 between boots and hems. Both heel and forefoot reach the floor. With the frozen cameras the sole projects 2.85 to 14.12 native pixels below the observed marks. Mean outside-edge error runs from 3.47 to 7.00 px on the body cells and 10.82 to 13.89 on rear. The cargo pockets and calf folds are softer than the paintings. Rear foot spacing still differs. The eight paintings informed the fit. The comparison includes 24 turns with no clipping or body breakthrough, plus six boot details. Reverse surfaces contributed up to 323 additional pixels. Visual approval remains open.

### Rebuild the lower comparison

Use the same prerequisites as 05.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export ORDERLY_PORTRAIT="$reviews/orderly-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/orderly-lower-review.mjs "$ROOK_DONOR" "$ORDERLY_PORTRAIT" "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/orderly-lower-06.json
ORDERLY_LOWER="$work/first" node --test tests/orderly-lower.test.mjs
```

Both exports and reports matched byte for byte. All five tests passed. The comparison digest begins `238299b939bc8ac0`. Restart the archived comparison on free port 9180 with `node scripts/play/orderly-lower-review.mjs serve "$reviews/orderly-lower-06"`.

## Hands and collar 07

[Open the comparison](http://127.0.0.1:9183/) or read the [measurement report](art-reference/hearth/orderly-hands-07.json). Hand labels follow the orderly's own right and left. Enable **Overlay** and **Show tips** to compare finger ends against the painted cells. The read-only page includes 14 hand comparisons, eight collar pairs, 24 isolated turns of each hand with the cuffs, and two underside views with nail plates off and on.

### Geometry and finish

The [build](../scripts/play/orderly-hand-review.mjs) holds the 03 portrait cut at 1478 fitting mm, the 04 stance and cameras, 05 uniform and 06 trousers and boots fixed. Each [nail](../scripts/play/orderly-nails.mjs) follows four distal landmarks. Five rings of adjacent triangles give local bed depth. A shallow arch meets an inset rim and a slightly raised, tapered free edge. The plates span 5.79–11.34 mm across and 6.30–10.30 mm along the fingers. Each meets its bed with no strict crossing of distant skin, clothing or another plate. The nearest clothing gap found within a 10 mm search is 9.19 mm at the right index nail and cargo flap. These checks apply only to this static pose.

The [finish](../scripts/play/orderly-hand-pigment.mjs) samples 16 separate islands on the orderly's own paintings. Front wrist and thumb colour blends into the oblique knuckles. Both rear paintings inform the palm edges, finger backs and lit tendons. There are just 59 native pixels per nail island. The other nails, veins and joint creases are estimates. Contact shadows follow the neighbouring digits, turned collar and cuff hems. Inspection of both obliques and low angles led to a softer rim and a smoother thumb transition. The ring fingers partially obscure both little fingernails from below.

### Inspection and limits

The [audit](../scripts/play/orderly-hand-audit.mjs) projects the furthest nearby surface vertex along each final finger segment. The means below use pixels in the original cell. Gold marks follow the detector. A hollow mint mark means absent depth or foreground more than 2.5 mm in front of the tip. The colour error averages absolute differences over RGB channels for warm reference pixels where the four central model samples all show hand skin. It excludes nail plates and can omit deep shadows.

| Cell | Right mean | Left mean | Hollow marks | RGB error |
|---|---:|---:|---:|---:|
| Body 1 | 2.08 | 3.67 | 9/10 | 19.24 |
| Body 2 | 2.75 | 3.31 | 8/10 | 21.39 |
| Body 3 | 3.62 | — | 5/5 | 16.94 |
| Body 4 | 2.27 | 2.48 | 0/10 | 22.26 |
| Body 5 | — | 2.49 | 5/5 | 21.61 |
| Body 6 | 4.62 | 5.92 | 6/10 | 21.10 |
| Rear 1 | 7.57 | — | 3/5 | 25.03 |
| Rear 2 | 18.35 | 11.10 | 10/10 | 26.20 |

Across 50 body tips the surface mean is 3.32 px, compared with 3.55 at the chain ends. In the larger rear cells it rises to 12.34 from 10.85 across 15 tips. Rear 1 has no left-hand detection. In rear 2 the right thumb lies about 187 mm behind the nearest surface at its projected point. The fixed pose shows less of the far palms than the paintings and the fingers are straighter in profile. No blue surface or clipped hand was visible in the isolated turns. Visual acceptance and browser layout review remain open.

### Rebuild the hand comparison

Use the same prerequisites as 05.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export ORDERLY_PORTRAIT="$reviews/orderly-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/orderly-hand-review.mjs "$ROOK_DONOR" "$ORDERLY_PORTRAIT" "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/orderly-hands-07.json
ORDERLY_HANDS="$work/first" node --test tests/orderly-hands.test.mjs
```

Both builds and reports matched byte for byte. All five tests passed, including the archived controls and read-only routes. The comparison digest begins `988f57f99e50383a`. Restart the archived comparison on free port 9183 with `node scripts/play/orderly-hand-review.mjs serve "$reviews/orderly-hands-07"`.

## Standing assembly 08

[Open the dressed viewer](http://127.0.0.1:9186/) or the [paired paintings and turns](http://127.0.0.1:9186/check.html). The [report](art-reference/hearth/orderly-standing-08.json) records six portraits, eight standing views with two camera settings each, 24 enlarged details and a complete turn in steps of 15°. **Previous cameras** changes the registration while keeping the stance fixed. The marks in profile and rear views include occluded joints.

### Assembly and corrections

The [build](../scripts/play/orderly-standing.mjs) checks 03–07 before assembly. There is one continuous skin with separate drawing groups at the wrists. Covered surfaces stay opaque blue whenever clothing is hidden. Nine switches control the uniform, the pair of cross patches, trousers, boots, nails, short crop volume, individual coils, brows and lashes, and facial hair. The emblems and their reinforced edges hide with the uniform. The contact shadows on the neck and cuffs respond to that switch too. The download scales the standing geometry, joints, finger ends and eye apices by 1750 / 1738.947 from the fitting frame into millimetres. Boot soles lie at zero.

The first assembled profile had a flat underside to the beard. The [local corrections](../scripts/play/orderly-standing-relief.mjs) raise the jaw at the throat and deepen the chin slightly. They also round the upper ears and nose. The same displacement field follows the stubble and nearest coils. The viewer stores each signed change in micrometres. The [audit](../scripts/play/orderly-standing-audit.mjs) undoes those changes, checks the earlier hash for the body and the full 03 cut with every fibre, then reapplies them and compares the complete model. The eyes, stance, clothes, patches and nails remain fixed. The tests also check the orientation of the affected skin triangles.

The [finish](../scripts/play/orderly-standing-trim.mjs) adds four separate samples to the earlier layers. The right profile supplies a diagonal collar fold and moss-coloured shoulder cloth. The back portrait provides the turned tape, the front supplies the helix colour. All four remain registered in the fitting frame throughout a turn. Finer stitching follows the collar rim and the panel below the nape. The upper lids shade the whites, and a small reflection sits on the lower eyelid. The 03 eyes and their catchlights remain in place.

### Checks and limitations

The largest shifts are 6.403 fitting mm vertically at the jaw and 1.354 forward at the nose. Among 7,080 fibres near the collar height the closest approach is 7.13 mm. Neither hair nor skin has a strict triangle crossing with the jacket above 1478 mm. All 20,003 fibres remain. No blue coverage failure appeared at the 14 current cameras, eight earlier standing cameras, 24 close-ups or 24 turn angles. All ten nails appear somewhere in the turn. The tests exercise the neck in 3° steps through both obliques.

The table reports silhouette intersection over union and absolute RGB error on shared pixels, averaged across channels at 0–255. A dash marks a portrait with a single camera.

| View | Earlier overlap | Current overlap | Earlier RGB | Current RGB |
|---|---:|---:|---:|---:|
| Face 1 | — | 0.9154 | — | 19.19 |
| Face 2 | — | 0.9283 | — | 22.08 |
| Face 3 | — | 0.9455 | — | 17.06 |
| Face 4 | — | 0.9309 | — | 16.89 |
| Face 5 | — | 0.9393 | — | 16.46 |
| Face 6 | — | 0.9218 | — | 21.40 |
| Body 1 | 0.8884 | 0.9058 | 16.83 | 16.25 |
| Body 2 | 0.7867 | 0.8861 | 22.31 | 20.31 |
| Body 3 | 0.8428 | 0.9070 | 22.23 | 20.95 |
| Body 4 | 0.8941 | 0.9041 | 18.26 | 17.94 |
| Body 5 | 0.8866 | 0.9155 | 21.55 | 20.30 |
| Body 6 | 0.8582 | 0.9109 | 23.60 | 18.30 |
| Rear 1 | 0.8271 | 0.8231 | 19.65 | 19.42 |
| Rear 2 | 0.8075 | 0.8363 | 20.20 | 19.52 |

The revised cameras improve overlap in seven standing views and colour error in all eight. Rear 1 loses 0.0040 overlap. The painted rear poses turn the head farther and expose more of the palms. Relative to the first assembly without local corrections or the extra portrait finish, all six portrait colour errors fell by 1.09–6.59. Four portrait silhouettes lost up to 0.0023 in overlap. The back portrait shows a pale centre panel under the collar where the standing paintings show uninterrupted olive cloth. The assembly follows the portrait. This raised RGB error by 0.80 in body 4 and 0.49 and 0.57 in the rear views. The collar still looks fuller and lighter than the art. A dark patch remains near the throat in profile, and the stubble along the jaw is sparser than painted. The far boot disappears in profile and the cuffs and heels sit lower than in the paintings. Visual approval, browser layout and articulation remain open.

The pin checks restore a hand view with angle, zoom and 16 flags in the exported viewer. A separate loopback test writes only to a temporary copy. The archived log had no notes before or after testing.

### Rebuild the assembled study

Use the same prerequisites as 05 with the archived 03 portrait. Each destination and report must be new.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export ORDERLY_PORTRAIT="$reviews/orderly-portrait-03"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/orderly-standing.mjs "$ROOK_DONOR" "$ORDERLY_PORTRAIT" "$work/$name"
  node scripts/play/orderly-standing-audit.mjs "$work/$name" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/orderly-standing-08.json
ORDERLY_STANDING="$work/first" node --test tests/orderly-standing.test.mjs
```

Both builds and reports matched byte for byte. All ten tests passed. The study ID starts with `752c5fc9576ae084`. On a free port, restart with `node scripts/play/serve-layers.mjs "$reviews/orderly-standing-08" 9186`. Keep the study's append-only pin log beside the folder.
