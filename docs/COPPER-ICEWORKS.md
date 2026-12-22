# The northern ice works

Milo has survived the [Sunward interception](SUNWARD-INTERCEPTION.md). Rook is carrying a civilian receipt to Kade. The first call from the weather desk should help you find the ice works. Her second tells you where she is waiting. The convoy you take after [meeting Kade](COPPER-REACH.md) carries a cargo that can change what you tell Strider.

## Review a fresh flight

From the repository root, use Node 22, Chrome and uv. The following command builds an isolated copy of the game, flies it in muted Chrome and writes a comparison page. It needs a new directory and several minutes. Every run starts from the current sources and captures new frames. The saved developer pilots and comparison page stay outside the release.

```sh
study=$(mktemp -d "${TMPDIR:-/tmp}/rook-copper.XXXXXXXX")
uv run --with playwright python scripts/play/iceworks-review.py "$study/site"
python3 -m http.server 8094 --bind 127.0.0.1 --directory "$study/site"
```

Open the [comparison page](http://127.0.0.1:8094/review.html). Select a picture for full resolution or a pilot to try the flight yourself. The label beside the title identifies the JS build. The optional `--parallel` switch runs two browser flights concurrently. Use the default on a busy machine. Stop the server when finished and retire the temporary directory once the comparison is no longer needed.

| Temporary pilot | What to do | What to watch |
| --- | --- | --- |
| [Inbound](http://127.0.0.1:8094/review-starts.html?start=copperinbound) | Resume, choose Plot course to Copper Reach, then Dock at the end of the lane. | Pause during the first call. Resume and save again while docking during the second. Continue should pick up the voice and the same flight order. |
| [Landing](http://127.0.0.1:8094/review-starts.html?start=iceworks) | Resume and choose Dock. | Watch the pad through the collar. The sight moves from the ring to the pad and gives height as the bow levels. |
| [Report](http://127.0.0.1:8094/review-starts.html?start=copperbrief) | Visit the terraformers’ canteen. | Check the account on the receiver. Try signing it or keeping a copy. |
| [Departure](http://127.0.0.1:8094/review-starts.html?start=borderlaunch) | Launch, read the chart, then use the Dock switch or Enter ring 42. | Rook faces out over the runway after the yard turns the ship. Ride through 51 and wait for clearance. The two four-minute, fifty-second windows start separately. |
| [Alder](http://127.0.0.1:8094/review-starts.html?start=aldermeet) | Open the convoy roster. Form up on Alder. Scan Iona within 700 m. | Look for the manifest count and verify Alder is still selected. You can finish the escort without scanning. |

These starts isolate different points in the story. A successful check of all five does not establish that the entire escort or the campaign can be flown uninterrupted.

## Fit, motion and rendering

Use the [art direction frame](reference/copper/iceworks.webp) with its [generation record](reference/copper/iceworks.json). The guide was generated from a cockpit view at the first frame of automatic docking. Compare against the frame labelled *Line up with the ring*. The painting is a guide for model placement. It is never drawn behind the ship.

Use the actual landing ring as the scale reference. Its clear radius is about 30 m. The survey axis from the moon to the centre of the ring defines local height. Project that line back to the 2,500 m surface. From the incoming seat, positive local X runs left. The circular pad lies 32 m left of this origin so that it lines up through the opening from the oblique approach. Check that the darker channel crosses the upper left, that the copper exchangers straddle the pad, and that the glasshouses come into view as Rook levels out. Compare silhouettes and depth again from the launch axis. Check smoke, rib shadows, heat pipes, running lights and the direction of the moving water at full resolution. The compact renderer uses fewer faces. Projected shadows and the animated water material use WebGL.

At the collar the ship joins the existing braking curve. The protected lift takes 6.8 seconds between the inner hold and the pad, with clearance based on the fitted hull. Recheck both directions and the camera in motion after changing the pad, ship scale or flight curve. Test sweeping contacts with the full site and make sure a save in the lift restores the same frame of motion.

## Focused checks

Run individual captures against the same disposable site. Choose fresh output directories. Leave off `--final` for the whole lane. Add `--phone --canvas` to the inbound and Alder drivers to review the software path at 844 × 390. The briefing driver includes 568 × 320.

```sh
node --test tests/{copper-iceworks,copper-approach-radio,convoy-brief,sable-roster,sunward-approach}.test.mjs
uv run --with playwright python scripts/play/inbound-frames.py "$study/site" "$study/landing" --final
uv run --with playwright python scripts/play/inbound-frames.py "$study/site" "$study/inbound" --restore --require-voices
uv run --with playwright python scripts/play/convoy-brief.py "$study/site" "$study/launch"
uv run --with playwright python scripts/play/alder-frames.py "$study/site" "$study/alder"
```

The separate drivers keep the raw frames and flight logs alongside the site. The combined command removes its working files once the comparison has been generated. Listen separately for emphasis and balance, and check hand placement and readability on a physical phone.
