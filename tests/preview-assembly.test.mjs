import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile,mkdir,access} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {scenes,previewFilename} from '../scripts/previews/scenes.mjs';
import {captureParts,galleryParts} from '../scripts/previews/parts.mjs';
import {assemblePreviews} from '../scripts/assemble-previews.mjs';
import {builtGameFingerprint,captureRecipeFingerprint} from '../scripts/previews/build-fingerprint.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
test('a changed camera script distinguishes two local captures of the same revision',async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'rook-camera-recipe-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 await mkdir(path.join(root,'previews'));
 for(const name of ['generate-previews.mjs','render-previews.mjs','previews/camera.mjs']){
  await writeFile(path.join(root,name),'original '+name);
 }
 const first=await captureRecipeFingerprint(root);
 const camera=path.join(root,'previews/camera.mjs');
 await writeFile(camera,'updated camera');
 assert.notEqual(await captureRecipeFingerprint(root),first);
 await writeFile(camera,'original previews/camera.mjs');
 assert.equal(await captureRecipeFingerprint(root),first);
});

test('capture workers own every public movie, still and audio file exactly once',()=>{
 const files=Object.values(captureParts).flatMap(part=>part.files);
 const expected=[...Object.keys(scenes).map(k=>'previews/'+previewFilename(k)),
  'assets/previews/frostline-crossing.mp4','previews/frostline-gate.webp','previews/jump-tunnel.webp',
  'assets/audio/previews/score.mp3','assets/audio/previews/engines-and-effects.mp3','assets/audio/previews/frostline-radio.mp3','assets/audio/previews/carrier-battle.mp3','assets/audio/previews/juniper-rescue.mp3'];
 assert.deepEqual(files.slice().sort(),expected.sort());
 assert.equal(new Set(files).size,files.length);
});

test('the measured Pages cohort leaves Hearth on its own and spreads the other filmed work',()=>{
 // Rounded end-to-end minutes for the twelve movies in Pages run 47955311056.
 const minutes={'hearth-east-apron':217,'lantern-seat-repair':94,'tobin-tool-tin':81,
  'beckford-stone-examination':63,'hearth-first-bar-visit':55,'haven-seven-last-departure':48,
  'texas-hole-crossing':32,'slate-receiving-walk':23,'slate-valve-check':8,
  'foundry-depot-breakup':7,'projector-ignition':4,'foundry-rescue-beacon':3};
 const stills=Object.keys(scenes).filter(name=>!scenes[name].motion).slice(0,403);
 const groups=Object.values(galleryParts([...Object.keys(minutes),...stills]));
 const apron=groups.find(group=>group.scenes.includes('hearth-east-apron'));
 assert.deepEqual(apron.scenes,['hearth-east-apron']);
 const others=groups.filter(group=>group!==apron).map(group=>
  group.scenes.reduce((sum,name)=>sum+(minutes[name]??.25),0));
 // The former frame-count plan spread these four from 73 to 178 minutes.
 assert.ok(Math.max(...others)-Math.min(...others)<5,others.join(', '));
});

test('assembly validates independent capture bytes and checkout provenance before publishing',async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'rook-assembly-test-'));t.after(()=>rm(root,{recursive:true,force:true}));
 const out=path.join(root,'site'),revision='4'.repeat(40),bundle='test game bundle',bundleSha256=hash(bundle);
 async function put(file,data){await mkdir(path.dirname(file),{recursive:true});await writeFile(file,data)}
 await put(path.join(out,'src/rook-meridian.js'),bundle);
 await put(path.join(out,'index.html'),'<script src="src/rook-meridian.js"></script>');
 const painting=path.join(out,'assets/art/hearth.webp'),voice=path.join(out,'assets/voices/kade.mp3');
 await put(painting,'hearth painting');await put(voice,'recorded gate clearance');
 const gameSha256=await builtGameFingerprint(out);
 const recipeSha256=await captureRecipeFingerprint('scripts');
 for(const [part,job] of Object.entries(captureParts)){
  const dir=path.join(root,'capture-'+part),files={};
  for(const file of job.files){await put(path.join(dir,file),file);files[file]=hash(file)}
  await put(path.join(dir,'part.json'),JSON.stringify({part,revision,bundleSha256,gameSha256,recipeSha256,files}));
 }
 const dir=path.join(root,'capture-audio'),file='assets/audio/previews/score.mp3';
 const manifest=path.join(dir,'part.json'),contents=await readFile(manifest,'utf8'),record=JSON.parse(contents);
 for(const altered of [{...record,revision:'old'},{...record,bundleSha256:hash('stale')},{...record,part:'crossing'},
  {...record,gameSha256:undefined},{...record,recipeSha256:hash('previous camera')},{...record,files:{}},{...record,files:{...record.files,'previews/extra.webp':'extra'}}]){
  await writeFile(manifest,JSON.stringify(altered));
  await assert.rejects(assemblePreviews(root,out,revision));
 }
 await writeFile(manifest,contents);
 for(const changed of [painting,voice]){
  const original=await readFile(changed);await writeFile(changed,'updated game asset');
  await assert.rejects(assemblePreviews(root,out,revision),/changed since capture/);
  await writeFile(changed,original);
 }
 await writeFile(path.join(dir,file),'outdated bytes');
 await assert.rejects(assemblePreviews(root,out,revision),/hash mismatch/);
 await assert.rejects(access(path.join(out,'previews/captures.json')));
 await writeFile(path.join(dir,file),file);await assemblePreviews(root,out,revision);
 const receipt=JSON.parse(await readFile(path.join(out,'previews/captures.json')));
 assert.equal(receipt.revision,revision);assert.equal(receipt.bundleSha256,bundleSha256);
 assert.equal(receipt.gameSha256,gameSha256);assert.equal(await builtGameFingerprint(out),gameSha256);
 assert.equal(receipt.recipeSha256,recipeSha256);
 assert.equal(receipt.files[file],hash(file));assert.equal(await readFile(path.join(out,file),'utf8'),file);
});
