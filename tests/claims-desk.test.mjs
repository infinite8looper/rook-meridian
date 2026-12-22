import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('the salvage readout confirms sale but withholds the signature',()=>{
 const run=game(),words=[];
 const ctx=new Proxy({
  createRadialGradient(){return {addColorStop(){}}},
  fillText(text,x,y){words.push([text,x,y,this.fillStyle])}
 },{get:(obj,key)=>obj[key]??(()=>{})});
 run.context.document.createElement=()=>({getContext(){return ctx}});
 const paper=run("Art.image('paper/claims-desk')");
 assert.equal(paper,run("Art.image('paper/claims-desk')"));
 const display=words.filter(([text,x])=>x<1390);
 assert.deepEqual(display.map(([text])=>text),['SECOND SHIFT','CARGO STATUS','RIGHTS SOLD','SIGNATURE  —','ABANDONED']);
 assert.equal(display[1][2],display[4][2]);
 assert.notEqual(display[1][3],display[4][3]);
 assert.ok(words.some(([text,x])=>text==='CREW CHECKLIST'&&x>1450));
});

test('the CRT curves out of the sloped terminal, with the two sheets left of the keyboard',()=>{
 const run=game();
 run(`const glass=Landmarks.claimsDesk('crt'),list=Landmarks.claimsDesk('list');
  const z=(m,i)=>.768375*(m.p[i+1]-1.536)-.64*(m.p[i+2]-.34);
  const depths=glass.p.map((_,i)=>i%3?0:z(glass,i)).filter((_,i)=>i%3===0);`);
 assert.ok(run('Math.min(...depths)>.12&&Math.max(...depths)>.205'));
 assert.ok(run('glass.n.every((v,i)=>i%3===0||i%3===1&&v>.6||i%3===2&&v<-.5)'));
 assert.ok(run("list.p.every((v,i)=>i%3||v< -3.2)"));
 for(const name of ['crt','list','bench']){
  const mesh=run(`Landmarks.claimsDesk('${name}')`);
  assert.equal(mesh.surfaceAtlas,'paper/claims-desk');
  assert.equal(mesh.uv.length,mesh.p.length*2/3);
  assert.ok(mesh.uv.every(f=>f>.001&&f<.999));
 }
});

test('the spare stays in its cradle while the query lamp pulses independently',()=>{
 const run=game(),lights=[],parts=new Map();
 run.context.cameraSpy={mesh(key,make){
  const m=make();
  assert.ok(m.p.length>0&&m.p.every(Number.isFinite)&&m.n.every(Number.isFinite));
  assert.equal(m.n.length,m.p.length);
  if(parts.has(key))assert.equal(parts.get(key),m);
  parts.set(key,m);
 },glow(at,color,size){lights.push(size)}};
 run('drawClaimsDesk(cameraSpy,0,true);drawClaimsDesk(cameraSpy,.4,true)');
 assert.equal(parts.size,10);
 assert.equal(lights[1],lights[4]);
 assert.notEqual(lights[2],lights[5]);
 const spare=parts.get('claims-desk-spare');
 assert.ok(spare.p.every((v,i)=>i%3===0?Math.abs(v-4.48)<.62:i%3===1?v>.195:v> -1.45&&v<1.79));
});
