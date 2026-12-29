import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {runInNewContext} from 'node:vm';
import {desk,roster,modelFrame} from '../scripts/play/cast-desk.mjs';
import {roles} from '../scripts/play/cast-gallery.mjs';

const list=roster(),first=list[0];
const image='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgQIAQrc028AAAAAASUVORK5CYII=';
const frame='data:image/png;base64,'+image+'"';
async function fixture(t){
 let changed=false,reads=0;
 const server=desk(async(url,opt)=>{
  assert.equal(opt.redirect,'error');
  const {hostname,port,pathname}=new URL(url);
  assert.equal(hostname,'127.0.0.1');
  const row=list.find(x=>x.port===+port);
  if(row===list[1])throw Error('Offline');
  if(pathname==='/check.html'){
   reads++;
   return new Response(frame.repeat(row.frame+1));
  }
  assert.equal(pathname,'/notes');
  return Response.json({study:changed||row===list[2]?'0'.repeat(64):row.study,notes:[{text:'private user feedback'}]});
 });
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const get=(path='',method='GET')=>fetch('http://127.0.0.1:'+server.address().port+'/'+path,{method,redirect:'manual'});
 return {get,change(){changed=true;},reads:()=>reads};
}

test('Cast IDs are distinct and all seven rooms name known actors',()=>{
 assert.equal(new Set(list.map(row=>row.id)).size,list.length);
 assert(list.every(row=>['rook',...roles].includes(row.id)));
});
test('A thumbnail uses only its specified frame and handles a split marker',async()=>{
 const bytes=Buffer.from('data:image/png;base64,wrong"'+frame);
 for(const cut of [1,23,31,65,bytes.length-1]){
  const png=await modelFrame([bytes.subarray(0,cut),bytes.subarray(cut)],1);
  assert.equal(png.toString('base64'),image);
 }
 await assert.rejects(modelFrame([bytes],0));
 await assert.rejects(modelFrame([bytes],2));
});
test('Pin text stays local to the viewer and offline or mismatched versions get no links',async t=>{
 const {get}=await fixture(t);
 const html=await (await get()).text();
 assert.match(html,/1 pin</);
 assert.match(html,/Offline/);
 assert.match(html,/Version changed/);
 assert(!html.includes('private user feedback'));
 assert(!html.includes(list[1].study)&&!html.includes(list[2].study));
 assert.equal((await get('notes','POST')).status,403);
 assert.equal((await get('notes')).status,404);
 assert.equal((await get('model/'+first.study+'?port=9111')).status,404);
});
test('Every action rechecks the exact version even for cached images',async t=>{
 const {get,change,reads}=await fixture(t);
 for(const [path,suffix] of [['viewer','/?view=face-1&focus=full&outfit=all&skin'],['compare','/check.html']]){
  const r=await get(path+'/'+first.study);
  assert.equal(r.status,302);
  assert.equal(r.headers.get('location'),'http://127.0.0.1:'+first.port+suffix);
 }
 for(let i=0;i<2;i++){
  const r=await get('model/'+first.study);
  assert.equal(r.headers.get('content-type'),'image/png');
  assert.equal(Buffer.from(await r.arrayBuffer()).toString('base64'),image);
 }
 assert.equal(reads(),1);
 change();
 for(const path of ['model','viewer','compare'])assert.equal((await get(path+'/'+first.study)).status,409);
});
test('Room, search and stage filters combine and report empty results',async t=>{
 const {get}=await fixture(t);
 const html=await (await get()).text();
 const cards=[...html.matchAll(/<article data-stage="([^"]+)" data-rooms="([^"]+)">[\s\S]*?<h2>([^<]+)<\/h2>[\s\S]*?class="credit">([^<]*)<\/div>/g)]
  .map(([,stage,rooms,name,role])=>({dataset:{stage,rooms},querySelector:s=>({textContent:s==='h2'?name:role})}));
 assert.equal(cards.length,list.length);
 const controls={room:{value:'hearth-bar-room'},stage:{value:'Dressed'},find:{value:'  MARR '},empty:{},output:{}};
 let input;
 const document={getElementById:id=>controls[id],querySelectorAll:()=>cards,querySelector:id=>controls[id],
  addEventListener:(type,f)=>{if(type==='input')input=f;}};
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document,window:{addEventListener(){}}});
 assert.equal(controls.output.textContent,'2 studies'); // Olin and Kez share a surname.
 assert.equal(controls.empty.hidden,true);
 controls.find.value='bartender';
 input();
 assert.equal(controls.output.textContent,'1 study');
 controls.room.value='hearth-arrival';
 for(const name of ['Silas Lonner','Sima Ilyan','Elias Rook','Marr','Freeport survivor']){
  controls.find.value=name;
  input();
  assert.equal(controls.output.textContent,'1 study',name);
 }
 controls.find.value='Marr';
 controls.room.value='hearth-motor-pool';
 input();
 assert.equal(controls.empty.hidden,false);
 controls.find.value='Kade';
 input();
 assert.equal(controls.output.textContent,'1 study');
 controls.stage.value='Portrait';
 input();
 assert.equal(controls.output.textContent,'0 studies');
});

test('Local archives still match every registered pin board',{skip:!process.env.CAST_REVIEWS},async()=>{
 const {restore}=await import('../scripts/play/cast-restore.mjs');
 for(const row of list)assert.equal(await restore(process.env.CAST_REVIEWS,row,{check:true}),'verified');
 await assert.rejects(restore(process.env.CAST_REVIEWS,{...first,study:'0'.repeat(64)},{check:true}),/does not match/);
});

test('Earlier boards get dressed front portraits from their own locked archives',{skip:!process.env.CAST_REVIEWS},async()=>{
 const {join}=await import('node:path');
 const {directory}=await import('../scripts/play/cast-desk.mjs');
 const {dressedFront}=await import('../scripts/play/cast-fronts.mjs');
 const {digest}=await import('../scripts/play/reference-set.mjs');
 const refs={'rook-17':'8ca1fd6a3606a136a3631f2d485b2bb96d54deba77ac42ba7fdd625d0b435ad6',
  'senet-7':'00cc667bce399d3516758f13d3fb26b70402776ec19f7b25bdd9df25a67ff4f8'};
 for(const row of list){
  const expected=refs[row.id+'-'+row.revision];
  const site=join(process.env.CAST_REVIEWS,directory(row));
  if(!expected){assert.equal(dressedFront(row,site),undefined);continue;}
  assert.equal(digest(dressedFront(row,site)),expected);
  assert.throws(()=>dressedFront({...row,study:'0'.repeat(64)},site),/Unexpected study/);
 }
});
