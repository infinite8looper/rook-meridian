import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {builtGameFingerprint} from '../scripts/previews/build-fingerprint.mjs';
import {captureParts} from '../scripts/previews/parts.mjs';
import {publishFullPreviewSite} from '../scripts/previews/publish-full-site.mjs';
import {writeBargeReview} from '../scripts/play/eisenmark-barge.mjs';

const scripts=fileURLToPath(new URL('../scripts/',import.meta.url));
const hash=value=>createHash('sha256').update(value).digest('hex');
test('Eisenmark binds the player and full film link to the completed take',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'rook-barge-review-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const page=()=>readFile(path.join(dir,'index.html'),'utf8');
 await writeFile(path.join(dir,'barge.mp4'),'crossing');
 await assert.rejects(writeBargeReview(dir),{code:'ENOENT'});
 await assert.rejects(page(),{code:'ENOENT'});
 await writeFile(path.join(dir,'station.png'),'quay');
 await writeBargeReview(dir);
 const html=await page(),clip='barge.mp4?capture='+hash('crossing').slice(0,16);
 assert.ok(html.includes('src="'+clip+'"')&&html.includes('href="'+clip+'"'));
 assert.ok(html.includes('poster="station.png?capture='+hash('quay').slice(0,16)+'"'));
 await writeFile(path.join(dir,'barge.mp4'),'');
 await assert.rejects(writeBargeReview(dir),/Empty capture/);
 await writeFile(path.join(dir,'barge.mp4'),'new crossing');
 await writeBargeReview(dir);
 assert.ok(!(await page()).includes(clip));
});
async function fixture(t){
 const root=await mkdtemp(path.join(tmpdir(),'rook-full-publication-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 return root;
}
async function put(root,file,contents){
 const dest=path.join(root,file);await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,contents);
}
const absent=file=>assert.rejects(readFile(file),{code:'ENOENT'});

async function captureFixture(t){
 const root=await fixture(t);
 await cp(path.join(scripts,'previews'),path.join(root,'scripts/previews'),{recursive:true});
 await cp(path.join(scripts,'generate-previews.mjs'),path.join(root,'scripts/generate-previews.mjs'));
 // Run the public CLI with a small game build and deterministic capture bytes.
 await put(root,'scripts/build.mjs',`
  import {mkdir,writeFile} from 'node:fs/promises';import path from 'node:path';
  const out=process.argv[3];
  for(const file of ['index.html','LICENSE','.nojekyll','src/rook-meridian.js','assets/font.woff','docs/voice-review.html']){
   const target=path.join(out,file);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,'fresh '+file);
  }`);
 await put(root,'scripts/render-previews.mjs',`
  import {mkdir,writeFile} from 'node:fs/promises';import path from 'node:path';
  import {previewFilename} from './previews/scenes.mjs';import {audioPreviews} from './previews/parts.mjs';
  const args=process.argv.slice(2),arg=k=>args[args.indexOf(k)+1];
  async function emit(dir,files){await mkdir(dir,{recursive:true});for(const f of files)await writeFile(path.join(dir,f),'fresh '+f)}
  if(args.includes('--only'))await emit(arg('--output'),arg('--only').split(',').map(previewFilename));
  if(args.includes('--video')){await emit(arg('--output'),['frostline-crossing.mp4']);await emit(arg('--stills'),['frostline-gate.webp','jump-tunnel.webp'])}
  if(args.includes('--audio'))await emit(arg('--output'),audioPreviews.map(n=>n+'.mp3'));`);
 return root;
}

test('a playable selection contains its actual game and only the requested films, preserving other reviews',async t=>{
 const root=await captureFixture(t),out=path.join(root,'studio','latest');
 const capture=()=>promisify(execFile)(process.execPath,['scripts/generate-previews.mjs','--only',
  'copperfield-surface-launch,sable-departure','--playable','--output',out],{cwd:root,env:{...process.env,GITHUB_SHA:'fixture'}});
 await capture();
 const receipt=JSON.parse(await readFile(path.join(out,'previews/captures.json'),'utf8'));
 assert.deepEqual(Object.keys(receipt.files).sort(),['previews/copperfield-surface-launch.mp4','previews/sable-departure.mp4']);
 assert.equal(receipt.gameSha256,await builtGameFingerprint(out));
 assert.equal(receipt.bundleSha256,hash(await readFile(path.join(out,'src/rook-meridian.js'))));
 for(const [file,digest] of Object.entries(receipt.files))assert.equal(hash(await readFile(path.join(out,file))),digest);
 await absent(path.join(out,'review-starts.html'));
 await absent(path.join(root,'dist','index.html'));
 await put(out,'review-starts.html','temporary pilot');
 await assert.rejects(capture(),/Existing reviews are preserved/);
 assert.equal(await readFile(path.join(out,'review-starts.html'),'utf8'),'temporary pilot');
});

test('the default full capture replaces retired game files, publishes its receipt and keeps unrelated work',async t=>{
 const root=await captureFixture(t),dist=path.join(root,'dist');
 const retired=['src/old.js','assets/art/old.webp','assets/previews/old.mp4','assets/audio/previews/old.mp3','previews/old.webp'];
 const retained=['review/manual/frame.png','docs/work-in-progress.md','custom.txt'];
 for(const file of [...retired,...retained,'docs/voice-review.html'])await put(dist,file,'previous '+file);
 await promisify(execFile)(process.execPath,['scripts/generate-previews.mjs'],{cwd:root,env:{...process.env,GITHUB_SHA:'fixture'}});
 const receipt=JSON.parse(await readFile(path.join(dist,'previews/captures.json')));
 assert.equal(receipt.gameSha256,await builtGameFingerprint(dist));
 assert.deepEqual(Object.keys(receipt.files).sort(),Object.values(captureParts).flatMap(part=>part.files).sort());
 for(const file of ['index.html','LICENSE','.nojekyll','docs/voice-review.html'])
  assert.equal(await readFile(path.join(dist,file),'utf8'),'fresh '+file);
 for(const [file,digest] of Object.entries(receipt.files))assert.equal(hash(await readFile(path.join(dist,file))),digest);
 for(const file of retired)await absent(path.join(dist,file));
 for(const file of retained)assert.equal(await readFile(path.join(dist,file),'utf8'),'previous '+file);
});

test('failure installing the final index rolls back the game, receipt and generated file inside docs',async t=>{
 const root=await fixture(t),build=path.join(root,'build'),dist=path.join(root,'dist');
 const previous=['index.html','LICENSE','assets/old.woff','previews/old.webp','previews/captures.json','docs/voice-review.html','review/flight.png','docs/notes.md'];
 for(const file of previous)await put(dist,file,'previous '+file);
 const incoming=['src/fresh.js','assets/fresh.woff','previews/fresh.webp','previews/captures.json','.nojekyll','LICENSE','docs/voice-review.html'];
 for(const file of incoming)await put(build,file,'fresh '+file);
 await assert.rejects(publishFullPreviewSite(build,dist),{code:'ENOENT'});
 for(const file of previous)assert.equal(await readFile(path.join(dist,file),'utf8'),'previous '+file);
 for(const file of ['src/fresh.js','assets/fresh.woff','previews/fresh.webp','.nojekyll'])await absent(path.join(dist,file));
 await put(build,'index.html','fresh index');
 // A second publisher must not disturb an in-progress publication or its backup.
 await put(dist,'.rook-publish/old/index.html','pending backup');
 await assert.rejects(publishFullPreviewSite(build,dist),/active or interrupted full publication/);
 assert.equal(await readFile(path.join(dist,'.rook-publish/old/index.html'),'utf8'),'pending backup');
 assert.equal(await readFile(path.join(dist,'index.html'),'utf8'),'previous index.html');
 await rm(path.join(dist,'.rook-publish'),{recursive:true});
 await publishFullPreviewSite(build,dist);
 assert.equal(await readFile(path.join(dist,'index.html'),'utf8'),'fresh index');
});
