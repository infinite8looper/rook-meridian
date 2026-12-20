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
## Upper coveralls 05

[Compare the upper coveralls](http://127.0.0.1:9178/) · [Measurements](art-reference/hearth/fitter-shirt-05.json)

The front painting places the main zip at x223, with its slider at y156–168. Both breast pockets start close to row 170 and end at 242. The cuffs end near row 363 and the elastic waist spans about 275–296. The separately folded collar and ribbed inset use face-1. Both rear paintings show a dropped yoke, dart seams, an elastic casing and a cuff snap. The model uses nine patches from the fitter’s own sheets for drill, twill wear, sleeve and collar grime and the grey inset. The zipper tooth counts, undersides and hidden seam paths are inferences.

The joined torso and sleeves have four boundaries, one component, Euler characteristic −2 and no pinched fans. The underarm folds had pinched three points before correction. There are zero strict body crossings and zero within individual pieces after rounding. Trim and hardware intentionally meet the fabric. The audit reports 51,086 sewn and 12,767 hardware triangle-pair intersections across 636 attached pairs. Every outer part connects to the shell by a path of strict crossings. Reverse render faces are omitted from those counts.

All 24 turns have zero added silhouette pixels from the reversed panels, zero holes in two central torso and throat windows and zero exposed blue above the waist and cuff cuts with a 2 mm allowance. That check excludes the open upper V. The blue throat and hands remain unfinished. Turn to 45° to see the support under the far collar leaf. At 100° the edge folds back to the shoulder.

| Native edge error | Front | Right oblique | Right profile | Back | Left profile | Left oblique | Rear right | Rear left |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mean px | 2.07 | 3.77 | 6.52 | 1.21 | 5.71 | 3.13 | 22.69 | 21.65 |

The profile sleeves are broader, and the shoulder crease sits higher than the painted line. The rear views differ considerably in arm spacing and head turn. Their mean absolute span errors are 45.38 and 43.30 native pixels. The 04 stance and registration stay fixed. Only the outermost left and right contours between heights 1400 and 924 mm enter those errors.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export FITTER_PORTRAIT="$reviews/fitter-portrait-03"
export FITTER_STANCE="$reviews/fitter-stance-04"
export FITTER_SHIRT="$work/fitter-shirt-05"
node scripts/play/fitter-shirt-review.mjs "$ROOK_DONOR" "$FITTER_PORTRAIT" "$FITTER_STANCE" "$FITTER_SHIRT" "$work/shirt.json"
cmp "$work/shirt.json" docs/art-reference/hearth/fitter-shirt-05.json
node --test tests/fitter-shirt.test.mjs
# Only when the original service has stopped
node scripts/play/fitter-shirt-review.mjs serve "$FITTER_SHIRT"
```
## Lower coveralls and work boots 06

[Compare the lower half](http://127.0.0.1:9181/) · [Measurements](art-reference/hearth/fitter-lower-06.json)

In body-1 the pockets start near row 307, the fly stops near 375, and the knee patches span roughly 481–570. The gathered cuffs reach 629–634. The two profiles show diagonal seams under the rear pockets and narrow side reinforcements above the knees. The rag hangs over his left front pocket in the frontal and side views. In rear-2 it hangs beside the rear welt instead. The model follows the first placement and takes the two frayed tails and grime from rear-2. The hands remain blue.

Each boot has a turned-out last, capped toe, heel counter, welt, raised arch, separate heel, 14 rolled eyelets and 15 lace passes. The rear views show the side rows most clearly. The reverse lacing, hidden edge of the tongue and underside tread are inferred. Ten patches inside the fitter’s own body and rear paintings supply the fabric, wiping cloth, leather and rubber.

The trouser shell has three boundaries and Euler characteristic −1. Each joined boot has one collar opening and Euler characteristic 1. Both heels and forefeet meet the ground. At 0.001 mm precision there are no degenerate triangles, detached details or strict crossings through the body, upper garments, individual pieces or between the boots and trousers. Tread, eyelets, trim, sewn patches and the rag meet or overlap their supports. The report counts these triangle pairs separately and excludes reversed render faces. The lower lining resolves the exposed insides of the trouser cuffs. Across 24 turns no reversed geometry adds silhouette pixels, no blue appears below 1050 mm outside the arms, and the central waist window remains covered.

| Native pixels | Front | Right oblique | Right profile | Back | Left profile | Left oblique | Rear right | Rear left |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mean outer-edge error | 3.95 | 5.99 | 5.06 | 3.23 | 4.40 | 3.52 | 11.91 | 12.44 |
| Near sole below painting | 4.53 | 8.37 | 12.11 | 5.57 | 12.11 | 8.13 | 16.31 | 15.24 |

The edge measurement uses heights 964–66 mm and includes hands where they form the silhouette. The profile boots overlap and the rear paintings place the legs farther apart. The standing cameras put the nearest sole up to 3.11 pixels beyond the native cell. The foot comparisons add ten empty rows below the art without moving the model or cameras.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export FITTER_PORTRAIT="$reviews/fitter-portrait-03"
export FITTER_STANCE="$reviews/fitter-stance-04"
export FITTER_SHIRT="$reviews/fitter-shirt-05"
export FITTER_LOWER="$work/fitter-lower-06"
node scripts/play/fitter-lower-review.mjs "$ROOK_DONOR" "$FITTER_PORTRAIT" "$FITTER_STANCE" "$FITTER_SHIRT" "$FITTER_LOWER" "$work/lower.json"
cmp "$work/lower.json" docs/art-reference/hearth/fitter-lower-06.json
node --test tests/fitter-lower.test.mjs
# Only when the original service has stopped
node scripts/play/fitter-lower-review.mjs serve "$FITTER_LOWER"
```

## Hands, wrists and throat 07

[Compare the hands and collar](http://127.0.0.1:9184/) · [Measurements](art-reference/hearth/fitter-hands-07.json)

The continuous body preserves the fitted fingers and head. Thirteen masked swatches separate the two palms, backs, wrist and finger surfaces, thumbnail highlights and throat. The two thumbnails in body-1 are visible in very few pixels near (126,403) and (316,402). Each nail follows the final segment of its own finger. The projected plate spans are 7.46–12.43 mm across and 7.00–11.92 mm along the bed. Frontal renders foreshorten the free edges. The views looking up at both hands show the five plates on each side. The exact lengths, taper, grime lines and cuticles are inferred.

An 80-point cut through each wrist measured gaps between the 05 cuff turn and the 04 hand. The largest were 23.40 mm right and 28.16 mm left. The added lining shares each turned edge and rolls inward toward the wrist. The nearest sampled vertex pairs are 0.885 and 0.866 mm apart. These are resting measurements. A pair of curved facings covers the upper corners of the original collar stays. These have 168 intentional triangle contacts with the stays and stand. The rounded additions show zero strict crossings with the body or unrelated layers. Both wrists receive a shadow just beneath the fold, and the raised lip and shadow on the cleaning rag are clearer in the assembled view.

The 14 hand crops and eight neck crops keep the same 04 cameras. Both profiles show only the near hand. The four visible left fingertips in body-5 use the 04 marks and the hidden thumb is unscored. No markers were added for the two obscured rear hands. The 49 standing fingertip errors average 3.75 native pixels, with a maximum of 7.84. The ten rear errors average 15.73 and reach 23.09 pixels. The hands are thinner in the rear views, and their fingers spread more than in the paintings. The painted rear head turns and the lower, flatter collar differ from this standing fit. The page also isolates both hands and the collar at 24 angles.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export FITTER_PORTRAIT="$reviews/fitter-portrait-03"
export FITTER_STANCE="$reviews/fitter-stance-04"
export FITTER_HANDS="$work/fitter-hands-07"
node scripts/play/fitter-hands-review.mjs "$ROOK_DONOR" "$FITTER_PORTRAIT" "$FITTER_STANCE" "$FITTER_HANDS" "$work/hands.json"
cmp "$work/hands.json" docs/art-reference/hearth/fitter-hands-07.json
node --test tests/fitter-hands.test.mjs
# Only when the original service has stopped
node scripts/play/fitter-hands-review.mjs serve "$FITTER_HANDS"
```

## Standing assembly 08

[Compare paintings and turns](http://127.0.0.1:9187/check.html) · [Pin viewer](http://127.0.0.1:9187/) · [Report](art-reference/hearth/fitter-standing-08.json)

The final assembly preserves the continuous 04 body and markers, 03 portrait geometry, 06 lower layers and 07 hands. In 08 alone the folded collar narrows and rises at the back, the front points shorten and the knit insert rises about 60 mm in the centre. The sideburns and temple shading blend more gradually into the cheeks. Turn off **08 collar & finish** to restore all 34 edited parts and the original finish. All six restored portraits matched the earlier renders byte for byte. I kept the portrait cameras fixed after a 2.5 mm higher framing raised mean absolute RGB errors in the native eye crops (179,139,167,73) from 7.93 to 17.40 frontally and 13.17 to 17.65 in face-2.

The revised upper lies between 1335 and 1543 mm, clear of the lower assembly and hair. The rounded model has zero strict upper-to-body, self or cuff crossings, with 50,852 seam and 12,767 hardware triangle contacts counted separately. There are no detached attachments among 639 checked pairs. These tests cover the resting pose. No blue underlayer or clipped edge shows in the 24 full turns. Four fitted standing cells touch their borders and the profiles lose part of a sole. Use Feet in the pin viewer or the 06 extended comparisons. Both rear paintings turn the head and displace the shoulders, hands and feet. The pocket rag follows the frontal painting where the rear reference disagrees.

The first eight rows compare the initial and fitted cameras on the same 08 assembly. Their mean silhouette overlap rose from 87.45% to 88.72% while mean RGB error over the intersection went from 16.37 to 16.38. The six portraits compare the earlier and revised collar and finish with identical cameras. Their mean overlap rose from 86.40% to 88.10%, with both profiles slightly lower. Mean RGB error dropped from 16.38 to 15.45. All renders use four samples per pixel.

| View | Earlier overlap % | Current overlap % | Earlier RGB error | Current RGB error |
| --- | ---: | ---: | ---: | ---: |
| body-1 | 88.18 | 92.07 | 15.64 | 16.20 |
| body-2 | 83.57 | 90.00 | 17.87 | 17.88 |
| body-3 | 91.86 | 90.42 | 15.54 | 15.54 |
| body-4 | 93.20 | 93.09 | 13.44 | 13.54 |
| body-5 | 91.97 | 91.51 | 17.21 | 17.40 |
| body-6 | 88.25 | 90.94 | 18.70 | 17.97 |
| rear-1 | 79.85 | 79.71 | 15.50 | 15.44 |
| rear-2 | 82.69 | 82.06 | 17.07 | 17.06 |
| face-1 | 79.23 | 81.34 | 14.72 | 13.37 |
| face-2 | 84.62 | 87.69 | 17.33 | 16.25 |
| face-3 | 92.47 | 92.23 | 16.30 | 15.59 |
| face-4 | 85.62 | 87.82 | 14.65 | 13.14 |
| face-5 | 92.63 | 92.44 | 16.49 | 16.12 |
| face-6 | 83.81 | 87.06 | 18.78 | 18.21 |

Two exports matched across all ten files. Rebuild in a fresh location with the same five input studies.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
work="$(mktemp -d)"
export FITTER_STANDING="$work/fitter-standing-08"
node scripts/play/fitter-standing.mjs "$ROOK_DONOR" "$reviews/fitter-portrait-03" "$reviews/fitter-stance-04" "$reviews/fitter-shirt-05" "$reviews/fitter-lower-06" "$reviews/fitter-hands-07" "$FITTER_STANDING"
mkdir "$work/images"
node scripts/play/fitter-standing-audit.mjs "$FITTER_STANDING" "$work/images"
cmp "$FITTER_STANDING/audit.json" docs/art-reference/hearth/fitter-standing-08.json
node --test tests/fitter-standing.test.mjs
# Only when the existing service has stopped
node scripts/play/serve-layers.mjs "$FITTER_STANDING" 9187
```
