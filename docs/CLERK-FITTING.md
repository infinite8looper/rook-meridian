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

## Standing 04

[Eight-view comparison](http://127.0.0.1:9191/) · [Measurements](art-reference/hearth/clerk-stance-04.json)

The four combinations of body and camera settings use the same 03 head. The central neck stays fixed from y1475 within 59 working mm of centre. Above y1523 the entire head cut is identical, including 66,233 skin vertices and 132,292 triangles. All 31,175 fibres remain. Crown height is 1743.309 in a 1743 mm working frame, within 0.33 mm of the target after scaling to 1820.

Front and back use x257 and x155. The profiles use x194.8 and x137.6. Body 2 and 6 turn +40° and −33°. The rear camera yaws are +135° and −144°. Body profile marks count only the visible side. Rear 1 lacks the left hand detection. Both rear heads turn farther than the shoulders. Their painted boots splay at different angles. The viewer lets you inspect all source cells against opaque blue static renders and switch body and cameras independently.

I lowered the outer shoulders and followed the painted wrist extension with the forearms. The thumb rays open away from the index fingers with all thirty phalanx lengths preserved. The single closed surface has 673 initial strict intersection pairs and zero after fitting across 75,618 tested triangles. Sampled hand to thigh gaps are 37.07 and 45.51 working mm before clothing. Both feet reach y29.694, the heels y30.685 and the balls y30.599. This leaves room for outsoles. Foot length is about 229 working mm.

| Native pixel mean | Initial | Cameras only | Stance only | Both |
|---|---:|---:|---:|---:|
| Body pose | 5.95 | 5.80 | 6.05 | 5.71 |
| Body fingers | 6.35 | 5.00 | 6.81 | 4.42 |
| Body tips | 5.37 | 4.16 | 5.95 | 3.56 |
| Body wrists | 5.09 | 4.28 | 5.56 | 3.78 |
| Rear pose | 17.26 | 15.36 | 16.60 | 14.77 |
| Rear fingers | 21.83 | 20.21 | 20.58 | 19.01 |
| Rear tips | 22.43 | 21.33 | 20.58 | 19.54 |
| Rear wrists | 11.06 | 10.53 | 14.03 | 13.61 |

The near rear fingertips sit 11.63 and 16.50 px low relative to the painted rows 801 and 800. Rear wrist error increased. The near heels and far toes stay within the frontal and direct back boots. Both profiles fit the nearer boot, with the far toe extending up to 5.96 px. In the larger rear obliques the nearer heels reach 23.14 and 8.97 px outside, the far toes 43.98 and 27.70 px outside. I retained the single neutral stance and foot length. The boot fit should preserve clearance in 3D even where the drawings disagree.

### Repeat 04

Run with the same donor and the 03 archive. The two study folders and JSON reports matched byte for byte. All five tests passed.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export CLERK_03="$reviews/clerk-portrait-03"
scratch=$(mktemp -d /private/tmp/clerk-stance.XXXXXXXX)
for pass in first second
do
  node --max-old-space-size=4800 scripts/play/clerk-stance-review.mjs "$ROOK_DONOR" "$CLERK_03" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/clerk-stance-04.json
CLERK_04="$scratch/first" node --test tests/clerk-stance.test.mjs
# When port 9191 is free
node scripts/play/clerk-stance-review.mjs serve "$scratch/first"
```

## Deck jacket 05

[Eight cameras and 24 turns](http://127.0.0.1:9194/) · [Construction audit](art-reference/hearth/clerk-shirt-05.json)

The frozen 04 anatomy and 03 head are the fit references. The jacket follows independently measured front and back widths and both profile depths. The standing collar has a dark raised rim and cream stripe. Its cut descends from y1556 at the nape to y1460 at the front. The inset zipper has 190 interleaved teeth, a slider, a pull wire and a lower stop. Both chest pockets have returned pointed flaps, metal rivets and snaps. The lower fronts have slanted openings. The yoke, quilting, elbow shields, waist tabs, separate cuff facings, button hardware, perimeter returns and linings use 645 meshes including reversed linings. Counts for concealed teeth and exact hardware construction are interpretations. Nineteen sampled swatches and seven source masks supply the painted colours, grain and local compression.

The shell is connected, with four openings, Euler characteristic −2 and no pinched fans. No strict crossings were found against the body, within the shell or inside an individual applied piece. There are 10,730 shell/detail contacts and 26,735 contacts among attached pieces including folded returns. Opening-to-skin vertex gaps are 17.85 working mm at the hem, 7.32 at the neck, 6.57 at the left cuff and 7.46 at the right. Both hand-to-hem vertex gaps exceed 102 mm. The turns showed no exposed construction blue in the protected area, missing reverse surfaces or centre holes.

Mean outline errors in native pixels were 1.54, 3.53, 2.87, 1.94, 2.61 and 1.69 across body 1–6. The larger rear obliques measured 7.90 and 17.54. The rear sleeves follow the shared standing wrists. The collar reads broader at the throat, and the quilt and zipper are more regular than the original. The wrist placement and rear forearm sweep remain the most visible differences. The lower garment and hands use blue inspection material.

### Repeat 05

The two exports and reports matched byte for byte. All four tests passed, including complete geometry regeneration and the read-only server checks.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export CLERK_03="$reviews/clerk-portrait-03" CLERK_04="$reviews/clerk-stance-04"
scratch=$(mktemp -d /private/tmp/clerk-shirt.XXXXXXXX)
for pass in first second
do
 node --max-old-space-size=5000 scripts/play/clerk-shirt-review.mjs "$ROOK_DONOR" "$CLERK_03" "$CLERK_04" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/clerk-shirt-05.json
CLERK_05="$scratch/first" node --max-old-space-size=5000 --test tests/clerk-shirt.test.mjs
# When port 9194 is free
node scripts/play/clerk-shirt-review.mjs serve "$scratch/first"
```
