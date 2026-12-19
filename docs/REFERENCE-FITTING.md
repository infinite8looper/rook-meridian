# Matching the game to the art

[Step-by-step guide for the next character](CAST-FITTING-GUIDE.md)

Start with [Rook’s approved sheets](art-reference/hearth/rook-01/reference.json). [Full length](art-reference/hearth/rook-01/body.png) · [Face](art-reference/hearth/rook-01/face.png) · [Rear angles](art-reference/hearth/rook-01/rear.png). These 14 views are intended for fitting. Jeremy approved the reference art on December 18. Jeremy accepted Rook’s neutral model in Review 17 for use, with follow-up work on hand shape and visibility and on forearm and hand texture. Use visual review for every human, including background roles. The old 99.5% threshold in earlier reports is retired. The [existing model review](SCENE-DETAIL.md#hearth--review-947--neutral-fittings) has its own feedback.

The same process applies to everyone in a scene and everything they use. First establish the process with Rook, then Kade and Marr. Keep the reference review, neutral model review and motion review separate. A good result in one stage does not approve the next.

See the [neutral cast gallery guide](NEUTRAL-CAST.md) for character coverage, current review links, build commands and the 266-view audit.

## 1. Establish the design before building

Use ImageGen with the original Rook Meridian artwork attached. Specify which subject to follow in a group. Provide the same trusted identity, costume or construction drawings for every angle. Record the inputs, exact prompt, viewing direction, intended lens, lighting, scale, ground plane, seed for any procedural game content and state of all moving parts. Keep the original PNGs and SHA-256 hashes. Label generated angles as estimates. A prompt cannot calibrate a camera.

| Subject | Fitting views | What to check in additional views |
| --- | --- | --- |
| People | Front, both profiles, both front and rear three-quarter views, back, full length and head close-ups | Elevated and low angles, jaw and nape silhouette, eyelids, shoulder volume, sleeve sides, finger and boot contact |
| Ships and stations | Bow, stern, port, starboard, dorsal, ventral, obliques, docks and attachment details | Oblique underside, pilot sightlines, relative scale, hull thickness, seams and exhaust origin |
| Weapons and equipment | Orthogonal sides and ends, mount, muzzle, magazine and moving joints, carried and deployed configurations | Hardpoint contact under rotation, clearance at maximum travel, recoil, reload, shadows |
| Rooms, exteriors and whole scenes | Establishing shot, reverse, side, eye level, close interaction and window view, with an overhead layout for scale | Lateral movement and parallax, hidden backs, floor contact, reflected light, silhouettes and occlusion at doorways |
| Worlds, terrain and effects | Orbit, low pass, surface or material detail, terminator, representative animation phases | Unseen longitude, grazing incidence, scale transitions, shadows, flow direction and continuity |

Build an inventory for each view. Mark identity features, silhouette breaks, small objects, surface wear, lights, reflections and contact points. Record the physical side of every asymmetric detail. For Rook the rolled cuff and bracelet belong on his right arm. Positive front obliques look toward screen right. In the rear sheet, the first panel shows more of his right side. Preserve asymmetric details across both sides. Inspect differences in jacket wear, pocket placement and folds before treating any one image as authoritative.

Show the original sheets for feedback first. Read Keep, Change and Unsure pins only on the exact render the reviewer saw. A comment on a previous revision describes that revision. Reassess fixes on the new images without transferring pins, judgments or approvals. Resolve contradictory geometry against the source and reviewer, or regenerate the conflicting reference. A yaw estimate, a shifted light and a changed face require different corrections. Independent generated views can disagree, making exact agreement with one physical model impossible. Keep a record of unresolved differences.

For every changed render, generate into a fresh directory. Keep each old review and its notes together. The local server checks the PNG against the study before serving it. New notes include the PNG’s SHA-256 digest in `render`, alongside the role, angle, framing and study ID. A lighting or material change can invalidate a pin even when the geometry is identical. If a file no longer matches, restore the original review from its own capture or leave it archived. Never rewrite a note to use a new digest.

The [original three-person study](http://127.0.0.1:8947/) predates individual PNG hashes. The review server checks the ordered set of all 36 files against the archived fingerprint before reading feedback. It generates the updated editor in memory. Keep the private study directory and its sibling JSON file together. To reopen it from this checkout, run the following command when port 8947 is free.

```sh
node scripts/play/serve-hearth-notes.mjs "$HOME/Library/Application Support/Rook Meridian/Reviews/hearth-332432fd4af914de" 8947
```

## 2. Fit one model or scene

1. Place scale anchors and record the camera transform, lens or orthographic extent, near and far planes, exposure, lights, time, material settings and exact output rectangle for each image. Register from fixed physical landmarks such as eye centers, soles, docking lips and corners. Set those cameras before judging details. Fit perspective in 3D. Avoid post-render warping, rescaling, mirroring or view-specific geometry.
2. Render the same asset at rest from every fitting camera. Start with volume, silhouette and negative spaces, then joints, attachments, cloth, secondary forms and material response. Preserve every approved feature and recheck all angles after each edit. In rooms, check the inventory against every visible surface and depth layer. Use the same game meshes, textures and shader paths that will ship. If using artwork as a material source, record its UV mapping on the resting mesh. Never composite reference views into the capture or sample independent checks as materials.
3. Compare each image pixel by pixel at native size. Inspect the entire frame, the outline and close details separately. A matching background can conceal a bad face in the average. Report differing pixel counts per view, inspect the worst regions, identify the physical cause and record remaining disagreements. Check actual WebGL gameplay and the fallback renderer separately. Diagnostic studio renders alone cannot establish play quality.
4. Freeze the candidate. Record the commit, mesh and texture hashes, rest transforms, skeleton, scene layout, camera and lighting recipe, procedural seed, renderer, frame times and render hashes. Preserve the review directory. A new fit gets a new directory.

## 3. Test the frozen candidate on fresh artwork

Only after freezing, request additional ImageGen views from the original approved art, without supplying game renders. Pick directions absent from the fitting set. For Rook try a low 25° front oblique and an elevated 115° rear oblique on the other side. For a room, move across a doorway to reveal an occluded wall. Record a new reference directory tied to the frozen revision. Match the camera from scene anchors and apply the same full comparison without changing the asset.

Save the first result even if it fails. If a view informs an edit, move it into the fitting set. Repeat the full comparison, freeze the new revision, then generate fresh independent checks. Only zero differing pixels in every listed frame is exact. Record visual approval separately, including any differences explicitly accepted. Never count a repeated training angle or a comparison of the art with itself as validation.

## 4. Pose and animate after neutral approval

Hold accepted geometry and materials fixed. Generate reference views for start, middle, maximum travel, contact, release and recovery. Fit the rig and timing against them. For people, check joint ranges, eye lines, hand grip, facial articulation, weight transfer and foot planting. Reposition an actor or prop if a reach would require a dislocation. For machinery, check pivots, clearances and recoil against the hull. For populated scenes, review moving water, wakes, steam, cloth, traffic, shadows and reflections together. Freeze again, check new angles and in-between frames, then watch the full sequence at game speed before seeking motion approval.

## Local tools

Use Node 22 or newer. The comparison command also needs ffmpeg. The reviewer accepts any asset. Copy the structure of [the example manifest](art-reference/hearth/rook-01/reference.json). Use a lowercase slug for `role`, a display `title` and a `sheets` map of slug to tab title. Each key requires a matching 8-bit RGB or RGBA PNG and a SHA-256 entry in `hashes`. For multi-view sheets specify `rects` as arrays of native [left, top, width, height] pixels from the top left. Order `views` to match. Omit rectangles for one image per file. Use a separate directory per revision and purpose.

```sh
ref=docs/art-reference/hearth/rook-01
site="$HOME/Library/Application Support/Rook Meridian/Reviews/rook-reference-01"
node scripts/play/review-reference.mjs "$ref" "$site"
node scripts/play/serve-hearth-notes.mjs "$site" 8949
```

[Open the local review](http://127.0.0.1:8949/). Use ↗ for the original. Select a point to leave feedback. The local server stores pins in a private file per set. Coordinates are fractions of the entire sheet, measured from the upper left. Read them at `/notes`. Keep personal feedback and working renders out of the published game.

The comparison tool takes a directory of **new captures** named by sheet and one-based rectangle index. For example, `body-1.png` must be 389 × 724, `face-1.png` must be 512 × 512 and `rear-1.png` must be 543 × 1448. The old 947 studio images have different framing. Capture again from calibrated cameras. Use the same background and alpha convention. For each run, choose a fresh output directory.

```sh
node scripts/play/compare-reference.mjs "$ref" "$renders" "$run/inspect.html" > "$run/pixels.json"
```

Exit 0 means every decoded RGBA sample matched. Exit 1 means a completed comparison with differences. Exit 2 means the comparison was invalid or incomplete. The optional HTML inspector embeds the originals and captures locally. Drag the divider, change opacity or inspect the difference image. Browser compositing can hide transparent pixels. The JSON includes all channels, source and render hashes, the first worst pixel and the mismatch bounding rectangle in coordinates local to the view. No color profile correction or resizing is performed by the comparator.

Run `node --test tests/reference-art.test.mjs tests/hearth-notes.test.mjs` for tooling checks. Keep documentation previews generated separately from live play.


## Rook · first frozen neutral fitting

[Model and pins](http://127.0.0.1:8950/#rook/face-1/sheet) · [Inspector](http://127.0.0.1:8950/inspect.html#face-1) · [Two new test views](art-reference/hearth/rook-check-01/oblique.png) · [Recorded measurements](art-reference/hearth/rook-check-01/measurements.json)

This is a development study using the game’s software rasterizer. All 16 images use the same neutral geometry and bind UVs. The jacket, trouser seat and legs, head, wrists, sleeves and boots are actual geometry. The face, hair and fabric take secondary color from the approved first face and rear sheets using [fixed UVs](../scripts/play/rook-neutral-materials.mjs). The diagnostic texture loader points to the approved design set even when a different directory supplies cameras. This material pass still needs a production atlas, WebGL support and in-game review.

Each camera tuple gives yaw in degrees, the horizontal location of the body axis in native pixels, height of the aim point in metres, vertical field in metres at 8 m and optional elevation in degrees. Rectangles have no resampling. Four subpixel depth samples per output pixel cover fine hair and zipper teeth. The original 947 baseline used one sample. The mean absolute RGB difference across 4,717,920 fitting pixels fell from 17.52 to 13.42 on a 0–255 scale. This compares the full pipeline including the new sampling and studio lighting. The gray backgrounds also differ. It measures neither identity nor geometry alone.

The [new angles](art-reference/hearth/rook-check-01/reference.json) were generated from the three original sheets after freezing the model. The two captures have the same model fingerprint as the first 14. The low front view exposes the too-bright eyes, a short visible neck, abrupt shirt and collar edges and tangled hair at the brow. The rear view shows hair covering the ear, angular clumps at the nape and a missing fold along the jacket collar. Differences average 19.29 and 20.08 per channel. No view matches exactly. If editing in response, treat these angles as fitting views from now on and create new checks after the next freeze.

Reproduce the original review at this revision with Node 22, ffmpeg and ffprobe. Use an empty output directory and a free local port. After editing the model, omit the last two arguments of the review command until a new independent set has been generated for that geometry. The tool refuses to combine different model fingerprints.

```sh
run=$(mktemp -d)
mkdir "$run/fit" "$run/check"
art=docs/art-reference/hearth/rook-01
extra=docs/art-reference/hearth/rook-check-01
node scripts/play/hearth-neutral-study.mjs "$run/fit" "$art"
node scripts/play/hearth-neutral-study.mjs "$run/check" "$extra"
node scripts/play/review-reference.mjs "$run/fit" "$run/site" "$art" "$run/check" "$extra"
node scripts/play/serve-hearth-notes.mjs "$run/site" 8950
```

Use the model page for pins and Compare with artwork for the split, overlay and difference views. The inspector lists the source sheet’s nominal angles. Camera estimates in the capture can differ where the generator did not follow the requested turn precisely. Changing a capture, including a lighting-only change, creates a new note set.

## Rook · Second neutral fitting

[Face](http://127.0.0.1:8952/#rook/face-1/sheet) · [Body](http://127.0.0.1:8952/#rook/body-1/sheet) · [Silhouette](http://127.0.0.1:8952/inspect.html?mode=shape#face-1) · [Native comparison](http://127.0.0.1:8952/inspect.html#face-1) · [Per-view counts and identifiers](art-reference/hearth/rook-01/shape.json)

Prioritize shape and identity in visual review. For each angle, count native pixels with all four channels identical. Separately measure silhouette intersection divided by union. Use these measurements to locate problems. No numerical score grants or blocks approval. The 100% comparison CLI retains its stricter exit code. No pose, movement or production rollout is approved by either measurement.

The art has an opaque, slightly mottled gray background. The silhouette is an estimate. See [the mask rules](../scripts/play/studio-silhouette.mjs) for the color thresholds, one- and two-pixel gaps and short runs. Inspect fine hair, shirt openings, overlapping fingers and shoe shadows independently. The inspector shows missing areas in amber, excess in blue and overlap in gray. The exact RGBA count includes everything, including the background, with no tolerance. An outline alone cannot detect misplaced features inside it.

All 14 views use one [fitted mesh](../scripts/play/rook-neutral-shape.mjs). The orbital spacing, jaw, lips, throat and hair volume changed together with the sleeve, palm, stance, ankle and boot profiles. The folded shirt uses its existing fabric. The fitting operates on standing geometry after UV binding, before camera projection. It still needs transfer back into local rig coordinates and a production atlas. The changed head cameras use 35° and −35° obliques and adjusted horizontal centers. The whole-body cameras account for the new ground datum and the original studio framing. The source PNGs did not change.

| Comparison | Pooled silhouette overlap |
| --- | ---: |
| Earlier review at 8950, same 14 fitting cells | 82.89% |
| Earlier geometry with new cameras and matching origin | 84.02% |
| Second fit with new cameras | 90.04% |

The total combines foreground counts across views. The poorest revised view is rear-1 at 85.57%, the best face-3 at 94.57%. Only 14,437 of 4,717,920 pixels match exactly. None of the views meets the target. Check the rear shoulder and sleeve widths, wrist transitions, hands against thighs, lower trouser folds and footwear next. The front eyes are about 88 pixels apart, but their shape and lid exposure, hair edges, shirt front and the transition under the chin still differ. Retain all of these as fitting views. The older independent angles belong to an earlier version.

To reproduce the two controlled runs with the same cameras, use separate empty directories. Choose a free port. To reopen the existing study on this Mac, serve the private folder ending in `Reviews/rook-935ea853a5` on 8952.

```sh
run=$(mktemp -d)
mkdir "$run/fit" "$run/aligned"
art=docs/art-reference/hearth/rook-01
node scripts/play/hearth-neutral-study.mjs "$run/aligned" "$art" --registration-control
node scripts/play/hearth-neutral-study.mjs "$run/fit" "$art"
node scripts/play/compare-reference.mjs "$art" "$run/aligned" > "$run/control.json" || test "$?" = 1
node scripts/play/review-reference.mjs "$run/fit" "$run/site" "$art"
node scripts/play/serve-hearth-notes.mjs "$run/site" 8952
```

## Rook · Joint fit across fourteen views

[Pin a native render](http://127.0.0.1:8953/#rook/body-1/sheet) · [Inspect shape](http://127.0.0.1:8953/inspect.html?mode=shape#face-4) · [Compare colors](http://127.0.0.1:8953/inspect.html#face-1) · [View counts, cameras and hashes](art-reference/hearth/rook-01/volume-fit.json)

This is a neutral study. The game and the older reviews are unchanged. Review the front collar, both palms, side jaw and the nape separately. The contour score says nothing about features inside the outline. Keep the judgment and pins on these exact images.

1. Keep the PNGs and their crop rectangles fixed. Estimate yaw from the standing obliques, then render the previous geometry again as a control. The four revised angles are 50°, −32°, 139° and −139°. Framing and the ten other cameras are unchanged.
2. Ease the curled fingers and turn the shirt facing around the throat. Bind materials before fitting. Capture a single neutral actor in millimetres, including the hand and garment geometry.
3. For each native row and column trace the projected silhouette back to its triangle edge. Match entering and leaving edges separately. Fit displacements along the projected normals across all fourteen views together. Reduce the influence of distant matches as alignment improves.
4. Solve for one smooth cubic displacement field with 24 mm control spacing. Penalize large corrections and differences between neighbouring controls. Limit stretch, protect the central face, keep the soles grounded and transform surface normals with the same field. The solver uses only the approved fitting sheets, even when rendering a separate check. Its fast projections are estimates.
5. Render with DeckRaster at four samples per source pixel and check the final PNGs. The comparison uses the same pixel and silhouette tests as the previous study. Verify the actor fingerprint stays fixed. Capture independent views only once this version is frozen.

| Native views | Previous | Previous with revised cameras | Joint fit |
| --- | ---: | ---: | ---: |
| Pooled silhouette overlap | 90.04% | 90.67% | 93.88% |
| Exact RGBA pixels out of 4,717,920 | 14,437 | 14,755 | 15,259 |
| Mean absolute RGB channel error out of 255 | 12.10 | 11.92 | 11.28 |

Every silhouette improved against its own camera control. The back portrait still has 9,906 extra pixels and 2,516 missing, concentrated around the collar, shoulder slope and hair edges. The rear body angles each have over 21,000 extra pixels. Overlap ranges from 91.83% to 96.35%. All fourteen views miss the 99.5% threshold. The photographic backdrop, skin, hair, cloth and lighting differ in the raw comparison. A gray studio background alone cannot reproduce the artwork's varying background pixels.

Use empty directories and a free port. The existing Mac review lives in the private folder ending in `Reviews/rook-49b102486b`.

```sh
run=$(mktemp -d)
mkdir "$run/control" "$run/fit"
art=docs/art-reference/hearth/rook-01
node scripts/play/hearth-neutral-study.mjs "$run/control" "$art" --volume-control
node scripts/play/hearth-neutral-study.mjs "$run/fit" "$art" --volume-fit
node scripts/play/compare-reference.mjs "$art" "$run/control" > "$run/control.json" || test "$?" = 1
node scripts/play/review-reference.mjs "$run/fit" "$run/site" "$art"
node scripts/play/serve-hearth-notes.mjs "$run/site" 8953
```

## Rook · Two scales and an independent camera check

[Shape errors on the model](http://127.0.0.1:8954/inspect.html?mode=outline#rear-2) · [Back portrait](http://127.0.0.1:8954/inspect.html?mode=outline#face-4) · [New pins](http://127.0.0.1:8954/#rook/face-1/sheet) · [Per-view records](art-reference/hearth/rook-01/refined-fit.json)

Before fitting the body again, check whether opposite views of the artwork agree. In each direction, project the four corners of every foreground pixel to the other camera at both depth limits. Ignore any rectangle extending outside the other crop. Count a conflict when the entire remaining rectangle falls on background. The depth bounds are ±240 mm for front/back and ±360 mm for side views. The rectangles deliberately overestimate possible coverage. Conflicts describe camera and outline consistency only. Several conflicting rays can point to the same destination pixel.

The front and back portrait masks had 2,428 conflicts. Raising the rear portrait camera by 12 mm brought that to 163, with the lens, crop, yaw and all other cameras unchanged. The 13 unchanged control renders matched the previous review byte for byte. The back portrait rose from 91.83% to 93.86% overlap with the new framing alone, then to 94.85% after fitting.

Fit the 24 mm field first, then solve again at 14 mm spacing around the same actor. Limit the second displacement more tightly and preserve the influence of both front obliques. Inspect both the untextured silhouette and the error overlay. Amber and blue mark foreground disagreements. Only the error pixels are drawn over the native model in overlay mode. The allowed number of differences uses the current union size and excludes background.

| Native views | Prior joint fit | Camera control | Two scales |
| --- | ---: | ---: | ---: |
| Pooled silhouette overlap | 93.88% | 94.03% | 94.76% |
| Exact RGBA pixels out of 4,717,920 | 15,259 | 15,256 | 15,312 |
| Mean absolute RGB channel error out of 255 | 11.28 | 11.21 | 11.11 |

Every silhouette improved against its control. The weakest is rear-2 at 93.17%, the strongest face-2 at 96.79%. None meets 99.5%. The rear obliques still show excess width. Look closely at the finger and thigh clearance, elbow and shoulder folds, rear pockets, visible shirt edge, jaw and hair. Shape measurements cannot judge the eye opening, internal contours or materials. A trial that narrowed the eyes and added hair volume made the lids look pinched and worsened all six portrait outlines. It was discarded.

The private review folder ends in `Reviews/rook-b6cbfa6cd7`. To reproduce from the checkout, use a fresh folder and a free port.

```sh
run=$(mktemp -d)
mkdir "$run/control" "$run/fit"
art=docs/art-reference/hearth/rook-01
node scripts/play/studio-opposites.mjs > "$run/opposites.json"
node scripts/play/hearth-neutral-study.mjs "$run/control" "$art" --refine-control
node scripts/play/hearth-neutral-study.mjs "$run/fit" "$art" --refine-fit
node scripts/play/compare-reference.mjs "$art" "$run/control" > "$run/control.json" || test "$?" = 1
node scripts/play/review-reference.mjs "$run/fit" "$run/site" "$art"
node scripts/play/serve-hearth-notes.mjs "$run/site" 8954
```

### Coverage measurement supersedes the gray background estimate

The numbers above preserve the historical color-based silhouette comparison. **Use the coverage figures below for new decisions.** The same 28 control and refined PNGs were re-rendered. All 28 PNG hashes matched. The refined actor still has geometry ID `b6cbfa6cd7`. The current review on port 8954 measures geometry independently of color. The reference artwork is opaque, so its own edge remains an estimate.

The previous detector could mistake the reference backdrop for part of the model. For example, the front portrait contains 30,877 disjoint three-pixel runs of reference background where all three pixels would count as model under the flat-paper rule. At 99.5% shape overlap and 150,554 reference pixels, at most 756 extra pixels are possible. At most 252 of those runs could match exactly. The remaining 30,625 runs would each need at least one changed pixel, well above the 1,310 allowed for exact color. This was a conflict in the earlier measurement.

New captures retain the average alpha from four raster samples before compositing onto paper. A pixel belongs to the render when its coverage byte is at least 128. Single pixels and gaps survive. The capture manifest binds each compressed coverage plane to its SHA-256, model fingerprint and frame digest. Reject corrupted or mixed planes. Older captures without planes still use the historical method. Neither method affects the full native RGBA comparison.

| Same cameras and source pixels | Control | Refined |
| --- | ---: | ---: |
| Pooled overlap from renderer coverage | 93.91% | 94.66% |
| Missing foreground pixels | 54,125 | 46,845 |
| Extra foreground pixels | 71,350 | 62,572 |
| Exact RGBA pixels | 15,256 | 15,312 |

The per-view coverage scores in [refined-fit.json](art-reference/hearth/rook-01/refined-fit.json) improved in all 14 comparisons. Read `controlCoverage` and `coverage` for the current method. The `aligned` and `after` fields preserve the paper estimates. The revised range is 93.23% to 96.51%. The 99.5% per-angle target remains unmet.

## Rook · Seat and trouser cut

[Compare the back](http://127.0.0.1:8955/inspect.html#body-4) · [Inspect the weaker rear angle](http://127.0.0.1:8955/inspect.html?mode=outline#rear-2) · [Pin a render](http://127.0.0.1:8955/#rook/rear-2/sheet) · [Counts and fingerprints](art-reference/hearth/rook-01/tailored-fit.json)

Use `--tailor-fit` in place of `--refine-fit` in the capture command above. Keep a separate `--refine-fit` capture for comparison. All 14 cameras remain the same. The new private review folder ends in `Reviews/rook-65769af971`.

The old pocket followed the same angular columns from the waistband to the thigh, which distorted the opening as two legs merged into the seat. The new panels follow a measured cut. Cast each sample onto the final garment, then form the edge, return and seams in 3D. Ease the cloth over the seat and trim the diagonal thigh and calf contours. Check the two sides individually because the leg folds differ.

Both rear obliques improved from 93.71% and 93.23% to 93.79% and 93.31%. The left-facing body profile gained 0.008 percentage points. The five other standing outlines lost less than 0.05 points each. The straight back view has straighter pockets and lower mean RGB error across the waist and seat, from 9.78 to 8.85 for native rows 311 through 389. All six portrait PNGs stayed byte-identical. Overall coverage overlap is 94.68%, mean RGB error 11.09 and exact RGBA 15,300 of 4,717,920, down 12 exact pixels. No angle reaches 99.5%. Treat this as a fitting candidate.

## Rook · Neutral portrait and crown

[Pin this model](http://127.0.0.1:8956/#rook/face-1/sheet) · [Inspect the arc of the jaw](http://127.0.0.1:8956/inspect.html?mode=outline#face-3) · [Inspect the weaker rear view](http://127.0.0.1:8956/inspect.html?mode=outline#rear-2) · [All counts and hashes](art-reference/hearth/rook-01/portrait-fit.json)

Repeat the neutral capture command with `--portrait-fit` and compare with a separate `--tailor-fit` run. Both use the same 14 cameras and the same four subpixel samples. The new study ID is bc287ba91987dcb9. The private review directory ends in `rook-d44d85f9df`. Keep all notes in the study in which they were made.

1. Adjust the upper eyelids, cheek volume, ear rim, chin, jaw angle and neck on the fitted head in standing millimetres. Recalculate normals using the deformation derivatives. Check the width of the jaw from the front and chin projection in both profiles.
2. Sweep tapered locks with finer strands around the temples, forehead and nape. Check gaps with a turn through the obliques. The first trial had conspicuous open loops near both ears. The revised locks have shorter tips, additional roots and more volume behind them.
3. Refine the head envelope with a local 8 mm lattice and the six original portrait masks. Exclude the lower neck and central face from the observations. This head-only projection omits the clothing, so use the final full renders for scores.
4. Bind the skin material once in object space with separate triangle islands and bilinear gutters. Blend the cheeks through the oblique swatches. Wrap the hair around an ellipsoid using six overlapping regions. The mouth cavity and irises keep their own materials. Every angle uses one mesh and one atlas. Both contribute to the fingerprint. This large atlas is for the local study only.
5. Check the edge mask, raw channel errors and actual pixels. The following rectangles are measured in native pixels, from the upper left of the specified cell. Each number is the sum of absolute differences over the three color channels divided by three times the rectangle area. These diagnostics include lighting and texture. They cannot certify the position of an interior feature.

| Feature | Cell | x, y, width, height | Previous error | New error |
| --- | --- | --- | ---: | ---: |
| Eyes | face-1 | 193, 155, 186, 53 | 17.99 | 12.15 |
| Nose | face-1 | 243, 207, 80, 42 | 17.70 | 7.36 |
| Jaw | face-1 | 196, 253, 180, 91 | 15.07 | 8.57 |
| Temple | face-1 | 336, 119, 57, 122 | 24.99 | 28.47 |
| Chin | face-3 | 302, 231, 141, 120 | 13.57 | 11.72 |
| Ear | face-3 | 190, 148, 99, 117 | 27.47 | 24.32 |

Every portrait outline improved by 0.57 to 1.25 percentage points. Seven standing angles lost 0.07 to 0.21 points and one gained 0.008. Pooled overlap rose from 94.68% to 94.96%. Exact RGBA agreement rose from 15,300 to 15,362 of 4,717,920 pixels. Every view remains below 99.5%. The temple patch regressed. In profile the sideburn and ear still look compressed, the nape has stiff ends and the shirt lacks the reference collar construction. Retain the same comparison for subsequent work.

## Rook · Trouser rise and standing contours

[Compare the front](http://127.0.0.1:8957/inspect.html?mode=outline#body-1) · [Check the weakest view](http://127.0.0.1:8957/inspect.html?mode=outline#rear-2) · [Pin this study](http://127.0.0.1:8957/#rook/body-1/sheet) · [Per-view counts](art-reference/hearth/rook-01/garment-fit.json)

Run the same capture with `--garment-fit`. Keep `--portrait-fit` as the control. Study 100ea80767257648 lives in the local review directory ending in `rook-af60ce8b42`.

1. Read the measured coverage along horizontal rows. In the front image the first gap wider than two pixels near the center of the legs occurred at row 391 in the control and 414 in the artwork. In rear-1 it first occurred at 872 and 807 respectively. The two poses in projection call for opposite corrections. Widening the inner thighs to open up the rear silhouette hurt the other oblique. A 9 mm field provided little improvement over the 14 mm field in trial projections.
2. Lengthen the center seam by up to 58 mm with smooth falloff around the rise. Preserve the seat, sewn edges and outside contours. Recompute the normals and check that the vertical derivative stays positive. Give the rear angles greater weight in a final eight-step 14 mm fit below the shoulder. The solver only takes observations below 1,285 mm. Apply one common spatial deformation to the body and its clothing. Keep the previous head fit and cameras.
3. Compare all 14 native images again. All eight standing silhouettes gained 0.11 to 0.48 percentage points. The six portraits have identical PNG hashes. Pooled silhouette overlap is 95.16%, ranging from 93.57% to 97.18%. 35,310 foreground pixels are missing and 64,060 extend past the reference. Neither test passes at 99.5% in any view.
4. The inspector now separates exact matches on the overlapping subject from the counts on the full studio frame. Of 4,717,920 full-frame pixels, 15,446 match exactly. Of 1,952,017 shared foreground pixels, only 1,316 match exactly. Mean absolute foreground RGB error is 20.83 on a 0–255 scale. Keep the full-image requirement in force. The separate subject count shows how much work remains on interior features even if the paper were perfectly matched.

Look at the sleeve-to-torso join, cuff-to-hand gap, inner thighs, trouser hems, boots and the rear shoulder seam. The visible structure and surface of the garments still differ sharply from the paintings. Internal edges need their own landmark comparisons. A better outer mask alone cannot fix them.

## Rook · Jacket panels and sleeve grain

[Compare the front](http://127.0.0.1:8958/inspect.html#face-1) · [Inspect shape disagreements](http://127.0.0.1:8958/inspect.html?mode=outline#rear-2) · [Pin a native render](http://127.0.0.1:8958/#rook/body-1/sheet) · [Color and shape counts](art-reference/hearth/rook-01/lapel-fit.json)

1. Use the capture command above with `--lapel-fit` and keep a separate `--garment-fit` control. Every camera and the underlying triangle positions are identical. Review ID 9e36d85e0ee64cda belongs to the local directory ending in `rook-870718b69b`.
2. Compute cloth texture islands on the fitted, stationary triangles. Place the longest edge horizontally and preserve perpendicular height to keep narrow trim sharp. Use a bilinear gutter and evaluate the fabric in standing millimetres. Turn the sleeve material about the arm, use a separate rolled cuff, and bind an underarm panel where the chest swatch ends. Preserve the zipper, wristband and bare forearm. Use the approved fitting set only. The large atlas is local to the study and remains the same at every yaw.
3. A frontal texture alone stretched into stripes in profile. The replacement blends leather at the shoulder and collar using the side, back and front panels. A separate experiment lifting the shirt crossed the throat and added more than a thousand pixels outside the profile. That change was discarded. Check both profiles, the two three-quarter views and the shoulder from behind before considering another fold adjustment.
4. Compare the coverage hashes individually, then the foreground count and color error on those same pixels. The silhouette must stay fixed when testing a material alone. Check visible shoulder joins, rolled cuff, inner collar corners, chest pockets and underarm folds separately.

All 14 coverage hashes matched the control. Mean absolute foreground RGB error improved from 20.83 to 19.01. The error fell in 13 views and rose from 26.61 to 26.77 in face-2. Exact foreground matches increased from 1,316 to 1,461 of 1,952,017. Face-6 lost four exact matches. Whole-frame agreement is 15,591 of 4,717,920. Every angle still falls short of 99.5% in both shape and color.

To isolate the background, count positions where the pre-composite alpha byte is zero and the reference PNG does not equal the studio paper RGBA (111, 108, 108, 255). There are 2,681,122 such differences. Excluding estimated reference foreground using `studioSpan` leaves 2,648,826 of those positions. With the present coverage and flat paper, changing only materials can reach at most 43.17% whole-frame exact agreement. That bound does not apply to separate measures of geometry. Preserve the unaltered reference and raw capture. The low foreground count also rules out treating paper alone as the explanation.

## Rook · Neutral hands and wristband

[Pin a new render](http://127.0.0.1:8959/#rook/body-1/sheet) · [Inspect the weakest outline](http://127.0.0.1:8959/inspect.html?mode=outline#rear-2) · [Native measurements](art-reference/hearth/rook-01/hand-fit.json)

Use the capture command above with `--hand-fit` in an empty folder. The control is `--lapel-fit`. Both use the same cameras and approved PNGs. Studio ID c5c79af545e9630c has a separate pin file. The shipped gestures stay unchanged.

1. Check the original donor before fitting. Rook’s supported gesture compresses the thumb pad against the bar. For the standing study recover the original depth at every vertex from the pinned hm08 file. Regenerate with `python3 scripts/fit-crew-hands.py base.obj --standing scripts/play/rook-hand-rest.mjs` and NumPy. The generator verifies the source digest, positions, normals and triangle order before writing. It leaves the production arrays alone.
2. Compare hand spans at 5-pixel row intervals in the six body views and 10-pixel intervals in the larger rear pair. These are fitting guides. In profiles the fingers often sit entirely inside the trouser silhouette. Examine the internal edges at optical close range from the front, side, rear oblique and opposite oblique. Separate the thumb rotation from the index pad. An early rotation pulled the tip of the index into a spike. Another fit penetrated the trousers by 2.7 mm. Both were discarded.
3. Set the wrists independently in the same rest frame, bring the digits together and curl them around a continuous arc. Rebuild the band with a tilted oval section and rolled edges. Fit the adjoining surfaces with six more bounded volume steps. Recheck clearance after deformation. Horizontal rays from the hand vertices to the outer trouser surface give minimum gaps of 9.64 mm left and 5.50 mm right. This samples vertices and cannot certify every possible triangle intersection.
4. Rebuild from source. Verify each portrait PNG byte for byte against the control, compare all eight standing outlines and inspect both sides of the hands. The eight gains range from 0.039 to 0.232 percentage points. All six portraits are identical. Pooled intersection over union is 95.24% with 34,668 missing and 62,848 extra pixels. Exact subject matches fell from 1,461 to 1,448 of 1,952,659 shared pixels despite mean absolute RGB error dropping from 19.01 to 18.88. Whole-frame exact matches fell from 15,591 to 15,586 of 4,717,920. No angle reaches 99.5%.

Look for the remaining compressed fingers in the rear views, open gaps along the trouser seams, abrupt sleeve and shoulder joins, soft cloth, and differences in the height of the hands between rear and front artwork. Approval is still open.

## Rook · Ankle and boot geometry

[Rear outline](http://127.0.0.1:8960/inspect.html?mode=outline#rear-2) · [Side view](http://127.0.0.1:8960/inspect.html#body-5) · [Pin a full-length still](http://127.0.0.1:8960/#rook/body-1/sheet) · [Per-angle measurements](art-reference/hearth/rook-01/hem-fit.json)

The captured study ID is 1649a0aaa86148c0. Keep the control, the candidate and any new check views separate. Render one stationary actor through all 14 cameras. Run these commands from the repository root with Node 22 and FFmpeg.

```sh
art=docs/art-reference/hearth/rook-01
run=$(mktemp -d)
mkdir "$run/frames"
node scripts/play/hearth-neutral-study.mjs "$run/frames" "$art" --hem-fit
node scripts/play/measure-neutral.mjs "$art" "$run/frames" "$art/hand-fit.json" "$run/measured.json"
cmp "$run/measured.json" "$art/hem-fit.json"
node scripts/play/review-reference.mjs "$run/frames" "$run/review" "$art"
```

The measurement command checks the camera set, original hashes, view order, native dimensions and coverage records. It prints the silhouette percentage, change in percentage points, exact RGBA count and status for each view. A report can run successfully while every view is below target. Exact equality of the JSON files verifies reproduction of this particular fit. The review threshold still applies to each view separately.

1. Inspect one-pixel slits on the uncomposited alpha plane. Count edges used by one triangle on the underlying trouser mesh. The calf panels join correctly. The software renderer discarded visible folds using a smoothed corner normal. Render this fabric on both sides and verify the gaps in rear-2 disappear without painting over the render.
2. Fit the two folded hems to the existing ankle contours. A circular replacement widened the rear outline and was discarded. Taper the boot shaft into the cuff. Sample each eyelet and crossing on the actual instep triangles, then follow the welt and heel with separate cords. Check close-up renders from the front, side, rear oblique and opposite oblique. The boot surface and the new details share the subsequent 14 mm and 9 mm fitting fields below the knee.
3. Compare against `--hand-fit`. The large rear views gained 0.169 and 0.126 percentage points. Body-5 and body-6 lost 0.015 and 0.024. The four other standing views gained 0.007 to 0.027. The six portrait PNGs stayed identical. All eight standing views remain above the earlier `--lapel-fit` control. Sampled hand clearance is unchanged.

Pooled silhouette overlap is 95.29%. The aggregate has 34,654 missing and 61,822 extra foreground pixels. Exact native matches total 15,638 / 4,717,920 across the whole frames and 1,482 / 1,952,673 on the shared subject. Mean absolute subject RGB error fell from 18.88 to 18.62. Every individual angle remains below 99.5%. Inspect the upper arms, shoulder seams and collar next. The shading across the trouser legs and boot leather is still too soft, and the far boot remains conspicuous in profile.

## Rook · Neck, shirt and portrait registration

[Pin this study](http://127.0.0.1:8961/#rook/body-1/sheet) · [Rear outline](http://127.0.0.1:8961/inspect.html?mode=outline#rear-1) · [Front portrait](http://127.0.0.1:8961/inspect.html#face-1) · [Control](art-reference/hearth/rook-01/facing-control.json) · [Measurements](art-reference/hearth/rook-01/facing-fit.json)

The study ID is ffb4713a6244fbc2. Run in a clean folder with Node 22 and FFmpeg. Reproduce the control first. A mismatched actor invalidates a camera comparison. A mismatched camera invalidates the following shape comparison.

```sh
art=docs/art-reference/hearth/rook-01
run=$(mktemp -d)
mkdir "$run/control" "$run/frames"
node scripts/play/studio-opposites.mjs
node scripts/play/hearth-neutral-study.mjs "$run/control" "$art" --facing-control
node scripts/play/measure-neutral.mjs --register-facing "$art" "$run/control" "$art/hem-fit.json" "$run/control.json"
cmp "$run/control.json" "$art/facing-control.json"
node scripts/play/hearth-neutral-study.mjs "$run/frames" "$art" --facing-fit
node scripts/play/measure-neutral.mjs "$art" "$run/frames" "$art/facing-control.json" "$run/measured.json"
cmp "$run/measured.json" "$art/facing-fit.json"
node scripts/play/review-reference.mjs "$run/frames" "$run/review" "$art"
```

1. Compare the approved portraits to the standing sheet at the same yaw. Sweep each occupied pixel through the depth interval, projecting into the corresponding full-length view. In the profiles, the two head edges differ by roughly 16 mm in depth. The front and nape imply a smaller lateral shift. A common portrait rig translation of −5 mm lateral and +16 mm forward reduces conflicting portrait samples in the two profiles from 4,706 and 4,997 to 834 and 393. The back portrait gets slightly worse, from 647 to 682. These conflicts flag inconsistent framing. They do not give a lower bound on failed pixels.
2. Check the standing obliques separately. With the new head position, take the difference in midpoint between the outermost occupied pixels of each corresponding row. Exclude empty rows and widths below 16% of the crop. Fit a straight line against signed distance above mid-frame using ten weighted least-squares updates with weights of 1 / hypot(1, residual × 300 / image height). Freeze the rounded intercept and optical roll before the new fit. Body 2 and 6 move left 1 pixel and roll −0.2°. Rear 1 moves left 1 pixel. Rear 2 moves right 3 pixels and rolls +0.9°. The camera basis rotates before rasterization. No reference or render is resampled. All fourteen angles are fitting views. Independent generated views remain outstanding.
3. Replace the cotton insert with two closed folds. Unwrap each on the throat, then continue the weave below the portrait crop with the standing shirt. Check the transition on the full-length render. The earlier cropped fabric extended into stripes. Carry the head pivot with the skull so the irises stay centred in the eyes. Bend the upper chest into the new position and fit the adjoining garments with 14 mm and 9 mm fields. The latter takes observations only from 1,225 to 1,508 mm. Check the unposed face, fingers and floor again. Minimum horizontal hand-to-trouser clearances sampled at the hand vertices are 9.67 and 4.37 mm.

All 14 outlines beat the camera-only control. That control scored 93.36% pooled because it still has the old head placement. Against the previous published study with its own framing, pooled overlap went from 95.29% to 95.68%. All eight standing views improved, including the two profiles by 1.23 and 2.06 percentage points. Front, right-facing oblique and back portraits (face-1, face-2, face-4) lost 0.15, 0.32 and 0.38 points respectively. Subject RGB error increased from 18.62 to 18.74. The profile improvement includes changes to both posture and clothing.

**Below target in every view.** Individual outline overlap spans 94.44–96.88%. There are 56,648 extra and 31,600 missing foreground pixels. Exact RGBA agreement is 15,706 / 4,717,920, including 1,521 / 1,955,727 on the shared subject. The textured studio backgrounds account for many full-frame differences. The very low subject count is independent of the background. The back hair has vertical streaks and a blunt crown, the shirt opening still cuts sharply against the neck, and the rear jacket, pant legs and hands are too broad in places. Do not propagate to poses, other characters or production.

## Rook · Paired facial structure and the four review pins

[Front portrait](http://127.0.0.1:8962/#rook/face-1/sheet) · [Arm profile](http://127.0.0.1:8962/#rook/body-3/sheet) · [Elbow from behind](http://127.0.0.1:8962/#rook/rear-2/sheet) · [Boots](http://127.0.0.1:8962/#rook/body-1/sheet) · [Native measurements](art-reference/hearth/rook-01/balance-fit.json)

Run the previous capture sequence using `--balance-fit` for the candidate. The control file for measure-neutral.mjs is `facing-fit.json`. Compare the new report to `balance-fit.json`. The cameras and the approved artwork remain fixed. The new study ID is 28b029f14679829d. The four local pins on ffb4713a6244fbc2 were checked against the actual PNG hashes before editing. Keep the pins and judgments on their original images.

1. **Cheek, face-1** · Recover left and right pairs from the reflected positions of the undeformed donor. Treat duplicate texture seam vertices together. Find the inserted mouth vertices from their source edges. Average height and depth across pairs, centre the width about the local head axis and ease the outer cheek back by up to 3.6%. Fade away from the jaw into the throat and protect the lip seal and hair. The vertex painting and UVs stay in place. The scar still belongs to one cheek.
2. To check structure, use local coordinates in mm relative to the head pivot, adding 1,484 mm for height. Compare one positive-X member of each donor pair to the reflection of its partner. Select pairs with half-width at least 49 mm, mean depth at least 17 mm and mean height between 1,500 and 1,640 mm. In that region the prior 229 pairs averaged 4.67 mm lateral mismatch and peaked at 16.54 mm. The new lateral mismatch is zero there. Test the dot product of each old and new geometric face normal on the head triangles. None reversed. This test says nothing about symmetry of the hair, ears, lighting or painted features.
3. **Rolled sleeve, rear-2 and body-3** · The side contour of the wrist previously swung forward about 34 mm over just 30 mm of height. Rebuild each of the sixteen cross sections along a continuous axis, matching the band and the folded cuff. Restore the original welt, then orient the cuff and sleeve together. Reject fits where skin protrudes through the lining in the rear view. The hand-to-trouser sample minima are now 10.18 and 3.85 mm.
4. **Boots, body-1** · Bring the big toe side of each forefoot inward, moderate the splay and carry the attached laces and seams with it. Recheck heel and sole contact and the rear views. The front shape still needs work, particularly the toe box and the tilted appearance of the sole.
5. For the final pass, group underlying surface vertices in 5 mm cells and constrain the most exposed sample in each against the rear outlines and the open interval between trouser legs. This catches a second layer of cloth when moving the visible edge alone exposes it. Keep observations below the portrait crop and above the floor. Apply the bounded field to the whole outfit and both hands.

Pooled shape overlap is 95.74% with 55,530 extra and 31,592 missing pixels. Rear-1 and rear-2 gained 0.18 and 0.33 percentage points. Seven views gained and seven regressed, including a 0.21 point loss on body-4. Shape spans 94.62–96.86%. Exact pixels total 15,706 / 4,717,920 and 1,529 / 1,955,735 on the shared subject. Subject RGB error is 18.75. Every view remains below 99.5%. The cheek is an internal edge, so a more even face can still lose outline overlap. Ear visibility, angular hair edges, back-of-head streaks, the missing depth of the collar, cuff texture and boots all need further work.

### Neutral Rook · hair volume and grain

Study a198feb9da0ac437 uses the same cameras and the balanced cheeks. Reproduce the comparison in a new directory from the repository root.

```sh
art=docs/art-reference/hearth/rook-01
run=$(mktemp -d)
node scripts/play/hearth-neutral-study.mjs "$run/frames" "$art" --locks-fit
node scripts/play/measure-neutral.mjs "$art" "$run/frames" "$art/balance-fit.json" "$run/measured.json"
cmp "$run/measured.json" "$art/locks-fit.json"
```

Fit the independent locks with eight more steps on the 8 mm crown lattice. Restore all 52,011 underlying entries including facial skin, mouth, eyes and throat. On this head the maximum movement of a hair vertex was 4.66 mm. Verify the protected positions, normals and skin atlas independently before inspecting the renders.

For the texture, estimate the hair envelope in rest space on 72 angular bins and 80 rows at 4 mm intervals. Smooth the envelope, register the four fixed swatches against their outer edges, then wrap their grain around the crown and nape. Preserve the overhead island within 34 mm of the pole to avoid fanning the part across the crown. Direct rear projection stretched badly at the sides. Blending planar projections left vertical streaks. Additional helical curls made the temples too wide and looked braided. The cylindrical mapping still leaves sharp tips at the forehead and streaks near the ears.

All six portrait silhouettes improved, as did the mean absolute RGB error in the upper 315 rows of each portrait. Three standing views gained and five lost up to 0.044 percentage points. Overall overlap rose to 95.82% with 55,207 extra and 30,159 missing pixels. Individual views span 94.58–97.26%. Exact RGBA totals are 15,732 / 4,717,920 overall and 1,555 / 1,957,168 on shared foreground. Subject RGB error is 18.39. No view meets 99.5%. Inspect the occluded upper ears, hard line at the temples, sideburns and jacket collar next.

### Neutral Rook · ear symmetry and temple clearance

Run the hair volume sequence in a fresh directory using `--ear-fit`, with `locks-fit.json` as the control for measure-neutral.mjs. Compare the report to `ear-fit.json`. Keep the fourteen cameras, the lamps and the approved sheet crops fixed. The earlier variants remain available to reproduce the images with pins.

* Pair the unmodified donor vertices first. Use the midpoint of each reflected pair on the fitted head, before balancing, to select the same tissue on both sides. In mm, select half-width ≥82, depth −33 through 12, height 1559 through 1610. Deduplicate coincident UV seam vertices. Measure the Euclidean distance of each final point from the reflection of its mate.
* Extend the paired surface over the ear, curve the lobe and blend it into the skull. For 309 outer-ear pairs, mean and peak mismatch decreased from 3.11 and 4.02 mm to below 0.001 mm. All 229 cheek pairs retained exactly their previous positions. No triangle of the underlying facial mesh reversed. Texture, expression and lighting can all look asymmetric even with this fit.
* Lift the inner locks over the rim and sweep them behind it. Allow the outer locks to respond to all six portrait edges, including obscured hair in the 1504–1750 mm height interval. Reapply the protected face after moving the hair and after fitting the crown. Restore the direction of the temple grain from the hair above each ear. A larger replacement area washed out the side views.
* Inspect the ear itself as well as the whole outline. For the six 50 × 64 pixel windows starting at row 190, use x centres 179 and 387 in face-1, then 176, 247, 272 and 349 in face-2, 3, 5 and 6. Mean absolute RGB error in both profiles fell from 30.46 to 28.55 and 32.83 to 26.50. Error increased in the front and obliques, most visibly on face-2 (21.79 to 24.09). The earlobes remain angular from the front and individual hair tips still need attention.

Study fa17c8b8f774b234. Pooled silhouette overlap is 95.85% with 53,803 extra and 30,808 missing pixels. Ten views improved, four regressed. The largest loss was 0.12 percentage points on face-4. The front rose to 97.23%. Individual scores span 94.59–97.38%. Exact RGBA totals are 15,741 / 4,717,920 overall and 1,566 / 1,956,519 on shared foreground. Subject RGB error rose from 18.39 to 18.42. All views remain below 99.5%. Preserve this study for review and measure both quantities separately on future revisions.

### Neutral Rook · shirt, throat and jacket collar

Study 49dfafd8578b52d9 is an independent review with its own notes. Run the hair volume sequence above in a fresh directory using `--collar-fit`. Use `ear-fit.json` as the measurement control and compare the result to `collar-fit.json`. All 14 frames must use the original approved sheets, locked cameras and one complete actor.

1. **Check depth before painting.** Intersect the fitted triangles with horizontal planes across the opening. Group by skin, placket, lapel, jacket and binding. Compare depth at the same lateral distance from the head axis. At 1,375 mm above the floor the previous shirt sat at 84 mm depth close to the centre, the chest at 85 mm. A wider fabric swatch could never fix that occlusion. Also compare each profile to the reference. The first deeper shirt overshot the reference by over 20 pixels in places.
2. **Cut the cloth.** Sweep a pair of curved shirt fronts and two separate turned leaves with their own linings, returns and thickness. Sculpt the hollow of the throat below 1,478 mm. Keep the entire hair mesh and all higher head positions and normals fixed. The cotton uses the existing shirt swatch. Carry some extra texture onto the inner return to avoid drawing a single vertical stripe.
3. **Support the leather.** The prior standing collar was built from 504 small plates. Use it as a lining. Sweep one continuous leather panel over it, from one point around the nape to the other. Cut two separate islands beside the portrait swatches for the outside and the darker edges. Add a raised welt and stitching. Recess the top of each sleeve and the upper zipper teeth. Keep all of this fixed in the neutral actor's own coordinates.
4. **Check both faces of each panel.** Pair each directed edge with exactly one edge in the reverse direction. Check the signed agreement between triangle and shading normals, including the lining and cut edges. The first tip curled inside out. Adjusting the pattern eliminated the reversals. The same checks passed on the fitted pieces after the final nine shoulder corrections. They do not prove that there are no intersections between separate pieces.
5. **Measure local errors separately.** Use native pixelReport on the same area of each sheet cell and finished render. Use silhouetteReport with the matching alpha rows to restrict the comparison to shared foreground. In the six portrait crops from row 315 through row 511, foreground mean absolute RGB error went from 19.92, 25.06, 25.95, 16.37, 24.68, 28.16 to 17.39, 24.26, 24.98, 15.82, 23.53, 26.83. Within the front shirt opening (x 192, y 388, width 182, height 124), mean absolute RGB error fell from 21.12 to 14.32. In the tighter face-2 crop (161, 380, 218, 132) it rose from 26.51 to 27.15. This oblique view still shows a stretched inner edge. Keep the full-frame scores authoritative.

Pooled silhouette overlap rose from 95.85% to 95.96% with 49,689 extra pixels and 32,678 missing. Six views improved and eight regressed. The rear portrait gained 1.29 percentage points and face-3 gained 0.72. The front portrait and standing front each lost about 0.27. Overall subject RGB error fell from 18.42 to 18.18. Exact RGBA totals are 15,800 / 4,717,920 overall and 1,611 / 1,954,649 on shared foreground. No view reached 99.5%. Check front collar width, the join at the nape, the brown strip at the inner shirt edge and the loss of shoulder volume before attempting any posed study.

### Neutral Rook · shoulder seams and facial symmetry at rest

Use the same three approved reference sheets and the same 14 fixed cameras as the collar study. Run both steps on clean directories with Node 22 and ffmpeg. Only the last capture needs a review site.

```sh
art=docs/art-reference/hearth/rook-01
run=$(mktemp -d)
mkdir "$run/yoke" "$run/rest"
node scripts/play/hearth-neutral-study.mjs "$run/yoke" "$art" --yoke-fit
node scripts/play/measure-neutral.mjs "$art" "$run/yoke" "$art/collar-fit.json" "$run/yoke.json"
cmp "$run/yoke.json" "$art/yoke-fit.json"
node scripts/play/hearth-neutral-study.mjs "$run/rest" "$art" --rest-fit
node scripts/play/measure-neutral.mjs "$art" "$run/rest" "$art/yoke-fit.json" "$run/rest.json"
cmp "$run/rest.json" "$art/rest-fit.json"
node scripts/play/review-reference.mjs "$run/rest" "$run/review" "$art"
```

1. Measure the two shoulder outlines at matched heights, accounting for the different framing. Using the nominal centre plane, the standing front at 1,419 mm implies a width of about 401 mm. The front portrait at 1,420 mm implies 335 mm. These are apparent widths. They indicate competing demands on the fit. Keep both observations and avoid widening the whole upper arm.
2. Slice the fitted jacket and sleeves at 2 mm intervals and trace the outermost intersection of radial rays at each degree around the shoulder axis. Smooth the resulting envelope, turn the patterned upper layer over it, add a lining, close its edges and form two rows of stitching. Wrap the leather around the 48 samples of each sleeve ring and check that the two sides of the texture seam agree. Keep the sleeve patches inside the leather on the source sheet. A discarded trial picked up grey paper near the elbow. Fit the upper clothing together, keeping the head fixed. The final panel had no reversed triangles, open edges or nonmanifold edges.
3. After the clothing fit, match donor positions across the face. Average each pair's height and depth, preserve its width and restore the centre line. Apply the delta once to every duplicate at a texture seam and interpolate the subdivision points. Ease into the skull and neck. Keep hair, scars and other asymmetric markings. The old lip texture appeared slanted after the jaw moved. Re-sample only the mouth region of the existing skin islands in neutral coordinates. In rows 248–334 of the front portrait, mean absolute RGB error on shared subject pixels went from 14.31 to 15.15 with the geometry change alone and to 14.29 with the adjusted lip colour.
4. Use `facialResiduals` on the meshes immediately before and after `settleFace`. The output measures peak Euclidean distance in mm after reflecting points across the model's centre line. The regions are local, can overlap and use the pre-correction positions. In particular, the cheek count here uses the settled width, unlike the earlier donor selection. This measure tests symmetry only.

| Region | Pairs | Peak before (mm) | Peak after (mm) |
| --- | ---: | ---: | ---: |
| Jaw | 193 | 3.34 | <0.001 |
| Chin | 43 | 2.06 | <0.001 |
| Lips | 304 | 3.84 | <0.001 |
| Temples | 251 | 4.43 | <0.001 |
| Cheeks | 225 | 0 | 0 |

The jacket step improved 11 silhouettes and reduced pooled extra and missing pixels to 49,670 and 31,752. Pooled overlap rose from 95.96% to 96.00%. Subject RGB error increased from 18.18 to 18.33. Exact matches fell to 15,788 / 4,717,920 overall and 1,597 / 1,955,575 on shared foreground.

For study 955f6b0be37c135b, the additional face correction left pooled silhouette overlap at 96.00% to two decimal places. It reduced extra pixels by eight and missing pixels by one. Subject RGB error dropped to 18.32. Exact matches total 15,780 / 4,717,920 overall and 1,589 / 1,955,576 on shared foreground. All 14 views remain below 99.5%. The largest remaining visible problems include the broken fringe and stripes in the hair, a dark spot near the back shoulder on face-5, stretched side panels on rear-2, the angular cuff and boot profiles. Preserve the earlier four pins on their own study. Request fresh pins on the new renders before applying the approach to other residents.

### Neutral Rook · fringe, crown and temple grain

Rebuild the same approved actor in a fresh directory. Use the shoulder section's commands with `--fringe-fit`, `rest-fit.json` as the measurement control and `fringe-fit.json` as the expected output. The original study's notes stay with those renders.

1. **Isolate the material problem.** On the previous left profile, the texture crossed several curls in horizontal stripes. Points sharing an angle and height around the head sampled the same colour even on locks at different depths. First test the material alone on the frozen mesh. The early result repeated part of an ear. Trace the hair boundary around the helix and lift the sampling coordinates above it. Check the opposite profile separately. Deliberately keep the two sides of the part distinct.
2. **Check the outline at every angle.** Move only the contiguous hair run. Sweep the hanging tips back about the head axis, easing to zero across the rest of the hair. Include the standing and rear frames when solving the crown lattice. The face contributes to occlusion and retains its original positions and normals. Broad additional curls made the fringe blocky and thin strands looked like wire in profile. Both experiments were discarded. The first unattenuated field flipped two narrow triangles. Reduce displacement on the short side of the crown and check the dot product of the old and new cross products for all 235,856 hair triangles.
3. **Bake in rest space.** Use the six registered portrait swatches to colour the actual surface of each lock. Choose the swatch pair by position around the head, project into those two sources and blend over the join. Pack one triangle per texture island with the longest edge along the first axis. Keep the existing atlas intact and rescale vertical texture coordinates on the portrait, shirt and collar so they still address the old texels. A changing view never selects a new texture. This is a fitting study, with a large uncompressed atlas. Reassess memory and mobile cost separately before any live adoption.
4. **Inspect the original frames.** In portrait rows 0–211, mean absolute RGB error on shared foreground went from 22.66, 31.09, 24.99, 25.14, 26.34, 30.22 to 21.86, 28.43, 22.90, 16.69, 22.73, 27.69. Inspect both temples for hard edges, the upper left of face-2 for remaining stripes, the tips below the ear on face-5, and the back silhouette against the reference. Keep those errors on the list even where the colour score improves.

Across the complete frames eight outlines improved and six declined. The largest loss was 0.134 percentage points on face-6. Pooled overlap went from 96.0033% to 96.0016%. Extra pixels fell from 49,662 to 48,269, missing pixels rose from 31,751 to 33,122. Mean subject RGB error fell from 18.32 to 17.73. Exact RGBA agreement rose to 16,039 / 4,717,920 overall and 1,840 / 1,954,205 on shared foreground. No view reached 99.5%.

## Neutral Rook · lower face and symmetry after subdivision

Use the approved portraits, unchanged standing rig and original world lights. The previous control is the fringe study. Keep feedback attached to the study and rendered image the reviewer saw.

```sh
art=docs/art-reference/hearth/rook-01
run=$(mktemp -d)
mkdir "$run/jaw"
node scripts/play/hearth-neutral-study.mjs "$run/jaw" "$art" --jaw-fit
node scripts/play/measure-neutral.mjs "$art" "$run/jaw" "$art/fringe-fit.json" "$run/jaw.json"
cmp "$run/jaw.json" "$art/jaw-fit.json"
node --test tests/rook-{balance,portrait,jaw}.test.mjs
```

1. **Separate contour from colour.** Check the outside of the jaw in both profiles and both obliques. For debugging only, remove the exterior locks and clothing and look at the unoccluded ear, cheek and neck. Restore the entire actor for every reported comparison. A broad withdrawal of the jaw improved face-6 while nearly doubling the missing pixels in the face-2 jaw crop. Limit that change to the corners, soften the ledge under the lip, narrow the lower cheeks symmetrically and widen the neck where it meets the jaw.
2. **Check the actual refined surface.** The original donor pairs were already balanced, but subdivision bends an edge away from its midpoint. Moving that point by the mean endpoint displacement preserved an asymmetric offset. Identify the two endpoints by their original positions, reflect their coordinates, then sort each pair so winding and UV splits cannot change the match. Average height and depth, retain half the width on each side and put self-paired edges on the centre line. Carry the normal changes through the incident triangles. For study b2930f7b0a61fabd, the peak separation across 645 lip-edge pairs fell from 0.5624 mm to below 0.001 mm. Check brow, nose, jaw, chin, mouth, temples and cheeks again after sculpting. These are sampled regions. The rear of the ear and skull is outside that guarantee.
3. **Guard the fold.** Use the signed dot product of old and new triangle normals and the ratio of their areas. Discard the early chin correction that left only 22% of one triangle's area. The final 11,674 skin triangles retained orientation, with a minimum area ratio of 0.528 and minimum normal cosine of 0.725. This checks local distortion at rest. It does not verify motion or rule out distant surfaces crossing.
4. **Return the material to the skin.** In neutral millimetres, project each point into front, oblique and profile swatches, with weights based on its position around the jaw. Fade out below the scar and at the throat. Extending the blend higher doubled the scar. Keep left and right swatches independent and use the existing island gutters. The same atlas serves every camera.
5. **Compare the whole actor again.** For a local check use the 512 px portrait cells, rows 241 through 337 inclusive. In face-1, 2, 3, 5 and 6 respectively, use half-open horizontal ranges [209,357), [215,401), [250,441), [85,278), [143,321). On shared foreground the mean absolute RGB errors changed from 7.06, 13.34, 13.45, 14.73 and 14.63 to 7.35, 11.79, 11.59, 12.94 and 14.13. Profile foreground disagreements fell from 188 to 145 pixels on face-3 and from 223 to 170 on face-5. The obliques went from 146 to 179 on face-2 and from 580 to 555 on face-6. Keep both opposing views in the comparison.

Across all 14 frames, seven outlines improved, three declined and four stayed level. Pooled silhouette overlap went from 96.0016% to 96.0068%, with 48,144 extra and 33,136 missing pixels. The front and face-2 lost 0.0026 and 0.0229 percentage points. Mean subject RGB error fell from 17.73 to 17.68. Exact RGBA matches rose to 16,060 of 4,717,920, including 1,859 of 1,954,191 shared foreground pixels. No view passed 99.5%. New independent angles, visual approval and motion checks remain open.

## Neutral Rook · ear attachment, exposed rim and hair

Rebuild the preceding section with `--rim-fit` in a fresh directory, using `jaw-fit.json` as control and `rim-fit.json` for the final comparison. Run `node --test tests/rook-{balance,portrait,jaw,fringe,rim}.test.mjs`. Review study e3a0cf72e330d03b on its own. Keep the previous study and pins intact.

1. **Separate the ear from its occluders.** Compare the original and mirrored positions at the ear attachment. The preceding weighting tapered through part of the visible rim. Extend it into the scalp and keep it away from the jaw and nape. Round the lobe below the helix, with a smaller displacement at its outside edge. Widening the entire lower rim made a pointed tip. Through the complete fit, 361 original donor pairs in this region went from a peak 1.959 mm of mismatch to less than 0.001 mm. Selecting the region after the jaw pass instead gives 360 pairs because the bounds are in millimetres. All 11,674 skin triangles retained their orientation, with a minimum area ratio of 0.793 relative to the jaw fit.
2. **Follow the strand in three dimensions.** In face-5 the straight highlight above the ear came from a lock well in front of the rim. A broad upward sweep inverted a narrow triangle. Smaller, separately tapered movements lift the inner section and leave the outer curls hanging over it. Adding new strands put thin loops across the ears and outside the side silhouette. Remove those trials. Check all 235,856 existing hair triangles for reversed orientation. Test front and rear together. A wider trial improved the oblique texture but cost 0.094 percentage points on the rear portrait.
3. **Keep one atlas.** Bake the profile material into each ear, blending in its oblique and front swatches where it turns toward the cheek. Use the same calibrated projection as the jaw. Soften the bright band underneath the overlapping locks by interpolating attenuation over the original triangle islands. Do not change their coordinates. Look for the remaining thin streak above the left ear, the angular tips at the nape and clipped ends near the temple.
4. **Measure the restored actor.** For local RGB checks on shared foreground in face-1, 2, 3, 5 and 6, use half-open rows [173,261) with column ranges [140,205) and [361,426) together for face-1, then [131,212), [220,308), [218,312), [313,407). Errors changed from 35.82, 28.74, 23.42, 24.76 and 31.04 to 35.00, 26.64, 18.51, 18.83 and 29.68. These rectangles include hair and skin. Inspect the entire image as well.

Of the 14 outlines, five gained, five declined and four stayed level. Pooled overlap rose from 96.0068% to 96.0079%. Extra pixels rose to 48,318 and missing pixels fell to 32,948. Mean subject RGB error fell from 17.68 to 17.62. Exact RGBA agreement reached 16,063 of 4,717,920 pixels including 1,862 of 1,954,379 shared foreground pixels. None reached 99.5%.

**Next shape checks** · Rear-1 and rear-2 contain 32,607 of the 81,266 foreground disagreements. For each pixel, count the reference mask alone as missing and the mesh alone as extra, using the 128 coverage cutoff. In rear-1 rows [840,1080), there are 3,213 extra and nine missing pixels. Rear-2 rows [525,675) have 3,132 extra and three missing. Below row 1270 the two rear views together contribute 7,707 disagreements. Check the inner leg gap, outer sleeve and waist, then boot heel and sole shape against the front and side views as well. Rear-1 also shows long streaks across the torso and cuff. Treat those as separate texture problems. Preserve the approved references and keep the same cameras for the next revision.

## Rook 01 · neutral face symmetry

Use `--symmetry-fit` in the neutral study and compare against `rim-fit.json` with the same 14 cameras. The results are in [symmetry-fit.json](art-reference/hearth/rook-01/symmetry-fit.json). This pass changes the head alone. Keep all notes and decisions tied to the exact study and PNG hashes.

1. **Check the seams on the fitted mesh.** Earlier landmark checks sampled a single vertex at each donor position. The inner and outer lids share some of those points before fitting and separate afterwards. Group donor indices by original location, pairing a subdivided edge by its two endpoints regardless of winding. Within a group choose the nearest reflected fitted positions, with a small normal penalty. Use each index once. Reject unequal group sizes. Inspect the mapping on a new character before relying on this heuristic.
2. **Shape both sides together.** Round the corners of the jaw, recess the eye sockets, adjust the upper lids and bring both irises slightly inward. Keep the same world lamps. Pair skin positions, normals and material weights after the deformation, easing into the neck and scalp. Keep both sets of UV coordinates. Sample the same fixed portrait atlas at the fitted positions, preserving the scar on one cheek. A 5.3 mm orbital change with a broader resampling window softened the scar and worsened both profiles. Use the 4.1 mm falloff peak and protect the side swatches.
3. **Measure every occurrence.** At full weight (1490–1668 mm high and local depth at least 8 mm), the 26,656 triangle corners include repeated indices and midline points. The maximum reflected gap fell from 0.3213 mm to zero at capture precision. Peak normal mismatch fell from 18.679° to below 0.001° and peak blend weight difference from 0.3599 to zero. All 11,674 skin triangles kept orientation, minimum area ratio 0.882, minimum normal cosine 0.971. This checks rest geometry. It does not establish exact symmetry of the interpolated surface inside each triangle or of the lit image.
4. **Compare the front and both directions.** The inspector's `?mode=mirror#face-1` slider crossfades the unmodified front render into its reflection around the projected midline at eye depth, x ≈ 283.36 px. The axis is approximate away from eye depth. Use it to spot double contours. Return to split for the art comparison. Pin the original unreflected image. Keep the model frozen during independent checks.
5. **Report tradeoffs.** Mean absolute RGB error on the following full rectangles in native portrait pixels, without masking, before and after the change. Coordinates use half-open intervals.

| Face | Columns | Rows | Earlier | Revised |
|---|---|---|---:|---:|
| 1 | 196–370 | 156–313 | 9.33 | 8.04 |
| 2 | 207–374 | 155–310 | 17.65 | 17.59 |
| 3 | 277–404 | 152–305 | 14.05 | 14.15 |
| 5 | 132–237 | 151–311 | 10.70 | 11.33 |
| 6 | 165–328 | 153–310 | 18.52 | 18.44 |

The front eye crop [208,357) × [171,199) improved from 11.53 to 10.18. Review the lower cheek and jaw in both profiles, especially face-5. Across all views, six silhouettes improved, five declined and three held. Face-6 had the largest loss at 0.011 percentage points. Pooled silhouette overlap was 96.0082%, compared with 96.0079% before. Exact RGBA agreement was 16,068 of 4,717,920 pixels, including 1,867 of 1,954,350 shared foreground pixels. Shared foreground RGB error fell to 17.59. No view met the 99.5% thresholds. Visual approval is still open.

## Rook 01 · profile, visible skin and repeatable local comparisons

Use the same calibrated cameras as the symmetry study. These are fitting views. Hold additional references out until the neutral model is ready for independent review. Render to a new folder and keep each report with the measured model digest.

```sh
art=docs/art-reference/hearth/rook-01
out=$(mktemp -d)
node scripts/play/hearth-neutral-study.mjs "$out" "$art" --profile-fit
node scripts/play/measure-neutral.mjs --regions "$art/regions.json" "$art" "$out" "$art/symmetry-fit.json" "$out/profile-fit.json"
```

1. **Check opposing outlines first.** Compare the leading edge of each profile in five-row bands. Around rows 205–214 both sides need a longer bridge. Near rows 310–314 the sides ask for opposite movements, so leave chin length alone. Model changes are in millimetres in the neutral head frame, with a smooth depth field and a centrally differenced gradient for normals. Keep both sides of the nose paired. All 11,674 skin triangles retained orientation. Minimum area ratio was 0.932 and minimum normal cosine was 0.985. Rechecking the previous 26,656 corners found no measurable reflected position gap.
2. **Measure what each camera sees.** Use DeckRaster to draw the head with hair at twice native resolution in the five views that show skin. Resolve the four subpixels, subtract their mean from the corresponding art pixel and keep the inverse depth buffer. Complete every observation before modifying the material. Take these measurements only from the approved fitting set.
3. **Update one material.** Walk each skin texture island and its padding. Interpolate the surface point, normal and material weight on that triangle. Reproject the point into every observation. Discard hidden surfaces, depth discrepancies of 1.75 mm or more, grazing angles and strong color outliers. Reduce the correction near eyes, at the mouth and along boundaries. Cap each contributing channel at ±27 levels. Equal weighting dulled the front lip and nostril contours. Increase the influence of the front image towards the center of the face, leaving each side free to carry its own markings. The result uses one fixed atlas for all views. Preserve the separate eye shader, hair, alpha and mouth interior. This studio correction includes lighting from the fitting room. Recheck relighting before using it in a moving scene.
4. **Measure the same rectangles on every revision.** [regions.json](art-reference/hearth/rook-01/regions.json) specifies native [left, top, right, bottom) rectangles within individual views. Use full rows to classify foreground before clipping the runs. RGB error includes every pixel in the rectangle. Exact agreement also requires equal alpha. The regional comparisons are diagnostics only. The per-view 99.5% gates still cover the entire original image and the entire silhouette.

| View | Face RGB error | Eye RGB error | Jaw RGB error |
|---|---:|---:|---:|
| Front | 8.04 → 6.39 | 10.18 → 8.26 | 5.62 → 4.78 |
| Face 2 | 17.59 → 15.31 | 22.32 → 19.80 | 10.63 → 8.67 |
| Right profile | 14.15 → 12.46 | 17.55 → 15.41 | 8.53 → 6.69 |
| Left profile | 11.33 → 9.28 | 18.26 → 16.65 | 9.87 → 7.48 |
| Face 6 | 18.44 → 16.07 | 25.54 → 22.61 | 12.91 → 10.22 |

[Profile measurements](art-reference/hearth/rook-01/profile-fit.json) · Right and left profile contour disagreements fell from 299 to 251 and 311 to 288. Four outlines improved, ten remained unchanged. Pooled overlap reached 96.0121%. Exact RGBA rose from 16,068 to 16,553 of 4,717,920 pixels. Exact shared foreground rose from 1,867 to 2,352 of 1,954,364 shared pixels and mean subject RGB error fell from 17.59 to 17.34. Zero of fourteen views meet the target.

**Next shape work** · Inspect sharp ends and stretched texture near the temples and across the nape. Check the top of the head against all cameras before adding volume. In the top 140 rows, face-4 is missing 2,456 pixels and has 21 extra. Face-5 is missing 1,527 and has 253 extra. Face-1 already has 819 extra and 310 missing. Inspect the masks as well as the original artwork. An eight-neighbor flood fill on the original foreground runs found 124 disconnected pixels in the face-4 top band and 138 in face-5. These could be fine hair or backdrop noise. Do not grow isolated spikes to match them. Keep the original score for continuity.

### Neutral Rook · curl shape and hairline

```sh
art=docs/art-reference/hearth/rook-01
out=$(mktemp -d)
node scripts/play/hearth-neutral-study.mjs "$out" "$art" --groom-fit
node scripts/play/measure-neutral.mjs --regions "$art/regions.json" "$art" "$out" "$art/profile-fit.json" "$out/groom-fit.json"
```

1. **Separate framing from hair volume.** A rear camera height of 1.563 m versus 1.551 m at the front accounts for about 15 pixels of vertical offset. A 2 mm lift and 2.3 mm widening on both sides helped the rear at the expense of the front and profiles. A seven-step crown grid with stiffness 0.046 inverted thin triangles at 70% and full strength and did little at 40%. Discarded both trials. Keep the cameras, lighting, face and pose fixed.
2. **Work on the existing curls first.** Fit only the terminal hair run. Adjust the sides locally by about 1.1 mm, tuck the crown in by up to 1.5 mm and extend the sweep by 1.8 and 1.65 mm near standing heights 1641 and 1524 mm. Transform the normals and check orientation on all 235,856 original hair triangles. Recheck paired skin and lip positions before adding any geometry.
3. **Measure all six portraits.** Render the reshaped locks at 1024 square. Project each texture island including diagonal padding through the same depth test used for skin. Allow 3 mm for overlapping fibres and weight by direction from the skull. The first trial picked up painted ears, grey paper and orange loops at the nape. Restrict sampling to the inside of the reference hair boundaries and fade the weight from zero to full as red minus blue rises from 9 to 23. This updates 1,476,980 texels in one fixed atlas. Check separately under different lighting before using in a scene.
4. **Break up the outline.** Add five groups of five deterministic strands over the brow and temples. Each uses a Catmull–Rom curve with four subdivisions per segment and a transported triangular cross section tapering toward the ends. Use vertex pigment independent of the underlying skin. Check positive area, outward winding and unchanged original vertices. Added 3,360 triangles. Most of the body outline change came from the broader curls.

[Measurements](art-reference/hearth/rook-01/groom-fit.json) · Pooled overlap 96.0121% → 96.0171%. Five portrait outlines improved. The rear portrait declined by 0.0211 percentage points and the eight wider views lost 0.0044–0.0257 points each. Mean shared foreground RGB error fell from 17.34 to 17.03, improving in twelve views. Face 4 and rear 1 regressed. Right and left profile errors fell from 21.90 to 20.67 and 20.89 to 19.79. Eye and jaw rectangles stayed unchanged. Face 2 rectangle error rose from 15.31 to 15.35. Exact RGBA rose from 16,553 to 16,779 of 4,717,920 pixels, including 2,578 of 1,955,003 shared subject pixels. Zero of fourteen fitting views meet 99.5%. Independent angles and visual approval remain outstanding.

**Next comparison** · Look for flat angular ends at the nape, the line above the left ear, the brow tuft and smudged patches on broad locks. Inspect the fitted rings and caps generated by deckHairLock in src/landmarks.js. Try tighter tapers on individual locks before adding more volume or subdivisions. Compare each wider outline with both profile-fit and groom-fit and retain the facial symmetry checks.

### Neutral Rook · fitting individual curls across the 14 cameras

```sh
art=docs/art-reference/hearth/rook-01
out=$(mktemp -d)
node scripts/play/hearth-neutral-study.mjs "$out" "$art" --sweep-fit
node scripts/play/measure-neutral.mjs --regions "$art/regions.json" "$art" "$out" "$art/groom-fit.json" "$out/sweep-fit.json"
```

1. **Identify the visible geometry.** In a temporary depth pass, assign a different ID to each connected sweep. Read the first upper-ring vertex that returns to the starting point and check every shared edge. The fitted mesh contains 1,552 sweeps plus a continuous foundation of 88 columns and 26 rows. The small caps requested by deckHairLock did not survive the triangle area cutoff. Zero-based sweep 1522 alone covered 540 pixels in the rectangle [213,315) × [190,208) above the left ear in face-5. The long ends touching the collar come from a separate family with 22 segments.
2. **Preserve the roots.** Taper the low curls near the neck, round their last turns and lift the overlap above the left ear. Back off any bend that reverses a triangle. A stronger tuck cost 120 pixels in the right profile in a quick silhouette check. Use 43% of that strength and ease it out on the back of the head. Leave the foundation, skin, cameras, pose and lights fixed.
3. **Test changes with occlusion.** Keep a count of covering triangles at each of four subpixels in each view. Remove one lock, probe alternative smooth bends in the six axis directions and restore the best fit. Give 80% of the score to crossing half coverage and 5% to each subpixel. Penalize regressions and charge for motion. The short side of the part needs extra weight in body-6. All proposals use the same 3D mesh. The search looks above 1500 mm and omits the separate fine wisps and clothing. Score the final result with everything present.
4. **Check the final geometry and material.** After six passes there were 260 accepted bends. Including the taper, 413 distinct locks changed, with maximum vertex travel 8.414 mm. Rotate the normals with the change of tangent. Recheck all 235,856 triangles and retain every shared ring. Resample the six portraits three times on one fixed atlas, using the previous depth and hairline guards. Append the 25 fine strands only after checking facial symmetry. An earlier whole-crown deformation helped the wider views at a cost of 722 pixels on face-6 alone. Discarded it.

[Sweep measurements](art-reference/hearth/rook-01/sweep-fit.json) · All 14 silhouette overlaps increased, by 0.0083 to 0.1968 percentage points. The count of disagreeing foreground pixels fell from 81,096 to 80,043. Pooled overlap reached 96.0675%. Shared foreground RGB error fell from 17.03 to 16.91. Nine views improved. The rear portrait, both rear obliques and bodies 4 and 5 lost some colour accuracy. The ten eye and jaw crops stayed unchanged. The rear crown, angular nape, line over the left ear, stray fine highlights and stretched shoulder material still need work.

**Keep the two acceptance checks separate.** Exact RGBA rose from 16,779 to 17,367 of 4,717,920. On the shared subject it rose from 2,578 to 3,168 of 1,955,399. Across all views, 2,679,012 pixels have zero model coverage and are also outside the art foreground mask. Of these, only 14,197 are the studio paper colour (111,108,108,255) in the reference. Changes confined to the current subject cannot fix the other 2,664,815 backdrop pixels. Keep the full original comparison, report subject pixels separately, and avoid copying artwork into the rendered backdrop. No view passes 99.5%. The 14 angles were all used for fitting and remain separate from future independent checks.

**Footwear follow-up** · In the standing rig, compare masks below 104 mm with both boots visible. Include the welt, laces and stitching. A 12 mm forefoot contraction with 5 mm narrowing improved the two rear projections but reversed triangle 1095 on the negative-X boot. The first 1,092 triangles join 13 rows of 42 segments. That makes 1095 part of the sole fan. A near-affine sole with more shaping above the tread kept orientation but still lost 19 pixels at the front and two at the back in a quick trial. Neither change is in this fit. Hold the lower fan on one affine transform, constrain ankle alignment under the cuff and test the raised toe, heel and arch together. Check all eight standing views at full quality before keeping a change.

## Rook 01 · fitted boots

Render with `--boot-fit` and compare against `sweep-fit.json` with the same region file. See [boot-fit.json](art-reference/hearth/rook-01/boot-fit.json). The pins on the earlier study stay on their source PNGs. Keep the full trousers visible for acceptance.

1. **Inspect the donor first.** The generic replacement last lost accuracy across the standing views. Retain the fitted 14 rings of 42 columns and ankle attachment. Isolate the two shoes for diagnosis. Compare at four subpixel samples per pixel below the cuff across all eight standing cameras. The original isolated differences were 632, 1145, 446, 448, 436, 743, 4159 and 3327 pixels. These include some cuff occlusion and are unsuitable as final scores.
2. **Separate shoe shape from sole construction.** In a temporary coordinate search vary ten periodic stations tangentially and longitudinally at two heights. Try both shared and individual steps from 5 to 0.5 mm, penalizing abrupt, large and asymmetric changes. Adjust toe, instep, heel and bead separately. Only the fixed controls are needed for rebuilding. Ease rings 6–11 four times between their neighbours to eliminate folds. Keep the top attachment fixed. Check each side panel's two normals. The first candidate had seven opposed pairs on one foot and five on the other. The final pair has zero.
3. **Rebuild the caps and accessories.** The old toe fan flipped a triangle after shortening. Use 40 short triangles across the tread and 42 round the hidden ankle cap. Check all 1,174 shell triangles per shoe for a closed oriented surface. Refit the laces, 14 eyelets per boot, rolled tongue edges, grommets, tread, counter and stitching to the finished leather. A 1152 × 768 atlas gives the two hides independent pores and wear. Check colour in four height bands under the cuffs. The earlier projection picked up grey studio paper. The first replacement was too bright near the ankle.
4. **Return to the assembled actor.** Seven standing outlines improved. Body-6 lost 0.0086 percentage points. The six portrait PNGs are unchanged. Pooled overlap rose to 96.0850% with 79,677 outline disagreements. Mean absolute RGB error fell to 16.88. Exact RGBA fell by one pixel to 17,366 of 4,717,920, including 3,166 exact subject pixels. The tread and toe seams still warrant close inspection. The isolated diagnostic boot tops are normally hidden inside the trouser cuffs.

## Rook 01 · reflected surface and cheek structure

For a new fit, run these from the repository root with Node 22 and ffmpeg. Compare [mirror-fit.json](art-reference/hearth/rook-01/mirror-fit.json) to [boot-fit.json](art-reference/hearth/rook-01/boot-fit.json). Keep the registered cameras, lights, masks and rectangles unchanged. This is a frozen neutral study only. Rebuild the expression tracks for any topology change before considering animation.

```sh
art=docs/art-reference/hearth/rook-01
out=$(mktemp -d)
node scripts/play/hearth-neutral-study.mjs "$out" "$art" --mirror-fit
node scripts/play/measure-neutral.mjs --regions "$art/regions.json" "$art" "$out" "$art/boot-fit.json" "$out/report.json"
review="$HOME/Library/Application Support/Rook Meridian/Reviews/rook-$(node -p "require('$out/report.json').geometry.slice(0,10)")"
node scripts/play/review-reference.mjs "$out" "$review" "$art"
node scripts/play/serve-hearth-notes.mjs "$review" 8974
```

**Finding the asymmetry**

1. Align the camera on the actual head axis. Compare whole triangles in the paired region using quantized standing coordinates at 0.001 mm precision. Include triangles with all three corners at heights 1490–1668 mm and local depth at least 8 mm. The previous vertex check passed. Of 8,752 complete triangles, 832 had no reflected triangle with the same corners. These surround the lips. In 208 pairs of four-sided patches the two sides used opposite diagonals.
2. Measure distance at the closest approach of each pair of diagonals. The peak was 0.332 mm. Divide both sides at the common midpoint. Keep the original winding and interpolate UVs within each original island. Use the two interpolated normals to define the new normal at the centre. Reject exterior intersections, folds and unpaired results. The smallest cosine between a split triangle and its original normal was 0.977. All 9,584 central triangles now have reflected matches.
3. Keep the extra skin triangles before the other head geometry. Advance the fine hair boundary by the new corner count. An early trial lost the fine strand highlights in the rear image. Check the back even after a seemingly local face adjustment.
4. Verify the surface independently. Isolate the central triangle set and ask DeckRaster for depth at 1536 × 1536, centered on the model, field 233 mm. Compare each occupied sample to its reflection. Prior to the correction, 17,517 of 575,628 sample pairs differed by over 0.001 mm with a peak difference of 1.012 mm along the view ray. After fitting, all 573,618 pairs matched at depth buffer precision with zero unmatched samples. The count changes with cheek shape. This excludes hair, ears, the neck, triangles crossing the region boundary, materials and lighting. It does not measure likeness to the portrait.

**Cheek, pigment and tradeoffs**

- Ease each cheek towards the temple with the same 3.6 mm peak lateral control, tapering out before the eye and ear. Use a 0.48 mm control at the jaw hinge. Transform the normals using the deformation gradient. All 11,674 original skin triangles retained their orientation, minimum area ratio 0.930. A broader 5.1 mm control cost 0.0323 percentage points on face-2 and softened the scar.
- Paint the fixed skin atlas twice using the five depth-tested observations. Give the front observation double weight on the second pass, keeping the two sides separate. This preserves the one-sided scar. A trial with threefold weight also had the hair shading error, so its scores cannot isolate that adjustment. The front face, eye and jaw errors fell from 6.36, 8.26 and 4.78 to 5.43, 7.69 and 3.84. For the front cheek rectangles [171,187,240,247) and [326,187,395,247), RGB error fell from 17.54 to 16.27 and from 21.24 to 18.54. The cheek colour and hairline still have visible discontinuities.
- Whole-portrait shared RGB error fell on all six views. Some smaller regions lost accuracy, especially the face-5 jaw (7.48 to 8.29) and the face-2 eyes (19.80 to 19.99). Three outlines improved, five held, six declined. Across all 14, two additional outline disagreements relative to the boots alone gave 79,679 differences, 96.0849% overlap. There were 18,461 exact RGBA pixels of 4,717,920, with 4,261 exact on 1,955,493 shared subject pixels. Shared mean absolute RGB error was 16.82. No view passed both 99.5% tests.
- Use the inspector mirror mode to check the rendered appearance and split mode to check the artwork. The portrait camera is off-centre relative to the head. Perspective, asymmetric lamps, hair and the scar can produce differences when flipping the image. Keep pins with the original render and obtain a visual verdict on neutral Rook before posing or transferring this work to other actors.

**Next measurements** · Rear views still have 32,249 of the 79,679 silhouette differences. Read `compareSet` foreground spans at native resolution, reference then render. At rear-1 row 845 the reference has a gap at [272,290) while the legs are joined in the render. At row 940 the reference gap is [252,299), compared with [260,297). Inspect the inside leg seam before narrowing the whole thigh. At rear-2 row 530 the right edge is at x=450 instead of 429. At row 620 the left and right edges are 90 and 425 compared with 100 and 411. Check both outer sleeves against the side and front views with the wrist and elbow joints fixed. Keep texture stretching at the cuff and across the back separate from the silhouette work. The two rear views below row 1270 still account for 7,394 differences.

## Rook 01 · garment sections

Run the preceding capture commands with `--drape-fit`, a fresh output folder and `mirror-fit.json` as the control. The measurements are in [drape-fit.json](art-reference/hearth/rook-01/drape-fit.json). The controls and solver use standing millimetres. Keep the same cameras for the whole process.

1. **Trace both sides of the fabric.** Extract horizontal reference runs with `referenceViews` on all eight standing cameras. Track the outside hull as well as the largest gap between trouser legs. Project the assembled actor, including the hands and the overlapping cuff. Record which triangle edges give the left and right ends of each occupied run. Distinguish the two legs even where one blocks the other. Look at both rear views and the opposing front angle before touching a joint.
2. **Use a shared cut for attached parts.** Fit radial offsets at 12 stations per circumference and 23 levels for each sleeve and leg. Each station starts at the limb's outside and angles towards the front. The sections follow the bent arm and the offset ankle. Use periodic quadratic B-splines across the wrap, clamped along the limb. Ease the pull to zero near the centre of the end caps, the rise, ankle, wrist and yoke. Use the same field for cloth, piping, turned cuff and fasteners. Leave the skin, hands, boots, shoulder joint, head and cameras alone.
3. **Solve, then test individual changes.** The offline fitting experiment used iteratively reweighted least squares against horizontal edge offsets, with penalties for large offsets and sharp changes between adjacent stations. A coarse eight-station trial pinched a triangle near the knee and moved some skin below the turned cuff. Exclude the exposed arm. Smooth the two critical knee sections and recheck each triangle. Refine the controls with 4, 3, 2, 1 and 0.5 mm trials against four coverage samples per pixel. Penalize losses on individual cameras. The first full trial still lost 0.0137 percentage points on body-6. Increase the weight of that angle and remeasure with DeckRaster. The reusable result is the fixed table in `rook-drape-controls.mjs`. No solver, masks or fitted clothing are added to gameplay.
4. **Guard the assembly.** Test all five pieces together before applying. Across 85,299 triangles, the minimum cosine to the preceding face normal was 0.780 and the smallest area ratio was 0.612. The maximum displacement was 12.89 mm or less. Horizontal rays from hand vertices to the trousers gave minimum left and right clearances of 9.93 and 3.40 mm. This samples a neutral pose only. It cannot certify free motion or absence of all triangle intersections.
5. **Check the actual captures.** All eight standing silhouettes improved, with six unchanged portrait PNGs. Pooled overlap rose from 96.0849% to 96.2407%. Outline differences fell by 3,291 to 76,388. Shared mean absolute RGB error rose slightly from 16.823 to 16.824. Exact agreement reached 18,510 of 4,717,920 RGBA pixels and 4,269 of 1,955,574 shared subject pixels. No view reached both targets.

**Remaining fit issues** · Rear-1 rows [840,1080) now have 2,492 extra and 21 missing pixels, down from 3,213 extra and nine missing. The gap at row 845 is still closed. At row 940 it spans [258,298) against [252,299). Forcing a wider opening by compressing the upper thighs degraded other views. Rear-2 rows [525,675) have 2,940 extra and nine missing, previously 3,132 extra and three missing. The rolled cuff still reaches x=446 instead of 429 at row 530. Inspect the height and construction of the turned edge and how it sits over the skin. Avoid altering wrist angles to hide a cut or material problem.

## Rook 01 · trouser canvas

Reproduce with `--canvas-fit`, [drape-fit.json](art-reference/hearth/rook-01/drape-fit.json) and the unchanged regions file. See [canvas-fit.json](art-reference/hearth/rook-01/canvas-fit.json). The pose, vertices and cameras remain fixed. The actor digest includes the material and texture coordinates.

1. **Check for stretching.** Examine the leg perpendicular to the front grain direction. The old small swatch smeared into broad horizontal streaks on both rear angles. Fit each triangle using the longest edge and the third point's true perpendicular distance. Use the existing jacket island packer at 1.55 texels/mm, including a margin for interpolation. The atlas is 4096 × 2215 and generated in the studio only.
2. **Separate cloth detail from large folds.** Sample spatial noise at the assembled 3D point. Use fine yarn and diagonal twill, dye variation at two scales, light wear at the outer leg, a turned hem, pocket stitching, and softer folds under the seat and behind each knee. Keep pattern coordinates continuous across triangles. The first pass recovered grain but obscured the pockets. A stronger repeating crease made visible bands near the ankles. Reduce its amplitude and use the fitted cloth observations for larger variations.
3. **Use the original fitting set only.** Render depth for the uniform, trousers, hands and shoes from the eight registered body and rear views. For each swatch position reverse the optical roll and project the standing point. Reject a view if another surface is closer, the depth mismatch reaches 3.5 mm or a bilinear neighbour is outside the colour range. This colour filter reduces leakage from skin and paper but cannot label every material. Weight by resolution and depth confidence. Combine into a single atlas before photographing the actor. Keep the reference cameras separate from any new validation angles.
4. **Compare fixed geometry.** All 14 coverage arrays were identical to the drape fit. Shared RGB error fell in all eight standing views. The greatest improvement was 1.57 channel levels on rear-2. Pooled error fell from 16.824 to 16.181. There are 19,021 exact RGBA matches of 4,717,920 including 4,780 exact foreground matches of 1,955,574 shared pixels. The six portraits are byte-identical to the reflected surface study. Pooled silhouette overlap is 96.2407%. None of the 14 cameras passes both 99.5% tests.

**Review next** · Compare the rear pockets with the artwork. Their upper edges and depth remain weak. The jacket back, long sleeve, turned cuff and exposed arm still show severe stretching. Inspect their remaining surface coordinates and the colour field separately, especially when looking across the grain. Fit geometric seams and folds before attempting to shade their depth. Maintain the existing distinction between sleeve, lining, wristband and skin. Do not propagate this study to other characters before visual approval.

## Rook 01 · turned sleeve, wrist and back leather

[Pin a rear view](http://127.0.0.1:8976/#rook/rear-1/sheet) · [Opposite angle](http://127.0.0.1:8976/inspect.html#rear-2) · [Arm profile](http://127.0.0.1:8976/inspect.html#body-3) · [Results](art-reference/hearth/rook-01/turn-fit.json)

Use the commands in “reflected surface and cheek structure” with `--turn-fit`, `canvas-fit.json` in place of `boot-fit.json`, and a free review port. The previous study on 8975 and all its pins are independent. Never copy a pin to a different study. This is a neutral study only.

**Fitting procedure**

1. Recover the standing mesh after the canvas pass. Use the unchanged eight registered body and rear cameras, including their optical roll. Inspect the silhouettes of the upper sleeve, folded lining and skin individually. The lower edge in rear-2 projected far below the illustrated turn. Lifting the whole cuff pulled the opposite contour in the wrong direction.
2. Turn the back edge up by as much as 35 mm and the front by 14 mm. Shorten the bottom of the jacket sleeve inside it. Extend the skin into the fold, preserving the hand and wrist. Translate the slanted skin cap as one piece. Moving its vertices independently compressed six triangles.
3. Fit the contour as a function of height and angle. The 16 rows of 12 controls in rook-turnup.mjs use the periodic quadratic basis from rook-drape.mjs. Project the triangle edges at half-pixel row intervals, compare the extreme intersections with the target outlines, and linearize each lateral error using the projected edge slope. Penalize changes between adjacent controls, including the wrap. Compare solutions with different relative weights for the rear and opposing three-quarter angles. Check candidates by rasterizing both dimensions at twice resolution and thresholding at half coverage. Keep the arm section smooth at the cap. Evaluate the final candidate with DeckRaster.
4. Check the physical joins. Across 20,949 sleeve, roll and wrist triangles the minimum area ratio was 0.649 and the minimum normal cosine 0.826. A separate diagnostic cast 128 horizontal rays per height from (221, y, −31) mm for y = 1035 through 1155 every 5 mm. At all 3,200 samples a surface covered the joint and skin never exceeded the outermost cuff radius where the cuff was present. This sampling cannot certify every angle or animated pose.
5. Separate the paper, crimp and printing from the mapped wrist at vertex 6,126. Moving the rear quadrant outward at most 5.5 mm eliminated 140 piercing triangle pairs between band and skin. The fitting now checks both edge directions each run. Coplanar contact is excluded. The wrist and hand anchors remain fixed.
6. Bake a single fixed atlas for lining, welt, thread, arm, long sleeve and jacket back. Use the finished mesh for grain scale. The old back mapping reversed across the shoulder blade and stretched a narrow strip across the armhole. Sample the two leather swatches by arc length around the torso. Carry the cut up under the yoke. Inspect both rear angles for abrupt grain changes. No image or material is switched by viewing angle.

**Comparison with canvas-fit** · Six standing silhouettes improved, with both profiles and all portrait outlines unchanged. Outline disagreements fell from 76,388 to 75,988, for pooled overlap of 96.2600%. Shared subject RGB error fell from 16.181 to 16.057. Body-4 and body-6 and the jacket edges in face-3 through face-5 lost some colour accuracy. Only those three portrait crops changed and all differences were confined to the bottom 26 rows. Exact RGBA agreement fell from 19,021 to 18,961 of 4,717,920, including 4,717 exact shared foreground pixels. Zero of 14 views meet both 99.5% requirements.

**Unfinished** · In rear-2 at x in [332,530), rows [525,675) have 1,381 extra pixels, down from 1,764. At row 530 the exclusive right edge moved from 446 to 439 against a target of 429. Rows [435,525) deteriorated from 647 to 827 disagreements. At row 490 the edge is 453 against 440. Inspect the upper ridge together with body-2 before narrowing it. The long sleeve has a sharp material boundary at the elbow. The upper sleeves, back strap hardware, compressed wrist shading, hand shape and flat fingers still need work. Preserve the face geometry. Check new reference angles independently before accepting any fit.

## Rook 01 · derive the form from the reference sheets

[Construction viewer 04](http://127.0.0.1:8981/) · [Study 03](http://127.0.0.1:8980/) · [Study 02](http://127.0.0.1:8979/) · [Study 01](http://127.0.0.1:8978/) · [Source measurements](art-reference/hearth/rook-01/construction.json)

Rook's detailed actor is close enough that new construction experiments need a separate comparison. Keep the neutral pose. The workbook builds a new set of surfaces from the art without reading any of the actor's geometry. Its two OBJ files are construction guides, with open ends, overlap at joints and no rig. Neither replaces the detailed actor.

```sh
art=docs/art-reference/hearth/rook-01
review="$HOME/Library/Application Support/Rook Meridian/Reviews/rook-construction-04"
# Generate once into a new directory. Use a new suffix for revised measurements.
node scripts/play/review-tailor.mjs "$art" "$review"
python3 -m http.server 8981 --bind 127.0.0.1 --directory "$review"
```

1. Record the design revision and verify the three sheet hashes. Work in pixel coordinates relative to each crop. Use the calibrated camera for each cell, including optical roll. The 1,827 mm field fixes a working scale. The pictures alone cannot establish absolute height.
2. Mark the same feature in at least two distinct directions. Use the pupil, tip of a tooth on the zipper, centre of a stud or another repeatable point. Avoid a changing silhouette extremum for a point landmark. Triangulate by least squares and project back onto every marked view. In the viewer select a landmark to isolate its gold observation and cyan cross. For Rook the pupil spacing is about 67 mm and the zipper endpoints about 278 mm apart. Use the largest error button to jump to the worst observation for each mark. The RMS and maximum include check views. The Used column counts only the cameras that contributed to the solve.
3. Trace each garment or exposed part separately. A piece records name, material family, assumed radial inset in mm and a list of sections. A section contains row, front start and exclusive end, then profile start and exclusive end. A lone row uses the whole contour. Other endpoints within two pixels of an exterior edge snap to it. Negative entries explicitly encode estimated positive coordinates for hidden edges. The right profile supplies most depths. For legs and boots, use the additional observations described in Construction 03 below. The left sleeve, cuff and hand use the opposite profile. These sheets have matched framing, so each pair samples the same row. Register different framings before reusing this step.
4. Solve width and depth together, accounting for perspective. Use the resulting 146 sections across 19 pieces to build rings and interpolate between them. The seven inset volumes estimate the body under the clothes. The inset is a design assumption. Check the sleeves, palms, armpits and pelvis from inside the clothes before using this as an anatomical model. Add exposed-body and seam guides when available.
5. Apply gravity with damped distance constraints across, down and diagonally through the cloth and between alternate rows. Hold the upper row and side rails. Keep the surface outside the local inset. Fit 48 hair guides from the crown, constrain the first two points and relax the ends around a head estimate. This gives a resting approximation. It does not model layered garment contact, individual fibres or moving joints.
6. Compare **Measured** with **Fitted**. Fit one bounded 24 mm displacement lattice for five passes to 12 outlines. Move internal volumes and guides with the same field. Fade the displacement out across the front of the face so the direct profile constraints keep their symmetry. Apply the lower-body and upper-body refinements below. The reference section rings and triangulated marks remain fixed for comparison. The score is the intersection over union of complete outer silhouettes at the reference camera, even when a layer is hidden. It says nothing about interior detail or texture.
7. Report regressions and keep check angles separate. From the second construction onward the solver uses neither face-6 nor rear-2 to triangulate or fit. Both remain available to measure error. These angles share calibration and design with the other images. New artwork from independent angles remains necessary.

### Construction 02 · facial profile and jacket attachments

- Recheck native pixels before moving geometry. The lip centre sits below the central dip of the upper lip. The underside of the chin is a soft boundary and can be confused with the jaw at oblique angles. Measure each stud at the centre of the bright rim. Omit the left stud from body-2 because its centre is hidden. Right stud RMS fell from 8.72 to 0.84 px, chin from 7.67 to 2.24 and lips from 11.48 to 5.97. The omitted face-6 angle still misses the lip by 12.5 px. Do not use the error to reposition that observation.
- Record the two separate profile depths for 188 rows. Anchor height to the nearby pupil, correct for perspective and combine both profiles along a common axis. The brow, nose, lips and chin widths in the front portrait control how far the centre depth extends sideways. Only widths and surface depth are measured. The curvature between them and the shape of the eye sockets are approximations. The nose, pupil, lip and chin points now lie within 3 mm of the surface in front projection. This checks consistency with input constraints. It does not establish anatomical accuracy.
- Trace pocket edges and fold lines in the front view. Set the pocket positions from the triangulated studs, share their estimated depth adjustment across the jacket, and sample each attachment vertex against the supporting cloth and hem. Tape and teeth follow the triangulated zipper endpoints. Stud relief, pocket thickness and the taper of the flaps are estimated. Test the resulting geometry in a depth buffer. A stripe disappearing at the hem exposed a real cloth intersection after correcting the tape's inward normals.
- Use **Mesh** to inspect the rings, or turn it off to judge depth shading. Download the measured and fitted OBJ files independently. Use the detailed Rook review for texture and likeness. This study has approximate hands, a simplified collar, no detailed eyes or ears and only a hair envelope with guides.

| View | Construction 01 fitted | Construction 02 measured | Construction 02 fitted |
| --- | ---: | ---: | ---: |
| Front standing | 97.34% | 97.52% | 97.37% |
| Right profile portrait | 94.24% | 95.11% | 96.07% |
| Left profile portrait | 93.65% | 94.59% | 95.54% |
| Check portrait face-6 | 91.91% | 90.40% | 91.86% |
| Check standing rear-2 | 86.98% | 84.81% | 87.01% |

Values are silhouette intersection over union. Construction 02 improves 13 of its 14 measured views after fitting. The front standing view loses 0.14 percentage points. Relative to the previous fitted study the check portrait is slightly worse. Inspect the rear shoulder, sleeve and lower stance before transferring any correction to the detailed actor.

### Construction 03 · separate the overlapping legs and boots

[Right boot](http://127.0.0.1:8980/?piece=Right+boot&view=rear-1) · [Opposite boot](http://127.0.0.1:8980/?piece=Left+boot&view=rear-2) · [Calf profile](http://127.0.0.1:8980/?piece=Right+leg&view=body-3)

1. For each leg, fit centre X and Z, lateral and depth radii, and shear. Measure the projected tangents at their own image rows. A split silhouette can constrain the inner and outer edge. When the two legs overlap, ignore the hidden edge. In direct profile allow the nearer leg to reach the outer edge and constrain the far one only if it protrudes. Keep high confidence in the visible front width and limit the influence of large residuals. The observations array stores the final matched edges. This is a six-iteration estimate with a prior on the initial sections.
2. Identify the toe span from the front and heel span from behind. Trace the ankle, instep, toe box, welt and outsole from the near profile in twelve sections per boot. Solve the depth and perspective scale together. The four estimates of floor level span 0.96 mm. Use their median as the contact plane. This revises the estimated crown-to-sole distance from 1,758 to 1,743 mm because the old sole used the projected row of the near toe at the depth of the whole boot centre. The toe centre is approximately 27 mm outboard of the right heel and 19 mm outboard of the left heel.
3. Reserve 3 mm of the 12 mm assumed clearance for leather covering the leg. Use the local sheared leg shape where the shaft passes under the cuff. Check shaft vertices and triangle centres above the hem against the settled cloth from four directions before and after fitting. This is a sampling check and doesn't prove continuous collision clearance. The boot shape is still a construction surface and lacks the individual lace, stitch and tread geometry.
4. After the shared 24 mm fit, refine the lower body with a 14 mm lattice for five passes. Use only standing views, below 655 mm, with stronger front constraints. A reflected copy of each training oblique contributes at reduced weight to approximate the bilateral cut of the trousers. These copies are a symmetry assumption and do not count as new photographs. Keep the actual rear-2 pixels outside both solves. Protect vertical position at the sole.
5. Click **Close-up** to centre both canvases on the same measured region at the same scale. The score remains a whole-image overlap at the selected reference angle, regardless of zoom and orbit. Boot rows refer to the near profile. Show that camera for the marked intervals.

| Standing view | Construction 02 fitted | Construction 03 fitted |
| --- | ---: | ---: |
| Front | 97.37% | 97.36% |
| Right oblique | 96.64% | 96.85% |
| Right profile | 96.22% | 96.95% |
| Back | 96.44% | 96.81% |
| Left profile | 94.94% | 96.17% |
| Left oblique | 95.69% | 95.60% |
| Rear-1 | 91.55% | 93.33% |
| Rear-2 check | 87.01% | 88.62% |

The two small standing regressions are the front and left oblique. Rear-2 remains the weakest angle. These scores measure silhouettes of the construction study only. Check the hand, cuff and sleeve there before using measurements to update the detailed actor.

The reusable parts are the camera, landmark, contour, relaxation and export code. The profile choices, names, radial insets and measured spans are Rook-specific. For a different subject first author new landmarks and section definitions, adapt its calibration and preserve independent views. Require human review before reusing a neutral fit for poses.

### Construction 04 · derive the hands and sleeves from the sheets

[Right index finger](http://127.0.0.1:8981/?piece=Right+palm&view=body-2&digit=Index) · [Left little finger](http://127.0.0.1:8981/?piece=Left+palm&view=body-5&digit=Little) · [Rolled sleeve](http://127.0.0.1:8981/?piece=Turned+cuff&view=rear-1) · [Hidden thumb example](http://127.0.0.1:8981/?piece=Right+palm&view=body-3&digit=Thumb)

1. Mark the visible **inside** sleeve seam in each oblique crop where it can be distinguished from the jacket. Trace the outside against the mask. Fit centre, radii and shear to the arm sections, skipping hidden edges. Record the tilt of the cuff edges as rise per unit of X and Z. Ease the sleeve hem up inside that plane and compress the underlying layers smoothly around the wrist.
2. Use four palm sections per side. Pick the centre of the base, bend and pad of each digit in front, near profile and near oblique. Measure diameter in the profile. The thumb is behind the hand in profile. Give its estimated X coordinates negative signs to exclude them from triangulation. This leaves 84 observations for 30 points. Interpolate between them, infer the pad radii and knuckle transitions, and extract one connected surface per hand on a 2 mm grid. The nail edges, creases and webbing are approximate. These marks estimate the visible form, not the joint centres of a rig.
3. Refine the upper silhouette separately from the legs. The shoulder panels use a weak reflected constraint above the elbows. Blend into a direct fit through the upper sleeve. Keep the different cuffs and fingers asymmetric. Fitting every fingertip freely distorted the index finger. Instead estimate a single rigid placement per hand from the displacement field, weighting the original shape by the mean number of visible observations per digit point. Fade the adjustment into the wrist.
4. Select a finger and toggle **Measured** and **Fitted**. Gold dots are the observations, pink dots are omitted estimates, and the cyan crosses follow the selected stage in both panes. The readout uses visible marks only. Pooled RMS was 2.137 px measured and 2.270 px fitted, down from 3.170 px for the rigid placement without the observation weight. The largest fitted miss is 5.32 px. These are errors against the input marks, not a whole-image match. The left little finger has the highest fitted RMS at 3.48 px.
5. Run `node --test tests/reference-tailor.test.mjs`. Each hand must have one connected surface, paired edges with opposite winding, Euler characteristic two, nonzero triangle areas and unchanged distal edge lengths. Check the nested layers against the tilted openings from four sides. The sampled fitted wristband clearance was at least 3.83 mm. This only tests the interior span of the overlap at rest.

| Silhouette | 03 fitted | 04 fitted |
| --- | ---: | ---: |
| Front | 97.360% | 97.438% |
| Right oblique | 96.845% | 96.893% |
| Right profile | 96.946% | 96.609% |
| Back | 96.811% | 96.875% |
| Left profile | 96.167% | 96.115% |
| Left oblique | 95.599% | 95.171% |
| Rear-1 | 93.328% | 93.943% |
| Rear-2 check | 88.623% | 88.685% |
| Face-6 check | 91.854% | 91.902% |

Check the right profile with clothes visible. The far hand peeks out beyond the leg. The two measured index bases differ by about 38 mm in depth, and the independent profile paintings disagree about the pose. Both profiles and the left oblique regressed. Face-1 and face-2 slipped by 0.001 and 0.066 percentage points. The two check angles are withheld from the solve, but have been viewed during development. Reserve fresh angles for independent evaluation. Keep the detailed actor separate until the measurements can be transferred and compared without changing its topology or losing UV detail.

### Construction 05 · continuous body and separate garments

[Body and joints](http://127.0.0.1:8982/?view=body-1&marks) · [Right hand](http://127.0.0.1:8982/?view=body-2&focus=right&marks) · [Face check](http://127.0.0.1:8982/?view=face-6&marks) · [Dressed rear check](http://127.0.0.1:8982/?view=rear-2&outfit=all&trace&edge)

**Review the blue mannequin first.** An exposed forearm continues up through the sleeve to the shoulder. A cuff belongs to the jacket. Neither its outline nor the negative space inside it is a measurement of the wrist. A skin island visible between pieces of fabric is evidence about the same underlying body. It does not become a patch stitched to the garment. Keep this rule for collars, belts, footwear, hair and every future character. The painting only constrains what is visible. Anatomy under clothing remains an estimate.

1. Record the original sheets, crops, optical calibration and hand search rectangles. Run the detector once per cell, never over the contact sheet as a whole. [SlimSAM](https://huggingface.co/Xenova/slimsam-77-uniform) takes foreground seeds from [MediaPipe segmentation](https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter). Finish the edges with GrabCut at native resolution. The portrait rescue step uses the neutral grey studio background, so recheck that prior for new sheets. It recovered the shoulders when SAM selected just the face. Gold traces this estimated silhouette, including clothing. It cannot identify the anatomy inside.
2. Estimate [body](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker), [hand](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) and [face](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) independently. Keep coordinates relative to the original crop. Reject low-visibility joints and the far side in profile. Compare two rotations of each hand crop and suppress unreliable digits. The two rear angles returned only one reliable hand each. No facial points are supplied on the back of the head. The review draws only a subset of points to avoid obscuring the art. Inspect the hand frames for digit tracks.
3. Triangulate shoulders to ankles and both sets of 21 hand points from six standing views. Exclude both rear views. Retain the reprojection residuals in joints.json, including observations that disagree. Hip errors reach 11.73 source pixels. Fit the single CC0 MakeHuman Community hm08 surface with paired joint priors, game rig weights, independent forearm angles and donor finger lengths. The resulting body has 13,380 vertices and 26,756 triangles. Skin, hands, fingers, head and feet share one connected topology. The ocular inserts are separate.
4. Use the visible central features, mouth corners and pupil centres to register the face. Preserve the midline across paired features. Interpolate regularized offsets through the actual mesh and keep the lids and ocular inserts together. Withhold face-6 from the calculation. On 12 midline correspondences, RMS in source pixels before and after fitting was 5.918 → 5.693 front, 4.994 → 3.626 oblique, 10.254 → 7.135 and 6.582 → 4.416 in profile, 12.225 → 10.487 on face-6. These compare the fitted donor against automatic detections. The held-out view has now been inspected during development. Generate a fresh test angle before acceptance. The chin still misses by up to about 17 pixels there.
5. Only after the body is frozen, cut and settle separate jacket, trousers, boots and accessories around it. Resolve contacts against triangle sections in the garment plane. Merge the seat and legs in a smooth distance field within the trousers. The jacket and sleeve are still separate panels. Inspect the collar, shoulder transitions, cuffs and rear hem in oblique views. The hair is a rough volume. This is a neutral technical study with flat materials. It does not replace the detailed textured actor. Full collision safety, posing and the 99.5% target remain open.
6. Switch between **Body only** and **Dress all**, or use individual toggles. The cyan projected outline comes from the visible mesh depth buffer, including any enabled garments. Compare to gold only when viewing equivalent layers. **Match camera** restores registration. Choose **Place pin**, click either panel and **Save note**. Select the saved note to restore that view. The local server keeps an append-only file beside the review folder, keyed to the exported files. Never transfer a pin to a different render. Do not put notes in Git.

An earlier direct transfer of the digit measurements to the detailed actor was rejected. Front overlap increased 0.0854 percentage points but rear-2 dropped 0.1169 points, mismatched hand pixels rose from 5,244 to 5,281 and regional RGB error increased from 11.820 to 12.368. The older pinned detailed actor remains unchanged. Preserve the same comparison when transferring the approved anatomy.

#### Rebuild the offline review

Use Node 22 and Python 3.12 with NumPy 2.5.5. The three MakeHuman Community source files are [base.obj](https://raw.githubusercontent.com/makehumancommunity/mpfb2/3dd4b202ab5c2f1ac47e391d89302e0258ca3803/src/mpfb/data/3dobjs/base.obj), [adult male target](https://raw.githubusercontent.com/makehumancommunity/mpfb2/3dd4b202ab5c2f1ac47e391d89302e0258ca3803/src/mpfb/data/targets/macrodetails/caucasian-male-young.target.gz) and [weights.game_engine.json](https://raw.githubusercontent.com/makehumancommunity/mpfb2/3dd4b202ab5c2f1ac47e391d89302e0258ca3803/src/mpfb/data/rigs/standard/weights.game_engine.json). Keep the original filenames in one donor folder. The Python fitter verifies their hashes. The checked-in detections suffice for the build. No model weights or Python dependencies ship to players.

```sh
art=docs/art-reference/hearth/rook-01
export ROOK_DONOR=/path/to/donor ROOK_PYTHON=/path/to/env/bin/python
study="$HOME/Library/Application Support/Rook Meridian/Reviews/rook-layers-01"
node scripts/play/review-layers.mjs "$art" "$ROOK_DONOR" "$study"
node --test tests/rook-layers*.test.mjs
node scripts/play/serve-layers.mjs "$study" 8982
```

The exporter requires a **new** directory. To reopen an existing study run only the server line after setting study. The static file works without pin storage. Use the loopback server for notes.

#### Regenerate the observations

Use the same environment with mediapipe 1.3.0, opencv-contrib-python 5.1.0.95 and onnxruntime 1.32.0. For a new character define new hand regions and calibration first. Keep weights outside the repository. The script verifies all six hashes and all source sheets before using their pixels.

```sh
models=/path/to/model-cache
mkdir -p "$models"
mp=https://storage.googleapis.com/mediapipe-models
sam=https://huggingface.co/Xenova/slimsam-77-uniform/resolve/5850ab45f587c112167512ffef949107115e26a0/onnx
for name in vision_encoder prompt_encoder_mask_decoder; do
  curl -fL "$sam/$name.onnx" -o "$models/$name.onnx"
done
for name in face_landmarker hand_landmarker pose_landmarker_full; do
  curl -fL "$mp/${name%_full}/$name/float16/1/$name.task" -o "$models/$name.task"
done
curl -fL "$mp/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite" -o "$models/selfie.tflite"
"$ROOK_PYTHON" scripts/segment-rook.py "$art" "$models" "$models/check.json"
cmp "$art/detections.json" "$models/check.json"
```

Inspect a changed result manually before adopting it. Detection stability on the same machine is a reproducibility check. It says nothing about anatomical accuracy.

### Construction 06 · jaw support, shirt and outerwear

[Front](http://127.0.0.1:8983/?view=face-1&marks) · [Profile](http://127.0.0.1:8983/?view=face-3&edge&trace) · [Oblique](http://127.0.0.1:8983/?view=face-6&edge) · [Torso](http://127.0.0.1:8983/?view=body-1&focus=torso&outfit=all) · [Rear](http://127.0.0.1:8983/?view=body-4&focus=torso&outfit=all)

Rebuild using the Construction 05 commands with a fresh destination, for example `rook-layers-02`, and serve on 8983. The local server accepts the original nine switches on archived pages and ten on the new page. The new Shirt toggle is independent of Jacket. The newer file has its own notes. The actor with detailed textures and earlier pins stays at 8977. This step affects the neutral review only.

**Which observations to trust.** Both profile outlines turn back towards the throat below row 336. The trained detector put chin point 152 near rows 319 and 325. A facial landmark can denote a feature inside the visible silhouette or an estimate behind it. Dragging the mesh edge onto that point shortens the lower face. Preserve the point set for comparison. Fit the exposed surface against visible edges. Measure a folded edge, a material transition and an outer contour separately.

In the front portrait, the outer person mask includes hair. Measure the inward transition to skin on 16 rows near each jaw edge using the red-green channel of the Lab image. Use the paired width to preserve symmetry. The two profiles supply depth and the underside of the chin from segmented contours. Cross projected triangle edges at each sample and share a continuous displacement field between both sides. Fade the width adjustment before the mouth. An earlier version improved the profiles but worsened face-6 to 5.46 px. Keep the pupil, limbus and iris on the ocular surfaces. Keep the camera calibration fixed.

| Portrait | Visible edge RMS before → after (px) | 12 detected midline points RMS before → after (px) |
| --- | ---: | ---: |
| face-1 | Hair overlaps the outer face | 5.693 → 4.238 |
| face-2 | 6.552 → 4.074 | 3.626 → 3.418 |
| face-3 | 8.591 → 2.754 | 7.135 → 8.465 |
| face-5 | 6.265 → 1.342 | 4.416 → 6.995 |
| face-6 | 3.150 → 2.161 | 10.487 → 10.602 |

For each edge score, compare the outermost rendered body pixel with a separate native studio-background classification on rows 244–334, on the visible facial side. The point score uses the same 12 pinned hm08 vertices as Construction 05. Both measurements have limitations. Automatic point disagreement increased on three views even though the visible edge improved on all four measurable views. Both obliques stayed outside the new jaw solve. The earlier landmark fit used face-2. Both have been inspected during development, so obtain new independent checks. The fitted mesh retained its connectivity with no triangle flips compared with Construction 05. These regional checks do not establish the 99.5% target.

**Construction order for each character**

1. Start with the approved views and a new character folder. Record camera convention, landmarks, sheet hashes, body prior and independent validation angles. Calibrate the hand crops and transition windows on the new subject. The crop numbers in segment-rook.py and jaw sampling limits in rook-jaw-fit.mjs are specific to Rook. Keep the detector models and coordinate conventions reusable.
2. Freeze the connected neutral body. Compare projected skin independently of hair and garments. Review the face, chin underside, neck and hands on both sides. Preserve anchors, residuals and revision-specific pins. Check for normal reversals, extreme triangle area ratios and changes outside the selected anatomy.
3. Record the garment inventory, overlap order and pattern in the character folder. Rook's outerwear.json contains opening widths and the folded collar sections in millimetres. Derive new measurements for every wearer. For Rook the shirt and jacket use a common fitted torso form with different ease, independently cut openings, collars, sleeves and fasteners. Jacket hardware follows the measured surface and depth of the hem. Check the turned cuff and wristband against the arm inside. Sleeve folds are a neutral approximation, without a moving fabric simulation.
4. Inspect body alone, shirt alone, jacket alone and all layers. In the front coverage test only the observed open V may show skin within the tested torso. Check from behind and rotate through both obliques. The procedural grain uses local surface coordinates. The optional renderer applies contact shading only after resolving the visible surfaces. The OBJ files contain geometry, without the browser shading.
5. Compare with fresh angles, collect pins and get neutral approval before posing. Test the same process with Kade and Marr before expanding to all speaking and background characters. Reuse the fitting and validation process, never Rook's proportions or costume pattern unchanged.

Open issues include the simplified hair envelope, untextured skin, the brow and jaw transitions, collar thickness, the sleeve-to-shoulder join, side pockets, trouser folds and seams, boot construction and material wear. The shirt derives from the jacket form and still needs independent drape checks. Inspect all angles for intersections. Keep this construction model separate from the production actor.

### Construction 07 · transfer the modeled curls

[Hair and head](http://127.0.0.1:8984/?view=face-1&hair) · [Dressed profile](http://127.0.0.1:8984/?view=face-3&outfit=all) · [Back](http://127.0.0.1:8984/?view=face-4&hair) · [Opposite oblique](http://127.0.0.1:8984/?view=face-6&hair&edge)

Follow Construction 05 with a fresh folder such as `rook-layers-03` and port 8984. Use the server for full materials and pins. The static page can use the lock pigments alone if a browser blocks reading a local sheet. The Hair OBJ is a separate geometry export. Existing body, wardrobe and joint files remain byte-identical to Construction 06. The page and the server include the hair in the review identity. Keep previous sites unchanged.

1. Capture the current neutral actor using the game's own head builder. In Rook's case `readSweeps` finds 1,484 individual locks and a foundation. Extract only the terminal hair run. Confirm the actor's coordinate convention with a visible asymmetric feature, here the part. Reflect the geometry and reverse triangle winding together. Re-index within each sweep to keep distinct curls independently editable.
2. Clip a separate root surface on the new head using forehead and temple boundaries. Retain the original head, ears and wardrobe. Fit the volume of the locks by sharing a displacement field across five portraits and two full-length obliques. Exclude face-6 and both rear standing cells from the hair geometry solve. Compare the nape, ear clearance and front hairline from both sides. Add the two characteristic front waves with individually tapered secondary fibres. Check root depth in profile. The first pass put the curl several millimetres too far forward.
3. Keep the fibre pigment fixed in the model's coordinate frame. The same studio swatch lookup combines colours from the six approved views. The active camera cannot choose a texture. The sixth portrait therefore checks the geometry only. Evaluate colour on fresh views. Sample the hair material only on visible hair triangles. The skin remains blue for neutral shape review.
4. Keep six decimal places in millimetres for the fine strands. The first HTML export at three places collapsed 45 triangles. Compare the final orientation of every transferred face with its source after correcting for the reflection. The final check found zero collapsed and zero reversed triangles among 209,072 transferred triangles. This does not rule out lock crossings or gaps.
5. Compare the union of projected body and hair against the studio silhouette at native resolution. For rows 0–245 of the six portrait cells, silhouette intersection over union in order was 93.782%, 94.894%, 94.121%, 93.761%, 95.295% and 90.094%. This includes the face inside the silhouette and ignores internal hairline detail. It does not establish whole-actor fidelity. Keep checking the broad crown at the left oblique, the abrupt temple transition, flyaways and apparent texture stretching behind the ears.

For other characters, remeasure the scalp, part and nape and use their own source geometry and swatches. Keep the guide curves and donor calibration specific to each character. The study is a high-detail neutral asset. It does not add this mesh to real-time gameplay or provide animated hair.

### Construction 08 · continuous facial material and tailored collar

[Front](http://127.0.0.1:8985/?view=face-1&outfit=all&skin) · [Profile](http://127.0.0.1:8985/?view=face-3&outfit=all&skin) · [Oblique](http://127.0.0.1:8985/?view=face-6&outfit=all&skin) · [Native scores](art-reference/hearth/rook-01/layers-08.json)

Follow Construction 05 with a fresh destination `rook-layers-04` on port 8985. Switch **Skin** off for form, or use **Body only** with Skin off. The eleven switches, free turn and zoom are part of the pin, so keep all earlier folders separate. For verification from this checkout run

```sh
art=docs/art-reference/hearth/rook-01
site="$HOME/Library/Application Support/Rook Meridian/Reviews/rook-layers-04"
node scripts/play/score-layers.mjs "$art" "$site" > /tmp/rook-layers-08-check.json
cmp "$art/layers-08.json" /tmp/rook-layers-08-check.json
```

- Start from the continuous jaw fit. Measure the height of the lip seam in the front view. Resist moving it the entire distance. The side estimates disagree with the front by several pixels and a full correction degraded both profiles. Apply a symmetric brow, lid, cheek, nose and ear adjustment. Preserve the globe centres, body below the head and mesh connectivity. Check triangle orientations after rounding. Compare visible lower-face edges on rows 244–334 independently of the segmentation used for fitting. RMS pixel distances for 2, 3, 5 and 6 changed from 4.074, 2.754, 1.342, 2.161 to 4.041, 2.546, 1.186, 2.199. The twelve midline points on 3 and 5 worsened from 8.465 and 6.995 to 8.550 and 7.091.
- Mark skin-only regions on the five visible portraits. Register the sockets and mouth to the head in millimetres. Blend cheek and temple charts around the head axis. Give each ear its own diagonal coordinates so the helix cannot project across the lobe in front view. The eyes have their own radial pigment. These samples are anchored to the same surface at every angle. Some studio lighting is baked into the colours. Untangle that lighting from pigment before shipping the material. Neutral skin and clothing materials are in the review page, with geometry only in the OBJ files.
- Run smooth curves through the folded collar measurements. Carry the open plackets to their meeting point. Use the same curve for button seats and stitches. Fit each shoulder tab to the highest point of the sleeve and coat underneath. Keep the garment layer separate from the body through export. Inspect the side, back and under the collar with each layer removed in turn.
- Count exact RGBA matches and silhouette intersection over union across the full native cells, including every missing and extra pixel in the subject union. The colour error is the mean absolute difference per RGB channel over shared pixels only. The script verifies the sheet, cameras and embedded shaders. It never scores empty background as success. The 14-view figures include the paintings used for texture, so they do not measure generalization. Compared with the previous blue study, RGB error went from 26.941 to 22.619 and exact pixels from 897 to 1,417. Overlap worsened from 89.246% to 88.924%. The shoulder tabs add height to already high shoulders. In the front portrait at row 375, the reference spans 125–436 and the new model spans roughly 35–511. Recheck the shoulder slope across body and portrait cameras before accepting the garment. The free-turn crown, ear transitions, neck texture and too-regular shirt front also need work. No 99.5% result or visual approval.

### Construction 09 · shoulder slope and eye poles

[Front](http://127.0.0.1:8986/?view=face-1&outfit=all&skin) · [Profile](http://127.0.0.1:8986/?view=face-3&outfit=all&skin) · [Back](http://127.0.0.1:8986/?view=face-4&outfit=all&skin) · [Full length](http://127.0.0.1:8986/?view=body-1&outfit=all&skin) · [Native scores](art-reference/hearth/rook-01/layers-09.json)

Use Construction 05 with a fresh review folder and the score command in 08 with `rook-layers-05a` and `layers-09.json`. The live port is 8986. Use the matching code revision for previous scores. The eye fans changed the strip addressing of the current shader.

1. Starting at the chest, follow the painted silhouette up each side at 5 mm spacing from the collar to the sleeve edge. Stop in the gap below the hair. Measure the dressed mesh at those same columns without the hair. Reject cropped and unsupported sections. Neither angle should determine the result on its own.
2. Average both sides, smooth the residual over 17 mm and weight the supported front and back cameras equally. Taper the correction away from the shoulder girdle. Apply the same continuous vertical displacement to independent body and clothing geometry. Preserve the measured joint observations in xyz, recording the paired resting shoulder centres separately in rest. The fit estimates a neutral surface under clothing. Verify against additional angles before rigging.
3. Inspect the body without a jacket and again under the shirt. The shirt originally showed 21 skin pixels at the back shoulder seams with this adjustment. Reduce the rear inset over each deltoid, check both sides again and test the rounded export for reversed faces. Close both ocular inserts with triangle fans. The prior very small polar rings collapsed at the workbook's precision. Check that each eye is a closed sphere with every edge shared twice.
4. Native shoulder height RMS in mm fell from 26.19 to 10.17 on body-1, 26.61 to 10.36 on body-4, 45.36 to 9.45 on face-1 and 50.32 to 13.54 on face-4. Overlap improved in all 14 views from Construction 08. Pooled overlap is 90.895%, with mean absolute RGB error 22.487. Exact matches fell from 1,417 to 1,411 while subject union shrank to 2,145,410. Face-6 colour error rose slightly. No 99.5% result or sign-off. Inspect the lower hairline, crown, long neck, rear yoke, raised leather edges and side shirt drape. Both rear full-body outlines remain below 87%.

### Construction 10 · fit the work clothes over a fixed body

[Front](http://127.0.0.1:8987/?view=body-1&outfit=all&skin) · [Rear](http://127.0.0.1:8987/?view=rear-1&outfit=all&skin) · [Other rear angle](http://127.0.0.1:8987/?view=rear-2&outfit=all&skin) · [Jacket](http://127.0.0.1:8987/?view=body-2&focus=torso&outfit=all&skin) · [Boots](http://127.0.0.1:8987/?view=body-2&focus=feet&outfit=all&skin) · [Measurements](art-reference/hearth/rook-01/layers-10.json)

Use the export steps in Construction 05 with a new folder such as `rook-layers-06a` and port 8987. Score as in 08 with the current folder and code revision. Keep the old folder for checking the body and for replaying its own pins. This is a neutral study. The folds are modeled at rest. Motion and cloth simulation have yet to be tested.

1. Freeze the cameras, stance and anatomy. While measuring shoulder height, omit the new raised stitches and other decorative trim. Apply the same shoulder adjustment to those pieces afterwards. Compare the exported body, joints and hair to 09. All three match byte for byte. Repeat this check before attributing any fit improvement to clothing.
2. Build the trousers as one continuous garment with folds and narrower valleys around the knees, calves and ankles. Measure the visible edges in all six body cells and rear-1 between 122 and 665 mm above the sole. Run four passes on the fine lattice. Keep just the radial displacement around each leg, fading out at 116 and 680 mm. This avoids fitting the cloth to a hand. Rear-2 was excluded from this particular solve but has informed earlier work. None of these views is an independent validation image.
3. Intersect horizontal rays from inside each leg with the skin and boot triangles. Enforce clearance before tracing the seams, stitched back pockets, fly and turned hems on the new cloth surface. Use the fitted 48 by 12 boot sections for the toe caps, heel counters, lace facings, eyelets, crossed laces and tread. Check skin and boot coverage in 30° increments at one pixel per mm after rounding coordinates, with decorative pieces removed. A pocket could otherwise conceal a hole. This sampling can miss smaller intersections.
4. Locate the jacket yoke, sleeve seams, waist tabs, cuff closures and wristband details directly on their supporting triangles. Let the turned lining follow the cuff. Use surface coordinates for twill, scuffs and variations in the leather. For the next character remeasure the pattern, fold locations and ease against that character's views. Rook's dimensions and the section counts are specific to this outfit.

All eight standing outlines improved. Rear-1 went from 86.652% to 87.714% and rear-2 from 85.660% to 85.889%. Across 14 views pooled silhouette intersection over union went from 90.895% to 91.259%. Mean absolute RGB channel error on shared pixels fell from 22.487 to 21.114, with a regression on face-4. Exact RGBA matches fell from 1,411 to 1,387 of 2,139,243 current subject pixels. The 99.5% target remains open. Check the heights of the hips, hands and knees in both rear angles against the front and profile cameras before editing the body again. Check the rolled sleeve, leather wear, turned collar, eyelids, temple and hairline in close-up.

### Construction 11 · ear clearance, fringe and eyes

[Front](http://127.0.0.1:8988/?view=face-1&outfit=all&skin) · [Right profile](http://127.0.0.1:8988/?view=face-3&outfit=all&skin) · [Left profile](http://127.0.0.1:8988/?view=face-5&outfit=all&skin) · [Oblique](http://127.0.0.1:8988/?view=face-6&outfit=all&skin) · [Measurements](art-reference/hearth/rook-01/layers-11.json)

Build as in 05 with a fresh folder such as `rook-layers-07`, serve on 8988 and score as in 08. The body, joints and wardrobe match 10 byte for byte. Turn Hair off to inspect the same underlying ear. The scalp, short sideburns, long curls and shadow at the parting should all disappear. Turn Skin off to check the eye sockets independently of their paint.

1. Read off the skin and hair depths on both sides at 10 mm intervals above, behind and in front of the ear. Work in head coordinates. For Rook the helix reaches about 1,606 mm above the sole and spans roughly 0 to 28 mm in depth. Compare with the front to estimate how far the locks project sideways. Repeat the measurements for each character.
2. Draw guide curves sweeping across the top of each ear and down either side. Trace a separate curve for each of the two front waves and the parting. Use a tapered core and thinner individually offset strands, allowing uneven lengths at the sideburns. Check the export from the obliques as well as the profiles. A flat edge across the forehead was much easier to see from face-2 than from the front.
3. Check projected coverage over the temple and exposed ear independently. The profile checks in `rook-layered-hair.test.mjs` use native portrait windows. First review these windows against each new subject. They detect coverage errors and cannot establish full physical clearance.
4. Compare the hair colours in shared regions around each ear. The portrait texture ended at the ear and produced stripes across the sideburns. Let the shorter fibres follow local curves there. Reduce the shadow between adjacent hair pieces independently of cloth and skin. On the eye, measure the upper lid against the iris centre and check where the shadow falls. Keep iris position fixed when tuning colour. The frontal eye region at (201, 169), 160 by 27 pixels, fell from 10.44 to 9.70 mean absolute RGB error.

| Mean absolute RGB channel error | 10 | 11 |
| --- | ---: | ---: |
| Front | 23.05 | 22.49 |
| Right oblique | 25.80 | 25.33 |
| Right profile | 26.38 | 25.06 |
| Back | 19.68 | 17.55 |
| Left profile | 26.78 | 25.80 |
| Left oblique | 29.88 | 28.64 |

All six portraits improved in colour. Both rear standing views worsened by less than 0.01 each. Across all 14 views, shared-pixel mean absolute RGB error is 20.608. Pooled silhouette overlap is 91.265%. The right profile lost 0.104 percentage points of overlap. Exact matches rose to 2,258 of 2,139,460 subject pixels. The back portrait accounts for 1,411 of those and contributed to the hair texture. These are fitting measurements. Check against new angles before judging generalization. Inspect the temple and nape at high zoom for jagged strands, the front wave for texture stretching and the iris for the remaining hard edge.

### Construction 12 · sleeve fit and joint comparison

[Front](http://127.0.0.1:8989/?view=body-1&outfit=all&skin) · [Sleeve and cuff](http://127.0.0.1:8989/?view=body-2&focus=torso&outfit=all&skin) · [Straight back](http://127.0.0.1:8989/?view=body-4&outfit=all&skin&marks) · [Right rear](http://127.0.0.1:8989/?view=rear-1&outfit=all&skin&marks) · [Left rear](http://127.0.0.1:8989/?view=rear-2&outfit=all&skin&marks) · [Measurements](art-reference/hearth/rook-01/layers-12.json)

Build as in 05 with a fresh folder such as `rook-layers-08b`, serve on 8989 and score as in 08. The body, hair and joints match 11 byte for byte. For each new character, use the following checks before changing the skeleton to fit clothing.

1. Enable **Landmarks** on a standing view. Gold shows the detected joints on the painting. Teal shows the triangulated points, with the fitted resting centre at each shoulder. The connecting lines indicate disagreements in the original reference camera, even when the 3D view turns. The largest distance is in native sheet pixels and includes points outside the zoomed crop. The comparison omits low-confidence detections and the far limbs in profile. These points are estimates under clothing. They cannot establish the surface shape on their own.
2. Compare the same points across opposite views. The rear paintings were excluded from triangulation. In rear-1 the left and right hip centres project 40.9 and 33.6 px below the detections. In rear-2 they project 31.4 and 30.0 px below them. The respective vertical differences in body-4 are 0.0 and −1.4 px. Even after allowing for the different sheet resolutions, moving both hips to fit the two rear obliques would spoil the straight back. Keep the cameras and stance fixed for this pass. Check the rear sheet's perspective, stance, hand visibility and waist height against new independent angles.
3. Preserve the original sleeve pattern and shoulder tabs for measuring shoulder slope. For the finished sleeve, project each ring at its own height through the front, back and four standing obliques. Use the exterior side corresponding to that arm. Discard large misses and near-tangent radial directions, then smooth the radial change around and along the sleeve. Both rear views participate in this garment fit. The profiles already contributed to the original pattern. Check for occlusion before relying on this approach for a new outfit.
4. Enforce clearance against skin, fold the lining, then seat the last sections of the sleeve inside the actual tilted cuff. Gather the leather as it approaches the cuff, with a longer relaxed forearm on the unrolled sleeve. Cut the shirt sleeve after the leather settles. Cutting it earlier left a stripe through the jacket just above the rolled cuff. At one pixel per mm, check the rounded export every 30° for skin and undershirt leaks, allowing the exposed forearm, hands and open shirt. The test samples visible surfaces and cannot prove clearance inside hidden folds.
5. Compare the colour distribution separately for sleeves, jacket panels, lining and boots. Check the valleys of folds and the worn grain near shoulders and turned edges. Compare both the full sheet and enlarged details. The creases use depth samples in screen space, so recheck their appearance under changes in zoom.

From 11 to 12, overlap went from 87.712% to 88.511% in rear-1 and from 85.889% to 87.035% in rear-2. All eight standing silhouettes improved or held steady. Three portrait outlines lost up to 0.056 percentage points. Mean absolute RGB channel error decreased on all 14 views. Pooled overlap is 91.663%, mean absolute RGB error is 19.514 and exact RGBA agreement is 3,132 of 2,129,873 subject pixels. The 99.5% target remains open. Inspect the armhole stitching and cuff under rotation, the missing far hand in each rear oblique and the remaining broad waist.

### Construction 13 · hands, fabric clearance and a fresh angle check

[Right hand](http://127.0.0.1:8990/?view=body-3&focus=right&outfit=all&skin&marks) · [Left hand](http://127.0.0.1:8990/?view=body-5&focus=left&outfit=all&skin&marks) · [Two new angles](http://127.0.0.1:8990/check.html) · [14 registered frames](art-reference/hearth/rook-01/layers-13.json) · [Independent check and prompt](art-reference/hearth/rook-01/check-01/README.md)

1. Estimate wrist-to-knuckle scale from the two hands together. Exclude the thumb from that estimate. Pair corresponding phalanx lengths across hands and retain a quarter of the source length as a prior. The measured directions stay separate. Limit the thumb-base correction to 15% of the residual. A 45% correction folded three triangles in the comparison with 12. The retained fit reversed none of 6,701 checked lower-arm and hand faces.
2. Keep the body continuous. Before cutting clothes, cast horizontal rays from each thigh through its actual skin and check the corresponding hand. Allow 11 mm for cloth and air. Rotate about the wrist only as far as necessary and carry the finger centres with it. The right hand required 3.45°, the left none. After dressing, sample vertices and triangle centres against the trouser shell. Both clear by over 2 mm in this radial test. This does not establish collision safety during motion.
3. Use the four corner vertices of each nail bed on the verified topology. Attach skin folds to the fitted finger joints. In the hand frames, turn on Landmarks to compare the gold detections with the teal fitted joints. Across 200 observations the RMS reprojection error dropped from 8.13 to 4.42 native pixels. The thumb remains uncertain. Recompute for each actor and reidentify the anchors if topology changes.
4. Freeze the model before requesting new art. Run the separate standing check and try the opacity control. Check the hairline, collar, cuff thickness, waistband, pocket tops, hands, fork, stance and boot soles. Keep new angles out of the fit. For Rook the rear hem and pockets project about 30 pixels too low, the far hand is mostly hidden and the shoulder and leg spacing need work. The second painting also turns the head independently of the torso. Confirm on the original views before changing a pattern or a joint.

Pooled silhouette overlap rose from 91.663% to 91.753%. Mean absolute channel error rose from 19.514 to 19.521 and exact RGBA fell from 3,132 to 3,130 of 2,127,665 union pixels. The two new estimates are 81.76% and 90.76% overlap, with 311 of 286,999 and 333 of 240,436 pixels exact. Neither series meets 99.5%. Preserve the 13 study and its own pins. Repeat the layered method for Kade, Marr and the rest of the cast after neutral review and subsequent motion checks.

### Construction 14b · jacket finishing with the body frozen

[Rear torso](http://127.0.0.1:8992/?view=rear-1&focus=torso&outfit=all&skin) · [Front](http://127.0.0.1:8992/?view=body-1&outfit=all&skin) · [Cuff](http://127.0.0.1:8992/?view=body-3&focus=torso&outfit=all&skin) · [Angle comparison](http://127.0.0.1:8992/check.html) · [14 original views](art-reference/hearth/rook-01/layers-14b.json) · [Two regression views](art-reference/hearth/rook-01/check-01/layers-14b.json)

1. Lock the underlying fit. Body OBJ, hair OBJ and joint measurements in 14b are byte-identical to 13. Use the pose and camera from the body fit. Record a few clear garment features in native pixels before changing the cut. Check the same feature against front, back, side and oblique views. Avoid inferring a waist position from one painted seam.
2. In body-4, the painted lower hem is around row 321 and the pocket tops are around 330. Model rows are 322 and 330. Both rear obliques put those features near 588 and 605, while the model reaches rows 622 and 635. Both wrist and hip marks are displaced in these views too. Retain the waist height for now. Check relative leg length, shoulder width and pelvic position across views before trying a shorter jacket.
3. Place the raised back yoke, twin stitching and long centre join on the same finished cloth. At centre back the yoke now projects near row 152, previously 145, against about 157 in the straight rear painting. The centre seam reaches the waistband. Follow the same local surface for the pointed waist straps, worn edges, eyelets and two studs on each side. Leave the eyelets open. In study 14, filling each centre with a zero-radius ring produced degenerate triangles. The corrected export is 14b.
4. Reseat the sleeve after shortening its folded lining. The visible fold spans 52–67 mm vertically along the columns, previously 61–83 mm. Vary the gathered fabric along the arm. Check coverage from twelve directions after rounding the vertices. Evaluate the dye breaks at real viewing size. The first pass produced oversized loops. A finer pattern with stronger shoulder and elbow wear brought all 14 original colour errors down.

Mean channel error dropped to 19.321. Silhouette overlap barely moved to 91.755%. Eight outlines regressed by under 0.1 percentage point each, two improved and four were unchanged. Exact RGBA matched 3,151 of 2,127,213 pixels. The additional views are regression checks now. The first improved slightly to 81.79% overlap and the second fell to 90.67%. Retain this uncertainty in any cast comparison.

For another character, replace the source images, camera registration, segmentation, paired skeletal measurements and garment sections together. The current MakeHuman source selection, resting thigh ray origins, nail indices, portrait sampling charts and jacket pattern are specific to this model or topology. Revalidate each one. Keep separate geometry exports, observation files, review IDs and independent art for each character. No approval carries over from Rook.
### Construction 15 · throat, collars, eyes and hairline

[Front](http://127.0.0.1:8993/?view=face-1&outfit=all&skin) · [Three-quarter](http://127.0.0.1:8993/?view=face-2&outfit=all&skin) · [Right](http://127.0.0.1:8993/?view=face-3&outfit=all&skin) · [Left](http://127.0.0.1:8993/?view=face-5&outfit=all&skin) · [14 original views](art-reference/hearth/rook-01/layers-15.json) · [Two regression views](art-reference/hearth/rook-01/check-01/layers-15.json)

Jeremy endorsed the process. Use this as the working example for the cast. Separate process feedback, approval of an individual neutral model and approval of its poses. Preserve the study ID with its own pins.

1. Trace the leading edge of both profile paintings by row. Record the **visible mesh** at the corresponding rendered edge. For Rook the jacket extended forward by up to 36 px near row 390, while the throat itself sat 7–9 px too far back near row 350. Treat them as two independent measurements.
2. Use only exposed throat rows, here 344–366, to move skin. Pool the two profiles, smooth the signed residual and taper it before reaching the jaw and sternum. Constrain the per-vertex move to 7 mm. The profile checks use the separate native silhouette masks. The texture sample narrows with the open shirt. Avoid sourcing shirt pixels for the neck.
3. For each fabric, measure the back stand, opening and turned panel independently. Fit the inner edge to the garment cut. Project against the chest and shoulder together along an oblique axis. Account for the button strip and blend each panel into the rear stand. Check front depth against the matching shell and strip, both triangles in each four-corner panel, the shared seam positions and the outer profiles after rounding. These are neutral surface checks. The folded material still needs motion and close-up review.
4. Inspect the eye inserts at high magnification. Keep pupil and iris on the forward globe and shade the receding corners as warm tissue. Use the lower lid for a narrow wet highlight. Check both eyes separately. Blend the portrait hair along fixed angles around the head, then evaluate the crown and temples at every original angle, including views where the image wraps onto the far side.

Throat and collar RMS over rows 335–399 fell from 21.6 to 6.8 px on the right and from 20.9 to 6.7 on the left. All six portrait overlaps improved, by up to 1.72 percentage points. Colour error increased in the right portrait and three standing views. Front and back standing overlap fell slightly. Pooled overlap 92.251%, mean channel error 19.057, exact RGBA 4,596 of 2,111,168 union pixels. Additional views 81.90% and 90.96% overlap. Use fresh artwork again once the remaining neutral proportions are settled. Hair at the silhouette and behind the ears, the shirt opening, low rear waist and hidden far hand still differ visibly.

### Construction 16 · boot construction and standing measurements

[Side](http://127.0.0.1:8994/?view=body-3&focus=feet&outfit=all&skin) · [Angled rear](http://127.0.0.1:8994/?view=rear-1&focus=feet&outfit=all&skin) · [Joint comparison](http://127.0.0.1:8994/?view=rear-2&outfit=all&skin&marks) · [14 original views](art-reference/hearth/rook-01/layers-16.json) · [Standing measurements](art-reference/hearth/rook-01/standing-16.json) · [Two regression views](art-reference/hearth/rook-01/check-01/layers-16.json)

1. Check whether the stance explains the silhouette before rebuilding footwear. In a trial with each foot turned outward another 12° around its ankle, front overlap below 153 mm fell from 88.3% to 77.5%. The two angled rear gains were under two percentage points. Keep the original ankle positions and directions.
2. Read the arch, heel break, toe rise and seam paths from both profiles and the two larger rear paintings. Their floor shadows can fill a gap beneath the arch in the mask. Inspect the colour image too. Preserve the fitted foot and draped shaft. Cut a separate bevelled heel from the actual sole, close the underside across pairs of equal-depth stations, lift the toe and curve both vamp seams into the welt. Inspect wear in motion around the model. Check ground contact, heel winding and coverage with trim removed.
3. Run `node scripts/play/standing-audit.mjs ART_FOLDER EXPORTED_REVIEW` alongside `score-layers.mjs`. The survey partitions the full silhouette union into horizontal bands in the camera's central plane, accounting for roll. The millimetre boundaries in the report suit Rook. Revisit them for a different stature. The bands can contain hands, cuffs or other overlapping parts. Compare extra and missing pixels separately, then inspect the actual surface before changing it. The six band sums reproduce the native shared and union counts in all eight standing views.
4. Compare paired landmark offsets. Positive right and down indicate where the model projects relative to the painting in approximate mm. Height difference is the left residual minus the right. Omit a pair if either joint is hidden or low-confidence. The detector estimates anatomy beneath the clothing. Check its estimates against visible boundaries.

Both rear obliques have over 10,000 extra pixels per view in the thigh band. Their paired hip estimates are 48.9 and 40.3 mm low, while the straight rear is 1.7 mm high. A yaw sweep from 119° to 163° in 4° steps changed the vertical hip offsets by less than 1 mm. Lowering the 8 m camera by 16° while holding the centreline head and floor in frame reduced the errors to 28.3 and 15.9 mm. It also reduced whole-view overlaps to 87.1% and 85.3%. Keep the registered cameras. Compare the visible waist seam, pocket corners, inseams, far hand and space between the legs across front, back and oblique views before changing the skeleton.

After accounting for camera roll, foot-band overlap rose from 76.26% to 76.44%. Six standing silhouettes improved, the straight front and rear slipped and the six portraits were unchanged. Pooled overlap 92.265%, mean channel error 19.059 (slightly worse), exact RGBA 4,603 of 2,110,612 union pixels. The two regression silhouettes reached 81.95% and 90.99%. The 99.5% target and neutral sign-off remain open.

### Construction 17 · fitting trousers across views

[Straight rear](http://127.0.0.1:8995/?view=body-4&focus=hips&outfit=all&skin) · [Angled rear](http://127.0.0.1:8995/?view=rear-1&focus=hips&outfit=all&skin) · [Opposite angle](http://127.0.0.1:8995/?view=rear-2&focus=hips&outfit=all&skin) · [Original views](art-reference/hearth/rook-01/layers-17.json) · [Standing measurements](art-reference/hearth/rook-01/standing-17.json) · [Two regression views](art-reference/hearth/rook-01/check-01/layers-17.json)

1. Project the body alone and then the trouser shell, using the same cameras. Compare each contour against the painting. In rear-1 between 400 and 600 mm above the sole, 5,666 excess pixels were fabric outside the body and 728 were already covered by the body. At 600–800 mm the split was 3,306 and 3,392. The knee and upper thigh need different corrections.
2. Keep the front and side widths. Use the visible oblique edges in body-2, body-6 and rear-1 to take in fabric diagonally. Mirror the rear pattern across the two legs. Do not force a gap where the painted legs overlap. Average the requested reduction across neighbouring rows and triangles before enforcing clearance against the skin and boot. Resist further reduction where it would change a front tangent. Check the untouched rear-2 image separately. This is a regression check now that we have seen the result.
3. Locate the centre seam and trace both pocket mouths, lower corners and tips on body-4. The nominal corner offsets from that seam are 20 and 64 px at rows 330–331, 22 and 65 px at row 384, and 43 px at row 394 for the tip. Solve each angle and height on the draped seat. The ten resulting projections land within 0.58 px of those picks. This measures registration to the picks. The reference itself has softer edges and the two panels differ slightly. Carry all four edges back into the cloth and stitch through the surface. Check from both sides at high zoom.
4. Compare the fold brightness and grain at native resolution. Added diffuse light to the dark folds, softened bright wear outside the knees and retained the weave. Rotate to check the stitching, pockets and fabric. Verify that body.obj, joints.json and hair.obj are byte-identical to the prior export.

The first trial reached 92.25% over the combined shin and thigh bands but cut through too much of the painted outline on several views. The final version retains more fabric. Overlap rose from 90.52% to 91.99% across those bands. The full 14-view result rose from 92.265% to 92.616%. Mean channel error fell from 19.059 to 18.755, with 5,028 exact RGBA matches across 2,101,382 union pixels. All standing colour errors improved. The front and both side outlines slipped by at most 0.07 percentage points. The additional views scored 81.83% and 91.23% (one down, one up).

The far hand still disappears behind the seat in both rear obliques. For diagnosis only, project the 20 digit landmarks per hand against jacket and trouser depth and sweep a rearward offset from 0 to 40 mm. The far hands go from 0/20 and 0/20 unoccluded landmarks to 0/20 and 2/20. Meanwhile visible-hand RMS in the two profiles rises from 4.1 and 4.5 px to 14.0 and 15.0 px. Keep the neutral wrists fixed. Inspect the seat cross-section and the arm swing in fresh references before treating this as an anatomy error.

## Rook 01 · fit texture to the detailed neutral actor

[Texture comparison](http://127.0.0.1:8977/inspect.html#face-1) · [Pin review](http://127.0.0.1:8977/#rook/face-1/sheet) · [Full report](art-reference/hearth/rook-01/pigment-fit.json)

Use the commands under “reflected surface and cheek structure” with `--pigment-fit`, `turn-fit.json` as the control, and port 8977. Use `--pigment-check` in another empty directory to repeat the omission test. Keep the studies and their pins separate.

- Freeze shape and UVs for the solve. Give the hands their own material while retaining the nail mask. Collect bilinear lookup coordinates, contribution and depth for six shared atlases at double resolution. Reject occluded, ambiguous and boundary samples. Limit the influence of small full-body observations on the portrait. Accumulate bounded colour corrections against the prior and smooth locally. All views read the same maps.
- A clean rebuild reproduced all 14 images and the report. Coverage was identical to turn-fit in every view. Pooled silhouette overlap remained 96.2600%. Mean absolute RGB error on 1,955,770 shared subject pixels fell from 16.057 to 12.629 and improved in every view. The front face region fell from 5.43 to 2.39. Exact RGBA agreement rose from 18,961 to 26,451 of 4,717,920 pixels, including 12,209 shared subject matches. Exact counts declined on face-2, face-3 and face-5. Zero views pass both 99.5% checks.
- With body-4 and face-2 excluded from the final colour solve only, body-4 improved from 12.0716 to 11.4075 and face-2 worsened from 22.8754 to 24.0632. Earlier geometry and material work already used those angles. Inspect the cheeks, scar, hairline and light streaks around the neck in new views. Separate lighting from pigment before porting to other lighting conditions.
