# Voice acting, January 2027

Method, licenses and limits are in [VOICE-PRODUCTION.md](../VOICE-PRODUCTION.md), Directed takes.

## State

- Direction is written for 2,428 lines in `assets/voice-direction.json`: 468 opening (chapters 1 to 3), 1,818 campaign (chapters 4 to 13), 142 Second Register.
- Candidates go to `voice-production/directed/` (ignored by git). `record-directed.py report` prints the counts.
- Nothing is installed until two blind votes agree.

## Installed

- Story lines: 46 new or changed lines from `lines-to-record.json`, best of six or more takes each, chosen by measured delivery. Words and voice were checked by machine. Nobody has listened to them yet. Still to do: have `agy` check all 46.

- Second story round: Kade "Keep the stone", Nell's reply over the relay, and Kade "An Iron Directorate warship" (the old take said "A Iron"). Best of eight or nine takes each, checked the same way and not listened to yet.
- Nell, Kojo Vale's niece, is a new voice made with the VoiceDesign model: `docs/voice-auditions/infirmary-launch`. She is not Nell Armitage, the freighter pilot in her sixties, or Nell Fenn or Nell Ives. Of five tries, this one is among the two furthest from every other voice in the cast (closest: Iona, 0.71) and says "Kojo" correctly.

- Opening through chapter 3, first part: 26 lines. 24 won both blind votes against the old take (`agy`, two separate calls in opposite orders). 2 level lines (Nami Kade, Elias Rook) were installed because their old takes came from the older reference voice. Of the 46 lines judged, the new take was ahead on 29, level on 10 and behind on 7. The listener got 5 of 6 hidden control pairs right in each call. Lines still without two votes keep the old take.
- Five more lines won but are held back: they belong to close-up scenes (the arrivals bar, the stairs, the motor pool) where nods, looks and hands are timed to the old reading. The new takes are shorter, so the gestures have to be timed again first. The lines are "Under the bed", "Sorry I’m late", "What do you need first, Rook?", "Somebody from Haven was out on the apron" and "That your ship under the crane?".
- Every installed line is listed in `voice-installs.json` with the commit that holds its old clip (`restore_from`).

## Found on the way

- 97 of Kade's takes and 55 of Rook's were made from an older reference voice than the rest. Retakes use the main one.
- Radio lines play dry. There is no radio filter in the game.
- "A Iron Directorate warship opens fire in Concord" (Kade) has a wrong article, caused by the display-name substitution. The story stream fixed the text and the line has a new take.
- `scripts/voice-catalog.cjs` stopped with "splinePath is not defined" once `haven-opening.js` used `flight-path.js`. It now reads only the radio table from that file.
