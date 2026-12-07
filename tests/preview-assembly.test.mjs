import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile,mkdir,access} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {scenes,previewFilename} from '../scripts/previews/scenes.mjs';
import {captureParts} from '../scripts/previews/parts.mjs';
import {assemblePreviews} from '../scripts/assemble-previews.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
test('capture workers own every public movie, still and audio file exactly once',()=>{
 const files=Object.values(captureParts).flatMap(part=>part.files);
 const expected=[...Object.keys(scenes).map(k=>'previews/'+previewFilename(k)),
  'assets/previews/frostline-crossing.mp4','previews/frostline-gate.webp','previews/jump-tunnel.webp',
  'assets/audio/previews/score.mp3','assets/audio/previews/engines-and-effects.mp3','assets/audio/previews/frostline-radio.mp3'];
 assert.deepEqual(files.slice().sort(),expected.sort());
 assert.equal(new Set(files).size,files.length);
});

test('assembly validates independent capture bytes and checkout provenance before publishing',async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'rook-assembly-test-'));t.after(()=>rm(root,{recursive:true,force:true}));
 const out=path.join(root,'site'),revision='4'.repeat(40),bundle='test game bundle',bundleSha256=hash(bundle);
 async function put(file,data){await mkdir(path.dirname(file),{recursive:true});await writeFile(file,data)}
 await put(path.join(out,'src/rook-meridian.js'),bundle);
 for(const [part,job] of Object.entries(captureParts)){
  const dir=path.join(root,'capture-'+part),files={};
  for(const file of job.files){await put(path.join(dir,file),file);files[file]=hash(file)}
  await put(path.join(dir,'part.json'),JSON.stringify({part,revision,bundleSha256,files}));
 }
 const dir=path.join(root,'capture-audio'),file='assets/audio/previews/score.mp3';
 const manifest=path.join(dir,'part.json'),contents=await readFile(manifest,'utf8'),record=JSON.parse(contents);
 for(const altered of [{...record,revision:'old'},{...record,bundleSha256:hash('stale')},{...record,part:'crossing'},
  {...record,files:{}},{...record,files:{...record.files,'previews/extra.webp':'extra'}}]){
  await writeFile(manifest,JSON.stringify(altered));
  await assert.rejects(assemblePreviews(root,out,revision));
 }
 await writeFile(manifest,contents);await writeFile(path.join(dir,file),'outdated bytes');
 await assert.rejects(assemblePreviews(root,out,revision),/hash mismatch/);
 await assert.rejects(access(path.join(out,'previews/captures.json')));
 await writeFile(path.join(dir,file),file);await assemblePreviews(root,out,revision);
 const receipt=JSON.parse(await readFile(path.join(out,'previews/captures.json')));
 assert.equal(receipt.revision,revision);assert.equal(receipt.bundleSha256,bundleSha256);
 assert.equal(receipt.files[file],hash(file));assert.equal(await readFile(path.join(out,file),'utf8'),file);
});
