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
