# Hearth object study 01

[Open the local review](http://127.0.0.1:9220/#waylark) · [Writ Mk I](WAYLARK-WEAPON-FIT.md) · [Ignition tag](HANDOVER-TAG-FIT.md) · [Bench](HEARTH-BENCH-FIT.md) · [Inventory](VISUAL-INVENTORY.md)

## How to review

Select a subject, choose a camera, then compare the painting on the left to the rendered mesh on the right. Use the reference slider to expose differences in the contours. Drag to orbit, scroll to zoom, or hold Shift and drag to pan. For the Waylark, try **Chase**, then **Profile**, then isolate **Drives**. Turn off Materials to see what the shapes actually contribute. Check the two stabilizers and the spaces between the drives and the fuselage. For the gun, inspect **Muzzle** and **Breech** as well as **Port**. Check the tag’s opening and both ends of the loop. The motor pool tab compares captured game frames to the handover painting. The airframe, gun and grip views have different framing from the painting.

Choose **Place pin**, click the right image, describe the change or the detail to preserve, then save. Clicking a saved note restores the camera, material settings and pin. Notes are image positions on a specific revision. A pin does not migrate to a changed surface. The [dressed motor pool cast](MOTOR-CAST.md) uses Rook 17, Kade 19, clerk 08 and fitter 08. Select **Portraits** to check the two pilots together. The software capture includes the apron and the camera crop of the base sky. It omits animated haze and WebGL lighting. Check live play separately before judging movement, lighting or frame time.

## The first hull

The [flying ship](../src/waylark.js) uses the familiar +Z direction, origin and pilot scale. Model 0 remains Waylark in both campaigns. The ship in the registry, equipment screen, service bay and flight shares the same geometry. The gun remains removable. The two starter references are the [straight chase painting](../assets/art/hero-starflier.webp) and [banking painting](../assets/art/hero-starflier-turn.webp). The built-in image generator used the straight painting to create the [four-view sheet](art-reference/waylark/sheet-01.png) with [this prompt](art-reference/waylark/prompt.txt). The fourth panel shows the stern, despite the request for a head-on view. Use it only for the exhaust and rear surfaces. A second generation from the first sheet supplied [two forward angles](art-reference/waylark/bow-02.png) with a [separate prompt](art-reference/waylark/bow-prompt.txt). These revealed missing paired duct mouths and guide vanes. The new grilles follow the sweep of the leading edge. Neither angle supplies a texture.

1. Trace centerline, stations, canopy breaks, wing root, rail, engine centers, fin bases, throat and hardpoints before adding trim. Here the plan nose is (384,14), the bell mouths end near row 596 and the span is 536 pixels. One plan pixel maps to .0065 model units, or 14.625 mm at player scale. The 8.51 m length stays close to the old 8.58 m envelope. This fitting pass leaves travel scale alone.
2. Loft separate hull, canopy, wings, cooling ducts and nacelles. Use the profile nose at column 60, about 1.171 profile pixels per plan pixel. Build the recessed bell from annuli. Point the particle sockets down their axes. Treat the plan and side panels as independent evidence. They disagree at the fins and aft body.
3. Give broad faces their own registered UV patches. Check the blue backing around the inlet, rails, trailing edges and narrow tail. Keep the scuffed lip separate from textured hatch lids. Sample the fourth cell for the metal throats and recessed core. Preserve fallback colours and per-pilot plate wear. The geometry stays visible with no atlas.
4. Fit the shoe to a load-bearing panel. Exercise rest, traversal, positive and negative pitch, recoil, first and third person, a transfer to another hull and a station repair. Check the whole fitted ship against narrow geometry. The revised Waylark hits the Amber Rest crossbar at 0.4 radians of bank and passes at 0.5. The old crane pass now catches the launcher and then the wider hull. An earlier stopping point isolates the launcher again.
5. Compare the measured views and also inspect an oblique view that did not supply a texture. Save all camera values, including hard cases. Do not infer approval or appearance in motion from a silhouette score. Before converting another room, review a complete, populated scene with the user.

## Evidence

The [rasterizer](../scripts/play/model-fit-raster.mjs) uses the same positions, triangles, normals, colours and UVs as the model export. The [registration table and scorer](../scripts/play/airframe-review.mjs) render at the original cell size without inspection lighting. The flat blue background gives the sheet mask. Alpha above 128 gives the chase masks. Intersection divided by union measures the **outside silhouette**. The colour measure is mean absolute error per RGB channel inside the common region, in 8-bit levels.

| View | Overlap | RGB error | Use |
|---|---:|---:|---|
| Plan | 95.14% | 29.83 | Construction and UV source |
| Keel | 95.38% | 27.87 | Construction and UV source |
| Profile | 91.64% | 40.60 | Construction and UV source |
| Chase | 90.45% | 49.20 | Source painting for the design, no model UVs |
| Bank | 83.53% | 53.83 | Additional angle, no model UVs |
| Bow | 73.34% | 53.72 | Intake check, no model UVs |
| Approach | 77.86% | 54.28 | Intake check, no model UVs |

Chase and Bank were reframed to include the full wingtips. Changes in those scores include camera corrections. The angles for the two forward paintings are estimates. The rendered bow has a shallower canopy and flatter wing roots than the study, and the fins rise higher. Watch the intake rims at glancing angles.

The camera registrations for Chase and Bank use the nose, rail ends, bell centers and fin tips. These paintings have a taller projected tail, closer wings and more exposed pipes. The generated sheet and model share texture information, so a low colour error on those views is weak evidence for volume or lighting. Keep the mesh comparisons and the scene review alongside the numbers.

## Reproduce on the review Mac

Use Node 22 with ffmpeg and ffprobe. Run the following from the project root. The two cwebp commands are only needed to rebuild the shipping atlases.

```sh
cwebp -quiet -q 96 -m 6 docs/art-reference/waylark/sheet-01.png -o assets/art/waylark-airframe.webp
cwebp -quiet -q 96 -m 6 docs/art-reference/waylark-weapon/writ-mk-i.png -o assets/art/waylark-writ.webp
ROOK_FIT_ART=1 node --test --test-concurrency=2 tests/{waylark-fit,waylark-weapon,hearth-bench,handover-tag,airframe-review}.test.mjs
node scripts/play/visual-inventory.mjs --check
npm run build:verify
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
node scripts/play/airframe-review.mjs "$reviews"
```

The command builds new review data from the actual game VM each time. Pass the printed study directory instead of the parent to reopen an exact revision. The loopback server requires port 9220. Every study has a content digest and its own log next to the archive. Keep those local. The test uses a disposable study for writing and replaying notes. It never posts to a live reviewer’s log.
