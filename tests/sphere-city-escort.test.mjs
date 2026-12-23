import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function enterCity(){
 const {run}=game({startFree:false});
 run(`Math.random=seeded('city');p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();updateSphereFlight(2);
  const state=()=>expeditionState(),k=()=>expeditionShip('kade'),w=()=>expeditionShip('ward');`);
 return run;
}

test('Orrel and von Kessel can exchange height on the city approach without passing through each other',()=>{
 const run=enterCity();
 run(`const a=expeditionShip('orrel'),b=expeditionShip('otto'),r=state().innerFlight;
  r.depart=true;r.heard.push('innerFleet');
  const goal=V.add(innerCity,V.mul(V.unit(V.sub(innerInlet,innerCity)),4900));
  a.pos=V.add(goal,b.innerSlot);b.pos=V.add(goal,a.innerSlot);
  let closest=Infinity,hits=0;
  for(let i=0;i<42;i++){
   const startA=a.pos.slice(),startB=b.pos.slice();updateFlight(.05);
   closest=Math.min(closest,dist(a.pos,b.pos));
   if(movingVesselHit(b,startA,a.pos,V.sub(b.pos,startB),a))hits++;
  }`);
 assert.ok(run('!hits&&closest>27'));
 assert.ok(run('dist(a.pos,V.add(goal,a.innerSlot))<1&&dist(b.pos,V.add(goal,b.innerSlot))<1'));
});

test('city escort corrections keep the wing off the field and the actual crystal mesh',()=>{
 const run=enterCity();
 run(`const sweep=(body,from,to)=>{
   const ship=k();ship.pos=to.slice();
   const clear=()=>cityPatrolClear(from,ship.pos,[body],vesselReach(ship),false,true);
   const blocked=!clear();separateInnerTraffic([[ship,from]],null,.05);
   return blocked&&clear()&&dist(ship.pos,from)>1;
  };
  const field=world.find(q=>q.spherePart==='cityField'),crystal=expeditionShip('crystal0');`);
 assert.ok(run('sweep(field,V.add(innerCity,[0,4700,0]),V.add(innerCity,[55,4610,0]))'));
 assert.ok(run('sweep(crystal,V.add(crystal.pos,[0,510,0]),V.add(crystal.pos,[0,-510,0]))'));
});

test('after the split both officers guard the port quarter through contact, a turn and reloading',()=>{
 const run=enterCity();
 run(`state().innerFlight.raids=[{id:0,at:V.add(flight.pos,[0,0,1300]),count:1}];buildInnerSphere(state());
  const raider=()=>expeditionShip('innerRaid0-0');
  flight.vel=[0,0,0];flight.direction=V.basis();
  const follow=()=>{for(const ship of [k(),w()])if(ship){advanceNpcWeapons(ship,.05);moveInnerActor(ship,state(),.05)}};
  const settle=()=>{for(let i=0;i<500;i++)follow()};
  const local=ship=>localWeaponAxis(V.sub(ship.pos,flight.pos),flight.direction);
  const before=!!k().slotLeader;moveInnerActor(k(),state(),.05);const chased=!k().slotLeader;
  state().innerFlight.heard.push('innerSplit');updateSphereFlight(.01);settle();
  const side=[local(k()),local(w())],clearance=dist(k().pos,w().pos);
  // Isolate this contact from the four-ship patrol that also arrives at the split.
  for(const enemy of expeditionHostiles())if(enemy.innerRaid!=null&&enemy!==raider())enemy.pos=V.add(flight.pos,[0,0,4000]);
  raider().pos=V.add(k().pos,[0,0,225]);raider().vel=[0,0,0];k().missileStock=0;
  const existing=new Set(bolts);
  const newShot=()=>bolts.some(q=>!existing.has(q)&&q.source===k().id&&q.victim===raider().id);
  // Contact can arrive during the pause between bursts. Give the fitted guns a full cycle.
  for(let i=0;i<80&&!newShot();i++)follow();
  const fired=newShot();
  save();startPilot('classic');flight.direction=V.basis(Math.PI/2);settle();const turned=local(w());
  hurt(k(),1e6);settle();const afterHit=dist(k().pos,w().pos);`);
 assert.ok(run('!before&&chased&&state().innerFlight.split'));
 assert.ok(run('side.every(q=>q[0]<-80&&q[0]>-120&&Math.abs(q[1]-50)<.05&&Math.abs(q[2]+200)<.05)'));
 assert.ok(run('clearance>20'));
 assert.ok(run('fired'),'Kade fired on the raider from the port quarter');
 assert.ok(run('Math.abs(turned[0]-side[1][0])<.05'));
 assert.ok(run('k().health<k().maxHealth&&Math.abs(afterHit-clearance)<.05'));
});
