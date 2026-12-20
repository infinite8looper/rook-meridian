# Arrivals patient

## Standing 04

[Inspect all eight standing views](http://127.0.0.1:9139/), [hands](http://127.0.0.1:9139/#hands), [shoulders](http://127.0.0.1:9139/#shoulders) and [feet](http://127.0.0.1:9139/#feet). The blue overlay shows one underlayer beneath the painted clothing. **Initial body** and **Prior cameras** are independent switches. Select **Landmarks** for detected positions in gold and projected positions in mint. Select a card to enlarge it. This local comparison is read-only and contains images and control code only. Clothing, hand pigment and posing remain open. Visual approval is pending.

### What changed

The [standing fit](../scripts/play/patient-stance.mjs) starts with the patient's own [01 standing sheet](art-reference/hearth/patient-01/body.png), [rear sheet](art-reference/hearth/patient-01/rear.png) and 03 portrait preparation. The initial body uses the original standing joints from that preparation. Both shapes use the same archived 03 head, eyes and all 13,987 strands. The source hash and the two cuts at 1460 mm are checked before exporting. Splitting the long shoulder triangles at that height and welding the two halves back together let the shoulder slope change below the fixed portrait.

The unscaled 03 crown sits at 1714.321 mm, or 1726.679 mm with hair. I kept that geometry and registered the painted crown and sole rows to the latter height, 16.321 mm below the nominal 1743 mm. All heights are relative to the future boot floor. The corrected right profile mask and empty rear hand fix from 03 remain in use. The 1774 × 887 standing sheet and 1086 × 1448 rear sheet have different scales. Body overlays use double the linear sampling. Rear overlays use native samples.

Six body views constrain the joints. The profile solves exclude the far limbs even where the detector reports high confidence. I used the front opening, back seam and head and foot axes for the direct cameras. For each oblique, the solver searches yaw and centre using the arms, legs and detected hands with final horizontal adjustments at the cuffs and shoulders. The two rear paintings inform their cameras and the subsequent inspection. Neither supplied rays to the joint solve. These are checks on the six-view fit, with no claim of an unseen test.

The shoulder span is about 346 mm between joint targets. Elbows are 435 mm apart at about 1076 mm above the floor, wrists 444 mm apart at about 835 mm. The wrist positions reconcile the forearm and palm marks. In body 2 the far left wrist detections disagree by about 16 px. Each thumb is separated from the index at the web, with the palm and fingers following the relaxed bend visible under the cuff. Hip, knee and ankle targets average 857, 483 and 117 mm. Joint coordinates in the [audit](art-reference/hearth/patient-stance-04.json) are the anatomical targets and the fitted finger chains. The donor blends paired leg targets and uses a separate foot transform. Actual feet are checked on the mesh.

### What to inspect

Mean distances in native pixels are ordered as pose / fingers. The standing sheet contributes 60 pose and 200 finger points. The rear contributes 20 and 40. Each rear view has only one measured hand. Some digit locations on the jacket side are detector estimates.

| Sheet | Original | Cameras only | Body only | Both |
| --- | ---: | ---: | ---: | ---: |
| Standing | 6.118 / 7.440 | 7.074 / 6.482 | 7.361 / 6.964 | 5.412 / 4.110 |
| Rear | 15.925 / 17.894 | 16.910 / 17.525 | 18.093 / 19.032 | 13.390 / 9.098 |

| View | Yaw | Pose / fingers | Right / left sole space in px |
| --- | ---: | ---: | ---: |
| Front | 0° | 4.03 / 3.11 | 8.44 / 8.44 |
| Right oblique | 44° | 7.38 / 3.74 | 5.44 / 9.23 |
| Right profile | 90° | 6.04 / 3.57 | 3.15 / obscured |
| Back | 180° | 5.35 / 5.08 | 8.25 / 9.25 |
| Left profile | −90° | 4.36 / 3.23 | obscured / 4.15 |
| Left oblique | −30.25° | 5.10 / 5.21 | 8.35 / 5.94 |
| Rear right | 138.25° | 8.91 / 6.08 | 10.04 / 17.66 |
| Rear left | −137.5° | 17.88 / 12.11 | 17.79 / 10.98 |

- **Wrists and fingers.** On the standing sheet, wrist error falls from 7.52 to 6.48 px and thumb error from 7.70 to 4.98 px. Rear wrist error rises from 5.18 to 5.79 px. The rear near fingertips end 2.31 and 1.11 px above the painted hand. The model shows more of the thumb through the gap beside the thigh. The two far rear palms are partly visible in the paintings but lack hand coordinates.
- **Shoulders.** Standing shoulder error falls from 5.60 to 5.18 px, rear shoulder error from 13.37 to 8.09 px. The fixed portrait leaves a high inner shoulder. The left oblique is a regression, with 503 blue shoulder pixels outside the painted segmentation versus 61 initially, and 547 wrist pixels versus 315. Recheck the collar and sleeve at that angle before cutting the coat.
- **Head direction.** The rear paintings turn the head toward profile. In the torso cameras the fixed near-eye poles project 21.22 px left and 10.91 px high on rear 1, then 13.84 px right and 17.08 px high on rear 2. This is a separate location check. The poles need not be visible from behind. No head pivot was applied to the neutral form.
- **Feet.** Sole space is the painted bottom row minus the lowest projected bare-foot vertex for each visible boot. The horizontal spread remains narrower than the rear paintings. Rear 2 has a 38.57 px maximum pose error at the left ankle. The closest heels leave 10.04 and 10.98 px above the rear soles. On each foot the minimum distance to the floor is 26.885 mm, the heel region leaves 28.201 mm and the forefoot 27.214 mm. These are allowances for future boots. The right profile leaves the smallest projected margin, about 3 px.
- **Continuity.** The mesh has 49,616 connected vertices, 148,842 paired edges and 99,228 triangles. Below the neck the strict triangle crossings fell from 386 to zero. The sampled left and right hand-to-thigh vertex gaps are 14.975 and 15.307 mm. Coplanar contact and the eventual garment clearance need separate checks.

### Rebuild the standing comparison

Use the same Node, donor and Python environment described below. Preserve the frozen portrait and choose a fresh output folder.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PATIENT_PORTRAIT="$reviews/patient-portrait-03"
work=$(mktemp -d)
export PATIENT_STANCE="$work/patient-stance-04"
node scripts/play/patient-stance-review.mjs "$ROOK_DONOR" "$PATIENT_PORTRAIT" "$PATIENT_STANCE" "$work/stance.json"
cmp "$work/stance.json" docs/art-reference/hearth/patient-stance-04.json
diff -rq "$reviews/patient-stance-04" "$PATIENT_STANCE"
node --test tests/patient-stance.test.mjs
```

If 9139 is free, run `node scripts/play/patient-stance-review.mjs serve "$PATIENT_STANCE"`. Independent builds matched byte for byte. Six tests passed on scratch and archive, including the two source dimensions, 32 overlays, four camera and body modes, enlargement, and a read-only server check. Both live routes matched the archived page hash. Layout checks used the control harness and extracted images. Browser layout remains unverified.

## Portrait 03

[Compare the six portraits](http://127.0.0.1:9136/check.html#portrait) or [turn the head and leave a pin](http://127.0.0.1:9136/). This is a neutral head and neck study for review. Jeremy's visual decision is pending. Standing 04 carries this portrait forward unchanged.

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

## Coat and shirt 05

[Review the patient’s upper garments](http://127.0.0.1:9142/) beside the eight patient-01 paintings. Overlay and Enlarge apply to the paired plates. The 24 frames below them sample one complete turn at 15° intervals. Blue marks the engineering mannequin. The open coat below the shirt shows the area reserved for trousers. The page contains rendered plates only. [Audit](art-reference/hearth/patient-shirt-05.json)

### Cut, colour and hardware

The export verifies the 03 head and the geometry and eight cameras of standing 04. It splits off hands and the neck for the blue review finish. The patient’s right is positive X. The garment uses millimetres above the sole plane. The left breast pocket appears on the right in the front painting.

- Front, back and profile sections set the coat width, depth and sleeve envelopes. At 1,135 mm the trunk half-width is 156 mm and its back and front are at −151 and +132 mm. The half-width grows to 173 mm at 895 mm. The rear folds taper into the side seams. In profile the gathers are strongest at 914 mm. The sleeve ends near 828 mm and slopes around the wrist.
- The body and sleeves form one connected shell with a continuous front, neck and hem opening and two cuff openings. The patterned undershirt includes the visible front and its returns under the coat, a placket, four buttons and neck folds. The paintings give little evidence for the back of the shirt or its sleeves, so those hidden panels remain unspecified.
- Separate pieces form the collar and lapel returns, three bound patch pockets, paired cuff facings and snaps, shoulder, arm and rear seams, hem, buttonholes and five coat fasteners. The front cap targets in body-1 are (157,252), (154,286), (154,320), (152,369) and (150,414). Their maximum error of 0.066 px is a check on the driving measurements. The paintings show no separate upper-body bag or harness.
- Thirteen masked pigment samples come from the patient’s own two standing sheets. Rest coordinates keep the cloth grain and worn areas fixed as the camera turns. Pocket edges, shoulder stitching and the back yoke have local changes in colour as well as relief. The repeated shirt motif, small fastener details and hidden collar finish are estimates. Reverse faces shade 29 open pieces for the inspection render.

### Checks and limits

The 98 pieces have 162,205 triangles before rendering the undersides. Every piece passes the connected vertex, edge orientation, single fan and opening checks. There are zero strict crossings with the patient and zero within any one piece. Contacts between separate pieces remain at sewn returns, seams, fasteners and overlapping collar panels. The audit lists those pairs. These checks cover the neutral fit only.

The nearest measured skin gaps are 2.918 mm at the collar underside, 4.295 mm at the main coat and 6.078 mm at the shirt. Both lower sleeve regions reach the 10 mm search limit. Each fastener has mesh contact. Across all 24 turns the coat stays in frame and no blue pixel appears in the covered band from 1,020 to 1,340 mm. That band excludes the open neck and lower skirts.

Outer-edge errors use the native sheet pixels for rows corresponding to 1,320 through 897 mm. Positive centre shift means the model lies to the right. The rear paintings have a larger pixel scale and a different head turn. All plates keep the registered stance, including its wrist offsets.

| View | Mean absolute edge error | Signed centre shift | Mean absolute width error |
| --- | ---: | ---: | ---: |
| body-1 | 2.07 | +1.53 | 2.07 |
| body-2 | 7.25 | +7.25 | 4.63 |
| body-3 | 2.96 | +2.43 | 3.40 |
| body-4 | 2.69 | +0.70 | 5.33 |
| body-5 | 3.33 | −1.53 | 3.87 |
| body-6 | 4.50 | −3.60 | 6.98 |
| rear-1 | 12.88 | +8.38 | 16.89 |
| rear-2 | 9.01 | −5.94 | 11.34 |

Inspect the rear shoulder slope, collar width and sleeve fullness in particular. The rear obliques have the largest residuals, including a 35.91 px peak on rear-1. The blue throat and hands await their separate finish. Visual approval remains open.

### Rebuild 05

Use the donor and Python setup from standing 04, Node 22 and ffmpeg. The output folder and report must be new.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PATIENT_PORTRAIT="$reviews/patient-portrait-03"
work=$(mktemp -d)
export PATIENT_SHIRT="$work/patient-shirt-05"
node scripts/play/patient-shirt-review.mjs "$ROOK_DONOR" "$PATIENT_PORTRAIT" "$PATIENT_SHIRT" "$work/shirt.json"
cmp "$work/shirt.json" docs/art-reference/hearth/patient-shirt-05.json
diff -rq "$reviews/patient-shirt-05" "$PATIENT_SHIRT"
node --test tests/patient-shirt.test.mjs
```

When port 9142 is free, run `node scripts/play/patient-shirt-review.mjs serve "$PATIENT_SHIRT"`. Two independent exports produced byte-identical reports and pages. All five checks passed on both scratch and archived output. The controls were exercised with a script harness. Browser layout still needs direct review. The live root and index responses matched the recorded page hash, and the server returned 404 for a model path.

## Trousers and boots 06

[Inspect the lower garments](http://127.0.0.1:9145/) in eight pairs, 24 neutral turns and six footwear details. The comparison verifies the 03 portrait, 04 skin and cameras, 05 garments and both standing sheets on export. The crop retains the original upper garments and the blue hand finish. [Measurements and audit](art-reference/hearth/patient-lower-06.json)

### Construction from patient-01

- On body-1 at row 531 the painted trouser legs span 84–168 and 179–261 px. At row 691 those spans are 82–149 and 196–262. The body-3 profile at row 691 runs from 59 to 142. I used these rows with the corresponding back and opposite profile to fit thigh, knee and shin sections. Each leg continues to its own angled turn-up. The inner arcs join at 765 mm above the boot floor. The waist reaches 1,018 mm, inside the coat and overlapping the shirt front in height.
- The front closure uses the painted button near (176,374), a fly, a facing and folded returns. The painted nick near (235,605) belongs on his left knee. The dark backing and loose threads cover intact cloth. I excluded the nick from the base fabric sample to avoid duplicating it. Rear pockets have pointed bottoms and topstitching following the back and rear oblique views. Their tops disappear under the coat. The concealed waist structure and pocket depth are inferred.
- The boot axis follows the outward angle of the standing feet. Each boot runs from −136.3 to +145.3 mm in depth and up to 181 mm inside the trouser leg. The shaft, heel counter, toe cap, quarters, tongue, welt, eyelets, crossed laces, heel block and tread have separate geometry. The two profile paintings show the raised arch and a few tread gaps. Three visible pairs of eyelets and the lug layout are estimates. The underside plate isolates the boots for that check.
- Sixteen pigment masks sample this patient's paintings. They separate the front, side, back, folds, pocket, hem and seam cloth from the boot leather, toe wear, heel, welt, laces and closure metal. In the close views the toe shapes are squarer and the long calf folds softer than in the paintings. The mirrored boots share the same cut. Wear varies across them in the standing frame.

### Clearance and coverage

The 169 pieces have 166,708 triangles. Each passes the connected fan and opening checks. Strict intersections between attachments link every piece to one of three roots. There are 49 pieces in the trouser assembly and 60 per boot. The 393 pairs of overlapping stitched or attached pieces are listed separately in the report. The crossing checks found none through the skin, the upper outfit, another boot or trouser assembly, or within a single piece. This verifies the neutral stance only.

The measured minimum gaps are 4.508 mm at hands, 2.449 mm at coat, 4.179 mm at shirt, 3.881 mm at seat and 2.483 mm at legs. The footbed, upper leather and heel regions have 4.758, 4.256 and 7.205 mm respectively. The right and left hems clear the boots by 3.069 and 2.826 mm. The ankle-to-cloth search ends at 10 mm. Both heel and forefoot treads reach the floor on each boot. There are no negative heights.

The 24 turns use one frame every 15°. The lower pieces stay inside the frame, with no visible blue torso or leg below 1,015 mm. Rendering the undersides adds 0–250 covered pixels per frame relative to front faces alone. Dark interior cloth beneath the raised cuffs is intentional.

### Painting offsets

Edge measurements cover heights from 673 to 47 mm. They use the two outside silhouettes on each row. Centre shift is positive to the right. Sole rows record the lowest projected point of each boot, including the far boot in profile. The registration of the floor on the centre axis still agrees with the painted row. Perspective shifts the nearer sole down by up to 15.69 px. Both boots stay on the same physical plane across all cameras.

| View | Mean absolute edge error, px | Centre shift, px | Width error, px | Painted floor row | Right sole row | Left sole row |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| body-1 | 3.48 | +1.31 | 5.62 | 862 | 868.37 | 868.37 |
| body-2 | 7.00 | +2.64 | 11.56 | 862 | 873.53 | 862.02 |
| body-3 | 4.58 | −0.64 | 7.40 | 862 | 872.53 | 857.79 |
| body-4 | 2.73 | +0.49 | 5.13 | 861 | 867.34 | 867.34 |
| body-5 | 5.06 | +2.47 | 6.63 | 862 | 857.79 | 872.53 |
| body-6 | 6.06 | −1.12 | 10.49 | 863 | 865.12 | 873.53 |
| rear-1 | 8.04 | −4.60 | 6.47 | 1382 | 1397.65 | 1384.48 |
| rear-2 | 13.99 | +13.61 | 7.72 | 1382 | 1384.32 | 1397.69 |

Rear-2 has the largest centre shift. The rear paintings spread the feet farther apart and show the near foot turned outward more. The same 04 cameras and unposed feet remain in all eight comparisons. Visual approval remains open.

### Rebuild 06

Use the Node, Python, donor and ffmpeg setup above and a new output folder.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PATIENT_PORTRAIT="$reviews/patient-portrait-03"
work=$(mktemp -d)
export PATIENT_LOWER="$work/patient-lower-06"
node scripts/play/patient-lower-review.mjs "$ROOK_DONOR" "$PATIENT_PORTRAIT" "$PATIENT_LOWER" "$work/lower.json"
cmp "$work/lower.json" docs/art-reference/hearth/patient-lower-06.json
diff -rq "$reviews/patient-lower-06" "$PATIENT_LOWER"
node --test tests/patient-lower.test.mjs
```

To serve the read-only comparison when 9145 is free, run `node scripts/play/patient-lower-review.mjs serve "$PATIENT_LOWER"`.

Both exports matched byte for byte. All five tests passed against both scratch and archived output. The live root and index hashes match the recorded page. Model and notes paths returned 404. The test harness exercised the overlay, opacity and enlargement controls without a browser. The layout still needs direct browser inspection.

## Hands and throat 07

[Compare the hands](http://127.0.0.1:9148/#hands), [nails](http://127.0.0.1:9148/#nails), [collar](http://127.0.0.1:9148/#collars) and [24 turns](http://127.0.0.1:9148/#turns). Use **Show tips** to compare gold detections with mint projections. **Overlay** and the model slider apply to the painted pairs. The isolated turns keep each hand with its own sleeve. [Audit](art-reference/hearth/patient-hands-07.json)

This study preserves the 03 portrait and hair, 04 skin, finger chains and cameras, 05 upper garments and 06 lower garments. The original hand geometry stays fixed. Each of ten new nail plates uses four retained landmarks on the patient’s fitted hm08 donor. The local frame follows the last finger segment. Depth comes from the connected skin around the landmarks, so a nearby curled finger cannot set the plate height. The shallow arch ends in a bevel that seats in the skin. Only the thumbs show clear nails in the front painting. The other nails use the patient’s own thumb pigment with estimated distal margins.

The crossing test finds 105–128 local skin crossings per nail. It finds none on a remote part of the skin, on another nail, within a nail or through clothing. The closest garment is the trousers at the left thumb, 8.521 mm away. The base detail omits both the nail plates and their cuticle shading. The detail view with nails shows all ten plates. The blue underlayer never shows in the 14 hand crops or 48 hand turns, and the sides and bottoms of those frames clear the hands.

### Pigment and points to inspect

Eighteen masked samples come from the patient’s own body and rear paintings. Each hand has separate samples for wrist, back, knuckle line, palm, heel of the hand, fingers, thumb and thumbnail. The knuckle regions in body-2 and body-6 retain 487 and 451 pixels respectively. The thumb plates have only 20 and 26 useful pixels. Fine creases, highlights, wrist hairs and the short pale edges are estimates. The cuff shadow follows the measured cuff height. The arm above it is hidden in these paintings.

The standing throat and side neck use two additional samples, fading into the portrait at the 1,460 mm join. Short stubble below the beard is pigment. The archived beard and hair geometry are unchanged. The collar detail uses four subpixel samples per displayed model pixel. The model exposes more nape below the hair than the back painting and less throat in profile. The folded fingers can look closer together than in the painted side views. The fixed hand on rear-2 sits farther right than the painted one.

### Fingertip check

The standing projections use the same registered cameras and detections as 04. The audit includes all 21 points per detected hand. For each fingertip I also selected the skin vertex farthest along its terminal segment within 10 mm of the joint in the local nail neighbourhood. The table gives mean distance to the detector in native cell pixels, first at the terminal joint and then at the selected surface vertex. The labels follow the patient’s own sides.

| View | Right joint | Right surface | Left joint | Left surface |
| --- | ---: | ---: | ---: | ---: |
| body-1 | 3.38 | 3.36 | 1.85 | 1.91 |
| body-2 | 3.66 | 3.34 | 2.41 | 2.69 |
| body-3 | 2.63 | 2.66 | hidden | hidden |
| body-4 | 2.87 | 3.04 | 7.22 | 7.44 |
| body-5 | hidden | hidden | 2.05 | 1.66 |
| body-6 | 4.16 | 4.16 | 7.13 | 6.96 |
| rear-1 | 4.00 | 4.24 | partial | partial |
| rear-2 | partial | partial | 11.92 | 11.38 |

Across 50 body-sheet tips the joint and surface means are 3.737 and 3.720 px. The 10 rear tips give 7.961 and 7.813 px, with a worst surface error of 13.869 px. Both partial rear palms are shown without inferred marks. These measurements include detector guesses behind nearer fingers. Of the 60 projected surface points, 36 are more than 2.5 mm behind the closest rendered depth and six fall on a pixel without depth. The page draws all 42 as hollow circles. The depth check is approximate at grazing edges. Each audit tip row stores the joint number, painted XY, surface XY, surface error, joint error and signed depth difference in mm or null for missing depth.

### Rebuild 07

Use the donor, Python, Node and ffmpeg setup above.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PATIENT_PORTRAIT="$reviews/patient-portrait-03"
work=$(mktemp -d)
export PATIENT_HANDS="$work/patient-hands-07"
node scripts/play/patient-hand-review.mjs "$ROOK_DONOR" "$PATIENT_PORTRAIT" "$PATIENT_HANDS" "$work/hands.json"
cmp "$work/hands.json" docs/art-reference/hearth/patient-hands-07.json
diff -rq "$reviews/patient-hands-07" "$PATIENT_HANDS"
node --test tests/patient-hands.test.mjs
```

When 9148 is free, run `node scripts/play/patient-hand-review.mjs serve "$PATIENT_HANDS"`. Two fresh exports matched byte for byte. All five tests passed against both the scratch and archived pages. The live root and index responses matched the recorded hash. Model and note paths returned 404. The script harness checked enlargement, fingertip visibility and all three overlay stops. Browser layout and visual approval remain open. This page stops at detail inspection, before standing assembly.

## Dressed standing review 08

[Open the patient](http://127.0.0.1:9151/) or [compare the paintings and full turn](http://127.0.0.1:9151/check.html). Use [the right hand](http://127.0.0.1:9151/?view=body-2&focus=right), [the palm](http://127.0.0.1:9151/?view=body-4&focus=right) and [the inner collar](http://127.0.0.1:9151/?view=face-2&focus=collar) to inspect the changes since 07. The comparison pairs keep the art on the left. The opacity slider overlays the same image coordinates. The earlier camera switch affects the eight full standing pairs. The 24 detail pairs retain the fitted cameras. The 24 additional turn frames use one fixed camera and 15° steps.

[The assembly](../scripts/play/patient-standing.mjs) exports 14,279 pieces and 1,922,045 triangles before drawing the undersides. One continuous 99,228-triangle body runs from the scalp through the hands to the soles. Rendering assigns 26,610 of those triangles to the hand and wrist pass. They use the same vertex array. The [audit](art-reference/hearth/patient-standing-08.json) verifies the 03 cut at 1460 mm, both eyes, all hair, the 04 body, the 05 upper garments, the 06 lower garments and the 07 nail plates against their frozen hashes. The head and stance remain neutral. Covered surfaces stay engineering blue when layers are removed.

### Lining and contact

The open neckline in 07 revealed the dark reverse of the coat and part of the far shoulder in oblique views. [The added fold](../scripts/play/patient-standing-collar.mjs) follows the seven measured stations on each half of the 05 collar. Its inner facing descends behind the shirt edge, with returns fitted to the actual shoulder surface. These eleven new coat pieces include a welt and a sewing line. Their hidden shape is inferred. The strict crossing check found no self crossings within a panel, body crossings, new fastener crossings or crossings with the patterned shirt. The nearest body gap was **0.423 mm** at the left-side return in model coordinates. The hair tips and the new band overlap in height. The triangle test found no crossings between them. The new pieces deliberately overlap along folds, joins and stitching. They are separate surfaces, with 701 cloth and 2,838 stitch triangle contacts within the addition.

[The material pass](../scripts/play/patient-standing-material.mjs) keeps this patient's painting samples. It adds contact shadow under the shaped cuffs, strengthens a palm crease and darkens the facing sides of adjacent fingers using the nearest two digit chains. Depth comparisons across 2.4, 5.5 and 10 mm reinforce recesses. Highlights follow the rendered light on the knuckles and nails. The lighting is view dependent. Fine fissures and nail beds exceed the resolution of the paintings.

No blue reached the dressed frames in the 14 matched views, eight earlier standing cameras, 24 crops or 24 standard turns. The turns expose all ten nail plates across the sequence. An extra check between standard frames still finds **two blue samples** at the far shoulder at −56° in a 700 × 500 crop sampled at two pixels per mm. This narrow grazing-angle seam remains visible under magnification. The comparison measures the static model only.

### Registration

Each cell gives fitted then earlier camera results. Overlap measures silhouette intersection divided by union at half coverage. RGB is the mean absolute per-channel difference over the intersection in 8-bit values. Joint error uses visible-side, high-confidence body detections in source pixels.

| Painting | Yaw ° | Overlap | RGB | Mean joint error |
| --- | --- | --- | --- | --- |
| body-1 | 0 / 0 | .9200 / .8905 | 12.39 / 13.40 | 4.02 / 5.74 |
| body-2 | 44 / 40 | .8706 / .8658 | 14.67 / 14.53 | 7.38 / 7.30 |
| body-3 | 90 / 90 | .8886 / .8877 | 14.41 / 14.34 | 6.04 / 7.81 |
| body-4 | 180 / 180 | .9231 / .9348 | 11.01 / 11.14 | 5.35 / 5.16 |
| body-5 | −90 / −90 | .8933 / .8911 | 13.61 / 13.59 | 4.36 / 5.71 |
| body-6 | −30.25 / −40 | .8941 / .8769 | 13.86 / 14.97 | 5.10 / 11.84 |
| rear-1 | 138.25 / 140 | .8359 / .8229 | 12.55 / 13.05 | 8.91 / 13.24 |
| rear-2 | −137.5 / −140 | .8232 / .7908 | 12.69 / 12.56 | 17.87 / 22.95 |

The earlier camera fits the body-4 outline more closely. Mean joint error rises on body-2 and body-4. RGB error rises on body-2, body-3, body-5 and rear-2. The largest remaining joint error is 38.57 px at the rear-2 left ankle. The rear paintings turn the head independently, and the fixed boot positions disagree with parts of the rear stance. The six dressed portrait overlaps span .8035 to .8848. Portrait edges include the cropped shoulders. The collar sits lower and the hair silhouette is more compact than in the paintings. These comparisons still need visual review.

### Pins and reproduction

The viewer's 16 pin flags store body, coat, inner shirt, trousers, boots, nails, hair volume, waves, brows, beard and moustache, trace, marks, outline, materials, previous cameras and fine hair in that order. Turn, zoom, view, frame and selected surface travel with them. The archive uses study `29a7fae74dc3a3abbb45130ee29f98d228086153e244dd1c8a76f9467624d4c7`. The comparison page has its own digest. Test pins go to a disposable copy. The live pin log is separate from the archive.

Use the verified donor and Python environment from 04 with Node 22 and ffmpeg available. Both output paths must be fresh.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PATIENT_PORTRAIT="$reviews/patient-portrait-03"
work=$(mktemp -d)
export PATIENT_STANDING="$work/patient-standing-08"
node scripts/play/patient-standing.mjs "$ROOK_DONOR" "$PATIENT_PORTRAIT" "$PATIENT_STANDING"
node scripts/play/patient-standing-audit.mjs "$PATIENT_STANDING" "$work/standing.json"
cmp "$work/standing.json" docs/art-reference/hearth/patient-standing-08.json
diff -rq "$reviews/patient-standing-08" "$PATIENT_STANDING"
node --test tests/patient-standing.test.mjs
```

When 9151 is free, run `node scripts/play/serve-layers.mjs "$PATIENT_STANDING" 9151`. Two fresh builds matched byte for byte, including the report. The archive and its served files matched the export after allowing for the server's study identifier and comparison link. The script harness verified hand pin replay, previous cameras, fine hair, enlargement and overlay opacity. Browser layout and visual approval remain open.

All eight tests passed on the archived site and the separate repeat build with the donor and portrait present. The hand pin restored identical rendered pixels. The loopback test rejected a shortened flag string and a standing view paired with a portrait-only collar pin. The live review had zero notes before and after testing.
