import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {fitNeutralRook} from '../scripts/play/rook-neutral-shape.mjs';
import {rookMaterials} from '../scripts/play/rook-neutral-materials.mjs';
import {facing,settle,standingRig} from '../scripts/play/rook-facing.mjs';
import {modelPoint,shoulders} from '../scripts/play/studio-volume.mjs';

test('folded cotton has two closed leaves and preserves the fitted facial surface',()=>{
 const {run}=game({startFree:false});
 const draws=run(`(()=>{
  const draws=[];
  renderer.mesh=(key,build,pos,scale,basis)=>{
   if(!/arrival (head|uniform|binding)/.test(key))return;
   const m=typeof build==='function'?build():build;
   draws.push({key,pos,scale:Array.isArray(scale)?scale:[scale,scale,scale],basis,obj:{m}});
  };
  arrivalActor(hearthRestActor('rook'),0);
  return draws;
 })()`,180000); // Build the offline head mesh alongside other fittings in the full suite.
 assert.equal(draws.length,3);
 rookMaterials(draws);
 fitNeutralRook(draws,true);
 const head=draws.find(d=>d.key.includes('head')),shirt=draws.find(d=>d.key.includes('uniform'));
 const before=head.obj.m,coat=shirt.obj.m;
 const bitmap=(w,h)=>({w,h,pixels:new Uint8ClampedArray(w*h*4)});
 const surface=bitmap(2048,5103),body=bitmap(2172,724);
 body.pixels.fill(103);
 facing(draws,surface,body);
 assert.notEqual(before,head.obj.m);
 assert.equal(surface.pixels[4*((1024+530)*surface.w+1792)],103);
 assert.equal(surface.pixels[4*((1024+530)*surface.w+1535)],0);
 for(let i=0;i<before.p.length;i+=3){
  if(modelPoint(head,i,[])[1]<1424)continue;
  for(let j=0;j<3;j++)assert.equal(head.obj.m.p[i+j],before.p[i+j]);
 }
 assert.equal(coat.e.length-shirt.obj.m.e.length,16176);
 const cloth=draws.at(-1).obj.m;
 assert.ok(cloth.openCloth);
 assert.equal(cloth.swatch,'face');
 for(const {obj:{m}} of draws){
  for(const field of ['p','n','c','e','panelUV','uv']){
   assert.equal(m[field].length,m.e.length*(field==='uv'?2:field==='e'?1:3),field);
   assert.ok(m[field].every(Number.isFinite),field);
  }
 }
 // Two closed surfaces. Include the return, the rolled edge and
 // both ends in the edge incidence count.
 const edges=new Map();
 for(let i=0;i<cloth.p.length;i+=9){
  const tri=[0,3,6].map(j=>cloth.p.slice(i+j,i+j+3).join('/'));
  for(let j=0;j<3;j++){
   const k=[tri[j],tri[(j+1)%3]].sort().join('|');
   edges.set(k,(edges.get(k)||0)+1);
   const p=i+j*3;
   assert.ok(Math.abs(Math.hypot(...cloth.n.slice(p,p+3))-1)<1e-8);
   const u=cloth.panelUV[p]*surface.w,v=cloth.panelUV[p+1]*surface.h;
   assert.ok(u>=1680&&u<=1904&&v>=1360&&v<=1624);
  }
 }
 assert.ok([...edges.values()].every(n=>n===2));
 const top=head.obj.m.p.findIndex((v,j)=>j%3===1&&v>.18)-1;
 assert.ok(top>=0);
 const local=head.obj.m.p.slice(top,top+3),p=modelPoint(head,top,[]);
 settle(draws);
 const q=modelPoint(head,top,[]);
 for(let j=0;j<3;j++){
  assert.ok(Math.abs(q[j]-p[j]-[-5,0,16][j])<1e-8);
  assert.ok(Math.abs(head.obj.m.p[top+j]-local[j])<1e-10);
 }
});

test('the shoulder pass leaves the wrists alone and keeps the standing cameras level in pitch',()=>{
 const move=shoulders.displacement(shoulders.readGrid([]));
 assert.deepEqual(move(-202,880,13,[]),[-202,880,13]);
 const cameras={face:[0,35,90,180,-90,-35].map(yaw=>[yaw,260,1.551,.394]),
  body:[0,50,90,180,-90,-32].map(yaw=>[yaw,190,.861,1.827]),rear:[139,-139].map(yaw=>[yaw,270,.829,1.9])};
 const old=structuredClone(cameras);
 standingRig(cameras);
 for(const sheet of ['face','body','rear'])cameras[sheet].forEach(([yaw,,y,field,pitch=0,roll=0],i)=>{
  const prior=old[sheet][i];
  assert.deepEqual([yaw,y,field,pitch],[prior[0],prior[2],prior[3],0]);
  assert.ok(Math.abs(roll)<1);
  if(sheet==='face'||yaw%90===0)assert.equal(roll,0);
 });
});
