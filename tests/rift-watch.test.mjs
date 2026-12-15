import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {stationCall} from '../scripts/play/rift-watch.mjs';

for(const key of ['pale','willow'])test(key+' dispatch flies to the raider, survives a named reload and takes over the chase',()=>{
 const result=stationCall(key);
 assert.ok(result.seconds>3&&result.seconds<43);
 assert.match(result.responding,key==='pale'?/Cutters/:/Pump/);
 assert.ok(result.hull>0);
});

function atPale(){
 const {run}=game();
 run(`p=newPilot('free');arrive('Omega-3');const hub=laneRoutePort('Rugen Station');
 flight.pos=V.add(hub.pos,[-700,400,420]);flight.vel=[0,0,0];flight.raiderSeed=414;
 updateSaffronPatrols(.1);const state=p.saffronPatrols,wing=riftDutyWing('rift/pale');`);
 return run;
}

test('the signal is local and a second flash cannot renew a watch or create reinforcements',()=>{
 const run=atPale();
 run("flashPilotSignal()");
 assert.ok(run("!state.riftCall&&flight.signalUntil>simTime"));
 run(`introduceRaider();const raid=world.find(q=>q.ambientRaider);
 const here=flight.pos;flight.pos=V.add(hub.pos,[0,3550,0]);
 const before=world.length;simTime++;flashPilotSignal()`);
 assert.ok(run("raid&&!state.riftCall"));
 run("flight.pos=here;simTime++;flashPilotSignal();updateRiftCall(10);simTime++;flashPilotSignal()");
 assert.ok(run("state.riftCall.left===50&&world.length===before&&!state.riftCall.engaged"));
 run("updateRiftCall(50)");
 assert.ok(run("!state.riftCall&&wing.every(e=>!flyRiftCall(e,.05))"));
});

test('loss of the watch, retreat past the port boundary and mission entry all clear a call',()=>{
 const run=atPale();
 run("introduceRaider();const raid=world.find(q=>q.ambientRaider),here=raid.pos;requestRiftWatch()");
 assert.ok(run("!!state.riftCall"));
 run("raid.pos=V.add(hub.pos,[0,5800,0]);updateRiftCall(.05)");
 assert.ok(run("!state.riftCall"));
 run("raid.pos=here;requestRiftWatch();p.mission={source:'job'};updateRiftCall(.05)");
 assert.ok(run("!state.riftCall&&!requestRiftWatch()"));
 run("p.mission=null;requestRiftWatch();for(const e of wing)e.dead=true;updateRiftCall(.05)");
 assert.ok(run("!state.riftCall&&radio.line.includes('lost the watch')"));
 run("requestRiftWatch()");
 assert.ok(run("!state.riftCall&&radio.line.includes('No patrol')"));
});

test('concourse explains local cargo and distress controls only where a duty wing operates',()=>{
 const run=atPale();
 run("p.port=hub.name;mountViewer=()=>{};renderPortVista=()=>{};stationPage('concourse')");
 assert.ok(run("ui.innerHTML.includes('Signal lamp')&&ui.innerHTML.includes('Half Measure')"));
 run("p.port='Douglas Station';stationPage('concourse')");
 assert.ok(run("ui.innerHTML.includes('Pearl Diver')&&ui.innerHTML.includes('3.5 km')"));
 assert.equal(run("p.port='Freeport 1';riftWatchDesk()"),'');
});
