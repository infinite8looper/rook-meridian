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
  assert.equal(run('helmButton().textContent'),promise==='warn'?'Warn the crew':'Read time clock');
  run('const first=helmButton().dataset.action;tapHelm();doAction(first)');
  assert.ok(run('!p.mission.yardWatchConfirmed'));
  if(promise==='warn'){
   assert.ok(run("helmButton().hidden&&brief().includes('Warning in progress')"));
   run("updateYardFlight(watchPulse+watchGap+.1);doAction(first)");
   assert.ok(run('p.mission.yardWatchConfirmed'));
  }else{
   assert.match(run('brief()'),/radiator/);
   run("nearWatch(140);clearFlightTarget();tapHelm()");
   assert.equal(run('helmButton().textContent'),'Sweep radiator');
   run('tapHelm()');
  }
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
 assert.ok(run("!helmButton().hidden&&brief().includes('receiving mast')"));
 run('tapHelm();tapHelm()');
 assert.ok(run("flight.auto===yardShip('heron').id&&flight.autoMode==='formation'&&helmButton().hidden"));
 run("flight.pos=V.add(port.pos,[0,0,1900]);updateYardFlight(.1);clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Dock at Brass Spire');
 run("tapHelm()");
 assert.ok(run("flight.auto===port.id&&flight.autoMode==='dock'&&helmButton().hidden"));
});

test('the service hall shields the far side and Orders sends a rescue beam only to the two workers',()=>{
 const run=yardPilot(2);
 run(`p.yardPromise='roll';
  flight.pos=[-35053.66,61.98,-25950.96];
  yardShip('onda').pos=V.add(heronCradle,[900,30,60]);
  s.heartwaterFlight.heard.push('harbourOrder','veilGuns');updateYardFlight(.1);
  signalYardWatch(yardObjective());signalYardWatch(yardObjective());`);
 assert.ok(run("behindHeartwaterYard(yardShip('battery0'))&&!behindHeartwaterYard(yardShip('battery1'))"));
 assert.equal(run('obj()?.expeditionRole'),'battery1');
 run("hurt(yardShip('battery1'),5000);updateYardFlight(.1)");
 assert.match(run("brief()"),/blocks the marked battery.*1 yard battery left ·/);
 run("const extra=add('salvage','Spare cargo',V.add(flight.pos,[0,0,40]),{good:U.goods[0].name,r:3,scale:1})");
 assert.equal(run('helmButton().textContent'),'Rescue both workers');
 run('const rescueButton=helmButton().dataset.action;tapHelm();doAction(rescueButton)');
 assert.ok(run("!extra.tractor&&yardPodReadings().every(q=>q.tow==='locking')&&helmButton().hidden"));
 run("resume();advanceUntil(()=>p.mission.yardPatients.every(w=>w.state==='aboard'),8)");
 assert.equal(run('yardRollCall()'),'bothSafe');
 run('flight.pos[1]+=600');
 assert.doesNotMatch(run('brief()'),/blocks the marked battery/);
});

test('F4 releases the convoy on the first pursuit mark, before the attacker decloaks',()=>{
 const run=yardPilot(3);
 run(`focusId=yardShip('heron').id;keyFlight('F4',{});
  r.contacts=[V.add(flight.pos,[0,0,1800])];yardCheckpoint('intercept');
  const mark=target(),wing=()=>pilotControlState('wing',target(),currentManeuver());`);
 assert.ok(run("mark.heronPursuer&&mark.cloak===1&&!canTrackContact(mark)&&wing().selected&&wing().available"));
 assert.match(run('brief()'),/Break formation .F4./);
 run("keyFlight('F4',{})");
 assert.ok(run("!flight.auto&&target()===mark&&!wing().selected&&!wing().available"));
 run("mark.cloak=0;keyFlight('F2',{})");
 assert.ok(run("flight.auto===mark.id&&flight.autoMode==='track'"));
});

test('the escort button releases formation at interception and rejoins the freighter after pursuit',()=>{
 const run=yardPilot(3);
 run("clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Join Glass Heron');
 run("const wingAction=helmButton().dataset.action;tapHelm();s.phase='intercept';doAction(wingAction)");
 assert.equal(run('helmButton().textContent'),'Break formation');
 run("tapHelm()");
 assert.ok(run("!flight.auto&&brief().includes('Track (F2)')"));
 run("s.phase='run';selectExpedition();tapHelm();tapHelm()");
 assert.ok(run("flight.autoMode==='formation'&&flight.auto===yardShip('heron').id"));
});

for(const decision of ['lend','copy']){
 test('the debrief, evidence and chart survive a return to Brass Spire after '+decision,()=>{
  const run=wagerVisit();
  run(`p=newPilot('classic');Object.assign(p,{chapter:7,system:'Chugoku',port:'Kyoto Base',yardPromise:'roll',brassSpireSurvey:true,credits:17280,
   mission:{source:'story',index:7,step:5,n:0,system:'Chugoku',yardRevision:2,spireSettlement:true,balancePaid:10000,legacyReward:13200,
    yardPatients:[{name:'Masu',state:'aboard'},{name:'Iri',state:'aboard'}]}});
   spawnLocal();stationPage('concourse');
   const nextIn=(room,n)=>{for(let i=0;i<n;i++)doAction(room+':next')}`);
  assert.match(run('brief()'),/Go down to the cargo hold/);
  run("doAction('dock:yard');nextIn('yard',5)");
  assert.match(run('brief()'),/Read the back/);
  run("doAction('yard:tag');resume();doAction('dock:yard')");
  assert.match(run('brief()'),/outbound berth/);
  run("nextIn('yard',5)");
  assert.match(run('brief()'),/protect the worker/);
  run(`doAction('yard:${decision}');nextIn('yard',2);resume();resume()`);
  assert.equal(run("p.credits"),20480);
  assert.equal(run("p.yardSlip"),decision);
  assert.match(run('brief()'),/30,?000 cr more.*rank 16/);
  run("p.credits+=30000;pilotRank();resume()");
  assert.match(run('brief()'),/Speak to Onda in private/);
  run("doAction('dock:arch');nextIn('arch',1)");
  assert.match(run('brief()'),decision==='lend'?/signed inspection slip/:/anonymous berth code/);
  run("nextIn('arch',4);doAction('arch:later');resume()");
  assert.match(run("brief()"),/holding your chart/);
  run("doAction('dock:arch');nextIn('arch',2);doAction('arch:sign');nextIn('arch',3)");
  assert.match(run('brief()'),/Read the chart/);
  run("doAction('arch:trace');doAction('arch:copy');resume();doAction('dock:arch')");
  assert.match(run("brief()"),/Bearing copied/);
  assert.ok(run("p.notebook[ondaBookKey].ondaChart.length===2"));
 });
}

for(const [leg,start,place] of [[1,'updateSerpentFlight(s)','Slate Landing launch'],
 [2,'updateHeartwaterRaid(s,.1)','old freight hole'],
 [2,"s.heartwaterFlight.heard.push('veilGuns');updateHeartwaterRaid(s,.1)",'yard roll call']]){
 test('the loss page names the free retry at '+place,()=>{
  const run=yardPilot(leg);
  run(start+";const funds=p.credits;p.hull=0;mode='dead';deathPage()");
  assert.match(run('ui.innerHTML'),new RegExp('Retry from '+place));
  assert.doesNotMatch(run('ui.innerHTML'),/250 cr|retrygallery/);
  run("doAction('respawn')");
  assert.ok(run("mode==='flight'&&p.hull>0&&p.credits===funds"));
 });
}

function watchPilot(){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:7,system:'Chugoku',port:null,
  mission:{source:'story',index:7,step:4,n:0,system:'Chugoku',yardRevision:2}});
  spawnLocal(false,{e:{kind:'hole',portalIndex:0},previous:'Honshu',axis:[0,0,1]});enterFlight();
  const leader=()=>yardShip('heron'),arrival=()=>expeditionState().spireArrival;
  const shipCourse=()=>V.basis(leader().yaw,leader().pitch,leader().roll);
  const leadForward=()=>V.dot(shipCourse()[2],V.unit(V.sub(spireMooring,leader().pos)));`);
 return run;
}

test('the untouched western exit coasts to a hold with all three flashes ahead and the freighter facing its berth',()=>{
 const run=watchPilot();
 run(`const initial=flight.pos.slice(),light=[];
 let bright=false,closest=Infinity;
 for(let i=0;i<1600&&!arrival().inbound;i++){
  updateFlight(1/30);
  for(const e of expeditionShips())closest=Math.min(closest,dist(e.pos,flight.pos));
  if(leader().signalFlash&&!bright){
   const delta=V.sub(leader().pos,flight.pos);
   light.push([V.dot(flight.direction[2],V.unit(delta)),V.len(delta),flight.speed,leadForward(),simTime]);
  }
  bright=leader().signalFlash;
 }`);
 assert.ok(run('arrival().inbound&&closest>60&&dist(initial,flight.pos)>1&&dist(initial,flight.pos)<60'));
 assert.equal(run('light.length'),3);
 assert.ok(run('light.every(([dot,d,v,heading],i)=>dot>.95&&d>140&&d<240&&v<1&&heading>.99999&&Math.abs(light[0][4]+i*.75-light[i][4])<.04)'));
});

test('the port signal uses the physical lamp on the same hull that collides and docks',()=>{
 const run=watchPilot();
 run(`const e=leader(),hull=vesselHullMesh(e),glints=[];
 arrival().signalAge=.1;moveSpireWing(e,expeditionState(),.01);
 const view={cam:{eye:flight.pos},cache:new Map(),mesh(k,f){if(!this.cache.has(k))this.cache.set(k,{m:f()})},
  glow(point,color){if(color==='#fff2ca')glints.push(point)}};
 drawShip(43,e.pos,e.scale,shipCourse(),null,0,view,false,e.signalFlash,0,null,null,0,e);
 const lamps=hullSignalSockets(hull),portLamp=lamps.find(l=>l.side<0);
 const contact=mountToWorld(portLamp.pos,e.pos,shipCourse(),e.scale);`);
 assert.ok(run("view.cache.get('glass-heron')?.m===hull&&hull===vesselHullMesh({model:43,spireFreighter:true})"));
 assert.ok(run('hull!==vesselHullMesh({model:43})&&hull.p.length>Models.ship(43).p.length'));
 assert.ok(run('hull.p.every(Number.isFinite)&&hull.n.every(Number.isFinite)&&hull.c.every(Number.isFinite)'));
 assert.ok(run('lamps.length===2&&glints.length===1&&dist(glints[0],contact)<1e-6'));
});

test('manual throttle survives the watch and Continue retains the two ships and lamp timing',()=>{
 const run=watchPilot();
 run(`flight.throttle=.32;
 for(let n=0;n<20;n++)updateFlight(.05);
 const speed=flight.speed,where=leader().pos.slice(),pilot=flight.pos.slice();
 arrival().signalAge=.84;resume();`);
 assert.ok(run('speed>10&&dist(leader().pos,where)<.001&&dist(flight.pos,pilot)<.001&&arrival().signalAge===.84'));
});
