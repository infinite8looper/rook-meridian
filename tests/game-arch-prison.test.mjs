import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('older Arch charts retain solid rock and an open vertical service bore',()=>{
 const run=game();run("delete p.retreatSurvey;p.system='Tohoku';spawnLocal();const port=archPort(),bottom=V.add(port.pos,[0,-720,archBoreZ]),up=[0,1,0]");
 assert.equal(run('entityRayHit(bottom,up,port)'),null);
 assert.ok(Math.abs(run('entityRayHit(V.add(bottom,[100,0,0]),up,port)')-110)<.001);
 assert.ok(Math.abs(run("entityRayHit(V.add(port.pos,[0,-390,archBoreZ]),[1,0,0],port)")-78)<.001);
 run('flight.pos=V.add(port.pos,[74,-390,archBoreZ]);flight.vel=[22,0,0];collideArchRock(port)');
 assert.ok(run('flight.pos[0]-port.pos[0]')<74);assert.ok(run('flight.vel[0]')<0);
 run('flight.pos=V.add(port.pos,[0,-390,archBoreZ]);const before=flight.pos.slice();collideArchRock(port)');
 assert.equal(run('dist(before,flight.pos)'),0);
});
test('gallery clearance requires the four individual feeds and retains damage, wing losses and credits across reload',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,mission:{source:'story',index:8,system:'Tohoku',step:2,n:0,archRevision:1}});spawnLocal();enterFlight();archPhase('siege');
 let west=expeditionShip('feed0'),east=expeditionShip('feed1');if(archActors('gunboat').length!==2||archActors('guard').length!==9||!expeditionShip('cruiser'))throw Error('Missing gallery defenses');hurt(west,9999);hurt(east,140);let health=east.health;hurt(expeditionShip('first1'),9999);
 p.rep['Kusari Naval Forces']=-90;save();startPilot('classic');`);
 assert.equal(run("expeditionShip('feed1').health"),run('health'));assert.equal(run("!!expeditionShip('feed0')"),false);
 assert.equal(run('checkDocking(archPort())'),false);assert.equal(run("!!expeditionShip('first1')"),false);
 run("hurt(expeditionShip('onda'),9999);let afterRetry=p.kills;for(const e of archActors('feed'))hurt(e,9999);updateArchFlight(.1)");
 assert.equal(run('p.kills-afterRetry'),3);assert.equal(run('expeditionState().phase'),'berth');
 assert.equal(run('p.mission.galleryOpen'),true);assert.equal(run('checkDocking(archPort())'),true);
});
test('former Arch contract saves retain patrol kills, generator kills and unlocked boarding',()=>{
 for(const old of [0,1,2]){
  const run=game(true);run(`let pilot=newPilot('classic');Object.assign(pilot,{chapter:8,system:'Tohoku',port:null,mission:{source:'story',index:8,step:${old},n:2,system:'Tohoku'}});
  let storage=JSON.stringify(pilot);localStorage.getItem=()=>storage;localStorage.setItem=(k,v)=>storage=v;startPilot('classic');save();startPilot('classic')`);
  assert.equal(run('expeditionState().phase'),['patrol','siege','berth'][old]);
  if(old===0)assert.equal(run("archActors('advance').length"),6);
  else assert.equal(run("archActors('feed').length"),old===1?2:0);
  assert.equal(run('p.mission.legacyReward'),15000);assert.equal(run('currentDef().reward'),0);
 }
});
test('returning with the Folio preserves the conversation about the Isar and Sumi remembers Onda',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:8,heronSecured:true,ondaFell:true,archFolio:true,system:'Chugoku',port:null,
 mission:{source:'story',index:8,system:'Chugoku',step:5,archRevision:1,n:0}});spawnLocal();enterFlight();archPhase('berth');p.mission.expeditionCalls=['isar','witness','back'];dockAt(yardPort());showArchRoom()`);
 assert.equal(run('archRoom()'),'home');assert.match(run('ui.innerHTML'),/ordered the attack/);
 run("archRoomAction('next')");assert.match(run('ui.innerHTML'),/those windows/);
 assert.equal(run("yardVisitKeys().includes('afterPeg')"),true);
});
test('Silver Spire sells the relief wing hull and strike torpedo, with matching exterior hardpoints',()=>{
 const run=game();run("p.system='Tohoku';p.port='Ryuku Base';spawnLocal();let hull=U.ships.find(s=>s.name==='Lintel'),launcher=U.secondaries.find(s=>s.name==='Keystone');");
 assert.equal(run("dealerStock('ship').includes(U.ships.indexOf(hull))"),true);assert.equal(run("dealerStock('launcher').includes(U.secondaries.indexOf(launcher))"),true);
 assert.equal(run('Models.ship(hull.model).hardpoints.length'),run('hull.mounts'));assert.equal(run('launcher.kind'),'torpedo');
});
test('a shaft course reload restores its current waypoint and preserves manual flight when disengaged',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,mission:{source:'story',index:8,system:'Tohoku',step:2,archRevision:1,n:0}});
 spawnLocal();enterFlight();archPhase('siege');steerArchApproach();flight.pos=archRouteFix(0).pos.slice();updateArchFlight(.1);save();startPilot('classic');`);
 assert.equal(run('expeditionState().boreLeg'),1);assert.equal(run('getE(flight.auto)?.name'),'Service bore entrance');
 run('manualFlight();save();startPilot("classic")');assert.equal(run('!!flight.auto'),false);
});
test('the night shift remembers which account Rook gave, including after an interrupted punch visit',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:8,system:'Chugoku',port:'Kyoto Base',heronSecured:true,yardBenchVisited:true,artifacts:{'quiet-landing-shore-punch':{}}});
 stationPage('yardVisit');advanceYardVisit();p.ondaAccount='hearing';p.ondaFell=true;stationPage('yardVisit')`);
 assert.equal(run('yardVisit()'),'punch');run('advanceYardVisit();advanceYardVisit()');assert.equal(run('yardVisit()'),'wake');
 run("stationPage('yardVisit');advanceYardVisit()");assert.match(run('ui.innerHTML'),/photograph/);run('advanceYardVisit();advanceYardVisit();advanceYardVisit()');assert.equal(run('yardVisit()'),null);
});
test('the Keystone reaches a stationary target at the displayed lock range',()=>{
 const run=game();run(`world=[];p.secondary=U.secondaries.findIndex(s=>s.name==='Keystone');p.missiles=2;flight.pos=[0,0,0];flight.yaw=flight.pitch=0;flight.direction=V.basis(0,0);
 const targetShip=makeEnemy([0,0,launcherLockRange]);targetShip.shield=0;targetShip.health=targetShip.maxHealth=500;focusId=targetShip.id;
 if(missileReadiness(targetShip)!=='MISSILE READY')throw Error('No lock');secondary();const torpedo=bolts.at(-1);for(let i=0;i<600&&torpedo.age<torpedo.ttl;i++)updateProjectile(torpedo,1/60);`);
 assert.equal(run('p.missiles'),1);assert.equal(run('targetShip.health'),252);
});

test('the Arch dispatch preserves the physical rendezvous when the pilot docks off course',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Honshu',port:'Yukawa Shipyard',
 mission:{source:'story',index:8,system:'Chugoku',step:1,n:0,archRevision:1}});spawnLocal()`);
 assert.doesNotMatch(run('dispatchBody()'),/Charter to mission system/);
 run("AudioDeck.unlock=()=>{};doAction('transfer')");assert.equal(run('p.system'),'Honshu');
 run("p.mission={source:'story',index:10,system:'Alaska',step:0,n:0}");
 assert.match(run('dispatchBody()'),/Charter to mission system/);
});

test('Directorate freight inspection requires Marta, and both ships must reach the departure gate',()=>{
 const run=game();
 run(`p.slot='classic';p.chapter=9;p.system='New Berlin';
 p.mission={source:'story',index:9,step:5,n:0,system:p.system,kesselRevision:1};
 spawnLocal();kesselPhase('inspect');let inspection=kesselObjective(),marta=expeditionShip('marta');
 flight.pos=inspection.pos.slice();marta.pos=V.add(flight.pos,[2000,0,0]);updateKesselFlight(20)`);
 assert.equal(run('expeditionState().phase'),'inspect');
 assert.equal(run("npcWeaponMounts(marta).filter(m=>m.turret).map(m=>U.guns[m.index].name).join(',')"),'Pilot Light,Pilot Light');
 run('marta.pos=flight.pos.slice();updateKesselFlight(19)');
 assert.equal(run('expeditionState().phase'),'lane');
 run("kesselPhase('open');let portal=kesselPortal();flight.pos=portal.pos.slice()");
 assert.equal(run('holdExpedition(portal)'),true);
 run('marta.pos=flight.pos.slice()');assert.equal(run('holdExpedition(portal)'),false);
 assert.equal(run("holdExpedition(laneRoutePort('New Berlin'))"),true);
});

test('yard mines, surviving battleships, and Anja’s rearguard survive a flight save',()=>{
 const run=game();
 run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.mission={source:'story',index:9,step:10,n:0,system:p.system,kesselRevision:1};
 spawnLocal();kesselPhase('attack');let mine=world.find(e=>e.kesselMine);flight.pos=kesselYard.slice();explodeHazard(mine);
 hurt(expeditionShip('prototype0'),1e6);expeditionShip('prototype1').health=1720;expeditionState().onTarget=209;updateKesselFlight(2);
 snapshotExpedition();p=JSON.parse(JSON.stringify(p));spawnLocal(true)`);
 assert.equal(run('p.kesselShipsDestroyed'),1);assert.equal(run('p.kesselRearguard'),true);
 assert.equal(run('expeditionState().phase'),'outbound');
 assert.equal(run('world.filter(e=>e.kesselMine&&!e.dead).length'),111);
 assert.equal(run('world.some(e=>e.kesselMine===mine.kesselMine)'),false);
 assert.equal(run("kesselTargets('prototype').length"),2);
 assert.equal(run("expeditionShip('prototype1').health"),1720);
 assert.equal(run("kesselRoomLines('deck').includes('remaining')"),true);
});

test('Niko’s key can go by mail or stay with the pilot until a later visit to Amber Rest',()=>{
 for(const action of ['carry','next']){
  const run=game();
  run(`AudioDeck.unlock=()=>{};mountViewer=()=>{};p=newPilot('classic');
   Object.assign(p,{chapter:9,system:'Hamburg',port:'Battleship Night Ferry',kesselAnjaLost:true,kesselPlans:'Vigil',kesselShipTotal:6,kesselShipsDestroyed:6});
   p.mission={source:'story',index:9,step:12,n:0,system:p.system,kesselRevision:2,tidalBoarded:true,kesselLine:'missing',kesselLost:['anja']};
   spawnLocal();stationPage('kessel')`);
  assert.match(run('ui.innerHTML'),/Mail Niko’s key/);
  assert.match(run('ui.innerHTML'),/Lift the door as you turn/);
  run(`kesselRoomAction('turn');const unchanged=kesselCurrent('deck')==='missing'&&!p.amberKey;
   kesselRoomAction('${action}');const nextLine=kesselCurrent('deck');
   p.chapter=10;p.mission=null;const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
   const articles=()=>availablePortReports().filter(q=>q.id==='amber-shift')`);
  assert.ok(run("unchanged&&nextLine==='reunion'"));
  assert.equal(run('p.amberKey'),action==='carry'?'aboard':'mail');
  if(action==='carry'){
   run("doAction('returnAmberKey')");
   assert.equal(run('articles().length'),0);
   run("logPage()");
   assert.match(run('ui.innerHTML'),/Niko’s key/);
   run("p.system='Frankfurt';p.port='Bruchsal Base';p.chapter=13;spawnLocal();stationPage('concourse')");
   assert.match(run('ui.innerHTML'),/Give Niko’s key/);
   run("doAction('returnAmberKey');doAction('returnAmberKey')");
   assert.equal(run('p.amberKey'),'delivered');
   assert.match(run('ui.innerHTML'),/Lift as you turn/);
   assert.equal(run("p.log.filter(line=>line.includes('in the lock')).length"),1);
  }else{
   assert.match(run('articles()[0].body[0]'),/thread snips/);
   run("stationPage('news')");
  }
  run("doAction('clipnews:amber-shift')");
  assert.match(run('clippingArchive()'),/six copies for his mother/);
 }
});

test('Amber Rest paper drives six ratchet ticks and stops on the final impression',()=>{
 for(const still of [false,true]){
  const run=game();
  run(`const cues=[],steps=[],feed={t:0,still:${still},sheet:{style:{}}};
   Art.image=()=>true;AudioDeck.cue=name=>cues.push(name);
   for(let i=0;i<150;i++){feedAmberProof(feed,i?1/60:0);steps.push(feed.progress)}`);
  assert.ok(run('feed.done&&feed.progress===1&&feed.sheet.style.transform==="translateY(0%)"'));
  assert.ok(run('steps.every((n,i)=>n>=0&&n<=1&&(!i||steps[i-1]<=n))'));
  assert.equal(run('steps[0]'),still?1:0);
  assert.equal(run('cues.join(",")'),still?'':'proof-feed,'+'ratchet,'.repeat(6)+'lamp-switch');
 }
});

test('the print room separates missing harbour pilots from the next watch across reload',()=>{
 for(const count of [0,1,2,5]){
  const run=game();
  run(`mountViewer=()=>{};p=newPilot('classic');
   Object.assign(p,{chapter:9,system:'Frankfurt',port:'Bruchsal Base',forgeSurvey:true});
   p.mission={source:'story',index:9,step:9,n:0,system:p.system,kesselRevision:2,kesselLine:'manifest',
    kesselLost:['assault2','reserve1',...Array.from({length:${count}},(_,i)=>'press'+i)]};
   const spoken=[];AudioDeck.speak=(text,actor)=>spoken.push(text);
   spawnLocal();stationPage('kessel');
   const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');stationPage('kessel')`);
  assert.equal(run('storyBackdrop'),'amber-press');
  assert.equal(run("amberShot('pressProof').art"),'amber-proof');
  assert.equal(run("amberShot('pressKey').art"),'amber-key');
  run("kesselRoomAction('reprint')");
  assert.equal(run('p.mission.kesselLine'),'manifest');
  assert.ok(run('!p.amberWatches'));
  assert.equal(run('amberWatch().missing.length'),count);
  assert.equal(run('amberWatch().answering.length'),5-count);
  assert.match(run('ui.innerHTML'),count?/No reply from/:/All five answered/);
  assert.equal(run("ui.innerHTML.includes('watch-ticks')"),count===0);
  assert.ok(run("pressFlightNames.every(name=>ui.innerHTML.includes(name))&&ui.innerHTML.includes('Riveter')"));
  assert.ok(run("!spoken.some(line=>line.includes('Four of us'))"));
  run("kesselRoomAction('next')");
  assert.match(run('p.log[0]'),count?/tug to search/:/tug to the lift/);
  assert.equal(run('p.mission.kesselLine'),'plot');
  run("for(let i=0;i<10&&p.mission.step===9;i++)kesselRoomAction('next')");
  assert.ok(run("p.kesselPlans==='Rook'&&p.mission.step===10"));
 }
});

test('Emil writes his answer without speaking, and remembers the boundary on a later visit',()=>{
 for(const decision of ['yes','stop']){
  const run=game();run(`mountViewer=()=>{};p=newPilot('classic');
   Object.assign(p,{chapter:9,system:'New Berlin',port:'New Berlin'});
   p.mission={source:'story',index:9,step:4,n:0,system:p.system,kesselRevision:2,kesselLine:'read'};
   const spoken=[];AudioDeck.speak=(text,actor)=>spoken.push(actor);
   spawnLocal();stationPage('kessel');kesselRoomAction('${decision}');kesselRoomAction('next');
   const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');stationPage('kessel')`);
  assert.equal(run('p.mission.kesselLine'),'slate');
  assert.equal(run('storyBackdrop'),decision==='yes'?'eisenmark-slate':'eisenmark-covered');
  assert.equal(run("vahlShot('frost').art"),'eisenmark-chair');
  assert.equal(run("vahlShot('read').art"),'eisenmark-contact');
  assert.match(run('ui.innerHTML'),decision==='yes'?/won’t put him in the book/:/I’ve let go/);
  const chalkComplete=()=>run(String.raw`(()=>{
   const text=ui.innerHTML.match(/<p>([^<]*)<\/p>/)[1],ink=slateWriting(text);
   return ink===slateWriting(text)&&ink.split('<path ').length-1===text.replace(/ /g,'').length;
  })()`);
  assert.ok(chalkComplete());
  assert.equal(run("slateWriting('Unlettered: 123')"),'');
  assert.ok(run("spoken.includes('Elias Rook')&&!spoken.includes('Emil Vahl')"));
  run("kesselRoomAction('next')");
  assert.ok(run("p.vahlSlateRead&&p.mission.kesselLine==='forgive'"));
  assert.equal(run('storyBackdrop'),'eisenmark-released');
  run("p.chapter=10;p.mission=null;showKesselVisit()");
  assert.match(run('ui.innerHTML'),decision==='yes'?/I kept my word/:/cover over the brass/);
  assert.equal(run('storyBackdrop'),decision==='yes'?'eisenmark-covered':'eisenmark-letter');
  if(decision==='yes')assert.ok(chalkComplete());
  assert.ok(run("!spoken.includes('Emil Vahl')"));
  run("advanceKesselVisit()");
  assert.match(run('ui.innerHTML'),/letter came for you/);
 }
});

test('Eisenmark keeps interrupted calls, remembers consent and files a recovered passenger list',()=>{
 const run=game();run("mountViewer=()=>{}");
 run(`p.slot='classic';p.chapter=9;p.system='New Berlin';p.port='New Berlin';mode='station';
 p.mission={source:'story',index:9,step:4,n:0,system:p.system,kesselRevision:1,kesselOnAir:'border',expeditionCalls:['house']};
 AudioDeck.isSpeaking=()=>true;radio={line:kesselFlightTalk.border[1]};rememberKesselCalls()`);
 assert.equal(run("kesselLines('scales').slice(0,3).join(',')"),'radio/border,radio/house,scale');
 run("p.mission.kesselLine='read';lastPortTab='kessel';kesselRoomAction('stop');");
 assert.equal(run('p.kesselReading'),'stop');assert.equal(run('p.mission.kesselLine'),'stop');
 run("p.mission=null;p.chapter=10;p.artifacts={'veil-war-counterfoil':true};showKesselVisit()");
 assert.equal(run('kesselVisitKeys()[0]'),'saw');
 run("while(kesselVisit()==='letter')advanceKesselVisit()");
 assert.equal(run('kesselVisit()'),null);run('p.cargo[warClaim.name]=1;showKesselVisit()');
 assert.equal(run('kesselVisit()'),'claim');
 assert.equal(run('storyBackdrop'),'eisenmark-counterfoil');
 run("while(kesselVisit()==='claim')advanceKesselVisit()");
 assert.equal(run('p.kesselClaimFiled&&p.kesselLetterRead'),true);assert.equal(run('kesselVisit()'),null);
});

test('fighter maneuver jets have open exhaust paths and respond to turning, strafe and braking',()=>{
 const run=game();const result=run(`(()=>{
   let count=0;const blocked=[];
   for(let i=0;i<Models.names.length;i++){
     const hull=Models.ship(i);if(!hull.maneuverPorts)continue;
     for(const port of hull.maneuverPorts){
       const axis=[port.side,0,0],from=V.add(port.pos,V.mul(axis,.001));
       const obstruction=meshContact(hull,from,axis,.46),throat=meshContact(hull,from,V.mul(axis,-1),.05);
       if(obstruction||!throat||throat.distance<.019)blocked.push([Models.names[i],port.side,port.fore,obstruction?.distance,throat?.distance]);
     }
     count++;
   }
   const hull=Models.ship(0),r={gl:{},jets:[],cam:{eye:[8,2,-10],basis:V.basis()},project:()=>({z:8})};
   function fire(slide,yaw){
     r.jets=[];drawManeuverJets(r,{pos:[0,0,0],direction:V.basis(),sideThrust:slide,turnThrust:yaw},hull);
     return r.jets.map(j=>[Math.sign(j.origin[2]),Math.sign(j.axis[0])]);
   }
   world=[];flight.throttle=0;flight.vel=[0,0,0];keys.add('KeyD');updateFlight(.1);
   const push=flight.sideThrust;keys.delete('KeyD');updateFlight(.1);const brake=flight.sideThrust;
   return {count,blocked,push,brake,slide:fire(1,0),yaw:fire(0,1),idle:fire(0,0).length};
 })()`);
 assert.ok(result.count>=20);assert.deepEqual(Array.from(result.blocked),[]);
 assert.ok(result.push>.9&&result.brake<-.1);
 assert.deepEqual(JSON.parse(JSON.stringify(result.slide)).sort(),[[-1,-1],[1,-1]]);
 assert.deepEqual(JSON.parse(JSON.stringify(result.yaw)).sort(),[[-1,1],[1,-1]]);
 assert.equal(result.idle,0);
});

test('drive exhaust follows each live nozzle, opens the Lintel cuffs under power and leaves a dead drive dark',()=>{
 const run=game();run(`const pos=[4,5,6],basis=V.basis(.47,-.28,.1),index=44,model=Models.ship(index),calls=[];
 const render={cam:{eye:[8,10,-40]},project:()=>({x:.5,y:.5,z:45}),gl:{},jets:[],cache:new Map(),glow(){},
 mesh(k,build,at,scale,orient){if(!this.cache.has(k))this.cache.set(k,{m:build()});if(k==='engine-petal-cuff')calls.push({at,scale})}};
 const exhaust=power=>{calls.length=0;render.jets=[];drawShip(index,pos,2.25,basis,null,power,render);return render.jets};
 const idle=exhaust(.3).map(j=>j.length),nozzle=calls[0].at.slice(),power=exhaust(2.8);`);
 assert.equal(run('power.length'),2);assert.equal(run('calls.length'),2);
 assert.ok(run('power.every((j,i)=>j.length>idle[i]*2&&V.dot(j.axis,basis[2])<-.9999)'));
 assert.ok(run('dist(nozzle,calls[0].at)>.09'));
 assert.ok(run('power.every((j,i)=>{const a=model.exhaust[i];return dist(j.origin,mountToWorld([a.x,a.y,a.z],pos,basis,2.25))<1e-8})'));
 run("render.jets=[];drawShip(44,pos,2.25,basis,null,1,render,true)");assert.equal(run('render.jets.length'),1);
 assert.equal(run('exhaust(0).length'),0);assert.equal(run('model.hardpoints.length'),4);
 assert.ok(run('model.exhaust.every(s=>s.cuff>0&&s.fuel.length===3)'));
});

test('the Veil scout leaves only on Hasumi’s approach and carries battle damage across the hole',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=9;p.system='Chugoku';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:1,n:0,system:p.system};spawnLocal();enterFlight();
 const st=expeditionState(),r=st.veilDeparture,hole=kesselPortal(),lead=expeditionShip('hasumi'),scout=expeditionShip('serpent0');
 p.rep['Kruger Minerals']=-65;p.rep['Hogosha']=30;updateKesselFlight(.1);
 flight.pos=hole.pos.slice();lead.pos=V.add(hole.pos,[2050,0,0]);r.formed=true;
 updateKesselFlight(.1);holdExpedition(hole);`);
 assert.equal(run('expeditionShips().length'),7);assert.equal(run('r.breakaway'),undefined);assert.equal(run('r.waiting'),true);
 assert.equal(run("p.rep['Kruger Minerals']===0&&p.rep['Hogosha']===30"),true);
 run("manualFlight();lead.pos=V.add(hole.pos,[1990,0,0]);updateKesselFlight(.1)");
 assert.equal(run('r.waiting'),undefined);assert.ok(run('r.breakaway>=0'));assert.equal(run('expeditionCrossing(hole)'),false);
 run("for(const ship of expeditionShips())hurt(ship,99999,99999,'beam',false);scout.shield=27;scout.pos=veilSounding.slice();moveVeilDeparture(scout,st,.1);scout.pos=hole.pos.slice();moveVeilDeparture(scout,st,.1)");
 assert.equal(run('lead.health'),258);assert.equal(run('expeditionShip("serpent2").health'),387);
 assert.equal(run('r.scoutAcross.health'),255);assert.equal(run('r.scoutAcross.shield'),27);
 run("let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');buildKesselFlight()");
 assert.equal(run("!!expeditionShip('serpent0')"),false);
 run("const saved=expeditionState();rememberVeilWing(saved);saved.veilDeparture.heard.push('veilClear');updateKesselFlight(.01)");
 assert.equal(run('expeditionCrossing(kesselPortal())'),true);assert.equal(run('Object.keys(p.mission.veilCrossing).length'),7);
 run("p.mission.step++;p.system=p.mission.system='Sigma-13';spawnLocal();buildKesselFlight()");
 assert.equal(run("expeditionShip('serpent0').shield"),27);assert.equal(run("expeditionShip('serpent0').health"),255);
});

test('the Veil departure warning and missed slot resume at the saved launch with its original inventory',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=9;p.system='Chugoku';p.port=null;p.reliefLeadLost=true;
 p.mission={source:'story',index:9,kesselRevision:2,step:1,n:0,system:p.system};spawnLocal();enterFlight();updateKesselFlight(.1);
 const st=expeditionState(),r=st.veilDeparture,credits=p.credits;r.formed=true;r.breakaway=59;updateKesselFlight(.5);`);
 assert.equal(run("r.calls.includes('veilReminder')"),false);
 run("updateKesselFlight(.5)");assert.equal(run("r.calls.includes('veilReminder')"),true);
 run("r.breakaway=124;updateKesselFlight(.5)");assert.equal(run("r.calls.includes('veilMissed')"),false);
 run("updateKesselFlight(.5)");assert.equal(run("r.calls.includes('veilMissed')"),true);assert.equal(run("!!r.failed"),false);
 run("r.calls=[];r.heard.push('veilMissed');p.credits+=200;updateKesselFlight(.1);let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')");
 assert.equal(run("page"),'loss');run("respawn()");assert.equal(run('p.credits'),run('credits'));
 assert.equal(run("expeditionState().veilDeparture.breakaway"),undefined);assert.match(run("expeditionShip('serpent0').name"),/Kaoru/);
});

test('Hasumi waits through a declined offer, independent port visits and a second decision',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:9,rank:17,system:'Chugoku',port:'Kyoto Base',ondaAccount:'hearing',ondaWakeVisited:true,folioCustody:'Kade'});
 p.rep['Rheinland Military']=-80;p.rep['Rheinland Police']=-65;p.rep['Kruger Minerals']=-40;spawnLocal();stationPage('bar');
 const wallet=p.credits,act=kesselRoomAction;const readTo=cue=>{for(let i=0;kesselCurrent('map')!==cue&&i<18;i++)act('next');return kesselCurrent('map')};
 let stored;readStore=()=>JSON.parse(stored);const reload=()=>{stored=JSON.stringify(p);startPilot('classic')};`);
 assert.equal(run("readTo('photo')"),'photo');assert.equal(run("readTo('offer')"),'offer');
 run("act('later');act('next');reload()");assert.equal(run("kesselCurrent('map')"),'number');
 assert.equal(run('lastPortTab'),'kessel');assert.equal(run("p.rep['Rheinland Police']"),-65);
 run("act('next');act('next');stationPage('market');reload()");
 assert.equal(run('lastPortTab'),'concourse');assert.equal(run('!!p.mission'),false);
 run("stationPage('bar')");assert.equal(run("kesselCurrent('map')"),'copiesReady');
 run("readTo('choiceAgain')");assert.match(run('ui.innerHTML'),/data-action="kessel:sign"/);assert.match(run('ui.innerHTML'),/data-action="kessel:later"/);
 run("act('later');readTo('keepBoth');act('next');stationPage('bar');readTo('pencil');reload()");
 assert.equal(run("kesselCurrent('map')"),'pencil');
 run("readTo('choiceAgain');act('sign');reload()");
 assert.equal(run("kesselCurrent('map')"),'passport');assert.equal(run('p.mission.kesselRevision'),2);
 assert.equal(run("p.rep['Rheinland Military']===0&&p.rep['Rheinland Police']===0&&p.rep['Kruger Minerals']===-40"),true);
 assert.equal(run('wallet===p.credits'),true);assert.equal(run('p.folioCustody'),'Kade');
 run("act('next');reload()");assert.equal(run("kesselCurrent('map')"),'address');
 assert.equal(run('p.kesselAddress'),'copy');
 assert.match(run('ui.innerHTML'),/Kade’s copy[\s\S]*Bellfoundry Row/);
 run("act('turn');reload()");
 assert.match(run('ui.innerHTML'),/Sunday calls[\s\S]*Read the address/);
 assert.equal(run("kesselCurrent('map')"),'address');
 assert.match(run("kesselLog()"),/Kade kept the other copy[\s\S]*Collect in person[\s\S]*Sunday calls/);
 run("readTo('collar');act('next')");assert.equal(run('expeditionLeg()'),'kesselDepart');assert.equal(run('!!p.kesselAtTable'),false);
 assert.equal(run('p.mission.addressBack'),undefined);
});

test('taking the original gives Rook a private address only after accepting the paper',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:9,system:'Chugoku',port:'Kyoto Base',kesselBookmark:'offer'});
 spawnLocal();stationPage('bar');kesselRoomAction('sign');kesselRoomAction('turn')`);
 assert.equal(run('kesselLog()'),'');
 run("kesselRoomAction('next')");
 assert.equal(run('p.kesselAddress'),'original');
 assert.match(run("kesselLog()"),/Hasumi folded it/);
 run("kesselRoomAction('turn');kesselRoomAction('turn');kesselRoomAction('next');kesselRoomAction('turn')");
 assert.equal(run("kesselCurrent('map')"),'recognition');
 assert.equal(run('p.mission.addressBack'),undefined);
});

test('the first border offer accepts old bookmarks and preserves a signed legacy briefing',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:9,system:'Chugoku',port:'Kyoto Base',kesselBookmark:'offer'});spawnLocal();stationPage('bar');kesselRoomAction('sign');`);
 assert.equal(run("kesselCurrent('map')"),'passport');assert.equal(run("p.log.filter(s=>s.startsWith('Accepted')).length"),1);
 run("delete p.brassSpireSurvey;p.mission.kesselRevision=1;kesselRoomAction('next')");
 assert.equal(run("kesselCurrent('map')"),'folio');
});

test('older extraction assignments retain their commission, rendezvous and combat progress',()=>{
 const run=game();run("mountViewer=()=>{}");
 for(const [before,after] of [[0,8],[1,10],[2,10],[3,12]]){
  run(`p=newPilot('classic');p.chapter=9;p.system='Frankfurt';p.port=null;p.mission={source:'story',index:9,system:p.system,step:${before},n:2};migrateKesselContract()`);
  assert.equal(run('p.mission.step'),after);assert.equal(run('p.mission.legacyReward'),17000);
  if(before===2)assert.equal(run("expeditionState().lost.join(',')"),'yardGuard0,yardGuard1');
  if(before===3){
   assert.equal(run('step().system'),'Frankfurt');
   run("p.port='Battleship Night Ferry';mode='station';let previousCredits=p.credits;showKesselRoom();while(p.mission)kesselRoomAction('next')");
   assert.equal(run('p.credits-previousCredits'),17000);
  }
 }
});

test('Night Ferry fires across the gun line and prices only its own fighter at the carrier rate',()=>{
 const run=game();run("mountViewer=()=>{}");
 run(`p.slot='classic';p.chapter=9;p.system='Hamburg';p.mission={source:'story',index:9,step:11,n:0,system:p.system,kesselRevision:1};
 spawnLocal();kesselPhase('reveal');let carrier=makeKesselCarrier(),pursuit=expeditionShip('pursuit');
 for(let i=0;i<480;i++){updateKesselFlight(1/60);moveKesselShip(pursuit,1/60)}`);
 assert.equal(run('bolts.some(b=>b.source===carrier.id&&b.victim===pursuit.id)'),true);
 assert.equal(run('bolts.some(b=>b.source===pursuit.id&&b.victim===carrier.id)'),true);
 run("p.port=carrier.name;mode='station';p.rank=22;p.credits=1e6;selectedShip=U.ships.findIndex(h=>h.registry==='Anubis')");
 assert.equal(run('hullListPrice(selectedShip)'),1100);run('purchaseShip()');
 assert.equal(run('p.ship===selectedShip&&p.discountedHull===selectedShip'),true);
 run("p.port='New Berlin'");assert.equal(run('hullAllowance()'),682);assert.ok(run('hullListPrice(p.ship)')>1100);
 assert.equal(run("dealerStock('ship').some(i=>U.ships[i].name==='Bale')"),true);
});


test('carrier reveal clips crossing faces and blends both ends of the broadcast into normal flight',()=>{
 const run=game();
 run(`let clip=SpaceRenderer.prototype.clipFace,tri=[[0,0,-1],[4,0,1],[0,4,1]],zs=tri.map(v=>v[2]);`);
 assert.equal(run('clip(tri,zs,2).length'),0);assert.equal(run('clip(tri,zs,-2).length'),3);
 assert.equal(run('clip(tri,zs,0).filter(v=>v[2]===0).length'),2);
 run(`p.slot='classic';p.chapter=9;p.system='Hamburg';p.mission={source:'story',index:9,step:11,n:0,system:p.system,kesselRevision:1};
 spawnLocal();kesselPhase('reveal');let state=expeditionState(),chase=chaseCam(0);`);
 assert.equal(run('dist(kesselCamera(chase).eye,chase.eye)'),0);
 run('state.age=4');assert.ok(run('dist(kesselCamera(chase).eye,kesselFerry)')<400);
 run('state.age=8');assert.equal(run('dist(kesselCamera(chase).eye,chase.eye)'),0);
});

test('the overnight conversation keeps the correct shot through evidence, goodbye and return from Repairs',()=>{
 const run=game();
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:10,rank:17,port:'Battleship Night Ferry',system:'Texas',ferryCrossed:true});
 spawnLocal();showPresidentialRoom()`);
 for(const [shot,lines] of [
  ['relief',['bunk','ashore']],
  ['infirmary-slip',['proof','live','terms','question','promise','roster','alive']],
  ['other-bay',['sail']],
  ['wingmen',['offer']]
 ]){
  for(const key of lines){
   assert.equal(run("rescueLine('brief')"),key);
   assert.equal(run('storyBackdrop'),'night-ferry-'+shot,key);
   assert.equal(run("ui.innerHTML.includes('linen-ticket')"),['proof','live'].includes(key));
   if(key!=='offer')run("presidentialAction('next')");
  }
 }
 run("presidentialAction('later');showPresidentialRoom()");
 assert.equal(run('storyBackdrop'),'night-ferry-wingmen');
 run("presidentialAction('sign')");
 assert.equal(run("rescueLine('brief')"),'lead');
 assert.equal(run('storyBackdrop'),'night-ferry-wingmen');
 assert.equal(run('kesselRooms.deck.art'),'night-ferry-deck');
});

test('the two laundry receipts join under Kade’s hand and remain legible in the flight log after signing',()=>{
 const run=game();
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:10,rank:17,port:'Battleship Night Ferry',system:'Texas',ferryCrossed:true,rescueBookmark:'proof'});
 spawnLocal();showPresidentialRoom()`);
 assert.match(run('ui.innerHTML'),/linen-ticket apart[\s\S]*Join the two halves/);
 assert.match(run('flightLineBrief()'),/Join the two halves.*both signatures/);
 run("presidentialAction('next');const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')");
 assert.equal(run("rescueLine('brief')"),'live');
 assert.match(run('flightLineBrief()'),/Kade recognizes/);
 assert.ok(run("[rescueTalk.proof,rescueTalk.live].every(([actor,line])=>VoiceBank.clips[VoiceBank.key(line,actor)])"));
 assert.match(run('ui.innerHTML'),/linen-ticket joined[\s\S]*loop below the name/);
 run("for(let i=0;i<10&&rescueLine('brief')!=='offer';i++)presidentialAction('next');presidentialAction('later')");
 assert.equal(run('p.rescueBookmark'),'offer');
 run("showPresidentialRoom();presidentialAction('sign')");
 assert.match(run('vigilRescueLog()'),/linen-ticket joined/);
 assert.equal(run('p.mission.rescueLine'),'lead');
});

test('the presidential rescue retains old commissions, cleared defenders, docked prisoners and escort damage',()=>{
 for(const [old,n,berth,next] of [[0,0,null,5],[1,2,null,5],[2,0,null,6],[2,0,'Prison Station Mitchell',7],[3,0,null,8]]){
  const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:${JSON.stringify(berth)},mission:{source:'story',index:10,step:${old},n:${n},system:'Alaska',escortState:{health:75}}});
   const serialized=JSON.stringify(p);mountViewer=()=>{};localStorage.getItem=()=>serialized;startPilot('classic')`);
  assert.equal(run('p.mission.step'),next);assert.equal(run('p.mission.legacyReward'),19300);
  if(old===1){run("arrive('New York')");assert.equal(run("expeditionShips().filter(e=>e.expeditionRole.startsWith('prototype')).length"),1);assert.equal(run("!!expeditionShip('dish')"),false)}
  if(old===3){assert.equal(run("expeditionShip('kade').health"),450);assert.ok(run('p.iversAboard'))}
 }
});
test('both escorts must reach the inner fold and emerge at its other physical mouth',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',mission:{source:'story',index:10,step:4,n:0,system:'New York',rescueRevision:1}});
 spawnLocal();enterFlight();rescuePhase('open');let mouth=rescuePortal();flight.pos=mouth.pos.slice();expeditionShip('kade').pos=flight.pos.slice();expeditionShip('ward').pos=rescueSites.buffalo.slice();`);
 assert.ok(run('holdExpedition(mouth)'));run("expeditionShip('ward').pos=flight.pos.slice();interact(mouth);while(transit)updateTransit(.2)");
 assert.equal(run('expeditionLeg()'),'rescueFence');assert.ok(run("dist(flight.pos,rescueMouth('shortOut').pos)<210&&dist(flight.pos,rescueMouth('shortIn').pos)>30000"));
});
test('a rescue save retains the exposed gate, spent mines, code progress and surviving station defenses',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',mission:{source:'story',index:10,step:5,n:0,system:'New York',rescueRevision:1}});
 spawnLocal();enterFlight();rescuePhase('scramble','scramble');hurt(expeditionShip('battery1'),1e5);hurt(expeditionShip('dish'),1e5);
 const mine=world.find(e=>e.fenceMine),mineId=mine.fenceMine;explodeHazard(mine);rescuePhase('codes');flight.pos=rescueGateOffset([110,60,70]);
 expeditionShip('kade').pos=rescueSites.muster.slice();updateRescueFlight(50);`);
 assert.equal(run("expeditionState().phase"),'codes');
 run("expeditionShip('kade').pos=flight.pos.slice();updateRescueFlight(14);save();startPilot('classic')");
 assert.equal(run("expeditionState().codeTime"),14);assert.ok(run("!expeditionShip('battery1')&&!!expeditionShip('battery2')&&!expeditionShip('dish')&&!world.some(e=>e.fenceMine===mineId)"));
 run("updateRescueFlight(34)");assert.equal(run("expeditionState().phase"),'open');
});
test('Strider’s sacrifice and the moved carrier survive reload and return visits',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',campaignPorts:[{name:ferryName,system:'Hamburg',carrier:true,type:'station'}],mission:{source:'story',index:10,step:8,n:0,system:'Alaska',rescueRevision:1,ferryOrigin:'Hamburg'}});
 spawnLocal();enterFlight();const s=expeditionState();s.ramFrom=rescueGateOffset([300,25,-1000]);s.impact=rescueGateOffset([0,60,-425]);rescuePhase('sacrifice');s.age=5;
 moveRescueShip(expeditionShip('strider'),2);save();startPilot('classic');`);
 assert.ok(run("rescueCameraActive()&&rescueCamera(chaseCam(.1)).eye.every(Number.isFinite)"));
 run("updateRescueFlight(7);save();startPilot('classic');updateRescueFlight(4)");
 assert.ok(run("p.striderFell&&!expeditionShip('strider')&&!expeditionShip('block0')&&expeditionState().phase==='open'"));
 run("p.mission.step=9;p.mission.system='New York';arrive('New York');rescuePhase('reveal');save();startPilot('classic')");
 assert.ok(run("laneRoutePort(ferryName)?.carrier&&p.campaignPorts.filter(q=>q.name===ferryName).length===1"));
 run("arrive('Hamburg')");assert.equal(run("!!laneRoutePort(ferryName)"),false);
});
test('the gate prototypes fly the dealer hull and fire its externally mounted Choir beam',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',mission:{source:'story',index:10,step:5,n:0,system:'New York',rescueRevision:1}});
 spawnLocal();enterFlight();rescuePhase('prototypes');const proto=expeditionShip('prototype0'),hull=U.ships[proto.hullIndex],emitter=U.guns[proto.gunIndex];
 const shop=Regions.dealer(sys(),'Buffalo Base');`);
 assert.equal(run('hull.name'),'Morrowglass');assert.equal(run('Models.ship(proto.model).hardpoints.length'),4);
 assert.equal(run('emitter.name'),'Afterimage');assert.ok(run("emitter.beam&&emitter.kind==='nomad'&&shop.guns.includes(proto.gunIndex)&&shop.ships.includes(proto.hullIndex)"));
 run("proto.yaw=0;world=[proto];fireNpcGuns(proto,[0,0,1],null)");
 assert.ok(run("beamShots.some(beam=>beam.source===proto.id&&beam.color===emitter.color)"));
});

test('each bore light leaves the scope when passed and cancelling drops only the service route',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,mission:{source:'story',index:8,system:'Tohoku',step:2,archRevision:1,n:0}});
 spawnLocal();enterFlight();archPhase('siege');
 const other=expeditionMark('Survey lamp',[50,60,70]);
 const lights=()=>world.filter(e=>e.archRoute).map(e=>e.name).join(',');
 const pass=()=>{flight.pos=getE(flight.auto).pos.slice();updateArchFlight(.1)};
 steerArchApproach();pass()`);
 assert.equal(run("lights()"),'Service bore entrance');
 run("pass()");assert.equal(run("lights()"),'Upper shaft light');
 run("pass()");assert.ok(run("!lights()&&!flight.auto&&obj().archFeed!=null"));
 run("steerArchApproach();steerArchApproach()");
 assert.ok(run("!lights()&&!flight.auto&&world.includes(other)&&obj().archFeed!=null"));
});
