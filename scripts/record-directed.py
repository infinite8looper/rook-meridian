#!/usr/bin/env python3
"""Record directed takes of game dialogue, and keep only those that win a blind comparison.

    python scripts/record-directed.py record  [selection]   make and measure candidate takes
    python scripts/record-directed.py listen  [selection]   compare them blind with the installed take
    python scripts/record-directed.py report  [selection]   counts, and the lines kept as they were
    python scripts/record-directed.py install [selection]   copy the winners into assets/voices

Every stage resumes: run it again after a stop and it continues. `record` and `listen` can
run at the same time. docs/VOICE-PRODUCTION.md ("Directed takes") describes the environment.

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
import os
from pathlib import Path
import re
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
SPELLINGS = {'okay': 'ok', 'mister': 'mr', 'missus': 'mrs', 'doctor': 'dr', 'kilometre': 'kilometer',
             'kilometres': 'kilometers', 'metres': 'meters', 'metre': 'meter', 'grey': 'gray', 'alright': 'allright',
             'armour': 'armor', 'harbour': 'harbor', 'colour': 'color', 'centre': 'center', 'percent': '%'}


def words(text):
    text = text.lower().replace('’', "'").replace('%', ' percent ')
    text = re.sub(r"[^a-z0-9' ]", ' ', text).replace("'", '')
    return [SPELLINGS.get(w, NUMBERS.get(w, w)) for w in text.split()]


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
    parts = [PRONUNCIATIONS.get(w) for w in text.split()]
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
    made_by_hand = {n for n, t in load_json(ROOT/'assets/voice-takes.json').items() if any(k in t for k in HAND_MADE)}
    for name in names:
        if name in made_by_hand and not args.lines:
            continue
        entry, record = direction.get(name), catalog.get(name)
        if not entry or not record or args.group and entry.get('group') not in args.group:
            continue
        if args.speaker and args.speaker not in (record['speaker'], record['profile']['id']):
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
        rows = [(row, line) for row, line in rows if line.get('state', 'retry') == 'retry']
        if not rows:
            if args.follow and any(load_json(WORK/r['name'][:-4]/'line.json', {}).get('state') == 'ready' for r in select(args)):
                time.sleep(20)
                continue
            break
        rows.sort(key=lambda x: -len(x[1].get('rounds', [])))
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
        good = [c for c in line.setdefault('takes', []) if c['round'] == len(line.get('rounds', []))]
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
                sf.write(folder/(take['id']+'.wav'), cut, RATE, subtype='PCM_16')
                good.append(take)
            line['takes'].append(take)
        line['recipe'] = {'engine': 'voxcpm2', 'model': MODEL, 'revision': Path(snapshot).name,
                          'inference_timesteps': args.steps, 'cfg_value': args.cfg, 'reference_sha256': digest}
        line['state'] = 'ready' if good else 'kept'
        if not good:
            line['why'] = 'no usable take: '+line['takes'][-1]['reject'] if line['takes'] else 'no usable take'
        save_json(folder/'line.json', line)
        print('%s %-16s %d of %d usable, %d left | %s' % (time.strftime('%H:%M:%S'), row['speaker'][:16], len(good), attempts,
                                                         len(rows)-1, row['text'][:60]), flush=True)


def decode_from(samples):
    """24 kHz to 16 kHz through the same resampler as every other measurement."""
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-f', 'f32le',
                          '-ar', '16000', '-'], input=samples.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


JUDGE = 'mlx-community/gemma-4-12B-it-4bit'
OLD_VOICES = ('Elias Rook', 'Nami Kade')
HAND_MADE = ('mix', 'cast', 'knocks', 'excerpt_of', 'source_clip', 'synthesis_text', 'edit_segments')


class Judge:
    """A local model that hears audio. Answers are read from its token probabilities, so they repeat exactly."""
    def __init__(self):
        from huggingface_hub import snapshot_download
        from mlx_vlm import load
        self.model, self.processor = load(snapshot_download(JUDGE))
        self.tokens = getattr(self.processor, 'tokenizer', self.processor)

    def choose(self, question, clips, options):
        import mlx.core as mx
        import numpy as np
        from mlx_vlm.generate import stream_generate
        from mlx_vlm.prompt_utils import apply_chat_template
        text = apply_chat_template(self.processor, self.model.config, question, num_audios=len(clips))

        def answer():
            for step in stream_generate(self.model, self.processor, text, audio=[str(c) for c in clips], max_tokens=1,
                                        temperature=0, prefill_step_size=128):
                return np.asarray(mx.array(step.logprobs).astype(mx.float32)).ravel()
        log = on_gpu(answer)
        ids = [self.tokens.encode(o, add_special_tokens=False)[-1] for o in options]
        share = np.exp(log[ids]-log[ids].max())
        return share/share.sum()

    def rate(self, clip, row):
        """How well one take follows its direction, 0 to 9. Used only to choose between new takes."""
        share = self.choose('You are a strict dialogue director. The actor was asked to say: "%s"\nDirection: %s\n'
                            'Listen to how the line is performed: loudness, speed, pitch, pauses, feeling. How well does the '
                            'delivery match the direction? 0 = flat or wrong feeling, 9 = exactly right. Answer with one digit.'
                            % (row['text'], row['play']), [clip], list('0123456789'))
        return float(sum(i*x for i, x in enumerate(share)))

    def votes(self, old, new, row):
        """Two fresh votes between the installed take and the new one, one in each order: P(new) for each."""
        question = ('You are a strict dialogue director. Two takes of the same line follow: "%s"\nDirection: %s\n'
                    'Listen to how each take is performed: loudness, speed, pitch, pauses, feeling. Which take performs the '
                    'direction better? Answer 1 for the first take or 2 for the second take.' % (row['text'], row['play']))
        return [float(self.choose(question, [old, new], ['1', '2'])[1]), float(self.choose(question, [new, old], ['1', '2'])[0])]


def leveled(source, destination, rate=16000):
    """The same loudness for every take, so that volume does not decide."""
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(source), '-af', 'loudnorm=I=-18:TP=-2:LRA=7', '-ar', str(rate),
                    '-ac', '1', str(destination)], check=True)
    return destination


def listen(args):
    lock = open(WORK/'listen.lock', 'w')
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    judge, cast = Judge(), Cast()
    while True:
        lines = [(r, load_json(WORK/r['name'][:-4]/'line.json', {})) for r in select(args)]
        ready = [(r, line) for r, line in lines if line.get('state') == 'ready']
        if not ready:
            if args.follow and any(line.get('state', 'retry') == 'retry' for _, line in lines):
                time.sleep(20)
                continue
            break
        row, line = ready[0]
        folder, number = WORK/row['name'][:-4], len(line.setdefault('rounds', []))
        takes = [t for t in line['takes'] if t['round'] == number and not t['reject']]
        for take in takes:
            take['rate'] = round(judge.rate(leveled(folder/(take['id']+'.wav'), folder/'judge-new.wav'), row), 3)
        best = max(takes, key=lambda t: t['rate'])
        verdict = {'take': best['id']}
        if line['installed']:
            leveled(ROOT/'assets/voices'/row['name'], folder/'judge-old.wav')
            leveled(folder/(best['id']+'.wav'), folder/'judge-new.wav')
            verdict['votes'] = [round(v, 3) for v in judge.votes(folder/'judge-old.wav', folder/'judge-new.wav', row)]
            count = sum(v > .5 for v in verdict['votes'])
            verdict['result'] = ('loss', 'tie', 'win')[count]
        else:
            verdict['result'] = 'new'
        line['rounds'].append(verdict)
        # One voice per character matters more than a tie for lines made from a reference that was replaced.
        old_voice = (cast.takes.get(row['name'], {}).get('reference_sha256') != cast.main[row['speaker']][0]
                     and row['speaker'] in OLD_VOICES)
        if verdict['result'] in ('win', 'new') or verdict['result'] == 'tie' and old_voice:
            line.update(state='won', chosen=best['id'], why='old reference voice' if verdict['result'] == 'tie' else '')
        elif len(line['rounds']) < args.rounds:
            line['state'] = 'retry'
        else:
            line.update(state='kept', why='no new take won both votes')
        for wav in folder.glob('*.wav'):
            if wav.stem != line.get('chosen'):
                wav.unlink()
        save_json(folder/'line.json', line)
        print(time.strftime('%H:%M:%S'), row['speaker'][:16].ljust(16), verdict['result'], verdict.get('votes'), line['state'],
              '|', row['text'][:60], flush=True)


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
        source, target = folder/(take['id']+'.wav'), ROOT/'assets/voices'/row['name']
        gain = -18-loudness(source)
        partial = folder/'install.mp3'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(source), '-af',
                        'volume=%.2fdB,alimiter=limit=0.79:attack=2:release=40:level=disabled' % gain, '-ar', str(RATE), '-ac', '1',
                        '-b:a', '128k', str(partial)], check=True)
        entry = {'clip': row['name'], 'speaker': row['speaker'], 'text': row['text'], 'group': row.get('group'),
                 'result': line['rounds'][-1]['result'], 'votes': line['rounds'][-1].get('votes'), 'rounds': len(line['rounds'])}
        if target.exists():
            entry.update(restore_from=base, replaced_sha256=hashlib.sha256(target.read_bytes()).hexdigest())
        recipe = {**line['recipe'], 'seed': take['seed'], 'speaker': row['speaker'], 'text': row['text'],
                  'direction': prompt(row, take['brief']), 'reference_text': references[row['speaker']][1]}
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
    return float(json.loads(log[log.rindex('{'):])['input_i'])


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('stage', choices=('record', 'listen', 'report', 'install'))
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
    parser.add_argument('--follow', action='store_true', help='keep recording while the listener still sends lines back')
    args = parser.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    {'record': record, 'listen': listen, 'report': report, 'install': install}[args.stage](args)


if __name__ == '__main__':
    main()
