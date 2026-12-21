# Held-out speech frame

[Compare expressions and contact](http://127.0.0.1:9222/temples/vowel.html) · [New guide](vowel.png)

Generate a fresh painting **after** the poses, material response and 160 motion samples are frozen. Use the built-in imagegen tool in edit mode with opening.png and attention.png in that order. Do not provide any fitted 3D images. This run used the following prompt.

> Create one precisely matched 16:9 cinematic frame for the original game Rook Meridian. Image 1 is the opening identity and setting reference, image 2 is the image to edit. Advance image 2 by less than a second. This is a locked off camera and an extremely small change. Preserve exactly the framing, character identities, face proportions, scars, hair, skin detail and light, ear stud, posture, ship, hangar, gear, hands, mug and props. Both still gaze down at the metal key. The man on the left remains absolutely still with lips closed and his hand in place. The woman on the right is mid-sentence speaking a serious quiet open ah vowel, her lower jaw dropped naturally approximately a centimetre. Her lips are parted enough to reveal her real upper teeth partially under the upper lip, dark oral cavity and a hint of tongue, with natural tension in cheeks and eyebrows. No smile, no surprise. Her right index and middle fingertips are still planted on the upper edge of the same worn striped triangular metal key. She has just begun to push it toward the man. Slide the entire key and fingertips LEFT by just under HALF the key's own width so its centre is exactly lined up with the centre of the whole image, very slightly lower. Keep its angle, lanyard attached, forearm resting on the bench, other arm stationary. Natural hand anatomy and unchanged finger count. Preserve every other element and the original realistic painterly fidelity. Single unbroken frame only, no writing or overlays.

The resulting 1671 × 941 painting puts the tag near (807, 801) on the common 1672 × 941 canvas. The guide is a new artistic interpretation. It does not define a timestamp or the actual sound at that moment. Keep the painting out of the four-key fit.

## Comparing the two cues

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
