# Senet at Tobin’s service door

Jeremy requested a one-scene review before a wider visual rollout. We chose the Greyhaven service door. The subject is the moment in chapter five when Mara Senet checks the service yard and tells Rook how she came back to Greyhaven. The composition reference is the original 1672 × 941 painting. [Painting](../assets/art/tobin-back-door.webp)

## Reproduce the comparison

From the project root run `python3.11 scripts/review-senet-door.py` with Pillow, Node 22, Chrome and FFmpeg available. Open `dist/review/senet-door/index.html`. The command builds the current game, enters the real Greyhaven visit and advances its dialogue controls. It captures a full-resolution frame at the painting's aspect ratio, a separately rendered 3344 × 1882 WebGL detail frame, a 156-frame turn and a phone screenshot with normal controls. Use the slider to inspect registration, open the full-size pair to inspect texture detail, and watch the turn. To compare the software renderer, add `--canvas --output /private/tmp/senet-door-canvas`. The output page records the source bundle digest. The generator always takes new footage.

## What to measure before modeling

Place landmarks in the composition using fractions of image width and height, measured from the top left. In the doorway painting the visible eyes sit around (0.47, 0.26), the warm lamp around (0.18, 0.16), and the inside edge of the chipped yellow jamb around x = 0.93. The top of the hair nearly touches the frame. Senet’s near shoulder fills the lower left of her silhouette. Her torso faces down the quay while she looks back at the pilot. The wet walk recedes beneath the gantry. The parked ship enters from the right. These are positions to compare visually at the same field of view. Camera transforms, contact points, light and perspective measurements stay in metres in the game.

Identify which details must change with viewpoint or motion. Here they include the near shoulder, lowering sleeve, edge of the collar, lamp cage, door casings, drawer handles, projecting gunwales, railings, roof truss and ship landing feet. Model them independently. Keep each paint or textile sample on its intended physical surface. A camera move should reveal its depth, reverse side and attachments.

## Iteration log

| Observation in a fresh game frame | Change and follow-up |
| --- | --- |
| The first wide doorway had the eyes halfway down the frame. A slab and the shipping rack filled the foreground. The camera looked across an industrial wall. | Set a dedicated lens and eyeline for the existing dialogue cue. Moved the trolley to the side while she speaks. The first part of her movement now turns towards the grips before the wheels travel. Check the approach again with the ordinary game interface visible. |
| A closer shot exposed crossed straps towards the viewer while the face pointed the other way. Jeremy also flagged a visibly impossible head turn. | Establish which direction the feet face, rotate the rib cage with the glance, then limit the remaining head rotation relative to the chest. Allow the eyes to finish the movement. Inspect the return to the cart at quarter speed, including the transition from hands at rest to physical contact. |
| At native resolution the shirt sampled gray studio backing, the base of the neck crossed the collar, and giant creases repeated on the torso. | Review the full-resolution wardrobe sheet before sampling. Fit shoulder caps, collar opening, front placket and back yoke to the body. Keep a separate sample for each garment material, register UVs to its actual panels and check the reverse side. A larger screenshot alone preserves those defects. [Wardrobe sheet](../assets/art/senet-fieldwork.webp) |
| The yard was dark, a flat steel wall filled the sidelight and the sky read as sunset. | Opened the sidelight in the bulkhead. Built a cage lamp, tally drawers, masonry walk, supported packet and crane bridge. Rectified small areas of enamel, brass, wet paving and door paint onto their corresponding 3D parts. The overcast uses colours sampled above the quay. Inspect obstruction, foot support, repeated reflections and the depth behind the rail from both sides. |
| The first tooth fit exposed white fragments on closed lips. | Compared rest and speech from the front and profile on both rendering paths. Set back the lower arch and adjusted lip closure; the upper arch stays on the skull. Check the real recorded line as well as pose extremes. |

## Carrying this method to another shot

1. Select a specific story beat and its existing painting, or make a dedicated reference when a beat lacks one. Record the focal subject, landmarks, camera height, lens, light sources and movement through the set.
2. Enter through the actual mission step and capture a clean frame at the reference aspect. Keep a separate ordinary gameplay frame so prompts and mobile cropping stay visible. Compare the initial frame before building details.
3. Block the camera, people, floor, openings and foreground silhouettes. Use the full-size wipe to check their relationships. Check a second viewpoint and the reverse side of clothing before baking materials.
4. Add load-bearing structures, working mechanisms, wardrobe construction and surface maps. Sample textures in their own plane. Inspect at native pixel size for duplicated features, gray backing, stretching and geometry crossing another surface. Relight the shot from its practical lamps and the local exterior.
5. Animate the accepted blocking. Keep feet, grips, sleeves and the moved object together. Capture the launch into movement and the settling pose as well as the still. Test a saved visit, native WebGL, the Canvas fallback and a phone viewport. Record remaining differences and route to independent review, then Jeremy’s final visual sign-off.

The first review delivered to Jeremy used source bundle `0e3e925f8bb8523e`. Its full-size comparison is 3344 × 941 with both images at native resolution. The separate 3344 × 1882 game render uses a second camera render at that viewport size. The movement film is 1672 × 942, 24 fps and 6.5 seconds. The phone capture is 780 × 1688. The independent wardrobe review compared front and back, located a rectangular seam and a second collar in the first fit, and checked their removal. The opt-in study hides the interface after navigating the real conversation. The phone shot retains it.

**Review status** Jeremy’s decision on this scene is pending. The rest of the cinematic refresh is held for his feedback. Gameplay parity proceeds independently.
