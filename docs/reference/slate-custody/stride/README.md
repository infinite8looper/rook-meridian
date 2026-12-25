# Slate · Passing stride

[Local motion review](http://127.0.0.1:9222/slate/stride/) · [First pose and asset setup](../../../SLATE-FIT.md) · [Second painted key](passing.png) · [Prompt](passing-prompt.txt) · [Measured points](passing.json)

The medic pushes the sealed pod down the receiving deck. The port watch and guard keep pace on either side. This study covers 6.000–6.883 seconds of the existing scene. The 54 individual exposures run for 0.9 seconds at 60 fps. The camera resets at replay. The game still uses the existing crew.

## Generate a key, fit the motion, check contacts

1. Run the first pose recipe. Render the corrected crew and trolley at 6 + 10/60 seconds using `source.mjs`. Give Imagegen the [first guide](../trolley.png) and then that new 1280 × 720 blockout, with the saved prompt. The resulting guide is `passing.png`. Neither image becomes a texture or frame of the movie.
2. Measure the same 27 visible joint and hardware locations in the new guide at 1672 × 941. Each worker keeps the same fitted body and the camera keeps the first fit’s tracking offset. Fit one constant step phase per worker over both images. A changing phase would move a planted boot. Solve a small side shift at each key, interpolate the weight transfer with a cubic, then ease back to the gait. Resolve knees, elbows and grips every exposure. Both keys constrain the start of the walk. The opposite step extrapolates the distance-driven gait.
3. Ground the workers and trolley on the actual slab top at −10 mm. Find each boot’s lower convex outline in side view. Integrate heel and toe pivots over that outline. During swing the ankle interpolates between the two corrected endpoints. Keep the medic’s hands attached to the original fitted grips. For each caster, measure the lowest transformed vertex of the 18-sided tire, adjust the hub height and add a tight shadow there inside the wider wheel footprint.
4. Inspect both steps with the tracking camera and the fixed deck camera. Change speed, step with the arrows, or choose a reference or side view to seek. Check the left pass near frame 12, the transfer near 22, the right pass near 33 and the next transfer near 44. The near boot can hide the far one in profile. Compare against the rear view and the numerical checks.

## Rebuild

Run from the repository root with Node 22 and FFmpeg. Use the three cached individual casts from the first pose recipe. The example uses two render processes. Seven were used for this review on a 96 GB workstation.

~~~sh
cache="$HOME/Library/Caches/Rook Meridian/slate"
page="$HOME/Library/Application Support/Rook Meridian/Hearth/slate/stride"
scripts=scripts/play/slate-fit-stride
mkdir -p "$cache/stride" "$page"
node "$scripts/source.mjs" "$cache" "$cache/stride"
node "$scripts/audit.mjs" "$cache" "$page"
node "$scripts/sequence.mjs" "$cache" "$page" 2
node "$scripts/profile.mjs" "$cache" "$page"
node "$scripts/review.mjs" "$page"
node --test tests/slate-fit-*.test.mjs
~~~

## Observations

- The grounded gait measured 16.71 px and 14.14 px RMS across the first and passing guides before the step and weight fit. After that fit, the errors measured 16.22 px and 13.25 px. The largest remaining errors are the medic’s first left ankle at 41.86 px and the left wheel in the passing image at 39.48 px. The first static study reached 15.67 px with the earlier boot roll. The motion study keeps the physical foot constraint.
- All six boots show heel, flat, toe and swing phases in the [per-frame audit](http://127.0.0.1:9222/slate/stride/stride.json). At least one boot supports each worker at every sample. The audit reconstructs the rigid sole vertices below the ankle blend and measures the same vertex at both ends of each support interval. When the tread changes it keeps the larger endpoint excursion. The maximum measured fore-aft motion was 0.381 mm per frame for a supporting sole and 0.657 mm for a caster’s previous lowest vertex. Sole and caster support heights agreed with the prescribed lift and floor to within 0.001 mm.
- The trolley travelled 1.336 m. The four caster shadow troughs moved 1.344–1.365 m in the 48 samples/m receiver map. Their largest offset from the corresponding tire contact was 23.2 mm. These samples cover the actual wheel and trolley shadow layers before crew projection. Inspection of the final lit profiles is still important. Each digit’s closest sampled vertex stayed within 0.22 mm of the grip envelope and the glove kept at least 28.62 mm of longitudinal clearance to the valve.
- All nine Slate tests passed. Rerendering the first 3344 × 1882 pose with no gait callback and resolving to 1672 × 941 reproduced the original PNG byte for byte. FFmpeg decoded 54 unique 1280 × 720 frames. A separate local Chrome profile loaded both keys, all five side views, single-frame advance and video playback.
- The diagnostic camera makes the faceted wheels, blocky brackets, unfinished floor reflections and clothing seams especially obvious. The 720p clip also lacks the still’s supersampling. Assess these separately before integration. A new guide and separate wrist path are needed for the later valve release and regrip.
