import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {measureSite,formatSize} from '../scripts/pages-size.mjs';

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
