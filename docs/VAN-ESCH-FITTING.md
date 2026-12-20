# Van Esch · portrait 03

[Compare the six paintings with 03 and gallery 02](http://127.0.0.1:9153/check.html) or open [the rotating head and pin viewer](http://127.0.0.1:9153/?view=face-1). This is a neutral portrait for review. It has no gameplay or animation changes.

The [original researcher design](../assets/art/beckford-researcher.webp) and [Van Esch 01](art-reference/hearth/van-esch-01/reference.json) establish the heavy brow, age lines, pigmentation across the cheekbones, waved silver hair parted on his left, short moustache and beard, exposed lobes and red paisley scarf. The tan coat, lower scarf, calipers and their attachments belong to later clothing work. The three upper scarf folds here give the throat a removable boundary. They are a portrait approximation, with an opaque blue shoulder support.

## Measurements

[The audit](art-reference/hearth/van-esch-portrait-03.json) includes 26 triangulated points in millimetres, the marks in their original 512 px cells, camera frames, the 02 and 03 comparison and hashes. The 01 files are unchanged. The nominal height is 1,743 mm. Body 1 places the crown, average pupil line and floor at rows 9, 60.6 and 706, giving 1,613.963 mm for eye height. The first rear mask started at the coat. The in-memory correction follows his painted head and rejoins the detected edge at row 260. The resulting span runs from 27 to 1,385. Full-body poses and camera offsets still need their own review.

Face 3 had no automated facial landmarks. Face 5 included an impossible far iris. The profile measurements use only the visible side. Front iris coordinates are (227, 211) and (323, 208). The corresponding near-eye points are (373, 195) and (149, 191) in profiles 3 and 5. The ocular inserts are centred behind the measured surfaces. Their final centres are stored separately as `rest` in the exported joint file. Ear conchae were observed near (233, 227) and (286, 221), with lobes near (246, 272) and (272, 267). The front lip break is at (278, 306). The skin of the chin is inferred around row 359 under a beard extending to about 370.

The front and true profiles drive the landmark solve. The two pupils and glabella register the oblique cameras. Their remaining observations check the projection, so these are partial holdouts. The rear has no face landmarks. Pixel residuals measure the triangulated marks projected back into the paintings. They do not measure the final rendered contour.

| Face | Yaw | Roll | Points | Mean error px | Largest px |
|---|---:|---:|---:|---:|---:|
| 1 | 0° | −1.52° | 26 | 2.62 | 7.47 |
| 2 | 30.25° | −2.10° | 21 | 4.47 | 14.09 |
| 3 | 90° | 0° | 20 | 2.38 | 6.70 |
| 4 | 180° | 0° | 0 | — | — |
| 5 | −90° | 0° | 20 | 2.19 | 6.05 |
| 6 | −27.5° | −2.55° | 21 | 6.84 | 11.80 |

The measured male CC0 donor is fitted afresh. Local edits address the ear rims and lobes, under-eye folds, sockets, malar volume, jaw and throat. The head is subdivided twice in the detailed region. The ocular inserts have separate sclera, limbus, iris and pupil zones. An interior closure darkens the lip join. His own profile and frontal skin masks omit brows, eyes and facial hair. Separate samples supply the lip line, under-lip colour, cheek, temple, ear, lower jaw and throat. No projected face reaches the back of the head.

The swept locks and occipital curls follow hand-placed curves. The root surface conforms to this head along rays cast from inside the skull. Temple wisps, brow hairs, lashes, moustache and beard attach to independent local depth measurements. Hair-only patches on all six paintings provide lowlights. Their weights follow each lock's angle on the head, so the colour stays fixed through a turn. Root shadows and the highlight along each filament are separate. The model has 10,279 tapered fibres and 1,245,208 triangles including the head, inserts and scarf.

## Comparison

Each measurement uses rows 0–359 at four samples per pixel. IoU is silhouette intersection divided by union. RGB is mean absolute channel error on shared pixels. The original image mask also includes some collar and scarf. Higher IoU and lower RGB are preferable.

| View | IoU 02 | IoU 03 | RGB 02 | RGB 03 |
|---|---:|---:|---:|---:|
| face-1 | 0.897 | 0.915 | 16.70 | 23.47 |
| face-2 | 0.891 | 0.903 | 29.67 | 24.71 |
| face-3 | 0.860 | 0.930 | 21.23 | 25.19 |
| face-4 | 0.805 | 0.909 | 31.95 | 21.91 |
| face-5 | 0.846 | 0.935 | 21.99 | 22.62 |
| face-6 | 0.798 | 0.916 | 30.70 | 26.36 |

The fitted silhouettes improve on all six gallery views. The revised lowlights improve colour in every view over the previous fitted candidate. The six-view mean error fell from 27.92 to 24.04. Two fresh exports and their reports matched byte for byte. All seven tests passed. A scratch server accepted a matching pin and rejected the wrong study, an incomplete flag sequence and a standing view. The front and profiles still differ from the paintings in colour. His cheek beard reads more evenly trimmed and denser toward the corners than in the design. The upper lip looks darker, the exposed forehead is slightly taller and some waves are more regular through the crown and in the rear view. Fine flyaways can form a thin bright fringe. The scarf pattern stretches on the return at the back, with a narrow edge of the underlying support visible below the fold in profile. Check these visually before adopting this head.

Twenty-four rendered views at 15° intervals show no exposed skin in the tested crown and posterior regions. The two profiles show only the near eye. Iris and sclera cover 9 and 45.25 native pixels in the right profile and 8.75 and 46.25 in the left. The back shows neither iris. The rounded head and mouth closure have zero strict triangle crossings across 134,044 triangles. These checks cover the head and lip insert. The hair roots intentionally enter their support, and the scarf is still awaiting its final garment fit.

A useful guide addition would be to compare hair shade at the root separately from its highlight and to inspect a full turn after moving the nape. A silhouette can match while the ear opening is obscured or skin peeks through near the crown.

## Reproduction

Use Node 22, ffmpeg, the verified CC0 donor folder in `ROOK_DONOR` and the fitting environment's Python in `ROOK_PYTHON`. Run from the repository root. The export and audit refuse to replace a previous study.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
export VAN_ESCH_BASELINE="$reviews/neutral-cast-02/van-esch"
scratch=$(mktemp -d /private/tmp/van-esch-review.XXXXXXXX)
for pass in first second
do
  node scripts/play/van-esch-portrait.mjs "$ROOK_DONOR" "$scratch/$pass"
  node scripts/play/van-esch-audit.mjs "$scratch/$pass" "$VAN_ESCH_BASELINE" "$scratch/$pass.json"
done
diff -qr "$scratch/first" "$scratch/second"
cmp "$scratch/first.json" "$scratch/second.json"
cmp "$scratch/first.json" docs/art-reference/hearth/van-esch-portrait-03.json
export VAN_ESCH_03="$scratch/first"
node scripts/play/van-esch-turns.mjs "$VAN_ESCH_03" "$scratch/turns"
node --test tests/van-esch-portrait.test.mjs
```

The archived folder is `$reviews/van-esch-portrait-03`. Serve it with `node scripts/play/serve-layers.mjs "$reviews/van-esch-portrait-03" 9153`. The workbook loads only portrait views. Six toggles separate wave volumes, combed strands, flyaways, brows and lashes, beard and moustache, and scarf. Trace, observations, outline, materials and fine sampling complete the eleven pin flags. The comparison is read-only. Pins use a separate local log keyed to the exported study. Reproduction and pin smoke tests use scratch only.
