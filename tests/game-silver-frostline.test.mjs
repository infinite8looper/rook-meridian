import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function silverInterceptTest(){
 const run=game(true);
 run(`const memory=new Map();localStorage.getItem=k=>memory.get(k)||null;localStorage.setItem=(k,v)=>memory.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,mission:{source:'story',index:8,step:2,n:0,system:'Tohoku',archRevision:2}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.silverFlight;
 const tick=(dt=.1)=>{if(radio)radio.time=0;updateArchFlight(dt)};
 const lift=laneRoutePort('Ryuku Base');flight.pos=V.add(lift.pos,[0,1100,0]);for(let i=0;i<22;i++)tick();
 const joinIntercept=()=>{flight.pos=V.add(archPort().pos,[-14749,0,0]);tick();expeditionShip('onda').pos=r.battle.hold.slice()};
 joinIntercept();
 const hit=(role,n=1,power=1)=>{for(let i=0;i<n;i++)hurt(expeditionShip(role),power,power,'pulse',false)};
 const restored=()=>{s=expeditionState();r=s.silverFlight};`);
 return run;
}
test('Silver Spire wing selection preserves range, world order and live formation changes',()=>{
 const run=silverInterceptTest();
 run(`const lead=expeditionShip('onda'),line=archActors('advance');
 for(const q of expeditionHostiles())q.pos=V.add(lead.pos,[2000,0,0]);
 const move=(q,d)=>q.pos=V.add(lead.pos,[d,0,0]);
 move(line[0],800);`);
 assert.equal(run('archVictim(lead)'),undefined);
 run('move(line[0],799);move(line[1],-799)');
 assert.ok(run('archVictim(lead)===line[0]'));
 run('line[0].dead=true');
 assert.ok(run('archVictim(lead)===line[1]'));
 run('move(line[2],300);line[2].archCruiser=true;move(line[3],100);line[3].archFeed=0');
 assert.ok(run('archVictim(lead)===line[1]'));
 assert.equal(run("archActors('advance').filter(e=>!archVictim(e)).length"),3);
});

test('Onda recalls an absent pilot, cancels on rejoining, and restores the ore lift after the last call',()=>{
 const run=silverInterceptTest();
 assert.equal(run("archActors('advance').filter(e=>!archVictim(e)).length"),3);
 run("const away=d=>{flight.pos=V.add(expeditionShip('onda').pos,[0,d,0])};away(3001);tick();away(2499);tick();away(3001);tick();tick(29)");
 assert.equal(run('r.battle.warning'),1);assert.equal(run("r.calls.filter(k=>k==='silverRecall').length+r.heard.filter(k=>k==='silverRecall').length"),1);
 run('tick(1);save();startPilot("classic");restored();tick(29)');
 assert.equal(run('r.battle.warning'),2);run("tick(1);if(s.phase!=='patrol')throw Error('Aborted before radio');for(let i=0;i<10;i++){tick();restored()}");
 assert.equal(run('s.phase'),'approach');assert.equal(run('r.battle.losses'),0);assert.ok(run('dist(flight.pos,lift.pos)')<1500);
 run("joinIntercept();away(3001);tick();flight.pos=V.add(archPort().pos,[-8499,0,0]);tick();flight.pos=V.add(archPort().pos,[-7499,0,0]);tick()");
 assert.equal(run('r.battle.warning'),3);
});
test('real wing casualties call four reserves, carry weapon hits through saves, and end scripted losses at five',()=>{
 const run=silverInterceptTest();
 run("hit('first1');hit('relief1',4);save();startPilot('classic');restored();hit('relief1');");
 assert.equal(run('r.battle.losses'),2);assert.equal(run("archActors('reserve').length"),0);
 run("for(const e of archActors('advance'))hurt(e,9999,9999,'pulse',false);tick()");
 assert.equal(run('s.phase'),'ridge');assert.equal(run("archActors('reserve').length"),4);
 assert.equal(run("getE(flight.auto)===expeditionShip('onda')"),true);
 run("hit('lift0',5);hit('lift1',5);tick();hit('lift2',5);hit('lift3',8);tick();save();startPilot('classic');restored();");
 assert.equal(run('r.battle.losses'),5);assert.equal(run("archActors('reserve').length"),4);assert.equal(run("!!expeditionShip('lift3')"),true);
 run("for(let i=0;i<22;i++)tick()");
 assert.equal(run("r.heard.filter(k=>silverLossCalls.flat().includes(k)).join(',')"),run("silverLossCalls.flat().join(',')"));
 run("const fort=archPort();expeditionShip('onda').pos=V.add(fort.pos,[-11749,0,0]);flight.pos=V.add(fort.pos,[-6251,0,0]);tick();");
 assert.equal(run('r.battle.sighted'),true);assert.equal(run('s.phase'),'ridge');run("flight.pos=V.add(fort.pos,[-6249,0,0]);tick();");
 assert.equal(run('s.phase'),'siege');run("hit('first0',1,9999);for(let i=0;i<6;i++)tick();hit('first0',1,9999)");
 assert.equal(run("!!expeditionShip('first0')"),false);
});
test('delivering the Folio at Brass Spire pays once and updates the 23 named factions',()=>{
 const run=game(true);run(`const memory=new Map();localStorage.getItem=k=>memory.get(k)||null;localStorage.setItem=(k,v)=>memory.set(k,v);mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Chugoku',port:'Kyoto Base',ondaFell:true,archFolio:true,mission:{source:'story',index:8,step:6,n:0,system:'Chugoku',archRevision:2}});
 spawnLocal();stationPage('arch');const initial=p.credits;
 for(let i=0;i<30&&archRoom()==='home';i++){const key=archLines('home')[p.mission.archLine||0];archRoomAction(key==='choose'?'hearing':'next')}
 save();startPilot('classic');`);
 assert.equal(run('p.chapter'),9);assert.equal(run('p.credits-initial'),10000);assert.equal(run('p.folioCustody'),'Kade');
 assert.equal(run("p.rep['Kusari Naval Forces']"),-80);assert.equal(run("p.rep['Blood Dragons']"),65);assert.equal(run('spireCommercialFactions.filter(f=>p.rep[f]===-65).length'),17);
});

test('the governor’s roof, open service bore, receiving lock and watch windows share the surveyed rock',()=>{
 const run=game();
 run(`p=newPilot('free');p.system='Tohoku';p.port="Takase's Arch";spawnLocal();
 const retreat=archPort(),lock=berthFrame(retreat),basis=V.basis(retreat.yaw,retreat.pitch,retreat.roll);
 const at=point=>cedarLocalPoint(retreat,point,basis);const shaft=[0,-650,archBoreZ],base=at(shaft),up=basis[1];
 stationPage('cedarWindow-terrace');const patio=renderer.cam.eye.slice();stationPage('cedarWindow-roof');const turret=renderer.cam.eye.slice();`);
 assert.equal(run('lock.mouth.join(",")'),'-38037,2849,20609');
 assert.equal(run("inInteractionRange(retreat,retreat.pos)"),false);assert.equal(run('inInteractionRange(retreat,lock.exit)'),true);
 assert.ok(run('dist(patio,turret)')>80);assert.equal(run('hasShutters(retreat)&&hasFixedBerth(retreat)'),true);
 assert.equal(run('berthSurface(retreat,base,up,500*cedarRockScale)'),null);
 // Keep a ship-width margin all around the flight line, including at
 // the new collar, inner lamps and the narrow end of the cliff.
 assert.equal(run(`Array.from({length:16},(_,i)=>{
   const angle=i*Math.PI/8,r=archBoreRadius*.7;
   return berthSurface(retreat,at([r*Math.cos(angle),-650,archBoreZ+r*Math.sin(angle)]),up,500*cedarRockScale);
 }).filter(Boolean).length`),0);
 // At each band of the clerks' windows the ray should meet a pane or
 // solid backing, even between two lights. The lock stays clear below.
 assert.ok(run(`[Landmarks.cedarHall(),Landmarks.cedarDistantHall()].every(m=>
   [-40,40].every(x=>[2.6,3.98,5.35,8].every(y=>Array.from({length:35},(_,i)=>x+i-17).every(px=>{
    const hit=orientedMeshContact(m,[0,0,0],V.basis(),1,[px,y,-12],[0,0,1],7);
    return hit&&hit.distance>2;
   }))))`));
 assert.ok(run(`[Landmarks.cedarSpan(),Landmarks.cedarFoundation(),Landmarks.cedarHall(),Landmarks.cedarDistantHall()].every(m=>
   m.p.length===m.n.length&&m.p.length===m.c.length&&[m.p,m.n,m.c].every(a=>a.every(Number.isFinite)))`));
 assert.ok(run('berthSurface(retreat,at([200,-650,archBoreZ]),up,600*cedarRockScale)?.distance')>25);
 run(`enterFlight();p.ship=U.ships.findIndex(h=>h.name==='Bale');flight.pos=lock.exit.slice();flight.vel=[0,0,0];flight.direction=lookAt(lock.exit,lock.inside).basis;
 reserveShutters(retreat,30);worldClock+=2;const route=dockingRoute(retreat,flight);let previous=flight.pos.slice(),obstruction=null;
 for(let i=1;i<=80&&!obstruction;i++){let next=dockingRoutePose(route,route.duration*i/80).pos;
 if(dist(previous,next)>.001)obstruction=berthPilotContact(retreat,previous,next,dist(previous,next),fittedPilotSweep(previous,next));previous=next}`);
 assert.equal(run('obstruction'),null);assert.ok(run('dist(previous,lock.inside)')<.01);assert.ok(run('route.duration')<12);
 run("delete p.retreatSurvey;spawnLocal(true)");assert.equal(run('hasFixedBerth(archPort())'),false);
});
test('the governor’s defenders hold their posts and replenish each reserve flight separately until landing',()=>{
 const run=silverInterceptTest();
 assert.equal(run("expeditionShips().filter(e=>e.cedarDefense).length"),11);assert.equal(run("archActors('feed').length"),4);
 assert.equal(run("expeditionShip('feed1').pos.join(',')"),'-37885,2782,20240');
 run("const watch=expeditionShip('galleryGuard0'),before=watch.pos.slice();moveArchShip(watch,10);");
 assert.equal(run('dist(watch.pos,before)'),0);
 run("for(const e of archActors('advance'))hurt(e,9999,9999,'pulse',false);tick();expeditionShip('onda').pos=V.add(archPort().pos,[-11000,0,0]);flight.pos=V.add(archPort().pos,[-6240,0,0]);tick();");
 assert.equal(run("archActors('galleryWing').length"),0);
 run("for(let i=0;i<12;i++)tick();let b=r.battle;const first=b.screens[0];");
 assert.ok(Math.abs(run('dist(flight.pos,first.pos)')-2600)<.001);
 assert.equal(run("archActors('galleryWing0/').filter(e=>e.model===12).length"),3);assert.equal(run("archActors('galleryWing1/').length"),0);
 run("for(let i=0;i<3;i++)hurt(expeditionShip('galleryGuard'+i),9999,9999,'pulse',false);tick();");
 assert.equal(run("archActors('galleryWing1/').length"),0);
 run("hurt(expeditionShip('galleryGuard3'),9999,9999,'pulse',false);tick();for(const e of archActors('galleryWing0/'))hurt(e,9999,9999,'pulse',false);tick();save();startPilot('classic');restored();b=r.battle;");
 assert.equal(run('b.screens[0].wave'),2);assert.equal(run('b.screens[1].wave'),1);assert.equal(run("archActors('galleryWing1/').filter(e=>e.model===12).length"),1);
 assert.equal(run("archActors('galleryGuard').length"),0);assert.equal(run("archActors('galleryWing').length"),8);
 run("for(const e of archActors('feed'))hurt(e,9999,9999,'pulse',false);tick();tick(25);");
 assert.equal(run('s.phase'),'berth');assert.equal(run("r.calls.includes('retreatWait')"),true);
 run("maneuver('dock',archPort());const wing=archActors('galleryWing0/');for(const e of wing)hurt(e,9999,9999,'pulse',false);tick();");
 assert.equal(run('b.landing'),true);assert.equal(run("archActors('galleryWing0/').length"),0);assert.equal(run("isHostile(expeditionShip('capital'))"),false);
});

test('Onda’s valve, the museum door and the escape deck retain both choices through a pilot reload',()=>{
 for(const choice of ['photograph','remember']){
  const run=game(true);
  run(`const memory=new Map();localStorage.getItem=k=>memory.get(k)||null;localStorage.setItem=(k,v)=>memory.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:"Takase's Arch",mission:{source:'story',index:8,step:3,n:0,system:'Tohoku',archRevision:2,cedarVisit:{location:'corridor'}}});
  spawnLocal();stationPage('arch');
  const cue=()=>archLines('chamber')[p.mission.archLine||0],to=key=>{for(let i=0;i<30&&cue()!==key;i++)archRoomAction('next');if(cue()!==key)throw Error('Did not reach '+key)};
  to('cedarMark');archRoomAction('next');save();startPilot('classic');`);
  assert.equal(run('cue()'),'cedarMark');assert.match(run('ui.innerHTML'),/Photograph the service tag/);
  run(`archRoomAction('${choice}');archRoomAction('next');archRoomAction('galleryDoor');save();startPilot('classic');`);
  assert.equal(run('p.mission.cedarVisit.location'),'museum');assert.equal(run('cue()'),'glass');
  run("to('take');archRoomAction('next');to('shut');archRoomAction('next')");
  assert.equal(run('cue()'),'shut');assert.equal(run('p.folioCustody'),'Rook');
  run("archRoomAction('backLift');to('cedarRestraint');save();startPilot('classic');");
  assert.equal(run('p.mission.cedarVisit.location'),'deck');assert.match(run('ui.innerHTML'),/Latch the Folio and launch/);
  assert.equal(run('archLines("home").includes("cedarPrint")'),choice==='photograph');
  assert.match(run('notebookNote(archPort())'),choice==='photograph'?/photograph/:/remember/);
  run("archRoomAction('release');finishApproach();");
  assert.equal(run('mode'),'flight');assert.equal(run('p.ondaFell'),true);assert.equal(run('expeditionLeg()'),'archEscape');
 }
});

test('the western rescue waits for the right transmission, real rendezvous and every surviving ship',()=>{
 const run=game(true);
 run(`const mem=new Map();localStorage.getItem=k=>mem.get(k)||null;localStorage.setItem=(k,v)=>mem.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',ondaFell:true,archFolio:true,folioCustody:'Rook',mission:{source:'story',index:8,step:4,n:0,system:'Tohoku',archRevision:2,cedarVisit:{location:'deck'}}});
 spawnLocal();enterFlight();const refresh=()=>{s=expeditionState();r=s.cedarEscort;hole=archPortal()};
 let s,r,hole;refresh();flight.pos=cedarRoofFlight.slice();flight.direction=V.basis(.67,-.1,.3);
 const tick=()=>{if(radio)radio.time=0;updateArchFlight(.1)};
 const hear=key=>{for(let i=0;i<60&&!r.heard.includes(key);i++)tick();if(!r.heard.includes(key))throw Error('Missing '+key)};
 tick();hear('slipAway');flight.pos=V.add(hole.pos,[17001,0,0]);tick();`);
 assert.equal(run('expeditionShips().length'),4);assert.equal(run('s.phase'),'west');
 run('flight.pos=V.add(hole.pos,[16999,0,0]);tick();');
 assert.equal(run("archActors('directorate').length"),6);assert.equal(run("archActors('directorate').filter(e=>e.gunboat).length"),2);
 assert.ok(Math.abs(run('dist(flight.pos,r.meeting.kade)')-8300)<.01);
 assert.ok(run('r.meeting.groups.every(at=>Math.abs(dist(flight.pos,at)-8400)<.01)'));
 run("const k=expeditionShip('kade');flight.pos=k.pos.slice();tick();");
 assert.equal(run('s.phase'),'contact');
 run(`const battery=archActors('directorate').find(e=>e.capital);
 battery.pos=V.add(k.pos,[1205,0,0]);
 moveCedarEscort(battery,s,.1);
 const stoppedAt=battery.pos.slice(),across=V.add(stoppedAt,[0,0,180]);`);
 assert.ok(run('dist(aimSolution(battery,600,across,false),stoppedAt)>battery.r'));
 run('moveCedarEscort(battery,s,.1)');
 assert.ok(run('dist(stoppedAt,battery.pos)===0&&V.len(battery.vel)===0'));
 assert.equal(run('dist(aimSolution(battery,600,across,false),stoppedAt)'),0);
 run("flight.pos=V.add(k.pos,[2501,0,0]);hear('cedarMyLight');tick()");
 assert.equal(run('s.phase'),'rendezvous');
 run("flight.pos=V.add(k.pos,[2499,0,0]);tick();hurt(k,1e5,1e5,'laser',false);");
 assert.equal(run('s.phase'),'rescue');assert.equal(run('k.health'),run('k.maxHealth*.9'));
 assert.match(run("cedarEscortOrders(s)[1]"),/^6 ships remaining/);
 run("hurt(expeditionShip('cedarWing2'),1e5,1e5,'laser',false);for(const e of archActors('directorate').slice(1))hurt(e,1e5,1e5,'laser',false)");
 assert.match(run("cedarEscortOrders(s)[1]"),/^1 ship remaining/);
 run("hurt(archActors('directorate')[0],1e5,1e5,'laser',false);tick();const still=expeditionShip('kadeWing2');still.shield=7;still.health=102;save();startPilot('classic');refresh();");
 assert.equal(run('s.phase'),'regroup');assert.equal(run("!!expeditionShip('cedarWing2')"),false);
 run("hear('hosts');flight.pos=hole.pos.slice();const hasumi=expeditionShip('hasumi');hasumi.pos=V.add(hole.pos,[3201,0,0]);tick();");
 assert.equal(run("r.calls.includes('cedarCrossNow')"),false);
 run("hasumi.pos=V.add(hole.pos,[2800,0,0]);tick()");
 assert.ok(run("r.calls.includes('cedarCrossNow')&&!r.calls.includes('ranks')"));
 run("for(const e of expeditionShips().filter(e=>e.cedarPilot))e.pos=hole.pos.slice();expeditionShip('kadeWing2').pos=V.add(hole.pos,[1300,0,0]);hear('cedarCrossNow');tick();maneuver('dock',hole);");
 assert.equal(run('s.phase'),'open');assert.equal(run('!!transit'),false);assert.equal(run('r.waiting'),true);
 run("manualFlight();tick();");assert.equal(run('!!r.waiting'),false);
 run("maneuver('dock',hole);expeditionShip('kadeWing2').pos=V.add(hole.pos,[350,0,0]);tick();while(transit)updateTransit(.1);refresh();");
 assert.equal(run('s.leg'),'archReturn');assert.equal(run("expeditionShips().filter(e=>e.cedarPilot).length"),6);assert.equal(run("!!expeditionShip('cedarWing2')"),false);
 assert.equal(run("expeditionShip('kadeWing2').health"),102);assert.equal(run("expeditionShip('kadeWing2').shield"),7);
 run("flight.pos=V.add(yardPort().pos,[2501,0,0]);hear('clearance');tick();");assert.equal(run('r.tracks'),undefined);
 run("flight.pos=V.add(yardPort().pos,[2499,0,0]);tick();");
 assert.ok(run("r.calls.includes('ranks')&&r.calls.indexOf('ranks')<r.calls.indexOf('before')"));
 assert.equal(run('r.tracks.join()'),'0,0');
 run("const chiefs=[expeditionShip('hasumi'),expeditionShip('kade')];for(let i=0;i<4;i++)for(const [wing,chief] of chiefs.entries()){chief.pos=cedarPatrolTracks[wing][r.tracks[wing]].slice();moveArchShip(chief,.1)}");
 assert.ok(run("r.calls.includes('ranks')&&r.calls.indexOf('ranks')<r.calls.indexOf('before')"));
 assert.equal(run('r.tracks.join()'),'0,0');assert.equal(run('Math.round(V.len(chiefs[0].vel))'),40);
 run("hear('cedarRequest');tick();");assert.equal(run('!!archBerth()'),false);
 run("hear('received');tick();");assert.equal(run('archBerth()===yardPort()'),true);
});
test('destruction during the Folio escape restores the cleared gallery launch and inventory',()=>{
 const run=game(true);run(`const mem=new Map();localStorage.getItem=k=>mem.get(k)||null;localStorage.setItem=(k,v)=>mem.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',ondaFell:true,cedarTagPhoto:true,cedarTagChoice:'photograph',archFolio:true,folioCustody:'Rook',bots:4,mission:{source:'story',index:8,step:4,n:0,system:'Tohoku',archRevision:2,cedarVisit:{location:'deck'}}});
 spawnLocal();enterFlight();flight.pos=berthFrame(archPort()).exit.slice();updateArchFlight(.1);
 p.bots=1;p.hull=4;hurt(expeditionShip('cedarWing2'),1e5,1e5,'laser',false);respawn();`);
 assert.equal(run('p.bots'),4);assert.equal(run('p.folioCustody'),'Rook');assert.equal(run('p.cedarTagPhoto'),true);
 assert.equal(run("!!expeditionShip('cedarWing2')"),true);assert.equal(run('expeditionShips().length'),4);
 assert.equal(run('dist(flight.pos,berthFrame(archPort()).exit)'),0);
});

test('Veil pilots use eight distinct passage mouths and thirteen lane relays between two stars',()=>{
 const run=game();run("p.system='Sigma-13';spawnLocal();enterFlight()");
 assert.ok(run("chartedVeil()&&world.every(e=>e.kind!=='planet')&&world.filter(e=>e.kind==='station'&&!e.veil13Rig).length===3&&world.filter(e=>e.veil13Rig).length===11"));
 assert.equal(run("world.filter(e=>e.destination).length"),8);
 assert.ok(run("veilPorts.every(([name,x,z,yaw,y=0])=>dist(laneRoutePort(name).pos,[x,y,z])===0&&Math.abs(laneRoutePort(name).yaw-yaw*Math.PI/180)<1e-8)"));
 assert.equal(run("world.filter(e=>e.kind==='lane').length"),13);
 assert.ok(run("veilLanes.every(l=>l.rings.every(([x,z],i)=>world.some(e=>e.laneRoute===l.from+' → '+l.to&&e.gridIndex===i&&dist(e.pos,[x,0,z])===0)))"));
 assert.ok(run("!environmentAt(flight.pos).stellarDamage&&veilSuns.every(s=>environmentAt(s.lethalCenter).stellarDamage===10000&&!environmentAt(V.add(s.lethalCenter,[s.lethalRadius+1,0,0])).stellarDamage)"));
 assert.equal(run('environmentAt(veilBattle).sensorRange'),8000);
 assert.equal(run('environmentAt([-35000,0,-25000]).sensorRange'),1600);
 assert.equal(run('environmentAt(veilGrave).radiation'),.2);
 run("delete p.veilSurvey;p.loc={pos:[40,50,60]};spawnLocal(true)");
 assert.ok(run("!chartedVeil()&&world.some(e=>e.kind==='planet')&&flight.pos.join(',')==='40,50,60'"));
 run("p.loc=null;p.port='Yanagi Depot';spawnLocal(true)");assert.ok(run("chartedVeil()"));
 run("delete p.veilSurvey;p.port=sys().planet;spawnLocal(true)");assert.ok(run("!chartedVeil()&&world.some(e=>e.name===p.port)"));
});

test('the campaign Veil gas yards rotate real intakes and offer six paired prototypes amid eleven fighters',()=>{
 const run=game(true);run("p=newPilot('classic');p.chapter=8;p.system='Sigma-13';spawnLocal();enterFlight();const pump=world.find(e=>e.veilPart==='pump'),parts=[];");
 assert.equal(run("world.filter(e=>e.veilPart==='pump').length"),11);
 assert.equal(run("world.filter(e=>e.kind==='kesselWreck').length"),28);
 assert.equal(run("world.filter(e=>e.veilFighter).length"),11);
 assert.equal(run("world.filter(e=>e.veilFighter&&!e.salvaged).length"),6);
 run("for(const t of [0,1])visitVeilSolid(pump,(k,m,at,b,s)=>parts.push({k,m,at,b,s}),t);observeContact(pump,'Survey');");
 assert.ok(run('parts[0].m===parts[2].m&&parts[1].m===parts[3].m&&V.dot(parts[1].b[0],parts[3].b[0])<.8'));
 assert.ok(run("Object.values(p.notebook).some(n=>n.veilPart==='pump')"));
 assert.ok(run("strikeContact(pump,(m,at,b,size)=>orientedMeshContact(m,at,b,size,mountToWorld([12,0,-60],pump.pos,V.basis(pump.yaw),1),V.basis(pump.yaw)[2],80))"));
 run("const f=world.find(e=>e.entry==='Sigma-13/Old Imperial wreck'),gunSlot=U.guns.findIndex(g=>g.name===f.loot),mines=p.mines;flight.pos=V.add(f.pos,[0,20,0]);focusId=f.id;collect(true);");
 assert.ok(run("p.discovered[f.entry]&&inventoryCounts()[gunSlot]===2&&p.mines===mines&&roundsAboard(cartridges.get('mine/mooring'))===20"));
 run("save();p=JSON.parse(JSON.stringify(p));spawnLocal(true);const again=world.find(e=>e.entry===f.entry);searchWreck(again);");
 assert.ok(run("again.salvaged&&inventoryCounts()[gunSlot]===2&&p.mines===mines&&roundsAboard(cartridges.get('mine/mooring'))===20"));
 run("const lighter=world.find(e=>e.name==='Lost freight lighter');searchWreck(lighter)");
 assert.ok(run("p.wreckCargo[lighter.entry]===50-holdSize()&&!lighter.salvaged"));
});

test('Veil oxygen clusters are local to the three pockets and burned condensate stays clear after reload',()=>{
 const run=game();run("p.system='Sigma-13';spawnLocal();enterFlight();flight.pos=[9309,0,17064];updateVeilOxygen();const gas=nearest(world.filter(e=>e.oxygenKey));");
 assert.ok(run("gas&&dist(gas.pos,flight.pos)<300"));
 run("const start=p.shield;flight.pos=V.add(gas.pos,[0,0,gas.trigger/2]);updateEnvironment(.05)");
 assert.ok(run("p.veilBurned[gas.oxygenKey]&&gas.dead&&p.shield<start"));
 run("p.loc={pos:flight.pos.slice()};p=JSON.parse(JSON.stringify(p));spawnLocal(true)");
 assert.ok(run("!world.some(e=>e.oxygenKey===gas.oxygenKey)&&world.some(e=>e.oxygenKey)"));
 run("flight.pos=veilClearing.slice();updateVeilOxygen()");assert.ok(run("world.every(e=>!e.oxygenKey)"));
});

test('a fitted ship and its shots can pass through an open cruiser frame and hit its ribs',()=>{
 const run=game();run(`p.system='Sigma-13';spawnLocal();enterFlight();const frame=world.find(e=>e.veilPart==='cruiser spine');
 world=[frame];frame.pos=[0,0,0];frame.yaw=frame.pitch=frame.roll=0;flight.direction=V.basis();flight.yaw=flight.pitch=flight.roll=0;
 const arc=x=>weaponRayContact([x,0,-65],[0,0,1],frame,130);
 const pass=x=>{flight.pos=[x,0,65];flight.vel=[0,0,130];sweepFlightSolids([x,0,-65],flight.pos,.05);return flight.pos[2]};`);
 assert.equal(run('arc(0)'),null);assert.ok(run('arc(15)'));
 assert.equal(run('pass(0)'),65);assert.ok(run('pass(15)<0'));
});

function freshVeilFleet(run){
 run(`p=newPilot('classic');p.chapter=9;p.system='Sigma-13';
 p.mission={source:'story',index:9,kesselRevision:2,step:2,n:0,system:p.system,veilCrossing:{serpent0:{health:310,shield:23}}};
 spawnLocal();enterFlight();const s=expeditionState(),v=s.veilFleet,lead=expeditionShip('hasumi'),scout=expeditionShip('serpent0'),hole=kesselPortal();
 flight.pos=V.add(laneRoutePort('hole:Chugoku').pos,[0,0,130]);updateKesselFlight(.05);`);
}

test('Veil strike pilots can break away, take fire on the way out and leave different final signals',()=>{
 const run=game(true);freshVeilFleet(run);
 run(`const yae=expeditionShip('serpent1'),toru=expeditionShip('serpent2'),backHole=laneRoutePort('hole:Chugoku');
 hurt(yae,1e5);v.engaged=true;s.phase='screen';flight.pos=lead.pos.slice();
 hurt(lead,1e5);hurt(scout,1e5);`);
 assert.ok(run('yae.health===.9*yae.maxHealth&&lead.health===.3*lead.maxHealth&&scout.health===.5*scout.maxHealth'));
 run(`yae.pos=V.add(backHole.pos,[0,0,1900]);toru.pos=V.add(backHole.pos,[0,0,1400]);
 maneuver('formation',yae);save();hurt(yae,230);hurt(toru,1e5);updateKesselFlight(.05);`);
 assert.ok(run("v.returning.serpent1==='damage'&&s.lost.includes('serpent2')&&!veilFoeTarget(yae,s)"));
 assert.ok(run("!flight.auto&&!v.helm?.role"));
 run(`snapshotExpedition();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const st=expeditionState(),pilot=expeditionShip('serpent1'),returnPort=laneRoutePort('hole:Chugoku');
 const start=dist(pilot.pos,returnPort.pos);moveVeilBattleShip(pilot,st,1);`);
 assert.ok(run("!expeditionShip('serpent2')&&dist(pilot.pos,returnPort.pos)<start&&veilRoll(st)[0].state==='returning'"));
 run(`moveVeilBattleShip(pilot,st,5);st.veilFleet.recalled=true;st.veilFleet.turnHome=true;st.phase='open';
 updateVeilFleet(st,.01);hurt(expeditionShip('serpent3'),1e5);finishExpeditionLeg('New Berlin');`);
 assert.equal(run('p.veilRoll.map(row=>row.state).join()'),'home,lost,lost,returning,returning');
 assert.match(run('kesselLog()'),/Yae Kondo[^]*Return crossing confirmed[^]*Toru Abe[^]*Ship lost[^]*Rei Ogawa[^]*Heading home/);
 assert.doesNotMatch(run('kesselLog()'),/veilreturn/);
});

test('a Veil release is a one-way order on a live log, with no retroactive roll on older pilots',()=>{
 const run=game(true);freshVeilFleet(run);
 assert.equal(run("veilFlightCard(false)"),'');
 run(`v.engaged=true;s.phase='screen';callVeilPilot('serpent4');`);
 assert.equal(run('v.returning'),undefined);
 run(`const makoto=expeditionShip('serpent4');maneuver('formation',makoto);AudioDeck.unlock=()=>{};openPage('log')`);
 assert.ok(run("flight.auto===makoto.id&&v.helm.role==='serpent4'"));
 run("doAction('veilreturn:serpent0');doAction('veilreturn:serpent4');doAction('veilreturn:serpent4')");
 assert.ok(run("!flight.auto&&!v.helm?.role"));
 assert.equal(run("JSON.stringify(v.returning)"),'{"serpent4":"rook"}');
 assert.match(run('veilFlightCard(true)'),/Makoto Ishii[^]*Heading home · your order/);
 assert.equal(run("veilFlightCard(true).split('data-action=\"veilreturn:').length"),5);
 run("back();maneuver('formation',makoto);navigate(makoto)");
 assert.ok(run("!flight.auto"));
 run("maneuver('formation',lead);navigate(makoto);maneuver('goto',makoto)");
 assert.ok(run("flight.auto===lead.id"));
 run("v.failed='separated';mode='dead';respawn()");
 assert.ok(run("!expeditionState().veilFleet.returning&&!p.veilRoll"));
});

test('the lead marker settles when a Veil cruiser reaches the battle line',()=>{
 const run=game();freshVeilFleet(run);
 run(`v.engaged=true;v.screenLosses=4;
 const shipAtLine=expeditionShip('line5');shipAtLine.pos=V.add(veilBattle,[855,0,0]);
 moveVeilBattleShip(shipAtLine,s,.1);const rest=shipAtLine.pos.slice();`);
 assert.equal(run('V.len(shipAtLine.vel)'),74);
 run('moveVeilBattleShip(shipAtLine,s,.1)');
 assert.ok(run('V.len(shipAtLine.vel)===0&&dist(rest,shipAtLine.pos)===0'));
});

test('the Veil division waits on station, releases its cruisers after each escort loss and calls both reserve formations separately',()=>{
 const run=game();freshVeilFleet(run);
 assert.equal(run("expeditionShips().filter(e=>e.veilPicket!=null).length"),14);
 assert.equal(run("expeditionShips().filter(e=>e.veilFlagship).length"),2);assert.equal(run("scout.health"),310);
 run("flight.pos=V.add(veilBattle,[4499,0,0]);updateKesselFlight(.1)");
 assert.ok(run("v.sighted&&!v.engaged&&v.calls.includes('veilStrike')"));
 run("lead.pos=flight.pos.slice();v.heard.push('veilStrike');updateKesselFlight(.05);for(let i=0;i<110;i++)updateKesselFlight(1)");
 assert.ok(run("v.engaged&&!v.recalled&&!v.reserves.some(Boolean)"));
 run("const cruiser=expeditionShip('line3'),at=cruiser.pos.slice();hurt(expeditionShip('picket0'),1e5);updateKesselFlight(.05);moveVeilBattleShip(cruiser,s,1)");
 assert.ok(run("v.screenLosses===1&&dist(cruiser.pos,at)<.001"));
 run("hurt(expeditionShip('picket1'),1e5);updateKesselFlight(.05);hurt(expeditionShip('line0'),1e6);updateKesselFlight(.05);");
 assert.ok(run("v.reserves[0]&&!v.reserves[1]&&expeditionShips().filter(e=>e.veilPicket===0).length===7&&!v.recalled"));
 run("hurt(expeditionShip('line1'),1e6);updateKesselFlight(.05);");
 assert.ok(run("v.reserves.every(Boolean)&&expeditionShips().filter(e=>e.veilPicket===1).length===7"));
 run("for(let i=0;i<7;i++)updateKesselFlight(1);scout.health=300;snapshotExpedition();p=JSON.parse(JSON.stringify(p));spawnLocal(true)");
 assert.ok(run("expeditionState().veilFleet.recalled&&expeditionShip('serpent0').health===300&&!expeditionShip('line1')"));
 assert.equal(run("expeditionShips().filter(e=>typeof e.veilPicket==='number').length"),14);
});

test('all eight screen losses or all four cruisers can open a retreat without destroying a flagship',()=>{
 for(const cruisers of [false,true]){
  const run=game();freshVeilFleet(run);run("v.engaged=true;s.phase='screen';flight.pos=lead.pos.slice();");
  run(cruisers?"for(let i=2;i<6;i++)hurt(expeditionShip('line'+i),1e6)":"for(let i=0;i<8;i++)hurt(expeditionShip('picket'+i),1e5)");
  run("updateKesselFlight(5.99)");assert.equal(run("!!v.recalled"),false);
  run("updateKesselFlight(.02)");assert.ok(run("v.recalled&&expeditionShip('line0')&&expeditionShip('line1')"));
  assert.equal(run('v.reserves[0]'),!cruisers);assert.equal(run('v.reserves[1]'),cruisers);
 }
});

test('the Veil breakaway keeps its 6 km formation limit, two border distances and solo departure window',()=>{
 const run=game(true);freshVeilFleet(run);
 run("v.engaged=true;flight.pos=V.add(lead.pos,[6001,0,0]);updateKesselFlight(.1)");
 assert.equal(run("mode"),'dead');assert.equal(run("v.failed"),'separated');assert.ok(run("s.veilBattleCheckpoint"));
 run("respawn();const s2=expeditionState(),r=s2.veilFleet,far=kesselPortal();r.recalled=true;r.engaged=true;s2.phase='withdraw';flight.pos=V.add(far.pos,[6501,0,0]);r.heard.push('grave');updateKesselFlight(.05);");
 assert.equal(run("!!r.repaired"),false);
 run("flight.pos=V.add(far.pos,[6499,0,0]);updateKesselFlight(.05);");assert.ok(run("r.repaired"));
 run("flight.pos=V.add(far.pos,[1699,0,0]);updateKesselFlight(.05);");assert.ok(run("r.atHole&&!r.turnHome"));
 run("r.heard.push('border');updateKesselFlight(.05);");assert.ok(run("expeditionCrossing(far)&&r.turnHome"));
 run("r.windowAge=59.5;updateKesselFlight(.5);r.windowAge=124.5;updateKesselFlight(.5)");
 assert.ok(run("r.calls.includes('veilLastWindow')&&r.calls.includes('veilClosed')"));
 run("r.heard.push('veilClosed');updateKesselFlight(.05)");assert.equal(run("r.failed"),'closed');
});

test('the two Veil battleships have individual plating and carry their flight hull into the notebook',()=>{
 const run=game(true);freshVeilFleet(run);
 run("const flags=expeditionShips().filter(e=>e.veilFlagship),[first,second]=flags.map(vesselHullMesh);flags.forEach(e=>observeContact(e,'Survey'));");
 assert.ok(run("first!==second&&first.c.some((v,i)=>v!==second.c[i])"));
 assert.ok(run("flags.every(e=>{const book=Object.values(p.notebook).find(n=>n.name===e.name);const view=notebookModel(book,{});return view.mesh===vesselHullMesh(e)&&view.mode===18})"));
 assert.ok(run("first.e.filter(v=>v>.55).length>500&&Math.abs((contactTree(first).hi[2]-contactTree(first).lo[2])*flags[0].scale-490)<20"));
 run("snapshotExpedition();p=JSON.parse(JSON.stringify(p));spawnLocal(true)");
 assert.ok(run("expeditionShips().filter(e=>e.veilFlagship).every(e=>vesselHullMesh(e)===(e.name===flags[0].name?first:second))"));
});

test('every dock has a repeatable interior fitted to its physical setting',()=>{
 const run=game();
 const result=JSON.parse(run(`JSON.stringify((()=>{
  const interiors=new Set(),names=new Set(),frames=new Set();
  let worlds=0,ships=0;
  for(const system of systems){
   p.system=system.name;p.mission=null;p.port=null;spawnLocal();
   for(const port of world.filter(e=>['station','planet'].includes(e.kind)&&!e.gasGiant&&!e.uninhabited)){
    const record=(system.ports||[]).find(e=>e.name===port.name);
    const plan=portVistaPlan(system,port,record),camera=portApronCamera(port,plan);
    if(JSON.stringify(plan)!==JSON.stringify(portVistaPlan(system,port,record)))throw Error(port.name+' changed between visits');
    if(!SIRIUS_ART[plan.plate]||plan.horizon&&!SIRIUS_ART[plan.horizon])throw Error(port.name+' has missing artwork');
    if(!camera.eye.concat(camera.basis.flat()).every(Number.isFinite))throw Error(port.name+' has no valid view');
    if(port.kind==='planet'){
     worlds++;if(!plan.horizon||plan.structure!=='surface')throw Error(port.name+' has no surface');
    }else{
     const dock=berthFrame(port);
     const offset=V.sub(camera.eye,dock.mouth);
     if(plan.horizon||camera.interiorPort!==port||V.dot(offset,dock.axis)>.001||V.dot(camera.basis[2],dock.axis)<.90)throw Error(port.name+' is viewed from outside');
     if(Math.abs(V.dot(offset,dock.basis[0]))<75)throw Error(port.name+' looks down the occupied launch rail');
     if(plan.structure!=='asteroid'&&plan.frame==='rock')throw Error(port.name+' has an unsupported rock face');
     if(port.name.startsWith('Battleship ')){
      ships++;if(plan.structure!=='ship'||!['race','naval'].includes(plan.frame)||!port.carrier||!hasFixedBerth(port)||![36,37].includes(port.model))throw Error(port.name+' is missing its ship hull or receiving lock');
     }
    }
    names.add(system.name+'/'+port.name);frames.add(plan.frame);
    interiors.add(JSON.stringify([plan.plate,plan.frameScale,plan.frameX,plan.pan,plan.face,plan.berthNumber]));
   }
  }
  return {locations:names.size,unique:interiors.size,worlds,ships,frames:[...frames]};
 })())`));
 assert.equal(result.unique,result.locations);assert.ok(result.locations>=190&&result.worlds>25&&result.ships>=12);
 assert.ok(['naval','race','rock','lab','trade','surface'].every(frame=>result.frames.includes(frame)));
});

test('a hangar aperture omits its host while independent contacts and the flight exterior remain visible',()=>{
 const run=game();
 const views=JSON.parse(run(`JSON.stringify((()=>{
  p.system='Dublin';p.port='Battleship Wager';spawnLocal();mode='station';
  const port=laneRoutePort(p.port),cam=portApronCamera(port,portVistaPlan(sys(),port));
  let seen=[];const original=drawContact;drawContact=e=>seen.push(e.id);
  renderWorld(cam,true);const inside=seen.includes(port.id),contacts=seen.length;
  seen=[];renderWorld(lookAt(berthFrame(port).exit,port.pos),true);drawContact=original;
  return {inside,contacts,exterior:seen.includes(port.id)};
 })())`));
 assert.equal(views.inside,false);assert.ok(views.contacts>1);assert.equal(views.exterior,true);
});

test('landing gear touches each hull and fitted ship footprints fit the photographed floors',()=>{
 const run=game();
 assert.equal(run(`(()=>{
  const aspects=[390/844,16/10,21/9],ports=Object.keys(hangarDecks);
  for(const [i,s] of U.ships.entries()){
   p.ship=i;const hull=shipMesh(s.model),sockets=parkedGearSockets(hull);
   if(sockets.length!==3)throw Error(s.name+' lacks three landing supports');
   for(const socket of sockets){
    const local=V.mul(socket,1/pilotHullScale);
    if(!meshContact(hull,V.sub(local,[0,.035,0]),[0,1,0],.036))throw Error(s.name+' has a detached strut');
   }
   for(const [j,aspect] of aspects.entries()){
    const plan={...portVistaPlan(sys(),world[0]),frame:ports[(i+j)%ports.length],mirror:!!(i%2)};
    const layout=parkedLayout({plan},aspect);
    if(!layout)throw Error(s.name+' cannot fit '+plan.frame+' at '+aspect);
    const {cam,pad,floor,envelope,service}=layout,ly=Math.tan(cam.fov/2);
    const cart=contactTree(service.mesh),left=service.offset[0]+cart.lo[0],right=service.offset[0]+cart.hi[0];
    if(!(right<=envelope.lo[0]-.47||left>=envelope.hi[0]+.47))throw Error(s.name+' intersects service cart');
    const cable=apronPowerLead(service,sockets,layout.direction),plug=cable.at(-1);
    const attached=sockets.some(([x,,z])=>[-1,1].some(side=>dist(plug,
      mountToWorld([x*1.08+side*.19,.18,z*1.035],[0,0,0],layout.direction,1))<1e-6));
    if(!attached||cable.some(pt=>pt[1]<.029)||Math.abs(dist(plug,cable.at(-2))-.095)>.0001)throw Error(s.name+' has an unseated lead');
    for(const x of [left,right])for(const z of [cart.lo[2],cart.hi[2]]){
     const q=SpaceRenderer.prototype.project.call({cam,lens:[ly*aspect,ly]},V.add(floor,[x,0,z+service.offset[2]]));
     if(q.x<pad.left||q.x>pad.right||q.y<pad.back||q.y>pad.front)throw Error(plan.frame+' service cart crosses the photographed floor');
    }
    for(const x of [envelope.lo[0],envelope.hi[0]])for(const z of [envelope.lo[2],envelope.hi[2]]){
     const screen=SpaceRenderer.prototype.project.call({cam,lens:[ly*aspect,ly]},V.add(floor,[x,0,z]));
     if(screen.x<pad.left||screen.x>pad.right||screen.y<pad.back||screen.y>pad.front)throw Error(s.name+' crosses a fixed prop');
    }
   }
  }
  return true;
 })()`),true);
});

test('civilian boarding stairs stand on the deck and clear the nose on either side of the cockpit',()=>{
 const run=game();const result=run(`(()=>{
   let gap=Infinity,orientations=0;
   for(const i of [0,1]){
     const hull=Models.ship(i);
     for(const side of [-1,1])for(const clearance of [1.45,1.8]){
       const {at,mesh}=boardingSteps(hull,clearance,side);
       if(Math.abs(contactTree(mesh).lo[1])>.003)throw Error('Stair wheel clear of floor');
       const sill=V.mul(hull.boardingSill,pilotHullScale),top=clearance+sill[1]-.45;
       const tread=meshContact(mesh,[0,top+.25,.28],[0,-1,0],.4);
       if(!tread||Math.abs(tread.distance-.25)>.001)throw Error('Landing height');
       for(let j=0;j<mesh.p.length;j+=9){
         const local=V.mul(V.sub(V.add(at,mesh.p.slice(j,j+3)),[0,clearance,0]),1/pilotHullScale);
         const hit=meshContact(hull,[side*3,local[1],local[2]],[-side,0,0],3);
         if(hit)gap=Math.min(gap,(side*local[0]-(3-hit.distance))*pilotHullScale);
       }
       orientations++;
     }
   }
   return {gap,orientations};
 })()`);
 assert.equal(result.orientations,8);assert.ok(result.gap>.025&&result.gap<.4,JSON.stringify(result));
});

test('Eisenmark has eight surveyed lines, a separate landing ring and a safe entry outside the primary',()=>{
 const run=game();run("p.system='New Berlin';spawnLocal();const capital=laneRoutePort('New Berlin'),ring=eisenmarkInboundRelay()");
 assert.equal(run("world.filter(e=>e.kind==='lane').length"),66);
 assert.equal(run("new Set(world.filter(e=>e.kind==='lane').map(e=>e.laneRoute)).size"),8);
 assert.equal(run("ring.pos.join()"),'31815,0,22613');
 assert.ok(run(`world.filter(e=>e.kind==='lane').map(e=>e.eisenmarkRing).sort((a,b)=>a-b).every((n,i)=>n===i+1)`));
 assert.equal(run("ring.name"),'New Berlin ↔ Brandenburg Border Station · relay 50');
 assert.ok(run("coupledExit(ring,[1,0,0]).gridIndex===0&&coupledExit(ring,[-1,0,0]).gridIndex===ring.gridRings.length-1"));
 assert.match(run("gridRing(['New Berlin → gate:Frankfurt',0]).name"),/ · relay 40$/);
 assert.match(run("gridRing(['New Berlin → gate:Frankfurt',6]).name"),/ · relay 46$/);
 assert.equal(run("berthFrame(capital).mouth.join()"),'51956,0,9796');
 assert.ok(run("capital.r===58000&&laneRoutePort('Kiln Moon').uninhabited&&environmentAt([0,0,0]).stellarDamage>0&&!environmentAt(flight.pos).stellarDamage"));
 run("delete p.eisenmarkSurvey;p.loc={pos:[200,50,-800]};p.port=null;spawnLocal(true)");
 assert.ok(run("!chartedEisenmark()&&flight.pos.join()==='200,50,-800'"));
});

test('Eisenmark gives a solo inbound pilot a timed receiving window and a repeatable patrol checkpoint',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=9;p.system='New Berlin';
 p.mission={source:'story',index:9,kesselRevision:2,step:3,n:0,system:p.system};
 spawnLocal();enterFlight();const hole=laneRoutePort('hole:Sigma-13'),relay=eisenmarkInboundRelay();
 flight.pos=V.add(hole.pos,[0,0,130]);updateKesselFlight(4.9);`);
 assert.ok(run("!expeditionShips().length&&expeditionState().phase==='start'"));
 run("updateKesselFlight(.2);const watch=expeditionShips().filter(e=>e.eisenmarkWatch);");
 assert.ok(run("watch.length===9&&watch.filter(e=>e.gunboat).length===6&&watch.every(e=>!isHostile(e)&&!isFriendly(e))"));
 assert.ok(run("kesselObjective()===relay&&coupledExit(relay,[0,0,1]).gridIndex===0"));
 assert.equal(run("DisplayNames.text(relay.name)"),'To Eisenmark · relay 50');
 assert.ok(run("eisenmarkOrders(expeditionState())[0].includes('relay '+relay.eisenmarkRing+' ')"));
 run("boardExpeditionLane(relay)");assert.ok(run("watch.every(e=>!e.pendingLane&&!e.npcLane)"));
 run("updateKesselFlight(40);const elapsed=expeditionState().eisenmarkApproach.elapsed;save();spawnLocal(true);enterFlight()");
 assert.ok(run("expeditionState().eisenmarkApproach.elapsed===elapsed&&expeditionState().heard.includes('house')&&expeditionShips().length===9"));
 assert.equal(run("DisplayNames.text(eisenmarkInboundRelay().name)"),'To Eisenmark · relay 50');
 run("updateKesselFlight(140);const failed=mode==='dead'&&expeditionState().eisenmarkApproach.failed;respawn();");
 assert.ok(run("failed&&mode==='flight'&&!expeditionState().eisenmarkApproach.failed&&dist(flight.pos,hole.pos)<300"));
 run("flight.pos=V.add(relay.pos,[8200,0,0]);updateKesselFlight(9);const worldPort=laneRoutePort('New Berlin');");
 assert.ok(run("kesselBerth()===worldPort&&kesselObjective()===worldPort&&dockingAllowed(worldPort)"));
 run("mountViewer=()=>{};dockAt(worldPort)");assert.ok(run("p.port==='New Berlin'&&step().kesselRoom==='scales'"));
});

test('quarantine buoys enclose both Eisenmark wrecks and their equipment survives a return visit',()=>{
 const run=game();
 run(`p.system='New Berlin';spawnLocal();
 const wreck=world.find(e=>e.name==='Breaker squadron wreck'),union=world.find(e=>e.name==='Union tender Seven');
 const count=name=>inventoryCounts()[U.guns.findIndex(g=>g.name===name)]||0;
 const guns=count(wreck.loot),turrets=count(wreck.additionalGun),unionGuns=count(union.loot);
 const radioactive=[wreck,union].every(w=>environmentAt(w.pos).radiation>0);
 searchWreck(wreck);searchWreck(union);spawnLocal();searchWreck(world.find(e=>e.name===wreck.name));`);
 assert.equal(run("world.filter(e=>e.quarantineLight).length"),64);
 assert.ok(run("radioactive&&count(wreck.loot)===guns+2&&count(wreck.additionalGun)===turrets+1&&count(union.loot)===unionGuns+2"));
});

test('Salt Wren carries both guns above the deck through train, elevation and recoil',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=9;p.system='New Berlin';
 p.mission={source:'story',index:9,kesselRevision:2,step:5,n:0,system:p.system};
 spawnLocal();enterFlight();
 const flag=expeditionShip('inspector'),hull=vesselHullMesh(flag),b=V.basis(flag.yaw,flag.pitch,flag.roll);
 flag.batteries=[];`);
 assert.equal(run('flag.name'),'IDS Salt Wren');
 assert.equal(run(`(()=>{
  for(const i of [0,1]){
   const {anchor,pivot,size}=defenseMount(flag,i);
   // The bearing race touches the finished pad all the way around.
   for(let j=0;j<16;j++){
    const a=j*Math.PI/8,start=mountToWorld([.68*Math.cos(a),.2,.68*Math.sin(a)],anchor,b,size);
    const skin=orientedMeshContact(hull,flag.pos,b,flag.scale,start,V.mul(b[1],-1));
    if(!skin||Math.abs(skin.distance-size*.2)>1e-6)return 'unseated bearing';
    for(const pitch of [-Math.PI/2,-.21,0,.24,.6,1,1.32,Math.PI/2]){
     flag.batteries[i]=mountToWorld(V.basis(a,pitch)[2],[0,0,0],b,1);
     for(const age of [0,1]){
      const gun=defenseBatteryPose(flag,i,0,age),other=defenseBatteryPose(flag,i,1,age);
      const {breech,aim,axis}=gun,above=V.dot(axis,b[1]);
      if(above<Math.sin(-Math.PI/12)-1e-8||above>Math.sin(4*Math.PI/9)+1e-8)return 'elevation';
      const centre=V.mix(gun.muzzle,other.muzzle,.5);
      if(dist(centre,V.add(pivot,V.mul(axis,size*(age?1.66:1.53))))>1e-6)return 'pivot';
      const end=V.add(breech,V.mul(b[1],.002));
      if(sweepHullMesh(Landmarks.cruiserBarrels(),breech,end,aim,size,hull,flag.pos,b,flag.scale,true))return 'deck';
      if(sweepHullMesh(Landmarks.cruiserBarrels(),breech,end,aim,size,Landmarks.flagshipCradle(),anchor,gun.b,size,true))return 'cheeks';
     }
    }
   }
  }
  return 'clear';
 })()`),'clear');
 run(`const fired=[];launchBolt=(origin,velocity)=>fired.push({origin,velocity});
 Object.assign(flag,{fire:0,batteryReload:[0,50],batteryTube:[0,1]});
 const train=(yaw,pitch)=>{
   const axis=flag.batteries[0]=mountToWorld(V.basis(yaw,pitch)[2],[0,0,0],b,1);
   updateDefenseBattery(flag,{pos:V.add(defenseMount(flag,0).pivot,V.mul(axis,250))},.1);
 };`);
 assert.ok(run('train(Math.PI,-.18);!fired.length&&!flag.batteryReload[0]'));
 assert.ok(run('train(0,0);fired.length===1&&dist(fired[0].origin,defenseBatteryPose(flag,0,1,0).muzzle)<1e-6'));
});

test('the outbound gate inspection holds the convoy until Marta answers the upper battleship and the examiner clears both ships',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=9;p.system='New Berlin';
 p.mission={source:'story',index:9,kesselRevision:2,step:5,n:0,system:p.system};
 spawnLocal();enterFlight();const s=expeditionState(),papers=s.eisenmarkInspection,gate=kesselPortal(),marta=expeditionShip('marta'),flag=expeditionShip('inspector');
 flight.pos=V.add(berthFrame(laneRoutePort('New Berlin')).exit,[0,35,50]);updateKesselFlight(1.1);
 const opening=expeditionShips().filter(e=>e.eisenmarkWatch);for(let i=0;i<50;i++){updateRadio(1);updateKesselFlight(1)}
 const lane=kesselLane();boardExpeditionLane(lane);
 flight.pos=V.add(gate.pos,[0,0,1500]);flight.throttle=.6;flight.vel=[0,0,-60];
 exitExpeditionLane(lane);
 const released=flight.throttle===0&&flight.vel[2]===-60;
 flight.throttle=.18;updateKesselFlight(1);
 const handFlown=flight.throttle===.18;flight.pos=V.add(gate.pos,[0,0,6999]);
 for(let i=0;i<18;i++){updateRadio(1);updateKesselFlight(1)}
 const waited=s.phase==='inspect'&&papers.heard.includes('halt')&&!papers.heard.includes('bluff')&&holdExpedition(gate);
 marta.pos=V.add(flight.pos,[35,0,0]);for(let i=0;i<45;i++){updateRadio(1);updateKesselFlight(1)}`);
 assert.ok(run("released&&handFlown"));
 assert.ok(run("opening.length===23&&opening.filter(e=>e.vesselClass==='Directorate cruiser').length===14&&opening.every(e=>!e.pendingLane)"));
 assert.ok(run("flag.pos[1]-gate.pos[1]===700&&expeditionShip('lowerFlag').pos[1]-gate.pos[1]===-700"));
 assert.ok(run("waited&&papers.heard.join()==='freight,bill,papersCourse,halt,bluff,papersClear,papersAside'&&expeditionCrossing(gate)"));
 run("hurt(flag,1);const challenge=opening.every(isHostile);save();spawnLocal(true);enterFlight();const remembered=expeditionShips().filter(e=>e.eisenmarkWatch).every(isHostile);kesselCasualty(expeditionShip('marta'));const lost=mode==='dead';respawn()");
 assert.ok(run("challenge&&remembered&&lost&&mode==='flight'&&expeditionShip('marta')&&!expeditionState().eisenmarkInspection.challenged"));
});

test('Tin Kettle seats both gun shoes on the drive and keel and carries the two running lights',()=>{
 const run=game(true);
 run(`const tanker=Models.ship(45),pedestals=[0,1].map(i=>turretSocket(45,i,tanker))`);
 assert.ok(run(`pedestals.every((seat,i)=>seat.normal[1]===(i?-1:1)&&
  Math.hypot(seat.surface[0]-tanker.turretPads[i][0],seat.surface[2]-tanker.turretPads[i][1])<1e-6&&
  [pilotHullScale,5].every(scale=>gunShoeError(tanker,seat,scale)<.002))`));
 assert.ok(run('pedestals[0].surface[0]>.75&&pedestals[0].surface[1]<.4'));
 assert.ok(run(`tanker.runningLights.length===2&&tanker.runningLights.every(({side,pos})=>
  side*pos[0]>.7&&pos[2]>1.5&&meshContact(tanker,pos,[-side,0,0],.05))`));
});

test('crossing with Marta leaves the radio clear for the receiving lane instructions',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=9;p.system='New Berlin';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:5,n:0,system:p.system};
 spawnLocal();enterFlight();kesselPhase('open');radio=null;
 const printMarta=e=>JSON.stringify([scannedVesselId(e),npcHullFinish(e)]);
 const paint=printMarta(expeditionShip('marta'));
 const lines=[],transmit=say;say=(line,...rest)=>{lines.push(line);transmit(line,...rest)};
 const gate=kesselPortal();flight.pos=V.add(gate.pos,[0,0,-150]);transitStart(gate);
 const clearance=radio?.portalClearance===gate.id;
 finishPortalTransit(transit)`);
 assert.ok(run("clearance&&!radio?.portalClearance"));
 assert.ok(run("p.system==='Frankfurt'&&expeditionLeg()==='kesselWater'&&expeditionShip('marta')"));
 assert.ok(run("paint===printMarta(expeditionShip('marta'))&&paint===printMarta({model:45,pastExpeditionRole:'marta'})"));
 assert.ok(run("paint!==printMarta({model:45,id:77,name:'Local carrier'})"));
 assert.doesNotMatch(run("lines.join(' ')"),/Assignment route set/);
 run('updateKesselFlight(2.1)');
 assert.ok(run("kesselLane().gridIndex===0&&radio.speaker==='Marta Seifert'"));
});

test('the gate never clears a crew transmission that supersedes or prevents its entry call',()=>{
 for(const before of [true,false]){
  const run=game(true);
  run(`p=newPilot('classic');p.chapter=9;p.system='New Berlin';p.port=null;
  p.mission={source:'story',index:9,kesselRevision:2,step:5,n:0,system:p.system};
  spawnLocal();enterFlight();kesselPhase('open');radio=null;
  const gate=kesselPortal();flight.pos=V.add(gate.pos,[0,0,-150]);
  const call=()=>say('Stay with me.','Marta Seifert',2);
  if(${before})call();transitStart(gate);if(!${before})call();
  const incoming=radio;finishPortalTransit(transit)`);
  assert.ok(run("radio===incoming&&radio.speaker==='Marta Seifert'&&!radio.portalClearance"));
 }
});

test('Forge Vale water convoy uses both surveyed freight lines, the final free flight and Marta’s landing call',()=>{
 const run=game();run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(s=>s.expedition==='kesselWater'),n:0,system:p.system};
 spawnLocal();enterFlight();let s=expeditionState(),water=s.forgeConvoy,shore=laneRoutePort('Holstein'),ring=berthFrame(shore).mouth;`);
 assert.equal(run("world.filter(e=>e.eisenmarkWatch&&!isHostile(e)).length"),33);
 assert.equal(run("shore.r===52000&&shore.texture==='ocean'&&world.filter(e=>e.kind==='planet'&&e.uninhabited).length===2"),true);
 assert.equal(run("forgeLanes.map(l=>l.rings.length).join('/')"),'7/9/10');
 assert.equal(run("forgeEscapeHole().controlled&&forgeEscapeHole()!==laneRoutePort('hole:Hamburg')"),true);
 run("s.age=2;updateKesselFlight(.05)");assert.equal(run('kesselLane().laneRoute'),'gate:New Berlin → Mannheim Station');
 run("flight.pos=laneRoutePort('Mannheim Station').pos.slice();updateKesselFlight(.05);exitKesselLane()");
 assert.equal(run('kesselLane().laneRoute'),'Mannheim Station → Mainz Storage Facility');
 run("flight.pos=laneRoutePort('Mainz Storage Facility').pos.slice();updateKesselFlight(.05);exitKesselLane()");
 assert.equal(run('s.phase'),'approach');assert.equal(run("kesselBerth()===null&&dist(flight.pos,ring)>5000"),true);
 run("flight.pos=ring.slice();expeditionShip('marta').pos=V.add(ring,[6000,0,0]);for(let i=0;i<9;i++){if(radio)radio.time=0;updateKesselFlight(.05)}");
 assert.equal(run("water.heard.join('/')"),'waterArrival/lockup/waterStores/newPort');assert.equal(run('kesselBerth()'),null);
 run("expeditionShip('marta').pos=V.add(ring,[0,20,110]);for(let i=0;i<4;i++){if(radio)radio.time=0;updateKesselFlight(.05)}");
 assert.equal(run("kesselBerth()===shore&&water.heard.at(-1)==='wetFarewell'"),true);
});
test('the charted prototype slips and mine lights retain their geography on a return visit',()=>{
 const run=game();run("p.system='Frankfurt';spawnLocal();let dots=world.filter(e=>e.forgeBuoy);");
 assert.equal(run("dots.length===22&&world.filter(e=>e.kind==='kesselFrame').length===63"),true);
 assert.equal(run("yardChannel('inbound').every((a,i,list)=>!i||dist(a,list[i-1])<700)"),true);
 assert.equal(run("new Set(prototypeBerths().map(s=>s.hull.join(','))).size"),9);
 assert.equal(run("loadedPrototypeBerths().map(([i])=>i+1).join('/')"),'3/4/5/6/7/9');
 assert.equal(run("forgeTracks.length"),15);
 assert.equal(run("forgeBuoys.inbound.concat(forgeBuoys.outbound).every(insideForgePassage)&&world.filter(e=>e.forgeMine!=null).every(e=>!insideForgePassage(e.pos))"),true);
 assert.equal(run("world.filter(e=>e.forgeMine!=null).length>100"),true);
 assert.equal(run("laneRoutePort('Bruchsal Base').amberRest&&portVistaPlan(sys(),laneRoutePort('Bruchsal Base')).structure==='asteroid'"),true);
 run("let testMine=world.find(e=>e.forgeMine!=null).forgeMine;explodeHazard(world.find(e=>e.forgeMine===testMine));spawnLocal();");
 assert.equal(run("world.some(e=>e.forgeMine===testMine)"),false);
 run("delete p.forgeSurvey;p.loc={pos:[1000,0,3100]};p.port=null;spawnLocal(true)");
 assert.equal(run("!chartedForge()&&prototypeBerths().length===3&&dist(flight.pos,p.loc.pos)===0"),true);
});
test('each working Forge Vale service head reaches the live hull and retracts physically after a loss',()=>{
 const run=game();run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselYard'),n:0,system:p.system};
 spawnLocal();enterFlight();kesselPhase('attack');let heads=world.filter(e=>e.forgeSocket&&!e.ramOuter);`);
 assert.equal(run('heads.length'),12);
 assert.equal(run(`heads.every(head=>{
  const hull=expeditionShip(head.forgeSocket),axis=V.basis(head.yaw,head.pitch,0)[2],tip=V.add(head.pos,V.mul(axis,head.ramLength/2));
  const hit=orientedMeshContact(shipMesh(hull.model),hull.pos,V.basis(hull.yaw,hull.pitch,hull.roll),hull.scale,V.sub(tip,axis),axis,2);
  return hit&&Math.abs(hit.distance-1)<.02;
 })`),true);
 run("let head=heads[0],mate=expeditionShip(head.forgeSocket);hurt(mate,1e6);updateKesselFlight(.5)");
 assert.equal(run("head.ramExtension>0&&head.ramExtension<1&&dist(head.pos,head.full)>.5"),true);
 run('updateKesselFlight(3)');assert.equal(run('dist(head.pos,head.park)<.01'),true);
});
test('the Amber Rest sortie deploys on Otto’s approach, releases reserves after two losses and admits Rook after ten',()=>{
 const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselRelief'),n:0,system:p.system};
 spawnLocal();enterFlight();let s=expeditionState(),r=s.amberDefense,base=laneRoutePort('Bruchsal Base'),otto=expeditionShip('otto');
 function at(x){return V.add(base.pos,[x,0,0])}function tick(){if(radio)radio.time=0;updateKesselFlight(.05)}
 function kill(role){hurt(expeditionShip(role),1e6,1e6,'laser',false)}
 flight.pos=at(2400);otto.pos=at(6500);maneuver('formation',otto);tick();save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();resumeExpeditionLane();s=expeditionState();r=s.amberDefense;otto=expeditionShip('otto');base=laneRoutePort('Bruchsal Base');`);
 assert.equal(run("flight.autoMode==='formation'&&getE(flight.auto)===otto"),true);
 assert.equal(run('r.engaged||expeditionHostiles().length'),0);
 run('otto.pos=at(5500);tick()');
 assert.equal(run("expeditionHostiles().length===5&&expeditionShips().filter(q=>q.amberWing==='press').length===5&&r.broken"),true);
 assert.equal(run("kesselBerth()"),null);
 run("kill('assault0');tick()");assert.equal(run('!!r.reinforced'),false);
 run("kill('assault1');tick()");assert.equal(run("expeditionHostiles().length"),8);
 run("kill('press0');kill('press1');tick();save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();resumeExpeditionLane();s=expeditionState();r=s.amberDefense;base=laneRoutePort('Bruchsal Base');tick()");
 assert.equal(run("expeditionHostiles().length===8&&expeditionShips().filter(q=>q.amberWing==='press').length===3&&[...r.heard,...r.calls].includes('pressTwoLost')"),true);
 run("for(const e of expeditionHostiles().slice(0,5))kill(e.expeditionRole);tick()");
 assert.equal(run("kesselBerth()===null&&[...r.calls,...r.heard].includes('pressSeven')"),true);
 run("for(const e of expeditionHostiles().slice(0,2))kill(e.expeditionRole);tick()");
 assert.ok(run("kesselBerth()===null&&!r.calls.includes('pressSeven')"));
 run("kill(expeditionHostiles()[0].expeditionRole);tick()");
 assert.equal(run("kesselBerth()===base&&r.calls.includes('welcome')"),true);
 assert.ok(run("r.calls.every(key=>key==='pressDock'||key==='welcome')"));
 // Continue an old save with a superseded count still queued.
 run("radio=null;r.calls.unshift('pressSeven');r.orderRecording={key:'pressSeven',remaining:4};tick()");
 assert.ok(run("!r.orderRecording&&radio.flightOrder==='pressDock'&&!r.calls.includes('pressSeven')"));
 run("let local=expeditionShip('press2');local.pos=berthFrame(base).exit;moveKesselShip(local,.05);for(let i=0;i<1200&&!local.docked;i++)moveKesselShip(local,.05);");
 assert.equal(run("local.docked&&r.landed.includes('press2')"),true);
});
test('the Forge sensor bounds include every tilted passage corner, light and clearing',()=>{
 const run=game(true);
 assert.ok(run(`forgeTracks.every(t=>Array.from({length:8},(_,k)=>t.basis.reduce((pos,axis,i)=>
  V.add(pos,V.mul(axis,t.half[i]*(k&(1<<i)?.999:-.999))),t.pos)).every(insideForgePassage))`));
 assert.ok(run(`Object.values(forgeBuoys).every(points=>points.slice(1).every((point,i)=>
  insideForgePassage(V.add(V.mix(points[i],point,.5),[0,74.95,0]))))`));
 assert.ok(run("insideForgePassage([-24059,3500,-45620])&&!insideForgePassage([-24059,3501,-45620])"));
});

test('leaving Otto without cover restores a playable shore checkpoint and preserves pre-survey sorties',()=>{
 const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselRelief'),n:0,system:p.system};
 spawnLocal();enterFlight();let base=laneRoutePort('Bruchsal Base');flight.pos=berthFrame(laneRoutePort('Holstein')).exit;updateKesselFlight(.05);
 expeditionShip('otto').pos=V.add(base.pos,[4700,0,0]);flight.pos=V.add(base.pos,[12000,0,0]);updateKesselFlight(.05);`);
 assert.equal(run("mode==='dead'&&expeditionState().amberDefense.failed"),true);
 run('respawn()');assert.equal(run("mode==='flight'&&!expeditionState().amberDefense.failed&&!expeditionHostiles().length"),true);
 run("delete p.forgeSurvey;delete p.mission.expeditionState;spawnLocal(true);enterFlight()");
 assert.equal(run('!!expeditionState().amberDefense'),false);
});
test('the Forge strike wing uses its seven individual entry clearances and retains a saved lamp heading',()=>{
 const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselYard'),n:0,system:p.system};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.forgeSortie,otto=expeditionShip('otto');flight.pos=berthFrame(laneRoutePort('Bruchsal Base')).exit;updateKesselFlight(.05);
 let waiting=expeditionShip('rebel4').pos.slice();`);
 assert.equal(run("expeditionShips().length===7&&getE(flight.auto)===otto&&r.launched"),true);
 run("let origin=flight.pos.slice();for(let i=0;i<100;i++)updateFlight(.15);");
 assert.ok(run("!forgeDepartureBroadcast(s)&&departureRelay()==='Riveter'"));
 run("consoleCommand('launchFeed');let normal=flightCamera(.05);");assert.equal(run("forgeDepartureBroadcast(s)&&normal.eye.every(Number.isFinite)&&dist(origin,flight.pos)>1000&&dist(flight.pos,otto.pos)<550"),true);
 run("leaveFlightBroadcast()");assert.equal(run("!forgeDepartureBroadcast(s)&&getE(flight.auto)===otto"),true);
 run("otto.pos=forgeRally.slice();flight.pos=forgeRally.slice();updateKesselFlight(.1);r.clock=r.stagedAt+16;for(const e of expeditionShips())moveForgeWing(e,s,1)");
 assert.equal(run("s.phase==='inbound'&&dist(expeditionShip('rebel4').pos,waiting)<.01&&V.len(expeditionShip('rebel3').vel)>100"),true);
 run("flight.pos=forgeBuoys.inbound[0].slice();updateKesselFlight(.1);maneuver('goto',kesselChannelFix());save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();resumeExpeditionLane();s=expeditionState();");
 assert.equal(run("getE(flight.auto).forgeBuoy==='inbound'&&getE(flight.auto).forgeMark===1"),true);
 assert.equal(run("environmentAt(V.add(forgeMineCenter,[0,4400,0])).radiation>1&&forgeBuoys.inbound.every(pt=>environmentAt(pt).radiation===0)"),true);
});
test('the shipyard sends separate three-ship reserves for each of the four observed combat losses',()=>{
 const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselYard'),n:0,system:p.system};spawnLocal();enterFlight();kesselPhase('attack');
 let s=expeditionState(),r=s.forgeSortie;
 function strike(role){hurt(expeditionShip(role),1e6,1e6,'laser',false);updateKesselFlight(.05)}
 function count(){return expeditionShips().filter(e=>e.forgeInterceptor!=null).length}`);
 assert.equal(run("forgeYardWatch.length===10&&expeditionShips().filter(q=>q.forgeWatch).length===10"),true);
 run("strike('forgeWatch3');strike('forgeWatch6')");assert.equal(run("count()"),0);
 for(const [role,count] of [['forgeWatch0',3],['forgeWatch4',6],['forgeWatch7',9],['prototype2',12]]){
  run("strike('"+role+"')");assert.equal(run('count()'),count);
 }
 run("save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();s=expeditionState();buildForgeGuard(s);buildForgeGuard(s)");
 assert.equal(run("count()===12&&s.forgeSortie.reserves.every(Boolean)&&!expeditionShip('forgeWatch7')"),true);
});
test('all six Forge Vale berths lead to their matching impact and the wreckage survives a return',()=>{
 const expected={3:[5,9,6,7,4],4:[9,7,5,3,6],5:[3,7,4,9,6],6:[7,9,3,5,4],7:[6,5,4,9,3],9:[4,3,6,7,5]};
 for(const [first,order] of Object.entries(expected)){
  const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
   p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselYard'),n:0,system:p.system};
   spawnLocal();enterFlight();kesselPhase('attack');let s=expeditionState(),r=s.forgeSortie;
   r.battleAt=1;r.clock=61;flight.pos=forgeBuoys.inbound.at(-1).slice();
   let hull=expeditionShip('prototype'+(${first}-1));hull.shield=0;hurt(hull,hull.health*.91,0,'laser');
   function tick(){updateForgeStrike(s,.05)}
   for(const [slot,delay,cue] of pressLossOrders){r.heard.push(cue);tick()}
   r.heard.push('pressSilent','pressAnswer','stay');r.clock+=8;tick();`);
  assert.equal(run("s.phase"),'outbound');
  assert.equal(run("r.impactSlip"),order[0]);
  run("let anja=expeditionShip('anja');moveForgeStrike(anja,s,.05)");
  assert.equal(run("r.impactAt"),undefined);
  run("anja.pos=forgeSlips[r.impactSlip-1].hull.slice();moveForgeStrike(anja,s,.05)");
  assert.equal(run("r.calls.includes('pressGoodbye')&&!r.impactAt"),true);
  run("r.heard.push('pressGoodbye');moveForgeStrike(anja,s,.05);");
  assert.equal(run("p.kesselAnjaLost&&!expeditionShip('anja')"),true);
  for(const [delay,gone] of [[1.9,0],[2,1],[4,3],[6,5],[8,5]]){
   run('r.clock=r.impactAt+'+delay+';tick()');
   assert.deepEqual(JSON.parse(run("JSON.stringify(s.lost.filter(q=>q.startsWith('prototype')).map(q=>Number(q.slice(9))+1))")),[Number(first),...order.slice(0,gone)]);
   if(delay===4)run("save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();s=expeditionState();r=s.forgeSortie");
  }
  assert.equal(run("p.kesselShipsDestroyed===6&&new Set(p.forgeRuinedSlips).size===6"),true);
  run("spawnLocal(true)");
  assert.equal(run("world.every(e=>!p.forgeRuinedSlips.includes(e.forgeSlip)||e.forgeBroken)&&!world.some(e=>e.slipMember==='cross'&&!e.dead&&p.forgeRuinedSlips.includes(e.forgeSlip))"),true);
 }
});
test('Tidehaven has two distinct Forge crossings, 41 surveyed lane rings and a navigable orbital ring',()=>{
 const run=game();run("p=newPilot('free');p.system='Hamburg';spawnLocal();let coast=laneRoutePort('Hamburg'),rings=world.filter(q=>q.kind==='lane'),hole=tidehavenSecret()");
 assert.equal(run("tidehavenLanes.length===5&&tidehavenLanes.every(row=>world.some(q=>q.laneRoute===row.from+' → '+row.to))"),true);
 assert.equal(run("tidehavenLanes.reduce((n,lane)=>n+lane.rings.length,0)"),41);
 assert.equal(run("tidehavenPorts.every(([name,x,z])=>{const e=laneRoutePort(name);return e&&dist(chartOrigin(e),[x,0,z])<.01})"),true);
 assert.equal(run("dist(hole.pos,laneRoutePort('hole:Frankfurt').pos)>34000&&dist(berthFrame(coast).mouth,[44130,0,-30345])<.01&&coast.r>=50000"),true);
 assert.equal(run("hazardZones.filter(q=>q.kind==='dust').length===4&&environmentAt([0,0,0]).stellarDamage===10000"),true);
 run("p.port=null;delete p.tidehavenSurvey;p.loc={pos:[70,130,660]};spawnLocal(true)");
 assert.equal(run("!chartedTidehaven()&&dist(flight.pos,p.loc.pos)<.01"),true);
});
test('two distinct capital ships emerge at the Tidehaven crossing and clearance survives a radio reload',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=9;p.system='Hamburg';p.port=null;
 p.mission={source:'story',index:9,step:11,kesselRevision:2,system:p.system};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.tidalFlight;const stepClock=dt=>{if(radio)radio.time=0;updateKesselFlight(dt)};
 stepClock(3.95)`);
 assert.equal(run("!expeditionShip('pursuit')&&!laneRoutePort('Battleship Night Ferry')&&dist(flight.pos,expeditionShip('otto').pos)<200"),true);
 run("stepClock(.05);let hostile=expeditionShip('pursuit');moveKesselShip(hostile,.05)");
 assert.equal(run("s.phase==='trap'&&hostile.cloak>.99&&!sensorVisible(hostile)&&r.calls.includes('tidalTrap')"),true);
 run("stepClock(5.9);moveKesselShip(hostile,.05);stepClock(.11);let port=laneRoutePort('Battleship Night Ferry');");
 assert.equal(run("s.phase==='reveal'&&dist(hostile.pos,tidehavenPursuit)<.01&&dist(port.pos,tidehavenCarrier)<.01&&port!==kesselBerth()"),true);
 run("for(let i=0;i<3;i++)stepClock(.05);save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();s=expeditionState();r=s.tidalFlight;for(let i=0;i<15;i++)stepClock(.1)");
 assert.equal(run("s.phase==='berth'&&r.heard.join('/')==='tidalTrap/tidalHail/tidalBerth'&&world.filter(e=>e.name==='Battleship Night Ferry').length===1"),true);
 run("port=kesselBerth();let otto=expeditionShip('otto');flight.pos=berthFrame(port).mouth;holdExpedition(port)");
 assert.equal(run("r.waiting&&!r.landed"),true);
 run("for(let i=0;i<1400&&!r.landed;i++)moveKesselShip(otto,.035);stepClock(.05)");
 assert.equal(run("r.landed&&otto.docked&&!r.waiting"),true);
});
test('losing Otto restores the Tidehaven crossing with the two cloaked ships still concealed',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=9;p.system='Hamburg';p.port=null;p.mission={source:'story',index:9,step:11,kesselRevision:2,system:p.system};spawnLocal();enterFlight();updateKesselFlight(.1);flight.pos=V.add(expeditionShip('otto').pos,[6010,0,0]);updateKesselFlight(.1)`);
 assert.equal(run("mode==='dead'&&expeditionState().tidalFlight.failed"),true);
 run("respawn()");assert.equal(run("mode==='flight'&&!expeditionState().tidalFlight.failed&&!expeditionShip('pursuit')&&!laneRoutePort('Battleship Night Ferry')&&dist(flight.pos,expeditionShip('otto').pos)<200"),true);
});
test('the carrier transfers its passengers to the next mission, pays once and retains the signed plans on reload',()=>{
 const run=game(true);run(`mountViewer=()=>{};let slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;p=newPilot('classic');p.chapter=9;p.system='Hamburg';p.port='Battleship Night Ferry';p.credits=2750;
 p.campaignPorts=[{system:'Hamburg',name:p.port,type:'station',carrier:true,owner:'The Order'}];p.kesselAnjaLost=true;p.kesselShipsDestroyed=6;p.kesselShipTotal=6;
 p.mission={source:'story',index:9,step:12,kesselRevision:2,system:p.system,tidalBoarded:true};spawnLocal();stationPage('concourse');showKesselRoom();
 while(p.mission.kesselLine!=='copies')kesselRoomAction('next');kesselRoomAction('next');save();startPilot('classic');showKesselRoom();`);
 assert.equal(run("p.port===ferryName&&p.system==='Hamburg'&&p.credits===2750&&p.kesselPlans==='Vigil'"),true);
 run("while(p.mission)kesselRoomAction('next');save();startPilot('classic')");
 assert.equal(run("p.credits===12750&&p.ferryCrossed&&p.system==='Texas'&&p.port===ferryName&&p.chapter===10&&presidentialRoom()==='brief'&&p.rep.Nomads===-90"),true);
 assert.equal(run("p.campaignPorts.filter(e=>e.name===ferryName).length===1&&dist(laneRoutePort(ferryName).pos,[-18220,100,-72225])<.01"),true);
 run("startPilot('classic');showKesselRoom();kesselRoomAction('next')");assert.equal(run('p.credits'),12750);
});
test('a pre-strike save with an empty slip retains its guard ships and can finish the original withdrawal',()=>{
 const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,step:10,kesselRevision:2,system:p.system};spawnLocal();enterFlight();kesselPhase('attack');
 let s=expeditionState(),r=s.forgeSortie;s.phase='outbound';s.section=10;s.lost.push('prototype2');p.mission.kesselLost=['prototype2'];
 delete r.strikeRevision;r.launched=true;r.stagedAt=20;r.clock=200;p.kesselShipsDestroyed=1;p.kesselRearguard=true;
 spawnLocal(true);enterFlight();s=expeditionState();r=s.forgeSortie;flight.pos=kesselChannelFix().pos.slice();updateKesselFlight(.05)`);
 assert.equal(run("r.legacyStrike&&s.phase==='open'&&p.kesselRearguard&&p.kesselShipsDestroyed===1&&expeditionShip('forgeWatch2')&&!expeditionShip('prototype2')"),true);
});
test('Night Ferry dispatch uses the reciprocal charted hole and the smuggler port in the same orbital survey',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=10;p.ferryCrossed=true;p.system='Texas';p.port=ferryName;
 p.campaignPorts=[{system:p.system,type:'station',name:ferryName,carrier:true,owner:'The Order'}];spawnLocal();stationPage('concourse');startMission('story',10,{signed:true});
 let outbound=rescueMouth('departure'),range=dist(outbound.pos,laneRoutePort(ferryName).pos);`);
 assert.equal(run("p.vigilSurvey===1&&outbound===laneRoutePort('hole:New York')&&range>15700&&range<15740&&world.filter(e=>e.kind==='hole'&&e.destination==='New York').length===1"),true);
 run(`p.system='New York';p.port=null;p.mission.step=2;p.mission.system=p.system;spawnLocal();let inbound=rescueMouth('entry');placeJumpArrival({e:outbound,previous:'Texas',axis:[0,0,1]})`);
 assert.equal(run("outbound.portalIndex===inbound.portalIndex&&inbound===laneRoutePort('hole:Texas')&&dist(flight.pos,inbound.pos)<1000&&dist(inbound.pos,slateSurveyPoint(...hearthPorts['hole:Texas']))<.01"),true);
 assert.equal(run("dist(laneRoutePort('Buffalo Base').pos,slateSurveyPoint(...hearthPorts['Buffalo Base']))<.01"),true);
});
test('the Vigil flight keeps the wing, ten radio orders and a held jump request through reloads',()=>{
 const run=game(true);run(`let slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'Texas',port:ferryName,ferryCrossed:true,campaignPorts:[{name:ferryName,system:'Texas',type:'station',carrier:true,owner:'The Order'}]});
 spawnLocal();stationPage('concourse');startMission('story',10,{signed:true});presidentialAction('next');launch();finishApproach();
 let s=expeditionState(),r=s.vigilDeparture,hole=rescuePortal();function tick(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1)}}
 tick(99);`);
 assert.equal(run("r.heard.length===0&&r.calls.length===0&&rescueObjective()===null"),true);
 assert.equal(run("p.rep['Liberty Navy']===-90&&p.rep['Liberty Rogues']===60&&p.rep['The Order']===60&&p.rep['Corrupt Rheinland Military']===-90"),true);
 run(`tick(85);maneuver('dock',hole);save();startPilot('classic');s=expeditionState();r=s.vigilDeparture;hole=rescuePortal();`);
 assert.equal(run("rescueObjective()===hole&&flight.autoMode==='dock'&&getE(flight.auto)===hole"),true);
 run("tick(1000)");
 assert.deepEqual(Array.from(run("r.heard")),['wake','hole','carbon','steam','cap','peak','parcel','bearing']);
 run(`flight.pos=V.add(hole.pos,[76,0,0]);maneuver('dock',hole);save();startPilot('classic');s=expeditionState();r=s.vigilDeparture;hole=rescuePortal();tick(200)`);
 assert.equal(run("r.waiting&&!transit&&s.phase==='open'&&r.heard.join(',').endsWith('bearing,lip,three')"),true);
 run(`const k=expeditionShip('kade'),w=expeditionShip('ward');hurt(k,10000,10000,'laser',false);k.pos=V.add(hole.pos,[0,20,-60]);w.pos=V.add(hole.pos,[40,0,-85]);tick(1)`);
 assert.equal(run("!!transit&&k.health===k.maxHealth*.9&&!r.waiting"),true);
 run("while(transit)updateFlight(.05)");
 assert.equal(run("p.system==='New York'&&expeditionLeg()==='rescueAmbush'&&dist(flight.pos,slateSurveyPoint(15325,50,83760))<.01&&expeditionShip('kade').health===810"),true);
});
test('the Badlands picket and repair watch keep their separate loadouts, spent stores and mine after reloading',()=>{
 const run=game(true);run(`mountViewer=()=>{};let slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{system:'New York',port:null,chapter:10,vigilSurvey:1,hearthSurvey:1});
 p.mission={source:'story',index:10,step:2,system:p.system,ferryOrigin:'Texas',rescueRevision:1};spawnLocal();enterFlight();
 let s=expeditionState(),foe=expeditionShip('watch0'),guard=expeditionShip('selvedge1'),base=laneRoutePort('Buffalo Base'),hole=rescueMouth('entry');`);
 assert.equal(run("expeditionHostiles().length===5&&expeditionShips().filter(e=>e.watchSlot!=null).length===4&&base.badlandsQuay&&dist(guard.pos,base.pos)<400"),true);
 assert.equal(run("U.ships[foe.hullIndex].registry==='Patriot'&&npcWeaponMounts(foe).length===3&&npcWeaponMounts(foe).every(m=>U.guns[m.index].registry==='Vengeance Mk III')"),true);
 assert.equal(run("U.ships[guard.hullIndex].registry==='Defender'&&npcWeaponMounts(guard).length===5&&guard.torpedoStock===2&&guard.mineStock===20"),true);
 run(`let gear=[];visitNpcEquipment(guard,{mesh:k=>gear.push(k),glow(){}});guard.torpedoStock=0;s.vigilAmbush.clock=10;foe.pos=V.add(hole.pos,[20,0,70]);foe.yaw=foe.pitch=0;flight.pos=V.sub(foe.pos,[0,0,105]);
 moveBadlandsPilot(foe,s,.05);let dropped=world.find(e=>e.badlandsMine);foe.missileStock=3;foe.cmStock=17;foe.fittingHealth={'1':0};save();startPilot('classic');
 s=expeditionState();foe=expeditionShip('watch0');guard=expeditionShip('selvedge1');`);
 assert.equal(run("gear.includes(starkillerRack(guard).key)&&gear.includes('selvedge-starkiller-round')&&gear.includes(npcLauncherRack(guard,'launcher').key)&&U.secondaries[foe.launcherIndex].registry==='Slingshot'"),true);
 assert.ok(run("let dry=[];visitNpcEquipment(guard,{mesh:k=>dry.push(k)});guard.torpedoStock===0&&dry.includes(starkillerRack(guard).key)&&!dry.includes('selvedge-starkiller-round')"));
 assert.equal(run("foe.mineStock===4&&foe.cmStock===17&&foe.missileStock===3&&npcWeaponMounts(foe).length===2&&dist(world.find(e=>e.badlandsMine).pos,dropped.pos)<.01"),true);
 run("let floor=expeditionShip('selvedge0');hurt(floor,10000,10000,'laser',false);hurt(guard,10000,10000,'laser',false);save();startPilot('classic')");
 assert.equal(run("!expeditionShip('selvedge1')&&expeditionShip('selvedge0').health===.9*expeditionShip('selvedge0').maxHealth&&expeditionHostiles().length===5"),true);
});
test('the repair quay uses an open lower tunnel and the moving crane is pickable on its rendered surface',()=>{
 const run=game();run(`p.system='New York';spawnLocal();worldClock=0;const base=laneRoutePort('Buffalo Base'),b=berthFrame(base),parts=[];visitBadlandsQuay(base,{mesh:(...a)=>parts.push(a)},V.basis(base.yaw,base.pitch,base.roll),0);
 const opening=berthBodyContact(base,(m,at,axes,scale)=>orientedMeshContact(m,at,axes,scale,b.exit,V.mul(b.axis,-1),dist(b.mouth,b.exit)+15));
 let jib=parts.find(a=>a[0]==='badlands-crane'),first=jib[4][2].slice(),second;
 const ray=mountToWorld([-34,-13.6,-10],jib[2],jib[4],1),hit=berthSurface(base,ray,jib[4][2],20);
 const lines=parts.filter(a=>a[0].startsWith('badlands-washing-')),later=[];
 visitBadlandsQuay(base,{mesh:(k,build,pos,scale,basis)=>{
  if(k==='badlands-crane')second=basis[2];
  if(k.startsWith('badlands-washing-'))later.push({pos,basis});
 }},V.basis(base.yaw,base.pitch,base.roll),9);`);
 assert.ok(run(`lines.length===3&&lines.every((a,i)=>a[1]().p.length>0&&
  dist(a[2],later[i].pos)<1e-8&&dist(a[4][0],later[i].basis[0])<1e-8&&dist(a[4][1],later[i].basis[1])>.001)`));
 assert.equal(run("base.badlandsQuay&&hasShutters(base)&&!opening&&hit?.distance>5&&hit.distance<12&&dist(first,second)>.05&&portVistaPlan(sys(),base).structure==='asteroid'"),true);
});
test('both surveying modes keep the two Badlands mouths distinct and cross them in both directions',()=>{
 for(const slot of ['free','classic']){
  const run=game(true);run(`p=newPilot('${slot}');p.system='New York';p.port=null;if(p.slot==='classic'){p.chapter=13;p.vigilSurvey=1}spawnLocal();enterFlight();
  rescueSector();const inner=rescueMouth('shortIn'),outer=rescueMouth('shortOut'),mouths=world.filter(e=>e.chartedFold);
  const relativeHeight=outer.pos[1]-inner.pos[1],opening=normAngle(inner.yaw-outer.yaw);
  function cross(from,to){let src=rescueMouth(from);flight.pos=V.add(src.pos,[60,0,0]);maneuver('dock',src);if(!transit)return false;
   while(transit)updateTransit(.1);const other=rescueMouth(to);return dist(flight.pos,other.pos)<350&&V.dot(V.unit(flight.vel),V.basis(other.yaw)[2])>.99}
  `);
  assert.equal(run("mouths.length===2&&relativeHeight===-5000&&Math.abs(Math.abs(opening)-50*Math.PI/180)<1e-5&&dist(inner.pos,outer.pos)>50000"),true);
  assert.equal(run("cross('shortIn','shortOut')&&cross('shortOut','shortIn')"),true);
 }
});
test('the Badlands receiver scrambles six masked light fighters and needs both objectives in either order',()=>{
 for(const receiverFirst of [true,false]){
  const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
  p=newPilot('classic');Object.assign(p,{system:'New York',port:null,chapter:10,vigilSurvey:1,hearthSurvey:1});
  p.mission={source:'story',index:10,step:5,system:p.system,ferryOrigin:'Texas',foldCrossed:true,rescueRevision:1};spawnLocal();enterFlight();
  let s=expeditionState(),r=s.vigilArray;flight.pos=rescueMouth('shortOut').pos.slice();
  function tick(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1)}}
  function resume(){save();startPilot('classic');s=expeditionState();r=s.vigilArray}
  function drop(e){hurt(e,100000,100000,'laser')}
  tick(79);`);
  assert.equal(run("s.phase==='start'&&!expeditionShip('dish')&&dist(expeditionShip('ward').pos,slateSurveyPoint(67801,-4726,36364))<.01"),true);
  run("tick(3);let dish=expeditionShip('dish');drop(dish);");
  assert.equal(run("s.phase==='reception'&&dish.health===780&&!isHostile(dish)&&!!expeditionShip('strider')&&!expeditionShip('selvedge0')"),true);
  run("tick(30);resume();tick(230);flight.pos=V.add(arrayFix(),[6501,0,0]);tick(2);");
  assert.equal(run("s.phase==='dish'&&expeditionShips().filter(e=>e.arrayEscort).length===7&&dist(expeditionShip('battery1').pos,slateSurveyPoint(62120,-4000,29900))<.01"),true);
  run("flight.pos=V.add(arrayFix(),[6499,0,0]);tick(2);");
  assert.equal(run("s.phase==='challenge'&&isHostile(expeditionShip('dish'))&&expeditionShips().filter(e=>e.arrayAce&&e.cloak===1&&!isHostile(e)).length===6"),true);
  run(`tick(39);
   const pose=()=>collectorDishPose(expeditionShip('dish')),mid=pose();
   const pivot=q=>V.sub(q.center,V.mul(q.axes[1],q.size*.64));
   resume();
   const restored=pose();`);
  assert.ok(run("mid.turn>0&&mid.turn<1&&dist(mid.axes[1],restored.axes[1])<.0001"));
  run("tick(22);const turned=pose();");
  assert.ok(run("turned.turn===1&&dist(pivot(turned),pivot(mid))<.001&&dist(mid.axes[1],turned.axes[1])>.1"));
  // Yaw leaves height unchanged. For each vertex the highest point on the
  // tilt arc is either an endpoint or the instant it is over the pivot.
  assert.ok(run(`(()=>{
   const dish=expeditionShip('dish'),verts=Landmarks.hollowTrackingDish().p;
   const height=pivot(mid)[1]-dish.pos[1];
   const start=collectorDishPose({...dish,expeditionRole:null});
   const lo=Math.acos(start.axes[1][1]),hi=Math.acos(turned.axes[1][1]);
   for(let i=0;i<verts.length;i+=3){
    const y=verts[i+1]+.64,z=verts[i+2],peak=clamp(Math.atan2(-z,y),lo,hi);
    for(const a of [lo,peak,hi])if(height+mid.size*(y*Math.cos(a)-z*Math.sin(a))>=54)return false;
   }
   return true;
  })()`),'The full tilt arc stays below the 54 m clearance plane');
  run("tick(429);let ace=expeditionShip('screen0');");
  assert.equal(run("s.phase==='scramble'&&ace.cloak===0&&npcWeaponMounts(ace).every(m=>U.guns[m.index].name==='Ghost Current')&&r.heard.includes('unmask')"),true);
  run(receiverFirst?"drop(expeditionShip('dish'))":"for(const q of expeditionShips().filter(e=>e.arrayAce))drop(q)");
  run("tick(30);resume();");
  assert.equal(run("s.phase==='scramble'&&!!expeditionShip('dish')!==!!expeditionShip('screen0')"),true);
  run("for(const q of expeditionShips().filter(e=>e.arrayAce||e.rescueDish))drop(q);tick(18)");
  assert.equal(run("s.phase==='confirmation'&&!r.calls.includes('blind')&&!!expeditionShip('battery0')&&!!expeditionShip('battery1')"),true);
  run("tick(450);resume();tick(420)");
  assert.equal(run("s.phase==='muster'&&r.heard.includes('blind')&&r.heard.includes('crossingBlank')&&rescueObjective().name==='CNS Greyfin'&&!expeditionShip('dish')&&!expeditionShip('screen0')"),true);
 }
});
test('Strider takes all four escorts below the repair rock before turning toward Cresset Relay',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,vigilSurvey:1,hearthSurvey:1});
 p.mission={source:'story',index:10,step:4,system:p.system,ferryOrigin:'Texas',rescueRevision:1};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.vigilFold,port=laneRoutePort('Buffalo Base'),lead=expeditionShip('striderFighter'),shortest=Infinity;
 const watch=expeditionShips().filter(e=>e.watchSlot!=null||e===lead);
 maneuver('formation',lead);
 for(let i=0;i<1150;i++){
  updateRadio(.05);updateRescueFlight(.05);for(const e of watch)moveBadlandsFold(e,s,.05);
  if(r.splitAt!=null)for(const e of watch)shortest=Math.min(shortest,dist(e.pos,port.pos));
 }`);
 assert.equal(run("r.clearedQuay&&shortest>port.r+20&&dist(lead.pos,port.pos)>10000&&watch.every(e=>dist(e.pos,lead.pos)<150)"),true);
});
test('the receiver notebook, weapon ray and pilot sweep use the operating gas collector and its moving dish',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,foldCrossed:true,rescueRevision:1};
 spawnLocal();enterFlight();let s=expeditionState();s.vigilArray.deployed=8;buildBadlandsArray(s);
 const receiver=expeditionShip('dish'),platform=expeditionShip('battery0'),models=[];
 const spy={glow(){},mesh(key,make,pos,scale,basis){models.push({key,make,pos,scale,basis})}};visitArrayHardware(receiver,spy,0);visitArrayHardware(receiver,spy,12);
 observeContact(receiver,'Scanner');const entry=Object.values(p.notebook).find(e=>e.arrayInstallation);notebookModel(entry,spy).extra();
 receiver.shield=0;const nose=V.add(receiver.pos,[0,0,-80]),hit=weaponRayContact(nose,[0,0,1],receiver,130);
 const gap=weaponRayContact(V.add(receiver.pos,[0,54,-80]),[0,0,1],receiver,130);
 const gunMeshes=[];arraySurface(platform,(m,pos,b,size)=>{gunMeshes.push(m);return null});
 let swept=arraySurface(receiver,fittedPilotSweep(nose,receiver.pos).mesh);`);
 assert.ok(run("!!entry&&['working-gas-collector','collector-dish-pedestal','collector-intercept-dish'].every(key=>models.filter(m=>m.key===key).length===3)"));
 assert.ok(run("const dishes=models.filter(m=>m.key==='collector-intercept-dish');dist(dishes[0].basis[2],dishes[1].basis[2])>.5"));
 assert.ok(run('!!hit&&!gap&&!!swept&&gunMeshes.length===5'));
});
test('the Frostline minefield has an open approach lane, a cleared gate basin and repeatable spent mines',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='New York';spawnLocal();enterFlight();const gate=laneRoutePort('gate:Alaska');
 const outside=slateSurveyPoint(67800,0,22000),belt=hazardZones.find(e=>e.frostline),entry=frostlineLanePoint(8200);
 flight.pos=outside.slice();updateFrostlineMines();
 const field=world.filter(e=>e.frostlineCell),mine=field.reduce((a,b)=>dist(a.pos,flight.pos)<dist(b.pos,flight.pos)?a:b),key=mine.fenceMine,second=field.find(e=>e!==mine);
 flight.pos=mine.pos.slice();const before=p.shield;explodeHazard(mine);const damaged=p.shield<before;
 flight.pos=gate.pos.slice();updateFrostlineMines();const gateEmpty=!world.some(e=>e.frostlineCell);
 flight.pos=outside.slice();updateFrostlineMines();`);
 assert.equal(run("dist(gate.pos,slateSurveyPoint(80632,0,12299))<.001&&dist(frostlineMinefieldPoint(entry),[71890+8200*Math.sin(frostlineLaneAngle),0,15440+8200*Math.cos(frostlineLaneAngle)])<.001"),true);
 assert.equal(run("zoneDepth(belt,entry)===0&&zoneDepth(belt,gate.pos)===0&&zoneDepth(belt,outside)===1&&gateEmpty&&field.length>100"),true);
 assert.equal(run("damaged&&!world.some(e=>e.fenceMine===key)&&dist(world.find(e=>e.fenceMine===second.fenceMine).pos,second.pos)<.001"),true);
 run("p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);flight.pos=outside;updateFrostlineMines()");
 assert.equal(run("!world.some(e=>e.fenceMine===key)&&world.some(e=>e.fenceMine===second.fenceMine)"),true);
});
test('Strider waits for Kade, takes the cruiser through its surveyed turn and releases the watch ten seconds later',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,rescueRevision:1,foldCrossed:true};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.vigilArray;Object.assign(r,{clock:160,deployed:8,watchArrived:10,departed:159});
 s.lost=['dish',...Array.from({length:6},(_,i)=>'screen'+i)];rescuePhase('muster');
 let cap=expeditionShip('strider'),kade=expeditionShip('kade');flight.pos=V.add(cap.pos,[500,0,0]);kade.pos=V.add(cap.pos,[3500,0,0]);
 function ticks(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1)}}
 ticks(1200);let runin=r.heard.join(',');kade.pos=V.add(cap.pos,[2400,0,0]);ticks(1);
 let watch=expeditionShip('selvedge0'),where=watch.pos.slice(),whereCap=cap.pos.slice();
 function drive(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1);for(const e of expeditionShips())if(e.rescueCapital||e.arrayEscort)moveRescueShip(e,.1)}}
 drive(85);`);
 assert.equal(run("s.phase==='fence'&&runin.endsWith('oldPaint,rebel,permit,gauge,fence,lampTest')&&dist(watch.pos,where)<.01&&dist(cap.pos,whereCap)>600"),true);
 run("save();startPilot('classic');s=expeditionState();r=s.vigilArray;cap=expeditionShip('strider');watch=expeditionShip('selvedge0');drive(900)");
 assert.equal(run("s.phase==='fence'&&r.cruiserTurn&&r.watchTurn&&r.inRange&&Math.abs(dist(cap.pos,rescueGate().pos)-2400)<1&&Math.abs(dist(watch.pos,rescueGate().pos)-2000)<1"),true);
 run("flight.pos=slateSurveyPoint(73500,0,14830);ticks(1)");assert.equal(run("s.phase==='prototypes'"),true);
 run(`const stocks=s.frostlineCheckpoint.missiles,clock=s.frostlineCheckpoint.mission.expeditionState.vigilArray.clock;
  p.missiles=0;p.hull=0;mode='dead';respawn();s=expeditionState();r=s.vigilArray;`);
 assert.equal(run("s.phase==='fence'&&mode==='flight'&&p.hull>0&&p.missiles===stocks&&r.convoyAt===clock&&!r.cruiserTurn&&dist(flight.pos,slateSurveyPoint(60436,-384,19823))<.01&&dist(expeditionShip('ward').pos,slateSurveyPoint(60495,-350,21069))<.01"),true);
 run("save();startPilot('classic');mode='dead';respawn();s=expeditionState()");
 assert.equal(run("s.phase==='fence'&&!s.frostlineCheckpoint.mission.expeditionState.frostlineCheckpoint&&dist(flight.pos,slateSurveyPoint(60436,-384,19823))<.01"),true);
});

test('the surveyed gate fields two sentries, six trials fighters and two reserve flights while Kade opens it',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,rescueRevision:1,foldCrossed:true};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.vigilArray;Object.assign(r,{clock:200,deployed:8,watchArrived:10,departed:99,convoyAt:200,gateWatch:true});
 s.lost=['dish',...Array.from({length:6},(_,i)=>'screen'+i)];rescuePhase('fence');
 const guards=()=>expeditionShips().filter(e=>e.gateOriginal),reserve=()=>expeditionShips().filter(e=>e.expeditionRole.startsWith('gatewing'));
 const test=expeditionShip('prototype0'),sentry=expeditionShip('gateWatch0'),post=expeditionShip('gatePlatform1');
 function tick(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1)}}
 function reload(){save();startPilot('classic');s=expeditionState();r=s.vigilArray}
 hurt(test,10000);const intact=test.health===test.maxHealth&&test.shield>0;`);
 assert.equal(run("guards().length===8&&intact&&guards().every(e=>!isHostile(e))&&dist(sentry.pos,slateSurveyPoint(79750,100,13012))<.01&&dist(test.pos,slateSurveyPoint(78051,319,13230))<.01&&dist(post.pos,slateSurveyPoint(79435,0,13600))<.01"),true);
 assert.equal(run("npcWeaponMounts(test).filter(m=>U.guns[m.index].name==='Ghost Current').length===4&&npcWeaponMounts(test).some(m=>m.turret&&U.guns[m.index].name==='Registry Light')&&test.mineStock===20&&!test.missileStock&&sentry.missileStock===5"),true);
 run("flight.pos=V.add(sentry.pos,[8800,0,0]);tick(2);const challenged=guards().every(isHostile);tick(150);reload();tick(400)");
 assert.equal(run("challenged&&r.heard.includes('fenceGuns')&&r.breakAt-r.challengeEnded>=10&&!r.inRange"),true);
 run("const wing=guards();wing.slice(0,7).forEach(e=>hurt(e,1e5));tick(1);const pending=s.phase==='prototypes'&&!reserve().length;hurt(guards()[0],1e5);tick(1);expeditionShip('strider').pos=V.add(rescueGate().pos,[11000,0,0]);tick(1);const start=r.hackAt;");
 assert.equal(run("pending&&s.phase==='codes'&&start>0&&reserve().length===4&&!expeditionCrossing(rescueGate())&&isHostile(expeditionShip('gatePlatform1'))"),true);
 run("reserve().forEach(e=>hurt(e,1e5));tick(1);tick(210);reload();tick(279)");
 assert.equal(run("s.phase==='codes'&&reserve().length===4&&reserve().every(e=>e.passSlot>=4)&&r.clock-start<50.1"),true);
 run("tick(130);reload();for(let i=0;i<1100;i++){tick(1);for(const e of expeditionShips().filter(q=>!q.expeditionFoe))moveRescueShip(e,.1)}");
 assert.equal(run("Math.abs(dist(expeditionShip('strider').pos,rescueGate().pos)-1300)<1&&Math.abs(dist(expeditionShip('kade').pos,rescueGate().pos)-1000)<1&&Math.abs(dist(expeditionShip('selvedge0').pos,rescueGate().pos)-800)<1&&!holdExpedition(rescueGate())"),true);
 assert.equal(run("s.phase==='open'&&expeditionCrossing(rescueGate())&&r.heard.slice(-5).join(',')==='fenceWire,codes,fenceDigits,fenceCover,accepted'"),true);
});

test('the Frostline gate platforms retain their position and battle damage in free flight',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='New York';p.port=null;spawnLocal();enterFlight();
 const posts=()=>world.filter(e=>e.frostlinePlatform!=null&&!e.dead),one=posts()[0],two=posts()[1];p.rep[one.faction]=0;
 const position=one.pos.slice(),health=two.health;hurt(two,210,200);hurt(one,1e5);spawnLocal(true);`);
 assert.equal(run("posts().length===1&&posts()[0].frostlinePlatform===1&&posts()[0].health===two.health&&two.health<health&&dist(position,slateSurveyPoint(79077,0,12058))<.01&&p.frostlinePlatforms[0].down"),true);
});

test('Frostline prison flight and free exploration use the same six open cradles, thirty-two lights and two fog clearings',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='Alaska';p.port=null;spawnLocal();enterFlight();
 const yard=laneRoutePort('Juneau Shipyard'),prison=laneRoutePort('Prison Station Mitchell'),gate=rescueGate(),zone=hazardZones.find(e=>e.pockets);
 const frames=world.filter(e=>e.veilPart==='Prison yard cradle'),lights=world.filter(e=>e.prisonBeacon);
 const frame=frames[0],basis=V.basis(frame.yaw),at=v=>mountToWorld(v,frame.pos,basis,1);
 const opening=orientedMeshContact(veilSolidMesh(frame.veilPart),frame.pos,basis,1,at([0,0,-225]),basis[2],450);
 const rail=orientedMeshContact(veilSolidMesh(frame.veilPart),frame.pos,basis,1,at([63,-31,-225]),basis[2],450);`);
 assert.equal(run("dist(gate.pos,[65000,0,35000])<.01&&dist(prison.pos,gate.pos)>20270&&dist(prison.pos,gate.pos)<20271&&dist(yard.pos,[61952,0,31583])<.01&&lights.length===32&&frames.length===6&&rail&&!opening&&zone.color==='#143c3c'&&passageVisibility(zone,prison.pos)===10000&&passageVisibility(zone,yard.pos)===8000&&passageVisibility(zone,[65180,0,23032])===1500"),true);
 run("p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:null,loc:{pos:[0,0,0],yaw:0,pitch:0,roll:0}});p.mission={source:'story',index:10,step:6,system:'Alaska',rescueRevision:1};spawnLocal(true)");
 assert.equal(run("!chartedPrison()&&dist(rescueGate().pos,rescueSites.alaskaGate)<.01&&!world.some(e=>e.prisonBeacon)"),true);
});

test('Frostline ice grows from repeatable cells and leaves the four-sided beacon route navigable',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='Alaska';p.port=null;spawnLocal();enterFlight();
 const ice=()=>world.filter(e=>e.prisonIceCell),mid=[65180,0,23032];flight.pos=mid;updatePrisonIce();
 updatePrisonDrift(0);const shards=flight.prisonDrift,old=shards.map(q=>q.pos.slice());
 const offsets=shards.every(q=>dist(q.pos,mid)>=90&&dist(q.pos,mid)<=200&&V.len(q.vel)<=15&&Math.abs(q.spin)<=3);
 updatePrisonDrift(.1);const drifting=shards.some((q,i)=>Math.abs(dist(q.pos,old[i])-V.len(q.vel)*.1)<.0001);
 flight.pos=frostlinePrisonFix;updatePrisonDrift(0);const clear=!flight.prisonDrift;flight.pos=mid;
 const safe=ice().every(e=>prisonIceClear(e.pos,e.r)),core=ice().every(e=>dist(mid,e.pos)>500+e.r);
 flight.pos=[53000,1600,24100];updatePrisonIce();const first=ice()[0],key=first.spireStone,at=first.pos.slice();
 const shape=asteroidMesh(first);(p.spireMined??={})[key]=true;spawnLocal(true);flight.pos=at.slice();updatePrisonIce();`);
 assert.equal(run("shards.length===20&&offsets&&drifting&&clear&&safe&&core&&shape.p.length>300&&ice().length>100&&ice().every(e=>e.spireStone!==key)&&new Set(ice().map(e=>e.geologySeed)).size===ice().length"),true);
});

test('Frostline crossing carries the surviving wing, spent ammunition and hull repairs into the prison approach',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,rescueRevision:1,foldCrossed:true};spawnLocal();enterFlight();
 let s=expeditionState();Object.assign(s.vigilArray,{clock:270,deployed:8,watchArrived:10,convoyAt:200,gateWatch:true});
 rescuePhase('open');Object.assign(expeditionShip('kade'),{health:160,shield:27});
 Object.assign(expeditionShip('selvedge2'),{health:194,shield:0,torpedoStock:0,missileStock:1,mineStock:3,cmStock:2,cmCooldown:1.7,rackFeed:.8});
 expeditionShip('selvedge3').dead=true;finishExpeditionLeg();
 p.system=p.mission.system='Alaska';spawnLocal(true);s=expeditionState();
 const watch=()=>expeditionShip('selvedge2'),kade=()=>expeditionShip('kade');
 function reload(){save();startPilot('classic');s=expeditionState()}`);
 assert.equal(run("s.prisonArrival.clock===0&&kade().health===160&&kade().shield===27&&V.basis(kade().yaw)[2][2]<-.999&&!expeditionShip('selvedge3')&&watch().health===194&&watch().shield===0&&watch().torpedoStock===0&&watch().missileStock===1&&watch().mineStock===3&&watch().cmStock===2&&watch().cmCooldown===1.7&&watch().rackFeed===.8"),true);
 run("updatePrisonApproach(s,1.1);reload();updatePrisonApproach(s,2)");
 assert.equal(run("s.prisonArrival.transferred&&!expeditionShip('cruiserEscort0')&&!!expeditionShip('cruiserEscort2')&&kade().health===790&&kade().shield===27&&watch().torpedoStock===0&&!expeditionShip('selvedge3')"),true);
});

test('leaving the Frostline ward saves a separate flight recorder and sends all three formations toward the gate',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:'Prison Station Mitchell',prisonSurvey:1,iversAboard:true,wardRecorder:'Kade'});
 const wing=Object.fromEntries(['strider','tender','kade','ward','cruiserEscort0','cruiserEscort1','cruiserEscort2','selvedge0','selvedge1','selvedge2','selvedge3'].map(id=>[id,{}]));
 p.mission={source:'story',index:10,step:8,system:p.system,rescueRevision:1,prisonWing:wing};
 spawnLocal();const port=laneRoutePort(p.port);flight.pos=berthFrame(port).exit;finishLaunch();let s=expeditionState(),r=s.prisonEscape;
 const original=flight.pos.slice(),stores=p.missiles,cap=()=>expeditionShip('strider'),first=cap().pos.slice();`);
 assert.equal(run("p.iversAboard&&s.prisonCheckpoint&&s.prisonCheckpoint.port===null&&dist(s.prisonCheckpoint.loc.pos,[65165,0,15065])<.01&&dist(flight.pos,original)<.01&&expeditionShips().filter(e=>e.prisonPursuit).length===16&&expeditionShips().filter(e=>e.prisonBlockship).length===2&&expeditionShips().filter(e=>e.prisonWatch&&isHostile(e)).length===3"),true);
 run(`function ticks(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1);for(const e of expeditionShips())if(!e.expeditionFoe)moveRescueShip(e,.1)}}
 ticks(29);`);assert.equal(run('dist(cap().pos,first)<.01'),true);
 run("ticks(160);maneuver('formation',cap());flight.pos=V.add(cap().pos,[40,0,-80]);save();const at=cap().pos.slice();startPilot('classic');s=expeditionState();r=s.prisonEscape;");
 assert.equal(run("dist(cap().pos,first)>2000&&dist(cap().pos,at)<.01&&getE(flight.auto)===cap()&&s.prisonCheckpoint.missiles===stores"),true);
 run("for(let i=0;i<1350&&s.phase==='run';i++)ticks(1);");
 assert.equal(run("s.phase==='blockade'&&r.heard.slice(0,7).join(',')==='wardOutbound,wakeLights,wardGunboat,wardContact,blue,insideScreen,holdWakes'&&r.secondPair&&expeditionShips().filter(e=>e.prisonContact!=null&&!e.cloak).length===5&&!!expeditionShip('prisonGunboat')"),true);
 run("const gateStop=s.prisonGateCheckpoint.loc.pos.slice();p.striderFell=true;p.missiles=0;mode='dead';respawn();s=expeditionState();r=s.prisonEscape;");
 assert.equal(run("mode==='flight'&&p.iversAboard&&!p.striderFell&&s.phase==='blockade'&&r.blockedAt!=null&&dist(flight.pos,gateStop)<.01&&p.missiles===stores&&!!s.prisonCheckpoint&&!s.prisonGateCheckpoint.mission.expeditionState.prisonGateCheckpoint&&!!expeditionShip('prisonGunboat')"),true);
 run("p.striderFell=true;p.missiles=0;mode='dead';retryExpeditionFlight('prisonCheckpoint');s=expeditionState();r=s.prisonEscape;");
 assert.equal(run("mode==='flight'&&p.iversAboard&&p.wardRecorder==='Kade'&&!p.striderFell&&dist(flight.pos,[65165,0,15065])<.01&&p.missiles===stores&&!s.prisonCheckpoint.mission.expeditionState.prisonCheckpoint&&r.clock===0&&dist(cap().pos,first)<.01&&!expeditionShip('prisonGunboat')"),true);
 run("save();startPilot('classic');mode='dead';respawn();");assert.equal(run("dist(flight.pos,[65165,0,15065])<.01&&!!expeditionState().prisonCheckpoint"),true);
});

test('the Frostline blockade preserves a damaged cruiser, replacement patrol and evacuation boats through the sacrifice',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:null,prisonSurvey:1,iversAboard:true});
 const wing=Object.fromEntries(['strider','tender','kade','ward','selvedge0','cruiserEscort0'].map(id=>[id,{}]));
 p.mission={source:'story',index:10,step:8,system:p.system,rescueRevision:1,prisonWing:wing};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.prisonEscape;Object.assign(r,{clock:60,warnedAt:20,uncloakedAt:30,contacts:[66000,500,28500],secondPair:true,heard:['holdWakes']});
 rescuePhase('run');expeditionShip('strider').pos=[64800,50,27900];flight.pos=[64400,80,27900];updateRescueFlight(.05);
 const count=()=>expeditionShips().filter(e=>e.prisonContact!=null);
 for(const e of count())hurt(e,1e5);updateRescueFlight(.05);
 let tender=expeditionShip('tender');tender.shield=0;for(let i=0;i<3;i++)hurt(tender,20,20,'projectile',false);
 const hitClock=r.fireAt;save();startPilot('classic');s=expeditionState();r=s.prisonEscape;tender=expeditionShip('tender');`);
 assert.equal(run("s.phase==='blockade'&&r.pursuitWaves===1&&count().length===5&&r.tenderHits===3&&r.fireAt===hitClock&&r.calls.includes('downriverHit')"),true);
 run(`hurt(tender,tender.maxHealth*.45,null,'projectile',false);updateRescueFlight(.1);const helpAt=r.clock;
 hurt(tender,1e6,null,'projectile',false);updateRescueFlight(.1);`);
 assert.equal(run("r.finalAt-r.blockedAt<1&&expeditionShip('tender').health===1&&r.calls.includes('downriverHelp')&&r.calls.includes('downriverLast')&&!expeditionShips().some(e=>e.rescueBoat!=null)"),true);
 run(`for(let i=0;i<1000&&!expeditionShip('boat0');i++){updateRadio(.1);updateRescueFlight(.1)}`);
 assert.ok(run("radio.flightOrder==='downriverHelp'&&expeditionShip('boat0')&&!expeditionShip('boat1')&&!expeditionShip('boat2')"));
 run(`save();startPilot('classic');s=expeditionState();r=s.prisonEscape;
 const onlyOne=!!expeditionShip('boat0')&&!expeditionShip('boat1')&&!expeditionShip('boat2');
 for(let i=0;i<1000&&!expeditionShip('boat2');i++){updateRadio(.1);updateRescueFlight(.1)}`);
 assert.ok(run("onlyOne&&radio.flightOrder==='downriverLast'&&expeditionShips().filter(e=>e.rescueBoat!=null).length===3"));
 assert.equal(run("[0,1,2].map(i=>expeditionShip('boat'+i).name).join('/')"),'Dipper/Linnet/Little May');
 assert.equal(run('downriverTally(s)'),'Dipper · Linnet · Little May still crossing');
 run(`hurt(expeditionShip('boat1'),1e5);save();startPilot('classic');s=expeditionState();r=s.prisonEscape;
 const seen=[];let closeDistance=null,lastGap;for(let i=0;i<4000&&s.phase!=='open';i++){
  updateRadio(.1);updateRescueFlight(.1);
  for(const e of expeditionShips())if(!e.expeditionFoe||e.expeditionRole==='block0')moveRescueShip(e,.1);
  const a=expeditionShip('strider'),b=expeditionShip('block1');
  if(r.closeAt!=null&&closeDistance==null)closeDistance=dist(a.pos,b.pos);
  if(a&&b)lastGap=dist(a.pos,b.pos);
  if(!seen.includes(s.phase))seen.push(s.phase);
 }`);
 assert.equal(run("s.phase==='open'&&p.striderFell&&p.mission.rescueTenderLost&&closeDistance<=1000&&closeDistance>900&&r.fuseAt-r.closeAt>=1&&r.clock-r.fuseAt>=21"),true);
 assert.equal(run('downriverTally(s)'),'2 of 3 boats clear · 1 lost');
 assert.ok(run('r.contactGap>110&&r.contactGap<145&&Math.abs(lastGap-r.contactGap)<.1'));
 run(`const debrisAt=t=>{
  const rows=[],copy=JSON.parse(JSON.stringify(s));copy.prisonEscape.clock=r.fuseAt+3+t;
  drawGreyfinWake({cam:{eye:s.impact},mesh:(key,get,pos,size)=>{rows.push([key,get().p.length,pos,size])},glow(){}},copy);
  return rows;
 };`);
 assert.ok(run("debrisAt(-.1).length===0&&debrisAt(12)[0][0]==='greyfin-stern'&&debrisAt(12)[0][1]>45000"));
 assert.ok(run("Models.greyfinRemnant(true).exhaust.length===0&&dist(debrisAt(2)[0][2],debrisAt(12)[0][2])>30&&JSON.stringify(debrisAt(6))===JSON.stringify(debrisAt(6))"));
 assert.equal(run("['tender','strider','block0','block1','boat1'].every(role=>s.lost.includes(role)&&!expeditionShip(role))&&s.evacuated.length===2&&r.heard.includes('boatsTwo')&&r.heard.includes('gatePassage')&&r.heard.indexOf('goodbye')<r.heard.indexOf('gap')"),true);
});

test('the Meridian recovery saves the surviving escort at the gate and pays the president’s landing once',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,prisonSurvey:1,hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,wardRecorder:'Kade',downriverBoats:{escaped:[0,2],lost:[1]}});
 const wing={kade:{health:770},ward:{health:710},cruiserEscort0:{health:137},selvedge0:{missileStock:1}};
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,prisonWing:wing,ferryOrigin:'Texas'};
 spawnLocal();enterFlight();flight.pos=V.add(rescueGate().pos,[0,225,150]);updateRescueFlight(.05);
 let s=expeditionState(),r=s.prisonReturn;const entry=flight.pos.slice(),bank=p.credits;
 const tick=(dt=.2)=>{updateRadio(dt);updateRescueFlight(dt);};
 const mouth=slateSurveyPoint(...recoveryMouthFix);
 p.missiles=0;mode='dead';respawn();s=expeditionState();r=s.prisonReturn;`);
 assert.equal(run("!!s.homeCheckpoint&&dist(flight.pos,entry)<.01&&p.downriverBoats.lost[0]===1&&expeditionShip('cruiserEscort0').health===137&&!expeditionShip('cruiserEscort1')&&expeditionShip('selvedge0').missileStock===1&&expeditionShips().filter(e=>e.recoveryCapital).length===4&&expeditionShips().filter(e=>e.recoveryPursuit).length===3"),true);
 run("for(let i=0;i<120;i++)tick();flight.pos=V.add(mouth,[5001,0,0]);tick();");
 assert.equal(run("s.phase==='pursuit'&&!laneRoutePort(ferryName)"),true);
 run("flight.pos=V.add(mouth,[4999,0,0]);flight.cruise=true;flight.charge=1;tick();");
 assert.equal(run("s.phase==='challenge'&&!flight.cruise&&flight.throttle===0&&r.mouthAt!=null&&!!expeditionShip('mouthScreen2')&&!expeditionShip('mouthScreen3')"),true);
 run("while(r.clock-r.mouthAt<29.6)tick();save();startPilot('classic');s=expeditionState();r=s.prisonReturn;");
 assert.equal(run("r.revealAt==null&&!laneRoutePort(ferryName)&&!!expeditionShip('mouthChoir3')"),true);
 run("tick(.6);const port=laneRoutePort(ferryName);");
 assert.equal(run("s.phase==='reveal'&&dist(port.pos,slateSurveyPoint(64810,235,18400))<.01&&rescueCameraActive()"),true);
 run(`const victim=expeditionShip('recoveryCruiser0'),wrong={source:expeditionShip('kade').id,pos:victim.pos},right={source:port.id,pos:victim.pos};carrierHullStrike(victim,right);
 tick(2.2);carrierHullStrike(victim,wrong);const waiting=!r.breaches;carrierHullStrike(victim,right);
 save();startPilot('classic');s=expeditionState();r=s.prisonReturn;tick(3.1);for(let i=0;i<500&&s.phase!=='berth';i++)tick();`);
 assert.equal(run("waiting&&!expeditionShip('recoveryCruiser0')&&!!expeditionShip('recoveryCruiser1')&&s.phase==='berth'&&r.heard.includes('carrierBerth')"),true);
 run("const carrier=laneRoutePort(ferryName);flight.pos=berthFrame(carrier).exit;dockAt(carrier);save();startPilot('classic');");
 assert.equal(run("presidentialRoom()==='report'&&rescueLines('report').length===18&&p.credits===bank+10000&&p.mission.balancePaid===10000&&p.wardRecorder==='Kade'"),true);
 run("showPresidentialRoom();for(let i=0;i<18;i++)presidentialAction('next');");
 assert.equal(run("!p.mission&&p.credits===bank+10000&&!p.iversAboard&&p.wardRecorder==='Vigil'&&p.rank>=17"),true);
});

test('the chart preserves unanswered pilot names in order, including later calls from the relief flight',()=>{
 const run=silverInterceptTest();
 run(`const roster=()=>p.notebook[ondaBookKey]?.silverRoll;
 const rollPage=()=>silverRollCard(p.notebook[ondaBookKey]);
 const firstName=expeditionShip('first1').name;
 hit('first1');hit('relief1',5);
 for(const e of archActors('advance'))hurt(e,9999,9999,'pulse',false);tick();`);
 assert.equal(run('roster().length'),2);
 assert.equal(run('roster()[0].join(" · ")'),run('firstName'));
 assert.match(run('rollPage()'),/Unanswered calls/);
 run(`hit('lift0',5);hit('lift1',5);hit('lift2',5);tick();
 p.notebook[ondaBookKey].ondaChart=[[63,0,460],[15573,0,67]];
 const later=expeditionShip('reserve3');hurt(later,9999,9999,'pulse',false);
 save();startPilot('classic');restored();`);
 assert.equal(run('roster().length'),6);
 assert.equal(run('roster()[5].join(" · ")'),run('later.name'));
 assert.match(run('rollPage()'),/Turn over Onda’s chart[\s\S]*Tomoe Abe[\s\S]*Later calls[\s\S]*Rin Ota/);
 assert.ok(run("!rollPage().includes('Jade advance')&&!rollPage().includes('Aki Noda')&&!!expeditionShip('relief0')"));
});

test('Sumi files a single rescue reply at supper and the lift desk keeps Aki’s line open',()=>{
 const run=game(true);
 run(`const memory=new Map();localStorage.getItem=k=>memory.get(k)||null;localStorage.setItem=(k,v)=>memory.set(k,v);mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Chugoku',port:'Kyoto Base',ondaFell:true,archFolio:true,reliefLeadLost:true,
 mission:{source:'story',index:8,step:6,n:0,system:'Chugoku',archRevision:2,archLost:['first1','relief0','first0']}});
 spawnLocal();copySilverRoll({silverFlight:{battle:{reported:3}}});
 const record=()=>p.notebook[ondaBookKey];
 const cue=()=>archLines('home')[p.mission.archLine||0];
 p.mission.archRecalled=['witness','back'];stationPage('arch')`);
 assert.match(run('ui.innerHTML'),/Recorded on approach · 1 of 2[\s\S]*Next transmission/);
 run("archRoomAction('next');save();startPilot('classic');stationPage('arch')");
 assert.match(run('ui.innerHTML'),/Recorded on approach · 2 of 2 · Kade[\s\S]*Close the flight log/);
 run("archRoomAction('next')");
 assert.equal(run('cue()'),'table');
 assert.doesNotMatch(run('ui.innerHTML'),/Recorded on approach/);
 run("for(let i=0;i<15&&cue()!=='names';i++)archRoomAction(cue()==='choose'?'handle':'next')");
 assert.match(run('ui.innerHTML'),/Read the lift desk reply/);
 run("archRoomAction('wire');save();startPilot('classic');stationPage('arch')");
 assert.match(run('ui.innerHTML'),/Kaoru Imai[\s\S]*Aki’s set is still quiet/);
 assert.equal(run("p.log.filter(l=>l.includes('pulled Kaoru')).length"),1);
 run("archRoomAction('next');for(let i=0;i<15&&archRoom()==='home';i++)archRoomAction('next');save();startPilot('classic')");
 assert.equal(run("p.chapter===9&&p.reliefLeadLost"),true);
 assert.match(run("silverRollCard(record())"),/Tomoe Abe[\s\S]*Yae Morita[\s\S]*pulled Kaoru Imai/);
 assert.match(run('folioLog()'),/Read Yae’s lift desk reply/);
 assert.equal(run('record().silverReturned'),'Kaoru Imai');
 const card=run('silverRollCard(record())');
 assert.match(card,/3 signals lost · 1 rescued/);
 assert.match(card,/Kaoru Imai<strong>Rescued/);
 assert.doesNotMatch(card,/Aki Noda<strong>/);
 run('delete record().silverReturned');
 assert.equal(run('silverRollCard(record())'),card);
 assert.ok(run('!record().silverReturned&&record().silverRoll.length===3'));
 run('delete record().silverWire');
 assert.doesNotMatch(run('silverRollCard(record())'),/rescued|Rescued/);
 assert.match(run('folioLog()'),/Check the Silver Spire roll/);
 run('delete p.notebook[ondaBookKey]');
 assert.doesNotMatch(run('folioLog()'),/silverroll/);
});

test('Cedar Spire keeps the valve to starboard and the live ship inside the gallery sill',()=>{
 const run=game();
 run(`p=newPilot('free');p.system='Tohoku';p.port="Takase's Arch";spawnLocal();
 const host=archPort(),bay=portVistaPlan(sys(),host);
 p.ship=U.ships.findIndex(h=>h.name==='Lintel');`);
 assert.equal(run('bay.plate'),'art/apron-cedar.webp');
 assert.equal(run('bay.mirror||bay.horizon!=null'),false);
 assert.equal(run('portApronCamera(host,bay).interiorPort===host'),true);
 assert.equal(run(`[390/844,4/3,16/10,16/9,21/9].every(aspect=>{
  const layout=parkedLayout({plan:bay},aspect);
  if(!layout)return false;
  const h=Math.max(1,aspect/(1672/941)),lip=.94+h*(735/941-.94);
  return layout.pad.back>lip&&layout.pad.front<1;
 })`),true);
 run("p.system='Chugoku';p.port='Kyoto Base';spawnLocal()");
 assert.notEqual(run('portVistaPlan(sys(),yardPort()).plate'),run('bay.plate'));
});

test('the relief roll and Hasumi’s returning pilots cannot name the same person twice',()=>{
 const run=game();
 assert.ok(run(`(()=>{
  const names=[...Object.values(silverCrew).map(r=>r[0]),...cedarEscortRoster.map(r=>r[1])];
  return new Set(names).size===names.length;
 })()`));
});

test('the service lift uses the surveyed deck and updates its landing shadows for each hull',()=>{
 const run=game();
 run(`const deck=Landmarks.cedarServiceDeck();
 const map=cedarDeckLight(shipMesh(0));
 const lightAt=(grid,x,z)=>grid.pixels[Math.floor((z-grid.z0)*grid.density)*grid.w+Math.floor((x-grid.x0)*grid.density)];`);
 assert.ok(run("deck.p.length===deck.n.length&&deck.c.length===deck.p.length&&deck.p.every(Number.isFinite)"));
 assert.equal(run("deck.surfaceAtlas"),'art/deck-bay-materials.webp');
 assert.ok(run("map.lamps.some(n=>n>0)&&lightAt(map,0,0)<lightAt(map,9,6)"));
 assert.ok(run("parkedGearSockets(shipMesh(0)).every(([x,,z])=>lightAt(map,x*1.08,z*1.035)<90)"));
 assert.ok(run("cedarDeckLight(shipMesh(0))===map&&cedarDeckLight(shipMesh(44))!==map"));
});

test('the distress carrier interrupts the western autopilot only, with a steady landing light beside Mei’s flicker',()=>{
 for(const automatic of [true,false]){
  const run=game(true);
  run(`p=newPilot('classic');Object.assign(p,{chapter:8,port:null,system:'Tohoku',ondaFell:true,archFolio:true,
    mission:{source:'story',index:8,step:4,n:0,system:'Tohoku',archRevision:2,cedarVisit:{location:"deck"}}});
   spawnLocal();enterFlight();const s=expeditionState(),hole=archPortal();
   flight.pos=V.add(hole.pos,[18000,0,0]);archPhase('west');
   if(${automatic})maneuver('dock',hole);else manualFlight(false);
   flight.throttle=.84;flight.cruise=true;flight.pos=V.add(hole.pos,[16900,0,0]);updateArchFlight(.1);
   const lights=(role,t)=>{const points=[];drawCedarLandingLights(expeditionShip(role),{glow(q){points.push(q)}},V.basis(),800,t);return points};`);
  assert.equal(run('expeditionState().phase'),'contact');
  assert.equal(run('!!flight.auto'),false);
  assert.equal(run('flight.throttle'),automatic?0:.84);
  assert.equal(run('flight.cruise'),!automatic);
  assert.ok(run("lights('kade',0).length>0&&lights('kade',0).length===lights('kade',.55).length"));
  assert.ok(run("!lights('kadeWing1',0).length&&lights('kadeWing1',.55).length>0&&!lights('kadeWing2',.55).length"));
  run("expeditionState().phase='regroup'");assert.equal(run("lights('kade',1).length"),0);
 }
});

test('Go To turns across Ward’s slot after the inner fold without chasing him in circles',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'New York',port:null,chapter:10,vigilSurvey:1,hearthSurvey:1,ship:U.ships.findIndex(s=>s.name==='Lintel')});
 p.mission={source:'story',index:10,step:5,system:p.system,ferryOrigin:'Texas',foldCrossed:true,rescueRevision:1};
 spawnLocal();enterFlight();
 const state=expeditionState(),wing=[expeditionShip('ward'),expeditionShip('kade')];
 for(let i=0;i<200&&state.phase!=='dish';i++){updateRadio(.1);updateRescueFlight(.1)}
 flight.yaw=-.712;flight.pitch=flight.roll=0;flight.direction=V.basis(flight.yaw,0,0);
 flight.pos=V.add(rescueMouth('shortOut').pos,V.mul(flight.direction[2],956));
 flight.speed=60;flight.vel=V.mul(flight.direction[2],60);
 for(const [i,e] of wing.entries()){
  e.pos=mountToWorld([i?-45:45,0,-14],flight.pos,flight.direction,1);e.vel=flight.vel.slice();
 }
 const dish=expeditionShip('dish'),range=dist(dish.pos,flight.pos);
 maneuver('goto',dish);let clearance=Infinity;
 for(let i=0;i<200;i++){
  updateFlight(.05);
  for(const e of wing)clearance=Math.min(clearance,dist(e.pos,flight.pos));
 }`);
 assert.equal(run('ship().name'),'Lintel');
 assert.ok(run('range>8000&&dist(dish.pos,flight.pos)<6200&&clearance>15&&state.phase==="challenge"'));
});
