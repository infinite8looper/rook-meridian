import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {once} from 'node:events';
import {serveLayers} from '../scripts/play/serve-layers.mjs';

for(const count of [9,10,11,16])test('layer pins stay local to each review with '+count+' toggles',async t=>{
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
 assert.equal((await save({...note,focus:'gaze',view:'face-1'})).status,400);
 assert.equal((await save({...note,focus:'ear',view:'face-3'})).status,400);
 assert.equal((await save({...note,focus:'jaw',view:'face-3'})).status,400);
 assert.equal((await save({...note,focus:'collar',view:'face-4'})).status,400);
 writeFileSync(join(site,'body.obj'),'next model');
 assert.notEqual(serveLayers(site).study,study);
 assert.equal((await fetch(address+'/unlisted')).status,404);
});

test('ear, jaw and collar close-ups replay only in supporting portrait views',async t=>{
 const root=mkdtempSync(join(tmpdir(),'rook-ear-test-')),site=join(root,'study');
 mkdirSync(site);
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 for(const name of ['index.html','face.png','rear.png','body.png','body.obj','wardrobe.obj','joints.json'])
  writeFileSync(join(site,name),name==='index.html'?'<body data-study="" data-flags="11"><script>const v={"gaze":[0,1614,94],"ear":[66,1592,-3],"jaw":[1.687,1542,67],"collar":[0,1475,0]}</script>':name);
 const {server,study}=serveLayers(site);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const origin='http://127.0.0.1:'+server.address().port;
 const save=(view,focus)=>fetch(origin+'/notes',{method:'POST',headers:{origin,'content-type':'application/json'},
  body:JSON.stringify({view,study,text:'Lower edge',surface:'solid',focus,turn:4,zoom:1,flags:'11111111111',x:120,y:220})});
 for(const focus of ['ear','jaw','gaze']){
  for(const view of ['face-4','body-1','rear-1'])assert.equal((await save(view,focus)).status,400);
  for(const view of ['face-3','face-6'])assert.equal((await save(view,focus)).status,200);
 }
 for(const view of ['body-1','rear-1'])assert.equal((await save(view,'collar')).status,400);
 assert.equal((await save('face-4','collar')).status,200);
 const {notes}=await (await fetch(origin+'/notes')).json();
 assert.deepEqual(notes.map(n=>[n.view,n.focus]),[['face-3','ear'],['face-6','ear'],['face-3','jaw'],['face-6','jaw'],['face-3','gaze'],['face-6','gaze'],['face-4','collar']]);
});

test('Portrait studies refuse pins that cannot be replayed on the cropped mesh',async t=>{
 const root=mkdtempSync(join(tmpdir(),'rook-portrait-test-')),site=join(root,'study');
 mkdirSync(site);
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 for(const name of ['face.png','rear.png','body.png','body.obj','wardrobe.obj','joints.json'])writeFileSync(join(site,name),name);
 writeFileSync(join(site,'index.html'),'<body data-study="" data-portrait-only data-flags="9"><script>const v={"gaze":[0,1580,100]}</script>');
 const {server,study}=serveLayers(site);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const origin='http://127.0.0.1:'+server.address().port;
 const save=(view,focus)=>fetch(origin+'/notes',{method:'POST',headers:{origin,'content-type':'application/json'},
  body:JSON.stringify({view,study,text:'Eye',surface:'art',focus,turn:0,zoom:1,flags:'111111111',x:120,y:220})});
 for(const view of ['body-2','rear-1'])assert.equal((await save(view,'full')).status,400);
 for(const focus of ['left','right','torso','hips','feet','ear','jaw','collar'])assert.equal((await save('face-1',focus)).status,400);
 assert.equal((await save('face-4','gaze')).status,400);
 assert.equal((await save('face-4','full')).status,200);
 for(const i of [1,2,3,5,6])assert.equal((await save('face-'+i,'gaze')).status,200);
 const {notes}=await (await fetch(origin+'/notes')).json();
 assert.equal(notes.length,6);
});
