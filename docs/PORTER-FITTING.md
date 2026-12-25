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

## Standing 04

[Compare eight clothed views](http://127.0.0.1:9173/) · [Four-way audit](art-reference/hearth/porter-stance-04.json)

The read-only page receives only paintings, blue engineering silhouettes and projected marks. Switch **Initial body** and **Prior cameras** independently. Each combination uses the same portrait geometry above 1475 working mm, including 68,211 skin vertices, 136,326 skin triangles, the oral seal, both eyes and 15,644 fibres. The curl apex is 1740.417 in the 1743 mm fit, about 2.46 mm below nominal stature after scaling to 1660. This fit preserves portrait 03 even where painted hair sits higher.

I set the crown and tread from each cell. The oblique torso yaws are +41°, −32°, +143° and −145°. The front and rear standing axes are x253 and x168. Profile axes x194 and x132.5 register the visible wrists, shoulders and feet. The left hand in body 2 is painted but all 21 hand slots are null. The overlay places its fingertips slightly too far out. Its wrist remains a separate pose observation. The far arms and legs in the two profiles are excluded. All other detected hands count, including partly concealed rear thumbs. The two near rear hands end near row 775 in the art.

The donor shoulder seam shares its edge indices with the neck. The upper arm and torso fit allows for sleeve and side panel thickness. The thumbs move inward and open forward, the left ring and middle fingers separate in depth, and the weighted skin follows all 30 measured segment lengths. Both wrists share one rest point with the corresponding hand base. Two folded toe webs needed local smoothing after changing ankle position and foot spread. The surface is connected and closed. The 72,164 triangles crossing or below the portrait cut go from 788 strict intersection pairs to zero. Sampled hand-to-thigh gaps are 34.28 mm left and 33.84 right before the trousers. Both heels sit at 30.03 mm and the balls at 30.31 mm, leaving room for lining and tread. The farther foot projects higher than the nearer foot in profile.

| Native pixel mean | Initial | Cameras only | Stance only | Both |
|---|---:|---:|---:|---:|
| Main pose (56) | 4.65 | 4.16 | 5.52 | 4.50 |
| Main fingers (180) | 5.45 | 4.85 | 5.21 | 3.21 |
| Main wrists (10) | 5.10 | 4.17 | 6.03 | 4.54 |
| Rear pose (22) | 15.28 | 16.44 | 13.31 | 14.96 |
| Rear fingers (80) | 17.34 | 15.31 | 18.21 | 15.76 |
| Rear wrists (3) | 10.02 | 11.12 | 12.97 | 13.80 |

Main fingertip mean / maximum are 3.11 / 6.19 px. The rear cells have nearly twice the density and much larger disagreement. Fingertips there average 16.08 px, reaching 41.40 px at a thumb. The near hand bottoms project 6.45 and 5.59 px low. Rear wrist error rises and the painted heads turn farther than the torsos. Both near rear heels are inside the boot contours and both profiles have zero foot spill. The far rear toes still reach 23.27 and 18.64 px beyond the masks. The paintings splay one boot much farther than its mate. Keep these offsets visible when fitting the later boot layers. A separate pose per painting would hide this disagreement.

### Repeat 04

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PORTER_03="$reviews/porter-portrait-03"
scratch=$(mktemp -d /private/tmp/porter-stance.XXXXXXXX)
for pass in first second
do
  node --max-old-space-size=4800 scripts/play/porter-stance-review.mjs "$ROOK_DONOR" "$PORTER_03" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/porter-stance-04.json
PORTER_04="$scratch/first" node --test tests/porter-stance.test.mjs
```

Serve a matching page with `node scripts/play/porter-stance-review.mjs serve "$scratch/first"` when port 9173 is free. This stage accepts no writes or pin requests.
Two independent local builds matched across the complete page, report and rendered crops. Five checks passed, covering the four viewer states, head freeze, bone lengths, connected surface and server restrictions.

## Medical jacket 05

[Inspect the uniform](http://127.0.0.1:9176/) · [Jacket audit](art-reference/hearth/porter-shirt-05.json)

The standing stance and cameras remain at 04. In body 1, the cream hem falls from row 302 at the hips to 307 at the centre. The cuffs turn at 327 and finish near 348. The narrow rust welt crosses the wearer's left breast at x269–311 and y162–167. The main zipper is straight up the centre. The apparent diagonal in the three-quarter paintings comes from the curved front. Body 4 puts the off-white cross on a rust square around x157–181 and y148–172, just under the green yoke. Body 3 and 5 show matching vertical side welts and the collar climbing towards the nape. Rear 1 and 2 confirm the shoulder seam, olive side pieces and gathered elbows. The sleeve turns and material around the collar are inferred behind the arms and hair.

One continuous drilled canvas shell carries the shaped olive yoke and insets, raised front tape, 200 alternating teeth, two stops, slider and hanging pull. Tooth count, hidden lining and welt returns are construction estimates. Both cuffs have independent bands, folded edges and inside faces. Their shell boundary vertices are at least 7.32 working mm from the nearest sampled skin vertex. The neck and hem clear 8.03 and 10.58 mm respectively. Eleven material swatches and nine masked maps use only her standing and rear cells. The cross, rust welt and zip are separate from the cream texture.

The shell is connected with four openings, Euler characteristic −2 and zero pinched vertex fans. The nine overlaid panels also passed connectivity and link checks. Across 283,616 tested triangles there are no strict skin contacts, shell self-crossings or individual part self-crossings. The audit records 19,400 sewn joins to the foundation and 23,171 crossings between attachment pieces separately. These include relief seated into fabric, thread, embroidery and the interlocking zipper. The comparison is not a collision-free animation rig.

Every 15° turn passed the two-sided alpha guard, protected torso strip and covered-body checks. The first pass missed some zipper tooth ends at ±90°. Closing the wires and all 200 teeth removed those pinholes. Mean outer-edge errors in native pixels for cells 1–6 are 1.88, 6.85, 2.96, 2.32, 2.46 and 2.05. The larger rear paintings remain at 26.46 and 26.12 px. Check their different arm angles and the high shoulder line. The collar reads lower in front and the olive panel edges are cleaner than in the art. Some stress shadows remain stronger than painted on the rear sleeves.

### Repeat 05

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PORTER_03="$reviews/porter-portrait-03"
export PORTER_04="$reviews/porter-stance-04"
scratch=$(mktemp -d /private/tmp/porter-shirt.XXXXXXXX)
for pass in first second
do
  node --max-old-space-size=5000 scripts/play/porter-shirt-review.mjs "$ROOK_DONOR" "$PORTER_03" "$PORTER_04" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/porter-shirt-05.json
PORTER_05="$scratch/first" node --max-old-space-size=5000 --test tests/porter-shirt.test.mjs
```

The independently exported page, report and eight comparison pairs and 24 turn renders reproduced exactly. Four tests passed. Serve with `node scripts/play/porter-shirt-review.mjs serve "$scratch/first"` when port 9176 is free.

## Cargo trousers and service boots 06

[Inspect the trousers and boots](http://127.0.0.1:9179/) · [Lower-body audit](art-reference/hearth/porter-lower-06.json)

Body 1 puts the cargo bags at rows 378–461, articulated knees at 466–540, cuffs near 610 and sole at 714. In the two profiles, the visible boots span roughly x146–261 and x65–181. Rear obliques show the seat flaps, gathers above the cuffs and dark heel spine. The art hides the top of the waistband and parts of both flaps. Those returns are inferred. Seven original swatches inform the sage cotton, reinforcing cloth, dark leather and rubber.

The trousers are a single connected shell with two leg openings and a waist. Separate relief carries the stitched fly, slanted openings, pleated cargo pockets and their studded storm flaps, twin seat pockets, knee panels and hems. Each boot has a fitted tongue, eyelet strips, nine pairs of brass eyelets with sixteen diagonal lace runs and a bottom bar, heel spine, scuffed toe, welt and a closed sole. The row count is an estimate from the front and side paintings. Tread placement under the arch is inferred.

There are zero strict crossings into the body, hands, coat or opposite footwear shell and zero self-crossings across 523,968 checked triangles. The 33,420 sewn contacts with a shell and 63,230 joins between details remain in the audit. These include seams, fasteners and outsole relief. Sampled radial clearances in working millimetres are 4.23 at the waist, 3.63 beneath the coat, 7.87 at the heel, 7.14 at the ankle and 4.99 between boot and trouser cuff. Hand vertex samples clear the upper trousers by 13.22 and 14.15 mm. The feet sit at least 6.03 mm above the outsole. Twelve lug faces reach the floor under each boot. These are static checks.

All 24 turn views and six detail views passed the background and body exposure checks. Mean outer-edge differences in native pixels for cells 1–6 are 2.55, 8.50, 1.97, 2.48, 2.61 and 2.28. Rear differences are 11.78 and 12.31 px. The sole projects 3–8 px below the painted floor in the six body cells and 13 px below in each rear view. The 04 cameras and stance are fixed across the layers. Boots read heavier than in the art, especially at the shafts, and the crease contrast is softer across the seat and calves. Check the divergent foot angles in the obliques.

### Repeat 06

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PORTER_05="$reviews/porter-shirt-05"
scratch=$(mktemp -d /private/tmp/porter-lower.XXXXXXXX)
for pass in first second
do
  node --max-old-space-size=5100 scripts/play/porter-lower-review.mjs "$ROOK_DONOR" "$PORTER_05" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/porter-lower-06.json
PORTER_06="$scratch/first" node --max-old-space-size=5100 --test tests/porter-lower.test.mjs
```

Both page exports and reports matched byte for byte. Four tests passed. Serve with `node scripts/play/porter-lower-review.mjs serve "$scratch/first"` when port 9179 is free.

## Hands and collar 07

[Inspect the hands and collar](http://127.0.0.1:9182/) · [Hand audit](art-reference/hearth/porter-hands-07.json)

In body 1 the wrists continue beyond the cream edge near row 347. Both hands reach about row 404. The two profile paintings separate the four main knuckles, and the high-resolution rear cells reveal the oblique crease inside each palm. Body 2 still shows a far left hand even though the landmark finder returned 21 empty positions. The hand remains in the comparison. The opposite hand is fully hidden in each profile. The fixed 04 fingers stay a little more widely separated in front than in the painting, and the rear arm rotations leave the inside fingers partially hidden by the hip.

Ten skin patches come from her own cells. In the profiles the right and left dorsal samples average (163, 112, 94) and (163, 112, 93) in sRGB. Both small thumbnail samples have 24 valid pixels. The other nails borrow those tones, with highlights, cuticle shading, a short bright free edge and a muted crescent inferred from the curved surface. Each nail follows its own distal finger bed. Heights range from 0.105 to 0.391 working mm. Close-up ridges and flexion lines extrapolate beyond the resolution of the source.

Subdivision adds 39,606 vertices. No original hand vertex moves more than 0.791 mm, and the digit chains and 03 portrait cut match their earlier values. The audit checks 198,836 triangles around the two hands with zero strict hand, nail, body, jacket or trouser crossings. Sampled right and left wrist separations from the jacket shell are 7.22 and 7.25 mm. Hand separations from the trousers including pocket details are 13.28 and 14.24 mm. Shadow follows the turned cuff and standing collar without recolouring the hair, jacket or upper face. The collar remains straighter across the throat than the art, and the hard wrist edge contrasts with the looser painted cuffs.

### Repeat 07

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PORTER_03="$reviews/porter-portrait-03"
export PORTER_05="$reviews/porter-shirt-05"
export PORTER_06="$reviews/porter-lower-06"
scratch=$(mktemp -d /private/tmp/porter-hands.XXXXXXXX)
for pass in first second
do
  node --max-old-space-size=4800 scripts/play/porter-hands-review.mjs "$ROOK_DONOR" "$PORTER_03" "$PORTER_05" "$PORTER_06" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/porter-hands-07.json
PORTER_07="$scratch/first" node --max-old-space-size=4800 --test tests/porter-hands.test.mjs
```

The two independent exports reproduced all 14 hand pairs, 18 close views and six collar pairs byte for byte. Five tests passed. Serve with `node scripts/play/porter-hands-review.mjs serve "$scratch/first"` when port 9182 is free.

## Dressed neutral 08

[All fourteen comparisons and 24 turns](http://127.0.0.1:9185/check.html) · [Rotate and pin](http://127.0.0.1:9185/) · [Assembly audit](art-reference/hearth/porter-standing-08.json)

Use **Previous cameras** for the initial standing registration. The pose stays fixed. Open a comparison caption to inspect that angle in the pin viewer. Saved notes carry the study ID, side, focus, turn, zoom and sixteen switches. The body remains opaque engineering blue under hidden garments.

The first assembly showed dense brow tails, squared lobes and a high flat zip. For 08 the two ear regions were smoothed locally and the front rim pigment separated from the profile concha. Eyebrow fibres follow a narrower arc. Another 427 fine curved hairs break up the nape. The jacket band follows one continuous lower seam with a throat notch over the zip, darker returns and diagonal seams on the rear yoke. The fitted material extends down the visible neck to 1459 working mm. The 03–07 archives and sources are unchanged. The fitted parts store earlier vertices or the original panel where its topology changed. The tests recover the exact 03 portrait cut and hair, 05 jacket, 06 trouser and boot meshes and 07 surface and nails.

Local checks cover 83,970 triangles around the ears and upper jacket. No checked skin, shell or individual piece self-crossings were found. Relief stitched to another piece and hair roots embedded in the scalp are outside this test. Four samples per pixel were used for all comparisons. No covered form appeared through the dressed layers, and no turn touched the frame edge.

Silhouette overlap increases in five of eight standing comparisons. It falls in body 2 and both rear views. Mean absolute RGB error per overlapping channel rises in body 4 and both rear views. The portrait cameras are held at 03. The colour errors still include directional light, clothing folds and stance differences.

| Cell | Earlier overlap | Fitted overlap | Earlier RGB error | Fitted RGB error |
|---|---:|---:|---:|---:|
| body-1 | 0.89352 | 0.92419 | 17.626 | 17.235 |
| body-2 | 0.82638 | 0.81738 | 20.938 | 20.816 |
| body-3 | 0.83448 | 0.90054 | 20.462 | 18.904 |
| body-4 | 0.91169 | 0.926 | 17.977 | 18.046 |
| body-5 | 0.85333 | 0.89751 | 21.724 | 19.925 |
| body-6 | 0.83252 | 0.89524 | 22.975 | 20.804 |
| rear-1 | 0.79931 | 0.78604 | 21.058 | 21.294 |
| rear-2 | 0.80337 | 0.78895 | 22.129 | 22.157 |
| face-1 | — | 0.84068 | — | 18.688 |
| face-2 | — | 0.86834 | — | 22.143 |
| face-3 | — | 0.93803 | — | 20.992 |
| face-4 | — | 0.86148 | — | 20.273 |
| face-5 | — | 0.92944 | — | 20.704 |
| face-6 | — | 0.87393 | — | 22.928 |

The two rear paintings turn her head independently. Her neutral pose shows more hair and less profile in those views. The eye surround and temples still read darker than painted. Check the outer ear folds, nape colour and the extra clearance at the sides of the collar. The rear needlework and outer sleeve folds are softer than the reference. The thumbs and boots retain the 04 pose and the boot shafts look heavier than painted. This study is for neutral review. Animation, simplification and replacement in the game remain separate.

### Repeat 08

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PORTER_03="$reviews/porter-portrait-03"
export PORTER_04="$reviews/porter-stance-04"
export PORTER_05="$reviews/porter-shirt-05"
export PORTER_06="$reviews/porter-lower-06"
export PORTER_07="$reviews/porter-hands-07"
scratch=$(mktemp -d /private/tmp/porter-standing.XXXXXXXX)
for pass in first second
do
  mkdir "$scratch/$pass-images"
  node --max-old-space-size=5300 scripts/play/porter-standing.mjs "$ROOK_DONOR" "$PORTER_03" "$PORTER_04" "$PORTER_05" "$PORTER_06" "$PORTER_07" "$scratch/$pass"
  node --max-old-space-size=5300 scripts/play/porter-standing-audit.mjs "$scratch/$pass" "$scratch/$pass-images"
done
diff -qr "$scratch/first" "$scratch/second"
diff -qr "$scratch/first-images" "$scratch/second-images"
cmp "$scratch/first/audit.json" docs/art-reference/hearth/porter-standing-08.json
PORTER_08="$scratch/first" node --max-old-space-size=5350 --test tests/porter-standing.test.mjs
```

Two exports reproduced the full folder and all 60 images exactly. Six tests passed including the exported page scripts and an isolated pin log. Serve with `node scripts/play/serve-layers.mjs "$scratch/first" 9185` when the port is free.
