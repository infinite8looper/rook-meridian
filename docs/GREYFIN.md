# Greyfin on the relief channel

## Fly with Strider

Continue from [the clock strip at Copper Reach](PALE-REACH.md#take-the-evidence-to-strider). After signing, launch and use **Objective (N)** and **Formation (F4)**. Stay on Greyfin’s wing through Ward’s call. The private channel takes the camera past the bridge, across the service deck and back to the squadron. A distress call from Pale Reach cuts in.

Two private review starts let you repeat the flight.

* **Greyfin · Private channel** starts just before the camera pass. Check the twin mast housings, the rows of cabin lights under the near edge, the forward gun and the separation of the other two cruisers. Compare the same moments in both renderers with the [lighting and framing reference](reference/greyfin/recall.webp). The [imagegen prompt](reference/greyfin/recall.json) records which live view the reference came from.
* **Greyfin · Relief column** starts on the way into the fight. Stay in formation until the fleet is under attack. Objective selects a priority target. Use **Track (F2)** and hold **Fire bank** in Combat. If another ship needs cover, use **Nearest hostile (R)**. Watch for torpedo bombers. When the tactical marks go dark, Objective can still select the remaining fighters.

Once the repair order comes in, keep watch for a late attack. The final report waits until the bombers withdraw or are destroyed. If an escort goes missing, listen for the rescue call even if you earned the full 3,000-credit balance. Losing a capital ship costs 1,000 credits of that balance. Request a berth with **N** and **F3** when the channel clears. Read **End of watch** on the concourse and choose who gets the spare copy. Compare the register to Strider’s call and the earlier freight statement.

## A borrowed suit

On Dispatch take the search for Suit 16. The pilot who owns it is standing at the rescue desk. The job is to find out who is wearing it.

On the left instrument, follow **Orders** to each listening post. Scan within 420 m and stay in range until the reading finishes. After three bearings, fly to the fix, tractor the pod, and return to Pale Reach. Open Dispatch. Try filing the printed name first and listen to Agnes. Cut the stitches and read the disc before reporting the survivor safe. Check for one 4,600-credit payment and Agnes’s call after Continue. If you still need rank 7, scroll down to **Review ferry patrol**. Read the conflicting clearances for Morning Rounds, the hospital ferry taking Jori home. To warn the ferry, scan one of the first three ships before reinforcements arrive.

Continue to [Morning Rounds and the return to Hearth](MORNING-ROUNDS.md) to fly both outcomes and hear from Jori.

## Reproduce the checks

Run from the repository root using Node 22, uv and Chrome. The gallery builds the game, starts isolated pilots, and records six moments in each renderer. Both sets must have the same game bundle digest as the page. The illustration is only the comparison layer. Drag the divider or switch renderers. The flight checks use muted Chrome.

```sh
study=$(mktemp -d "${TMPDIR:-/tmp}/rook-greyfin.XXXXXXXX")
uv run --with playwright python scripts/play/greyfin-review.py "$study/site" --parallel --evidence "$study/frames"
python3 -m http.server 8094 --bind 127.0.0.1 --directory "$study/site"
```

Open [the comparison](http://127.0.0.1:8094/review.html). After stopping the server, use the same shell for the flight checks. Use a new output directory for each attempt.

```sh
uv run --with playwright python scripts/play/greyfin-flight.py "$study/site" "$study/flight"
uv run --with playwright python scripts/play/borrowed-suit.py "$study/site" "$study/flight/watch.json" "$study/rescue"
uv run --with playwright python scripts/play/greyfin-flight.py "$study/site" "$study/column" --column --canvas
uv run --with playwright python scripts/play/greyfin-flight.py "$study/site" "$study/reload" --resume "$study/flight/entry.json"
node scripts/play/relief-pilot.mjs "$study/site" both
node scripts/play/relief-pilot.mjs "$study/site" leader
```

The first flight starts at the freight desk, fights the patrol, meets Strider and continues to the register. Use `--table` to start at the canteen or `--entry` to stop at the first attack. The rescue reads the earned station save from before the spare copy was assigned. It sends the copy to the yard, uses the cockpit buttons, checks the name correction and reloads to verify payment.

The two Node runs start at Strider’s table. The second seeds an earlier loss of Iona and uses her last scan. Both exercise the flight handlers on a fixed clock through the rescue and reload. They skip rendering and cannot establish what happened in a live depot battle.
