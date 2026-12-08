import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function custodyApproach(){
 const {run}=game();
 run(`arrive('Manchester');const prison=laneRoutePort('BPA Newgate');
 const bay=newgateBerth(prison,{mooring:null}),custodyGun=U.guns.findIndex(g=>g.registry==='Ripper Turret');
 const craft=createRegionalTransport('Bretonia Police',V.add(bay.exit,V.mul(bay.axis,560)),0);
 const model=Models.shipIndex('Armored Transport');
 Object.assign(craft,{model,mooring:null,scale:15,r:38,vel:V.mul(bay.axis,-50),roll:0,pitch:0,
 yaw:Math.atan2(-bay.axis[0],-bay.axis[2]),cedarHaul:{job:'custody'},gunIndex:custodyGun,
 turretLoadout:Array(9).fill(custodyGun),npcHull:{model,speed:80,mounts:0,turrets:9,weaponClass:4}});
 flight.pos=V.add(prison.pos,[0,800,0]);
 const fix={id:'visitor approach',escortCheckpoint:true,offLane:true,pos:bay.exit,r:0};
 const solidContact=(a,b)=>dist(a,b)>1e-6&&berthBodyContact(prison,fittedShipSweep(a,b,part=>visitVesselSolids(craft,part)).mesh);`);
 return run;
}

test('a fitted prison carrier clears the station envelope and the actual four-leaf lock in both directions',()=>{
 const run=custodyApproach();
 assert.ok(run(`let mine=false,hit=false;
 for(let i=0;i<900&&dist(craft.pos,bay.exit)>150;i++){
  const start=craft.pos.slice();worldClock+=.05;updateNpcRoute(craft,.05,fix);
  mine||=!newgateLegClear(start,craft.pos,0);hit||=!!solidContact(start,craft.pos);
 }
 !mine&&!hit&&dist(craft.pos,bay.exit)<=150&&dist(craft.pos,prison.pos)<prison.r&&queueNpcBerth(craft,prison,true)`));
 assert.ok(run(`for(let i=0;i<550&&craft.npcPort.phase==='approach';i++){
  const start=craft.pos.slice();worldClock+=.05;updateNpcPort(craft,.05);hit||=!!solidContact(start,craft.pos);
 }
 !hit&&craft.docked&&dist(craft.pos,bay.inside)<1e-6`));
 // Isolate physical launch from the regional guide's choice of the next destination.
 assert.ok(run(`delete craft.cedarHaul;craft.newgateDuty='scout_job';
 for(let i=0;i<950&&craft.npcPort;i++){
  const start=craft.pos.slice();worldClock+=.05;updateNpcPort(craft,.05);hit||=!!solidContact(start,craft.pos);
 }
 !hit&&!craft.npcPort&&!craft.docked&&dist(craft.pos,bay.exit)<1e-6`));
});

test('the saved visit preserves the elapsed Newgate door travel at a different world clock',()=>{
 const run=custodyApproach();
 assert.ok(run(`queueNpcBerth(craft,prison,true);worldClock+=.6;updateNpcPort(craft,.6);
 const original=shutterOpening(prison),visit=JSON.parse(JSON.stringify(savedNpcBerth(craft)));
 worldClock+=25;delete prison.shutterCycle;restoreNpcBerth(craft,prison,visit);
 original>0&&original<1&&Math.abs(original-shutterOpening(prison))<1e-10&&craft.npcPort.age===.6&&
 craft.npcPort.berthRoute.frame.slot==='A'&&Landmarks.prisonLock()!==Landmarks.newgateLock()`));
});

test('two external service posts hold their own transports through Continue and release before the next visitor',()=>{
 const run=custodyApproach();
 assert.ok(run(`const moorShip=i=>{
  const e=createRegionalTransport('Border World Exports',bay.exit.slice(),i);
  e.model=Models.shipIndex('Two-pod Transport');e.cedarHaul={job:'transport'};
  const frame=newgateBerth(prison,e);e.pos=frame.exit.slice();e.vel=[0,0,0];
  e.yaw=Math.atan2(-frame.axis[0],-frame.axis[2]);e.pitch=e.roll=0;
  queueNpcBerth(e,prison,true);return e;
 };const firstMoor=moorShip(1),secondMoor=moorShip(2),waitingMoor=moorShip(3);
 firstMoor.npcPort.newgateSlot==='B'&&secondMoor.npcPort.newgateSlot==='C'&&waitingMoor.npcPort.phase==='queue'`));
 assert.ok(run(`for(let i=0;i<800&&[firstMoor,secondMoor].some(e=>e.npcPort.phase==='approach');i++){
  worldClock+=.05;for(const e of [firstMoor,secondMoor,waitingMoor])updateNpcPort(e,.05);
 }
 const fitted=[firstMoor,secondMoor].every(e=>e.npcPort.phase==='docked'&&!e.docked&&dist(e.pos,newgateBerth(prison,e).inside)<.01);
 const secondVisit=JSON.parse(JSON.stringify(savedNpcBerth(secondMoor)));
 delete secondMoor.npcPort;restoreNpcBerth(secondMoor,prison,secondVisit);
 fitted&&secondMoor.npcPort.berthRoute.frame.slot==='C'&&!secondMoor.docked&&waitingMoor.npcPort.phase==='queue'`));
 assert.ok(run(`delete firstMoor.cedarHaul;firstMoor.newgateDuty='scout_job';firstMoor.npcPort.age=firstMoor.npcPort.duration;
 worldClock+=.05;updateNpcPort(firstMoor,.05);updateNpcPort(waitingMoor,.05);
 const ownerLeft=firstMoor.npcPort.phase==='launch'&&waitingMoor.npcPort.phase==='queue';
 for(let i=0;i<300&&firstMoor.npcPort;i++){worldClock+=.05;updateNpcPort(firstMoor,.05);updateNpcPort(waitingMoor,.05)}
 ownerLeft&&waitingMoor.npcPort.phase==='approach'&&waitingMoor.npcPort.newgateSlot==='B'&&Math.abs(shutterOpening(prison))<1e-12`));
});
