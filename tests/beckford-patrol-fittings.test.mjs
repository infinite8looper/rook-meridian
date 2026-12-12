import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function sortie(){
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=3;p.port=null;p.cressetSurvey=p.hearthSurvey=true;
 p.mission={source:'story',index:3,step:3,n:0,system:p.system,collectorSurvey:true,departureRevision:2};
 spawnLocal();enterFlight();flight.pos=slateSurveyPoint(-10157,150,77236);
 let s=outlawState(),u=s.collector;
 const lab=()=>laneRoutePort('Beckford Research Station');
 const cold=()=>{save();startPilot('classic');s=outlawState();u=s.collector};
 `);return run;
}
test('the 18 fighters aboard the Beckford assault receive their own surveyed Navy fits, left and right stations and changed magazines',()=>{
 const run=sortie();
 run(`const expected=['mdemde','mdmmmm','dmm','dmm'];const initial=collectorFlights.every(([name,fix,q,slots],group)=>{
  const form=defenderFormation(fix,q),ships=outlawGroup().filter(e=>e.collectorWing===name&&!e.collectorCruiser);
  return ships.map(e=>e.cordonFit.grade[0]).join('')===expected[group]&&ships.every((e,i)=>
   e.model===51&&e.missileStock===2&&dist(e.pos,form.position(slots[i+(group===0?3:0)]))<1e-7&&Math.abs(e.roll-form.roll)<1e-8&&
   (e.cordonFit.grade==='easy'?e.cmStock==null&&!e.turretLoadout.length:e.cmStock===20&&e.turretLoadout.length===1))
 });
 const guide=outlawShip('cruiser0'),last=outlawShip('line5'),[x,y,z]=collectorCruiserSlots.at(-1);
 const onStation=dist(last.pos,mountToWorld([-x,y,-z],guide.pos,V.basis(guide.yaw,guide.pitch,guide.roll),1))<1e-6;
 const testShip=outlawShip('line1');testShip.missileStock=1;testShip.cmStock=8;testShip.fittingHealth={t0:0};cold();
 const resumed=outlawShip('line1');flight.pos=V.add(resumed.pos,[0,0,150]);scanShip(resumed);`);
 assert.ok(run("initial&&onStation&&resumed.cordonFit.grade==='difficult'&&resumed.missileStock===1&&resumed.cmStock===8&&resumed.fittingHealth.t0===0&&resumed.scanReport.role==='Inquest escort patrol · D4'"));
});
test('the station withholds fire for seven seconds, and the second reserve holds for fifteen before its 800 m approach',()=>{
 const run=sortie();
 run(`u.heard.push('fire');s.age=42;updateCollectorAssault(s,.01);
 const first=outlawShip('reserve0'),second=outlawShip('reserve20'),pos=second.pos.slice();s.age=48.99;updateCollectorAssault(s,.01);
 const held=!lab().collectorBattery&&u.attackAt===42;moveCollectorShip(second,s,.01);
 const still=dist(pos,second.pos)===0;s.age=49;updateCollectorAssault(s,.01);const armed=lab().collectorBattery===true;
 s.age=57;const until=(e,goal)=>{for(let i=0;i<1500&&!e.cordonFit.atCollector;i++)moveCollectorShip(e,s,.05);
 return e.cordonFit.atCollector&&dist(e.pos,goal)<801};
 const both=until(first,beckfordSite())&&until(second,beckfordSite());cold();`);
 assert.ok(run("held&&still&&armed&&both&&outlawShip('reserve20').cordonFit.atCollector"));
});
test('an inspection fighter engages a nearby station when the pilots are out of range, and cold Continue restores its physical Dart',()=>{
 const run=sortie();
 run(`u.attack=true;u.attackAt=0;const e=outlawShip('inspect0'),kade=outlawShip('kade');
 flight.pos=V.add(lab().pos,[12000,0,0]);kade.pos=flight.pos.slice();
 e.yaw=e.pitch=e.roll=0;e.vel=[0,0,0];e.pos=V.add(lab().pos,[0,0,-550]);e.cordonFit.rail.delay=0;
 const stationTarget=collectorFighterTarget(e,s)===lab();updateCordonFighter(e,.01);
 const b=bolts.find(b=>b.source===e.id&&b.larchRound),original=b?.pos.slice();cold();
 const active=bolts.find(b=>b.source===outlawShip('inspect0').id&&b.larchRound);
 const same=active&&dist(active.pos,original)===0&&active.victim===lab().id;
 u.hits=2;u.struck=s.age;s.age+=7;flight.pos=V.add(lab().pos,[0,0,600]);outlawShip('kade').pos=V.add(lab().pos,[0,0,400]);
 const friendlyToPilot=collectorFighterTarget(outlawShip('inspect0'),s)===outlawShip('kade');
 `);
 assert.ok(run('stationTarget&&same&&friendlyToPilot&&outlawShip("inspect0").missileStock===1'));
});
test('a previously issued generic laboratory flight retains its older hull, damage and pilot disposition',()=>{
 const run=sortie();
 run(`delete u.fittedPatrol;s.ships={};world=world.filter(e=>!e.outlawRole);buildOutlawGroup();
 const leader=outlawShip('inspect0');leader.health=26;const pos=leader.pos.slice();cold();`);
 assert.ok(run("!outlawShip('inspect0').cordonFit&&outlawShip('inspect0').model===6&&outlawShip('inspect0').health===26&&dist(outlawShip('inspect0').pos,pos)===0"));
});
