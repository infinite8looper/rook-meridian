#!/usr/bin/env python3
"""Generate a replaceable static voice bank; no TTS server is needed at runtime.
The default macOS engine supplies preview takes. Existing clips are kept.
"""
import argparse,hashlib,json,pathlib,subprocess,tempfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--limit',type=int,default=24);args=p.parse_args()
subprocess.run(['node','scripts/voice-catalog.cjs'],cwd=ROOT,check=True)
records=json.loads((ROOT/'assets/voice-catalog.json').read_text());out=ROOT/'assets/voices';out.mkdir(exist_ok=True)
manifest={}
recipe_path=ROOT/"assets/voice-takes.json"
recipes=json.loads(recipe_path.read_text()) if recipe_path.exists() else {}
def valid(file):
 if not file.exists() or file.stat().st_size<1000:return False
 probe=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(file)],capture_output=True,text=True)
 try:return probe.returncode==0 and float(json.loads(probe.stdout)['format']['duration'])>.2
 except (KeyError,ValueError):return False
for i,r in enumerate(records):
 name=hashlib.sha256(r['key'].encode()).hexdigest()[:20]+'.mp3';dest=out/name
 recipe={"text":r["text"],"voice":r["profile"]["names"][0],"rate":180}
 if i<args.limit and recipes.get(name,{}).get('engine') in (None,'macos-say') and (not valid(dest) or recipes.get(name)!=recipe):
  with tempfile.TemporaryDirectory() as work:
   raw=pathlib.Path(work)/'take.aiff'
   subprocess.run(['say','-v',r['profile']['names'][0],'-r','180','-o',str(raw),r['text']],check=True)
   subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(raw),'-af','highpass=f=100,lowpass=f=6500,loudnorm=I=-18:TP=-2:LRA=7','-codec:a','libmp3lame','-b:a','96k',str(dest)],check=True)
   if not valid(dest):raise RuntimeError('Speech service produced no playable audio; rerun with access to macOS speech services.')
  recipes[name]=recipe
  recipe_path.write_text(json.dumps(recipes,indent=2)+'\n')
  print(f"Recorded {i+1}: {r['speaker']}",flush=True)
 if valid(dest):manifest[r['key']]='assets/voices/'+name
(ROOT/'src/voice-clips.js').write_text('/* Generated preview takes; replace with approved production recordings. */\nObject.assign(VoiceBank.clips,'+json.dumps(manifest,indent=2)+');\n')
print(f'{len(manifest)} recorded clips available; other lines use browser speech.')
