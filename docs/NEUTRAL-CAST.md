# Neutral cast studies

[Open the local gallery](http://127.0.0.1:9060/) · [Rook study 17](http://127.0.0.1:8995/?view=face-1&outfit=all&skin) · [Fitting method](REFERENCE-FITTING.md)

Jeremy accepted Rook 17 as usable for this stage. The 99.5% threshold is retired. Rook's hands and forearm materials still need work. The other 19 studies are first passes for review. No pose, action, or in-game replacement has been approved here.

## Current individual fitting · Nami Kade 05

[Face](http://127.0.0.1:9082/?view=face-1&outfit=all&skin) · [Harness](http://127.0.0.1:9082/?view=body-2&focus=torso&outfit=all&skin) · [Back](http://127.0.0.1:9082/?view=body-4&outfit=all&skin) · [Hand](http://127.0.0.1:9082/?view=body-3&focus=right&outfit=all&skin&marks)

Work on one person at a time. Use the gallery below as a record of the initial studies. Treat every distinct character as an individual commission. Share measurement methods, anatomical topology, geometry utilities, the review controls and tests. Never dress a new character in another character's mesh, materials or equipment. Use the character's own source sheets for every fitting. Finish the neutral model before posing. Keep each revision and its review notes separate.

1. Measure the body with the individual joint and face observations. Kade uses the CC0 anatomical starting topology used in Rook's process. Fit her own shoulder slope, chest depth, hand positions and feet before cutting garments. Keep observed joints and adjusted rest positions. Check the head without hair. The opaque base layer covers the torso under the clothes.
2. Measure the outer surface separately at successive heights in front and profile. In `kade-pattern.mjs` each row records height, half width, back, front and optional lateral offset. Drape each garment section over the fitted body and sample that finished surface to locate sewn pieces. In `kade-equipment.mjs` the split collar, zipper teeth, pocket flaps and lacing belong to their garments. The removable equipment includes the harness, short back bridge, buckles, guards, plates, belt and ear studs.
3. Sculpt the crown, part, fringe, nape and fine strands in `kade-portrait.mjs`. Label individual materials and select interior swatches from Kade's own portraits and standing views in `kade-material.mjs`. Keep skin, hair, cloth, leather, ceramic and hardware separate. Anchor the samples in model space. Rotate through both profiles and remove equipment, hair and the jacket in turn to catch color transfer, contact problems and missing surfaces. Check fingertips at hand zoom.
4. Inspect all 14 views alongside the paintings, including the two extra rear angles. The audit also tests eight standing angles twice for visible body pixels outside the head, neck and hand regions. A pass only covers those sampled views. It cannot prove a surface is watertight or that a garment will clear a moving arm.

For the existing review run the last command only. To reproduce it, use the donor and environment instructions below and choose unused paths for the export and report. Never overwrite a folder under review.

```sh
site="$HOME/Library/Application Support/Rook Meridian/Reviews/kade-neutral-05"
node scripts/play/review-kade.mjs build "$site" "$ROOK_DONOR"
node scripts/play/review-kade.mjs audit "$site" "$site-report.json"
node scripts/play/serve-layers.mjs "$site" 9082
```

The local review ID begins with `7f4dcd6a7b1d97fa`. Pins at port 9061 belong to the first gallery model. Kade 04 remains available on 9081. New Kade 05 pins live at [9082/notes](http://127.0.0.1:9082/notes). The study uses a separately measured front center at the jacket closure. Its neutral head stays forward even where the rear painting turns the head. Check the temples, ear edges, collar height, jaw shadow, glove-free fingers and heels. The original gallery projected clothing details across surfaces. The dedicated materials remove that dependency but need further color matching.

| Kade views | Mean silhouette IoU, 02 → 04 → 05 | Mean absolute RGB error, 02 → 04 → 05 |
| --- | ---: | ---: |
| Six standing | 81.8% → 87.3% → 87.1% | 17.22 → 21.01 → 20.28 |
| Six portrait | 83.4% → 82.7% → 85.7% | 24.67 → 28.76 → 28.13 |
| Two extra rear | 71.3% → 74.7% → 74.7% | 19.60 → 19.20 → 18.34 |

Revision 05 uses the rear ear studs to register the camera and measures the crown and collar in front and profile. Its hair samples follow the curvature of the skull. These are per-view averages. Higher overlap and lower error are better. Treat them as diagnostics. Jeremy's visual review determines whether to use a model.

## How to review

Choose **Face** or **Body**. The left panel is the reference and the right is the 3D construction. Switch angles with the dropdown. Drag the construction or use arrow keys to turn it. **Match camera** returns to the reference angle. **Body only** removes the wardrobe. Switch **Skin** off for a blue form study. **Dress all** restores the garment panels. **Place pin** works on either panel. Save the note and select it to replay the angle, zoom and layers.

Each local server hashes the page, geometry, sheets and joints to give a build its own note history. Read `/notes` on that actor's port. Keep older folders and note logs intact. Never transfer pins to an altered model. The 19 new sites live together in a separate collection. Rook's earlier site and its pins stay on port 8995.

## Inventory

The registry in [cast-gallery.mjs](../scripts/play/cast-gallery.mjs) records all seven current scene modules using the character rigs. Some people return in other rooms. Reuse the same neutral study for each identity.

| Scene | Actors |
| --- | --- |
| Hearth arrivals | Rook, doctor, Kez, father, daughter, patient, porter and orderly |
| Arrivals bar | Kade, Marr, Rook, Kez, father and daughter |
| Motor pool | Rook, fitter, clerk and Kade |
| Tobin and the service door | Tobin, Rook, Senet and Kade |
| Lantern | Mair, lookout, Rook and Kade |
| Beckford | Van Esch, Rook and Kade |
| Ashby custody | Medic, guard and port watch |

The patient has a complete standing study even though he is transported lying down. Marr is the bartender. The seven staff designs based on the shared deck sheets interpret individual appearance and clothing from role descriptions and existing game assets. Statures are design estimates. The daughter uses the child donor. Static figures baked into painted scenes still require individual studies if they become animated.

Adding a human requires an inventory entry and a neutral study, including extras and any new rendering path. Update the inventory test when adding a new actor factory or a dynamically chosen role. The test can detect literal roles on known paths. It cannot discover a new renderer automatically.

## Reproduce the review

Use the Node, Python and CC0 MPFB donor instructions in [Reference fitting](REFERENCE-FITTING.md). In the same donor folder place the [female young](https://raw.githubusercontent.com/makehumancommunity/mpfb2/3dd4b202ab5c2f1ac47e391d89302e0258ca3803/src/mpfb/data/targets/macrodetails/caucasian-female-young.target.gz) and [female child](https://raw.githubusercontent.com/makehumancommunity/mpfb2/3dd4b202ab5c2f1ac47e391d89302e0258ca3803/src/mpfb/data/targets/macrodetails/caucasian-female-child.target.gz) targets under their original names. The Python fitter checks all input hashes. Install FFmpeg for atlas decoding and thumbnail export. The reviewed pages themselves require only Node to serve. The temporary donor directory on this machine is `/private/tmp/rook-tailor909`. Set `ROOK_PYTHON` to the path of the Python executable to override `python3`.

```sh
root="$HOME/Library/Application Support/Rook Meridian/Reviews/neutral-cast-02"
# Run once per new output folder. Set ROOK_DONOR to the donor folder.
node scripts/play/cast-gallery.mjs build "$root" "$ROOK_DONOR"
# Restart an existing collection with just this line.
node scripts/play/cast-gallery.mjs serve "$root" 9060
```

The first local collection on port 9030 remains available to preserve feedback on earlier masks. For fresh feedback use 9060. Check both directories for notes. The index and actor pages bind to loopback ports 9060 through 9079. For a separate build use a fresh path and a different block of ports. For a single character use `node scripts/play/review-cast.mjs docs/art-reference/hearth/kade-01 "$ROOK_DONOR" "$new_folder"` and serve it with `scripts/play/serve-layers.mjs`. The exports contain millimetre-scale geometry and joint measurements. The OBJ files contain geometry only. The page carries the material sampler. The local exports are excluded from the game build.

## Construction and checks

1. Attach the existing character and wardrobe art to ImageGen. Preserve the original sheets and record the exact prompt, sources, SHA-256 hashes, panel bounds and angles under `docs/art-reference/hearth/<id>-01/`. There are six standing views, six portraits and two additional rear views per character.
2. Run the offline segmentation and landmark process in [segment-rook.py](../scripts/segment-rook.py). Check mask bounds, boots, finger detections, and the turn direction before accepting the crops. A second person classifier helps where the first mask captures only a coat. The checked-in detections allow rebuilding without the ML tools. Missing profile landmarks stay unobserved. Estimate the camera from the visible nose contour in those cases.
3. Discard isolated foreground islands outside the component spanning the torso if they have no overlap with its horizontal extent. Preserve holes for the gaps between limbs. The original detections remain available for visual checks.
4. Fit the skeleton in a common measurement frame. Register each donor at its own eyes and chin before applying symmetric local offsets. Shape the head from the portrait outlines. Keep the continuous body, eye inserts, hair, garment shells, boots and hardware independently inspectable. Drape garment cross sections against the actual body triangles. The hair and cloth are static geometry at this stage.
5. Bind front, side and back pigment in neutral coordinates. Reuse that mapping while turning the camera. The photographs still contain baked lighting and some occlusions. Removing a garment cannot reveal a new photograph of the underlying fabric. Review the blue base separately. Check remaining seams at ears and temples, crown and nape, collar and sleeve transitions, fingers and soles. Check exact uniform accessories, hair volume and proportions individually.
6. Render the fitted cameras plus the rear angles and sixth portrait excluded from the joint solve. Run `node scripts/play/cast-audit.mjs "$root" "$new_report"` for a fresh JSON report. It checks the renderer against the page and renders the embedded meshes directly. Compare subject silhouette intersection over union, shared-pixel RGB error and exact matches on the native crops. The mask uses scanline crossings with very narrow runs discarded. The rear sheets are additional generated views. They can disagree with the source turnarounds. These are diagnostics, never an approval rule.
7. Collect neutral feedback first. Recheck pinned areas on a new build. Freeze the approved rest shapes before fitting joints, garments in motion, expressions, hand contact, and scene lighting. Validate those separately against the original room artwork. No animation should revert to the old block figures.

## December 19 measurements

The [native comparison report](art-reference/hearth/neutral-cast-02.json) covers 266 renders. All 19 studies used one fixed mesh per character across the 14 views. These values measure the fit to the segmented artwork. They do not represent a percentage of completion.

| View group | Images | Pooled silhouette overlap | Mean absolute RGB error, 0–255 |
| --- | ---: | ---: | ---: |
| Standing | 114 | 84.46% | 14.63 |
| Portrait | 114 | 79.85% | 19.84 |
| Additional rear angles | 38 | 78.76% | 17.41 |

The new component check changed Kez, the daughter, orderly, fitter, clerk, Mair, lookout and port watch. The weakest standing view rose from 45.9% to 70.9% overlap. Most of that improvement reflects better masks. The front and turned portraits still show hair and temple artifacts, especially on close crops. Check the clerk and orderly first for crown height and hair volume. The extra rear views need particular attention on Kade. Shoulder anatomy, throat shading, sleeve edges, hands, sole thickness and clothing detail still warrant individual feedback.
