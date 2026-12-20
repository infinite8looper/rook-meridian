# Medical porter

The gallery ID is `porter`. The [revision 01 manifest](art-reference/hearth/porter-01/reference.json) links her own [portrait](art-reference/hearth/porter-01/face.png), [standing](art-reference/hearth/porter-01/body.png) and [rear](art-reference/hearth/porter-01/rear.png) sheets to the deck faces and deck uniforms paintings. Preserve the original detections. The fit uses the checked female MPFB hm08 donor in 1743 mm working space and exports at her recorded 1660 mm.

## Portrait 03

[Compare paintings and gallery 02](http://127.0.0.1:9170/check.html) · [Turn and pin](http://127.0.0.1:9170/) · [Audit](art-reference/hearth/porter-portrait-03.json)

- Face 1 has a broad level gaze, amber brown irises, sharply angled brows, freckles crossing both malar planes and a small mark on her left by the mouth. The young adult brief and painted forehead creases coexist. Preserve the creases and the relaxed lip contact.
- Faces 3 and 5 expose her right and left ears respectively. The far eye and far lip corner are hidden. The lobes hang below the nose. Native chin rows 372 and 367 replace the detector's high guesses. The second profile sits seven pixels higher at the pupil. Face 4 shows directional dark curls gathering low, fine stray nape hairs, no clear part, tie or earrings.
- Faces 2 and 6 informed the iris and nose registration and visual adjustments. They are excluded from triangulation. These are checks on a common shape, not blind validation.
- Body 1 and 4 show a cream and olive medical top, an asymmetric rust closure, a cross on the back, sage cargo trousers and dark lace boots. The obliques expose different amounts of the far arms. Profiles 3 and 5 occlude one hand. Neither neutral hand establishes handedness. Both rear angles show a more pronounced head turn than the torso. The smaller standing heads have a tighter, higher gathering than the portrait.

The front standing eye row 56.5, crown 9 and tread 714 set eye height. In the 512 px portrait cells the front aim is x258 and the profile axes are x215 and x297. Twenty-eight observations include separate tragus-region, helix and lobe anchors. Eye surface targets and internal globe centres remain distinct. The continuous ear folds, eyelids, lips and nose are sculpted before and after local refinement. The mouth has an internal seal. Separate scalp, pulled roots, loose ringlets, fine nape strands, brow and lash geometry use her own masked pigments. The raw frontal projection cannot run over the back of her head.

| Face | Yaw ° | Mean / max landmark px | 02 → 03 silhouette IoU | 02 → 03 shared RGB error |
|---|---:|---:|---:|---:|
| 1 | 0 | 1.06 / 3.40 | .758 → .958 | 11.56 → 13.38 |
| 2 | 33.25 | 6.83 / 25.12 | .749 → .903 | 26.20 → 18.63 |
| 3 | 90 | 1.12 / 3.06 | .883 → .964 | 12.36 → 17.55 |
| 4 | 180 | — | .742 → .956 | 21.85 → 12.04 |
| 5 | −90 | .85 / 2.01 | .819 → .959 | 11.26 → 17.21 |
| 6 | −33.5 | 6.23 / 22.36 | .754 → .921 | 24.32 → 18.85 |

These camera residuals measure projected landmarks. They do not measure the rendered skin. The oblique lower lip and chin still sit farther in than the art. Direct colour errors rose in the front and both profiles after separating the islands and reconstructing eyes and brows. The cheek contour, nostril shadows and temples remain sharper than painted. The rear now has 2,400 extra filaments around the lower curls and outline. Its curl clusters still read tighter and less glossy. Inspect the eight smaller registered head comparisons alongside the six portrait views.

In 24 rotations at 15° increments there are zero exposed samples in the defined crown and blue cutoff regions. Both profiles show only the near iris and sclera. The scalp wrap shares its final meridian with the first. The skin and oral seal have zero strict crossings over 140,810 triangles. That test excludes eyes and hair. The assembled portrait has 1,955,810 triangles and 15,644 fibres. The local pin namespace starts with `ea47467a08f93e43`. All ten flags, including fine sampling, are replayed. This is a neutral review pending visual signoff.

### Repeat 03

Use Node 22 and the checked donor directory from the [cast fitting guide](CAST-FITTING-GUIDE.md). Two local exports, both HTML pages, the capture directories and JSON reports matched byte for byte. Seven tests passed, including a pixel replay and an isolated server log. To serve an independent copy use `node scripts/play/serve-layers.mjs "$scratch/first" 9170` when the port is free.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PORTER_BASELINE="$reviews/neutral-cast-02/porter"
scratch=$(mktemp -d /private/tmp/porter-portrait.XXXXXXXX)
for pass in first second
do
  node scripts/play/porter-portrait.mjs "$ROOK_DONOR" "$scratch/$pass"
  node --max-old-space-size=4900 scripts/play/porter-audit.mjs "$scratch/$pass" "$PORTER_BASELINE" "$scratch/$pass.json" "$scratch/$pass-render"
done
diff -qr "$scratch/first" "$scratch/second"
diff -qr "$scratch/first-render" "$scratch/second-render"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/porter-portrait-03.json
PORTER_03="$scratch/first" node --test tests/porter-portrait.test.mjs
```
