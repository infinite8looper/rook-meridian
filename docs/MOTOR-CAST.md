# Dressed cast in the Hearth motor pool

[Review the actual handover](http://127.0.0.1:9220/#bench) · [Camera guide](WAYLARK-FIT.md) · [Bench](HEARTH-BENCH-FIT.md) · [Runtime](../src/motor-cast.js)

Reload an open desk after a revision. **Portraits** and **Fitter** use closer inspection cameras. **Offer**, **Pass**, **Receipt**, **Grip** and **Release** follow the normal bench and tag cameras. **Clerk** uses the story branch where Kade is absent. A review uses the game scripts, pose solver, actor files and software renderer. The artwork at left is the goal for the room. The figures and props at right are geometry submitted by the game.

| Person | Neutral revision | Runtime triangles |
|---|---:|---:|
| Rook | 17 | 164,091 |
| Kade | 19 | 122,728 |
| Clerk | 08 | 45,878 |
| Fitter | 08 | 57,241 |

## Making another revision

1. Use the expansion checkout with the offline fitting scripts, Node 22, FFmpeg and the matching local review directories. Keep original study hashes and each character’s individual measurements. The exporters use the final landmarks in the viewer because earlier joint sidecars can describe a different pose. Preserve the native axes, including positive X on the character’s right.
2. Sample the character’s own surface colours at the neutral vertices. For Rook, refine the face and hands on the existing surface before sampling. Keep the cuff boundary, skin, hair, nails, fasteners, liners and outer garments separate. Omit duplicate inner faces where the renderer draws both sides. Cluster vertices by layer and scale in millimetres. Check the inseams and sleeve backs before posing. The triangle index must fit in 16 bits for WebGL 1.
3. Build into a temporary directory first. Use the following to reproduce these files from the expansion branch on the review Mac.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
out="$(mktemp -d)"
node scripts/play/bake-motor-cast.mjs "$reviews" "$out" rook kade clerk fitter
for file in "$out"/*.bin; do cmp "$file" "assets/cast/$(basename "$file")"; done
~~~

4. For a new study update the revision, file name and expected hash together. Run the checks below. Rebuild a new desk and keep existing pin logs on their original archives.

~~~sh
node --test tests/motor-cast.test.mjs
ROOK_FIT_ART=1 node --test tests/airframe-review.test.mjs
npm run build:verify
node scripts/play/airframe-review.mjs "$reviews"
~~~

The game requests the four files on entering Hearth recruitment. A restored motor pool also requests them. A failed request falls back to the previous actor for that role. Browser and software renderers share a posed surface. The GPU path uses a fixed index buffer and updates the vertex buffer each frame. Software expands the corners and averages colours per face. Directional lighting, small curls and cloth grain can differ from the neutral study. Other game rooms retain their existing actors.

## Review limits

The hand tests sample the reach and release and look for intersections with the tag and the opposite hand. They do not certify continuous contact or finger pressure. Inspect Rook’s rolled cuff, Kade’s shoulder plates, the fingertips at the clasp, eye direction and the fitter’s stride. The cast has a jaw cue and a blink. Full facial speech, hand articulation and the leaned poses in the painting still need refinement. A simulated WebGL submission checks buffer reuse. Actual GPU lighting, device frame rates and the phone version need separate review.

## Local motion review

[Play the handover](http://127.0.0.1:9221/motor-pool.html) on the review machine. Use **Hands** to follow the tag, **Portraits** for the two pilots or **Fitter** for the longer cart move. The time slider stops playback. Use **Replay** and change the speed for a closer look. This is a silent take with a temporary pilot, independent of saved games. The pilot store is private to that page. Select **Compare & pin** to annotate the closest captured frame. Include the camera and time in a movement note.

To recreate it from the expansion checkout, choose a new empty local directory for the compiled game. The script adds a single local page, leaving the game bundle and original index untouched. To reproduce the exact main release, run the build step from that release in a clean worktree, then the last two steps from the expansion checkout.

~~~sh
site="$(mktemp -d)"
npm run build -- --output "$site"
node scripts/play/motor-pool-preview.mjs "$site"
server="$PWD/scripts/previews/static-server.mjs"
(cd "$site" && node "$server" 9221)
~~~
