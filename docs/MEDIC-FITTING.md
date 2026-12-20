# Slate medic · Portrait 03

[Turn and annotate the portrait](http://127.0.0.1:9189/) or [compare six paintings, features, layers and free turns](http://127.0.0.1:9189/check.html). Use the overlay to compare with gallery 02. This head and neck study awaits visual review.

## Observations

The [medic](art-reference/hearth/medic-01/reference.json) aboard the transport is a middle-aged woman designed at 1675 mm. Her own [portraits](art-reference/hearth/medic-01/face.png) show a freckled face, warm dark irises, defined cheekbones, both ears exposed and two dark plaits swept back into a small wrapped bun. Silver wisps run through the side hair. No clear jewellery or eyewear appears. The [standing](art-reference/hearth/medic-01/body.png) and [rear](art-reference/hearth/medic-01/rear.png) sheets show a cream jacket with green yoke and side panels, high collar, orange opening on her left breast and an orange cross patch on the back. The green trousers have paler cargo pockets and knee panels. Boots have black laces. Both hands hang down. The paintings give no clear handedness clue. Her head turns farther toward the viewer than the shoulders in both rear obliques.

[Camera registration](../scripts/play/medic-measure.mjs) preserves the original observations. The 18 new 3D points use the front plus one or both profiles. Their coordinates use a 1631 mm fitting eye height. Each visible iris locates the globe apex with a 16 mm centre setback. In both profiles the detector invented a far eye and stopped inside the chin. Both obliques are held out of triangulation and used in camera registration, pigment and visual checks. Coordinates below are local to the six 512 px cells.

| Portrait | Yaw | Pixels/mm | Evidence |
|---|---:|---:|---|
| Front | 0° | 1.668 | Pupils around (209,187) and (309,187). Hairline meets the centre at row 72. Ear rims span x126–389. |
| Right oblique | 34.1° | 1.682 | Ear bowl, near temple and far eye exposed. Low knot behind the ear. |
| Right profile | 90° | 1.665 | Iris (377.5,188), nose (432,236), chin (388,360). Bun occupies about x54–151. |
| Rear | 180° | 1.682 | Knot near (263,244), both ear backs and irregular nape visible. |
| Left profile | −90° | 1.664 | Iris (134,186), nose (80,235), chin (124,360). Ear visible beneath the upper braid. |
| Left oblique | −34.8° | 1.650 | The near brow rises and hair reaches nearly to the top edge. Roll −1.67°. |

## Construction

The [head](../scripts/play/medic-skin.mjs) uses the verified female CC0 donor, measured bridge, mouth and chin, fitted ear rims, eyelids, globes and an inner mouth surface. The neck cut is at 1472 fitting mm. The top of the hair is at 1738.956 mm. Portrait OBJ and joint downloads retain the study convention of scaling coordinates by 1675/1743. The standing study registers sole and hair together.

The [hair](../scripts/play/medic-hair.mjs) has a separate cap and bun core. Nine swept, 14-sided locks form the two three-way plaits and wrapped knot. The material follows the curve of each lock. There are 612 fine filaments on those locks, 7,796 short strands, 876 silver strands, 930 brow hairs and 259 lashes. [Pigment](../scripts/play/medic-pigment.mjs) comes from her own masked face sheet. Separate samples cover the ear backs, outer rims and bowls. Padded areas use their own island and distant projections fade. Eighteen mask overlap checks found zero conflicts. A test replacing the brow, lip and iris pixels with magenta left the skin samples unchanged.

## Evidence and limits

The [report](art-reference/hearth/medic-portrait-03.json) measures silhouette intersection over union and mean absolute RGB error on shared foreground in rows 0–359 at four samples per pixel. Each study uses its own cameras, so the shared support changes. Bare errors use 15 projected skin or globe points for the front and obliques and the exposed face outline in rows 145–335 on profiles.

| Cell | 02 overlap | 03 overlap | 02 RGB | 03 RGB | 02 bare px | 03 bare px |
|---|---:|---:|---:|---:|---:|---:|
| Front | .7542 | .9483 | 11.00 | 11.86 | 3.10 | 2.20 |
| Right oblique | .7169 | .9189 | 24.15 | 15.82 | 4.80 | 3.29 |
| Right profile | .8143 | .9606 | 11.88 | 16.85 | 2.96 | 1.46 |
| Rear | .7301 | .9442 | 20.26 | 12.63 | — | — |
| Left profile | .7688 | .9542 | 10.98 | 15.77 | 3.22 | 1.35 |
| Left oblique | .7054 | .9283 | 22.86 | 17.57 | 4.90 | 4.00 |

All six overlaps and five measured bare errors improved. Colour error increased in the front and both profiles. Each profile shows only its near globe, with 78.25 and 77.75 px² of coverage respectively. The upper ears, lower lobe tips, temple edges and brow hairs remain more angular than the paintings. The bun looks fuller in profile and the rear ear creases are less defined.

The portrait has 1,133,178 triangles. The 132,926 rounded head triangles showed zero strict self-crossings. All nine locks intersected their supports. All three root vertices on each of the 10,473 fibres passed their local test, with depths 0.1063–1.7717 mm. The tests use a one-sided frontal or radial depth field or the local inscribed radius of a braid section. They cannot establish watertightness or fibre separation. The turn test checks top and side clipping and a central coverage rectangle. It excludes the open neck.

## Rebuild

Use Node 22, ffmpeg and Python with NumPy. Set ROOK_DONOR to the verified MPFB source folder and ROOK_PYTHON to the Python executable.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export MEDIC_BASELINE="$reviews/neutral-cast-02/medic"
work="$(mktemp -d)"
for n in first second
do
  node scripts/play/medic-portrait.mjs "$ROOK_DONOR" "$work/$n"
  node scripts/play/medic-portrait-audit.mjs "$work/$n" "$MEDIC_BASELINE" "$work/$n.json"
done
diff -rq "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/medic-portrait-03.json
MEDIC_PORTRAIT="$work/first" node --test tests/medic-portrait.test.mjs
~~~

The builds and reports matched byte for byte, including the archive of study `6fbf0caa304cd817`. All seven tests passed. The viewer script replayed a pin with focus, angle, zoom and ten flags. The note endpoint used a disposable copy. The comparison test exercised the layer overlay at 0%, 50%, 73% and 100%. The 24 turns passed the border and central coverage checks. Browser layout and personal approval remain open.

If the review port is free, run `node scripts/play/serve-layers.mjs "$reviews/medic-portrait-03" 9189`. Preserve the separate note log.
