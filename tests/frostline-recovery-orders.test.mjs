import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function recoveryFlight(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,
  prisonSurvey:1,hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,downriverBoats:{escaped:[],lost:[]}});
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,
  prisonWing:{kade:{health:770},ward:{health:710},cruiserEscort0:{health:137}},ferryOrigin:'Texas'};
 spawnLocal();enterFlight();flight.pos=V.add(rescueGate().pos,[0,225,150]);const mouth=slateSurveyPoint(...recoveryMouthFix);
 const tick=()=>{updateRadio(.1);updateRescueFlight(.1)};tick();
 const heard=k=>expeditionState().prisonReturn.heard.includes(k);
 const waitFor=k=>{for(let i=0;i<1500&&!heard(k);i++)tick();if(!heard(k))throw Error('No message '+k)};
 const marks=()=>world.filter(e=>e.expeditionRole&&frostlineShipMarked(e)).map(e=>e.expeditionRole).sort().join(',');
 const lock=role=>{focusId=expeditionShip(role).id};
 const again=()=>{save();startPilot('classic')};
 `);
 return run;
}

test('the return course, combat orders and revealed berth leave a chosen ship on the sight through Continue',()=>{
 const run=recoveryFlight();
 assert.ok(run("!obj()&&marks()==='kade,ward'"));
 run("lock('ward');waitFor('homePursuit');again();");
 assert.ok(run("obj().expeditionMark===recoveryMouthName&&target()===expeditionShip('ward')"));
 run("flight.pos=V.add(mouth,[5000,0,0]);tick();");
 assert.ok(run("marks()==='kade,ward'&&expeditionState().phase==='pursuit'"));
 run("flight.pos=V.add(mouth,[4999.9,0,0]);tick();again()");
 assert.ok(run("marks()==='helmstead,kade,recoveryCruiser0,recoveryCruiser1,recoveryCruiser2,ward'&&target()===expeditionShip('ward')&&obj()?.expeditionMark===recoveryMouthName"));
 run("waitFor('askIvers');again();");
 assert.ok(run("!obj()&&!world.some(e=>e.expeditionMark===recoveryMouthName)&&target()===expeditionShip('ward')"));
 run("waitFor('carrierWake');");
 assert.ok(run("!!laneRoutePort(ferryName)&&!obj()"));
 run("waitFor('carrierInvitation');again();");
 assert.ok(run("obj()===laneRoutePort(ferryName)&&target()===expeditionShip('ward')&&recoveryFlightOrders(expeditionState())[0].includes('Dock')"));
});

test('the original 5 km contact trigger works even if the pilot outruns the spoken course',()=>{
 const run=recoveryFlight();
 run("lock('cruiserEscort0');flight.pos=V.add(mouth,[0,4990,0]);tick();");
 assert.ok(run("!heard('homePursuit')&&expeditionState().prisonReturn.mouthAt!=null&&!!expeditionShip('mouthScreen3')&&target()===expeditionShip('cruiserEscort0')&&!obj()"));
});

test('mouth recall gives credit for closing, stops at the blockading fleet and leaves a joined Kade wing on frequency',()=>{
 const run=recoveryFlight();
 run(`const entry=flight.pos.slice();waitFor('homePursuit');const state=()=>expeditionState().prisonReturn;
 const until=fn=>{for(let n=0;n<900&&!fn();n++)tick();if(!fn())throw Error('Timed out')};
 until(()=>state().recall?.due!=null);const deadline=state().recall.due;
 flight.pos=V.add(flight.pos,V.mul(V.unit(V.sub(mouth,flight.pos)),901));
 until(()=>state().clock>deadline+.1);const madeProgress=state().recall.heard.length===0&&!state().recall.calls.length;
 flight.auto=expeditionShip('kade').id;flight.autoMode='formation';
 const quietUntil=state().clock+23;until(()=>state().clock>quietUntil);
 const stayedQuiet=state().recall.heard.length===0&&!state().recall.calls.length;
 flight.auto=flight.autoMode=null;until(()=>radio?.flightOrder==='recoveryMouthRecall');const recorded=VoiceBank.clips[VoiceBank.key(radio.line,radio.speaker)];
 again();until(()=>radio?.flightOrder==='recoveryMouthRecall');flight.pos=V.add(mouth,[4998,0,0]);tick();`);
 for(const check of ['madeProgress','stayedQuiet','recorded','!state().recall',"radio?.flightOrder!=='recoveryMouthRecall'",'state().mouthAt!=null'])assert.ok(run(check),check);
});

test('four completed berth reminders retain the failure on Continue and retry restores the gate arrival',()=>{
 const run=recoveryFlight();
 run(`const start=flight.pos.slice();flight.pos=V.add(mouth,[4500,0,0]);waitFor('carrierBerth');tick();
 let r=expeditionState().prisonReturn;for(let i=0;i<1500&&mode==='flight';i++){
  if(r.recall?.heard.length===3&&radio?.flightOrder==='recoveryBerthRecall'&&radio.time>2)break;
  tick()
 }`);
 assert.ok(run("mode==='flight'&&r.recall.heard.length===3&&r.recall.reason===24192&&radio.flightOrder==='recoveryBerthRecall'&&!!VoiceBank.clips[VoiceBank.key(radio.line,radio.speaker)]"));
 run("for(let i=0;i<100&&mode==='flight';i++)tick();startPilot('classic');");
 assert.ok(run("mode==='dead'&&page==='loss'&&ui.innerHTML.includes('failed to dock with Night Ferry')"));
 run("respawn();");
 assert.ok(run("mode==='flight'&&dist(start,flight.pos)<.01&&!expeditionState().prisonReturn.recallFailed&&expeditionShip('cruiserEscort0').health===137"));
});
