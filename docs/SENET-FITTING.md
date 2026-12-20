# Mara Senet · neutral fitting log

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

### Next construction steps

- Measure her shirt and collar separately from the torso. Trace the open placket, pocket flap, shoulder straps, rectangular buckles, crossed webbing and belt back to front. Resolve the left notebook pouch against the rear turns. Continue through hands, cuff seams, trouser pockets, boot laces and soles. Hold posing and replacement until Jeremy has reviewed the neutral.
