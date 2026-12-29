# Hearth and the story review

The [campaign inventory](STORY-COVERAGE.md) tracks what has been exercised. These checks cover selected shots and interactions. Keep the individual scene decisions separate from a campaign playthrough.

## Recheck the opening

1. Start The Hollow Choir on a temporary pilot. Let the establishing shot finish. Visit the bar, ask about the table and look through the window at admissions. Try native settings and 60% flight resolution. Check the admission sign, its mounting, the ward doors and the edges of the lettering. The stills now use the full display area even on low flight settings. The inspection camera also requests detail on Canvas.
2. Follow each answer to Kade into Equipment. Review the two-shot during the key exchange, then ask about the flight, change inspection views and return. Look for shoulder contact, the resting hand, fingers meeting the key, eye lines, and the transition back to listening. Check the alternate clerk visit before Kade has been invited. Reload while the key is moving.
3. The motor pool now consumes the seated study's own geometry, UVs, rig, light positions, counter placement and camera. The engine solves the joint positions between 181 samples of the first three seconds and handles the release and settling separately. Do not substitute the standing fit. The package is about 11 MiB plus two texture maps. Measure cold loads and playback on a real phone. On slow software rendering the scene can still stutter. If the seated package cannot load, check that the illustration keeps the conversation usable.
4. On the development branch, rebuild from the local fitting inputs with `node scripts/play/motor-blocking.mjs "$destination" "$cast" --release --bake-seated`. Preserve those inputs. Verify the atlas versions and the output against the checked-in asset before replacing it. The runtime test uses the packaged file directly. It samples six seconds of motion at 60 Hz, including contact and the settled pose.

The [Hearth remaster prompt](reference/hearth-apron/establishing.json) records the built-in imagegen edit. The [Pale Reach reference](reference/pale-reach/approach.webp) and [prompt](reference/pale-reach/approach.json) document the target for the research station. The live station, tanks, gallery, pipework, braces and receivers are meshes. The rock surface still looks more faceted than the guide.

## Recheck the new consequences

- At Foundry, [correct the Cinder 19 report](CINDER-19.md). Sign with Abel's name on one pilot and leave him unnamed on another. Return to read the board after a reload. Check old rescues that never heard the bridge calls.
- Revisit Oren Pell in Quiet Hollow after completing Last Orders and leaving port. The greenhouse players need the low part of the recovered tune. The night watch needs the intervals between flashes. Use separate pilots for the two endings. Try a wrong input, save partway through and finish after reloading. Confirm the local account and notebook remember the result. The exercise has no reaction timer.
- Between the final two Second Register assignments, [take the optional service detour](REGISTER-SERVICE.md). Repeat without stopping. Confirm that Orders still lead to the escort and that the pilot can use up supplies during either leg.

## Rebuild the space shots

Run from a clean checkout with Node 22, Chrome, uv and Python Playwright. Choose an unused output directory. Open its index and compare each shot to its scene before removing old captures. The gallery uses a temporary production build, a disposable browser, real chapter cues, the game renderer and current art. Each thumbnail links to its full frame. The manifest records the chapter, cue, speaker, image hash and errors.

```sh
uv run --with playwright python scripts/play/story-frames.py "$new_gallery" --width 1440 --height 810
node --test tests/story-cameras.test.mjs tests/game-camera-rendering.test.mjs tests/hearth-seated.test.mjs
```

The December 29 gallery sampled 117 cues at 1440×810. These include 12 Foundry landing frames and 21 early script studies that the live opening supersedes. Three deck or receipt cues and the chapters with dedicated room scripts need their own reviews. The script stages actors and camera time. It cannot check the entire flight, time speech, confirm loading transitions or judge a performance. Test those in motion with real pilots and record the build used.
