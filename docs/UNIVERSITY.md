# From Greyhaven to Scholar’s Reach

Click the highlighted pilot on any review page. These local starts use disposable saves earned in the browser. They need the private server on port 9222. Public builds omit the menu.

## Fly to the interview

* [Greyhaven departure](http://127.0.0.1:9222/university/review-starts.html?start=crossing) and [the turn at Crownwell](http://127.0.0.1:9222/university/review-starts.html?start=gate). Open Orders to see the active leg. After each jump use the marked crossing. Orders tracks distance during the automatic approach. Cancelling returns control to the pilot.
* [University landing](http://127.0.0.1:9222/university/review-starts.html?start=ring). Watch for approach and clearance, then choose **Join Kade at the table** on the Concourse.
* [Kade’s offer](http://127.0.0.1:9222/university/review-starts.html?start=offer). Kade offers cover and a lead, with no fee. You can decline and return.
* [Interview Voss](http://127.0.0.1:9222/university/review-starts.html?start=voss). Ask about the fire or about flying for Senet. The answer carries into the next flight.
* [Inspect the blue copy](http://127.0.0.1:9222/university/review-starts.html?start=docket) or [start at the signatures](http://127.0.0.1:9222/university/review-starts.html?start=stamps). Turn it over to check the field number and two red stamps. The notebook keeps the copy.
* [Back at the pad](http://127.0.0.1:9222/university/review-starts.html?start=departure). Check hull and supplies, launch and follow Kade’s lead.

The university scenes use still paintings. The docket is a folded mesh with a traced burn, bent staple, two ink impressions and signatures. A later custody decision can add a pencil tally. The [front](reference/university/transfer.json) and [back](reference/university/visitors.json) have separate Imagegen source records. Recheck both orientations in WebGL and Canvas after editing the mesh or texture. The two sides must share the edge and the number should stay readable at 568 × 320.

## Reproduce

Use an empty private build path, a local HTTP server and the [course pilot earned after the telemetry job](GREYHAVEN-NOON.md). Set SITE to the build directory, URL to its served address, COURSE to the course save and OUT to a fresh working directory outside the repository.

```sh
node scripts/build.mjs --output "$SITE"
fly_university() {
  uv run --with playwright python scripts/play/greyhaven-university.py "$URL" "$@"
}
fly_university "$COURSE" "$OUT/flight"
fly_university "$OUT/flight/empty.json" "$OUT/paper" --question paper
fly_university "$OUT/flight/offer.json" "$OUT/pilot" --question pilot --phone
node scripts/play/review-university.mjs "$SITE" "$OUT/flight" "$OUT/paper" "$OUT/pilot"
```

The driver uses muted Chrome. The phone option exercises Canvas and touch in a landscape viewport. Review `guidance.jsonl` for repeated F3 prompts during automatic approaches and `route.jsonl` for flight state. Inspect the saved frames before sharing a new menu. A real phone and voice playback need separate checks.
