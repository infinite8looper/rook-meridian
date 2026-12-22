# Slate · Receiving deck three

[Compare the six-second pose](http://127.0.0.1:9222/slate/) · [Painted guide](reference/slate-custody/trolley.png) · [27 landmarks](reference/slate-custody/trolley.json) · [Prompt](reference/slate-custody/trolley-prompt.txt)

The medic moves Ashby’s sealed rescue pod through Slate. Port watch is on picture left. The guard walks on picture right. Ashby stays inside the closed pod. The isolated study uses three fitted people. These crew rigs are offline studies. For the playable cameras, start with [the handoff review](#review-the-handoff-that-players-see).

## Offline crew checks

[Inspect the earlier tracking shot](http://127.0.0.1:9222/slate/live/) · [Rebuild the matched shots](../scripts/play/slate-fit-live.mjs) · [Review the separate fitted walk](reference/slate-custody/stride/README.md)

Follow the medic from the push bar to the valve and back. The new bar clears the end cap and the brake cable moves with the rail. Look closely at withdrawal around 15.317 s, where a fingertip previously passed through the fitting. A second camera exposes the hub, fork, wheel and grip positions.

The 60 Hz sweep covers 1,156 poses of all three study actors. The regression measures both arms and legs and the 15 individually articulated segments of the working glove from transformed endpoints. The remaining gloves are rigid. These tests leave the shape of the older cast, cloth and shoulder transitions open for review. Regenerate the historical isolated study using the source snapshot in the linked rebuild recipe.

## Reference choice

The [receiving deck painting](../assets/art/slate-receiving-deck.webp) features Rook and Kade exchanging a key with the pod far behind them. The six-second trolley preview looks toward the ward from behind the medic. It has no foreground key exchange. Use this camera and the actual workers to make a new painting for this time.

1. Restore the Chapter 1 handoff in a private game VM. Use the same parked ship, model 45, as the trolley preview. The six-second cart has travelled 4.204928 metres. Render the unmodified shot with DeckRaster at 1280 × 720 without overlays.
2. Make a vertical montage of the three original `body.png` references from `docs/art-reference/hearth`. From top to bottom use `medic-01`, `port-watch-01`, `guard-01`. ImageMagick geometry was `660x+1+1` with tile `1x`. Give imagegen the original render and then the sheet with the saved prompt.
3. Mark each visible joint centre and hardware landmark at 1672 × 941. Omit the medic's hidden hands and obscured watch legs from the camera solve. Check contact in model space separately. The painting is only used to guide the fit and review.
4. Load the three independent 08 standing exports through their own audited loaders. Apply each person's calibrated pigments before deformation. Together these provide 4,862,085 indexed triangles, excluding separate gripping gloves. The medic’s neutral linen joined her sleeves to the shirt. Recut its armholes using her measured section tables, keep her cuffs and badge, and bind the sleeves independently.
5. Fit legs to sole height after heel and toe rotation. Carry the hips toward the supporting leg and rotate the chest in opposition. The escorts can swing their hands. The medic’s wrists follow the bar. Each of her gloves wraps four fingers and an opposing thumb around the knurled grip. Fit a regularized camera offset without changing the lens independently for each person.
6. Check [the side](http://127.0.0.1:9222/slate/side.png), [both grips](http://127.0.0.1:9222/slate/grips.png) and [the escorts](http://127.0.0.1:9222/slate/escort.png). On the comparison page switch between Original and Fitted, choose Inspect crew and use Show positions. Amber rings show the painted points, cyan rings show the projected models.

## Reproduce from the checkout

Use Node 22 and FFmpeg. Restore the individual standing studies using [the cast desk](NEUTRAL-CAST.md) if the neutral archive is absent. The commands keep caches and diagnostic captures outside the repository.

~~~sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
site="$HOME/Library/Application Support/Rook Meridian/Hearth"
cache="$HOME/Library/Caches/Rook Meridian/slate"
page="$site/slate"
for actor in medic port-watch guard
do
  node --max-old-space-size=5300 scripts/play/slate-fit-bake.mjs "$reviews" "$cache" "$actor"
done
node --max-old-space-size=5500 scripts/play/slate-fit-review.mjs "$cache" "$page" --supersample
node scripts/play/slate-fit-sweep.mjs "$cache" "$page/sweep.json" 30
node --max-old-space-size=5400 scripts/play/slate-fit-angles.mjs "$cache" "$page"
node --test tests/slate-fit-crew.test.mjs
# Only if the local Hearth server is down
server="$PWD/scripts/previews/static-server.mjs"
(cd "$site" && node "$server" 9222)
~~~

## What was checked

- The [27-point comparison](http://127.0.0.1:9222/slate/marks.json) measured 33.15 px root mean square error for the game frame, 27.22 px with the new people and remounted hardware under the game camera, then 15.67 px with the camera fit. Both review images are rendered at 3344 × 1882 and resolved to the guide size. The figures describe registration to the painting, not visual acceptance.
- The first glove test missed a serious intersection. The stock bar centre was 1.36 m behind the cart origin. The pod reached 1.443 m behind it. An opposite-side view showed the grips inside the end cap. Slope the posts from their original bases, move the bar 232 mm aft and widen each handle centre from 230 to 313 mm off axis. The closed shell now clears the bar by 94.74 mm along the aisle. The gloved fingers clear the pod by 74.36 mm and the separate valve by 28.62 mm.
- The [334 samples](http://127.0.0.1:9222/slate/sweep.json) cover the push from 0 through 11.1 s at 30 Hz. The nearest sampled vertex on each digit stays about 0.22 mm outside the 54 mm radial envelope. The surface is faceted so grip contact still needs close visual review. Each person retains one supporting boot. Segment lengths varied by less than 0.001 mm. The nearer wrist of the watch officer stays at least 2.29 m ahead of the bar even when his legs overlap the rail in projection.
- The floor receives the projected boots and caster footprints on a 48 samples per metre light map. The deferred light pass uses camera depth, virtual lamp reflections on the floor, two additional maintenance lights beneath the hull and a thin moving vapour bank over the port drain. This is an offline lighting approximation. The hull, bay fixtures, pod materials and reflected silhouettes need more detail. Inspect the projected shadows throughout motion.

The study ends before the valve reach. The relocated bar changes the release, reach and return geometry. Fit those poses independently before considering any game integration. Also check glove cuff closure, the escorts’ helmet turns, knee speed, standing boot slip, and their correspondence to a second painted key.

## Review the handoff that players see

Use [Foundry](http://127.0.0.1:9222/handoffs/review-starts.html?start=homeward), [Slate receiving deck](http://127.0.0.1:9222/handoffs/review-starts.html?start=slatedeck) or [the signed receipt](http://127.0.0.1:9222/handoffs/review-starts.html?start=slatesign) on the review Mac. Press the highlighted button. The two additional starts show the independent work available after each handoff. Each rehearsal uses disposable saves. Reloading the chooser resets it.

Build a new rehearsal from the checkout with Node 22. Use a fresh directory outside the repository. Run the frame check with Chrome and Playwright.

```sh
work=$(mktemp -d "${TMPDIR:-/tmp}/rook-handoffs.XXXXXX")
node scripts/build.mjs --output "$work/site"
node scripts/play/review-opening.mjs "$work/site" --handoffs
uv run --with playwright python scripts/play/handoff-frames.py "$work/site" "$work/frames"
```

Keep the frames you need for comparison, then retire the disposable site and any superseded captures. Only use the private review launcher locally.

The pilots advance through the real landing and settlement handlers with assisted flight progress. The test transfers the last autosave from the private launcher into a fresh game document in the same temporary Chrome profile. It checks the interrupted caption, camera shot index, payment, chapter and rank, then skips to the station. It runs muted.

- **Foundry** has nine possible radio calls followed by three closing lines. Listen for Lena’s name. On the test pilot, interrupt Rook’s question about the recorder. Check the station approach before and after Continue. It used to skip directly to Dispatch. The new save restarts that sentence at the same point in the tracking shot.
- **Slate** in this rehearsal has three deck cues and fourteen receipt cues. Compare the wide shot with the cuts at 12.65 and 15.05 seconds, then check 18 seconds and the first receipt. The meter follows its own clock. The number of earlier calls depends on what the pilot already heard.
- **Signing** should pay once. In the test pilot with no advance, credits rise from 2,300 to 8,900 on Kade’s signature and stay there through Continue and Skip. A pilot who already received an advance gets the balance.

## Match the signing insert

The [earlier briefing](../assets/art/hearth-customs-key.webp) establishes the nick beside the clasp. The [wide shot](../assets/art/slate-receiving-deck.webp) establishes the brass key and orange capsule. During the pressure check, watch the return needle cross the enamel scale. The panel, retaining screws, hose, fasteners and light move with the trolley. The three signing lines cut to the case on the bench, then back to Kade for her line about Ward.

1. Compare the [opening study](../assets/art/slate-customs-case.webp) and [camera endpoint](reference/slate-custody/deposit.webp). Keep the [empty workbench](../assets/art/slate-bench.webp) separate so wide screens can show more of the bench. The ImageGen records cover the [case](reference/slate-custody/customs-case.json), [closer view](reference/slate-custody/deposit.json) and [bench](reference/slate-custody/bench.json).
2. Run `uv run --with scipy python docs/reference/slate-custody/fit-case.py`. The first fit uses ten measured points including virtual intersections at the curved corners. The second uses thirteen paired landmarks at a fixed focal length. The opening fit has a weighted coordinate RMS error of 3.4 pixels. The closer view has a coordinate RMS error of 6.5 pixels. These measure the calibration against the 1,671 and 1,672 pixel wide references. They say nothing about expression, timing or overall resemblance.
3. Inspect [the case model](../src/custody-case.js). Each unit is 20 mm. Project the first study onto the physical shell, clasp, hinge sleeves, lining and brass key. Check that the bow has a through hole, the cut teeth clear one another, and the hinge strap hides the table between the pins. The camera travels between the two fitted views. The second reference guides the fit and stays out of the runtime. The bench receives its own projected contact shadows. WebGL adds moving highlights to the metal.
4. Inspect the three readouts in the frame check. The game draws the display on the tilted glass and reads the saved settlement. Check the bonus against the bounty, then compare the net deposit with the actual change in credits. A pilot with a 5,410 cr warrant, 800 cr escort bonus, 1,250 cr advance and 650 cr prior payment receives 4,310 cr. Run `node --test tests/custody-receipt.test.mjs tests/slate-*.test.mjs` to check both old and current saves, skip paths, the display and the pressure assembly.
5. Compare the desktop close-up with a landscape phone. Read the upper line and check where the lower edge of the brass ring sits relative to the captions. Also review with reduced motion and with WebGL disabled. Rebuild the handoff launcher after changing source. Keep the comparison frames from the latest build separate from earlier captures.

The wide views still use the artwork. Kade placing the case on the bench happens between shots. The old crew and hand studies remain disabled in the live handoff.
