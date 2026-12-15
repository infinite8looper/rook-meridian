import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Manchester');const fieldZones=ironmereGuildFieldZones;
 const state=p.saffronPatrols={system:p.system,next:0,wait:{},cedarHeartbeat:1.23};
 const members=()=>world.filter(e=>e.ironmereHunter&&!e.dead);
 Math.random=seeded('Br02 field assault');`);
 return run;
}

test('the three ice deposits and their smaller field cores retain distinct original encounter pools and clocks',()=>{
 const r=visit();
 assert.deepEqual(JSON.parse(r(`JSON.stringify(fieldZones.map(z=>{
  const total=z.weights.reduce((a,b)=>a+b,0);
  const count=Array.from({length:total},(_,i)=>ironmereTradeTicket(z,i+.25)).filter(k=>k==='assault').length;
  return [total,count,z.density,z.repop,z.battle,z.relief,ironmereGuildHunts.get(z).level];
 }))`)),[
  [65,4,5,20,4,35,5],[63,7,5,20,4,35,6],[91,4,5,20,4,35,5],
  [65,4,6,17,4,30,5],[63,4,6,17,4,30,6],[93,2,6,17,4,30,6]]);
 assert.ok(r(`fieldZones.every(z=>ironmereLiveLaneZones().includes(z)&&ironmereTradeTicket(z,z.weights[0]-.001)===null&&
 ironmereTradeTicket(z,z.weights[0])==='assault'&&ironmereTradeTicket(z,z.weights[0]+z.weights[1])===(z.weights.length===3?'scavenger':null))`));
});

test('the rotated source ice and core agree with physical terrain and separate primary and additive requests',()=>{
 const r=visit();
 assert.ok(r(`const n=fieldZones[1],bc=fieldZones[3];const at=(z,i,k)=>V.add(z.center,V.mul(z.basis[i],k));
 const north=at(n,2,44000),side=at(n,0,26000);const routes=regionalPopulationRequests(fieldZones,bc.center);
 insideMining(verdantNorthIce,north)&&!insideMining(verdantNorthIce,side)&&gikkaPopulationDistance(n,north)<0&&gikkaPopulationDistance(n,side)>0&&
 Math.abs(gikkaPopulationDistance(bc,at(bc,2,10010))-10)<1e-8&&routes[0].zone===bc&&routes.some(t=>t.zone===fieldZones[0])&&
 routes[0].limit===6&&routes[0].budget===6`));
});

test('all six field tickets create equipped wandering D4–D6 pilots through their ordinary population dispatcher',()=>{
 const r=visit();
 const data=JSON.parse(r(`JSON.stringify(fieldZones.map((zone,i)=>{
  world=world.filter(e=>!e.ironmereHunter);flight.pos=zone.center.slice();
  const request={pos:flight.pos,zone,arrival:true},key=ironmereGuildHunts.get(zone).key;
  for(let n=0;n<400&&!members().length;n++)drawNewgateTraffic(request,state,1);
  return members().map(e=>[e.saffronPatrol===key&&gikkaPopulationDistance(zone,e.pos)<=0,e.pilotLevel,e.thetaJob,
   npcHullSpec(e).registry,npcWeaponMounts(e).length,e.wanderOrder.range,e.cmStock,Object.keys(e.cargo).length]);
 }))`));
 for(const [i,group] of data.entries()){
  assert.ok(group.length===2||group.length===3);
  for(const [seat,[inside,level,job,hull,guns,range,cm,cargo]] of group.entries()){
   assert.deepEqual([inside,level,job,hull,guns,cm,cargo],[true,[5,6,5,5,6,6][i]-Number(seat>0),seat?'assault_job':'assault_leader_job','Piranha',5,20,0]);
   assert.ok(range===100||range===401);
  }
 }
});

test('older airborne visits keep the prior hole patrols until crossing and a paid battle excludes new field flights',()=>{
 const r=visit();
 assert.ok(r(`delete p.ironmereFieldHuntSurvey;save();startPilot('free');
 const original=ironmereLiveLaneZones().includes(ironmereOuterWatchZones[1])&&!ironmereLiveLaneZones().includes(fieldZones[0]);
 arrive('New London');arrive('Manchester');const restored=ironmereLiveLaneZones().includes(fieldZones[5]);
 const z=fieldZones[5];flight.pos=z.center.slice();const req={pos:flight.pos,zone:z,arrival:true};
 p.mission={source:'job',system:p.system,step:0,def:{steps:[{kind:'bounty',leg:0}]},bounty:{sites:[flight.pos.slice()]}};
 original&&restored&&Array.from({length:60},()=>drawNewgateTraffic(req,state,1)).every(n=>!n)&&p.mission.newgateBattleSites.length===1`));
});

test('Continue resumes F2 on the same moving hostile hunter, including the pilot’s momentum; manual helm cancels the saved order',()=>{
 const r=visit();
 assert.ok(r(`const z=fieldZones[4],route=ironmereGuildHunts.get(z);flight.pos=z.center.slice();
 const e=createSaffronPatroller(route,'hunter',0,0,0,0,false,V.add(flight.pos,[800,100,0]));
 p.rep[e.faction]=-65;focusId=e.id;keyFlight('F2',{});flight.vel=[30,8,50];flight.throttle=.55;
 const before=JSON.stringify([e.pos,e.vel,e.health,e.thetaJob]);save();startPilot('free');const after=getE(flight.auto);
 const held=flight.autoMode==='track'&&after===target()&&after?.patrolSlot===0&&isHostile(after)&&before===JSON.stringify([after.pos,after.vel,after.health,after.thetaJob])&&flight.vel.join()==='30,8,50'&&flight.throttle===.55;
 manualFlight();save();startPilot('free');held&&!flight.auto&&!p.saffronPatrols.guildHelm`));
});

test('saving between a change of selection and the next tick cannot restart a pursuit',()=>{
 const r=visit();
 r(`const z=fieldZones[4],route=ironmereGuildHunts.get(z);flight.pos=z.center.slice();
 const e=createSaffronPatroller(route,'hunter',0,0,0,0,false,V.add(flight.pos,[800,100,0]));
 p.rep[e.faction]=-65;focusId=e.id;keyFlight('F2',{})`);
 assert.equal(r('flight.autoMode'),'track');
 r("focusId=null;save();startPilot('free')");
 assert.ok(r("!flight.auto&&!p.saffronPatrols.guildHelm"));
});

test('F4 restores the saved pilot velocity on a friendly field captain',()=>{
 const r=visit();
 assert.ok(r(`const zone=fieldZones[0],r=ironmereGuildHunts.get(zone);flight.pos=zone.center.slice();
 const captain=createSaffronPatroller(r,'hunter',19,19,0,0,false,V.add(flight.pos,[0,-10,700]));
 p.rep[captain.faction]=65;focusId=captain.id;keyFlight('F4',{});flight.vel=[135,4,75];save();startPilot('free');
 flight.autoMode==='formation'&&getE(flight.auto)?.patrolSlot===19&&flight.vel.join()==='135,4,75'`));
});
