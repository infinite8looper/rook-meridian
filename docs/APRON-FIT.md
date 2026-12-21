# Hearth arrivals · Footboard

[Compare the 26-second frame](http://127.0.0.1:9222/apron/crew/index.html) · [Watch the walk](http://127.0.0.1:9222/apron/crew/walk.mp4) · [Painted guide](reference/hearth-apron/footboard.png) · [13 marks](reference/hearth-apron/footboard.json) · [Exact image prompt](reference/hearth-apron/footboard-prompt.txt)

This is a **separate 3D study** for the trolley tracking shot. The local review switches between original and revised 3D captures at the same scene time. Select **Inspect grips and pillow** for a closer view. The painting only enters the review page and manual measurement process. The game still uses its existing cast.

## Cast and shot

At 26 seconds Kez warns the crew that Silas’s boot catches the footboard. This is the first spoken line on the moving shot. The game tracks the trolley from 21 seconds until the cut at 43. The earlier wide shot establishes the rescue boat, supplies, apron, ward doors, family crossing and relief crew.

| Person | Source and use in this shot | Next comparison |
| --- | --- | --- |
| Silas Lonner | The head, beard, hair and eye surfaces come from patient-standing-08. His occiput rests on the pillow. The blanket hides the body. | Fit eyelids and neck to the profile. Inspect the back of the head from behind the handrail and model the torso, arms and breathing under the cover. |
| Porter | Rear rescuer on picture left, pushing. Her porter-standing-08 head, fitted jacket, cargo trousers and boots follow her own measured limb lengths. | Cross-check the painted bun against her shorter standing cut. Inspect the cuff, thumb, elbow and toe roll. |
| Orderly | Front rescuer on picture right, steering from ahead. His orderly-standing-08 jacket has separate sleeve panels cut from his measured pattern. | Verify the sleeve-to-shoulder line and the backward reach while steering. |
| Elias Rook | Walking behind the trolley. The study retains his original arrival rig. | Retarget Rook 17 walking with an unbanded wrist. Check the cut into the admission desk. |
| Kez, Sima Ilyan, father and daughter | The game computes all four even when outside the frame. The independent painting omits Kez at the right edge. | Fit each distinct standing model. Keep the child at her own stature and verify the family’s hand contact while moving. |

The [existing Kez painting](../assets/art/hearth-kez-arrival.webp) and [apron aftermath](../assets/art/hearth-apron-aftermath.webp) depict different moments. They do not determine the trolley camera. The new guide uses the original 26-second frame at 840 px wide and a vertical contact sheet of the full-body neutral references in order, porter, orderly, patient. The sheet used the body.png files in docs/art-reference/hearth/{porter,orderly,patient}-01 with ImageMagick montage geometry 666x+1+1 and tile 1x. Hold on to the original reference and regenerate fresh renders for new comparisons.

## Reproduce

Use Node 22 and FFmpeg from the checkout root. Follow the patient, porter and orderly standing recipes in [the cast desk](NEUTRAL-CAST.md) if the review archive is missing. The archive supplies the full model and calibrated material maps.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
site="$HOME/Library/Application Support/Rook Meridian/Hearth"
cache="$HOME/Library/Caches/Rook Meridian/apron"
page="$site/apron/crew"
for actor in porter orderly
do
  node --max-old-space-size=5200 scripts/play/apron-bake.mjs "$reviews" "$cache" "$actor"
done
node --max-old-space-size=5500 scripts/play/apron-review.mjs "$reviews/patient-standing-08" "$page" --crew="$cache" --supersample
node scripts/play/apron-sweep.mjs "$page/sweep.json" 10 "$cache"
node scripts/play/apron-strides.mjs "$cache" "$page"
node scripts/play/apron-sequence.mjs "$reviews/patient-standing-08" "$cache" "$page" 2
node --test tests/apron-fit.test.mjs
# If the local Hearth server is down
server="$PWD/scripts/previews/static-server.mjs"
(cd "$site" && node "$server" 9222)
~~~

Set the last number on the sequence command to the desired parallel worker count. One worker is sufficient. The captured example used six workers on a 96 GB machine. The script removes the raw frames from its private cache after encoding. It checks for all eight people on each game frame.

To compare the [earlier grip-only study](http://127.0.0.1:9222/apron/index.html), run the review command without the crew option into a separate folder. Keep all generated caches and review captures outside the repository. The local HTML comes from scripts/play/apron-review.html.in.

The game VM submits real arrival geometry, the capital sky crop and game textures to DeckRaster. Supersampling rasterizes both views at 3344 × 1882 before resolving them to the 1672 × 941 guide. The offline capture omits dynamic sky compositing and additive effects. It requires no save and never writes to the production mesh cache.

## Worker fit

- Keep each cast member's face, materials, garment layers, hardware and boots. Sample the calibrated material pass in the standing frame before applying any joint deformation. Exclude duplicate inner lining and replace the relaxed hand with the new gripping glove. The two standing pages use different export formats. Rebuild both binary caches whenever either standing review changes.
- The first moving orderly showed a fan of triangles between his torso and elbows. His neutral linen surface joins the sleeves to the chest where they touch in the standing pose. Resample his own arm and trunk sections into three independent panels and refit his standing collar and cuff seams. This is a local pattern adjustment for the walking study.
- Use distance along the actual trolley path to drive each worker's own stride and stance phase. Find the lowest boot vertex after heel and toe rotation. Fit hip height to the available leg lengths. Constrain the lean before solving elbow and knee locations with two-segment inverse kinematics. The 10 Hz sweep reports the greatest sampled segment-length change and frames with both boots off the ground. These checks do not measure sole sliding or gait timing against human footage.
- Project each fitted worker's vertices along the light direction onto the hall's world-space light map. Include the floor under the trolley and caster contact points. The map receives an approximation of the shadows without changing the actor textures.
- Inspect the [profile](http://127.0.0.1:9222/apron/crew/profile.png), [reverse angle](http://127.0.0.1:9222/apron/crew/reverse.png), [overhead](http://127.0.0.1:9222/apron/crew/plan.png) and [low view](http://127.0.0.1:9222/apron/crew/trailing.png). These are diagnostics at different times. They hide the patient's head and other cast to expose the working space. The [clearance log](http://127.0.0.1:9222/apron/crew/strides.json) tests whether each worker and glove stays entirely beyond the blanket's ends. The rail, handles, head and pillow require separate checks.

## Captured result and open work

The fitted camera reduced 13-point root mean square error from 62.75 to 29.08 px at 1672 × 941. The four diagnostic times showed a minimum longitudinal gap of 52.94 mm between the orderly and the blanket. The arm overlaps the blanket in projection. Compare the reverse and overhead views before moving it away from the handle. The 220-sample walk scan detected no simultaneous loss of foot support and less than 0.001 mm of segment-length variation.

The review video uses 24 distinct samples from the same primary camera between 26 and 27.5 seconds. Each is rasterized from the complete scene at 1280 × 720. The silent clip plays at 16 fps for inspection. The moving background cuts when it repeats. Step through the frames to inspect contact. This does not test real-time browser performance.

Next, commission a second painted pose with one foot mid-swing. Check whether the leading orderly’s backward reach, the porter’s arms and both workers’ knee flexion line up at that independent time. Verify heel roll, stance slip and weight transfer through the full walk. Improve trolley metalwork, caster assemblies and belt detail in a separate material pass. Finish Rook and other visible cast before considering integration.

## Evidence and limits

- Use one camera offset throughout the shot. Fit eye position relative to the trolley, yaw, pitch and vertical field of view by least squares against 13 marks. The camera displacement prior prevents unconstrained zoom. The head centres are approximate anatomical guides. The hand targets are the physical centres of the grips. The rear foot-end wheel is hidden. The reported pixel residual is a fit to this guide. A second painted pose is still needed for independent validation.
- Retain the actual 34 mm radius grips. Derive the wrist positions from each handle and solve each arm from its measured bone lengths. Wind four fingers and an opposing thumb around each handle. The original glove vertices penetrate the grips by about 31–33 mm. Across 220 samples at 10 Hz throughout the shot, the revised nearest vertex of every digit is approximately 0.16 mm outside the grip. These are vertex distances to analytic cylinders. They do not establish triangle collision freedom or natural wrist motion. Inspect from below and check the glove-to-cuff transition before shipping.
- Fit the pillow and head in the same coordinate system. Preserve the skull and displace eligible hair ends as they approach the pillow. The reported clearance checks the lowest skin point over the supported centre against the pillow top. This does not measure all contact with the raised edge of the blanket.
- Keep the original mattress and pillow. The blanket now follows continuous shoulder, waist, hip and boot contours with leg separation, gathered folds and a belt with a curved buckle. The first fit stretched the last section across the scene through a rounding error at the endpoint. The regression test now bounds the whole mesh. Still check the hem and restraint from below.
- The garment colours, wall lighting, floor reflections, trolley hardware, arm posture, gait and framing differ from the guide. The previous motor-pool approval does not transfer to this shot. Keep this frame separate until the high-detail walking cast and the other keyframes have been fitted.
