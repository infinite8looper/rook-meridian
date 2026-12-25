# Neutral cast studies

**[Open the local cast desk](http://127.0.0.1:9219/)** · Search by name or role, or filter by scene. For example, search for Silas, doctor or bartender. Select **Compare** to see the art and model, or **Rotate & pin** for the current neutral study. Refresh to update counts. The desk shows the most recent individual pin board, which may cover just the portrait while the clothes are being made. For older or read-only stages use the links below.

[Step-by-step guide for the next character](CAST-FITTING-GUIDE.md) · [People in other scenes](CAST-APPEARANCES.md)

[Earlier gallery 02](http://127.0.0.1:9060/) · [Rook study 17](http://127.0.0.1:8995/?view=face-1&outfit=all&skin) · [Fitting method](REFERENCE-FITTING.md)

**All 20 people in the seven rooms have individual dressed neutral models.** Only Rook 17 has Jeremy’s usable verdict, with reservations about the hands and forearm materials. The 99.5% threshold is retired. These are local review models. Posing and game replacement still await review.

Start with the head, jaw, neck, shoulder width and silhouette. Then check the wrists, hands, seams, accessories and hairline. Compare at least one profile and a rear oblique as well as the front. The light and the camera can change the apparent shape. Use **Rotate & pin** to mark a good detail to preserve or a problem to fix. Include the body part and what looks off. Keep notes on the exact model you looked at. Older comparisons and the stage-specific tables below stay available.

### Restarting on the review Mac

Use Node 22. Only restart a service that is offline. The restore command skips existing viewers, refuses a different revision and checks the original files before starting a missing viewer. Leave that process running for the viewers it started. In a second terminal, start the desk if needed.

```sh
reviews="$HOME/Library/Application Support/Rook Meridian/Reviews"
node scripts/play/cast-restore.mjs "$reviews"
# In a second terminal
node scripts/play/cast-desk.mjs "$reviews"
```

For an offline check, run `node scripts/play/cast-restore.mjs "$reviews" --check`. These archives and pin logs live outside the repository. To publish a new local study, update its record in `scripts/play/cast-desk.json` with the exact study hash from its viewer and the zero-based embedded PNG index in its comparison. Inspect that frame against the source pair to confirm it shows the model. The desk reads changes on reload. Retain the previous archive and its pin log. The Rook 17 and Senet 07 comparisons have no front head crop. At startup the desk renders these two directly from the verified archives in memory. If an archive is missing it falls back to a full figure from that study.

## Motor pool and custody dressed studies 08

| Person | Compare with paintings | Rotate and pin | Notes | Check especially |
|---|---|---|---|---|
| [Motor pool clerk](CLERK-FITTING.md) | [Pairs](http://127.0.0.1:9203/check.html) | [Viewer](http://127.0.0.1:9203/) | [Pins](http://127.0.0.1:9203/notes) | Neck width, collar braid, epaulettes, hands at hips |
| [Slate medic](MEDIC-FITTING.md) | [Pairs](http://127.0.0.1:9204/check.html) | [Viewer](http://127.0.0.1:9204/) | [Pins](http://127.0.0.1:9204/notes) | Lobes, braids, neckline, shoulders and cargo pockets |
| [Station guard](GUARD-FITTING.md) | [Pairs](http://127.0.0.1:9205/check.html) | [Viewer](http://127.0.0.1:9205/) | [Pins](http://127.0.0.1:9205/notes) | Wider collar, missing dark inner closure, shoulder straps and hands |
| [Port watch](PORT-WATCH-FITTING.md) | [Pairs](http://127.0.0.1:9211/check.html) | [Viewer](http://127.0.0.1:9211/) | [Pins](http://127.0.0.1:9211/notes) | Shoulders, rear boot spacing, nape strap and radio. Toggle the strap when comparing the portrait. |

## Motor pool and custody portraits 03

| Person | Compare with paintings | Rotate and pin | Notes | Check especially |
|---|---|---|---|---|
| [Motor pool clerk](CLERK-FITTING.md) | [Pairs](http://127.0.0.1:9188/check.html) | [Viewer](http://127.0.0.1:9188/) | [Pins](http://127.0.0.1:9188/notes) | Hairline, upper ear, eyelids and profile |
| [Slate medic](MEDIC-FITTING.md) | [Pairs](http://127.0.0.1:9189/check.html) | [Viewer](http://127.0.0.1:9189/) | [Pins](http://127.0.0.1:9189/notes) | Temples, braid volume, lobes and jaw |
| [Station guard](GUARD-FITTING.md) | [Pairs](http://127.0.0.1:9190/check.html) | [Viewer](http://127.0.0.1:9190/) | [Pins](http://127.0.0.1:9190/notes) | Ear clearance, front curl, stubble and helmet patches |
| [Port watch](PORT-WATCH-FITTING.md) | [Pairs](http://127.0.0.1:9206/check.html) | [Viewer](http://127.0.0.1:9206/) | [Pins](http://127.0.0.1:9206/notes) | Eyes, strap clearance, ear profiles, rear helmet edge and nape |

## Motor pool fitter 08

[Compare the full uniform and turns](http://127.0.0.1:9187/check.html) · [Rotate and pin](http://127.0.0.1:9187/) · [Notes](http://127.0.0.1:9187/notes) · [Hands and throat 07](http://127.0.0.1:9184/) · [Fitting record](FITTER-FITTING.md)

Try the **08 collar & finish** switch in the viewer. It restores the earlier collar, undershirt and finish for comparison and saves that choice with your pin. Check the sideburns, contact at the throat and cuffs, pocket cloth position and boots.

## Arrivals medical uniforms 08

| Person | Compare with paintings | Rotate and pin | Notes | Check especially |
|---|---|---|---|---|
| [Porter](PORTER-FITTING.md) | [Pairs](http://127.0.0.1:9185/check.html) | [Viewer](http://127.0.0.1:9185/) | [Pins](http://127.0.0.1:9185/notes) | Ears, width of curls at nape, jacket neckline, trouser folds and boots |
| [Orderly](ORDERLY-FITTING.md) | [Pairs](http://127.0.0.1:9186/check.html) | [Viewer](http://127.0.0.1:9186/) | [Pins](http://127.0.0.1:9186/notes) | Ear, chin and beard in profile, collar, centre back panel and nails |

Read-only hands and cuffs for [porter](http://127.0.0.1:9182/) and [orderly](http://127.0.0.1:9183/). Earlier portraits keep their own notes.

## Arrivals and motor pool portraits 03

Select **Pairs** to see the new mesh against the paintings. Check the profiles as well as the front. Use **Viewer** to pin a comment to the version you inspected.

| Person | Paired paintings | Pin viewer | Notes | Check especially |
|---|---|---|---|---|
| [Medical porter](PORTER-FITTING.md) | [Pairs](http://127.0.0.1:9170/check.html) | [Viewer](http://127.0.0.1:9170/) | [Pins](http://127.0.0.1:9170/notes) | Ear rims, freckles, nape curls and profile |
| [Orderly](ORDERLY-FITTING.md) | [Pairs](http://127.0.0.1:9171/check.html) | [Viewer](http://127.0.0.1:9171/) | [Pins](http://127.0.0.1:9171/notes) | Nose, brow, ear contours and frontal skin tone |
| [Fitter](FITTER-FITTING.md) | [Pairs](http://127.0.0.1:9172/check.html) | [Viewer](http://127.0.0.1:9172/) | [Pins](http://127.0.0.1:9172/notes) | Sideburns, oil stain, hairline and jaw |

## Lantern and Beckford dressed studies 08

Open a comparison and choose a caption to inspect its model. Rotate, select the relevant layer and pin a note on that particular version. Use the full turns to check the boots. The original portraits and all intermediate reviews remain separate.

| Person | Paired paintings | Pin viewer | Notes | Check especially |
|---|---|---|---|---|
| [Mair Bell](MAIR-FITTING.md) | [Pairs](http://127.0.0.1:9167/check.html) | [Viewer](http://127.0.0.1:9167/) | [Pins](http://127.0.0.1:9167/notes) | Forelock, collar at nape, hands, length of apron and far boot |
| [Van Esch](VAN-ESCH-FITTING.md) | [Pairs](http://127.0.0.1:9168/check.html) | [Viewer](http://127.0.0.1:9168/) | [Pins](http://127.0.0.1:9168/notes) | Scarf thickness, shirt opening, back of coat and heel spacing |
| [Lantern lookout](LOOKOUT-FITTING.md) | [Pairs](http://127.0.0.1:9169/check.html) | [Viewer](http://127.0.0.1:9169/) | [Pins](http://127.0.0.1:9169/notes) | Eyelids, curls, ribbed opening, jacket width and cargo pockets |

Compare hands and neckline separately in the read-only 07 studies for [Mair](http://127.0.0.1:9164/), [Van Esch](http://127.0.0.1:9165/) and [the lookout](http://127.0.0.1:9166/). No saved notes migrate from 03 or any earlier model.

## Lantern and Beckford trousers and boots 06

[Mair Bell](http://127.0.0.1:9161/) · [Van Esch](http://127.0.0.1:9162/) · [Lantern lookout](http://127.0.0.1:9163/)

Compare the cuffs, tread and heel placement. Check both profiles and the rear angles. The cameras are still registered to the whole person. Mair's near boot can extend below the painting. Use the padded images to see the full sole. Van Esch's rear toes and the lookout's far boot still differ from the paintings.

## Lantern and Beckford garments 05

Each study pairs the original paintings with the same standing form in eight views. Switch on the overlay, adjust the opacity and scroll to the 24 intermediate angles. Blue areas mark the unfinished form. These garment studies are read-only. Include the character, angle and garment area with feedback.

| Local study | Areas to inspect | Construction notes |
|---|---|---|
| [Mair Bell](http://127.0.0.1:9158/) | Knit collar, shoulder harness, tool pocket, towel and split leather panels | [Workshop apron](MAIR-FITTING.md#mair-bell-05) |
| [Van Esch](http://127.0.0.1:9159/) | Scarf, shoulder boards, instrument pocket and gathered sleeves | [Field coat](VAN-ESCH-FITTING.md) |
| [Lantern lookout](http://127.0.0.1:9160/) | Reflective stripe, shoulder tab, chest pocket and jacket hem | [Flight jacket](LOOKOUT-FITTING.md#flight-jacket-05) |

## Lantern and Beckford standing fits 04

[Mair Bell](http://127.0.0.1:9155/) · [Van Esch](http://127.0.0.1:9156/) · [Lantern lookout](http://127.0.0.1:9157/)

These read-only overlays compare each fitted form with all eight standing paintings. Select a tile, move the opacity slider and try the previous cameras separately from the earlier form. Check the fingertips and far boot in the two rear views. The heads stay in the neutral position. To comment on a standing comparison, include the person, angle and switch settings.

## Lantern and Beckford portraits 03

On the review Mac, choose a comparison, then a caption to turn that angle and leave feedback. **Show gallery** switches back to the early fit. Use **Overlay** to compare contours against the painting. Pins belong to the exact model version you saw.

| Actor | Compare | Inspect | Pin log | Check first |
| --- | --- | --- | --- | --- |
| [Mair Bell](MAIR-FITTING.md) | [Paintings](http://127.0.0.1:9152/check.html) | [Turn and pin](http://127.0.0.1:9152/) | [Notes](http://127.0.0.1:9152/notes) | Eyelids, jaw, hoops and knot height |
| [Van Esch](VAN-ESCH-FITTING.md) | [Paintings](http://127.0.0.1:9153/check.html) | [Turn and pin](http://127.0.0.1:9153/) | [Notes](http://127.0.0.1:9153/notes) | Lips under moustache, cheek beard, crown and scarf |
| [Lantern lookout](LOOKOUT-FITTING.md) | [Paintings](http://127.0.0.1:9154/check.html) | [Turn and pin](http://127.0.0.1:9154/) | [Notes](http://127.0.0.1:9154/notes) | Profile eyes, exposed ears and short curls at the nape |

## Dressed neutral studies 08

On the review Mac, open a comparison and click the caption for a closer look. Drag to turn. Use **Place pin** on the painting or model and save a note. Open the pin log to confirm it was recorded. Each study keeps separate notes. Earlier pins describe only the render that received them.

| Actor | Compare | Turn and pin | Pin log | Inspect |
| --- | --- | --- | --- | --- |
| [Father](FATHER-FITTING.md) | [Pairs](http://127.0.0.1:9149/check.html) | [Viewer](http://127.0.0.1:9149/) | [Notes](http://127.0.0.1:9149/notes) | Collar height, hood, sleeve folds and far hand |
| [Daughter](DAUGHTER-FITTING.md) | [Pairs](http://127.0.0.1:9150/check.html) | [Viewer](http://127.0.0.1:9150/) | [Notes](http://127.0.0.1:9150/notes) | Ends of curls, hood and sleeve folds |
| [Patient](PATIENT-FITTING.md) | [Pairs](http://127.0.0.1:9151/check.html) | [Viewer](http://127.0.0.1:9151/) | [Notes](http://127.0.0.1:9151/notes) | Beard, hair at the nape, jacket collar and shoulder |

The heads stay fixed in these neutral views. Some painted heads turn further than the body. **Previous cameras** lets you compare registrations without moving the person. The 07 hand and collar comparisons for [father](http://127.0.0.1:9146/), [daughter](http://127.0.0.1:9147/) and [patient](http://127.0.0.1:9148/) are read-only.

## Jeans, trousers and boots 06

[Father](http://127.0.0.1:9143/) · [Daughter](http://127.0.0.1:9144/) · [Patient](http://127.0.0.1:9145/)

Inspect knee folds, pocket edges and the way the cuffs rest over the footwear. Scroll down to see the other angles and sole details. The paintings show little of the tread. Hidden construction is inferred. All three studies preserve the prior cameras, even where floor or rear-view positions differ from the paintings. The blue hands are left visible to check clearance.

## Upper garments 05

Each study pairs paintings and renders under the same cameras used for 04. Use the larger view to inspect the seams, then scroll down to check the turns. Blue marks unfinished areas. These read-only comparisons keep the portraits and standing forms fixed.

| Study | Inspect | Still visible |
| --- | --- | --- |
| [Father](http://127.0.0.1:9140/) | Checked collar, hood, two zipper tracks and cuff tabs | Extra width in the rear views and some regular folds in the sleeves |
| [Daughter](http://127.0.0.1:9141/) | Blue waterproof and separate yellow knit, wrist openings and pockets | Wider rear silhouette, elbow creases and gaps around the arms |
| [Patient](http://127.0.0.1:9142/) | Worn collar, shirt opening, pocket edges and sleeve gathers | Rear offsets and a blue gap at the waist until the trousers are added |

## Standing comparisons 04

These are read-only. The blue outline marks the underlying form. Move **Overlay** to compare it with the original painting or open any tile for a closer look. **Landmarks** shows the measured and projected points. Try **Initial body** and **Prior cameras** separately to see which changes came from the camera. For comments, include the character, angle, and switch settings.

| All eight views | Close checks | Where the fit still differs |
| --- | --- | --- |
| [Father](http://127.0.0.1:9137/) | [Shoulders](http://127.0.0.1:9137/#shoulders) · [Hands](http://127.0.0.1:9137/#hands) | Rear hands, boot spacing and the turned heads in the paintings |
| [Daughter](http://127.0.0.1:9138/) | [Hands](http://127.0.0.1:9138/#hands) · [Feet](http://127.0.0.1:9138/#feet) | Low fingertips and head direction in the rear paintings |
| [Patient](http://127.0.0.1:9139/) | [Shoulders](http://127.0.0.1:9139/#shoulders) · [Hands](http://127.0.0.1:9139/#hands) | Left oblique sleeve and wrist, rear head direction |

## Arrivals family and patient portraits

Open a comparison and select a caption to inspect that angle. In the viewer, drag to turn the head. Choose **Place pin**, click the painting or model, and save a note. Keep notes on the version you looked at. The comparisons include earlier gallery figures and the new portraits. Clothing comes in a later study.

| Notes | Compare paintings | Turn and annotate | Check first |
| --- | --- | --- | --- |
| [Father](FATHER-FITTING.md) | [Father 03 comparison](http://127.0.0.1:9134/check.html) | [Father 03](http://127.0.0.1:9134/) | Eye openings, lip seam, ears, hairline and rear whorl |
| [Daughter](DAUGHTER-FITTING.md) | [Daughter 03 comparison](http://127.0.0.1:9135/check.html) | [Daughter 03](http://127.0.0.1:9135/) | Curl groups at the temples and nape, far cheek, eyelids and jaw shadow |
| [Patient](PATIENT-FITTING.md) | [Patient 03 comparison](http://127.0.0.1:9136/check.html) | [Patient 03](http://127.0.0.1:9136/) | Beard and lip line, temples, uneven fringe and right oblique |

The silhouettes improved across all six angles per person. The profile and rear colour comparisons are worse for all three. Check the previews visually before relying on the measurements.

## Dressed neutral studies 09

Start with the paired paintings and renders. Open the corresponding viewer to turn the model, isolate parts and place a pin. Notes belong to that exact export. Each viewer runs locally on the review Mac. Rebuild and server instructions are in the character notes.

| Character notes | Compare | Turn and annotate | Check first |
| --- | --- | --- | --- |
| [Kez](KEZ-FITTING.md) | [Paintings and renders](http://127.0.0.1:9131/check.html) | [Kez 09](http://127.0.0.1:9131/) | Collar opening and lining, curls at the temple, shoulders from behind |
| [Arrivals doctor](DOCTOR-FITTING.md) | [Paintings and renders](http://127.0.0.1:9132/check.html) | [Doctor 09](http://127.0.0.1:9132/) | Nose, jaw and neck in profile, hairline and bun from behind |
| [Tobin](TOBIN-STANDING.md) | [Paintings and renders](http://127.0.0.1:9133/check.html) | [Tobin 09](http://127.0.0.1:9133/) | Ear rims, curly silhouette, collar height, apron and foot spacing |

For close-ups of nail beds, skin at the cuffs and collar transitions, use [Kez 08](http://127.0.0.1:9128/), [doctor 08](http://127.0.0.1:9129/) and [Tobin 08](http://127.0.0.1:9130/). [Tobin 07](http://127.0.0.1:9127/) isolates the apron, tools and back ties. These earlier comparisons are read-only.

## Trousers and boots

| Paired paintings and renders | Turn by 15° | Look closely at |
| --- | --- | --- |
| [Tobin 06](http://127.0.0.1:9124/) | [Work boots](http://127.0.0.1:9124/#angles) | Knee creases, turned hems, toe width and heel spacing with the apron removed |
| [Kez 07](http://127.0.0.1:9125/) | [Canvas trousers and boots](http://127.0.0.1:9125/#turns) | Pocket attachment, wear on the right knee, heel arch and rear foot position |
| [Arrivals doctor 07](http://127.0.0.1:9126/) | [Uniform trousers and boots](http://127.0.0.1:9126/#angles) | Side pockets, knee seams, boot width and sole height |

These read-only studies use the same stances and upper garments as below. Mention the character, angle and area when commenting. Compare the rear views before drawing conclusions from the front. The cameras are registered to the whole figure.

## Upper garments in progress

| Compare with the paintings | Turn by 15° | Check |
| --- | --- | --- |
| [Tobin 05](http://127.0.0.1:9121/) | [Indigo work shirt](http://127.0.0.1:9121/#angles) | Spread collar, rolled sleeves, side slits and width seen from behind |
| [Kez 06](http://127.0.0.1:9122/) | [Canvas jacket](http://127.0.0.1:9122/#turns) | Collar opening, shoulder seam, pocket, cuffs and distressed canvas |
| [Arrivals doctor 06](http://127.0.0.1:9123/) | [Uniform](http://127.0.0.1:9123/#angles) | Shoulder tape, pocket flaps, side profile and fasteners |

The blue areas show the fixed underlying form. These local comparisons are read-only. Give the person, angle or painting ID, and the detail to change. Reserve portrait pins for the exact head studies below. Each full neutral study will include its own review before posing.

## Standing fits in progress

[Tobin 04](http://127.0.0.1:9118/) · [Kez 05](http://127.0.0.1:9119/) · [Arrivals doctor 05](http://127.0.0.1:9120/)

These read-only sheets compare the blue body outlines with the painted uniforms before fitting clothes. Use the controls to change the body and camera independently. Check hands and cuffs in both rear views. The doctor’s silhouette leaves out hair. The portrait links below open the detailed head models and accept pins.

## Three new head studies

| Person | Compare against the painting | Turn and pin | Look closely at |
| --- | --- | --- | --- |
| [Tobin 03](TOBIN-FITTING.md) | [Faces and details](http://127.0.0.1:9113/check.html#detail) | [Ear](http://127.0.0.1:9113/?view=face-3&focus=ear) | Ear rims, lower lids, chin and curls |
| [Kez 04](KEZ-FITTING.md) | [Eye strips](http://127.0.0.1:9116/check.html#eyes) | [Eyes](http://127.0.0.1:9116/?view=face-1&focus=gaze) | Profile opening, temples and moustache |
| [Arrivals doctor 04](DOCTOR-FITTING.md) | [Portraits](http://127.0.0.1:9117/check.html) | [Eyes](http://127.0.0.1:9117/?view=face-1&focus=gaze) | Temple edge, jaw and gaze |

Choose a pair, turn the head and select **Place pin**. Click the artwork or the model, enter a note and save. Keep each pin tied to the exact version you saw. The standing figures are in progress. Earlier comparisons remain available for [Kez 03](http://127.0.0.1:9114/check.html) and [the doctor 03](http://127.0.0.1:9115/check.html).

## Mara Senet 07 · full standing study

[Compare eight angles](http://127.0.0.1:9112/check.html#stance) · [Hair sampling](http://127.0.0.1:9112/check.html#hair) · [Pin the right hand](http://127.0.0.1:9112/?view=body-3&focus=right) · [Fitting log](SENET-FITTING.md#standing-study-07)

Open a pair to turn Senet and leave a pin. Compare **Outer curls** on and off in the standing profiles and the closer portraits. Inspect the hand next to the pocket in the two rear angles. Use **Previous cameras** to compare sleeve placement. Notes save the camera, layers and sampling choice for this study only.

## Mara Senet 06 · shoulder harness and notebook

[Compare eight views](http://127.0.0.1:9111/) · [Construction and measurements](SENET-FITTING.md#harness-and-notebook-06)

Use **Previous cameras** with **Overlay** on the rear angles. The updated cameras align the fittings more closely while the previous ones fit the outer sleeve contours better. The blue neck is unfinished in this read-only sheet.

## Mara Senet 05 · work trousers and boots

[Compare pocket, knee and boot details](http://127.0.0.1:9110/) · [Fitting log](SENET-FITTING.md#work-trousers-and-boots-05)

Use **Enlarge** on the side views to check where her fingers meet the pocket flaps. In **Overlay**, look at the spacing of the boots in the rear views. The hands are unfinished. This comparison is read-only.

## Mara Senet 04 · field shirt in progress

[Compare the eight views](http://127.0.0.1:9109/) · [Fitting log](SENET-FITTING.md)

The read-only sheet shows the shirt before webbing and the belt. Use **Overlay** to see how the seams line up. Blue shows the fitted mannequin. The full dressed turntable is still in progress.

## Mara Senet 03 · head and neck

[Compare the portraits](http://127.0.0.1:9108/check.html#portrait) · [Pin the left ear](http://127.0.0.1:9108/?view=face-5&focus=ear) · [Eyes and brows](http://127.0.0.1:9108/?view=face-1&focus=gaze) · [Notes](http://127.0.0.1:9108/notes) · [Fit and checks](SENET-FITTING.md)

Switch off **Loose locks** to inspect the jaw and ears. Use **Hide hair** to see the underlying head. This is the original head study. Keep her original gallery pins on 02.

## Olin Marr 08 · eyes and ears

[Compare the portraits](http://127.0.0.1:9107/check.html#portrait) · [Pin his gaze](http://127.0.0.1:9107/?view=face-1&focus=gaze&outfit=all&skin) · [Left ear](http://127.0.0.1:9107/?view=face-5&focus=ear&outfit=all&skin) · [Notes](http://127.0.0.1:9107/notes) · [Fit and checks](MARR-FITTING.md)

Use **Show study 07** to compare the eyelids in profile. Check the left oblique gaze, the lower ear edge and the short hairs over the rim. Click a detail to open the matching pin view on 08.

## Olin Marr 07 · curls and moustache

[Compare the hair](http://127.0.0.1:9106/check.html#locks) · [Pin the right temple](http://127.0.0.1:9106/?view=face-3&focus=ear&outfit=all&skin) · [Upper lip](http://127.0.0.1:9106/?view=face-1&focus=jaw&outfit=all&skin) · [Notes](http://127.0.0.1:9106/notes) · [Fit and checks](MARR-FITTING.md)

Turn him through both profiles to see the silver fan over the ear. Check the right three-quarter hairline against 06 and wait for the fine samples when the turn stops.

## Olin Marr 06 · hands and cuffs

[Compare 12 details](http://127.0.0.1:9105/check.html#hands) · [Pin the right hand](http://127.0.0.1:9105/?view=body-3&focus=right&outfit=all&skin) · [Left palm](http://127.0.0.1:9105/?view=body-2&focus=left&outfit=all&skin) · [Notes](http://127.0.0.1:9105/notes) · [Fit and checks](MARR-FITTING.md)

Compare finger spacing and the shape of the rolls with 05. Check the rear views separately. The standing hand fit improved but the rear landmarks moved farther from their references overall.

## Olin Marr 05 · collar and shoulders

[Compare six necklines](http://127.0.0.1:9104/check.html#collar) · [Pin the collar](http://127.0.0.1:9104/?view=face-1&focus=collar&outfit=all&skin) · [Notes](http://127.0.0.1:9104/notes) · [Build and measurements](MARR-FITTING.md)

Compare the roll and shirt points to 04. Turn through both obliques and check the nape from behind. The six neckline errors including gaps fell, while standing silhouettes lost a little overlap. Keep checking both scales.

## Olin Marr 04 · hair and face

[Six close-ups](http://127.0.0.1:9103/check.html#hair) · [All angles](http://127.0.0.1:9103/check.html#face) · [Review notes](http://127.0.0.1:9103/notes) · [Construction and audit](MARR-FITTING.md)

Use **Show study 03** to compare the earlier eyebrows, moustache and temples. Both use the same camera and lighting. Check the gaze, left oblique and the transition around the ears. The broader wardrobe and hand issues remain open.

## Nami Kade 19 · inner ear folds and hair guides

[Compare ears](http://127.0.0.1:9095/check.html#ears) · [Portraits](http://127.0.0.1:9095/check.html#hair) · [Pin a detail](http://127.0.0.1:9095/?view=face-2&focus=ear&outfit=all&skin) · [Notes](http://127.0.0.1:9095/notes) · [19 audit](art-reference/hearth/kade-19-audit.json)

Removing the hair revealed a dark smudge on the short side about 8 mm in front of the painted ear opening. Measure each profile separately at the tragus, concha, lower notch and inner fold, using the depth of the visible ear surface. Form the opening as a depression, bring the tragus forward and soften the turn at the lower rim. Extend only the safe skin region of each profile. Register ear colour to the opening before adding the stud, then remount the backing on the changed surface. The left and right openings differ in depth and height.

Trace locks along the parting and over the temples in the reference cells. Recover height and width at each observed depth and store 3D control points. Use a local tangent frame to turn ribbons around the head. Each fibre carries its own colour variation. Using the mesh index would change the dye when a layer was hidden. Include the curls in the final hair fit. A test with stronger flare had a closer front outline but looked flattened at oblique angles. Another group of locks formed loops behind the ears. The shorter version still needs finer, less regular ends and softer hair coverage.

| Check at 512 px | 18 | 19 |
|---|---:|---:|
| Mean horizontal ear rim error, 27 samples | 3.35 | 2.76 |
| Mean stud centre error, six projections | 4.83 | 4.44 |
| Upper right rim error, right oblique | 8.5 | 6.5 |
| Jaw landmark error, right oblique | 2.13 | 1.54 |
| Right oblique silhouette overlap | 95.53% | 94.92% |
| Right profile silhouette overlap | 96.80% | 96.97% |

The new `earColour` audit scores six fixed regions, with maximum error for any missing pixel. Replaying 18 gave mean channel errors of 22.69 and 23.99 across the two profile regions. They fell to 17.78 and 21.56. Both three-quarter regions worsened slightly. The frontal regions still have 32 and 124 missing pixels. Keep the baseline, inspect the nape from behind and retain separate pins. Kade remains under review. Jeremy requested a single parallel pilot for Olin Marr while work continues here.

## Nami Kade 18 · lower rims, piercings and swept hair

[Ears including the back](http://127.0.0.1:9094/check.html#ears) · [Six portraits](http://127.0.0.1:9094/check.html#hair) · [Right three-quarter with pins](http://127.0.0.1:9094/?view=face-2&focus=ear&outfit=all&skin) · [Notes](http://127.0.0.1:9094/notes) · [Audit](art-reference/hearth/kade-18-audit.json)

Keep 17 available for its own pins. Use 18 for new feedback. The ear page pairs each painting with the actual model and includes two rear crops plus twelve intermediate turns. The extra turns are visual checks. Only the paired views have matching art. Rear links open the whole portrait so the correct side can be marked. Kade remains a neutral study.

### Repeat the fit

1. Inspect the pupils, nose, jaw and ear together before moving cartilage. For the right three-quarter camera, correct yaw, centre, level, scale and roll together. The jaw landmark error in this view fell from 4.11 to 2.13 px, while brow error increased from 1.76 to 2.90 px. Adjust cheek volume on both sides in head coordinates, preserving the mouth and eyes.
2. Fit the hair after the outfit and head. The optional `--crop` solve starts from the registered mesh without any previous crop displacement. At each iteration, render depth, identify exposed hair and back-project the silhouette and skin-adjacent boundary into a common field of 3D displacements. Use portraits 1–5 for the outer outline and 1, 2 and 6 for the internal hairline. Portrait 6 informed the hair and camera, so it cannot establish independent accuracy. The Python solve and JavaScript export use the same compact 48 mm support. Apply only to hair. Regenerating the field reproduced the committed JSON byte for byte.
3. Model the fold and attachment as part of the pinna. Smooth the lower rim across its seam, preserving the bowl above it. Move each rigid setting with its own piercing and intersect the back of the actual lobe to place a separate post, backing and clasp. Inspect the exposed head without hair, then restore the short locks behind the ears and check the visible surfaces again. Keep ear pigment, hair and metal separate.
4. Compare at 512 px using the same 27 rim samples, six front-visible studs and two rear settings. Check for hair hiding the tips by turning the head. Mean horizontal rim error dropped from 4.20 to 3.35 px. The largest remaining rim miss is 8.5 px in the right three-quarter painting. Both rear settings show through gaps in the hair (17 and 18 pixels). The two oblique studs still differ horizontally by 6.72 and 7.17 px. Avoid correcting one stud by distorting the lobe in profile.

All six portrait outlines improved. Their intersection over union ranges from 93.39% to 96.80%. The visible face skin masks overlap by 91.28–93.65%. Full-body and rear views remain at 85.4–94.9%. None reaches 99%. Inspect the sharp sideburn ends, angular hairline, shading in the ear openings, rear lobe shape, brow and cheek from both sides before sign-off. Keep the hands, harness and trouser fit on the list.

## Nami Kade 17 · ear roots, temples and neckline

[Six hair comparisons](http://127.0.0.1:9093/check.html#hair) · [Ear pairs and turns](http://127.0.0.1:9093/check.html#ears) · [Right three-quarter](http://127.0.0.1:9093/?view=face-2&focus=ear&outfit=all&skin) · [Back](http://127.0.0.1:9093/?view=face-4&outfit=all&skin) · [Pins](http://127.0.0.1:9093/notes) · [17 audit](art-reference/hearth/kade-17-audit.json)

Open a pair to pin the exact view. Hide hair to inspect the join between the lobe and cheek. Check both profiles against the back before judging the length of the cut. Each export keeps its own pins. The comparison now includes six wider portraits. Each 320 px model preview resolves 3 × 3 colour and coverage samples per pixel from the same mesh. The audit still uses the original 512 px frames. Interactive resolution depends on the viewport and device.

**Fitting procedure.** Section the head, hair and ear separately at 5 mm intervals around the root. In 16, just below the bowl of the right ear, the bare head receded to about 49 mm from the midline while the outer lobe reached 69 mm. Bring skin forward at the attachment and round the return beneath the lobe in registered coordinates. Leave the free rim and metal distinct. Inspect without the hair before fitting the locks.

Trace the temple and nape from both profiles, then check the front, back and intermediate angles. In `kade-temples.mjs` ease the edge of the solid crop inward, follow separate guide curves on each side and vary length, bend and width within each group. The shorter locks across the back fill the visible gap between the two sides. Discarded a longer variant because its two tips reached the collar from behind. For pigment, project the resting surface into the calibrated hair regions. Blend front, side and rear samples by location on the head so the texture stays attached during turns.

**Neckline.** At rows 274 to 322 in steps of eight, walk from the neck toward the hair. Use a 5 × 5 majority to exclude stray fibres. In the painting use (R + 2.6G + 0.4B)/4 below 70, in the model use the visible hair layer. Rechecked the source values and both frozen meshes. Signed horizontal residuals in pixels follow. A dash means no dense hair at that row.

| View | 274 | 282 | 290 | 298 | 306 | 314 | 322 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Right 16 | +7 | +2 | −1 | −3 | −2 | — | — |
| Right 17 | −1 | +1 | +1 | +3 | −4 | −3 | — |
| Left 16 | −13 | −9 | −17 | −25 | −37 | — | — |
| Left 17 | −2 | +4 | −2 | 0 | 0 | +8 | — |

Across the ten mutually visible samples, mean absolute error fell from 11.6 to 1.8 px. Two more rows now have coverage. The lowest row is missing on both sides. Mean absolute RGB error averaged over the six portraits fell from 26.16 to 24.07 per channel. The mean outer ear edge error rose from 4.06 to 4.20 px. The stud positions are unchanged. Right three-quarter upper rim error is still 13.5 px. Portrait silhouette IoU spans 93.22–96.25%, short of 99%. The left three-quarter silhouette fell from 93.51% to 93.22%.

The upper fringe still has broad, angular bands. The wisps near the ears need softer tapering, and the right ear still needs work relative to the cheek. Keep these measurements separate from visual approval.

## Nami Kade 16 · ear placement

[Compare the ears](http://127.0.0.1:9092/check.html#ears) · [Right three-quarter](http://127.0.0.1:9092/?view=face-2&focus=ear&outfit=all&skin) · [Left profile](http://127.0.0.1:9092/?view=face-5&focus=ear&outfit=all&skin) · [Whole portrait](http://127.0.0.1:9092/?view=face-1&outfit=all&skin) · [Pins](http://127.0.0.1:9092/notes) · [16 audit](art-reference/hearth/kade-16-audit.json)

Compare the six pairs and check each ear as it turns past the profile. The twelve additional views have no corresponding paintings. Open any pair to pin the issue on the actual model. Review 15 remains available for comparison. There is no carryover of pins.

**Method.** Trace the outer skin boundary at fixed rows of the original 512 px paintings. For each row walk inward from the edge of the frame and find the first visible triangle belonging to the corresponding ear. Keep missing samples explicit. The earring check measures the visible centre of the actual metal independently. Re-rendered the frozen 15 mesh through the same cameras and sampling code for the baseline. All 27 edge samples and six studs were visible in both.

| View | Ear | Mean absolute horizontal edge error (px), 15 → 16 | Piercing distance (px), 15 → 16 |
| --- | --- | --- | --- |
| Front | Right | 3.00 → 4.25 | 2.28 → 4.40 |
| Front | Left | 7.50 → 6.50 | 5.56 → 1.23 |
| Three-quarter | Right | 10.00 → 9.25 | 12.50 → 11.03 |
| Three-quarter | Left | 2.30 → 2.50 | 3.13 → 6.84 |
| Profile | Right | 2.90 → 2.50 | 5.74 → 3.87 |
| Profile | Left | 3.30 → 0.90 | 10.63 → 4.91 |
| All samples | Both | 4.61 → 4.06 | 6.64 → 5.38 |

Fit the temple attachment, rolled rim and lobe for each side of the same underlying cartilage. Carry each stud with its piercing. Exclude the painted metal and its surroundings from the skin texture. Use the visible triangle IDs to find which locks hide the rim. The straight cut above the left ear came from the foreground crop around 40–54 mm forward, so ease that tuft upward and inspect the new silhouette from behind. Keep all hair separate from the skin.

The right three-quarter rim still projects too far outward. The left three-quarter stud and both right front measurements regressed. The temple hair is stiff and there is too little transition from the lobe to the jaw. Portrait silhouette IoU spans 93.51–96.16%. The front fell from 95.89% to 95.67%. The requested 99% is still open. These figures measure registration, not approval.

## Nami Kade 15 · jaw and mouth

[Jaw and mouth pairs](http://127.0.0.1:9091/check.html#jaw) · [Left three-quarter](http://127.0.0.1:9091/?view=face-6&focus=jaw&outfit=all&skin) · [Right three-quarter](http://127.0.0.1:9091/?view=face-2&focus=jaw&outfit=all&skin) · [Both ears](http://127.0.0.1:9091/check.html#ears) · [Pins](http://127.0.0.1:9091/notes) · [15 audit](art-reference/hearth/kade-15-audit.json)

Enable Overlay and drag the slider to compare a painting with the registered render. Open a pair to pin a comment on the model. Keep pins with that export. The comparison includes five jaw pairs, six ear pairs and twelve additional rotations of the ears alone. All 34 images were generated for this study.

**Fitting the lower face.** Keep 14's hair, ears, clothing and calibrated cameras fixed. Trace the shadow beneath the jaw at 33 points across five 512 px portraits. Intersect the camera rays with the initial skin surface. In millimetres, fit height by least squares over the reconstructed samples. With a = abs(x − 1.687)/50 and b = (96 − z)/80, the initial fit was 1510.55 + 33.57a² − 40.62b + 44.95b². Blend toward the profile slope at the neck. Apply the balanced 3D curve after registration in `kade-jaw.mjs`. All cameras see the same geometry.

Extend the profile skin patches around the mouth corners and beneath the jaw. This removes a repeated row of colour below the lips. Soften the lighting and cast the jaw shadow onto the throat. Bring the central oral surface forward about 8 mm, tapering toward each corner. At 4× the old closed lips showed daylight in both profiles (10 pixels across four rows on the right, five pixels across three rows on the left). The new checks found none across 84 and 72 rows respectively. Check both profiles in addition to the three landmark views.

| Portrait | Silhouette IoU 14 → 15 | Mean jaw landmark error 14 → 15 (px) | Jaw shadow error 15 (px) |
| --- | --- | --- | --- |
| Front | 95.90 → 95.89% | 1.75 → 1.88 | 4.71 |
| Right three-quarter | 95.37 → 95.31% | 2.97 → 3.43 | 2.83 |
| Right profile | 96.06 → 96.16% | — | 6.71 |
| Back | 94.61 → 94.59% | — | — |
| Left profile | 95.13 → 95.29% | — | 5.29 |
| Left three-quarter | 93.45 → 93.51% | 4.26 → 2.44 | 1.00 |

`kade-jaw-audit.mjs` measures the luminance transition after Gaussian smoothing (σ = 3 px), comparing samples five pixels above and below. The strongest transition can still sit too high at the throat, especially in the right profile. The jaw looks broad in places, the skin smooth and the lips dark. The front and right three-quarter landmark errors increased. The 99% silhouette target remains open and cannot settle likeness or material quality.

## Nami Kade 14 · rim, lobe and surrounding hair

[Compare both ears](http://127.0.0.1:9090/check.html) · [Right profile](http://127.0.0.1:9090/?view=face-3&focus=ear&outfit=all&skin) · [Left profile](http://127.0.0.1:9090/?view=face-5&focus=ear&outfit=all&skin) · [Back](http://127.0.0.1:9090/?view=face-4&outfit=all&skin) · [Pins](http://127.0.0.1:9090/notes) · [14 audit](art-reference/hearth/kade-14-audit.json)

The first row for each ear compares three crops to the same 3D geometry through the calibrated cameras. The six smaller views underneath are new rotations without paintings. Click a pair to open that camera and leave a pin. The front pair opens the whole portrait so either ear can be selected. Both ears still share a mirrored construction. Each side of the haircut follows its own guide.

**Process.** Keep Kade 13's fit and cameras fixed. Trace the rim, branching inner ridge, tragus and rounded lobe in profile. Move the studs with the skin. Check for a crease between the lobe and neck in oblique views. Identify dark patches using the ID of the first visible triangle. Here the dark patch in front of the left ear came from short locks crossing the root. Move the locks forward, build the hair underneath them and taper both into the neckline. Check from behind to catch the hair hiding the back of the ear. Bend fine strand paths before sweeping their cross-sections to keep the tips narrower than the roots.

**Remaining differences.** All six expected studs are visible. Their centres differ from the manual traces by up to 12 px horizontally in Face 2 and 5.62 px vertically in Face 3. The Face 5 stud sits 9.59 px left of the painting. These are local discrepancies, even though the two profile silhouettes overlap the paintings by 96.06% and 95.13%. The temple hair is still angular in close-up. Inspect ear tilt, the inner folds and the lower connection to the jaw. The 99% aspiration remains open. The 12 extra rotations check continuity only. They still need independent art for a new-angle accuracy test.

## Nami Kade 13 · trousers and resting hands

[Front](http://127.0.0.1:9089/?view=body-1&focus=hips&outfit=all&skin) · [Back](http://127.0.0.1:9089/?view=body-4&focus=hips&outfit=all&skin) · [Three-quarter](http://127.0.0.1:9089/?view=body-2&focus=hips&outfit=all&skin) · [Pins](http://127.0.0.1:9089/notes) · [13 audit](art-reference/hearth/kade-13-audit.json)

Take horizontal sections of the unclothed form by intersecting the triangles with planes through the hips and thighs. Measure the inner and outer limits, front and rear depths, centre and side seams. In `kade-trousers.mjs` those measurements plus room for movement define a single surface down to both boot tops. Each horizontal row starts at the back, passes the outside seam and ends at the front. The front and rear seams meet exactly once at the fork. Check that only the waist and two cuffs have free edges. Sample the finished cloth for pocket folds, slanted openings, rear pockets, fly and yoke.

The first cargo pattern intersected the left fingers by 6.6 mm. Turn both forearms slightly at the elbow, carrying the landmarks, sleeves and cuffs with them. After the solve retain only controls centred below 1120 mm and the six body cameras from the new result. Preserve everything else from 12. In the export, cast a lateral ray at each hand vertex towards the clothing. The narrowest gaps are 3.35 mm left and 5.68 mm right across 13,058 samples. This checks the resting pose only. No unwanted base pixels were detected with or without the harness.

The first visible gap between the legs lands 2 px low in front, 12 px low behind, 4 px low in Body 2 and 9 px high in Body 6. The rear and oblique cuts need more work. Silhouette overlap changed in both directions, including a slight loss from the front. All six portrait scores stayed unchanged. The highest remains 96.06%, below the 99% goal. Check the shape and stiffness of the fingers and fabric by eye.

## Nami Kade 12 · ears and hairline

[Right profile](http://127.0.0.1:9088/?view=face-3&focus=ear&outfit=all&skin) · [Left profile](http://127.0.0.1:9088/?view=face-5&focus=ear&outfit=all&skin) · [Right oblique](http://127.0.0.1:9088/?view=face-2&focus=ear&outfit=all&skin) · [Left oblique](http://127.0.0.1:9088/?view=face-6&focus=ear&outfit=all&skin) · [Both ears](http://127.0.0.1:9088/?view=face-1&outfit=all&skin) · [Pins](http://127.0.0.1:9088/notes) · [12 audit](art-reference/hearth/kade-12-audit.json)

Choose **Near ear** to compare the painting and model. Change the view between Face 2 and 3 or Face 5 and 6 to check the same side. Drag to turn around the ear. Hide Hair to inspect the rim and hide Equipment to inspect the bare lobe. Return to **Whole frame** to judge size relative to the jaw. Save pins on the exact view examined. The review page keeps its own notes under study `dd86917d71c3b417`. Study 11 was an internal test of the hairline.

**Ear construction.** Trace the perimeter on both profiles and use the studs, lobes and canals on the front and oblique views to check depth. The paintings disagree about lobe height and tilt. Use one mirrored shape, inspect it from both sides and keep the disagreement visible. Check the depth of the underlying head without the new ear. Kade's old ear still projected through the new cartilage. Recess that relief locally and wrap the rim back into the head. Shape the folds, bowl, tragus and lobe on one surface. Anchor each removable stud to a point on the lobe. Isolate side portrait skin from hair before sampling. Compare visible surface IDs at the temple as well as the shaded result.

**Hairline.** After fitting the model, freeze the body, clothes and cameras. Measure the first sustained run of exposed skin down each column across the forehead. Use the nearest hair triangle to adjust the roots and tips separately, smoothing the offsets across neighbouring strands. Apply the same 3D adjustment to all views. Face 6 now contributes directly to this hair pass. It remains excluded from automatic body and costume corrections. This supersedes the older notes on omitted angles. Keep unseen paintings for final validation.

| View | Hairline error 10 → 12 | Exposed face and throat overlap 10 → 12 | Facial landmark error 10 → 12 |
| --- | ---: | ---: | ---: |
| Front | 4.76 → 4.62 px | 93.33 → 92.55% | 1.55 → 1.39 px |
| Face 2 | 10.54 → 4.12 px | 89.20 → 89.68% | 2.52 → 2.36 px |
| Face 6 | 13.19 → 4.93 px | 88.78 → 90.51% | 3.21 → 3.13 px |

All 14 silhouettes remain below the 99% goal. Portraits range from 93.43 to 96.06%, standing views from 92.43 to 95.03% and the two additional rear views from 85.34 to 87.03%.

**Remaining differences.** Face 2 shows the right stud about 14 pixels behind its painted position. The temple strands are still conspicuous at high magnification and the inner folds look smoother than the paintings. Check these before making a decision. The full silhouette scores measure outlines, not ear likeness.

## Nami Kade 10 · chin, lips and fringe

[Front](http://127.0.0.1:9087/?view=face-1&outfit=all&skin) · [Face 2](http://127.0.0.1:9087/?view=face-2&outfit=all&skin) · [Profile](http://127.0.0.1:9087/?view=face-3&outfit=all&skin) · [Face 6](http://127.0.0.1:9087/?view=face-6&outfit=all&skin) · [Standing](http://127.0.0.1:9087/?view=body-1&outfit=all&skin) · [Pins](http://127.0.0.1:9087/notes) · [10 audit](art-reference/hearth/kade-10-audit.json)

Start with the profile of the chin and the crease where the lips meet. In Face 6 inspect the far cheek and the ear attachment. Toggle Hair to check where the fringe crosses the brows. Keep feedback on the exact version viewed. Study 10 starts with `894ee70eb71a067d`.

**How to diagnose shape.** First compare signed displacements. In 09 both sides of the Face 6 jaw were shifted left. For each landmark, back-project the source and rendered locations independently through the same three registered cameras. Solve each set of rays for its nearest point in 3D. Reproject and record both root mean square errors in pixels. Use the difference between the two points as a guide. Large reprojection errors, occlusion or a moving silhouette make that estimate unreliable. The chin estimate in 09 projected 7.9 mm too far forward, compared with 1.2–1.9 mm at the eyes. In 10 the chin estimate is 3.0 mm forward. The camera fits also changed, so this difference includes both effects.

Measure the lower contour from both side paintings before shaping the underside of the jaw. Keep the correction symmetric, carry the inner lip surface with the face and invert the deformation when sampling the atlas. Locate the dark lip crease in the front reference and compare with actual visible triangles. In 09 the crease and the mouth opening were about three pixels apart. The seam now passes through the target rows 300–302. Seven guide curves carry 126 tapered strands from the part to the temples.

| Portrait | Mean landmark error 09 → 10 | Jaw error 09 → 10 | Hairline error 09 → 10 |
| --- | ---: | ---: | ---: |
| Front | 1.83 → 1.55 px | 1.71 → 1.71 px | 2.66 → 4.76 px |
| Face 2 | 2.26 → 2.52 px | 2.50 → 3.32 px | 4.85 → 10.54 px |
| Face 6 | 5.97 → 3.21 px | 9.32 → 4.34 px | 6.41 → 13.19 px |

**Still short of 99%.** Portrait silhouettes span 93.33–96.06%, standing views 92.40–95.03%, and additional rear angles 85.30–87.02%. The new locks hang too low on the obliques. The front saddle gap closed. A one-pixel opening remains on the edge of the hair in Face 6 at (350, 292). Harness alignment declined on the obliques. All three portraits have informed the manual sculpt. Use unseen images for final validation.

## Nami Kade 09 · harness, neckline and ear

[Front](http://127.0.0.1:9086/?view=face-1&outfit=all&skin) · [Face 2](http://127.0.0.1:9086/?view=face-2&outfit=all&skin) · [Back of collar](http://127.0.0.1:9086/?view=face-4&outfit=all&skin) · [Face 6](http://127.0.0.1:9086/?view=face-6&outfit=all&skin) · [Standing](http://127.0.0.1:9086/?view=body-1&outfit=all&skin) · [Pins](http://127.0.0.1:9086/notes) · [09 audit](art-reference/hearth/kade-09-audit.json)

Check the fit of the straps against the collar and shoulder plates. Turn off Equipment to inspect the jacket underneath. In Face 2 follow the far edge of the exposed throat down to the inner collar. In Face 6 inspect the cheek, chin, ear and sideburn. Pins apply only to this export.

**Measuring gear separately.** Trace the harness and ceramic plates by hand on four 512 px portraits. Classify the nearest visible triangle at each pixel, including buckles, the rear bridge and plate markings. Divide shared pixels by the union of rendered and traced pixels for each material group. Shadows and the indistinct edges of dark straps introduce some tracing uncertainty. Compare both frozen meshes against the same traces. Front, Face 2 and Face 4 contribute gear constraints to the shared 3D fit. Face 6 has informed manual inspection but contributes no automatic geometry corrections.

| View | Harness overlap 08 → 09 | Shoulder plate overlap 08 → 09 |
| --- | ---: | ---: |
| Front | 27.98 → 79.45% | 76.40 → 86.02% |
| Face 2 | 44.09 → 65.79% | 79.37 → 82.29% |
| Face 4 | 44.87 → 82.37% | 62.94 → 69.63% |
| Face 6 | 28.14 → 64.52% | 61.65 → 64.52% |

The straps follow the jacket at each height. All thirteen points on each end of each shoulder strap meet its chest and back sections. The folds, rollers, rear strap, stitching and plate returns have their own geometry. Check both sides while turning, since the direction of a seam is hard to see from straight ahead.

The throat now curves forward under the collar. The ear sits under the swept hair with the donor ear recessed. The mouth has an inner surface. The mouth test detects an opening even if a more distant opaque triangle is visible through the lips. The facial report includes signed landmark offsets in native pixels, positive right and down.

The Face 2 neckline error fell from 12.1 to 5.2 px. At column 321 the trace ends on row 434 and the render ends on 435. Visible face and throat overlap changed from 93.29 to 93.71% in front, 87.21 to 89.09% in Face 2 and 88.67 to 87.75% in Face 6. Average facial landmark errors are now 1.83, 2.26 and 5.97 px. Face 6 regressed. Both sides of the jaw are displaced left, so check framing before changing width. A one-pixel opening remains by the front saddle at (383, 401).

**All 14 silhouettes fall short of 99%.** Portrait overlap is 93.18–96.33%, standing 92.37–94.93% and the additional rear views 85.11–86.88%. These results measure the outline only. They do not assess likeness, fabric quality or lighting. The 09 study ID starts with `5cff28348b74c73a`. Leave this export intact for feedback.

## Nami Kade 08 · hairline, throat and shoulders

[Front](http://127.0.0.1:9085/?view=face-1&outfit=all&skin) · [Face 2](http://127.0.0.1:9085/?view=face-2&outfit=all&skin) · [Face 6](http://127.0.0.1:9085/?view=face-6&outfit=all&skin) · [Standing](http://127.0.0.1:9085/?view=body-1&outfit=all&skin) · [Rear](http://127.0.0.1:9085/?view=rear-2&outfit=all&skin) · [Pins](http://127.0.0.1:9085/notes) · [08 audit](art-reference/hearth/kade-08-audit.json)

Toggle Hair to inspect the part, temple and brow. Turn off Equipment to check the support for the straps. Rotate the head and shoulders together to compare how deep the inner collar sits in the opening. Pin comments directly on the build you examined.

**Internal boundaries.** Trace the exposed face and throat on each original 512 px portrait independently of the mesh. Include the eyes and ears, follow the dense fringe, and ignore isolated wisps and tiny studs. For each rendered pixel use its nearest visible triangle to decide if the surface is part of the head or eyes. Overlap here measures that region against the trace. The other scores measure the entire silhouette. None is a percentage of photorealism.

Use the same columns across the brow and neckline for both versions. Measure the first sustained run of skin from the top or bottom, requiring six of seven adjacent pixels. The audit records each column, the reference row and the rendered row. These are manual guides with some uncertainty at fine wisps, clothing folds and deep shadows. Face 6 and the two rear views still provide no automatic shape gradients. **Face 6 has been inspected during manual fitting** and is no longer an independent validation image. Reserve unseen angles for a fresh check.

| Portrait | Visible face and throat IoU 07 → 08 | Hairline error 07 → 08 | Neckline error 07 → 08 |
| --- | ---: | ---: | ---: |
| Front | 88.51 → 93.29% | 12.5 → 2.8 px | 10.5 → 4.7 px |
| Face 2 | 82.25 → 87.21% | 11.6 → 4.5 px | 24.6 → 12.1 px |
| Face 6 | 85.35 → 88.67% | 13.8 → 5.7 px | 11.2 → 4.7 px |

The part is higher on Kade's left and the fringe falls across her right brow. The neckline now bends forward in depth, the throat pigment follows the curve of her neck, and a padded yoke supports the harness. No enclosed transparent regions remained below row 245 on the three rendered portraits. The face detector's mean errors for 08 are 1.91, 2.48 and 5.35 px. Two of these increased slightly from 07. The weakest collar sample in Face 2 falls near a narrow dark edge on the far side of the neck. Inspect it directly before revising the fit.

**The 99% goal is still open.** The entire portrait silhouettes cover 93.61–96.54%, standing 92.49–95.29%, extra rear angles 85.24–87.05%. The rear paintings turn the head and shift weight. Keep the neutral geometry fixed for any subsequent pose comparison. 08 is for review only.

## Nami Kade 07 · earlier face and uniform

[Front](http://127.0.0.1:9084/?view=face-1&outfit=all&skin) · [Right three-quarter](http://127.0.0.1:9084/?view=face-2&outfit=all&skin) · [Other three-quarter](http://127.0.0.1:9084/?view=face-6&outfit=all&skin) · [Full body](http://127.0.0.1:9084/?view=body-1&outfit=all&skin) · [Rear](http://127.0.0.1:9084/?view=rear-2&outfit=all&skin) · [Pins](http://127.0.0.1:9084/notes) · [07 audit](art-reference/hearth/kade-07-audit.json)

Open the front and both angled portraits. Turn off Hair, then Skin, to check the underlying contour. Check the ear and stud together, then hide Equipment to see the lobe. Look down the neckline from either side with Collar and Jacket toggled separately. Pin each observation on the exact view you reviewed. The earlier links below preserve their own models and feedback.

Kade's eye sockets, globes, brow, cheek, lip line and jaw move together in millimetres. The pigment sampler solves the inverse deformation so the eyes and lips stay registered. The sculpt is symmetric about the donor's facial midline. The ears have rolled rims, recessed centres and studs placed from the lobe surface. Separate locks follow the brow, temple and nape. The new inner collar and raised zipper sit inside the coat. Shoulder straps, rear bridge, plate slope, wrists, trousers and boots were recut.

| 512 px portrait | Mean landmark error 06 | Mean landmark error 07 | 07 silhouette IoU |
| --- | ---: | ---: | ---: |
| Front | 4.12 px | 1.80 px | 96.44% |
| Face 2 | 5.25 px | 2.80 px | 95.22% |
| Face 6 | 7.82 px | 5.25 px | 93.54% |

The detector checks 46 eye, brow, nose, lip and jaw points on each rendered portrait against the original detections. The interocular separation on the front portrait is 88.3 px in the painting, 81.6 px in 06 and 89.6 px in 07. Use the same model file and neutral grey background for each comparison. Check strict profiles visually because one eye is hidden and the detector can invert a face. Head pose varies across the paintings. A single neutral mesh cannot turn its head independently in two simultaneous projections.

**None of the 14 views reaches 99%.** Standing views span 92.48–95.29%, portraits 93.54–96.44% and additional rear views 85.22–87.02%. Seven silhouettes improved and seven worsened versus 06. The opposite three-quarter mouth and jaw, ear attachment, hairline transition, profile pigment, neck shadows, shoulder hardware, hand clearance and rear posture still need attention. Mean facial error can improve even when one landmark gets worse. Inspect the worst cases and compare profile RGB errors with 06. This is a review study. Keep it separate from gameplay and animation until visual approval.

## Nami Kade 06 · earlier fitting

[Portrait](http://127.0.0.1:9083/?view=face-1&outfit=all&skin) · [Torso](http://127.0.0.1:9083/?view=body-2&focus=torso&outfit=all&skin) · [Hand](http://127.0.0.1:9083/?view=body-3&focus=right&outfit=all&skin&marks) · [Pins](http://127.0.0.1:9083/notes) · [Per-view report](art-reference/hearth/kade-06-audit.json)

The current aim is about **99% silhouette overlap per view**, plus close visual correspondence of facial structure, clothing placement and texture. The stored 06 report records the earlier 97% goal used at generation time. No 06 angle clears the new target. Silhouette IoU counts intersection divided by union in the original crop. It does not evaluate the expression, internal anatomy, clothing seams, hairline or color. Test those independently. Skin hidden shows the shape in blue. Remove Hair, Equipment, Collar and Jacket individually to inspect the visible skin and underlayer boundaries.

| 06 group | Range of silhouette IoU |
| --- | ---: |
| Six standing | 92.8–95.0% |
| Six portraits | 93.9–96.2% |
| Two additional rear angles | 85.4–87.2% |

### Reproduce the current Kade fit and diagnose errors

1. Start with the same MPFB donor and the character's own measured reference set. Keep the clothing physically separate. Kade's body is clipped at the wrists and neckline into a continuous skin surface and an opaque underlayer. The skin subdivision holds their shared edges. The atlas uses disjoint polygons traced inside the painted hair, face, hands, fabric, leather and ceramic. The test dyes every permitted source pixel and verifies every tap including padding. Inspect with gear hidden as well.
2. Check the painting outlines before fitting. The detector omitted the head from one additional rear view and most of the pale shoulder plates in several portraits. `kade-contours.mjs` adds the missing regions measured on the paintings alone. Keep the original detector files unchanged. The audit includes an `originalMask` result for each corrected view. For example, 06 front portrait overlap measures 88.3% on the fragmented mask and 96.2% on the corrected mask. Changes versus 05 include changes to cameras and masks as well as geometry.
3. For a fresh numerical fit run the optional solve command below with a C++17 compiler, Node, Python, NumPy and OpenCV. It creates and removes a temporary working directory. The small native rasterizer tracks projected triangles. The solver uses signed distance to the painting boundary, visible facial landmarks and a regularized field of smooth 3D corrections. Only the hair has independent left and right controls. Neither additional rear angle nor Face 6 contributes to the initial body and outfit shape fit. Face 6 contributes to the subsequent hairline adjustment. All three have their own camera registration and have informed manual revisions. Compare the new JSON before replacing `scripts/play/kade-fit.json`.
4. Export the page to a new folder. Recheck the actual JS renderer from the exported page at all 14 angles. The audit includes visible base pixels under clothing with equipment both on and off. Inspect cheek, temple, eye socket, neck, shirt, collar, sleeve and wrist coverage in close-up, including free turns. Compare visible landmarks within the silhouette. Never transplant another person's coefficients, garment pattern, head or atlas.

```sh
# Optional. The reviewed fit already ships as a small JSON file.
node scripts/play/solve-kade.mjs "$ROOK_DONOR" /tmp/kade-recalculated.json
# Optional. Uses the committed head and outfit fit and writes only the hair field.
node scripts/play/solve-kade.mjs "$ROOK_DONOR" /tmp/kade-crop-recalculated.json --crop
# For a new export choose unused directory and report paths.
site="$HOME/Library/Application Support/Rook Meridian/Reviews/kade-neutral-19"
node scripts/play/review-kade.mjs build "$site" "$ROOK_DONOR"
# Create the optional portrait comparison once, before starting the server.
node scripts/play/check-kade-ears.mjs "$site"
# For the facial audit ROOK_PYTHON needs MediaPipe and NumPy.
# Use the same pinned task as scripts/segment-rook.py.
# Omit the last argument for the silhouette, colour and coverage checks alone.
node scripts/play/review-kade.mjs audit "$site" "$site-report.json" /path/to/face_landmarker.task
# Restart an existing review with only this line.
node scripts/play/serve-layers.mjs "$site" 9095
```

The 06 study ID starts with `ce743bc5763b4af6`. Keep this site and older exports unchanged. Different geometry or materials require a new site.

## Earlier individual fitting · Nami Kade 05

[Face](http://127.0.0.1:9082/?view=face-1&outfit=all&skin) · [Harness](http://127.0.0.1:9082/?view=body-2&focus=torso&outfit=all&skin) · [Back](http://127.0.0.1:9082/?view=body-4&outfit=all&skin) · [Hand](http://127.0.0.1:9082/?view=body-3&focus=right&outfit=all&skin&marks)

Work on one person at a time. Use the gallery below as a record of the initial studies. Treat every distinct character as an individual commission. Share measurement methods, anatomical topology, geometry utilities, the review controls and tests. Never dress a new character in another character's mesh, materials or equipment. Use the character's own source sheets for every fitting. Finish the neutral model before posing. Keep each revision and its review notes separate.

1. Measure the body with the individual joint and face observations. Kade uses the CC0 anatomical starting topology used in Rook's process. Fit her own shoulder slope, chest depth, hand positions and feet before cutting garments. Keep observed joints and adjusted rest positions. Check the head without hair. The opaque base layer covers the torso under the clothes.
2. Measure the outer surface separately at successive heights in front and profile. In `kade-pattern.mjs` each row records height, half width, back, front and optional lateral offset. Drape each garment section over the fitted body and sample that finished surface to locate sewn pieces. In `kade-equipment.mjs` the split collar, zipper teeth, pocket flaps and lacing belong to their garments. The removable equipment includes the harness, short back bridge, buckles, guards, plates, belt and ear studs.
3. Sculpt the crown, part, fringe, nape and fine strands in `kade-portrait.mjs`. Label individual materials and select interior swatches from Kade's own portraits and standing views in `kade-material.mjs`. Keep skin, hair, cloth, leather, ceramic and hardware separate. Anchor the samples in model space. Rotate through both profiles and remove equipment, hair and the jacket in turn to catch color transfer, contact problems and missing surfaces. Check fingertips at hand zoom.
4. Inspect all 14 views alongside the paintings, including the two extra rear angles. The audit also tests eight standing angles twice for visible body pixels outside the head, neck and hand regions. A pass only covers those sampled views. It cannot prove a surface is watertight or that a garment will clear a moving arm.

For the existing review run the last command only. For reproduction from commit 39c1086f, use the donor and environment instructions below and choose unused paths for the export and report. Never overwrite a folder under review.

```sh
site="$HOME/Library/Application Support/Rook Meridian/Reviews/kade-neutral-05"
node scripts/play/review-kade.mjs build "$site" "$ROOK_DONOR"
node scripts/play/review-kade.mjs audit "$site" "$site-report.json"
node scripts/play/serve-layers.mjs "$site" 9082
```

The local review ID begins with `7f4dcd6a7b1d97fa`. Pins at port 9061 belong to the first gallery model. Kade 04 remains available on 9081. New Kade 05 pins live at [9082/notes](http://127.0.0.1:9082/notes). The study uses a separately measured front center at the jacket closure. Its neutral head stays forward even where the rear painting turns the head. Check the temples, ear edges, collar height, jaw shadow, glove-free fingers and heels. The original gallery projected clothing details across surfaces. The dedicated materials remove that dependency but need further color matching.

| Kade views | Mean silhouette IoU, 02 → 04 → 05 | Mean absolute RGB error, 02 → 04 → 05 |
| --- | ---: | ---: |
| Six standing | 81.8% → 87.3% → 87.1% | 17.22 → 21.01 → 20.28 |
| Six portrait | 83.4% → 82.7% → 85.7% | 24.67 → 28.76 → 28.13 |
| Two extra rear | 71.3% → 74.7% → 74.7% | 19.60 → 19.20 → 18.34 |

Revision 05 uses the rear ear studs to register the camera and measures the crown and collar in front and profile. Its hair samples follow the curvature of the skull. These are per-view averages. Higher overlap and lower error are better. Treat them as diagnostics. Jeremy's visual review determines whether to use a model.

## How to review

Choose **Face** or **Body**. The left panel is the reference and the right is the 3D construction. Switch angles with the dropdown. Drag the construction or use arrow keys to turn it. **Match camera** returns to the reference angle. **Body only** removes the wardrobe. Switch **Skin** off for a blue form study. **Dress all** restores the garment panels. **Place pin** works on either panel. Save the note and select it to replay the angle, zoom and layers.

Each local server hashes the page, geometry, sheets and joints to give a build its own note history. Read `/notes` on that actor's port. Keep older folders and note logs intact. Never transfer pins to an altered model. The 19 new sites live together in a separate collection. Rook's earlier site and its pins stay on port 8995.

## Inventory

The registry in [cast-gallery.mjs](../scripts/play/cast-gallery.mjs) records all seven current scene modules using the character rigs. Some people return in other rooms. Reuse the same neutral study for each identity.

| Scene | Actors |
| --- | --- |
| Hearth arrivals | Rook, doctor, Kez, father, daughter, patient, porter and orderly |
| Arrivals bar | Kade, Marr, Rook, Kez, father and daughter |
| Motor pool | Rook, fitter, clerk and Kade |
| Tobin and the service door | Tobin, Rook, Senet and Kade |
| Lantern | Mair, lookout, Rook and Kade |
| Beckford | Van Esch, Rook and Kade |
| Ashby custody | Medic, guard and port watch |

The patient has a complete standing study even though he is transported lying down. Marr is the bartender. The seven staff designs based on the shared deck sheets interpret individual appearance and clothing from role descriptions and existing game assets. Statures are design estimates. The daughter uses the child donor. Static figures baked into painted scenes still require individual studies if they become animated.

Adding a human requires an inventory entry and a neutral study, including extras and any new rendering path. Update the inventory test when adding a new actor factory or a dynamically chosen role. The test can detect literal roles on known paths. It cannot discover a new renderer automatically.

## Reproduce the review

Use the Node, Python and CC0 MPFB donor instructions in [Reference fitting](REFERENCE-FITTING.md). In the same donor folder place the [female young](https://raw.githubusercontent.com/makehumancommunity/mpfb2/3dd4b202ab5c2f1ac47e391d89302e0258ca3803/src/mpfb/data/targets/macrodetails/caucasian-female-young.target.gz) and [female child](https://raw.githubusercontent.com/makehumancommunity/mpfb2/3dd4b202ab5c2f1ac47e391d89302e0258ca3803/src/mpfb/data/targets/macrodetails/caucasian-female-child.target.gz) targets under their original names. The Python fitter checks all input hashes. Install FFmpeg for atlas decoding and thumbnail export. The reviewed pages themselves require only Node to serve. The temporary donor directory on this machine is `/private/tmp/rook-tailor909`. Set `ROOK_PYTHON` to the path of the Python executable to override `python3`.

```sh
root="$HOME/Library/Application Support/Rook Meridian/Reviews/neutral-cast-02"
# Run once per new output folder. Set ROOK_DONOR to the donor folder.
node scripts/play/cast-gallery.mjs build "$root" "$ROOK_DONOR"
# Restart an existing collection with just this line.
node scripts/play/cast-gallery.mjs serve "$root" 9060
```

The first local collection on port 9030 remains available to preserve feedback on earlier masks. For fresh feedback use 9060. Check both directories for notes. The index and actor pages bind to loopback ports 9060 through 9079. For a separate build use a fresh path and a different block of ports. For a single character use `node scripts/play/review-cast.mjs docs/art-reference/hearth/kade-01 "$ROOK_DONOR" "$new_folder"` and serve it with `scripts/play/serve-layers.mjs`. The exports contain millimetre-scale geometry and joint measurements. The OBJ files contain geometry only. The page carries the material sampler. The local exports are excluded from the game build.

## Construction and checks

1. Attach the existing character and wardrobe art to ImageGen. Preserve the original sheets and record the exact prompt, sources, SHA-256 hashes, panel bounds and angles under `docs/art-reference/hearth/<id>-01/`. There are six standing views, six portraits and two additional rear views per character.
2. Run the offline segmentation and landmark process in [segment-rook.py](../scripts/segment-rook.py). Check mask bounds, boots, finger detections, and the turn direction before accepting the crops. A second person classifier helps where the first mask captures only a coat. The checked-in detections allow rebuilding without the ML tools. Missing profile landmarks stay unobserved. Estimate the camera from the visible nose contour in those cases.
3. Discard isolated foreground islands outside the component spanning the torso if they have no overlap with its horizontal extent. Preserve holes for the gaps between limbs. The original detections remain available for visual checks.
4. Fit the skeleton in a common measurement frame. Register each donor at its own eyes and chin before applying symmetric local offsets. Shape the head from the portrait outlines. Keep the continuous body, eye inserts, hair, garment shells, boots and hardware independently inspectable. Drape garment cross sections against the actual body triangles. The hair and cloth are static geometry at this stage.
5. Bind front, side and back pigment in neutral coordinates. Reuse that mapping while turning the camera. The photographs still contain baked lighting and some occlusions. Removing a garment cannot reveal a new photograph of the underlying fabric. Review the blue base separately. Check remaining seams at ears and temples, crown and nape, collar and sleeve transitions, fingers and soles. Check exact uniform accessories, hair volume and proportions individually.
6. Render the fitted cameras plus the rear angles and sixth portrait excluded from the joint solve. Run `node scripts/play/cast-audit.mjs "$root" "$new_report"` for a fresh JSON report. It checks the renderer against the page and renders the embedded meshes directly. Compare subject silhouette intersection over union, shared-pixel RGB error and exact matches on the native crops. The mask uses scanline crossings with very narrow runs discarded. The rear sheets are additional generated views. They can disagree with the source turnarounds. These are diagnostics, never an approval rule.
7. Collect neutral feedback first. Recheck pinned areas on a new build. Freeze the approved rest shapes before fitting joints, garments in motion, expressions, hand contact, and scene lighting. Validate those separately against the original room artwork. No animation should revert to the old block figures.

## December 19 measurements

The [native comparison report](art-reference/hearth/neutral-cast-02.json) covers 266 renders. All 19 studies used one fixed mesh per character across the 14 views. These values measure the fit to the segmented artwork. They do not represent a percentage of completion.

| View group | Images | Pooled silhouette overlap | Mean absolute RGB error, 0–255 |
| --- | ---: | ---: | ---: |
| Standing | 114 | 84.46% | 14.63 |
| Portrait | 114 | 79.85% | 19.84 |
| Additional rear angles | 38 | 78.76% | 17.41 |

The new component check changed Kez, the daughter, orderly, fitter, clerk, Mair, lookout and port watch. The weakest standing view rose from 45.9% to 70.9% overlap. Most of that improvement reflects better masks. The front and turned portraits still show hair and temple artifacts, especially on close crops. Check the clerk and orderly first for crown height and hair volume. The extra rear views need particular attention on Kade. Shoulder anatomy, throat shading, sleeve edges, hands, sole thickness and clothing detail still warrant individual feedback.
