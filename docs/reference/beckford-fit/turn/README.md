# Beckford · the stone turn

[Local comparison](http://127.0.0.1:9222/beckford/turn/index.html) · [Watch the turn](http://127.0.0.1:9222/beckford/turn/index.html#film) · [First study](../../../BECKFORD-FIT.md) · [Second guide](inspection.webp)

Van Esch demonstrates that the dark edge holds its angle as the mineral turns in his hand. The collection laboratory, three actors and line come from Chapter 4 at Beckford Research Station. This one-second handheld study follows the painting. The game currently uses a mounted loupe and turntable. The study does not replace that scene or time the spoken performance.

## Guide and staging

The built-in imagegen tool used the single original 1672 × 941 painting `assets/art/beckford-lab.webp`. Its SHA-256 is `406bf5f272dfdfa4280e304dfb8181bacf9259429c1d20954aab7438e3ebe95f`. The output PNG had SHA-256 `d3906fb4e3ab15b1d3205d15a79051edab1a77d88aea1c7bb44314054925d736`. This directory retains that composition at original resolution as `inspection.webp`, encoded with `cwebp -q 95 -m 6`. The painting appears only on the comparison page.

> Use case: precise-object-edit. Edit target and continuity guide: original 16:9 painting of the Beckford laboratory in Rook Meridian. Produce one full-screen cinematic next keyframe from the same locked camera, about one second later. Retain the same three people, exact facial likenesses, clothing, lighting, bench, background and framing. No typography. The older silver-haired scientist on the right is demonstrating that the dark seam inside his violet crystal stays in place while the outer facets turn. He rolls the crystal about 25 degrees around its vertical axis in his supporting left hand, shifting it slightly down and screen-left (about 25 pixels on this canvas) toward the other two. The highlighted faces of the mineral change, while the oblique violet seam preserves its original luminous angle. The thumb and fingertips visibly cradle the crystal and the forearm rotates slightly with it, elbow still on bench. In his raised right hand, he keeps the brass inspection lamp just beneath his eye, tilts it with the crystal to aim down at the changed position. It illuminates the upper facets, his fingers and his beard with warm bounced light. The older man's head inclines slightly and his lips part as he explains. Both younger observers keep their bodies in precisely the same place, their eyes following the stone. Preserve realistic anatomy and contact, five fingers per hand. No changes to the camera position, crop, lens, bench equipment, background, room lighting or overall colour palette.

The second guide moved the faces and bench slightly despite the locked-camera request. Keep the camera, Rook, Kade and the room from the first fit. Preserve their original marks for continuity. Manually register Van Esch's new facial landmarks and lift the stone and lamp positions into 3D at plausible depths. In the original 1672 × 941 projection the adjusted lamp center is (924, 443), about 20 pixels above its painted center, so the thumb, glass and specimen separate. The stone center is (884, 576). The final facial marks have a 7.47 px root mean square error for Van Esch with a worst error of 13.02 px. Rook's 3.62 px and Kade's 3.95 px errors use the first guide's marks. These sparse comparisons do not measure image similarity.

Use the same standing proportions, fit rotation about the base of the skull and move the eyes in their sockets toward the stone. Carry the beard and lip margin with the jaw. Model the palate, gums, tongue and incisors behind the lips. The jaw opens 0.092 radians for a tentative vowel. Keep the bench and lamp support under the original camera. The mineral turns 25° about its vertical axis. Its luminous inclusion tracks the stone center with a fixed plane orientation while the facets turn. The lens tilts toward the stone and rolls 33°. Follow the palm of the left hand rigidly with the stone. In the right hand, articulate three joints per digit around the turning barrel.

A straight wrist interpolation caused finger intersections at samples 15 through 47 despite clear endpoints. To fit the correction, transform the posed hand into a common lamp frame at three-frame intervals. Find its closest vertices to the convex hull of the barrel. Fit the three quadratic coefficient vectors in `motion.mjs` by least squares to keep the nearest point around 0.9 mm off the barrel with extra weight on gaps below 0.76 mm. The envelope vanishes at the two endpoints. Rebuild both elbows from the fixed segment lengths at every step. Check all 61 samples on the actual triangles.

The original raised index nail faced almost edge-on, covering just 13 samples at native resolution. Refit the four outer nail plates along the last bone of each finger and the hand's transverse axis. Search the local skin for a continuous bed under the entire outer ring. Resample the actual surface under all 529 vertices of each nail, keeping its free edge, curved top and cuticle. The final frontal index nail covers 488 samples at twice the width and height. Estimate posed hand normals from adjacent depths to light finger creases and knuckles. Keep the crease and gloss patterns in the original material coordinates. The first study remains intact. The film uses these new materials from its first frame.

Choose a focus point on the illuminated plane 2 mm to the positive X side of the center and 29 mm forward. Set Y from the same plane equation as the violet inclusion. Both eyes converge on this point by frame 30. The upper lids lower as the eyes settle. The two camera-side catchlights are an approximation applied on the moving eye surfaces.

## Review checks

The frontal comparison offers the first pose, three quarter-second steps and the second pose. The alternate cameras show the last pose at ±17° and above the worktop. Independent casts from the physical lens rim and the emitter hit the upper stone facets every frame. The emitter is 2.105 mm forward of the cap. Its lateral displacement from the measured center is below 0.005 mm. The two normals agree within 0.001°. The beam ends 62.24° below horizontal.

| Frame | Minimum screen separation of barrel and stone, px¹ | Lens cap to first facet, mm | Closest hand vertex to lamp, mm |
| ---: | ---: | ---: | ---: |
| 0 | 0.34 | 50.87 | 1.14 |
| 15 | 1.00 | 48.80 | 1.05 |
| 30 | 7.09 | 42.15 | 1.00 |
| 45 | 20.65 | 38.02 | 1.25 |
| 60 | 25.09 | 38.63 | 0.88 |

¹ A conservative lower bound from projected principal triangles along screen directions sampled one degree apart. The first pose still appears nearly tangent at native resolution.

- All 61 samples have zero tested crossings between the hands, including all ten nail plates, and the two props. Nearest hand vertices stay 0.65–1.30 mm from the lamp and 1.30 mm from the stone. The render-time checks on the sampled views include selected clothing, pilot and bench geometry. They exclude small decorative rings, strand self-contact, hidden chair contact and finger self-intersections.
- The regression inspects post-solve joint transforms at 60 Hz including both endpoints. It checks 58 Van Esch segments, 60 Rook segments and 60 Kade segments, totalling 10,858 comparisons against the calibrated rest pose. It independently compares adjacent socket positions and the thirty-three forearm twist transforms on each pilot arm. The test also injects deliberate 0.01 mm errors. The tolerance is 10⁻⁹ m. The aperture and mineral tests use transformed triangles.
- Rook's raw wrists match the bind. Kade's calibration moves the left wrist +5.553 mm and the right wrist −11.522 mm along the local X axis. The raw left forearm is 249.770 mm and the calibrated one 249.432 mm. The right changes from 247.451 to 246.696 mm. These are fixed offsets in the close-up rig. Neither changes during the motion.
- Van Esch's fingers, jaw and lower teeth move through rigid joint transforms. The study checks the lower incisors again at mesh vertices. Pilot fingers and closed jaw markers follow fixed palm and skull frames. The pilots hold their poses. Van Esch's hidden legs follow the torso without a seated lower-body solve. Skin weights, cloth, wrist fullness, hair and blended lips are outside bone-length checks.
- The left camera loses part of Van Esch's face to his raised hand. Fingernails, sleeve folds, shoulder shapes and the laboratory fit still differ from the painting. The native-resolution intermediate views show more aliasing than the supersampled final pose. A performance pass still needs the actual dialogue cadence and full-resolution playback.
- In the verified 61-frame decode the largest mean changes on the 8-bit luminance scale occurred at frames 29 for the eyes (5.53), 24 for the grip (5.62) and 32 for the stone (9.24). The stationary window stayed within 0.006. Review of adjacent crops showed the largest changes during the middle of the movement. The near eye remained visible in all samples. The far eye emerged from behind the hand as the lamp moved aside.

## Reproduce

Use the first study's accessible model folders and review server, Node 22 and ffmpeg. Run from the repository root. The close-up pilot test skips if the external assets are absent. The JSON fixtures let the Van Esch skeleton and optic tests run without those assets.

```sh
root="$HOME/Library/Application Support/Rook Meridian"
van="$root/Reviews/van-esch-standing-08"
cast="$HOME/Library/Caches/Rook Meridian/shoulder/cast"
out="$root/Hearth/beckford/turn"
work="$HOME/Library/Caches/Rook Meridian/beckford"
scripts=scripts/play/beckford-fit-turn
refs=docs/reference/beckford-fit/turn
mkdir -p "$out" "$work"
node --test tests/beckford-fit*.test.mjs
node "$scripts/reference.mjs" "$van" "$work/bind.json"
cmp "$work/bind.json" "$refs/bind.json"
node scripts/play/beckford-fit-joints.mjs "$van" "$cast" "$work/joints.json"
uv run --no-project --with numpy==2.5.5 --with scipy==1.18.1 python "$scripts/solve.py" "$work/joints.json" "$work/key.json"
cmp "$work/key.json" "$refs/posture.json"
node --max-old-space-size=6200 "$scripts/clearance.mjs" "$van" "$out/contacts.json"
node --max-old-space-size=6600 "$scripts/render.mjs" "$van" "$cast" "$out" front 2
for lens in left right over frame-15 frame-30 frame-45
do
  node --max-old-space-size=6600 "$scripts/render.mjs" "$van" "$cast" "$out" "$lens" 1
done
node "$scripts/film.mjs" "$van" "$cast" "$out" "$work" 2
```

The renderer also accepts `frame-0` through `frame-60` at either sampling scale. Render the first study in the parent directory for comparison. Generated images and measurement files stay outside the repository.

The movie command takes a worker count as its last argument. Each run makes a fresh temporary directory and launches a Chapter 4 game VM per sample. Save the color, depth and mineral buffers, draw Van Esch from the complete standing model at that same pose and apply the moving lamp. Encode the 1672 × 941 frames at 1152 × 648 with H.264, then use ffprobe and a full grayscale decode to verify all 61 frames at 60 fps. Including the last pose gives a one-second interval between the first and last samples plus one frame of display time. The local player supports normal, half and quarter speeds, frame stepping and replay. The motion report includes per-frame eye rays, visible nail coverage and mean luminance changes over the eyes, hand, stone and window for spotting sudden transitions.
