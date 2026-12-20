# Lantern lookout · Portrait 03

Mair's daughter is the young adult in the rust flight jacket. This is a head and neck candidate for visual review. It ends at the lower neck and has no outfit, pose, animation or game integration. The [portrait workbook](http://127.0.0.1:9154/) turns one model and records pins. The [comparison](http://127.0.0.1:9154/check.html) shows the six paintings beside the model, with a gallery 02 switch, overlay, eight details, eight extra turns and four layer checks.

## Evidence

The [reference set](art-reference/hearth/lookout-01/reference.json), its [portrait](art-reference/hearth/lookout-01/face.png), [standing](art-reference/hearth/lookout-01/body.png) and [rear](art-reference/hearth/lookout-01/rear.png) sheets and original detections are unchanged. The [audit](art-reference/hearth/lookout-portrait-03.json) identifies these inputs, the archived gallery page, this model, page, comparison and pin namespace by digest. All colour comes from the lookout's portrait cells. Gallery 02 supplies a comparison.

The standing sheets confirm the short cut, uncovered head, high ribbed collar, light reflective band and bare hands. They give no firm evidence of handedness. Keep the detached side region of body-6 and the fragmented head mask in rear-1 in mind for standing work. The shared landmark solver filters lateral mask islands. Only the head through 1470 fitting mm, its inserts and its hair enter this portrait. No vertices below the cut or limb joint records are exported. A small dark point appears on each lobe. It is a pigment mark here. The paintings do not clearly establish a jewellery shape.

### Camera observations

Each cell is 512 px square. Positive yaw shows her right side. The row column is the nominal image row for the 1615 mm eye plane before perspective and roll. The last column gives the mean distance between the observed and projected triangulation marks, in pixels.

| Cell | Evidence and exclusions | Yaw ° | px/mm | Centre x | Row | Roll ° | Mean |
|---|---|---:|---:|---:|---:|---:|---:|
| 1 | Both irises, closed lips, cheek spot on her right, fringe crossing the right brow | 0 | 1.526 | 274.8 | 191.6 | −0.24 | 1.58 |
| 2 | Right oblique, far eye partly occluded, lobe and cheek spot visible | 34.5 | 1.456 | 251.8 | 186.9 | −0.46 | 3.23 |
| 3 | Right profile, near iris at 377,183 and nose at 423,233 | 90 | 1.407 | 247.4 | 182.5 | 0.20 | 1.81 |
| 4 | Nape, ear edges and short curls, no face picks | 180 | 1.490 | 258.2 | 191.0 | 0 | — |
| 5 | Left profile, near iris at 148,180 and nose at 95,231, high part on her left | −90 | 1.413 | 273.1 | 181.1 | −0.25 | 1.85 |
| 6 | Left oblique, exposed part and temple, small mask hole near far eye | −35.4 | 1.439 | 268.5 | 184.8 | −1.84 | 4.04 |

[Registration](../scripts/play/lookout-measure.mjs) uses 18 front marks and 16 per profile. Correct the profile bridge, nose, lips, chin and visible iris in cell coordinates. Omit the far iris and far mouth corner from each profile. The eye marks refer to the front of a globe, so the solver target lies 16 mm behind the mark. The obliques supply checks on the landmark solve. Their cameras, curl masks and visual comparisons informed this work. They cannot serve as unseen validation. The small segmentation holes in the hair and face stay in the overlap metric.

## Construction

The verified CC0 donor and shared measured solver operate in 1743 mm fitting space. The export scales coordinates to her 1774 mm design stature. The [surface](../scripts/play/lookout-skin.mjs) narrows the temples and jaw, tilts the ears and adjusts the lobes, back of the skull and neck. Two subdivision passes retain continuous attachment. A profile curve controls the bridge through the chin. The lids, cheek, lip corners, closed mouth lining and orbital depth receive local adjustments. The two globes move forward with the eyelids by 1.49 fitting mm. Their final front poles project within 1.06 px of both front observations, 0.56 and 4.94 px of the profile observations, and at most 4.47 px from the oblique marks.

[Skin and hair colour](../scripts/play/lookout-pigment.mjs) use masked regions for the skin, lips, each ear and cheek, throat, nape, brow, hair and six curl charts. Clean skin fills concealed patches when brows or hair are switched off. The dark brown iris, rim, pupil and glints shade the globe under the upper lid. A darker crease, lower waterline and a separate arc of lashes give the opening depth. The front cheek spot and profile lobe points remain on their anatomical sides as the model turns.

[Hair](../scripts/play/lookout-hair.mjs) starts with a close foundation over this measured skull. A high part on her left releases waves toward her right brow. Front guides follow the painted S curves and use the actual depth of the head and surrounding curls. Other fibres grow along surface rays into overlapping loops, finer temple wisps and a tapered nape. Each point uses its angle in the resting head to blend two adjacent hair charts. Only the directional highlights change with the camera. Hair volume, curls, loose ends and brows with lashes have separate controls. The Materials switch reveals the construction surfaces. Fine hair resolves four samples per pixel at rest on supported canvas sizes. Edge mode and dragging use one.

## Checks and limits

The [comparison audit](../scripts/play/lookout-portrait-audit.mjs) uses the same source cells, four samples per pixel and rows 0 through 359 for both studies. IoU is silhouette intersection over union. RGB is mean absolute channel difference on pixels covered in both painting and rendering. The shared area changes between studies. The collar enters the last rows of the paintings. Unmodelled clothing, lighting and mask errors affect the scores.

| Cell | 02 IoU | 03 IoU | 02 RGB | 03 RGB |
|---|---:|---:|---:|---:|
| 1 | .7991 | .9230 | 10.64 | 13.18 |
| 2 | .8463 | .9207 | 20.31 | 16.05 |
| 3 | .8648 | .9364 | 11.73 | 15.41 |
| 4 | .7318 | .9051 | 16.67 | 11.34 |
| 5 | .9075 | .9125 | 12.96 | 17.98 |
| 6 | .8074 | .9355 | 22.77 | 17.66 |

All six outlines improve over the gallery. Channel error increases in front and both profiles, and decreases in both obliques and the back. The side portraits disagree about head depth. The left profile still has more hair at the back and less exposed eye than the painting. The oblique far eye, lobe shape, density of the fringe, pointed tips at the nape and pigment near the temples warrant review. Areas under the hair are inferred from nearby skin. Fine strands can break into dots at small sizes.

- The rounded cut skin has 131,142 triangles and zero detected strict self-crossings. The test excludes shared vertices and coplanar contact. The entire portrait has 2,216,098 triangles. This is an offline review mesh.
- The 15,246 fibres include 650 brow hairs and 210 lashes. The first cross-section centres sit at least 0.668 fitting mm behind the sampled skin along their placement directions. This tests attachment depth. It does not prove closed volume, collision freedom or strand separation.
- Depth tests at the six painted cameras give 436 and 438.75 px² of eye exposure in front. Profiles expose only the near eye at 65.75 and 66.25 px². The back exposes neither eye.
- The 24 single-sample turns use the frontal scale, centre x 256, zero roll and 15° steps. No samples touch the top or lateral frame edges and no gaps appear in the central 104 by 205 px test rectangle. The bottom intentionally cuts through the neck. At 120° and 240° the near eye still shows a sliver at the outer corner. A sixfold linear close render of the lids, lashes and globes showed about 6 px² there on either side. The far eye stays hidden.
- The tests exercise the exported page in a JavaScript canvas harness, including a turned gaze pin with ten flags and identical pixels on replay. A separate check calls the append/read handler against a disposable private copy. Browser layout and interaction speed remain unverified.

The archived study starts with `af97043e46d12d29`. Two clean builds produced identical folders and audit files. All six tests passed with the donor and viewer available. The live files matched the archive after accounting for the viewer’s injected comparison link and study identifier. The live notes count remained zero across a repeat pin test on a temporary copy.

## Reproduce

Use the [fitting environment](CAST-FITTING-GUIDE.md) with Node 22, ffmpeg, the verified donor directory in `ROOK_DONOR` and the fitting interpreter in `ROOK_PYTHON`. Keep the original gallery 02 review available. Run from the checkout root.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
baseline="$reviews/neutral-cast-02/lookout"
work="$(mktemp -d)"
for name in first second
do
  node scripts/play/lookout-portrait.mjs "$ROOK_DONOR" "$work/$name"
  node scripts/play/lookout-portrait-audit.mjs "$work/$name" "$baseline" "$work/$name.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/lookout-portrait-03.json
LOOKOUT_PORTRAIT="$work/first" node --test tests/lookout-portrait.test.mjs
```

For an existing archive use `LOOKOUT_PORTRAIT="$reviews/lookout-portrait-03" node --test tests/lookout-portrait.test.mjs`. If port 9154 is free, start the archived viewer with `node scripts/play/serve-layers.mjs "$reviews/lookout-portrait-03" 9154`. Keep the pin log beside its matching review. Each changed build needs a fresh folder and its own pin namespace.
