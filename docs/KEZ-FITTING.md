# Kez · Neutral head studies

## Portrait 04 · Gaze and skin

[Compare the eyes](http://127.0.0.1:9116/check.html#eyes) · [Six portraits](http://127.0.0.1:9116/check.html#portrait) · [Turn and pin](http://127.0.0.1:9116/?view=face-1&focus=gaze) · [Measurements](art-reference/hearth/kez-portrait-04.json)

Use **Portrait 03** to switch the comparison to the previous study. The eye strips show the painting, 03 and 04 from top to bottom. Click one to open the 04 eye camera. Pins beginning `2623d538cab4251c` belong to this study on 9116. Each 04 pin stores ten switches including **Fine hair**. The earlier nine-switch export and its notes stay on 9114.

- [Reshape the lids](../scripts/play/kez-expression.mjs) around the same globes. Lift the upper middle, move both inner corners toward the nose, taper the outer openings, turn the lower rims and subdivide just the eye regions. Preserve the 03 camera registration, corneal poles and original joint data. Replace the broad right temple loop with smaller curls following the measured side depths. Fan each brow at its inner end.
- [Shade the eyes](../scripts/play/kez-detail.mjs) with a dark upper margin and the narrow horizontal catchlight in the front painting. Keep the iris and sclera on the globe. Trace the two eyelid folds and both profile neck regions separately, excluding the eye openings, jacket and hair. Use more of the original forehead and cheek colour. The nape still needs an inferred texture underneath the curls. Check skin with and without the hair.
- [Compare 03 and 04](../scripts/play/kez-detail-audit.mjs) on pixels common to the reference and both renders. Each number is the mean absolute RGB error per channel on a 0–255 scale. The six portraits cover rows 0–335. The eye strips use fixed camera-specific rectangles recorded in the audit. Both renders use four samples per pixel. Each globe area is the sum of the visible samples divided by four, in equivalent native pixels.

| View | Portrait 03 | Portrait 04 | Eye strip 03 | Eye strip 04 |
| --- | ---: | ---: | ---: | ---: |
| Front | 16.560 | 14.594 | 21.075 | 11.174 |
| Right oblique | 19.189 | 18.450 | 23.708 | 17.398 |
| Right profile | 17.562 | 16.300 | 19.618 | 16.580 |
| Back | 12.517 | 12.495 | — | — |
| Left profile | 16.097 | 15.567 | 19.268 | 19.350 |
| Left oblique | 20.097 | 18.354 | 26.068 | 19.265 |

Pooled error on 509,982 shared pixels fell from approximately 17.03 to 16.00. Front forehead error fell from 16.18 to 11.81. The right and left cheek errors fell from 9.26 to 5.57 and 8.53 to 4.96. The throat crop, measured separately below the portrait boundary, fell from 13.78 to 6.13. The left oblique outline overlap rose from 85.83% to 85.94%. The other five did not change at the reported precision.

**Review the profile eyes.** The left eye strip regressed slightly. The right and left profile openings show 51.25 and 49.25 visible globe pixels, down from 54 and 52.5. Both far eyes remain occluded. The front openings grew from 266.25 and 262.5 to 324.5 and 321 pixels. Inspect the lower rim, rectangular catchlights and brow density in both obliques. Also check the two similar forehead loops, ear detail, moustache edge, the dark line under the jaw and sideburn speckling in [the turns](http://127.0.0.1:9116/check.html#turns). The earlier chin drift is unresolved. The portraits informed development. These comparisons cannot establish visual approval.

No strict crossing was found in the 64,014 triangles of the trimmed skin. All 7,288 roots passed the 03 radial or frontal depth checks or the added side depth checks on the rounded skin and curl volume. This is a one-sided depth test at each root centre. It cannot verify full containment or ends along the strand. The complete study has 909,240 triangles. It remains an offline head and neck review.

### Rebuild 04

The [04 generator](../scripts/play/review-kez-detail.mjs) verifies and reads the exact 03 archive. Use the 03 rebuild below if the archive is missing. Keep the original page, comparison, all sheets, OBJ files and joint file together. Leave both sets of pins in place.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export KEZ_PORTRAIT="$reviews/kez-portrait-03"
work=$(mktemp -d)
export KEZ_DETAIL="$work/kez-portrait-04"
node scripts/play/review-kez-detail.mjs "$KEZ_PORTRAIT" "$KEZ_DETAIL"
node scripts/play/kez-detail-audit.mjs "$KEZ_PORTRAIT" "$KEZ_DETAIL" "$work/detail.json"
cmp "$work/detail.json" docs/art-reference/hearth/kez-portrait-04.json
node --test tests/kez-detail.test.mjs
node scripts/play/serve-layers.mjs "$reviews/kez-portrait-04" 9116
~~~

All three 04 tests passed, including replay of a synthetic pin in a JavaScript VM. Two exports matched for both pages, all OBJ files, joints and audit. HTTP returned the correct study ID and identical 63-image comparison. Browser layout and hardware performance remain untested.

## Portrait 03 · Initial head and curls

[Compare six views](http://127.0.0.1:9114/check.html#portrait) · [Turn and pin](http://127.0.0.1:9114/?view=face-1&focus=gaze) · [Hide the hair](http://127.0.0.1:9114/check.html#bare) · [Inspect 24 turns](http://127.0.0.1:9114/check.html#turns)

The study stops at the neck. The viewer keeps the head, hair volume, individual curls, brows and moustache with its small tuft on separate switches. Turn **Materials** off for plain geometry. **Gallery 02** changes just the comparison image. Click either image to inspect the new portrait. Pin notes belong to the exact study beginning `0d8a0139fd956e4d`. Leave 9114 and that export paired.

## Evidence in the paintings

The [front](art-reference/hearth/kez-01/face.png) has separate loose loops over a lined brow, wide cheekbones, a low heavy moustache, a trace of darker hair beneath the lower lip and grey jaw stubble. The profiles show a projecting nose, recessed eye openings, exposed lobes and curls covering the top of each ear. The left temple is higher. The back shows a dense, uneven curl line down to the nape. The [standing](art-reference/hearth/kez-01/body.png) and [rear](art-reference/hearth/kez-01/rear.png) sheets confirm hair over the collar, the worn olive jacket with a left chest pocket, the tear on the lower back, brown trousers and work boots. Both hands hang free. No gear, handedness or under-jacket shape was inferred from these views.

## Structure 01

[Registration](../scripts/play/kez-measure.mjs) · [Shape](../scripts/play/kez-skin.mjs) · [Audit](art-reference/hearth/kez-structure-01.json)

1. Use the 700 px front stature and 646 px eye-to-sole distance in the 1743 mm frame. Kez's specified final stature is also 1743 mm. Register the front eye row and each profile separately. The face detector missed face-5. On face-3 its chin was about 21 px above the edge. Keep those observations intact and pick the profiles by hand. The moustache obscures the upper lip. Estimate its depth behind the whiskers.
2. Triangulate the front and both near profiles. The corneal poles and deeper centres stay distinct. Reserve both three-quarter views for checks, with yaw and centring estimated from their iris pairs. They informed visual inspection. Their landmarks did not drive the surface. Refit the verified MPFB donor with those measurements, reshape the bridge, cheek volume, lids, jaw and ears, then subdivide. Check the rounded surface before trimming the neck.
3. A sharp transition behind the ears caused 27 strict crossings on an intermediate mesh. Widening that transition left zero among the 35,318 triangles tested above height 1410. The test excludes coplanar contact and pairs sharing a vertex. Hair and eye inserts are excluded from this crossing count. Eye exposure is measured separately with native depth tests.

| Mean error in portrait pixels | Gallery 02 | Structure 01 |
| --- | ---: | ---: |
| Front, 14 landmarks | 2.286 | 2.162 |
| Right oblique, 14 landmarks | 5.762 | 5.487 |
| Left oblique, 14 landmarks | 8.054 | 4.469 |
| Right profile, rows 145–350 | 7.135 | 2.305 |
| Left profile, rows 145–350 | 6.914 | 3.583 |
| Right jaw, rows 310–350 | 14.361 | 1.515 |
| Left jaw, rows 310–350 | 15.715 | 3.457 |
| Front, two lobes | 28.163 | 2.247 |
| Right profile, three ear points | 32.970 | 2.637 |
| Left profile, three ear points | 28.844 | 3.913 |

The gallery and new model each use their own cameras. The audit also includes the old geometry under the new cameras. The 14 marks cover the central face and the two corneal poles. Mean chin error on the right and left obliques rose from 3.528 and 3.749 to 4.631 and 4.008 px. Both profiles have 55 visible eye pixels on the near side and zero on the far side. Gallery 02 had 94 and 110 visible near-side pixels. The smaller opening still needs review. Excluding the moustache band, the new profile edge errors are 1.636 and 2.746 px.

## Pigment and curls

[Source maps](../scripts/play/kez-pigment.mjs) · [Shading](../scripts/play/kez-finish.mjs) · [Hair](../scripts/play/kez-hair.mjs) · [Portrait audit](art-reference/hearth/kez-portrait-03.json)

Trace twelve regions from Kez's front, profiles and back. Separate ear colour, lips, throat, moustache, hair and facial skin before padding. Keep the short stubble on the cheeks. Use a skin swatch for hidden scalp. A hair-off check exposed the frontal features wrapping onto the back of the skull during development. The final study substitutes a separate scalp fill there. The irises use local geometry and brown shading. Both obliques are excluded from colour sampling.

Fit the curl volume radially from inside the rounded head. Shape the sideburns separately around the ears. Sweep tapered groups over the bed, then add the five front lock guides, broken temple curls, finer perimeter hairs, brow hairs and whiskers. Colour stays attached to the head through turns. Contact shadows derive from enabled geometry. All 6,285 first cross-section centres passed a radial or front depth check. The front check is one-sided. These tests cannot establish closed-volume containment or clearance along the full length of each strand. The full portrait has 760,694 triangles.

| Portrait | Gallery overlap | 03 overlap | Gallery colour error | 03 colour error |
| --- | ---: | ---: | ---: | ---: |
| Front | 79.07% | 90.07% | 12.19 | 16.56 |
| Right oblique | 76.87% | 89.49% | 24.30 | 19.19 |
| Right profile | 88.81% | 92.60% | 13.53 | 17.56 |
| Back | 77.83% | 87.98% | 14.63 | 12.52 |
| Left profile | 81.16% | 92.14% | 13.29 | 16.10 |
| Left oblique | 73.40% | 85.83% | 24.76 | 20.10 |
| Pooled | 79.53% | 89.81% | 17.005 | 17.033 |

Compare the painting and the full visible silhouette above the collar on rows 0–335 with four samples per pixel and a half-coverage cutoff. Overlap is intersection over union. Colour error is the mean absolute difference per channel on shared pixels from 0 to 255. The shared area varies by version. All six outlines improved. Colour error rose on the front and both profiles. In the forehead crop at x 132–425 and y 0–159, four samples reduced visible hair coverage error 61.65% relative to one, using sixteen as a reference. The 24 free turns use one sample each.

**Open review.** Check the still gaze, weak catchlights, slim eyes in profile, softness of the left ear, spacing of the front loops, straight sideburn edge, density of the moustache, speckling near the tips and mottled texture below the jaw. The upper lip remains an estimate. Inspect visible chin drift at both obliques. The standing body, garments and hands are separate work. This is an offline study awaiting visual review. No game or animation replacement.

## Rebuild

Use Node 22.16, FFmpeg, the verified donor and Python environment from [the gallery instructions](NEUTRAL-CAST.md#reproduce-the-review). Use the existing study directory to restart 9114. Generate new work in a fresh temporary directory.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export KEZ_BASELINE="$reviews/neutral-cast-02/kez"
work=$(mktemp -d)
export KEZ_PORTRAIT="$work/kez-portrait-03"
node scripts/play/kez-structure.mjs "$ROOK_DONOR" "$KEZ_BASELINE" "$work/structure.json" "$work/structure.png"
cmp "$work/structure.json" docs/art-reference/hearth/kez-structure-01.json
node scripts/play/review-kez.mjs "$ROOK_DONOR" "$KEZ_PORTRAIT"
node scripts/play/kez-portrait-audit.mjs "$KEZ_PORTRAIT" "$KEZ_BASELINE" "$work/portrait.json"
cmp "$work/portrait.json" docs/art-reference/hearth/kez-portrait-03.json
node --test tests/kez-structure.test.mjs tests/kez-pigment.test.mjs tests/kez-portrait.test.mjs
node scripts/play/serve-layers.mjs "$reviews/kez-portrait-03" 9114
~~~

The optional structure PNG shows the painting, plain gallery head and measured head from left to right. The rows are front, right profile, left profile, both obliques and back. Two portrait exports matched byte for byte for the viewer, comparison, all OBJ files, joint measurements and audit. The loopback server returned the same comparison and study ID. All eight targeted tests passed with the three environment paths set. These include a JavaScript VM exercise of the actual page, control changes, synthetic profile pin replay and comparison overlay. A physical browser and live performance still need verification.
