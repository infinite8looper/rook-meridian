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

For production Breeze recordings, use the [official inference instructions](https://github.com/breezeblue-ai/breeze-tts). Generate one approved reference voice per character; reuse it with its exact transcript for subsequent lines. Convert the resulting audio to the matching MP3 filename and regenerate the manifest. Do not bundle the inference environment or checkpoint with the site. The current project has no Breeze installation and its existing takes are system-voice previews.

Suggested direction: Rook is thoughtful and understated; Kade is clear and decisive; Ward is measured and reassuring; the ship computer is neutral and brisk. Review pronunciation, line endings, clipping, and caption timing. Skip/Next/pause must cancel the previous line without leaving music ducked.
