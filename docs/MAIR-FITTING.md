# Mair Bell · Lantern workshop

[Compare the six paintings](http://127.0.0.1:9152/check.html) · [Turn and pin](http://127.0.0.1:9152/?view=face-1) · [Check saved notes](http://127.0.0.1:9152/notes) · [Measurements and turn audit](art-reference/hearth/mair-portrait-03.json)

## Portrait 03

The [paintings](art-reference/hearth/mair-01/reference.json) show Mair in the Lantern workshop. Keep her separate from the motor-pool fitter. Her design height is 1,660 mm. Measurements use the common 1,743 mm fitting frame until OBJ export. Her front standing crown, eyes and soles are at approximately 11, 66 and 715 px. The common eye plane is 1,607 mm.

1. Register the front at x270.5, the right profile at x231.6 and the left at x275 in the 512 px portrait cells. Trace the profile edges down the forehead, nose and lip and along the chin. Use only the near iris and visible corners on each side. The two oblique views supply camera and registration checks. The right oblique needed a 5.5 px lateral correction. The left needed a 1.9 px eye-row correction. The 21 feature rays use no oblique depths. Their mean oblique reprojection errors are 2.44 and 4.08 px after registration.
2. Fit the connected head. The first profile put the chin about 9 px forward and nose about 7 px low. Correct the chin, nasal base, jaw widths and eyelids on the refined mesh. Extend the lobes and follow the shell into the attachment. Fit the closed lip recess behind the opening. Keep ocular inserts, creases, brows and lashes separate. Trace the actual ocular opening by bisection against the depth field. Taper the embedded root ring of each lash. Test the rounded export.
3. Fit a tilted elliptical wire through the lowest part of each lobe. Bound the search on **both** sides of the measured band. An early one-sided filter selected forearms as well as ears. Check each pierced triangle lies on the correct lobe and that the fitted hoop has visible pixels in the expected views. The viewer records **Hoops** independently of skin and hair.
4. Trace the skin, throat, ears, nape and the two soot-marked cheeks independently. Mask out the eyes and brow hairs. Compare every accepted source texel against both the hair colour swatches and the six larger wave masks. The skin uses zero shared hair pixels. The broad dark and silver tones follow two adjacent painted angles in fixed model space. Strand lighting follows the local tangent. This reduced the mean absolute colour error from 22.90 on the first assembled portrait to 16.95 on the archived build.
5. Check the 24 additional turns, individual layers, and a pin with the hoops off. Every turn kept at least one hoop visible. No top or side clipping was detected. Both eyes disappear from behind. The 134,116 rounded head and neck triangles have no strict self-crossings. The lip recess stays clear of the skin and the lashes stay clear of the eyes. The shape checks exclude coplanar contact.

## Reading the comparisons

The overlap columns use silhouette intersection over union above row 360. Colour is mean absolute RGB channel error over shared pixels, on a 0–255 scale. Both models are judged against the same painted cell. The earlier gallery had a clipped crown and a separate high bun. Its front silhouette still scores better. Both profiles and the front also have higher colour error in 03. These values do not measure identity or replace review.

| Cell | 02 overlap | 03 overlap | 02 colour | 03 colour |
| --- | ---: | ---: | ---: | ---: |
| face-1 | 0.871 | 0.852 | 12.59 | 15.55 |
| face-2 | 0.789 | 0.907 | 23.54 | 16.28 |
| face-3 | 0.743 | 0.896 | 16.62 | 17.60 |
| face-4 | 0.833 | 0.840 | 20.28 | 16.07 |
| face-5 | 0.762 | 0.929 | 13.55 | 17.47 |
| face-6 | 0.773 | 0.895 | 24.40 | 18.75 |

Inspect the upper eyelids and width of the jaw. Her gaze reads more open than painted. Some stray hairs cross densely at the temples. The bun centre sits about 10 px low in the back view and extends 8–10 px farther in profile. The knot blends more softly than the painting. Keep 03 fixed for later studies and preserve notes on its own build.

## Rebuild and serve

Use the [shared local setup](REFERENCE-FITTING.md#rebuild-the-offline-review) for Node 22, FFmpeg, ROOK_DONOR and ROOK_PYTHON. The archived workbook contains 1,181,518 triangles and belongs in the offline review folder. Two independent builds produced identical assets, comparison and report.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export MAIR_BASELINE="$reviews/neutral-cast-02/mair"
export MAIR_PORTRAIT="$work/portrait"
node scripts/play/mair-portrait.mjs "$ROOK_DONOR" "$MAIR_PORTRAIT"
node scripts/play/mair-audit.mjs "$MAIR_PORTRAIT" "$MAIR_BASELINE" "$work/report.json"
cmp "$work/report.json" docs/art-reference/hearth/mair-portrait-03.json
node --test tests/mair-*.test.mjs
# Reopen the original, with its own pins, when the port is free
node scripts/play/serve-layers.mjs "$reviews/mair-portrait-03" 9152
```

## Standing fit 04

[Compare the stance](http://127.0.0.1:9155/) · [Hands](http://127.0.0.1:9155/#hands) · [Shoulders](http://127.0.0.1:9155/#shoulders) · [Feet](http://127.0.0.1:9155/#feet) · [Native measurements](MAIR-MEASUREMENTS.md) · [Audit](art-reference/hearth/mair-stance-04.json)

The read-only page blends opaque blue construction passes with the original paintings. Toggle the previous cameras independently of the earlier body. All 67,106 skin vertices at and above the 1,460 mm cut match the archived portrait. The shoulder correction fades out below this cut. The narrowest exposed front wrist spans 22 pixels, whereas the turned cuffs span 42–44 pixels. Leave that extra volume to the fabric. The long apron widens below the hips and hangs in front of the legs.

The baseline had 257 strict intersections, concentrated at the thumb webs, fingers and forefeet. Reorient the phalanges, smooth the webs, toe roots and underarms, then inspect the rounded skin again. The revised geometry has zero strict crossings. Six initial end markers projected outside the pads. Inset the index, middle and ring chains along the last bone by 1.10, 2.35 and 1.30 mm respectively. Carry each chain with the same wrist displacement at every joint. An earlier smooth elbow correction shortened one thumb segment by 0.017 mm. The stored segment lengths now agree to 0.001 mm.

Both wrists and 130/130 sampled finger points are inside by the two-way ray check. The smallest Z gap is 0.817 mm. This is directional and sampled. Hand to thigh vertex distances are at least 37.7 mm. Left and right soles leave 29.88 mm at the heel and 32.74 mm at the ball for the boots, in the common fitting frame.

| Mean native px | Initial | Camera only | Stance only | Combined |
| --- | ---: | ---: | ---: | ---: |
| Standing pose | 8.42 | 6.81 | 9.45 | 7.57 |
| Standing fingers | 6.68 | 4.88 | 6.24 | 3.78 |
| Rear pose | 29.83 | 28.24 | 30.15 | 28.31 |
| Rear fingers | 25.70 | 17.38 | 29.35 | 21.19 |

The adjusted cameras alone give lower rear errors. The primary views, preserved digit lengths and self-intersection tests favour the fitted hands. Rear fingers remain lower than painted by 18.43 and 13.61 px on the near side. Look at the far boot tips and shoulder widths in the rear pair too. These are two separate paintings with different head turns.

### Rebuild 04

Use the same donor and interpreter as 03. The original and scratch 04 exports matched byte for byte.

```sh
work="$(mktemp -d)"
export MAIR_PORTRAIT="$reviews/mair-portrait-03"
export MAIR_STANCE="$work/stance"
node scripts/play/mair-stance-review.mjs "$ROOK_DONOR" "$MAIR_PORTRAIT" "$MAIR_STANCE" "$work/stance.json"
cmp "$work/stance.json" docs/art-reference/hearth/mair-stance-04.json
node --test tests/mair-{finger-check,stance}.test.mjs
node scripts/play/mair-stance-review.mjs serve "$reviews/mair-stance-04"
```

## Mair Bell 05

- The sleeve joins use 64 matched points per side at y1180 mm, positive angle from +Z toward outside. The knit oval terminates with four staggered folds and a lip rolled under into the arm opening. Dye from rear-1 (348,376) 44×60 and body-3 (118,214) 40×42, turned cuff from rear-1 (395,610) 30×13, body-1 (116,325) 22×9. Ribs follow the bend and gather. The rounded fit showed 0 body and 0 self crossings. 14,080 horizontal rays to the arm, 0 misses, minimum sampled radial gaps R/L knit 7.263/7.593 mm and rolled cuff 4.988/5.637 mm. These are horizontal vertex samples. No blue arm observed at y980–1160 in the 24-angle isolated check.
- Cuff envelopes are within 6 native pixels of the six standing cells. The two near rear cuffs sit 18–24 px low at the fixed 04 registration. Their wrist and sleeve shapes were kept continuous. No registration change for either rear oblique.
- Body-1 chest pocket measured lip x208–257 at y212–216, base y265. The pencil ends around (212,199), slim marking tool (248,203), dark insert y208. The cloth has unequal ends, with a visible tip (266,272). The pencil wood, the type of dark flat insert, hidden depths, and small turned brass hanger under the towel are interpretations. Each tool has a rigid axis and remains clear of both apron and pouch. The towel is one lined surface with two hanging tails, rolled over the bar. The apron itself anchors the lens-independent samples. Body-1 native rendered envelopes x208–260 y212–266 for pouch and x251–282 y203–271 for cloth. The ochre shaft at row 207 is centered at x214 in front. The body-2, body-3 and body-6 paintings put it at x198,210,129.5, while fixed 04 cameras put its visible centre at approx 219,222,112, a substantial oblique and profile difference deliberately left visible.
- Wrap dyes blend independent rear-1 leather patches (264,754) 97×155 and (248,632) 87×90 with the front skirt (218,411) 67×88. The scuff near (202,466) is distressed pigment, not an open hole. Wax cord centre lines drive contact shadows and edge wear in object space. Dark horn stitch holes are surface shading on the fitted buttons. The brass face from face-1, horn and linen from body-1, and rear brass all stay on their own materials.
- Recheck with ROOK_DONOR supplied to Node 22: node --test tests/mair-gear.test.mjs tests/mair-sleeves.test.mjs. All 7 passed, including independent replay of the serialized shader functions and the rounded 05 gear-vs-bib check. Integrated coat audit is separate.

[Compare the eight paintings and inspect 24 turns](http://127.0.0.1:9158/) · [05 report](art-reference/hearth/mair-shirt-05.json)

Start with the [individual measurements](MAIR-MEASUREMENTS.md). The 04 core stays fixed. Form the cardigan from the union of an eased torso and two independent upper sleeve sections. Leave the arms separate below the armpits. After trimming and smoothing the implicit surface, walk the two armhole edges against the angular position of the cuff panels. The two matched 64-point rows meet at 1,180 mm. Use the same wale pitch on the front edges. The returned rib and the linen yoke have their own surfaces. The first yoke still showed the opposite shoulder inside the opening at ±45°. Rolling the edges under to within 0.1 mm of the underlying form resolved the exposed samples in the turn check.

The leather has a bib, two rear panels, a separate front, belt, harness, pockets and tools. The original continuous skirt hid the knit in profile. Side openings reveal it. Fit the shoulder curve by unwrapping the actual triangles around the lateral axis at y1380, z−18 and sampling the largest radius at each strap position. Keeping both faces and the turned edges shows the correct interior at the hem. Verify closed boundaries, matching seams and strict intersections after rounding to 0.001 mm. Sample the cuff gaps again after fitting the hands.

The mean outer-edge difference over y1415–478 is 2.00 px in front and 3.51 px from behind. The two profiles give 6.68 and 10.10 px. The higher resolution rear obliques give 20.97 and 18.30 px. These scores measure the two outside edges only. Check the placket where it meets the hip pockets, the angle of the shirt opening, the larger shoulder folds, the gap under the harness near the bib and the shorter rear hem in profile. The knit and leather are unusually straight and the folded towel is stiff. Hands, throat and legs remain blue. Keep the standing review separate from approval to animate.

### Rebuild the garment sheet

Use Node 22, ROOK_DONOR and ROOK_PYTHON from 04. Supply new destinations for both the folder and report. The server expects the archived report digest.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export MAIR_PORTRAIT="$reviews/mair-portrait-03" MAIR_STANCE="$reviews/mair-stance-04" MAIR_SHIRT="$reviews/mair-shirt-05"
node scripts/play/mair-shirt-review.mjs "$ROOK_DONOR" "$MAIR_PORTRAIT" "$MAIR_STANCE" "$scratch/new-05" "$scratch/new-05.json"
cmp "$scratch/new-05.json" docs/art-reference/hearth/mair-shirt-05.json
cmp "$scratch/new-05/index.html" "$MAIR_SHIRT/index.html"
node --test tests/mair-{gear,sleeves,shirt}.test.mjs
node scripts/play/mair-shirt-review.mjs serve "$MAIR_SHIRT"
```

## Mair Bell 06

- The fitted geometry and registered views come from prepareMairStance and mairDressed. The exporter verifies the 03 portrait and 04 and 05 review page digests, the body and exact coat mesh before proceeding. No changes to these layers. File scripts/play/mair-lower.mjs exports mairLower(skin) and mair-lower-pigment.mjs exports mairLowerColors, mairLowerFinish, mairLowerHelpers. Always layer lower. Include body and rear for lower dye, all body, rear and face for the combined rendering.
- Body-1 trouser width is 69–71 px at row 588, cuff width 45–46 at 654. Body-3 boot spans approximately x108–229, with the folded hem near body-3 row 658. Each foot gets its own outward sweep, raised counter, quarter, toe binding, stacked heel, four pairs of crossed laces and a base bar through five pairs of metal eyelets. The near rear-1 boot resolves the lacing, welt, heel divisions and outer lug channels. The hidden rise and underside tread spacing are inferred. The whole trouser surface joins through the rise. Dye from rear-1 outer trouser x293 y1011 w81 h131, knee fold x131 y1072 w67 h67, cuff x312 y1251 w53 h15, counter x308 y1326 w44 h22, quarter x327 y1285 w34 h15, heel x305 y1362 w56 h14, sole x387 y1372 w42 h6, brass highlight (388,1304). Body-1 front trouser x146 y546 w53 h50, body-3 toe x181 y694 w25 h7. Patches are in native pixels.
- 75 meshes, 183,326 triangles. Rounded 0.001 mm contact audit against the 04 body, 05 upper, between and within lower meshes has no strict triangle crossings and no degenerate lower faces. Only three openings in trousers (waist and two hems), one in each boot outer shell at y163 mm. Each heel has 256 and each ball 135 bearing vertices at ground y0. The 24 turns have no exposed underlying lower body or clipped lower clothing. Blue fingers are still 04 construction. 60 embedded images, 8 full registered comparisons, 8 foot comparisons with 10 extra rows at bottom, 4 details and 24 turns.
- Native outside-edge mean errors in body-1..6 order 4.069, 13.647, 6.068, 3.977, 6.252, 4.476 px. Rear-1 and rear-2 14.476 and 13.412 px. Side and oblique residuals remain visible. The near sole projects 4.073–12.876 px lower than the painted floor with the 04 cameras, including up to 2.689 px cut off by the body-2 frame. Padded foot views preserve the same camera and projection. No camera or sole placement correction to hide this. Tread from below is an interpretation of what the visible edges imply.
- Run from checkout with Node 22 and ROOK_DONOR set. MAIR_PORTRAIT, MAIR_STANCE, MAIR_SHIRT, MAIR_LOWER are the corresponding archive roots. Use node scripts/play/mair-lower-review.mjs "$ROOK_DONOR" "$MAIR_PORTRAIT" "$MAIR_STANCE" "$MAIR_SHIRT" NEW_DIR NEW_JSON and node scripts/play/mair-lower-review.mjs serve "$MAIR_LOWER". Two new directories and JSON comparisons matched byte for byte. Page digest a9ba99bcfad7c152d801bc3d0d8c8dba1b6c419b34321b9cceb8ec4e89454d74. Archived in Reviews/mair-lower-06. http://127.0.0.1:9161 served that exact digest. Live GET and HEAD 200, POST 403, unknown path 404. Node tests/mair-lower.test.mjs, tests/mair-gear.test.mjs and tests/mair-sleeves.test.mjs passed all 12 checks with donor and archive variables, no skips.

## Hands, throat and collar 07

[Compare Mair's hands and neckline](http://127.0.0.1:9164/) · [07 measurements](art-reference/hearth/mair-hands-07.json)

The [hand measurements](MAIR-MEASUREMENTS.md) distinguish the wrist from the much wider rolled cuff. Reuse the fixed 04 joint chains. Fit a separate plate to the two side folds, root, end and centre of each distal nail bed. Sample only the local triangle neighbourhood along the outward normal. The thumb, fingers and little finger have different free-edge inclinations, widths and taper. All ten appear in the underside detail views. The exact edge and wear are inferred. The nearest sampled cuff vertices are 6.095 mm from the right arm and 5.556 mm from the left.

Use separate polygon masks from each wrist, palm, outer hand, finger and thumbnail. The pale branch from the left wrist is absent from the right. Knuckle folds are measured along the three segments of each finger and taper off toward the back of the hand. The roll of the cuff casts a warm shadow. The painted skin is not used on the sleeve, horn or nails. The 50 estimated fingertip marks on the six body views differ by 3.43 px on average. The 20 rear marks differ by 23.03 px on average, up to 39.83 px. Several are hidden by other digits. Do not stretch fingers to match the rear paintings.

The skin cut from 03 shares its vertices with the rest of the 04 neck for lighting. An interior pass across the upper knit prevents looking through the far shoulder. The 07 shirt replaces only the provisional linen front of 05, including its pointed collar. Follow the higher roll by the jaw in face-1, then turn the seams toward the nape. Keep the inside yoke. Both halves meet at a narrow opening with a horn button below. Check the collar in the rear profile where a small notch remains. The wrists, fingers and throat are fixed neutral studies. Flexion, cloth response and contact with props still need separate review.

The contact audit checks each new facing and nail against the body, retained 05 pieces, 06 garments and the other new surfaces. It does not test hair fibres. The 134,133 selected triangles yielded zero strict crossings. Compare the full hands with their neighbours visible and also check each isolated cuff through 24 turns.

### Rebuild the hand comparison

Use the 05 environment with the 06 report present. The output folder and report must be new.

```sh
export MAIR_HANDS="$reviews/mair-hands-07"
node scripts/play/mair-hands-review.mjs "$ROOK_DONOR" "$MAIR_PORTRAIT" "$MAIR_STANCE" "$scratch/new-07" "$scratch/new-07.json"
cmp "$scratch/new-07.json" docs/art-reference/hearth/mair-hands-07.json
cmp "$scratch/new-07/index.html" "$MAIR_HANDS/index.html"
node --test tests/mair-hands.test.mjs
node scripts/play/mair-hands-review.mjs serve "$MAIR_HANDS"
```

## Mair Bell 08

The independent 08 export reads the exact 03–07 review pages and the 04 fitted rig, checks 05, 06 and 07 input hashes, and compares a regrouping of the continuous 04 body against the complete 07 model before adding the new wisps. Body, hand and head share the original vertices in the OBJ. Rendering temporarily partitions them into the 07 hand, head and blue construction groups. Head cut y1460, ten nails, retained 05 layers, 07 facing and inner knit, 06 trousers and boots stay fixed. Fitting units are in the 1743 mm reference frame. OBJ and joint files use Mair’s nominal 1660 mm scale.

The 08 finish adds a painted hood and lower lid margins, subtly broken lower lashes, a softer brow edge and asymmetrical cheek wear. Eye inserts and the portrait skin retain 03 geometry. A hundred extra strands take the part in face-1 near (278,107) into the silver right arc near (218,77) and down to (190,121), with a shorter turn towards (350,135). The dye uses the 03 forelock and dark swatches, drawing lowlights from the masked front and oblique waves. Every strand starts below the rounded skin, stands clear at the tip and stays outside once all three vertices of a sampled ring emerge. In the fitting frame the shallowest root is 0.689 mm beneath the front surface and the smallest tip gap is 2.587 mm, measured along +Z. This is a per-ring test, with no guarantee of collision-free fibres.

Native sheet checks render four samples per pixel. Overlap uses silhouette intersection over union against the traced contour, with coverage at least half. RGB is the average absolute channel difference inside the common silhouette on the 0–255 scale. The face-1 and face-2 portrait fields compare the same scene before and after the new head finish and part hairs in fixed cell-pixel rectangles. A 24-angle turn uses one independent camera for all yaw angles and checks visible material identities and frame contact. The 04 native body-2, body-3, body-5 and body-6 projections crop part of the near sole, just as in 06. The Feet frame and full turn show the full boots. The current framing does not improve every silhouette. Previous cameras changes the standing registration alone. Neither the comparison nor the turn proves hidden contact, animation quality or human acceptance.

Rebuild from the repository using Node 22, ROOK_DONOR and ROOK_PYTHON. Set R to the existing local Reviews directory and OUT to a new directory. PREVIEWS is an optional empty directory for 60 individual PNGs. The extra pre-refinement samples are numerical only.

```sh
node scripts/play/mair-standing.mjs "$ROOK_DONOR" "$R/mair-portrait-03" "$R/mair-stance-04" "$R/mair-shirt-05" "$R/mair-lower-06" "$R/mair-hands-07" "$OUT"
node scripts/play/mair-standing-audit.mjs "$OUT" "$PREVIEWS"
cmp "$OUT/audit.json" docs/art-reference/hearth/mair-standing-08.json
MAIR_STANDING="$OUT" node --test tests/mair-standing.test.mjs
node scripts/play/serve-layers.mjs "$OUT" 9167
```

The viewer at / restores sixteen pin flags, camera, zoom and focus. The independent comparison at /check.html includes eight paired full-body views, their prior cameras, six paired portraits, an opacity control and 24 turns. Use a distinct build directory for each reproduction. Pin replay is tested in a mocked viewer and through a separate temporary loopback server, never by adding test notes to the actual review.

Final 08 is in Reviews/mair-standing-08. Its 8,142 meshes have 1,069,623 vertices and 2,074,071 triangles. All ten exported files and sixty PNGs reproduced byte-for-byte in two builds. All sixty PNGs also matched the inspected draft. The measured 07 page was 0effead3ee368bcd3be321609b7d840bded7420ca6b702a71ef74af7f28bc80c. The 08 viewer is e3f81238d5b9b03e76a8710e416bb5af2402e131ddb9b874cce85a1d5fdbd096 and its comparison is bf7fc3f3583c1b63240c1dc9da5afcd0b2495d430e976a2e7ee3247891758ade. Local port 9167 returned all nine assets with matching digests after removing the server's injected link and review identifier. Its notes endpoint returned the matching 962ff000dacb5b7161d61319de49ac7f9b094557fba816144415ad5bcdbdf0d7 identifier and zero notes on initial read. The archived audit matches docs/art-reference/hearth/mair-standing-08.json.

None of the eight standing views, eight prior cameras, six portraits or 24 turns showed exposed blue. All 24 turns cleared every edge. The fitted silhouette IoU ranges from 0.79406 to 0.90837 across the eight standing cameras. In body-2, rear-1 and rear-2 it fell from 0.80586, 0.82889 and 0.85936 to 0.79406, 0.81966 and 0.84990. The standing overlap RGB errors span 18.778–22.237. Portrait IoU ranges from 0.80888 to 0.86927. The near eye crop RGB errors fell from 22.787 to 20.315 in face-1 and 20.452 to 19.242 in face-2. Brow and cheek crop errors also fell. The silver forelock crop improved from 18.184 to 17.759 in face-1 and shifted from 21.031 to 21.161 in face-2. The second comparison used the 4,875 jointly covered pixels inside its 104 × 47 rectangle. These figures describe these sampled pixels alone.

With MAIR_STANDING set to the archived directory, all six tests passed without skips. Three tests run with the committed audit and no local export.
