import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function yardPilot(step){
 const run=wagerVisit(),system=step===1?'New Tokyo':'Honshu';
 run(`p=newPilot('classic');Object.assign(p,{system:'${system}',port:null,chapter:7,
  mission:{source:'story',index:7,step:${step},n:0,system:'${system}',yardRevision:2}});
 spawnLocal();enterFlight();const s=expeditionState(),r=s.serpentFlight||s.heronEscort,hole=yardPortal();`);
 return run;
}
test('Onda calls the lane, the bypass and the freight hole in order',()=>{
 const run=yardPilot(1);
 assert.ok(run("helmButton().hidden&&brief().includes('Wait for him')"));
 run("r.heard.push('launch');updateSerpentFlight(s);clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Join gate line');
 run('const oldLane=helmButton().dataset.action;tapHelm()');
 assert.ok(run("flight.auto===yardLane().id&&brief().includes('Approaching')"));
 run("manualFlight();exitExpeditionLane(yardLane());r.ondaOut=true;doAction(oldLane)");
 assert.ok(run("!flight.auto&&helmButton().hidden&&brief().includes('Wait for his new bearing')"));
 run("r.heard.push('detour');updateSerpentFlight(s);clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Fly to rendezvous');
 run("tapHelm()");
 assert.ok(run("flight.auto===obj().id&&flight.autoMode==='goto'"));
 run("yardShip('onda').pos=V.add(hole.pos,[8999,0,0]);updateSerpentFlight(s)");
 assert.ok(run("helmButton().hidden&&brief().includes('old freight hole')"));
 run("r.heard.push('serpentHole');updateSerpentFlight(s);clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Queue crossing');
 run('tapHelm();flight.pos=hole.pos.slice();holdSerpentHole(s,hole)');
 assert.ok(run("r.waiting&&helmButton().hidden&&brief().includes('Jump queued')"));
 run('manualFlight()');
 assert.ok(run("!r.waiting&&!helmButton().hidden"));
});

for(const [leg,destination,label] of [[1,'Honshu','Heartwater'],[3,'Chugoku','Brass Spire']]){
 test('a save inside the freight hole continues to '+label,()=>{
  const run=yardPilot(leg);
  run(`s.phase='open';Object.assign(r,{marked:true,pilotOut:true,ondaOut:true,diverted:true,met:true,holeMarked:true,atHole:true,cleared:true});
   for(const role of ['onda','kade',s.serpentFlight?'serpent1':'heron'])yardShip(role).pos=V.add(hole.pos,[0,100,0]);
   flight.pos=V.add(hole.pos,[0,0,90]);selectExpedition();interact(hole,true);advanceUntil(()=>false,.7);`);
  assert.ok(run("transit?.hole&&transit.age===.7"));
  run("const crossingSpeed=flight.speed;resume()");
  assert.ok(run("transit?.hole&&transit.age===.7&&transit.e===yardPortal()&&transit.gate===yardPortal().id"));
  assert.ok(run("Math.abs(crossingSpeed-flight.speed)<.001&&helmButton().hidden"));
  assert.match(run('brief()'),new RegExp('Crossing to '+label));
  run('advanceUntil(()=>!transit,60)');
  assert.equal(run("p.system"),destination);
  assert.equal(run("p.mission.step"),leg+1);
 });
}

for(const promise of ['warn','roll']){
 test('Quiet Landing Orders can complete the '+promise+' promise without a keyboard',()=>{
  const run=yardPilot(2);
  run(`p.yardPromise='${promise}';const raid=s.heartwaterFlight;
   raid.heard.push('harbourOrder');updateYardFlight(.1);clearFlightTarget();tapHelm()`);
  assert.equal(run('helmButton().textContent'),'Approach Glass Heron');
  run("tapHelm()");
  assert.ok(run("flight.auto===yardShip('heron').id&&flight.autoMode==='goto'"));
  run(`manualFlight();yardShip('onda').pos=V.add(heronCradle,[900,30,60]);
   raid.heard.push('veilGuns');updateYardFlight(.1);
   const nearWatch=d=>{flight.pos=V.add(yardObjective().pos,[0,0,d])};
   nearWatch(651);clearFlightTarget();tapHelm()`);
  assert.equal(run('helmButton().textContent'),'Close to 650 m');
  run('nearWatch(650)');
  assert.equal(run('helmButton().textContent'),promise==='warn'?'Flash once':'Read time clock');
  run('const first=helmButton().dataset.action;tapHelm();doAction(first)');
  assert.ok(run('!p.mission.yardWatchConfirmed'));
  if(promise==='warn'){
   assert.ok(run("helmButton().hidden&&brief().includes('go dark')"));
   run("updateYardFlight(watchPulse+watchGap+.1);doAction(first)");
   assert.ok(run('!p.mission.yardWatchConfirmed'));
  }else{
   assert.match(run('brief()'),/radiator/);
   run("nearWatch(140);clearFlightTarget();tapHelm()");
  }
  assert.equal(run('helmButton().textContent'),promise==='warn'?'Flash again':'Sweep radiator');
  run('tapHelm()');
  assert.equal(run('p.yardWatchResult'),promise);
  assert.ok(run('helmButton().hidden&&p.mission.yardWatchConfirmed'));
 });
}

test('Brass Spire holds the dock button until the port watch clears the convoy',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:7,system:'Chugoku',port:null,
  mission:{source:'story',index:7,step:4,n:0,system:'Chugoku',yardRevision:2}});
  spawnLocal(false,{e:{kind:'hole',portalIndex:0},previous:'Honshu',axis:[0,0,1]});enterFlight();
  const arrival=expeditionState().spireArrival,port=yardPort();`);
 assert.ok(run("helmButton().hidden&&brief().includes('border watch')"));
 run("arrival.heard.push('spireCourse');updateYardFlight(.1)");
 assert.ok(run("helmButton().hidden&&brief().includes('receiving mast')"));
 run("flight.pos=V.add(port.pos,[0,0,1900]);updateYardFlight(.1);clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Dock at Brass Spire');
 run("tapHelm()");
 assert.ok(run("flight.auto===port.id&&flight.autoMode==='dock'&&helmButton().hidden"));
});
