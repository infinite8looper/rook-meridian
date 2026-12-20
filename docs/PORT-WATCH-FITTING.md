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
