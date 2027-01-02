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

## Measured

Eight samples a second through every line, base 90160038 against this branch. A reading is listed when a
wrist bends past 72 degrees or 33 sideways, or an elbow past 148.

|Scene|Before|Now|
|-|-|-|
|`entrance`|Patron's wrist 100, 60 sideways|None|
|`booth`|Kade's wrist 94, 52 sideways|Rook's hidden wrist 49 sideways, behind his cup|
|`stairsPad`|Lonner's wrist 84, 68 sideways|None|
|`stairsWitness`|Rook's wrist 100, elbow 170|None|
|`apronOfficer`|Kez's wrist 75 sideways, officer's wrist 74|None|
|`copper`|Kade's wrist 91|Rook's hidden wrist 49 sideways|
|`captain`|Kade's wrist 90, 67 sideways, elbow 150|Rook's hidden wrist 49 sideways, Kade's 37|
|`delegation`|Kade's wrists 95 and 86|None|
|`golden`|Senet's wrist 125, Kade's elbow 164 when the blast hits|None|
|`pool`|Kade's wrist 56 sideways for a moment|The same. The hand looks natural at that frame|
|`pub`|Rook's wrist 80, elbow 154 in line 10|The same. That arm is out of frame|
|`lastBooth`|Rook's and Orrel's wrists 49 sideways|The same, both behind a cup or a sleeve|

The game ran at 59.6 to 59.9 frames a second through the arrival, the bar and the equipment bay, clicked
and keyed as a player would, on an M2 Max with the machine under heavy load.

Eight stills from seven scenes were also drawn on the Canvas fallback and looked right.

## Second round

- Seated Rook and Kade now wear the heads, skin and hair of the standing pair. `scripts/graft-seated-heads.mjs`
  and its Python companion build `handover-2.bin` from the old `handover-1.bin` (in git at 085e3841).
- Rook's resting brow is level and his eyes are open and gray-blue. `heavy` on an actor lowers the lids for a
  tired look. Resting lips meet, and a smile no longer parts them over the teeth.
- The first booth conversation, including both questions, is seven paintings with a slow push
  (`assets/art/booth-*.webp`). Setting `windowBooth.painted=false` plays the live version. Players who ask for
  reduced motion get still frames. Later booth scenes stay live, with Kade's hair and jacket darkened to match.
- Hands and forearms rest on the tables in the booth, the canteen and the pub, and Kade leans on the
  newspaper. `copperCanteen.handSpots` puts the canteen shadows under the posed skin. The booth table and
  Voss's map had shadows that only the Canvas renderer showed. A small negative tag on mode 30 now carries them.
- At Slate the open case lies on the bench. Kade's hands are free.
- On the stairs Rook's hand is on top of the rail, and his other arm hangs.
- Marr's collar lining is gray.

Drawing one 1280 by 720 frame, median of 40, same page and machine: captains' table 7.4 ms against 7.3 ms on
base 90160038, booth reunion 6.6 against 6.6. The motor pool could not be compared in this page.
The counter and two lines at the captains' table were filmed on the Canvas fallback and looked right.

## Third round: painted talk

Live seated faces read as wooden next to the paintings, so the talking is now painted in seven conversations.
Each has one picture per change of feeling, with a slow drift that stops for reduced motion. Live shots remain
where somebody does something with the body.

|Conversation|Paintings|Still live|
|-|-|-|
|Booth, customs key|8|nothing. The open key case keeps its own pictures|
|Booth, reunion|7|nothing|
|Captains' table|13|Strider's arrival, the chart and Kade pointing at the ridge|
|Copper Reach canteen with Kade|8, also shown behind the contract|the broadcast|
|University pub|10, plus the two that were there|nothing|
|Last booth|8|nothing|
|Border delegation|6|nothing. In the live version the two hands passed through each other|

- `windowBooth.acting.paintings(set,rows)` holds the picture, its start second and its drift for each line.
  A picture that has not arrived by 0.6 s leaves that whole line live. `windowBooth.painted=false` in the page
  turns every painted line off, to see the live version.
- On a phone with a card open at the captains' table, close-ups move right of the card.
- The last of the three key-case lines in Ashby's briefing now shows Kade's face instead of the key again.
- Four older booth paintings had an unreadable badge. They now read HEARTH PATROL.
- Rook's hidden wrist is straight, and his left arm no longer enters his chest.
- Prompts: `docs/reference/painted-talks/prompts.txt`. References were the existing paintings and live stills.
- To play one in the real interface: `TALK=captain node scripts/play-driver.mjs --scenario
  scripts/play/painted-talks.mjs --output DIR`. The header of the scenario lists the other options.

Real play at 1280 by 720, base 90160038 and this branch in turn on the same busy machine, frames per second:
the captains' table, its live standing line, the newswire and the booth reunion ran at 60 in both, three rounds each.
The flight out of Copper Reach averaged 46.6 on base and 45.5 now over four rounds of 16 seconds, and single rounds
ranged from 33 to 54, so no difference can be read from it.

agy reviewed two of the seven films with sound, the pub and the delegation. Five pub lines got a picture that fits
their tone, the handshake was painted, and Rook's wide laugh on his last line was replaced. Its other reviews timed out,
so the other five were judged from frames.

Last pass: Ward bringing the key and Orrel handing over the number are painted too, so Orrel's turned wrist is no
longer seen. These five pictures keep faces, hands and props in the upper two thirds, clear of the caption on a phone.
The recorders in `scripts/previews/haven.mjs` for `hearth-last-booth` and `hearth-border-delegation` counted live
people and failed on paintings. They now check that the right paintings appear in order.
The `hearth-window-table` still showed the live room, because its line began before the paintings had loaded. Fixed in
`scripts/previews/setup.js`.
Played in the real interface at 1440 by 900 and 667 by 375 in WebGL: the pub with both answers, the key, the number and
the handshake. All seven conversations have now also been played on desktop Canvas.

## Still open

- The cheek scratch and the wristband are still on Rook in the reunion months later, as in the older paintings.
- Under the painted lines the live rooms still run. One hand of Strider's and one of Rook's turn too fast there,
  which a player sees only if a painting fails to load.
- The live stairs and the bar counter were left alone: people move there.
- Live faces remain simpler than the paintings. Hair is made of flat tiles and shows it close up.
- The scenes that a player sees only as paintings have no live people, and were left alone.

## Tests changed on purpose

`tests/motor-cast.test.mjs`: the expression row now carries the knit of the brow (`2+knit` in its ninth
value), the copy of the vertex shader matches the new one, the jaw opening cap is lower (0.006 to 0.0078),
and the blink check scans ten seconds.

`scripts/previews/haven.mjs`, used by `tests/bar-recording.test.mjs`, now expects the paintings in the first
booth conversation, with nobody drawn over them.

`tests/ashby-inserts.test.mjs`: the key case is now shown for two lines, not three, because Kade's last line has
her face. `tests/painted-talks.test.mjs` is new.
