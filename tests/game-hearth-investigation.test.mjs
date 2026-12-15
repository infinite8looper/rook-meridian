import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('both Lonner leads survive a saved conversation and change Kade’s prisoner handoff',()=>{
 for(const question of ['faces','windows']){
  const run=game();
  run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.port='Manhattan';spawnLocal();stationPage('bar');
   const invited=ui.innerHTML.includes('Meet Kade and Ward');startMission('story',1);ashbyAction('next');ashbyAction('later');
   let independent=!p.mission&&p.ashbyBookmark===1;startMission('story',1);
   const resumed=p.mission.ashby.line===1;
   const finishRoom=()=>{const s=p.mission.ashby;while(s.line<ashbyDialogue(s.room).length-1)ashbyAction('next')};
   finishRoom();ashbyAction('accept');const padGuide=assignmentText();launch();
   finishRoom();ashbyAction('${question}');ashbyAction('next');
   let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');ashbyAction('open');`);
  assert.match(run("padGuide"),/customs key.*service stairs/);
  assert.match(run("assignmentText()"),/manifest.*follow him/);
  assert.ok(run("invited&&resumed&&independent&&mode==='station'&&p.ashbyClearance"));
  assert.ok(run(`p.mission.ashby.room==='after'&&ui.innerHTML.includes(ashbyQuestions['${question}'].reply)`));
  run(`finishRoom();ashbyAction('follow');const clerkGuide=assignmentText();finishRoom();ashbyAction('leave');const crossingGuide=assignmentText();
   let atPad=p.port==='Manhattan'&&step().kind==='crossing';
   const st=currentDef().steps;p.mission.step=st.findIndex(s=>s.livePod);p.system='Colorado';p.port=null;spawnLocal();enterFlight();
   const pod=obj();p.cargo.Water=holdSize();flight.pos=V.add(pod.pos,[0,35,0]);focusId=pod.id;keyFlight('KeyB',{shiftKey:true});
   const hauling=!!pod.tractor&&!p.mission.prisoner;
   for(let i=0;i<40&&step()?.livePod;i++)updateFlight(.05);
   const carried=hauling&&p.cargo.Water===holdSize()&&load()===holdSize()&&p.mission.prisoner;
   flight.pos=obj().pos.slice();for(let i=0;i<140;i++)updateAshbyGate(1);
   progressStage();arrive('New York');flight.pos=custodyFort().pos.slice();
   for(let i=0;i<20;i++)updateCustodyEscort(1);
   for(const e of world.filter(q=>q.custodyRole&&!q.custodyAlly))hurt(e,1e5);
   for(let i=0;i<26;i++)updateCustodyEscort(1);
   flight.pos=V.add(receivingShip().pos,[0,200,0]);
   for(let i=0;i<70&&step().kind==='custody';i++)updateCustodyEscort(1);
   const targetShip=obj(),rightHull=targetShip.carrier&&targetShip.model===36;dockAt(targetShip);const finalLine=cinema.frames.at(-1).line;advanceScene(true);`);
  assert.match(run('clerkGuide'),/equipment clerk/);
  assert.match(run('crossingGuide'),/Launch with Ward/);
  assert.ok(run(`atPad&&carried&&rightHull&&p.chapter===2&&p.concordClearance&&finalLine===ashbyHandoff['${question}'][1]`));
 }
});

test('Concord customs accepts job permits, earlier crossings and the regional codes after handoff',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=1;spawnLocal();
 const red=world.find(e=>e.kind==='gate'&&e.destination==='Colorado');
 const other=world.find(e=>e.kind==='gate'&&e.destination==='California');
 const denied=!!concordGateRestriction(red);transitStart(red);const stopped=!transit;
 p.ashbyClearance=true;const one=!concordGateRestriction(red)&&!!concordGateRestriction(other);
 p.mission={source:'job',index:0,step:0,system:'California',def:{steps:[{kind:'scan',system:'California'}]}};
 const temporary=!concordGateRestriction(other);p.mission=null;p.visited.push('California');
 const prior=!concordGateRestriction(other);p.visited=['New York'];p.concordClearance=true;`);
 assert.ok(run('denied&&stopped&&one&&temporary&&prior&&!concordGateRestriction(other)'));
});

test('a Meridian flight permit offers local work and holds every outbound passage until the customs key arrives',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;beginStoryInterval();p.port='Pittsburgh';spawnLocal();
 const outbound=world.filter(e=>['gate','hole'].includes(e.kind));
 const blocked=outbound.every(e=>!!concordGateRestriction(e));let types=new Set(),valid=true;
 for(boardSeed=0;boardSeed<40;boardSeed++){
  const board=jobs();valid&&=board.length===3&&new Set(board.map(j=>j.kind)).size===3&&board.every(j=>j.system===homeSys&&j.steps.every(st=>!st.system||st.system===homeSys));
  board.forEach(j=>types.add(j.kind));
 }
 p.ashbyClearance=true;p.mission={source:'story',index:1,step:1,n:0,system:homeSys,ashbyRevision:2};const cleared=outbound.filter(e=>!concordGateRestriction(e));
 const hole=outbound.find(e=>e.kind==='hole'&&e.destination==='Colorado');transitStart(hole);
 const stopped=!transit;p.system='Colorado';p.mission.system=p.system;p.mission.step=2;
 const gateBack={kind:'gate',destination:homeSys},holeBack={kind:'hole',destination:homeSys};
 const onWatch=!!concordGateRestriction(gateBack);p.mission.step=ClassicStory[1].steps.findIndex(s=>s.custodyCrossing);
 const returning=!concordGateRestriction(gateBack)&&!!concordGateRestriction(holeBack);
 p.concordClearance=true;`);
 assert.ok(run('blocked&&valid&&types.size===6&&cleared.length===1&&cleared[0].kind==="gate"&&cleared[0].destination==="Colorado"&&stopped&&onWatch&&returning'));
 assert.equal(run('concordGateRestriction(hole)'),'');
});

test('older Ashby saves retain the scan, fight, pod or delivery they had reached',()=>{
 for(const [old,kind] of ['scan','hunt','salvage','dock'].entries()){
  const run=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.system='Colorado';
   p.mission={source:'story',index:1,system:'Colorado',step:${old},n:0};const stored=JSON.stringify(p);
   readStore=()=>JSON.parse(stored);startPilot('classic')`);
  assert.ok(run(`step().kind==='${kind}'&&p.ashbyClearance&&p.mission.ashbyRevision===2`));
  if(kind==='dock')assert.ok(run("p.mission.prisoner&&p.mission.system==='New York'&&obj().kind==='gate'"));
 }
});

test('a stopped formation pilot keeps heading at the slot and turns within the ship rate at low frame rates',()=>{
 const run=game();run(`flight.pos=[0,0,0];flight.vel=[0,0,0];flight.yaw=0;flight.direction=V.basis();
 const companion=add('traffic','Companion',[-65,0,-74.9]);followWingSlot(companion,1/30);const stable=Math.abs(companion.yaw)<.0001;
 companion.pos=[-65,0,300];followWingSlot(companion,1/30);`);
 assert.ok(run("stable&&Math.abs(companion.yaw)<=2.4/30+.000001&&companion.pos.every(Number.isFinite)"));
});

test('the Silverton tag leads to a physical transfer, surviving pickets retain damage, and Ashby ejects where hit',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.kind==='hunt'),n:0,system:p.system,ashbyRevision:1};
 spawnLocal();enterFlight();const fieldCount=world.filter(e=>e.name.startsWith('Silverton outcrop')).length;
 flight.pos=trackerFix();for(let i=0;i<160&&p.mission.hunt.phase==='signal';i++)updateHunt(.1);
 let tagged=huntShip('freight0');for(let i=0;i<120;i++)moveHuntTraffic(tagged,.1);
 let lastFix=tagged.pos.slice();snapshotHunt();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 tagged=huntShip('freight0');let restored=dist(tagged.pos,lastFix)<.0001;
 flight.pos=trackerFix();for(let i=0;i<400;i++){moveHuntTraffic(tagged,.1);updateHunt(.1)}
 let waited=p.mission.hunt.phase==='trail'&&dist(tagged.pos,huntShip('freight1').pos)<70;
 flight.pos=tagged.pos.slice();updateHunt(.1);
 let guard=huntShip('guard0');guard.shield=0;hurt(guard,27,27,'laser',false);let remaining=guard.health;
 hurt(huntShip('guard1'),1e5,1e5,'laser',false);snapshotHunt();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 let counts=huntShip('guard0').health===remaining&&!huntShip('guard1');
 hurt(huntShip('guard2'),1e5,1e5,'laser',false);for(let i=0;i<300&&p.mission.hunt.phase==='screen';i++)updateHunt(.1);
 let ashby=huntShip('ashby');flyAshby(ashby,1);disruptNpcCruise(ashby);flyAshby(ashby,.1);let caught=p.mission.hunt.phase==='duel';
 const position=ashby.pos.slice();hurt(ashby,1e5,1e5,'laser',false);`);
 assert.ok(run("fieldCount>=35&&restored&&waited&&counts&&caught&&step().livePod&&obj().rescuePod&&dist(position,obj().pos)<.00001"));
 run("p=JSON.parse(JSON.stringify(p));spawnLocal(true)");
 assert.ok(run('dist(position,obj().pos)<.00001&&obj().rescuePod'));
});

test('losing the tagged ship retries the search and a missed pursuit can be reacquired from the last fix',()=>{
 const run=game();run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;const index=ClassicStory[1].steps.findIndex(s=>s.kind==='hunt');
 p.mission={source:'story',index:1,step:index,n:0,system:p.system,ashbyRevision:1};spawnLocal();enterFlight();flight.pos=trackerFix();updateHunt(16);
 const funds=p.credits;hurt(huntShip('freight0'),1e5);let reset=p.mission.hunt.phase==='signal'&&obj().huntFix&&p.credits===funds;
 p.mission.hunt.phase='chase';p.mission.hunt.chaseTime=15;p.mission.hunt.leg=3;p.mission.hunt.launch=huntDrop();buildStage(false);
 let ashby=huntShip('ashby');ashby.pos=huntCourse()[3].slice();flight.pos=V.add(ashby.pos,[12000,0,0]);
 for(let i=0;i<170&&p.mission.hunt.phase==='chase';i++)flyAshby(ashby,.1);
 let lost=p.mission.hunt.phase==='reacquire'&&dist(ashby.pos,huntDrop())<1&&flight.auto===null;
 flight.pos=ashby.pos.slice();updateHunt(.1);`);
 assert.ok(run("reset&&lost&&p.mission.hunt.phase==='chase'&&obj().huntRole==='ashby'"));
});

test('outer lane inspections retain real cargo, a licensed identity, and a damaged drive through reload',()=>{
 const run=game();run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:1};spawnLocal();enterFlight();
 const post=obj();flight.pos=post.pos.slice();updateCustoms(.1);const freighter=watchShip('alloy');moveWatchCivilian(freighter,20);
 flight.pos=freighter.pos.slice();scanShip(freighter);scanShip(freighter);updateCustoms(11);
 const courier=watchShip('courier');moveWatchCivilian(courier,20);flight.pos=courier.pos.slice();scanShip(courier);updateCustoms(13);
 let survey=watchShip('survey');moveWatchCivilian(survey,20);flight.pos=survey.pos.slice();scanShip(survey);
 const manifests=freighter.scanReport.cargo['Super Alloy']===48&&!Object.keys(courier.scanReport.cargo).length&&survey.scanReport.cargo.Artifacts===20;
 updateCustoms(8);updateCustoms(8);moveWatchCivilian(survey,.1);
 const tail=V.basis(survey.yaw,survey.pitch)[2],credits=p.credits,kills=p.kills;
 const noseHit=hitSurveyDrive(survey,10,V.mul(tail,-1),false,true);
 hitSurveyDrive(survey,10,tail,false,true);const oldPos=survey.pos.slice();snapshotCustoms();
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);survey=obj();const restored=dist(survey.pos,oldPos)<.01&&p.mission.customs.drive===surveyDriveHull-10;
 hitSurveyDrive(survey,surveyDriveHull-10,V.basis(survey.yaw,survey.pitch)[2],false,true);
 updateCustoms(9);updateCustoms(7);snapshotCustoms();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const alive=obj().driveOut&&!obj().dead&&p.mission.customs.line===2;
 for(let i=0;i<20;i++)updateCustoms(1);`);
 assert.ok(run("post.watchPost&&manifests&&!noseHit&&restored&&alive&&p.credits===credits&&p.kills===kills"));
 assert.ok(run("p.mission.customs.scans.length===3&&p.mission.customs.phase==='relief'&&obj()===watchLane()&&p.log.some(t=>t.includes('Merrit Fenn'))"));
});

test('a civilian loss retries the disable order and actual raider rounds threaten the station',()=>{
 const run=game();run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:1};spawnLocal();enterFlight();
 flight.pos=watchAxes().post;updateCustoms(.1);updateCustoms(24);let suspect=watchShip('survey');moveWatchCivilian(suspect,20);
 flight.pos=suspect.pos.slice();scanShip(suspect);updateCustoms(16);const funds=p.credits;
 hurt(suspect,1e4);let replacement=watchShip('survey');const retried=replacement.id!==suspect.id&&p.credits===funds&&p.mission.customs.phase==='disable';
 hitSurveyDrive(replacement,0,[1,0,0],true,true);
 for(let i=0;i<37;i++)updateCustoms(1);flight.pos=watchPort().pos.slice();updateCustoms(.1);
 const port=watchPort(),raider=watchShip('raider0');
 const salvo={who:'enemy',source:raider.id,damage:55,ttl:2};applyProjectileImpact(salvo,{entity:port,point:port.pos});
 const initial=p.mission.customs.hull;hurt(raider,1e5);snapshotCustoms();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const restored=p.mission.customs.hull===initial&&!watchShip('raider0')&&watchShip('raider1');
 hitWatchPort(watchPort(),360,{stationStriker:true});const retry=p.mission.customs.hull===360&&watchShip('raider0')&&p.mission.customs.wave===0;
 for(const foe of world.filter(q=>q.watchRaider&&!q.dead))hurt(foe,1e5);updateCustoms(28);
 const wave2=world.filter(q=>q.watchRaider&&!q.dead);for(const foe of wave2)hurt(foe,1e5);
 updateCustoms(.1);const report=p.mission.customs.phase==='report';updateCustoms(9);updateCustoms(7);updateCustoms(11);`);
 assert.ok(run("retried&&initial===305&&restored&&retry&&wave2.length===2&&report&&step().kind==='hunt'&&obj().huntFix"));
});

test('a customs disruptor may lock the detained drive only during the disable order',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:1};spawnLocal();enterFlight();
 const gate=world.find(e=>e.kind==='gate'&&e.destination==='New York');chart.level='local';
 const mapped=chartOverviewZoom()*Math.max(Math.abs(gate.pos[0]),Math.abs(gate.pos[2]))<3500;
 flight.pos=watchAxes().post;updateCustoms(.1);updateCustoms(24);const craft=watchShip('survey');
 const coupling=craft.pos.slice();moveWatchCivilian(craft,1);const moved=dist(coupling,craft.pos)>100;
 flight.pos=craft.pos.slice();const unavailable=!canScanShip(craft);moveWatchCivilian(craft,20);
 flight.yaw=craft.yaw;flight.pitch=craft.pitch;flight.direction=V.basis(flight.yaw,flight.pitch);
 flight.pos=V.sub(craft.pos,V.mul(flight.direction[2],90));focusId=craft.id;scanShip(craft);
 p.secondary=U.secondaries.findIndex(spec=>spec.kind==='disruptor');const early=!canLockMissile(craft);
 updateCustoms(16);const lock=missileReadiness(craft);p.secondary=0;const lethal=!canLockMissile(craft);
 p.secondary=U.secondaries.findIndex(spec=>spec.kind==='disruptor');secondary();
 const missile=bolts.find(b=>b.disrupt);for(let i=0;i<100&&missile.age<missile.ttl;i++)updateProjectile(missile,1/120);
 const testimony=radio.line;say('Docking request registered.','Port control');
 `);
 assert.ok(run("mapped&&moved&&unavailable&&early&&lethal&&lock==='MISSILE READY'&&craft.driveOut&&p.mission.customs.phase==='statement'&&!canLockMissile(craft)"));
 assert.ok(run("radio.line===testimony&&radio.speaker==='Gray fighter'"));
});

test('the custody camera joins both player views continuously and can be dismissed during testimony',()=>{
 for(const view of ['cockpit','chase']){
  const run=game();run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;p.ashbyClearance=true;
   p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:1};spawnLocal();enterFlight();flight.view='${view}';
   flight.pos=watchAxes().post;updateCustoms(.1);updateCustoms(24);
   const craft=watchShip('survey');moveWatchCivilian(craft,20);flight.yaw=craft.yaw;flight.pitch=craft.pitch;flight.direction=V.basis(flight.yaw,flight.pitch);
   flight.pos=V.sub(craft.pos,V.mul(flight.direction[2],90));scanShip(craft);updateCustoms(16);
   renderer.cam=chaseCam(0);const before=renderer.cam;
   hitSurveyDrive(craft,100,flight.direction[2],false,true);const entry=flightCamera(0);
   const joined=dist(entry.eye,before.eye)<.001;let previous=entry,largest=0;
   for(let i=1;i<=16*60;i++){
     p.mission.customs.time=i/60;const cam=flightCamera(1/60);
     largest=Math.max(largest,dist(cam.eye,previous.eye));previous=cam;
   }
   const returned=dist(previous.eye,chaseCam(0).eye)<.001;
   p.mission.customs.time=6;renderer.cam=flightCamera(0);const close=dist(renderer.cam.eye,craft.pos)<35;
   const visible=flightBroadcastName();AudioDeck.unlock=()=>{};doAction('resumeflightview');const starting=flightCamera(0);
   const continuous=dist(starting.eye,renderer.cam.eye)<.0001;
   for(let i=0;i<80;i++)flightCamera(1/60);
   const resumed=!flight.broadcastReturn&&p.mission.customs.manualCamera;
   `);
  assert.ok(run("joined&&returned&&largest<3&&visible&&close&&continuous&&resumed&&!flightBroadcastName()&&p.mission.customs.phase==='statement'"));
 }
});

test('the receiving deck restores the cart and receipt and settles the prisoner bounty once',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.system='New York';p.ashbyQuestion='windows';
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,prisoner:true,ashbyRevision:2,wardRelieved:true};
 p.cargo.Water=holdSize();spawnLocal();enterFlight();const funds=p.credits,held=load();dockAt(receivingShip());
 let stored;readStore=()=>JSON.parse(stored);
 function reload(){save();stored=JSON.stringify(p);startPilot('classic')}
 advanceScene();cinema.deckAge=8;reload();`);
 assert.ok(run("mode==='cine'&&cinema.index===1&&cinema.deckAge===8&&load()===held&&p.credits===funds"));
 run('advanceScene();reload()');
 assert.ok(run("cinema.frames[cinema.index].shot==='receipt'&&!p.mission.prisoner&&load()===held&&p.credits===funds&&!p.concordClearance"));
 run('advanceScene();reload()');
 assert.ok(run("cinema.frames[cinema.index].signsCustody&&p.concordClearance&&p.credits===funds+6600"));
 run('advanceScene(true);reload()');
 assert.ok(run("mode==='station'&&!p.mission&&p.chapter===2&&p.concordClearance&&load()===held&&p.credits===funds+6600"));
});

test('Slate Reach carries unfinished dispatch calls onto the deck and preserves signed and legacy receipts',()=>{
 for(const reports of [[],['dispatch'],['dispatch','leave']]){
  const run=game(true);
  const result=run(`(()=>{
   mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.system='New York';p.port=null;
   p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,ashbyRevision:9,
     advancePaid:1000,prisoner:true,slateDispatch:true,transport:{reports:${JSON.stringify(reports)}}};
   const initial=p.credits;spawnLocal();enterFlight();dockAt(receivingShip());
   const dialogue=()=>cinema.frames.map(f=>f.line),lines=dialogue();
   const pending=p.mission.transferDeck.pendingCalls.slice();
   while(!cinema.frames[cinema.index].signsCustody)advanceScene();
   const paid=p.credits-initial;let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
   const resumed=cinema.frames[cinema.index].signsCustody&&dialogue().join()===lines.join();
   const answers=['guard','bonus','earned','witness','interview','posting','orders','goodbye'].every(key=>lines.includes(slateHandoffTalk[key][1]));
   advanceScene(true);
   const done=p.chapter===2&&p.concordClearance&&p.credits-initial===paid;
   const old=JSON.parse(stored);old.mission.transferDeck={index:4,age:2,deckAge:19};stored=JSON.stringify(old);
   startPilot('classic');const legacy=cinema.frames[4].line===ClassicStory[1].outro[4].line&&cinema.deckAge===19;
   return {pending,paid,resumed,answers,done,legacy};
  })()`);
  assert.deepEqual(Array.from(result.pending),['credit','dispatch','leave'].filter(k=>!reports.includes(k)));
  assert.equal(result.paid,5600);assert.ok(result.resumed&&result.answers&&result.done&&result.legacy);
 }
});

test('Ward answers the convoy and resumes his return lane after a pilot save',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';p.port=null;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,
   ashbyRevision:9,prisoner:true,slateDispatch:true,transport:{channel:['dispatch','leave'],reports:[]}};
 spawnLocal();enterFlight();var s=p.mission.transport,w=homeboundWing(),ring=escortLaneExit(1);
 w.pos=V.add(ring.pos,V.mul(V.unit(V.sub(ring.pos,getE(ring.mate).pos)),15));
 playJuniperChannel(s);var waiting=!!w.caseWing;radio.time=0;playJuniperChannel(s);playJuniperChannel(s);
 var leaving=!w.caseWing&&w.slateConvoy&&w.routeLane===ring.id&&getE(w.routeDestination).name==='Pittsburgh';
 updateNpcRoute(w,.05);updateNpcLane(w,3);var age=w.npcLane.age,point=w.pos.slice();
 save();var stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 var restored=world.find(e=>e.slateConvoy);`);
 assert.ok(run('waiting&&leaving&&restored.npcLane.age===age&&dist(restored.pos,point)<.001&&!homeboundWing()'));
 assert.ok(run('getE(restored.npcLane.exit)===custodyLane(1,0)&&getE(restored.routeDestination).name==="Pittsburgh"'));
});

test('Foundry has a continuous seven-ring return and its surveyed landing ring after the opening convoy',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();
 const old=laneRoutePort('Pittsburgh').pos.slice(),route='Fort Bush → Pittsburgh',entries=()=>world.filter(e=>e.laneRoute===route&&e.laneForward);
 const ambush=entries().length===2&&!entries()[0].gridRings;
 p.chapter=1;p.rank=3;p.port='Manhattan';startMission('story',1);
 const planet=laneRoutePort('Pittsburgh'),entry=entries()[0],rings=entry.gridRings.map(getE),b=berthFrame(planet);
 const exact=dist(b.mouth,slateSurveyPoint(50655,0,-77595))<.01&&dist(planet.pos,old)>50000&&planet.r===1500;
 const intervals=rings.slice(1).map((e,i)=>dist(e.pos,rings[i].pos));
 const reverse=coupledExit(rings[6],V.unit(V.sub(rings[0].pos,rings[6].pos)))===entry;
 const a=escortLaneExit(1),atJuniper=custodyLane(1,0);
 const pilot={pos:a.pos.slice(),name:'Ellis Ward',routeLaneUsed:[a.id,atJuniper.id]};
 pilot.pos=atJuniper.pos.slice();const onward=npcRouteLane(pilot,planet)===entry;
 p=newPilot('free');spawnLocal();const independent=entries()[0]?.gridRings?.length===7;`);
 assert.ok(run('ambush&&exact&&reverse&&onward&&independent&&intervals.length===6&&intervals.every(d=>Math.abs(7500-d)<2)'));
});

test('leaving the carrier clearance sphere fails the handoff and reloads the lane-exit checkpoint',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';p.port=null;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(st=>st.kind==='custody'),system:p.system,n:0,ashbyRevision:9,prisoner:true};
 startHomebound();spawnLocal();enterFlight();var s=custodyState();s.phase='outbound';s.leg=0;
 flight.pos=escortLaneExit(1).pos.slice();var exit=flight.pos.slice(),funds=p.credits;
 completeCustodyLane(custodyLane(1,0),s,1);s.channel=[];s.reports=['identify','custody','berth'];
 updateCustodyEscort(.05);flight.pos=V.add(receivingShip().pos,[0,3001,0]);updateSlateHandoff();
 var before=mode==='flight';s.reports.push('credit');flight.pos[1]-=2;updateSlateHandoff();var within=mode==='flight';
 flight.pos[1]+=2;updateSlateHandoff();var failed=page==='slateDiversion';save();
 var copy=JSON.stringify(p);readStore=()=>JSON.parse(copy);startPilot('classic');var persisted=page==='slateDiversion';
 retrySlateApproach();`);
 assert.ok(run("before&&within&&failed&&persisted&&mode==='flight'&&custodyState().phase==='identify'&&dist(flight.pos,exit)<.01"));
 assert.ok(run("p.credits===funds&&p.mission.prisoner&&!p.mission.slateDiverted&&!p.concordClearance&&!!p.mission.slateCheckpoint"));
});

test('Glass Heron waits for the boarding bridge to withdraw before leaving the cradle',()=>{
 const run=game();
 const result=run(`(()=>{
  p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',mission:{source:'story',index:7,system:'Honshu',step:2,n:0,yardRevision:1}});
  spawnLocal();yardCheckpoint('release');
  const heron=yardShip('heron'),yard=laneRoutePort('Yukawa Shipyard'),s=expeditionState(),fixed=new Map();
  const start=heron.pos.slice(),basis=V.basis(yard.yaw,yard.pitch,yard.roll),hits=[];
  let early=0;
  for(let i=1;i<=130;i++){
   const before=heron.pos.slice();s.age=i/10;moveYardShip(heron,.1);
   if(s.age<=yardBridgeTime)early=Math.max(early,dist(heron.pos,start));
   if(dist(heron.pos,before)<1e-9)continue;
   drawYardGantry(yard,{glow(){},mesh(key,make,pos,size,axes){
    if(!fixed.has(key))fixed.set(key,make());
    const hit=sweepHullMesh(shipMesh(heron.model),before,heron.pos,V.basis(heron.yaw,heron.pitch,heron.roll),heron.scale,fixed.get(key),pos,axes,size);
    if(hit)hits.push(key);
   }},basis,s.age);
  }
  return {early,hits,travel:dist(heron.pos,start)};
 })()`);
 assert.equal(result.early,0);assert.deepEqual(Array.from(result.hits),[]);assert.ok(result.travel>365);
});

test('all three shipyard hoists roll inboard and hold their rail position until release',()=>{
 const run=game();run(`p.system='Honshu';spawnLocal();const yard=laneRoutePort('Yukawa Shipyard');
  const rot=V.basis(.7,-.18,.3);p.mission={expeditionState:{leg:'yardRaid'}};
  function hardware(phase,age){
   Object.assign(p.mission.expeditionState,{phase,age});const blocks=[],wheels=[];
   visitYardHardware(yard,{mesh(key,build,pos,scale,basis){
    if(key==='yard-travelling-hoist')blocks.push(pos);if(key==='yard-hoist-wheel')wheels.push({pos,basis});
   }},rot);return {blocks,wheels};
  }
  const start=hardware('board',0),moving=hardware('board',9),end=hardware('board',yardBoardTime);
  const wait=hardware('board',yardBoardTime+15),release=hardware('release',0),parked=hardware('release',yardBridgeTime);
  const travel=V.dot(V.sub(start.blocks[1],moving.blocks[1]),rot[0]);
  const angle=travel/(.027*yard.scale);
  const railError=Math.max(...moving.wheels.map(w=>Math.abs(V.dot(V.sub(w.pos,yardWorksCenter(yard,rot)),rot[1])/yard.scale-.027-2.1035)));`);
 assert.equal(run('moving.blocks.length'),3);assert.equal(run('moving.wheels.length'),12);
 assert.ok(run('railError<1e-8&&Math.abs(V.dot(moving.wheels[0].basis[0],rot[1])-Math.sin(angle))<1e-8'));
 assert.ok(run('dist(end.blocks[0],wait.blocks[0])<1e-7&&dist(wait.blocks[0],release.blocks[0])<1e-7'));
 assert.ok(run('Math.abs(dist(start.blocks[0],parked.blocks[0])-.82*yard.scale)<1e-7'));
});

test('the boarding car rolls along the rotated shipyard gangway with all four wheels on deck',()=>{
 const run=game();
 const check=run(`(()=>{
  p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',mission:{source:'story',index:7,system:'Honshu',step:2,n:0,yardRevision:1}});
  spawnLocal();yardCheckpoint('board');
  const port=laneRoutePort('Yukawa Shipyard'),basis=V.basis(.8,.24,-.26),s=expeditionState();
  function car(age){
   s.age=age;const wheels=[];let cabin;
   drawYardGantry(port,{glow(){},mesh(key,build,pos,scale,axes){
    if(key==='custody-wheel')wheels.push({pos,scale,axes});if(key==='yard-transfer-cabin')cabin={pos,axes};
   }},basis,age);
   return {wheels,cabin};
  }
  const a=car(0),mid=car(6.5),b=car(13),wheel=mid.wheels[0];
  const contactError=Math.max(...mid.wheels.map(w=>Math.abs(V.dot(V.sub(w.pos,port.pos),basis[1])-.23*w.scale-.24*port.scale)));
  return [mid.wheels.length,contactError,V.dot(mid.cabin.axes[2],basis[0]),V.dot(V.sub(b.cabin.pos,a.cabin.pos),basis[0]),dist(a.wheels[0].axes[1],wheel.axes[1])];
 })()`);
 assert.equal(check[0],4);assert.ok(check[1]<1e-8&&check[2]>.9999);
 assert.ok(Math.abs(check[3]-126.45)<1e-8&&check[4]>.1);
});

test('bay three lines up with the parked ship and the transfer crew plant their boots and grip the moving trolley',()=>{
 const run=game();run(`const battleship=receivingShip(),frame=berthFrame(battleship);
 const roomAxes=[V.mul(frame.basis[0],-1),frame.basis[1],V.mul(frame.axis,-1)];
 const roomPoint=point=>mountToWorld(V.sub(point,Landmarks.custodyMouth),frame.mouth,roomAxes,1);`);
 assert.ok(run('dist(roomPoint(Landmarks.custodyPad),frame.inside)<1e-7'));
 const motion=run(`(()=>{
   let footSlip=0,minGround=1,endpointLift=0,gripError=0;
   for(const offset of [0,.24,.46])for(let n=0;n<=1300;n++){
    const walk=n*.01;
    for(const side of [-1,1]){
     const phase=offset+(side<0?.65:0),foot=custodyFoot(walk,phase);
     const previous=custodyFoot(Math.max(0,walk-.01),phase);
     if(n>0&&foot.lift===0&&previous.lift===0)footSlip=Math.max(footSlip,Math.abs(.01+foot.reach-previous.reach));
     if(n===0||n===1300)endpointLift=Math.max(endpointLift,foot.lift);
     minGround=Math.min(minGround,foot.lift);
    }
    const shoulder=1.32+.015*Math.cos((walk+offset)*Math.PI*4/1.3);
    const [upper,lower]=deckJointAngles(shoulder-1.12,.52,.295,-1);
    const elbow=mountToWorld([0,-.295,0],[0,shoulder,walk-1.88],V.basis(0,upper),1);
    const hand=mountToWorld([0,-.295,0],elbow,V.basis(0,lower),1);
    gripError=Math.max(gripError,dist(hand,[0,1.12,walk-1.36]));
   }
   return {footSlip,minGround,endpointLift,gripError};
 })()`);
 assert.ok(motion.footSlip<1e-7&&motion.minGround>=0&&motion.endpointLift<1e-7&&motion.gripError<1e-7,JSON.stringify(motion));
});

test('Slate escorts exchange a glance and the medic looks at the instrument while each planted boot meets its shin',()=>{
 const run=game();const sample=run(`(()=>{
   const at=time=>{
     let parts={},footError=0,lastShin;
     renderer.mesh=(key,make,pos,scale,basis)=>{
       parts[key]={pos,basis};
       if(key.startsWith('custody-shin'))lastShin=mountToWorld([0,-.405,0],pos,basis,1);
       if(key.startsWith('custody-boot'))footError=Math.max(footError,dist(lastShin,pos));
     };
     cinema={deckAge:time};renderCustodyDeck();
     const head=role=>parts['custody-head-'+role],bearing=role=>head(role).basis[2][0];
     const medic=head('medic'),eye=mountToWorld([0,.143,.07],medic.pos,medic.basis,1);
     return {port:bearing('port watch'),guard:bearing('guard'),chest:parts['custody-uniform-port watch'].basis[2][0],
       dial:V.dot(medic.basis[2],V.unit(V.sub(parts['custody-dial'].pos,eye))),footError};
   };
   const early=at(4.7),reply=at(5.9),late=at(14.4),repeat=at(5.9);
   return {early,reply,late,repeat,error:Math.max(...Array.from({length:25},(_,i)=>at(i*.65).footError))};
 })()`);
 assert.ok(sample.early.port>.85&&Math.abs(sample.early.guard)<.15,JSON.stringify(sample));
 assert.ok(sample.reply.guard<-.85&&sample.reply.port>.85);
 assert.ok(sample.reply.chest>.15&&sample.reply.chest<.5);
 assert.ok(sample.late.dial>.985,JSON.stringify(sample.late));
 assert.ok(sample.error<1e-6,JSON.stringify(sample));
 assert.deepEqual(sample.reply,sample.repeat);
});

test('the medic acquires the valve with her eyes before her head turns and holds her gaze on the dial',()=>{
 const run=game();const [rest,anticipation,turn,settled,reading]=run(`(()=>{
   let head;
   renderer.mesh=(key,make,pos,k,basis,material)=>{
     if(key==='custody-head-medic')head={direction:basis[2],eyes:material.eyes};
   };
   return [9.70,9.95,10.5,11.2,15].map(deckAge=>{cinema={deckAge};renderCustodyDeck();return head});
 })()`);
 assert.ok(anticipation.direction.every((v,i)=>Math.abs(v-rest.direction[i])<1e-6));
 assert.ok(anticipation.eyes[1]>rest.eyes[1]+.0001);
 assert.ok(turn.direction[1]<anticipation.direction[1]-.2&&turn.eyes[1]>.002);
 assert.ok(Math.hypot(...settled.eyes)<.0002);
 assert.ok(reading.eyes[0]>.002&&reading.eyes[0]<.009);
});

test('the receiving medic keeps a hand on the turning pressure wheel and the dial follows the valve',()=>{
 const run=game();const sample=run(`(()=>{
   cinema={deckAge:0}; let parts={},maxGripError=0,angles=[];
   renderer.mesh=(key,make,pos,scale,basis)=>{parts[key]={pos,basis}};
   for(const time of [12.2,12.4,13,13.4,14,14.7,15.1,13.4]){
     cinema.deckAge=time;renderCustodyDeck();
     const arm=parts['custody-forearm-medic1'],wheel=parts['custody-valve'],dial=parts['custody-needle'];
     const palm=mountToWorld([0,-.295,0],arm.pos,arm.basis,1),rim=mountToWorld([.065,0,0],wheel.pos,wheel.basis,1);
     maxGripError=Math.max(maxGripError,dist(palm,rim));
     angles.push(Math.atan2(dial.basis[0][1],dial.basis[0][0]));
   }
   return {maxGripError,angles};
 })()`);
 assert.ok(sample.maxGripError<.001,JSON.stringify(sample));
 assert.equal(sample.angles[3],sample.angles.at(-1));
 assert.ok(sample.angles[6]-sample.angles[0]>2.4);
 for(let i=1;i<7;i++)assert.ok(sample.angles[i]>=sample.angles[i-1]);
});

test('the valve turn keeps the working elbow below the shoulder and the upper sleeve stable',()=>{
 const run=game();
 const result=run(`(()=>{
   const parts={};renderer.mesh=(key,make,pos,size,basis)=>{parts[key]={pos,basis}};
   const angle=(a,b)=>Math.acos(clamp(V.dot(a,b),-1,1));
   let previous=null,twist=0,drop=1,gazeChange=0;
   for(let i=0;i<=150;i++){
     const time=10.5+i/25;cinema={deckAge:time};renderCustodyDeck();
     const upper=parts['custody-sleeve-medic1'],fore=parts['custody-forearm-medic1'],head=parts['custody-head-medic'];
     if(time>=12.35&&time<=14.65)drop=Math.min(drop,upper.pos[1]-fore.pos[1]);
     if(previous){
       const bind=swingDeckBone(previous.upper,upper.basis[1]);
       twist=Math.max(twist,angle(upper.basis[0],bind[0]));
       gazeChange=Math.max(gazeChange,angle(previous.face,head.basis[2]));
     }
     previous={upper:upper.basis,face:head.basis[2]};
   }
   return {drop,twist,gazeChange};
 })()`);
 assert.ok(result.drop>.13&&result.twist<.06&&result.gazeChange<.12,JSON.stringify(result));
});

test('all five gloved fingers extend between the rail and valve and retain their joint lengths',()=>{
 const run=game();
 const result=run(`(()=>{
   let segments=[];
   renderer.mesh=(key,make,pos,scale,axes)=>{if(key==='custody-glove-knuckle')segments.push({pos,scale,axes})};
   let jointGap=0,open=0,closed=0,again=0;
   function sample(time){
     segments=[];renderValveGlove([0,0,0],V.basis(),time);
     if(segments.length!==15)throw Error('Missing finger joints');
     let span=0;
     for(let i=0;i<segments.length;i++){
       const seg=segments[i],end=V.sub(seg.pos,V.mul(seg.axes[1],seg.scale[1]));
       if(i%3!==2)jointGap=Math.max(jointGap,dist(end,segments[i+1].pos));
       else span+=dist(segments[i-2].pos,end);
     }
     return span;
   }
   closed=sample(14);open=sample(11.7);again=sample(14);
   return {jointGap,open,closed,again};
 })()`);
 assert.ok(result.jointGap<1e-8&&result.open>result.closed+.07&&result.again===result.closed,JSON.stringify(result));
});

test('the photographed nape fades through several texels and meets across the scalp seam',()=>{
 const run=game();
 const samples=run(`(()=>{
   const w=512,h=512,pixels=new Uint8ClampedArray(w*h*4);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)pixels.set(y<h/2?[12,20,24,255]:[152,110,86,255],4*(y*w+x));
   const ctx={drawImage(){},getImageData(){return {data:pixels}},putImageData(){}};
   document.createElement=()=>({getContext:()=>ctx});
   const source={width:w,height:h},result=Art.crewHeadMaterial(source);
   const at=(x,y)=>pixels[4*(y*w+x)],rear=Array.from({length:h/2},(_,y)=>at(0,y));
   return {partial:rear.filter(v=>v>12&&v<152).length,top:rear[0],base:rear.at(-1),
    bare:rear[Math.round((1.681-1.438)/.346*(h/2))],zipper:at(w/4,h/2-1),
    jump:Math.max(...rear.slice(1).map((v,i)=>Math.abs(v-rear[i]))),
    seam:Math.max(...rear.map((v,y)=>Math.abs(v-at(w/2-1,y)))),face:at(w/4,Math.floor(h*.28)),
    cached:result===Art.crewHeadMaterial(source)};
 })()`);
 assert.ok(samples.partial>=12&&samples.jump<28&&samples.seam<25,JSON.stringify(samples));
 assert.ok(samples.cached&&samples.top===12&&samples.face===12&&samples.bare>=150);
 assert.equal(samples.base,128);assert.equal(samples.zipper,152);
});

test('the medic’s loose hair stays rooted behind each ear as the head turns and the ends sway',()=>{
 const run=game();
 const motion=run(`(()=>{
   let error=0,maxClearance=0;const offsets=[],skull=Landmarks.deckHead('medic');
   for(const deckAge of [2,4,6,8,12,14,16,6]){
    const parts={};renderer.mesh=(key,make,pos,scale,axes)=>{parts[key]={pos,axes}};
    cinema={deckAge};renderCustodyDeck();
    const head=parts['custody-head-medic'];
    for(const side of [-1,1]){
     const loose=parts['custody-loose-hair-'+side],root=mountToWorld(Landmarks.deckTempleHair(side).root,head.pos,head.axes,1);
     error=Math.max(error,dist(root,loose.pos));
     const lock=Landmarks.deckTempleHair(side);
     // Gauge the moving locks against the underlying skull in its own frame.
     // All sampled locks sit above the cervical bend throughout the shot.
     for(let i=0;i<lock.p.length;i+=39){
      const sample=mountToWorld(lock.p.slice(i,i+3),loose.pos,loose.axes,1);
      const [x,y,z]=head.axes.map(a=>V.dot(V.sub(sample,head.pos),a)),radius=Math.hypot(x,z);
      const skin=meshContact(skull,[0,y,0],[x/radius,0,z/radius]);
      if(!skin||y<=jawHeight)throw Error('Hair sample misses the rigid scalp');
      maxClearance=Math.max(maxClearance,radius-skin.distance);
     }
     if(side===1)offsets.push(V.dot(loose.axes[1],head.axes[2]));
    }
   }
   return {error,offsets,maxClearance};
 })()`);
 assert.ok(motion.error<1e-9);
 assert.ok(motion.maxClearance<.006,'Loose hair stands '+motion.maxClearance+' m off the nape');
 assert.ok(Math.max(...motion.offsets)-Math.min(...motion.offsets)>.05);
 assert.equal(motion.offsets[2],motion.offsets.at(-1));
});

test('the light on the bent neck follows the actual moving skin surface',()=>{
 const run=game();
 const error=run(`(()=>{
  let worst=0;const delta=.0001;
  for(const deckAge of [4.7,5.9,13.4,16.4]){
   let rotation;renderer.mesh=(key,build,pos,scale,basis,mode)=>{if(key==='custody-head-medic')rotation=mode.neck};
   cinema={deckAge};renderCustodyDeck();
   for(const y of [.002,.015,.033,.058,.068])for(const a of [.3,1.35,2.6,4.1]){
    const point=(angle,level)=>[.061*Math.sin(angle),level,.061*Math.cos(angle)];
    const vertices=[point(a,y),point(a-delta,y),point(a+delta,y),point(a,y-delta),point(a,y+delta)];
    const normal=V.unit([Math.sin(a),0,Math.cos(a)]);
    const posed=new DeckJointSkin({p:vertices.flat(),n:vertices.flatMap(()=>normal)}).pose(rotation);
    const p=i=>Array.from(posed.p.slice(i*3,i*3+3));
    const geometric=V.unit(V.cross(V.sub(p(2),p(1)),V.sub(p(4),p(3))));
    worst=Math.max(worst,1-V.dot(geometric,posed.n.slice(0,3)));
   }
  }
  return worst;
 })()`);
 assert.ok(error<.00001,'neck shading differs from the posed surface by '+error);
});

test('the sewn shoulder stays with the coat while a raised sleeve and its cuff follow the arm',()=>{
 const run=game();const result=run(`(()=>{
   let seam=0,cuff=0,turn=0,sewn=0;
   for(const t of [32,85,87]){
    const cart=hearthStretcherPose(t),parts={};
    renderer.mesh=(key,mesh,pos,size,axes,material)=>{parts[key]={axes,mesh,material}};
    for(const actor of hearthArrivalCast(t,cart)){
     arrivalActor(actor,t);
     for(const side of [-1,1]){
      const sleeve=parts['arrival sleeve '+actor.role+side],torso=parts['arrival uniform '+actor.role];
      const mesh=typeof sleeve.mesh==='function'?sleeve.mesh():sleeve.mesh;
      const posed=new DeckJointSkin(mesh).pose(sleeve.material.shoulder);
      for(let i=0;i<mesh.p.length;i+=3){
       const local=mesh.p.slice(i,i+3),world=worldWeaponAxis(Array.from(posed.p.slice(i,i+3)),sleeve.axes);
       if(local[1]>=shoulderEnd){seam=Math.max(seam,dist(world,worldWeaponAxis(local,torso.axes)));sewn++}
       if(local[1]<-.20){
        cuff=Math.max(cuff,dist(world,worldWeaponAxis(local,sleeve.axes)));
        turn=Math.max(turn,dist(world,worldWeaponAxis(local,torso.axes)));
       }
      }
     }
    }
   }
   return {seam,cuff,turn,sewn};
 })()`);
 assert.ok(result.seam<1e-6&&result.cuff<1e-6&&result.turn>.10&&result.sewn>100,JSON.stringify(result));
});

test('the lower neck stays in the collar and the skin turns progressively toward the jaw',()=>{
 const run=game();const sample=run(`(()=>{
   const heights=[-.04,-.006,.015,.033,.055,.072,.11];
   const rest={p:heights.flatMap(y=>[.045,y,-.032]),n:heights.flatMap(()=>[0,0,-1])};
   const skin=new DeckJointSkin(rest);
   let baseError=0,jawError=0,lengthError=0,normalError=0,turns=0;
   for(const deckAge of [4.7,5.9,13.4,15.1]){
    const parts={};renderer.mesh=(key,make,pos,scale,axes,mode)=>{parts[key]={axes,mode}};
    cinema={deckAge};renderCustodyDeck();
    for(const {role} of custodyFormation){
     const head=parts['custody-head-'+role],body=parts['custody-uniform-'+role],q=head.mode.neck;
     skin.pose(q);
     const fractions=[];
     for(let i=0;i<heights.length;i++){
      const j=3*i,local=rest.p.slice(j,j+3),posed=Array.from(skin.p.slice(j,j+3));
      const world=worldWeaponAxis(posed,head.axes),normal=worldWeaponAxis(Array.from(skin.n.slice(j,j+3)),head.axes);
      lengthError=Math.max(lengthError,Math.abs(V.len(local)-V.len(posed)));
      normalError=Math.max(normalError,Math.abs(1-V.len(normal)));
      if(heights[i]<=collarHeight)baseError=Math.max(baseError,dist(world,worldWeaponAxis(local,body.axes)),dist(normal,V.mul(body.axes[2],-1)));
      if(heights[i]>=jawHeight)jawError=Math.max(jawError,dist(world,worldWeaponAxis(local,head.axes)),dist(normal,V.mul(head.axes[2],-1)));
      const fixed=worldWeaponAxis(local,body.axes),turned=worldWeaponAxis(local,head.axes);
      fractions.push(dist(world,fixed)/Math.max(1e-8,dist(turned,fixed)));
     }
     if(fractions.at(-1)>.3){
      for(let i=2;i<6;i++)if(fractions[i]<=fractions[i-1])throw Error('Rigid or reversed skin at '+heights[i]);
      turns++;
     }
    }
   }
   return {baseError,jawError,lengthError,normalError,turns};
 })()`);
 assert.ok(sample.baseError<1e-7&&sample.jawError<1e-7&&sample.normalError<1e-7&&sample.lengthError<1e-7,JSON.stringify(sample));
 assert.ok(sample.turns>=3);
});

test('the chin and lower lip stay with the face when the medic looks down at the valve',()=>{
 const run=game();
 const result=run(`(()=>{
  let rotation;renderer.mesh=(key,build,pos,scale,basis,mode)=>{if(key==='custody-head-medic')rotation=mode.neck};
  cinema={deckAge:11.8};renderCustodyDeck();
  const mesh=Landmarks.deckHead('medic'),posed=new DeckJointSkin(mesh).pose(rotation);
  let jawError=0,chin=0,lip=0;
  for(let i=0;i<mesh.p.length;i+=3){
   const [x,y,z]=mesh.p.slice(i,i+3);
   if(z<.078||Math.abs(x)>.031)continue;
   if(y>=.010&&y<=.025)chin++;
   else if(y>=.038&&y<=.058)lip++;
   else continue;
   jawError=Math.max(jawError,dist(mesh.p.slice(i,i+3),posed.p.slice(i,i+3)));
  }
  return {jawError,chin,lip,turned:Math.hypot(...rotation.slice(0,3))};
 })()`);
 assert.ok(result.chin>10&&result.lip>10&&result.turned>.2&&result.jawError<1e-7,JSON.stringify(result));
});

test('the neck widens into the shoulders inside the rolled collar',()=>{
 const run=game();
 for(const role of ['medic','port watch','guard']){
  const widths=run(`(()=>{
    const mesh=Landmarks.deckHead('${role}'),widths=new Map();
    for(let i=0;i<mesh.p.length;i+=3){
      const [x,y,z]=mesh.p.slice(i,i+3);
      if(y>0||Math.abs(z+.005)>.003)continue;
      widths.set(y,Math.max(widths.get(y)||0,Math.abs(x)));
    }
    return Array.from(widths.entries()).sort((a,b)=>a[0]-b[0]).map(row=>row[1]);
  })()`);
  assert.ok(widths.length>=8&&widths[0]-widths.at(-1)>.008);
  assert.ok(widths.every((w,i)=>w<.082&&(!i||Math.abs(w-widths[i-1])<.004)));
 }
});

test('the photographed deck materials stay inside their atlas and leave unpainted fittings intact',()=>{
 const run=game();const result=run(`(()=>{
   const meshes=[Landmarks.custodyBerth(),Landmarks.custodyCart(),Landmarks.rescuePod(),
     Landmarks.deckUniform('medic'),Landmarks.deckHead('medic'),Landmarks.deckLimb('sleeve',true,-1)];
   return meshes.map(m=>{
     let mapped=0,unmapped=0;
     for(let i=0;i<m.p.length/3;i+=3){
       const coordinates=Array.from({length:6},(_,j)=>m.uv[i*2+j]);
       if(coordinates.every(v=>v===undefined))unmapped++;
       else if(coordinates.every(v=>Number.isFinite(v)&&v>=0&&v<=1))mapped++;
       else throw Error('Partial triangle or invalid material coordinate');
     }
     return mapped>0&&unmapped>0;
   });
 })()`);
 assert.ok(result.every(Boolean));
});

test('the stitched sleeve tape follows a single folded cloth surface around each arm',()=>{
 const run=game();
 const worst=run(`(()=>{
   let error=0;
   for(const medic of [true,false])for(const side of [-1,1]){
     const sleeve=Landmarks.deckLimb('sleeve',medic,side);
     for(const height of [-.16,-.15,-.14])for(let i=0;i<36;i++){
       const angle=(i+.31)*Math.PI/18,axis=[Math.cos(angle),0,Math.sin(angle)],center=[0,height,0];
       const inner=meshContact(sleeve,center,axis),outer=meshContact(sleeve,V.add(center,V.mul(axis,.2)),V.mul(axis,-1));
       if(!inner||!outer)return Infinity;
       error=Math.max(error,Math.abs(inner.distance+outer.distance-.2));
     }
   }
   return error;
 })()`);
 assert.ok(worst<1e-6,'A second sleeve surface crosses the tape by '+worst+' metres');
});

test('Slate trousers carry the calf behind the shin and mirror its inside edge on the two legs',()=>{
 const run=game();
 const legs=run(`[-1,1].map(side=>{
   const m=Landmarks.deckLimb('shin',true,side),point=[0,-.18,0];
   const reach=axis=>meshContact(m,point,axis).distance;
   return {rear:reach([0,0,-1]),front:reach([0,0,1]),inside:reach([-side,0,0]),outside:reach([side,0,0])};
 })`);
 for(const leg of legs){
  assert.ok(leg.rear>leg.front*1.55,JSON.stringify(leg));
  assert.ok(leg.outside>leg.inside*1.15,JSON.stringify(leg));
 }
});

test('Slate trolley grates bridge an open channel and the berth keeps the same floor and hardware materials',()=>{
 const run=game();const result=run(`(()=>{
   const bay=Landmarks.custodyBay(),berth=Landmarks.custodyBerth();
   const height=(x,z)=>1-meshContact(bay,[x,1,z],[0,-1,0],2).distance;
   const heights=[-1,1].flatMap(side=>[height(3.45*side+.33,3.5),height(3.45*side,3.5),height(3.45*side,3.56)]);
   const floor=[],fittings=[];
   for(let i=0;i<bay.p.length;i+=9){
     const u=bay.uv[i/3*2];if(u===undefined)continue;
     if(bay.p[i+1]<0&&bay.n[i+1]>.99)floor.push(u);
     if((bay.p[i+1]+bay.p[i+4]+bay.p[i+7])/3>1)fittings.push(u);
   }
   return {heights,atlas:bay.surfaceAtlas,shared:bay.surfaceAtlas===berth.surfaceAtlas&&bay.uv===berth.uv,
     tiles:floor.length&&floor.every(u=>u>.5&&u<1),plates:fittings.length&&fittings.every(u=>u>0&&u<.5)};
 })()`);
 assert.ok(result.shared&&result.tiles&&result.plates);
 assert.equal(result.atlas,'art/deck-bay-materials.webp');
 for(const [i,y] of result.heights.entries())assert.ok(Math.abs(y-[-.01,-.009,-.13][i%3])<.001,JSON.stringify(result));
});

test('Slate floor shadows follow the trolley wheels and boots while the parked ship stays put',()=>{
 const run=game();
 const report=run(`(()=>{
   const first=custodyDeckPose(1),last=custodyDeckPose(17);
   const map=custodyDeckLight(first.z,first.walk),revision=map.revision;
   const read=(x,z)=>map.pixels[Math.floor((z-map.z0)*map.density)*map.w+Math.floor((x-map.x0)*map.density)];
   const sample=()=>custodyWheelSockets.map(([x,dz])=>read(x,first.z+dz));
   const gear=()=>parkedGearSockets(shipMesh(ship().model)).map(([x,,z])=>read(x*1.08+Landmarks.custodyPad[0],z*1.035+Landmarks.custodyPad[2]));
   const feet=custodyFormation.flatMap(actor=>[-1,1].map(side=>{
     const foot=custodyFoot(first.walk,actor.offset+(side<0?.65:0));
     return [actor.x+side*.108,first.z+actor.z+foot.reach+.07];
   }));
   const wheels=sample(),boots=feet.map(pos=>read(...pos)),parked=gear();
   const held=custodyDeckLight(first.z,first.walk).revision===revision;
   custodyDeckLight(last.z,last.walk);
   return {wheels,boots,parked,held,after:sample(),feetAfter:feet.map(pos=>read(...pos)),gearAfter:gear(),advanced:map.revision>revision};
 })()`);
 assert.ok(report.held&&report.advanced);
 for(const group of [report.wheels,report.boots,report.parked])assert.ok(group.every(v=>v<170),JSON.stringify(group));
 for(const group of [report.after,report.feetAfter])assert.ok(group.every(v=>v>245),JSON.stringify(group));
 assert.deepEqual(report.parked,report.gearAfter);
});

test('Canvas interpolates the deck light across texels without darkening foreground fittings',()=>{
 const run=game();const samples=run(`(()=>{
   const r=Object.create(DeckRaster.prototype);
   Object.assign(r,{width:8,height:8,sx:4,sy:4,frame:{data:new Uint8ClampedArray(8*8*4)},depth:new Float32Array(64)});
   const floor={w:2,h:2,pixels:new Uint8Array([0,192,64,128])};
   const draw=(z,light)=>r.triangle(...[[-1,1],[1,1],[0,-1]].map(([x,y])=>[x*z,y*z,z,0,0,1,1,1]),[1,1,1],0,null,false,light);
   const pixel=()=>r.frame.data[4*(8*3+4)];
   draw(3,floor);const deck=pixel();draw(2,null);return [deck,pixel()];
 })()`);
 assert.deepEqual(Array.from(samples),[96,255]);
});

test('pressure glass shows the room behind it and respects a nearer opaque frame',()=>{
 const run=game();const sample=run(`(()=>{
  const r=Object.create(DeckRaster.prototype);
  Object.assign(r,{width:8,height:8,sx:4,sy:4,frame:{data:new Uint8ClampedArray(8*8*4)},depth:new Float32Array(64)});
  const paint=(z,col,opacity)=>r.triangle(...[[-1,1],[1,1],[0,-1]].map(([x,y])=>[x*z,y*z,z,0,0,1]),col,0,null,false,null,false,opacity);
  const pixel=()=>Array.from(r.frame.data.slice(112,116));
  paint(2,[0,0,1],.25);const overSky=pixel();
  paint(3,[1,0,0],1);paint(2,[0,0,1],.25);const room=pixel();
  paint(1,[0,1,0],1);paint(2,[0,0,1],.25);return [overSky,room,pixel()];
 })()`);
 assert.deepEqual(Array.from(sample,row=>Array.from(row)),[[0,0,255,64],[191,0,64,255],[0,255,0,255]]);
});

test('a Canvas smoke card is clipped at each opaque wall on the same row',()=>{
 const run=game();const result=run(`(()=>{
  const spans=[];let drawn=0;const ctx=new Proxy({rect:(...args)=>spans.push(args),drawImage:()=>drawn++},{get:(o,k)=>o[k]||(()=>{})});
  const r={canvas:{width:8,height:4},lens:[1,.5],ctx};
  const depth=Float32Array.from({length:32},(_,i)=>i%8===3||i%8===5?1:0);
  SpaceRenderer.prototype.drawCanvasCard.call(r,{img:{width:8,height:4},proj:{x:.5,y:.5,z:4},width:8,angle:0,flip:1,intensity:1},{width:8,height:4,depth});
  return {drawn,row:spans.filter(s=>s[1]===1).map(([x,,width])=>[x,width])};
 })()`);
 assert.equal(result.drawn,1);
 assert.deepEqual(Array.from(result.row,row=>Array.from(row)),[[0,3],[4,1],[6,2]]);
});

test('the guarded door lamps reflect across the floor as the observer moves past a stationary trolley',()=>{
 const run=game();const report=run(`(()=>{
   const a=[0,2,-4],b=[3,1.7,-1],at=eye=>{
     const t=(eye[1]+.01)/(eye[1]+3.27);
     return [eye[0]+(3.68-eye[0])*t,eye[2]+(18.28-eye[2])*t];
   };
   const map=custodyDeckLight(5,0,a),read=([x,z])=>map.lamps[Math.floor((z-map.z0)*map.density)*map.w+Math.floor((x-map.x0)*map.density)];
   const first=read(at(a)),rev=map.revision;
   custodyDeckLight(5,0,a);const stable=rev===map.revision;
   custodyDeckLight(5,0,b);return {first,stable,second:read(at(b)),old:read(at(a)),updated:map.revision>rev};
 })()`);
 assert.ok(report.stable&&report.updated&&report.first>190&&report.second>190&&report.old<20,JSON.stringify(report));
});

test('software deck bounds keep grazing triangles and the turning throat inside the camera',()=>{
 const run=game();const result=run(`(()=>{
   const lensX=.8,lensY=.4,near=.15,matrix=[[1.2,0,.35],[.1,.92,0],[-.5,.18,1.1]],offset=[.1,-.24,1.45];
   const planes=deckClipPlanes(matrix,offset,lensX,lensY,near);
   let inside=0,outside=0;
   for(let xi=-6;xi<=6;xi++)for(let yi=-4;yi<=4;yi++)for(let zi=-3;zi<=4;zi++){
    const p=[xi*.38,yi*.35,zi*.41],vertices=[...p,...V.add(p,[.065,.09,.012]),...V.add(p,[-.11,-.04,.06])];
    const box=deckBlockBounds(vertices,false)[0],culled=outsideDeckView(box,planes);
    for(let i=0;i<9;i+=3){
     const q=vertices.slice(i,i+3),[x,y,z]=matrix.map((row,j)=>V.dot(row,q)+offset[j]);
     if(z>=near&&Math.abs(x)<=lensX*z&&Math.abs(y)<=lensY*z){inside++;if(culled)throw Error('Visible vertex lost');}
    }
    if(culled)outside++;
   }
   const neck=deckBlockBounds([.044,-.02,.038,.047,-.018,.035,.041,-.021,.033],true)[0];
   const edge=deckClipPlanes(V.basis(),[1.047,0,1],1,1,.15);
   return {inside,outside,kept:!outsideDeckView(neck,edge)};
 })()`);
 assert.ok(result.inside>500&&result.outside>300&&result.kept,JSON.stringify(result));
});

test('intersecting deck panels occlude locally in either draw order and clip at the camera',()=>{
 const run=game();const report=run(`(()=>{
   const r=Object.create(DeckRaster.prototype);
   Object.assign(r,{width:48,height:48,sx:24,sy:24,frame:{data:new Uint8ClampedArray(48*48*4)},depth:new Float32Array(48*48),vertices:Array.from({length:3},()=>new Float64Array(6))});
   const vertex=(x,y,z)=>[(x-24)*z/24,(24-y)*z/24,z,0,0,1];
   const flat=[vertex(4,4,4),vertex(44,4,4),vertex(24,44,4)];
   const sloped=[vertex(4,4,2),vertex(44,4,7),vertex(24,44,4)];
   const draw=(vs,color)=>r.triangle(...vs,color,0,null);
   const pixel=(x,y)=>Array.from(r.frame.data.slice((48*y+x)*4,(48*y+x)*4+3)).join(',');
   const samples=[];
   for(const reversed of [false,true]){
    r.depth.fill(0);r.frame.data.fill(0);
    if(reversed)draw(sloped,[1,0,0]);
    draw(flat,[0,0,1]);if(!reversed)draw(sloped,[1,0,0]);
    samples.push([pixel(12,12),pixel(36,11)]);
   }
   r.depth.fill(0);r.frame.data.fill(0);
   const p=[-.25,-.18,.45,.25,-.18,.45,0,.1,-.2],n=[0,0,-1,0,0,-1,0,0,-1];
   r.mesh({obj:{m:{p,n,c:Array(9).fill(1),e:[0,0,0]}},pos:[0,0,0],basis:V.basis(),scale:[1,1,1],mode:0},{eye:[0,0,0],basis:V.basis()});
   return {samples,clipped:r.depth.some(d=>d>0)&&r.depth.every(d=>d>=0&&d<6.667)};
 })()`);
 for(const sample of report.samples)assert.deepEqual(Array.from(sample),['255,0,0','0,0,255']);
 assert.ok(report.clipped);
});

test('the Juniper rescue attempt remembers destroyed ships, damaged ships and the second patrol section',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(st=>st.kind==='custody'),system:p.system,n:0,prisoner:true,ashbyRevision:2};
 spawnLocal();enterFlight();flight.pos=custodyFort().pos.slice();
 for(let i=0;i<45;i++)updateCustodyEscort(1);
 hurt(custodyShip('pursuer1'),1e5);const shipTwo=custodyShip('pursuer2');shipTwo.health=31;shipTwo.pos[1]+=52;
 const at=shipTwo.pos.slice();save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.ok(run("p.mission.transport.phase==='ambush'&&!custodyShip('pursuer1')&&custodyShip('pursuer2').health===31&&dist(at,custodyShip('pursuer2').pos)===0"));
 assert.ok(run("world.filter(e=>e.custodyAlly).length===4&&world.filter(e=>e.custodyRole&&!e.custodyAlly).length===3"));
});

test('station news withholds the official identification until the broadcast and files the pilot’s clipping',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.system='New York';p.port='Manhattan';p.ashbyQuestion='windows';
 stationPage('news');const before=ui.innerHTML;portNewsAction('clipnews','lonner');const withheld=!p.newsClips;
 p.lonnerBulletin=true;portNewsAction('readnews','lonner');const article=ui.innerHTML;portNewsAction('clipnews','lonner');portNewsAction('clipnews','lonner');
 p.log=[];const filed=clippingArchive();p=newPilot('free');stationPage('news');`);
 assert.ok(run("withheld&&before.includes('Slate Reach')&&!before.includes('Silas Lonner')"));
 assert.ok(run("article.includes('Three ships')&&filed.includes('identification')&&filed.match(/<summary>/g).length===1&&!ui.innerHTML.includes('Haven survivor')"));
});

test('Lonner recalls the pilot’s question, the bartender redirects the flight, and the broadcast waits for the moon',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.rank=5;p.ashbyQuestion='windows';p.system='New York';p.port='Manhattan';spawnLocal();
 startMission('story',2);const stayed=p.port==='Manhattan'&&!p.lonnerBulletin;
 for(let i=0;i<5;i++)warningAction('next');const remembered=ui.innerHTML.includes('empty sky');
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');warningAction('open');
 const resumed=ui.innerHTML.includes('empty sky');while((p.mission.warningRoom||'apron')==='apron')warningAction('next');
 const atCounter=lastPortTab==='bar'&&ui.innerHTML.includes('Ask the bartender');warningAction('open');
 for(let i=0;i<warningDialogue('bar').length;i++)warningAction('next');const crossing=step().kind==='witness';
 p.mission.step++;p.system='California';p.port='California Minor';spawnLocal();openWarningRoom();
 const quiet=!p.lonnerBulletin;for(let i=0;i<3;i++)warningAction('next');warningAction('later');
 const free=!p.mission&&p.willardBookmark.line===3;startMission('story',2);const voiced=ui.innerHTML.includes('Willard')||ui.innerHTML.includes('Pale Reach');
 for(let i=0;i<24&&atWillardMeeting();i++)warningAction(p.mission.canteenPhase==='offer'?'accept':'next');`);
 assert.ok(run("stayed&&remembered&&resumed&&atCounter&&crossing&&quiet&&free&&voiced&&p.lonnerBulletin&&step().kind==='escort'&&p.port==='California Minor'"));
});

test('the canteen offer can be declined, offered again, accepted and paid in two installments',()=>{
 for(const guardLost of [false,true]){
  const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:'California Minor',copperSurvey:1});
  p.mission={source:'story',index:2,step:2,system:p.system,n:0,willardRevision:5};spawnLocal();stationPage('bar');warningAction('open');
  const untilOffer=()=>{for(let i=0;i<20&&p.mission.canteenPhase!=='offer';i++)warningAction('next')};
  untilOffer();const offer=ui.innerHTML.includes('3,000 credits')&&ui.innerHTML.includes('High risk')&&ui.innerHTML.includes('warning:decline');
  warningAction('next');const unsigned=p.mission.canteenPhase==='offer'&&!p.lonnerBulletin;
  warningAction('decline');const response=ui.innerHTML.includes('flight plan here');warningAction('next');save();
  let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');stationPage('bar');
  const available=!p.mission&&ui.innerHTML.includes('Return to Kade');startMission('story',2);
  const reoffer=ui.innerHTML.includes('Alder checked in');untilOffer();warningAction('accept');warningAction('later');
  const signed=p.mission.canteenPhase==='accepted'&&!p.lonnerBulletin;save();stored=JSON.stringify(p);startPilot('classic');warningAction('open');
  for(let i=0;i<20&&atWillardMeeting();i++)warningAction('next');
  const briefed=step().barrera&&p.lonnerBulletin;
  p.mission.step=ClassicStory[2].steps.findIndex(st=>st.convoyStop);const initial=p.credits;
  progressStage();const delivered=p.credits-initial===3000;save();stored=JSON.stringify(p);startPilot('classic');
  const restored=p.credits-initial===3000&&p.mission.advancePaid===3000;
  p.mission.step=ClassicStory[2].steps.length-1;p.mission.defense={lost:${guardLost?"['guard']":"[]"}};
  progressStage();const paid=p.credits-initial===${guardLost?5000:6000};`);
  for(const check of ['offer','unsigned','response','available','reoffer','signed','briefed','delivered','restored','paid'])assert.ok(run(check),check);
 }
});
