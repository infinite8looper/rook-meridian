# Arrivals doctor · Neutral portraits

## Portrait 04

[Compare 04 to 03](http://127.0.0.1:9117/check.html#portrait) · [Eyes and ears](http://127.0.0.1:9117/check.html#details) · [Free turns](http://127.0.0.1:9117/check.html#turns) · [Rotate and pin](http://127.0.0.1:9117/?view=face-1&focus=gaze) · [Notes](http://127.0.0.1:9117/notes)

The doctor is ready for a visual review of her head and neck. **Portrait 03** switches the comparison to the previous study. Select a pair to open 04. The ten switches recorded with each pin now include **Fine hair**. To inspect the change in the eyebrow tails and the upper eyelid, select **Eyes & brows**. In profile, check the grey hairs reaching over the ear and the loose ends behind it. Switch off **Scalp & bun** to remove the associated shadow, then **Hide hair** to inspect the skin.

### Changes and evidence

- The 03 upper lids cut almost straight across the eyes. [Curve their margins](../scripts/play/doctor-skin.mjs) around the globes, lower both corners, seat the [lashes](../scripts/play/doctor-brows.mjs) at the visible skin and globe boundary and keep two small highlights on each cornea. The [bare head check](art-reference/hearth/doctor-structure-04.json) still found zero strict crossings. Both far eyes stayed hidden. The near eyes in profile dropped from 80 visible pixels each to 52 each, including 12 iris or pupil pixels on the right and 13 on the left. The cameras, midline, ear, jaw and profile errors stayed unchanged.
- Vary [the height of each sweep](../scripts/play/doctor-hair.mjs) and the turn of the bundled ends, reducing lift at the crown. Bring separate grey hairs out of the part and over the ear. Cut back the long nape hairs that reached the base of the neck during an early trial. Check the start of each rounded fibre and every segment length. The 04 mesh has 6,092 hair fibres, 918 brow and lash fibres and 1,297,683 triangles in total.
- Increasing the silver and changing the eye shading initially raised colour error in every angle. The darker hair regions ran about 5–8 channel levels too bright. Reduce the base brightness while retaining strand highlights. Compute a soft shadow from the actual scalp and bun vertices in rest space. The [shader](../scripts/play/doctor-pigment.mjs) reuses the 03 material masks. Switch off the hair to check that the contact shadow goes away with it.
- Inspect the [matched views](http://127.0.0.1:9117/check.html) and [layers](http://127.0.0.1:9117/check.html#layers). The crown and temple are still denser and more regular than in the artwork. The sharp turn over the ear, sparse loose hairs, smooth side neck and angular lower jaw need review. Check the apparent gaze and upper lid in the two obliques. Both of those views influenced camera registration and visual revisions. No acceptance or gameplay change is implied.

[Recorded comparison](art-reference/hearth/doctor-portrait-04.json) using the 03 method below. Both measurements improved in every view. Pooled colour error remains higher than gallery 02's 16.08. The silhouette comparison includes the top of the neck. It does not measure likeness.

| View | 03 overlap | 04 overlap | 03 colour error | 04 colour error |
| --- | ---: | ---: | ---: | ---: |
| Front | 90.09% | 91.50% | 16.16 | 15.95 |
| Right oblique | 84.79% | 85.89% | 20.03 | 19.47 |
| Right profile | 92.73% | 93.13% | 24.56 | 22.93 |
| Rear | 89.16% | 91.16% | 19.31 | 18.13 |
| Left profile | 89.47% | 89.57% | 23.33 | 22.53 |
| Left oblique | 86.20% | 88.40% | 20.80 | 20.32 |
| Pooled pixels | 88.84% | 89.97% | 21.03 | 20.19 |

### Reproduce 04

Use the same prerequisites as 03. Keep the preserved 03 study on 9115 and 04 on 9117 with separate logs. The 04 pin prefix is `421b49c01e425441`. Tests use an isolated JavaScript viewer and simulated notes. Browser layout and real-time performance remain unverified.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DOCTOR_BASELINE="$reviews/neutral-cast-02/doctor"
export DOCTOR_PORTRAIT="$reviews/doctor-portrait-03"
work=$(mktemp -d)
export DOCTOR_04="$work/doctor-portrait-04"
node scripts/play/doctor-measure-audit.mjs "$ROOK_DONOR" "$DOCTOR_BASELINE" "$work/structure04.json" 04
cmp "$work/structure04.json" docs/art-reference/hearth/doctor-structure-04.json
node scripts/play/review-doctor.mjs "$ROOK_DONOR" "$DOCTOR_04" 04
node scripts/play/doctor-portrait-audit.mjs "$DOCTOR_04" "$DOCTOR_PORTRAIT" "$work/report04.json" --compare
cmp "$work/report04.json" docs/art-reference/hearth/doctor-portrait-04.json
node --test tests/doctor*.test.mjs
node scripts/play/serve-layers.mjs "$reviews/doctor-portrait-04" 9117
~~~

## Portrait 03

[Six views and gallery comparison](http://127.0.0.1:9115/check.html#portrait) · [Eye and ear details](http://127.0.0.1:9115/check.html#details) · [Turn and pin](http://127.0.0.1:9115/?view=face-1&focus=gaze) · [Notes](http://127.0.0.1:9115/notes)

The study ends at the neck. Select **Gallery 02** on the comparison page to see the earlier doctor on the right. Select **Overlay** to align either version with the painting. Open a pair to turn the new model. **Hide hair** removes the scalp, bun, loose hair, brows and lashes. Switch off **Materials** for the underlying shape. To leave a note, select **Place pin**, click the painting or the model, enter text and select **Save note**. Keep feedback with this export, whose pin ID starts with `8256d72888bac168`.

### Anatomical fit

The [portrait](art-reference/hearth/doctor-01/face.png), [standing](art-reference/hearth/doctor-01/body.png) and [rear pair](art-reference/hearth/doctor-01/rear.png) show an older woman with a low, full knot, fine dark hair mixed with a silver wave above each ear, a few loose tendrils and a part left of her anatomical centre. Her off-white shoulder tabs, cross on the left breast, green stand collar, buttoned cuffs, thigh pockets and black lace-up boots remain for a later standing study. The two obliques show small earlobe marks. The references do not clearly establish matching jewellery. This study leaves it out.

1. [Register the cameras](../scripts/play/doctor-measure.mjs). The standing front eye row is 80.8 between crown 14 and soles 867. Work in the shared 1743-unit frame and scale the exported mesh and measured joint positions to her 1700 mm reference stature. These are head cameras. The standing and rear views still need registration for tailoring.
2. Keep the original detections. Both profile detections place the chin above its visible underside. Use separate right and left picks along the forehead, bridge, nose, mouth and chin. Only the visible eye and lip corner contribute from a profile. Triangulate the front and these profiles. The oblique cameras were calibrated using the iris pair and bridge. Neither oblique contributed rays to the head fit. Both informed visual review, so these are checks of the shape with registered cameras.
3. [Refine the connected anatomical surface](../scripts/play/doctor-skin.mjs). Bring the bridge forward, recess the underside of the nose, rotate the eyelid edges around the eye inserts and taper the jaw below each lobe. A single mirrored ear depth left 10–13 px offsets at the lobes. Moving the two attachments independently reduced both below 3 px. Ease the transition from the skull to the nape. Compare the jaw edge and eye exposure without hair.
4. Test the rounded mesh. The [structure report](art-reference/hearth/doctor-structure-01.json) counted 16 strict self-crossings on the old head and zero on the new one over 35,716 triangles with any point above 1410. The [separate mouth test](../tests/doctor-portrait.test.mjs) includes the recessed surface behind the lips. Shared vertices and coplanar contacts are excluded. The neutral tests do not establish clearance in motion.

| Bare geometry, mean native pixel error | Gallery 02 | Current |
| --- | ---: | ---: |
| Front, 12 midline marks and 2 corneal poles | 3.239 | 2.414 |
| Right oblique, same marks | 3.849 | 3.475 |
| Left oblique, same marks | 7.649 | 2.681 |
| Front jaw, both edges on rows 290–314 | 7.150 | 1.584 |
| Right profile, foreground edge on rows 145–335 | 3.619 | 0.865 |
| Left profile, same rows | 5.278 | 1.216 |
| Right lobe, one point | 31.795 | 2.558 |
| Left lobe, one point | 27.788 | 2.529 |

Both camera and geometry changed. The right profile baseline misses the chin by 60.4 px at row 335. The current front jaw still misses by up to 7.5 px. The right oblique chin error increased from 5.56 to 6.69 px. The worst central mark is the left oblique bridge at 10.2 px. In profile the visible eye covers 19 iris or pupil pixels and 61 sclera pixels on the right, 20 and 60 on the left. Both far eyes are fully hidden. Those counts use one sample per native pixel before the lashes are added.

### Materials and hair

- [Trace distinct masks](../scripts/play/doctor-pigment.mjs) on the doctor's own art. Cut out the eyes, brows, nose openings, lips and crossing hair from the skin region. Pad each map independently. A synthetic full-colour test checks overlap with colour filters disabled. The first build projected the face through to the back of the skull. Blend to a clear forehead swatch at the sides, rear and above the hairline. The regression test changes the front features and checks that posterior skin is unchanged. Inspect [the back without hair](http://127.0.0.1:9115/?view=face-4&outfit=bare).
- [Fit the scalp and low knot](../scripts/play/doctor-hair.mjs) as two masses. Build the silver sweep above the ear, waves on either side of the part, rear coils, short transition hairs and loose ends independently. [Seat the eyebrows and lashes](../scripts/play/doctor-brows.mjs) against the facial surface. The [root tests](../tests/doctor-hair.test.mjs) check the centres of the first sections after rounding and bound segment lengths. They cannot establish clearance everywhere along every strand.
- The export contains 5,428 scalp and bun fibres, 894 brow and lash fibres and 1,193,217 triangles in total. It is for close inspection. [Compare one and four samples](http://127.0.0.1:9115/check.html#layers) on the right oblique. Four samples reduce broken edges. Fine hair runs at rest up to 1.5 million canvas pixels. Dragging uses fewer strands. Actual interaction speed and browser layout remain unverified.

### Comparison with gallery 02

The [audit](art-reference/hearth/doctor-portrait-03.json) measures rows 0–359 at four samples per native pixel. Overlap is the intersection of segmented painting and model divided by their union, using half coverage. Colour error is mean absolute channel difference on shared pixels, from 0 to 255. The shared pixels change between versions. The pooled values weight by union and shared pixel counts respectively.

| View | 02 overlap | 03 overlap | 02 colour error | 03 colour error |
| --- | ---: | ---: | ---: | ---: |
| Front | 88.61% | 90.09% | 11.63 | 16.16 |
| Right oblique | 80.01% | 84.79% | 23.43 | 20.03 |
| Right profile | 82.75% | 92.73% | 12.35 | 24.56 |
| Back | 79.95% | 89.16% | 14.52 | 19.31 |
| Left profile | 75.03% | 89.47% | 11.25 | 23.33 |
| Left oblique | 74.42% | 86.20% | 23.89 | 20.80 |
| Pooled pixels | 79.72% | 88.84% | 16.08 | 21.03 |

All six silhouettes improved. Colour improved only in the obliques. Check the dark circles, gaze and lip closure at full size. The silver wave is finer and darker than in the painting. The crown remains high and the outline above the temple looks regular. Check the bun shape, softer left ear and side-to-neck colour transition during [a turn](http://127.0.0.1:9115/check.html#turns). The gallery projected painted details onto simpler forms. Its lower colour error in profile coexists with a flattened hairline and misplaced ears. Likeness and visual approval remain open. No poses, wardrobe or gameplay changed.

### Reproduce

Use the gallery's Node 22, FFmpeg, verified CC0 MPFB donor and Python environment. Set `ROOK_DONOR` and `ROOK_PYTHON` as in [the cast setup](NEUTRAL-CAST.md#reproduce-the-review). For a restart only, use the existing folder `Reviews/doctor-portrait-03` on 9115. Keep the pin log beside the folder. Rebuild in a fresh directory.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export DOCTOR_BASELINE="$reviews/neutral-cast-02/doctor"
work=$(mktemp -d)
export DOCTOR_PORTRAIT="$work/doctor-portrait-03"
node scripts/play/doctor-measure-audit.mjs "$ROOK_DONOR" "$DOCTOR_BASELINE" "$work/structure.json"
cmp "$work/structure.json" docs/art-reference/hearth/doctor-structure-01.json
node scripts/play/review-doctor.mjs "$ROOK_DONOR" "$DOCTOR_PORTRAIT"
node scripts/play/doctor-portrait-audit.mjs "$DOCTOR_PORTRAIT" "$DOCTOR_BASELINE" "$work/portrait.json" --compare
cmp "$work/portrait.json" docs/art-reference/hearth/doctor-portrait-03.json
node --test tests/doctor*.test.mjs
node scripts/play/serve-layers.mjs "$reviews/doctor-portrait-03" 9115
~~~
