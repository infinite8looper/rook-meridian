# Senet at Tobin’s service door

Jeremy requested a one-scene review before a wider visual rollout. We chose the Greyhaven service door. The subject is the moment in chapter five when Mara Senet checks the service yard and tells Rook how she came back to Greyhaven. The composition reference is the original 1672 × 941 painting. [Painting](../assets/art/tobin-back-door.webp)

## Reproduce the comparison

### December 6 doorway stance and fabric detail

Jeremy reported that the outfit looked backwards, the head pointed in an impossible direction and the render looked low-resolution. Check the pose first with the camera and lighting locked. Identify the shirt opening, rear yoke, near sleeve and two sides of the harness on the painting and in a frame of the speaking actor. In the earlier game frame, the camera looked at the shirt from 64° off its front axis. The near arm hid the strap on Senet’s back. A separate browser comparison rotating the actor with the wardrobe and camera untouched brought the rear strap into view.

In the revised shot Senet plants her feet across the doorway. At the end of the glance the camera views her chest from 86° and her face from 26°. Her shoulders contribute about 18° during the turn. The head turns up to 61° relative to the chest, with the eyes leading. The front placket and rear strap appear on opposite sides of the near sleeve. Check those landmarks again when the dialogue advances into the cart reach. The regression exercises the handoff, both grips and the settled shirt angle.

Inspect the sleeve under the same side light. Four oblique creases give the upper arm a changing silhouette from the shoulder to the elbow. The raised shoulder pad, stitch runs and buckles sit on the moving strap. The fabric bake samples two unscaled patches from the illustrated sleeve for scuffs and damp speckling, removes their broad illumination, and wraps that detail over the existing twill. To reproduce the atlas, run `python3.11 scripts/print-senet-cloth.py` with NumPy, SciPy and Pillow installed.

Run `python3.11 scripts/review-senet-door.py` for the full shot. The default view now opens on the complete game frame, with the comparison slider at its right edge. The WebGL still uses a 1672 × 941 CSS viewport at 3× density, producing 5016 × 2823 scene pixels. The software still and the larger movement study use 3344 × 1882. The generator checks each drawing buffer and decodes both recordings. At native scale, compare the edges and texture of the shoulder against the broad, still under-detailed surfaces across the yard. Jeremy’s review covers this scene before another scene receives the same treatment.

### December 6 portrait and wardrobe revision

The front of Senet’s face now comes from a 1254 × 1254 source. The side of the head still comes from the 627 × 627 wardrobe profile. The live skin atlas is 2048 × 2048. Register the two views independently. The front landmarks in the bake include the two pupil centres, the mouth seam, the nasal tip and the chin. Keep the original at full resolution until the final UV bake. Both source images and the finished atlases are in version control. [Front portrait](../scripts/art/senet-front.webp) · [Wardrobe sheet](../assets/art/senet-fieldwork.webp)

To repeat the fit, run `python3.11 scripts/fit-hearth-heads.py /path/to/base.obj --role senet` with the pinned MakeHuman mesh, then `python3.11 scripts/print-senet-cloth.py`. The front plate also supplies the neck, leather abrasions and collar. Check the thread size against the neighboring sleeve. The first collar bake turned specks from the portrait into large flecks on the folded cloth. The revised bake retains the broader dye variation, restores the sleeve’s twill spacing and follows the pressed edge with individual stitches.

During the turn, watch both eyes before and after the shoulders move. Each eyeball carries the portion of its original iris that appears in the portrait. The hidden part of the iris is reconstructed from its lower half. The eyelid shadow stays at its own coordinates as the iris moves beneath it. The harness follows the surface of the shoulder and the seam rises 25 mm while Senet stands at the door. Her chest supplies about 18° of the turn, with a maximum of 45° between the chest and head in yaw. The shoulder settles before her hands take the trolley. Check both renderers, then advance the line during the turn and reload during the reach. Inspect the open-mouth tooth edges, cheek-to-neck silhouette and the yard beyond the door before giving visual sign-off.

The built-in image generation tool received the front-left portrait tile and this prompt:

> Identity-preserve material source for a playable 3D character. Restore this exact straight-on portrait of Mara Senet as a very high resolution square master, 2048x2048 or larger. Her identity, sun-worn skin color, exact expression, asymmetry, eye color, nose/lips, near-black loose curly updo, ochre shirt and leather straps, level head facing directly forward, closed lips, anatomy, flat diffuse lighting, crop and plain grey backdrop must be preserved. Reconstruct convincing sharp fine detail of skin pores, eyelashes separating into individual hairs, dark brown radial iris fibres, eyebrow fibres, small freckles and fabric yarn. Same proportions and landmark positions relative to the image edges as the supplied full square. Natural unretouched portrait, subtle, no glamour grading, no sharpening outlines, no illustration look, no letters or text. Single full square portrait, not a comparison.

### Capture the live scene

From the project root run `python3.11 scripts/review-senet-door.py` with Pillow, Node 22, Chrome and FFmpeg available. On the current Mac, `/opt/homebrew/bin/python3.11` has Pillow installed. Open `dist/review/senet-door/index.html`. The command builds the current game, enters the real Greyhaven visit and advances its dialogue controls. It captures a full-resolution frame at the painting's aspect ratio, a separately rendered 3344 × 1882 WebGL detail frame and matching 156-frame film, an independent 1672 × 942 recording of the turn and a phone screenshot with normal controls. Use the slider to inspect registration, open the full-size pair to inspect texture detail, and watch the turn. To compare the software renderer, add `--canvas --output /private/tmp/senet-door-canvas`. The output page records the source bundle digest. The generator always takes new footage.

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

The first review delivered to Jeremy used source bundle `0e3e925f8bb8523e`. Its full-size comparison is 3344 × 941 with both images at native resolution. The separate 3344 × 1882 game render uses a second camera render at that viewport size. The initial film is 1672 × 942, 24 fps and 6.5 seconds. The high-resolution review now renders the same 156 frames again at 3344 × 1882, with lossless intermediate frames. The review page plays this film by default and selects the still-image source according to viewport and display density. The live game is on the left in both comparisons. The first phone capture was 780 × 1688. The current review recipe captures the same 390 × 844 viewport at 3× display density (1170 × 2532), with the dialogue controls visible. The independent wardrobe review compared front and back, located a rectangular seam and a second collar in the first fit, and checked their removal. The opt-in study hides the interface after navigating the real conversation. The phone shot retains it.

At native size, check the eye and eyelid edges, the transition from the jaw into the collar, and the coat weave across the shoulder. The reference also has small pools of warm light on the wet quay that are missing from the live exterior. Those are material and lighting differences that persist at double resolution. Both the high-resolution still and every film frame must use a WebGL drawing buffer of 3344 × 1882. The generator checks the finished streams for their dimensions, frame count and rate. A distinct 1672-pixel movie remains available for lower-bandwidth playback.

The 3344 × 1882 still preserves the browser screenshot directly as a lossless PNG. In the December 5 capture the fine strands against the forehead and the jacket stitching read clearly. The teeth have angular silhouettes during speech, the collar has stepped edges, and the distant wet yard lacks pools of warm light and recognizable surface wear. Review these at 100% against the painting. The film uses H.264 for browser playback. On macOS the high-resolution study uses Chrome’s Metal backend. During ordinary play, Options → Render resolution → Native gives the scene and flight HUD one drawing pixel per physical display pixel up to the renderer’s size limit. High, Medium and Low remain available. Native Chrome checks covered 2× and 3× display density in both renderers.

## Measuring the native frame

Generate the study as above, then open `study-senet-detail.png` at 100% with image fitting disabled. The capture script also writes `native-material-crops.png` directly from each new lossless frame. For the December 5 framing, the following ImageMagick command independently extracts the eye and cheek, near sleeve, and paving from left to right. Crop coordinates are relative to the top left of the 3344 × 1882 game image. Compare framing separately against the full 1672 × 941 painting. Compare material detail in the lossless still, then play the film through the look back and turn.

```sh
cd dist/review/senet-door
magick \
  '(' study-senet-detail.png -crop 332x288+1370+440 +repage ')' \
  '(' study-senet-detail.png -crop 332x288+1255+1100 +repage ')' \
  '(' study-senet-detail.png -crop 332x288+2290+1340 +repage ')' \
  +append native-material-crops.png
```

| Surface | Observation in the first native study, before the sleeve correction |
| --- | --- |
| Face | Individual pores, strands crossing the cheek, and the upper lid edge resolve. A narrow bright rim outlines the dark eyes. Individual tooth tips form angular, separated patches in this open-mouth frame. The shared fitted head data contains 9,136 triangles. |
| Near sleeve | The buckle outline is sharp. Beside it, the shoulder shows stretched bright specks and an abrupt diagonal tonal change. The 1,536-square garment atlas holds 768-square panels. In the sleeve baker, `outer` takes values 22, 46, 63 and 53 source pixels. Each side samples that width from the doorway painting with `sin(πu)` and mirrors it across the sleeve. Enlarging the output preserves the missing weave between those samples. The upper sleeve has 40 segments around its girth and 39 intervals along its length. [Sleeve material bake](../scripts/print-senet-cloth.py) · [Sleeve geometry](../src/field-shirt.js) |
| Quay | The paving joints and railing silhouettes resolve, but broad groups of slabs share a blurred, mottled surface. The reference has alternating lamp reflections and dark wet joints leading back toward the ship. The door atlas assigns one 512-square tile to paving. Its baker retains 48% of the sampled fine contrast and 16% of the broader variation. Those figures describe the material bake. The missing pools of light also depend on scene lighting. [Paving material bake](../scripts/print-greyhaven-door-materials.py) |

### Sleeve correction and repeatable review

The doorway painting supplies the folds and wear. Its few dozen pixels across the shoulder cannot supply individual threads for this close-up. The cloth baker now removes that fine painted grain before unwrapping the folds, then wraps the high-frequency detail from the game's twill swatch around the entire sleeve. The two pattern pieces follow opposite angular directions so the weave joins at the seam. The garment atlas now measures 2048 × 2048. Its power-of-two dimensions enable the existing WebGL mip filters when Senet recedes.

In the live recapture from bundle `f502dfded50c161f`, the near sleeve shows fine diagonal yarn where the old frame had smeared highlights. The fastening remains separate geometry. The 3344 × 1882 film contains 156 distinct frames at 24 fps. At the same camera position, inspect the sleeve at 100%, then watch the full turn. The public README capture uses the normal game interface at 1440 × 900 CSS pixels and renders 2880 × 1800 scene pixels. The capture script checks the drawing buffer before taking the screenshot.

Independent review found that the face and paving crops matched the preceding frame pixel for pixel. Fine local contrast more than doubled in a 190 × 180 sample of the sleeve. Twelve native-size film excerpts showed no conspicuous moiré or flashing in the held close-up. The H.264 film loses some fine threads visible in the PNG. Compared with the painting, the shoulder and rolled cuff need deeper folds. The teeth and lip edges still look angular, and the paving lacks the warm lamp reflections.

### Inspect the current capture at native resolution

Open `dist/review/senet-door/index.html`, expand **Inspect the lossless render at native resolution**, then click, drag or tap on the overview. The left panel reads pixels directly from the full PNG. The right panel shows the same area of the 1672 × 941 painting at matching framing. Focus the overview and use the arrow keys for eight-pixel steps, or hold Shift for 64 pixels. Canvas fallback studies default to a separate output directory.

### Keep the review film on the action

The earlier film from bundle `7b0d0414e86dbe1d` opened on the shop counter and returned there halfway through. Its receipt counted the correct number of pixels and frames. The preview script had advanced the dialogue before Senet finished speaking. The revised recipe advances the live scene for one second while the camera moves to the door, then records her line continuously. Senet starts turning after the camera settles. The trolley movement belongs to the next line.

For another scene, pick stationary background features on both sides of the actor and a separate region containing the moving subject. Decode the exported film and compare every background region with the corresponding still from the same browser run. Measure the movement in the actor's region separately. For Greyhaven, use the jamb and the yard at opposite edges of a 256 × 144 luminance image. The earlier wide shot differed from the doorway by about 45 levels on a 0–255 scale. A stationary replacement frame would retain the background perfectly but fail the movement check.

### Check the turn between frames

A film can show the right starting and ending pose and still contain a broken turn. Reading Senet’s actual head transform on consecutive frames exposed a 107.7° jump at 24 fps. The old animation interpolated between two points behind her shoulders. When the sightline crossed the back of her head, the neck went straight from one rotation limit to the other.

The animator now computes both reachable poses relative to her chest and moves through the forward arc. The eyes start first, the shoulders contribute about 11°, and the feet stay planted. Senet watches the yard through the preceding dialogue, so the cut to the door starts on the same pose. The largest head step in the doorway turn is 6.8° at 24 fps. Use the visible Continue control to leave the shot before, during and after the turn. The next cue carries her current head angle, pupils and shoulder pose into a look toward the trolley handle. Repeat after saving and reloading during the reach. Run `node --test --test-name-pattern='Senet turns from' tests/game.test.mjs`.

### Keep detail at an oblique viewing angle

The paving and near sleeve both occupy many screen pixels but their textures run away from the camera at an angle. A native Chrome comparison at 1672 × 941 used a double-resolution render of the identical moment as a reference. Four-sample anisotropic filtering reduced mean RMS luminance error in ten moving paving crops from 3.27 to 0.96 levels out of 255. Sleeve error fell from 1.42 to 1.11. The two Greyhaven material atlases request up to 4× where the GPU supports it. Compare the wet paving and rolled sleeve in the native-resolution inspector. The response of the wet surface to warm lamps still needs art direction.

The sign-off packet was captured from revision `f66d8c3`, browser build `3bf8226e1ca20062`. Both encodes passed all 156 decoded frames. The 3344 × 1882 film’s two fixed background patches differed from its same-run PNG by at most 0.09 luminance levels out of 255. The moving face exceeded the motion floor on 24 consecutive-frame comparisons. Six Chrome visits also covered advancing the dialogue at different times and reloading the turn toward the trolley.

### Verify the internal software raster

A 3344 × 1882 browser screenshot previously contained a software room drawn at roughly 1920 × 1080. Select Native in the game’s render-resolution options to use the full display resolution for this close-up. The capture script now checks both the browser drawing surface and the software depth raster before saving the lossless PNG. Every review packet includes an independently captured Canvas frame alongside the WebGL frame at the same camera position. Check the weave on the near shoulder and the edge of the door at 100%.

Browser build `7ca17a4698d99045` produced all six updated captures. Both films passed their 156-frame decode checks. The 3344 × 1882 film had a maximum stationary background error of 0.10 levels out of 255 against its same-run still, with visible head movement on 24 consecutive-frame comparisons.

### Check the pixels delivered to the reviewer

The comparison page previously selected a 1672-pixel compressed image on ordinary desktop screens. It now opens the 3344 × 1882 lossless game frame with the native-detail inspector already on Senet’s face. Both the source file and the crop’s physical pixel count matter. Chrome’s emulated 3× phone reported CSS pixels for its device-pixel content box, stretching a 374-pixel crop across more than 1,100 display pixels. The inspector now checks that box against the two physical pixel edges of the canvas.

Browser build `2d61ce73ee75f083` produced the six fresh deliverables. Both films passed all 156 decoded frames. With the updated inspector, desktop Chrome displayed a 648 × 185 crop and a 390 CSS-pixel phone displayed a 1124 × 608 crop. Every pixel in each crop matched the corresponding native PNG pixel. The reference still shows deeper sleeve folds and warmer reflections under the quay lamps. Leave those differences visible for the art review.

### Test the live conversation at the default quality

Run `node --test tests/native-render-resolution.test.mjs`, then check the real dialogue with the controls visible. At 390 × 844 CSS pixels and 3× display density, the High setting rendered the tagged close-up at 1170 × 2532 on WebGL. The earlier 1.8× limit supplied only 702 × 1519. The Canvas fallback now spends its existing 1920 × 1080 pixel budget in the shape of the actual viewport. Its depth buffer was 979 × 2118 in portrait, up from roughly 499 × 1080. Native still uses the full supported surface in the software renderer. Record the camera cue, UI visibility, canvas dimensions and depth-buffer dimensions in addition to the dimensions of the exported PNG. These checks used Chrome phone emulation. The fresh six-file review from browser build `0fb7c42baa818358` passed both 156-frame film checks.

The revised phone recipe renders and captures all 1170 × 2532 scene pixels. The six-file review from browser build `1275e3ddbd6a3102` contains the phone view with the foreground controls, two 3344 × 1882 lossless frames and both motion studies. Both films passed all 156 decoded-frame checks.

### Read the silhouette alongside the pixel crop

At the same 1672 × 941 framing, Senet’s chin is close to the painting’s height. The top of her hair leaves about 65 pixels of headroom in the game and about 10 in the painting. The near shoulder strap and collar also sit lower, exposing more neck. Compare the near collar, clavicle, strap and the crown together before moving the camera. A crop that enlarges the face also moves the door jamb and yard, both useful registration marks. The in-game open mouth exposes several angular tooth edges. On the quay, the painting shows small lamp reflections repeating along the wet joints. The live frame resolves the joints, but the lamps cast very little warm light there. Review these details in the native-size panel and through the turn when judging the pose and materials.

**Review status** Jeremy’s decision on this scene is pending. The rest of the cinematic refresh is held for his feedback. Gameplay parity proceeds independently.

### Give the quay its own surface resolution

At native scale the first service walk repeated a blurred image of a drain across every slab. In the original painting each paving stone covers only a small, oblique patch of pixels. Increasing the size of that patch preserved the drain. For the playable doorway, use the painting for composition and colour and the two registered 4K maps from Amal Kumar’s CC0 Granite Tile 04 for the material. Sixteen separate stone faces retain their own aggregate, staining and roughness. Their joints and chipped, bevelled edges are geometry. Both renderers retain the 2048 × 2048 surface atlas. [Granite Tile 04 by Amal Kumar](https://polyhaven.com/a/granite_tile_04)

To reproduce the material, download the 4K JPEG maps [Diffuse](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/granite_tile_04/granite_tile_04_diff_4k.jpg) and [Rough](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/granite_tile_04/granite_tile_04_rough_4k.jpg) into one directory. Run `python3 scripts/print-greyhaven-paving.py /path/to/maps` with NumPy and Pillow installed. The script checks both source hashes, cuts each tile just inside its original grout line and registers roughness to the same coordinates. Browser builds use the finished local atlas.

Each handrail light is attached to a post. The renderer calculates its mirror image across the elevated paving plane for the current camera position. The roughness scan breaks up that reflection. In the 3344 × 1882 doorway view, inspect the lamp near (1971, 944) and the reflected image near (1956, 1582). Check that the reflection stops at joints and shifts when the camera moves. Run `node --test tests/native-render-resolution.test.mjs` for the moving-camera and render-density checks. For the visual review rerun `scripts/review-senet-door.py` and inspect the live WebGL and software frames and the decoded turn. The nearer shoulder, neck silhouette and angular teeth still need Jeremy’s visual review.

### Resolve the face at speaking distance

Senet’s 2048 × 2048 skin atlas samples the original front and profile portraits through the fitted head’s UV triangles. Run `python3 scripts/fit-hearth-heads.py /path/to/base.obj --role senet` to reproduce it. The source portrait sheet contains 627 × 627 views, so enlarging the UV atlas helps preserve the detail already present around the eyes and nose. The software renderer also interpolates magnified texels across each triangle in this close-up. Compare the eyelid, eyebrows and skin during the head turn at one display pixel per capture pixel. Some of the lower teeth still have conspicuously straight edges during the open-mouth part of the line. [Pinned source mesh](https://github.com/makehumancommunity/mpfb2/blob/3dd4b202ab5c2f1ac47e391d89302e0258ca3803/src/mpfb/data/3dobjs/base.obj)

Independent comparison of the WebGL crops found only 0.6–1.2 luminance-channel levels of mean absolute RGB difference out of 255 across the forehead, eyes, cheek, mouth and hair. The same pores and freckles remain visible in both. The software image loses the stair-step edges on the magnified brow and cheek. The bright lower eyelid, broad hair ribbons and angular tooth edges remain visible on both renderers. In the review page, select the renderer, then use **Face**, **Sleeve** or **Rail reflection** to inspect that exact region in the same frame. Keep photographic and geometric limitations separate from a change in capture dimensions.

The review packet for the frozen integration `e6e156d` identifies browser build `3a06e0f5b508a885`. Both turns have 156 decoded frames at 24 fps. In native Chrome, each preset was selected in both renderers on a 1080-pixel-wide desktop viewport at 2× and a 390-pixel-wide phone viewport at 3×. The inspector drew 1006 × 384 physical pixels on desktop and 1124 × 608 on the emulated phone. Pixel samples at three offsets in every selected crop matched a separate decode of the full lossless frame byte for byte. For motion, select the 3344 × 1882 film. For a quick check of the shirt construction and head direction, compare the entire turn against the painted shoulder before inspecting the eye or rail close-ups.
