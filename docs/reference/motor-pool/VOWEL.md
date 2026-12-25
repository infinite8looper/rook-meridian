# Speech frames and validation

[Compare expressions and contact](http://127.0.0.1:9222/temples/vowel.html) · [New guide](vowel.png)

Generate a fresh painting **after** the poses, material response and 160 motion samples are frozen. Use the built-in imagegen tool in edit mode with opening.png and attention.png in that order. Do not provide any fitted 3D images. This run used the following prompt.

> Create one precisely matched 16:9 cinematic frame for the original game Rook Meridian. Image 1 is the opening identity and setting reference, image 2 is the image to edit. Advance image 2 by less than a second. This is a locked off camera and an extremely small change. Preserve exactly the framing, character identities, face proportions, scars, hair, skin detail and light, ear stud, posture, ship, hangar, gear, hands, mug and props. Both still gaze down at the metal key. The man on the left remains absolutely still with lips closed and his hand in place. The woman on the right is mid-sentence speaking a serious quiet open ah vowel, her lower jaw dropped naturally approximately a centimetre. Her lips are parted enough to reveal her real upper teeth partially under the upper lip, dark oral cavity and a hint of tongue, with natural tension in cheeks and eyebrows. No smile, no surprise. Her right index and middle fingertips are still planted on the upper edge of the same worn striped triangular metal key. She has just begun to push it toward the man. Slide the entire key and fingertips LEFT by just under HALF the key's own width so its centre is exactly lined up with the centre of the whole image, very slightly lower. Keep its angle, lanyard attached, forearm resting on the bench, other arm stationary. Natural hand anatomy and unchanged finger count. Preserve every other element and the original realistic painterly fidelity. Single unbroken frame only, no writing or overlays.

The resulting 1671 × 941 painting puts the tag near (807, 801) on the common 1672 × 941 canvas. The guide is a new artistic interpretation. It does not define a timestamp or the actual sound at that moment. Keep the painting out of the four-key fit.

## Initial check at 04140f94

Reproduce the [motor pool rehearsal](../../MOTOR-KEYFRAMES.md#reproduce-the-study) and set "$models" to the face landmarker directory as in [the portrait comparison](../../MOTOR-KEYFRAMES.md#compare-the-temples-and-skin-against-the-paintings).

~~~sh
node scripts/play/motor-vowel-review.mjs "$out/temples"
uv run --no-project --with mediapipe==1.3.0 --with opencv-contrib-python==5.1.0.95 python scripts/play/compare-motor-portraits.py --vowel "$out/temples" "$models"
~~~

The script finds the nearest projected plate centre and the widest measured lip opening within 15 frames either side. It decodes these frames from the actual 60 Hz take, dropping only the encoder’s last padding row. The crop selector keeps all three panels on identical image coordinates. The table uses distances in original pixels. The jaw rig additionally reports a 4.40 mm gap at frame 110 and 13.05 mm at frame 103.

| Measurement | Guide | Nearest plate, 110 | Local vowel peak, 103 |
| --- | ---: | ---: | ---: |
| Plate centre distance | 0 | 2.0 | 36.1 |
| Mean Kade landmark distance | 0 | 5.39 | 2.76 |
| Mean Rook landmark distance | 0 | 3.89 | 3.64 |
| Kade inner lip opening | 14.43 | 4.11 | 14.28 |
| Kade mouth corner span | 50.86 | 53.64 | 56.68 |

At 103, Kade’s chin is 6.2 px left of the painting. The lip opening agrees closely. The mouth spreads farther sideways, the upper teeth show more, and the painting shows lower teeth. Inspect the cheek creases and shadows as well as the lip corners. At 110 the tongue control is near 0.87 and the gap is closing. Check against the actual line before changing timing. If the guide ever becomes a fitting target, retain these measurements and obtain another unseen frame for validation.

## Dental fit and fresh rounded check

[Speech comparison](http://127.0.0.1:9222/diction/timing.html) · [New painting](rounded.png) · [Reproduction steps](../../MOTOR-KEYFRAMES.md#speech-geometry-and-validation)

The original vowel painting now guides the fit. Select Open at 103 to compare the old and current dental seating. The audio, jaw controls, head motion, tray and ignition key follow the same tracks. After freezing this version, choose frame 155, the strongest rounding in the final glance. Use the built-in imagegen tool with opening.png then slide.png. Keep rendered frames out of its inputs.

> Image 1 is the original opening for character identity. Edit image 2 only, as a near-identical film frame 1/15 second earlier. Same locked 16:9 camera, same crop, sharp detailed realistic painterly material and skin detail, same lighting, set, background and all objects. The ONLY visible difference should be the woman’s lips, cheeks and chin. She is speaking a low quiet rounded vowel as in ‘oh’ with gently forward lips, subtly narrowed at the corners, a small dark oval aperture about 6 mm tall between the inner lips, teeth mostly hidden, slight tension in the chin. No smile, no surprise or exaggerated pursing. Both still looking down at the key, his lips closed. Keep both likenesses, scars, postures, worn gear, the exact hand contacts with the key and its location and lanyard unchanged from image 2. Single image only, no overlay or writing.

| Kade in the encoded take | Open guide | Frame 103 | Rounded guide | Frame 155 |
| --- | ---: | ---: | ---: | ---: |
| Inner lip opening in pixels | 14.43 | 13.61 | 7.01 | 6.07 |
| Mouth corner span in pixels | 50.86 | 50.77 | 37.00 | 36.33 |
| Mean face landmark distance in pixels | 0 | 2.79 | 0 | 9.74 |
| Chin offset in pixels, right and down positive | 0 | −5.9, +0.8 | 0 | +15.5, −4.9 |

The new open pose improved width while losing 0.67 px of opening. The lower incisors are visible, with a small bright fleck at the far corner still worth checking. On the fresh rounded guide, similar widths hide the high and rightward displacement of the chin and insufficient lip projection. The guide reinterpreted the entire shot slightly, including Rook's chin location. Use the guide as a visual comparison only. These measurements come from the same fixed crops of the encoded film. They do not measure perceived speech quality.

## Isolate the chin offset

Open [Rounded vowel](http://127.0.0.1:9222/diction/proportions.html#vowel-rounded) and toggle Align painting. At frame 155 the chin offset changes from (+15.5, −4.9) to (+1.8, +2.8) px. The middle of the lip opening changes from (+16.0, +1.0) to (+5.0, +3.8) px. The 19 anchors exclude the jaw and lips. The fit changes only the reference image in the viewer. It accounts for translation, scale and in-plane rotation. It cannot isolate depth, yaw, projection or detector error.

At the last push the visually detected lip centre is 7.2 px right of its painted counterpart, while the rigid head marker projects 7 px left of its manual target. These are different measurements. Compare the actual posed surface to the painting before tuning either. Keep the neutral jaw fixed during this step.

## Between reach and push

Generate a fresh image after freezing the pose and mouth controls. For [inbetween.png](inbetween.png), use opening.png, reach.png and slide.png in order. Supply the three paintings alone. Keep the generated image out of the fit. The prompt for this check was

> A single still from a locked-off realistic cinematic game scene in the exact same 16:9 framing as these three source paintings. Image 1 shows the original opening for identity and location. Image 2 is the moment to edit. Image 3 shows the end of the movement. Create the missing frame about halfway from image 2 to image 3, 0.2 second after image 2. Both characters continue looking down at the triangular metal key. The woman has turned her face and tilted her head halfway toward the posture in image 3. Her lips are just parting to speak quietly with a narrow gap, no exaggerated expression, no smile. Her two fingertips are still planted on the key as she slides it gently to the left. The key and her hand are almost at the final position, a little over two thirds of the distance from image 2 to image 3. Same natural anatomy and hand contact, metal key shape, lanyard and stripes. The man is quiet, leaning forward with his hand still. Preserve the scar, the ear stud, wristband, hair, skin texture, ship, tools, mug, lamp cages, lighting, shadows and every set detail. No camera change, no text, no overlays, no panels.

Compare frame 144, 0.20 s after reach. The painting shifts the key beyond its final position. Following it literally would require a reversal. Keep the measured hand contact and judge the face separately. Kade’s mean landmark distance is 23.09 px and Rook’s is 7.40 px in the 1672 × 941 frame. Kade’s chin is 18.3 px right and 13.3 px high. After aligning the face using 19 landmarks the chin is 1.8 px left and 8.1 px low. Her lip opening is 3.05 px against 6.72 px and width is 42.27 against 43.67. Check whether the guide’s extra dip is supported by other views before forcing a rapid head correction.

For comparison, the rounded frame at 155 now gives a mean Kade distance of 5.25 px, down from 9.74, and a lip opening of 5.69 against 7.01 px. Width is 36.94 against 37.00 px. The chin is still 6.5 px right and 4.5 px high. At 103 the opening is 13.69 against 14.43 px. These two paintings have now informed the speech revision.
