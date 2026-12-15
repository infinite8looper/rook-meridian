import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {measureSite,formatSize,publishSize} from '../scripts/pages-size.mjs';

test('the public footprint follows the capture revision, includes itself and refuses private pilots',async t=>{
 const root=await mkdtemp(join(tmpdir(),'rook-footprint-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const revision='a'.repeat(40);
 await mkdir(join(root,'previews'));
 await writeFile(join(root,'previews/captures.json'),JSON.stringify({revision}));
 await writeFile(join(root,'previews/flight.mp4'),Buffer.alloc(14900));
 await assert.rejects(publishSize(root,'b'.repeat(40)),/revision/);
 const summary=await publishSize(root,revision);
 assert.equal(summary.files,3);
 assert.deepEqual(summary,await measureSite(root));
 const report=await readFile(join(root,'site-size.txt'),'utf8');
 assert.equal(report,'Rook Meridian · '+revision+'\n\n'+formatSize(summary));
 assert.deepEqual(await publishSize(root,revision),summary);
 await mkdir(join(root,'review'));
 await assert.rejects(publishSize(root,revision),/private review/);
});

test('the Pages report counts generated film, screenshots, demo sound and ordinary game assets once',async t=>{
 const root=await mkdtemp(join(tmpdir(),'rook-pages-check-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const assets={'assets/voices/a.mp3':80,'assets/art/dock.webp':10,'index.html':7,
  'assets/previews/jump.mp4':100,'previews/pad.mp4':41,'assets/audio/previews/demo.mp3':8,'previews/bay.webp':12};
 for(const [name,size] of Object.entries(assets)){
  const f=join(root,name);await mkdir(dirname(f),{recursive:true});await writeFile(f,Buffer.alloc(size));
 }
 const summary=await measureSite(root);
 assert.equal(summary.total,258);
 assert.equal(summary.remaining,999999742);
 assert.equal(summary.files,7);
 assert.equal(summary.largest.file,'assets/previews/jump.mp4');
 assert.deepEqual(Object.fromEntries(summary.groups),{Voices:80,Art:10,'Other game files':7,'Preview videos':141,'Other previews':20});
 assert.match(formatSize({...summary,remaining:-15_000_000}),/15.00 MB over/);
});

test('the size report separates the playable site from the cost of keeping preview films on Pages',()=>{
 const groups=new Map([['Other game files',490e6],['Preview videos',310e6],['Other previews',105e6]]);
 const report=formatSize({groups,total:905e6,remaining:95e6,files:20});
 assert.match(report,/905\.00 MB.*95\.00 MB left/);
 assert.match(report,/Excluding all documentation media.*490\.00 MB/);
 assert.match(report,/only the preview videos.*595\.00 MB.*405\.00 MB left/);
 const gameOnly=formatSize({groups:new Map([['Other game files',490e6]]),total:490e6,remaining:510e6,files:9});
 assert.match(gameOnly,/No documentation captures found/);
 assert.doesNotMatch(gameOnly,/Hosting only/);
});
