#!/usr/bin/env python3
"""Record directed takes of game dialogue, and keep only those that win a blind comparison.

    python scripts/record-directed.py record  [selection]   make and measure candidate takes
    python scripts/record-directed.py ballot  [selection]   compare the picked takes blind with the installed ones
    python scripts/record-directed.py accept  [selection]   take a batch on measurement once its sample has passed
    python scripts/record-directed.py report  [selection]   counts, and the lines kept as they were
    python scripts/record-directed.py install [selection]   copy the winners into assets/voices

Every stage resumes: run it again after a stop and it continues. docs/VOICE-PRODUCTION.md ("Directed takes") describes the environment.

Direction comes from assets/voice-direction.json, one entry per clip name. Its "play" text is
the only part the speech model reads; "spoken" may respell or repunctuate the line for the
performance. Captions always keep the catalog text.

Selection: --group NAME (groups in assets/voice-direction.json), --speaker NAME, --keys FILE
(one clip name per line), --lines FILE (a story list: [{speaker,text,scene,direction,replaces}],
which needs the catalog to contain the new lines already).

A candidate is rejected before anyone listens if its words differ from the line, its voice is
far from the character's reference, it clips, or it overruns a fixed film slot.
"""
import argparse
import difflib
import fcntl
import hashlib
import json
from pathlib import Path
import random
import re
import shutil
import subprocess
import time

ROOT = Path(__file__).resolve().parents[1]
MODEL = 'mlx-community/VoxCPM2-bf16'
WHISPER = 'mlx-community/whisper-large-v3-turbo'
SPEAKER_MODEL = ('mlx-community/Step-Audio-2-token2wav', 'campplus.safetensors')
WORK = ROOT/'voice-production'/'directed'
RATE = 24000
CHANNELS = {'room': '', 'radio': ' Speaking into a headset microphone.',
            'combat': ' Speaking into a headset microphone in a cockpit during a fight.', 'pa': ''}
# Dialogue that a film starts at a fixed time. The take has to end inside its window.
SLOT_FILES = ('haven-opening.js', 'hearth-arrival.js')


def clip_name(key):
    return hashlib.sha256(key.encode()).hexdigest()[:20]+'.mp3'


def load_json(path, default=None):
    return json.loads(Path(path).read_text()) if Path(path).exists() else default


def save_json(path, value):
    path = Path(path)
    partial = path.with_suffix('.partial')
    partial.write_text(json.dumps(value, indent=1, ensure_ascii=False)+'\n')
    partial.replace(path)


def decode(path, rate=RATE):
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', str(rate), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


NUMBERS = dict(zip('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen '
                   'sixteen seventeen eighteen nineteen twenty'.split(), map(str, range(21))))
TENS = {'twenty': '20', 'thirty': '30', 'forty': '40', 'fifty': '50', 'sixty': '60', 'seventy': '70', 'eighty': '80',
        'ninety': '90'}
SPELLINGS = {'okay': 'ok', 'mister': 'mr', 'missus': 'mrs', 'doctor': 'dr', 'kilometre': 'kilometer',
             'kilometres': 'kilometers', 'metres': 'meters', 'metre': 'meter', 'grey': 'gray', 'alright': 'allright',
             'armour': 'armor', 'harbour': 'harbor', 'colour': 'color', 'centre': 'center', 'percent': '%'}


def words(text):
    text = re.sub(r'(?<=\d),(?=\d{3})', '', text.lower()).replace('’', "'").replace('%', ' percent ')
    text = re.sub(r"[^a-z0-9' ]", ' ', text).replace("'", '')
    found = []
    for word in text.split():
        number = TENS.get(word) or NUMBERS.get(word)
        if number and found and found[-1].isdigit() and len(number) == 1 and found[-1] in TENS.values():
            found[-1] = str(int(found[-1])+int(number))
        elif word == 'hundred' and found and found[-1].isdigit():
            found[-1] += '00'
        elif word == 'thousand' and found and found[-1].isdigit():
            found[-1] += '000'
        else:
            found.append(number or SPELLINGS.get(word, word))
    return found


def word_differences(script, heard):
    script, heard = words(script), words(heard)
    found = []
    for kind, i, j, k, l in difflib.SequenceMatcher(None, script, heard, autojunk=False).get_opcodes():
        if kind != 'equal' and ''.join(script[i:j]) != ''.join(heard[k:l]):
            found.append([' '.join(script[i:j]), ' '.join(heard[k:l])])
    return found


def sounds(text):
    """Pronunciations of a phrase, without stress marks, when every word is in the CMU dictionary."""
    import itertools
    global PRONUNCIATIONS
    if PRONUNCIATIONS is None:
        import cmudict
        PRONUNCIATIONS = {}
        for word, phones in cmudict.entries():
            PRONUNCIATIONS.setdefault(word.replace("'", ''), set()).add(re.sub(r'[0-9]', '', ' '.join(phones)))
    spelled = {digits: word for word, digits in {**TENS, **NUMBERS}.items()}
    parts = [PRONUNCIATIONS.get(spelled.get(w, w)) for w in text.split()]
    return {' '.join(x) for x in itertools.product(*parts)} if parts and all(parts) else set()


PRONUNCIATIONS = None


def names_in(text):
    """Words that a transcriber has no fair chance of spelling: names inside a sentence, or known cast and places."""
    return {w for token in re.findall(r"[A-Z][A-Za-z’']+", text) for w in words(token)}


def wrong_words(text, heard, allowed=()):
    """Differences that are not a name spelled another way and not already heard in the installed take."""
    names, allowed = names_in(text), {tuple(x) for x in allowed}
    bad = []
    for wanted, got in word_differences(text, heard):
        close = difflib.SequenceMatcher(None, wanted.replace(' ', ''), got.replace(' ', '')).ratio()
        if sounds(wanted) & sounds(got):
            continue
        if (wanted, got) in allowed and close > .4:
            continue
        if wanted and got and close >= .5 and set(wanted.split()) & names and len(got.split()) <= len(wanted.split())+1:
            continue
        bad.append([wanted, got])
    return bad


def on_gpu(work, tries=8):
    """macOS stops a long GPU job when the screen needs the GPU. Wait a moment and do it again."""
    for attempt in range(tries):
        try:
            return work()
        except RuntimeError as error:
            if 'METAL' not in str(error) or attempt == tries-1:
                raise
            time.sleep(3+attempt*5)


class Cast:
    """Each character's reference voice, and the line read in it."""
    def __init__(self):
        self.takes = load_json(ROOT/'assets/voice-takes.json')
        self.files = {}
        self.cache = {}
        for path in [*(ROOT/'docs/voice-auditions').rglob('*.mp3'), *(ROOT/'assets/voices').glob('*.mp3')]:
            self.files.setdefault(path.stat().st_size, []).append(path)
        counts = {}
        for take in self.takes.values():
            digest = take.get('reference_sha256')
            if digest:
                counts.setdefault(take['speaker'], {}).setdefault((digest, take.get('reference_text')), 0)
                counts[take['speaker']][(digest, take.get('reference_text'))] += 1
        self.main = {speaker: max(c, key=c.get) for speaker, c in counts.items()}
        # A new character has no takes yet: use the voice designed for them.
        for card in (ROOT/'docs/voice-auditions').rglob('*.json'):
            record, clip = load_json(card), card.with_suffix('.mp3')
            record = record.get('record') if isinstance(record, dict) else None
            if record and clip.exists():
                self.main.setdefault(record['profile']['id'], (hashlib.sha256(clip.read_bytes()).hexdigest(), record['text']))
        self.paths = {}
        for paths in self.files.values():
            for path in paths:
                if 'voice-auditions' in str(path):
                    self.paths.setdefault(hashlib.sha256(path.read_bytes()).hexdigest(), path)

    def reference(self, speaker):
        """The clip most of this character's installed lines were made from."""
        if speaker not in self.main:
            raise ValueError('No reference recording for '+speaker)
        digest, text = self.main[speaker]
        if digest not in self.paths:
            for paths in self.files.values():
                for path in paths:
                    if hashlib.sha256(path.read_bytes()).hexdigest() == digest:
                        self.paths[digest] = path
        if digest not in self.paths:
            raise ValueError('The reference recording for '+speaker+' is missing')
        return self.paths[digest], text, digest


def film_slots():
    slots = {}
    for name in SLOT_FILES:
        source = (ROOT/'src'/name).read_text()
        for seconds, line in re.findall(r"seconds:([0-9.]+)[^{}]*?line:'((?:[^'\\]|\\.)*)'", source):
            slots[line.replace("\\'", "'").replace('’', "'")] = float(seconds)
    return slots


def from_old_reference(name, speaker, takes):
    """Rook and Kade were first recorded from other reference clips than most of their lines."""
    if speaker not in OLD_VOICES or name not in takes:
        return False
    counts = {}
    for take in takes.values():
        if take['speaker'] == speaker:
            counts[take.get('reference_sha256')] = counts.get(take.get('reference_sha256'), 0)+1
    return takes[name].get('reference_sha256') != max(counts, key=counts.get)


def select(args):
    direction = load_json(ROOT/'assets/voice-direction.json', {'lines': {}})['lines']
    catalog = {clip_name(r['key']): r for r in load_json(ROOT/'assets/voice-catalog.json')}
    wanted = None
    if args.keys:
        wanted = [x.strip() for x in args.keys.read_text().split('\n') if x.strip()]
    if args.lines:
        wanted = []
        for row in load_json(args.lines):
            match = [n for n, r in catalog.items() if r['text'].replace('’', "'") == row['text'].replace('’', "'")
                     and row['speaker'] in (r['speaker'], r['profile']['id'])]
            if not match:
                raise SystemExit('Not in the catalog yet: '+row['speaker']+' — '+row['text'])
            for name in match:
                entry = direction.get(name, {})
                if row.get('direction'):
                    entry = {**entry, 'play': row['direction'], 'context': row.get('scene', '')}
                direction[name] = {'channel': 'room', 'group': 'story', **entry}
                wanted.append(name)
    rows = []
    names = wanted or direction
    takes = load_json(ROOT/'assets/voice-takes.json')
    made_by_hand = {n for n, t in takes.items() if any(k in t for k in HAND_MADE)}
    for name in names:
        if name in made_by_hand and not args.lines:
            continue
        entry, record = direction.get(name), catalog.get(name)
        if not entry or not record or args.group and entry.get('group') not in args.group:
            continue
        if args.speaker and args.speaker not in (record['speaker'], record['profile']['id']):
            continue
        if args.measured and abs(energy(entry)) < .2 and not from_old_reference(name, record['profile']['id'], takes):
            continue
        rows.append({'name': name, 'text': record['text'], 'speaker': record['profile']['id'], **entry})
    return rows[:args.limit] if args.limit else rows


def prompt(row, brief=False):
    """The direction as the model reads it. The brief form leaves out the closing acting note.

    Neither form was better every time in tests, so a round alternates between them."""
    play = row['play'].strip()
    if brief:
        play = ' '.join(re.split(r'(?<=[.])\s+', play)[:2])
    return (play if play.endswith('.') else play+'.')+CHANNELS[row.get('channel', 'room')]


def measure(samples, text):
    import librosa
    import numpy as np
    frame = np.sqrt(np.convolve(samples*samples, np.ones(480)/480, 'same')[::240]+1e-12)
    level = 20*np.log10(frame)
    sound = np.where(level > max(-50, level.max()-38))[0]
    first, last = sound[0]/100, (sound[-1]+1)/100
    low = decode_rate(samples)
    f0 = librosa.yin(low, fmin=65, fmax=500, sr=12000, frame_length=768, hop_length=192)
    energy = librosa.feature.rms(y=low, frame_length=768, hop_length=192)[0][:len(f0)]
    voiced = f0[(energy > .12*energy.max()) & (f0 > 70) & (f0 < 480)]
    semitones = 12*np.log2(voiced/np.median(voiced)) if len(voiced) > 5 else np.zeros(2)
    gaps = np.diff(sound)
    return {'first': round(first, 2), 'last': round(last, 2), 'seconds': round(last-first, 2),
            'gap': round(float(gaps.max()/100), 2) if len(gaps) else 0,
            'floor': round(float(np.percentile(level[sound[0]:sound[-1]+1], 3)-level.max()), 1),
            'pitch': round(float(np.median(voiced))) if len(voiced) > 5 else 0,
            'range': round(float(np.percentile(semitones, 90)-np.percentile(semitones, 10)), 1),
            'clip': int((abs(samples) >= .999).sum()),
            'pace': round(len(text.split())/max(.1, last-first), 2)}


def decode_rate(samples):
    return (samples[:len(samples)//2*2].reshape(-1, 2).mean(1)).astype(float)


def trim(samples, measured, slot=None):
    """Leave 60 ms before the first sound and 200 ms after the last, with short fades."""
    import numpy as np
    start = max(0, int((measured['first']-.06)*RATE))
    end = min(len(samples), int((measured['last']+.2)*RATE))
    cut = np.array(samples[start:end])
    fade = int(.012*RATE)
    cut[:fade//2] *= np.linspace(0, 1, fade//2)
    cut[-fade:] *= np.linspace(1, 0, fade)
    spare = int((measured['last']+.2)*RATE)-len(samples)
    return np.concatenate([cut, np.zeros(max(0, spare), cut.dtype)])


def record(args):
    import mlx.core as mx
    import numpy as np
    import soundfile as sf
    from huggingface_hub import hf_hub_download, snapshot_download
    from mlx_audio.stt.utils import load_model as load_stt
    from mlx_audio.tts.models.lingv3_tts.speaker import SpeakerEncoder
    from mlx_audio.tts.utils import load_model
    lock = open(WORK/'record.lock', 'w')
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    cast, slots = Cast(), film_slots()
    snapshot = snapshot_download(MODEL)
    model, stt = load_model(snapshot), load_stt(snapshot_download(WHISPER))
    encoder = SpeakerEncoder(hf_hub_download(*SPEAKER_MODEL))

    def embed(samples16):
        vector = np.asarray(encoder(samples16, 16000)).ravel()
        return vector/np.linalg.norm(vector)

    def hear(samples16):
        return stt.generate(mx.array(samples16), language='en').text.strip()
    references = {}
    while True:
        rows = [(row, load_json(WORK/row['name'][:-4]/'line.json', {})) for row in select(args)]
        rows = [(row, line) for row, line in rows if line.get('state', 'retry') in ('retry', 'ready')]
        if not rows:
            break
        rows.sort(key=lambda x: -len(x[1].get('rounds', [])))
        if shutil.disk_usage(ROOT).free < 4e9:
            raise SystemExit('Less than 4 GB free: recording stopped. Run it again when there is room.')
        row, line = rows[0]
        folder = WORK/row['name'][:-4]
        folder.mkdir(exist_ok=True)
        path, _, digest = cast.reference(row['speaker'])
        if row['speaker'] not in references:
            references[row['speaker']] = embed(decode(path, 16000))
        identity = references[row['speaker']]
        installed = ROOT/'assets/voices'/row['name']
        if 'installed' not in line:
            if installed.exists():
                old, old16 = decode(installed), decode(installed, 16000)
                heard = hear(old16)
                line['installed'] = {**measure(old, row['text']), 'match': round(float(embed(old16)@identity), 3),
                                     'heard': heard, 'differs': word_differences(row['text'], heard)}
            else:
                line['installed'] = None
        old = line['installed']
        slot = slots.get(row['text'].replace('’', "'"))
        # A radio call is started by the mission clock. Much longer takes would be cut off by the next one.
        limit = slot-.05 if slot else max(old['seconds']*1.3, old['seconds']+1.2) if old and row['channel'] != 'room' else \
            max(old['seconds']*1.7, old['seconds']+2.5) if old else 999
        line.update(row)
        tries = line.setdefault('tries', 0)
        takes = args.takes if row.get('level', 2) > 1 else max(2, args.takes-1)
        good = [c for c in line.setdefault('takes', []) if c['round'] == len(line.get('rounds', [])) and not c['reject']]
        attempts = 0
        while len(good) < takes and attempts < takes+4:
            attempts += 1
            tries += 1
            seed = (int(row['name'][:8], 16)+tries*7919) % 2**32
            brief = tries % 2 == 0
            text = (row.get('spoken') or row['text']).replace('’', "'")

            def perform():
                mx.random.seed(seed)
                return list(model.generate(text=text, ref_audio=str(path), instruct=prompt(row, brief),
                                           inference_timesteps=args.steps, cfg_value=args.cfg))
            results = on_gpu(perform)
            samples = np.concatenate([np.asarray(r.audio).reshape(-1) for r in results]).astype(np.float32)
            raw = folder/'raw.wav'
            sf.write(raw, samples, results[0].sample_rate)
            samples = decode(raw)
            raw.unlink()
            if len(samples) < RATE*.3 or not np.isfinite(samples).all() or abs(samples).max() < .01:
                continue
            take = {'id': '%d-%d' % (len(line.get('rounds', [])), tries), 'seed': seed, 'brief': brief, 'round': len(line.get('rounds', [])),
                    **measure(samples, row['text'])}
            cut = trim(samples, take)
            samples16 = decode_from(cut)
            take['match'] = round(float(embed(samples16)@identity), 3)
            take['heard'] = hear(samples16)
            bad = wrong_words(row['text'], take['heard'], (old or {}).get('differs', ()))
            floor = min(args.match, (old or {}).get('match', 1)-.03)
            take['reject'] = ('words '+str(bad) if bad else 'voice %.2f' % take['match'] if take['match'] < floor else
                              'long %.1f' % take['seconds'] if take['seconds'] > limit else
                              'pause %.1f' % take['gap'] if take['gap'] > 1.6 else 'clipped' if take['clip'] > 3 else '')
            line['tries'] = tries
            if not take['reject']:
                sf.write(folder/(take['id']+'.flac'), cut, RATE, subtype='PCM_16')
                good.append(take)
            line['takes'].append(take)
        line['recipe'] = {'engine': 'voxcpm2', 'model': MODEL, 'revision': Path(snapshot).name,
                          'inference_timesteps': args.steps, 'cfg_value': args.cfg, 'reference_sha256': digest}
        if good:
            moved = pick(folder, row, line)
            if not moved and len(line['rounds']) < args.rounds:
                line['state'] = 'retry'
            elif not line['installed']:
                line.update(state='won', result='new')
        elif line.get('chosen'):
            line['state'] = 'picked'
        else:
            line.update(state='kept', why='no usable take: '+(line['takes'][-1]['reject'] if line['takes'] else 'silent'))
        save_json(folder/'line.json', line)
        print('%s %-16s %d of %d usable, %d left | %s' % (time.strftime('%H:%M:%S'), row['speaker'][:16], len(good), attempts,
                                                         len(rows)-1, row['text'][:60]), flush=True)


def decode_from(samples):
    """24 kHz to 16 kHz through the same resampler as every other measurement."""
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-f', 'f32le',
                          '-ar', '16000', '-'], input=samples.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


OLD_VOICES = ('Elias Rook', 'Nami Kade')
HAND_MADE = ('mix', 'cast', 'knocks', 'excerpt_of', 'source_clip', 'synthesis_text', 'edit_segments')


# Words in a direction that ask for more or less energy: loudness, speed, pitch and feeling, with their weights.
ENERGY = (
    (1, r'\b(loud\w*|strong\w*|raised?|project\w*|shout\w*|barks?|pushed|forceful|punch|above speaking|above conversational|'
        r'over engines|over the (?:engine|fight|guns))\b',
     r'\b(soft\w*|quiet\w*|hushed|muted|subdued|very close|murmur|under (?:his|her|the) breath|restrained volume|'
     r'contained volume|controlled volume|gentle|little quiet)\b'),
    (.7, r'\b(fast\w*|quick\w*|rapid\w*|brisk\w*|hurried|hurry|rush\w*|clipped|breathless)\b',
     r'\b(slow\w*|measured|unhurried|leisurely|deliberate\w*|drawn|lingers?|drowsy|easy pace|long pause|long beat)\b'),
    (.6, r'\b(high\w*|rising|bright\w*|pitch up|pitch jump\w*|lift\w*|shrill)\b',
     r'\b(low\w*|deep\w*|pitch\w* down|down in pitch|drop\w*|dipp?\w*|heavy)\b'),
    (1, r'\b(panic\w*|alarm\w*|urgen\w*|fear\w*|frighten\w*|command\w*|excite\w*|strain\w*|combat|fight)\b',
     r'\b(grief|sorrow|tender\w*|weary|tired|intima\w*|regret|dazed|sad\w*|wistful|nostalg\w*|resign\w*)\b'))


def energy(row):
    """-1 for a slow, quiet, low delivery to 1 for a fast, loud, high one, read from the direction."""
    play, total = row['play'].lower(), 0
    for weight, more, less in ENERGY:
        up, down = len(re.findall(more, play)), len(re.findall(less, play))
        total += weight*((up > down)-(up < down))
    return max(-1, min(1, total/2.2+(.25 if row.get('channel') == 'combat' else 0)))


def delivery(clip):
    """Pitch (semitones), length (log seconds), brightness (dB) and share of silence, as one energy score.

    The weights were fitted to 169 takes of 13 lines scored by a listening model. Left out one line at a
    time, the score chose the same take as that listener in 75% of pairs it heard as clearly different."""
    import librosa
    import numpy as np
    x = librosa.load(clip, sr=16000)[0]
    f0 = librosa.yin(x, fmin=65, fmax=500, sr=16000, frame_length=1024, hop_length=160)
    rms = librosa.feature.rms(y=x, frame_length=640, hop_length=160)[0][:len(f0)]
    db = 20*np.log10(rms+1e-5)
    voiced = (db > db.max()-25) & (f0 > 70) & (f0 < 480)
    sound = np.where(db > db.max()-35)[0]
    power = np.abs(librosa.stft(x, n_fft=512, hop_length=160))**2
    hertz = librosa.fft_frequencies(sr=16000, n_fft=512)
    n = min(len(voiced), power.shape[1])
    high = power[(hertz > 1000) & (hertz < 5000)].sum(0)[:n][voiced[:n]].mean()
    low = power[(hertz > 80) & (hertz <= 1000)].sum(0)[:n][voiced[:n]].mean()
    return (.79*np.median(12*np.log2(f0[voiced]/100))/1.918-.37*np.log(max(.2, (sound[-1]-sound[0])/100))/.142
            + .5*10*np.log10((high+1e-9)/(low+1e-9))/2.805-.74*np.mean(db[sound[0]:sound[-1]] < db.max()-30)/.063)


def leveled(source, destination, rate=16000):
    """The same loudness for every take, so that volume does not decide."""
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(source), '-af', 'loudnorm=I=-18:TP=-2:LRA=7', '-ar', str(rate),
                    '-ac', '1', str(destination)], check=True)
    return destination


def pick(folder, row, line):
    """Choose one of the new takes by measured delivery. Nobody has listened at this point.

    The installed take is measured too. Where the direction asks for more or less energy and no new take
    moves that way, the line gets another round."""
    number = len(line.setdefault('rounds', []))
    takes = [t for t in line['takes'] if t['round'] == number and not t['reject']]
    # A name the transcriber misspelled may also have been said wrong, so takes it heard exactly come first.
    takes = [t for t in takes if not word_differences(row['text'], t['heard'])] or takes
    heard = folder/'level.wav'
    for take in takes:
        take['delivery'] = round(float(delivery(leveled(folder/(take['id']+'.flac'), heard))), 2)
    # A direction that asks for neither more nor less energy gets the take nearest the middle of the round.
    wanted, middle = energy(row), sorted(t['delivery'] for t in takes)[len(takes)//2]
    plain = abs(wanted) < .2
    best = max(takes, key=lambda t: -abs(t['delivery']-middle) if plain else wanted*t['delivery'])
    margin = None
    if line['installed'] and not plain:
        margin = round(wanted*(best['delivery']-float(delivery(leveled(ROOT/'assets/voices'/row['name'], heard)))), 2)
    line['rounds'].append({'take': best['id'], 'energy': round(wanted, 2), 'margin': margin})
    chosen = max(line['rounds'], key=lambda r: r['margin'] if r['margin'] is not None else 99)
    line.update(chosen=chosen['take'], margin=chosen['margin'])
    line['state'] = 'picked'
    for audio in [*folder.glob('*.wav'), *folder.glob('*.flac')]:
        if audio.stem != line['chosen']:
            audio.unlink()
    return margin is None or margin > 0


QUESTION = """Listen to ballot.mp3 in the current directory with your own hearing. Do not use shell commands, scripts or transcription tools.
It holds {count} numbered pairs of takes for a story-driven space game. A computer voice says the pair number, then "one" before the first take and "two" after it, before the second. Both takes in a pair have the same words. You do not know how any take was made, and the order is random.
For each pair decide which take a dialogue director would use, given the direction. Judge emotion and its level, the right words carrying weight, natural timing, and a clean recording. The characters are restrained working pilots: a flat read loses, and so does overacting. If you truly cannot separate them, answer 0.
{pairs}
Reply with ONLY JSON, every pair present: {{"1": 1, "2": 2, ...}} where the value is 1 or 2 for the better take, or 0."""


def ballot(args):
    """Ask a listening model, through the agy command, to compare each picked take with the installed one.

    Each line gets two votes in two separate calls, once in each order. Pairs travel together in one sound
    file because calls are limited. --controls adds pairs whose answer is known, to check each call."""
    folder = WORK/'ballots'
    folder.mkdir(exist_ok=True)
    cast = Cast()
    lines = [(r, load_json(WORK/r['name'][:-4]/'line.json', {})) for r in select(args)]
    lines = [(r, line) for r, line in lines if line.get('state') == 'picked' and line['installed']]
    controls = load_json(args.controls, []) if args.controls else []
    if args.sample:
        # A batch too large to hear in full: judge a random sample of what the measurement would install.
        lines = [(r, line) for r, line in lines if (line.get('margin') or -1) > args.margin]
        lines = random.Random(args.seed).sample(lines, min(args.sample, len(lines)))
    room = args.pairs-len(controls)
    lines = lines[:room*(args.calls//2)]
    tally = []
    say = {}

    def spoken(word):
        if word not in say:
            say[word] = folder/('say-'+word.replace(' ', '-')+'.wav')
            if not say[word].exists():
                aiff = say[word].with_suffix('.aiff')
                subprocess.run(['say', '-v', 'Samantha', '-o', str(aiff), word], check=True)
                leveled(aiff, say[word], RATE)
                aiff.unlink()
        return decode(say[word])
    import numpy as np
    import soundfile as sf
    generator = random.Random(args.seed)
    for start in range(0, len(lines), room):
        part = lines[start:start+room]
        first = {row['name']: generator.random() < .5 for row, _ in part}
        for turn in (0, 1):
            work = folder/('%s-%d' % (part[0][0]['name'][:-4], turn))
            if (work/'answer.json').exists():
                continue
            work.mkdir(exist_ok=True)
            entries = [(row['name'], row, ROOT/'assets/voices'/row['name'], WORK/row['name'][:-4]/(line['chosen']+'.flac'))
                       for row, line in part]
            entries += [('control %d' % i, c, c['worse'], c['better']) for i, c in enumerate(controls)]
            generator.shuffle(entries)
            sound, key, described = [], {}, []
            for number, (name, row, old, new) in enumerate(entries, 1):
                new_first = first.get(name, generator.random() < .5) != bool(turn)
                key[str(number)] = {'name': name, 'new': 1 if new_first else 2}
                described.append('Pair %d. %s: "%s" Direction: %s' % (number, row['speaker'], row['text'], row['play']))
                clips = [decode(leveled(path, work/'one.wav', RATE)) for path in ((new, old) if new_first else (old, new))]
                gap = np.zeros(int(.35*RATE), np.float32)
                sound += [spoken('pair %d' % number), gap, spoken('one'), gap, clips[0], gap, spoken('two'), gap, clips[1], gap, gap]
            sf.write(work/'all.wav', np.concatenate(sound), RATE)
            # Keep the file small. agy refused one of 6.5 MB, though it has also refused smaller ones now and then.
            seconds = sum(map(len, sound))/RATE
            rate = next((r for r in (96, 64, 48, 40) if r*125*seconds < 4.2e6), 32)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(work/'all.wav'), '-b:a', '%dk' % rate, str(work/'ballot.mp3')], check=True)
            (work/'all.wav').unlink()
            (work/'one.wav').unlink()
            save_json(work/'key.json', key)
            inbox = work/'heard'
            inbox.mkdir(exist_ok=True)
            (work/'ballot.mp3').replace(inbox/'ballot.mp3')
            reply = subprocess.run(['agy', '-p', QUESTION.format(count=len(entries), pairs='\n'.join(described)), '--model', args.listener,
                                    '--print-timeout', '10m'], cwd=inbox, capture_output=True, text=True, stdin=subprocess.DEVNULL)
            text = reply.stdout
            try:
                answer = json.loads(text[text.index('{'):text.rindex('}')+1])
                if set(answer) != set(key):
                    raise ValueError('pairs missing')
            except ValueError as error:
                raise SystemExit('The listener gave no usable answer (%s): %s %s' % (error, text[-300:], reply.stderr[-300:]))
            save_json(work/'answer.json', answer)
            shutil.rmtree(inbox)
            good = [answer[n] == k['new'] for n, k in key.items() if k['name'].startswith('control')]
            new = [answer[n] == k['new'] for n, k in key.items() if not k['name'].startswith('control') and answer[n]]
            print(time.strftime('%H:%M:%S'), work.name, 'controls right %d of %d,' % (sum(good), len(good)),
                  'new take preferred %d of %d' % (sum(new), len(new)), flush=True)
        votes = {}
        for turn in (0, 1):
            work = folder/('%s-%d' % (part[0][0]['name'][:-4], turn))
            answer = load_json(work/'answer.json')
            for number, k in load_json(work/'key.json').items():
                votes.setdefault(k['name'], []).append(1 if answer[number] == k['new'] else 0 if not answer[number] else -1)
        for row, line in part:
            vote = votes[row['name']]
            result = 'win' if vote == [1, 1] else 'loss' if vote == [-1, -1] else 'tie'
            # One voice per character matters more than a tie for lines made from a reference that was replaced.
            old_voice = (row['speaker'] in OLD_VOICES and
                         cast.takes.get(row['name'], {}).get('reference_sha256') != cast.main[row['speaker']][0])
            line.update(votes=vote, result=result, old_voice=old_voice)
            tally.append(sum(vote))
            if args.sample:
                save_json(WORK/row['name'][:-4]/'line.json', line)
                continue
            line['state'] = 'won' if result == 'win' or result == 'tie' and old_voice else 'kept'
            line['why'] = '' if line['state'] == 'won' else 'the listener preferred the installed take' if result == 'loss' else 'split vote'
            save_json(WORK/row['name'][:-4]/'line.json', line)

    if tally:
        print('New take ahead on %d of %d lines, level on %d, behind on %d' % (sum(t > 0 for t in tally), len(tally),
              sum(t == 0 for t in tally), sum(t < 0 for t in tally)))


def accept(args):
    """Accept a batch on measurement, after its random sample has passed. Nobody has heard most of these takes."""
    rows = [(r, load_json(WORK/r['name'][:-4]/'line.json', {})) for r in select(args)]
    sample = [sum(line['votes']) for _, line in rows if line.get('votes') and line.get('state') == 'picked']
    share = sum(v > 0 for v in sample)/max(1, len(sample))
    if len(sample) < 20 or share < .7:
        raise SystemExit('The new take won %.0f%% of a sample of %d. At least 70%% of 20 is needed.' % (100*share, len(sample)))
    for row, line in rows:
        if line.get('state') != 'picked':
            continue
        if line.get('votes') and sum(line['votes']) < 0:
            line.update(state='kept', why='the listener preferred the installed take')
        elif (line.get('margin') or -1) > args.margin or line.get('margin') is None and from_old_reference(
                row['name'], row['speaker'], load_json(ROOT/'assets/voice-takes.json')):
            line.update(state='won', result=line['result'] if line.get('votes') else 'measured, not listened to')
        else:
            line.update(state='kept', why='no clear gain in measured delivery')
        save_json(WORK/row['name'][:-4]/'line.json', line)


def report(args):
    states, kept = {}, []
    for row in select(args):
        line = load_json(WORK/row['name'][:-4]/'line.json', {})
        key = (row.get('group'), line.get('state', 'not recorded'))
        states[key] = states.get(key, 0)+1
        if line.get('state') == 'kept':
            kept.append((line.get('why', ''), row['speaker'], row['text'][:70]))
    for (group, state), count in sorted(states.items(), key=str):
        print(group, state, count)
    for entry in sorted(kept):
        print('kept:', ' | '.join(entry))


def install(args):
    """Encode the winners and note what each one replaced, so that any clip can be put back from git."""
    metadata = load_json(ROOT/'assets/voice-takes.json')
    ledger_path = ROOT/'docs/pass-2027-01/voice-installs.json'
    ledger = load_json(ledger_path, [])
    references = {speaker: main for speaker, main in Cast().main.items()}
    base = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
    done = 0
    for row in select(args):
        folder = WORK/row['name'][:-4]
        line = load_json(folder/'line.json', {})
        if line.get('state') != 'won':
            continue
        if line['text'] != row['text'] or line['play'] != row['play']:
            raise SystemExit('The line or its direction changed after recording: '+row['name'])
        take = next(t for t in line['takes'] if t['id'] == line['chosen'])
        source, target = folder/(take['id']+'.flac'), ROOT/'assets/voices'/row['name']
        gain = -18-loudness(source)
        partial = folder/'install.mp3'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(source), '-af',
                        'volume=%.2fdB,alimiter=limit=0.79:attack=2:release=40:level=disabled' % gain, '-ar', str(RATE), '-ac', '1',
                        '-b:a', '128k', str(partial)], check=True)
        entry = {'clip': row['name'], 'speaker': row['speaker'], 'text': row['text'], 'group': row.get('group'),
                 'result': line.get('result', 'new'), 'votes': line.get('votes'), 'margin': line.get('margin')}
        if target.exists():
            entry.update(restore_from=base, replaced_sha256=hashlib.sha256(target.read_bytes()).hexdigest())
        recipe = {**line['recipe'], 'seed': take['seed'], 'speaker': row['speaker'], 'text': row['text'],
                  'direction': prompt(row, take['brief']), 'reference_text': references[row['speaker']][1]}
        recipe['judged'] = line.get('result', 'new')
        if row.get('spoken'):
            recipe['spoken_text'] = row['spoken']
        partial.replace(target)
        metadata[row['name']] = recipe
        ledger = [x for x in ledger if x['clip'] != row['name']]+[entry]
        line['state'] = 'installed'
        save_json(folder/'line.json', line)
        source.unlink()
        done += 1
    if done:
        (ROOT/'assets/voice-takes.json').write_text(json.dumps(metadata, indent=2)+'\n')
        ledger_path.parent.mkdir(parents=True, exist_ok=True)
        save_json(ledger_path, ledger)
        catalog = load_json(ROOT/'assets/voice-catalog.json')
        clips = {r['key']: 'assets/voices/'+clip_name(r['key']) for r in catalog if (ROOT/'assets/voices'/clip_name(r['key'])).exists()}
        (ROOT/'src/voice-clips.js').write_text('/* Recorded dialogue; provenance in assets/voice-takes.json. */\nObject.assign(VoiceBank.clips,'
                                               +json.dumps(clips, indent=2)+');\n')
        subprocess.run(['node', 'scripts/voice-review.cjs'], cwd=ROOT, stdout=subprocess.DEVNULL, check=True)
    print('Installed', done)


def loudness(path):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(path), '-af', 'loudnorm=print_format=json', '-f', 'null', '-'],
                         capture_output=True, text=True, check=True).stderr
    return float(json.JSONDecoder().raw_decode(log[log.rindex('{'):])[0]['input_i'])


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('stage', choices=('record', 'ballot', 'accept', 'report', 'install'))
    parser.add_argument('--group', action='append')
    parser.add_argument('--speaker')
    parser.add_argument('--keys', type=Path)
    parser.add_argument('--lines', type=Path)
    parser.add_argument('--limit', type=int)
    parser.add_argument('--takes', type=int, default=4, help='usable candidates to make for each line in a round')
    parser.add_argument('--steps', type=int, default=10)
    parser.add_argument('--cfg', type=float, default=2.0)
    parser.add_argument('--match', type=float, default=.62, help='lowest speaker similarity to the reference')
    parser.add_argument('--rounds', type=int, default=2, help='rounds of new takes before the installed one is kept')
    parser.add_argument('--measured', action='store_true', help='leave out lines whose direction asks for neither more nor less energy')
    parser.add_argument('--sample', type=int, default=0, help='ballot: judge this many of the takes above --margin')
    parser.add_argument('--margin', type=float, default=0, help='gain in measured delivery that counts as better')
    parser.add_argument('--pairs', type=int, default=40, help='pairs in one call to the listener')
    parser.add_argument('--calls', type=int, default=2, help='most calls to make to the listener')
    parser.add_argument('--controls', type=Path, help='known pairs: [{speaker,text,play,better,worse}]')
    parser.add_argument('--listener', default='gemini-4-carbon-medium', help='agy model')
    parser.add_argument('--seed', type=int, default=1)
    args = parser.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    {'record': record, 'ballot': ballot, 'accept': accept, 'report': report, 'install': install}[args.stage](args)


if __name__ == '__main__':
    main()
