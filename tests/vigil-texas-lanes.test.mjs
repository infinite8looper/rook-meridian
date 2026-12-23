import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function departure(free=false){
 const {run}=game();
 run(`mountViewer=()=>{};renderer.card=()=>{};Math.random=()=>.9;`);
 if(free)run("arrive('Texas')");
 else run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'Texas',port:ferryName,ferryCrossed:true,
  campaignPorts:[{name:ferryName,system:'Texas',type:'station',carrier:true,owner:'The Order'}]});
  spawnLocal();stationPage('concourse');startMission('story',10,{signed:true});presidentialAction('next');
  doAction('launch');finishApproach();`);
 run(`const ring=n=>world.find(e=>e.texasRing===n),wing=role=>expeditionShip(role);
 function approach(enter,exit,lag=0){
  const a=ring(enter),b=ring(exit),axis=V.unit(V.sub(b.pos,a.pos)),bore=texasLaneBore(a,axis);
  flight.pos=V.sub(bore,V.mul(axis,480));flight.vel=[0,0,0];flight.throttle=flight.speed=0;focusId=a.id;
  if(p.mission)for(const [role,x] of [['kade',-45],['ward',45]]){
   const e=wing(role);e.pos=V.add(flight.pos,V.mul([axis[2],0,-axis[0]],x));
   if(role==='ward')e.pos=V.sub(e.pos,V.mul(axis,lag));e.vel=[0,0,0];
  }
  keyFlight('F3',{});for(let i=0;i<1700&&!transit;i++)updateFlight(.04);
  if(!transit)throw Error('F3 failed at ring '+enter);return axis;
 }
 function reload(){save();startPilot(p.slot)}
 function pilotPose(){return [...flight.pos,...flight.vel,transit.age]}
 function fly(seconds){for(let j=0;j<Math.round(seconds/.04);j++)updateFlight(.04)}
 function vesselPose(role){const e=wing(role);return [...e.pos,...e.vel,e.npcLane?.age??-1]}
 `);return run;
}
test('all 33 Texas relays are bidirectional through the separate sockets, with visible and physical frame surfaces',()=>{
 const run=departure(true);
 assert.deepEqual(Array.from(run('texasLanes.map(l=>gridRing([l.from+" → "+l.to,0]).gridRings.length)')),[11,8,14]);
 for(const [entry,exit] of [[1,11],[11,1],[12,19],[19,12],[20,33],[33,20]]){
  run(`var axis=approach(${entry},${exit}),a=ring(${entry}),b=ring(${exit}),ride=transit.gridRide;
   var next=${entry}<${exit},socket=next?texasLaneSockets.next:texasLaneSockets.previous;
   var expected=mountToWorld(socket,b.pos,V.basis(b.yaw),1);

   var expectedLast=V.add(expected,V.mul(axis,95));`);
  assert.ok(run("dist(transit.end,expectedLast)<1e-8&&ride.legs.every(l=>Math.abs(l.start[1]-socket[1])<1e-8)"));
  run(`fly(2);var before=pilotPose();reload();`);
  assert.ok(run(`transit.e===ring(${entry})&&before.every((n,i)=>Math.abs(n-pilotPose()[i])<1e-7)`));
  run('while(transit)updateFlight(.04)');
  assert.ok(run('dist(flight.pos,expectedLast)<1e-7'));
 }
 assert.ok(run(`[1,12,20].every(n=>{const e=ring(n),b=V.basis(e.yaw),nrm=b[2],hit=local=>transitFrameContact(e,V.sub(mountToWorld(local,e.pos,b,1),V.mul(nrm,100)),nrm,200);
   return !hit(texasLaneSockets.next)&&!hit(texasLaneSockets.previous)&&!!hit([105,0,0])})`));
});

test('each escort boards the pilot’s selected interior direction, with its own capture clock, lateral seat and saved pose',()=>{
 const run=departure();
 run(`var axis=approach(6,1,1600);fly(.24);
  var nominated=wing('ward').pendingLane?.exitIndex,grip=wing('kade').npcLane,original=pilotPose();reload();`);
 assert.ok(run("nominated===0&&grip&&wing('ward').pendingLane.exitIndex===0&&wing('kade').npcLane.exit===ring(1).id&&transit.e===ring(6)"));
 assert.ok(run('original.every((n,i)=>Math.abs(n-pilotPose()[i])<1e-7)'));
 run(`for(let i=0;i<600&&!wing('ward').npcLane;i++)updateFlight(.04);fly(1.5);
  var before=[pilotPose(),vesselPose('kade'),vesselPose('ward')],ages=before.map(q=>q.at(-1));reload();
  var after=[pilotPose(),vesselPose('kade'),vesselPose('ward')];`);
 assert.ok(run("before.every((q,i)=>q.every((n,j)=>Math.abs(n-after[i][j])<1e-7))&&ages[1]>ages[2]+.3"));
 assert.ok(run(`['kade','ward'].every((r,i)=>{const lane=wing(r).npcLane,center=texasLaneBore(ring(1),axis),side=[axis[2],0,-axis[0]];
  return lane.entry===ring(6).id&&lane.exit===ring(1).id&&Math.abs(V.dot(V.sub(lane.end,center),side)-(i?45:-45))<1e-7})`));
 run(`while(transit||wing('kade').npcLane||wing('ward').npcLane)updateFlight(.04);
  var s=expeditionState();`);
 assert.ok(run("s.leg==='rescueDeparture'&&s.vigilDeparture.clock>12&&s.vigilDeparture.heard.includes('wake')"));
 run(`var h=rescuePortal();flight.pos=V.add(h.pos,[50,0,0]);flight.vel=[0,0,0];focusId=h.id;
  for(const [i,r] of ['kade','ward'].entries())wing(r).pos=V.add(h.pos,[30,i*40,40]);
  keyFlight('F3',{});for(let i=0;i<3600&&p.system==='Texas';i++)updateFlight(.04);`);
 assert.ok(run("p.system==='New York'&&expeditionLeg()==='rescueAmbush'&&expeditionShip('kade')&&expeditionShip('ward')"));
});

test('an in-flight legacy Texas save keeps its coordinates and lane pair until re-entry',()=>{
 const {run}=game();run(`p=newPilot('free');p.system='Texas';p.port=null;p.loc={pos:[620,80,770]};
  spawnLocal(true);enterFlight();save();startPilot('free');`);
 assert.ok(run("!p.texasLaneSurvey&&world.filter(e=>e.kind==='lane').length===2&&dist(flight.pos,[620,80,770])===0"));
 run("arrive('Bering');arrive('Texas')");
 assert.equal(run("world.filter(e=>e.texasRing).length"),33);
});

test('loss of a relay releases the independently coupled ships and the remaining outage survives reload',()=>{
 const run=departure();
 run(`approach(12,19);fly(2.5);damageLane(ring(14),200);fly(.08);var off=ring(14).disabledUntil-simTime;
  reload();var expiry=ring(14).disabledUntil-simTime;
  var hadRide=!!(transit||wing('kade').npcLane||wing('ward').npcLane);
  flight.pos=texasLaneApproach(ring(12),ring(12).pos);focusId=ring(12).id;keyFlight('F3',{});`);
 assert.ok(run("!hadRide&&!transit&&laneOffline(ring(12))&&Math.abs(off-expiry)<1e-8&&p.mission.step===1"));
 run(`fly(30.1);flight.pos=texasLaneApproach(ring(12),ring(12).pos);focusId=ring(12).id;keyFlight('F3',{})`);
 assert.ok(run("transit.e===ring(12)&&!laneOffline(ring(14))"));
});

test('a trailing escort finishes its first passage before following the next order at Houston',()=>{
 const run=departure();
 run(`approach(10,11,1200);
  for(let i=0;i<600&&transit;i++)updateFlight(.04);
  var previous=wing('ward').npcLane;
  const a=ring(12),b=ring(19),axis=V.unit(V.sub(b.pos,a.pos));
  flight.pos=V.sub(texasLaneBore(a,axis),V.mul(axis,110));focusId=a.id;keyFlight('F3',{});
  save();startPilot('classic');
 `);
 assert.ok(run("previous&&wing('ward').npcLane.exit===ring(11).id&&wing('ward').pendingLane.exitIndex===7"));
 run(`for(let t=0;t<1700&&wing('ward').npcLane?.exit!==ring(19).id;t++)updateFlight(.04)`);
 assert.ok(run("wing('ward').npcLane?.entry===ring(12).id&&wing('ward').npcLane.exit===ring(19).id"));
});

test('Ward brakes across the pilot’s path when a rock diverts him inside his wing slot',()=>{
 const run=departure();
 run(`
  const ward=wing('ward'),dt=1/30;
  flight.pos=[0,1e5,0];flight.vel=[0,0,565];flight.direction=V.basis();
  // Ward has just cleared a boulder to port and is sliding back towards
  // his starboard seat at about 90 m/s relative to the pilot.
  ward.pos=V.add(flight.pos,[-34,0,0]);ward.vel=V.add(flight.vel,[90,0,0]);
  let gap=Infinity;
  for(let frame=0;frame<180;frame++){
   const before=V.sub(ward.pos,flight.pos);
   flight.pos=V.add(flight.pos,V.mul(flight.vel,dt));
   moveRescueShip(ward,dt);
   gap=Math.min(gap,segmentGap(before,V.sub(ward.pos,flight.pos),[0,0,0]));
  }
 `);
 assert.ok(run('gap>20'),run('gap'));
 assert.ok(run("dist(ward.pos,mountToWorld(vigilEscortSlot('ward'),flight.pos,flight.direction,1))<21"));
});
