#!/usr/bin/env python3
"""Generate offline Qwen3 cast auditions without replacing game recordings."""
import argparse
import hashlib
import html
import json
from pathlib import Path
import subprocess
import shutil

ROOT = Path(__file__).resolve().parents[1]
MODEL = 'mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit'

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT/'voice-production'/'qwen-audition')
    parser.add_argument('--limit', type=int, default=4)
    parser.add_argument('--speaker', action='append', help='Repeat for each canonical character to audition')
    parser.add_argument('--direction', help='Override performance direction for the selected character')
    parser.add_argument('--line', help='Audition one exact catalog line for the selected character')
    parser.add_argument('--seed', type=int, help='Explicit seed for repeatable alternate casting')
    parser.add_argument('--cpu', action='store_true', help='Use MLX CPU when the Metal compiler is unavailable')
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()
    if args.direction and len(args.speaker or []) != 1:
        parser.error('--direction requires exactly one --speaker')
    if args.line and len(args.speaker or []) != 1:
        parser.error('--line requires exactly one --speaker')
    catalog = json.loads((ROOT/'assets/voice-catalog.json').read_text())
    cast = (args.speaker or ['Elias Rook', 'Nami Kade', 'Ellis Ward', 'Ship computer'])[:max(0,args.limit)]
    records=[]
    for speaker in cast:
        matches=[r for r in catalog if r['profile']['id']==speaker]
        if not matches: raise SystemExit('Unknown character: '+speaker)
        if args.line:
            matches=[r for r in matches if r['line']==args.line]
            if not matches: raise SystemExit('That line is not in the catalog for '+speaker)
        records.append(next((r for r in matches if len(r['text'])>=40),max(matches,key=lambda r:len(r['text']))))
    for record in records:
        if args.direction:
            record['profile']['direction'] = args.direction
        record['audition_seed'] = args.seed if args.seed is not None else int(hashlib.sha256(record['profile']['id'].encode()).hexdigest()[:8],16)
    if args.dry_run:
        print(json.dumps(records, indent=2)); return
    import mlx.core as mx
    if args.cpu:
        mx.set_default_device(mx.cpu)
    import numpy as np
    import soundfile as sf
    from mlx_audio.tts.utils import load_model
    args.output.mkdir(parents=True, exist_ok=True)
    model = load_model(MODEL)
    cards = []
    for record in records:
        speaker = record['profile']['id']
        slug = speaker.lower().replace(' ', '-')
        seed = record['audition_seed']
        mx.random.seed(seed)
        print('Recording '+speaker, flush=True)
        results = list(model.generate_voice_design(text=record['text'], instruct=record['profile']['direction'], language='English', max_tokens=1800))
        samples = np.concatenate([np.asarray(r.audio) for r in results])
        if not np.isfinite(samples).all() or len(samples)<2400:
            raise ValueError('Invalid generated audio for '+speaker)
        wav = args.output/(slug+'.wav')
        sf.write(str(wav), samples, results[0].sample_rate)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(wav),'-af','loudnorm=I=-18:TP=-2:LRA=7','-b:a','128k',str(args.output/(slug+'.mp3'))],check=True)
        (args.output/(slug+'.json')).write_text(json.dumps({'model':MODEL,'seed':seed,'record':record},indent=2)+'\n')
        preview = ROOT/'assets'/'voices'/(hashlib.sha256(record['key'].encode()).hexdigest()[:20]+'.mp3')
        baseline = ''
        if preview.exists():
            shutil.copyfile(preview, args.output/(slug+'-preview.mp3'))
            baseline = '<p>Installed recording (same line)</p><audio controls src="'+slug+'-preview.mp3"></audio>'
        cards.append('<article><h2>'+html.escape(speaker)+'</h2><p>'+html.escape(record['text'])+'</p><p>'+html.escape(record['profile']['direction'])+'</p><p>Seed '+str(seed)+'</p><p>Qwen3 candidate</p><audio controls src="'+slug+'.mp3"></audio>'+baseline+'</article>')
    (args.output/'index.html').write_text('<!doctype html><meta charset="utf-8"><title>Rook Meridian voice auditions</title><style>body{max-width:800px;margin:40px auto;background:#101923;color:#e4eef5;font:18px system-ui}article{padding:20px;border-bottom:1px solid #496}audio{width:100%}</style><h1>Cast auditions</h1><p>Qwen3 candidates; not installed in the game. Listen for acting, pronunciation, pacing and consistency.</p>'+''.join(cards))
    print('Auditions ready: '+str(args.output/'index.html'),flush=True)

if __name__ == '__main__':
    main()
