# Voice production

## Directed takes

New takes are made with direction. The older 3,953 takes came from Qwen3-TTS Base, a cloning model that takes a reference clip and the words and nothing else, so every line repeated the mood of one neutral clip. The `direction` text in the catalog describes the voice, and only the 17 VoiceDesign takes ever read it.

`scripts/record-directed.py` uses VoxCPM2, which clones the same synthetic reference and also follows a written direction.

| Part | Source | License, as given on the model card on January 1, 2027 |
|-|-|-|
| [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2), run from [mlx-community/VoxCPM2-bf16](https://huggingface.co/mlx-community/VoxCPM2-bf16) | makes the takes | Apache-2.0 on both cards. The card forbids impersonation, fraud and disinformation and asks that generated audio be labeled as such |
| CAM++ speaker model in [mlx-community/Step-Audio-2-token2wav](https://huggingface.co/mlx-community/Step-Audio-2-token2wav) | measures whether the voice is still the character | Apache-2.0 |
| [Whisper large v3 turbo](https://huggingface.co/openai/whisper-large-v3-turbo) | checks the words | MIT |

None of these ship with the game. Only the finished MP3s do.

Every reference is a synthetic voice already in [voice-auditions](voice-auditions). No recording of a real person is used.

### What was compared

Thirteen lines for Rook, Kade, Ward and Quill, chosen for very different needs: panic, grief, dry humor, intimacy, held-down anger, command, fear. A listening model heard them in shuffled order without knowing which was which.

| Method | Speaker similarity | Result |
|-|-|-|
| Installed takes (Qwen3 Base, 4-bit) | 0.83 | Often flat; ranked first on 0 and 2 of 13 lines in two rounds |
| VoxCPM2 with direction | 0.75 | Best of the group, with large differences between takes of the same line |
| Qwen3 Base at full precision | 0.85 | The same flatness, so 4-bit weights are not the cause |
| Chatterbox, exaggeration 0.8 (MIT) | 0.83 | Good shouting, wrong for everything quiet |
| Qwen3 VoiceDesign with direction | 0.55 | Acts well, but the voice becomes another person |
| Ming 3.0 TTS 0.5B (MIT) | 0.34 | Loses the character |
| IndexTTS 2.5 | not run | Its license counts the audio as a derivative work and passes conditions on to anyone who receives it |

### Direction

[voice-direction.json](../assets/voice-direction.json) has one entry for each directed clip: who hears the line, what has just happened, what the speaker wants, the emotion and its level, the words that carry weight, the channel, and `play`. `play` is the only text the model reads, so it describes what can be heard: loudness, pitch, speed, a pause after a given word. `spoken` holds a respelling or repunctuation when one helps. Captions always keep the catalog text.

Do not describe the voice itself in `play`. Words such as gravelly or husky change who is speaking.

### Recording

```sh
uv venv --python 3.12 /tmp/rook-voice-env
uv pip install --python /tmp/rook-voice-env/bin/python mlx-audio==0.6.13 soundfile librosa cmudict
/tmp/rook-voice-env/bin/python scripts/record-directed.py record --group opening
/tmp/rook-voice-env/bin/python scripts/record-directed.py ballot --group opening --calls 20 --controls controls.json
python3 scripts/record-directed.py report --group opening
python3 scripts/record-directed.py install --group opening
```

Each stage continues where it stopped. To record lines that the story has just changed, add them to the game, run `node scripts/voice-catalog.cjs`, then use `--lines docs/pass-2027-01/lines-to-record.json` instead of `--group`. For a character who has never spoken, first describe the voice in `src/voice-bank.js`, make a reference with `scripts/audition-voices.py --speaker NAME`, and keep the `.mp3` and `.json` in a folder under `docs/voice-auditions`. The recorder finds it there.

1. `record` makes two to four usable takes of each line. It rejects a take with wrong words, a voice too far from the reference, a clipped or overlong reading, or one that does not fit its film slot in `haven-opening.js` or `hearth-arrival.js`.
2. The same command picks one of the new takes by measured delivery and deletes the others. `ballot` then asks `agy`, which can hear, for two votes between that take and the installed one, in separate calls and opposite orders. A take is installed only with both votes. A split vote keeps the installed take, except for the Rook and Kade lines made from their older reference.
3. Chapters 4 to 13 and The Second Register have too many lines for two votes each. There, `ballot --sample 20 --margin M` has `agy` judge a random sample of the takes whose measured delivery beats the installed one by more than M. `accept --margin M` takes the batch only if the new take wins at least 70% of the sample. Those takes carry `"judged": "measured, not listened to"` in `voice-takes.json`. Lines with an even direction keep the installed take, because energy says nothing about them (`--measured` leaves them out).
4. `install` sets the loudness to -18 LUFS, updates the provenance and adds a row to [voice-installs.json](pass-2027-01/voice-installs.json). To put a clip back: `git show <restore_from>:assets/voices/<clip> > assets/voices/<clip>`, and restore its entry in `voice-takes.json` the same way.

### How far the listening can be trusted

- `agy` heard the words, sex and accent of two control clips correctly. Given the same clips twice, its preference between two takes matched in 24 of 33 pairs, and in 17 of 23 pairs where it had heard a clear difference. One vote is weak evidence, so each line gets two, and each call carries hidden pairs with a known answer.
- [Gemma 4 12B](https://huggingface.co/google/gemma-4-12B-it) (Apache-2.0) was tried as a local listener and dropped. It agreed with `agy` on 57% of 120 clearly different pairs, and 58% of its answers changed when the order was swapped.
- Measured delivery is not listening. It compares pitch, length, brightness and silence with the energy that the direction asks for. On lines it was not fitted to, it agreed with `agy` on 183 of 244 clearly different pairs (75%). It cannot hear a wrong mood at the right energy. The fit used 13 lines and four characters.

After installing, rebuild the mouth movement: `python scripts/align-hearth-booth.py`, `python scripts/align-senet-speech.py` and `node scripts/sample-speech-motion.mjs`.

The game plays radio lines dry. There is no radio filter in `src/audio.js`, and none is baked into the clips.

## Continuity retakes

Four lines were re-recorded because their words contradicted another scene. Each uses the reference already used by the rest of that character's lines. Whisper base and tiny were run on three takes of each before choosing.

| Clip | Line | Correction |
|-|-|-|
| 6c9e52b434f34b55a4c8.mp3 | Iona, “When that mine came up, Alder called me captain…” | Alder is a woman in the voice bank and in chapter 1 |
| 2f05235a96a78dd3a0c2.mp3 | Kez, “…I held it clear all the way down.” | He tells Rook and Kade that he stood for the whole crossing |
| 4a345410d8ab087d31be.mp3 | Concord flight leader, “Commander Kade, your commission…” | Kade gives her rank as Commander. Recast since, see [Red One](#red-one) |
| 3cf018a430e6cf5923c1.mp3 | Hasumi, “Your father sat in that chair, Commander…” | Same rank |

Clip keys beginning `Shear One` cover both Krell's wingman and the Concord officers in chapters 3 and 4. `transmissionCaption` signs the officers' calls Red One or Hearth control, so only the wingman appears as Shear.

## Red One

The Concord flight leader has his own performer for the seven calls in `wayfarerTalk` and the four in `witnessRadio`. `VoiceBank.key` still files his clips under Shear One, so saved radio recordings find them. The [reference](voice-auditions/supporting-cast/red-one.mp3) is seed 614003, about 120 Hz against about 185 Hz for Shear One. After removing what all the voices share, the new takes score between -0.07 and 0.20 against Shear One, whose own takes score 0.79 against each other.

Every new take is as long as the one it replaces or shorter, so no radio slot moved. Two silences and one lead-in were shortened to manage that, listed as `edit_segments`. A segment whose source is the clip's own name refers to the raw take made from that recipe. The order to fire keeps a 308 ms lead-in because `witnessCall` starts it at 0.22 s. To record another take, use `scripts/record-qwen.py --speaker "Red One" --references docs/voice-auditions/supporting-cast`.

Hearth control's challenge and the patrol officer on the Hearth apron have voices of their own as well: [Hearth control](voice-auditions/supporting-cast/hearth-control.mp3), seed 615011, and [the officer](voice-auditions/supporting-cast/concord-patrol-officer.mp3), seed 615024. Hearth control's clip is also filed under Shear One for old recorders. On the cast-adjusted scale it scores 0.43 against Shear One, the closest of the three, so compare those two by ear.

After a new take for the officer, run `python scripts/align-hearth-booth.py apronPhones` and `node scripts/sample-speech-motion.mjs` so his mouth follows it.

## Radio lines and where they come from

`node scripts/audit-voice-coverage.mjs` also reads the source. `radioCalls` covers every `say()` and `failContract()` call and every `radio:` field. For a line chosen at run time, [radio-tables.mjs](../scripts/radio-tables.mjs) names the table it comes from, and the audit checks every entry in that table against the installed clips. It fails on a line with no clip and on a call that is missing from the file. `open` lists the calls that name a ship, a cargo or a number, which stay as captions. So does the general traffic chatter, about 400 lines that any ship can say. `notices` lists captions that nobody speaks, such as scanner readings.

The 146 lines in the `radio-calls` scene include the crews at the ice and ore works, the two Rift watch desks and Dispatch, who reports why a contract failed. Their 17 new voices are in [supporting-cast](voice-auditions/supporting-cast). A speaker named after a passing ship needs a fixed performer in `say()`, as `Fleeing pilot` and `Rift watch pilot` have.

After a reload, Flight control says “Flight log restored.” and the caption adds the current orders. `VoiceBank.key` drops the added words when it looks for the clip.

## Isar flight

The two checkpoint calls use a [synthetic Flight control reference](voice-auditions/supporting-cast/flight-control.mp3) made on Metal with VoiceDesign, seed 291204. The [audition record](voice-auditions/supporting-cast/flight-control.json) includes the direction. Ward gives the next-ring instruction in his existing voice. All three are radio calls. To reproduce the performances, run `scripts/record-qwen.py --scene isar-flight` with the speaker and exact line from `isarControlCalls`. For Flight control add `--references docs/voice-auditions/supporting-cast`. For Ellis Ward use the default references.

## Petra at the arrivals bar

The December 29 take uses the original words. The [new audition](voice-auditions/supporting-cast/petra-ilan.mp3) is the uncut synthetic voice and the [installed performance](../assets/voices/cb180e2f37b2257f88a0.mp3) shortens two pauses to fit the handshake. The aligned word “pleasure” begins 7.37 seconds into Petra’s line. The introduction starts at 7 s in the 22 s delegation film. Rook answers at 17 s.

Rebuild with the VoiceDesign environment below. Keep the WAV for the edit. The model revision is in `assets/voice-takes.json`. This take used Metal.

```sh
direction=$(jq -r .record.profile.direction docs/voice-auditions/supporting-cast/petra-ilan.json)
python scripts/audition-voices.py --speaker 'Petra Ilan' --direction "$direction" --seed 291201 --output "$work"
ffmpeg -i "$work/petra-ilan.wav" -af "atrim=end=10.33,asetnsamples=n=240:p=0,aselect='not(between(t,5.22,5.74)+between(t,7.34,7.72))',asetpts=N/SR/TB,loudnorm=I=-18:TP=-2:LRA=7" -b:a 128k "$work/cb180e2f37b2257f88a0.mp3"
```

After installing a take, regenerate the mouth motion with `python scripts/align-hearth-booth.py reunionPhones` and `node scripts/sample-speech-motion.mjs`. Run the delegation test and watch the film through Rook’s reply.

## Copper Reach bulletin and customs

The bulletin now reminds Rook that Silas could barely walk at Hearth. Kade asks for the time and words of their encounter. Ward refers to a patrol. Three replacement Qwen3 takes reuse the cast’s synthetic references. Use docs/voice-auditions for Rook and Ward, its kade-natural directory for Kade, CPU mode and seed offsets 0, 17 and 17 for Rook, Kade and Ward respectively. Recipes are in assets/voice-takes.json.

Whisper base and tiny recovered Rook (7.04 s) and Ward (6.48 s). On Kade (6.00 s) base heard “in” where tiny heard “and” after “time”. Check delivery and emphasis in the [canteen](http://127.0.0.1:8942/carrier-777/review-ashby.html?start=wire). Automated transcription cannot judge the acting. The coverage audit now counts all 3,892 keys recorded and no broken mappings.

## Olin Marr at Hearth

The [arrivals counter recording](../assets/voices/d0ae8210f47aafb631bd.mp3) uses the host’s name in both the script and the catalog. Other ports still use their own roles. The old generic Bartender profile also supplied a relay operator. Do not recast unrelated speakers by changing that shared profile.

The installed VoiceDesign take is the synthetic reference for later visits. To reproduce it, use `scripts/audition-voices.py --speaker 'Olin Marr' --seed 361012 --cpu` with the opening line selected in the catalog. For subsequent lines use `scripts/record-qwen.py --speaker 'Olin Marr' --installed-reference d0ae8210f47aafb631bd.mp3 --cpu` with the matching scene or exact line. Check the name, transcript and timing before installation. Rebuild the jaw track with `node scripts/sample-speech-motion.mjs` whenever the opening changes. The glance towards Kade, the glance down at the change and the pause in wiping are keyed in `hearthBarParty` to the recording clock. Review at the night desk and select Walk to the counter.

[Listen to all five Olin Marr recordings](voice-review.html?q=Olin%20Marr) on a served build. After Lonner’s warning check the beat between “missed her” and the change, the pause after the coat passes the kitchen window and the destination “Copper Reach”. On the homecoming listen for “same stool, same view”. The toast’s original synthesis input is preserved as `synthesis_text` in the recipe. Both offline Whisper passes transcribed “You’re still keeping” and the caption follows that reading. The base model read Nami and the tiny model returned Nama. Please check the name and delivery by ear. These transcript checks leave listening approval open.

## Ward and traffic control

The first three lines of the rendezvous are recorded in [Isar flight](voice-review.html?scene=isar-flight). On the first launch Ward’s greeting lasts 8.56 s, Rook’s question starts at 12 s and lasts 4.32 s, and Ward’s reply starts at 19 s and lasts 6.48 s. The encounter lasts 32 s. All three accepted transmissions are available in the pilot log. Give these lines normal priority so they do not suppress the subsequent approach traffic.

[Traffic control](voice-review.html?scene=traffic-control) covers disrupted lanes and both standard landing clearances. Keep the actual port as the caption and pass the recorded controller as the performer. Listen for clarity on “docking” and for the short gap between authorization and instructions.

Use the individual `--line` option and the default reference directory for Ward and Rook. Use `--references docs/voice-auditions/supporting-cast` for Lane control. On a machine without access to the Metal compiler add `--cpu` before recording. The [Isar arrival](voice-review.html?scene=isar-flight) adds the cruiser’s opening request (5.84 s), the berth assignment (3.84 s) and Rook’s question about the admiral (3.76 s). Rook has five seconds to ask his question. The first two speakers each have six. The station and cruiser use distinct synthetic VoiceDesign takes. Their directions, seeds and model revision are in the installed recipes. Rook uses his existing reference. The question transcribed clearly when split at the pause. Listen to it in context for emphasis. Ward answers at 17 s (7.44 s). The station warns the incoming flight at 25 s (4 s), Vigil interrupts at 32 s (5.92 s) and the cruiser breaks off at 38 s (4.96 s). Listen for the tight handoff after Vigil. The relief patrol has a 4.08 s call. Ward’s report of the bridge loss runs 5.04 s. The station gives the cutters the corridor in 4.88 s. Listen for the pause after “clear” and the stress on “both”. The six remaining Isar lines cover recovery, retries and the next ring. Three of these occur in the standard first flight through recovery. Hold the first recovery and retry auditions for a new reading. The cutter’s “pod” and “aft” were unclear in transcription, and control had an extra sound before the call. Use the existing cast identities and audition the remaining speakers before installing. Review pronunciation in context and time each line against the next cue.

To continue either cast member, run `python3 scripts/record-qwen.py --speaker "Isar" --scene isar-flight --installed-reference 4a6fc88d1b93cf9d0632.mp3 --missing-only --dry-run`. For Waystation Nine use `bd51cc07769602aa53cf.mp3` and its matching speaker. Remove `--dry-run` to record into a fresh output directory. Only a VoiceDesign audition with the same catalogue speaker and text can supply the reference. Recordings for Rook and Ward continue to use their existing references.

The coverage audit follows the first launch and the receiver through the recovery report. It removes attackers to exercise the fastest handoff. A skipped expected radio cue fails the check. Missing clips that reached playback appear separately. The simulation uses caption times and cannot judge the delivery of a line.

## The night desk

Both of Rook’s questions in the arrivals bar are recorded. Rebuild the catalogue before recording. Use the default synthetic Elias Rook reference, scene `hearth` and the two exact question strings in `hearthConcerns`. Keep the WAVs and takes.json in one raw directory. The shipped reads used the default hash seeds. `python3 scripts/master-hearth-questions.py RAW MASTER` adjusts the stress on “word” and “without a ship”, moves 240 ms of leading silence to the reply gap and preserves the two-second length. Verify the waveform before applying these curves to any new generation. The installer and `node scripts/sample-speech-motion.mjs` must use the finished recordings. Check both readings with Kade’s reply in [the booth](BROWSER-QA.md#opening-first-orders-and-service-door).

Run `node scripts/audit-voice-coverage.mjs` from the repository root to compare catalogue, playback keys, actual files and both recruitment routes. For broader coverage run `node scripts/play/seed-chapter.mjs --out /tmp/rook-dialogue --verify none` and pass `/tmp/rook-dialogue/walkthrough-spoken-lines.json` to the audit. The trace follows chapter handlers through chapter 12. It skips timed calls and alternative branches. A passing file check does not certify delivery, phrasing or synchronization.

## Night bread

All ten lines are recorded: six for Kit Avra, four for Eli Verret. Kit keeps the `verdant-counter` reference used by her other installed lines, with one of three seeds per line. The separate audition in `night-bread/kit-avra` is not used, because it is a different voice from the one players already hear. Eli has a new [reference](voice-auditions/night-bread/eli-verret.mp3) (seed 611003, about 90 Hz). Nobody has listened to these takes. By ear, check the New Orleans accent, the beat between the screwdriver and the apron, and the pause before “They all wanted the heel”.

## A lift of her own

All 51 missing lines are recorded. Uli Sorn keeps his Through the Floor reference. The other seven have new [references](voice-auditions/lift-test). Five seeds were auditioned for each, and the set was chosen for correct words, a pitch that suits the written direction and the greatest distance between voices heard in the same room.

| Role | Reference seed | Median pitch of the installed lines |
|-|-|-|
| Mo Rill | 611003 | 95 Hz |
| Pia Rill | 611001 | 254 Hz |
| Iri Tan | 611002 | 183 Hz |
| Cal Moss | 611001 | 112 Hz |
| Mei Baird | 611002 | 149 Hz |
| Orin Dey | 611001 | 149 Hz |
| Suli Kern | 611001 | 205 Hz |

Pia uses one reference at both posts and on the hoist phone. Check by ear that Mo and Cal are easy to tell apart, and the Welsh, Manchester, Irish and Australian accents, which no measurement here can confirm.

## The second part

Nessa Brel has 17 recorded lines across `second-part` and `second-seat`. Use `scripts/record-qwen.py --speaker "Nessa Brel" --references docs/voice-auditions/second-part --limit 20` with one `--scene` at a time. Use the default seed except for the story about Eben on her knee and the knock for the lift crew. Those two use `--seed-offset 17` for more space between phrases. Check that she finishes the accordion phrase before speaking about Kit. See [the two lesson starts](BROWSER-QA.md#the-second-part).

Listen to [Nessa at the kettle](voice-auditions/second-part/nessa-brel.mp3) and [Leda making a berth](voice-auditions/second-part/leda-vale.mp3). The first takes are distinct. Nessa’s lower, measured delivery leaves a breath before “wait for the express”. Leda speaks quickly and quietly, then leaves room for each of the last two gestures. Both passed a listening check and an independent offline transcription. The regional accents are faint in both. Keep these as comparison samples when casting the group. The MP3s and adjacent JSON files are audition material only.

[Dora Hest](voice-auditions/second-part/dora-hest.mp3) has a low, grainy voice and gives the retirement line a dry pause. [Pell’s second take](voice-auditions/second-part/pell-dain.mp3) uses a lower, matter-of-fact reading. His first (seed 1741768311) was too high and bright. The Midlands accent is light.

[Basil Lent](voice-auditions/second-part/basil-lent.mp3) was recast with seed 611004. The earlier audition had a conspicuous breath and sat near 96 Hz, low for a light tenor. The new one is near 127 Hz.

[Ora Linn](voice-auditions/second-part/ora-linn.mp3) uses seed 611003. Three earlier auditions were rejected for false starts, a rising end and a voice too masculine for the part. The direction for this one asks for a clearly feminine alto whose sentences settle downward. Her installed lines measure about 182 Hz.

The remaining 43 `second-part` lines, seven `return-half` lines and 43 `second-seat` lines are recorded. Kit, Eben and Talla keep their `verdant-counter` references, and Rook keeps `rook-natural`.

The two passenger roles in `second-seat` have [references](voice-auditions/second-seat) made from the line about riding with their mother. The late shift driver uses her catalogue direction (seed 612004, about 176 Hz). The early shift driver uses a firmer direction asking for a deep male baritone (seed 613004, about 87 Hz), since several takes from the catalogue direction measured 140 to 210 Hz. The warrant supplies the name on the radio, and each passenger keeps one voice from the first hail to the transfer.

The scan call is the tightest cue. A pilot already in formation can finish the transfer six seconds after it starts, so both recordings were shortened to end before then. The cuts are in silence only and are listed as `edit_segments`. In a flown run the knock warning had 6.8 seconds before the call about the blue case.

```sh
node scripts/voice-catalog.cjs
python scripts/audition-voices.py --output voice-production/second-part-audition --limit 6 --speaker "Nessa Brel" --speaker "Leda Vale" --speaker "Dora Hest" --speaker "Basil Lent" --speaker "Pell Dain" --speaker "Ora Linn"
```

## Greyhaven quay

All eight greetings passed listening and transcription checks. Alongside Wynn, the installed recordings include [Kit Hobb](voice-auditions/quay-bakery/kit-hobb.mp3) at 8.96 seconds, [Sella Dunn](voice-auditions/quay-bakery/sella-dunn.mp3) at 5.12 seconds, [Bryn Marsh](voice-auditions/quay-bakery/bryn-marsh.mp3) at 5.28 seconds, [Jory Ness](voice-auditions/quay-bakery/jory-ness.mp3) at 6.72 seconds, [Alys Fen](voice-auditions/quay-bakery/alys-fen.mp3) at 6.08 seconds, [Lio Greaves](voice-auditions/quay-bakery/lio-greaves.mp3) at 5.84 seconds and [Hal Cors](voice-auditions/quay-bakery/hal-cors.mp3) at 6.72 seconds. The third Hal take gets the article right and gives him a lower, quieter delivery. The second Lio take separates “cup aboard” clearly. Alys and Hal sound more American than their regional English directions. Use the selected recording for continuity. Wynn’s [5.76 second receipt](../assets/voices/a211b619c001efab2fb6.mp3) uses her installed greeting as the reference. Listening and the local transcript both match the line about the letter by the till. Her [pie tin reply](../assets/voices/90022a98de24d5749d3b.mp3) lasts 4.56 seconds and passed the same checks. Her [flour strike story](../assets/voices/51af29c101e971a62455.mp3) lasts 6.8 seconds. The transcript heard “flower” for “flour” and the delivery matches the text. Wynn’s [first loaf](../assets/voices/9a5dcbb0455a1a773e11.mp3) lasts 7.2 seconds. The recording and transcript both match the line about steam on the watch office windows. The [letter to the factor](../assets/voices/d65fa6efaf07e5807a14.mp3) lasts 5.6 seconds. Listening confirmed “flour mill” and the transcript rendered the homophone “flower.” The [slate](../assets/voices/92fc18ce529bd3e2d02d.mp3) uses seed offset 1 and lasts 5.28 seconds. The first recording sounded like “all me.” The second take and the transcript agree on “it’s on me.” Wynn’s [watch office application](../assets/voices/93d74112557d15553697.mp3) lasts 4.88 seconds. The listening check and transcript agree. Her [freight licence tip](../assets/voices/2cf0d3724d314445b9f9.mp3) lasts 5.28 seconds. Listening matched the line, with the transcript using the US spelling of licence. Her [reply about the old key](../assets/voices/2ae2396ad84e2f2acb96.mp3) lasts 4.56 seconds. Listening and transcription both matched the script. In the 4.16 second [signed paper](../assets/voices/54c7f26a765619267c56.mp3) reply, the adjacent s sounds in “sergeant’s signed” merge in speech. The transcript reads “sergeant signed.” Wynn’s 4.16 second [carrier reply](../assets/voices/03f5f040404557f805a3.mp3) about the scales matched the script in listening and transcription. The 6.56 second [second payment](../assets/voices/eb3f865df5124b910349.mp3) take about two pairs of boots also matched in both checks. Her 6.56 second [crate and pie reply](../assets/voices/8e04d56a656b909eda82.mp3) also passed both checks. [Eight separate receipts](../assets/voices/ec18fe223959f814e921.mp3) runs 5.84 seconds. Wynn’s delivery matches the reference and the transcript matches the full line about Tobin. I also checked Wynn’s [bill for the pies](../assets/voices/6d3a671064ad638f90bc.mp3), [apprentices](../assets/voices/ef9d71965f394a238a48.mp3), [pit office](../assets/voices/07f40b2aca83d3dbc8f3.mp3) and [cage timing](../assets/voices/4f1b453c313fef34516b.mp3) against the audio and local transcripts. The latter two mentions of the apprentices sound like “Ee-vee” and “Sole”. The first take of the alternate Golden Anchor introduction b091ea8fb21eefee5346 lost both apprentices’ names in transcription. The installed one uses seed offset 5 with “Evie” as the spoken spelling. So does the line about the boots, 9abeacd300e913ce47d4. The captions keep “Evi”. The [reference for the pit](../assets/voices/35f272ebd91ebe692f99.mp3) runs 5.04 seconds. [One hook on the board](../assets/voices/90fe56463b71c7dda50f.mp3) runs 8.16 seconds. Both match Wynn’s greeting and the offline transcripts reproduce the words. The second starts with an upward inflection on “board”. The remaining 59 lines are installed. Of the other 57, 55 come from the batch already in `voice-production/quay-bakery`, made with the same references. Hal’s dock dog line (57765963de83f3df286b) and Kit Hobb’s line about his sister’s boat (0fb996eca8e95a0ff631) use seed offset 5 because the first takes were transcribed with a changed word. All were measured and transcribed. Nobody has listened to them. Preserve the reference MP3 and JSON pairs.

The `quay-bakery` scene adds eight speaking parts and 87 lines. The catalog includes the three breakfast replies, the receipt and both later reports. The game only offers playback for installed clips. [Wynn’s opening line](voice-auditions/quay-bakery/wynn-bell.mp3) is the 5.76 second VoiceDesign take, also installed as c515c3789ed247571b51. Preserve the selected files. Use the first command in a fresh directory to recast from scratch. Check all eight references before starting the second command. It skips installed lines.

```sh
python scripts/audition-voices.py --speaker 'Wynn Bell' --speaker 'Kit Hobb' --speaker 'Sella Dunn' --speaker 'Bryn Marsh' --speaker 'Jory Ness' --speaker 'Lio Greaves' --speaker 'Alys Fen' --speaker 'Hal Cors' --limit 8 --output docs/voice-auditions/quay-bakery
python scripts/record-qwen.py --missing-only --scene-cast --scene quay-bakery --references docs/voice-auditions/quay-bakery --limit 87 --output voice-production/quay-bakery
```

## Two bells

The notebook demonstration uses Ruth’s existing 6.64 second take `9c12dcdd5590ffd14c96.mp3`. The recording clock triggers a left stroke at 4.01 seconds and both strokes at 5.86 seconds. The arm takes 140 ms to hit the rim and the second hand trails by 54 ms. If the take changes, check the ends of “hello” and “way” before retiming the demonstration in src/scholar-residents.js. Test the button during a phone turn. Each rim has a different pitch, with a split resonance and two shorter overtones.

The [university bar](voice-review.html?scene=university-bar) now has 130 clips. Ten new lines for Ruth and one for each of the six guests add 107.4 seconds, bringing the game to 3,430 clips. The local Qwen3 run used the same synthetic voices and reference directories described below. Transcription returned two spelling differences, tyres/tires and licence/license. Acting and mix still need listening. Repeat with `--scene university-bar` for all seven speakers.

## The seventh paper

The university cast has [15 night class recordings](voice-review.html?scene=night-class), [114 pub recordings](voice-review.html?scene=university-bar) and [12 follow-up recordings](voice-review.html?scene=seventh-paper). The 70 new takes cover all seven speakers and run for 354.7 seconds. Their reference performances are the existing synthetic [tutor](voice-auditions/night-class/) and [regulars](voice-auditions/university-bar/).

Run `node scripts/voice-catalog.cjs`, then use `scripts/record-qwen.py --speaker "Ruth Denby" --scene seventh-paper --references docs/voice-auditions/night-class --limit 20 --output /tmp/rook-ruth-paper` in the MLX voice environment. For guests, substitute their names, the university-bar reference directory and separate output paths. Check assets/voice-takes.json for the selected seeds. The recording pass used offline Qwen3 TTS Base with the existing cast. Local transcription flagged ambiguous words. Alternate seeds and four revised lines reduced mismatches. Similar-sounding words like ferry and fairy remain a listening check. Review tone, timing and the bar mix by ear before signing off.

## Agnes and Jori Olt

[Listen to the eight recordings](voice-review.html?scene=borrowed-suit). The two independently designed Qwen3 voices use the prompts, model and seed in [borrowed-suit](voice-auditions/borrowed-suit/). The shared seed is 40556. The second takes of Agnes’s call and Jori’s turned-back ferry line kept their endings. The other six use the first take. Keep the final “it” on the line about Jori’s foot. The catalog now contains 3,344 clips.

In [the flight check](BROWSER-QA.md#a-borrowed-suit) compare the field scan with the signal on the landing apron. The same six valve times drive the pressure sounds and the trace. Check the pause after the third puff at ordinary music volume. Listen for the family call after returning from the rescue and the appropriate opening at Hearth. The automated runs check playback clocks with Chrome muted. Listen on physical speakers before signing off on the mix.

## Milo Rell at idle

The first reading of “engines cold” cut off the final consonant. The replacement in [Sunward interception](voice-review.html?scene=sunward-interception) uses Milo’s existing synthetic reference. From the repository root, use the Qwen environment and an empty output directory.

~~~sh
python scripts/record-qwen.py --references docs/voice-auditions/supporting-cast \
  --scene sunward-interception --speaker 'Milo Rell' --seed-offset 1 \
  --line 'I’ve sent it twice. Rook, I can see their launch doors open. I’m sitting here with my engines cold.' \
  --output voice-production/rell-audition
~~~

The installed take is 1843a6b5bf1650399b4a.mp3, seed 407086774. See assets/voice-takes.json for the reference hash and model revision. It measures 7.04 s. Keep the original slot of 7.27 s followed by two seconds to answer. Shear One’s recording has 309 ms below −60 dB at the start. The player hears it from 220 ms in, with 89 ms of quiet left. A mid-order save remembers the cue. Older saves seek from zero plus elapsed time. [Listen in the game mix](BROWSER-QA.md#the-sixth-fare).

## Last orders

[Oren Pell’s ten lines](voice-review.html?scene=last-orders) use his existing synthetic reference under docs/voice-auditions/supporting-cast. Export the voice catalog and run scripts/record-qwen.py with `--speaker 'Oren Pell' --scene last-orders --limit 10 --references docs/voice-auditions/supporting-cast`. Choose a fresh output directory. The first two readings of the ship name transcribed as “granite”. Oren now says “the survey ship”. The recorded cards, hashes and seeds match the revised script.

Listen for the difference between finding his mother’s track first and finding his father’s. Check the ending again after another landing. The duet uses two synthesized glass rims, each with a slight beating between the fundamental modes and a shorter overtone. The hour chimes come from the same track positions as the amber marks. They drop out of the finished duet. A player with voices off can still hear and align the two parts.

## The last cup

Review [Ward’s five takes](voice-review.html?scene=last-cup) in the mess and on the runway. The offline Qwen recording pass used Ellis Ward and scene `last-cup`. The selected family line uses `--seed-offset 14` and a spoken override of “Pell-ah’s” for “Pella’s”. Check that name and “a round” by ear. The local transcription still joined the latter and wrote the name phonetically. The other four takes matched after punctuation normalization. Confirm the change from the table voice to the injured hand, the pause before Kade interrupts, and playback from the work order.

## The last cable and the rope room

Review Ward’s [gate calls](voice-review.html?scene=little-may) and [telephone messages](voice-review.html?scene=rope-room). Both batches use the existing synthetic Ellis Ward reference. Use `--scene little-may` or `--scene rope-room` with `--speaker "Ellis Ward" --limit 3`. Offline transcription rendered the spoken range as digits and Lew as Lou. Listen for intelligibility against the bridge traffic. The two recordings you can send are Rusk’s actual third launch order and Ward’s existing passenger clue.

The telephone display decodes the selected recording in the existing audio context and keeps 192 level samples. The read head follows the playback clock. Text and controls remain available if audio is off or the browser cannot decode the strip.

## Linnet on the receiver

[Review Ward’s three flight calls](voice-review.html?scene=linnet). Use the existing synthetic Ellis Ward reference and `--scene linnet --speaker "Ellis Ward" --limit 3`. The installed opening order uses a retake with `--seed-offset 15`. The first transcription picked up an extra syllable before Elias. The repeat check matched all three lines after punctuation and case normalization. Listen in flight for the pause before the last instruction and for interference from the gate battle. These calls still need a listening review.

## The night list

[Review Ellis Ward’s seven messages](voice-review.html?scene=night-list). Ward speaks into a passenger telephone after a difficult shift. Keep the routine words clear and let the fatigue come through in the pauses. Check that Lew, Pella, Fara and Rusk sound like names and that the line about the key is easy to follow over the station music.

Run `node scripts/voice-catalog.cjs`, then use `scripts/record-qwen.py` with `--scene night-list --speaker "Ellis Ward" --limit 7` and the existing synthetic Ellis Ward reference in `docs/voice-auditions`. Use a fresh output directory. The local transcription check on the installed batch heard Lew as Lou, Fara as Farrah and threw as through. No missing phrases were found. Listen to the actual takes before giving final approval.

## The shipyard music box

[Audition the 29 lines](voice-review.html?scene=yard-bells). The speaker directions are in src/voice-bank.js. The reference takes for Evan Arlen, Fern Dey and Bren Yeo are under voice-auditions/yard-bells. Kit Linn uses the same voice as the medical launch and drying rail, in voice-auditions/supporting-cast. The clock, rigging and display actions remain playable when muted.

Export the catalog and use scripts/record-qwen.py with --scene yard-bells, --limit 20 and one --speaker per pass. Set --references to the matching directory above. Use a separate output for Kit’s two retakes with --seed-offset 14, installed as c8f8f5 and deb4ed. Compare against the checked-in recipes. Automated transcription rendered “tea” as the letter T. Check that phrase in context and listen to the balance between the three notes, the test reply and the room music. The test in audio.test.mjs checks the recorded glockenspiel pitches, steel overtones and timing without the sample bank.


## At the drying rail

[Audition 26 lines](voice-review.html?scene=laundry). Hettie March returns from the exchange over Lio’s missing stamp. Mina Sol, Kit Linn and Sefi Nall speak with the voices of the passengers recorded on the spool. Their reference files in voice-auditions/supporting-cast come from the synthetic response tracks for beds 1, 5 and 3. The testimony buttons play the installed bed mixes directly.

Export the catalog, then run `python scripts/record-qwen.py --references docs/voice-auditions/supporting-cast --scene laundry --speaker "Mina Sol" --limit 20 --output OUTPUT` for each speaker. Five retakes used seed offset 13. Their installed filenames start with 732003, 1f7b95, 583dcf, 6b589e and d7d4e9. Check the exact settings in assets/voice-takes.json. Use a separate directory to audition retakes before installation. The transcription check caught dropped words. Listen in particular for the surname Sol and Sefi’s yard directory offer over the bar music.

## Frostline infirmary and the missing stamp

[Listen to the six beds](voice-review.html?scene=ward-transfer) and [the five messages](voice-review.html?scene=ward-post). One synthetic nurse calls six people. Five answer in different voices. For Lio March listen for two pairs of knocks, a cooling pipe and the nurse's promise. Check that the stick, pipe and individual voices sound like they belong in the same room. Listen closely to Sefi Nall, Kit Linn and Lio. Automatic transcription was inconsistent on names. Performance and pronunciation still need a human listen.

1. Export with `node scripts/voice-catalog.cjs`. Check the speaker and the name on each bed before generating sound. The two parts of each cut are stored with its transcript.
2. In the local MLX voice environment run `python scripts/record-ward-roll.py OUTPUT`. This uses Qwen3 VoiceDesign for the five replies and the nurse's synthetic reference, then Base for the same nurse throughout. Keep raw audio outside the release tree. Use `--mix-only` to repeat the room edit from those takes. Check the installed durations, answer onsets and knock times against `wardTimes` and `wardKnocks` in `src/folio-evidence.js`. These are seconds on the playing clip's clock.
3. For `ward-post` use `scripts/record-qwen.py` with the supporting cast references for Hettie March and President Ivers, and the natural Rook reference for Elias. Use seed offset 17 for Hettie and Rook, zero for Ivers. Rook mentions the President's help only if she found the right cut for him at Juniper. One other message goes to the laundry. The corrected ship computer description has its own take.
4. Review the files and install each directory with `scripts/install-voice-takes.py OUTPUT --install`. Check `tests/folio-evidence.test.mjs` and run the [browser checks](BROWSER-QA.md#six-names-at-frostline). The game only needs finished MP3s.

## The night launch

[Review the twelve takes](voice-review.html?scene=night-launch). Ada uses the Resolute bridge officer’s [synthetic reference](voice-auditions/supporting-cast/resolute-bridge.json). Rook uses the natural reference in `voice-auditions/rook-natural`. Listen for continuity with the bridge alarm, the cook’s sensitivity to cutlery and the pause before Ada mentions her age. Two lines about the cook used a second take with seed offset 11. Their replacement transcripts matched. A machine check does not establish acting quality.

Export the catalog with `node scripts/voice-catalog.cjs`. Use `scripts/record-qwen.py --scene night-launch --limit 12` with separate output directories for each speaker. Use `--speaker 'Resolute bridge' --references docs/voice-auditions/supporting-cast` or `--speaker 'Elias Rook' --references docs/voice-auditions/rook-natural`. After installing reviewed takes with `scripts/install-voice-takes.py`, run `node scripts/sample-speech-motion.mjs`. The switchboard needle samples the recording envelope at the current playback time.

## The third eyelet

The three later Rook takes recall the cup, the spoon and the token rubbing. Generate missing lines only with `scripts/record-qwen.py --references docs/voice-auditions/rook-natural --scene third-eyelet --missing-only`. The reference matches the original fare line. Check seeds and hashes in assets/voice-takes.json. The installed takes were heard individually. Compare the three deliveries in context before performance sign-off.

[Listen to the fourteen lines](voice-review.html?scene=third-eyelet) from Copper Reach and the replies at Hearth. The recordings use Strider’s supporting cast reference and Rook’s natural voice. The first pass misread “arrivals counter”. The replacement passed a local transcription check. Listen to the change of speaker after the question, the stresses in “round myself” and “pencil too”, and the two readings at Hearth. Leave performance approval open until heard alongside the canteen conversation.

## A cup for the crossing

[Review the 23 recordings](voice-review.html?scene=willow-scales) for the Willow Reach market, Copper Reach meeting and Hearth ticket. Ista Dorn has a [new synthetic reference](voice-auditions/willow-scales/ista-dorn.json). Compare her younger brother’s account with her own. Check the sound of “Ista”, “never won a thing”, “hospital counted” and “fare” in context. The local transcription pass also rendered two numbers as digits. The final takes include the replacement reading of the ticket under the third weight. Playback clocks and transcription do not establish acting quality or continuity. Listen to these in both play orders before approval.

## The first turn

[Compare all 29 lines](voice-review.html?scene=fenn-flight). Nell has a [new synthetic reference](voice-auditions/fenn-flight/nell-fenn.json). Merrit uses his [original voice](voice-auditions/supporting-cast/merrit-fenn.json). The early exchanges accompany Station news, the bar and the tug settlement. The rest follow the invitation, the circuit outside the lock and the two homecomings. The cast list groups lines by speaker.

Listen for continuity with the earlier detention. Check the words “tide tables”, “lets somebody go” and “Tell Nell” especially. A local Whisper pass prompted alternate takes of five lines. Four were replaced, including the address to Nell. “Lets” was transcribed as “let” in both versions of the long ledger line. Human listening and performance review remain open.

## Two places at Verdant Reach

[Listen to the 55 installed lines](voice-review.html?scene=verdant-counter). Compare Kit before and after the inquiry, then listen to the two guests describe each table. Check Eben’s “brake handle”, the count in “a dozen”, “pudding” and the pronunciation of Hearth by ear. Machine transcripts varied between takes. Browser playback checks establish timing only.

The six original synthetic voices have [reference recordings and prompts](voice-auditions/verdant-counter). For a pickup use `scripts/record-qwen.py --scene verdant-counter --references docs/voice-auditions/verdant-counter` with the speaker and line from the catalog. Recheck the supper dialogue alongside job replies and introductions. A call from the kitchen uses the same voice as an appearance in the room.

## Night Sort

[Audition the 21 installed lines](voice-review.html?scene=night-sort). Compare Ira calling from orbit, Bess at the sorting window and Haro talking over the tap. Check “pressure trace” in flight and the quiet beat after Haro mentions the stairs. The final four takes selected for a second pass included the coal truck and the lane clearance. Automatic transcription and the in-game playback clock check wording and routing. They leave casting, emotion and the mix for human review.

For a pickup use `scripts/record-qwen.py --scene night-sort` with the exact speaker and line from the catalog. Use `--references docs/voice-auditions/night-sort` for Bess Lask, Haro Lask and Ira Noll. Lane control uses `docs/voice-auditions/supporting-cast`. Check the seed and source hashes in `assets/voice-takes.json`. The browser plays the installed MP3 files. The radio suffix on Ira’s name belongs to the ship display.

## Silver Anchor night shift

[Listen to the 74 takes](voice-review.html?scene=silver-anchor). Start with Paz and Min. Listen for “night steward” and the stress on Paz’s name, then compare his reply at his own table and at another guest’s. Min, Nel and Dev have separate performances for active, successful, failed and abandoned work. The twelve additional lines in [The early boat](CAMPAIGN-REBUILD.md#the-early-boat) include Nel’s lamp pattern and Dev’s time conversion. Compare their reactions to both payroll decisions. Human listening review is open. Speech recognition checked the script and helped identify a line to record again.

The seven synthetic voice references and seeds are in [silver-anchor](voice-auditions/silver-anchor). Qwen3 TTS VoiceDesign produced the references locally. The 1.7B Base model generated the dialogue from those references. The catalog holds the script, and the take manifest records the production settings. Run `node scripts/voice-catalog.cjs` after changing dialogue. To record one role, use `python3 scripts/record-qwen.py --scene silver-anchor --speaker "Min Rell" --references docs/voice-auditions/silver-anchor --limit 20 --output /tmp/rook-min`. Check the results before installation.

Run `AMBER_PILOT=/path/to/Cortez-to-Curacao-berth.json node scripts/play-driver.mjs --scenario scripts/play/anchor-night-voices.mjs --output /tmp/rook-night` with either return from Hearth. It checks real playback times, the change of speaker, Stop, Replay, unchanged save data and leaving the table.

## Sable and Cedar shifts

**The night cylinder.** [Listen to 15 recordings](voice-review.html?scene=night-cylinder) alongside [the siblings’ first exchange](voice-review.html?scene=through-the-floor). Uli has eleven lines and Edda has four. The first closing-time take had audible hiss. The installed version uses seed offset 42. All lines received a listening pass. Check the pace of Uli’s request to take the cylinder to Edda, the dry delivery of “collect” and the brightness of Edda’s question about the class in the actual bar mix. Final performance review remains open.

Rebuild the script with `node scripts/voice-catalog.cjs`. Use the local Qwen3 TTS 1.7B Base recorder in the voice environment. Run once per sibling with a fresh candidate directory and the original synthetic references.

```sh
python scripts/record-qwen.py --scene night-cylinder --speaker 'Uli Sorn' --limit 18 --references docs/voice-auditions/through-the-floor --output /tmp/rook-uli-candidates
python scripts/record-qwen.py --scene night-cylinder --speaker 'Edda Sorn' --limit 18 --references docs/voice-auditions/through-the-floor --output /tmp/rook-edda-candidates
```

Listen to the candidates in scene order. Install approved takes with `python scripts/install-voice-takes.py DIRECTORY --install`. Keep the individual pins, spoons and rail in the game audio engine so each note follows the player’s settings.

**Listening pass for Two more winters.** All 18 shipped clips were reviewed in dialogue order. Orla carries the same voice from the waiting list to the blister. There is a sharp change of pace at “There’s a join.” Check that transition against her quieter line about the glasses. Uli’s slower second sentence about the spoon helps the family connection land. His choice between the two uses of the brass has several audible breaths. Listen for a light bump just before “Twelve places at the bench” in `5fb63104250f2d1f938f.mp3` before signing off. Ren’s attack on “Sound metal” is noticeably stronger than her later remarks. Compare all three speakers at normal bar volume with music and effects. The private flight tests check which recording plays. Acting and mix still need player review.

The [six guest voices](voice-auditions/anchor-guests) cover Lei Imro, Ani Berit, Orla Pesk, Yves Tann, Sol Kemble and Ren Birke. Compare the [52 bar takes](voice-review.html?scene=anchor-guests) with [18 wedding band lines](voice-review.html?scene=cedar-winter). Orla and Ren use the same synthetic references across both scenes. Uli keeps his Through the Floor voice. Check that Orla sounds like the same person when she gets the news about her daughter. Listen for the change in Yves’s tone on a second approach.

Rebuild the script with `node scripts/voice-catalog.cjs`. Use the local Qwen3 TTS Base recorder with `--scene anchor-guests --speaker "Orla Pesk" --references docs/voice-auditions/anchor-guests` and a fresh candidate folder. Repeat with `--scene cedar-winter` for her family story. Use the existing anchor-shifts references for the returning four regulars. Automated transcription checks pronunciation and omissions imperfectly. Human review of timing and performances remains open.

[The borrowed coat](voice-review.html?scene=borrowed-coat) has 30 recorded lines for San Orel and Jen Mota. [The third case](voice-review.html?scene=third-case) has 29 for Padra Noell and Fen Osei. The four [voice references](voice-auditions/anchor-shifts) are synthetic. Use the room and badge dialogue in the catalog exporter and pass the matching scene and speaker to the offline recorder. The takes include a pronunciation override for Vika in Padra’s summons. Check that Fen and Vika are distinguishable and that Jen’s technical explanation sounds natural. Transcript checks cannot establish acting quality.

Run `AMBER_PILOT=/path/to/survey.json node scripts/play-driver.mjs --scenario scripts/play/anchor-voices.mjs --output /tmp/rook-jen` with the private compiled driver. Repeat with each strip choice, San’s badge.json, Fen’s witness.json and the post-recovery berth before speaking to Padra. The muted check waits for each real playhead, interrupts and replays the conversation and compares money, standing, the shift, pilot log and history before the next action. Keep all saves local.

## First water

[Listen to the twelve takes](voice-review.html?scene=first-water) for Ora Pell and Tavi Sess. Ora runs freight at Slate Anchor. She is telling a stranger something she would usually keep to herself. Tavi should sound like an instructor making time for a visitor after class. Listen for the change from embarrassment to curiosity when Ora asks about the age limit, the pronunciation of Northwake and the space between Tavi’s story about his oldest pupil and the rental offer. The initial transcript pass recovered the words with homophones including “or” for “ore” and “to” for “two”. Acting and pronunciation need listening review.

The synthetic reference recordings and prompts live in [first-water](voice-auditions/first-water). The source of the captions is `swimLines` in [first-water.js](../src/first-water.js). To record new lines, run the catalog exporter, then use the Qwen recorder with `--scene first-water --references docs/voice-auditions/first-water --output voice-production/first-water --limit 20` once for each speaker.

Use a checkpoint from the [freight route](CAMPAIGN-REBUILD.md#replaying-the-trades) with `AMBER_PILOT=/path/to/friendly.json node scripts/play-driver.mjs --scenario scripts/play/first-water-voices.mjs --output /tmp/ora`. Repeat from the school route’s `indigo.json` in a different directory for Tavi. The muted driver checks the actual playhead of each clip in the conversation, interrupts the first, verifies Replay, exits and checks that trading and school state did not change.

## Quiet Hollow bar cast

The `quiet-hollow-bar` catalog is built from the actual resident roster, each person's rumor assignments and their available replies. The eight named reference performances are in `docs/voice-auditions/supporting-cast`. For a new line, regenerate the catalog, record against that person's reference, check the spoken words against the caption, and install the reviewed batch. The browser reads the shipped MP3s. The media check opens the compiled game, talks to people at their actual tables and verifies the correct files play in order. [Room check and samples](QUIET-HOLLOW-BAR.md)

```sh
node scripts/voice-catalog.cjs
python3 scripts/record-qwen.py --speaker 'Tomas Rell' --scene quiet-hollow-bar --missing-only --limit 100 --references docs/voice-auditions/supporting-cast --output voice-production/quiet-hollow
python3 scripts/install-voice-takes.py voice-production/quiet-hollow --install
```

## Prison approach radio

Search the cast review for “check your course” to hear Kade’s 4.16 s call to return to the beacon lane. Search for “take the visitors’ berth” to hear Ward’s 3.36 s docking instruction. Both are shipped MP3s. The Kade take uses the conversational reference in `docs/voice-auditions/kade-natural`. Ward uses the same reference as his Foundry convoy lines in `docs/voice-auditions`. The installed bank has 2,547 recordings. The browser build serves these files directly. [Cast review](voice-review.html)

## Reproducing the ship computer's arrival calls

The `system-arrival` scene lists the 49 destination names and the Frostline ice advisory. Generate the catalog, then run the recorder with the existing Ship computer reference. The catalog key uses the saved system ID and the recording uses the displayed name. Open `docs/voice-review.html` and search for the name heard in the cockpit. Installing a take refreshes that page locally. The Pages build also generates its own copy.

```sh
node scripts/voice-catalog.cjs
python3 scripts/record-qwen.py --speaker 'Ship computer' --scene system-arrival --limit 50 --output voice-production/system-arrival
```

For another performance of a single line, pass the canonical `--line` and `--seed-offset 1`. A name that needs a pronunciation guide can use `--spoken-text` on that one line. The recording recipe retains the actual model input and the pilot still sees the name from the chart. Listen for the final consonant where a name meets “system”, and check the pause on each side of the destination. Four Winds and Hollow Dusk use alternate takes. Sunward and Drift-31 have excess trailing silence trimmed. The ship computer's Frostline visibility advisory lasts 3.12 seconds, which lets it finish before the destination call.

`assets/voice-catalog.json` is the dialogue recording list, with canonical keys, renamed spoken text, and character profiles. Regenerate after dialogue changes:

```sh
node scripts/voice-catalog.cjs
```

The runtime plays `VoiceBank.clips[speaker + '\n' + line]` first. Playback is recorded-only by default: an absent or failed take leaves captions available without synthesized speech. Options → Device voice fallback enables browser speech explicitly. Preserve the canonical key when replacing a take. Speech is enabled by default for new preferences; existing players can enable **Options → Voiced radio**. Captions stay available without speech support.

Create local preview recordings on macOS with the installed `say` voices and FFmpeg:

```sh
python3 scripts/record-voices.py --limit 254
```

This preserves existing takes. Files are named by the first 20 hex characters of SHA-256 of their canonical key and encoded as MP3 at 96 kb/s. `src/voice-clips.js` is regenerated from available files.

## Breeze TTS 2 candidates

Use the [official inference instructions](https://github.com/breezeblue-ai/breeze-tts) to run the API on a compatible Linux/CUDA machine. The official runtime is not installed on this ARM Mac. The model weights and self-hosted outputs have research/noncommercial licensing; review the upstream license before commercial distribution. The Python source license alone does not license the model or recordings for commercial use.

Inspect the cast directions without installing a model:

```sh
python3 scripts/record-breeze.py --dry-run --limit 254
```

Once the official API is running, generate a small audition batch (FFmpeg must be installed on the recording machine):

```sh
python3 scripts/record-breeze.py --server http://127.0.0.1:7860 --speaker 'Elias Rook' --limit 4
```

The tool designs a reference voice for each canonical character, then clones that reference with its exact transcript for consistent subsequent lines. `voice-production/` contains reference WAVs, candidate WAV/MP3 files and `takes.json` with model, seed and direction provenance. The folder is ignored by Git. Re-running skips completed candidates with matching recipes. Review references before recording all 254 lines; to redesign a voice, change its direction in `src/voice-bank.js`, regenerate the catalog, and use a fresh output directory.

Candidates are deliberately separate from shipped previews. After listening, copy only accepted MP3 files into `assets/voices/` and merge their entries from `takes.json` into `assets/voice-takes.json`. Rebuild the clip manifest without generating preview recordings:

```sh
python3 scripts/record-voices.py --limit 0
npm test
npm run build
```

The preview recorder preserves takes whose metadata identifies a production engine. Keep the canonical key and hashed filename unchanged. Do not bundle the inference environment or checkpoint with the site: GitHub Pages serves the finished MP3 files without a runtime TTS server. The initial Qwen3 bank replaced 254 system-voice previews across 24 identities. Later campaign and free-flight recording sessions expanded the cast. The shipped [clip manifest](../src/voice-clips.js) and [production ledger](../assets/voice-takes.json) list the current performances. Transport tests use mocked PCM. Audition exported takes and the live radio mix to judge the performance.

When enabled, browser speech uses each character's preferred voice when available, otherwise a stable selection from the available English voices. Distinct voices depend on the device's installed voice inventory.

Suggested direction: Rook is thoughtful and understated; Kade is clear and decisive; Ward is measured and reassuring; the ship computer is neutral and brisk. Review pronunciation, line endings, clipping, and caption timing. Skip/Next/pause must cancel the previous line without leaving music ducked.

## Qwen3 cast auditions on Apple Silicon

The former system voices are retained only in audition comparisons. `scripts/audition-voices.py` generates four **candidate** voices locally with Qwen3-TTS VoiceDesign and builds an HTML comparison against the corresponding shipped preview recordings. It does not replace game assets or call a paid service.

```sh
uv venv --python 3.12 /tmp/rook-voice-env
uv pip install --python /tmp/rook-voice-env/bin/python mlx-audio==0.6.9 soundfile==0.14.0
HF_HOME=/tmp/rook-hf-cache /tmp/rook-voice-env/bin/python scripts/audition-voices.py
```

The first run downloads the [MLX Qwen3-TTS VoiceDesign model](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit). Outputs go to the ignored `voice-production/qwen-audition/` directory: WAV masters, loudness-normalized MP3s, per-take text/direction/seed metadata and `index.html` for comparison. `--dry-run` prints the recording plan without loading the model.

Audition acting, pronunciation and pacing before selecting references for the full cast. VoiceDesign auditions alone do not guarantee identity consistency across hundreds of lines; production should reuse chosen reference recordings with a compatible Base voice-cloning model. The model and inference environment remain outside the GitHub Pages build. Only finished audio files belong in the deployed game.

Four generated auditions and their preview counterparts are checked in under [voice-auditions/index.html](voice-auditions/index.html). Candidate durations are 4.8–6.96 seconds at 24 kHz; samples are finite and the WAV masters do not clip. These checks establish valid audio files, not good acting or correct pronunciation. The initial audition samples remain available for comparison; the expansion branch now uses reference-based Qwen3 recordings for the four auditioned identities.

### Reference-based recording

`scripts/record-qwen.py` uses a matching character audition plus its exact transcript with Qwen3's Base model. Generate a small consistency test before recording a full character:

```sh
python3 scripts/record-qwen.py --speaker Rook --limit 3 --dry-run
HF_HOME=/tmp/rook-hf-cache /tmp/rook-voice-env/bin/python scripts/record-qwen.py --speaker Rook --limit 3
```

Candidates stay in `voice-production/qwen-recordings/`, separate from the shipped game. The generated comparison page contains each line; `takes.json` records the Base model revision, seed, reference audio hash and transcript. Re-running resumes completed matching recipes. Use a separate `--output` folder for each character's review page. A character must have a matching audition MP3 and JSON in `--references` before recording starts; there is no silent substitution with another actor. After selecting a cast, larger `--limit` values record all matching catalog lines. Audio-quality review remains necessary before installing takes.

The first successful reference-based batch is available at [Rook consistency audition](voice-auditions/rook-consistency/index.html): three complete lines (7.04, 4.0 and 2.8 seconds) generated from the same synthetic Rook reference. Base-model revision and reference hashes accompany the clips. WAV masters passed finite-sample and peak checks; listening review is still required. Short and canonical character names select identical dialogue sets.

### Measuring takes

`scripts/check-voice-takes.py` measures a batch and lists the takes that need another look. It checks the words with two Whisper models, silence at each end, pauses, loudness, peaks, pace, pitch and distance from the reference voice. Add faster-whisper to the voice environment.

```sh
uv pip install --python /tmp/rook-voice-env/bin/python faster-whisper
/tmp/rook-voice-env/bin/python scripts/check-voice-takes.py jobs.json measurements.json
```

The job format and the thresholds are at the top of the script. Homophones and names are reported as differences, so read each one. When a tail runs past 0.35 s, trim it to 0.2 s and record `trim_tail_seconds`. When a voice runs to the last sample, add a 10 ms fade and 100 ms of silence, recorded as `fade_tail_seconds` and `pad_tail_seconds`. Apply both to the WAV before loudness normalization.

### Validating and installing takes

```sh
python3 scripts/install-voice-takes.py voice-production/cast-bank/elias-rook
python3 scripts/install-voice-takes.py voice-production/cast-bank/elias-rook --install
```

The first command validates the whole batch and prints its plan without changing the game. Installation checks each hashed dialogue key, canonical speaker, current spoken text, engine metadata and playable duration before copying any files. It updates both take provenance and the clip manifest. The original recordings remain recoverable from Git; replacement audio is a reversible development change, not evidence of completed listening review. Run the game tests and static build after installation.

The full four-character batch is installed on the expansion branch: 24 Rook, 61 Kade, 16 Ward and 3 ship-computer takes. [Review all installed takes](voice-review.html). Every imported file passed identity/text matching, playable-duration and basic pacing checks. Acting, pronunciation, consistency and in-game timing still require listening review; these recordings are provisional.

Supporting cast references are available in [supporting-cast/index.html](voice-auditions/supporting-cast/index.html). Twenty additional identities have distinct voice directions, seeds and reusable synthetic recordings. Use `--references docs/voice-auditions/supporting-cast` when recording those roles. Their 150 catalog lines are now generated and installed alongside the 104 principal-cast recordings, completing all 254 current catalog entries. All imported recordings passed speaker/text matching, playable-duration and basic pacing checks. Listening approval remains pending; full catalog coverage does not establish performance quality.

`node scripts/voice-review.cjs` rebuilds the installed-bank listening page and reports reference-based, preview and missing clip counts directly from catalog/provenance files. The page supports character/dialogue search and pauses the previous clip when another starts.

### Alternate conversational casting

New same-line comparisons are available for [Rook](voice-auditions/rook-natural/index.html) and [Kade](voice-auditions/kade-natural/index.html). Each page pairs a newly directed candidate with the installed recording. These are auditions, not approved replacements. Compare natural phrasing, pronunciation, emotional credibility and distracting breaths before using either reference for a whole character.

The audition tool accepts `--direction` with exactly one `--speaker`, plus `--seed` for reproducible alternate casting. Use a separate `--output` directory for each candidate to retain earlier comparisons. The JSON beside each clip records the actual direction, seed, text and model. For example:

```sh
HF_HOME=/tmp/rook-hf-cache /tmp/rook-voice-env/bin/python scripts/audition-voices.py \
  --speaker 'Elias Rook' --seed 112 \
  --direction 'Natural conversational American English, understated emotion, connected phrases.' \
  --output voice-production/rook-alternate
```

VoiceDesign supports natural-language performance directions ([upstream implementation](https://github.com/QwenLM/Qwen3-TTS/blob/main/qwen_tts/inference/qwen3_tts_model.py)); a different instruction or seed is a casting experiment, not evidence that the result sounds better.

## Hearth and Foundry performances

The current recording catalog contains 575 installed MP3s across 36 identities. The Hearth meetings use 18 takes for the two conversations and two further Kade takes for the Chapter 2 callbacks. Rook and Kade use their conversational audition references for these scenes. Search the listening page for the bartender, equipment clerk, Alder, Iona, or Kestrel Four to hear the five additional voices. Cinder 19, Slate Lead and Linden Lead have separate recorded voices for the second sortie. The return flight uses nine additional takes from Ward, Rook and Kade, including the order to leave the depot. The three supporting patrol voices’ references and exact transcripts are in `docs/voice-auditions/supporting-cast/`.

Use `--scene hearth` with the Qwen recorder to select the recruitment dialogue and its callbacks. Add `--missing-only` to record newly cataloged lines while preserving existing performances. Runtime radio lines outside the catalog still need recording. Speech-recognition checks cover wording, while acting and timing require listening in game.

The Ashby briefing, both possible questions for Lonner, the equipment clerk’s account, the gate check and Kade’s handoff use 29 further takes from the existing cast. The pilot can pause a conversation at the concourse and resume at the same line.

The Brasswater pursuit adds ten radio takes. Soren Ashby has a separate voice for the escape, final turn and pod beacon. Ward uses the names shown on the map for the field and Verdant Reach.

The outer customs watch and Verdant Reach defense add sixteen takes. Merrit Fenn has his own [synthetic casting reference](voice-auditions/supporting-cast/merrit-fenn.mp3). Ward, Rook, Kade and the lane controller use their existing voices. The radio identifies the civilian only after he gives his name.


The prisoner transport uses 27 additional recordings for Ashby, Rook, Ward, Kade, Slate Lead and lane control. These cover the artifact conversation, beacon check, change of berth, patrol scramble, ship identification and medical transfer. The MP3s play directly from GitHub Pages.

The return to Hearth and Copper Reach adds 35 takes, including a new voice for freight engineer Milo Rell and a separate Meridian Wire newsreader. Rook has two recorded accounts of the gate interception. His account depends on whether the lighter survives. The new synthetic cast references are under `docs/voice-auditions/supporting-cast/`.

The Sable Passage sortie adds 31 performances for Alder, Iona, Kade, Linden Lead, lane control and Rook. One earlier generic escort line left the catalog. The arrival desk includes a different captain’s account if Iona’s transport is lost. Rook can listen or supply evidence from an actual cargo scan. His choice selects Kade’s departure call.

The return to Copper Reach and Pale Reach relief add 43 Qwen3 takes and replace three earlier generic objective calls. The captain’s table and the squadron channels use the same Strider reference. The relief debrief has separate takes for fleet losses and the two answers Rook can give to the commission. Kade also has a different account if Rook breaks the hail by firing.

The opening of *Out of Concord* adds 69 Qwen3 takes for the Hearth apron, the orbital blockade, the escape through Cresset and Van Esch’s laboratory. Kez Marr uses the existing Haven survivor reference. The officer uses the naval interceptor reference. The speakers’ displayed names change with the scene; their recorded voices keep the same references. The two questions about Kez’s delivery lead to separate recorded replies in the lab.


The Beckford sortie, Wayfarer refuge and Greyhaven reunion add 49 Qwen3 recordings. Four lines from the previous escort and ending left the active catalog. Mair Vale (production identity `Mair Bell`) and Writ Seven each have a new synthetic reference under `docs/voice-auditions/supporting-cast/`. Mair has separate takes for a full return and lost wingmates. Tobin’s question has two player replies, with a further Rook recording if the player recovered Beckford’s log. The active catalog contains 620 recorded lines across 38 identities.

*Searching for Quill* adds 87 prerecorded Qwen3 lines. Voss and Hanne Voll use new synthetic reference performances under `docs/voice-auditions/supporting-cast/`. The bar interview has separate recordings for the freight docket and Senet’s testimony, with a later Kade reply for each. Senet’s excavation conversation also has alternate takes based on what Rook brought from Hearth. The active catalog now has 698 installed recordings across 40 identities.

## Hollis’s Wager and Bellwether Mine

This chapter has 89 prerecorded Qwen3 dialogue and radio lines. The bartender and lane control call the race, Hollis recalls the question Rook asked him, and Quill has separate responses for the field print and the lift receipt. His party also has recordings for an escort lost on the return to Greyhaven. Orla Pike and the Directorate examiner have reusable synthetic references in the supporting cast. Their local audition files contain the same speaker references used for offline recording.

The installed catalog contains 778 lines across 42 identities at this revision. The browser fetches the finished MP3 for the selected line. The dialogue review page groups the original text, spoken display names and audio by speaker. A successful decode checks file integrity. Performance, timing against the action and pronunciation still require listening.

The Greenwater equipment release adds 13 prerecorded ship-computer recovery reports, one for each catalogued artifact. Four additional takes cover the boarding demand, Orla Pike’s refusal, the order to fire and Quill’s report when multiple escorts are lost. The active bank contains 795 lines across 42 identities. Recover the Transit Plate near the Bellwether ore tip to hear the report about the pilot’s corrections on the brass dial.

## Greyhaven departure and homecomings

Krell’s Refuge has 95 prerecorded exchanges, including alternate answers and optional return visits. The reference voices cover Rook, Kade, Tobin, Quill, Senet, Ingrid (the relay operator, recorded as Bartender), Krell, Hasumi, Shear One and the Directorate examiner. The installed catalog contains 881 recordings across 42 identities. Rook and Kade use the conversational references from the Greyhaven reunion. The browser plays the delivered MP3s.

For a listening pass, compare Tobin’s two blockade replies, Quill asking Ingrid about the message to his father, and Quill’s account after the spool reaches Verdant Gate. Search their lines on the [installed voice review page](voice-review.html).

## Quiet Landing night shift

The Glass Heron adds 73 recorded character lines across the station meetings, raid, convoy and return visits. Sumi Hara has her own synthetic reference. Listen to her account of Masu and Iri alongside the corresponding visit at the coat pegs. The ship computer also has a recording for the Night Watch Punch discovery. The active catalog now covers 946 lines across 43 identities. [Installed takes](voice-review.html)

## The governor’s retreat

Governor Takase and Aki Noda each have an original synthetic reference. The sortie and its station scenes have 80 prerecorded lines. Another eight lines cover the coat pegs after Onda’s death and the supper visit with Sumi. The active catalog contains 1,025 recordings across 45 identities. [Installed takes](voice-review.html)

Listen to Onda’s private briefing in game, then compare the governor asking about Onda’s father with Sumi’s account for the night shift. The briefing’s ten clips played to completion in Chrome at their native speed. The remaining performances still need a listening review.

## The Directorate extraction

Greta Vahl, Marta Seifert and Anja Reiss have distinct synthetic voices. The extraction adds 95 prerecorded lines across the rooms, radio traffic, alternate outcomes and return visits. A separate recording covers the Ilex counterfoil. The Chapter Ten catalog contained 1,111 recordings across 48 identities. The market conversation played at native speed in Chrome, including Hasumi’s call carried over from the flight and Greta’s response when Rook withdrew his hand. [Listen to the cast](voice-review.html)

## The presidential rescue

Chapter Eleven has 80 prerecorded dialogue lines for the carrier, the Badlands, the prison visit and the return flight. Chancellor Vey has a [new reference take](voice-auditions/supporting-cast/chancellor-vey.mp3). The ship computer has a separate discovery reading for the Ward Transfer Spool. The installed catalog now contains 1,182 lines across 49 identities. A Chrome audio run played all 16 lines of the infirmary scene at native speed and checked each caption against the active line. [Review the installed recordings](voice-review.html)

Chapter Twelve adds 66 prerecorded lines for the carrier conversation, the aperture countdown, the lair sortie, von Kessel’s arrival, the runway and the Folio laboratory. They replace ten prototype cues. The catalog contains 1,238 recordings across 49 identities. The lab has alternate recordings for the field print and the ward tape.

In Chrome, the 16-line ward-tape branch of the laboratory scene played at native speed in 140 seconds. Every clip ended with the matching caption displayed and the final line unlocked the next chapter.

The Juniper Beacon evacuation adds 40 prerecorded cues for the offer, orbital engagement, recall, core fitting, convoy and carrier briefing. They replace five prototype cues and bring the installed catalog to 1,273 recordings. Rook’s line on the apron changes with the evidence he chose in the previous chapter.

A real-time Chrome pass played each of the six runway recordings on the ward-recording branch at native speed and checked the displayed caption. The scene took 43 seconds and advanced to the lighter escort after the player secured the core.


The sphere assault and Hearth reunion add 49 prerecorded lines and retire eight prototype cues. Petra Ilan introduces the civilian delegation in the closing scene. Both responses to Orrel’s offer have recorded replies. A Chrome playback check followed the deferred-offer branch through all 17 reunion lines at native speed in 146 seconds. The installed bank contains 1,314 lines across 50 identities. [Petra’s reference take](voice-auditions/supporting-cast/petra-ilan.mp3)

Lane Control now clears the player onto the blue approach lights at system gates. The ship computer calls the shear condition at natural jump holes. Both use their existing Qwen3 cast references, bringing the installed catalog to 1,316 recordings.


The Survey and Recon sweep assignments add ten prerecorded Lane Control takes. They cover the six flight stages, two optional dispatcher replies and two delivery receipts. The catalog scene is `field-survey`; the reference lives in `docs/voice-auditions/supporting-cast`. That release contained 1,326 recordings across 50 identities.

Bounty contracts add six Qwen3 takes from the Lane Control reference. The `bounty` catalog scene covers departure, initial contact, the second fix, an inbound pair, the return warning and field payment. That release contained 1,332 recordings across 50 identities.

The freight recovery assignments add fourteen prerecorded Qwen3 lines. Lane Control has eight flight and receiving calls. Merrit Fenn, Orla Pike and Voss each have a distress recording and a receiving-desk reply. Search the listening page for the scene `freight-recovery`. That release contained 1,346 recordings across 50 identities.

Board escorts add eleven prerecorded Qwen3 lines under the catalog scene `board-escort`. Lane Control handles muster, recall, inspection and clearance. Merrit Fenn voices coupling, the ambush, regrouping, a requested hold, the clinic berth, the pursuit and receipt at the dock. That release contained 1,357 recordings across 50 identities.

The three courier jobs add sixteen prerecorded Qwen3 lines under `board-courier`. Voss explains the missing pay, Merrit Fenn gives the witness instructions and Orla Pike handles the medical sailing. Lane Control covers pickup and the field checks. The cast also recorded the two witness replies, three receiving conversations and both failures. That release contained 1,373 recordings across 50 identities.

The installation strike jobs add seventeen prerecorded Qwen3 takes under `board-strike`. Merrit Fenn handles the shift evacuation. Lane Control handles the listening buoy, gun screen, bomber and clearance, with separate calls for surviving fighters and clear space. Voss voices archive release, custody and the signed receipt. Offline transcription checked all seventeen takes. The installed catalog contains 1,390 recordings across 50 identities.

The Foundry campaign rendezvous adds 13 recorded calls under `depot-rendezvous`. Ellis Ward directs the search, Slate Lead reports from the east cut, and Kiln Lead brings the torpedo pair around Foundry. The recording references include Kiln Lead in the supporting cast. All thirteen clips decoded and produced English transcripts offline. Review the pronunciation of “Kiln” and Slate’s “They’ve turned” in the listening page. The installed catalog contains 1,440 recordings across 51 identities.

Cinder 19, Ellis Ward and Kestrel Four have three additional patrol recordings. The captain explains the prisoner's signal, Ward releases the formation on sighting the lamp, and Kestrel identifies herself as she crosses the towers. An offline transcription recovered all three lines, including a “brake” homophone in Ward’s instruction to break formation. The catalog contains 1,443 recordings across 51 identities.

The Hearth departure adds 14 recordings for Ward, Rook and the Vigilant controller. Record both versions of Rook’s answer about Lonner. Only the version corresponding to the pilot’s conversation on the apron plays. All 14 takes passed an offline transcription check. Listening for performance, mix and spacing during an uninterrupted flight remains open. The catalog now contains 1,457 recordings across 51 identities.

The Red Mesa watch adds 11 Qwen3 recordings for Ward, Kade and Merrit Fenn. They cover the gate rendezvous, the missing-pilot reminder, the inbound convoy, Ward’s alternate scan and the testimony about the crate seal. All 11 passed an offline English transcription check. The catalog now contains 1,468 recordings across 51 identities.

The Verdant Reach relief flight adds thirteen recordings for Ward, Elias Rook and lane control. The station reports from its upper deck during the attack. Afterward, the tug deckhand waits to hear if Rook can see her beacon. An offline English transcription check covered all thirteen clips. The catalog contains 1,481 recordings across 51 identities. A human listening pass in combat remains open.

The Brasswater transfer adds eleven takes for Kade, Ward, Rook and Slate Lead. The radio carries the distress follow-up, formation approach, suspect description and orders to secure the cargo. A pilot who reloads during a call hears the current line again before the next queued speaker. Offline transcription covered all eleven recordings. The catalog contains 1,492 recordings across 51 identities.

The twelve recordings in the `ashby-recovery` scene cover Ward’s disruptor, the flight to the hole, Ashby’s surrender offer and pressure warnings, and Slate’s release. The cast is Ellis Ward, Elias Rook, Slate Lead and Soren Ashby. This brings the bank to 1,504 recordings across 51 identities. A wall-clock Chrome flight exercised prerecorded playback during the chase. An offline transcription pass covered all twelve takes. Human listening review remains open.

The eight recordings catalogued under `meridian-homebound` cover Ward’s navigation calls, Rook and Ward discussing the relic trade, Kade’s custody inquiry and the Vigilant’s challenge and clearance after the gate.

The four `juniper-escort` recordings cover the Juniper station controller’s order, Ward’s recollection of the closed range, and Rook asking how Ashby’s family will find him.

The academy pursuit adds separate Larch Four and Larch Five voices. Their cover and breakaway calls reuse the synthetic references in the supporting cast directory. Ward reports their individual losses. The radio queue remembers the current line across lane changes and save reloads. The lab releases docking clearance after Van Esch finishes his recording. [Cast references](voice-auditions/supporting-cast/index.html) · [Installed recordings](voice-review.html)


### Golden Anchor excavation and evacuation

The three rooms add eighteen Qwen3 recordings shared by Kade, Elias Rook, Mara Senet and field technician Nell Ives. Nell’s original synthetic VoiceDesign reference and its direction are under `docs/voice-auditions/supporting-cast/nell-ives` with MP3 and JSON extensions. Her first report is the reference line. Further takes use the same reference through the Qwen3 base model. The shipped bank contains 1,700 recordings across 55 identities.


Nine more recorded lines cover the route out of Golden Anchor, the five-kilometre ice warning, the radar check and Senet’s final docking call. Kade, Rook and Senet use their established references. The completed evacuation flight plays fourteen recordings. This brings the installed bank to 1,709 clips across 55 identities.


### Wick Sound and the two defectors

Twenty new recordings cover Kade’s station warning, the three-kilometre recall, Senet’s passage through the ice and the two pilots’ offer at Amber Crossing. Kade uses her conversational reference. Senet and Voll use their supporting-cast references. Rook’s earlier account of Van Esch now plays when Senet asks how the stone reached him. A browser pilot played all 25 calls on the main route to their recorded ends. The optional distance warning has its own take. The recording bank contains 1,729 clips across 55 identities.

## Margravine blockade

Ten new local Qwen3 performances cover the plan, first sight of the battleship, examiner’s demands and distress calls, relief wing and optional 3 km recall. Senet, Voll and the examiner use their supporting-cast references. Kade uses her conversational reference. The approach and battle use eleven required radio turns including Voll’s established torpedo order and exit clearance. The voice bank contains 1,739 prerecorded clips for 55 identities.

## Greyhaven homecoming

Eight new flight recordings join Voll’s existing surrender call. Sixteen new workshop performances join five existing lines for Senet’s return to Tobin. The source dialogue informed the changes in speaker, the route to the shop and the parting joke. The words and character histories belong to Rook Meridian. A browser run played the nine flight calls and all 21 shop turns to their media endings with device speech disabled. The bank now contains 1,763 recordings across 55 identities.

### Wager refusal and return visit

Four new Qwen3 recordings give Rook his refusal and the bartender, Rook and Hollis their return exchange. Hollis’s existing reply closes the refusal. In Chrome, all five clips reached their media endings at normal speed with device speech disabled. These additions bring the bank to 1,767 recordings across 55 identities.

### Final assault wing reports

The exterior and city battles use six individual Nami Kade calls for Amber, Kiln and Lantern. Amber Two uses the existing recording from over the ice. The other five use the Kade natural reference and the same Qwen3 Base revision as her finale dialogue. On the listening page, open Nami Kade and search the wing name. The reference, text, model revision and seed for each take are in the installed voice metadata. The game fetches the local MP3 when the call reaches the front of the flight radio queue. [Installed recordings](voice-review.html) · [Kade reference](voice-auditions/kade-natural/nami-kade.mp3)

## The sphere gate film

The 86.5-second film has three stereo stems. The voice track contains 22 original English performances from Ward, Kade, Orrel, Rook and von Kessel. Each enters on the corresponding dialogue start in the original scene. Two separate Orrel takes span the break in his watch order at 55.062 and 57.092 seconds. The on-screen caption uses the same cue table and remains available with voices muted. The encoded voice, score and effects can each seek directly to the saved film time. [Original sound events](https://github.com/TheStarport/freelancer-dethorned/blob/fccdd7c70e9476557f3a39215a98e5fcc1343447/RELEASE/SCRIPTS/STORY/m13_hypergate_scene.thn#L7037-L11837)

The score opens with cello and viola. A two-note harp call passes into horn as the gate opens and returns on harp as the flight heads home. The stems use Meridian’s recorded chamber instruments, seeded engine motion, and the game’s torpedo and hull breakup recordings. The launch begins at 29.187 seconds, the impact at 30.716, and the energy discharges at 31.280 and 33.155. The passing ships enter at 38.312, and a second hull breaks at 48.593. [Instrument and foley credits](../assets/audio/CREDITS.md)

Run the following in the offline Qwen recording environment with the Base model cached and FFmpeg installed. The first command records and mixes the five existing cast references. Omitting `--record` remixes the saved takes alone. The generated performance manifest identifies each model revision, seed, reference and encoded take digest.

```sh
python scripts/render-sphere-film-sound.py --record --takes voice-production/sphere-gate-film
node --test tests/sphere-film-sound.test.mjs tests/audio.test.mjs
```

### The pump register

Two Qwen3 takes use the synthetic Voss reference in `docs/voice-auditions/supporting-cast`. Search the cast review for “first number on the pay sheet” (9.20 s) and “brass in the cash drawer” (8.16 s). The first plays when the courier tracker connects to the earlier night shift. The second belongs only to the court decision with Voss’s evidence. Both use seed offset zero. To audition a replacement for either, run the recorder with `--speaker Voss --scene board-prisoner --references docs/voice-auditions/supporting-cast`, a fresh output directory and `--line` followed by the exact caption in `arrestTalk`. Compare it with the existing clip before installing.

## Through the floor

[Review Edda and Uli Sorn](voice-review.html?scene=through-the-floor) against the [two synthetic reference performances](voice-auditions/through-the-floor). Try the two adult siblings back to back. Edda should sound like she knows the answer already. Uli should have to think for a moment before the answer comes back. Listen for Aster, Cedar Anchor, Uli, the pause after the childhood memory and the delivery of the two short answers. Automated transcription initially confused the adjoining station and system names. Edda now mentions Aster first and the station later in the sentence. A muted check covers the sequence and interruptions. Acting still needs human review.

Run scripts/voice-catalog.cjs and use scripts/record-qwen.py once per speaker with `--scene through-the-floor --references docs/voice-auditions/through-the-floor --limit 12`. Use scripts/play/tank-shift.mjs on a first visit to each room. The ten rotating guests currently have written dialogue.

## Corrected story lines

Seven corrected lines, three new story lines and three radio calls for the Azure Coast patrol were recorded with `scripts/record-qwen.py --line`. Hasumi and Orrel use `docs/voice-auditions/supporting-cast`, Rook uses `rook-natural` and Kade uses `kade-natural`. Rook's lines about the river gravel and the bent rung use `--seed-offset 13`, because the first takes blurred a few words. Hasumi's “This passport is Crown League” uses offset 71 and the spoken spelling “This passport is Crown-League, in another name... They still admit”, because earlier takes sounded like “crowned”. The rest use offset zero.

Three calls from the print flight still said “Ena” after the script changed to “Rika”. They were recorded again from the same Ira Voigt and Anja Reiss references. `tests/voice-production.test.mjs` now fails when an installed recording no longer matches its line.

Nobody has listened to these sixteen clips yet. They were checked by transcription, loudness and pace against other lines by the same speaker. Three transcription models read the new passport take as “Crown League”.

## Story flow retakes

Twenty-four lines were re-recorded on December 29 because the old words contradicted another scene, repeated news or named someone too early. `docs/STORY-REVIEW.md` lists the corrections. Each uses the reference already used by the rest of that character's lines, seed offset zero and no edits. Whisper small and base were run on all of them. The relay operator is called Ingrid because takes with the first choice of name, Signe, were transcribed as “Sydney”.

Strider's “Sunward patrol to incoming convoy” kept its clip. It moved from the end of the canteen conversation to the radio in the border lane.

Four more followed the same day for changed names: Lane control and Strider (the guard ship Undaunted), Tobin (Tobin Hobbs) and the Sundial's captain (Moritz). Olin Pruett's recordings are still filed under “Olin Marr”, and Agnes Olt's under “Mina Olt”. Jori Olt's four lines that name his sister were re-recorded too.

Nobody has listened to these clips yet.
