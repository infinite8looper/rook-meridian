import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {once} from 'node:events';
import {serveLayers} from '../scripts/play/serve-layers.mjs';

for(const count of [9,10,11])test('layer pins stay local to each review with '+count+' toggles',async t=>{
 const root=mkdtempSync(join(tmpdir(),'rook-layer-test-')),site=join(root,'study');
 mkdirSync(site);
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 for(const name of ['index.html','face.png','rear.png','body.png','body.obj','wardrobe.obj','joints.json']){
  writeFileSync(join(site,name),name==='index.html'?(count===9?'<body data-study="">':`<body data-study="" data-flags="${count}"><!--CHECK-->`):name);
 }
 const original=serveLayers(site).study;
 if(count===11)writeFileSync(join(site,'check.html'),'comparison');
 const {server,study}=serveLayers(site);
 assert.equal(study,original);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const address='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(address+'/check.html')).status,count===11?200:404);
 const read=async()=>await (await fetch(address+'/notes')).json();
 const save=(data,origin=address)=>fetch(address+'/notes',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)});
 const page=await (await fetch(address)).text();
 assert.ok(page.includes(study));
 assert.equal(page.includes('href="check.html"'),count===11);
 const note={study,text:'Check seam',surface:'solid',view:'body-2',focus:count===11?'hips':'right',turn:-15.38,zoom:1.5,flags:'110000001'.padEnd(count,'1'),x:121,y:271};
 assert.equal((await save(note,'https://example.org')).status,403);
 for(const invalid of [{flags:null},{flags:'1'.repeat(count===10?9:10)},{study:'earlier'},{view:'body-7'},{x:null},{text:' '}])
  assert.equal((await save({...note,...invalid})).status,400);
 assert.equal((await read()).notes.length,0);
 assert.equal((await save(note)).status,200);
 const {notes}=await read();
 assert.equal(notes.length,1);
 for(const k in note)assert.equal(notes[0][k],note[k]);
 writeFileSync(join(site,'body.obj'),'next model');
 assert.notEqual(serveLayers(site).study,study);
 assert.equal((await fetch(address+'/unlisted')).status,404);
});
