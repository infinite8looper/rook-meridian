#!/usr/bin/env python3
"""Record static candidates from the official Breeze TTS 2 local API.
No endpoint, credentials, model or inference dependency is shipped to the browser.
"""
import argparse, hashlib, json, pathlib, subprocess, urllib.request, uuid, wave
ROOT = pathlib.Path(__file__).resolve().parents[1]

def multipart(fields, reference=None):
    boundary = 'rook-' + uuid.uuid4().hex
    parts = []
    for key, value in fields.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode())
    if reference:
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="ref_audio"; filename="reference.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode() + reference.read_bytes() + b'\r\n')
    parts.append(f'--{boundary}--\r\n'.encode())
    return b''.join(parts), 'multipart/form-data; boundary=' + boundary

def pcm_wave(pcm, destination):
    if len(pcm) < 9600 or len(pcm) % 2:
        raise ValueError('Breeze returned empty, truncated or invalid PCM audio')
    with wave.open(str(destination), 'wb') as out:
        out.setnchannels(1); out.setsampwidth(2); out.setframerate(24000); out.writeframes(pcm)

def synthesize(server, fields, destination, reference=None):
    data, content_type = multipart(fields, reference)
    request = urllib.request.Request(server.rstrip('/') + '/v1/audio/speech', data=data, headers={'Content-Type': content_type})
    with urllib.request.urlopen(request, timeout=300) as response:
        pcm = response.read()
    pcm_wave(pcm, destination)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--server', default='http://127.0.0.1:7860')
    parser.add_argument('--limit', type=int, default=4)
    parser.add_argument('--speaker', help='Canonical speaker name or recorded alias')
    parser.add_argument('--output', type=pathlib.Path, default=ROOT/'voice-production')
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()
    records = json.loads((ROOT/'assets/voice-catalog.json').read_text())
    if args.speaker:
        records = [r for r in records if args.speaker in (r['speaker'], r['profile']['id'])]
    records = records[:max(0, args.limit)]
    if args.dry_run:
        print(json.dumps([{'speaker': r['profile']['id'], 'key': r['key'], 'text': r['text'], 'direction': r['profile']['direction']} for r in records], indent=2)); return
    if not records:
        raise SystemExit('No dialogue matched the requested speaker/limit')
    with urllib.request.urlopen(args.server.rstrip('/')+'/v1/model', timeout=10) as response:
        model = json.load(response)
    if not model.get('model_digest'):
        raise ValueError('The server must report a model_digest for reproducible takes')
    args.output.mkdir(parents=True, exist_ok=True)
    metadata_path = args.output/'takes.json'
    metadata = json.loads(metadata_path.read_text()) if metadata_path.exists() else {}
    references = {}
    for record in records:
        profile = record['profile']; identity = profile['id']
        seed = int(hashlib.sha256(identity.encode()).hexdigest()[:8], 16) % 2147483647
        refname = hashlib.sha256((identity+model['model_digest']+profile['direction']).encode()).hexdigest()[:20]
        reference = args.output/(refname+'-reference.wav'); transcript = args.output/(refname+'-reference.json')
        if identity not in references:
            if not reference.exists() or not transcript.exists():
                synthesize(args.server, {'text': record['text'], 'instruction': profile['direction'], 'cfg_scale': 4, 'seed': seed}, reference)
                transcript.write_text(json.dumps({'text':record['text'],'speaker':identity,'model':model}, indent=2)+'\n')
            references[identity] = (reference, json.loads(transcript.read_text())['text'])
        reference, reftext = references[identity]
        name = hashlib.sha256(record['key'].encode()).hexdigest()[:20]
        recipe = {'engine':'breeze-tts-2','speaker':identity,'text':record['text'],'model':model,'seed':seed,'reference':refname,'reference_text':reftext,'direction':profile['direction']}
        destination = args.output/(name+'.mp3')
        if metadata.get(name+'.mp3') == recipe and destination.exists():
            continue
        raw = args.output/(name+'.wav')
        synthesize(args.server, {'text':record['text'],'ref_text':reftext,'seed':seed,'cfg_scale':1}, raw, reference)
        temporary = args.output/(name+'.partial.mp3')
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(raw),'-af','highpass=f=80,loudnorm=I=-18:TP=-2:LRA=7','-codec:a','libmp3lame','-b:a','96k',str(temporary)], check=True)
        temporary.replace(destination)
        metadata[name+'.mp3'] = recipe
        metadata_path.write_text(json.dumps(metadata, indent=2)+'\n')
        print('Recorded candidate: '+identity+' / '+name, flush=True)
    print('Candidates remain separate from shipped previews: '+str(args.output))

if __name__ == '__main__':
    main()
