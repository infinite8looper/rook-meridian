import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function start(index){
 const run=game();
 run(`p=newPilot('register');p.chapter=${index};p.system=Story[p.chapter].system;p.port=null;
 spawnLocal();enterFlight();startMission('story',p.chapter);advanceScene(true)`);
 return run;
}

test('the approach clock has an unobstructed line of sight and a fixed, collidable face',()=>{
 const r=start(0);
 r(`const b=obj(),site=b.pos.slice(),axes=V.basis(b.yaw,b.pitch),front=mountToWorld([3.91,0,-9],b.pos,axes,b.scale)`);
 assert.equal(r('b.crossingMarker'),'approach');
 assert.ok(r("world.filter(e=>e.kind==='lane').every(e=>V.len(V.cross(V.unit(e.pos),V.unit(site)))*V.len(e.pos)>e.r+b.r)"));
 assert.ok(r('Math.abs(weaponRayContact(front,axes[2],b,35).distance-25.14)<1e-5'));
 r(`flight.pos=V.add(flight.pos,[12,1,120]);flight.yaw-=.42;buildStage(false);
 const tones=[];sound=name=>tones.push(name);flight.pos=mountToWorld([0,0,-80],site,axes,1);interact(obj());
 const mark=()=>world.find(e=>e.crossingMarker);
 const foe=()=>world.find(e=>e.claimsInterceptor);
 foe().health=12;foe().shield=0;foe().pos[0]+=24;foe().roll=.54;
 const prev=foe().pos.slice();rememberClaimsFight();p.mission=JSON.parse(JSON.stringify(p.mission));buildStage(false,true);
 interact(mark())`);
 assert.ok(r("dist(mark().pos,site)<1e-8&&mark().certified&&step().kind==='kill'"));
 assert.equal(r("tones.filter(t=>t==='missingMinute').length"),1);
 assert.ok(r('foe().health===12&&foe().shield===0&&foe().roll===.54&&dist(prev,foe().pos)<1e-8'));
 r('hurt(foe(),1e4)');
 assert.ok(r("step().kind==='dock'&&!p.mission.claimsWing&&dist(mark().pos,site)<1e-8"));
});

test('Second Shift keeps its own mesh, escort progress and surviving attacker on restore',()=>{
 const r=start(1);
 r(`const lead=()=>world.find(e=>e.valeTug);
 const escortFoe=()=>world.find(e=>e.registerRaider);
 lead().progress=6.1;lead().health=108;lead().pos[1]+=13;escortFoe().shield=9;
 const was=lead().pos.slice();snapshotRegisterCrossing();buildStage(false,true)`);
 assert.ok(r('vesselHullMesh(lead())===Landmarks.valeTug()&&lead().scale===1'));
 assert.ok(r('dist(was,lead().pos)<1e-8&&lead().progress===6.1&&lead().health===108'));
 assert.ok(r('escortFoe().shield===9&&nearestCombatTarget()===escortFoe()'));
 r(`progressStage();const foes=()=>world.filter(e=>e.claimsInterceptor&&!e.dead);
 hurt(foes()[0],1e4);foes()[0].health=15;const last=foes()[0].model;rememberClaimsFight();buildStage(false,true)`);
 assert.ok(r('foes().length===1&&foes()[0].health===15&&foes()[0].model===last'));
});

test('all thirteen opening cues have bounded camera movement and intact geometry',()=>{
 const r=start(0);
 const result=r(`(()=>{
  const shots=[];
  for(const c of Story.slice(0,2))for(const frames of [c.scenes,c.outro]){
   playScene(frames,c,()=>{});
   for(let i=0;i<frames.length;i++){
    cinema.index=i;
    for(const t of [0,.35,3,6,18]){
     cinema.shotAge=t;const cam=cinemaCam();
     if(![...cam.eye,...cam.basis.flat(),cam.fov].every(Number.isFinite))throw Error('bad camera');
     if(!t)shots.push(cam.openingRegister.shot);
    }
   }
  }
  return shots;
 })()`);
 assert.equal(new Set(result).size,13);
 for(const part of ['recorder','trace','readout']){
  const mesh=r("Landmarks.harbourClock('"+part+"')");
  assert.ok(mesh.p.length>0&&mesh.p.every(Number.isFinite)&&mesh.n.every(Number.isFinite));
 }
});
