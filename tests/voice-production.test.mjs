import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';
test('Breeze recording transport preserves text and reference bytes and validates PCM',()=>{
 const check=spawnSync('python3',['-c',`
import importlib.util,pathlib,tempfile,wave
from unittest.mock import patch
spec=importlib.util.spec_from_file_location('breeze','scripts/record-breeze.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
with tempfile.TemporaryDirectory() as directory:
 root=pathlib.Path(directory);ref=root/'ref.wav';ref.write_bytes(b'reference bytes')
 data,kind=m.multipart({'text':'Docking — ready.','seed':42},ref)
 assert 'Docking — ready.'.encode() in data and b'reference bytes' in data and b'name="ref_audio"' in data
 assert kind.startswith('multipart/form-data; boundary=rook-')
 class Response:
  def __enter__(self):return self
  def __exit__(self,*args):pass
  def read(self):return bytes(24000)
 with patch.object(m.urllib.request,'urlopen',return_value=Response()) as transport:
  out=root/'take.wav';m.synthesize('http://localhost:7860',{'text':'Ready'},out,ref)
  assert transport.call_args.args[0].full_url=='http://localhost:7860/v1/audio/speech'
 with wave.open(str(out)) as result:
  assert result.getframerate()==24000 and result.getnchannels()==1 and result.getnframes()==12000
 for invalid in [b'',bytes(99),bytes(9601)]:
  try:m.pcm_wave(invalid,root/'bad.wav');raise AssertionError('Invalid PCM accepted')
  except ValueError:pass
`],{encoding:'utf8'});assert.equal(check.status,0,check.stderr);
});
test('Breeze dry run produces a named cast plan without requiring an inference server',()=>{
 const result=spawnSync('python3',['scripts/record-breeze.py','--dry-run','--speaker','Elias Rook','--limit','2'],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);const rows=JSON.parse(result.stdout);assert.equal(rows.length,2);assert.ok(rows.every(r=>r.speaker==='Elias Rook'&&r.text&&r.direction&&r.key.includes('\n')));
});

test('Qwen cast audition plan uses four distinct identities and complete dialogue lines',()=>{
 const result=spawnSync('python3',['scripts/audition-voices.py','--dry-run'],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);const rows=JSON.parse(result.stdout);assert.equal(rows.length,4);assert.equal(new Set(rows.map(r=>r.profile.id)).size,4);assert.ok(rows.every(r=>r.text.length>=40&&r.profile.direction&&r.key));
});

test('reference recording plan binds dialogue to the matching audition and its audio hash',()=>{
 const result=spawnSync('python3',['scripts/record-qwen.py','--speaker','Rook','--limit','3','--dry-run'],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);const rows=JSON.parse(result.stdout);assert.equal(rows.length,3);assert.ok(rows.every(r=>r.speaker==='Elias Rook'&&r.text&&/^[a-f0-9]{64}$/.test(r.reference_sha256)));assert.equal(new Set(rows.map(r=>r.reference_sha256)).size,1);const full=spawnSync('python3',['scripts/record-qwen.py','--speaker','Elias Rook','--limit','3','--dry-run'],{encoding:'utf8'});assert.equal(result.stdout,full.stdout);
});

test('a scene recording batch uses each actor’s own reference and refuses ambiguous selection',()=>{
 const check=spawnSync('python3',['-c',`
import json,pathlib,subprocess,sys,tempfile
catalog=json.loads(pathlib.Path('assets/voice-catalog.json').read_text())
lines=[r for r in catalog if r.get('scene')=='quay-bakery']
actors={r['profile']['id'] for r in lines}
assert len(actors)==8 and len(lines)>=87
with tempfile.TemporaryDirectory() as d:
    for actor in actors:
        record=next(r for r in lines if r['profile']['id']==actor)
        stem=pathlib.Path(d)/actor.lower().replace(' ','-')
        stem.with_suffix('.json').write_text(json.dumps({'record':record}))
        stem.with_suffix('.mp3').write_bytes(actor.encode())
    cmd=[sys.executable,'scripts/record-qwen.py','--dry-run','--scene-cast','--references',d,'--limit','200']
    for extra in [[],['--scene','quay-bakery','--speaker','Wynn Bell'],['--scene','quay-bakery','--line','x']]:
        assert subprocess.run(cmd+extra,capture_output=True).returncode==2
    batch=json.loads(subprocess.check_output(cmd+['--scene','quay-bakery']))
    assert [r['key'] for r in batch]==[r['key'] for r in lines]
    import hashlib
    for take,line in zip(batch,lines):
        assert take['reference_sha256']==hashlib.sha256(line['profile']['id'].encode()).hexdigest()
`],{encoding:'utf8'});
 assert.equal(check.status,0,check.stderr);
});

test('candidate installer validates dialogue identity and rejects unsafe or stale batch entries before writing',()=>{
 const result=spawnSync('python3',['-c',`
import importlib.util,pathlib,json,tempfile,shutil
spec=importlib.util.spec_from_file_location('installer','scripts/install-voice-takes.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
catalog=json.loads(pathlib.Path('assets/voice-catalog.json').read_text())
source=pathlib.Path('docs/voice-auditions/rook-consistency');recipes=json.loads((source/'takes.json').read_text())
with tempfile.TemporaryDirectory() as work:
 out=pathlib.Path(work)
 for p in source.glob('*.mp3'):shutil.copyfile(p,out/p.name)
 (out/'takes.json').write_text(json.dumps(recipes));assert len(m.candidate_plan(out,catalog))==3
 name=next(iter(recipes))
 for changed in [{'../outside.mp3':recipes[name]},{name:{**recipes[name],'text':'Stale dialogue'}},{name:{**recipes[name],'speaker':'Wrong character'}}]:
  (out/'takes.json').write_text(json.dumps(changed))
  try:m.candidate_plan(out,catalog)
  except ValueError:pass
  else:raise AssertionError('Invalid candidate was accepted')
`],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);
});

test('cast audition tool accepts supporting roles and rejects unknown names',()=>{
 const valid=spawnSync('python3',['scripts/audition-voices.py','--speaker','Kojo Vale','--speaker','Ada Linn','--dry-run'],{encoding:'utf8'});assert.equal(valid.status,0,valid.stderr);const rows=JSON.parse(valid.stdout);assert.deepEqual(rows.map(r=>r.profile.id),['Kojo Vale','Ada Linn']);assert.notEqual(rows[0].profile.direction,rows[1].profile.direction);
 const invalid=spawnSync('python3',['scripts/audition-voices.py','--speaker','No such character','--dry-run'],{encoding:'utf8'});assert.notEqual(invalid.status,0);assert.match(invalid.stderr,/Unknown character/);
});

test('alternate casting preserves canonical dialogue while recording direction and seed',()=>{
 const args=['scripts/audition-voices.py','--speaker','Elias Rook','--direction','Natural conversational delivery.','--seed','112','--dry-run'];
 const result=spawnSync('python3',args,{encoding:'utf8'});assert.equal(result.status,0,result.stderr);
 const [row]=JSON.parse(result.stdout);assert.equal(row.audition_seed,112);assert.equal(row.profile.direction,'Natural conversational delivery.');assert.ok(row.key.startsWith('Elias Rook\n'));assert.ok(row.text.includes('Haven Seven'));
 const invalid=spawnSync('python3',['scripts/audition-voices.py','--direction','Same voice for everyone','--dry-run'],{encoding:'utf8'});assert.notEqual(invalid.status,0);assert.match(invalid.stderr,/exactly one/);
});

test('the installed Isar audition can voice another Isar line but cannot stand in for the port',()=>{
 const plan=speaker=>spawnSync('python3',['scripts/record-qwen.py','--dry-run','--scene','isar-flight',
  '--speaker',speaker,'--installed-reference','4a6fc88d1b93cf9d0632.mp3'],{encoding:'utf8'});
 const ship=plan('Isar');
 assert.equal(ship.status,0,ship.stderr);
 const line=JSON.parse(ship.stdout).find(row=>row.text.startsWith('Helm,'));
 assert.equal(line.speaker,'Isar');
 assert.match(line.reference_sha256,/^[a-f0-9]{64}$/);
 const port=plan('Waystation Nine');
 assert.notEqual(port.status,0);
 assert.match(port.stderr,/Reference identity mismatch/);
});

test('every installed recording says the line the game shows, and the new story lines all have one',()=>{
 const read=name=>JSON.parse(readFileSync(new URL('../assets/'+name,import.meta.url),'utf8'));
 const takes=read('voice-takes.json'),catalog=read('voice-catalog.json');
 // Place names are swapped after the script is written, which can leave "a" before a vowel.
 const plain=text=>text.replace(/\ban\b/g,'a');
 const file=row=>createHash('sha256').update(row.key).digest('hex').slice(0,20)+'.mp3';
 const stale=catalog.filter(row=>takes[file(row)]?.text&&plain(takes[file(row)].text)!==plain(row.text)).map(row=>row.key);
 assert.deepEqual(stale,[]);
 const {run}=game();
 const missing=run(`[...Object.values(isarControlCalls),
  ...['notice','namesake','invitation'].map(k=>kesselDeckTalk[k]),evacuationTalk.purpose,
  ...['azurePatrol','azurePatrolHalf','azurePatrolClear'].map(k=>krellTalk[k])].filter(Boolean)
  .filter(([who,line])=>!VoiceBank.clips[VoiceBank.key(line,who)]).map(row=>row[1])`);
 assert.equal(missing.length,0);
 assert.ok(run("['notice','namesake'].every(k=>kesselDeckTalk[k])&&evacuationTalk.purpose&&krellTalk.azurePatrolClear"));
});
