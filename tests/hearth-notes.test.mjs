import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {spawnSync} from 'node:child_process';
import {Script} from 'node:vm';
import {digest} from '../scripts/play/reference-set.mjs';
import {writeFittingPage} from '../scripts/play/hearth-neutral-page.mjs';
import {reviewServer} from '../scripts/play/serve-hearth-notes.mjs';

test('a new three-person capture cannot overwrite a previous fitting or a partial render',t=>{
 const site=mkdtempSync(join(tmpdir(),'rook-preserve-test-'));
 t.after(()=>rmSync(site,{recursive:true,force:true}));
 writeFileSync(join(site,'review-hearth.html'),'bar');
 for(const file of ['neutral.json','still-rook-front-face.png']){
   writeFileSync(join(site,file),'reviewed');
   const result=spawnSync(process.execPath,['scripts/play/hearth-neutral-study.mjs',site],{encoding:'utf8'});
   assert.equal(result.status,1);
   assert.match(result.stderr,/already contains a fitting/);
   assert.equal(readFileSync(join(site,file),'utf8'),'reviewed');
   rmSync(join(site,file));
 }
});

test('a missing angle digest cannot silently disable pin isolation',t=>{
 const site=mkdtempSync(join(tmpdir(),'rook-partial-test-'));
 t.after(()=>rmSync(site,{recursive:true,force:true}));
 const manifest={ids:{rook:'fit'},angles:{front:0,quarter:40},framing:{face:[512,512]},
  frames:{'still-rook-front-face.png':'a'.repeat(64)}};
 writeFileSync(join(site,'neutral.json'),JSON.stringify(manifest));
 assert.throws(()=>writeFittingPage(site),/Missing render digest for still-rook-quarter-face/);
});

test('the archived fitting cannot be replaced with unverified images by dropping the hash table',t=>{
 const site=mkdtempSync(join(tmpdir(),'rook-legacy-test-'));
 t.after(()=>rmSync(site,{recursive:true,force:true}));
 const manifest={ids:{rook:'same-fit'},angles:{front:0},framing:{face:[512,512]}};
 writeFileSync(join(site,'neutral.json'),JSON.stringify(manifest));
 writeFileSync(join(site,'still-rook-front-face.png'),'different lighting');
 assert.throws(()=>reviewServer(site,site),/altered pre-hash fitting/);
 assert.throws(()=>writeFittingPage(site),/altered pre-hash fitting/);
});

test('neutral feedback is local, tied to a fitting and safe from stale tabs',async t=>{
 const site=mkdtempSync(join(tmpdir(),'rook-fitting-test-'));
 const ids={rook:'aa',kade:'bb',bartender:'cc'};
 const frames={};
 for(const role of Object.keys(ids))for(const angle of ['front','quarter']){
   const file='still-'+role+'-'+angle+'-face.png';
   frames[file]=digest(file);
   writeFileSync(join(site,file),file);
 }
 const manifest={ids,angles:{front:0,quarter:40},framing:{face:[1160,1160,1.549,.56]},frames};
 writeFileSync(join(site,'neutral.json'),JSON.stringify(manifest));
 writeFittingPage(site);
 const {server,filename}=reviewServer(site,site);
 t.after(()=>{server.close();rmSync(site,{recursive:true,force:true})});
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port;
 const read=async()=>await (await fetch(origin+'/notes')).json();
 const send=async(data,from=origin)=>fetch(origin+'/notes',{method:'PUT',
   headers:{'Content-Type':'application/json',Origin:from},body:JSON.stringify(data)});
 const html=await (await fetch(origin)).text();
 assert.match(html,/data-store="disk"/);
 assert.match(readFileSync(join(site,'neutral.html'),'utf8'),/data-store="browser"/);
 new Script(html.split('<script>')[1].split('</script>')[0]);
 const entry={id:'note-1',role:'kade',fit:'bb',angle:'quarter',crop:'face',render:frames['still-kade-quarter-face.png'],
   x:.275,y:.625,part:'cheek',kind:'keep',text:'Keep this contour'};
 const snapshot=await read(),update={...snapshot,notes:[entry]};
 assert.equal((await send(update,'https://example.com')).status,403);
 for(const incorrect of [{fit:'cc'},{x:1.01},{y:null},{angle:'missing'},{text:'  '},{role:'other'}]){
   assert.equal((await send({...snapshot,notes:[{...entry,...incorrect}]})).status,400);
 }
 assert.equal((await send(update)).status,200);
 assert.equal((await send(snapshot)).status,409);
 const current=await read();
 assert.deepEqual(current.notes,[entry]);
 assert.deepEqual(JSON.parse(readFileSync(filename)),current);
 assert.equal((await fetch(origin+'/'+filename.split('/').pop())).status,404);
 const next={...entry,kind:'change',text:'Adjust the contour'};
 assert.equal((await send({...current,notes:[next]})).status,200);
 assert.deepEqual((await read()).notes,[next]);
 assert.equal((await send({...await read(),notes:[]})).status,200);
 assert.deepEqual((await read()).notes,[]);
});

test('a material change with identical geometry and camera starts an empty review',async t=>{
 const site=mkdtempSync(join(tmpdir(),'rook-material-test-'));
 const servers=[];
 t.after(()=>{for(const s of servers)s.close();rmSync(site,{recursive:true,force:true})});
 const image='still-rook-front-face.png',path=join(site,image);
 const generate=async bytes=>{
   writeFileSync(path,bytes);
   const manifest={ids:{rook:'same-fit'},angles:{front:0},framing:{face:[512,512]},frames:{[image]:digest(bytes)}};
   writeFileSync(join(site,'neutral.json'),JSON.stringify(manifest));
   writeFittingPage(site);
   const {server}=reviewServer(site,site);
   servers.push(server);
   server.listen(0,'127.0.0.1');
   await once(server,'listening');
   const origin='http://127.0.0.1:'+server.address().port;
   return {get:(query='')=>fetch(origin+'/'+image+query),read:async()=>await (await fetch(origin+'/notes')).json(),
     put:data=>fetch(origin+'/notes',{method:'PUT',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(data)})};
 };
 const first=await generate('old lighting');
 const entry={id:'note-1',role:'rook',fit:'same-fit',angle:'front',crop:'face',x:.5,y:.2,part:'hair',kind:'change',text:'Check the highlights'};
 const original={...entry,render:digest('old lighting')};
 assert.equal((await first.put({...await first.read(),notes:[entry]})).status,409);
 assert.equal((await first.put({...await first.read(),notes:[original]})).status,200);
 const saved=await first.read();
 assert.equal(saved.notes[0].render,digest('old lighting'));
 const next=await generate('new lighting');
 assert.equal((await first.get()).status,409);
 assert.equal(await (await next.get()).text(),'new lighting');
 assert.equal((await next.get('?render='+original.render)).status,409);
 assert.equal((await next.get('?render='+digest('new lighting'))).status,200);
 const empty=await next.read();
 assert.notEqual(empty.study,saved.study);
 assert.deepEqual(empty.notes,[]);
 assert.equal((await next.put({...empty,notes:saved.notes})).status,400);
 assert.equal((await next.put({...saved,revision:0,notes:[entry]})).status,409);
 assert.deepEqual(await first.read(),saved);
 assert.deepEqual(await next.read(),empty);
});

test('an altered sheet cannot be served under the approved reference ID',()=>{
 const site=mkdtempSync(join(tmpdir(),'rook-sheet-test-'));
 try{
  writeFileSync(join(site,'neutral.json'),JSON.stringify({reference:'rook',ids:{rook:'different'},angles:{sheet:0},framing:{front:[1,1]}}));
  writeFileSync(join(site,'still-rook-sheet-front.png'),'changed');
  assert.throws(()=>reviewServer(site,site),/images have changed/);
 }finally{rmSync(site,{recursive:true,force:true})}
});
