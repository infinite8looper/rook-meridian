# Fitting a person for neutral review

Start with [Rook's construction log](REFERENCE-FITTING.md#construction-05--continuous-body-and-separate-garments) and [Kade's measurements](NEUTRAL-CAST.md). Jeremy accepted Rook 17 for this stage, with hand and forearm work outstanding. He considers Kade close. Her neutral shape still needs review. [Olin Marr, the arrivals bartender](MARR-FITTING.md), was the first independent trial. The current [parallel studies](NEUTRAL-CAST.md#upper-garments-in-progress) keep the same individual fitting and review requirements.

## First record what you can see

- Read the actor's own `docs/art-reference/hearth/<id>-01/reference.json`, full-resolution body, face and rear sheets and detections. For Marr use [these references](art-reference/hearth/marr-01/reference.json). Confirm identity, occupation, age cues, handedness, side of the parting, fabrics, fasteners and worn equipment against the artwork. Draw up a per-view list of visible features and occlusions. A mirrored detail is often wrong.
- For someone missing sheets, make their own neutral references from their identity artwork first. Request matched front, both profiles, both three-quarter angles, back, standing and rear oblique views, relaxed hands and visible shoes. Review the sheets for anatomical errors before fitting. Separate genuinely fresh sanity views from any angle that informed a change.
- Measure one cell at a time. Check MediaPipe joints, hands and face and the segmentation against the image with landmarks and contours enabled. Correct subject selection, holes between limbs, shadows and crop edges separately. Preserve original observations, put corrections in versioned code and label missing detections. Record pin notes by export ID. Never transplant pins into a new mesh.
- Use the other actors as process examples only. Share measurement tools, anatomical source topology, primitive builders, renderer and viewer. Derive each actor's proportions, head, cut, material islands, equipment, garment patterns and fitted geometry from their own art. No recolouring, copying other people's coefficients or shipping generic gallery shapes as the result.

## Build in this order

1. **Cameras and frame.** Start with `prepareCast` from `scripts/play/cast-measure.mjs`. It works in 1743 mm fitting space. Preserve the actor's real stature for final scaling, including joints. Check yaw, roll, line of sight, centre, scale and floor. Compare the pupils, chin, bridge and near ear together. Correct a misregistered camera before dragging the cheek or jaw. Use one rest-space surface for every angle.
2. **Unclothed structure.** Inspect the untextured blue mannequin. Fit a continuous head, neck, clavicles, torso, limbs and fingers from the person's own observations. Infer the hidden form from joints and cross-sections. The outside of a sleeve measures cloth. It says little about the exact arm radius. For Rook, separating the wrist, sleeve and cuff ended repeated hand errors. Check chest depth and arm volume from the side. Preserve natural facial symmetry where the lighting or hair is asymmetric. Inspect ears, eyelids, lips, nostrils and jaw without hair. Freeze the underlying mesh and joints for garment work.
3. **Face and hair.** Compare the contours and internal features in native pixels. Check the skin against the hairline in addition to the outer silhouette. For Kade this revealed a temple issue invisible to a whole-body score. Fit the visible ear rim, inner opening, lobe and attachment against both sides. Add hardware separately and test its front and back. Build scalp, tapered overlapping locks, parting, short temple and nape hairs. Trace guides around the skull using depth from more than one angle. Check free turns for hovering tips or holes. The hair should come off without taking part of the face with it.
4. **Clothing and equipment.** Trace front and profile widths at measured heights to derive sections over the fixed body. Fit back and front panels and the inner and outer sleeve separately. Check underarms, collar contact, seat, inseam and boot shafts. Drape first. Attach seams, zipper tape, teeth, pad shells, radio, buckles, pockets and tools only where supported by the references. Bind attached details to the same deformation as their parent. Inspect with hardware toggled off. Rook's raised seams biased early shoulder measurements. Kade's pockets had to clear both hands even after the final fit.
5. **Independent materials.** Sample the character's own skin, hair, garment, leather and hard surfaces into distinct buffers. Use safe interior padding of the same material at every filtering tap. Mask out eyes, studs and other independent pieces where appropriate. Use a marker-colour test to catch contaminated or blank padding. Keep the texture fixed to the surface through a turn. Check a plain render alongside the finished one. A correct shadow cannot repair a missing fold.
6. **Freeze and test.** Export a new immutable folder via `exportStudy` in `scripts/play/review-cast.mjs`. Include every dependency used inside the in-page renderer. Check the real exported renderer and all 14 crops against the same artwork side by side, then at 0%, 50% and 100% overlay. Turn between the paintings. Inspect body only, clothing without gear, all layers, hair off, plain and textured. Check hands, collar, cuffs, pockets and hardware at high zoom. Look for doubled highlights, pores on cloth, detached features and implausible negative space.
7. **Measure, inspect, revise.** Record per-view silhouette intersection over union, colour error, internal skin and hair boundaries, visible landmarks and contact or coverage failures. Include difficult angles and regressions. Keep a fixed baseline and the commands to reproduce it. Rook's 99.5% rule was withdrawn. Kade's 99% aim is still open. No silhouette number measures identity, fabric, articulation or approval. Show Jeremy the reference pairs, turn views, layer toggles and pin link. Defer posing, animation and game replacement until neutral approval.

## Running parallel character studies

With four slots, the primary handles one person, two leads each own another and the last reviewer rotates across the three. Each lead keeps measurements, art, materials, geometry, tests and review exports specific to that person. Share the measuring and rendering tools. Each lead should supply a reproducible export, a list of discrepancies and the comparison renders. Independently inspect those renders against the original cells before integrating. Jeremy decides whether a neutral study can advance to posing.

## Running a single-character pilot

The lead owns camera registration, interfaces, integration, audit and handoff. Give one specialist the anatomical and hair fit and one the wardrobe and its fittings. Agree on the body frame and layer interfaces before splitting up. Each specialist checks the other's output against the art. The lead inspects the integrated renders independently, fixes cross-layer issues, reports failures and records where the guide fell short. Keep the two specialists on the same person. Work in actor-specific scripts and tests. Leave unrelated gameplay, the older gallery and other studies alone.

Use Node 22, ffmpeg, the local CC0 MPFB source and the Python environment described in [the Rook rebuild](REFERENCE-FITTING.md#rebuild-the-offline-review). The local donor root is passed as `ROOK_DONOR`, the interpreter as `ROOK_PYTHON`. Keep the large donor, developer paths, rendered workbooks and pin logs out of Git. A build should take a new output path and fail if it would replace reviewed work. The [Kade commands](NEUTRAL-CAST.md) illustrate the build, audit and loopback server sequence. Serve every new study on an unused port. Check `/notes` before and after testing. Keep synthetic pin tests off the user's live log.

For the pilot return the actor-specific source and tests, measured references and assumptions, a reproducible export and links, a per-view audit, a short list of remaining visual defects and proposed guide corrections. The initial gallery is a baseline only. Record a real comparison before advancing.

## Checking a garment over a fixed stance

- Freeze the actor’s standing vertices, camera registration and painted observations first. Measure bare skin separately. Read differences in silhouette as space for cloth, equipment or a pose discrepancy. A belt, a tool and strands of hair can all move the apparent edge.
- Recut a continuous surface for each actor. Check boundary loops, connectivity, Euler characteristic and the fan of faces around every vertex. [Tobin’s sleeve](TOBIN-FITTING.md#work-shirt-05) had five pinches even though the basic crossing and opening tests passed.
- Separate body contact, self-crossings within each piece and intersections between sewn pieces in reports. A welt that meets its panel and a button that sinks into the chest need different treatment. Check separation from the supporting cloth as well as from the body.
- Render a turn in steps of 15°. Inspect alpha against a contrasting background. Compare the outer silhouette with a two-sided pass to catch missing inside faces and scan continuous spans across the torso for light leaks. Do not fill a legitimate space between an arm and the waist. The oblique turns caught Tobin’s missing cuff interiors. Profile rows revealed the doctor’s raised button strip and open pocket returns.
- Include front and rear comparisons after closing gaps. An inner facing can hide the intended exposed chest, as happened with [Kez](KEZ-FITTING.md). Confirm that the collar, sleeves and hem still fall where the art shows them. Use the same angle and the same pose for the final inspection.

## Fitting trousers and footwear

1. Measure the gap between skin and shirt at the waist before building the seat. Record the highest hem and the hand position. Fit the entire waist including all lap seams in the same standing frame. Test against the shirt lining as well as the outer surface.
2. Measure each ankle and the forefoot under that leg. Build the boot around those sections and check the shaft inside the cuff. Preserve the ground plane. Report the height of the soles in every source cell even if some painted soles are off that plane. Do not move a foot for a single angle.
3. Add geometry for the worn edges. A few examples are welt, tread blocks, heel tape, toe caps, eyelets and laces. Trace the pocket folds and follow the outseam across the turned hem. Document hidden construction and uncertain counts.
4. Inspect the finished materials in close-up. Repeated scratch masks can look like plaid. Check shadows between the cuff and the tongue and the inner edges of the heel. Reverse the winding in a second render to locate unlined surfaces and open thread ends. Report overlapping sewn pieces separately.

## Assembling a dressed neutral study

1. Check the fingers and wrist in the original standing pose before shading. Compare landmarks with the hands in each source view and mark hidden joints. Paint the nail bed along the last joint of each finger. Keep separate skin samples for the two forearms, knuckles, palms, face, nape and throat. Compare the inner edge of a rolled sleeve with the wrist in front of it. A dark patch on one side can be lighting or a bad sample.
2. Restore the portrait on the continuous body. Check the face triangles, eyelids, ear attachments and hair roots against the frozen portrait. Check the hands, shoes, clothing and kit against the earlier geometry after rounding. If a shape needs correction, make a new numbered revision and identify which dependent checks need to run again.
3. Turn all the layers together every 15°. Check for exposed blue at the collar and thumbs, including at 45° and 315°. A tiny patch of visible shoulder can need skin pigment. Keep a second test for covered areas so a large hole in a garment cannot pass as skin. Render the reverse of each garment to locate open backs. Isolate any failures by mesh and angle. Check rigid equipment against its pocket and neighbouring pieces.
4. Inspect all 14 paintings next to the final renders using the same crop and aspect ratio. Compare the original camera and the fitted camera. Include hand, collar and equipment close-ups. An improvement in silhouette can obscure a wider collar, uneven hairline or a change in stance. List those differences for review.
5. Build twice into fresh folders and compare the results. Verify the served study and comparison, including its narrow layout. Test pin placement and replay on a disposable copy. Keep a distinct note log per export and preserve the real reviewer's camera, turn, zoom, switches and focus. Leave the archived copy untouched. A clean test run or a high overlap score does not confer visual approval.

See [Kez](KEZ-FITTING.md), [the doctor](DOCTOR-FITTING.md) and [Tobin](TOBIN-STANDING.md) for worked examples. The dense studies are for local review. Obtain neutral approval before testing poses, reducing geometry or replacing a live actor.

## Checks from the arrivals family and patient

- Mark the front and both profiles independently. Keep the underside of the chin in the comparison even when the profile detector stops higher. A detected iris on the far side of a profile can be a prediction through the skull. Use the near eye and check the other insert stays hidden. In the rear obliques, check whether the head has turned separately from the torso.
- For the [father](FATHER-FITTING.md), the ear outline and chin improved after fitting the lobe attachment and narrowing the throat adjustment. Check each side from the front as well as in profile. Use a separate inner surface behind the mouth opening and check for light leaks with the hair and the face pigments switched off.
- For the [daughter](DAUGHTER-FITTING.md), use the child-specific donor and her own measured proportions, with the design stature applied at export. Inspect the source masks around the eyes and the standing cell boundaries. Turn with and without the hair to find holes, stray eyebrow colour and texture projected behind the ears.
- The [patient](PATIENT-FITTING.md) has no detected face on either full profile. Record the actual manual observations and repair the detached region in the standing mask separately. Check fringe, beard, moustache and lip opening as distinct surfaces.
- All three gained silhouette overlap while losing colour accuracy on both profiles and the back. Record those regressions. The original gallery painted across material boundaries, so look at each layer independently as well as in the assembled head. Preserve the earlier comparison cameras.

### From portrait to standing fit

- Verify the embedded sheet dimensions against the original files. Calculate each crop from the native cell. The patient's sheet is 1774 × 887. Using the usual 2172 × 724 dimensions misaligns the whole painting. Use the same density on both axes when supersampling overlays.
- Check for duplicate detections before solving the hands. The father's right profile assigns the one visible hand to both sides. Keep the source unchanged and exclude the duplicate from both the comparison and the count.
- Verify the original cut before moving the shoulders. Compare the head and the centre of the neck vertex by vertex after the change. Inspect all six outer shoulder slopes against the coat. Freezing the entire portrait can accidentally lock a shoulder outside the jacket.
- Compare the initial and adjusted cameras on both versions of the form. Record regressions and keep separate figures for rear paintings, where the heads turn and hands can be hidden. A better average can hide a weak fit at one angle.

## Checks from the Tobin, Kez and doctor portraits

- Give each actor a separate lead, model, masks, measurements, comparison and pin log. With four active slots the primary can fit one person while two leads fit one each and a reviewer checks all three. Rotate specialists through free slots. Review results together before accepting them.
- Use the same camera for the painting, measured mesh and rendered inspection. Record which views supplied geometry, which calibrated cameras and which were actually unseen. Check iris features on the globe after subdivision. [Kez’s eye strip](KEZ-FITTING.md) exposed the advantage of fitting the eyelid edge and eye reflection together.
- Turn the bare form all the way around. Check the back of the skull with the hair hidden. A frontal projection needs a depth or anatomical boundary or it can stamp a second face on the back. Inspect ear rims and hair roots at intermediate angles. Use a solid colour that passes every pigment filter to find tiny shared source regions. [Tobin’s log](TOBIN-FITTING.md) gives the measurements.
- Keep an immutable comparison with the source, previous model and revision. Rebuild it independently and compare the PNGs and both HTML files. Include sampling in new pin records. Restore the historical switch count on older pages. The [doctor’s fitting log](DOCTOR-FITTING.md) tracks both formats.
- For a standing fit, separate a camera-only change from a change to the pose. Evaluate fingers, wrists, shoulders and feet independently. Rear detectors often guess fingertips inside pockets. Record those marks and their visibility. Keep a numerical comparison with the old camera even when a new camera fits better.

## Lessons from Senet 07

- [Inspect one assembled figure](http://127.0.0.1:9112/check.html) even after the layers pass separately. The head and equipment cast shadows. Compute them with all contributing geometry present even if the first view is a close crop. Switch the layers off and confirm their shadows disappear. Save the camera choice and all layer switches with a pin.
- Trace nail beds along the individual finger surfaces. Continue those boundaries through subdivision and keep one connected hand for the rig. Split the surface into material groups only at draw time. Fit knuckle spacing and the rest joints together. Compare both fits with the same cameras after stance registration. Report the worst fingers as well as the mean.
- Check the tied volume against the painted head in both the face and standing sheets. Hold the cut fixed for sampling comparisons, then hold sampling fixed for shape comparisons. Segmentation often leaves out wisps. Look at the actual rendered strands before choosing. [Senet's log](SENET-FITTING.md#standing-study-07) records the mixed result.

## Lessons from Senet 06

- For [leather and hardware](SENET-FITTING.md#harness-and-notebook-06), inspect each clasp edge-on. Fold the supporting leather around the axle. Trace physical attachments from the belt out to each component using the rounded geometry. Test that metal never cuts the shirt or body. Repeat after moving any fitting.
- Check angular views against fixed landmarks on the equipment as well as the joints and outer silhouette. Keep both cameras available when a change helps alignment and hurts the arm outline.

## Lessons from Senet 05

- On the [lower body](SENET-FITTING.md#work-trousers-and-boots-05), inspect the inside of both knees and the underside of the feet. Check for one waist and two hems. Put heel and forefoot tread on the same ground plane and check the clearance over the curved sole again.
- Keep metal fittings rigid in a local tangent plane. Drape fabric around them. Check the pocket against every fingertip, including where the flap hangs free.
- Record the signed centre shift and the absolute width error alongside both outside edges. An oblique view can miss both edges in the same direction. Check the camera, pelvis and foot placement together before changing the leg width.

## Lessons from Senet 04

- Keep the raw observations, the fit under the original cameras and the fitted cameras as three separate measurements. In [Senet's standing study](SENET-FITTING.md#standing-fit-and-field-shirt-04), adjusting the cameras improved fingertip alignment, while some covered joints moved farther from their detections.
- Check the body first. Group strict crossings by location. Inspect the thumb web from the palm side. Transfer each local change to the matching joint and garment attachment. Verify all previously frozen vertices above the cut.
- Test each garment alone. A pixel sweep catches exposed skin, a boundary walk catches slits even over empty space, and a triangle check finds hidden intersections. Account for intentional sewn joins separately. Close loop seams with shared vertices. Check folds from the side for mirrored grain or streaking before adding equipment.

## Lessons from Senet 03

- Check masks with a synthetic pigment accepted by both skin and hair classifiers. Reject any shared source pixel before padding. Check again with the real painting and layers hidden to catch untraced strands. See [Senet's tests](../tests/senet-portrait.test.mjs).
- Check roots on the rounded export. Use the skull's inside surface for scalp directions, the visible face for cheek paths and a side view for locks over the ear. Inspect free ends in intermediate turns. Test changes to shared helpers by reproducing the earlier person's frozen export byte for byte.
- A cropped study should offer only frames that can be replayed on that mesh. Test a real saved view with a synthetic local note, including switching to a camera without the same close-up. Keep the comparison and the pin editor linked to the same version. [Senet 03](SENET-FITTING.md) illustrates why pooled colour and outline need separate reporting.

## Lessons from Marr 03

- **Write down the coordinate contract.** Identify the raw measurements and the fitted rest positions, confirm height range and units, and use the fitted joints for close-ups. Have the clothing specialist measure the actual fitted body before finishing the collar, underarms and apron. Verify the no-gear and no-outerwear variants separately.
- **Record every conflict between paintings.** Use the front and brief for Marr's left-side knot. His rear sheets turn his head differently from his torso. Keep the neutral head fixed and explain the discrepancy in the report.
- **Test the whole export.** Confirm each sheet the shader reads, including the rear sheet, is loaded by the page. Verify the layer switches and pin round trip in isolation. Turn the head through 360° in 15° steps to catch detached curls, and inspect the hairline on each profile separately. Check the eyelids over the eyeballs and the seal between the lips at high magnification. Flag any failed or missing checks.
- **Separate visibility from likeness.** Compare the old and new workbooks on the same corrected masks. Marr improved all 14 silhouettes but his pooled colour error grew. Check the skin without hair and avoid using hair to hide gaps in the face. Follow [the hair experiments](CAST-HAIR-RESEARCH.md) for each character's own hairline, curls, facial hair and lighting. Measure the sampling error before adding geometry.
- **Do not scale up yet.** The first trial still needs better eyes and facial hair, sharper collar points and better sleeves and fingers. Review the portraits and whole figure with Jeremy before assigning another person.

## Lessons from Marr 04

- Use the [hair sampling experiment](CAST-HAIR-RESEARCH.md) to separate jagged edges from problems with a lock's shape. Inspect the same front, profile and oblique with four samples. Also render each full view at native resolution for the measurements.
- Reserve space for loose hairs before growing them. Fit the dense centre inside the painted silhouette. Attach the lighter outer fibres to the actual locks, then measure the scalp mask again. Check exposed skin with the hair on and off. Watch for a hole above the forehead when adjusting the profile.
- Measure the temple at eye, brow, ear and sideburn height in both profiles. Move the root around the skull when changing depth. In [Marr 04](MARR-FITTING.md), a profile correction alone put the strands under the skin. Trace a fresh hairline and growth direction for every person.
- Count unpaired columns alongside hairline distances. A broken edge can make the mean error smaller by eliminating difficult samples. Review the visible hair mask over the full region and compare the actual portraits on the same scale.

## Lessons from Marr 05

- Record the top, outside edge and inner return of folded cloth as separate curves. Sweep the panel between them, then trace seams along that fitted surface. Check the last stitches from a grazing angle. They can float or pierce another garment even when the two outlines agree.
- Inspect each clothing layer in isolation and over the body. Classify a visible skin pixel by its world position and the mesh that won the depth test. In [Marr 05](MARR-FITTING.md), a spot seen through the shirt opening came from the far shoulder. The correction was a folded facing at the placket. A separate patch over the shoulder blade required more cloth ease.
- Compare fixed crops both on shared pixels and with a penalty for missing and extra geometry. Keep the standing and rear views in the report. A portrait can improve while all the standing views regress.

## Lessons from Marr 06

- **Measure the wrist and fingers separately.** Record the front width and profile depth at several heights. Project every visible finger joint. Keep both the absolute error and the error after removing one translation at the four knuckles. Report the rear views separately if they have different scale or posture. Never fill a hidden finger with a perfect score.
- **Test contact before painting nails.** Follow the fingers from the palm to the tips and test the rounded mesh for actual crossings. In [Marr 06](MARR-FITTING.md), a clear gap next to the apron hid intersections within the thumb web. Moving the root and spreading adjacent knuckles corrected those. Use the [geometry tests](../tests/marr-hands.test.mjs) as an example. Remeasure bounds for each actor.
- **Use local frames.** Keep nails and creases on that person's fitted joints. Sample only their own skin chart. Inspect each hand from both sides without materials before judging texture. Drape the sleeve over the corrected arm, then build the raised folds outside the fitted cloth. Recheck the portraits before accepting a sleeve change.

## Lessons from Marr 07

- Trace the person's most visible curls as individual guides and seat each guide against the fitted scalp or hair bed. The two profiles can look convincing while a three-quarter view reveals a hanging lock. Check root depth after rounding the mesh.
- Keep the material attached to the head. In [Marr 07](MARR-FITTING.md) the light follows each strand while the pigment comes from isolated, calibrated hair charts. Check at least two obliques that did not supply chart colour. Compare the same samples and lighting, then disable the materials to inspect volume.
- Inspect small disconnected samples separately from actual floating geometry. Fine coverage can improve while the fit of a hairline gets worse. [Hair research and trials](CAST-HAIR-RESEARCH.md) include the comparison method, lighting and performance work still needed for the game.

## Lessons from Marr 08

- Inspect each eye through the actual opening in the skin mesh. Count the winning globe pixels at fixed cameras and compare the visible portion with the reference lids. A convincing head outline can conceal nearly closed eyes in profile. Record the far eye separately so a hole through the nose cannot pass as extra exposure. Check the gaze through intermediate turns.
- Fit the eyelids, cornea and iris together. Adjust the corner around the globe before moving the whole eye in depth. Check both obliques after every depth change. Use each actor's own iris, lid fold, brow and asymmetry.
- Turn off materials when an ear seems doubled. A hidden part of the neck needs its own skin colour even where a profile painting only shows the ear. Cover that area with adjacent skin from the same actor. Test the ear rim with hair hidden and with the complete groom. Recheck roots and review the turn with lighting enabled. [Marr 08](MARR-FITTING.md) records the tradeoffs.

## Checks from Mair, Van Esch and the lookout

- A pixel on an eyelid, brow, hoop or sideburn can look attached in the front frame and float during a turn. Limit anchor searches to a specific surface and physical range. Trace the eyelid aperture against the fitted globe. Test all three vertices of each strand’s embedded root after rounding and check actual triangle crossings. For jewellery, constrain intentional piercings to the lobe. Count visible samples on each side through a full turn.
- Keep the pigment masks as inspectable data. Compare every accepted skin texel to hair masks in the same original cell, including small colour swatches. A gap filled by dilation is still an estimate. Use distance from measured coverage to fade toward a separate patch of the same material. Never smear an iris or a metal clasp across the skin.
- Hair strands need broader light and dark regions as well as highlights. Trace the waves in the subject's own paintings. Calculate a point's angle around the head in its rest position, select the two adjacent fixed captures and taper samples outside the masks. Keep the glint tied to the strand tangent. Turn the model to check that painted details stay attached. Compare individual angles against the prior gallery and the intermediate build. See [Mair's measurements](MAIR-FITTING.md).

### Garment checks after the Lantern workshop fit

1. Check the sides and both rear obliques before deciding which surfaces are continuous. Mair's front and rear views alone suggested a full leather wrap. The side paintings show a long knitted panel between them. Keep the visible lower fabric and the split in the outer fabric independent.
2. Inspect the silhouette of each strap in profile. Sample the supporting surface as the strap goes over the shoulder. Include its thickness, return faces and fastener seat. A crossing count of zero can still mean a floating strap.
3. Check the inside of every opening at intermediate angles. Count pixels of the underlying form drawn outside the explicit hand, neck and leg regions. A tilted sightline through a V-neck can expose the opposite shoulder. Inspect the measured object coordinates and add the actual missing inner fabric. Save the checks for each yaw.
4. Cross-check an identifiable piece of hardware at equivalent rows on several paintings. Where an apparent match would bury a tool in the torso, preserve the measured body and record the incompatible offsets. See [Mair 05](MAIR-FITTING.md#mair-bell-05).

## Checks from the two Slate escorts

- Before measuring, identify the person and their actual appearances in the [scene inventory](CAST-APPEARANCES.md). In the older renderer these escorts can share a portrait panel. The paintings give them different faces, helmet rims, webbing, closures and hardware. Never borrow the other escort’s face, texture or equipment.
- Register the bare head first. Treat hair, cap or helmet and any sling as their own surfaces. Use both profiles to identify the rim and the route past the ear. Check the ear root and jaw with gear off. On the [port watch officer](PORT-WATCH-FITTING.md) the standing views show rear webbing that the portrait views omit. Keep the nape strap removable. Do not add that sling to the [guard](GUARD-FITTING.md).
- Carry the fixed head down to the sloping neck cut. Preserve rigid points before blending the neck and wrist joins. Tiny residual weights can move a surveyed marker. Check the exported positions against the original markers and check the transition on either side. Measure the clothed outline separately from the skin surface.
- Fit the jacket around the continuous body. Sample the actual depth beneath straps and across the zip. Inspect a true profile with the cloth visible, then without it. The guard’s zip originally left a triangular hole in profile. Closing that hole still left the collar too wide and the inner closure absent. Track both findings.
- Trace apparent loose pieces in the full view and inspect which mesh produced the pixels. A dark speck below the officer’s chin in a cropped profile was the top of the radio antenna. Verify the antenna meets the socket before changing geometry. Check cuffs against the wrist all the way around, nails against their beds, hand clearance to cargo pockets and both soles against the original camera.
- Generate two independent exports and compare all files, including full rotations and close views. Resolve every thumbnail to the exact pin board. Test writing and replaying pins against an isolated copy with a fresh log. Never test writes against a reviewer's notes. Record visual differences even when the export, intersection and pin checks pass.
