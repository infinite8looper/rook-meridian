# Copper Reach and Pale Reach

See [Through Sable Passage](SABLE-PASSAGE.md) for the connected escort, both transport studies, the depot ambush and the freight record on Greyfin.

See [Pale Reach arrival](PALE-REACH.md) to inspect the station, fly the freight queue, check repairs and test Kade’s recorded replies.

## Follow the evidence

Start at **The witness account**. Open the canteen and meet Kade. Give her a signed account or leave the only copy aboard. Check the log. You can postpone the discussion, refuse the contract and come back to the same table. The news about Lonner only airs after you commit to the escort.

**The freight desk** starts at the other end of the escort. The receipt should show both arrivals and 3,000 credits paid. Take the crew’s statement or countersign the scan, hear the reply and launch. The choice is optional. The desk does not issue a second payment. If you fly the convoy and lose Iona, look for the taped row instead. A legacy contract without a delivery advance shows the money still on contract.

In **Meet Strider**, compare the three patrol clocks to his account of the evacuation. Ask about the shoes. Follow Rook’s instructions to mark the drawing and decide whether to send it. Then answer Strider and look for the Greyfin rendezvous.

## Rehearse in a separate build

Run these commands at the repository root. The temporary pilot menu is for local testing only. Run each capture in a new directory. Chrome runs muted, and each route has a fresh browser context.

```sh
study=$(mktemp -d "${TMPDIR:-/tmp}/rook-copper.XXXXXXXX")
node scripts/build.mjs --output "$study/site"
node scripts/play/review-opening.mjs "$study/site" --copper
uv run --with playwright python scripts/play/copper-frames.py "$study/site" "$study/desk" --natural --route first
uv run --with playwright python scripts/play/copper-frames.py "$study/site" "$study/phone" --natural --phone --canvas --route second
uv run --with playwright python scripts/play/copper-frames.py "$study/site" "$study/small" --compact
python3 -m http.server 8094 --bind 127.0.0.1 --directory "$study/site"
```

Open [the canteen](http://127.0.0.1:8094/review-starts.html?start=copperbrief), [freight](http://127.0.0.1:8094/review-starts.html?start=paledesk) or [the captain’s table](http://127.0.0.1:8094/review-starts.html?start=stridertable) and click the selected start. For the flight legs use `rellpermit`, `borderlaunch` and `aldermeet`. A fresh menu load resets the temporary pilot. Stop the server and remove the disposable site once review is complete. Retain only the evidence you need.

The pilot generator flies the witnessed branch through release, docks, then follows Kade’s offer through the launch to Alder. The freight pilot starts separately with a successful convoy. The captain’s pilot continues from that receipt, samples the three actual transponders and fast-forwards travel and combat in the test harness. Its clock order depends on the pilot. Test the battle independently.

## Check the shots

- The witness account and the escort offer play live in `src/copper-talk.js`, in the room built by `src/copper-canteen.js`. The painted table shows only while the people and materials load. [The room study and its prompts](reference/copper-canteen/guide.json) sit with the hashes of the installed images.
- Captain Strider's supper plays live at the same table after dark, in `src/captain-talk.js`. He sits at the end, holds out his commissioning pin, stands to leave, and his chair stays empty while Kade points at the map. [His model sheets and the study](reference/copper-strider/guide.json) keep their prompts and hashes. `scripts/fit-story-cast/run.sh strider WORKDIR` rebuilds him.
- [Reference prompts](reference/copper/) record the source images and the order of the two canteen shots. Compare Kade’s gaze and the receiver on the map before and after she directs Rook to the screen.
- The [receiver](../src/copper-receiver.js) projects the painted atlas onto the housing, switches and glass. Its live screen follows the account. Check that a private permit never appears there, lost contact has a broken trace, and a withheld signature leaves no transfer. The sweep and switch motion respect reduced motion.
- The broadcast plays on the set above the counter. Check that Lonner's file photograph and name stay readable on it, including in short landscape views. On the captain’s offer, check the brass pin and Strider’s hand. During the drawing and clock choices, both the speaker and the controls should remain visible.
- Chapter revision 7 puts Rook’s crossing report before Kade explains the convoy clearance. Existing appointments keep their line numbers. Continue from a saved choice, then deliberately leave and verify that Continue respects the exit.
- Each browser run writes frames and a cue list. Natural playback checks the end of each recording. Review acting, motion, voice delivery and physical touch comfort separately.
