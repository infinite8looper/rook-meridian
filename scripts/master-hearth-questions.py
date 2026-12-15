#!/usr/bin/env python3
"""Master the two recorded Hearth questions from untouched recorder WAVs."""
from array import array
from pathlib import Path
import json
import subprocess
import sys
import wave

# Breakpoints use seconds from the raw take. Do not reuse on another read.
mixes = {
    '6d353e980163923402d6': [(0, 0), (1.12, 0), (1.2, 1), (1.36, 1), (1.45, 0),
                             (1.54, 0), (1.63, 1.3), (2, 1.3)],
    'e43a20f9ef5965c09d03': [(0, 0), (.39, 0), (.45, -1.6), (.54, -1.6), (.64, 0),
                             (.66, .7), (.80, .7), (.9, 0), (1.18, 0), (1.27, 1.4),
                             (1.51, 1.4), (1.57, 0), (1.62, 0), (1.69, 2), (2, 2)]
}

def master(source, output):
    takes = json.loads((source / 'takes.json').read_text())
    output.mkdir(parents=True, exist_ok=True)
    for stem, curve in mixes.items():
        name = stem + '.mp3'
        if takes[name]['seed'] != int(stem[:8], 16):
            raise ValueError('These gain curves only apply to the original seeds')
        with wave.open(str(source / (stem + '.wav')), 'rb') as wav:
            rate = wav.getframerate()
            if (rate, wav.getnchannels(), wav.getsampwidth(), wav.getnframes()) != (24000, 1, 2, 48000):
                raise ValueError('Different recording format or timing')
            pcm = array('h', wav.readframes(wav.getnframes()))
        if sys.byteorder == 'big':
            pcm.byteswap()
        for (start, a), (end, b) in zip(curve, curve[1:]):
            first, last = round(start * rate), round(end * rate)
            for i in range(first, last):
                db = a + (b - a) * (i - first) / (last - first)
                pcm[i] = round(pcm[i] * 10 ** (db / 20))
        if sys.byteorder == 'big':
            pcm.byteswap()
        filters = 'atrim=start=0.24,asetpts=PTS-STARTPTS,afade=t=out:st=1.746:d=0.014,apad=pad_dur=0.24,loudnorm=I=-18:TP=-2:LRA=7'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(rate),
                        '-ac', '1', '-i', '-', '-af', filters, '-b:a', '128k', str(output / name)],
                       input=pcm.tobytes(), check=True)
        takes[name]['mix'] = {'gain_db': curve, 'filters': filters}
    (output / 'takes.json').write_text(json.dumps({key+'.mp3': takes[key+'.mp3'] for key in mixes}, indent=2)+'\n')

if __name__ == '__main__':
    source, output = map(Path, sys.argv[1:])
    if source.resolve() == output.resolve():
        raise ValueError('Keep raw recordings separate')
    master(source, output)
