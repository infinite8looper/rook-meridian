import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';
const files={
 rook:'775fefadd85a56bd4058e58aab3f462cc685eaf52344f4063e44a79aa47440dc',
 kade:'51bd01a0069981ce63625f79ace5ea0d72b76b331f5ef9d9f14b962d570597e1',
 clerk:'b54f0048e5a66ee551fd4ffd7de1662c25814663c5f538bfd74d8b4d224daba6',
 fitter:'5c4da073ac73f2f11599d827615045da8013354d4b4420b35f519214cb61ac1a'
};
function bench(){
 const run=game(),cast=run('motorCast'),models={};
 for(const role of Object.keys(files)){
  const bytes=readFileSync(cast.path(role));
  const m=models[role]=cast.install(role,bytes);
  assert.equal(m.mesh.study,files[role]);
  assert.ok(m.meta.triangles>30000&&m.meta.vertices<65536);
  assert.ok(m.mesh.castIndex.every(i=>i<m.meta.vertices));
 }
 const stage=run(`(()=>{
  p=newPilot('classic');spawnLocal();
  p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:'bench'};
  return (age,clock,invited=true)=>{
   const seen=[];
   p.hearthConcern=invited?'yes':null;
   const room=motorPoolParty(p.recruitment,{clock,age});
   renderer.mesh=(key,get,pos,k,basis)=>{
    if(typeof key==='string'&&key.startsWith('cast '))seen.push({key,get,pos,k,basis});
    if(typeof key==='string'&&key.startsWith('arrival uniform'))throw Error('old cast');
   };
   drawMotorPool(room);return {room,seen};
  };
 })()`);
 return {run,stage,models};
}
test('the handover submits the reviewed people in both story branches',()=>{
 const {stage,models}=bench();
 for(const [age,clock,invited] of [[.1,0,true],[1.58,2,true],[2.57,6,true],[3.55,11.4,true],[1.58,6,false]]){
  const {room,seen}=stage(age,clock,invited);
  assert.equal(seen.length,3);
  for(const actor of room.cast){
   const {role}=actor,{mesh,xyz,palm}=models[role],{p,n}=mesh;
   const draw=seen.find(d=>d.key.endsWith(files[role]));
   assert.equal(draw.get(),mesh);
   assert.ok(p.every(Number.isFinite)&&n.every(Number.isFinite));
   const {basis,pos}=draw;
   if(!actor.restHands)continue;
   let near=[Infinity,Infinity];
   for(let i=0;i<palm.length;i++)if(palm[i]){
    const k=i*3,side=xyz[k]>0?1:-1;
    const point=pos.map((v,j)=>v+basis[0][j]*p[k]+basis[1][j]*p[k+1]+basis[2][j]*p[k+2]);
    assert.ok(point[1]>=.9785,role+' hand below desk');
    const goal=actor.grips(side);
    near[+(side>0)]=Math.min(near[+(side>0)],Math.hypot(...point.map((x,k)=>x-goal[k])));
   }
   assert.ok(near.every(n=>n<.03),role+' grip '+age+' '+near);
  }
 }
});
test('indexed poses update on both rendering paths and the same buffers survive the next frame',()=>{
 const {run,stage,models}=bench(),mesh=models.rook.mesh;
 const check=run(`(()=>{
  const calls=[];
  const gl=new Proxy({createBuffer:()=>({}),drawElements:(mode,n)=>calls.push(['draw',n]),
   bufferSubData:(target,offset,data)=>calls.push(['move',data.length])},{get:(o,k)=>o[k]??(()=>{})});
  const r=Object.assign(Object.create(SpaceRenderer.prototype),{
   gl,cache:new Map(),lens:[1,1],cam:lookAt([0,1,5],[0,1,0]),geo:{},
   loc(){return 0},tex(){return null},attr(){},use(){},project(){return {x:.5,y:.5,z:5}}
  });
  const d=Object.assign(Object.create(DeckRaster.prototype),{blocks:new WeakMap()});
  return m=>{
   r.mesh('moving actor',()=>m,[0,0,0],1,V.basis(),24);
   const flat=d.castCorners(m);
   return {calls,flat,items:r.cache.size};
  };
 })()`);
 stage(1.58,6);
 const a=check(mesh),previous=Float32Array.from(a.flat.p);
 stage(3.55,8);
 const b=check(mesh);
 assert.equal(b.items,1);
 assert.equal(a.flat,b.flat);
 assert.ok(previous.some((v,i)=>Math.abs(v-b.flat.p[i])>.05));
 assert.equal(b.calls.map(c=>c[0]).join(','),'draw,move,draw');
 assert.equal(b.calls[2][1],mesh.castIndex.length);
 assert.equal(b.calls[1][1],mesh.p.length/3*10);
});

test('the cast loader shares pending downloads and resolves the same study files as the review',async()=>{
 const run=game(),cast=run('motorCast'),requests=[];
 run('callback=>{globalThis.fetch=callback}')(async file=>{
  requests.push(file);
  const bytes=readFileSync(file);
  return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)};
 });
 const first=cast.preload(),second=cast.preload();
 assert.equal(cast.loading(),true);
 await Promise.all([first,second]);
 assert.equal(cast.loading(),false);
 await cast.preload();
 assert.equal(requests.length,4);
 assert.deepEqual(requests.sort(),Object.keys(files).map(cast.path).sort());
});

test('both fitted hands clear the plate, loop and one another through the exchange',async()=>{
 const {crossings}=await import('../scripts/play/cast-crossings.mjs');
 const {run,stage}=bench(),tag=run('Landmarks.loanerTag().p'),turn=run('V.basis(.22)');
 const corners=Array.from({length:tag.length/3},(_,i)=>i);
 for(const age of [1,1.58,2.15,2.4,2.55,2.65,2.8,3,3.23,3.55]){
  const {room:{tag:center},seen}=stage(age,6);
  const triangles=[],ids=[],vertices=[];
  function add(pos,basis,p,t,label){
   const remap=new Map();
   function vertex(i){
    if(remap.has(i))return remap.get(i);
    const j=i*3,point=pos.map((v,k)=>1000*(v-center[k]+basis[0][k]*p[j]+basis[1][k]*p[j+1]+basis[2][k]*p[j+2]));
    const id=vertices.length;vertices.push(point);ids.push(label);remap.set(i,id);return id;
   }
   for(let i=0;i<t.length;i+=3){
    const y=p[3*t[i]+1]+pos[1];
    if(y<.85||y>1.13)continue;
    const id=vertex(t[i]),point=vertices[id];
    if(Math.abs(point[0])>260||Math.abs(point[2])>960)continue;
    triangles.push([id,vertex(t[i+1]),vertex(t[i+2])]);
   }
  }
  add(center,turn,tag,corners,'tag');
  for(const {get,key,pos,basis} of seen){
   if(key.startsWith('cast fitter'))continue;
   const {p,castIndex}=get();
   add(pos,basis,p,castIndex,key);
  }
  assert.equal(new Set(triangles.map(t=>ids[t[0]])).size,3);
  const check=crossings({vertices,triangles},()=>true,(a,b)=>ids[a.t[0]]!==ids[b.t[0]]);
  assert.equal(check.hits.length,0,'intersections at '+age);
 }
});
