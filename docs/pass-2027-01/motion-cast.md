# People in the live 3D scenes

Work of January 1 and 2, 2027, on branch `motion-cast`. It covers the scenes that draw a person from a
skeleton. Painted scenes are not listed.

## How to play a scene again

```
node scripts/play/cast-studio.mjs --port 8790 --output <dir>      # leave running
node scripts/play/cast-film.mjs list arrival
node scripts/play/cast-film.mjs film arrival arrival.mp4
node scripts/play/cast-film.mjs still arrival out.jpg --at 7:2.4,7:3.2 --cols 2
node scripts/play/cast-portraits.mjs faces.jpg '[["rook",{}],["rook",{"smile":0.6}]]' 2
```

`cast-studio.mjs` holds one Chrome with the game loaded. Each scene is drawn by the game's own render
call. A film has the recorded voices under it. `--canvas` opens the Canvas fallback.
`castStudio.measure(scene)` in the page reads the posed skeletons and returns the worst wrist, elbow and
head angle, limb overlap, hand speed and planted-foot slide, each with its line and second.

## Scenes, in the order a player meets them

|Scene|Studio name|Worst before|Change|
|-|-|-|-|
|East apron, trolley and admissions desk|`arrival`|Survivor's hand inside the blanket, blanket a solid mound, frown on every face, "Thumb on the paper" pressed on bare brass|Trolley, blanket and pillow rebuilt. Hands placed on rail and blanket. An admission form lies on the reader|
|Equipment bay, clerk|`clerk`|Clerk spoke with a closed mouth, brown triangles in his hair, head turned 64 degrees on a square body|Mouth follows the line. Hair one tone. Body turned toward Rook|
|Bar, coming in|`entrance`|Patrons' sleeves open at the armhole, bare nape above the collar, mug through a cheek|Coat and sleeve share weights. Elbows, belt and sip placed again|
|Bar, the counter|`counter`|Coins moved without a finger on them, a 0.3 second flash cut at the end|Fingertips push the coins. The scene holds on Marr|
|Bar, walk to the table|`aisle`|Arms hung still on the walk|Arms swing against the legs, trunk turns a little|
|Window booth|`booth`|Kade's left hand folded back over her forearm, Rook's cup stood apart from his hand, listeners still|Hand flat on the table, cup in his hand, people resettle every few seconds|
|Equipment bay, the key|`pool`|No joint fault found|Faces only|
|Service stairs, pad and after|`stairsPad`, `stairsWitness`, `stairsAfter`|Elbow folded to 170 degrees when Rook lets go of his neck|The hand goes around the shoulder. A free forearm stops at 148 degrees|
|Hearth apron|`apronOfficer`, `apronKez`|Faces|Faces and resettling|
|Bar, the delegation and the return|`delegation`, `barReturn`|Rook's head past his shoulder|Body turned with the head|
|Copper Row table, captains' table|`copper`, `captain`|Cup beside the hand, Kade's wrist bent 70 degrees sideways|Cup in hand, wrist 36 degrees|
|Ashby receiving deck|`slate`|Opened on a second of stillness, guard's head turned in one frame, case hung from Kade's wrists|Opens on the walk, head turns over time, hands under the case|
|Pub table, last booth|`pub`, `lastBooth`|Faces, cup beside the hand|Faces, cup in hand|
|Lantern traffic desk|`lookout`|Stared at the page for eight seconds, then froze once it was full|Checks the lamps between entries, and keeps watching after|
|Golden freight pad and trench|`golden`|Walkers with still arms|Arms swing|

## What changed for everyone

- `src/cast-face.js` sets the resting face, the range of each expression, blinks and the small
  resettling of a seated or standing trunk. Resting brows were drawn down and together on most of the cast.
- `src/motor-cast.js` limits the wrist and a free elbow, lets idle arms swing, and keeps coat and sleeve
  together at the armhole. The same pose reaches WebGL through `castPose` in `src/renderer.js`.
- Mouth tracks still come from the recordings in the same form. Nothing changes for new takes.

## Tests changed on purpose

`tests/motor-cast.test.mjs`: the expression row now carries the knit of the brow (`2+knit` in its ninth
value), the copy of the vertex shader matches the new one, the jaw opening cap is lower (0.006 to 0.0078),
and the blink check scans ten seconds.
