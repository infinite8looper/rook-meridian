# Motor pool fitter

The gallery ID is `fitter`. His 01 paintings come from the deck sheets. His left temple has an oil mark extending toward his eyebrow, silver crosses both sideburns, and the high wave parts on his left. This is a neutral review. Visual approval and animation are open.

## Portrait 03

[Compare with 01 and 02](http://127.0.0.1:9172/check.html) · [Inspect the eyes](http://127.0.0.1:9172/?view=face-1&focus=gaze) · [Turn and pin](http://127.0.0.1:9172/) · [Measurements](art-reference/hearth/fitter-portrait-03.json)

All measurements use local 512 × 512 cells of [the six face views](art-reference/hearth/fitter-01/face.png). The eye centres at (217,181) and (317,182) correspond to the visible eye on each profile at (384,181) and (148,184). Globe rotation centres sit 16.3 mm behind these surface marks. The front chin at (266,370) and profile chin tips at (395,364) and (127,365) replace high detector estimates. The profile fit uses the visible lip corner, iris and outer eye corner only. The two obliques independently check those points where visible. The largest oblique iris miss is 5.07 px. The rear view constrains the nape and ear rims. The eye plane at 1629 mm uses the taller working frame of the painted figure. Use the design scale separately when assembling the game actor.

The face has a fitted jaw, continuous ears, separate eyes, a lip recess and a cut at y=1484 mm. Eleven measured skin islands exclude the hair samples. The brow, lash, crown, temple, sideburn and nape fibres use their own fitted curves. The small bright reflections are simulated. Compare the slightly heavy lower lids, softer oil stain, darker forelock, lighter sideburn edges and shorter curl relief on the back. The open neck cut is visible below the portrait when turning.

The six native comparisons use mask overlap and mean absolute channel difference on shared pixels in rows 0 through 359, with four samples per pixel. Some high collar pixels enter this window and the chin extends below it. The crop cards include the chin. Only the largest detector contour is used in each view to avoid counting small detector holes.

| View | 02 overlap | 03 overlap | 02 colour error | 03 colour error |
| --- | ---: | ---: | ---: | ---: |
| Front | .7287 | .9467 | 8.43 | 11.06 |
| Right oblique | .7434 | .9307 | 24.84 | 16.03 |
| Right profile | .8443 | .9522 | 11.90 | 14.10 |
| Back | .7296 | .9413 | 15.60 | 11.76 |
| Left profile | .8246 | .9407 | 11.45 | 14.76 |
| Left oblique | .7556 | .9090 | 22.93 | 16.77 |

Overlap improved across all views. Colour error increased in front and both profiles. Mean error fell from 15.86 to 14.08. The 24 reduced turn frames had no top or side crop or holes in the central 70 × 137 px rectangle. Both profiles hide the far eye. Each of 13,596 fibre roots sits under the rounded skin and each tip clears it along the measured ray. This check allows curls to overlap each other. The skin with its lip backing and the scalp cap each had zero strict self-crossings. The cap meets the skin deliberately.

### Rebuild

Use Node 22, ffmpeg and the local adult donor in `ROOK_DONOR`. The archive lives under `$HOME/Library/Application Support/Rook Meridian/Reviews/fitter-portrait-03`. Two fresh exports and their reports matched byte for byte. The replay test uses a simulated pin store. The served archive returned zero pins before and after that test.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export FITTER_BASELINE="$reviews/neutral-cast-02/fitter"
export FITTER_PORTRAIT="$work/fitter-portrait-03"
node scripts/play/fitter-portrait.mjs "$ROOK_DONOR" "$FITTER_PORTRAIT"
node scripts/play/fitter-portrait-audit.mjs "$FITTER_PORTRAIT" "$FITTER_BASELINE" "$work/portrait.json"
cmp "$work/portrait.json" docs/art-reference/hearth/fitter-portrait-03.json
node --test tests/fitter-portrait.test.mjs
# Only when the original service has stopped
node scripts/play/serve-layers.mjs "$FITTER_PORTRAIT" 9172
```
