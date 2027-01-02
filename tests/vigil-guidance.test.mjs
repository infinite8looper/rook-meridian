import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function visit(index){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,port:null,ferryCrossed:true,vigilSurvey:1,hearthSurvey:1,
  system:${index}===1?'Texas':[6,7,8].includes(${index})?'Alaska':'New York'});
  p.mission={source:'story',index:10,step:${index},n:0,system:p.system,ferryOrigin:'Texas',rescueRevision:1};
  if(${index}===5){p.zone21Survey=1;p.mission.foldCrossed=true}
  if([6,8].includes(${index})){
   p.prisonSurvey=1;p.rep['Liberty Navy']=-90;
   p.mission.prisonWing=Object.fromEntries(['strider','tender','kade','ward','cruiserEscort0','cruiserEscort1','cruiserEscort2','selvedge0','selvedge1','selvedge2','selvedge3'].map(id=>[id,{}]));
  }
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
 assert.match(run('brief()'),/\[N\] → \[2\].*Badlands/);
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

test('the collector approach yields to the identification call and the cruisers',()=>{
 const run=visit(5);
 run("const s=now(),r=s.vigilArray;r.deployed=8;r.watchArrived=10;r.clock=15;rescuePhase('dish');clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Approach collector');
 run("const order=helmButton().dataset.action;rescuePhase('challenge');doAction(order)");
 assert.ok(run("helmButton().hidden&&!flight.auto"));
 run("r.departed=r.clock;rescuePhase('muster');flight.pos=arrayFix();clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Approach Greyfin');
 run("r.convoyAt=r.clock;r.gateWatch=true;rescuePhase('fence');clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Follow cleared passage');
 run("tapHelm()");
 assert.ok(run("flight.autoMode==='goto'&&helmButton().hidden"));
});

for(const index of [5,8]){
 test('the Frostline gate restores drive and transit time on '+(index===5?'entry':'return'),()=>{
  const run=visit(index);
  run(`const s=now(),gate=rescueGate();
   if(s.vigilArray)Object.assign(s.vigilArray,{gateWatch:true,clock:210,deployed:8,watchArrived:10,convoyAt:110});
   rescuePhase('open');flight.pos=V.add(gate.pos,[0,90,0]);clearFlightTarget();tapHelm()`);
  assert.equal(run("helmButton().textContent"),index===5?'Cross to Frostline':'Return to Meridian');
  run("tapHelm();advanceUntil(()=>!!transit,18);advanceUntil(()=>false,.7);const speed=flight.speed;resume()");
  assert.ok(run("transit?.age===.7&&transit.e===rescueGate()&&transit.gate===transit.e.id"));
  assert.ok(run("helmButton().hidden&&Math.abs(speed-flight.speed)<.001"));
  assert.match(run('brief()'),index===5?/Crossing to Frostline/:/Crossing to Meridian/);
 });
}

test('an inbound pilot uses Go To until Kade opens the private berth',()=>{
 const run=visit(6);
 run(`const s=now(),r=s.prisonArrival,prison=laneRoutePort('Prison Station Mitchell');
  r.orderedAt=12;flight.pos=rescueGate().pos.slice();rescuePhase('approach');clearFlightTarget();tapHelm()`);
 assert.match(run('brief()'),/\[N\] → \[1\]/);
 assert.equal(run("helmButton().textContent"),'Follow the beacons');
 run("tapHelm()");
 assert.ok(run("flight.auto===prison.id&&flight.autoMode==='goto'"));
 run("r.heard.push('port');rescuePhase('landing');clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Request visitors’ berth');
 run("flight.pos=berthFrame(prison).mouth.slice();tapHelm();resume()");
 assert.ok(run("now().prisonArrival.waiting&&helmButton().hidden"));
 assert.match(run("brief()"),/Landing queued/);
});

test('the report leads to the watch mess and the Folio',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'New York',port:ferryName,
 campaignPorts:[{name:ferryName,system:'New York',type:'station',carrier:true,owner:'The Order'}]});
 spawnLocal();stationPage('concourse')`);
 assert.match(run("brief()"),/Join Ward in the mess.*Folio/);
 run("doAction('dock:lair')");
 assert.match(run("brief()"),/Stay with Ward/);
});

test('straying at the exit gives a flyable course to Kade and restores the battle inside three kilometres',()=>{
 const run=visit(2);
 run(`const k=()=>expeditionShip('kade'),tick=()=>updateBadlandsWatch(now(),.05);
  now().vigilAmbush.heard.push('ambush');
  focusId=expeditionShip('watch3').id;flight.pos=V.add(k().pos,[0,0,3800]);tick()`);
 assert.ok(run("obj()===k()&&target()===expeditionShip('watch3')"));
 assert.match(run("brief()"),/Kade.*3800 m.*\[N\] → \[3\]/);
 run("tapHelm();const stale=helmButton().dataset.action;tapHelm();resume()");
 assert.ok(run("obj()===k()&&getE(flight.auto)===k()&&helmButton().hidden"));
 assert.match(run('brief()'),/Closing in formation/);
 run("flight.pos=V.add(k().pos,[0,0,2900]);tick();manualFlight();doAction(stale)");
 assert.ok(run("obj().expeditionFoe&&!flight.auto"));
 assert.match(run("helmButton().textContent"),/Track Border picket/);
 run("const pick=expeditionShip('watch4');focusId=pick.id;flight.pos=V.add(pick.pos,[0,0,80]);tick()");
 assert.ok(run("target()===pick&&obj()===pick"));
 assert.match(run('brief()'),/In range · Aim and fire/);
 run("keys.add('KeyJ');flight.trackedBurst=true");
 assert.match(run('brief()'),/\[1\] to track · Keep holding \[J\]/);
 run("keyFlight('F2',{})");
 assert.match(run('brief()'),/In range · Aim and fire/);
 run("keys.delete('KeyJ');manualFlight()");
 run("hurt(expeditionShip('watch1'),1e6,1e6,'laser',true);resume()");
 assert.ok(run("target()===expeditionShip('watch4')&&obj()===target()"));
});

test('the second Frostline relief flight replaces the spent wave without stealing a manual lock',()=>{
 const run=visit(5);
 run(`const s=now(),r=s.vigilArray;
  Object.assign(r,{gateWatch:true,clock:130,deployed:8,watchArrived:10,convoyAt:80,contactAt:95,breakAt:100,hackAt:120,heard:['codes']});
  rescuePhase('codes');for(let i=0;i<4;i++)hurt(expeditionShip('gatewing'+i),1e6,1e6,'laser',true);
  focusId=expeditionShip('ward').id;updateFrostlineWatch(s,.05)`);
 assert.ok(run("r.secondRelief&&target()===expeditionShip('ward')&&obj()===expeditionShip('gatewing4')"));
 assert.match(run('brief()'),/\[N\] to select.*gate codes/);
 run('resume();tapHelm()');
 assert.match(run('helmButton().textContent'),/Track Frostline relief 5/);
 run('tapHelm()');
 assert.ok(run("getE(flight.auto)===expeditionShip('gatewing4')"));
});
