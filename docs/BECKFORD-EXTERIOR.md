# Beckford · Pressure loss

[Inspection flight](http://127.0.0.1:9222/pressure/review-starts.html?start=broadcast) · [Van Esch’s last call](http://127.0.0.1:9222/pressure/review-starts.html?start=breach) · [The crossing](http://127.0.0.1:9222/pressure/review-starts.html?start=waiting)

These local links open temporary pilots. Select the highlighted start. Watch Shear One pass the lab, then look down the cruiser’s bow at the escorts. The last call begins just before the relay takes over. Watch the leak beside the right truss and the light in the cabin below. When the cockpit returns, open Orders, take the survey gate and wait for Kade to go through first.

## From the painting to the camera

The [intact guide](reference/beckford-exterior/collector.webp) and [rupture guide](reference/beckford-exterior/breach.webp) have [first](reference/beckford-exterior/collector.json) and [second](reference/beckford-exterior/breach.json) generation records. They guide construction. The game renders both events from the actual station, ships, lighting and the simulation clock.

Measured in the first guide at 1672 × 941, the three hubs lie near (250,405), (1290,579) and (1170,302). The drum runs from (850,291) to (842,810). The cabin and coupling lie near (720,765) and (990,511). Project the real hubs and drum along the viewing direction, divide by depth and fit the lens, camera bearing, height, distance and aim to these landmarks. Adjust the result for the subtitle area and for the near dish clearing the coupling. Compare moving frames through the cut, at release, and again once both gaps are visible. A fit to the hub centres alone cannot guarantee the rim stays in frame.

The live camera starts 3.16 station units out, 0.90 up, at a bearing of −0.435 radians. A unit is 68.06 metres. The camera pushes in, then draws back with the fragments. The actual patrol and gunfire can be elsewhere in a particular flight. The camera tests project vertices of all four parts throughout the release, including narrow landscape phones and 4:3 windows.

The break occurs 15 seconds after the second hit. The return pipe sits at the edge of the saddle because the beam covers its centre. Escaping gas expands, fragments cool and the beacon stays on the signal cabin. Each truss rotates around its own pivot. The visible mesh, pilot sweep, gunfire and route checks use that transform. Drift eases beyond 24 seconds so the wreck remains recoverable. Hull contact is swept over a simulation step. Shots sample the pose at the current step.

## Rebuild the review

Start with the earned lab departure from [the visit](BECKFORD-VISIT.md). Use a new private output directory outside the checkout. Keep pilots and captured frames outside the published site.

```sh
node scripts/build.mjs --output "$study/pressure"
uv run --with playwright python scripts/play/collector-flight.py "$study/pressure" "$study/ada/exit.json" "$study/flight" --coast
node scripts/play/review-collector.mjs "$study/pressure" "$study/flight"
uv run --with playwright python scripts/play/beckford-exterior.py "$study/pressure" "$study/approach" "$study/flight/broadcast.json" --opening
uv run --with playwright python scripts/play/beckford-exterior.py "$study/pressure" "$study/hull" "$study/flight/breach.json"
uv run --with playwright python scripts/play/beckford-exterior.py "$study/pressure" "$study/small" "$study/flight/breach.json" --canvas --size 844x390
node --test tests/beckford-*.test.mjs tests/game-border-crossings.test.mjs
```

If the two broadcasts came from different runs, pass the opening directory first and the escape directory second to the menu builder. The browser checks use muted Chrome, the normal simulation clock and the saved pilot. Rebuild the menu and recapture the views after any change to the game.
