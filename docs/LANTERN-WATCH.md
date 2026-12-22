# Lantern Anchor · From the press to the gallery

These links run on the local review server. Select the highlighted start. Each page runs the game with a temporary pilot in memory. Reload to try a different response. You can also build a private copy from your own flights below.

## Cockpit and backup power

[Follow Kade outside](http://127.0.0.1:9222/lantern-watch/review-starts.html?start=launch) and choose **Launch**. This ship has a full hull and a failed primary projector. Leave it broken for this test. The doors should open ahead and the grid should spread across the canopy, followed by the labels and wireframes. Look past the sight at the ice and then down at the edge of the steel panel. The grid continues across both surfaces. Move your aim to check the sight against the actual firing point.

A launch takes 5.2 seconds to sweep the whole sphere on either power source. Breaking a working projector during flight starts a shorter sequence. The backup takes over after 1.65 simulation seconds. Sights and labels return in the first 320 ms of the scan, followed by 530 ms for the wireframes. More hits can disturb the raster but cannot restart that clock. An old flight with a failed projector gets backup power on its first simulation update. The backup refreshes at 14 Hz and shows intermittent interference. The ship still needs repairs at port to restore the primary and its full refresh rate. There is no automatic charge.

## Workshop and traffic desk

| Start | What to try |
| --- | --- |
| [At Mair’s bench](http://127.0.0.1:9222/lantern-watch/review-starts.html?start=bench) | Listen to Kade. Take the wrench yourself or let Mair finish. |
| [Straighten the runner](http://127.0.0.1:9222/lantern-watch/review-starts.html?start=press) | Take up slack, press the runner and bring it to gauge. The pointer travels from 18 to 12 to 6 to 0 mm. Watch the socket on its return stroke. |
| [Final pull](http://127.0.0.1:9222/lantern-watch/review-starts.html?start=finish) | Check that the shoe meets the rail and the red pointer reaches zero. Return to Mair. |
| [Six home](http://127.0.0.1:9222/lantern-watch/review-starts.html?start=desk) | The lookout remembers your flash. Decide whether to put the enquiry on the wire or carry it sealed. |
| [Kade answered](http://127.0.0.1:9222/lantern-watch/review-starts.html?start=sealed) | Read the sealed slip for Greyhaven. The lookout remembers the running lights. |
| [One missing](http://127.0.0.1:9222/lantern-watch/review-starts.html?start=missing) | Compare the amber light and the empty line in the ledger with the six-home version. |

## The raid

[Two incoming pairs](http://127.0.0.1:9222/lantern-watch/review-starts.html?start=pairs) starts before the challenge. Open Orders and choose **Approach first pair**. When they open fire, press **F2** once to track the leader. [Protect the gallery](http://127.0.0.1:9222/lantern-watch/review-starts.html?start=alarm) starts at the alarm. Fire inside 1.3 km with **J** or **Fire bank** on the Combat panel. Keep hitting Heavy 1 to draw its fire away from the gallery. Try letting go for six seconds and watch the cost of losing its attention. Fight until the route to Greyhaven opens.

## Imagegen references and prompts

I used the built-in Imagegen tool on two gameplay frames. These images guide the art direction. The game draws the moving optics and the press from current simulation state.

* [Holosphere study](reference/holosphere/lantern.webp) and [source frame description and exact prompt](reference/holosphere/lantern.json). The source was a 1600 × 900 departure after repairing the projector. The curved scales, diamonds and moving highlights use the cockpit’s optical projection. The center remains clear for the aim point and live contacts.
* [Bench study](reference/lantern-fit/press-detail.webp) and [source frame description and exact prompt](reference/lantern-fit/press-detail.json). The source was a 1440 × 810 inspection. The live screw advances 8 mm per revolution through 2¼ turns. Fifteen loaded strokes and their returns move the shoe, probe and printed dial together. To regenerate the dial artwork, run `uv run --with numpy --with pillow --with fonttools python scripts/print-lantern-dials.py`.

The workshop conversation still uses the group painting. The live inspection and traffic desk are separate 3D shots. The group animation needs further fitting and review. Canvas shows less fine material detail than WebGL, especially on the casting and threads.

## Reproduce the review

Use a fresh output directory and classic pilot JSON files from three [Wayfarer flights](WAYFARER-FLIGHT.md). The first pilot answered the lamp with all six home, the second let Kade answer with all six home, and the third lost one cutter before landing. Set `study` to the directory holding those flights. Keep the generated starts and saves private.

```sh
site="$study/lantern-watch"
node scripts/build.mjs --output "$site"
driver=scripts/play/lantern-workshop-flight.py
uv run --with playwright python "$driver" "$site" "$study/ticket/arrival.json" "$study/wire" --route wire --bank
uv run --with playwright python "$driver" "$site" "$study/ladder/arrival.json" "$study/slip" --route carry --phone --canvas
uv run --with playwright python "$driver" "$site" "$study/missing/arrival.json" "$study/empty" --route wire --workshop-only
node scripts/play/review-lantern.mjs "$site" "$study/wire" "$study/slip" "$study/empty"
python3 -m http.server 9222 --bind 127.0.0.1 --directory "$site"
```

Open [your private build](http://127.0.0.1:9222/review-starts.html?start=launch) if serving the site directory directly. The driver uses muted Chrome, taps during the landscape workshop and keyboard commands in flight. Timing and combat outcomes vary. The wire run protected the gallery with sustained fire. The sealed run lost the gallery and kept the slip private. Both opened the Greyhaven route. These checks cover desktop and emulated phone layouts. Physical phone performance and audio still need review.
