# Arrivals father · Portrait 03

[Compare the six paintings and details](http://127.0.0.1:9134/check.html) · [Turn and pin](http://127.0.0.1:9134/) · [Source](art-reference/hearth/father-01/reference.json) · [Form](art-reference/hearth/father-form-03.json) · [Portrait](art-reference/hearth/father-portrait-03.json)

Start at [the eyes](http://127.0.0.1:9134/?view=face-1&focus=gaze), then check [the right ear](http://127.0.0.1:9134/?view=face-3&focus=ear) and [the left jaw](http://127.0.0.1:9134/?view=face-5&focus=jaw). Inspect the forelock and whorl with **Fine hair** on. Switch off the curls, loose locks and volume to check the underlying temples. The portrait stops at a level cut under the neck. Clothing, the full standing fit, hands and a possible pose are still open. Keep all notes on the export where they were made.

## Reading the father’s own reference

The [front and side portraits](art-reference/hearth/father-01/face.png) show a middle-aged man with a broad lower cheek, dark brown eyes, a short shadow of stubble, a thin upper lip, dark brows and a raised asymmetric wave with some grey at the temples. Use cell-local pixels.

| Cell | Visible evidence and limits |
| --- | --- |
| Front | Pupils near (210,194) and (307,193). Lip line near y291. Follow the outer ear rims from y201 through y280. The detector's forehead point at y120 lies on skin, below the hairline. |
| Right oblique | Pupils near (293,192) and (373,194). Check the near temple and lobe. Register the camera before changing the side of the skull. |
| Right profile | Use the visible pupil at (371,184), nose at (434,230), mouth break near (415,280), chin underside near (386,350). Ignore the far eye. |
| Back | Check both ear rims, the small opening at the whorl and the dark nape. The skull under the hair is inferred. |
| Left profile | Pupil near (141,185), tip of nose (76,231), lip seam near (95,281). The detected chin at y336 stops above the visible edge near y352. |
| Left oblique | The far eye and hairline check the projection. Both obliques informed camera registration and visual assessment. Neither supplied points to the shape solve. |

The [standing row](art-reference/hearth/father-01/body.png) has a crown at y16, pupils at y67 and soles at y703 in the front cell. The eye plane is about 1616 mm at the 1743 mm design height. Left and right profiles show how far the lowered hood stands off the shoulders and the boot toes extend. The back shows the yoke and pocket positions. Obliques show the jacket front, near hand and partly hidden far arm. The [rear details](art-reference/hearth/father-01/rear.png) show the heads turned closer to profile than the torsos. Do not use those poses to change the neutral skull.

For the next standing pass, measure the checked shirt and the open navy waterproof shell separately. Include the hood seam and drawcords, front zip, covered snaps, sloping pocket openings, adjustable cuffs and dangling pulls. Preserve the shirt gap at the hem. Check the rear jeans pockets, knee folds, shoe eyelets, sole slope and heel depth on both sides. Fit the hands before setting cuff width.

## Construction and discrepancies

1. [Frame all 14 cameras](../scripts/play/father-measure.mjs) before reconstructing 21 features. Use the front and each visible side only. Keep the corneal surface observation distinct from the centre of the eye insert. Check the two obliques with the same shape. The first right oblique missed both irises, nose and lip corner by about nine pixels in one direction. Moving its optical centre from 241 to 249.85 corrected the shared offset.
2. [Shape the continuous surface](../scripts/play/father-skin.mjs) from his measured donor. Feather a field along connected ear vertices to move the bowl with its rim. Carry the lower cheek into the jaw and round the underside toward the throat. A broad neck displacement initially pushed the chin forward. Restrict it to the throat. At the nose, narrow the depth correction to protect the fitted eye sockets. Fit lids around both globes. A dark inner lining blocks light through the gap between the lips.
3. [Mask the pigment](../scripts/play/father-pigment.mjs) independently for cheeks, lips, both ears, throat, nape and hair. Exclude the eyes, brow hair, checked shirt and shadow of the hood. Recheck the uncovered skin. A first pass left checks at the throat and a hairline on the bare forehead. [Brows, lashes and stubble](../scripts/play/father-facial-hair.mjs) follow the skin and upper lid. [Scalp fibres](../scripts/play/father-hair.mjs) break up the front edge and leave a small irregular part on the crown.
4. Compare the [form audit](../scripts/play/father-measure-audit.mjs) and [finished audit](../scripts/play/father-portrait-audit.mjs). The former measures geometry with the appropriate cameras. The latter includes hair and materials from the frozen viewer.

| Mean native pixel error | Gallery 02 | Portrait 03 |
| --- | ---: | ---: |
| Front landmarks | 3.04 | 2.26 |
| Right and left oblique landmarks | 5.02 / 10.28 | 2.84 / 4.17 |
| Right and left profiles, rows 145–335 | 3.13 / 2.19 | 1.01 / 1.27 |
| Right and left chin, rows 336–358 | 42.28 / 39.81 | 2.46 / 3.93 |
| Outer ear edges, 160 samples | 13.34 | 1.39 |

The largest remaining chin miss is 18.5 px on the left. The far eye is hidden on both profiles. Zero strict head self-crossings were found on the rounded form. All three vertices at each of 9,167 fibre starts pass the appropriate scalp or facial depth check. These are local surface checks. All 24 sampled turns fit within the diagnostic frame. The fixed silhouette overlap above row 360 is 93.3–95.9% across the six cells. Mean colour error improved in front and at the two obliques but increased on the profiles and back. The eyes still look wide, the brows and crest more orderly than painted, the lobes narrower and the neck less textured. Check these before approval.

## Rebuild and serve

Use Node 22, FFmpeg, the verified MPFB inputs in ROOK_DONOR and the NumPy interpreter in ROOK_PYTHON. The original portrait is in Reviews/father-portrait-03. Use a new folder for every build.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export FATHER_BASELINE="$reviews/neutral-cast-02/father"
scratch=$(mktemp -d)
export FATHER_PORTRAIT="$scratch/site"
node scripts/play/father-measure-audit.mjs "$ROOK_DONOR" "$FATHER_BASELINE" "$scratch/form.json"
node scripts/play/father-portrait.mjs "$ROOK_DONOR" "$FATHER_PORTRAIT"
node scripts/play/father-portrait-audit.mjs "$FATHER_PORTRAIT" "$FATHER_BASELINE" "$scratch/portrait.json" --compare
cmp "$scratch/form.json" docs/art-reference/hearth/father-form-03.json
cmp "$scratch/portrait.json" docs/art-reference/hearth/father-portrait-03.json
node --test tests/father-portrait*.test.mjs
```

Restart the archived viewer on an available port using `node scripts/play/serve-layers.mjs "$reviews/father-portrait-03" 9134`. Two independent builds matched, including the comparison. Checked all nine HTTP responses and replayed the ear detail, turn and layer switches in an isolated viewer. A disposable server saved a ten-switch pin and rejected the wrong switch count and a rear gaze pin. Interactive browser layout and responsiveness remain unverified.

## Standing fit 04

[Eight views](http://127.0.0.1:9137/) · [Hands](http://127.0.0.1:9137/#hands) · [Shoulder slope](http://127.0.0.1:9137/#shoulders) · [Feet](http://127.0.0.1:9137/#feet) · [Measurements](art-reference/hearth/father-stance-04.json)

The read-only page overlays the blue construction silhouette on the original paintings. Select **Landmarks** and toggle **Prior cameras** and **Initial body** separately. Distances in the table use each sheet's own pixels. The rear paintings have roughly twice the scale of the standing row.

| Mean error | Initial | Cameras only | Shape only | Combined |
| --- | ---: | ---: | ---: | ---: |
| Standing pose | 6.97 | 6.37 | 7.18 | 6.28 |
| Standing fingers | 5.54 | 4.95 | 5.39 | 4.23 |
| Rear pose | 29.90 | 19.01 | 28.02 | 17.56 |
| Rear fingers | 49.45 | 23.93 | 43.19 | 20.11 |

- The first pass preserved every vertex cut by the portrait, including the tops of both shoulders. That put the shoulders outside the raincoat. Keep the head above 1495 mm and the central neck fixed. Adjust only the outer slope within the crop. Across the six body cells the total number of shoulder-band pixels outside the painted silhouette fell from 1947 to 18. The rear views still show spill, particularly on the outer arms.
- Fit a single wrist pivot, move the thumb away from the index finger, retain the length of every finger segment and smooth the webs. Exclude the second copy of the near hand on body-3. The [surface check](../scripts/play/father-stance-review.mjs) found 430 strict triangle crossings initially and zero below the head after fitting. The closest sampled hand and thigh points are 15.38 and 23.79 mm apart. Recheck with actual trousers.
- Keep room for roughly 30 mm of tread. The rear boots disagree about the lateral spacing and turn of the feet. The near fingertips run 3.44 and 5.26 pixels low. The worst rear digit error is 52.51 pixels. Some of the original pose marks fit better on body-2, body-4 and body-5. These are neutral checks, with no head turn to mimic the look over the shoulder.

Use the donor and saved portrait from above. Rebuild in a fresh folder and compare before serving.

```sh
scratch=$(mktemp -d)
export FATHER_PORTRAIT="$reviews/father-portrait-03"
export FATHER_STANCE="$scratch/site"
node scripts/play/father-stance-review.mjs "$ROOK_DONOR" "$FATHER_PORTRAIT" "$FATHER_STANCE" "$scratch/report.json"
cmp "$scratch/report.json" docs/art-reference/hearth/father-stance-04.json
node --test tests/father-stance.test.mjs
node scripts/play/father-stance-review.mjs serve "$FATHER_STANCE"
```

The saved comparison is in Reviews/father-stance-04. Two exports produced identical pages and reports. Use the turntable on 9134 for portrait pins. Refer to the view and switch settings for any comments on 04.

## Shirt and raincoat 05

[Eight painting comparisons and 24 turns](http://127.0.0.1:9140/) · [Fit report](art-reference/hearth/father-shirt-05.json) · [Shell sections](../scripts/play/father-shirt.mjs) · [Fastenings and hood](../scripts/play/father-tailoring.mjs) · [Material samples](../scripts/play/father-shirt-pigment.mjs)

The blue hands and throat belong to the 04 construction view. The 03 portrait stays unchanged. Check the front plackets and leaf tips first, then inspect the drawcord and rolled hood in profile. Use the large view and overlay switches to see the wider rear arm spacing.

- Measure the check from the uninterrupted cloth in body-1. The visible columns are about 5.2 pixels apart and the rows about 5.7. Fit a weave of approximately 13 × 14 mm. Measure the four light and dark yarn intersections on face-6. Rotate the weave on the collar leaves. Fabric behind the waterproof is inferred, including the short sleeves.
- Fit one connected shirt with two sleeve openings, a neck and a waist. Construct a separate open-front waterproof from the shoulder, chest, waist and profile rows. Keep its two cuffs separate from the sides. The long opening from collar to hem forms the third boundary. The first cuff solution found the opposite panel across the air gap. Search for the first exit from the sleeve before refining the cuff radius.
- The original dropped hood disappeared into the shoulder blades. The next looked corrugated in profile. Trace a family of arcs along the fitted back and shoulder, measuring radial clearance from that surface. Lift each side to the drawcord. Shape a rounded lower fold, two shallow valleys and a rolled edge. Check both its profile and its surface for folded triangles.
- Fit the check buttons, storm studs, return faces, pocket pulls, cuff tabs and teeth separately. Measure the five visible right-hand studs against body-1 at (194,192), (192,240), (190,283), (188,325) and (187,368). Each centre is within 0.20 native pixels of its own construction mark. This measures registration at the design points only.

| Native silhouette error | Front | Back | Right profile | Left profile | Right oblique | Left oblique | Rear right | Rear left |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mean outside edge, px | 1.75 | 1.60 | 2.97 | 3.05 | 4.87 | 2.09 | 26.35 | 26.89 |

The coat remains about 53–54 pixels wider in the large rear paintings. The arms in the fixed neutral stance stand away from the sides. The elbow creases, upper collar and hood folds still differ from the art. The 24 turns show no blue between 882 and 1345 mm and no shirt outside the expected opening below 1345 mm. The [contact audit](../scripts/play/father-cloth-audit.mjs) found zero strict crossings against the body, within an individual part or between the two main panels. It records contacts between trim and other surfaces separately. Those contacts include the sewn seams, bindings and hardware and still need visual inspection.

### Rebuild and serve

Use Node 22, FFmpeg and the same donor and Python setup as the portrait.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
scratch=$(mktemp -d)
export FATHER_PORTRAIT="$reviews/father-portrait-03"
export FATHER_SHIRT="$scratch/site"
node scripts/play/father-shirt-review.mjs "$ROOK_DONOR" "$FATHER_PORTRAIT" "$FATHER_SHIRT" "$scratch/report.json"
cmp "$scratch/report.json" docs/art-reference/hearth/father-shirt-05.json
cmp "$FATHER_SHIRT/index.html" "$reviews/father-shirt-05/index.html"
node --test tests/father-shirt*.test.mjs
node scripts/play/father-shirt-review.mjs serve "$FATHER_SHIRT" 9140
```

Two independent exports matched. The read-only archive is Reviews/father-shirt-05. Keep 03 portrait pins with 03. Identify the view or turn angle when commenting on 05.

## Jeans and boots 06

[Paintings, 24 turns and four boot close-ups](http://127.0.0.1:9143/) · [Measurements](art-reference/hearth/father-lower-06.json)

The cameras, coat, shirt, and neutral form are fixed at 04–05. The hands remain in blue. Compare the knee break, rear pocket points, side seam, and the angled denim over the boots. The last four views show the lacing, outer panel, heel and underside.

- [One trouser surface](../scripts/play/father-jeans.mjs) has three openings. Measure leg widths from body-1 and body-4 and compare front and rear depth on the two profiles. The waistband slips behind the check shirt. The first pass cut through the back at 879–884 mm. Reserve a smaller gap behind the belt where the shirt is closest to the fitted body. Recheck after rounding.
- [Follow each fold](../scripts/play/father-jean-detail.mjs) with the seam, including two extra cuts for stitching above the hem. The pocket outline on rear-1 anchors its lower point and twin row of ochre thread. The waistband and top pocket edges under the coat are inferred. [Sample the twill](../scripts/play/father-denim-pigment.mjs) from rear-1, avoiding hands, footwear and the knee.
- [Fit both shoes](../scripts/play/father-boots.mjs) around their own feet. Each has a curved guard, tongue, sewn straps, eyelets, crossed lacing and 24 closed tread blocks. The hidden tread and lace returns are estimates. The [shoe palette](../scripts/play/father-boot-pigment.mjs) uses ten small rear-view swatches, including only seven native pixels of eyelet highlight. Keep its welt separate from the denim swatch of the same name.
- [The checks](../scripts/play/father-lower-review.mjs) found zero strict crossings against the body, between upper garments and denim, between boots and trousers, or within any individual tested part. Hardware and seam contacts within each assembly are counted separately. The closest sampled boot points are 3.48 mm from the foot and 7.95 mm from the cuff. These are distances between vertices. At 0.001 mm precision both heels and forefeet reach the floor.

Mean outside edge errors from 670 to 60 mm are 3.10 / 1.93 px on front and back, 2.85 / 4.88 px on profiles, 7.46 / 3.09 px on obliques and 16.27 / 11.16 px on the larger rear paintings. The lowest projected tread falls 2.99–10.22 px below the painted floor. Keep that difference visible. The nearer boot is larger in the fixed perspective. The 24 turns cleared the exposed-body and clipping checks. This does not measure motion or approve the neutral shape.

Use the 03 donor, Python setup and portrait above.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
scratch=$(mktemp -d)
export FATHER_PORTRAIT="$reviews/father-portrait-03"
export FATHER_LOWER="$scratch/site"
node scripts/play/father-lower-review.mjs "$ROOK_DONOR" "$FATHER_PORTRAIT" "$FATHER_LOWER" "$scratch/report.json"
cmp "$scratch/report.json" docs/art-reference/hearth/father-lower-06.json
cmp "$FATHER_LOWER/index.html" "$reviews/father-lower-06/index.html"
node --test tests/father-{boots,lower}.test.mjs
node scripts/play/father-lower-review.mjs serve "$FATHER_LOWER"
```

Two independent builds matched. The archive is Reviews/father-lower-06.

The jeans and boots take their powers from `scripts/play/portable-pow.mjs`. `**` gives a different last bit in Node 22 and Node 26, up to 6e-14 mm in this mesh, which changes its hash. The archive hashes match Node 22 on arm64. On x64, `sin`, `cos` and `exp` also differ in the last bit, so the exact mesh checks for 05 and 06 still need arm64.

## Father 07 · Hands and collar

Use Node 22.16.0 with ROOK_DONOR pointing to the same unmodified input directory as 04, FATHER_PORTRAIT to the frozen father-portrait-03 site and ROOK_PYTHON to the same interpreter used for 04. The checkout supplies all three father 01 paintings. The report and page use new output paths and refuse to overwrite either.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export FATHER_PORTRAIT="$reviews/father-portrait-03"
export FATHER_HANDS="$reviews/father-hands-07"
out="$(mktemp -d /private/tmp/father-hands-replay.XXXXXXXX)"
for id in A B
do
  node scripts/play/father-hands-review.mjs "$ROOK_DONOR" "$FATHER_PORTRAIT" "$out/site$id" "$out/$id.json"
done
cmp "$out/siteA/index.html" "$out/siteB/index.html"
cmp "$out/A.json" "$out/B.json"
cmp "$out/siteA/index.html" "$FATHER_HANDS/index.html"
cmp "$out/A.json" docs/art-reference/hearth/father-hands-07.json
node --test tests/father-hands.test.mjs tests/father-collar.test.mjs tests/father-hand-pigment.test.mjs
node scripts/play/father-hands-review.mjs serve "$FATHER_HANDS"
```

The loopback server at http://127.0.0.1:9146/ checks the page digest and only serves the page via GET or HEAD. The embedded controls change opacity and tip markers locally. No geometry is embedded.

Each of the fourteen visible hands and fourteen neckline views uses exactly the painting rectangle and camera in the report. The body plate is displayed beside a model at three times the crop resolution, rear twice, face once. All paint pixels stay at native resolution in the archive. Registration uses the 04 body cameras and the 03 portrait fit. The detector gives no left tips for rear-1, and estimates five right tips for the far hand of rear-2 despite occlusion. The 04 profile duplicate on body-3 stays excluded. The errors are projected rig endpoints against detections in source pixels, sensitive to foreshortening and the hidden digits. The 24 turns are orthographic at 15° increments. Each cuff is isolated for a clear view of the palm. The waist coverage check retains both arms and the jeans. The two underside views rotate the separate hands 55°.

The 04 skin triangles are assigned once to the head, exposed neck, hands or hidden blue body. The model adds ten shaped plates, new returns inside the V and lapel rolls. It omits the paired checked returns and neckbands from 05 together with their reverse faces, cutting the 05 storm collars and lapel edge trims above y = 1409 mm. The 05 archive and original meshes stay unchanged. The 23 hand and neck swatches include 16 and 13 accepted thumbnail pixels from body-1. Creases, veins, local contact shadows and nail ridges are inferred. The colour does not identify individual nail plates.

The thickness and fold faces can overlap where trims attach. The crossing audit distinguishes those from strict body, panel and self-crossings. Coplanar or shared-edge contact is excluded. The throat gap count covers the central ±35 mm over 1383–1490 mm in the collar turns. Waist coverage checks 680–950 mm at one sample per mm, counting shirt samples beyond the projected front opening with one pixel of tolerance. Pair and turn coverage counts precede the 2×2 resolve. The fingertip views use one sample per pixel. These are sampled checks and still require human review.

### Local validation

Both scratch builds matched byte for byte. The archived and HTTP-served page SHA-256 is `8eb9ff376597a62cce38dac51cb727fabd5c0166e718db16bc93a4266fa3f091`. The JSON SHA-256 is `5fa9708434d631a5395dd1d137326234369f1d894798e569f7d268b4959b4f1d`. Eleven targeted tests passed with all inputs present, including a replay of representative crops and turns, exact matched reference pixels, markers, opacity controls and image digests. GET and HEAD succeeded on the serving page. POST returned 403 and /mesh returned 404.

The 24 turns recorded zero blue exposures, central throat gaps, cropped hand samples or unexpected waist checks. All ten plates were visible in the tilted closeups. The 49,046-triangle nail sweep recorded zero strict crossings. The 469,074-triangle upper sweep recorded zero body, self or main-panel crossings and 42,801 inter-piece attachment hits. The last category includes all contacts between unlike pieces except the two main panels, so it is not evidence that every trim attachment is clean.

Native endpoint error averages 3.658 px on 50 standing tips and 19.25 px on 15 rear tips. The largest single error is 52.511 px at the partly occluded rear-2 right thumb. Both far hands are more obscured by the denim than the paintings suggest. The profile storm collar sits higher than painted and hides much of the checked stand. The cuff and hood folds read smoother than the originals. [Compare the hands and neck](http://127.0.0.1:9146/).

## Dressed neutral study 08

[Reference pairs and turns](http://127.0.0.1:9149/check.html) · [Pin viewer](http://127.0.0.1:9149/) · [Notes](http://127.0.0.1:9149/notes)

Study `cc02fa712148aff2` combines the 04 fitted body with the individual portrait details, lined 07 upper garments, 06 jeans and boots and all ten nail plates. It has 9,616 parts and 2,414,036 triangles. Group the standing surface by material before drawing and keep the original finger chains on the base for the landmark display. The controls separate jeans from boots without changing either mesh. Switch **Previous cameras** to isolate registration differences. The same neutral head stays attached in all views.

The largest remaining differences are the wider neckline, smoother hood, shirt points disappearing at the side, and the rear hand and head positions. The raincoat has too much vertical banding in wide views. In the right three-quarter view (body-2), overlap drops from .866 with the older registration to .855. Check the soles under **Feet** as well. The standard 14 views, eight earlier registrations, 24 close crops and 24 turns all kept the blue engineering surface covered. These checks sample the views in the [report](art-reference/hearth/father-standing-08.json).

### Rebuild and serve

Use the same donor, portrait and interpreter as above. Choose a new folder. The audit creates the comparison page. Keep the archived pin log with its original build.

```sh
work="$(mktemp -d)"
export FATHER_STANDING="$work/father-standing-08"
node scripts/play/father-standing.mjs "$ROOK_DONOR" "$FATHER_PORTRAIT" "$FATHER_STANDING"
node scripts/play/father-standing-audit.mjs "$FATHER_STANDING" "$work/standing.json"
cmp "$work/standing.json" docs/art-reference/hearth/father-standing-08.json
node --test tests/father-standing.test.mjs
# To reopen the original review when port 9149 is free
node scripts/play/serve-layers.mjs "$reviews/father-standing-08" 9149
```
