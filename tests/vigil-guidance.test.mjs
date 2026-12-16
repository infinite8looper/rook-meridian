import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function visit(index){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,port:null,ferryCrossed:true,vigilSurvey:1,hearthSurvey:1,
  system:${index}===1?'Texas':${index}===7?'Alaska':'New York'});
  p.mission={source:'story',index:10,step:${index},n:0,system:p.system,ferryOrigin:'Texas',rescueRevision:1};
  if(step().rescueRoom)p.port=step().targetName;
  spawnLocal();if(p.port)stationPage('concourse');else enterFlight();
  const now=()=>expeditionState(),nextLine=()=>doAction('president:next')`);
 return run;
}

test('Kade’s first call releases the helm and a held crossing survives a reload',()=>{
 const run=visit(1);
 assert.match(run('brief()'),/Await Kade/);
 assert.ok(run('helmButton().hidden'));
 run(`const s=now(),hole=rescuePortal();s.vigilDeparture.heard.push('wake');updateVigilDeparture(s,.1);
  clearFlightTarget();tapHelm()`);
 assert.equal(run('helmButton().textContent'),'Cross to Meridian');
 assert.match(run('brief()'),/N → F3.*Badlands/);
 run(`const order=helmButton().dataset.action;flight.pos=V.add(hole.pos,[75,0,0]);tapHelm();doAction(order);resume()`);
 assert.ok(run("now().vigilDeparture.waiting&&helmButton().hidden"));
 assert.match(run('brief()'),/Hold for Kade and Ward/);
 run("keyFlight('Escape',{})");
 assert.ok(run("!now().vigilDeparture.waiting&&!helmButton().hidden"));
});

test('the exit ambush and the repair berth share one order at a time',()=>{
 const run=visit(2);
 run("const s=now(),r=s.vigilAmbush;r.heard.push('ambush');clearFlightTarget();tapHelm()");
 assert.match(run('helmButton().textContent'),/Track Border picket/);
 run("const first=helmButton().dataset.action;r.outside=true;doAction(first)");
 assert.ok(run("!flight.auto&&helmButton().hidden"));
 assert.match(run("brief()"),/Return within three kilometres/);
 run("r.outside=false;rescuePhase('regroup');doAction(first)");
 assert.ok(run("!flight.auto&&helmButton().hidden"));
 run("rescuePhase('approach');clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Request repair berth');
 run("flight.pos=berthFrame(laneRoutePort('Buffalo Base')).mouth.slice();tapHelm();resume()");
 assert.ok(run("helmButton().hidden&&brief().includes('Landing queued')"));
});

for(const question of ['ticket','aunt']){
 test('Strider remembers the '+question+' question through the inner fold',()=>{
  const run=visit(3);
  run("for(let i=0;i<4;i++)nextLine();resume()");
  assert.match(run('brief()'),/missing crew.*laundry ticket/);
  run(`doAction('president:${question}');resume();nextLine();nextLine();nextLine()`);
  assert.equal(run('p.plateQuestion'),question);
  assert.match(run('brief()'),/Launch from the repair berth/);
  run("doAction('launch');if(mode==='approach')finishApproach()");
  assert.ok(run("helmButton().hidden"));
  run("now().vigilFold.heard.push('brim');updateBadlandsFold(now(),.1);clearFlightTarget();tapHelm()");
  assert.equal(run('helmButton().textContent'),'Take inner fold');
  run(`flight.pos=V.add(rescuePortal().pos,[0,78,0]);tapHelm();
   advanceUntil(()=>!!transit,12);advanceUntil(()=>false,.7);resume()`);
  assert.ok(run("transit?.age===.7&&transit.e===rescuePortal()&&helmButton().hidden"));
  assert.match(run('brief()'),/Crossing the inner fold/);
  assert.equal(run('p.plateQuestion'),question);
 });
}

for(const [index,key,hint] of [[7,'alarm',/Close the visitors’ shutter/],[10,'letters',/Slip Strider’s plate/]]){
 test('restore the '+key+' action until the pilot chooses to leave the room',()=>{
  const run=visit(index);
  run(`p.mission.rescueLine='${key}';doAction('dock:president');resume()`);
  assert.match(run('brief()'),hint);
  assert.equal(run("lastPortTab"),'president');
  run("stationPage('concourse');resume()");
  assert.ok(run("lastPortTab==='concourse'&&!p.mission.rescueVisit"));
 });
}
