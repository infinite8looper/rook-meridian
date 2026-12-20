# Tobin · Service door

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
