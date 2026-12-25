# Mara Senet · neutral fitting log

## Standing study 07

[Eight angles](http://127.0.0.1:9112/check.html#stance) · [Hands](http://127.0.0.1:9112/check.html#hands) · [Hair](http://127.0.0.1:9112/check.html#hair) · [Measurements](art-reference/hearth/senet-standing-07.json)

The assembled study uses the 03 head, eyes and growth pattern, 04 standing solve and shirt, 05 trousers and boots, and 06 harness. The [new hand fit](../scripts/play/senet-hands.mjs) and optional outer curls are specific to Senet. It has 1,758,395 triangles for offline review. The current game actor remains unchanged.

### Hands

1. Preserve each wrist, trace three longitudinal rails across each of ten nail beds, and carry the boundary through both subdivision passes. The original vertex indices still drive the rig. The renderer assigns each triangle once to the body, hand or nail. The 2,432 nail faces belong to the continuous fingers.
2. Adjust the hand and its rest joints together. Raise the knuckles, refine finger spacing and the pads, then check for intersections in the rounded export. No strict crossings appeared between the hands and the cuffs, pockets, body or equipment in the checked region. This checks the neutral position only.
3. Use [four masked hand charts](../scripts/play/senet-palms.mjs) from the two enlarged rear views. Orient the cuticle and worn edge in each nail's own frame. Remove the wrist shadow with the shirt. The nail beds and fine creases are inferred at this scale.

Compare against 04 anatomy after fixing both camera sets to the 06 trial. These errors are in native pixels of the corresponding painting.

| Sheet | Marks | Mean before → after | Worst before → after |
| --- | ---: | ---: | ---: |
| Standing fingers | 200 | 3.92 → 3.22 | 9.29 → 9.92 |
| Standing tips | 50 | 3.31 → 2.87 | 7.36 → 7.53 |
| Rear fingers | 80 | 14.31 → 13.84 | 31.19 → 31.41 |
| Rear tips | 20 | 13.61 → 13.20 | 26.09 → 27.49 |

Review the right thumb on rear 2, the gap to the thigh pockets and the rear ankle spacing. Previous cameras restores the 04 angles and centres. The wider rear sleeve mismatch remains.

### Curls

The 03 tie looked too compact on the standing sheet. Adding 492 outer fibres crowded the profiles. The final 104 follow 48 guides. The 28 over the crown each carry three strands, and the other 20 carry one. Their roots are inside the original tied volume. Use **Outer curls** to compare with the 03 shape while leaving the face fixed.

The [outline comparison](../scripts/play/senet-standing-audit.mjs) uses half coverage at four samples per pixel on the top 150 rows of the standing sheet, 236 on the rear sheet and 360 on the face sheet. All eight standing outlines improved. The front portrait gained 0.37 percentage points, while the other five portraits lost 0.17 to 1.16 points. Compare the painted curls as well as the segmentation. See [sampling results](CAST-HAIR-RESEARCH.md#standing-and-portrait-cross-check).

### Reproduce the standing study

Use the verified donor and Python setup in [the gallery guide](NEUTRAL-CAST.md#reproduce-the-review). For a fresh export use an unused folder and port. To restore existing pins, run only the server on the original folder.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export SENET_STANDING="$reviews/senet-standing-07"
work=$(mktemp -d)
node scripts/play/review-senet-standing.mjs "$ROOK_DONOR" "$SENET_STANDING"
node scripts/play/senet-standing-audit.mjs "$SENET_STANDING" "$work/standing.json"
cmp "$work/standing.json" docs/art-reference/hearth/senet-standing-07.json
node --test tests/senet-standing.test.mjs tests/rook-layers-notes.test.mjs
node scripts/play/serve-layers.mjs "$SENET_STANDING" 9112
~~~

## Harness and notebook 06

[Compare the harness](http://127.0.0.1:9111/) · [Measurements and render hashes](art-reference/hearth/senet-harness-06.json) · [Tests](../tests/senet-harness.test.mjs)

Choose **Enlarge** for the buckles and notebook clasp. In **Overlay**, switch **Previous cameras** on and off to compare the obliques against the same paintings. The camera changes in four views. The mesh and the front, back and both profile cameras stay fixed. The blue neck is a construction surface. The notebook appears in the front and angled paintings, and is absent from one profile. The model keeps it on Senet's left in every view. This sheet is read-only.

### Assembly

- Map each [strap](../scripts/play/senet-harness.mjs) with two separate edge curves. One goes over the shoulder closer to the neck and turns higher than the edge over the arm. Preserve the slanted cut as each strap crosses the spine. Offset the overlapping strap and add the stitched reinforcement. Fit over the finished shirt, including the collar binding, yoke stitches, pocket and buttons. Leave the existing anatomy and sleeve mesh intact.
- Build each rigid buckle in its own tangent plane. Fold the leather around the spindle on either side of the pin. Double belt loops back over the top and bottom edges. The notebook case hangs on two loops. It has a blue insert, a paper block, separate boards, page edges, a spine, folded sides, a stepped pocket, rivets and a clasp.
- Check strict triangle intersections on the rounded neutral mesh. Reject self-crossings and any harness crossing through skin, shirt or trousers. Inside the harness, record a link for every pair of parts that actually intersect. Walk those links starting at the belt. This revealed six detached groups on the first trial. Moving two lower adjusters later freed both axles. Check all 286 parts again after each change. This verifies attachment through overlapping geometry. It cannot verify strength under load, coplanar contact or movement.
- [Leather swatches](../scripts/play/senet-leather.mjs) come from the shoulder margins of the front and rear portrait cells. Four masked areas exclude the hair, collar, brass and skin. Add shallow creases where the straps pull on the shirt. Sample a 3D field of distances to the mounted leather for contact shadows, with no shadow when the layer is hidden. Rebuild the field after geometry changes.

### Camera comparison

[Registration](../scripts/play/senet-registration.mjs) uses 36 hand-marked centres from six views, including the belt frame, rear reinforcement and case clasp. The two profiles have too few unobstructed matching fittings. The front and back hardware errors average 4.20 and 3.85 native pixels. These marks guided the fit. There are no unseen validation views in this comparison.

For each oblique, compare the four original 04 cameras to a second set. The exploratory search sampled lateral camera positions and yaw in two-pixel and two-degree steps. It compared outer edges at the arms and legs, projections of observed joints and fingers, and the hardware centres. Keep the crown, floor, body and clothing fixed. Each pair below is previous → trial. The outline column covers the outside edges between standing heights 1350 and 990. The finger and joint readings come from the underlying figure even when outside this crop.

| View | Yaw and horizontal centre | Fittings, px | Fingers, px | Outside edges, px |
| --- | --- | ---: | ---: | ---: |
| Body 2 | 36°, 131 → 36°, 127 | 6.84 → 3.30 | 5.91 → 4.08 | 3.81 → 2.24 |
| Body 6 | −29°, 164 → −22°, 164 | 11.54 → 5.47 | 6.48 → 4.09 | 1.68 → 4.34 |
| Rear 1 | 140°, 269 → 152°, 277 | 37.28 → 16.72 | 20.39 → 17.72 | 12.24 → 23.34 |
| Rear 2 | −142°, 264 → −152°, 258 | 17.85 → 9.05 | 19.87 → 10.90 | 8.87 → 19.22 |

Retain both sets for the full-body review. The trial improves the fittings and fingers in every oblique. Both rear sleeve outlines get worse. Body 2 and rear 1 have larger skeletal errors. The shoulder straps and case also look newer than the reference. Check the position of the elbows relative to the waist and the feet before choosing a final registration. Keep this decision separate from the head fit.

### Reproduce 06

Use the prerequisites for 04. To restart the existing local sheet, serve the preserved `Reviews/senet-harness-06` folder on 9111. Rebuild into a fresh folder.

~~~sh
work=$(mktemp -d)
mkdir "$work/sheet"
node scripts/play/senet-harness-audit.mjs "$ROOK_DONOR" "$work/harness.json" "$work/sheet/index.html"
cmp "$work/harness.json" docs/art-reference/hearth/senet-harness-06.json
node --test tests/senet-harness.test.mjs
python3 -m http.server 9111 --bind 127.0.0.1 --directory "$work/sheet"
~~~

## Work trousers and boots 05

[Compare eight angles](http://127.0.0.1:9110/) · [Measured edges](art-reference/hearth/senet-lower-05.json) · [Checks](../tests/senet-lower.test.mjs)

The left image in each pair is Senet's painting. **Enlarge** the profile to check the boot arch, the knee patch and the pocket under her hand. In the rear views, use **Overlay** to examine where her feet land. The hands still use blue construction material. The page is read-only. Keep earlier pins with their original model.

### What worked

1. Freeze the 04 standing mesh, skeleton, field shirt and cameras. [Cut both trouser legs](../scripts/play/senet-trousers.mjs) around the measured thigh, knee and ankle sections, leaving room for the boot shaft. Blend them into the seat from the inside out. Blending all the way across at the same height left an artificial horizontal ridge. Check for one waist and two hems, then inspect the inside knees and underside of the shirt.
2. Find the fabric by searching outwards from each section centre. Lay the knee patches, folded seams, pocket bellows, pleats and flaps on that surface. Check the whole pocket against each finger. Use a local tangent plane for rigid fittings. Following the cloth around tiny curves made the rivet rings fold over.
3. [Build the footwear](../scripts/play/senet-boots.mjs) on separate foot axes. Use the heel and toe sections to set the last. Flare the outside where both heels pushed through. Leave the gathered hem inside the shaft. Fit the counters, quarters, caps, tongues, eyelets and two crossing lace runs per shoe. Set heel and forefoot tread on the same floor with a gap under the instep. Raising the curved midsole once put it through the underside of each foot. Lowering its upper face and centre fixed that without changing the stance.
4. [Sample two drill and two leather swatches](../scripts/play/senet-drill.mjs) from the rear sheets. Test their boundaries with distinct synthetic colours that all pass the pigment filter. Break up repeated diagonal scratches in rest space. Check all eight renders at native scale for excessive grain and disappearing stitches.
5. Check strict triangle crossings within each new part and between garment layers and skin, including the 04 shirt. Allow contact between sewn components in the same layer. Rotate the lower body through 24 horizontal views and check for exposed skin below the waist with the arms hidden. These checks cover the neutral pose. Flexion and movement remain untested.

### Remaining differences

The sheet uses the same cameras as 04. For each native row from standing height 698 down to 30, compare both outside edges at half pixel coverage. The signed centre shift is the average of the two edge offsets. The width error is the absolute difference of those offsets. The method ignores the space between the legs and cannot judge seam placement or material quality.

| Painting | Mean absolute edge error in px | Mean signed centre shift in px | Mean absolute width error in px |
| --- | ---: | ---: | ---: |
| Front | 2.61 | +1.57 | 3.94 |
| Back | 2.24 | +0.42 | 3.93 |
| Right profile | 2.99 | +1.34 | 5.12 |
| Left profile | 2.84 | −1.16 | 4.39 |
| Right oblique | 5.52 | −0.10 | 10.81 |
| Left oblique | 5.05 | +4.81 | 2.55 |
| Rear 1 | 16.65 | −16.60 | 7.43 |
| Rear 2 | 21.70 | +21.70 | 10.70 |

The rear references use a larger pixel scale. The model sits too far left in the first and too far right in the second. The two boots also overlap differently in profile. Check the full stance against the pelvis and both feet before adjusting any camera. The shin folds still look more regular and the welt less worn than in the paintings. This comparison is for fitting, with no change to the game.

### Reproduce 05

Use the 04 prerequisites and a new output directory. To restore the existing page, serve the preserved `Reviews/senet-lower-05` directory instead.

~~~sh
work=$(mktemp -d)
mkdir "$work/sheet"
node scripts/play/senet-lower-audit.mjs "$ROOK_DONOR" "$work/lower.json" "$work/sheet/index.html"
cmp "$work/lower.json" docs/art-reference/hearth/senet-lower-05.json
node --test tests/senet-lower.test.mjs tests/senet-stance.test.mjs
python3 -m http.server 9110 --bind 127.0.0.1 --directory "$work/sheet"
~~~

## Standing fit and field shirt 04

[Inspect the fitting sheet](http://127.0.0.1:9109/) · [Body measurements](art-reference/hearth/senet-stance-04.json) · [Shirt measurements](art-reference/hearth/senet-shirt-04.json) · [Portrait pins](http://127.0.0.1:9108/notes)

This is an intermediate comparison. **Enlarge** shows one pair per row. **Overlay** registers each pair and the slider adjusts model opacity. The reference shows the entire costume. The render isolates the shirt, with blue construction surfaces on the hands and neck. Look at the upper-arm width, height of the cuffs, pocket angle, back seam and curved hem. Keep feedback on this sheet associated with its view name. This sheet is read-only. Keep pins on the earlier head study with that export.

### Body and camera decisions

- [Fit the torso, arms, hands and legs](../scripts/play/senet-stance.mjs) on the measured skeleton. Preserve the 03 head above 1415. Infer the torso under the fabric from side seams, belt and placket. Keep the upper arm clear of the chest using the actual arm weights through the armpit. Keep the hip pocket outside the figure when deciding the shape of the thigh.
- Start with the triangulated palm and individual finger chains. Move the thumbs clear of the index fingers. Relax the underside of the thumb web and the two affected toe webs locally on the connected surface. Subdivide below the shoulder, retaining the original indices. On the rounded body, 326 hand, 80 underarm and 16 toe crossings fell to zero. This tests strict, non-coplanar triangle crossings excluding shared vertices. The claim is limited to a stationary figure.
- Use the fitted joints in `rest` for the viewer. Keep `xyz` and the original marks. Only the six body cells informed the initial skeleton. All eight views informed subsequent inspection and camera registration. The rear paintings are larger and disagree about wrist spacing, foot spacing and posture. Keep one consistent figure. The rear left ankle remains a conspicuous mismatch.
- Correct the arm span below 1415 on every affected surface including the fitted joints, shirt and details. In the first shirt trial the front and back outline errors were 5.10 and 5.38 px. The final measured values are 1.23 and 1.34 px. Only compare like crops, resolutions and sampling rates.

Mean reprojection error in native pixels follows. The three columns distinguish the initial measurements, the changed anatomy alone, and the final cameras. Detection under fabric is an estimate. Overall joint error grew slightly, while fingertip alignment improved after registration.

| Sheet and marks | Measured | Fitted | Registered |
| --- | ---: | ---: | ---: |
| Body joints | 5.815 | 6.758 | 6.621 |
| Body finger chains | 7.759 | 7.128 | 4.759 |
| Body fingertips | 6.977 | 6.210 | 3.935 |
| Rear joints | 20.420 | 22.619 | 20.548 |
| Rear finger chains | 25.217 | 28.011 | 20.133 |
| Rear fingertips | 24.716 | 27.105 | 19.377 |

### Constructing and checking the shirt

1. The neutral paintings show full-length buttoned cuffs. Use them here. The service-door performance has its own sleeve treatment. Work from the 1743-unit measured frame. Senet's export height is 1637 mm.
2. [Build continuous sections](../scripts/play/senet-shirt.mjs) through the shoulders and both sleeves. Vary fold depth toward the elbows and side vents. Clip the neckline, wrists and curved shirttail with shared edge vertices. Three unexpected edge loops on an early trial were holes cut through the forearms by the hem rule. Check one connected shell, exactly four boundaries and no extra handles.
3. [Attach the details](../scripts/play/senet-tailoring.mjs) to the settled shell. Trace the turned collar around the neck. Fit the hem return, placket, left chest pocket, flap and dished snaps, cuff bands and gauntlet strips, back yoke and stitching. Twelve snaps include seven front, one pocket and two per sleeve. Weld closed loops. The 99 pieces contain 285,580 triangles, intended for neutral inspection. Each piece passes its own crossing check. Seams, bindings, snaps and the neckline deliberately enter the cloth at joins. Test the complete shirt against the body separately.
4. [Sample the cloth](../scripts/play/senet-twill.mjs) from four measured interiors of Senet's rear sheet. Overlap the repeat boundaries and transition from front to side coordinates along the ribs and arms. A reflected sample repeated entire elbow folds. Use the untextured mesh and the marker-colour test alongside the finished material. Confirm the unadorned shell has no visible skin between heights 924 and 1355 over 24 turns.
5. [Compare outside edges](../scripts/play/senet-shirt-audit.mjs) from 1350 to 911, using half coverage at four samples per native pixel. The body sheet errors in view order 1–6 are 1.23, 4.31, 3.50, 1.34, 2.89 and 2.03 px. The rear pair is at 12.47 and 9.15 px. Equipment in the artwork affects this measure, particularly the pouch in profile. It does not measure internal features, texture or approval.

### Reproduce 04

Use the same verified donor, Python environment, Node and FFmpeg as the portrait. Reuse the preserved `Reviews/senet-shirt-04` folder to restart its server. For a rebuild, serve only the new folder after comparing both reports.

~~~sh
work=$(mktemp -d)
mkdir "$work/sheet"
node scripts/play/senet-stance-audit.mjs "$ROOK_DONOR" "$work/stance.json"
node scripts/play/senet-shirt-audit.mjs "$ROOK_DONOR" "$work/shirt.json" "$work/sheet/index.html"
cmp "$work/stance.json" docs/art-reference/hearth/senet-stance-04.json
cmp "$work/shirt.json" docs/art-reference/hearth/senet-shirt-04.json
node --test tests/senet-stance.test.mjs
python3 -m http.server 9109 --bind 127.0.0.1 --directory "$work/sheet"
~~~

## Portrait 03

[Compare the six angles](http://127.0.0.1:9108/check.html#portrait) · [Eye and ear details](http://127.0.0.1:9108/check.html#detail) · [Rotate and pin](http://127.0.0.1:9108/?view=face-1&focus=gaze) · [Notes](http://127.0.0.1:9108/notes)

This is Senet's head and neck. Her standing study and clothing are next. The old [gallery 02](http://127.0.0.1:9073/?view=face-1&outfit=all&skin) stays intact. **Show gallery 02** swaps the comparison image only. Clicking a pair always opens 03. In the viewer choose **Place pin**, click the painting or the model, type a note and choose **Save note**. Pins for this export begin with `3999c4ba8142b592`. They keep the angle, zoom, layer visibility and frame. **Fine hair** controls sampling independently of pins. Turn it on and release the mouse for the settled render. Dragging thins the strands and uses native resolution. Outline mode and canvases exceeding 1.5 million pixels also use native resolution.

### What to inspect

- Look at the gaze head-on and at both three-quarter angles. Check the bridge, nostrils, lower lip and chin, and whether the highlights in the eyes feel right. Switch **Materials** off to inspect anatomy. The lip seam has a recessed inner surface.
- Turn off **Loose locks** to check ear shape and hairline. Look closely at the softer left ear and the short edge in front of the right ear. Check for dark paint left on the cheek when the loose strands disappear. **Hide hair** also removes the brows, lashes and contact shadow from the hair mass.
- Look at the [eight turns](http://127.0.0.1:9108/check.html#turns) for the depth of the tie and the profile above the forehead. Some outer loops repeat and thin ends can break up at native resolution. The crown and the rear curl silhouette differ from the painting. The neck ends before the shirt.

### Construction and checks

[Senet's pigments](../scripts/play/senet-pigment.mjs) use separate regions for the freckled cheek, lips, throat, each ear, both sides of the face, and four views of hair. Cut out the eyes, brows, nostrils and crossing locks. Fill hidden texels from within each region before interpolating. Test the masks with a colour that could pass either classifier to expose accidental overlap. Adjust missing areas in 3D. Keep the iris and pupil on the eye. The small shadow under the hair is sampled from a distance field around the fitted volumes. It turns with her head.

[Senet's hair](../scripts/play/senet-hair.mjs) uses radial intersections from inside the skull. Trace different temple boundaries on the two sides. Set the nape height before adding individual hairs. Seat the roots inside the scalp or the tied volume. Trace cheek strands from the front and ear curls from each side, then smooth the depth while respecting the visible skin. Check the root centres after rounding and trimming the mesh. Earlier trials exposed 69 floating roots and two long straight crown segments. Increase sampling in the long front sweeps. Check the fine loops edge-on to find collapsed curves.

The final study has 4,953 fibres including brows and lashes, with 864,080 triangles across all layers. This mesh is for close inspection. The tests check all exported roots and segment lengths, inner mouth crossings, visibility switches, drag, replay, the comparison slider and view restrictions on local pins. The root test measures the centre of the first cross-section. It cannot certify clearance along every strand. The real-time game still uses its previous people.

### Comparison with gallery 02

[Recorded measurements](art-reference/hearth/senet-portrait-03.json) · [Comparison code](../scripts/play/senet-portrait-audit.mjs)

Both versions use four samples per pixel, each with its own calibrated camera against the same reference cell. The outline is intersection over union with the segmented painting on rows 0 through 359, including the top of the neck. A pixel counts when at least half covered. Colour error is mean absolute difference per RGB channel on shared pixels, on a scale of 0 to 255. The shared area changes between versions.

| View | 02 overlap | 03 overlap | 02 colour error | 03 colour error |
| --- | ---: | ---: | ---: | ---: |
| Front | 82.4% | 83.8% | 12.89 | 17.24 |
| Right oblique | 84.3% | 89.5% | 24.18 | 19.34 |
| Right profile | 81.9% | 88.7% | 15.08 | 21.59 |
| Back | 81.2% | 85.6% | 16.35 | 19.14 |
| Left profile | 80.5% | 87.7% | 15.06 | 20.90 |
| Left oblique | 81.5% | 89.6% | 26.18 | 20.63 |
| Pooled pixels | 81.94% | 87.63% | 18.40 | 19.99 |

All six outlines improved. Only the two obliques improved in colour. The contact shadow and ear work reduced the new model's pooled error from 20.60 to 19.99. Treat likeness as an open review question. All six paintings have informed this work.

### Reproduce portrait 03

Use the donor, Python and reference setup below. For the existing review, run only the server command with the preserved folder under `~/Library/Application Support/Rook Meridian/Reviews/senet-portrait-03`. Keep 9108 assigned to that exact export.

~~~sh
export SENET_BASELINE="$HOME/Library/Application Support/Rook Meridian/Reviews/neutral-cast-02/senet"
work=$(mktemp -d)
export SENET_PORTRAIT="$work/senet-portrait-03"
node scripts/play/review-senet.mjs "$ROOK_DONOR" "$SENET_PORTRAIT"
node scripts/play/senet-portrait-audit.mjs "$SENET_PORTRAIT" "$SENET_BASELINE" "$work/portrait.json" --compare
cmp "$work/portrait.json" docs/art-reference/hearth/senet-portrait-03.json
node --test tests/senet-portrait.test.mjs tests/rook-layers-notes.test.mjs
node scripts/play/serve-layers.mjs "$SENET_PORTRAIT" 9108
~~~

## Structure 01

Senet's [portrait](art-reference/hearth/senet-01/face.png), [standing](art-reference/hearth/senet-01/body.png) and [reverse](art-reference/hearth/senet-01/rear.png) paintings are the source. [Gallery 02](http://127.0.0.1:9073/?view=face-1&outfit=all&skin) still shows the first pass. Its pins belong to that version. The first pass covered the anatomical head, eyes and joint registration.

### Measurement process

1. Find the crown and floor on the full-length front, then register the eye row. The tied curls add visible height above the skull. In our common 1743-unit working frame the eyes sit near 1580. Restore Senet's 1637 mm reference height when exporting. Keep the shoulder, elbow, hands, hips, knee and ankle solve independent of equipment edges.
2. [Register the cameras](../scripts/play/senet-measure.mjs) before triangulating. The right profile returned no face detection. On the left profile the detector put the chin about 14 px too high. Use the front detection and independent profile picks. Keep these picks separate from detector output. Only the near side supplies an eye or mouth corner. Keep the surface mark of each iris when estimating its deeper centre.
3. Translate the whole skull to the measured orbit frame before deforming the facial features. The first pass pulled just the front of the face down. Use Senet's own forehead, bridge, mouth, jaw, cheek and chin profiles. Evaluate the two obliques without using their points for triangulation. Their iris pairs informed camera centring, so this is a check of the fitted shape with calibrated cameras, not an independent validation set.
4. [Fit the anatomy](../scripts/play/senet-skin.mjs) before colour. Roll the lids round their own globes, then inspect actual eye exposure in both profiles. Inspect the chin and ear with the curled hair absent. Test strict crossings on the rounded mesh. The original solve had 16 crossing face pairs at the inner lip. Lift the upper inner rows before subdividing. Exclude pairs with a shared vertex and coplanar contact from this test.

### Measurements

[Machine-readable report](art-reference/hearth/senet-structure-01.json) · [Comparison script](../scripts/play/senet-measure-audit.mjs)

| Native portrait error in pixels | Gallery 02 | Structure 01 |
| --- | ---: | ---: |
| Front mean over 14 landmarks | 3.34 | 2.79 |
| Right oblique mean over 14 landmarks | 5.74 | 2.67 |
| Left oblique mean over 14 landmarks | 7.60 | 3.15 |
| Right profile edge, rows 145–335 | 3.17 | 1.33 |
| Left profile edge, rows 145–335 | 5.10 | 2.00 |

The comparison includes both camera and geometry changes. The facial samples cover central features and both corneal poles. They leave out ear anatomy, cheek width, skin, hair and clothing. The front nose error still reaches 7.43 px. Check the lower lip and chin in both obliques. The head test counted zero strict crossings on 35,486 triangles above the neck cutoff. Both far eyes were hidden in profile.

### Reproduce

Use the verified donor and Python setup from [the gallery guide](NEUTRAL-CAST.md#reproduce-the-review). Preserve the gallery folder unchanged.

~~~sh
export SENET_BASELINE="$HOME/Library/Application Support/Rook Meridian/Reviews/neutral-cast-02/senet"
work=$(mktemp -d)
node scripts/play/senet-measure-audit.mjs "$ROOK_DONOR" "$SENET_BASELINE" "$work/face.json"
cmp "$work/face.json" docs/art-reference/hearth/senet-structure-01.json
node --test tests/senet-measure.test.mjs
~~~
