# Matching the game to the art

Start with [Rook’s candidate sheets](art-reference/hearth/rook-01/reference.json). [Full length](art-reference/hearth/rook-01/body.png) · [Face](art-reference/hearth/rook-01/face.png) · [Rear angles](art-reference/hearth/rook-01/rear.png). These 14 views are intended for fitting. All are awaiting reference review. The [existing model review](SCENE-DETAIL.md#hearth--review-947--neutral-fittings) has its own feedback.

The same process applies to everyone in a scene and everything they use. First establish the process with Rook, then Kade and Marr. Keep the reference review, neutral model review and motion review separate. A good result in one stage does not approve the next.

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

Show the original sheets for feedback first. Read Keep, Change and Unsure pins in their own view. Resolve contradictory geometry against the source and reviewer, or regenerate the conflicting reference. A yaw estimate, a shifted light and a changed face require different corrections. Independent generated views can disagree, making exact agreement with one physical model impossible. Keep a record of unresolved differences.

## 2. Fit one model or scene

1. Place scale anchors and record the camera transform, lens or orthographic extent, near and far planes, exposure, lights, time, material settings and exact output rectangle for each image. Register from fixed physical landmarks such as eye centers, soles, docking lips and corners. Set those cameras before judging details. Fit perspective in 3D. Avoid post-render warping, rescaling, mirroring or view-specific geometry.
2. Render the same asset at rest from every fitting camera. Start with volume, silhouette and negative spaces, then joints, attachments, cloth, secondary forms and material response. Preserve every approved feature and recheck all angles after each edit. In rooms, check the inventory against every visible surface and depth layer. Use the same game meshes, textures and shader paths that will ship. Keep art out of the capture.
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
