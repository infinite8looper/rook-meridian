import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function field(surveyed=true){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,
  mission:{source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:${surveyed?1:0}}});
  spawnLocal();enterFlight();const s=lairState(),feed=i=>expeditionShip('feed'+i);
  if(s.plasmaWatch)s.plasmaWatch.foldAt=1;cellPhase('feeds');buildLairFlight();`);
 return run;
}

test('each rotated generator exposes the two shoulders, deep channels and capped axial ends of the retail body',()=>{
 const run=field();
 assert.ok(run(`[0,1,2].every(i=>{
  const e=feed(i),b=V.basis(e.yaw,e.pitch,e.roll);
  const from=(x,y,z)=>mountToWorld([x,y,z],e.pos,b,1);
  const ray=(x,z)=>weaponRayContact(from(x,100,z),V.mul(b[1],-1),e,200)?.distance??null;
  const body=lairFeedMesh(e);
  const reach=Math.max(...body.p.filter((_,j)=>j%3===0).map((x,j)=>Math.hypot(x,body.p[j*3+1],body.p[j*3+2])));
  return e.r>=reach&&reach>66.8&&Math.abs(ray(40,0)-71.604)<.003&&Math.abs(ray(0,0)-49.931)<.003&&
   ray(58,0)===null&&ray(58,-12)<77&&ray(46,33)===null&&ray(46,26)<67&&
   Math.abs(entityRayHit(from(0,0,100),V.mul(b[2],-1),e)-42.608)<.002&&
   Math.abs(entityRayHit(from(0,0,-100),b[2],e)-42.056)<.002;
 })`));
 assert.ok(run(`const mesh=Landmarks.plasmaGenerator(),box=contactTree(mesh);
  mesh===lairFeedMesh(feed(0))&&mesh===lairFeedMesh(feed(2))&&box.lo.join()==='-66.592,-66.592,-57.944'&&
  box.hi.join()==='66.592,66.592,57.392'&&mesh.uv.length===mesh.p.length/3*2&&mesh.surfaceAtlas==='art/material-lair-generator.webp'`));
});

test('the fitted pilot and a grazing projectile can clear a groove and strike the adjacent flange',()=>{
 const run=field();
 assert.ok(run(`[0,1,2].every(i=>{
  const e=feed(i),b=V.basis(e.yaw,e.pitch,e.roll),pt=(x,y,z)=>mountToWorld([x,y,z],e.pos,b,1);
  const craft={...flight,pos:e.pos,direction:V.basis(e.yaw,-Math.PI/2),yaw:e.yaw,pitch:-Math.PI/2,roll:0};
  const probe={craft,radius:16,solids:[e]};
  const hull=(x,z)=>{craft.pos=pt(x,-100,z);return sweepFlightSolids(pt(x,100,z),craft.pos,0,probe)};
  const capsule=(x,z)=>sweepHullSphere(lairFeedMesh(e),pt(0,-200,0),e.pos,b,1,pt(x,-100,z),1);
  return !capsule(58,0)&&capsule(58,-12)&&hull(58,-12)&&!hull(64,0);
 })`));
});

test('the active glow follows HpFX01 and compact saved encounters retain their original emitter',()=>{
 const run=field();
 assert.ok(run(`s.plasmaWatch.contactAt=0;s.plasmaWatch.clock=5;
 [0,1,2].every(i=>{
  const e=feed(i),b=V.basis(e.yaw,e.pitch,e.roll),expected=mountToWorld([.263075,-.065369,-6.335485],e.pos,b,1);
  let actual=null,model=null;const r={mesh:(k,build)=>{model=build()},glow:pos=>{actual=pos}};
  drawContact(e,r,{eye:e.pos,basis:b},0);
  return model===lairFeedMesh(e)&&dist(expected,actual)<1e-6;
 })`));
 const compact=field(false);
 assert.ok(compact(`const old=feed(0);save();startPilot('classic');
  !feed(0).plasmaFeed&&lairFeedMesh(feed(0))===Landmarks.lairEmitter()&&feed(0).r===old.r&&feed(0).maxHealth===485`));
});

test('the clear pocket lights both channel lips as the feed wakes and fades with damage',()=>{
 const run=field();
 assert.ok(run(`const e=feed(2),basis=V.basis(e.yaw,e.pitch,e.roll);
  let light;
  const render={mesh:(key,build,pos,size,rot,mat)=>{light=mat.lights},glow(){}};
  const draw=()=>{drawContact(e,render,{eye:e.pos,basis},0);return light};
  s.plasmaWatch.contactAt=2;s.plasmaWatch.clock=2.5;
  const cold=draw();s.plasmaWatch.clock=4;
  const warm=draw();e.health*=.25;const faint=draw();
  const strength=l=>l.rays[2].rgb[0];
  cold.ambient.every(v=>v>0)&&cold.rays[0].rgb[2]>1&&strength(cold)===0&&
   strength(warm)>strength(faint)&&strength(faint)>0&&
   V.dot(warm.rays[2].axis,basis[2])>.999&&V.dot(warm.rays[3].axis,basis[2])<-.999`));
});

test('a proximity fuse crosses the open groove but triggers at the flange on all three generators',()=>{
 const run=field();
 assert.ok(run(`[0,1,2].every(i=>{
  const e=feed(i),axes=V.basis(e.yaw,e.pitch,e.roll);
  const line=(y,z)=>mountToWorld([58,y,z],e.pos,axes,1);
  const trace=z=>guidedFuseImpact({who:'player',warhead:{fuse:1}},line(-100,z),line(100,z),flight.pos,1,.2);
  const hit=trace(-12);
  return hit?.entity===e&&hit.proximity&&hit.fraction>0&&hit.fraction<.5&&!trace(0);
 })`));
 const old=field(false);
 assert.ok(old(`let body;visitGuidedFuseBody(feed(1),m=>body=m,()=>{});body===lairFeedMesh(feed(1))`));
});
