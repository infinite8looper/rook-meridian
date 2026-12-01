# Voice production

`assets/voice-catalog.json` is the dialogue recording list, with canonical keys, renamed spoken text, and character profiles. Regenerate after dialogue changes:

```sh
node scripts/voice-catalog.cjs
```

The runtime plays `VoiceBank.clips[speaker + '\n' + line]` first and falls back to browser speech if a take is absent or fails. Preserve the canonical key when replacing a take. Speech is enabled by default for new preferences; existing players can enable **Options → Voiced radio**. Captions stay available without speech support.

Create local preview recordings on macOS with the installed `say` voices and FFmpeg:

```sh
python3 scripts/record-voices.py --limit 253
```

This preserves existing takes. Files are named by the first 20 hex characters of SHA-256 of their canonical key and encoded as MP3 at 96 kb/s. `src/voice-clips.js` is regenerated from available files.

## Breeze TTS 2 candidates

Use the [official inference instructions](https://github.com/breezeblue-ai/breeze-tts) to run the API on a compatible Linux/CUDA machine. The official runtime is not installed on this ARM Mac. The model weights and self-hosted outputs have research/noncommercial licensing; review the upstream license before commercial distribution. The Python source license alone does not license the model or recordings for commercial use.

Inspect the cast directions without installing a model:

```sh
python3 scripts/record-breeze.py --dry-run --limit 253
```

Once the official API is running, generate a small audition batch (FFmpeg must be installed on the recording machine):

```sh
python3 scripts/record-breeze.py --server http://127.0.0.1:7860 --speaker 'Elias Rook' --limit 4
```

The tool designs a reference voice for each canonical character, then clones that reference with its exact transcript for consistent subsequent lines. `voice-production/` contains reference WAVs, candidate WAV/MP3 files and `takes.json` with model, seed and direction provenance. The folder is ignored by Git. Re-running skips completed candidates with matching recipes. Review references before recording all 253 lines; to redesign a voice, change its direction in `src/voice-bank.js`, regenerate the catalog, and use a fresh output directory.

Candidates are deliberately separate from shipped previews. After listening, copy only accepted MP3 files into `assets/voices/` and merge their entries from `takes.json` into `assets/voice-takes.json`. Rebuild the clip manifest without generating preview recordings:

```sh
python3 scripts/record-voices.py --limit 0
npm test
npm run build
```

The preview recorder preserves takes whose metadata identifies a production engine. Keep the canonical key and hashed filename unchanged. Do not bundle the inference environment or checkpoint with the site: GitHub Pages serves the finished MP3 files without a runtime TTS server. No Breeze audio has yet been generated or auditioned; the existing 253 takes remain system-voice previews. Transport tests use mocked PCM and are not an inference-quality test.

Browser speech uses each character's preferred voice when available, otherwise a stable selection from the available English voices. Distinct voices depend on the device's installed voice inventory.

Suggested direction: Rook is thoughtful and understated; Kade is clear and decisive; Ward is measured and reassuring; the ship computer is neutral and brisk. Review pronunciation, line endings, clipping, and caption timing. Skip/Next/pause must cancel the previous line without leaving music ducked.
