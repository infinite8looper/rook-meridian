# Tobin · Hands and collar 08

[Compare hands](http://127.0.0.1:9130/#hands) · [Collar](http://127.0.0.1:9130/#neck) · [Portrait angles](http://127.0.0.1:9130/#portrait) · [24 turns](http://127.0.0.1:9130/#turns) · [Measurements](art-reference/hearth/tobin-hands-08.json)

The left pane shows the painting. The right shows the model in the same camera and crop. Select a pair to enlarge, then use the arrow keys to move between views. **Overlay** and **Model** control the mix. **Construction** turns off the skin and portrait finish. The garment colours stay on. **Hand landmarks** adds the detected wrist and finger joints in gold and the projected ones in mint. The turnaround shows the nearer arm every 15° with the finish on.

## What to inspect

- Compare the front and both side views for the line from cuff to thumb, the high knuckles, gaps between the curved fingertips and the exposed edges of the nails. The front painting provides only 17 and 20 source pixels inside the two thumbnail masks. Their colour anchors all ten plates. Ridges, cuticles, wear, vein branches and the hidden palm folds are interpretations.
- The arms keep the [04 pose](TOBIN-FITTING.md). The average distance across 200 finger joints on the six body views is 3.56 original pixels. The two higher resolution rear views show the largest differences. The visible fingers sit about 15 pixels low in both. Mean distances are 17.27 and 16.92 pixels. The opposite fingers visible in the paintings disappear behind the clothed body. Those two forearm crops have no detected hand landmarks. Their visible area below 835 mm is zero. No measurements or pictures use a wrist correction.
- Inspect the chin and the open shirt at the front and oblique angles. The shirt conceals the added throat finish in both profiles and from the back. The visible upper nape keeps its 03 treatment. The comparison contains 14 hand or forearm pairs and 14 collar pairs across the standing and portrait cameras. This is a standing study. Grasping, bent wrists, posed clearance and moving light remain untested.

## How it works

The [fifteen masks](../scripts/play/tobin-hands-pigment.mjs) use Tobin's own 01 paintings. The JSON records polygon boundaries in native cell coordinates, pixel counts before padding and mean RGB. Separate rear arm, wrist, hand and finger pad samples supply each side. The knuckles come from the two profiles. The throat, chest and nape come from the front and back portraits. Fine contrast is sampled in resting coordinates. The large thumb-side tendon follows the front view. Creases follow the knuckle chains and a depth test darkens tight spaces near the cuffs.

The [skin pass](../scripts/play/tobin-hands.mjs) reads the continuous 04 mesh rounded to 0.001 mm. It changes colour only. Every nail mask grows from the direction and width of an existing recessed nail bed. Its core covers 22 to 47 connected vertices and shares none with another plate. Each nail appears in at least one turn. The [renderer](../scripts/play/tobin-hands-render.mjs) restores the 03 hair and eye materials and uses the shirt, lower costume and apron as occluders. The portrait pass is limited to the upper body. The additional neck treatment fades to zero by 1480 mm.

The [audit](../scripts/play/tobin-hands-audit.mjs) uses 20 finger landmarks per measured hand. It excludes the wrist from the mean. Positive offsets mean right or down in the image. Colour comparisons sample painted pixel centres only where the selected arm is visible in the same projection. A painted nail can land on ordinary skin or outside the hand. A zero count has no mean. The colour errors use the same regions that supplied pigment, so they only diagnose local lighting or registration differences. In rear-2 the left forearm is visibly darker than the painting. Mean RGB is 128, 87, 69 against 157, 108, 85 over 4,264 common samples. The two painted nail patches overlap just zero and two samples of the model arm. They cannot validate the placement of the nail beds.

Area counts divide the number of covered samples by four for the 2× raster on each axis. The renderer checks every changed RGBA sample against the position, layer and material limits of the hand and neck stage. The report records changes outside those limits in `offRegion` and changes at or above the portrait cut in `above`. Both counts should be zero. The checks cover the final skin pass. The [earlier studies](TOBIN-FITTING.md) document geometry and garment fit.

## Rebuild

Use Node 22, FFmpeg and the [local donor environment](CAST-FITTING-GUIDE.md) for `ROOK_DONOR` and `ROOK_PYTHON`. Keep the original local review intact. The exporter requires fresh paths. With the donor and portrait available the test also regenerates the page and compares the digest and measurements in a temporary directory.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export TOBIN_PORTRAIT="$reviews/tobin-portrait-03"
work=$(mktemp -d)
export TOBIN_HANDS="$work/tobin-hands-08"
node scripts/play/tobin-hands-review.mjs "$ROOK_DONOR" "$TOBIN_PORTRAIT" "$TOBIN_HANDS" "$work/08.json"
cmp "$work/08.json" docs/art-reference/hearth/tobin-hands-08.json
node --test tests/tobin-hands.test.mjs
```

To serve the saved comparison on a free port 9130 run `node scripts/play/tobin-hands-review.mjs serve "$reviews/tobin-hands-08"`. The server verifies the saved HTML digest and serves only the index on loopback. The page contains images and controls. The donor and meshes stay outside it.

All six focused tests passed with the donor, portrait and exported page available. A fresh rebuild matched the report and HTML digest. The served index matched the local file byte for byte. The controls were exercised in a JavaScript VM. Browser layout and interaction speed remain unverified.
