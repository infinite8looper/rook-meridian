import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function optionalFlight(side,roll=.1){
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=13;p.mission=null;spawnLocal();enterFlight();arrive('Omicron ${side}');
  const fold=laneRoutePort('hole:Unknown ${side}');flight.pos=V.add(fold.pos,[0,0,40]);
  interact(fold);for(let i=0;i<260&&transit;i++)updateTransit(.04);
  Math.random=()=>${roll};const wing=()=>world.filter(e=>e.frontierSlot!=null&&!e.dead);
  const lead=()=>wing().reduce((first,e)=>e.frontierSlot<first.frontierSlot?e:first);
  const restore=()=>{save();startPilot('classic')};`);
 return run;
}

test('a genuine jump releases a Guild flight with separate cruise seats, close and flyby goals',()=>{
 for(const [side,roll,range] of [['Gamma',.1,100],['Alpha',.97,401]]){
  const run=optionalFlight(side,roll);
  run(`const here=flight.pos.slice();updateFrontierPatrol(.02);const e=lead(),dest=e.wanderOrder.point;
   const born=wing().map(q=>localWeaponAxis(V.sub(q.pos,e.pos),V.basis(e.yaw)));
   const goalOffsets=wing().map(q=>localWeaponAxis(V.sub(q.wanderOrder.point,dest),V.basis(e.yaw)));
   const flightRange=dist(e.pos,here);const snapshot=wing().map(q=>{
    flyFrontierPatrol(q,.07);return [q.pos.slice(),q.vel.slice(),q.wanderOrder.point.slice()]});
   restore();`);
  assert.equal(run('p.system'),'Unknown '+side);
  assert.equal(run('wing().length'),4);assert.equal(run('e.wanderOrder.range'),range);
  assert.ok(run('!p.frontierPatrol.arrival&&wing().every((q,i)=>q.cruise&&q.frontierGroup===0&&dist(q.pos,snapshot[i][0])+dist(q.vel,snapshot[i][1])+dist(q.wanderOrder.point,snapshot[i][2])===0)'));
  assert.ok(run('born.every((v,i)=>dist(v,cityPatrolSeats[i])<1e-8)&&goalOffsets.every((v,i)=>dist(v,cityPatrolSeats[i])<1e-8)'));
  assert.ok(range===401?run('flightRange>2490&&flightRange<2600'):run('flightRange>=100&&flightRange<=1875'));
 }
});

test('surviving wingmen promote a wandering leader, reacquire in range and resume their saved course',()=>{
 const run=optionalFlight('Gamma');
 run(`updateFrontierPatrol(.01);for(const q of wing()){q.pos=q.wanderOrder.point.slice();flyFrontierPatrol(q,.01)}
  flight.pos=V.add(lead().pos,[0,12000,0]);const oldLead=lead();
  flyFrontierPatrol(oldLead,.02);const firstGoal=oldLead.wanderOrder.point.slice();hurt(oldLead,1e6);
  const promoted=lead(),wingman=wing()[1];flyFrontierPatrol(promoted,.02);flyFrontierPatrol(wingman,.02);
  const patrolFix=promoted.wanderOrder.point.slice(),record=promoted.pos.slice();
  restore();const same=lead(),friend=wing()[1];const exact=dist(same.pos,record)+dist(same.wanderOrder.point,patrolFix);
  flight.pos=V.add(same.pos,[0,0,4500]);const leaderEngaged=!flyFrontierPatrol(same,.01),wingWaits=flyFrontierPatrol(friend,.01);
  flight.pos=V.add(same.pos,[0,0,2500]);friend.pos=V.add(same.pos,[0,0,-600]);const joins=!flyFrontierPatrol(friend,.01);
  flight.pos=V.add(same.pos,[0,0,2500.1]);friend.pos=V.add(flight.pos,[0,0,200]);const awaitsLead=flyFrontierPatrol(friend,.01);
  flight.pos=V.add(same.pos,[0,0,5000]);const distant=flyFrontierPatrol(same,.01);
  const merchant=add('traffic','Passing Guild fighter',V.add(same.pos,[50,0,500]),{faction:'Bounty Hunters Guild',model:17,r:10});
  const npcTarget=!flyFrontierPatrol(same,.01)&&same.frontierTarget===merchant.id;`);
 assert.deepEqual(Array.from(run('[wing().length,same.frontierSlot,firstGoal[1],patrolFix[1],exact,leaderEngaged,wingWaits,joins,awaitsLead,distant,npcTarget]')),[3,1,500,500,0,true,true,true,true,true,true]);
});

test('ordinary replenishment uses the three-second census and retains the local battle relief across reload',()=>{
 const run=optionalFlight('Gamma');
 run(`const state=()=>p.frontierPatrol;delete state().arrival;
  flight.pos=[10000,7000,15000];const area=frontierArea();
  const bystander=add('traffic','Passing neutral',V.add(flight.pos,[0,90,0]),{faction:'Liberty',r:4});
  updateFrontierPatrol(2.999,()=>0);const early=wing().length;
  updateFrontierPatrol(.0011,()=>2/25);const threshold=wing().length;
  updateFrontierPatrol(3,()=>2/25-.000001);const added=wing().length,frame=wing()[0];
  const radius=dist(frame.pos,V.add(flight.pos,V.mul(flight.vel,5)));for(const q of wing())q.pos=V.add(flight.pos,[0,0,250+q.frontierSlot*30]);
  updateFrontierPatrol(.01);const cap=state().hostiles;
  for(const q of wing())q.dead=true;updateFrontierPatrol(.01);updateFrontierPatrol(28,()=>0);
  const left=state().relief;restore();const resumed=state().relief;
  updateFrontierPatrol(6.9,()=>0);const waiting=wing().length;updateFrontierPatrol(3.1,()=>.001);`);
 assert.deepEqual(Array.from(run('[early,threshold,added,radius>=2500&&radius<=2550,cap,left,resumed,waiting,wing().length]')),[0,0,4,true,4,7,7,0,4]);
});

test('a legacy flight keeps its underway ships and its original remaining encounter clock',()=>{
 const run=optionalFlight('Alpha');
 run(`updateFrontierPatrol(.01);save();const key=slotKey('classic'),old=JSON.parse(localStorage.getItem(key));
  const former=old.frontierPatrol;delete former.arrival;delete former.nextSlot;delete former.contacts;former.wait=17;
  former.ships=former.ships.slice(2);
  for(const s of former.ships){delete s.frontierGroup;delete s.wanderOrder;delete s.cruise;s.health=127;s.pass=[4,5,6]}
  localStorage.setItem(key,JSON.stringify(old));startPilot('classic');
  updateFrontierPatrol(5);const first=wing()[0];`);
 assert.ok(run('wing().length===2&&first.frontierSlot===2&&first.health===127&&first.pass.join()==="4,5,6"&&!flyFrontierPatrol(first,.02)&&p.frontierPatrol.wait===12&&p.frontierPatrol.nextSlot===4'));
});
