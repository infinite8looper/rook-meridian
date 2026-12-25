# Guard

## Portrait 03

[Matched paintings and turns](http://127.0.0.1:9190/check.html) · [Pin viewer](http://127.0.0.1:9190/) · [Paintings](art-reference/hearth/guard-01/face.png) · [Measurements and checks](art-reference/hearth/guard-portrait-03.json)

The gallery ID is `guard`. His reference lists a stocky younger man, 1780 mm. The shared fitting frame is 1743 mm. The OBJ vertices and joint coordinates scale by 1780/1743 on export. Measurements in the scripts and the embedded model use the fitting frame. Positive X points to his right, Y points up, and Z points forward.

### Measurement and interpretation

All six head cells are 512 × 512. On the standing front the helmet, eyes and sole sit near rows 10, 62.5 and 709. The portrait eye plane is y=1619. The front pupil centres are (221,197) and (321,197). Each profile contributes one visible eye at (397,202) and (129,202) respectively. The detector placed the profile chin on the stubble at rows 366 and 370. The hand trace uses the lower edge at row 388 on both sides. The 21 fitted landmarks use the front and visible profiles. The oblique landmarks test reprojection independently of the point solve. Both obliques informed camera registration, surface shape and pigment. The final eye globe poles project 0.40 and 0.52 pixels from the frontal marks. The largest error in those projections is 5.31 pixels in the left oblique.

The fitted jaw, ears, orbital ridges and neck form a connected surface with an open cut below the throat. The eyes, lip recess, angular brows, lashes, stubble, close curls and exposed forelocks are separate. Sixteen non-overlapping pigment masks separate the guard's own skin, ears, hair and shell materials. Ear samples come from the two profiles. A curved dome, liner, shaped ear relief, cloth binding, loop patches and recessed screws follow the close paintings. The full-length paintings show a different front mounting plate and side rails. The close portrait takes precedence. None of these views show a chin sling. The hidden hair and lining are inferred.

The shell remains slightly narrower than the frontal painting. The ear rims look rounder, the brows heavier, and individual beard hairs and forelock tips are more distinct. The sideburn outline is sharper than the painting and the back curls leave more exposed nape. The uniform follows in its own study.

### Comparison and limits

The comparison uses the largest detector contour and four samples per pixel. The overlap is intersection over union in native rows 0–359. Colour error is the mean absolute RGB channel difference over the intersection. This region excludes the bottom of the chin and includes some collar pixels in profile. The matched views show the whole chin. The frontal contour misses parts of the dark outer shell beside the ears. Both versions use the same mask.

| View | 02 overlap | 03 overlap | 02 colour error | 03 colour error |
| --- | ---: | ---: | ---: | ---: |
| Front | .7832 | .9312 | 10.84 | 14.77 |
| Right oblique | .8317 | .9548 | 25.58 | 17.36 |
| Right profile | .9391 | .9487 | 15.21 | 19.32 |
| Back | .7529 | .9529 | 12.84 | 18.30 |
| Left profile | .9190 | .9551 | 14.36 | 17.81 |
| Left oblique | .7788 | .9518 | 24.36 | 17.81 |

Mean overlap rose from .8341 to .9491. Mean colour error rose from 17.20 to 17.56, with improvements on both obliques and regressions in the other four views. All 24 reduced turn images clear the frame edges and show no holes in the central test region. The profile views hide the far eye.

The first ring of each of the 11,545 fibres is inside the head on its sampling rays. Each final ring clears it. The rounded skin has zero strict self crossings or strict crossings with the lip recess and helmet parts. The hair cap and helmet dome have zero strict self crossings. All 776,304 hair-layer triangles were checked against the outer dome, with 151 reaching the same spatial cells and zero strict crossings. These tests allow the roots to enter the skin, coils to touch each other and fittings to meet the shell. They do not test movement.

### Rebuild the portrait

Two fresh exports and reports matched byte for byte. The archived study is in `Reviews/guard-portrait-03`. Use Node 22, ffmpeg and the local donor path in `ROOK_DONOR`. Set `ROOK_PYTHON` if the fitting environment uses a separate Python interpreter. The pin replay test uses an isolated store.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export GUARD_BASELINE="$reviews/neutral-cast-02/guard"
export GUARD_PORTRAIT="$work/guard-portrait-03"
node scripts/play/guard-portrait.mjs "$ROOK_DONOR" "$GUARD_PORTRAIT"
node scripts/play/guard-portrait-audit.mjs "$GUARD_PORTRAIT" "$GUARD_BASELINE" "$work/portrait.json"
cmp "$work/portrait.json" docs/art-reference/hearth/guard-portrait-03.json
node --test tests/guard-portrait.test.mjs
# Only when the original service has stopped
node scripts/play/serve-layers.mjs "$GUARD_PORTRAIT" 9190
```
## Standing structure 04

[Four-way comparison](http://127.0.0.1:9193/) · [Measurements](art-reference/hearth/guard-stance-04.json)

The original 03 cut matches its archive. The fitting protects every vertex at y≥1515 mm and the central 110 mm of the neck down to y=1460, a total of 67,622 unchanged vertices. The outer clavicle and sleeves initially stood above the vest. Lowering the outer shoulder slope and adjusting the arm position leaves room for the harness. The helmet and all other portrait details remain fixed. The static page shows the paintings and engineering projections only. It has no article of clothing or full body mesh to download.

The six standing cameras use 0°, 35°, 90°, 180°, −90° and −33°. The high-resolution rear pair use 136° and −137°. Both paintings turn his head farther than his body, and the neutral shoulders and far soles fall outside the painted contour at some angles. The frontal eye centres project near row 54, above the standing painting's row 62.5. We retained the close portrait proportions. The hand bottoms in the rear views project 7.21 and 7.94 pixels below the paintings. The far rear-1 hand has no detection. Rear-2 shows a strip of his right palm behind the pocket. All four modes omit its twenty unreliable digit markers. They retain the wrist and the twenty finger observations on his left hand.

Mean distances in native pixels are separate for each sheet. A pose count covers the major joint observations, a digit count the visible thumb and finger markers. The two camera-only and stance-only comparisons expose how much the result depends on registering both together.

| Sheet | Pose / digit count | Initial | Cameras only | Stance only | Current |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standing | 60 / 200 | 7.53 / 7.27 | 8.46 / 7.59 | 8.74 / 8.74 | 6.37 / 4.55 |
| Rear | 20 / 40 | 18.93 / 18.13 | 16.93 / 15.24 | 15.82 / 16.60 | 13.77 / 13.69 |

Rear wrist error rose from 9.01 to 10.82 px and thumb error rose from 17.51 to 18.22. Standing fingertip error fell from 6.46 to 3.98 px. In the standing shoulder band 22 projected pixels remain outside the clothing mask, down from 2,315. The rear shoulder pair went from 10,410 to 1,218. The rear-1 foot count rose from 691 to 798 while rear-2 fell from 879 to 541. Keep the visible differences when comparing the eventual boots.

The rounded skin shows zero strict crossings below y=1515, down from 292. Both wrists, all twelve major joints and 130 digit samples lie inside the surface. Each digit retains its original segment lengths. The minimum sampled hand-to-thigh vertex distances are 44.46 mm on the left and 43.49 on the right. The feet leave 31.97 mm below the heels and 29.06 below the balls for the soles.

Two independent builds matched exactly. The run uses the existing 03 portrait and an empty output location.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export GUARD_PORTRAIT="$reviews/guard-portrait-03"
export GUARD_STANCE="$work/guard-stance-04"
node scripts/play/guard-stance-review.mjs "$ROOK_DONOR" "$GUARD_PORTRAIT" "$GUARD_STANCE" "$work/stance.json"
cmp "$work/stance.json" docs/art-reference/hearth/guard-stance-04.json
node --test tests/guard-stance.test.mjs
# Only when the original service has stopped
node scripts/play/guard-stance-review.mjs serve "$GUARD_STANCE"
```

## Station jacket 05

[Paintings and 24 turns](http://127.0.0.1:9196/) · [Measurements](art-reference/hearth/guard-shirt-05.json)

The jacket has six quilt channels on each front, five across the back, a separate utility pouch on his left, a zip of 212 teeth, olive tapes, double-sided shoulder straps, belt guides, elbow reinforcements and wrist tabs. The fitted head and body are unchanged. Eleven masked swatches come from the guard’s own portrait, body and rear sheets. The painted shoulder straps disappear behind his neck in several views, so the run over each shoulder is inferred. The strap still makes a fairly sharp turn there.

The four-opening shell has one connected component, no flat triangles and no broken vertex fans. The strict crossing check found no body or same-piece intersections. Sewn overlaps and hardware intersections connect all components to the shell. These counts exclude reversed linings. Each visible harness has 2,576 samples. At every sample the distance to a jacket, shoulder or quilt support **vertex** is at most 11.475 mm including thickness, with both ends within 2.917 mm. These are conservative bounds for the tested vertices. They do not prove continuous contact. The largest gaps lie over the quilt troughs.

The turn check found no missing reverse coverage, background inside the central chest or throat windows, or exposed blue above the waist or highest point of each sloping wrist rim plus 2 mm. It permits the inner wrist visible through the opening. Native outer-edge errors average 2.84–6.21 px across the six standing cells and 18.18 and 20.72 px in the two larger rear paintings. They compare outlines only. The arms and head turn differ in the rear art.

Two builds matched. Six tests passed with all sources and both earlier archives.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export GUARD_PORTRAIT="$reviews/guard-portrait-03" GUARD_STANCE="$reviews/guard-stance-04"
export GUARD_SHIRT="$work/guard-shirt-05"
node scripts/play/guard-shirt-review.mjs "$ROOK_DONOR" "$GUARD_PORTRAIT" "$GUARD_STANCE" "$GUARD_SHIRT" "$work/shirt.json"
cmp "$work/shirt.json" docs/art-reference/hearth/guard-shirt-05.json
node --test tests/guard-shirt.test.mjs
# Only when the original service has stopped
node scripts/play/guard-shirt-review.mjs serve "$GUARD_SHIRT"
```

## Field trousers and boots 06

[Registered comparison, enlarged soles and turns](http://127.0.0.1:9199/) · [Measurements](art-reference/hearth/guard-lower-06.json)

The cargo flaps sit under his fingers. Each has two dark snaps, a reinforced edge and a folded bag with side gussets. The rear welts, shaped knee patches, outside seams and gathered ankles follow the standing and larger rear paintings. The lower pigment uses ten swatches from those sheets. Each boot has a curved counter and toe cap, padded collar, tongue, eight pairs of metal eyelets, crossed laces, a bow, a separate heel and split tread. The hidden tread pattern and the lace paths behind the tongue are inferred. The boot cuffs sit inside the trouser legs.

The 04 stance and cameras remain fixed. Both heels and forefeet touch zero in world millimetres. The projected near soles are lower than the paintings by 4.92, 8.53, 11.26, 5.37, 11.26 and 7.30 px in body-1 through body-6. The two rear offsets are 17.16 and 17.11 px. The camera tilt makes the near foot project below the centre of the floor plane. The far sole is obscured in each profile. Extended foot pairs show ten extra rows for inspection. Native left and right silhouette error averages 3.39–6.62 px by standing view and 14.99 and 14.80 px by rear view.

After rounding to 0.001 mm, the 481,563-triangle check found no strict body, upper, same-piece or boot versus trouser crossings. Touching trims within an assembly are counted separately. The 24 turns show no exposed blue below the waist outside the hands, no missing reverse coverage and no clipped lower parts. All five tests passed with both previous archives and the shirt. Two exports matched.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export GUARD_PORTRAIT="$reviews/guard-portrait-03" GUARD_STANCE="$reviews/guard-stance-04"
export GUARD_SHIRT="$reviews/guard-shirt-05" GUARD_LOWER="$work/guard-lower-06"
node scripts/play/guard-lower-review.mjs "$ROOK_DONOR" "$GUARD_PORTRAIT" "$GUARD_STANCE" "$GUARD_SHIRT" "$GUARD_LOWER" "$work/lower.json"
cmp "$work/lower.json" docs/art-reference/hearth/guard-lower-06.json
node --test tests/guard-lower.test.mjs
# Only when the original service has stopped
node scripts/play/guard-lower-review.mjs serve "$GUARD_LOWER"
```

## Hands and collar 07

[Paired crops and isolated turns](http://127.0.0.1:9202/) · [Measurements](art-reference/hearth/guard-hands-07.json)

Fourteen hand pairs and eight neckline pairs use the fixed 04 cameras. The isolated turns remove the trousers for a clear view of the palms. The camera looks up at the fingertips in the two nail details. All five plates on each hand are visible there. The 04 finger surface and joint guides stay fixed.

Thirteen material masks from his own paintings keep the sleeves, pocket flaps and spaces between fingers out of the skin. The large rear turns supply the dorsal planes, tendons, palms and finger tones. Only eight clear right-thumbnail pixels and twelve left-thumbnail pixels remain in body-1. The individual nail shapes and free edges are inferred from his fitted fingers. The face-1 throat sample joins the existing jaw shading to the high collar.

The 82-point return inside each cuff uses the original 05 edge. The smallest measured vertex distances to the wrist are 0.749 mm on his right and 0.672 mm on his left. The 30,326-triangle test found no strict crossing involving any addition. It permits contact along the shared lip. The 50 detected standing fingertip marks average 3.98 px error, the ten rear marks 11.67 px. His far left hand in rear-1 disappears behind the cargo pocket in this pose. The far right in rear-2 shows only a small strip. Neither far hand contributes fingertip marks.

The two builds matched and all five tests passed.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export GUARD_PORTRAIT="$reviews/guard-portrait-03" GUARD_STANCE="$reviews/guard-stance-04"
export GUARD_HANDS="$work/guard-hands-07"
node scripts/play/guard-hands-review.mjs "$ROOK_DONOR" "$GUARD_PORTRAIT" "$GUARD_STANCE" "$GUARD_HANDS" "$work/hands.json"
cmp "$work/hands.json" docs/art-reference/hearth/guard-hands-07.json
node --test tests/guard-hands.test.mjs
# Only when the original service has stopped
node scripts/play/guard-hands-review.mjs serve "$GUARD_HANDS"
```

## Standing assembly 08

[Pin viewer](http://127.0.0.1:9205/) · [Original paintings, overlays and 24 turns](http://127.0.0.1:9205/check.html) · [Measurements](art-reference/hearth/guard-standing-08.json)

The model retains the 04 continuous body, hands, joint chains and locked head vertices, the 03 portrait details and helmet, the 06 lower uniform, and both 07 wrist linings and nail sets. It has 12,544 parts including individual hairs, 1,205,445 vertices and 2,165,987 triangles. **08 harness & finish** switches between the refined fit and the 07 assembly. **Previous cameras** changes the eight standing views with the stance held fixed. The comparison checkbox also restores the earlier assembly in the six portraits.

The upper straps now ease over each shoulder and shade the cloth at the front anchors. In profile the earlier zip left a small triangular opening behind its upper end. The upper tape and teeth now follow the collar. Measuring the front depth at 920 points across x=−11 to +11 and y=1422–1461 mm reduces the maximum tape-to-stand offset from 5.49 to 2.09 mm. The compressed tape sits up to 0.18 mm inside the fold. The nape shadow now falls off gradually, with lighter shading beside the thumb joint.

There are 69 adjusted parts including the strap returns and individual zipper teeth. The altered points are between y=1395.03 and 1481.20 mm. The assembled coat and 07 additions pass the strict skin and same-piece checks. All attached hardware remains connected. In the 24 full turns there are no blue construction pixels or edge clips. All eight standing crops fit their cells. The near soles still project below the painted marks and the larger rear paintings still differ most in stance and hand position. In rear-1 the far hand is hidden. The front of the helmet follows the close portrait, which lacks the bracket in the standing art.

**Open visual issue.** The portrait shows a narrower throat opening with a dark high inner closure. In the model that closure is missing. The collar opens wider and the hood loops and upper outer collar stand farther from his neck. The zip adjustment closes the profile gap but leaves this fit difference for review.

The two complete exports matched byte for byte. The pin test links the archived files into a temporary folder with its own log. It leaves the saved review untouched.

Each value below is the unweighted mean of native views on one sheet. Overlap uses intersection over union of the whole silhouette. RGB is mean absolute channel error where the two silhouettes overlap. The earlier column uses original cameras on the two standing sheets and the 07 assembly in the portraits. The larger rear views and portraits show small increases in colour error. The shoulder and zip changes address local shape and visibility. These diagnostics do not establish a likeness.

| Sheet | Earlier overlap | Current overlap | Earlier RGB | Current RGB |
| --- | ---: | ---: | ---: | ---: |
| Body | 0.8650 | 0.8953 | 15.16 | 14.72 |
| Rear | 0.8228 | 0.8375 | 14.80 | 14.86 |
| Face | 0.8955 | 0.8956 | 17.75 | 17.79 |

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export GUARD_STANDING="$work/guard-standing-08"
node scripts/play/guard-standing.mjs "$ROOK_DONOR" "$reviews/guard-portrait-03" "$reviews/guard-stance-04" "$reviews/guard-shirt-05" "$reviews/guard-lower-06" "$reviews/guard-hands-07" "$GUARD_STANDING"
node scripts/play/guard-standing-audit.mjs "$GUARD_STANDING"
cmp "$GUARD_STANDING/audit.json" docs/art-reference/hearth/guard-standing-08.json
node --test tests/guard-standing.test.mjs
# Only when the original service has stopped
node scripts/play/serve-layers.mjs "$GUARD_STANDING" 9205
```
