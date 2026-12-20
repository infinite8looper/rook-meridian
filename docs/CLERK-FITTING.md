# Motor pool clerk

The ID `clerk` links the gallery to the [01 manifest](art-reference/hearth/clerk-01/reference.json). The [head](art-reference/hearth/clerk-01/face.png), [standing](art-reference/hearth/clerk-01/body.png) and [rear](art-reference/hearth/clerk-01/rear.png) paintings show a tall, lean man with a close crop, a long bridge to the nose, a level gaze, short moustache and stubble. The high navy jacket has a narrow cream stripe and two distinct breast pockets. The trousers are straight charcoal, with low, dark lace boots. The rear views turn the head further than the torso. The profiles each obscure one hand. There is no clear jewellery or eyewear.

## Portrait 03

[Compare with the paintings and gallery 02](http://127.0.0.1:9188/check.html) · [Turn and pin](http://127.0.0.1:9188/) · [Measured audit](art-reference/hearth/clerk-portrait-03.json)

The fit starts with the verified male MPFB donor in 1743 mm working space. Export scale is 1820/1743. The front standing crown, pupil and tread rows 8, 47 and 708 establish the vertical scale. I registered 28 landmarks in his 512 px portrait cells, including helix, ear bowl and lobe anchors. The pupils in face 1 are (206,175) and (313,175). Faces 3 and 5 show only the nearer eye at (378,176) and (129,176). I discarded the detector's hidden side marks in memory and replaced the high chin estimates with rows 366 and 365. The original detection files stay intact. The two oblique views inform yaw through the pupils and nose. They also guided visual adjustments and were excluded from triangulation. The rear camera uses the contour alone. Standing head crops use independent local framing.

| Face | Yaw ° | Mean / max landmark px | 02 → 03 silhouette IoU | 02 → 03 shared RGB error |
|---|---:|---:|---:|---:|
| 1 | 0 | 1.09 / 3.97 | .718 → .963 | 6.87 → 11.04 |
| 2 | 31.875 | 5.85 / 19.62 | .700 → .948 | 19.59 → 14.83 |
| 3 | 90 | .85 / 2.04 | .821 → .981 | 13.23 → 15.79 |
| 4 | 180 | — | .693 → .945 | 16.29 → 11.94 |
| 5 | −90 | .91 / 2.59 | .824 → .978 | 12.04 → 14.07 |
| 6 | −33 | 6.40 / 20.41 | .700 → .965 | 17.88 → 16.89 |

The landmark columns compare projected observations. The silhouette and colour columns compare rendered pixels above row 360. Colour error rose in the frontal and both side views. The temples have a stronger edge than the painted fade, the rear of the ear is simpler, and the upper lip still reads thinner in profile. The standing paintings show a tighter haircut. The coat and its high cream stripe belong to the next garment study.

Two refinements preserve the fitted lids, nose, cheeks, lip contact, ears and neck. The outer eyelid gap narrows to about 1.4 working mm. The skin and internal mouth seal give 141,206 triangles and zero strict crossings. All 24 turns show coverage over the crown and no exposed blue below the neck in the portrait crop. Each profile shows 23 px² of near iris and zero area from the far eye. The measured visible eye surface and fitted globe centre remain distinct.

The clipper fade follows the temples and nape. Individual tight curls, stubble, brows and lashes contribute 31,175 fibres. Twenty-four pigment regions separate facial skin, cheeks, ears, throat, lips, eyes, brows, short beard and scalp. Each region claims only source pixels inside its mask. Turn off individual layers to check the base or switch off Materials for an opaque blue inspection.

### Repeat 03

Use Node 22 and the local `ROOK_DONOR` and `ROOK_PYTHON` paths from the [fitting guide](CAST-FITTING-GUIDE.md). Run each build into a new directory. Use a disposable pin log for testing.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export CLERK_BASELINE="$reviews/neutral-cast-02/clerk"
scratch=$(mktemp -d /private/tmp/clerk-portrait.XXXXXXXX)
for pass in first second
do
  node scripts/play/clerk-portrait.mjs "$ROOK_DONOR" "$scratch/$pass"
  node --max-old-space-size=4900 scripts/play/clerk-audit.mjs "$scratch/$pass" "$CLERK_BASELINE" "$scratch/$pass.json" "$scratch/$pass-render"
done
diff -qr "$scratch/first" "$scratch/second"
diff -qr "$scratch/first-render" "$scratch/second-render"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/clerk-portrait-03.json
CLERK_03="$scratch/first" node --test tests/clerk-portrait.test.mjs
```

Serve a fresh copy with `node scripts/play/serve-layers.mjs "$scratch/first" 9188` when that loopback port is available.
