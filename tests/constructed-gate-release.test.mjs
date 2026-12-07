import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a constructed gate releases the pilot on its own rotated ring and keeps the stopped flight on reopening',()=>{
 const {run}=game();run(`p.slot='free';arrive('Hamburg');
  const gate=world.find(e=>e.kind==='gate'&&e.destination==='New Berlin');
  gate.builtGate={};gate.pitch=.62;gate.roll=-.47;
  const entry={kind:'gate',portalIndex:gate.portalIndex,builtGate:{}};
  const land=()=>placeJumpArrival({e:entry,previous:'New Berlin',axis:[0,0,1]});
  const b=V.basis(gate.yaw,gate.pitch,gate.roll);
  const record=()=>[...flight.pos,...flight.direction.flat(),flight.speed,flight.throttle,...flight.vel];
  const radii=[];
  for(let i=0;i<16;i++){
   const old=Math.random;Math.random=()=>i/16;land();Math.random=old;
   const offset=V.sub(flight.pos,gate.pos);
   radii.push([Math.hypot(V.dot(offset,b[0]),V.dot(offset,b[1])),V.dot(offset,b[2])]);
  }
  const before=record();save();startPilot('free');`);
 assert.ok(run('radii.every(([r,z])=>Math.abs(r-500)<1e-7&&Math.abs(z+350)<1e-7)'));
 assert.ok(run('JSON.stringify(record())===JSON.stringify(before)&&flight.speed===0&&flight.throttle===0&&V.len(flight.vel)===0'));
 assert.ok(run('V.dot(flight.direction[2],b[2])<-.999999&&V.dot(flight.direction[1],b[1])>.999999'));
});

test('the first manual leg clears an occupied bearing and legacy, custom and active mission gates keep their original releases',()=>{
 const {run}=game();run(`p.slot='free';arrive('Hamburg');
  const port=world.find(e=>e.kind==='gate'&&e.destination==='New Berlin'),b=V.basis(port.yaw,port.pitch,port.roll);
  const entry={kind:'gate',portalIndex:port.portalIndex,builtGate:{}},arr={e:entry,previous:'New Berlin',axis:b[2]};
  port.builtGate={};const random=Math.random;Math.random=()=>0;
  const first=solarReleasePosition(port,b),nose=V.mul(b[2],-1);
  const obstruction=add('planet','Clearance fixture',V.add(first,V.mul(nose,150)),{r:32,scale:32});
  placeJumpArrival(arr);const alternate=flight.pos.slice();Math.random=random;
  const offset=V.sub(alternate,port.pos);
  const safe=segmentGap(alternate,V.add(alternate,V.mul(nose,180)),obstruction.pos)>32+pilotModelRadius();
  delete entry.builtGate;placeJumpArrival(arr);const legacy=flight.speed;
  entry.builtGate={};delete port.builtGate;placeJumpArrival(arr);const custom=flight.speed;
  port.builtGate={};p.mission={source:'job',steps:[{kind:'travel'}],step:0};placeJumpArrival(arr);const mission=flight.speed;`);
 assert.ok(run('safe&&dist(first,alternate)>1&&Math.abs(Math.hypot(V.dot(offset,b[0]),V.dot(offset,b[1]))-500)<1e-7'));
 assert.ok(run('legacy===60&&custom===60&&mission===60'));
});
