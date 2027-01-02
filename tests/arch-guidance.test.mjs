import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function archPilot(step){
 const run=wagerVisit(),system=step===1?'Chugoku':'Tohoku';
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'${system}',port:null,brassSpireSurvey:true,silentArchSurvey:true,
   mission:{source:'story',index:8,system:'${system}',step:${step},n:0,archRevision:2,cedarVisit:true}});
   spawnLocal();enterFlight();const s=expeditionState(),r=s.archDeparture||s.cedarEscort,hole=archPortal();`);
 return run;
}

for(const [step,destination,title] of [[1,'Tohoku','Silent Arch'],[4,'Chugoku','Brass Spire']]){
 test('a pilot in the passage to '+title+' stays in transit on reload',()=>{
  const run=archPilot(step);
  run(`s.phase='open';r.marked=true;
   for(const e of expeditionShips())if(e.cedarPilot||e.expeditionRole==='onda')e.pos=V.add(hole.pos,[0,100,0]);
   flight.pos=V.add(hole.pos,[0,0,90]);selectExpedition();interact(hole,true);advanceUntil(()=>false,.7);`);
  assert.ok(run("transit?.hole&&transit.age===.7"));
  run("const speedAtSave=flight.speed;resume()");
  assert.ok(run("transit?.hole&&transit.age===.7&&transit.e===archPortal()&&transit.gate===archPortal().id"));
  assert.ok(run("Math.abs(speedAtSave-flight.speed)<.001&&helmButton().hidden"));
  assert.match(run("brief()"),new RegExp("Crossing to "+title));
  run("advanceUntil(()=>!transit,60)");
  assert.equal(run("p.system"),destination);
  assert.equal(run("p.mission.step"),step+1);
 });
}

test('Onda marks the eastern channel and a waiting pilot can release or resume the order',()=>{
 const run=archPilot(1);
 assert.ok(run("helmButton().hidden&&brief().includes('Wait for the eastern bearing')"));
 run("r.heard.push('archPassage');updateArchDeparture(s);clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Cross to Silent Arch');
 run("tapHelm()");
 assert.ok(run("flight.auto===hole.id&&brief().includes('Approaching')"));
 run("flight.pos=V.add(hole.pos,[0,100,0]);holdArchDeparture(hole);resume()");
 assert.ok(run("helmButton().hidden&&brief().includes('Jump queued')"));
 run("keyFlight('Escape',{})");
 assert.ok(run("!helmButton().hidden&&!expeditionState().archDeparture.waiting"));
});

test('a tap meant for the western passage cannot steer away from Kade’s distress call',()=>{
 const run=archPilot(4);
 run("archPhase('west');selectExpedition();const oldOrder=helmButton().dataset.action;tapHelm()");
 assert.ok(run("flight.auto===hole.id&&flight.autoMode==='dock'"));
 run("flight.pos=V.add(hole.pos,[15000,0,0]);updateCedarEscort(s);doAction(oldOrder)");
 assert.ok(run("s.phase==='contact'&&!flight.auto&&helmButton().hidden"));
 assert.ok(run("target()===expeditionShip('kade')&&obj()===target()"));
 assert.match(run("brief()"),/Hold for Kade.*steady landing light/);
 run("r.heard.push('cedarMyLight');updateCedarEscort(s);clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),"Approach Kade");
 run("tapHelm()");
 assert.ok(run("flight.auto===expeditionShip('kade').id&&flight.autoMode==='goto'"));
 run(`manualFlight();const lead=expeditionShip('kade');
     flight.pos=V.add(lead.pos,[0,2490,0]);updateCedarEscort(s);clearFlightTarget();tapHelm()`);
 assert.ok(run("s.phase==='rescue'&&target()===obj()&&obj().cedarHunter"));
 assert.match(run("brief()"),/6 ships remaining.*Close on target · \[1\]/);
 assert.equal(run("helmButton().textContent"),"Close on pursuer");
 run("const closeOn=helmButton().dataset.action;tapHelm()");
 assert.ok(run("flight.auto===obj().id&&helmButton().hidden"));
 run("flight.pos=V.add(obj().pos,[30,0,0]);prefs.assist=true");
 assert.match(run("brief()"),/In range.*Hold \[J\]/);
 run("prefs.assist=false");
 assert.match(run("brief()"),/In range.*lead marker/);
 run("prefs.assist=true");
 run("manualFlight();flight.pos=V.add(obj().pos,[30,0,0]);doAction(closeOn)");
 assert.ok(run("!flight.auto&&helmButton().hidden&&!brief().includes('[1]')"));
 assert.match(run("brief()"),/In range.*fire/);
 run("clearFlightTarget()");
 assert.match(run("brief()"),/Select the marked ship · \[N\]/);
 run(`const first=obj(),other=archActors('directorate').find(e=>e!==first);
  focusId=other.id;updateCedarEscort(s);selectExpedition();doAction(closeOn)`);
 assert.ok(run("obj()===other&&target()===other&&!flight.auto"));
 run("tapHelm()");
 assert.match(run("brief()"),/Closing on target/);
 assert.ok(run("flight.auto===other.id&&helmButton().hidden"));
 run("other.dead=true;archCasualty(other)");
 assert.ok(run("target()===first&&obj()===first"));
 assert.match(run("brief()"),/5 ships remaining.*In range/);
});

test('the ore lift, patrol recall and formation controls follow the live objective',()=>{
 const run=archPilot(2);
 assert.ok(run("helmButton().hidden&&brief().includes('Wait for the bearing')"));
 run("const lift=laneRoutePort('Ryuku Base'),wing=s.silverFlight;flight.pos=V.add(lift.pos,[0,8100,0]);wing.heard.push('silverBearing');updateSilverApproach(s,.1);tapHelm();tapHelm()");
 assert.ok(run("flight.auto===lift.id&&flight.autoMode==='goto'"));
 run("manualFlight();flight.pos=V.add(lift.pos,[0,1100,0]);updateSilverApproach(s,.1)");
 assert.ok(run("helmButton().hidden&&brief().includes('lift desk')"));
 run("wing.heard.push('silverChart');updateSilverApproach(s,.1);tapHelm();tapHelm()");
 assert.ok(run("flight.auto===archPort().id&&flight.autoMode==='goto'"));
 run(`flight.pos=V.add(archPort().pos,[-14749,0,0]);updateArchFlight(.1);
  const leader=expeditionShip('onda');leader.pos=V.add(flight.pos,[3200,0,0]);updateSilverBattle(s,.1)`);
 assert.ok(run("obj()===leader&&brief().includes('close to 2.5 km')"));
 run("tapHelm();tapHelm()");
 assert.ok(run("flight.auto===leader.id&&flight.autoMode==='formation'"));
 run("leader.pos=V.add(flight.pos,[2100,0,0]);updateSilverBattle(s,.1)");
 assert.ok(run("archActors('advance').includes(obj())&&brief().includes('Stay within 3 km')"));
 run("leader.pos=V.add(flight.pos,[22,0,0])");
 assert.match(run('brief()'),/22 m to Onda/);
});

test('distant Cedar batteries stay on sensors but resolve separately on the HUD only on lock, orders or approach',()=>{
 const run=archPilot(2);
 run(`const feed=expeditionShip('feed0'),guard=expeditionShip('capital');
  flight.pos=V.add(archPort().pos,[0,0,21000]);`);
 assert.ok(run('[feed,guard].every(e=>sensorVisible(e)&&distantCedarGuard(e,false)&&!distantCedarGuard(e,true))'));
 assert.ok(run('!distantCedarGuard(archPort(),false)&&!distantCedarGuard(expeditionShip("onda"),false)'));
 run('flight.pos=V.add(feed.pos,[0,0,1200])');
 assert.ok(run('!distantCedarGuard(feed,false)'));
});

test('the recorder offers the actual lift and regroup saves without nesting or charging recovery',()=>{
 const run=archPilot(2);
 run(`const atLift=laneRoutePort('Ryuku Base'),wing=s.silverFlight;
  flight.pos=V.add(atLift.pos,[0,1100,0]);wing.heard.push('silverBearing','silverChart');updateSilverApproach(s,.1);
  const lose=()=>{p.hull=0;mode='dead';deathPage()};
  const balance=p.credits;lose()`);
 assert.match(run('ui.innerHTML'),/Retry from Silver Spire ore lift/);
 assert.doesNotMatch(run('ui.innerHTML'),/Recover ship|retrygallery/);
 run(`doAction('respawn');
   flight.pos=V.add(archPort().pos,[-14749,0,0]);updateArchFlight(.1);
   for(const e of archActors('advance'))hurt(e,9999,9999,'pulse',false);
   p.bots=2;p.bats=1;p.credits+=550;updateArchFlight(.1);
   const stateNow=()=>expeditionState();resume()`);
 assert.ok(run("stateNow().phase==='ridge'&&stateNow().galleryRecord&&stateNow().silverCheckpoint"));
 assert.ok(run("!stateNow().galleryRecord.pilot.mission.expeditionState.silverCheckpoint"));
 run("p.bots=0;p.bats=0;p.credits=0;doAction('retrygallery')");
 assert.equal(run('p.credits'),0);
 run('lose()');
 assert.match(run('ui.innerHTML'),/Nanobots 2 · Shield batteries 1.*Retry from Cedar Spire formation.*Retry from Silver Spire ore lift/);
 for(let i=0;i<2;i++){
  run("doAction('retrygallery')");
  assert.ok(run("mode==='flight'&&stateNow().phase==='ridge'&&!archActors('advance').length&&getE(flight.auto)===expeditionShip('onda')"));
  assert.ok(run("!stateNow().sphereRecord&&p.bots===2&&p.bats===1&&p.credits===balance+550"));
  run("resume();lose()");
 }
 run("doAction('respawn')");
 assert.ok(run("mode==='flight'&&stateNow().phase==='approach'&&!stateNow().galleryRecord&&p.credits===balance"));
});

test('leaving the gallery has its own retry without the ore lift or a fee',()=>{
 const run=archPilot(4);
 run("updateCedarEscort(s);const funds=p.credits;p.hull=0;mode='dead';deathPage()");
 assert.match(run('ui.innerHTML'),/Retry from gallery escape/);
 assert.doesNotMatch(run('ui.innerHTML'),/250 cr|retrygallery|ore lift/);
 run("doAction('respawn')");
 assert.ok(run("mode==='flight'&&p.hull>0&&p.credits===funds&&expeditionLeg()==='archEscape'"));
});

test('the gallery marker picks an exposed generator and respects the plotted bore',()=>{
 const run=archPilot(2);
 // Two positions sampled at the formation break and the upper light.
 run(`p.retreatSurvey=1;spawnLocal();enterFlight();const port=archPort();
  flight.pos=[-42525.10,1978.75,16407.61];archPhase('siege');
  const east=expeditionShip('feed1'),south=expeditionShip('feed3')`);
 assert.ok(run("port.cedarRetreat&&dist(flight.pos,south.pos)<dist(flight.pos,east.pos)"));
 assert.ok(run("galleryFeedHidden(port,south)&&!galleryFeedHidden(port,east)&&obj()===east"));
 run("objectiveId=focusId=south.id");
 assert.match(run("brief()"),/Rock blocks/);
 run("tapHelm()");
 assert.ok(run("obj()===east&&target()===east"));
 run("tapHelm()");
 assert.ok(run("flight.auto===east.id&&flight.autoMode==='goto'"));
 run("doAction('archroute');keyFlight('KeyN',{})");
 assert.ok(run("target().archRoute&&helmButton().hidden"));
 run("doAction('archroute');flight.pos=[-38315.33,2805.35,20706.03];keyFlight('KeyN',{})");
 assert.ok(run("archActors('feed').every(e=>!galleryFeedHidden(port,e))&&obj()===expeditionShip('feed0')"));
});

test('the South lift recording recovers from the bore wall once and keeps the last generator',()=>{
 const run=archPilot(2);
 run(`p.retreatSurvey=1;spawnLocal();enterFlight();
  Object.assign(s.silverFlight,{marked:true,half:true,near:true,inside:true,joined:true});
  archPhase('siege');
  for(const e of archActors('feed'))if(e.archFeed!==3)hurt(e,9999,9999,'pulse',true);
  flight.pos=[-38135.20386658614,2678.8137535393744,20710.486718789067];
  const radial=()=>{const [x,,z]=cedarPilotLocal(archPort());return Math.hypot(x,z-archBoreZ)};
  const before=radial();resume();const repaired=flight.pos.slice();
  selectExpedition();keyFlight('KeyN',{})`);
 assert.ok(run('before>archBoreRadius&&radial()<archBoreRadius-5'));
 assert.ok(run('obj()===expeditionShip("feed3")&&!galleryFeedHidden(archPort(),obj())'));
 assert.ok(run('resume();dist(flight.pos,repaired)<.001'));
 assert.ok(run(`const centre=cedarLocalPoint(archPort(),[0,-260,archBoreZ]);
  flight.pos=centre.slice();clearCedarBore();dist(centre,flight.pos)<.001`));
});

test('Orders climbs for the last hidden feed instead of asking for the same selection again',()=>{
 const run=archPilot(2);
 run(`p.retreatSurvey=1;spawnLocal();enterFlight();
  Object.assign(s.silverFlight,{marked:true,half:true,near:true,inside:true,joined:true});
  const port=archPort();
  p.gun=U.guns.findIndex(g=>g.name==='Violet Lance I');p.mounts=[p.gun,p.gun,p.gun];
  flight.pos=[-38520,3196,19985];archPhase('siege');
  const north=expeditionShip('feed2');
  for(const e of archActors('feed'))if(e!==north)e.dead=true;
  selectExpedition();keyFlight('KeyN',{});`);
 assert.ok(run('galleryFeedHidden(port,north)&&target()===north&&dist(flight.pos,north.pos)<gun().range'));
 assert.match(run('brief()'),/\[1\]/);
 assert.match(run('helmButton().textContent'),/Climb/);
 run(`const climb=archHelmControl().action;tapHelm();doAction(climb);`);
 assert.ok(run("flight.auto===north.id&&flight.autoMode==='goto'"));
 assert.equal(run('helmButton();missionFlightTask().action.verb'),'Climbing above');
 assert.equal(run('missionFlightTask().action.command'),'');
 assert.match(run('brief()'),/Wait for a clear shot/);
 run(`const start=flight.pos.slice(),point=cedarAttackPoint(north,flight);
  let impacts=0;const impact=resolveHullImpact;
  resolveHullImpact=(...args)=>{impacts++;return impact(...args)};
  advanceUntil(()=>!galleryFeedHidden(port,north),12);`);
 assert.ok(run('point[1]>start[1]&&!impacts&&!galleryFeedHidden(port,north)&&dist(flight.pos,north.pos)<gun().range'));
 assert.equal(run('cedarAttackPoint(north,flight)'),null);
});

function folioVisit(home=false){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:${home?"'Chugoku'":"'Tohoku'"},port:${home?"'Kyoto Base'":JSON.stringify("Takase's Arch")},
  mission:{source:'story',index:8,step:${home?6:3},n:0,archRevision:2}});
  p.mission.system=p.system;
  if(p.mission.step===3)p.mission.cedarVisit={location:'corridor'};
  else Object.assign(p,{ondaFell:true,archFolio:true,folioCustody:'Rook',cedarTagChoice:'remember'});
  spawnLocal();stationPage('concourse');
  const roomKey=()=>archLines(archRoom())[p.mission.archLine||0];
  const through=key=>{for(let i=0;i<30&&roomKey()!==key;i++)doAction('arch:next');if(roomKey()!==key)throw Error(key)};
 `);
 return run;
}

for(const choice of ['photograph','remember']){
 test('the gallery keeps the next physical action through the '+choice+' choice and reloads',()=>{
  const run=folioVisit();
  assert.match(run("brief()"),/Concourse.*governor’s gallery/);
  run("doAction('dock:arch');through('cedarMark');resume()");
  assert.match(run("brief()"),/Photograph.*remember/);
  run(`doAction('arch:${choice}');through('cedarDesk')`);
  assert.match(run("brief()"),/museum door/);
  run("doAction('arch:galleryDoor');resume()");
  assert.match(run("brief()"),/museum seal/);
  run("through('take')");
  assert.match(run("brief()"),/Take the Meridian Folio/);
  run("doAction('arch:next');through('hand');resume()");
  assert.ok(run("p.folioCustody==='Rook'&&brief().includes('pressure door')"));
  run("through('shut')");
  assert.match(run("brief()"),/service lift/);
  run("doAction('arch:backLift');through('cedarRestraint');resume()");
  assert.match(run("brief()"),/Latch the Folio and launch/);
 });
}

for(const answer of ['handle','hearing']){
 test('the empty chair, Folio handoff and Hasumi’s offer keep their order after '+answer,()=>{
  const run=folioVisit(true);
  assert.match(run('brief()'),/Concourse.*Sit down with Kade/);
  run("doAction('dock:arch');through('choose');resume();doAction('dock:arch')");
  assert.match(run('brief()'),/Sumi.*families/);
  run(`doAction('arch:${answer}');through('read')`);
  assert.match(run('brief()'),/Give the Folio to Kade/);
  run("doAction('arch:next');resume();doAction('dock:arch')");
  assert.ok(run("p.folioCustody==='Kade'&&brief().includes('Kade has the Folio')"));
  run("doAction('arch:next');doAction('arch:next');resume()");
  assert.match(run('brief()'),/Concourse.*Meet Hasumi and Kade/);
  run("doAction('dock:kessel');const goToOffer=()=>{for(let i=0;i<20&&!['offer','choiceAgain'].includes(kesselCurrent('map'));i++)doAction('kessel:next')};goToOffer();resume()");
  assert.match(run('brief()'),/bring von Kessel out/);
  run("doAction('kessel:later');resume()");
  assert.match(run('brief()'),/leave the table/);
  run("for(let i=0;i<5&&lastPortTab==='kessel';i++)doAction('kessel:next');resume()");
  assert.match(run('brief()'),/holding the address/);
  run("doAction('dock:kessel');goToOffer();doAction('kessel:sign')");
  assert.ok(run("p.mission?.index===9&&p.folioCustody==='Kade'"));
 });
}

test('gallery helm threads the arch and lines up facing inward before requesting a berth',()=>{
 const run=archPilot(2);
 run(`p.retreatSurvey=1;p.ship=U.ships.findIndex(h=>h.name==='Lintel');p.hull=706;spawnLocal();enterFlight();
   const port=archPort(),frame=berthFrame(port);
   // Isolate navigation from the live siege in this steering fixture.
   const liveHit=takeHit;takeHit=(amount,type,...args)=>{if(type!=='laser')liveHit(amount,type,...args)};p.mission.galleryOpen=true;archPhase('berth');selectExpedition();
   const startAt=pos=>{
     flight.pos=pos;flight.vel=[0,0,0];flight.speed=0;flight.auto=null;
     flight.yaw=port.yaw;flight.pitch=0;flight.roll=0;flight.direction=V.basis(flight.yaw);
   };
   // A pilot emerging from the service bore passes the entrance facing out.
   startAt(cedarLocalPoint(port,[0,-105,95]));
   maneuver('goto',port);advanceUntil(()=>flight.auto==null,24)`);
 assert.ok(run("mode==='flight'&&flight.auto==null&&dist(flight.pos,frame.exit)<3&&V.dot(flight.direction[2],frame.axis)<-.999"));
 run(`// Recorded position after the last generator fell. The receiving
   // hall blocks the straight line, and a radial climb hits a pavilion.
   startAt([-38306.9,2804.6,20852.9]);selectExpedition();
   const directBlocked=!cedarClearLeg(port,frame,flight.pos,frame.exit,6);
   const hull=p.hull;tapHelm();`);
 assert.ok(run("directBlocked&&flight.auto===port.id&&flight.autoMode==='dock'"));
 run("advanceUntil(()=>mode!=='flight',24)");
 assert.ok(run("mode==='approach'&&flight.sequence.port===port&&p.hull===hull"));
 // The lock accepts a moving ship before it stops at the marker.
 assert.ok(run(`dist(flight.pos,frame.exit)<48&&ringAttitudeReady(flight.direction,V.mul(frame.axis,-1),frame.basis[1])&&
  (dist(flight.pos,frame.exit)<4||inboundCapture(flight,V.sub(frame.exit,flight.pos),V.mul(frame.axis,-1)))`));
 run("for(let i=0;i<300&&mode==='approach';i++)approachFrame(.05)");
 assert.ok(run("mode==='station'&&p.port===port.name&&p.mission.step===3&&archRoom()==='chamber'"));
});

test('a lined-up Cedar pilot hands over to the lock without stopping outside',()=>{
 const run=archPilot(2);
 run(`p.retreatSurvey=1;spawnLocal();enterFlight();
   const port=archPort(),frame=berthFrame(port),axis=V.mul(frame.axis,-1);
   p.mission.galleryOpen=true;archPhase('berth');
   const yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(axis[1]),roll=-port.roll;
   Object.assign(flight,{pos:V.add(frame.exit,V.mul(frame.axis,400)),yaw,pitch,roll,
    direction:V.basis(yaw,pitch,roll),speed:0,vel:[0,0,0],throttle:0});
   maneuver('dock',port);
   let inside=0;
   for(let i=0;i<200&&mode==='flight';i++){
    if(dist(flight.pos,frame.exit)<48)inside++;
    updateFlight(.05);
   }`);
 assert.ok(run("mode==='approach'&&flight.sequence.port===port&&inside<=2&&flight.speed>20"));
 assert.ok(run("inboundCapture(flight,V.sub(frame.exit,flight.pos),axis)&&ringAttitudeReady(flight.direction,axis,frame.basis[1])"));
});

test('the Silver Spire count stays in the forward view at the exit and leaves the helm live',()=>{
 const run=archPilot(1);
 run(`s.phase='open';r.marked=true;
  expeditionShip('onda').pos=V.add(hole.pos,[0,100,0]);
  flight.pos=V.add(hole.pos,[0,0,90]);selectExpedition();interact(hole,true);
  advanceUntil(()=>!transit,60);
  const exitPoint=flight.pos.slice(),formation=()=>[expeditionShip('onda'),...archActors('first')];
  const facing=e=>V.dot(flight.direction[2],V.unit(V.sub(e.pos,flight.pos)));
  const onCourse=e=>V.dot(V.basis(e.yaw,e.pitch,e.roll)[2],V.unit(V.sub(laneRoutePort('Ryuku Base').pos,e.pos)));
  advanceUntil(()=>false,4)`);
 assert.ok(run("p.system==='Tohoku'&&flight.speed<1&&dist(exitPoint,flight.pos)<35"));
 assert.ok(run("formation().length===4&&formation().every(e=>facing(e)>.85&&onCourse(e)>.999)"));
 run("const before=formation().map(e=>e.pos.slice());flight.throttle=.7;resume()");
 assert.ok(run("flight.throttle===.7&&formation().every((e,i)=>dist(e.pos,before[i])<.001)"));
 run("advanceUntil(()=>!expeditionState().silverFlight.receiving,4)");
 assert.ok(run("!expeditionState().silverFlight.receiving&&flight.speed>50&&!expeditionState().silverFlight.marked"));
 assert.ok(run("formation().every((e,i)=>dist(e.pos,before[i])<10)"));
});

test('the waiting flights clear the ore lift, then climb into separate seats on departure',()=>{
 const run=archPilot(2);
 run(`const lift=laneRoutePort('Ryuku Base'),watch=s.silverFlight;
   // Stopped at the end of the actual Go To leg from the aperture.
   Object.assign(flight,{pos:V.add(lift.pos,[3,2,-219]),yaw:0,pitch:0,roll:0,direction:V.basis(),speed:0,throttle:0,vel:[0,0,0]});
   const relief=expeditionShips().filter(e=>e.silverWing!=null);
   watch.heard.push('silverBearing','silverChart');updateSilverApproach(s,.1);
   let crossings=0,spacing=Infinity;
   const surveyDeparture=()=>{
    const prev=relief.map(e=>e.pos.slice());
    updateFlight(1/30);
    for(const [i,e] of relief.entries()){
     const d=V.sub(e.pos,prev[i]);
     if(V.len(d)>.001&&dist(prev[i],lift.pos)<250&&berthSurface(lift,prev[i],V.unit(d),V.len(d)))crossings++;
     for(const other of relief)if(other!==e)spacing=Math.min(spacing,dist(e.pos,other.pos));
    }
   }`);
 assert.ok(run("s.phase==='approach'&&relief.length===7&&relief.every(e=>e.pos[1]<lift.pos[1]-215&&dist(e.pos,silverOpenings[2].pos)<480)"));
 run("tapHelm();tapHelm();for(let i=0;i<30*18;i++)surveyDeparture()");
 assert.equal(run('crossings'),0);
 assert.ok(run("watch.launched&&spacing>35&&relief.every(e=>e.slotLeader==='pilot')"),run('spacing'));
});

test('Silver reserves do not merge with the seven original relief ships',()=>{
 const run=archPilot(2);
 run(`const watch=s.silverFlight;
  s.phase='patrol';watch.joined=true;watch.battle.hold=[0,0,0];buildSilverReserves();
  const leader=expeditionShip('onda'),crews=expeditionShips().filter(e=>e.silverWing!=null||e.expeditionRole.startsWith('reserve'));
  leader.pos=[0,0,0];leader.vel=[0,0,0];
  crews.forEach((e,i)=>e.pos=[0,50*i,200]);
  for(let i=0;i<400;i++)for(const e of crews)moveSilverBattleShip(e,s,1/30)`);
 assert.ok(run('crews.length===11&&crews.every(e=>e.slotLeader===leader.id&&crews.every(other=>other===e||dist(other.pos,e.pos)>65))'));
});
