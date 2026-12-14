"""Render the Frostline roll call offline. Only the six finished mixes ship."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
DESIGN = 'mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit'
BASE = 'mlx-community/Qwen3-TTS-12Hz-1.7B-Base-4bit'
RATE = 24000
NURSE = 'Infirmary nurse'
REFERENCE = 'Bed seven. Will you take my arm? The step down is a little higher than it looks. There you are.'
DIRECTIONS = {
    NURSE: 'A woman in her late forties with a soft low English alto, light northern English accent. A tired hospital nurse gently taking a roll call at night, clearly articulated, patient and reassuring.',
    'Mina Sol': 'An older woman in her late sixties with a textured warm Irish alto. Slightly breathless but insistent, speaking directly to the orderly standing beside her.',
    'Tom Arlen': 'A man in his late fifties speaking English with a gentle Irish accent, low worn baritone, quietly correcting someone in a hospital room.',
    'Sefi Nall': 'A young woman in her twenties speaking English with a light Australian accent, clear mid to high voice, worried about missing work, a quick soft request.',
    'Dov Sayer': 'A quiet middle-aged man with a soft Midwestern American accent. Light tenor, tired, answering a roll call. He hesitates, a little embarrassed to ask for a favour.',
    'Kit Linn': 'A man around thirty with a low Canadian English voice. Soft-spoken, firm and reassuring, offering his seat to another passenger.',
}


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()


def record(out, rows):
    import mlx.core as mx
    from huggingface_hub import snapshot_download
    from mlx_audio.tts.utils import load_model

    def batch(model_name, lines):
        model = None
        snapshot = Path(snapshot_download(model_name, ignore_patterns=['README.md', '.gitattributes']))
        for name, actor, text in lines:
            path = out / (name + '.wav')
            meta = path.with_suffix('.json')
            seed = int(digest(name)[:8], 16)
            recipe = dict(model=model_name, speaker=actor, text=text, seed=seed)
            if name == '3-0':
                text = recipe['spoken_text'] = 'Bed three. Seffy Nall?'
            if model_name == DESIGN:
                recipe['direction'] = DIRECTIONS[actor]
            else:
                ref = out / 'nurse.wav'
                recipe['reference_sha256'] = hashlib.sha256(ref.read_bytes()).hexdigest()
                recipe['reference_text'] = REFERENCE
            recipe['revision'] = snapshot.name
            if path.exists() and meta.exists() and json.loads(meta.read_text()) == recipe:
                continue
            if model is None:
                model = load_model(str(snapshot))
            print(name, actor, text, flush=True)
            mx.random.seed(seed)
            if model_name == DESIGN:
                parts = model.generate_voice_design(text=text, instruct=DIRECTIONS[actor], language='English', max_tokens=450)
            else:
                parts = model.generate(text=text, ref_audio=str(ref), ref_text=REFERENCE, lang_code='English', max_tokens=450)
            result = list(parts)
            audio = np.concatenate([np.asarray(part.audio) for part in result])
            if result[0].sample_rate != RATE or not np.isfinite(audio).all() or len(audio) < RATE * .4:
                raise ValueError('Check audio for ' + name)
            sf.write(path, audio, RATE)
            meta.write_text(json.dumps(recipe, indent=2))

    lines = [(f'{i+1}-{j}', actor, text) for i, row in enumerate(rows)
             for j, (actor, text) in enumerate(row['parts'])]
    batch(DESIGN, [('nurse', NURSE, REFERENCE)] + [line for line in lines if line[1] != NURSE])
    batch(BASE, [line for line in lines if line[1] == NURSE])


def mix(out, rows):
    """Print to mono with one room response, patient distance and physical cues."""
    from scipy.signal import butter, fftconvolve, sosfilt

    def band(x, low, high):
        return sosfilt(butter(2, [low, high], 'bandpass', fs=RATE, output='sos'), x)

    def ticks(seconds):
        return round(seconds * RATE)

    def read(stem, actor, text):
        meta = json.loads((out / (stem + '.json')).read_text())
        if (meta['speaker'], meta['text']) != (actor, text):
            raise ValueError('Re-record ' + stem)
        samples, rate = sf.read(out / (stem + '.wav'))
        if rate != RATE:
            raise ValueError('Unexpected sample rate')
        active = np.flatnonzero(abs(samples) > abs(samples).max() * .012)
        samples = samples[max(0, active[0] - ticks(.08)):active[-1] + ticks(.14)]
        samples *= .075 / np.sqrt(np.mean(samples**2))
        samples[-ticks(.006):] *= np.linspace(1, 0, ticks(.006))
        return samples, meta

    # Damp the ceiling reflection, with a short diffuse tail off the far wall.
    room = np.random.default_rng(814)
    t = np.arange(ticks(.45)) / RATE
    impulse = band(room.normal(size=len(t)), 210, 4300) * np.exp(-t * 14) * .006
    impulse[:ticks(.023)] = 0
    for delay, amount in [(.012, .125), (.018, -.084), (.043, .053)]:
        impulse[ticks(delay)] = amount

    takes = {}
    for i, row in enumerate(rows, 1):
        a, caller = read(f'{i}-0', *row['parts'][0])
        b, caller2 = read(f'{i}-1', *row['parts'][1])
        rng = np.random.default_rng(1482 + i)
        pause = [.31, .23, .4, .57, .29, 3.18][i-1]
        first = ticks(.14)
        rest = first + len(a)
        answer = rest + ticks(pause)
        total = answer + len(b) + ticks(.73 if i == 1 else .46)
        tape = np.zeros(total)

        def place(x, at, level=1, distance=1):
            wet = fftconvolve(x, impulse)
            tape[at:at+len(x)] += level * x
            n = min(len(wet), total-at)
            tape[at:at+n] += level * distance * wet[:n]

        def strike(at, level, modes):
            time = np.arange(ticks(.38)) / RATE
            hit = rng.normal(size=len(time)) * .26 * np.exp(-time * 340)
            for hz, decay, gain in modes:
                hit += gain * np.sin(2*np.pi*hz*time) * np.exp(-time * decay)
            place(hit, at, level, 1.5)

        place(a, first)
        place(b, answer, 1 if i == 6 else .86, 1 if i == 6 else 1.6)
        events = []
        if i == 1:
            for delay, level in [(.025, .10), (.132, .065), (.202, .042)]:
                strike(answer+len(b)+ticks(delay), level, [(431, 36, 1), (1261, 21, .38), (2107, 44, .23)])
        if i == 6:
            # Twice, a wait for an answer, then twice again. Lio never speaks.
            for delay, level in [(.34, .24), (.61, .21), (1.57, .26), (1.89, .19)]:
                at = rest + ticks(delay)
                events.append(round(at/RATE, 3))
                strike(at, level, [(164, 31, 1), (319, 41, .5), (717, 21, .26), (1471, 45, .14)])
            strike(rest+ticks(2.56), .035, [(1217, 19, 1), (2976, 42, .42)])
        tape = np.tanh(band(tape, 93, 7400) * 1.28)
        tape += band(rng.normal(size=total), 200, 6300) * .0017
        tape[:ticks(.05)] *= np.linspace(0, 1, ticks(.05))
        tape[-ticks(.13):] *= np.linspace(1, 0, ticks(.13))
        name = digest(row['key'])[:20] + '.mp3'
        source = out / f'mix-{i}.wav'
        sf.write(source, tape, RATE)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(source), '-af',
                        'loudnorm=I=-18:TP=-2:LRA=7', '-ar', str(RATE), '-b:a', '112k', str(out / name)], check=True)
        takes[name] = dict(engine='qwen3-tts', model=BASE, revision=caller['revision'],
                           speaker=row['profile']['id'], text=row['text'], cast=[caller, caller2],
                           nurse=json.loads((out/'nurse.json').read_text()), seconds=round(total/RATE, 3),
                           response=round(answer/RATE, 3), knocks=events, mix='scripts/record-ward-roll.py')
        print(i, name, takes[name]['seconds'], takes[name]['response'], events)
    (out / 'takes.json').write_text(json.dumps(takes, indent=2) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--mix-only', action='store_true')
    args = parser.parse_args()
    rows = [r for r in json.loads((ROOT / 'assets/voice-catalog.json').read_text()) if r.get('scene') == 'ward-transfer']
    if len(rows) != 6:
        raise ValueError('Export the current voice catalog first')
    args.output.mkdir(exist_ok=True, parents=True)
    if not args.mix_only:
        record(args.output, rows)
    mix(args.output, rows)


if __name__ == '__main__':
    main()
