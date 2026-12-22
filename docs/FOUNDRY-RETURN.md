# The last call at Foundry

[Open the local review pilot](http://127.0.0.1:9222/handoffs/review-starts.html?start=homeward) and click **Foundry · The last call** on the review Mac. Let the call run without pressing Next to see Ward's departure and the loss of the Isar. This start has already landed, received the balance and advanced to rank 2. At the end, look for 6,800 credits and the next net-worth requirement in Dispatch.

## What to check

| Lines | What happens | What to watch |
| --- | --- | --- |
| 0–1 | Ward and Rook remember Kestrel Four | The sweep crosses three impulses. Watch the meter, signal light and glass. |
| 2–3 | Ward diverts with the recorder | The return-flight recording holds the same camera. Ward banks right after the call, leaving Rook alone. |
| 4 | Payment clears | The ticket feeds through the slot with the pilot's patrol balance. The advance is separate. |
| 5–7 | Kade names Lena and explains custody | The receiver changes from medical traffic to the last patrol fix and Ward's destination. |
| 8–9 | Foundry clears Rook and the ore ships depart | The equipped player hull approaches the collar. The next shot follows a four-pod hauler and two escorts carrying ore. |
| 10 | Kade recalls the Isar | Five tracks converge. The bridge shears away, the decks separate and the ruptured lines vent. This is a different incident from Kestrel's recorder. |
| 11 | Rook gives his statement | The machine prints his answer. No additional credit changes hands. |

The pilot can hear up to nine lines before landing. Only the remainder plays at Foundry, followed by the last three lines. A higher-priority warning holds the next line. A voiced sentence interrupted by a clearance can restart on landing. With voices off, showing the radio caption advances the script. The payment and Ward's course change run once. Continue restarts the interrupted sentence and keeps previous camera travel on shared shots.

## Reference fit

The [receiver](../assets/art/foundry-receiver.webp) and [printer](../assets/art/foundry-printer.webp) use the pilot console as a materials reference. The [prompts and shot studies](reference/foundry/) record the source images. These are production guides. The playable footage comes from the scene renderer.

* Measure on a 920 × 518 grid. In [homeward-desk.js](../src/homeward-desk.js) the gauge pivot is at (763, 260) and the scope covers (115, 169) to (617, 420). Trace the glass and turned profiles independently. Project the enamel and reflections onto the surfaces, then attach the moving needle and illuminated traces in instrument coordinates. Keep the camera close to the surveyed view. The hardware has no modeled rear face.
* Measure the slot ends at (241, 63) and (693, 69) and the near left paper guide at (154, 373). The perforated sheet advances along the inclined plane in 18 steps. Clip the paper at the slot. Check the first and last printed lines against the bars and subtitles on short screens.
* Use the [convoy guide](reference/foundry/convoy.webp) for silhouette, horizon and scale. Preserve Foundry's desert surface and the in-game freight models. The outbound lane sees the collar edge-on, so the collar appears in the approach shot. The [Isar study](reference/foundry/isar.webp) sets the broadside framing. Keep the actual hull, drive colors and Hearth terrain. Clip the two exposed decks at the break, retain the superstructure and rotate it around its base.
* Compare moving frames and check both renderers. The Canvas fallback has simpler lighting. The radio waveform is illustrative. It does not analyze the dialogue recording.

## Capture a fresh review

Run from the repository root with Node 22, Chrome and Playwright installed. Keep the disposable site separate from the served game and any player's saves.

~~~sh
review=$(mktemp -d "${TMPDIR:-/tmp}/rook-foundry.XXXXXX")
node scripts/build.mjs --output "$review/site"
node scripts/play/review-opening.mjs "$review/site" --handoffs
uv run --with playwright python scripts/play/homeward-frames.py "$review/site" "$review/desktop" --natural
uv run --with playwright python scripts/play/homeward-frames.py "$review/site" "$review/phone" --phone --canvas --natural
uv run --with playwright python scripts/play/story-frames.py "$review/gallery" --slot classic --chapter 1
node --test tests/homeward-*.test.mjs tests/foundry-return-diversion.test.mjs
~~~

The browser checks use a muted, isolated profile. They verify that each expected recording ends, transfer the autosave into a fresh document, compare the callback line and camera, then Skip and verify settlement. Check voice acting and mix by ear separately. The gallery captures the real landing playlist but stages its timestamps. Opening script studies are labeled separately. Keep the current reference frames and logs, then remove the disposable site once review is complete.

## Check the flight before touchdown

Use the disposable site above. The [patrol rehearsal](../scripts/play/patrol-return.py) accepts the opening mission, stages the depot checkpoint, and starts the live pilot at Foundry's inbound ring. It verifies the surveyed desert planet before running. A legacy save can instead have the small ice world. Its closing shots follow that save's destination.

~~~sh
uv run --with playwright python scripts/play/patrol-return.py "$review/site" "$review/early" --early --phone --canvas
uv run --with playwright python scripts/play/patrol-return.py "$review/site" "$review/payment"
uv run --with playwright python scripts/play/patrol-return.py "$review/site" "$review/detour" --detour
uv run --with playwright python scripts/play/patrol-return.py "$review/site" "$review/taps" --switches
uv run --with playwright python scripts/play/patrol-return.py "$review/site" "$review/fallback" --switches --canvas
~~~

The first two runs call for clearance during Ward's first transmission and his payment call. The third waits for all nine calls and Ward's stop at Fort Bush. Compare the survey, cockpit, displayed cash and radio after each landing. The touch runs check the two switch banks on the cockpit sill at five sizes. Follow this with [the next briefing at Hearth](ASHBY-HEARTH.md).
