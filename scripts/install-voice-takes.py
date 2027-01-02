#!/usr/bin/env python3
"""Validate a candidate voice batch; install it only with --install."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess

ROOT=Path(__file__).resolve().parents[1]

def candidate_plan(directory, catalog):
    known={hashlib.sha256(r['key'].encode()).hexdigest()[:20]+'.mp3':r for r in catalog}
    recipes=json.loads((directory/'takes.json').read_text())
    if not recipes: raise ValueError('Empty candidate batch')
    plan=[]
    for name,recipe in recipes.items():
        if not re.fullmatch(r'[a-f0-9]{20}\.mp3',name) or name not in known:
            raise ValueError('Unknown candidate filename: '+name)
        record=known[name]
        if recipe.get('text')!=record['text'] or recipe.get('speaker')!=record['profile']['id']:
            raise ValueError('Candidate dialogue or speaker no longer matches catalog: '+name)
        if recipe.get('engine') not in ('qwen3-tts','breeze-tts-2','voxcpm2'):
            raise ValueError('Candidate has no recognized production engine: '+name)
        probe=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(directory/name)],capture_output=True,text=True)
        try: duration=float(json.loads(probe.stdout)['format']['duration'])
        except (ValueError,KeyError): duration=0
        if probe.returncode or not .2<duration<180:raise ValueError('Invalid candidate duration: '+name)
        plan.append({'filename':name,'key':record['key'],'speaker':recipe['speaker'],'text':recipe['text'],'seconds':round(duration,2),'recipe':recipe})
    return plan

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    parser.add_argument('--install',action='store_true')
    args=parser.parse_args()
    catalog=json.loads((ROOT/'assets/voice-catalog.json').read_text())
    plan=candidate_plan(args.directory,catalog)
    if args.install:
        metadata_path=ROOT/'assets/voice-takes.json'
        metadata=json.loads(metadata_path.read_text())
        for take in plan:
            destination=ROOT/'assets/voices'/take['filename'];temporary=destination.with_suffix('.pending')
            shutil.copyfile(args.directory/take['filename'],temporary);temporary.replace(destination)
            metadata[take['filename']]=take['recipe']
        metadata_path.write_text(json.dumps(metadata,indent=2)+'\n')
        clips={r['key']:'assets/voices/'+hashlib.sha256(r['key'].encode()).hexdigest()[:20]+'.mp3' for r in catalog if (ROOT/'assets/voices'/(hashlib.sha256(r['key'].encode()).hexdigest()[:20]+'.mp3')).exists()}
        (ROOT/'src/voice-clips.js').write_text('/* Recorded dialogue; provenance in assets/voice-takes.json. */\nObject.assign(VoiceBank.clips,'+json.dumps(clips,indent=2)+');\n')
        subprocess.run(['node','scripts/voice-review.cjs'],cwd=ROOT,stdout=subprocess.DEVNULL,check=True)
    print(json.dumps({'installed':args.install,'count':len(plan),'takes':[{k:v for k,v in take.items() if k!='recipe'} for take in plan]},indent=2))

if __name__=='__main__':main()
