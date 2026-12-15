import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function launchGeometry(){
 const {run}=game();
 run(`
 arrive('Galileo');
 const hub=laneRoutePort('Padua Base'),rotation=V.basis(hub.yaw,hub.pitch,hub.roll);
 function parts(visit){
  const draws=[];
  visit({mesh:(key,build,pos,size,basis)=>draws.push({key,mesh:build(),pos,size,basis})});
  return draws;
 }
 function depth(cast,eye,axis){
  let d=Infinity;
  for(const o of cast){
   const h=orientedMeshContact(o.mesh,o.pos,o.basis,o.size,eye,axis,d);
   if(h)d=h.distance;
  }
  return d;
 }
 function check(bay,offset,subset,full){
  const eye=mountToWorld(offset,bay.mount,bay.basis,1);
  let surfaces=0,open=0;
  for(let iy=-7;iy<=7;iy++)for(let ix=-15;ix<=15;ix++){
   const axis=V.unit(mountToWorld([ix*.091,iy*.088,1],[0,0,0],bay.basis,1));
   const a=depth(subset,eye,axis),b=depth(full,eye,axis);
   if(a!==b&&Math.abs(a-b)>1e-6)throw Error(JSON.stringify({offset,ix,iy,a,b}));
   if(a===Infinity)open++;else surfaces++;
  }
  return {surfaces,open};
 }
 `);
 return run;
}

test('the freight pilot sees the same surfaces and open sky before and after the worker finishes',()=>{
 const run=launchGeometry();
 run(`
 const bay=cobaltDockFrame(hub,2,null);
 const liner=parts(r=>r.mesh('inner',Landmarks.lensLaunchLiner,hub.pos,1,rotation));
 const cold=!Landmarks.preparedLens('A');
 const full=parts(r=>visitLensBase(hub,r,rotation));
 `);
 assert.ok(run('cold'));
 // All early triangles must be an ordered subset of the complete mesh,
 // including lighting, normals and the Canvas texture mapping.
 assert.ok(run(`(()=>{
  const a=liner[0].mesh,b=Landmarks.lensQuarter('A');
  const data=[[a.p,b.p,9],[a.n,b.n,9],[a.c,b.c,9],[a.e,b.e,3],[lensDeckUV(a),lensDeckUV(b),6]];
  let j=0;
  for(let i=0;i<a.p.length/9;i++){
   const match=()=>data.every(([x,y,stride])=>{
    for(let k=0;k<stride;k++)if(x[stride*i+k]!==y[stride*j+k])return false;
    return true;
   });
   while(j<b.p.length/9&&!match())j++;
   if(j++>=b.p.length/9)return false;
  }
  return a.materialScale===b.materialScale;
 })()`));
 for(const pos of [[0,.9,9.65],[0,.9,10.76],[1,1,19],[-1,-1,19]]){
  const {surfaces,open}=run('check(bay,'+JSON.stringify(pos)+',liner,full)');
  assert.ok(surfaces>0&&open>0);
 }
});

test('a closed gallery covers the complete forward view in both berths throughout the first lift',()=>{
 const run=launchGeometry();
 for(const slot of [0,1]){
  for(const lift of [0,1.999]){
   const count=run(`(()=>{
    const bay=cobaltDockFrame(hub,${slot},null);
    hub.harborCycles={[bay.slot]:{from:${lift}/cobaltLiftTravel,start:worldClock,until:worldClock+10}};
    const inside=parts(r=>visitCobaltGallery(r,bay,${lift}));
    const full=parts(r=>visitLensBase(hub,r,rotation));
    return check(bay,[0,.9,3],inside,full).open;
   })()`);
   assert.equal(count,0);
  }
 }
});

test('a cold launch uses the lining only while waiting inside the freight shaft',()=>{
 const run=launchGeometry();
 run(`
 const bay=cobaltDockFrame(hub,2,null);
 const camera={eye:mountToWorld([0,.9,10],bay.mount,bay.basis,1),basis:bay.basis,fov:1.08};
 flight.sequence={kind:'launch',port:hub,t:0,mooring:-1};
 flight.view='cockpit';
 const sink={cache:new Map(),mesh(key,make){this.cache.set(key,make())}};
 const direct=()=>drawLensLaunchLiner(hub,sink,camera,rotation);
 `);
 assert.equal(run('direct()'),false,'no background builder');
 run(`lensPreparation.set('A',{});
 drawContact(hub,sink,camera,0)`);
 assert.equal(run('Array.from(sink.cache.keys()).join()'),'Lens departure lining');
 assert.ok(run("!Landmarks.preparedLens('A')"));
 assert.equal(run('camera.basis=lookAt(camera.eye,bay.mount).basis;direct()'),false);
 assert.equal(run('camera.basis=bay.basis;camera.eye=bay.exit;direct()'),false);
 assert.equal(run('camera.eye=mountToWorld([0,.9,10],bay.mount,bay.basis,1);flight.view="chase";direct()'),false);
 assert.equal(run('flight.view="cockpit";flight.sequence.kind="dock";direct()'),false);
 run(`flight.sequence.kind='launch';
 parts(r=>visitLensBase(hub,r,rotation));
 lensPreparation.set('A',new Map());
 sink.cache.set('Lens fragment A',Landmarks.lensFragment('A'))`);
 assert.equal(run('direct()'),true);
 assert.equal(run("sink.cache.set('Veil habitation A',Landmarks.lensQuarter('A'));direct()"),false);
 assert.equal(run("lensPreparation.clear();sink.cache.clear();drawContact(hub,sink,camera,0);sink.cache.get('Veil habitation A')===Landmarks.lensQuarter('A')"),true);
});

test('the regular station draw resumes before the gap under the door exposes the rock',()=>{
 const run=launchGeometry();
 run(`
 p.cobaltBay=0;
 flight.view='cockpit';flight.sequence={kind:'launch',port:hub,t:0};
 const bay=cobaltDockFrame(hub,0,null);
 const camera={eye:mountToWorld([0,.9,3],bay.mount,bay.basis,1),basis:bay.basis};
 const doors=()=>parts(r=>drawContact(hub,r,camera,0)).map(o=>o.key).join(',');
 `);
 assert.equal(run('doors()'),'Cobalt pressure gallery,Cobalt lift door,Cobalt lift door');
 assert.ok(run("!Landmarks.preparedLens('A')"));
 assert.ok(run("reserveShutters(hub,6,0);worldClock+=.5;doors().includes('Lens fragment A')"));
});

test('an offscreen station never forces a second rock build in the Canvas launch view',()=>{
 const run=launchGeometry();
 run(`
 const other=laneRoutePort('Leiden Base'),camera=lookAt(hub.pos,V.sub(hub.pos,V.sub(other.pos,hub.pos)));
 const count=()=>parts(r=>drawContact(other,{...r,lens:[1,.6]},camera,0)).length;
 `);
 assert.equal(run('count()'),0);
 assert.ok(run("!Landmarks.preparedLens('B')"));
 assert.ok(run('camera.basis=lookAt(hub.pos,other.pos).basis;count()>0'));
});
