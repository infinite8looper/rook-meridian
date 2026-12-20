# Tobin · Service door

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
