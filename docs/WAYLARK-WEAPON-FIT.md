# Writ Mk I · Waylark starter laser

Both `newPilot('classic')` and `newPilot('free')` start on the civilian Waylark (registry Starflier) with gun index 0 owned and selected. `weaponMounts()` resolves **one** Writ Mk I (registry Justice Mk I, laser, #80d9ff) on Gun 1. The hull has three available gun positions. The launcher and its ammunition are separate equipment.

## Reference and fit

[Original design sheet](art-reference/waylark-weapon/writ-mk-i.png) · [Runtime material](../assets/art/waylark-writ.webp) · [Model](../src/waylark-weapon.js)

The original [Waylark painting](../assets/art/hero-starflier.webp) supplied the material language. The [turn view](../assets/art/hero-starflier-turn.webp) helped check scale and contrast. The close equipment views are a new design study. Measure the 1536 × 1024 sheet from its upper left, in pixels.

| Feature | Sheet observation | Fit |
| --- | --- | --- |
| Pivot and muzzle | Side pivot (342,254), nose near (940,238), aft edge x 53 | Set the optical axis through the trunnion, z 0 to +2. Rear grille at −.977 |
| Upper cover | Starts near x 216, raised crown row 85, profile band x 491–521, plan band x 460–485 | Ivory hood, top hatch, two sloping intakes. Both projections share z .480–.581 for the orange band |
| Rear cooling | Plan grille x 94–175, y 692–829. Feed bends near (130,351) | Rear louvers, five top bars, paired bent lines under each side manifold |
| Receiver | Profile blue lamp (534,213), oblique slats x 442–576, lip x 609–669 | Raised lamp rail, four raked vanes per side and open 20-sided return bore |
| Telescope | Side orange sleeve x 793–815, dark shroud x 846–939, front lens (1262,239) | Stepped sliding tubes, faceted shroud and a metal bezel at z 1.962. The lens returns to z 1.888 at its outer edge and curves forward to a small luminous pupil at z 1.931 |
| Fork and shoe | Front fork outer edges x 1110 and 1416, broad turntable at row 440 | Copper trunnion discs on shaped cheeks that bend inward around a narrow spindle. Two worn flanges sit below the fork |

The side and plan views differ in tilt and proportions. They use separate projections on the upper surfaces. The two sides share profile material. The shell is shallower below the pivot than in the painting to clear the turntable. A neutral vertex palette retains the enamel, graphite, bronze and optical cues while the atlas loads. The inspection model contains 6,062 triangles, of which 4,444 have UVs on the dedicated sheet. The blue glass samples the muzzle view at 418 pixels per model unit. The pilot light and the tiny optical center keep independent colors and emission. The original hull material adds fine surface detail.

The dealer shows the loose round unit via `base()`. In flight `base(null)` adds the standard square deck plate, while `base(shoe)` retains the clipped deck extension. The plate replaces the underside of the rotary base. Its visible faces carry the worn steel texture. Both installations retain the original deck contact points, including the corners.

## Motion and checks

`WaylarkWeapon.draw(r,anchor,center,yawBasis,aimBasis,baseBasis,shoe,height=0)` takes the raised pivot and recoil center in world coordinates. It subtracts the lift along the socket normal to recover the original fixed shoe. The fork traverses parallel to the deck. The receiver pitches about the bearing, and the telescope alone translates with recoil. All parts use scale .36. The muzzle lip is always at `center + .72 * axis`. The same player equipment follows transfers to other hulls. Dealer inspection combines the four freestanding parts in neutral position, centered and normalized to length 4.

The installed fork has two lifting columns. The gap between them accommodates the receiver and its copper lines at steep upward aim. Only the trunnion pins extend into the receiver. Each telescoping stage extends 39.6 mm and overlaps the preceding stage by at least 7.2 mm. At rest all sleeves are hidden and the four ordinary draw calls suffice. A moving upper pair adds one draw. All completed stages share a second cached draw, keyed by stage count. Both groups turn with the fork. This mechanism is an inferred fitting detail, absent from the freestanding design sheet.

Only the Waylark commands lift. `WaylarkWeapon.lift(localAxis,slot)` uses the lower outline of the receiver and extended shroud, the deck plate and its raised bolts, and the wing slope. At steep inward yaw it also checks the shroud corners against the drive housing. It returns metres, preserving the original aiming cone. Level forward aim requires zero lift. Straight down at the 60° limit requires about .521 m, and straight up at that limit about .195 m. The drive profile is specific to these wing stations. Recheck it after any change to scale, wing, engine or hardpoint positions.

At maximum .35 recoil the telescope starts at local z −.26223, ahead of the −.287 stop. Its nose reaches +1.02778, clear of the receiver lip at +.961. The .255 outer shroud radius clears the .25778 minimum bore radius. Regression tests check the receiver bore throughout the stroke, bound lateral fork clearance independently of pitch, and check the moving edges against four cylinders enclosing the fixed foot at one-degree pitch intervals. Vertical rays check actual fitted vertices against the hull at selected angles on all three sockets, with a target of at least 10 mm. These sampled hull checks cannot establish clearance at every intermediate pose.

Run `ROOK_FIT_ART=1 node --test tests/waylark-weapon.test.mjs tests/waylark-fit.test.mjs tests/game-passages-equipment.test.mjs tests/service-ship.test.mjs tests/game-orbits-flight.test.mjs`. Review the front, side, plan, aft oblique and a banked aim on the wing. Compare the ordinary vertex colors with the loaded atlas. Check that recoil leaves the base, fork, lamp and cooling lines attached, and that Gun 1 remains selectable in the repair bay after a hull transfer.

<details>
<summary>Design sheet generation record</summary>

Generated once with the built-in image generator using the game’s hero-starflier painting as the reference. The original PNG is preserved at native size. The runtime copy uses the same full frame in WebP quality 96.

```text
Create a landscape 3:2 high-resolution original game equipment concept sheet, a studio-painted industrial product turnaround of ONE small single-axis LIGHT LASER pod for a civilian starship. The reference is its host ship, use that material language only, do not depict the ship. One single Writ Mk I optical emitter, in believable worn utility hardware style, photorealistic PBR. Consistently show exactly the same compact object from four angles, clean generous gutter, evenly lit against solid cool middle gray background. Upper left: large orthographic starboard side view with muzzle pointing right. Lower left: matching overhead top view with muzzle pointing right. Upper right: muzzle-on view. Lower right: rear three-quarter from slightly above, showing service plates. No text, no labels, no diagram marks. The product is a standalone spaceship fitting, no handgun grip or stock. A squat circular dark steel yaw turntable attached to a compact low fork yoke with worn enamel side cheeks, trunnion discs with copper bearing cap each side. A half-length chamfered ivory and graphite armored receiver with orange identification stripe, black recessed heat louvers, exposed copper lines, visible maintenance fasteners, small blue status light, dark rear heat exchanger, then a narrower segmented retractable optical telescope barrel with twin gunmetal rings, a band of orange and recessed glacial pale blue concentric optical lens inside dark hexagonal muzzle shroud. One lens only. Archetype: aviation optical gimbal, well-used service patina. Length about three times overall width, trunnion/pivot one quarter of the way from rear, axis level through the bearing. Clear shape breaks. Left and right perspectives must agree with each other. No blast effects, no beam, no pedestal, no stand except integral swivel. No characters, no starfield.
```

</details>
