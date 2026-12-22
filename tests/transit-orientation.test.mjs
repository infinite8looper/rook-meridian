import assert from 'node:assert/strict';
import test from 'node:test';
import {legacyPassageGame} from './helpers/flight-fixtures.mjs';

test('a pilot in an intermediate relay plane couples in the direction of motion, or the nose at rest',()=>{
 const run=legacyPassageGame();
 run(`const ring=world.find(e=>e.kind==='lane'&&e.gridIndex===2);
 const frame=V.basis(ring.yaw,ring.pitch);
 flight.pos=V.add(ring.pos,V.mul(frame[0],3));
 const board=(speed,facing)=>{
  transit=null;flight.vel=V.mul(frame[2],speed);flight.direction=V.basis(ring.yaw+(facing<0?Math.PI:0),ring.pitch*facing);
  transitStart(ring);return V.dot(transit.axis,frame[2]);
 };`);
 assert.ok(run('board(-20,1)<-.99999&&board(20,-1)>.99999&&board(0,-1)<-.99999&&board(0,1)>.99999'));
});

for(const sign of [-1,1]){
 test('sideways coupling settles onto the relay before crossing, direction '+sign,()=>{
  const run=legacyPassageGame();
  run(`const ring=world.find(e=>e.kind==='lane'&&e.gridIndex===2);
   const b=V.basis(ring.yaw,ring.pitch),axis=V.mul(b[2],${sign});
   flight.pos=mountToWorld([14,-6,-24*${sign}],ring.pos,b,1);
   flight.vel=V.add(V.mul(axis,40),V.mul(b[0],-9));
   flight.yaw=ring.yaw+.82+(${sign}<0?Math.PI:0);flight.pitch=ring.pitch*${sign};flight.roll=.3;
   flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
   const start=flight.pos.slice(),velocity=flight.vel.slice();
   transitStart(ring);updateTransit(0);
   const continuous=dist(start,flight.pos)<1e-8&&dist(velocity,flight.vel)<1e-8;
   for(let i=0;i<1000&&V.dot(V.sub(flight.pos,ring.pos),axis)<0;i++)updateTransit(.001);
   const rel=V.sub(flight.pos,ring.pos),along=V.dot(rel,axis);
   const error=V.len(V.sub(rel,V.mul(axis,along))),nose=V.dot(flight.direction[2],axis),travel=V.dot(V.unit(flight.vel),axis);
   const end=transit.end;updateTransit(transit.duration);`);
  assert.ok(run('continuous&&along>=0&&error<1e-6&&nose>1-1e-9&&travel>1-1e-9'));
  assert.ok(run('!transit&&dist(flight.pos,end)<1e-6&&V.dot(V.unit(flight.vel),axis)>1-1e-9'));
 });

 test('a banked mission gate keeps its local up through entry and reciprocal release, direction '+sign,()=>{
  const run=legacyPassageGame();
  run(`const gate=world.find(e=>e.kind==='gate');
   gate.yaw=.33;gate.pitch=.47;gate.roll=-.57;
   const frame=V.basis(gate.yaw,gate.pitch,gate.roll),axis=V.mul(frame[2],${sign});
   flight.pos=V.sub(gate.pos,V.mul(axis,65));transitStart(gate);updateTransit(transit.align+.1);
   const aligned=()=>V.dot(flight.direction[2],axis)>1-1e-9&&V.dot(flight.direction[1],frame[1])>1-1e-9;
   const entry=aligned();transit=null;
   gate.pos=V.mul(axis,-4000);
   placeJumpArrival({e:{kind:'gate',portalIndex:gate.portalIndex},previous:gate.destination,axis});`);
  assert.ok(run('entry&&aligned()&&V.dot(V.unit(flight.vel),axis)>1-1e-9'));
 });
}

test('a tilted charted fold releases along its local normal with matching velocity, hull and cockpit',()=>{
 const run=legacyPassageGame();
 run(`const mouth=world.find(e=>e.kind==='gate');
  Object.assign(mouth,{kind:'hole',chartedFold:true,yaw:.82,pitch:-.29,roll:.43});
  const basis=V.basis(mouth.yaw,mouth.pitch,mouth.roll);
  flight.view='cockpit';
  placeJumpArrival({e:{kind:'hole',portalIndex:mouth.portalIndex},previous:mouth.destination,axis:[0,0,1]});
  const travel=V.unit(V.sub(flight.pos,mouth.pos)),eye=chaseCam(.016).basis;`);
 assert.ok(run('dist(travel,basis[2])<1e-9&&dist(V.unit(flight.vel),travel)<1e-9'));
 assert.ok(run('basis.every((v,i)=>dist(v,flight.direction[i])<1e-9&&dist(v,eye[i])<1e-9)'));
});
