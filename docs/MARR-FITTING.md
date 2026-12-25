# Olin Marr · neutral fitting log

## Study 08 · eyes, ears and temples

[Compare 12 details](http://127.0.0.1:9107/check.html#portrait) · [Front gaze](http://127.0.0.1:9107/?view=face-1&focus=gaze&outfit=all&skin) · [Left ear](http://127.0.0.1:9107/?view=face-5&focus=ear&outfit=all&skin) · [Turns](http://127.0.0.1:9107/check.html#turns) · [Notes](http://127.0.0.1:9107/notes) · [Audit](art-reference/hearth/marr-08-audit.json)

Use **Show study 07** to compare the old aperture and ear. Click an eye comparison to open **Eyes & brows**. Turn through profile, then switch off Hair and Materials separately. Check the upper lid, the corner of the eye away from the nose, the roots over the ear and the join from the lobe to the jaw. Pins on this page belong to 08 only.

### Construction

1. Render depth, winning mesh ID and rest position for each pixel. In 07 the profile showed a vertical strip at the cornea. The shared outline of the head missed this fault. Plot the footprint of each globe through the lid opening in each registered view, retaining which eye it belongs to. In the front and obliques also compare it to the detected lid polygon. The polygon is an approximate boundary, particularly in the left oblique.
2. [Refine the eyelids and ears](../scripts/play/marr-portrait.mjs) on the skin mesh using local subdivision. Roll each lid corner around the fitted ellipsoid. In the first trial a 3.2 mm recess improved the profile but displaced the eye in oblique views. Reduce the recess to 0.58 mm, carry the brow and lid with the socket, add a 1.08 mm dome and trace a short refracted ray to a fixed iris. Keep highlights sensitive to the view. Test the exposed height and near and far eyes separately through a complete rotation.
3. Check the plain mesh against the textured head. A second apparent lobe in 07 was profile colour projected onto the neck. Fill that occluded patch from Marr's cheek, constrain the ear samples to traced warm skin on each profile and pad them independently. Fit the upper rim, the branching fold inside it, the bowl, the small projection in front and the groove above the lobe. Adjust the overlying curl bed and its roots together. Inspect the join in the obliques as well as both profiles.

### Comparison with 07

| Check | 07 | 08 |
| --- | ---: | ---: |
| Exposed eye in right profile, native pixels | 35 | 71 |
| Exposed eye in left profile, native pixels | 32 | 71 |
| Front face landmark error, px | 2.288 | 2.166 |
| Right oblique landmark error, px | 2.674 | 2.586 |
| Left oblique landmark error, px | 5.212 | 5.695 |
| Shared colour error across 14 views | 18.39 | 18.48 |
| Pooled silhouette overlap | 90.29% | 90.30% |

The two profile eye crops improved in shared colour error. Front gaze and right oblique worsened. Left oblique lid overlap fell on both eyes. Both temple crops and both profile ears still have larger colour errors. Look for overly soft ear folds, a straight lower edge in profile, visible short hairs on the rim and an overly level gaze. These results leave the likeness open for review.

### Rebuild 08

Use the donor, interpreter and task from study 03. The 08 pin prefix is `e56458c881c0b67f`.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work=$(mktemp -d)
site="$work/marr-neutral-08"
node scripts/play/review-marr.mjs "$ROOK_DONOR" "$site" --portrait
node scripts/play/marr-audit.mjs "$site" "$reviews/marr-neutral-07" "$work/report.json" "$task" --compare
cmp "$work/report.json" docs/art-reference/hearth/marr-08-audit.json
MARR_REVIEW="$site" node --test tests/marr*.test.mjs tests/cast-gallery.test.mjs tests/rook-layers-notes.test.mjs tests/hair-coverage.test.mjs
~~~

Reopen the preserved study with `node scripts/play/serve-layers.mjs "$reviews/marr-neutral-08" 9107`. Keep 07 on 9106 for its original pin coordinates.

## Study 07 · curls and moustache

[Compare eight details](http://127.0.0.1:9106/check.html#locks) · [Right temple](http://127.0.0.1:9106/?view=face-3&focus=ear&outfit=all&skin) · [Upper lip](http://127.0.0.1:9106/?view=face-1&focus=jaw&outfit=all&skin) · [Turns](http://127.0.0.1:9106/check.html#turns) · [Notes](http://127.0.0.1:9106/notes) · [Audit](art-reference/hearth/marr-07-audit.json)

**Show study 06** changes the comparison. Click a pair to open the 07 model, then drag to turn it. Let the image settle after dragging to see the fine samples. Compare the curls around the temple and the tips over the lip at the same zoom. Toggle Hair to check where the skin ends. The earlier hand close-ups stay on 9105.

### Construction

1. Check the [hair sampling comparison](http://127.0.0.1:9102/) first. Use identical antialiasing for both revisions. Trace the larger rolls in front, the silver fan above each ear and the turn behind the ear. Use the fitted surface to place arcs in depth. A first profile tracing left a loose loop visible behind the ear in three-quarter view.
2. [Marr's guide curves](../scripts/play/marr-locks.mjs) place 11 bundles across the forelock and 11 on each side, with different bends on the left and right. Fit their centres to the existing curl bed and sink the roots into it. Carry tapered fibres in a frame along each curve. Keep the existing brow and moustache roots. Vary the tips in groups and deepen the backing over the Cupid's bow. Check the resting lip in both profiles.
3. Keep one surface ID per fibre in the review renderer. Use the winning position in 3D to find the closest segment on that strand. Interpolate neighbouring tangents before lighting. Move a narrow highlight and a broader warm reflection with the turntable light. Strong highlights in isolation made the curls look wiry. Blend the reflection with colour from the four original masked hair charts, using the head coordinates for every turn. Reserve the obliques for visual comparison. A separate patch covers the crown.
4. Check for shifted pigment, gaps behind the ear and fine tips on intermediate turns. The 07 workbook has 5,601 individually identified fibres, including facial hair, and 457,490 hair-layer triangles. It is a high-detail neutral review. Game batching, animation and physical phone cost remain open.

### Comparison with 06

| Portrait | Shared RGB error 06 → 07 | Scalp overlap 06 → 07 |
| --- | ---: | ---: |
| Front | 17.57 → 16.94 | 83.1 → 83.7% |
| Right three-quarter | 22.65 → 22.57 | 78.8 → 77.8% |
| Right profile | 20.93 → 19.00 | 85.0 → 85.3% |
| Rear | 18.60 → 15.45 | 92.1 → 92.3% |
| Left profile | 21.87 → 20.04 | 78.5 → 79.1% |
| Left three-quarter | 22.25 → 22.14 | 68.0 → 68.6% |

All 14 views pooled gave 18.39 shared colour error, down from 18.91. Silhouette overlap dipped from 90.30% to 90.29%. The right three-quarter inner hairline error increased from 11.50 to 12.50 px and paired columns fell from 200 to 190. The left profile error still exceeds 37 px. Look especially at the sideburn shape and at the transition from ear to scalp.

The 748 new roots tested below the hair bed in the corresponding depth projections. Single-sample 490 × 468 head renders at 15° intervals still show disconnected small groups of pixels in all 24 views. The largest group outside the main silhouette measured 31 pixels, compared with 33 in 06. This checks sampling at one scale. It does not prove continuous coverage. Inspect the fine samples and the profile eye opening before considering the neutral approved.

### Rebuild 07

Use the environment described below for 03. Keep the original 06 for the comparison. The 07 pin prefix is `4aa322f5aea0397b`.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work=$(mktemp -d)
site="$work/marr-neutral-07"
node scripts/play/review-marr.mjs "$ROOK_DONOR" "$site" --locks
node scripts/play/marr-audit.mjs "$site" "$reviews/marr-neutral-06" "$work/report.json" "$task" --compare
cmp "$work/report.json" docs/art-reference/hearth/marr-07-audit.json
MARR_REVIEW="$site" node --test tests/marr*.test.mjs tests/cast-gallery.test.mjs tests/rook-layers-notes.test.mjs tests/hair-coverage.test.mjs
~~~

To reopen the original review, run `node scripts/play/serve-layers.mjs "$reviews/marr-neutral-07" 9106`. Two builds matched both pages, joints, OBJ files and audit byte for byte. Rebuilding 06 also matched its viewer, joints and OBJ files.

## Study 06 · hands and rolled sleeves

[Compare twelve crops](http://127.0.0.1:9105/check.html#hands) · [Pin the right hand](http://127.0.0.1:9105/?view=body-3&focus=right&outfit=all&skin) · [Left palm](http://127.0.0.1:9105/?view=body-2&focus=left&outfit=all&skin) · [Review notes](http://127.0.0.1:9105/notes) · [Audit](art-reference/hearth/marr-06-audit.json)

Compare the gap beside the thumb, the curl of the fingers, wrist width and the depth below each rolled cuff. **Show study 05** changes the comparison. Selecting a crop always opens 06. Turn the hand toward you, disable Materials to check shape, then hide Waistcoat & apron to see the space between thumb and cloth. Each version keeps its own notes.

### How this fit was made

1. Project the 05 hand joints in every standing and rear camera. Keep each side separate. Use the four knuckle roots to estimate the hand's translation, then inspect the remaining offsets down each finger. Check the forearm contour in horizontal slices between the roll and wrist. The profiles needed about 15–22 mm of additional depth in the upper forearm while the front needed little added width. The rear paintings place the wrists higher. Preserve one neutral arm rather than moving it per view.
2. [Marr's hand fit](../scripts/play/marr-hands.mjs) records each forearm section and the fitted joint offsets. Reorient each segment about its own joint, change length along its axis and blend using the original anatomical weights. Update rest joints and the surface together. Subdivide the hands and forearms locally, splitting the adjoining triangles at the transition. Retain the original vertex numbers. The added points are for neutral review and do not yet have animation weights.
3. Check the **exported** triangles. One early pass looked clear of the apron but still had finger intersections. Spread the knuckles in depth and open the thumb from the root. The final check found no strict crossings between nonadjacent hand faces. A separate conservative box test required at least 4 mm of separation between tested hand and garment triangles. These checks exclude coplanar self-contact and establish nothing about moving hands.
4. Sample Marr's own isolated forearm chart along multiple directions in the model. Locate the nail, cuticle, knuckle folds and tendon shadows relative to the fitted axes in the neutral. The nails here are a surface finish. Fit the shirt to the new forearm, then add the compression ridges outside that surface. The eased cuff has a separate overlap, return, welt and topstitch. Reducing the shoulder cap slightly hurt the close portraits, so 06 keeps the 05 cap.

### What changed

The native errors are mean distances to detected finger joints in each sheet's own pixels. The wrist is excluded. A centred score subtracts the translation at the four knuckles, without fitting scale or rotation. Missing detections are absent from the averages. The rear sheet has nearly twice the pixel density of the standing sheet.

| Sheet | Observed points | Absolute 05 → 06 | Centred 05 → 06 |
| --- | ---: | ---: | ---: |
| Standing | 200 | 5.35 → 3.57 | 3.70 → 3.24 |
| Rear obliques | 60 | 30.02 → 31.80 | 9.94 → 10.02 |

The front improved on both hands. Check both hands on body-4 and the left on body-6, where the absolute error rose. The largest discrepancy was the right hand in rear-2, largely concealed in the model. Check the thumb angle, taper at the tips, repeated skin grain and how much the cuffs flare in back. Pooled silhouette overlap rose from 90.26% to 90.30%. Shared colour error rose from 18.82 to 18.91. The first rear outline lost 0.31 percentage points. No exposed core, leg or trouser-through-apron samples were found in the eight standing and rear cameras with or without equipment. These remain review measurements.

### Rebuild 06

Use the environment described below for 03. Set `task` to the installed face landmarker and keep the original 05 folder for the comparison. The 06 pin prefix is `164db76902d58620`.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work=$(mktemp -d)
site="$work/marr-neutral-06"
node scripts/play/review-marr.mjs "$ROOK_DONOR" "$site" --hands
node scripts/play/marr-audit.mjs "$site" "$reviews/marr-neutral-05" "$work/report.json" "$task" --compare
cmp "$work/report.json" docs/art-reference/hearth/marr-06-audit.json
MARR_REVIEW="$site" node --test tests/marr*.test.mjs tests/cast-gallery.test.mjs tests/rook-layers-notes.test.mjs tests/hair-coverage.test.mjs
~~~

To reopen the original review, run `node scripts/play/serve-layers.mjs "$reviews/marr-neutral-06" 9105`. Two builds matched both HTML pages, joints, all three OBJ files and the audit byte for byte. The 05 viewer, joints and OBJ files also reproduced exactly.

## Study 05 · neck, collar and shoulders

[Six comparisons](http://127.0.0.1:9104/check.html#collar) · [Turn and pin](http://127.0.0.1:9104/?view=face-2&focus=collar&outfit=all&skin) · [Nape](http://127.0.0.1:9104/?view=face-4&focus=collar&outfit=all&skin) · [Standing](http://127.0.0.1:9104/check.html#body) · [Audit](art-reference/hearth/marr-05-audit.json)

Select **Show study 04** to compare the cut of the shirt. Selecting a pair opens 05. **Neck & collar** is available on all six portraits. Switch off Equipment to see the buttonholes, then switch off Waistcoat & apron to inspect the shirt back. The former review remains on 9103. Each version has its own pin file.

**Construction**

- Trace the two shirt points in the front painting. Triangulate depth from the profiles and the height of the stand from the rear. Use cross sections from the front opening to the centre back, each defining the free edge, crest and inside return. The roll, two facings, seam returns, topstitch and shirt points follow the same cut. The waistcoat turns under it. Derive the shoulder join from the fitted waistcoat surface so its threads end under the collar.
- Check the shoulder slope in front, profile and at standing distance. Carry the underlying body, rest joints and clothing through the same local correction. Ease the fitted shirt over the right shoulder blade. Preserve the body surface under it. A view down the open front originally exposed the far sleeve. Fold the placket back to the chest and continue its lining up the collar.
- Use separate dished, threaded buttons. Retain the slit and binding on the cloth when hiding the fastenings. Crop skin from the three exposed neck areas, erode the masks, then pad the charts before filtering. Contact shading follows the visible layers. It still approximates the shadow inside the collar.
- Test the real rounded meshes every five degrees, in shirt and waistcoat configurations. Count exposed skin in the expected covered regions and background in the central neck column. This catches lining gaps that are hard to spot in a front portrait. The turn is a visibility test, with no claim of collision-free motion.

**Comparison on the same cameras**

The six fixed rectangles are in `collarCrops`. For the last column each missing or excess pixel costs 255 levels per channel before averaging over the union. The middle column compares only pixels shared by art and model. Lower is better.

| Neckline crop | Shared RGB error 04 → 05 | Error with gaps 04 → 05 |
| --- | ---: | ---: |
| Front | 23.67 → 17.03 | 29.60 → 21.10 |
| Right oblique | 23.90 → 22.58 | 32.47 → 29.42 |
| Right profile | 25.39 → 24.26 | 45.46 → 34.71 |
| Nape | 15.94 → 17.92 | 29.09 → 27.17 |
| Left profile | 23.88 → 24.37 | 43.67 → 38.51 |
| Left oblique | 22.96 → 22.11 | 30.83 → 27.43 |

All six portraits improved in silhouette overlap. The eight standing silhouettes declined by 0.11–0.45 percentage points, with the largest loss on the left profile. Across all 14 views, pooled overlap rose from 89.83% to 90.26% and shared channel error fell from 18.98 to 18.82. The higher nape and left profile colour errors need attention. Compare the back hem of the collar, which still rises unevenly at the shoulder, the wide dark facing in the obliques, the shoulder seam and the sleeve join. Recheck the standing shoulders before changing the arms. Keep the remaining facial and hand work on the list. Neutral study only.

### Rebuild 05

Use the same environment as 03 below and the frozen 04 folder as baseline. The comparison requires the 04 camera and mesh hashes. Pin namespace `5ae04790f51069af` belongs to 05.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work=$(mktemp -d)
site="$work/marr-neutral-05"
node scripts/play/review-marr.mjs "$ROOK_DONOR" "$site" --collar
node scripts/play/marr-audit.mjs "$site" "$reviews/marr-neutral-04" "$work/report.json" "$task" --compare
cmp "$work/report.json" docs/art-reference/hearth/marr-05-audit.json
MARR_REVIEW="$site" node --test tests/marr*.test.mjs tests/cast-gallery.test.mjs tests/rook-layers-notes.test.mjs tests/hair-coverage.test.mjs
~~~

To reopen the existing study use `node scripts/play/serve-layers.mjs "$reviews/marr-neutral-05" 9104`. Two independent exports matched byte for byte for both pages, joints, all three OBJ files and the audit. The older 03 and 04 builders reproduced their viewer, joints and OBJ files exactly.

## Study 04 · curls, facial hair, lids and bridge

[Six close comparisons](http://127.0.0.1:9103/check.html#hair) · [All portraits](http://127.0.0.1:9103/check.html#face) · [Intermediate turns](http://127.0.0.1:9103/check.html#turns) · [Layers](http://127.0.0.1:9103/check.html#layers) · [Leave a pin](http://127.0.0.1:9103/?view=face-1&outfit=all&skin) · [Audit](art-reference/hearth/marr-04-audit.json)

Select **Show study 03** to swap the model beside the same painting. The enlarged comparisons render both models with four subpixel samples per output pixel. The full views and all scores use native sampling. Selecting a comparison opens 04 for notes even when 03 is visible. Pin namespace `80184c48de08fcde` belongs only to 04.

**What changed**

- Both side traces placed the bridge ahead of the old mesh. Adjust the depth along the midline and turn it back at the upper lip. Seat the eyes farther into the head, keep the eyeballs rigid and wrap the lids. Use a separate skin-only patch from each profile beside the nose. Check that a nostril never repeats on the cheek.
- Replace the solid brow and moustache shapes with narrow recessed roots and 1,130 curved fibres. Query depth from the adjusted skin. Tips may hang over the mouth. Avoid sampling through the lip opening. Vary the sweep, length, taper and grey fraction across each arch.
- Grow the outer curls in the moving coordinate frame of Marr's own 03 locks. Reserve room inside the silhouette for the tips. Trace each temple independently from the ear to the forehead. Shifting strands backward also required moving them outward over the skull. A larger depth change exposed scalp through the hair above the forehead and was discarded.
- **Fine hair** uses linear-light filtering of four samples per pixel at rest. Dragging, 3D outline checks and buffers above 1.5 million pixels use native samples. Compare the close crops for a consistent view on high-density screens. The workbook has 369,866 hair triangles across 59 meshes, including facial hair, out of 649,268 triangles overall. It needs a separate performance pass before any in-game use.

**Measurement and limitations**

The painted hair mask and the visible hair surface overlap more in every portrait. The largest gain is in the right profile. The inner edge measurement below omits columns where the transition could not be found. Fewer columns paired in every view, so keep inspecting the actual images.

| Portrait | Scalp overlap 03 → 04 | Mean paired edge gap in px | Paired columns 03 → 04 |
| --- | ---: | ---: | ---: |
| Front | 81.31 → 83.14% | 9.56 → 8.05 | 217 → 189 of 247 |
| Right oblique | 78.00 → 78.65% | 15.62 → 12.56 | 234 → 202 of 249 |
| Right profile | 79.95 → 85.01% | 41.84 → 24.66 | 196 → 170 of 206 |
| Back | 91.15 → 92.54% | 16.74 → 10.69 | 166 → 162 of 245 |
| Left profile | 75.04 → 78.80% | 53.38 → 35.67 | 214 → 190 of 219 |
| Left oblique | 63.63 → 68.00% | 22.91 → 12.86 | 224 → 201 of 239 |

Across 14 unchanged cameras and masks, pooled silhouette overlap moved from 89.81% to 89.83%. Mean absolute channel error on shared pixels fell from 19.22 to 18.98. Facial landmark gaps changed from 2.16 to 2.24 px front, 2.96 to 2.67 px right oblique and 5.38 to 5.75 px left oblique. The frontal nose and left oblique still need work. In profile the iris reads as a thin vertical edge. The moustache tips line up too neatly, the temple still lacks depth, and the nape edge and area above the ear need breaking up. The standing fit, hands and collar remain open. Neutral review only.

### Rebuild 04

Use the 03 instructions below to make the baseline if needed. Keep the original sheets and the pinned renderer. Choose a new folder each time.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work=$(mktemp -d)
site="$work/marr-neutral-04"
node scripts/play/review-marr.mjs "$ROOK_DONOR" "$site" --groom
node scripts/play/marr-audit.mjs "$site" "$reviews/marr-neutral-03" "$work/report.json" "$task" --compare
cmp "$work/report.json" docs/art-reference/hearth/marr-04-audit.json
MARR_REVIEW="$site" node --test tests/marr*.test.mjs tests/cast-gallery.test.mjs tests/rook-layers-notes.test.mjs tests/hair-coverage.test.mjs
~~~

Reopen the existing 04 export with `node scripts/play/serve-layers.mjs "$reviews/marr-neutral-04" 9103`. Leave the 03 export on 9101.

## Study 03 · anatomy and wardrobe pilot

[Paintings and model](http://127.0.0.1:9101/check.html) · [Turns](http://127.0.0.1:9101/check.html#turns) · [Individual layers](http://127.0.0.1:9101/check.html#layers) · [Pin the portrait](http://127.0.0.1:9101/?view=face-1&outfit=all&skin) · [Inspect the left hand](http://127.0.0.1:9101/?view=body-6&focus=left&outfit=all&skin) · [Notes](http://127.0.0.1:9101/notes) · [Audit](art-reference/hearth/marr-03-audit.json) · [Original gallery 02](http://127.0.0.1:9062/?view=face-1&outfit=all&skin)

**Ready for neutral review. Likeness and material quality remain open.** This pilot built the arrivals bartender independently from [his own three sheets](art-reference/hearth/marr-01/reference.json). The frozen gallery on 9062 is the comparison. All 14 outlines improved. Pooled intersection over union increased from **82.22% to 89.81%**. Mean absolute RGB error rose from **18.99 to 19.22** levels per channel across shared foreground pixels. In particular, both profiles and the straight front and back standing views lost colour accuracy.

Use the comparison slider at 0%, 50% and 100% to separate the painting, overlap and rendered surface. **Show gallery 02** changes the right image to the earlier mesh. Selecting a pair always opens 03 for pinning. Turn the model, switch off Hair, then toggle Materials to separate shape from colour. Study 03 starts with pin namespace `8929d93d8654a648`. Both 03 and 02 had empty note lists before and after the checks.

### How this fit was made

The lead registered the cameras, checked the masks and materials, integrated the two specialists’ work and inspected the results. The anatomy specialist fitted a continuous CC0 MPFB donor and separate eyes, curls, brows and moustache. The wardrobe specialist measured the shirt, waistcoat, apron, trousers, boots and fittings over the fixed body. Their cross-review caught the open collar, exposed waist, sleeve joins, detached curls, eyelid openings and repeated swatches. The lead checked the new clothing against the fixed body again. No earlier character’s fitted geometry or textures enter this study.

- **Frame.** Use `prepareCast` and its measured joint solve in 1743 mm working coordinates. Export meshes, measured joints (`xyz`) and fitted rest positions (`rest`) at the 1767/1743 stature ratio. The front portrait uses 1.605 px/mm with pupils near row 191, lip split at 295, chin at 359 and ear opening near row 227. The front waistcoat buttons run from row 198 to 294 on the 724 px standing sheet. The apron ends around row 513. Standing camera offsets, scales and yaw were checked by sweeping the projected horizontal spans and comparing the floor and crown. The final registered values are in `marr-cameras.mjs`. The rear paintings turn the heads farther than the bodies. Keep a single neutral mesh.
- **Observations.** The sheets show a middle-aged man with olive skin, deep-set brown eyes, forehead creases, a mole on his right cheek, short dark curls greying at the temples and a dark moustache. No distinct part, earring, carried object or dominant hand is established. Preserve the source observations. Fill segmentation holes inside the back apron and hair, reconnect two partial shirt shoulders and open the gap between the boots in rear 2. The JSON includes the original-mask results for changed crops.
- **Construction.** Section the trunk and arms inside the measured sleeves, then fit the eye sockets, jaw, nose and pinnae. Keep the curl bed, overlapping locks, short temple and nape strands and facial hair removable. Cut the shirt stand, returns and placket, rolled cuffs with linings, vest panels and three welts. Fit five waistcoat and two shirt buttons plus the rear adjuster independently. The dark work apron wraps behind both legs. The front sheet and written brief agree on a left knot. The two rear paintings disagree, each showing the tie on the nearer side. Use Marr’s left throughout. The feet have separate uppers, laces, soles and heels.
- **Colour.** Trace the scalp boundary and exclude eyes, brows and whiskers from the underlying face. Erode the source islands before padding every tap. Blend front, side and back charts using rest coordinates. A cheek average fills hidden scalp areas where repeated patches previously formed a grid. The same fixed material coordinates apply during free turns. Clothing uses interior swatches, including the high-resolution rear shirt, vest weave, scratched apron, trousers and leather. The neutral sheet lighting still affects colour. The eyes and small seams use separate procedural colours. The OBJ files contain geometry only.

### Comparison at native crop size

The same corrected contours were used for both frozen renders. IoU is total shared subject pixels divided by their union. RGB is the absolute channel error on each render's overlap with the painting. The final column gives a different diagnostic for each set of crops. Standing and rear values are mean projected errors at visible, sufficiently confident joints. Portrait values use 46 MediaPipe landmarks in the rendered face compared with the painting. Strict profiles conceal half the face. The back hides it entirely.

| Crop | IoU 02 → 03 (%) | RGB 02 → 03 | Points (px) | Visible detail and limits |
| --- | ---: | ---: | ---: | --- |
| Body 1 | 88.38 → 94.75 | 9.59 → 17.45 | 5.76 | Both hands, five buttons, three welts and left knot. Sleeve creases too soft. |
| Body 2 | 85.29 → 89.65 | 18.21 → 18.83 | 11.99 | Right cuff, foreshortened tie, bright shirt visible at the armhole. |
| Body 3 | 82.85 → 92.15 | 19.63 → 19.76 | 8.25 | Right fingers and shoulder. Left hand hidden and undetected. |
| Body 4 | 88.87 → 93.81 | 8.94 → 14.78 | 9.30 | Back strap, central seam, heels. Front details hidden. |
| Body 5 | 89.17 → 91.78 | 19.30 → 19.39 | 8.82 | Left hand beside the apron. Right hand hidden and undetected. |
| Body 6 | 84.18 → 89.97 | 21.03 → 18.92 | 6.14 | Knot and long tails. Thumb and index partly overlap. |
| Face 1 | 85.80 → 92.47 | 17.86 → 19.25 | 2.16 | Mole, eyes, moustache and shirt opening. Brow and fringe edges too crisp. |
| Face 2 | 80.57 → 94.18 | 27.84 → 24.15 | 2.96 | Right ear, temple and cheek. Far eye centre too close to near eye. |
| Face 3 | 84.89 → 91.00 | 15.51 → 22.39 | — | Right ear and mole. Temple and lobe meet at a sharp angle. |
| Face 4 | 77.26 → 91.96 | 29.28 → 17.03 | — | Lower nape and ears. Too little neck between curls and collar. |
| Face 5 | 82.50 → 92.81 | 14.63 → 22.46 | — | Left temple and ear. Sideburn comes to a long point. |
| Face 6 | 81.42 → 90.28 | 27.76 → 23.38 | 5.38 | Left ear and cheek. Largest measured facial errors. |
| Rear 1 | 78.62 → 85.59 | 18.28 → 16.97 | 19.40 | Right arm and buckle. Left hand undetected. Inconsistent knot and head turn. |
| Rear 2 | 79.97 → 85.56 | 17.78 → 17.87 | 19.74 | Left arm and knot. Both hands detected. Heel separation and head turn differ. |

All 14 paintings informed the study. Eight additional portrait angles and one standing turn check continuity only. The face landmark wrapper reads the supplied pixels, observations and pinned detector task. It uses no previous actor model.

The internal masks cover the first 345 portrait rows. The exposed area includes the eyes and facial hair inside the face outline. In the back view it contains only visible neck and ears. The edge measure looks down each column for the first three consecutive head pixels preceded by at least two scalp pixels. Counts show paired columns over painted columns. Profiles can switch from the top of the ear to the sideburn or nape as the first crossing. Inspect those edges separately before using the large errors to move vertices.

| Portrait | Scalp IoU (%) | Exposed area IoU (%) | Paired columns | Mean vertical edge error (px) |
| --- | ---: | ---: | ---: | ---: |
| Front | 81.31 | 92.55 | 217/247 | 9.6 |
| Right oblique | 78.00 | 89.45 | 234/249 | 15.6 |
| Right profile | 79.95 | 78.03 | 196/206 | 41.8 |
| Back | 91.15 | 42.48 | 166/245 | 16.7 |
| Left profile | 75.04 | 72.25 | 214/219 | 53.4 |
| Left oblique | 63.63 | 84.76 | 224/239 | 22.9 |

### What to check next

1. **Expression.** The eyes still look fixed. Refit both pupils, upper lid arcs and eyelid depth together. The observed and modeled pupil separations are 92.98/93.28 px in front, 82.43/76.90 px in Face 2 and 77.38/80.50 px in Face 6. Check that a correction preserves the bridge and visible ear. At high zoom inspect the thin bright line between the lips.
2. **Hair.** The solid support shows beneath the tapered eyebrow and moustache hairs. Recess the support at the edges, break up the upper lip outline and inspect the roots without the colour map. Round the triangular sideburns, separate curls from the temple skin and thin the nape. Check the bare scalp and forehead for smooth patches and stray brow pigment. Keep the 24-turn connected-component check and add separate traces at the ear and sideburn.
3. **Wardrobe and hands.** Give the collar a longer pointed return over the shirt and more distinct shading beneath the fold. Trace the upper sleeve against the front and back armholes to reduce waviness. Sharpen the rolled sleeve creases and tie knot. Add finger and nail detail and investigate the apparent left thumb overlap. Check wrist, cloth and pocket intersections in 3D before posing.
4. **Process changes for the guide.** Agree on the original versus fitted joint fields and the frozen body height range before splitting work. Decide which image resolves a mirrored accessory. Check for clipping with the outer garment removed as well as with equipment disabled. Inspect scalp padding in the bare render. Add a 360° curl connectivity test, an eyelid coverage test and separate profile boundary probes. Require every source sheet used by the finish to load inside the exported viewer, including the rear sheet. Compare prior renders under the same corrected masks and distinguish the source images used for fit from fresh validation art.

### Reproduce and verify

Use Node 22, ffmpeg, the [local CC0 donor and fitting environment](REFERENCE-FITTING.md#rebuild-the-offline-review), the pinned MediaPipe task and the original frozen gallery 02 Marr folder. The exporter and audit refuse to replace existing work. For a fresh rebuild use a new directory and an unused loopback port.

~~~sh
export ROOK_DONOR=/path/to/MPFB ROOK_PYTHON=/path/to/env/bin/python
task=/path/to/face_landmarker.task
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work=$(mktemp -d)
site="$work/marr-neutral-03"
node scripts/play/review-marr.mjs "$ROOK_DONOR" "$site"
node scripts/play/marr-audit.mjs "$site" "$reviews/neutral-cast-02/marr" "$work/report.json" "$task" --compare
cmp "$work/report.json" docs/art-reference/hearth/marr-03-audit.json
MARR_REVIEW="$site" node --test tests/marr*.test.mjs tests/rook-layers-notes.test.mjs
node scripts/play/serve-layers.mjs "$site" 9113
~~~

To reopen the frozen pilot after its server stops, use `node scripts/play/serve-layers.mjs "$reviews/marr-neutral-03" 9101`.

The final 11 tests passed with both donor and review set. A second build reproduced the page, three OBJ files, joint measurements and audit byte for byte. The 24 head renders at 15° intervals had no disconnected silhouette. Twelve standing rotations were checked twice without equipment, with and without waistcoat and apron. The eight native standing views had no detected exposed trunk, leg or trouser pixels in the audited regions with equipment on or off. These are visibility checks in one rest pose. No full contact solve or motion test was performed.

The frozen renderer produced all native crops, the intermediate turns, layer comparisons and magnified checks of eyes, mouth, cuffs, hands, seam, buckle, knot and boots. The exported script ran in a Node VM with a simulated DOM and real rasterizer, including 0/50/100% overlay state, gallery toggle, turn, reset, close-ups and an isolated in-memory pin. Loopback served the comparison and notes. Live browser layout and pointing remain unverified because both headless browsers aborted and the in-app browser host was unavailable. No pose, gameplay integration or rollout to other actors is approved by this review.
