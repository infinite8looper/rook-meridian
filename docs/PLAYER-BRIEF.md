# What Jeremy asked Rook Meridian to feel like

These are Jeremy’s requests from the development conversation. Quoted fragments preserve his wording, including asset names as he typed them. The implementation and play checks are engineering proposals for meeting those requests. This brief records the target across sessions. A feature’s presence in the code or a checked box for one mission proves only that particular case. Consult the [work tracker](TASKS.md), [campaign audit](CAMPAIGN-REBUILD.md) and [browser flight records](BROWSER-QA.md) for evidence of current coverage.

## The campaign and the world after it

> “to reach full parity we can't do *any* compression-- this game will be an *expanded* version of the original, not a compressed approximation”
>
> “we *also* need more ships and weapons, but what made the original fun was how engaging the *story* was”
>
> “the characters had backstories and interesting interactions, and so on”

Jeremy clarified the priority on December 12. Use Freelancer to assess **narrative flow, cohesiveness, level of detail and feel**. For each chapter, describe the dramatic job of a scene and the pressure it puts on the player. Then build an original situation from Rook’s own history, the people in the room, what they need and what the pilot has done. Names, dialogue, events, causes and outcomes can all change. Keep the full span of play, including time for preparation, travel, difficult decisions, recovery and a quieter conversation after the danger passes.

Track what each participant knows and what changes between visits. The next encounter should give the player a reason to remember an earlier conversation. The existing [timed inspection and pursuit](RESEARCH.md#reading-freight-at-a-border) shows the difference between a generic fight and a job where the apparent suspect and the real convoy diverge.

Fly each chapter from the preceding handoff on an ordinary save. Compare the flight to its reference timestamps. Check attempts that miss a rendezvous, lose an ally, refuse an offer, or resume in the middle where supported. Record which beats were actually flown and which still need work. For a repeatable job, vary both the task and the consequence. A courier circuit should require sustained steering between separated gates. Rate the opposition against ships, equipment and consumables a pilot can plausibly have there. Observe hits depleting shields and damaging hull, and test what recovery costs. [Campaign audit and source comparisons](CAMPAIGN-REBUILD.md)

> “there are a bunch of systems in the original game that aren't accessed in the main gameplay, which makes playing "freely" after the main stories end engaging and fun.”

Start one check by finishing the campaign and loading that pilot again. Use the distinct Free Flight slot to explore another route. Audit every original optional system for reachable connections, ports, encounters, factions, salvage, commodities and rewards. An entry on the map alone leaves the destination unfinished. Give the pilot reasons to return, such as a trade spread, an equipment dealer, a person who remembers a discovery or traffic whose destination can be followed. Five Bells and the Saffron freight runs are working examples. Continue expanding ships, weapons, equipment, artifacts and mission options. Record discoveries as the pilot sees or scans them in Rook’s notebook, with his own observations and a rotatable model. Test a fresh notebook, a partial discovery and a restored pilot. [Feature audit](FEATURE-PARITY.md) · [Notebook implementation](../src/notebook.js)

## Imagen references for every rendering and animation

December 13, in Jeremy’s words, “for scenes with moving water and background-- it looks weird if there are other elements, like people having a conversation, that would be expected to move but are staying still. that's why it'd be nice to have *everything* be modeled in 3d” and “but we need to check carefully to get the look to match the rendered (static) scenes. we can't lose quality”. Check the [whole shot](BACKGROUND-MOTION.md#the-whole-shot) before replacing the art. A person listening needs a performance too.

Jeremy's December 7 direction applies to every animation and rendering, including normal flight, cockpits, stations, planetary surfaces, equipment, effects and character scenes. Start each visual treatment with an Imagen reference. Use the painting to guide and repeatedly correct the actual 3D content. Preserve the reference alongside the camera, frame dimensions and lighting conditions used for comparison. Senet at the service door is the pilot. Jeremy rejected the December 6 version. His sign-off on the revised pilot precedes a wider visual refresh.

1. Inventory the picture from foreground to distance. Label the subject and silhouette, every distinct object, repeated fixtures, occlusion edges, surface materials, lights, cast shadows and atmospheric effects. Keep uncertain or hidden details marked as such.
2. Lock a comparison camera. Register landmarks across the frame, then check the scale, angle and visible overlap of each modeled object. Change the viewpoint to find stray geometry, hollow silhouettes, stretched UVs and duplicated highlights. Give moving equipment and characters their own geometry and pivots.
3. Capture the real browser scene after each correction. Wipe between the painting and live frame, inspect native-resolution crops, and test the camera approach and exit in motion. For spoken performances, use the installed take, inspect consonants, vowels and pauses, and check the eyes, shoulders, hands and wardrobe through the entire action.
4. Keep a record of the accepted image, live build, capture recipe, visible differences and Jeremy's feedback per scene. A registered still establishes the composition. Playback, alternate angles and the next gameplay action establish whether it works as a scene. The [Senet study](SENET-DOOR-STUDY.md) is the working example.

## Live art, scale and station interiors

> “the level of detail in the cut-scene images is the target here-- they should look that good in the live game too!”
>
> “i want it to feel *vibrant* and *alive* with tons of interesting details and embellishments.”

Use the **welcome image, Hovis ring still and the cutscenes** as side-by-side art references. Start with an actual flight from several kilometres away to within a ship length of a model. Inspect silhouette, bevels, panel thickness, joints, windows, normal relief, material roughness and texture density at the distances the pilot can actually reach. Build visible working structures into the hull, such as an engine nozzle, an articulated cargo jaw or an inhabited station deck. Derive scratches, service markings, plate coloration and asteroid fractures from stable per-object seeds. Compare two ships of the same type and several rocks before and after reloading. Keep nearby detail and distant silhouettes continuous as the camera approaches. Inspect moving footage at full speed and individual frames through each detail or camera transition. [Ship models](../src/ship-models.js) · [Live renderer](../src/renderer.js)

> “stations need to be large enough to hold many ships and people, living quarters, hangers, etc. planets should be *huge* and take real time to travel past!”
>
> “i don't want the entire gameplay to comprise waiting as we travel from place to place.”

Use a fighter, a freighter and a person as scale references at each berth. Size the aperture for the largest permitted hull, then the hangar, decks and station around it. For each system, record planetary radius, station and gate separations, cruise time, time spent approaching at local speed, encounter spacing and weapon range. Compare travel segments with the original playthrough. Keep gates and holes fast across the long distances and preserve time for navigation, detection and decisions near destinations. Test by flying tangentially past a planet, running a long delivery, then intercepting and docking at the same port. A larger sphere in a screenshot does not measure any of those journeys.

> “*every* planet should have a unique texture (generated according to its type/class). why stop at 10?”

Key the surface generator to world identity and class. Vary geography, scale, palette and atmosphere within the class. Move clouds, storms or gas bands independently and subtly. Check two same-class worlds side by side, a polar pass, the longitude seam, the limb and a repeated visit. Look for blurry stretched regions, obvious repeating features and cloud movement that reads as the whole planet sliding. Inspect browser texture loading and the fallback renderer. [Planet generator](../scripts/generate-planets.py) · [World atlas](../src/world-atlas.js) · [Orbital surfaces](../src/orbital-surface.js)

> “there should be a unique docking image for each station and planet.”
>
> “the structure of the location we're docked in should not be visible *from* the hangar. when we're docked, we're *inside* that structure/location.”

Give each location an interior composition, construction method, materials and view consistent with its live exterior. Use a camera inside its hangar or a window aperture that frames the actual exterior scene. Mask the enclosing structure where needed, preserve nearby fittings and show moving local traffic or weather beyond the opening. A battleship needs the structure of a ship. An excavated asteroid can show its cut rock face. A freestanding station needs a built frame and an appropriate space vista. Check the same location from approach, hangar, window, bar and departure. Align the ground plane, scale, lighting and occlusion of any live models with authored backdrop elements. Inspect feet, hulls and equipment where they contact the set. [Port vistas](../src/port-vista.js) · [Berths](../src/berths.js)

At Verdant Reach Jeremy saw departures that looked like “going *through* the camera” and motion “almost like claymation”. Show the hull coming off a visible deck or entering from outside the window. Watch a full minute from the gallery and then join the launch queue. Follow the stern, drive glow and smaller ships through the turn. Check motion on a cold load and a repeat visit. Compare the measured hull movement with actual display timing on desktop and landscape phone. See [launch review](BROWSER-QA.md#verdant-reach-departure-and-the-exchange).

## Cockpit, projection and direct control

> “each ship needs its own style of cockpit (but based around a general template).”
>
> “info displays should be warped (keynote distort) to fit the "displays" in the cockpit renderings”
>
> “switches should flip and lights should come on/off, and there should be tiny indicator symbols showing what each thing does/means.”

Cockpit is the default. Give each hull its own forward and aft seat treatment, sight lines and instruments using a shared control vocabulary. Fit live display content to the four perspective corners of the physical screen, including at unusual viewport ratios and during head motion. Bind lamps, switches, levers, tiny symbols and click targets to the same flight state used by the simulation. Keep the third-person HUD readable and style menus with a consistent font, transparency and restrained glow. Test by changing throttle, cruise, selected target, hardpoint, mode and damage state by cockpit control, HUD icon and keyboard. Each input should visibly move the same control and update the mode and available actions. Check forward, rear and chase views. [Cockpit](../src/cockpit.js) · [Flight console](../src/flight-console.js)

> “the hologram shouldn't render things photorealistically-- just wireframes + labels.”
>
> “hologram is in *front* of screens (i.e., closer to camera). and there need to be (many) more grid lines-- fainter minor grid?”
>
> “to get the illusion, there needs to be blurring and distortions near the edges, and ‘gaps’ between display "pixels"”
> “(subtle)”

The small windows motivated the projector. It should reveal contacts **hidden by cockpit hardware**. Render a head-centred sphere fully inside the cockpit, closer to the eye than both its screens and its windows. Clip the contact drawing against the hardware/window masks so the unobstructed view still looks through clear glass. Contacts appear as wireframes and labels. Use faint curved major and finer minor grid lines, a fast raster sweep, small pixel gaps and slight edge blur/distortion to suggest the sphere’s surface without washing the cabin aqua. On launch let it expand from a fixed emitter and shimmer into focus. Keep it operating during normal flight. On a hit, introduce a brief visible interruption. Damage to the projector can take it offline until repaired. The design reference is long-lived, field-serviceable space hardware with limited display fidelity.

Jeremy specified the launch order on December 5. “First major lines, then minor lines fill in,” then “labels raster in,” then “3d wireframes raster in.” Ship tags visible through the glass belong to the same projector. Keep them dark until the label phase. Give each stage roughly one to two seconds during launch.

At Sable Anchor Jeremy saw the ship launch into stone, fade out and appear to reverse. “It should just show the view from the cockpit the whole time.” Establish the outbound direction before the first powered frame. Keep the eye at the pilot seat all the way to manual flight. Require an explicit pilot action for an exterior relay. Check the side panes on Canvas and WebGL, then dock and depart again in the same session. The station is astern. Its bearing, name and range should appear during the label sweep along with the aiming sight. Keep the damaged projector case separate. See [the launch checks](BROWSER-QA.md#sable-anchor-at-ignition).

Track a known contact as it crosses the windshield edge, a metal pillar and an instrument screen, in both directions. Pan across zenith and rear sectors, then bank the ship. Check alignment, convincing spherical depth, screen layering, low tint and readability in motion. Record launch, a hit, severe damage, repair and relaunch. Check captures at desktop and phone sizes in both renderers. [Projector contacts](../src/projector-contacts.js) · [Cockpit compositor](../src/cockpit.js)

> “when the mouse pointer dips below the cockpit windshield, it stops controlling the craft.”
>
> “clicking and dragging w/ left mouse button makes right mouse (firing) non-responsive”
>
> “all functions are available via HUD physical controls”

HUD target marks should read as projections on the glass, with subtle texture and optical distortion at the edge. Verify that labels remain readable in sunlight and over the instrument panel. Use one documented steering boundary. Jeremy accepted either the full window or the full screen. Preserve steering when a held drag crosses the instrument deck, and track the fire button independently of the steering button. A deliberate instrument tap still operates its switch. Test down, drag, press fire, release one button, cross a screen, and release the other in both orders. For mobile, his suggested interaction was tilt to steer and tap to fire. Provide calibration and a touch path when motion input is unavailable. On an actual phone, use HUD controls alone to fly, change modes, fire, tractor, navigate, dock, trade and restore the pilot. Browser-emulated touch and physical tilt are separate checks. [Touch flight](../src/touch-flight.js) · [Mobile QA](BROWSER-QA.md#mobile-controls)

> “holosphere revamp looks good”
>
> “for phone: mobile view should be in *landscape* mode, not portrait”

Use the [December 14 launch](HOLOSPHERE.md) as the lighting baseline. On phones, turn sideways to play. Turning upright should hold flight, mission clocks and radio playback and clear held controls. Check a turn with a finger down, both launch sequences, the courier clock and the two-handed combat controls. Use real landscape phone captures when updating the gallery. Check the full interaction on physical phones, including permission prompts and display cutouts.

## Flight, navigation, effects and sound

> “docking should auto-align ship with the docking port/ring prior to "dock"”
>
> “object collision needs to consider full object shapes; avoid ‘pass through’ glitches”
>
> “autopilot should avoid obstacles automatically”

Route to the assigned bay mouth, landing ring or mooring fix as soon as the pilot requests the destination. Allow space for the approach, then align the ship’s forward vector with the port’s inward normal before crossing. Sweep the fitted hull against actual geometry, including ring bores, appendages and moving doors. Reserve the correct bay while it opens. Check a large ship approaching off-axis, a blocked entrance, traffic crossing its path, and an interrupted save midway. On gate exit, place the entire ship clear of the ring, facing out, with input and collision state restored. Jeremy described space as “a "sphere" and you can continue looping around infinitely”. Fly on above and below the old pitch boundary and continue looping over both poles. Verify through a full rotation, manual takeover, formation flight and another docking approach. [Navigation](../src/navigation.js) · [Mesh contact](../src/mesh-contact.js) · [NPC ports](../src/npc-ports.js)

> “the ship should be exactly perpendicular to the plane of the ring, facing the direction of desired movement (inbound vs. outbound)”
>
> “it looks like the "fog" is moving in the wrong direction (the ship appears to be moving backwards instead of forwards)”

For Frostline, measure the signed dot product of ship forward and the ring normal in each direction. Capture lead-in, passage and exit from the pilot seat and an external camera. Check apparent fog and star motion against an identifiable ring feature. The same ship, equipment, lighting and camera movement should carry through docking and gate transitions. Smoothly hand off position, orientation and velocity to manual control. Check real-time playback for a visible renderer switch, camera snap, frame hitch or stuck exit. [Portal effects](../src/portal-effects.js) · [Gate QA](BROWSER-QA.md#jump-tunnel-and-arrival-reveal)

> “weapons are occasionally mounted *off* the ship (‘floating’ in space near the ship)”
>
> “i mean tractor beams too-- beaming in items doesn't show a visable beam”

Seat each external fitting against the hull surface at an actual hardpoint. Move the turret, barrel, rack or launcher in the external view as its aim, recoil, firing and ammunition state change. Inspect from the sides, above, below and astern while turning and firing. Check a light fighter and a large freighter, player and NPC. Give distinct weapon beams readable color, width, cadence and impact. The tractor must visibly connect the ship’s emitter to the selected moving item through recovery. Check against bright and dark backgrounds in cockpit and chase view and when the hold fills. [Equipment models](../src/equipment-models.js) · [Beams](../src/beams.js) · [Mount QA](BROWSER-QA.md#articulated-weapon-mounts)

> “the soundtrack (music) is a bit thin”
> “need a variety of scores, for each system”
> “we need a (much) better voice model-- the current voices are rediculous. can re pre-record rather than generating on the fly?”

Compose a recognizable instrumental palette per system with separate flight, impending conflict, combat, bar and other public-space cues. Test transitions by starting in a bar, launching, approaching hostile traffic, breaking away, jumping and entering another system’s bar. Give engines a continuous throttle response and distinct hull timbres. Layer ignition and tail on missile launches, localize laser impacts, vary explosions with the ship and distance, and sync gate and cutscene sound to visible action. Listen with music and dialogue on together and check that speech stays intelligible. Cast characters separately, audition Breeze2 or another suitable model by ear, and prerecord performances offline with consistent voices, pronunciations and delivery. Listen to complete exchanges at gameplay speed. A voice manifest or a successful transcription cannot establish acting quality. [Voice production](VOICE-PRODUCTION.md) · [Audio](../src/audio.js) · [Recorded samples](../src/sample-audio.js)

## Named visual regressions from the conversation

These names are search keys and acceptance checks. Several fixes already have history. Reopen a defect when the current frame or motion still shows it. Use the present art asset for an authored still, or regenerate the browser scene when the name refers to gameplay footage.

| User’s asset or scene | What Jeremy saw and what to inspect |
| --- | --- |
| hearth-apron-warning.webp | “rook's arms are backwards!” Trace each arm from shoulder through elbow and wrist and check hand orientation. |
| hearth-witness.webp | “characters appear to transect concrete” Inspect the visible boundary and depth order of each person against the barrier. |
| hearth-pad-standoff.webp | “character on the ground is bent at a strange (unrealistic) angle” Inspect spine, hips and weight against the ground. |
| jumper-pump.webp | “man's feet go through the floor” Review [the stool](../assets/art/juniper-coat.webp) and [the stairs](../assets/art/juniper-wet.webp). Check both soles against the platform plane. |
| krell-hanger.webp | “one of the men has three legs” The asset is [krell-hangar.webp](../assets/art/krell-hangar.webp). Follow each visible leg back to its owner. |
| quill-reunion.webp | “woman's fingers intersect the book” Check the grip, page edge and occlusion of each digit. |
| senet-field.webp | “man has an extra arm” Check the silhouette and overlapping people against the background. |
| choir-city.webp | “background texture looks really blurry” Recreate the location, inspect viewing distance and pixel density on the broad background surfaces. |
| slate-custody-transfer.webp | “the person models need to be improved; they look far too blocky” Re-capture the live trolley scene and inspect joints, body proportions, surface detail and animation. |
| cedar-receiving-corridor | “the man in front (closest to the camera) has unrealistically short legs.” Inspect hip position, knee height and perspective, with his feet on the floor. |
| hovis.webp | Preserve the Hovis style reference. The ship is physically passing through the opening, nose toward the viewer. Its engines sit behind it, the trail recedes away from the camera and each plume is connected and aligned with its nozzle. Check nose, rim occlusion, stern and plume in that order. |
| frostline-crossing.mp4 | Jeremy saw old HUD graphics, missing cockpit holos and old planet sizing. Regenerate from the running build and watch the flight through the ring. Verify current holography, planet scale, alignment and motion direction in the actual movie. |

## Three places to start a visual or gameplay pass

1. **Slate custody transfer.** Run `node scripts/generate-previews.mjs --only slate-custody-transfer --output /tmp/rook-slate-before`. Examine the closest person at the actual camera size. In the live scene, review the still phase, the first footfall, the medic pushing the cart and the stop. The current rig already plants supporting feet and tracks the crossbar. Improve a specific remaining weakness in the head, clothing, joint silhouette, material or gait, while preserving the hand and foot contacts. Repeat the capture into a different directory and watch the moving scene in WebGL and Canvas. [Current crew animation](../src/ashby-custody.js)
2. **Frostline continuity.** Take an unchanged ship from launch through gate acquisition, alignment, crossing, exit and manual input, then fly the reverse leg. Log the ring’s signed normal, clearance of the fitted hull and ship velocity at each handoff. Watch a fresh `frostline-crossing.mp4` beside the live flight. Include several frames before and after the point where the backdrop changes. Check the shimmer, field direction and planet size from the seat. The release guide explains how the public receipt ties those frames to the game build.
3. **One unverified story sequence.** Pick a named unchecked sequence in the campaign audit. Write down the reference video time span, matching mission triggers, cast, distances, radio order, failure/retry rules and what the next mission inherits. Play the current version from its previous checkpoint. Implement the missing actions and conversations, then fly the sequence again, including a mid-action restore. Put the exact reference, what changed and any untested branch into the audit before moving on.

## Delivery and future scope

The game must run entirely in the browser from GitHub Pages. Credit **infinite8looper studios**, link its website, and explain the game’s open-source status and its basis in Freelancer in both About and the README. Keep the repo link in About and contribution instructions with example prompts in the README. Verify the links on the deployed site. Every documentation screenshot and demo must come from a fresh run of the current game. Regenerating a video from old frames defeats the request. Use the capture recipes from the clean build, review the changed images or movie, and verify the public capture receipt after deployment. [Fresh-session and release guide](HANDOFF.md#start-here-in-a-fresh-session)

After the first campaign meets those standards, draw on Galaxy on Fire 2, Valkyrie and Supernova for the next set of original arcs. Later influences should also belong to one universe. Reuse established relationships, travel rules, technology, trade and consequences. Test that someone arriving from the existing ending can follow the new story without knowing the reference games. [Expansion research and issue](https://github.com/infinite8looper/rook-meridian/issues/1)

## December 5 · Receiving deck feedback

Jeremy called the garments-and-bay view “about halfway there” and asked for hair modeling. He then said the “transition to neck is too abrupt.” Judge the live inspection as the medic turns her head over the pressure valve. The bun must grow out of the gathered hair, and the nape must thin gradually around the ears and into real skin. Review the same pose in both renderers, then watch the movement. The remainder of the room, people and ship still need the detail of the cinematic art.

Check the first downward glance as well as the rear view. The lower lip and chin should keep their shape and rotate with the face. Watch the underside of the jaw, the widening neck below each ear and the collar resting against the jacket. Frame 18 of the valve capture previously let the chin disappear beneath the nose even though the hairline looked convincing from behind.

### Human movement and scene construction

Jeremy flagged the medic’s upper arm spinning during the valve turn and the direction of her head. Review the entire walk, reach, contact, turn, read and release in motion. Check eyes, shoulders, elbows, wrists, fingers, grounded feet and the sightlines between actors. Capture all human performances in both renderers. Leave the artistic decision open for Jeremy’s final sign-off.

“Each object needs more 3d model detail, and there should be fully populated scenes of objects. The level of detail in the imagen pictures is good; use those as a guide.” Match the illustrated location’s silhouette, relative scale, occupied foreground, middle distance, background, fittings, use and wear. Track each setting individually. On Slate compare the crew’s unobstructed path, pressure hatch, medical equipment, armored pod, landing gear, enclosing architecture and light sources with the receiving-deck illustration. Inspect from both the wide moving camera and the working distance of a hand.

At Golden Anchor use Senet’s illustrated dig as the field-camp reference. From the pilot’s landing mark the player should be able to see how a sample gets drilled, transported, cut and shelved. From the table the player should be able to distinguish the lamp, open notebook, kettle and strapped cores, and see the room behind them. Revisit the broad cut face for the weathered bedding, broken edges and tool marks visible in the illustration.

## Motion in inhabited locations

“For scenes with water or smoke, trees/breeze, or other elements ‘in motion’: those should move too.” Jeremy also requested occasional changes in individual city lights and passing vehicles. Review the actual moving scene at the normal playing distance. Keep seawalls, tree trunks, roofs, and chimney mouths stationary. Water reflections should shift, foliage should bend from the stems, and smoke should change as it rises. Check both the distant view and the near set dressing. Give vehicles a traversable route and a reason to pass or wait. Window lights should change independently at irregular intervals. Repeat the review for each animated room and cutscene, in WebGL and Canvas. Jeremy subsequently observed that the water appeared stationary and that vehicle wakes, shadows and interactions were missing or implausible. Inspect the surface on its own, then its response to the actual vehicle path. [Research, visual references and gameplay review procedure](BACKGROUND-MOTION.md)
