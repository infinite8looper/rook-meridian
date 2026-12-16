# Contributing to Rook Meridian

Rook Meridian is an open-source browser game by [infinite8looper studios](https://infinite8looper.github.io/). Start with a flight from an existing save or a new pilot. A screenshot, the system and port, hull and fittings, camera view, and steps to reproduce a problem make a useful issue. For a rendering bug, include whether it appears in WebGL, Canvas, or both.

## Run the game

Use Node.js 22 or newer. The preview server supports saved radio positions and scrubbing through review videos. Open [the local game](http://127.0.0.1:8080/).

```sh
npm run preview
```

Edit the source under `src/` and the files under `assets/`. Run the checks below before submitting a pull request. The build produces the static Pages site in `dist/`. The game also runs directly from the repository root.

```sh
npm run check
npm test
npm run build
```

For repeated local checks, use `npm run build:verify`. It builds the complete game, leaves `dist/` alone and removes its own temporary directory on success or failure. When you need a playable copy, run `node scripts/build.mjs --output "$site"` directly in an empty review directory. Keep any pilots, logs or recordings you want to retain outside temporary builds.

The full test command uses two Node workers, the same allowance as the Pages validator. For a focused check, run a topic file directly, for example `node --test --test-name-pattern='every charted planet' tests/game-orbits-flight.test.mjs`. The two complete campaign walkthroughs live in `tests/game-campaign-walkthrough.test.mjs`, which also supplies the chapter seed tool. New simulation tests can go in the corresponding topic file or a separate focused suite.

## Rehearse an opening or workshop scene

Use a fresh, disposable build. The review launcher embeds 138 temporary pilots and isolates the browser’s saved games. Each pilot is checked by loading it through the game before the launcher is written. Some pilots jump to a later story step for review. These checks do not establish that the intervening missions were completed.

Allow several minutes for the full rehearsal. From the invitation at Slate Landing, [the yard pilot](scripts/play/yard-pilot.mjs) spends supplied earnings at the local dealer, flies the route, rescues the workers and returns to Brass Spire using the simulation. The pilot aims automatically. Check difficulty separately by flying the encounter yourself.

```sh
review_dir=$(mktemp -d)
node scripts/build.mjs --output "$review_dir/site"
node scripts/play/review-opening.mjs "$review_dir/site"
server="$PWD/scripts/previews/static-server.mjs"
(cd "$review_dir/site" && node "$server" 8081)
```

For a quick arrivals bar comparison, append `--bar` to the `review-opening.mjs` command. This generates two pilots from the current game in the disposable build. Choose **Hearth · The night desk** and **Walk to the counter** for the bartender, or **Hearth · Ask Kade** for the booth. Open [the live comparison](http://127.0.0.1:8081/review-hearth.html). The buttons below the reference enlarge details of the painting without moving the game camera. Hide the interface to inspect the set, then restore it to advance. Follow the [shot checklist](docs/HUMAN-ANIMATION-RESEARCH.md#fitted-heads-and-hands-at-the-hearth-bar).

Open [the temporary pilots](http://127.0.0.1:8081/review-starts.html) and select a scene. Refresh to try another branch. For the dialogue check, run `node scripts/audit-voice-coverage.mjs`. See [voice production](docs/VOICE-PRODUCTION.md) for the longer campaign trace and [the continuity audit](docs/CAMPAIGN-CONTINUITY.md) for expected player actions.

## Starting points for a contribution

| Change | Where to start |
| --- | --- |
| A hull, fitting, or cargo model | Inspect the builders in `src/ship-models.js` and `src/equipment-models.js`. The transforms in `src/ship-equipment.js` position the fitted gun, muzzle, and launcher in flight. |
| A weapon or dealer inventory | Append new guns after the retail turret registration in `src/expansion.js`. Pilot saves refer to existing guns and launchers by index. Original port stock and purchase clearances live in `src/gun-markets.js` and `src/launcher-markets.js`. Check the dealer, locker, notebook and mounted weapon after a save and reload. |
| A material or planet surface | Follow a material from `src/renderer.js` to its image under `assets/art/`. For a procedural world, edit `scripts/generate-planets.py`. Rebuild one map with `python3 scripts/generate-planets.py --type ice --variant 7` using NumPy, SciPy, FFmpeg and ImageMagick. Inspect the same surface at grazing angles, in sunlight and shadow, and in Canvas. |
| An independent mission | Trace an existing offer through `jobs()` in `src/interface.js`, its mission module, and `src/simulation.js`. Check acceptance, flight, failure, reload, touch controls, and settlement. |
| A discovery | Follow an existing entry through `src/notebook.js`. Record when the pilot could first identify it, its in-world model, and what Rook would actually know at that point. |
| A campaign chapter | Read the route and scene ledger in [the campaign audit](docs/CAMPAIGN-REBUILD.md). Preserve the travel, encounters, and character exchanges around any new material. |

These prompts can serve as briefs for a human contributor or a coding assistant.

- **Material.** “Add glazed thermal tiles to the underside of a courier. Use a few chipped edges and discolored seams near the exhaust. Keep their scale consistent in chase view and in the notebook. Capture the same panel in direct and raking light.”
- **Ship.** “Build a salvage launch around two winches and a ventral cargo cradle. Give the pilot a clear view of the working end. Fit the weapons to actual hull surfaces, check the muzzle during traverse, and show the launch in a dealer inspection and a recovery flight.”
- **Mission.** “Write a salvage contract for a flood-damaged seed bank. Let Rook speak with the keeper, read the original freight tally, and choose which refrigerated pod to tow first. Make elapsed time change what can be delivered. Save and reload midway through the tow and finish the job through the phone HUD.”
- **New location.** “Add a refinery moon with an inhabited docking gallery. Give its inbound ring a clear approach, show local traffic through the windows, and add a notebook entry when the pilot actually finds it. Test arrival and departure from both camera views.”

In the pull request, describe what a pilot can do, how another person can reach it, and what you verified. Include before-and-after captures for visible changes. Keep asset source or generation details with new media. The repository includes its [MIT license](LICENSE) and separate [font notices](assets/FONT-LICENSES.txt).

## Check publishing size

The Pages workflow reports file sizes after assembling the freshly recorded previews. On the next successful deployment, `site-size.txt` at the root of the published site will show the source revision, total size, free space and a breakdown by asset type. Compare the revision with `previews/captures.json` before using those numbers to plan a move. The publishing step rejects a staging directory containing private review pilots. It warns at 900 MB to leave room for changing video sizes under [GitHub’s 1 GB site limit](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Run `node scripts/pages-size.mjs <site-directory>` against a clean staging directory. The report also shows how much space the game uses without captures and how much would stay on Pages if only the preview videos moved. A game-only build omits the generated media. A development directory containing local review files will count those too.

## Capture the published game previews

Use Node 22, Chrome and FFmpeg. Each capture command builds the current checkout in a temporary directory and starts a clean game in Chrome.

```sh
npm run previews -- --list
npm run previews -- --only greyhaven-orbital-lane,postal-timing
npm run previews -- --video --output dist/assets/previews --stills dist/previews
npm run previews -- --audio --output dist/assets/audio/previews
npm run previews
```

For a new picture, register a pilot, mission cue, camera and in-game action in `scripts/previews/`. Open the resulting frame and check that the caption describes the action on screen. For a recording, drive the simulation through the event and capture its frames and browser audio. Source illustrations and voice casting references belong in production notes.

Link gameplay media in the README and other documentation to its published Pages path. `npm run check` verifies that each link has a capture recipe. Pages records the full gallery, crossing and audio for each deployment. It distributes scenes by observed capture time. The crossing worker also captures both gate stills.

Merging playable work to `main` queues a release behind any active Pages run. A further merge replaces the waiting build while the current recording continues. Check the [Pages runs](https://github.com/infinite8looper/rook-meridian/actions/workflows/pages.yml) and the [published capture revision](https://infinite8looper.github.io/rook-meridian/previews/captures.json) before announcing that a change is live.

The east apron takes longer than one hosted job allows. Three Chrome sessions run the same game clock. Each advances the opening to its assigned span, draws the room to load visible materials, then captures every frame in that span. Each pair shares one frame. The workers verify all 2,142 timestamps. Before encoding, the build checks both overlaps, the cast, the reader, the door and the trolley's full trip. One uninterrupted game recording supplies the sound. The finished movie must contain all twelve calls. For a local comparison, `npm run previews -- --only hearth-east-apron` captures the full scene in one session. To test the distributed path, use the commands in `.github/workflows/pages.yml` with fresh output folders and the same checkout for all three workers.

Each worker records the checkout revision and hashes the game it actually served, including its scripts, HTML, textures, fonts and voices. Local captures made while these inputs or their recipes are being edited carry a `-worktree` revision. Each worker also hashes the capture scripts it used. Before publishing, the assembly job checks that the game, the capture scripts and every recorded file match their receipts. The public receipt is `dist/previews/captures.json`. After deployment, the workflow writes those file hashes into documentation URLs so an updated image also gets a new URL in GitHub’s image cache.

Set `CHROME_BIN` for a custom Chrome installation or `ROOK_CDP_URL` for a dedicated capture browser.
