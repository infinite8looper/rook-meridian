# Mair Bell · Lantern workshop

[Compare the six paintings](http://127.0.0.1:9152/check.html) · [Turn and pin](http://127.0.0.1:9152/?view=face-1) · [Check saved notes](http://127.0.0.1:9152/notes) · [Measurements and turn audit](art-reference/hearth/mair-portrait-03.json)

## Portrait 03

The [paintings](art-reference/hearth/mair-01/reference.json) show Mair in the Lantern workshop. Keep her separate from the motor-pool fitter. Her design height is 1,660 mm. Measurements use the common 1,743 mm fitting frame until OBJ export. Her front standing crown, eyes and soles are at approximately 11, 66 and 715 px. The common eye plane is 1,607 mm.

1. Register the front at x270.5, the right profile at x231.6 and the left at x275 in the 512 px portrait cells. Trace the profile edges down the forehead, nose and lip and along the chin. Use only the near iris and visible corners on each side. The two oblique views supply camera and registration checks. The right oblique needed a 5.5 px lateral correction. The left needed a 1.9 px eye-row correction. The 21 feature rays use no oblique depths. Their mean oblique reprojection errors are 2.44 and 4.08 px after registration.
2. Fit the connected head. The first profile put the chin about 9 px forward and nose about 7 px low. Correct the chin, nasal base, jaw widths and eyelids on the refined mesh. Extend the lobes and follow the shell into the attachment. Fit the closed lip recess behind the opening. Keep ocular inserts, creases, brows and lashes separate. Trace the actual ocular opening by bisection against the depth field. Taper the embedded root ring of each lash. Test the rounded export.
3. Fit a tilted elliptical wire through the lowest part of each lobe. Bound the search on **both** sides of the measured band. An early one-sided filter selected forearms as well as ears. Check each pierced triangle lies on the correct lobe and that the fitted hoop has visible pixels in the expected views. The viewer records **Hoops** independently of skin and hair.
4. Trace the skin, throat, ears, nape and the two soot-marked cheeks independently. Mask out the eyes and brow hairs. Compare every accepted source texel against both the hair colour swatches and the six larger wave masks. The skin uses zero shared hair pixels. The broad dark and silver tones follow two adjacent painted angles in fixed model space. Strand lighting follows the local tangent. This reduced the mean absolute colour error from 22.90 on the first assembled portrait to 16.95 on the archived build.
5. Check the 24 additional turns, individual layers, and a pin with the hoops off. Every turn kept at least one hoop visible. No top or side clipping was detected. Both eyes disappear from behind. The 134,116 rounded head and neck triangles have no strict self-crossings. The lip recess stays clear of the skin and the lashes stay clear of the eyes. The shape checks exclude coplanar contact.

## Reading the comparisons

The overlap columns use silhouette intersection over union above row 360. Colour is mean absolute RGB channel error over shared pixels, on a 0–255 scale. Both models are judged against the same painted cell. The earlier gallery had a clipped crown and a separate high bun. Its front silhouette still scores better. Both profiles and the front also have higher colour error in 03. These values do not measure identity or replace review.

| Cell | 02 overlap | 03 overlap | 02 colour | 03 colour |
| --- | ---: | ---: | ---: | ---: |
| face-1 | 0.871 | 0.852 | 12.59 | 15.55 |
| face-2 | 0.789 | 0.907 | 23.54 | 16.28 |
| face-3 | 0.743 | 0.896 | 16.62 | 17.60 |
| face-4 | 0.833 | 0.840 | 20.28 | 16.07 |
| face-5 | 0.762 | 0.929 | 13.55 | 17.47 |
| face-6 | 0.773 | 0.895 | 24.40 | 18.75 |

Inspect the upper eyelids and width of the jaw. Her gaze reads more open than painted. Some stray hairs cross densely at the temples. The bun centre sits about 10 px low in the back view and extends 8–10 px farther in profile. The knot blends more softly than the painting. Keep 03 fixed for later studies and preserve notes on its own build.

## Rebuild and serve

Use the [shared local setup](REFERENCE-FITTING.md#rebuild-the-offline-review) for Node 22, FFmpeg, ROOK_DONOR and ROOK_PYTHON. The archived workbook contains 1,181,518 triangles and belongs in the offline review folder. Two independent builds produced identical assets, comparison and report.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export MAIR_BASELINE="$reviews/neutral-cast-02/mair"
export MAIR_PORTRAIT="$work/portrait"
node scripts/play/mair-portrait.mjs "$ROOK_DONOR" "$MAIR_PORTRAIT"
node scripts/play/mair-audit.mjs "$MAIR_PORTRAIT" "$MAIR_BASELINE" "$work/report.json"
cmp "$work/report.json" docs/art-reference/hearth/mair-portrait-03.json
node --test tests/mair-*.test.mjs
# Reopen the original, with its own pins, when the port is free
node scripts/play/serve-layers.mjs "$reviews/mair-portrait-03" 9152
```
