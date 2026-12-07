#!/usr/bin/env python3
"""Generate the three 86.5-second finale stems. Run with the project Qwen/MLX environment."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parents[1]
SAMPLES = ROOT / 'assets' / 'audio'
RATE = 24000
DURATION = 86.5
CAST = {'Ellis Ward': '.', 'Nami Kade': 'kade-natural', 'Elias Rook': 'rook-natural',
        'Orrel': 'supporting-cast', 'von Kessel': 'supporting-cast'}


def decode(path, audio_filter=None):
    cmd = ['ffmpeg', '-v', 'error', '-i', str(path)]
    if audio_filter:
        cmd += ['-af', audio_filter]
    result = subprocess.check_output(cmd + ['-ar', str(RATE), '-ac', '1', '-f', 'f32le', '-'])
    return np.frombuffer(result, np.float32)


def timeline():
    query = """const f=require('fs'),vm=require('vm');console.log(JSON.stringify(vm.runInNewContext(
      f.readFileSync('src/sphere-film-sound.js','utf8')+'\\nsphereFilmLines')));"""
    return json.loads(subprocess.check_output(['node', '-e', query], cwd=ROOT))


def produce_takes(lines, directory):
    catalog = directory / 'catalog.json'
    catalog.write_text(json.dumps([{'speaker': speaker, 'line': line, 'text': line,
                                    'key': speaker+'\n'+line, 'profile': {'id': speaker}}
                                   for _, _, speaker, line in lines]))
    for speaker, folder in CAST.items():
        subprocess.run([sys.executable, str(ROOT/'scripts'/'record-qwen.py'), '--catalog', str(catalog),
                        '--speaker', speaker, '--limit', str(len(lines)), '--references',
                        str(ROOT/'docs'/'voice-auditions'/folder), '--output', str(directory)],
                       env=dict(os.environ, HF_HUB_OFFLINE='1'), check=True)


def blank():
    return np.zeros((round(RATE*DURATION), 2), dtype=np.float32)


def place(bus, at, samples, level=1., pan=0.):
    start = round(RATE*at)
    samples = samples[:len(bus)-start]
    for channel, gain in enumerate([np.sqrt((1-pan)/2), np.sqrt((1+pan)/2)]):
        bus[start:start+len(samples),channel] += samples*level*gain


def envelope(samples, attack=.012, release=.08):
    samples = samples.copy()
    for size, end in [(round(RATE*attack),False),(round(RATE*release),True)]:
        size = min(size, len(samples))
        if size:
            fade = np.linspace(0,1,size)
            if end:
                samples[-size:] *= fade[::-1]
            else:
                samples[:size] *= fade
    return samples


def voice_stem(lines, directory):
    bus = blank()
    recipes = json.loads((directory/'takes.json').read_text())
    for start, end, speaker, line in lines:
        key = hashlib.sha256((speaker+'\n'+line).encode()).hexdigest()[:20]+'.mp3'
        assert recipes[key]['text']==line and recipes[key]['speaker']==speaker
        path = directory / key
        source = decode(path)
        # Leading/trailing TTS room tone is retained for 35/90ms around intelligible sound.
        active = np.flatnonzero(np.abs(source)>.012)
        if not len(active):
            raise ValueError('Silent take: '+line)
        first = max(0,active[0]/RATE-.035)
        last = min(len(source)/RATE,active[-1]/RATE+.090)
        ratio = max(1.,(last-first)/(end-start-.015))
        print(f'{start:6.3f} {speaker:12} {last-first:5.2f}s  tempo {ratio:.2f}  {line}',flush=True)
        if ratio>1.48:
            raise ValueError('Performance will not fit intelligibly: '+line)
        voice = decode(path,f'atrim=start={first}:end={last},asetpts=PTS-STARTPTS,atempo={ratio},highpass=f=105,lowpass=f=6700')
        # A few WSOLA overlap samples can spill beyond a nominal duration.
        max_count = round((end-start)*RATE)
        place(bus,start,envelope(voice[:max_count],.006,.018),1.,{'Ellis Ward':-.15,'Nami Kade':.13,'von Kessel':.18}.get(speaker,0))
    return bus


def master(path, bus, ceiling):
    peak = np.max(np.abs(bus))
    assert peak > .001
    samples = bus * (ceiling/peak)
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(RATE),'-ac','2','-i','-',
                    '-map_metadata','-1','-codec:a','libmp3lame','-b:a','112k',str(path)],
                   input=samples.astype('<f4').tobytes(),check=True)


# Headings follow the conductor's scene marks; all notes, harmonies and spatial
# moves here are original. The players are the game's recorded chamber section.
def score_stem():
    bus=blank()
    instruments=json.loads((SAMPLES/'instruments.json').read_text())
    cache={}
    def note(voice,midi,at,seconds,level,pan):
        sample=min((s for s in instruments if s['voice']==voice),key=lambda s:abs(s['note']-midi))
        if sample['file'] not in cache:
            cache[sample['file']]=decode(SAMPLES/(sample['file']+'.mp3'))
        raw=cache[sample['file']]
        speed=2**((midi-sample['note'])/12)
        indices=np.arange(min(len(raw)/speed,seconds*RATE))*speed
        wave=np.interp(indices,np.arange(len(raw)),raw)
        place(bus,at,envelope(wave,.035,min(.65,seconds*.27)),level,pan)
    # The first two notes are the cell's recurring call. At the aperture the
    # horn answers at a fifth; after the flight clears, harp takes the figure.
    phrases=[(0.18,38),(6.46,38),(13.38,41),(20.02,36),(26.48,38),
             (32.25,43),(38.31,45),(44.58,43),(51.20,41),(57.05,38),
             (61.153,46),(68.15,43),(74.55,41),(81.12,38)]
    for i,(at,root) in enumerate(phrases):
        weight=.76 if i<4 else 1.05 if i<10 else .74
        note('cello',root,at,5.2,.59*weight,-.36)
        note('viola',root+7,at+.68,4.5,.43*weight,.32)
        if 4<=i<=9:
            for beat in [0,1.58,3.16]:
                note('pizz',root+12,at+beat,.91,.43,-.53)
            note('horn',root+12,at+2.65,2.9,.42,.14)
        if i<4 or i>=10:
            note('harp',root+19,at+1.12,2.3,.56,.28)
            note('harp',root+21,at+2.58,2.1,.48,-.12)
        if i in [2,6,9,11,12]:
            note('clarinet',root+19,at+.38,3.8,.33,-.16)
    # The film's two music events cross at 61.153. Dialogue is scored under
    # throughout; give the lone long return-home line an especially quiet bed.
    t=np.arange(len(bus))/RATE
    gain=np.interp(t,[0,1.75,3.75,10.562,26.5,29.2,37.63,45.75,48.4,61.153,65,71.28,80.9,81.125,85.5,86.5],
                   [.30,.66,.33,.35,.48,.83,1.,.55,.47,.56,.34,.28,.47,.56,.24,0])
    return bus*gain[:,None]


def effects_stem():
    bus=blank()
    rng=np.random.default_rng(130086)
    seconds=np.arange(len(bus))/RATE
    def noise(hz,high=False):
        sos=butter(2,hz,fs=RATE,btype='highpass' if high else 'lowpass',output='sos')
        wave=sosfilt(sos,rng.standard_normal(len(bus)))
        return wave / max(.001,np.std(wave))
    # Five small ships hold station. Each drive has its own beat and placement.
    for f,pan in [(43,-.81),(47,-.30),(51,.24),(54,.76),(38,-.04)]:
        bed=(np.sin(2*np.pi*f*seconds+.53*np.sin(seconds*.83))+
             .34*np.sin(2*np.pi*2.013*f*seconds))*(.88+.12*np.sin(seconds*1.4+f))
        place(bus,0,envelope(bed,.4,2.5),.035,pan)
    def effect(file,at,level,pan,cut=None):
        wave=decode(SAMPLES/'effects'/(file+'.mp3'))
        if cut:wave=wave[:round(cut*RATE)]
        place(bus,at,envelope(wave,.007,.08),level,pan)
    effect('torpedo',29.187,.82,-.34,1.845)
    effect('capital-2',30.716,.84,.26,3.79)
    for at,span,hz,pan in [(31.280,18.562,490,-.63),(33.155,16.687,775,.61)]:
        dur=round(span*RATE)
        local=seconds[:dur]
        wave=(noise(hz)[:dur]*.20+np.sin(2*np.pi*(71*local+local**1.38))* .38)
        wave*=.66+.34*np.sin(2*np.pi*local*2.26+1.30*np.sin(local*.94))**2
        place(bus,at,envelope(wave,1.18,2.8),.27,pan)
    rush=noise(145)
    for i,at in enumerate([38.312,38.562,42.992,44.061,44.867,46.090,46.625,47.687,48.250,49.187,50.437,51.430,54.027]):
        dur=2.9 if i else 19.625
        x=seconds[:round(dur*RATE)]
        wave=(np.sin(2*np.pi*(106*x-21*x*x/dur))*.42+rush[round(at*RATE):round(at*RATE)+len(x)]*.09)
        place(bus,at,envelope(wave,.46 if i else 2.,1.15 if i else 3.3),.20 if i else .23,(-1)**i*.65)
    effect('freighter-1',48.593,.62,-.23,5.216)
    return bus


def main():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument('--takes',type=Path,required=True)
    arg.add_argument('--record',action='store_true',help='Use the offline Qwen model and existing cast references first')
    arg.add_argument('--output',type=Path,default=SAMPLES/'sphere-film')
    args=arg.parse_args()
    lines=timeline()
    args.takes.mkdir(parents=True,exist_ok=True)
    if args.record:
        produce_takes(lines,args.takes)
    args.output.mkdir(parents=True,exist_ok=True)
    master(args.output/'voices.mp3',voice_stem(lines,args.takes),.77)
    master(args.output/'score.mp3',score_stem(),.37)
    master(args.output/'effects.mp3',effects_stem(),.56)
    recipes = json.loads((args.takes/'takes.json').read_text())
    shipped = {}
    for _, _, speaker, line in lines:
        name = hashlib.sha256((speaker+'\n'+line).encode()).hexdigest()[:20]+'.mp3'
        shipped[name] = dict(recipes[name], take_sha256=hashlib.sha256((args.takes/name).read_bytes()).hexdigest())
    (args.output/'performances.json').write_text(json.dumps(shipped,indent=2)+'\n')


if __name__=='__main__':
    main()
