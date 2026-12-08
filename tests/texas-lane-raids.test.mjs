import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game();
 run(`arrive('Texas');const ring=n=>world.find(e=>e.texasRing===n);
 const aim=(from,to)=>{const e=ring(from),axis=V.unit(V.sub(ring(to).pos,e.pos));
 flight.pos=V.sub(texasLaneBore(e,axis),V.mul(axis,110));flight.vel=V.mul(axis,60);
 flight.yaw=Math.atan2(axis[0],axis[2]);flight.pitch=flight.roll=0;flight.direction=V.basis(flight.yaw);return e};
 const roster=()=>world.filter(e=>e.saffronPatrol?.includes('/lane-raid/')&&!e.dead);
 const snap=()=>JSON.stringify([p.beringLaneAttack,flight.pos,flight.vel,transit?.raidCoast,roster().map(e=>[e.saffronPatrol,e.patrolGroup,e.patrolSlot,e.pilotLevel,e.pos,e.vel,e.health,e.thetaEnd])]);
 const tick=n=>{for(let i=0;i<n;i++)updateFlight(.04)};Math.random=()=>.01;`);
 return run;
}
test('only eligible entrant and direction draw a Bering disruption, with a strict three-minute cooldown even on a miss',()=>{
 const run=setup();
 assert.ok(run(`startBeringLaneRaid(aim(1,11),ring(11));!p.beringLaneAttack`));
 assert.ok(run(`const plain={pos:ring(12).pos,vel:[0,0,0],yaw:0};startNpcLane(plain,ring(12),ring(19));!p.beringLaneAttack`));
 assert.ok(run(`Math.random=()=>.5;startBeringLaneRaid(aim(12,19),ring(19));p.beringLaneAttack.age===0&&!roster().length`));
 assert.ok(run(`ageBeringAttack(180);Math.random=()=>.01;startBeringLaneRaid(ring(12),ring(19));!roster().length`));
 assert.ok(run(`ageBeringAttack(.001);startBeringLaneRaid(ring(12),ring(19));p.beringLaneAttack.ring===14&&roster().length===2&&roster().every(e=>e.faction==='Liberty Rogues')`));
 assert.ok(run(`ageBeringAttack(181);startBeringLaneRaid(aim(15,12),ring(12));!p.beringLaneAttack.ring`));
 assert.ok(run(`ageBeringAttack(181);startBeringLaneRaid(aim(19,12),ring(12));p.beringLaneAttack.ring===14`));
});
test('the original encounter selects fit grades independently of zone grade and returns the wing to its patrol',()=>{
 const run=setup();
 run(`const values=[.1,.1,.99,.99,.3,.1,.99,.4,.05,.7];let j=0;Math.random=()=>values[j++%values.length];
 startBeringLaneRaid(aim(12,19),ring(19));
 const attackers=roster(),cap=attackers[0],mark=cap.pos.slice(),grade=cap.pilotLevel;
 const gear=attackers.map(e=>[e.pilotLevel,e.gunLoadout.map(i=>U.guns[i].registry)]);
 ageBeringAttack(24.99);flySaffronPatrol(cap,.01);const wait=dist(cap.pos,mark);ageBeringAttack(.02);
 for(let i=0;i<60;i++)flySaffronPatrol(cap,.04);`);
 assert.ok(run(`attackers.length===4&&cap.faction==='Xenos'&&gear.some(([d])=>d>3)&&gear.every(([,g])=>g.length>=2)&&
  Math.abs(dist(mark,ring(14).pos)-1400)<1e-5&&wait===0&&dist(cap.pos,mark)>1`));
});
test('an offline exit ring ejects the player halfway through its incoming segment, saves the turn and restores one relay',()=>{
 const run=setup();
 run(`transitStart(aim(12,19));const r=ring(14),axis=transit.axis.slice(),prev=texasLaneBore(ring(13),axis),end=texasLaneBore(r,axis);
 const progress=()=>V.dot(V.sub(flight.pos,prev),V.sub(end,prev))/dist(end,prev)**2;
 let prior=0;for(let i=0;i<450&&transit&&!transit.raidCoast;i++){prior=progress();tick(1)}
 const reached=progress(),startYaw=flight.yaw;tick(8);let before=snap();save();startPilot('free');let after=snap();
 const crossing=transit?.raidCoast;for(let i=0;i<45&&transit;i++)tick(1);
 const manual=[flight.pos.slice(),flight.speed,normAngle(flight.yaw-startYaw),flight.auto,transit];
 const offline=[laneOffline(ring(14)),laneOffline(ring(13)),laneOffline(ring(15))];ageBeringAttack(30-p.beringLaneAttack.age);const threshold=laneOffline(ring(14));ageBeringAttack(.001);`);
 assert.ok(run(`prior<.5&&reached>=.5&&reached<.52&&before===after&&crossing&&manual[4]===null&&manual[3]===null&&manual[2]<-.4&&Math.abs(manual[1]-60)<1e-5`));
 assert.deepEqual(JSON.parse(run('JSON.stringify([offline,threshold,laneOffline(ring(14))])')),[[true,false,false],true,false]);
});
test('commercial crews are expelled individually, can rejoin the working lane and keep cargo and the return destination',()=>{
 const run=setup();
 run(`const route=hudsonAreaRoute('transport','synth'),state=p.saffronPatrols={system:'Texas',wait:{},next:0};
 const convoy=[0,1].map(i=>createSaffronPatroller(route,'synth',state.next++,0,i,0,false,ring(12).pos));
 const leader=convoy[0];for(const [i,e] of convoy.entries()){
 e.hudsonOrder={job:i?'escort':'transport',grade:3,end:'gate',gate:'Bering',lane:true};e.cargo=i?{}:{Water:799999};
 placeHudsonLaneShip(e,ring(12),ring(19),V.add(texasLaneBore(ring(12),[1,0,1]),[0,0,120+i*50]))}
 startBeringLaneRaid(aim(12,19),ring(19));
 for(const e of convoy)for(let i=0;i<300&&e.npcLane;i++)updateNpcLane(e,.04);
 const loose=convoy.every(e=>!e.npcLane&&!e.hudsonOrder.lane),saved=JSON.stringify(convoy.map(e=>[e.pos,e.vel,e.cargo,e.hudsonOrder]));
 save();startPilot('free');const ships=world.filter(e=>e.hudsonOrder?.gate==='Bering').sort((a,b)=>a.patrolPlace-b.patrolPlace);
 const restored=JSON.stringify(ships.map(e=>[e.pos,e.vel,e.cargo,e.hudsonOrder]));
 const found=new Set();for(let i=0;i<8000&&ships.some(e=>!e.dead);i++){
  ageBeringAttack(.04);for(const e of ships){if(e.dead)continue;if(e.npcLane){found.add(e.patrolSlot);updateNpcLane(e,.04)}else flySaffronPatrol(e,.04)}}
 `);
 assert.ok(run(`loose&&saved===restored&&ships.length===2&&found.size===2&&ships.every(e=>e.dead&&e.hudsonOrder.aligned)`));
});
test('legacy airborne rides and the authored Texas campaign retain their existing route',()=>{
 const run=setup();
 assert.ok(run(`delete p.texasLaneRaidSurvey;save();startPilot('free');transitStart(aim(19,12));!p.beringLaneAttack&&transit.lane`));
 assert.ok(run(`transit=null;p.texasLaneRaidSurvey=1;p.mission={source:'story',expeditionState:{}};startBeringLaneRaid(ring(19),ring(12));!p.beringLaneAttack`));
});
test('a coupled pilot and captain keep independent release speeds and an NPC can resume halfway through its turn',()=>{
 const run=setup();
 run(`const entry=aim(12,19),exit=ring(19),axis=V.unit(V.sub(exit.pos,entry.pos)),course=hudsonAreaRoute('transport','synth');
 p.saffronPatrols={system:'Texas',next:1,wait:{}};
 const pilotPos=flight.pos.slice(),cap=createSaffronPatroller(course,'synth',0,0,0,0,false,pilotPos);
 cap.hudsonOrder={job:'transport',grade:3,end:'gate',gate:'Bering',lane:true};cap.vel=V.mul(axis,115);
 flight.auto=cap.id;flight.autoMode='formation';flight.vel=V.mul(axis,72);
 startNpcLane(cap,entry,exit);const speeds=[transit.raidEntrySpeed,cap.npcLane.raidEntrySpeed];
 while(!cap.npcLane.raidCoast)updateNpcLane(cap,.04);updateNpcLane(cap,.25);
 // The observer has already left the coupling; the independent captain keeps turning.
 transit=null;flight.auto=null;flight.autoMode=null;const pause=[cap.pos.slice(),cap.vel.slice(),{...cap.npcLane.raidCoast}];
 save();startPilot('free');const resumed=world.find(e=>e.hudsonOrder?.gate==='Bering'&&e.patrolSlot===0);
 const same=JSON.stringify(pause)===JSON.stringify([resumed.pos,resumed.vel,resumed.npcLane.raidCoast]);
 while(resumed.npcLane)updateNpcLane(resumed,.04);`);
 assert.ok(run(`Math.abs(speeds[0]-72)<.000001&&Math.abs(speeds[1]-115)<.000001&&same&&Math.abs(V.len(resumed.vel)-115)<1e-6&&!resumed.hudsonOrder.lane`));
});
test('a reached signed battle site suppresses the lane raid without altering the neighboring civilian relays',()=>{
 const run=setup();
 run(`p.mission={source:'job',texasFieldTraffic:true,texasBattleSites:[ring(14).pos.slice()]};startBeringLaneRaid(aim(12,19),ring(19));`);
 assert.ok(run('p.beringLaneAttack.age===0&&!p.beringLaneAttack.ring&&!roster().length&&!laneOffline(ring(14))'));
});
