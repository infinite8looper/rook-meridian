# Port watch officer

## Portrait 03

[Compare six portraits and intermediate turns](http://127.0.0.1:9206/check.html) · [Rotate and pin](http://127.0.0.1:9206/) · [Measurement record](art-reference/hearth/port-watch-portrait-03.json)

The [identity sheet](art-reference/hearth/port-watch-01/face.png), [uniform sheet](art-reference/hearth/port-watch-01/body.png) and [rear studies](art-reference/hearth/port-watch-01/rear.png) show the same officer in a dark open helmet. The original design specifies 1800 mm. Fit in 1743 mm working space and rescale the joint targets, iris surfaces and OBJ downloads together. The source never shows his bare crown. The short crop and unhelmeted hairline above the temples are inferred from the exposed nape. This study is awaiting visual review.

### Measurements and fit

- Register the 512 px cells separately. The front iris centres are (209,195) and (314,195). The profile detections include invisible far eyes and put the jaw bottom at rows 359 and 358. Use the visible iris at (388,196) or (128,195) and the visible chin at (399,378) or (116,377). Omit the occluded mouth corner as well. Set each globe centre 16 mm behind its surface target. Store the three-quarter observations in the measurement record, excluding them from triangulation. Those views informed later visual adjustments.
- Fit the CC0 anatomical source, keep the ear attached and shape the helix, lobe, cheek and jaw independently. Check the visible eye opening by counting globe pixels in vertical strips. A sharp transition in the first lid adjustment made the corners fold over. A smoother progression over 5.05 mm restored the taper without strict self-intersections. The eyes, mouth backing, eyebrow strands and close crop are all separate from the skin.
- Fit the helmet against the scalp by azimuth and latitude. The front shade, temple cut, exposed ear and lower rear have different rim heights. The shell lining, reinforced edge, hinge pins, fasteners, webbing, strap and keepers are independent parts. The first symmetric sling cut the cheek and the hardware entered the skin. Sample the side envelope in Y and Z on each side independently and also sample the underside at each strap edge. Recheck after rounding the exported vertices. The final skin self and skin versus equipment sweep found zero strict crossings across 216,366 triangles. This excludes coplanar contact, intentional assembly joins, hair roots and any future posed motion.
- Use separate pigment masks for eye exclusions, lips, cheeks, ears, nape, throat and shell. The first neck pass dragged the last valid texel under the chin. Bound samples from the same actor and blend across the throat. The reverse of the ear also needs its own sample when the profile view grazes the outer cartilage. Compare both profiles and the back with equipment on and off. Enlarging turn frames exposed a previously cropped chin and the back of the helmet. The comparison metrics still use rows 0–359.

### Review limits

Mean silhouette intersection over union over six views improved from 80.85% to 94.06%. Mean shared-pixel RGB error increased from 16.19 to 17.50. It increased at the front and in both profiles. Gallery 02 used projected appearance including equipment on the skin. Look at the eye whites, relief behind the ears, inferred scalp, nape and clearance below the sling in the rear turns. The helmet still needs the irregular scuffing and hardware wear of the original. The cut at the lower neck will be covered by the uniform. No animation has been approved.

### Rebuild

Use Node 22, FFmpeg, the verified donor and Python setup from [the reference guide](REFERENCE-FITTING.md). Build into new folders. Keep the original board and its notes unchanged.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export WATCH_BASELINE="$reviews/neutral-cast-02/port-watch"
work=$(mktemp -d)
for pass in first second
do
  node scripts/play/port-watch-portrait.mjs "$ROOK_DONOR" "$work/$pass"
  node scripts/play/port-watch-audit.mjs "$work/$pass" "$WATCH_BASELINE" "$work/$pass.json"
done
diff -qr "$work/first" "$work/second"
cmp "$work/first.json" "$work/second.json"
cmp "$work/first.json" docs/art-reference/hearth/port-watch-portrait-03.json
WATCH_PORTRAIT="$work/first" node --test tests/port-watch-portrait.test.mjs
```

Two independent exports matched, including all 51 images in check.html. Five tests passed including pin replay in memory and rendering the archived comparisons again. To restart the archived viewer on a free port, run `node scripts/play/serve-layers.mjs "$reviews/port-watch-portrait-03" 9206`. The registered study starts with `ee4cd2341dfd6860`.

## Standing 04

[Compare the fixed head over eight standing overlays](http://127.0.0.1:9207/) · [Report](art-reference/hearth/port-watch-stance-04.json)

Keep the exact 03 portrait cut including all vertices of triangles that cross its sloped neck boundary. A level cutoff above the shoulders left too little clearance for the uniform. Lower the outer shoulders with the trapezius, adjust the armpit independently and preserve that sloping boundary. The shoulder band outside the painting fell from 2,565 pixels in the first draft to 33 across the six standing views. The two rear cells still have 891 and 1,011 such pixels.

The donor pose had 330 strict crossings. 316 involved the thumbs and first web spaces and 14 lay in the armpits. Fit each bone direction in sequence, preserve each segment length through the rigid fit, then blend the wrist. A test expecting exact lengths after the soft blend found a discrepancy of about 0.002 mm at the thumb. Check the rigid solve at 1e-9 mm and require less than 0.003 mm drift after that blend. The body check now finds zero strict crossings below the neck. Both wrists and 130 sampled digit markers lie inside the rounded mesh. Closest hand-to-thigh vertex distances were 19.48 and 20.20 mm. Foot clearance at the lowest point is 30.82 mm. These measurements describe the rest pose only.

The four modes isolate stance and camera effects. Mean body-sheet finger error fell from 6.06 to 5.54 native px. Body pose error rose from 5.50 to 7.01 px. Rear finger error fell from 24.16 to 18.60 px, rear pose error from 18.50 to 17.68 px. The near fingertips still fall 16.53 and 14.69 px below the paintings at the rear. The far toe, elbow and turned helmet differ too. A standing turn keeps the same stance and neutral gaze throughout. The 04 page displays an opaque construction silhouette and is read only.

```sh
export WATCH_PORTRAIT="$reviews/port-watch-portrait-03"
for pass in standing1 standing2
do
  node scripts/play/port-watch-stance-review.mjs "$ROOK_DONOR" "$WATCH_PORTRAIT" "$work/$pass" "$work/$pass.json"
done
diff -qr "$work/standing1" "$work/standing2"
cmp "$work/standing1.json" "$work/standing2.json"
cmp "$work/standing1.json" docs/art-reference/hearth/port-watch-stance-04.json
WATCH_STANCE="$work/standing1" node --test tests/port-watch-stance.test.mjs
# Restart on a free port
node scripts/play/port-watch-stance-review.mjs serve "$reviews/port-watch-stance-04"
```

## Bloused cargo trousers and service boots 06

[Compare eight standing views, 24 turns and six details](http://127.0.0.1:9209/) · [Fit audit](art-reference/hearth/port-watch-lower-06.json)

Front and rear paintings locate the pocket lids, hip flaps, fork and knee panels. Both profiles constrain the projecting bellows, leg depth and boot height. In the 1743 mm frame a single trouser shell rises to 997 beneath the fixed 05 jacket. The side pockets run from roughly 590 to 790 and narrow under the hands. The knee patches drop from 577 to 375 in front. Wrinkles gather at 215 over the boot shafts. The boots carry shaped caps, counters, stays, eyestays, nine paired eyelets apiece, knotted cords, layered sole edges and cut treads. Hidden waist tabs, knots and underside grooves are interpretations. Fifteen swatches and four masked projections sample the officer’s standing paintings.

Of 609,142 triangles checked there were no strict crossings against the fixed 04 body, hands or jacket, between cuffs and boots, between the boots, or within individual panels. Separate counts capture 45,982 shell-to-trim contacts and 76,405 contacts between applied details. Sampled gaps in working mm are 2.78 at the waist, 9.02 under the jacket, 4.05 at the knee and thigh, 5.21 at the calf, 12.11 beneath the gathered hem, 4.24 at the ankle, 4.21 at the heel and 9.24 above the sole. Minimum hand-to-trouser vertex distances are 10.66 right and 11.00 left. Each sole has 14 bottom tread panels in contact with y0.

Mean leg outline errors in native pixels are 2.47, 5.91, 2.31, 2.63, 2.37 and 4.07 for body 1–6, then 15.44 and 16.20 for the larger rear views. Boot errors run 4.21–8.61 and 20.65–22.30 respectively. Slimmer shafts improved rear boot errors by about four pixels. The fixed foot spacing remains wider at these angles. Treads project 4–9 px below the body paintings and 16 px below the rear paintings. The folds are more regular across the calves and the cargo pockets squarer in profile.

### Repeat 06

The independent exports and reports matched byte for byte. Four tests passed with the regeneration, geometry, embedded camera and read-only serving checks enabled.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PORT_WATCH_05="$reviews/port-watch-shirt-05"
scratch=$(mktemp -d /private/tmp/port-watch-lower.XXXXXXXX)
for pass in first second
do
 node --max-old-space-size=5100 scripts/play/port-watch-lower-review.mjs "$ROOK_DONOR" "$PORT_WATCH_05" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/port-watch-lower-06.json
PORT_WATCH_06="$scratch/first" node --max-old-space-size=5100 --test tests/port-watch-lower.test.mjs
# When port 9209 is free
node scripts/play/port-watch-lower-review.mjs serve "$scratch/first"
```

## Hands, nails and neck 07

[Standing comparisons and magnified details](http://127.0.0.1:9210/) · [Hand audit](art-reference/hearth/port-watch-hands-07.json)

The 04 wrist and finger chains remain fixed. A local subdivision and relief pass moves original hand vertices by at most 0.831 working mm. Ten independent plates follow the distal fans with a tapered curved rim. They span 6.40–10.68 in width and 6.52–11.42 in length. The 03 head remains fixed. The audit compares trimmed surfaces after the 04 vertex rounding. The rebuild also checks the original 04 trim measured before rounding.

The two sides use separate masks on the officer’s sheets. The 724 px profiles provide the backs of the hands, the obliques provide finger colour and the two 1448 px reverse views provide wrists and palms. The two front thumbnail flecks supply only 23 and 22 usable pixels. Nail ridge, moon and cuticle detail are estimates. Contact shade follows the two closest fingers, cuff slope and collar opening. The knuckles read slightly brighter than painted. The fingers sit farther apart, especially on the left. Each far hand in the rear views is mostly obscured by his hip. Low-angle palm views hold the finger pose fixed. The open shirt neck remains wider than painted in the 05 fit.

The contact check covers 284,510 triangles with no strict hand or nail intersections against the body, garments or each other. Sampled right and left vertex distances are 7.43 and 2.53 at the cuffs, 37.04 and 47.16 at the hem, and 10.80 and 11.16 at the trousers.
### Repeat 07

The two builds and reports matched byte for byte. Five tests passed including the donor rebuild, rendered crops and read-only server.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PORT_WATCH_03="$reviews/port-watch-portrait-03" PORT_WATCH_05="$reviews/port-watch-shirt-05" PORT_WATCH_06="$reviews/port-watch-lower-06"
scratch=$(mktemp -d /private/tmp/port-watch-hands.XXXXXXXX)
for pass in first second
do
 node --max-old-space-size=4800 scripts/play/port-watch-hands-review.mjs "$ROOK_DONOR" "$PORT_WATCH_03" "$PORT_WATCH_05" "$PORT_WATCH_06" "$scratch/$pass" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/port-watch-hands-07.json
PORT_WATCH_07="$scratch/first" node --max-old-space-size=5000 --test tests/port-watch-hands.test.mjs
# When port 9210 is free
node scripts/play/port-watch-hands-review.mjs serve "$scratch/first"
```

## Dressed neutral 08

[Compare fourteen paintings and 24 turns](http://127.0.0.1:9211/check.html) · [Rotate and pin](http://127.0.0.1:9211/) · [Audit](art-reference/hearth/port-watch-standing-08.json)

**Previous cameras** switches between two registrations of the same fixed standing pose. Open a caption to inspect that frame and place a pin. Pin replay restores the study, view, focus, zoom, angle and sixteen switches. The nine layer controls cover the uniform, garment trim and harness, trousers, boots, separate nape strap, cropped hair, helmet, sling and brows. Turning off the sling also hides the nape strap. Covered regions stay opaque blue beneath the clothing.

The 07 surface is continuous through the wrists and neckline. Tests check the 03 hair and helmet, 04 portrait cut, 05 jacket, 06 trousers and boots, and 07 skin and ten nails against their original exports. Each new plate includes a face, backing and four edges. The 54 extra surfaces include a rolled inner collar, ribbed vest insert, folded webbing below the side buckles, waist backing strip and nape web. The 08 pass also separates the radio flap from its case with additional shading, adds wear to the helmet and reduces the highlights on both thumbnails.

The standing paintings show dark webbing behind the ears. The face paintings omit it. Switch off **Nape strap** to compare the portrait version. The first draft wrapped the nose projection around the back of the neck. A front-sector exclusion and a strap-envelope regression check now prevent that. The black mark at the bottom of face 3 is the tip of the radio antenna. A mesh-ID check on body 3 shows it joining the antenna sleeve. The narrow visible gaps at the armpits are background.

The upper garment and nape check covers 226,660 triangles. No strict intersections were found against the skin, within the tested body sections or within individual panels. This check excludes contact between trim pieces, embedded hair roots and joints within the equipment. None of the dressed views, earlier cameras or 24 turns show the covered blue form. Every turn stays within the frame. The comparisons use four samples per pixel.

| Cell | Earlier overlap | Fitted overlap | Earlier RGB error | Fitted RGB error |
|---|---:|---:|---:|---:|
| body-1 | 0.89884 | 0.91559 | 14.165 | 13.628 |
| body-2 | 0.81589 | 0.88129 | 17.06 | 16.035 |
| body-3 | 0.87128 | 0.90982 | 17.105 | 17.355 |
| body-4 | 0.89199 | 0.9085 | 13.14 | 13.38 |
| body-5 | 0.88684 | 0.89835 | 16.148 | 15.86 |
| body-6 | 0.86593 | 0.89973 | 16.737 | 15.933 |
| rear-1 | 0.83704 | 0.82592 | 16.58 | 16.561 |
| rear-2 | 0.82799 | 0.82006 | 16.267 | 16.7 |
| face-1 | — | 0.81746 | — | 14.729 |
| face-2 | — | 0.89586 | — | 21.559 |
| face-3 | — | 0.92427 | — | 19.853 |
| face-4 | — | 0.81939 | — | 15.475 |
| face-5 | — | 0.92328 | — | 17.981 |
| face-6 | — | 0.86948 | — | 19.788 |

The front, side and front-oblique registrations improve silhouette overlap. Both rear registrations lose about one percentage point. The wide shoulder line, sleeve spacing and back yoke remain most apparent at the rear. The profile ears are softer than painted. The helmet and zipper show less irregular wear. The collar has a broader opening, the hands hang more openly, and the boots project lower and farther apart at the rear. The painted foot poses and rear head turns do not share one neutral stance. This study keeps the fixed pose and cameras for review.

### Repeat 08

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export PORT_WATCH_03="$reviews/port-watch-portrait-03"
export PORT_WATCH_04="$reviews/port-watch-stance-04"
export PORT_WATCH_05="$reviews/port-watch-shirt-05"
export PORT_WATCH_06="$reviews/port-watch-lower-06"
export PORT_WATCH_07="$reviews/port-watch-hands-07"
scratch=$(mktemp -d /private/tmp/port-watch-standing.XXXXXXXX)
for pass in first second
do
  mkdir "$scratch/$pass-images"
  node --max-old-space-size=5300 scripts/play/port-watch-standing.mjs "$ROOK_DONOR" "$PORT_WATCH_03" "$PORT_WATCH_04" "$PORT_WATCH_05" "$PORT_WATCH_06" "$PORT_WATCH_07" "$scratch/$pass"
  node --max-old-space-size=5300 scripts/play/port-watch-standing-audit.mjs "$scratch/$pass" "$scratch/$pass-images"
done
diff -qr "$scratch/first" "$scratch/second"
diff -qr "$scratch/first-images" "$scratch/second-images"
cmp "$scratch/first/audit.json" docs/art-reference/hearth/port-watch-standing-08.json
PORT_WATCH_08="$scratch/first" node --max-old-space-size=5350 --test tests/port-watch-standing.test.mjs
```

Two exports reproduced the full folder and all 60 images exactly. Six tests passed including the exported page scripts and an isolated pin log. Serve with `node scripts/play/serve-layers.mjs "$scratch/first" 9211` when the port is free.
