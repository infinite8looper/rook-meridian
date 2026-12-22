# Greyhaven · Three seconds to noon

[Open the private review menu](http://127.0.0.1:9222/greyhaven-noon/review-starts.html). Click the highlighted pilot. Each visit runs the game in the browser with a temporary save. Reload to pick a different starting point. These links need a local review server and the earned pilots below.

## Try the hologram

* [Launch for Kade](http://127.0.0.1:9222/greyhaven-noon/review-starts.html?start=call). Leave the primary projector broken. Choose **Launch**. Watch the major windings reach around the cockpit, the finer grid fill in, then the labels and wireframes resolve. After Kade calls, check Orders.
* [North listening post](http://127.0.0.1:9222/greyhaven-noon/review-starts.html?start=listening). Choose **Go to North listening post** in Orders, then **Scan** within 420 m. Stay in range for five seconds. The long index strokes each represent one second. Turn away and fly out of range to test loss of lock.
* [The weather buoy](http://127.0.0.1:9222/greyhaven-noon/review-starts.html?start=buoy). Use Go To on the carrier intersection. The buoy resolves inside 1.2 km. Scan to download the delays.
* [The timing recorder](http://127.0.0.1:9222/greyhaven-noon/review-starts.html?start=tractor). In Orders choose **Tractor recorder**. Watch the arrows close around the case as the pulse reverses direction. The bright trace should disappear behind the sill. The shell can still mark a case below the window. Reload to repeat the one-second pull.

A severe hit that destroys a working projector causes a brief blackout. The independent amber sight begins to fade in after 0.28 s. The backup starts at 1.65 s. Captions finish by 1.97 s, with wire returns by 2.50 s. All times are simulation seconds. The physical repair remains optional. A routine launch keeps its longer startup sequence.

## While Kade looks for Quill

[Read the offers](http://127.0.0.1:9222/greyhaven-noon/review-starts.html?start=board). The goal is to increase net worth, which includes cargo and equipment. Purchases and repairs can reduce your progress. Accepting work is optional. Finish any current job before waiting for the call.

[Els at the counter](http://127.0.0.1:9222/greyhaven-noon/review-starts.html?start=noon) has three weather reports. The brass hand marks when each arrived. Wind back each clock by its relay delay, then read the copy sent three seconds before noon. Choose whether to file the time. The letter stays private.

[The bar lead](http://127.0.0.1:9222/greyhaven-noon/review-starts.html?start=watch) marks the **West smog watch**. Choose **Set launch target**, launch, open Orders and plot the search course. Read the log within 450 m. Fly along its last bearing until your own sensors find [Walking Wages](http://127.0.0.1:9222/greyhaven-noon/review-starts.html?start=wreck). Aim at the derelict and fire to release the clamps, then press B to recover the weapons. Watch for hostiles. [Follow Kade’s route](http://127.0.0.1:9222/greyhaven-noon/review-starts.html?start=course) once the guns are aboard.

## Visual references

These are direction studies made with built-in Imagegen from real cockpit captures. The starts above render the moving hardware and instruments in the game.

* [Receiver study](reference/noon/receiver.webp) and [source and prompt](reference/noon/receiver.json). Preserve the actual camera and range. Derive arc length from the receiver clock. Place distance and time beside the receiver or above it on narrow glass. The ship’s real approach gives the close view. The dish and drum share their geometry with collision checks.
* [Tractor study](reference/noon/tractor.webp) and [source and prompt](reference/noon/tractor.json). Clip the braid to the windshield and anchor the moving lock to the actual cargo. Check the reach, contact and transfer separately. The scope draws one distance to keep the object readable.

## Reproduce the pilots

Start with the two chapter-four pilots from [Greyhaven quay](GREYHAVEN-QUAY.md). The following commands use a fresh static build served from the directory named in SITE. PILOTS holds the original earned folders. The browser drivers require Chrome, Playwright and uv. Keep the save folders outside the published site.

```sh
node scripts/build.mjs --output "$SITE"
URL=http://127.0.0.1:9222/greyhaven-noon/
jobs() { uv run --with playwright python scripts/play/greyhaven-jobs.py "$URL" "$@"; }
jobs "$PILOTS/quay94/next.json" "$PILOTS/noon" --file --dial
jobs "$PILOTS/noon/payment.json" "$PILOTS/echo" --job 'Recon sweep' --minimum 2800 --refresh 10
jobs "$PILOTS/echo/payment.json" "$PILOTS/clocks" --job Survey --minimum 2800 --refresh 10
uv run --with playwright python scripts/play/greyhaven-trader.py "$URL" "$PILOTS/quay94phone/next.json" "$PILOTS/wages"
node scripts/play/review-noon.mjs "$SITE" "$PILOTS/noon" "$PILOTS/clocks" "$PILOTS/wages"
```

Offers depend on the pilot and board. The reviewed sequence paid 4,800, 2,850 and 3,100 credits. The other pilot recovered 11,178 credits in equipment value. The terminal and local commissions are separate lists. Refresh board changes the latter. Build a fresh review menu after any change to the game.
