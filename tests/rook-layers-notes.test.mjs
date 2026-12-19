import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {once} from 'node:events';
import {serveLayers} from '../scripts/play/serve-layers.mjs';

test('layer pins stay local and replay only with the exact review files',async t=>{
 const root=mkdtempSync(join(tmpdir(),'rook-layer-test-')),site=join(root,'study');
 mkdirSync(site);
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 for(const name of ['index.html','face.png','rear.png','body.png','body.obj','wardrobe.obj','joints.json']){
  writeFileSync(join(site,name),name==='index.html'?'<body data-study="">':name);
 }
 const {server,study}=serveLayers(site);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const address='http://127.0.0.1:'+server.address().port;
 const read=async()=>await (await fetch(address+'/notes')).json();
 const save=(data,origin=address)=>fetch(address+'/notes',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)});
 assert.ok((await (await fetch(address)).text()).includes(study));
 const note={study,text:'Check cuff',surface:'solid',view:'body-2',focus:'right',turn:-15.38,zoom:1.5,flags:'110000001',x:121,y:271};
 assert.equal((await save(note,'https://example.org')).status,403);
 for(const invalid of [{flags:null},{study:'earlier'},{view:'body-7'},{x:null},{text:' '}])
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
