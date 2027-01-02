import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function research(stage,port=null){
 const run=game(true);
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'California',port:${JSON.stringify(port)},copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:${stage},system:p.system,n:0,willardRevision:6};
 const reload=()=>{save();const copy=JSON.stringify(p);readStore=()=>JSON.parse(copy);startPilot('classic')};
 spawnLocal();if(p.port)stationPage('concourse');else enterFlight();`);
 return run;
}

test('the two clearances, an interrupted relay and the scan have distinct instructions',()=>{
 const run=research(3,'California Minor');
 assert.match(run('assignmentText()'),/Ashby.*witness.*Launch.*Continue to launch/);
 run('launch()');
 assert.match(run('ui.innerHTML'),/290 seconds.*290 seconds.*Optional evidence/);
 run('launch(true);finishApproach()');
 assert.match(run('assignmentText()'),/ring 42.*Dock .*290 s/);
 run(`const start=borderEntry();transitStart(start)`);
 assert.match(run('assignmentText()'),/Ride to ring 51/);
 // Recover an uncoupled save just beyond the last intermediate relay.
 run(`transit=null;const last=getE(start.mate),relay=getE(start.gridRings.at(-2));
 flight.pos=V.mix(relay.pos,last.pos,.2);updatePassage(.1);reload()`);
 assert.match(run('assignmentText()'),/Rejoin.*ring 50.*Dock/);
 run(`const next=passageTarget();transitStart(next);updatePlayerLane(transit.duration)`);
 assert.match(run('assignmentText()'),/Await the convoy transponders/);
 run(`for(let i=0;i<90&&passageState().phase!=='meet';i++){updateRadio(1);updatePassage(1)}`);
 assert.match(run('assignmentText()'),/Alder.*Go To.*2.5 km.*290 s/);
 run('flight.pos=V.add(passageShip("lead").pos,[0,0,2000]);updatePassage(.1)');
 assert.match(run('assignmentText()'),/Form up.*Optional evidence.*Iona/);
 run('p.passageScanned=true');
 assert.doesNotMatch(run('assignmentText()'),/Optional evidence/);
});

test('Pale Reach only credits a landing and keeps evidence choices optional across reload',()=>{
 const run=research(4);
 run(`p.passageArrival='leader';p.mission.passage={stationOrders:true};const before=p.credits`);
 assert.match(run('assignmentText()'),/lost.*Dock.*3,000 cr.*on landing/);
 run('dockAt(defenseStation())');
 assert.equal(run('p.credits-before'),3000);
 assert.match(run('assignmentText()'),/received.*Launch.*Optional.*statement/);
 assert.doesNotMatch(run('assignmentText()'),/countersign/);
 run("p.passageScanned=true;passageDeskAction('read');reload()");
 assert.match(run('assignmentText()'),/Hear the captain’s answer/);
 run("passageDeskAction('continue');reload()");
 assert.match(run('assignmentText()'),/Launch.*countersigned/);
 assert.equal(run('p.credits-before'),3000);
});

test('the return flight distinguishes a queued berth, hails, the eight-kilometre report and landing',()=>{
 const run=research(5,'Willard Research Station');
 run(`p.mission.passage={stationOrders:true};launch();finishApproach();
 const tick=()=>{updateRadio(.1);updateSunwardFlight(.1)}`);
 assert.match(run('assignmentText()'),/Wait for Kade’s shortcut/);
 run(`for(let i=0;i<500&&!sunwardFlight().routeGiven;i++)tick()`);
 assert.match(run('assignmentText()'),/Copper Reach.*Dock/);
 run(`maneuver('dock',returnPorts().moon);reload()`);
 assert.match(run('assignmentText()'),/berth queued/);
 run(`flight.pos=V.add(defenseStation().pos,[0,6600,0]);tick()`);
 assert.match(run('assignmentText()'),/Hold fire/);
 run(`for(let i=0;i<500&&sunwardFlight().phase==='hails';i++)tick()`);
 assert.match(run('assignmentText()'),/Defend yourself and Kade/);
 run(`for(const e of returnFighters())hurt(e,1e5,1e5,'kinetic',false);tick();reload()`);
 assert.match(run('assignmentText()'),/8 km.*berth queued/);
 run(`flight.pos=V.add(returnPorts().moon.pos,[0,7900,0]);tick()`);
 assert.match(run('assignmentText()'),/Wait for Kade’s landing call/);
});

test('the captain hears the pilot’s account and the table leads to a launch, then formation',()=>{
 const run=research(6,'California Minor');
 assert.match(run('assignmentText()'),/ignored Kade’s hails.*Meet the cruiser captain/);
 run("p.mission.firstShot=true;captainAction('open');captainAction('next');stationPage('concourse');reload()");
 assert.match(run('assignmentText()'),/opened fire.*Resume at the table/);
 run(`captainAction('open');for(let i=0;i<16&&step().captainMeeting;i++)
  captainAction(captainSequence()[p.mission.captainLine]==='offer'?'duty':'next')`);
 assert.match(run('assignmentText()'),/Strider.*Launch.*Greyfin/);
 run('finishLaunch()');
 assert.match(run('assignmentText()'),/Greyfin.*Formation.*1 km/);
 run("sunwardFlight().phase='recall'");
 assert.match(run('assignmentText()'),/private channel/);
 run("sunwardFlight().phase='relief'");
 assert.match(run('assignmentText()'),/Escort Strider.*Greyfin is waiting/);
});

test('an exhausted armor meter is distinct from losing Greyfin or breaching the pressure hull',()=>{
 const run=research(7,'California Minor');
 run(`finishLaunch();const fleet=sunwardFlight();fleet.phase='relief';
 flight.pos=V.add(defenseStation().pos,[0,2900,0]);updateSunwardFlight(.1);updateDefense(.1);
 defenseImpact(defenseStation(),1200,true)`);
 assert.match(run('assignmentText()'),/Greyfin and Kade.*Outer armor gone.*pressure hull intact/);
 run("defenseState().commandLoss={name:'Greyfin',calls:[]}");
 assert.match(run('assignmentText()'),/^Greyfin lost/);
});

test('after relief, show the actual earnings gap and distinguish waiting, plotted and postponed dispatches',()=>{
 const run=research(5,'Willard Research Station');
 run("p.mission=null;p.chapter=3;beginStoryInterval();stationPage('concourse')");
 assert.match(run('independentBrief()'),/7,000 cr.*rank 7.*who sent Strider away/);
 run('p.credits+=6999;reload()');
 assert.match(run('independentBrief()'),/Earn 1 cr/);
 run("p.credits++;pilotRank();enterFlight();radio=null;updateDepartureInvitation(7)");
 assert.match(run('independentBrief()'),/Listen for Kade/);
 run("updateRadio(30);updateDepartureInvitation(.1)");
 assert.match(run('independentBrief()'),/Hearth.*Dock.*marked gate/);
 run("delete p.departureCourse;p.departureBookmark={room:'reoffer',line:0};p.port='Willard Research Station'");
 assert.match(run('independentBrief()'),/private flight plan.*Dispatch.*Plot/);
 run("p.system='New York';p.port='Manhattan'");
 assert.match(run('independentBrief()'),/Concourse.*Meet Kade by the ship/);
});
