import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function meeting(){
 const run=game(true);
 run(`mountViewer=()=>{};AudioDeck.unlock=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:null,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:7};
 const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 spawnLocal();enterFlight();
 const s=()=>passageState(),lead=()=>passageShip('lead'),wing=()=>passageShip('wing');
 const read=()=>passageRosterStatus(s()),reload=()=>{save();startPilot('classic')};
 s().phase='meet';buildStage(false);flight.pos=V.add(lead().pos,[0,0,3600]);focusId=lead().id`);
 return run;
}

test('Sable clearance time and Kade’s call survive restoring the far end of the lane',()=>{
 const run=meeting();
 run('s().age=8.4;reload()');
 assert.match(run('read()'),/Alder.*2.5 km.*282 s left/);
 assert.match(run('reliefTelemetry()'),/282 s left/);
 assert.match(run('passageOrders()[1]'),/282 s remaining/);
 assert.equal(run("s().calls.join()"),'find');
 run('reload();updatePassage(.1)');
 assert.equal(run('radio.line'),run('barreraRadio.find[1]'));
 assert.equal(run('s().calls.length'),0);
 run("maneuver('formation',lead());focusId=lead().id");
 assert.equal(run('passageHelmControl()'),undefined);
 run("s().age=289.8");
 assert.match(run('read()'),/1 s left/);
 run("updatePassage(.25)");
 assert.equal(run('p.port'),'California Minor');
});

test('the roster identifies Iona’s evidence and keeps the pilot in Alder’s formation',()=>{
 const run=meeting();
 run("flight.sensorBand='Convoy';s().phase='travel';s().convoyOrders=true;flight.pos=V.add(wing().pos,[1000,0,0])");
 const html=run("consoleMarkup('Returns')");
 assert.match(html,/data-passage-order/);
 assert.match(html,/liveband:Important/);
 assert.match(run('read()'),/700 m/);
 run("flight.pos=V.add(wing().pos,[120,0,0]);maneuver('formation',lead());focusId=lead().id");
 assert.match(run('read()'),/Scan Iona/);
 run("doAction('carrierscan')");
 assert.equal(run("p.passageScanned&&target()===lead()&&flight.auto===lead().id"),true);
 assert.match(run('read()'),/9 artifacts/);
 run("reload()");
 assert.match(run('read()'),/9 artifacts/);
 run("s().phase='fight'");
 assert.match(run('read()'),/cover/);
 run("s().outside=2");
 assert.match(run('read()'),/Alder.*1.5 km/);
 run("flight.sensorBand='Important'");
 assert.match(run("consoleMarkup('Returns')"),/liveband:Convoy/);
 assert.doesNotMatch(run("consoleMarkup('Returns')"),/data-passage-order/);
});
