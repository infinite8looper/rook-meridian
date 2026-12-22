import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function breakup(){
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=3;p.cressetSurvey=true;p.port=null;
 spawnLocal(true);enterFlight();
 const lab=laneRoutePort('Beckford Research Station');
 focusId=lab.id;breakBeckford(lab);
 const wrecks=()=>world.filter(e=>e.collectorFragment);
 const parts=wrecks(),[hull,arm]=parts;
 const axes=e=>V.basis(e.yaw,e.pitch,e.roll);
 const setAge=age=>{p.beckfordWreckAge=age;for(const e of parts)moveCollector(e)};
 const pose=e=>[e.pos,e.vel,e.fragmentOrigin,axes(e)];
 function along(e,out,up,side=0){
  const angle=e.part*2*Math.PI/3+.4,c=Math.cos(angle),s=Math.sin(angle);
  return mountToWorld([out*c-side*s,up,out*s+side*c],e.fragmentOrigin,axes(e),e.scale);
 }`);
 return run;
}

test('Beckford separates in place, preserving every mesh vertex and the selected pressure vessel',()=>{
 const run=breakup();
 assert.ok(run("parts.length===4&&focusId===hull.id&&p.beckfordWreckAge===0"));
 assert.ok(run(`const original=Landmarks.collectionStation().p;
 let offset=0;
 const matched=parts.every(e=>collectorSurface(e,(mesh,pos,basis,scale)=>{
  if(dist(lab.pos,pos)>1e-8||scale!==lab.r*.82||JSON.stringify(basis)!==JSON.stringify(V.basis()))return false;
  for(let i=0;i<mesh.p.length;i+=3){
   if(dist(mesh.p.slice(i,i+3),e.pivot)*scale>e.r)return false;
   for(let j=0;j<3;j++)if(original[offset++]!==mesh.p[i+j])return false;
  }
  return true;
 }));
 matched&&offset===original.length`));
 assert.ok(run(`V.len(parts.slice(1).reduce((total,e)=>V.add(total,e.vel),V.mul(hull.vel,8)))<1e-10`));
});

test('the rendered arms leave the pressure vessel by the end of the breakup shot',()=>{
 const run=breakup();
 assert.ok(run(`setAge(4);
 const shapes=parts.map(e=>{
  let points=[];
  drawContact(e,{...renderer,mesh(key,build,pos,scale,basis){
   const p=build().p;
   for(let i=0;i<p.length;i+=3)points.push(mountToWorld(p.slice(i,i+3),pos,basis,scale));
  }},renderer.cam,4);
  return points;
 });
 function nearestProjection(points,axis){
  let closest=Infinity;
  for(const pt of points)closest=Math.min(closest,V.dot(axis,V.sub(pt,hull.pos)));
  return closest;
 }
 shapes.every((points,i)=>points.length&&points.every(pt=>dist(pt,parts[i].pos)<=parts[i].r))&&
 parts.slice(1).every((e,i)=>{
  const away=V.unit(V.sub(e.pos,hull.pos));
  return nearestProjection(shapes[i+1],away)+nearestProjection(shapes[0],V.mul(away,-1))>5;
 })`));
});

test('independent tumbling survives the old 18-second cutoff, save, return and legacy age omission',()=>{
 const run=breakup();
 assert.ok(run(`setAge(17.8);
 const before=parts.map(pose);updateLocalWorld(.5);
 const after=parts.map(pose);
 parts.every((e,i)=>dist(e.pos,before[i][0])>.15&&dist(axes(e)[2],before[i][3][2])>.001&&
  dist(mountToWorld(e.pivot,e.fragmentOrigin,axes(e),e.scale),e.pos)<1e-8&&
  dist(axes(e).map(v=>V.dot(v,e.spin)),e.spin)<1e-10)`));
 // The record that crossed the boundary must yield exactly the same pose on re-entry.
 assert.ok(run(`let pilotCopy;
 localStorage.setItem=(key,val)=>{if(key===slotKey(p.slot))pilotCopy=val};
 save();p=JSON.parse(pilotCopy);spawnLocal(true);
 !world.some(e=>e.beckford)&&JSON.stringify(wrecks().map(pose))===JSON.stringify(after)`));
 assert.ok(run(`delete p.beckfordWreckAge;spawnLocal(true);updateLocalWorld(.25);
 p.beckfordWreckAge===18.25&&wrecks().every(e=>e.pos.every(Number.isFinite))`));
 assert.ok(run(`setAge(7200);const late=parts.map(pose);setAge(7201);
 parts.every((e,i)=>dist(e.pos,e.site)<500&&dist(axes(e)[2],late[i][3][2])>.002)`));
});

test('beams, projectiles, fuses, a fitted ship and Go To agree on each spinning fragment and its gaps',()=>{
 const run=breakup();
 run(`setAge(22);hazardZones=[];
 function probe(e,height,side){
  world=[e];
  const from=along(e,2.8,height,side),to=along(e,-1,height,side),axis=V.unit(V.sub(to,from)),range=dist(from,to);
  flight.pos=from;flight.direction=lookAt(from,to).basis;flight.speed=75;
  fireBeam(from,axis,{range,damage:1,beamLife:.3});
  return [raySphere(from,axis,e.pos,e.r)!==null,
   dist(beamShots.at(-1).to,to)>1,
   projectileImpact({who:'player'},from,to)?.entity===e,
   guidedFuseImpact({who:'player',warhead:{fuse:1}},from,to,null,1,.05)?.entity===e,
   sweepFlightSolids(from,to,0,{craft:flight,solids:world,radius:16}),
   !!autopilotObstacle({pos:to},flight,to)];
 }`);
 for(let i=0;i<4;i++){
  assert.deepEqual([...run(`probe(parts[${i}],${i ? .25 : 0},0)`)], [true,true,true,true,true,true]);
  // Inside the enclosing sphere but clear of both the aerials and rim.
  assert.deepEqual([...run(`probe(parts[${i}],.66,.387)`)], [true,false,false,false,false,false]);
 }
});

test('a moving receiver pushes a stationary pilot only at real hull contact',()=>{
 const run=breakup();
 assert.ok(run(`setAge(3);world=[arm];flight.direction=axes(arm);flight.vel=[0,0,0];
 flight.pos=along(arm,1.425,.25);
 const pt=flight.pos.slice();
 sweepFlightSolids(pt,pt,.1);
 dist(pt,flight.pos)>.01&&V.len(flight.vel)>0`));
});

test('a pilot can approach through the debris and recover the named log only once',()=>{
 const run=breakup();
 assert.ok(run(`setAge(16);world=parts;hazardZones=[];flight=newFlight();
 const heading=V.unit(V.sub(arm.pos,hull.pos));flight.pos=V.add(hull.pos,V.mul(heading,750));
 flight.yaw=Math.atan2(-heading[0],-heading[2]);flight.pitch=Math.asin(-heading[1]);flight.direction=V.basis(flight.yaw,flight.pitch);
 navigateContact(hull);
 let impacts=0;const resolve=resolveHullImpact;resolveHullImpact=(...args)=>{impacts++;return resolve(...args)};
 for(let i=0;i<500&&!p.beckfordLedger;i++)updateFlight(.05);
 !impacts&&p.beckfordLedger&&hull.salvaged&&flight.auto===null`));
 assert.ok(run(`spawnLocal(true);const recovered=wrecks().find(e=>e.part===-1),count=beamShots.length;
 searchWreck(recovered);recovered.salvaged&&count===beamShots.length&&wrecks().length===4`));
});
