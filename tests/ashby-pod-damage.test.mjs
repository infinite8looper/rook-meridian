import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function intercept(){
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.redMesaSurvey=1;p.brasswaterSurvey=1;
  p.mission={source:'story',index:1,step:3,n:0,system:p.system,ashbyRevision:8,
   hunt:{phase:'chase',time:0,chaseTime:0,leg:0,navy:true,ships:{},down:['guard0','guard1','guard2','guard3']}};
  spawnLocal();enterFlight();let ash=huntShip('ashby');
  ash.cruiseDisabled=1;flyAshby(ash,.05);
  function eject(){ash=huntShip('ashby');ash.shield=0;hurt(ash,ash.maxHealth)}
  eject();let pod=obj(),from,axis;
  function aim(x=0,y=0){
   const basis=rescuePodBasis(pod,simTime);
   from=mountToWorld([x,y,-25],pod.pos,basis,1);axis=basis[2];
  }
  function shoot(damage,who='player'){
   launchBolt(from,V.mul(axis,1000),{who,damage,ttl:.1});
  }
  flight.pos=V.add(pod.pos,[60,25,48]);`);
 return run;
}

test('crossfire hits the tumbling pod surface, preserves damage and air on reload, and offers the interception after a fatal hit',()=>{
 const run=intercept();
 assert.equal(run('pod.health'),37.5);
 run("aim(0,4.8);shoot(60);updateFlight(.05)");
 assert.equal(run('pod.health'),37.5);
 run(`aim();shoot(7.5,'enemy');updateFlight(.05);focusId=pod.id;
  const readout=sensorReadout(),age=p.mission.hunt.recoveryTime,fix=pod.pos.slice(),basisBefore=rescuePodBasis(pod,simTime);
  save();startPilot('classic');pod=obj();`);
 assert.match(run('readout'),/HULL 80%/);
 assert.ok(run('pod.health===30&&p.mission.hunt.recoveryTime===age&&dist(fix,pod.pos)===0&&dist(basisBefore[2],rescuePodBasis(pod,simTime)[2])===0'));
 run("aim();shoot(30);updateFlight(.05)");
 assert.ok(run("pod.dead&&page==='podLoss'&&ui.innerHTML.includes('escape pod was destroyed')&&p.mission.hunt.podLoss==='destroyed'"));
 run("startPilot('classic')");
 assert.ok(run("page==='podLoss'&&!obj()&&ui.innerHTML.includes('escape pod was destroyed')"));
 run("retryAshbyRecovery()");
 assert.ok(run("p.mission.hunt.phase==='duel'&&mode==='flight'"));
 run("eject();pod=obj()");
 assert.ok(run("pod.health===37.5&&p.mission.hunt.recoveryTime===0"));
});

test('a beam damages the pod and a pending shot cannot fail the mission after tractor pickup',()=>{
 const run=intercept();
 run(`aim();const beamSpec=U.guns.find(w=>w.beam);
  fireBeam(from,axis,{...beamSpec,damage:7.5},'gun0');
  const damaged=pod.health;shoot(45,'enemy');flight.pos=V.add(pod.pos,[12,0,0]);
  p.cargo.Water=holdSize();focusId=pod.id;collect(true);updateFlight(.05);save();startPilot('classic');`);
 assert.equal(run('damaged'),30);
 assert.ok(run("p.mission.prisoner&&step().custodyCrossing&&mode==='flight'&&load()===holdSize()&&!p.mission.hunt"));
});

test('mines do not seek the pod but overlapping blasts damage it',()=>{
 const run=intercept();
 run(`const mine=add('mine','Test mine',V.add(pod.pos,[0,0,-12]),{life:10,owner:'npc',vel:[0,0,0],
   mineSpec:{cartridge:true,seek:35,trigger:9,radius:15,damage:6,speed:40,accel:80,drag:.2}});
  const start=mine.pos.slice();guideRetailMine(mine,mine.mineSpec,.1);
  const resting=!mine.dead&&dist(start,mine.pos)===0;
  mine.pos=V.add(pod.pos,[0,0,-40]);detonateMine(mine);const distant=pod.health;
  mine.dead=false;mine.pos=pod.pos.slice();detonateMine(mine);`);
 assert.ok(run('resting&&distant===37.5&&pod.health===31.5'));
});

test('an already ejected legacy pod retains its saved air-only recovery',()=>{
 const run=intercept();
 run(`delete p.mission.hunt.podHull;updatePodRecovery(75);save();startPilot('classic');
  pod=obj();aim();shoot(1000);updateFlight(.05);`);
 assert.ok(run("!pod.ashbyPod&&!pod.dead&&p.mission.hunt.recoveryTime>75"));
 run('updatePodRecovery(105)');
 assert.ok(run("page==='podLoss'&&p.mission.hunt.podLoss==='air'&&ui.innerHTML.includes('reserve air ran out')"));
});
