import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function acceptCourier(slot='free',chapter=0){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('${slot}');p.chapter=${chapter};p.system='Texas';spawnLocal();enterFlight();
 const pier=world.find(e=>e.name==='LPI Huntsville');p.port=pier.name;mode='station';
 const frame=e=>JSON.stringify([e.pos,e.yaw,e.builtGate?.id]);
 const portal=kind=>world.find(e=>e.kind===kind&&e.destination==='New York');
 const frameAtSigning=frame(portal('gate'));
 let offer;
 for(boardSeed=0;!offer&&boardSeed<1500;boardSeed++)offer=jobs().find(j=>j.kind==='Courier'&&j.system==='New York'&&j.steps[0].variant===0);
 if(!offer)throw Error('No New York weighbill found');if(startMission('job',0,offer)===false||!p.mission)throw Error('Waybill refused by '+offer.employer+' at '+p.port);finishApproach();
 const moveto=e=>{flight.pos=V.add(e.pos,[0,0,-40]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=e.id};
 const tender=world.find(e=>e.courierRole==='loader');moveto(tender);hail();updateCourier(1);
 moveto(world.find(e=>e.courierPacket&&!e.dead));keyFlight('KeyB',{shiftKey:true});updateSalvageTractor(1.1);`);
 return run;
}

for(const [kind,slot,chapter] of [['gate','free',0],['hole','classic',13]]){
 test('a signed '+slot+' courier waybill travels through the working '+kind+' and reopens with its cargo',()=>{
  const run=acceptCourier(slot,chapter);
  assert.ok(run("p.mission.surveyedPassages&&courierLoad()===1&&p.mission.step===1&&frame(portal('gate'))===frameAtSigning"));
  run(`const mouth=portal('${kind}');flight.pos=${kind==='gate'?'builtGatePoint(mouth,builtGateDockMount)':'holeDockMount(mouth)'};focusId=mouth.id;
   keyFlight('F3',{});for(let i=0;i<20&&!transit;i++)updateFlight(1/60);`);
  assert.equal(run('transit?.passagePhase'),kind==='gate'?'launch':'out');
  run("for(let i=0;i<120&&transit?.passagePhase!=='in';i++)updateTransit(.125);updateTransit(3.25);const savedSpeed=flight.speed,seal=p.mission.courier.seal;save();startPilot('"+slot+"');");
  assert.ok(run("p.system==='New York'&&transit?.passagePhase==='in'&&flight.speed===savedSpeed&&courierLoad()===1&&p.mission.courier.seal===seal"));
  run('for(let i=0;i<48&&transit;i++)updateTransit(.125);');
  assert.ok(run("flight.holeArrivalRest&&flight.speed===0&&p.mission.step===1&&world.some(e=>e.courierRelay)"));
 });
}

test('an already airborne contract from before the survey retains its original travel after reopening',()=>{
 const run=acceptCourier();
 run("delete p.mission.surveyedPassages;save();startPilot('free');const gate=portal('gate');transitStart(gate)");
 assert.ok(run("!surveyedBuiltGate(gate)&&!surveyedHolePassage(portal('hole'))&&!transit.passagePhase&&courierLoad()===1"));
});
