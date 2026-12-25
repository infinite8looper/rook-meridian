# Tobin · Standing 09

[Turn and pin](http://127.0.0.1:9133/) · [Compare the paintings](http://127.0.0.1:9133/check.html) · [Details](http://127.0.0.1:9133/check.html#detail) · [24 angles](http://127.0.0.1:9133/check.html#turn) · [Measurements](art-reference/hearth/tobin-standing-09.json)

## Review

Start with **Overlay pairs** on the comparison page. Drag **Model opacity** and compare the crown, shoulder slope, chest pocket, hand clearance and boot angle. **Previous standing cameras** changes only the projection of the eight full standing views. Their two camera options share a pose. The 16 close views always use the fitted cameras.

Select a caption for the interactive viewer. Turn by dragging the model or pressing the arrow keys. **Match camera** resets the zoom and turn. Select **Place pin**, click either pane and save the note. Restoring a saved pin brings back the view, framing, zoom, rotation, camera option, layers and sampling settings. Pin logs belong to the exact build and sit next to the study folder.

- [Front](http://127.0.0.1:9133/?view=body-1) and [profile](http://127.0.0.1:9133/?view=body-3) show the slope of the rolled sleeves, apron and boots. The heel placement and foot rotation differ from the paintings. Knee folds and leather highlights are softer.
- [Close portrait](http://127.0.0.1:9133/?view=face-1) and [left collar](http://127.0.0.1:9133/?view=face-6&focus=collar) show a higher, more open collar with broader corners. Compare the sharper ear edges, less separated curls and smoother skin around the eyes. The 03 head geometry is unchanged.
- [Chest](http://127.0.0.1:9133/?view=body-1&focus=torso) shows the spring calipers and buckles. Hiding the apron also hides the calipers. [Back](http://127.0.0.1:9133/?view=body-4&focus=hips) shows the crossed straps and tied bow.
- [Rear right](http://127.0.0.1:9133/?view=rear-1&focus=right) and [rear left](http://127.0.0.1:9133/?view=rear-2&focus=left) retain the [08 hand differences](TOBIN-HANDS.md). The visible fingers sit about 15 original pixels low, the far fingers disappear behind the clothing, and the rear left forearm is darker.

## What the comparison measures

The [assembly](../scripts/play/tobin-standing.mjs) verifies the rounded 04 skin and finger chains, the 03 head cut and the 05 shirt, 06 lower costume and 07 equipment against [08](art-reference/hearth/tobin-hands-08.json). It restores the archived eyes and hair and uses the same [material passes](../scripts/play/tobin-standing-finish.mjs) on the full figure. All 7,987 parts and 2,426,113 triangles are for review. The one continuous skin has 208,894 triangles. The viewer is a separate local study. Animation, game integration and posed contact remain untested.

The [audit](../scripts/play/tobin-standing-audit.mjs) reports silhouette intersection over union, mean absolute RGB channel difference over shared foreground, and distances from detected body joints in original pixels. The higher resolution rear paintings have a different pixel scale. The previous option restores the full camera, including that scale. The silhouette improves in six views and declines in front and back. Colour error increases in four views. The front joint error also increases slightly.

| View | Earlier overlap | Fitted overlap | Earlier RGB error | Fitted RGB error | Earlier joint error | Fitted joint error |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Front | 93.64% | 93.59% | 17.91 | 17.98 | 3.92 | 4.00 |
| Right oblique | 87.19% | 87.67% | 19.69 | 19.81 | 8.99 | 4.82 |
| Right profile | 87.20% | 89.64% | 20.31 | 20.66 | 12.33 | 10.15 |
| Back | 91.66% | 90.54% | 17.81 | 17.72 | 6.55 | 6.30 |
| Left profile | 83.50% | 87.58% | 22.67 | 20.98 | 9.02 | 8.54 |
| Left oblique | 87.50% | 88.72% | 20.57 | 19.86 | 8.71 | 6.33 |
| Rear right | 82.97% | 84.88% | 20.87 | 20.55 | 32.94 | 22.66 |
| Rear left | 81.11% | 83.72% | 19.67 | 19.85 | 27.56 | 20.51 |

The construction material stays blue under removable clothing. At oblique angles, a narrow area of the upper shoulder is visible inside the collar. It keeps the 03 skin colour. At 45° and 315° this region covers 1.25 and 1.5 pixels respectively at four samples per pixel. No blue samples appeared in the 14 fitted views, eight earlier projections, 16 detail crops or 24 turns. All ten nail beds appear during the turn. None of the full standing views or turns touch the frame edge. The portrait shoulders naturally extend past the crop. These checks leave visual approval open.

## Rebuild

Use Node 22, FFmpeg and the [donor and Python environment](CAST-FITTING-GUIDE.md) used for [04](TOBIN-FITTING.md). Export to a fresh directory. The audit adds the read-only comparison without changing the pin identifier.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export TOBIN_PORTRAIT="$reviews/tobin-portrait-03"
work=$(mktemp -d)
export TOBIN_STANDING="$work/tobin-standing-09"
node --max-old-space-size=6000 scripts/play/tobin-standing.mjs "$ROOK_DONOR" "$TOBIN_PORTRAIT" "$TOBIN_STANDING"
node --max-old-space-size=6000 scripts/play/tobin-standing-audit.mjs "$TOBIN_STANDING" "$work/09.json"
cmp "$work/09.json" docs/art-reference/hearth/tobin-standing-09.json
node --max-old-space-size=6000 --test tests/tobin-standing.test.mjs
```

When port 9133 is free, restart the archived study with `node scripts/play/serve-layers.mjs "$reviews/tobin-standing-09" 9133`. Tests exercise the controls in a JavaScript VM and post notes only to a temporary copy. Browser layout and interaction speed remain unverified.

Two independent final builds matched byte for byte, including the report and all nine files. All six focused tests passed. The live files matched the archive after the server inserted the comparison link and study identifier into the viewer. The live study had zero pins at verification.
