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

## Standing 04

[Compare all eight views](http://127.0.0.1:9175/) · [Inspect the hands](http://127.0.0.1:9175/#hands) · [Review measurements](art-reference/hearth/fitter-stance-04.json)

Use the four camera and body combinations to inspect the effects independently. The blue construction view keeps the same cut at 1484 mm as the portrait. All 67,842 vertices and 135,492 triangles in that cut match the rounded 03 head. The crown, including hair, reaches 1736.024 mm in the working frame. The nominal design height is 1710 mm. No scaling or substitution occurred in the gallery or in play.

The [standing cells](art-reference/hearth/fitter-01/body.png) place the crown at row 8 and ground at 715, or 716 in profile. The [rear pair](art-reference/hearth/fitter-01/rear.png) has a crown near 24 and ground at 1378. These are registration targets for the centre axis. They do not move individual soles to match each painted floor contact.

| Native cell | Yaw | Axis x | Pose error initial fit → 04 | Finger error initial fit → 04 |
| --- | ---: | ---: | ---: | ---: |
| Front | 0° | 222 | 6.09 → 5.11 | 4.38 → 3.72 |
| Right oblique | 37° | 226 | 7.00 → 7.61 | 6.74 → 3.59 |
| Right profile | 90° | 190 | 6.95 → 7.17 | 4.01 → 3.70 |
| Back | 180° | 185 | 6.60 → 5.56 | 7.72 → 6.75 |
| Left profile | −90° | 158 | 14.11 → 14.30 | 9.50 → 3.70 |
| Left oblique | −35° | 163 | 6.87 → 7.16 | 4.08 → 3.30 |
| Rear right | 139° | 249 | 24.68 → 18.64 | 27.80 → 18.20 |
| Rear left | −140° | 287 | 18.19 → 13.56 | 14.42 → 11.77 |

The initial fit uses the gallery registration and unadjusted lower body with the 03 head. Values are mean distances in native cell pixels. Compare the two sheets separately. Across the six standing views, the mean pose distance changed from 7.42 to 7.23 px and fingers from 5.63 to 4.26 px. The worst single pose error increased from 23.62 to 23.95 px. The rear means fell from 21.44 to 16.10 px for pose and 21.11 to 14.98 px for fingers. The fitted landmarks contribute to these residuals. They are not independent validation.

- The left profile lacks a detected hand. The four visible tip observations are (123,421), (134,424), (142,420) and (148,414) in index-to-little order. Its thumb is occluded. The two rear crops show his right and left hands respectively. Their bottom rows are 814 and 817. The model extends 8.83 and 9.02 px lower. Some depth estimates under the cuffs and inferred finger positions remain uncertain.
- The relaxed thumb and finger curves retain segment lengths to .001 mm. The initial surface had 264 strict triangle crossings in the hands. The rounded 04 surface below the portrait has zero. Ray checks in both depth directions put all 12 large joint markers and 130 finger samples inside. Sampled hand-to-thigh vertex gaps are 57.40 and 58.96 mm. Those distances do not guarantee clearance for the hip cloth.
- The revised heel line and outward toe angles leave 31.06 mm beneath each foot, rising to 34.65 mm under the heel. The combined number of blue pixels outside the clothed masks fell in the shoulder, wrist and foot bands on each sheet. The right profile and back have more foot spill, and the left oblique has more wrist spill. The preserved neck extends about 4–6 px above the shoulder line beside the collar. The projected front pupils sit near rows 47–48 versus about 54 in the painting. Both rear paintings turn his head independently of his body. Keep that discrepancy visible in a neutral turn.

In the right rear painting, his near shoulder projects about 6 px right and 15 px down from the detector. The near fingers average 13 px right and 10 px down. His boot ankle projects 12 px left and 4 px down. In the left rear painting, the near shoulder projects 3 px left and 3 px down, the fingers average 5 px left and 8 px down, and the ankle sits 28 px right and 20 px up. The boot tops hide those ankle joints. Keep these signed offsets distinct from errors at the sole. A single neutral stance preserves the hand and shoulder geometry through both turns.

### Rebuild the standing overlay

Two builds matched exactly. The read-only server exposes the comparison page alone.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export FITTER_PORTRAIT="$reviews/fitter-portrait-03"
export FITTER_STANCE="$work/fitter-stance-04"
node scripts/play/fitter-stance-review.mjs "$ROOK_DONOR" "$FITTER_PORTRAIT" "$FITTER_STANCE" "$work/stance.json"
cmp "$work/stance.json" docs/art-reference/hearth/fitter-stance-04.json
node --test tests/fitter-stance.test.mjs
# Only when the original service has stopped
node scripts/play/fitter-stance-review.mjs serve "$FITTER_STANCE"
```
