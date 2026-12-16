import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function visit(step){
 const run=wagerVisit();
 run(`p=newPilot('classic');p.chapter=9;p.brassSpireSurvey=p.veilSurvey=1;
   p.system=['Chugoku','Chugoku','Sigma-13','New Berlin','New Berlin','New Berlin'][${step}];
   p.port=${step===0?"'Kyoto Base'":step===4?"'New Berlin'":'null'};
   p.mission={source:'story',index:9,step:${step},n:0,system:p.system,kesselRevision:2,
    ...(${step}===2?{veilCrossing:{serpent0:{health:310,shield:23}}}:{})};
   spawnLocal();if(p.port)stationPage('concourse');else enterFlight();
   const nextPaper=()=>doAction('kessel:next'),stateNow=()=>expeditionState();`);
 return run;
}
for(const copy of [true,false]){
 test('the '+(copy?'copied':'original')+' address can be turned, saved and put away',()=>{
  const run=visit(0);
  assert.match(run('brief()'),/Concourse.*Meet Hasumi/);
  run(`p.mission.addressCopied=${copy};p.mission.kesselLine='passport';doAction('dock:kessel')`);
  assert.match(run('brief()'),copy?/Kade’s copy/:/folded address/);
  run('nextPaper()');
  assert.match(run('brief()'),/Turn it over/);
  run("doAction('kessel:turn');resume()");
  assert.equal(run('p.kesselAddress'),copy?'copy':'original');
  assert.match(run('brief()'),/Read the address again/);
  run('nextPaper()');
  assert.match(run('brief()'),/Bellfoundry Row/);
  run('nextPaper();nextPaper();nextPaper()');
  assert.match(run('brief()'),/Return to the concourse/);
  run('nextPaper();resume()');
  assert.match(run('brief()'),/Launch from Brass Spire/);
 });
}

test('the scout leads the way, formation and a queued crossing both suppress repeat taps',()=>{
 const run=visit(1);
 run("const s=stateNow(),r=s.veilDeparture,hole=kesselPortal();clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Join Hasumi');
 run("const old=helmButton().dataset.action;tapHelm();doAction(old)");
 assert.ok(run("flight.autoMode==='formation'&&helmButton().hidden"));
 run("r.heard.push('change');updateVeilDeparture(s,.1);doAction(old)");
 assert.match(run('brief()'),/Follow Hasumi/);
 run("manualFlight();tapHelm();tapHelm()");
 assert.ok(run("flight.auto===hole.id&&flight.autoMode==='dock'&&helmButton().hidden"));
 run("flight.pos=V.add(hole.pos,[0,45,0]);holdVeilDeparture(s,hole);resume()");
 assert.match(run('brief()'),/Crossing queued/);
 run("keyFlight('Escape',{})");
 assert.ok(run("!stateNow().veilDeparture.waiting&&!helmButton().hidden"));
});

for(const [step,title,to] of [[1,'Veil-13','Sigma-13'],[2,'Eisenmark','New Berlin']]){
 test('mid-jump restore follows the same aperture to '+title,()=>{
  const run=visit(step);
  run(`const s=stateNow(),hole=kesselPortal();
    if(s.veilDeparture)Object.assign(s.veilDeparture,{formed:true,scoutAcross:{health:310,shield:23}});
    else Object.assign(s.veilFleet,{recalled:true,turnHome:true,engaged:true});
    s.phase='open';flight.pos=V.add(hole.pos,[0,90,0]);selectExpedition();
    clearFlightTarget();tapHelm();tapHelm();advanceUntil(()=>!!transit,12);advanceUntil(()=>false,.7)`);
  assert.ok(run("transit?.hole&&transit.age===.7&&helmButton().hidden"));
  run("const savedSpeed=flight.speed;resume()");
  assert.ok(run("transit?.e===kesselPortal()&&transit.gate===kesselPortal().id&&transit.age===.7&&Math.abs(savedSpeed-flight.speed)<.001"));
  assert.match(run('brief()'),new RegExp('Crossing to '+title));
  run("advanceUntil(()=>!transit,20)");
  assert.equal(run('p.system'),to);
  assert.equal(run('p.mission.step'),step+1);
 });
}
test('Eisenmark releases the approach control on the lane and offers a landing at the ring',()=>{
 const run=visit(3);
 run("const s=stateNow();updateEisenmarkApproach(s,5.1);clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Take relay 50');
 run("tapHelm()");
 assert.ok(run("flight.auto===eisenmarkInboundRelay().id&&helmButton().hidden"));
 run("manualFlight();clearEisenmarkApproach(s);clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Land on Eisenmark');
 assert.match(run("brief()"),/receiving ring.*N → F3/);
});

test('Marta’s clearance replaces the lane action and survives a reload in the gate',()=>{
 const run=visit(5);
 run(`const s=stateNow(),r=s.eisenmarkInspection,hole=kesselPortal();
  r.heard.push('freight');updateEisenmarkInspection(s);clearFlightTarget();tapHelm()`);
 assert.equal(run("helmButton().textContent"),'Take relay 40');
 run(`const old=helmButton().dataset.action;
  flight.pos=V.add(hole.pos,[100,0,0]);expeditionShip('marta').pos=V.add(flight.pos,[10,0,70]);
  exitKesselLane();updateEisenmarkInspection(s);doAction(old)`);
 assert.ok(run("r.hailed&&!flight.auto&&helmButton().hidden"));
 assert.match(run('brief()'),/Hold for the manifest/);
 run("r.heard.push('papersClear');updateEisenmarkInspection(s);clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Cross to Forge Vale');
 run("tapHelm();advanceUntil(()=>!!transit,15);advanceUntil(()=>false,.7);resume()");
 assert.ok(run("transit?.e===kesselPortal()&&transit?.age===.7&&helmButton().hidden"));
 assert.match(run("brief()"),/Crossing to Forge Vale/);
 run("advanceUntil(()=>!transit,40)");
 assert.ok(run("p.system==='Frankfurt'&&p.mission.step===6"));
});

for(const answer of ['yes','stop']){
 test('Emil keeps his written reply after '+answer,()=>{
  const run=visit(4);
  assert.match(run('brief()'),/weighmaster/);
  run("doAction('dock:kessel');for(let i=0;i<5;i++)nextPaper()");
  assert.match(run('brief()'),/take your hand back/);
  run(`doAction('kessel:${answer}');nextPaper();resume()`);
  assert.match(run('brief()'),/slate/);
  run('nextPaper();nextPaper()');
  assert.match(run('brief()'),/green stairs/);
  run('nextPaper()');
  assert.match(run('brief()'),/Marta/);
 });
}
