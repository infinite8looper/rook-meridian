import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function visit(step){
 const run=wagerVisit();
 run(`p=newPilot('classic');p.chapter=9;p.brassSpireSurvey=p.veilSurvey=p.forgeSurvey=1;
   p.system=['Chugoku','Chugoku','Sigma-13','New Berlin','New Berlin','New Berlin','Frankfurt','Frankfurt','Frankfurt','Frankfurt','Frankfurt','Hamburg','Hamburg'][${step}];
   p.port=${step===0?"'Kyoto Base'":step===4?"'New Berlin'":step===7?"'Holstein'":step===9?"'Bruchsal Base'":step===12?"'Battleship Night Ferry'":'null'};
   p.mission={source:'story',index:9,step:${step},n:0,system:p.system,kesselRevision:2,
    ...(${step}===2?{veilCrossing:{serpent0:{health:310,shield:23}}}:{})};
   spawnLocal();if(p.port)stationPage('concourse');else enterFlight();
   const nextPaper=()=>doAction('kessel:next'),stateNow=()=>expeditionState();`);
 return run;
}
test('the five Forge Vale rooms share the uncropped frame without changing paper inspections',()=>{
 const run=visit(0);
 const records=run(`(()=>{
   const records=[];
   ui.classList.add=(...names)=>{ui.className+=' '+names.join(' ')};
   for(const [i,st] of allStory()[9].steps.entries())if(st.kesselRoom){
     p.port=st.targetName;p.system=p.mission.system=st.system;p.mission.step=i;
     delete p.mission.kesselLine;
     showKesselRoom();
     records.push([st.kesselRoom,storyBackdrop,ui.className]);
     if(st.kesselRoom==='map'||st.kesselRoom==='scales'){
       p.mission.kesselLine=st.kesselRoom==='map'?'address':'slate';
       showKesselRoom();
       records.push([p.mission.kesselLine,storyBackdrop,ui.className]);
     }
   }
   return records;
 })()`);
 assert.deepEqual(Array.from(records,r=>r[0]),['map','address','scales','slate','terrace','shop','deck']);
 for(const [room,art,classes] of records){
   assert.ok(art,room);
   assert.equal(classes.includes('story-illustration'),room!=='address',room);
 }
 const css=readFileSync(new URL('../src/interface-theme.css',import.meta.url),'utf8');
 const frames=[...css.matchAll(/#backdrop:has\(\+ #ui\.story-illustration\) :is\(\.story-camera,\.story-dissolve\)\{([^}]+)\}/g)].map(m=>m[1]);
 assert.match(frames[0],/aspect-ratio:16\/9[^}]*transform:none/);
 assert.ok(frames.some(rule=>rule.includes('60vw')),'reserve a column for dialogue on landscape phones');
});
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

test('the Veil escort leaves room for Rook to sustain cruise to the clearing',()=>{
 const run=visit(2);
 // Observed arrival after the scout clears the Brass Spire passage.
 run(`flight.pos=[-12048,2967,-13305];clearFlightTarget();tapHelm();tapHelm();
  const lead=expeditionShip('hasumi'),startDistance=dist(flight.pos,veilBattle);
  let drops=0,closest=Infinity;
  for(let i=0;i<14*30;i++){
   const powered=flight.cruise;
   updateFlight(1/30);
   if(powered&&!flight.cruise)drops++;
   closest=Math.min(closest,dist(flight.pos,lead.pos));
  }`);
 assert.equal(run('drops'),0);
 assert.ok(run('closest>45&&flight.cruise&&startDistance-dist(flight.pos,veilBattle)>4500'));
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
 assert.match(run("brief()"),/receiving ring.*\[N\] → \[2\]/);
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
  run('nextPaper()');
  assert.equal(run('p.mission.step'),5);
  assert.match(run('ui.innerHTML'),/next-sortie.*Launch from Eisenmark.*Tin Kettle/);
  assert.equal(run("ui.innerHTML.split('Launch from Eisenmark').length"),2);
  assert.match(run('ui.innerHTML'),/clear the freight inspection/);
 });
}

test('Marta marks both freight lanes before the final approach and landing call',()=>{
 const run=visit(6);
 run("const s=stateNow();s.age=2;updateForgeConvoy(s);clearFlightTarget();tapHelm()");
 assert.match(run('brief()'),/lane 1 of 2/);
 assert.equal(run('helmButton().textContent'),'Take first lane');
 run("const first=helmButton().dataset.action;exitKesselLane();doAction(first);clearFlightTarget();tapHelm()");
 assert.ok(run("!flight.auto&&target()===kesselLane()"));
 assert.match(run('brief()'),/lane 2 of 2/);
 assert.equal(run('helmButton().textContent'),'Take second lane');
 run("flight.pos=laneRoutePort('Mainz Storage Facility').pos.slice();exitKesselLane();clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Approach landing ring');
 run(`const mark=obj(),frame=berthFrame(mark);
  flight.pos=V.add(frame.exit,V.mul(frame.axis,1700));manualFlight();updateKesselFlight(.1)`);
 assert.equal(run('helmButton().textContent'),'Approach landing ring');
 assert.match(run('brief()'),/1.7 km.*\[1\]/);
 run(`tapHelm();flight.pos=frame.exit.slice();
  flight.direction=[V.mul(frame.basis[0],-1),frame.basis[1],V.mul(frame.axis,-1)];
  updateKesselFlight(.1)`);
 assert.ok(run("helmButton().hidden&&brief().includes('Hold at the landing ring')"));
 run("s.forgeConvoy.heard.push('newPort','wetFarewell');updateForgeConvoy(s);clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Land on Juniper Rest');
 assert.match(run('brief()'),/green stairs/);
});

test('Juniper restores the old receiving marker as a port course and aligns through the ring',()=>{
 const run=visit(6);
 run(`const s=stateNow();s.phase='approach';s.route=2;selectExpedition();
  const coast=obj(),ring=berthFrame(coast),ahead=V.mul(ring.axis,-1);
  const legacy=expeditionMark('Juniper Rest receiving approach',ring.mouth);
  flight.pos=V.add(ring.exit,V.mul(ring.axis,1600));
  expeditionShip('marta').pos=V.add(flight.pos,[45,25,65]);
  const notices=[];notify=text=>notices.push(text);
  maneuver('goto',legacy);resume()`);
 assert.equal(run('notices.at(-1)'),'Flight log restored · Approaching Juniper Rest.');
 assert.ok(run("!radio?.line?.startsWith('Flight log restored')"));
 assert.ok(run("obj()===laneRoutePort('Holstein')&&flight.auto===obj().id&&flight.autoMode==='goto'"));
 assert.ok(run("dist(ring.mouth,[-8488,0,-30074])<1e-6&&dist(chartOrigin(coast),[-9515,0,-33063])<1e-6"));
 assert.ok(run("V.dot(V.sub(coast.pos,ring.mouth),ahead)>0&&V.len(V.cross(V.sub(coast.pos,ring.mouth),ahead))<coast.r"));
 run(`advanceUntil(()=>!flight.auto,24)`);
 assert.ok(run("juniperArrivalReady(obj())&&!flight.auto"));
 run("stateNow().forgeConvoy.heard.push('newPort','wetFarewell');updateForgeConvoy(stateNow());tapHelm()");
 assert.ok(run("mode==='approach'&&flight.sequence.kind==='dock'"));
 assert.match(run("assignmentText()"),/^Landing on Juniper Rest/);
 assert.doesNotMatch(run("assignmentText()"),/\[2\]/);
});

test('the terrace conversation restores at the pump, then sends Rook back to the concourse',()=>{
 const run=visit(7);
 assert.match(run('brief()'),/Climb the green stairs/);
 run("doAction('dock:kessel');nextPaper();resume()");
 assert.match(run('brief()'),/von Kessel at the pump/);
 run("for(let i=0;i<4;i++)nextPaper()");
 assert.match(run('brief()'),/next terrace/);
 run('nextPaper()');
 assert.match(run('brief()'),/Launch from Juniper Rest/);
});

for(const lost of [[],['press1','press3']]){
 test('the print room restores both sides of the tug order with '+lost.length+' missing',()=>{
  const run=visit(9);
  assert.match(run('brief()'),/Find the rebel print room/);
  run(`p.mission.kesselLost=${JSON.stringify(lost)};doAction('dock:kessel');nextPaper();nextPaper();resume()`);
  assert.equal(run('lastPortTab'),'kessel');
  assert.match(run('brief()'),lost.length?/2, 4.*Pass the search order/:/All five answered.*Send the tug/);
  run("nextPaper();resume();resume()");
  assert.ok(run("lastPortTab==='kessel'&&p.mission.kesselLine==='plot'"));
  assert.match(run('brief()'),/signed copy/);
  assert.equal(run('JSON.stringify(p.amberWatches.missing)'),lost.length?'[2,4]':'[]');
  assert.equal(run('p.log.filter(x=>x.includes("tug")).length'),1);
  run("stationPage('concourse');resume()");
  assert.ok(run("lastPortTab==='concourse'&&!p.kesselAtTable"));
  run("doAction('dock:kessel');for(let i=0;i<12&&p.mission.kesselLine!=='carbon';i++)nextPaper();resume()");
  assert.match(run("brief()"),/Return to the concourse with Anja/);
  run("nextPaper();resume()");
  assert.ok(run("p.kesselPlans==='Rook'&&!p.kesselAtTable"));
  assert.ok(run("p.log.some(line=>line.includes('Niko’s key')&&line.includes('Otto’s plans'))"));
  assert.match(run("brief()"),/Launch from Amber Rest/);
 });
}

test('the Night Ferry handover restores the signed plans and the unmade choice about Niko’s key',()=>{
 const run=visit(12);
 run(`p.kesselPlans='Rook';p.kesselShipTotal=p.kesselShipsDestroyed=6;p.kesselAnjaLost=true;
  p.mission.kesselLost=['anja'];p.mission.tidalBoarded=true;doAction('dock:kessel');
  for(let i=0;i<4;i++)nextPaper();resume()`);
 assert.match(run("brief()"),/Hand the plans to Hasumi/);
 run('nextPaper();resume()');
 assert.ok(run("p.kesselPlans==='Vigil'&&lastPortTab==='kessel'&&!p.amberKey"));
 assert.match(run("brief()"),/Niko’s key/);
 run("doAction('kessel:carry');resume()");
 assert.ok(run("p.amberKey==='aboard'&&p.mission.kesselLine==='reunion'"));
 assert.match(run("brief()"),/Ward and Orrel/);
 run("for(let i=0;i<18&&kesselRoom();i++)nextPaper()");
 assert.ok(run("!p.kesselAtTable&&!p.mission"));
});

test('Amber Rest changes the approach control to tracking and then docking',()=>{
 const run=visit(8);
 run("const s=stateNow(),r=s.amberDefense;clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Approach harbour');
 run(`const approach=helmButton().dataset.action;tapHelm();
  const base=laneRoutePort('Bruchsal Base');flight.pos=V.add(base.pos,[1800,0,0]);
  expeditionShip('otto').pos=V.add(flight.pos,[0,0,100]);
  updateAmberDefense(s);manualFlight();clearFlightTarget();doAction(approach)`);
 assert.ok(run("!flight.auto&&r.broken"));
 run('tapHelm()');
 assert.match(run('helmButton().textContent'),/^Track Directorate/);
 run('tapHelm()');
 assert.ok(run("flight.autoMode==='track'&&helmButton().hidden"));
 run("s.lost.push('assault0','assault1','press2');updateAmberDefense(s)");
 assert.match(run('brief()'),/6 km.*2 of 10/);
 run("s.lost.push('assault2','assault3','assault4',...Array.from({length:5},(_,i)=>'reserve'+i));updateAmberDefense(s);clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Dock at Amber Rest');
 assert.match(run('brief()'),/\[N\] → \[2\].*Anja/);
});

test('the mine lights leave formation alone and the tractor works before the first prototype falls',()=>{
 const run=visit(10);
 run(`const s=stateNow();updateKesselFlight(.05);kesselPhase('inbound')`);
 assert.ok(run("helmButton().hidden&&brief().includes('stay with Otto')"));
 run("manualFlight();clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Approach light 1');
 run("tapHelm();resume()");
 assert.ok(run("getE(flight.auto)?.forgeMark===0&&helmButton().hidden"));
 run(`manualFlight();kesselPhase('attack');const pilot=expeditionShip('rebel2');
  pilot.pos=V.add(flight.pos,[60,0,80]);releasePressPod(pilot)`);
 assert.match(run("brief()"),/Tractor.*1 adrift.*90 s/);
 assert.match(run("helmButton().textContent"),/Tractor all.*Voigt/);
 run("const firstTow=helmButton().dataset.action;tapHelm();doAction(firstTow)");
 assert.ok(run("yardPodReadings()[0].tow&&!stateNow().forgeSortie.firstSlip"));
 run("clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Track prototype');
 run("kesselPhase('outbound');clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Approach light 1');
 run("stateNow().forgeSortie.exitSurveyed=true");
 assert.ok(run("helmButton().hidden&&brief().includes('Hold at the last light')"));
 run("kesselPhase('open');clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Cross to Tidehaven');
 run("stateNow().forgeSortie.waiting=true");
 assert.ok(run("helmButton().hidden&&brief().includes('Hold for Otto')"));
});

test('Otto gets the first berth and a queued landing consumes the Night Ferry control',()=>{
 const run=visit(11);
 run("const s=stateNow();s.tidalFlight.clock=10;kesselPhase('reveal')");
 assert.ok(run("helmButton().hidden"));
 run("kesselPhase('berth');clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Land on Night Ferry');
 run("flight.pos=berthFrame(kesselBerth()).mouth.slice();tapHelm();resume()");
 assert.ok(run("helmButton().hidden&&brief().includes('Landing queued')"));
});

test('taking time to refit leaves a way back to Orrel before the rescue',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'Texas',port:ferryName,ferryCrossed:true,
  campaignPorts:[{name:ferryName,system:'Texas',type:'station',carrier:true,owner:'The Order'}]});
  spawnLocal();stationPage('concourse')`);
 assert.match(run("brief()"),/Speak to Orrel/);
 run("doAction('dock:president')");
 assert.match(run("brief()"),/prison infirmary/);
 run("for(let i=0;i<10;i++)doAction('president:next');resume()");
 assert.match(run("brief()"),/Let me refit first/);
 run("doAction('president:later');resume()");
 assert.match(run("brief()"),/Speak to Orrel/);
 run("doAction('dock:president');doAction('president:sign');resume()");
 assert.match(run("brief()"),/Return to the concourse/);
 run("doAction('president:next');resume()");
 assert.match(run("brief()"),/Launch from Night Ferry/);
});

test('Tidehaven restores the timed passage through the second aperture',()=>{
 const run=visit(10);
 run(`const s=stateNow(),hole=forgeEscapeHole();s.forgeSortie.launched=true;kesselPhase('open');
   flight.pos=V.add(hole.pos,[0,80,0]);expeditionShip('otto').pos=V.add(hole.pos,[100,50,80]);
   clearFlightTarget();tapHelm();tapHelm();advanceUntil(()=>!!transit,12);advanceUntil(()=>false,.7);
   const speed=flight.speed;resume()`);
 assert.ok(run("transit?.age===.7&&transit.e===forgeEscapeHole()&&transit.e.portalIndex===1&&transit.gate===transit.e.id"));
 assert.ok(run("Math.abs(flight.speed-speed)<.001&&helmButton().hidden"));
 assert.match(run("brief()"),/Crossing to Tidehaven/);
 run("advanceUntil(()=>!transit,20)");
 assert.ok(run("p.system==='Hamburg'&&stateNow().leg==='kesselFerry'"));
});

function screenFlight(){
 const run=visit(2);
 run(`const lead9=()=>expeditionShip('hasumi'),cruiser9=()=>expeditionShip('line2');
 const separate9=d=>{flight.pos=V.add(lead9().pos,[d,0,0]);updateVeilFleet(stateNow(),.05)};
 const battle9=stateNow(),fleet9=battle9.veilFleet;
 flight.pos=veilBattle.slice();lead9().pos=flight.pos.slice();
 fleet9.heard.push('veilStrike');updateVeilFleet(battle9,.05);clearFlightTarget();`);
 return run;
}

test('Veil Orders follow the chosen screen target through losses, active tracking and reload',()=>{
 const run=screenFlight();
 assert.match(run('brief()'),/Hasumi 0 m \/ 6 km.*\[N\] to select/);
 run("tapHelm();const oldTrack=helmButton().dataset.action;focusId=cruiser9().id;updateVeilFleet(battle9,.05);doAction(oldTrack)");
 assert.ok(run("!flight.auto&&obj()===cruiser9()"));
 assert.match(run('helmButton().textContent'),/Track IDS Salter/);
 run("const track=helmButton().dataset.action;tapHelm();doAction(track);resume()");
 assert.ok(run("flight.auto===cruiser9().id&&flight.autoMode==='track'&&target()===cruiser9()&&obj()===target()&&helmButton().hidden"));
 run("hurt(expeditionShip('picket0'),1e5);updateVeilFleet(stateNow(),.05)");
 assert.ok(run("obj()===cruiser9()&&target()===obj()"));
 assert.match(run('brief()'),/1\/8 fighters/);
 run("hurt(cruiser9(),1e6);updateVeilFleet(stateNow(),.05);doAction(track)");
 assert.ok(run("obj().veilPicket==='screen'&&obj()===target()"));
 assert.match(run('brief()'),/1\/4 cruisers/);
});

test('the return course takes precedence at 4.2 km and stays available until safely back in cover',()=>{
 const run=screenFlight();
 run("tapHelm();const old=helmButton().dataset.action;separate9(4199)");
 assert.equal(run("!!fleet9.rejoin"),false);
 run('separate9(4200);doAction(old)');
 assert.ok(run("obj()===lead9()&&!flight.auto"));
 assert.match(run('brief()'),/Return to Hasumi.*4.2 km.*\[N\] → \[3\]/);
 run("tapHelm()");
 assert.equal(run('helmButton().textContent'),'Rejoin Hasumi');
 run("const join9=helmButton().dataset.action;tapHelm();resume();doAction(join9)");
 assert.ok(run("obj()===lead9()&&flight.auto===lead9().id&&flight.autoMode==='formation'&&helmButton().hidden"));
 assert.match(run("brief()"),/Closing in formation/);
 run("separate9(3200);focusId=cruiser9().id;resume()");
 assert.ok(run("obj()===lead9()&&flight.auto===lead9().id&&target()===cruiser9()"));
 run('separate9(3000);doAction(join9)');
 assert.ok(run("!stateNow().veilFleet.rejoin&&obj()===cruiser9()&&flight.auto===lead9().id"));
 assert.match(run("brief()"),/Break the screen/);
});

test('a broken screen releases the return order and exposes the solo passage window',()=>{
 const run=screenFlight();
 run("separate9(4300);const staleReturn=helmButton().dataset.action;hurt(expeditionShip('line1'),1e6);updateVeilFleet(battle9,6.1);doAction(staleReturn)");
 assert.ok(run("!fleet9.rejoin&&fleet9.recalled&&obj()===kesselPortal()&&!flight.auto"));
 run(`const pursuer=cruiser9();pursuer.pos=V.add(flight.pos,[0,0,300]);focusId=pursuer.id;
  flight.lastHit=simTime;helmButton()`);
 assert.ok(run('radioThreat(pursuer)'));
 assert.match(run('currentTask().action.press'),/^kesselhelm:KeyN\//);
 run('tapHelm();helmButton()');
 assert.match(run('currentTask().action.press'),/^kesselhelm:F3\//);
 run("fleet9.heard.push('border');updateVeilFleet(battle9,1)");
 assert.match(run('brief()'),/Passage closes in 124 s/);
 run('resume()');
 assert.match(run('brief()'),/Passage closes in 124 s/);
});

test('Directorate pairs split shield stripping and longer-range fire across real, damageable hardpoints',()=>{
 const run=screenFlight();
 run(`const fit9=role=>scanWeaponRows(expeditionShip(role)).slice(0,3).map(g=>g.name).join('/');
 const interceptor=expeditionShip('picket0'),enemyMounts=npcWeaponMounts(interceptor);
 const nose=[0,0,1];lead9().pos=V.add(flight.pos,[180,0,0]);
 Object.assign(interceptor,{yaw:0,pitch:0,roll:0,pos:V.add(flight.pos,[0,0,-180])});
 flight.vel=[0,0,0];const initialShield=p.shield;
 for(let i=0;i<10;i++)updateNpcEquipment(interceptor,nose,.05,flight);
 fireNpcGuns(interceptor,nose,null,false,flight.pos,.05);`);
 assert.equal(run("fit9('picket0')"),'Ionshear IV/Ionshear IV/Violet Lance IV');
 assert.equal(run("fit9('picket1')"),'Violet Lance IV/Ionshear IV/Longwatch Lance');
 assert.ok(run("!expeditionShip('line0').gunLoadout&&!expeditionShip('serpent1').gunLoadout"));
 assert.ok(run("enemyMounts.every(m=>U.guns[m.index].tier<=npcHullSpec(interceptor).weaponClass)"));
 assert.ok(run("beamShots.filter(b=>b.source===interceptor.id).length===3&&interceptor.weaponBank.energy<100&&p.shield<initialShield"));
 run(`const left9=interceptor.weaponBank.energy;interceptor.shield=0;
 hitNpcFitting(interceptor,enemyMounts[0],1e6,interceptor.pos,true);
 hurt(expeditionShip('line0'),1e6);updateVeilFleet(battle9,.05);resume();`);
 assert.equal(run("fit9('reserve0/1')"),'Ionshear IV/Ionshear IV/Violet Lance IV');
 assert.ok(run("expeditionShip('picket0').weaponBank.energy===left9&&scanWeaponRows(expeditionShip('picket0'))[0].condition===0"));
 assert.ok(run("!npcWeaponMounts(expeditionShip('picket0')).some(m=>m.key==='0')"));
});

test('Amber Rest assigns the new guns to both attacking waves and leaves ongoing legacy fights alone',()=>{
 for(const legacy of [false,true]){
  const run=visit(8);
  run(`const s=stateNow(),r=s.amberDefense;
   if(${legacy})delete r.pairedGuns;
   const base=laneRoutePort('Bruchsal Base');flight.pos=V.add(base.pos,[1800,0,0]);
   expeditionShip('otto').pos=V.add(flight.pos,[0,0,100]);updateAmberDefense(s);
   hurt(expeditionShip('assault2'),1e6);hurt(expeditionShip('assault3'),1e6);updateAmberDefense(s);resume();
   const first9=role=>scanWeaponRows(expeditionShip(role))[0].name;`);
  assert.equal(run("first9('assault0')"),legacy?'Long Draw Mk I':'Ionshear IV');
  assert.equal(run("first9('reserve1')"),legacy?'Long Draw Mk I':'Violet Lance IV');
  assert.equal(run("first9('press1')"),'Kiln Edge Mk II');
 }
});

test('a log diversion follows one Press pod until tractor range and leaves the escape course intact',()=>{
 const run=visit(10);
 run(`const s=stateNow();updateKesselFlight(.05);kesselPhase('attack');manualFlight();
  const pilot=expeditionShip('rebel3');
  pilot.pos=V.add(tractorOrigin(),[2200,-pilot.r-8,0]);releasePressPod(pilot);
  kesselPhase('outbound');const pod9=()=>world.find(e=>!e.dead&&e.yardPatient==='Brand');
  const lamp9=obj().name;openPage('log')`);
 assert.ok(run(`ui.innerHTML.includes('data-action="goto:'+pod9().id+'"')`));
 assert.match(run('ui.innerHTML'),/Fly to pod/);
 run("doAction('goto:'+pod9().id);resume()");
 assert.ok(run("target()===pod9()&&getE(flight.auto)===pod9()&&helmButton().hidden"));
 assert.match(run("brief()"),/Brand.*90 s air.*Closing to 1.5 km/);
 run('keyFlight("Escape",{})');
 assert.equal(run('helmButton().textContent'),'Approach Brand');
 run("const old=helmButton().dataset.action;tapHelm();doAction(old)");
 assert.ok(run("getE(flight.auto)===pod9()"));
 run('flight.pos=V.add(pod9().pos,[0,0,480]);manualFlight();doAction(old)');
 assert.ok(run("!flight.auto&&!pod9().tractor"));
 assert.match(run('helmButton().textContent'),/Tractor all · Brand/);
 run('tapHelm();updateSalvageTractor(.2,true);updateYardPods(.2,false)');
 assert.ok(run("pod9().tractor&&helmButton().hidden"));
 run('updateSalvageTractor(2,true);updateYardPods(2,false);keyFlight("KeyN",{})');
 assert.ok(run("!pod9()&&obj().name===lamp9&&target()===obj()"));
 assert.match(run('helmButton().textContent'),/Approach light 1/);
});

test('all five Press pilots can sign at Night Ferry without reporting Riveter safe',()=>{
 const run=visit(12);
 run('p.amberWatches={missing:[4],aboard:[2,3,4,0,1]}');
 assert.equal(run("nightFerryRegister().split('Sick bay').length-1"),5);
 assert.match(run('nightFerryRegister()'),/sixth line for Anja/);
 assert.match(run('pressWire()'),/5 pods.*calls about Riveter\./);
 assert.doesNotMatch(run('nightFerryRegister()'),/No reply/);
});

test('the clearing waits for Hasumi without repeatedly offering an arrival that already finished',()=>{
 const run=visit(2);
 run(`const mission=stateNow(),fleet=mission.veilFleet;
  flight.pos=V.add(veilBattle,[0,0,79]);flight.auto=null;fleet.sighted=true;
  clearFlightTarget();`);
 assert.match(run('brief()'),/Hold at the clearing.*Hasumi/);
 assert.ok(run('!kesselHelmControl()'));
 run('flight.pos=V.add(veilBattle,[0,0,650])');
 assert.ok(run('kesselHelmControl()'));
 run("flight.pos=veilBattle.slice();expeditionShip('hasumi').pos=V.add(veilBattle,[60,40,50]);fleet.heard.push('veilStrike');updateVeilFleet(mission,.05)");
 assert.match(run('brief()'),/Break the screen/);
 assert.ok(run('kesselHelmControl()'));
});

test('Veil hull reflections follow both suns and remain finite at their centres',()=>{
 const run=visit(2);
 assert.ok(run(`veil13Lighting.sample(veilBattle).rays.every(({axis,rgb},i)=>
  Math.abs(V.dot(axis,V.sub(veilSuns[i].pos,veilBattle))-dist(veilSuns[i].pos,veilBattle))<1e-6 &&
  rgb.every(c=>c>0&&c<=1) && (i===0?rgb[0]>rgb[2]:rgb[2]>rgb[0]))`));
 assert.ok(run(`veilSuns.every(s=>veil13Lighting.sample(s.pos).rays.every(
  ({axis,rgb})=>[...axis,...rgb].every(Number.isFinite)))`));
 assert.ok(run('veil13Lighting.sample([200000,0,0]).rays.every(r=>V.len(r.rgb)===0)'));
});
