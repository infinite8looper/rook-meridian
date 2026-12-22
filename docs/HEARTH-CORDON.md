# Out of Concord

Kez leaves Rook a stone and a lead. The lead depends on [which question you asked on the apron](MORNING-ROUNDS.md). Getting the stone to Doctor Van Esch takes you past the naval patrol, through two lanes and into the dust around Beckford.

## Get through the cordon

* **Before launch** Check the battery and nanobot stocks in Equipment. The three batteries left after the ferry patrol can run out before the lane opens. On both test flights we bought more supplies before leaving Hearth.
* **Intercept** Open Orders and approach Juniper. Watch the five-ship patrol bank above Hearth. Return to flight cuts straight back to the helm. Listen for the warrant. When Kade calls for a diversion, use **Form up with Kade**.
* **Resolute** You can stay in formation. If you track the battleship yourself, release tracking as soon as the hull starts to break up. Keep clear of the blast. Watch for incoming missiles, use **Y** for countermeasures, **F** for a shield battery and **G** for hull repairs.
* **Optional rescue** Wait for the abandon order. Inside 1.5 km, **B** starts a separate tow for each nearby boat. Hold range until pickup. If the boats are too far away, use **Contacts (L) → Loot → Go to contact**. If you tuned the rescue cradle, **Shift + N** also picks up the valve signal. Check the crew count before joining the lane.
* **Academy** Join the marked ring. If a lane goes down, evade the patrol until the repair countdown ends. Then rejoin. At the interchange, press straight for Cresset or cover Four and Five. Listen for who actually checks in. The direct route can cost both flank ships. A ring retry retains the damage and rescues recorded there. **Retry from Hearth launch** gives you the chance to fly the whole encounter again.
* **Dust** Follow the outer fix, cold antenna and collector approach. Request a berth and wait for Kade’s identification. In the laboratory, compare the infirmary call after a rescue with the visit after leaving the boats behind.

## Visual checks

Compare [the unequipped fighter](reference/breakwater-patrol/before-sheet.webp) with [the six-view design](reference/breakwater-patrol/patrol.webp) and its [imagegen prompt](reference/breakwater-patrol/patrol.json). The fore sensor, wing grilles, canopy rails and upper engine opening should remain visible with Navy paint and live gear attached. Check the missile rails against their mounting plates. The patrol launch positions stay fixed while the crew spreads into two trailing pairs through the turn.

The [camera guide](reference/hearth-cordon/intercept.webp) and [prompt](reference/hearth-cordon/intercept.json) use the original in-flight patrol as input. The guide establishes the low horizon, three-quarter angle and relative scale. The live shot keeps all five ships in the world. Look for the two receding fighters behind the near wing, a moving horizon and the lead fighter’s wing tip above the subtitles. The sky and traffic vary. Check the actual rendering in both WebGL and Canvas.

## Rebuild the local comparison

Use the same private build and the two signed pilots from [Morning Rounds](MORNING-ROUNDS.md). Run before replacing its Copper Reach menu, or use a new build as below. The flight inputs are the **stowed** saves from the apron checks. The first pilot must have the ticket and the second must have the ladder clue. Both pilots use ordinary flight controls. Combat outcomes vary. Keep each attempt in a fresh directory and use a successful rescue flight for the first input.

```sh
node scripts/build.mjs --output "$study/cordon"
node scripts/play/review-opening.mjs "$study/cordon" --copper
uv run --with playwright python scripts/play/hearth-cordon.py "$study/cordon" "$study/ticket/stowed.json" "$study/crews" --stock --boats
uv run --with playwright python scripts/play/hearth-cordon.py "$study/cordon" "$study/ladder/stowed.json" "$study/lane" --stock --canvas
node scripts/play/review-cordon.mjs "$study/cordon" "$study/crews" "$study/lane"
uv run --with playwright python scripts/play/cordon-frames.py "$study/cordon" "$study/frames-cordon"
python3 -m http.server 8094 --bind 127.0.0.1 --directory "$study/cordon"
```

Open [the comparison](http://127.0.0.1:8094/review.html). Each start uses a temporary pilot in memory. The gallery checks the game fingerprint, records both renderers and performs a fresh three-boat pickup before it writes the page. It uses Chrome touch emulation for the narrow view. The private review site contains pilot data and stays off GitHub Pages. Keep the generated evidence with the pilots for the next scene.
