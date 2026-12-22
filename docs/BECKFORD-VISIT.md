# Beckford · The collection laboratory

[Watch Van Esch](http://127.0.0.1:9222/laboratory/review-starts.html?start=doctor) · [Answer the infirmary](http://127.0.0.1:9222/laboratory/review-starts.html?start=arrival) · [Inspect the stone](http://127.0.0.1:9222/laboratory/review-starts.html?start=lit) · [Cover Kade](http://127.0.0.1:9222/laboratory/review-starts.html?start=attack)

Select the highlighted temporary pilot. The local review keeps saves in memory and leaves your regular pilot alone.

## What to try

* At the door, Ward calls only if you brought survivors from the Resolute. Listen to each patient. Pick the room on the tug that meets that need. If you get it wrong you can hear the report again. You can put down the phone, but finish the transfer before the alarm.
* Watch for the warrant after the story about the cups. Van Esch picks up the stone when Rook tells him about Kez. Let the next line play. During “It stays put when the stone turns”, compare the moving facets with the violet edge. Replay starts the line again.
* Choose Examine the stone. Turn the stage with the light on. Let it settle. Dim the lamp, hold the same angle until the readout prompts you and restore the light. The notebook records the comparison. You can finish the conversation without using the optical bench.
* Compare the [ticket](http://127.0.0.1:9222/laboratory/review-starts.html?start=ticket) and [ladder](http://127.0.0.1:9222/laboratory/review-starts.html?start=ladder) accounts. The doctor sends you to the same archaeologist for different reasons.
* At the [alarm](http://127.0.0.1:9222/laboratory/review-starts.html?start=alarm), take the lower collar. Form up with Kade. Break formation when she asks. Strafe to evade fire and keep her within 2.5 km. Orders offers a way back if you drift. Losing her beyond 6 km fails the escort.
* At the [second hit](http://127.0.0.1:9222/laboratory/review-starts.html?start=strike), watch the pressure hull. When the route opens, take the survey gate. If you [get there first](http://127.0.0.1:9222/laboratory/review-starts.html?start=waiting), stay in the queue. Kade crosses first.

## Rebuild the review

Use a new private directory and the two raw continued.json saves from [Out of Concord](HEARTH-CORDON.md). Run these commands from the repository root with Node 22, Chrome and uv. For a committed release build use an unmodified main checkout. Keep pilots outside the public site.

```sh
node scripts/build.mjs --output "$study/laboratory"
uv run --with playwright python scripts/play/beckford-visit.py "$study/laboratory" "$study/crews/continued.json" "$study/ada" --ward
uv run --with playwright python scripts/play/beckford-visit.py "$study/laboratory" "$study/lane/continued.json" "$study/ladder-lab" --canvas --size 844x390
uv run --with playwright python scripts/play/collector-flight.py "$study/laboratory" "$study/ada/exit.json" "$study/siege" --coast
node scripts/play/review-beckford.mjs "$study/laboratory" "$study/ada" "$study/ladder-lab" "$study/siege"
python3 -m http.server 8094 --bind 127.0.0.1 --directory "$study/laboratory"
```

Open the [rebuilt review](http://127.0.0.1:8094/review-starts.html?start=doctor). The lab test uses the real audio clock in muted Chrome. It checks the insert during playback, interrupts a replay to inspect the stone, reloads in dim light and checks the witness line and the lower collar. The siege pilot uses normal controls. Survival and reaching the ring before Kade depend on the battle. A saved attack pilot can also start the siege run. Keep the failed flight data when comparing changes.

## Production boundaries

Arrival and alarm use separate painted guides, with the [original prompts](reference/beckford-fit/scene-guides.json). The warrant is the same screen as the lab monitor. The brief demonstration is pre-rendered from the fitted 3D cast and room. It uses the existing audio track. The mounted inspection runs in real time on WebGL or Canvas. Reduced motion and unavailable video decoding leave the illustrated dialogue playable. The rest of the lab conversation still uses stills. The on-screen text stays available even with voice playback disabled.
