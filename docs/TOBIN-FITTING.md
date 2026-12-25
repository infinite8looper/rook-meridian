# Tobin · Service door

[Dressed study and pins](TOBIN-STANDING.md) · [Hand, nail and neck materials](TOBIN-HANDS.md)

## Leather apron and calipers 07

[Compare the eight paintings](http://127.0.0.1:9127/) · [Turn the apron](http://127.0.0.1:9127/#angles) · [Measurements](art-reference/hearth/tobin-apron-07.json)

The blue areas show the fixed body in this construction view. Use [09](http://127.0.0.1:9133/) for the dressed figure. Check the low edge near the thumbs, the tool in its pouch and the two ends of the waist tie from behind.

### Construction

- Fit the [hide](../scripts/play/tobin-apron.mjs) to sections of the dressed torso and legs in millimetres from the floor. The bib narrows to the straps. The skirt wraps past the sides of the legs. The side cutaway clears the long shirt tail and draws in at each thumb. Give each leather surface an underside and join its free edges.
- Follow the shoulders with [crossed braces](../scripts/play/tobin-apron-details.mjs), using the keeper and two buckles to align the front and back. Fit the belt ends to the rear waist rivets. Build the [bow](../scripts/play/tobin-bow.mjs) as folded strips with two hanging ends. The hidden path inside the knot is inferred. Check where the belt emerges from under it.
- Fit [five metal parts](../scripts/play/tobin-calipers.mjs) into the raised pouch before closing its sides. The brass fittings, stitched edges, two lap pockets and tab over the centre seam have separate geometry. Sample [ten patches](../scripts/play/tobin-leather.mjs) from Tobin’s paintings, including separate left and right pocket faces, worn side panels and strap grain. Keep metal out of the leather samples.

### Results and review

The 181 pieces contain 340,540 triangles. On the rounded mesh the tool vertices sit 2.80–9.20 mm forward of the bib at the same horizontal and vertical coordinates. Checks cover tool against leather, the apron against the body and clothing, and each piece against itself. Stitches, fasteners and attached trims overlap their supports. The reverse render found eight uncovered samples at 120° and six at 240°, all at the open backs of the two breast rivets. Recess those caps or close their backs in the next revision.

The mean silhouette error from 1290 to 520 mm above the floor is 1.74 px in the front view and 2.80 px in the back. The larger rear crops give 11.56 and 14.37 px. Those measurements include the sleeves and hands. The buckles, tool, centre rivet, keeper and knot project within six pixels of the measured marks in body-1 and body-4. In rear-1 the keeper, knot and rivets differ by 24–38 px, mostly horizontally. The same camera fits the whole figure. Recheck the apparent centre of the back before moving the tie.

### Rebuild 07

Use the environment from 06 and a fresh output folder. The local archive is `$HOME/Library/Application Support/Rook Meridian/Reviews/tobin-apron-07`.

```sh
out=$(mktemp -d)
node scripts/play/tobin-apron-audit.mjs "$ROOK_DONOR" "$out/report.json" "$out/index.html"
cmp "$out/report.json" docs/art-reference/hearth/tobin-apron-07.json
TOBIN_APRON="$out" node --test tests/tobin-apron.test.mjs
node scripts/play/tobin-apron-audit.mjs serve "$out"
```

## Trousers and work boots 06

[Compare the eight paintings](http://127.0.0.1:9124/) · [Turn through 24 angles](http://127.0.0.1:9124/#angles) · [Measurements](art-reference/hearth/tobin-lower-06.json)

Use **Enlarge** on the side views and compare where the knee bends, the folds above the ankles, the turn-up angle and the toe. The blue hands are still the 04 form. The 05 shirt is unchanged. The painting shows an apron over the trousers. This read-only study leaves it off to expose the fit at the hip.

### Geometry and material

- Measure the 04 leg and foot sections and the available room below the 05 shirt in the same frame. The original waist crossed the shirt at the right hip and near the top edge. Narrow the right depth profile where those layers approach. Check the entire rounded waist against the shirt, including its returns. The waist and inner rise under the apron are estimates.
- Cut a [single trouser surface](../scripts/play/tobin-lower.mjs) through both knees into the seat, keeping the sloping openings. Form the two stacked ankle folds, diagonal knee creases and a loose leg over the calf. Track the [outer seam](../scripts/play/tobin-lower-details.mjs) on the finished cloth and continue it onto the turned cuff. The side rows in body-3 follow approximately (181,508), (170,551), (167,615) and (169,657). The apron hides the fly. The paintings give no clear evidence for extra patch pockets.
- Fit [each boot](../scripts/play/tobin-boots.mjs) to its own stance with the top inside the trouser turn-up, the shaft following the ankle and the front wider across the toes. The heel block, curved counter, heel tape, upper, tongue, eyelet facings, crossing laces, raised toe cap, midsole, welt and lugs are geometry. The four eyelet rows and tread underside are inferred. Check the true side views for the lifted toes and relief under the arch.
- The [13 pigment samples](../scripts/play/tobin-lower-pigment.mjs) come from Tobin's 01 body and rear cells. Keep the two calves, quarters, sole sidewalls, toe highlights and knee dust distinct. An early periodic wear mask produced a grid of spots on the knee. Use irregular noise in three frequency bands on the resting form. Reduce the variation on the uppers so the worn counter and toe stand out. The earlier shirt uses the same sampling function and keeps its own atlas.
- Compare each turn with a second render of the reversed faces. Small openings behind the raised seams, inside the turn-ups and at the ends of thread and lace tubes admitted the background. Return each edge to its panel and cap the open thread ends. Recheck individual meshes after rounding.

### Results and review

The 174 lower pieces contain 390,614 triangles at review resolution. Tests find no strict self-crossings within each piece, no strict crossings against the skin or hands, and none between shirt and trousers or boot and trouser. Individual trims meet or overlap within a garment. Both heel and forefoot tread reach the floor. No missing reverse pixels or exposed skin in the tested interior in 24 angles. The visible-skin window is below 701 mm and within 194 mm of the centreline. Posed clearance remains untested.

Mean outer-edge distances between 652 and 30 mm in native pixels include the apron edges where present. The two rear cells have higher resolution. The larger toe boxes, different fold angles, opening between the boots in the rear views and the cuff heights still merit comparison. Changing the camera separately for shoes would hide the offset relative to the head and hands.

| Front | Back | Right profile | Left profile | Right oblique | Left oblique | Rear right | Rear left |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4.08 | 5.81 | 5.29 | 5.38 | 3.23 | 3.92 | 9.02 | 11.95 |

### Rebuild 06

Use the same donor and Python environment as 04, Node 22 and FFmpeg. The saved archive is `$HOME/Library/Application Support/Rook Meridian/Reviews/tobin-lower-06`. Keep rebuilds in a fresh directory.

```sh
work=$(mktemp -d)
export TOBIN_LOWER="$work/tobin-lower-06"
mkdir "$TOBIN_LOWER"
node scripts/play/tobin-lower-audit.mjs "$ROOK_DONOR" "$work/06.json" "$TOBIN_LOWER/index.html"
cmp "$work/06.json" docs/art-reference/hearth/tobin-lower-06.json
node --test tests/tobin-lower.test.mjs
node scripts/play/tobin-lower-audit.mjs serve "$TOBIN_LOWER"
```

## Work shirt 05

[Eight painted comparisons](http://127.0.0.1:9121/) · [Turn the shirt](http://127.0.0.1:9121/#angles) · [Measurements](art-reference/hearth/tobin-shirt-05.json)

Start at the front with **Overlay** off. The blue areas show the body from 04. Check the shirt under the chin, at the shoulders and where the rolls meet the arms. Switch to **Enlarge**, drag **Model** to fade between the shirt and painting and compare both profiles. **Previous cameras** changes the projection while keeping the 04 shape. The turn below the comparisons is independent. This sheet is read-only. Use the view ID or angle for feedback.

### Making the pattern

- Measure chest depth in both profiles, sleeve span in front and back, cuff slope and the lower edge in the rear views. Use [cross sections in mm](../scripts/play/tobin-shirt.mjs) to drape a separate surface over the fixed stance. Keep the apron and straps out of it. The paintings show only the top fasteners and the outer edges of the two chest pockets. The details covered by the bib are estimates.
- Start with four openings. Blend the upper arm into the shoulder and ease the underarm above the elbow. Five pinched vertices and small bridges between the sleeve and the side seam survived the first clearance checks. Widening the blend near 1175 mm resolved them. Check connected triangles, neighbouring faces at each vertex, the four edge loops and Euler characteristic −2 together.
- Construct the [collar, pockets, buttons and stitched returns](../scripts/play/tobin-tailoring.mjs) on the shirt itself. Roll the sleeve over a sloping cut, fit the spread collar around the neck and turn the facing edges back toward the chest. Cut both thread paths along the entire curved tail. A dark reverse face on the collar, neck, sleeves and tail closes the underside where the outer surface is culled. These are two-sided pieces of cloth. Some trims and folds intentionally meet or overlap.
- [Eight material samples](../scripts/play/tobin-denim.mjs) come from Tobin's own rear and portrait sheets. Each sleeve and pale reverse has its own sample. Rectify the quadrilaterals in cell coordinates, preserve the variation about the local mean and combine with cloth grain and seam wear in resting coordinates. Avoid sampling the apron or using his forearm for the cuff. Other characters supply no pigment.
- The first profile looked solid but the turn revealed large holes behind the neck and cuffs at 60° and 300°. Check against a second silhouette pass that draws both sides of the shell. This also catches a missing inside face when the background would be visible rather than blue skin. Inspect the tips separately since the collar extends outside the shirt.

### Evidence and limits

The development mesh has 119 parts and 407,665 triangles including lining and stitching. At 0.001 mm precision the individual parts have no strict self-crossings and no strict intersections with the body. The 24 views found no missing shell pixels or exposed skin in the tested interior between the vents, cuffs and neck. The skin test covers 836–1370 mm centrally and 1096–1370 mm across the full width. It does not test every pair of trims, free edges, posed elbows or cloth movement.

Mean absolute outer-edge error between 1385 and 1089 mm in each source cell follows. This includes both arms. Native pixels on the larger rear sheet are a different scale.

| Front | Back | Right profile | Left profile | Right oblique | Left oblique | Rear right | Rear left |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2.86 | 3.96 | 2.53 | 2.55 | 6.47 | 3.28 | 16.40 | 20.75 |

Look especially at the broad neck, softly shaded back folds, straight rolled cuffs and the rear silhouettes. The mean absolute width differences on the rear sheet are 30.54 and 41.28 px. The turn uses a single shape at every angle. Preserve the discrepancy for the dressed comparison. The trousers, boots, apron, straps, tools and final exposed skin still need fitting.

### Rebuild 05

Use Node 22, FFmpeg and the same verified donor and Python environment as 04. Keep the archived page separate from the scratch export.

```sh
work=$(mktemp -d)
export TOBIN_SHIRT="$work/tobin-shirt-05"
mkdir "$TOBIN_SHIRT"
node scripts/play/tobin-shirt-audit.mjs "$ROOK_DONOR" "$work/05.json" "$TOBIN_SHIRT/index.html"
cmp "$work/05.json" docs/art-reference/hearth/tobin-shirt-05.json
node --test tests/tobin-shirt.test.mjs
node scripts/play/tobin-shirt-audit.mjs serve "$TOBIN_SHIRT"
```

The local archive is `$HOME/Library/Application Support/Rook Meridian/Reviews/tobin-shirt-05`. The server checks the page digest before serving on 127.0.0.1 port 9121.

## Standing 04

[Eight views](http://127.0.0.1:9118/) · [Hands](http://127.0.0.1:9118/#hands) · [Shoulders](http://127.0.0.1:9118/#shoulders) · [Feet](http://127.0.0.1:9118/#feet) · [Audit](art-reference/hearth/tobin-stance-04.json)

This read-only view places the fitted body inside the painted clothes. Select a view to enlarge it. Switch on **Landmarks** to see where projected points land relative to the detections. Use **Initial body** and **Prior cameras** together to reproduce the starting fit. Clear either one to see the effect of the other change alone.

### What changed

- Keep the rounded 03 head above 1480 mm identical, including 133,458 triangles. The earlier neck crop included shoulder slopes. The standing mesh moves 497 lateral shoulder vertices in that crop and keeps the central neck through 1445 mm fixed. Use the original globes and 7,509 hair, lash and stubble fibres.
- Measure the rolled cuffs against the elbow in profile, leave clearance beneath the apron and rotate the boot angles around the ankles. The first fit projected both calves behind the painted trouser legs. Moving them forward and turning the forefeet outward reduced the number of pixels outside the rear boot outlines from 878 and 861 to 679 and 642 in successive drafts. Front boot spill increased by one pixel.
- Adjust the digits from their own wrist and knuckle observations. Rotate each link to the target direction and restore the original length before placing the next joint. Use skin weights along each link. Ease only the small folds in the right thumb web and the two underarms before subdivision. Check the rounded skin and verify 30 segment lengths separately.
- The initial 285 strict crossings included 271 in the hands. The new count is zero across 75,436 tested triangles below the head seam. Shared vertices and coplanar contact are excluded. The nearest sampled hand and thigh vertices on each side are 23.59 and 18.62 mm apart. This check cannot establish apron or trouser clearance.
- The face and standing paintings differ in orientation. Register all eight standing cameras without changing the portraits. On the rear sheet the painted nose is roughly 20 pixels higher than the original projection. Raise the projected eye line by adjusting scale and level. The soles now leave more space for the boots. The front pose mean worsens from 3.70 to 4.00 px.

### Observed distances

Mean landmark error in native pixels. There are 60 pose and 200 finger marks on the main sheet, 22 pose and 40 finger marks on the larger rear cells. The far hand is missing from both rear detections. The two sets use different pixel scales.

| Cameras and body | Main pose | Main fingers | Rear pose | Rear fingers |
| --- | ---: | ---: | ---: | ---: |
| Prior cameras, initial body | 7.422 | 4.892 | 28.866 | 25.544 |
| Updated cameras, initial body | 5.938 | 4.607 | 21.315 | 15.758 |
| Prior cameras, fitted body | 7.769 | 4.645 | 30.249 | 28.906 |
| Updated cameras, fitted body | 6.160 | 3.559 | 21.586 | 17.092 |

The camera-only version fits the rear marks better. Keep the fitted version for its hand separation and improved main-sheet fingers. Inspect the far shoulders, ankle angles, the right hip in rear-1 and both near hands before tailoring. The nearest fingertip extends 14.0 and 10.8 px below the estimated bottom edge at row 806 of each rear cell. The next layers are his blue work shirt with rolled cuffs, trousers, boots, leather apron, ties, buckles and tools. All require separate geometry and material checks.

### Rebuild the stance

Use the Node and donor environment described below. To reproduce the comparison from the saved 03 study, start in a fresh folder.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export TOBIN_PORTRAIT="$reviews/tobin-portrait-03"
export TOBIN_STANCE="$work/tobin-stance-04"
node scripts/play/tobin-stance-review.mjs "$ROOK_DONOR" "$TOBIN_PORTRAIT" "$TOBIN_STANCE" "$work/stance.json"
cmp "$work/stance.json" docs/art-reference/hearth/tobin-stance-04.json
node --test tests/tobin-stance.test.mjs
```

Restart the archived sheet with `node scripts/play/tobin-stance-review.mjs serve "$reviews/tobin-stance-04"` when port 9118 is free. Two exports matched, and the index served on 9118 had the same digest.

## Portrait 03

[Compare the six portraits](http://127.0.0.1:9113/check.html#portrait) · [Close details](http://127.0.0.1:9113/check.html#detail) · [Turn and pin](http://127.0.0.1:9113/?view=face-1&focus=gaze) · [Notes](http://127.0.0.1:9113/notes)

The painting is on the left. Use **Overlay** and move the slider across the near ear, the lower eyelid and the outline behind the curls. **Show gallery 02** swaps in the first pass. Choose a pair to open 03. Use **Place pin** on either panel, type a note and save it. Notes belong to this exact study, starting with `1c897b659facce95`. A pin restores the turn, zoom and ten switches including Fine hair.

The model stops at the neck. Inspect the left temple, angular lids, dark crease beside the mouth and curls over both ears. The hair still forms some angular loops. The cropped throat lacks the shadow that the shirt will cast later. The face reads more severe than the reference, particularly at the inner brows.

### Method

1. Register the 512 px cells of [Tobin's sheets](art-reference/hearth/tobin-01/reference.json) independently. Use the eye line at 1604 mm in the 1743 mm fit and correct for roll. Preserve the stored detector output. Pick 15 midline features, the near iris, the outside corner of each eye and the mouth corners in profile. Use the front and corresponding profiles for depth. Record the visible iris separately from the recessed socket centre. Check the final eye poles on the rounded globes. Neither oblique supplies feature rays. Both were inspected during refinement.
2. Fit a continuous body first. Carry the auricle out along the connected ear surface, smoothing through the attachment over five passes. A spatial deformation alone pulled a second outline out of the skull. Subdivide around the brow, lids, cheekbone and jaw. Construct the creases beside the nose and chin in relief. Trim the workbook only after the body and hair are fitted.
3. Register isolated skin, lip, ear, neck and hair regions in rest coordinates. Cut out brows, eyes, lips and clothing before padding. A uniform synthetic pigment exposed a 2-pixel overlap at the hairline and an 18-pixel overlap at the ear. The regression test now requires disjoint source regions even where both materials accept the same colour. The eye shader uses each globe's own coordinates.
4. Fit the thinning crown and silver temples to the scalp. Seat roots against the radial surface and smooth the changes of direction near each ear. Place the upper lashes by tracing each vertical section to the first point where the lid covers the globe. Inspect all 7,509 fibres including stubble against the rounded export. The hair shadow follows the volume switch. Check the head with all hair hidden as well as the eight [intermediate turns](http://127.0.0.1:9113/check.html#turns).
5. The first shaded fit extended too far behind the head in both profiles. Shortening just the curls would have exposed the same long skull. Refit the crown and occiput against the two rear edges, restore neck depth separately and regrow the hair. Profile overlap rose from 86.2% and 83.1% in that draft to 93.6% and 90.7%. A later nose correction reduced error on one side but increased the worst discrepancy to 13.1 px. Keep the earlier nose.

### Evidence

[Structure](art-reference/hearth/tobin-structure-01.json) uses 14 points for the front and obliques and 191 rows per bare profile. The ear check uses 87 rows per side on the frontal silhouette. Zero strict crossings among 137,352 skin triangles above 1410 mm excludes touching, coplanar and shared-vertex cases, the eyes and all hair.

[Portrait comparison](art-reference/hearth/tobin-portrait-03.json) measures foreground intersection over union in the first 360 rows, including hair, and mean absolute RGB channel error on shared foreground. The figures below show gallery 02 → portrait 03. These measure different properties of the fit.

| View | Bare error in pixels | Outline overlap | RGB error |
| --- | ---: | ---: | ---: |
| Front | 3.51 → 1.36 | 84.2% → 94.4% | 11.69 → 16.16 |
| Right oblique | 4.92 → 2.69 | 84.7% → 90.9% | 22.66 → 20.08 |
| Right profile | 6.79 → 1.53 | 90.0% → 93.6% | 17.66 → 18.60 |
| Back | — | 77.8% → 93.5% | 26.34 → 22.88 |
| Left profile | 2.060 → 2.063 | 89.3% → 90.7% | 17.45 → 17.84 |
| Left oblique | 7.25 → 4.00 | 80.2% → 92.7% | 24.70 → 20.81 |

The ear mean fell from 12.34 to 1.53 px. The worst right oblique chin error is 8.03 px. Both profiles deviate most near the underside of the nose. Pooled overlap rose from 84.47% to 92.58%. Mean colour error fell from 19.96 to 19.34, with regressions on the front and both profiles. The left bare profile is essentially unchanged.

### Rebuild

Use the [local tools and donor](CAST-FITTING-GUIDE.md) with Node 22, ffmpeg, ROOK_DONOR and ROOK_PYTHON. Build in a fresh directory. Keep the existing folder and adjacent pin log intact.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export TOBIN_BASELINE="$reviews/neutral-cast-02/tobin"
export TOBIN_PORTRAIT="$work/tobin-portrait-03"
node scripts/play/tobin-measure-audit.mjs "$ROOK_DONOR" "$TOBIN_BASELINE" "$work/structure.json"
node scripts/play/review-tobin.mjs "$ROOK_DONOR" "$TOBIN_PORTRAIT"
node scripts/play/tobin-portrait-audit.mjs "$TOBIN_PORTRAIT" "$TOBIN_BASELINE" "$work/portrait.json" --compare
node --test tests/tobin-portrait.test.mjs
```

To restart the saved review on a free port, use `node scripts/play/serve-layers.mjs "$reviews/tobin-portrait-03" 9113`. The gallery and the output folder must be separate. Two exports including the comparison, meshes, measurements, sheets and viewer matched byte for byte. VM checks use isolated pins. Live browser performance remains unverified.
