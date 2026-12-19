# Mara Senet · neutral fitting log

## Structure 01

Senet's [portrait](art-reference/hearth/senet-01/face.png), [standing](art-reference/hearth/senet-01/body.png) and [reverse](art-reference/hearth/senet-01/rear.png) paintings are the source. [Gallery 02](http://127.0.0.1:9073/?view=face-1&outfit=all&skin) still shows the first pass. Its pins belong to that version. The new work covers the anatomical head, eyes and joint registration. The dressed study is in progress.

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

- Separate warm skin and freckles from the loose dark strands across the cheeks. Inspect both profiles and the brow area with hair disabled. Preserve the ears under the temporal curls. Use a separate eye surface and avoid baking the pupil into the skin.
- Follow the [hair research](CAST-HAIR-RESEARCH.md) for her own cut. Measure the swept hair at her temples and crown, tie location, uneven mass of curled hair, free spiral ends, side strands and fine wisps at the nape. Check from the rear before adding fine strands. Compare identical samples per pixel and inspect root depth.
- Measure her shirt and collar separately from the torso. Trace the open placket, pocket flap, shoulder straps, rectangular buckles, crossed webbing and belt back to front. Resolve the left notebook pouch against the rear turns. Continue through hands, cuff seams, trouser pockets, boot laces and soles. Hold posing and replacement until Jeremy has reviewed the neutral.
