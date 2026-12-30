# Morning Rounds

After [A borrowed suit](GREYFIN.md#a-borrowed-suit), Agnes Olt has two clearances in the same hand. One puts her brother on a hospital ferry headed straight for an ambush. The patrol can clear the lane either way. What matters to Jori is when the warning gets through.

## Fly the patrol

1. At Pale Reach, choose **Dispatch → Review ferry patrol**. Check your forward guns. If you have open mounts, **Check gun mounts** takes you to Equipment. On a Waylark you can keep the starter gun, buy two Writ Mk II guns and choose **Add to bank** after each purchase. Stock up on missiles and shield batteries. Return to Dispatch to accept.
2. Open **Orders**, plot the intercept and select one of the first three marked fighters. Scan within 2 km before the reserves arrive. Try a second flight without the scan.
3. Clear both waves. **N** selects a mission target. Use **F2** to track and hold **Fire bank** on the Combat panel. Strafe, watch for missile alerts, use **Y** for countermeasures and **B** for nearby salvage. Recovered cargo contributes to net worth.
4. Watch the lane camera after the last kill. With a warning the ferry accelerates out of the system. Without one it banks back toward the station. The camera yields to a hit. If a missile is still coming, defend yourself first. The outcome and fee survive a skipped shot.
5. At pilot rank 7, take Kade’s call and follow **Orders** back to Hearth. Compare the dates on her casualty roll with the clock strip and the copy you filed. Read her flight plan and open **Message from Jori Olt**. Play the valve signal. You can tune the cradle now or return to the plan. Once opened, the letter stays in the pilot log even if you sign without fitting the upgrade.

After you have stowed the stone, [leave Hearth with Kade](HEARTH-CORDON.md).

## Check the model

Compare the [design sheet](reference/morning-rounds/ferry.webp) and [construction measurements and imagegen prompt](reference/morning-rounds/ferry.json) with the live model. Look along both decks for window spacing, at the bow for the raised bridge and at the stern for exhaust rooted in both nacelles. The nine-second shot uses live station and traffic geometry. Verify that the ship turns through its own path, stays in frame and hands control back without a second payment.

## Reproduce both outcomes

Use Node 22, Chrome, uv and a private scratch directory. The browser pilots read saved progress from the previous flight. Combat can vary. Keep each attempt in its own folder. Do not publish the temporary review build.

```sh
study=$(mktemp -d "${TMPDIR:-/tmp}/rook-rounds.XXXXXXXX")
node scripts/build.mjs --output "$study/site"
node scripts/play/review-opening.mjs "$study/site" --copper
uv run --with playwright python scripts/play/greyfin-flight.py "$study/site" "$study/flight"
uv run --with playwright python scripts/play/borrowed-suit.py "$study/site" "$study/flight/watch.json" "$study/rescue"
uv run --with playwright python scripts/play/morning-rounds.py "$study/site" "$study/rescue/rescued.json" "$study/early"
uv run --with playwright python scripts/play/morning-rounds.py "$study/site" "$study/rescue/rescued.json" "$study/late" --late --canvas
```

Check Kez’s two questions before replacing the Copper Reach menu. These runs verify the ticket and ladder after reloading. Check that the evidence, the stone and Kez’s hand stay visible beside the dialogue.

```sh
uv run --with playwright python scripts/play/kez-apron.py "$study/site" "$study/early/continued.json" "$study/ticket"
uv run --with playwright python scripts/play/kez-apron.py "$study/site" "$study/late/continued.json" "$study/ladder" --size 568x320 --question ledger
```

The next command replaces the Copper Reach menu. Run it after the flights. It requires a saved camera start on each route. If combat interrupted one of the cameras, use another earned flight for that start. Two optional trailing arguments specify separate early and late folders for the letters, freight copy and Kez.

```sh
node scripts/play/review-morning.mjs "$study/site" "$study/early" "$study/late"
uv run --with playwright python scripts/play/morning-frames.py "$study/site" "$study/frames"
python3 -m http.server 8094 --bind 127.0.0.1 --directory "$study/site"
```

Open the [local comparison](http://127.0.0.1:8094/review.html). The gallery samples both routes in WebGL and touch-emulated Canvas. It checks the script, styles and temporary pilot menu before combining the frames. Each review start uses in-memory storage. Reload to choose another pilot. Test on a physical phone separately.
