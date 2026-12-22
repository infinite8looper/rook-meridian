# Milo Rell at Sunward

The night lighter carries a passenger ledger. Milo can prove that he had permission to leave port without disclosing who travelled with him. Shear One orders him to shut down and asks for the clearance he has already sent twice. Only a third party can put it on the public record in time.

## Fly the crossing

Start the temporary **rellpermit** pilot, then press **Resume**. Let the civilian channel run for a spectator view. To intervene, choose **Fly alongside Milo** early in the conversation. This returns you to the cockpit and matches the lighter’s course. Stay within 230 m for six uninterrupted seconds. Watch for the numbered seal. During Milo’s answer to Shear One, choose **Relay permit** to send it to civilian control, or **Keep private** to retain the only copy. Control needs the relay before the countdown expires. Check Orders when the channel closes.

| Decision | What to check on arrival |
| --- | --- |
| Watch the broadcast | The patrol fires, the lighter loses its stern, and you have no seal. |
| Keep private | The patrol fires. Your copy survives the loss of the lighter. |
| Relay permit | Shear recalls the flight. Milo survives and civilian control has a receipt. |

Continue to [Copper Reach](COPPER-REACH.md) to compare the account with Kade.

## Review a fresh build

Use Node 22, Chrome and uv. The review pilots live in a temporary site. Keep the release build separate. From the repository root run

```sh
study=$(mktemp -d "${TMPDIR:-/tmp}/rook-sunward.XXXXXXXX")
node scripts/build.mjs --output "$study/site"
node scripts/play/review-opening.mjs "$study/site" --copper
node --test tests/sunward*.test.mjs tests/rell*.test.mjs tests/shear*.test.mjs tests/game-copper-reach.test.mjs
uv run --with playwright python scripts/play/sunward-frames.py "$study/site" "$study/desk" --require-voices
uv run --with playwright python scripts/play/sunward-frames.py "$study/site" "$study/phone" --phone --canvas --require-voices
python3 -m http.server 8094 --bind 127.0.0.1 --directory "$study/site"
```

[Play the temporary crossing](http://127.0.0.1:8094/review-starts.html?start=rellpermit). Each browser command runs all three routes. To isolate one, add `--route broadcast`, `--route keep` or `--route file`. The script plays in fresh muted Chrome contexts and writes new frames and a flight.json per route. It checks mission outcomes, radio clips, missile motion and a second load from the permit decision or a live volley. A natural audio ending verifies playback timing. Listen separately for delivery and balance. Landscape emulation cannot establish device performance. After review, stop the local server and retire the disposable site. Preserve any captures still needed for comparisons.

## Visual checks

1. Compare the first hail and the cold-engine plea against the [lighter study](reference/sunward/lighter.webp). Check the rack attachments, eight containers and extinguished engine bells. Compare the arrest and launch order against the [patrol study](reference/sunward/shear.webp). Look for a visible launch rail and separation between the fins. Each study’s adjacent JSON records the two source angles and prompt. Both studies are design guides. The running scene renders the ships, fittings and projectiles from geometry.
2. Follow the incoming motors through both hits. The close camera follows the second rocket as the first expires. The terminal shot uses the lighter’s local axes. Step past the flash to check that both sections tumble around their own centres and carry the correct cargo. Continue from a save and check for a duplicate hull or a replayed radio cue.
3. Repeat in the cockpit. The receiver must leave the view on the launch order and the old formation marker must clear when the lighter is gone. Check the first navigation instruction after both outcomes. Watch the full transition at normal speed as well as comparing individual frames.
