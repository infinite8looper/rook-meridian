# Hair for the Rook Meridian cast

**First experiment — show the same neutral portrait with one and four samples per pixel.** Keep the cameras, haircut, skin and lighting fixed. Compare the temple against the visible ear, the fringe against the forehead and the outer curls against the background. This isolates a large sampling problem before anyone spends time adding fibres. Then refine the shape of the locks and test lighting along their curves.

This is a research note and a proposed workflow. The two test subjects are [Nami Kade](art-reference/hearth/kade-01/face.png) and [Olin Marr](art-reference/hearth/marr-01/face.png). Continue the [neutral fitting process](CAST-FITTING-GUIDE.md) for each person. Leave posing, hair motion and game replacement until Jeremy approves that person's neutral study.

## First lighting trial

[Compare Marr 07](http://127.0.0.1:9106/check.html#locks) with 06 at the same sampling rate. [The fitting log](MARR-FITTING.md) records the result. We gave each fibre its own surface ID and reconstructed tangents from its centreline at the visible 3D point. That keeps the older renderer usable. The four isolated pigment charts improved the colour comparison after the first lighting trial made the curls look metallic. The right three-quarter contour and fine edge coverage still need work. Evaluate each cut on its own before adapting the method to other people.

## Tied curls and contact

[Senet 03](SENET-FITTING.md#portrait-03) tests the same sampling and lighting with her own hairline, growth directions and four hair pigment regions. [Compare the layers](http://127.0.0.1:9108/check.html#layers). For a high tie, seat the two masses separately and check where they meet at rear oblique angles. A coil with a convincing front view can collapse to a spike in profile. Rotate its plane and check the silhouette again. Compute contact shadow from the visible mass in rest space so it disappears with the layer. Test fast preview and settled rendering separately.

## Standing and portrait cross-check

[Senet 07](http://127.0.0.1:9112/check.html#hair) shows the painting and three renders of the same 3D curls. The [audit](art-reference/hearth/senet-standing-07.json) counts **all** visible hair in each 212 × 154 crop. It divides summed absolute coverage error by visible hair area in the 16-sample reference. Four samples per pixel cut that error by 65.2% at the forehead, 63.7% and 63.2% at the temples and 62.9% at the high tie relative to one sample. The viewer uses four samples at rest on canvases up to 1.5 million pixels unless the outline or fast option is enabled.

Changing the cut gave a different result. Thick groups of hanging curls flared sideways. After testing them in both profiles and from behind, we kept a lighter set of 104 outer fibres rooted in the existing tie. In the viewer, switch **Outer curls** off to check the tighter silhouette. All eight standing head crops gained overlap, while five close portraits lost some. Preserve the choice for review. These are offline tests. Measure frame time and memory on the target mobile and desktop devices before choosing how much of the groom to carry into play.

## What the current renderer can see

[The neutral rasterizer](../scripts/play/tailor-render.mjs) tests the pixel centre, culls back faces and saves one winning depth, mesh ID and rest position for the finish function. A narrow ribbon can cover a third of a pixel and contribute either all its colour or none. Blurring the winning colour afterwards cannot recover the hair or skin that lost that test.

I measured the immutable [Kade 19](art-reference/hearth/kade-19-audit.json) and [Marr 03](art-reference/hearth/marr-03-audit.json) exports. Their hair layers contained **452,608 triangles in 2,337 meshes** and **61,736 in seven meshes**, respectively, including Marr's brows and moustache. These counts describe workbook geometry. Game draw calls depend on batching. The following test isolates the visible fine edges within those layers.

| Study and fine detail | Portrait | Partially covered pixels / all touched | Error at 1 sample | Error at 4 samples |
| --- | --- | ---: | ---: | ---: |
| Kade flyaways | Front | 18,544 / 18,652 | 0.975 | 0.393 |
| | Profile 3 | 9,501 / 9,627 | 0.980 | 0.413 |
| | Profile 5 | 9,358 / 9,549 | 0.892 | 0.342 |
| Marr temple and nape wisps | Front | 1,534 / 1,654 | 0.563 | 0.191 |
| | Profile 3 | 1,842 / 2,279 | 0.404 | 0.139 |
| | Profile 5 | 1,813 / 2,220 | 0.403 | 0.147 |

**How to reproduce.** Match the SHA-256 of each local review's `index.html` to the linked audit's `page`. Read the model, cameras and palette as in [cast-audit.mjs](../scripts/play/cast-audit.mjs). Use the matching `shadeConstruction` with **all meshes** at `face-1`, `face-3` and `face-5`. For each scale 1, 2 and 4, multiply both coordinates from `project(v,p)` and both raster dimensions by that scale. Keep depth unchanged. In the finish callback, count a sample only if depth is nonzero and the winning mesh name starts with `Kade flyaway ` or contains `wisps` for Marr. Average each square block of samples to get coverage C at 512 × 512. The 4 × 4 grid supplies reference R. Count pixels with 0 < R < 1 and R > 0. Error is Σ|C − R| / ΣR over the entire crop.

Kade's front view had almost equal total coverage at one and sixteen samples (5,743 vs 5,768.25 pixel equivalents), but the local distribution changed sharply. Four samples reduced error by 60% for Kade and 66% for Marr there. This measures raster sampling only. It cannot tell whether a flyaway belongs there, whether it contrasts with the hair underneath or how good the final colour looks. The 16-sample grid is itself an approximation.

### Compare the frozen portraits

[Open the local hair comparison](http://127.0.0.1:9102/). It uses the actual Kade 19 and Marr 03 workbooks. For this second test we count **all visible hair** in six fixed 212 × 154 crops, including the moustache. We compare the sum of absolute coverage differences against a 16-sample grid. Moving from one to four samples reduced that error by 57.8–62.4% across the three Kade crops and 64.5–67.7% across the three Marr crops. These percentages describe raster coverage. They do not measure a match to the art.

The sweep across Kade's temple benefits visibly. Marr's hard upper lip outline persists at 16 samples, so revise the underlying support and feather the hairs. Inspect Kade's remaining gaps, the strand ends crossing the ear and the rigid nape edge separately. The colour render uses the shader's existing pixel-sized contact shadows, which change radius with density. Keep the next in-viewer test at fixed screen-space radii.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
dest=$(mktemp -d)
node scripts/play/review-hair.mjs "$reviews" "$dest/index.html"
node --test tests/hair-coverage.test.mjs
python3 -m http.server 9102 --bind 127.0.0.1 --directory "$dest"
~~~

The script verifies the frozen pages and the original sheet hashes, then renders every crop at all three densities. See [the generator](../scripts/play/review-hair.mjs) and [the coverage calculation](../scripts/play/hair-coverage.mjs). It creates a new comparison page without editing either pin log.

### First build in the viewer

1. Add an optional 2 × 2 resolve for still portraits. Render **all overlapping surfaces** at the same sample offsets, run the material finish per sample, then average premultiplied colours in linear light and convert back for display. Four native-size passes at ±0.25 px on each axis preserve native screen-space contact radii in [Kade's finish](../scripts/play/kade-material.mjs). Accumulate one pass at a time. For responsive dragging, refresh the higher-quality result when the camera stops.
2. Preserve the native ID/depth pass for measurements, pins and compare overlays. [Kade's skinFit](../scripts/play/kade-edges.mjs) expects a 512 px crop and intentionally ignores isolated pixels. Record fine coverage separately. Keep a native render for every comparison. Include any new helpers in [exportStudy](../scripts/play/review-cast.mjs) and test the actual exported page offline.
3. Check both profiles with back-face culling visualized. If a ribbon disappears edge-on, curve its cross-section or close the visible underside. If its root floats, refit the root. More samples solve neither defect.

## Author each head in three scales

[Disney's hair pipeline](https://media.disneyanimation.com/uploads/production/publication_asset/121/asset/hairPipeline.pdf) organizes roots into scalp regions, shapes clump volumes around centre curves and fills them with finer guides. Borrow that authoring order. The small browser renderer only needs the resulting geometry and shading data.

- **Volume and hairline.** Trace the outer mass, exposed scalp, part, sideburns and nape in the person's own six portraits and rear views. Set the opaque bed slightly inside the dense mass. Leave real gaps at the part and ears. Test the bare head independently. For a shaved head or thinning region, retain the visible skin and model the observed coverage directly.
- **Locks.** Store each guide's region, stable ID, root triangle and barycentric weights, rest-space curve, cross-section, taper and pigment. Use separate regions across a part or beard boundary. Interpolate only within a region. Check anchors after final fitting and rounding. A stable ID lets an artist revise one lock without rerolling its neighbours.
- **Fine hairs.** Add smaller groups following the parent curve, then a few independent tips where the reference breaks the outline. Vary start, length, separation and pigment coherently along a fibre. Use seeded variation within a measured region. Share the builders and diagnostics across the cast. Each actor supplies their own guides, density, silhouette, asymmetry, colour and hairline.

### Two different cuts

**Kade.** In the front sheet her long fringe sweeps toward the viewer's left. The opposite temple reveals much more ear. Preserve the long warm arcs over darker roots, the short wisps in front of the ear and the uneven taper above the collar. [Temple guides](../scripts/play/kade-temples.mjs) and [flyaways](../scripts/play/kade-flyaways.mjs) already define those scales. Compare bed alone, then locks, then flyaways. Where the temple still looks angular, withdraw the solid edge first and add short, low-contrast baby hairs emerging at shallow angles from distinct roots. Keep the opening under the sideburn and the stud visible where painted. Check both sides after the final [crop displacement](../scripts/play/kade-registration.mjs).

**Marr.** The profile shows a silver fan over the ear that blends into much darker curls at the back. The front has overlapping uneven loops and no strong part. Keep [the sealed curl bed and curved locks](../scripts/play/marr-anatomy-hair.mjs). Trace the prominent arcs above the brow and at the crown first. Use clustered smaller coils near the temples and vary pitch, height and spacing between groups to hide the generator's horizontal rows. Curl followers should turn with the same parent. Let some tips tuck back into neighbouring curls. Use [the temple and crown swatches](../scripts/play/marr-material.mjs) to set the local proportion of silver fibres, then assign pigment along each fibre. A silver strand should stay silver in shadow. A lamp highlight should move.

**Facial hair.** Marr's dark moustache divides under the nose, fans down and out, and projects in profile. Preserve its lip clearance and the small face marks beside it. Keep brow roots on the orbital surface, with short upright hairs medially and flatter tails laterally. Inspect both sides independently. Use the existing skin-depth bands as support, break their edges with tapered hairs and remove any duplicated painted brows underneath. For other people, fit a beard's cheek, chin, jaw and neck regions separately. Use sparse directional stubble close to skin, then a fitted mass and projecting tufts only where the reference shows length. Keep Marr's chin lightly stubbled.

**Optional tools.** The current Node generators and original sheets suffice. For manual grooming, [Blender's Interpolate Hair Curves](https://docs.blender.org/manual/en/5.1/modeling/geometry_nodes/hair/generation/interpolate_hair_curves.html) supports guide interpolation on a UV-mapped surface with density masks. Export original curves and attachment data. Record ownership and licence alongside each input. Keep third-party sample grooms, demo textures and tool code out of the game.

## Make light follow the hair

[Marschner and colleagues](https://www.cs.cornell.edu/~srm/publications/SG03-hair-abstract.html) measured multiple highlights and directional scattering from hair fibres. [Scheuermann's real-time approximation](https://history.siggraph.org/wp-content/uploads/2022/12/2004-Talks-Scheuermann_Practical-Real-Time-Hair-Rendering-and-Shading.pdf) shifts two specular responses in opposite directions along a strand. Start with one broad, restrained response. Add a weaker pigment-tinted second response only if the light sweep benefits.

- Export root-to-tip tangents from adjacent curve points. Interpolate them with the same perspective weights as position and normalize. Pass the view and light vectors in that same frame. Today's finish receives a normal-based brightness and a position. Neither determines curl direction.
- For a simple prototype let T be the tangent, N the outward lock normal, H the normalized sum of directions toward the lamp and eye. Use `U = normalize(T + shift * N)` and `pow(max(0, 1 - dot(U,H)^2), exponent / 2)` as the highlight shape. Guard a zero half-vector. Modulate by lamp visibility and strength. Keep tangent orientation consistent across mirrored strips. Use this approximation for visual comparison only.
- Keep pigment and root occlusion fixed in rest space. Darken recesses between clumps and soften contact on skin. Reduce baked glints and Kade's position-based sine sheen before adding dynamic highlights. Fade hair-specific shadows when hair is hidden. Compare a fixed camera with the key on either side and behind. Reject a bright stationary band, a glowing dark side or a second highlight painted across the original one.

## After neutral approval

[The game head builder](../src/landmarks.js) already makes scalp geometry and assigns special hair tags. [WebGL](../src/renderer.js) and [software playback](../src/deck-raster.js) each handle culling, portrait light and head motion. The workbook is a separate renderer. Port one approved head into a private comparison first. Convert the 1743 mm fitting frame once using the actor's stature and head pivot. The exported OBJ already includes stature scaling. Verify the ear and brow positions before attaching hair.

| Projected head size | Proposed representation |
| --- | --- |
| Close dialogue | Opaque fitted bed, curved silhouette locks, selected fine ribbons and directional sheen |
| Across the counter | Fewer curved locks, interior fibre detail baked into the bed, distinct brows and moustache |
| Background resident | Simplified opaque silhouette and pigment with the same part, grey regions and facial hair outline |

Choose switches by measured on-screen head height. Use separate enter and exit thresholds to avoid toggling. Batch by material, cache once per actor and retain an opaque software version. Keep short hair fixed to the skull, including low nape tips. Bind eyebrows and moustache to the same facial deformation as their roots, chin hair to the jaw. Only consider secondary motion for visibly loose long locks after reviewing speech and turns.

[Unreal's groom documentation](https://dev.epicgames.com/documentation/en-us/unreal-engine/setting-up-cards-and-meshes-for-grooms-in-unreal-engine) describes meshes and cards at different detail levels with optional coverage and tangent textures. Try cards (textured strips carrying several fibres) only if profiling justifies them. Trim empty margins, pad colours with matching hair and test masked coverage before writing depth. A stack of blended sheets risks sorting errors and excess pixel work. For this WebGL 1 path use [power-of-two mipmapped atlases](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/Tutorial/Using_textures_in_WebGL) and [preserve alpha-test coverage across mip levels](https://www.ludicon.com/castano/blog/articles/computing-alpha-mipmaps/). Check the actual multisample count before trying [alpha to coverage](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/Constants). Keep a fallback for single-sample targets.

[The static build](../scripts/build.mjs) copies assets and bundles entry scripts. Package only compact per-person game data under relative paths. Load room-specific detail on demand. Keep source sheets, OBJ files and review HTML outside the deployable assets.

## Review before extending the workflow

- **Shape and identity.** Compare all 14 registered views, including the six portrait pairs at native resolution and overlays at 0%, 50% and 100%. Record mean absolute hairline error and worst signed offset, missed samples, exposed ear area and outer contour misses per side. Inspect intermediate yaw angles every 15° against light and dark backgrounds. Show plain geometry, hair off and textured versions. Keep the original cameras and note any angle used in fitting.
- **Coverage and light.** Repeat the sampling test and shift the camera by quarter-pixel increments. Inspect for flashing tips, detached arcs, repeated coils, grey fringes and missing negative space. Use marker colours in the atlas padding test. Require zero foreign material samples. Check both the forehead and upper lip with hair hidden. Keep independent reference comparisons alongside every metric.
- **Game checks after approval.** Compare the same four-second booth shot, the counter and a populated wide view with hair enabled and disabled. Record head pixel height, triangle and draw counts, downloaded bytes, decoded texture memory, median and 95th-percentile frame times and first-load stalls. Test WebGL and software at matched resolution, then physical iPhone and Android hardware. Check for popping at detail changes, lip penetration, brow drift, double lighting and collar clipping. No device performance or visual approval is claimed here.
