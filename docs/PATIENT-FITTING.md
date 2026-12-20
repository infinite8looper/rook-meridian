# Arrivals patient

## Portrait 03

[Compare the six portraits](http://127.0.0.1:9136/check.html#portrait) or [turn the head and leave a pin](http://127.0.0.1:9136/). This is a neutral head and neck study for review. Jeremy's visual decision is pending. The standing fit, hands, clothing and any later pose remain open.

Start with [the gaze](http://127.0.0.1:9136/?view=face-1&focus=gaze), [the right ear](http://127.0.0.1:9136/?view=face-3&focus=ear) and [the lip and jaw](http://127.0.0.1:9136/?view=face-2&focus=jaw). The [detail pairs](http://127.0.0.1:9136/check.html#detail) also include the left ear, right temple and nape. **Show gallery 02** restores the previous render beside the same painting. Set the overlay to 0%, 50% and 100% to compare the two edges. Select a pair to open the viewer on 03.

The [turns](http://127.0.0.1:9136/check.html#turns) include eight extra angles and an expandable full rotation every 15°. Inspect the [layers](http://127.0.0.1:9136/check.html#layers) independently in the viewer using **Hair volume**, **Waves & wisps**, **Beard & moustache** and **Brows & lashes**. Turn off **Materials** for blue geometry. **Fine hair** defaults on. All ten switches, including the sampling choice, are recorded with each pin. The comparison is read-only. The local note log sits beside the study and uses the first 16 digits of its hash, `ff6597a651029b84`.

## Reading the paintings

The [01 brief](art-reference/hearth/patient-01/reference.json) places the 1743 mm adult male survivor before the incident. The paintings show age at the lids, cheek hollows, brow and throat. His pale hazel eyes sit under a high, receding hairline. The loose lock falls from near the middle part over his right temple. The dark waves turn grey near the temples. The cheeks show thin silver stubble, the upper lip a darker moustache and the chin a longer beard. There is no clear evidence of dominant hand, occupation beyond the stated role or worn equipment.

| Cell | Visible evidence and limits |
| --- | --- |
| [Face 1](art-reference/hearth/patient-01/face.png) | Frontal iris centres near (230,184) and (327,182). The tip of the nose is near (281,227). The whiskers extend below the inferred chin. |
| Face 2 | His right ear and eye bags are clear. The far cheek turns out of sight. Use the near ear and beard profile to check the fit. |
| Face 3 | Right iris near (370,175), nose at (440,219), ear bowl near (244,226). Whiskers hide the exact position of the lips. |
| Face 4 | Back of the part, broken crown and dark curled nape. The skull under the hair is inferred. |
| Face 5 | Left iris near (140,169), nose at (79,216), ear bowl near (266,219). The near eye sits higher in this frame. |
| Face 6 | Both irises, left temple and lobe are visible. The nose partly hides the far inner lid. |
| [Body 1](art-reference/hearth/patient-01/body.png) | Both hands, open dark worn jacket with about five studs on his right, high left chest pocket and two low patch pockets. Pale patterned button shirt, dark trousers torn over the left knee and broad scuffed lace-up boots. |
| Body 2 | Right oblique. The far left hand is partially behind the coat. Both hands have detections. The knee tear is less visible. |
| Body 3 | Right profile. Only the right hand is visible. The original outline lost the head and left a detached crown fragment. |
| Body 4 | Centre seam, curved rear yoke, seat pockets and both hands. |
| Body 5 | Left profile. The side pocket and near left hand are visible. The far hand is hidden. |
| Body 6 | Left oblique. Both hands are detected. Check the tear on this side. |
| [Rear 1](art-reference/hearth/patient-01/rear.png) | Right hand detected. The left hand is partly occluded. |
| Rear 2 | Near left hand visible. There are no right-hand coordinates. Both rear portraits turn closer to profile than their torsos. |

[The registration code](../scripts/play/patient-measure.mjs) reads the original detections unchanged on disk. In memory it joins a native trace to body 3 at the collar, retaining the narrow part between two tufts at row 24. It removes the empty right-hand key on rear 2. Neither change supplies missing anatomy. The [form audit](art-reference/hearth/patient-form-03.json) records the source hashes, all 14 cameras, hand coverage, original face counts and manual marks.

## Cameras and form

The front and two profiles supply the face measurements. The 478 front detections provide starting marks. Neither profile has a detected face. Each gets 16 observed or estimated points, leaving out the far eye and far lip corner. Chin and mouth depth are estimates beneath the beard. The obliques supply camera registration from iris separation and slope. They are excluded from the joint solve but were inspected during fitting. No view is an unseen test.

Camera arrays give yaw in degrees, horizontal centre in cell pixels, level and vertical span in metres, then optional roll in degrees. The estimated 59 mm pupil span sets the scale. The eye plane at 1621 mm gives standing front iris projections near (163,76) and (192,76), versus painted centres near (155,79) and (189,78). The portrait takes precedence where the standing art disagrees. Standing cameras remain unchanged.

| Face | Yaw | Roll | px/mm | Mean picked joint error in px, 02 → 03 | Mean bare surface error in px, 02 → 03 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 0° | −1.031° | 1.63 | 1.14 → 1.22 | 2.639 → 1.884 |
| 2 | 34.276° | −0.735° | 1.60 | 1.98 → 4.51 | 4.786 → 6.562 |
| 3 | 90° | 0° | 1.64 | 15.69 → 1.07 | 7.479 → 4.291 |
| 4 | 180° | 0° | 1.61 | — | — |
| 5 | −90° | 0° | 1.64 | 19.64 → 2.56 | 10.275 → 5.582 |
| 6 | −33.055° | −2.827° | 1.64 | 5.78 → 4.51 | 6.688 → 4.728 |

The first error compares projected joint estimates with manual picks. The second checks 14 mesh landmarks against the detections on the front and obliques, or the forward outline on all 191 profile rows from 145 through 335. The painted outlines include whiskers. The right oblique still has a larger surface error than the gallery, especially at the nose bridge.

[The sculpt](../scripts/play/patient-skin.mjs) keeps the donor body continuous through the neck. It reshapes temples, ear tilt, orbital depth, lids, brow, nose, cheeks, lip, jaw and throat. It refines the head and then the eye region. The two globe centres sit 16 mm behind the shared mean iris depth. At native resolution the right profile exposes 92 near-eye pixels and the left 85, with zero far-eye pixels on both. The strict crossing check found zero pairs among 60,808 skin triangles reaching above 1410 mm. Only the portrait export trims the body at 1460 mm.

## Colour, hair and discrepancies

[Eleven pigment masks](../scripts/play/patient-material.mjs) separate front and side skin, ear interiors, bare skin beneath the ear, throat, nape, scalp, temple and silver whiskers. Skin samples fill the areas behind the beard. The eye shader adds iris fibres, lid shadow and a catchlight to the globes. A solid marker test checks edge padding and selected skin, ear and hair mask boundaries.

[The hair](../scripts/play/patient-hair.mjs) uses a fitted volume, uneven part, wisps across the forehead, waves above both ears, curled nape, brows, lashes and several groups of whiskers with varied lengths. The complete portrait has 13,987 strand meshes and 1,528,522 triangles. The root test compares the centre of each first triangle with a radial, front or side depth field. All margins were positive, from 0.42 to 2.85 mm. This one-sided test cannot establish watertight containment.

The [portrait audit](art-reference/hearth/patient-portrait-03.json) compares the same first 360 rows of each source cell at four samples per output pixel. Intersection over union uses half coverage. Colour error is the mean absolute channel difference on shared pixels, in 8-bit values. Each version uses its own camera.

| Face | Silhouette overlap, 02 → 03 | Colour error, 02 → 03 |
| --- | ---: | ---: |
| Front | 0.8223 → 0.8759 | 12.26 → 16.93 |
| Right oblique | 0.7963 → 0.8819 | 25.72 → 21.45 |
| Right profile | 0.7817 → 0.9194 | 15.70 → 24.36 |
| Back | 0.7775 → 0.8850 | 15.78 → 19.61 |
| Left profile | 0.7607 → 0.8955 | 14.82 → 24.14 |
| Left oblique | 0.7508 → 0.8299 | 27.01 → 20.70 |

All six silhouettes improve. Colour error increases on the front, back and both profiles. The crown remains more regular and the temple locks denser than the paintings. The moustache still has a firmer lower edge, the cheek stubble is more uniform, and the neck creases and ear lobes are softer. In the bare rotation the forehead lighting fades into the scalp and a small dark temple patch remains. Review those transitions with and without hair before another revision.

The 24 native turns have clear top and side borders. The lower neck is cropped intentionally. The rear has no visible eye or beard pixels. A separate bare rotation showed no second face on the back of the skull. Two useful checks for future portraits are to inspect the bare scalp under direct light and to include the nose tip in the camera bounds at intermediate yaw.

## Rebuild and verify

Use Node 22 and ffmpeg with the verified CC0 MPFB donor and Python interpreter set in `ROOK_DONOR` and `ROOK_PYTHON` as in [the offline rebuild](REFERENCE-FITTING.md#rebuild-the-offline-review). From the repository root, choose fresh output paths. The archived copy lives at `$reviews/patient-portrait-03`.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PATIENT_BASELINE="$reviews/neutral-cast-02/patient"
work=$(mktemp -d)
export PATIENT_PORTRAIT="$work/patient-portrait-03"
node scripts/play/patient-form.mjs "$ROOK_DONOR" "$PATIENT_BASELINE" "$work/form.json"
cmp "$work/form.json" docs/art-reference/hearth/patient-form-03.json
node scripts/play/patient-portrait.mjs "$ROOK_DONOR" "$PATIENT_PORTRAIT"
node scripts/play/patient-portrait-audit.mjs "$PATIENT_PORTRAIT" "$PATIENT_BASELINE" "$work/portrait.json"
cmp "$work/portrait.json" docs/art-reference/hearth/patient-portrait-03.json
node --test tests/patient-portrait.test.mjs
diff -rq "$reviews/patient-portrait-03" "$PATIENT_PORTRAIT"
```

When port 9136 is free, serve with `node scripts/play/serve-layers.mjs "$PATIENT_PORTRAIT" 9136`. Use a different free port for a simultaneous scratch review. The two independent builds matched across all nine files and the portrait audit. All six tests passed on scratch and archive. The viewer harness replayed a pin and restored a turned jaw detail, the hidden beard and the sampling switch. A disposable loopback server accepted a ten-switch portrait pin and rejected a standing view and a nine-switch pin. All nine live files matched the expected responses and the live note log remained empty. macOS blocked headless Chromium at startup, so the narrow browser layout still needs direct inspection.
