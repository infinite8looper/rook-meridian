#!/usr/bin/env python3
"""Measure candidate voice takes and flag the ones that need another look.

    python scripts/check-voice-takes.py JOBS.json OUT.json

Runs offline in the voice environment described in docs/VOICE-PRODUCTION.md, with
faster-whisper added. The Qwen3 Base, Whisper small and Whisper base models must
already be in the Hugging Face cache.

JOBS.json is a list of objects:
    id       unique name for the take, for example the clip hash and seed offset
    path     audio file, relative to the current directory or absolute
    text     words the take should contain
    speaker  character name
    ref      optional audio of the reference voice

OUT.json maps each id to its measurements. Takes already there with the same path
and modification time are skipped, so an interrupted run can be repeated.
    dur, lead, tail, gap   length, silence at each end, longest silence inside (s)
    lufs, tp               loudness (LUFS) and true peak (dBTP) from FFmpeg loudnorm
    peak, clip             largest sample, number of samples at full scale
    floor                  3rd percentile of the level between first and last sound (dB)
    f0                     median pitch (Hz), a rough estimate
    wps                    script words per second between first and last sound
    small, base            transcripts from the two Whisper models
    ds, db                 differences from the script in each, as "script>heard"
    sim                    raw speaker-embedding cosine against ref
    emb                    speaker embedding

Raw sim is near 0.99 for any two voices. The summary printed at the end subtracts
the mean embedding of the takes in OUT.json first ("match"). With fewer than three
speakers in the file the match is left out, because the mean is then the voice itself.

Silence is anything below -45 dBFS in a 20 ms window. A take is flagged when
    both transcripts differ from the script   (homophones and names also land here)
    tail is over 0.35 s or under 0.03 s       (trim it, or fade and pad it)
    lead is over 0.95 s                       (longest in a sample of installed clips)
    gap is over 1.0 s
    lufs is outside -21.5 to -16
    tp is above -1 dBTP, or any sample reaches full scale
    wps is outside 2.0 to 5.0
    match is below 0.5
A flag is a reason to listen or record again. No measurement here judges acting,
accent or pronunciation.
"""
import argparse
import difflib
import json
import os
from pathlib import Path
import re
import subprocess

RATE = 24000
HOP = 240
WINDOW = 480
SILENCE_DB = -45
TTS_MODEL = 'mlx-community/Qwen3-TTS-12Hz-1.7B-Base-4bit'
NUMBERS = {'thirteen': '13', 'six': '6', 'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'eleven': '11',
           'fourteen': '14', 'thirty': '30', 'eight': '8', 'ten': '10', 'twelve': '12'}


def words(text):
    text = text.lower().replace('’', "'").replace('-', ' ')
    text = re.sub(r"[^a-z0-9' ]", ' ', text)
    return [NUMBERS.get(word, word) for word in text.replace("'", '').split()]


def word_differences(script, heard):
    script, heard = words(script), words(heard)
    differences = []
    for kind, i, j, k, l in difflib.SequenceMatcher(None, script, heard, autojunk=False).get_opcodes():
        # Joining the words ignores a compound split differently by Whisper.
        if kind != 'equal' and ''.join(script[i:j]) != ''.join(heard[k:l]):
            differences.append(' '.join(script[i:j])+'>'+' '.join(heard[k:l]))
    return differences


def decode(path, rate=RATE):
    import numpy as np
    result = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', str(rate), '-'],
                            capture_output=True, check=True)
    return np.frombuffer(result.stdout, np.float32)


def loudness(path):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(path), '-af', 'loudnorm=print_format=json', '-f', 'null', '-'],
                         capture_output=True, text=True, check=True).stderr
    return json.JSONDecoder().raw_decode(log[log.rindex('{'):])[0]


def pitch(samples):
    """Median autocorrelation pitch over the voiced 50 ms frames."""
    import numpy as np
    found = []
    for start in range(0, len(samples)-1200, 480):
        frame = samples[start:start+1200]
        if np.sqrt((frame*frame).mean()) < .02:
            continue
        frame = (frame-frame.mean())*np.hanning(1200)
        correlation = np.fft.irfft(abs(np.fft.rfft(frame, 4096))**2)[:480]
        lag = 60+correlation[60:400].argmax()
        if correlation[lag] > .35*correlation[0]:
            found.append(RATE/lag)
    return float(np.median(found)) if found else 0


def levels(samples, text):
    import numpy as np
    rms = np.sqrt(np.convolve(samples*samples, np.ones(WINDOW)/WINDOW, 'same')[::HOP]+1e-12)
    db = 20*np.log10(rms)
    sound = np.where(db > SILENCE_DB)[0]
    if not len(sound):
        raise ValueError('The take is silent')
    first, last, step = sound[0], sound[-1], HOP/RATE
    seconds = len(samples)/RATE
    return {
        'dur': round(seconds, 2),
        'lead': round(float(first*step), 2),
        'tail': round(float(seconds-last*step), 2),
        'gap': round(float(np.diff(sound).max()*step), 2) if len(sound) > 1 else 0,
        'peak': round(float(abs(samples).max()), 3),
        'clip': int((abs(samples) >= .999).sum()),
        'floor': round(float(np.percentile(db[first:last+1], 3))),
        'f0': round(pitch(samples)),
        'wps': round(len(text.split())/max(1, last-first)/step, 2),
    }


def matches(takes, references):
    """Speaker similarity after removing what all the voices in the file share."""
    import numpy as np
    if len({take['speaker'] for take in takes.values()}) < 3:
        return {}
    mean = np.mean([take['emb'] for take in takes.values()], axis=0)

    def centred(embedding):
        embedding = np.asarray(embedding)-mean
        return embedding/max(1e-9, np.linalg.norm(embedding))
    return {name: float(centred(take['emb'])@centred(references[take['ref']]))
            for name, take in takes.items() if take.get('ref') in references}


def flags(take, match=None):
    found = []
    if take['ds'] and take['db']:
        found.append('words '+', '.join(take['ds']))
    if take['tail'] > .35 or take['tail'] < .03:
        found.append('tail %.2f' % take['tail'])
    if take['lead'] > .95:
        found.append('lead %.2f' % take['lead'])
    if take['gap'] > 1:
        found.append('gap %.2f' % take['gap'])
    if not -21.5 <= take['lufs'] <= -16:
        found.append('loudness %.1f' % take['lufs'])
    if take['tp'] > -1 or take['clip']:
        found.append('peak %.1f' % take['tp'])
    if not 2 <= take['wps'] <= 5:
        found.append('pace %.1f' % take['wps'])
    if match is not None and match < .5:
        found.append('match %.2f' % match)
    return found


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('jobs', type=Path)
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    jobs = json.loads(args.jobs.read_text())
    results = json.loads(args.out.read_text()) if args.out.exists() else {}

    os.environ['HF_HUB_OFFLINE'] = '1'
    import mlx.core as mx
    import numpy as np
    from faster_whisper import WhisperModel
    from huggingface_hub import snapshot_download
    from mlx_audio.tts.utils import load_model
    whisper = {name: WhisperModel(name, device='cpu', compute_type='int8', local_files_only=True, cpu_threads=3)
               for name in ('small', 'base')}
    tts = load_model(snapshot_download(TTS_MODEL))

    def embed(samples):
        vector = np.asarray(tts.extract_speaker_embedding(mx.array(samples)).astype(mx.float32)).ravel()
        return vector/np.linalg.norm(vector)

    references = {}
    for job in jobs:
        reference = job.get('ref')
        if reference and reference not in references:
            references[reference] = embed(decode(reference))
        modified = os.path.getmtime(job['path'])
        previous = results.get(job['id'])
        if previous and previous['path'] == job['path'] and previous['mtime'] == modified:
            continue
        samples = decode(job['path'])
        loud = loudness(job['path'])
        take = {'path': job['path'], 'mtime': modified, 'speaker': job['speaker'], 'text': job['text'],
                **levels(samples, job['text']), 'lufs': float(loud['input_i']), 'tp': float(loud['input_tp'])}
        speech = decode(job['path'], 16000)
        for name, model in whisper.items():
            take[name] = ' '.join(part.text.strip() for part in model.transcribe(speech, language='en', beam_size=5)[0])
        take['ds'] = word_differences(job['text'], take['small'])
        take['db'] = word_differences(job['text'], take['base'])
        embedding = embed(samples)
        if reference:
            take['ref'] = reference
            take['sim'] = round(float(embedding@references[reference]), 3)
        take['emb'] = [round(float(value), 5) for value in embedding]
        results[job['id']] = take
        args.out.write_text(json.dumps(results))
        print('Measured '+job['id'], flush=True)

    match = matches(results, references)
    for job in jobs:
        found = flags(results[job['id']], match.get(job['id']))
        if found:
            print(job['id'], job['speaker'], '|', '; '.join(found))
    print('%d takes measured' % len(jobs))


if __name__ == '__main__':
    main()
