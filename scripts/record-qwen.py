#!/usr/bin/env python3
"""Record repeatable dialogue candidates using a previously auditioned synthetic voice."""
import argparse
import hashlib
import html
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
MODEL = 'mlx-community/Qwen3-TTS-12Hz-1.7B-Base-4bit'

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    cast = parser.add_mutually_exclusive_group()
    cast.add_argument('--speaker', default='Elias Rook')
    cast.add_argument('--scene-cast', action='store_true', help='Record all speakers in one named scene with a single model load')
    parser.add_argument('--cpu', action='store_true', help='Use MLX CPU when the Metal compiler is unavailable')
    parser.add_argument('--limit', type=int, default=3)
    parser.add_argument('--line', help='Re-record one exact catalog line for this speaker')
    parser.add_argument('--seed-offset', type=int, default=0, help='Choose another repeatable performance of the same line')
    parser.add_argument('--spoken-text', help='Pronunciation spelling for the selected --line; captions keep the catalog text')
    parser.add_argument('--missing-only', action='store_true', help='Record only lines without an installed clip')
    parser.add_argument('--scene', help='Limit the session to lines tagged with this scene in the catalog')
    parser.add_argument('--catalog', type=Path, default=ROOT/'assets'/'voice-catalog.json')
    reference = parser.add_mutually_exclusive_group()
    reference.add_argument('--references', type=Path, default=ROOT/'docs'/'voice-auditions')
    reference.add_argument('--installed-reference', metavar='CLIP', help='Use an installed synthetic audition for the same character, e.g. 4a6fc88d1b93cf9d0632.mp3')
    parser.add_argument('--output', type=Path, default=ROOT/'voice-production'/'qwen-recordings')
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()
    if args.spoken_text and not args.line:
        parser.error('--spoken-text requires one exact --line')
    if args.scene_cast and (not args.scene or args.line):
        parser.error('--scene-cast requires --scene and cannot be used with --line')
    records = json.loads(args.catalog.read_text())
    installed = None
    if args.installed_reference:
        if args.scene_cast:
            parser.error('--installed-reference requires a single speaker')
        name = args.installed_reference
        source = next((row for row in records if hashlib.sha256(row['key'].encode()).hexdigest()[:20]+'.mp3' == name), None)
        recipe = json.loads((ROOT/'assets'/'voice-takes.json').read_text()).get(name,{})
        if not source or recipe.get('engine')!='qwen3-tts' or 'VoiceDesign' not in recipe.get('model',''):
            parser.error('Expected a catalogued synthetic VoiceDesign clip')
        if recipe.get('speaker')!=source['profile']['id'] or recipe.get('text')!=source['text']:
            parser.error('The installed audition no longer matches the catalog')
        installed = source
    if not args.scene_cast:
        identity = next((r['profile']['id'] for r in records if args.speaker in (r['speaker'],r['profile']['id'])),None)
        records = [r for r in records if r['profile']['id']==identity]
    if args.scene:
        records = [r for r in records if r.get('scene')==args.scene]
    if args.line:
        records = [r for r in records if r['line'] == args.line]
    if args.missing_only:
        records = [r for r in records if not (ROOT/'assets'/'voices'/(hashlib.sha256(r['key'].encode()).hexdigest()[:20]+'.mp3')).exists()]
    records = records[:max(0,args.limit)]
    if not records: raise SystemExit('No dialogue matched')
    references = {}
    for r in records:
        identity = r['profile']['id'];slug = identity.lower().replace(' ','-')
        if identity in references:
            continue
        if installed:
            ref = installed
            audio = ROOT/'assets'/'voices'/args.installed_reference
        else:
            ref = json.loads((args.references/(slug+'.json')).read_text())['record']
            audio = args.references/(slug+'.mp3')
        if ref['profile']['id']!=identity: raise ValueError('Reference identity mismatch')
        references[identity] = (audio,ref['text'],hashlib.sha256(audio.read_bytes()).hexdigest())
    if args.dry_run:
        print(json.dumps([{'key':r['key'],'speaker':r['profile']['id'],'text':r['text'],'reference_sha256':references[r['profile']['id']][2]} for r in records],indent=2));return
    import mlx.core as mx
    if args.cpu:
        mx.set_default_device(mx.cpu)
    import numpy as np
    import soundfile as sf
    from huggingface_hub import snapshot_download
    from mlx_audio.tts.utils import load_model
    snapshot = snapshot_download(MODEL)
    model = load_model(snapshot)
    args.output.mkdir(parents=True,exist_ok=True)
    metadata_path = args.output/'takes.json'
    metadata = json.loads(metadata_path.read_text()) if metadata_path.exists() else {}
    cards=[]
    for r in records:
        name=hashlib.sha256(r['key'].encode()).hexdigest()[:20]
        seed=(int(name[:8],16)+args.seed_offset) % (2**32)
        identity=r['profile']['id'];reference,reftext,refhash=references[identity]
        recipe={'engine':'qwen3-tts','model':MODEL,'revision':Path(snapshot).name,'seed':seed,'speaker':identity,'text':r['text'],'reference_sha256':refhash,'reference_text':reftext}
        if args.cpu:
            recipe['device']='cpu'
        if args.spoken_text:
            recipe['spoken_text']=args.spoken_text
        destination=args.output/(name+'.mp3')
        if metadata.get(name+'.mp3')!=recipe or not destination.exists():
            mx.random.seed(seed);print('Recording '+identity+' / '+name,flush=True)
            results=list(model.generate(text=args.spoken_text or r['text'],ref_audio=str(reference),ref_text=reftext,lang_code='English',max_tokens=1800))
            samples=np.concatenate([np.asarray(result.audio) for result in results])
            if not np.isfinite(samples).all() or len(samples)<2400: raise ValueError('Invalid audio')
            wav=args.output/(name+'.wav');sf.write(str(wav),samples,results[0].sample_rate)
            partial=args.output/(name+'.partial.mp3')
            subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(wav),'-af','loudnorm=I=-18:TP=-2:LRA=7','-b:a','128k',str(partial)],check=True)
            partial.replace(destination);metadata[name+'.mp3']=recipe
            metadata_path.write_text(json.dumps(metadata,indent=2)+'\n')
        cards.append('<article><p>'+html.escape(r['text'])+'</p><audio controls src="'+name+'.mp3"></audio></article>')
    (args.output/'index.html').write_text('<!doctype html><meta charset="utf-8"><title>Voice consistency audition</title><style>body{max-width:800px;margin:40px auto;font:18px system-ui}article{margin:30px 0}audio{width:100%}</style><h1>'+html.escape(args.speaker)+' — reference voice test</h1>'+''.join(cards))
    print('Candidates ready: '+str(args.output/'index.html'),flush=True)

if __name__=='__main__':main()
