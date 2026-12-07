import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function returnFlight(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,prisonSurvey:1,
  hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,downriverBoats:{escaped:[],lost:[]}});
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,
  prisonWing:{ward:{},kade:{},cruiserEscort0:{}},ferryOrigin:'Texas'};
 spawnLocal();enterFlight();flight.pos=V.add(rescueGate().pos,[0,225,150]);
 const state=()=>expeditionState(),runState=()=>state().prisonReturn;
 const tick=()=>{updateRadio(.05);updateRescueFlight(.05)};
 const resume=()=>{save();startPilot('classic')};
 const group=k=>expeditionShips().filter(e=>e.recoveryPursuit===k);
 const counts=()=>['gateScreen','homeChoir','mouthScreen','mouthChoir'].map(k=>group(k).length).join();
 const mouth=slateSurveyPoint(...recoveryMouthFix);
 const openMouth=()=>{flight.pos=V.add(mouth,[4999,0,0]);tick()};
 const speak=()=>{for(let i=0;i<800&&!group('mouthChoir').length;i++)tick()};
 const motion=e=>JSON.stringify([e.pos,e.vel,e.yaw,e.pitch,e.roll,e.cruise,e.cruiseCharge,e.weaponBank?.targetWatch]);
 tick();`);return run;
}

test('only the reachable pursuit pilots spawn, in the measured seats, after their respective triggers',()=>{
 const run=returnFlight();
 assert.equal(run('counts()'),'0,3,0,0');
 assert.ok(run(`(()=>{const f=surveyFormation([78744,-92,17908],[Math.SQRT1_2,0,-Math.SQRT1_2,0]);
  return [[-25,0,0],[25,0,0],[0,25,0]].every((local,i)=>dist(group('homeChoir')[i].pos,f.position(local))<1e-7)})()`));
 run('flight.pos=V.add(mouth,[5000,0,0]);tick()');assert.equal(run('counts()'),'0,3,0,0');
 run('openMouth();resume()');assert.equal(run('counts()'),'0,3,3,0');
 run('speak();resume()');assert.equal(run('counts()'),'0,3,3,4');
 assert.ok(run("group('mouthChoir').every(e=>e.gunSlots===3&&!e.missileStock&&!e.disruptorStock)"));
});

test('all three leads physically enter their commanded pilot spheres, retaining their wing and drive on Continue',()=>{
 const run=returnFlight();run('openMouth();speak()');
 for(const [name,radius] of [['homeChoir',200],['mouthScreen',1200],['mouthChoir',1200]]){
  const events=JSON.parse(run(`(()=>{const rows=group('${name}'),lead=rows[0];
   flight.pos=V.add(lead.pos,V.mul(V.basis(lead.yaw,lead.pitch,lead.roll)[2],3100));
   const update=()=>{runState().clock+=.04;for(const e of group('${name}'))moveExpedition(e,.04)};
   for(let j=0;j<30;j++)update();const before=group('${name}').map(motion);resume();
   const exact=group('${name}').every((e,i)=>motion(e)===before[i]);
   let charged=false;for(let j=0;j<1800&&!runState().pursuitOrders['${name}'].arrived;j++){update();charged||=!!group('${name}')[0].cruise}
   const now=group('${name}')[0],result={exact,charged,range:dist(now.pos,flight.pos),speed:V.len(now.vel)};
   resume();result.arrived=runState().pursuitOrders['${name}'].arrived;return JSON.stringify(result)})()`));
  assert.ok(events.exact&&events.charged&&events.arrived,name+JSON.stringify(events));
  assert.ok(Math.abs(events.range-radius)<.002,name+JSON.stringify(events));assert.equal(events.speed>0,name==='homeChoir');
 }
});

test('the gate Nomads return to a moving player while the mouth wings retain an independent attack target',()=>{
 const run=returnFlight();run(`const nomad=group('homeChoir')[0],escort=expeditionShip('kade');
 const legacy={recoveryPursuit:'gateScreen',faction:'Liberty Navy'};
 const initial=[recoveryPursuitHostile(nomad,escort,runState()),recoveryPursuitHostile(legacy,escort,runState())];
 openMouth();speak();const patrol=group('mouthScreen')[0],alien=group('mouthChoir')[0];
 const enmity=[recoveryPursuitHostile(patrol,escort,runState()),recoveryPursuitHostile(patrol,nomad,runState()),
  recoveryPursuitHostile(patrol,alien,runState()),recoveryPursuitHostile(alien,nomad,runState())];
 const center=nomad.pos.slice();nomad.yaw=0;nomad.pitch=0;flight.pos=V.add(center,[0,0,1100]);
 runState().pursuitOrders={homeChoir:{arrived:true},mouthScreen:{arrived:true}};
 patrol.pos=V.add(center,[12000,0,0]);escort.pos=V.add(patrol.pos,[0,0,400]);escort.vel=[0,0,0];
 patrol.yaw=patrol.pitch=0;patrol.fire=0;
 for(let j=0;j<230;j++){runState().clock+=.04;moveExpedition(nomad,.04);advanceNpcWeapons(patrol,.04);moveExpedition(patrol,.04)}
 const receipts=bolts.filter(b=>b.source===patrol.id&&b.victim===escort.id).length;
 const range=dist(nomad.pos,flight.pos);const beforeTarget=patrol.weaponBank.targetWatch.role;
 resume();`);
 assert.deepEqual([...run('initial')],[true,false]);assert.deepEqual([...run('enmity')],[true,true,false,false]);
 assert.ok(run("range<500&&beforeTarget==='kade'&&receipts>0&&group('mouthScreen')[0].weaponBank.targetWatch.role==='kade'"),
  run('JSON.stringify([range,beforeTarget,receipts])'));
});

test('old active extras retain their health and absences; legacy gate orders steer clear of the gate',()=>{
 const run=returnFlight();run(`openMouth();state().ships.gateScreen1={pos:V.add(rescueGate().pos,[1020,0,0]),health:99,vel:[0,0,0]};
 state().ships.mouthScreen3={pos:V.add(mouth,[400,50,100]),health:112,vel:[0,0,0]};
 buildFrostlineRecovery(state());resume();const old=expeditionShip('gateScreen1'),fourth=expeditionShip('mouthScreen3');
 const initial=counts(),health=[old.health,fourth.health];let minimum=Infinity;
 flight.pos=V.add(rescueGate().pos,[-2300,0,0]);
 for(let i=0;i<2100;i++){runState().clock+=.04;moveExpedition(old,.04);minimum=Math.min(minimum,dist(old.pos,rescueGate().pos));
  if(runState().pursuitOrders.gateScreen.arrived)break}
 const oldRange=dist(old.pos,flight.pos);
 losePrisonShip(state(),'gateScreen1',8);resume();`);
 assert.equal(run('initial'),'1,3,4,0');assert.deepEqual([...run('health')],[99,112]);
 assert.ok(run('minimum>=1000&&Math.abs(oldRange-700)<.002'),run('JSON.stringify([minimum,oldRange])'));
 assert.ok(run("counts()==='0,3,4,0'&&state().lost.includes('gateScreen1')"));
});
