# Wayfarer · The lookout’s lamp

The links run on the local game review server and use temporary pilots. Choose the highlighted start. A recording of a past flight cannot show what your ship does when you answer the lookout. Each start runs the flight simulation.

| Start | What to try |
| --- | --- |
| [The ticket](http://127.0.0.1:9222/wayfarer/review-starts.html?start=ice) or [the ladder](http://127.0.0.1:9222/wayfarer/review-starts.html?start=ladder) | Choose **Follow Kade through the ice** in Orders. Find the blue engine lights as the ship turns out of the ring. |
| [Challenge](http://127.0.0.1:9222/wayfarer/review-starts.html?start=hail) | Watch the four pairs close on the flight. Listen for Writ Seven’s demand before you engage. |
| [Warrant flight](http://127.0.0.1:9222/wayfarer/review-starts.html?start=battle) | Use **Track** in Orders, then hold **Fire bank** in Combat. On a keyboard, use N for the objective, F2 to track and J to fire. Retarget when a ship falls. Stay near Kade. |
| [The invitation](http://127.0.0.1:9222/wayfarer/review-starts.html?start=convoy) | Choose **Dock at Lantern Anchor** in Orders. Keep the autopilot engaged as the escort closes on the mine. |
| [Answer the lookout](http://127.0.0.1:9222/wayfarer/review-starts.html?start=lamp) | Use **Flash back** on the right display or press **]**. Check the steady answering light and the arrival notice. |
| [Wait for Kade](http://127.0.0.1:9222/wayfarer/review-starts.html?start=quiet) | Let Bell ask for a flash. Kade answers if you stay silent. Check the sender on the right display and in the concourse. |

## Scene construction

The [first guide](reference/wayfarer/arrival.webp) uses the saved cockpit view after [Beckford](BECKFORD-EXTERIOR.md). The [arrival prompt](reference/wayfarer/arrival.json) specifies the framing and materials. The [sky prompt](reference/wayfarer/sky.json) isolates the distant stars and gas in the [panorama](../assets/art/sky-wayfarer.webp). The [mine guide](reference/wayfarer/lantern.webp) and [mine prompt](reference/wayfarer/lantern.json) start at the collar handoff. Only the panorama ships as game art. The guides are for comparing rendered frames.

The entrance floe lies 339 m to port, 76 m above the exit line and 870 m along the ring axis. Projecting from the flight camera puts its centre about a quarter of the way across the frame, clear of the central sightline. A second bank follows Kade’s route. The large pieces use the same surface and individual fracture transform for rendering, mining and contact. Fine dust uses a batch of small world-space images made from eight views of the mesh. Walk the camera past the shelf to check the different rates of apparent motion. The CPU path uses simpler surface shading.

At the mine, compare the ore vessels, hanging cables, work lights and open throat against the guide. The two wheels move one rope length per cage stroke. The lookout’s lamp counts the ships coming home. The ore plant has fewer small props than the guide. Check the upper terrace when banking and the lower gallery when the doors open. The lamp can pass behind the windshield frame at close range. The right display repeats the signal.

## Repeat the review

Use Node 22 and a fresh local output directory. Start from two actual survey gate exits, each saved by the Beckford flight script. Keep the private review, saves and captures outside the repository. The command below assumes those runs are under `$study/ticket-escape` and `$study/ladder-escape`.

```sh
node scripts/build.mjs --output "$study/wayfarer"
uv run --with playwright python scripts/play/wayfarer-flight.py "$study/wayfarer" "$study/ticket-escape/continued.json" "$study/ticket" --flash --timeout 640
uv run --with playwright python scripts/play/wayfarer-flight.py "$study/wayfarer" "$study/ladder-escape/continued.json" "$study/ladder" --canvas --size 844x390 --timeout 640
node scripts/play/review-wayfarer.mjs "$study/wayfarer" "$study/ticket" "$study/ladder"
node --test --test-concurrency=3 tests/wayfarer*.test.mjs tests/lantern-*.test.mjs tests/game-border-crossings.test.mjs
```

The browser driver uses the running simulation and ordinary controls in muted Chrome. Use `--survey` to stop at the challenge. Use a saved `lamp.json` as input to repeat just the docking sequence. Rebuild the review and capture new frames after each game change. Compare the real angles and prompts, then listen to the dialogue separately.
