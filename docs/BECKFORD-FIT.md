# Beckford, the inspection

[Watch the stone turn](http://127.0.0.1:9222/beckford/turn/index.html#film) · [Second guide, pose fit and motion checks](reference/beckford-fit/turn/README.md)

Chapter 4, Beckford Research Station, collection laboratory. Van Esch examines the Kez stone in the company of Elias Rook and Nami Kade. The other faces are their arrest bulletin. The room and dialogue come from the game, including the first lamp cue after the bulletin. The [production visit](BECKFORD-VISIT.md) uses a closer second render of the handheld inspection for Van Esch’s demonstration. Players can then examine the specimen on the mounted stage.

[Local comparison](http://127.0.0.1:9222/beckford/index.html) uses the Hearth review server. Compare, switch between the guide and the 3D still with the arrow keys, or inspect the left and right cameras at 17 degrees. Enable Landmarks to see the marked painting coordinates and their projected counterparts.

## Reproduce

From the repository root, use Node 22 and ffmpeg. The Van Esch 08 standing review and the close-up Rook 17 and Kade 19 posture files are local prerequisites. The guide is the existing 1672 × 941 artwork in `assets/art/beckford-lab.webp`. The renderer only uses this painting on the comparison page.

```sh
root="$HOME/Library/Application Support/Rook Meridian"
van="$root/Reviews/van-esch-standing-08"
cast="$HOME/Library/Caches/Rook Meridian/shoulder/cast"
out="$root/Hearth/beckford"
node --test tests/beckford-fit-pose.test.mjs
node --max-old-space-size=6600 scripts/play/beckford-fit-render.mjs "$van" "$cast" "$out" front 2
for lens in left right
do
  node --max-old-space-size=6600 scripts/play/beckford-fit-render.mjs "$van" "$cast" "$out" "$lens" 1
done
```

Each lens runs a fresh Chapter 4 game VM. The software renderer writes PNG and JSON outputs. The front view samples 3344 × 1882 before resolving to the size of the painting. Side views use native resolution.

To repeat the facial fit from the standing joints and the manually marked guide, use the pinned Python dependencies. The checked posture lets rendering proceed without Python.

```sh
work="$HOME/Library/Caches/Rook Meridian/beckford"
mkdir -p "$work"
node scripts/play/beckford-fit-joints.mjs "$van" "$cast" "$work/joints.json"
uv run --no-project --with numpy==2.5.5 --with scipy==1.18.1 python scripts/play/beckford-fit-solve.py "$work/joints.json" "$work/poses.json"
cmp "$work/poses.json" docs/reference/beckford-fit/posture.json
```

## Registration and checks

- The lens is horizontal at 1.034 m with focal length 1540 px. Fit rotation and position about each skull base by robust least squares, retaining the cast's proportions. Set the measured chest pitch and roll, then derive the belt and solve the limbs. The selected face marks have root mean square errors of 3.62 px for Rook, 3.95 px for Kade and 10.08 px for Van Esch. His worst mark is 17.13 px. These are sparse joint errors. Several landmarks lie behind hair or equipment.
- Preserve the full pilot rigs, their individual materials, rigid shoulder shells and separate strand pass. Extend Rook's rolled sleeve over his watch on the posed forearm. Keep Kade behind the worktop, with relaxed wrists clear of the raised elbow.
- Render Van Esch's standing assembly with the same skin, hair, coat, scarf and hand pigments as his review. Map the chest and skull independently. Rotate the eyes in their sockets. Transfer the palm frame from the middle knuckle and index-to-pinky span. Fit palm orientation and wrist translation against fingertip targets and the convex envelopes of both props. The fitted wrist and palm directions are recorded as inputs in the guide. Rebuild each elbow on the exact two-bone hinge circle. Use separate weights for cloth and skin, with the survey coat's own armhole divider.
- The VM retains the actual room and equipment. Reblock the equipment by construction groups, including the unfolded optical barrel, the warrant monitor, the turned lamp, the bench and the exterior collection arms. Rebuild the cup and lamp normals after rotation. Retain the stone's facets and compute warm beam falloff from the emitter's position and axis, with bounce from the stone onto the beard. A depth test restricts the violet inclusion to the actual visible mineral.
- The JSON reports the tested triangle pairs, nearest hand vertex to each contact surface, arm lengths before and after posing, projected guide marks and camera. Measure contacts even when no triangles cross. Watch for gaps in the side views. A low landmark error can coexist with a poor grip.

The check covers selected upper-body and principal prop triangles at a single pose. It excludes hidden lower-body and chair contact, strand self-intersections, secondary trim and the added small desk details. The pilot models and new coat sleeve are still imperfect matches to the painting. The exterior and lamp materials remain simplified. The short demonstration below uses the recorded jaw envelope. The remaining dialogue and detailed lip shapes still need work.

## From the fitted turn to the production cut

Use the same van and cast paths as above. The development branch holds the offline fitting tools. Run from that checkout. Choose a fresh study output and leave the original comparison untouched.

```sh
node scripts/play/beckford-fit-turn/film.mjs "$van" "$cast" "$work/insert" "$work/cache" 2 insert
node --test tests/beckford-fit-*.test.mjs
```

1. Check both image guides and the neutral cast, then keep the fitted body positions and arm lengths. Reproject the geometry at 1.38 times the original focal length aimed at (−.049, 1.012, −.104) metres. The stone, glass, eyes, material masks and hair all share this view.
2. Check the line against the recording. Here the demonstration occupies seconds 3.89 to 6.33. Sample the 20 Hz voice envelope with a short anticipatory filter before moving the pivoted jaw, teeth, lower gum and beard. A changed take requires retiming. The volume envelope cannot convey precise consonants.
3. Review the native 1672 × 940 film, the hand and eye coverage, the luminance changes in motion.json and the contact tests. Keep 61 poses. The insert runs at 25 fps to fit the speech. The original one-second 60 Hz study remains separately reproducible.
4. After visual review, copy beckford-turn.mp4 into assets/cast. Run tests/beckford-screening.test.mjs and the two [browser visits](BECKFORD-VISIT.md). Check Replay, interruption, wide screens and short landscape screens. A decoder or timing failure must leave the controls usable.
