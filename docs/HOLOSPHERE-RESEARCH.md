# Making the cockpit feel enclosed

Follow the light on the left of the instrument shelf. It travels up the side windows and around the seat. The fine lines come back from behind the pilot and converge on the same spot. After the lettering and the wire returns lock in, look for the curved scale on each side when you bank or look back.

## Current phone layout

Jeremy approved the enclosure effect on December 14 and requested landscape for phones. Use the [landscape launch recording](http://127.0.0.1:8942/phone-81ce/) for the current layout. The portrait studies below are historical. Retain their evidence about curvature at narrow fields of view.

## Watch at flight speed

[Desktop](http://127.0.0.1:8942/canopy-729e/) · [Portrait](http://127.0.0.1:8942/canopy-mobile-729eb/) · [Try the current cockpit](http://127.0.0.1:8942/recorder-729e/review-starts.html?start=launch)

Choose **Compare both starts**. Watch the motion in the corners through a whole cycle. If the illusion fades, switch on **Half speed for both**. Drag **From first light** to pause, then copy **Link to this moment**. The link opens both films paused. The clock measures time since the first visible light in each cockpit.

Watch739 and Watch743 recorded two departures apiece on 729e79501af9ca2c with the same pilot as Watch627 and Watch628. The portrait run Watch740 had a 133 ms gap while another review was underway. Both selected takes reported a longest ignition gap of 33 ms. Watch741 and Watch744 verified the speed change during playback and while paused, letter timing, looping, the lower arc and reopening the saved moment. These are Chrome recordings on the Mac. Eye fatigue, enclosure and performance on a physical phone still need feedback.

## Review a moment together

[Desktop comparison](http://127.0.0.1:8942/arc-0786b/) · [Portrait comparison](http://127.0.0.1:8942/arc-mobile-0786b/) · [Launch at Sable Anchor](http://127.0.0.1:8942/carbon-0786/review-starts.html?start=launch)

Choose **Compare both starts** and watch the lower corners as the light rounds the seat. Drag **From first light** to pause. With the slider focused, each arrow key moves both films by 0.05 seconds. Copy **Link to this moment** and include where you were looking and what felt wrong. The link opens both recordings at the same elapsed time on this Mac. It needs the local review server running on port 8942.

- [Major lines at 0.85 s](http://127.0.0.1:8942/arc-0786b/?at=0.85). Does the wave start from a fitting and travel along a surface?
- [The return pass at 1.85 s](http://127.0.0.1:8942/arc-mobile-0786b/?at=1.85). Follow the fine lines across the sides of the instrument shelf.
- [Lettering at 2.80 s](http://127.0.0.1:8942/arc-0786b/?at=2.80). Check whether the contact marks stay legible as the shell dims.
- [Wireframes at 4.10 s](http://127.0.0.1:8942/arc-0786b/?at=4.10). Check the transition over the windshield edge.

Watch709 and 710 captured fresh departures, docking and second launches from development build 0786534eaa3f4877. Watch627 and 628 are the historical baseline. Both use the same Sable Anchor save. For a new comparison run scripts/play/record-launch.mjs with RELAUNCH=1 on the current game for each viewport. Use scripts/compare-ignition.mjs with the baseline folder, new capture folder and a fresh output folder. Test the served output with scripts/play/check-ignition.mjs and IGNITION_REVIEW set to the local URL. Watch715 and 716 checked playback, stepping and reopening the moment in both layouts. Frame selection follows the video timestamps, so a request can land between exposures. A phone viewport in Chrome leaves physical device verification open.

## Compare the full change

[Desktop](http://127.0.0.1:8942/sphere-b851/) · [Portrait](http://127.0.0.1:8942/sphere-mobile-b851/) · [Launch in the current build](http://127.0.0.1:8942/suit-b851/review-starts.html?start=launch)

On the recording Mac, choose **Compare both starts**. At first light look from the instrument shelf to the overhead lamp. Follow the two lights out along the sides and see where they meet. Choose **Inspect the lower arc** to compare the field over the row of switches, then **Resume both**. In the current game, bank as soon as you have the helm. Watch whether the grid moves against the brass while the sight stays on its bearing. Feedback on the sense of enclosure, readability and first moment the surface feels flat is especially useful.

The two recordings use the same Sable Anchor pilot. The earlier build 83d4366eadd7a9bf needs the launch observer from 3683ac84 because it predates the winding and seat movement. Use the current record-launch wrapper for both so compositor timestamps are present. Watch627 and 628 recorded the earlier desktop and portrait launches. Watch674 and 675 recorded two new launches apiece on b851ab8e9455fba3. The longest ignition gaps in the desktop pair were 67 and 50 ms. Both portrait recordings reached 50 ms. Watch676 and 677 checked paired playback, pause, magnifier, resume, stills and the lamp. Watch678 checked the playable start. Portrait used desktop Chrome at 390 × 844. These local comparisons still need visual approval and a physical phone test.

## Carrying the light into the first letters

[Desktop comparison](http://127.0.0.1:8942/sill-f378/) · [Portrait comparison](http://127.0.0.1:8942/sill-mobile-f378/) · [Fly from Sable Anchor](http://127.0.0.1:8942/ember-f378/review-starts.html?start=launch)

Use **Inspect the lower arc**. Each film stops 55 ms into its own label scan. The enlarged strip under each cockpit comes from that paused frame. Choose **Resume both** to see the rest of the scan. Then replay at normal speed. Watch whether the light seems to travel around the seat, especially after the side sparks disappear. The straight line of switches should remain legible through the curve.

An independent review of the previous two films found a dip between the sparks meeting below the switches and the lettering appearing on the windshield. The [Halo Infinite interface team](https://www.halowaypoint.com/news/inside-infinite-october-2021) discusses the fatigue of repeatedly looking into the corners. Keep this cue short and close to the existing action. The moving sparks reach the same point on the lower winding. A single warm core lingers along that curve and fades over 330 ms as the lettering comes on. The switches acquire no extra graduations. Reduced motion skips the cue. Steering, sight rays, the wire scan and the brightness in normal flight are unchanged.

To repeat, record two launches per build with the same Sable pilot, renderer and viewport using RELAUNCH=1 and [record-launch](../scripts/play/record-launch.mjs). Run [compare-ignition](../scripts/compare-ignition.mjs) with the two capture directories and a fresh destination. Run [check-ignition](../scripts/play/check-ignition.mjs) with IGNITION_REVIEW set to the served comparison URL and CHECK_LAMP=1. Review the actual recordings at full size. The brightness check covers the upper rail. The lower join and the impression of depth still require a human review.

## The scan on a narrow helm

[Compare the portrait launches](http://127.0.0.1:8942/latitude-8025/) · [Take the helm at Sable Anchor](http://127.0.0.1:8942/choir-03d1/review-starts.html?start=launch)

Choose **Compare both starts** and follow the moving line at the side ticks as the labels appear, about three seconds after power. Then follow the next sweep over the wireframes. Both should curve around the seat. The reticle should stay on its bearing.

The fixed grid already compensated for a narrow lens. The moving scan still crossed the side windows almost horizontally. With a 390 × 844 viewport and a vertical lens tangent of 0.55, the old scan bowed about 7 pixels a quarter of the way down the sphere. The revised scan bows about 31. The two resolutions of lettering, the wire return and the live sweep now use the same horizontal spacing. The winding stays on the 28 cm shell. Turning on reduced motion suppresses the continuous sweep.

The two films came from independent runs in Chrome on a Mac. The physical phone test and the pilot's visual review are still open. In particular, check whether the moving light reads as a nearby surface while the gate is sliding behind the lower console.

## Around the side windows

[Review the portrait flight](http://127.0.0.1:8942/arc-3c92/) · [Launch from Sable Anchor](http://127.0.0.1:8942/helm-3c92/review-starts.html?start=launch). Try **Minor lines** and follow the second arc above the sight from the center to either edge. Then choose **Full field**. Look for the curve over the switches after the main light fades. Check the control legends and watch whether the marked rock stays in its brackets.

The independent review of Watch282 found a bright oval enclosing an almost flat grid. A narrow camera sees only the middle of the wide cockpit’s net. The new net compensates for the horizontal field of view with a capped aspect correction. Both sets of lines use the same radial projection so the intersections keep their order. The correction affects only the windings. The emitter, sights and contact rays retain their optical positions.

The side posts carry a little more light from the inspection pulse. The rim dims as the fine lines come on, and the stronger peripheral response fades to zero before the central sight. Check the same pilot on a phone before accepting the balance. The portrait film was captured on desktop Chrome.

## Light on the metal

[Desktop](http://127.0.0.1:8942/brass-d8d4/) · [Portrait](http://127.0.0.1:8942/brass-mobile-d8d4/). Try **Loop the pulse**. Look for a pale edge moving along the fasteners and window rims. Then look straight ahead at normal speed. Does the light feel close to the seat as the ship moves through the collar?

The first study left the metal at the same brightness as the field passed it. In the new take, the projector lights the raised edges on each cockpit. The same angular sweep controls the charge and the returning glint. The cockpit carries the reflective pattern as the pilot banks. This is an estimate from local highlights on the existing artwork. It cannot infer the actual normals of the metal. Keep the apertures and display lettering clear, and cut the reflection by the start of the label scan.

Record the Kestrel at both sizes using the procedure in [Browser QA](BROWSER-QA.md#light-on-the-metal). Run the reflection measurement separately from the movie. It draws the same frame twice, once with a blank response and once with the real metal. Measuring two successive animation frames would include movement of the ship, the contacts and the grid.

## Closing the lower edge

In the split pulse study the light disappeared on each side of the instrument shelf. The mathematical path had a bottom, but it projected below the visible cockpit and the moving traces stopped short of it. Follow one of the two lights down from the center lamp. It should bend under the switches and meet the other light near the middle. After that, one quieter inspection pulse follows the perimeter.

The lower arc uses the existing sphere, camera and lens. Its elevation bends slightly less than the upper arc so the lowest point sits below the switch labels. The two moving tips start 0.92 seconds after power, touch at 2.28 and go dark by 2.38. The moving light never changes the bearing of a contact. Reduced motion keeps the closed winding and omits the travelling highlights.

Check a narrow screen in particular. Past the last tick on the scale, the projected sparks have no graduations left to light. The first portrait take lost both against the metal. A small white center now stays lit on the final stretch. Check for a single join, a readable instrument bank and a clear sightline. A geometric test can tell us that the path closes but only a player can judge whether it feels like sitting inside the field.

## What informed this pass

- [The Star Citizen team's mobiGlas design notes](https://robertsspaceindustries.com/en/comm-link/engineering/14466-Design-Notes-MobiGlas) describe the parallax between projected screens and how the team combines 3D information and type. In Rook, the two graduated arcs share the pilot's eye position and the 28 cm shell with the contacts. A lean should move the scales relative to the instruments.
- [Nintendo's Metroid Prime Trilogy manual](https://csassets.nintendo.com/noaext/image/private/t_KA_PDF/Wii_Metroid_Prime_Trilogy?_a=DATC1RAAZAA0#page=21) separates visor motion from opacity. That distinction is useful here. A short afterimage follows the moving charge while the gun sight stays registered with the aim point. Reduced motion keeps the electrical sequence and uses fades in place of travelling light.
- [This Chalmers study of film interfaces](https://publications.lib.chalmers.se/records/fulltext/231283/231283.pdf#page=160) discusses the television scan lines and flicker in the original Star Wars hologram effect. Our two passes share a physical source, an angular scan and a return path. A few warmer points briefly retain light behind the front. Existing missing rows and damage interruptions affect the projected information. The stars and instrument readouts stay steady.

## Where the depth disappeared

In the first banking take the eye travelled about 0.36 mm. The scales almost stuck to the side posts once ignition ended. The seat now lets the eye travel about 2.4 mm at the same bank, with a 4.5 mm limit. The bank already settles over a quarter second. Both rear and forward windings use the same offset. The sight keeps its original aim point. With reduced motion the extra travel is zero.

The four interlaced fields used to clear straight rows across the entire window. Now each pass follows a latitude projected through the camera lens. The arc bows more toward the side panes. A short glint affects luminous strokes only. One slower blue sweep checks the label pass from top to bottom. An amber sweep comes back up as the wireframes resolve. The middle stays clear. On a hit the same broken scan travels from the brow to the sill across the ticks, grid and contacts in 320 ms.

In [the second comparison](http://127.0.0.1:8942/canopy-fe12/), look along a side post during **Labels** and **Wireframes**. For parallax, [fly the Kestrel](http://127.0.0.1:8942/roll-1794/review-starts.html?start=launch) and bank gently in manual flight. The station should pass across the glass while the side graduations move a little against the nearby brass. Check whether the blue and amber arcs help the transitions read at full speed before judging the stills.

## Closing the top of the field

At normal size the two side arcs still read as separate rulers once the main light went out. They reached the top of the viewport before they could meet. The new rail compresses positive elevations along a cubic curve and projects the result back onto the shell. Both sides meet 4.5 percent below the top edge before lens correction. The divisions stop on the sides so they stay clear of the compass. The moving glint follows that rail through the same optics. The scan, aiming and contact bearings use their original paths.

Check [desktop](http://127.0.0.1:8942/brow-d13e/) and [portrait](http://127.0.0.1:8942/brow-mobile-d13e/) in motion. In each comparison, select **Manual flight** to see the stationary rail. The gray metal and warm lamps can overpower a fine stroke. Decide whether it reads as a continuous surface at normal playing size. The geometry test covers both cameras at 390 × 844, 1440 × 900 and 2560 × 1440.

## Crossing a bright lamp

[Jayse Hansen describes the optical forms behind his film HUDs](https://inventinginteractive.com/2012/07/08/interview-jayse-hansen/index.html). Even a curved surface could look flat in stereo. Look at the relative positions of physical hardware and the optical image while the eye moves.

On the Sable departure the first continuous arc coincided with a horizontal pipe. The brightest part disappeared across the lamp. The revised arc meets at 6.5 percent of the viewport height. A narrow dark edge under the core fades out in the upper third. It follows the same projected path and the same power interruption as the luminous line. There is no tint between lines.

Compare [desktop](http://127.0.0.1:8942/arc-9aa1/) and [portrait](http://127.0.0.1:8942/arc-mobile-9aa1/). Try **Manual flight** over the lamp, then **Restart**. Watch the new film at normal speed before slowing it down. Does the line feel close to your eyes when the background turns? Check that the metal under it is still readable.

The [turn over the sill](http://127.0.0.1:8942/bank-50d7/) shows the sight in motion. Choose **Bank at half speed**. The same target stays selected while Rook banks, fires and drags the pointer down over the hardware. The target crosses the instrument panel and reappears in the window.

To repeat the contrast check run [check-ignition.mjs](../scripts/play/check-ignition.mjs) with CHECK_LAMP=1 and IGNITION_REVIEW pointing to the comparison. Use the Sable Kestrel at the sizes above. The check samples the actual composited PNG at the lamp, including the hot glass underneath. The threshold looks for a continuous-looking blue trace across at least twelve of the central twenty pixels within one row between 5.5 and 7.5 percent of frame height. In Watch70 and Watch71 the best row went from zero to twenty at both sizes in manual flight and again on second lock. Revisit that sample region if the art or seat position changes. Other cockpits need their own reference points.

## Pitching past the lamp

In the [previous bank](http://127.0.0.1:8942/bank-50d7/) the scale tilted, but the middle stayed nearly pinned to the lamp as the selected contact crossed the sill. The [new flight](http://127.0.0.1:8942/bank-5987/) uses the rate of pitch in the ship’s own frame. The virtual eye lags by up to 2 mm, settling with the same quarter-second time constant as the bank. The near grid moves on both sides of the seat. The sight and the returns still use the original camera rays. Turning on reduced motion removes the extra travel.

In Watch94 the eye moved from −1.36 mm to −0.03 mm at the sill and +1.57 mm on the way back. The same rock remained selected through the turn. At each sample the projected contact was within a pixel of its bearing. The flight test also holds steering while pressing and releasing fire. Check the sense of enclosure by eye. A position test alone cannot establish it.

Use the Sable pilot and record-launch.mjs with BANK_TURN=1 at 1600 × 900, then run `node scripts/review-bank.mjs CAPTURE NEW_DIRECTORY`. This checks the new take for opposite pitch and bank, the same contact, three stills and a film, then builds the local player from that flight. Keep the previous take for comparison.

## Moving away from the berth

The banking study showed more depth than the launch. At launch the upper rail seemed attached to the lamp. The eye moved left and right during a bank and up and down in pitch, but its forward position was fixed. This made the first few seconds a poor demonstration of how close the shell is.

Use the acceleration of the departure in `approachPose` to ease the eye back within the projected field. The seat takes up the load over 420 ms and allows at most 2.65 mm of travel. Delay the movement until release. Rebuild the projected paths as the eye moves. The sight and target bearings remain registered to the outside world. Reduced motion suppresses this movement. The separate surface lift and orbital climb retain their own camera paths.

To judge the result, watch the right scale against the post while the fine winding returns. A change in perspective should be visible even if you ignore the glow. The launch trace samples the projected end of the scale each frame. That measures geometry. The film is needed to judge whether the line catches the eye and whether it feels like an enclosing field.

## Following the charge around the seat

Between the two sweeps, the main ring travels behind the pilot. In the earlier Sable take the grid seemed to stop while the ring was out of sight. [Retro Studios UI lead Jon Wofford describes keeping the visor subordinate to the game world](https://www.nintendolife.com/news/2024/07/metroid-prime-4-beyond-lead-ui-artist-details-work-on-samus-visor-and-hud). We use the existing side scales to show that the current is still moving.

From 0.92 to 2.10 seconds after power, look for a pair of short traces splitting at the lamp and rounding both sides of the seat. Their tails follow the inside ends of the graduations. Check at normal speed that the light passes from overhead to the periphery while the center stays clear. Reduced motion omits the pair. The contact positions and the timing of the four scans stay the same.

The first pair of filaments disappeared against Sable’s bright metal in the live recording. In the [revised take](http://127.0.0.1:8942/rim-light-0b93/) the graduations and nearby windings briefly brighten as the crest reaches them. A dark hairline separates the two reflections against the brass. The empty spaces between the lines stay transparent outside a small glow at the leading edge. See the [light measurements and negative controls](BROWSER-QA.md#around-the-seat).

## Repeat the optical check

Use [the matched departure procedure](HOLOSPHERE.md#record-both-flights) and the same Sable Anchor pilot for each version. Keep the original films. Review first at normal speed, then scrub through the following points.

| Time from power | Check |
| --- | --- |
| 0.2–1.4 s | The broad net opens from the left. Look for the small glints riding the bright edge. |
| 1.4–2.4 s | Fine lines arrive from the far side of the shell. The last few should meet at the source. |
| 2.4–3.75 s | Windshield tags, bearings and the sight resolve together. |
| 3.75–5.2 s | Look over the metal and screens for the wire returns. Keep the center of the window clear. |
| Manual flight | Check both side scales against a moving contact and against text on each instrument. Hold V and check the aft view. Return and launch again. |

Repeat at 390 × 844 and 2560 × 1440. The narrow view crops the port emitter. The [inboard NAV lamp](http://127.0.0.1:8942/canopy-1794/starter.png) now starts the field on that helm. The ring, bright points and mask use the same ray through the lamp. Check that the fine grid returns to it in [both portrait departures](http://127.0.0.1:8942/canopy-1794/). On the large display the optical frame can be smaller than the browser viewport. The luminous front and the mask must use the same frame dimensions or they separate as the circle expands.

Run `node --test tests/holosphere.test.mjs tests/game-orbits-flight.test.mjs tests/lens-bases.test.mjs` to check sphere geometry, phase order, and contact alignment. The tests can detect a folded grid or a mistimed pulse. Judge brightness and the sense of enclosure from both live departures.
