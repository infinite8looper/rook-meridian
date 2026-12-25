import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('the Copper road has four surveyed corridors, two saved radio distances and a separate canteen meeting',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'New York',port:'Manhattan'});
 spawnLocal();startMission('story',2);var size=(route)=>world.find(e=>e.laneRoute===route&&e.laneForward).gridRings.length;
 const west=copperRoads.slice(0,2).map(v=>size(v[0]+' → '+v[1]));
 p.mission.step=2;arrive('California');const east=copperRoads.slice(2).map(v=>size(v[0]+' → '+v[1]));
 var moon=laneRoutePort('California Minor'),gate=laneRoutePort('gate:New York');
 const ring=dist(berthFrame(moon).mouth,copperSurveyPoint(3619,37853))<.01;
 const s=p.mission;radio=null;flight.pos=V.add(moon.pos,[26001,0,0]);copperComms(s);const silent=!radio;
 flight.pos[0]-=2;copperComms(s);const first=radio.copper==='outer';radio.time=0;copperComms(s);
 flight.pos=V.add(moon.pos,[3999,0,0]);copperComms(s);const final=radio.copper==='inner';radio.time=0;copperComms(s);
 dockAt(moon);const room=lastPortTab==='concourse'&&ui.innerHTML.includes('terraformers’ canteen')&&!p.lonnerBulletin;
 stationPage('bar');const contact=ui.innerHTML.includes('Meet Kade');warningAction('open');
 const before=!p.lonnerBulletin;for(let i=0;i<24&&!p.lonnerBulletin;i++)warningAction(p.mission.canteenPhase==='offer'?'accept':'next');`);
 assert.deepEqual(Array.from(run('west')),[8,7]);assert.deepEqual(Array.from(run('east')),[6,9]);
 assert.ok(run("ring&&silent&&first&&final&&room&&contact&&before&&dist(gate.pos,moon.pos)>100000&&p.lonnerBulletin"));
});

test('the bartender leaves the docket open and Kade answers a pilot who took a board job',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'New York',port:'Manhattan'});
 spawnLocal();startMission('story',2);while(p.mission.warningRoom!=='bar')warningAction('next');warningAction('open');
 while(p.mission.warningLine<warningRooms.bar.length-1)warningAction('next');warningAction('work');
 const parked=!p.mission&&p.copperWork.step===1&&lastPortTab==='dispatch'&&ui.innerHTML.includes('Resume the trip');
 const job={title:'Dockside delivery',brief:'Deliver parcels',steps:[{kind:'dock',system:p.system,targetName:'Fort Bush'}],reward:300,system:p.system};
 startMission('job',0,job);finishApproach();var kept=p.mission.source==='job'&&p.copperWork.copperOnContract;
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const comm=p.copperWork;radio=null;
 for(let i=0;i<10;i++){copperComms(comm);if(radio)radio.time=0}
 const busy=comm.copperComms.heard.join('/')==='move/docket/hold';const funds=p.credits;
 progressStage();const resumed=p.mission.source==='story'&&step().kind==='witness'&&routeEnd==='California'&&!p.copperWork;
 `);
 assert.ok(run('parked&&kept&&busy&&resumed&&p.credits===funds+300&&p.chapter===2'));
});

test('Kade’s summons marks the return across systems while keeping independent contracts available',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'Colorado',port:null});
 spawnLocal();enterFlight();radio=null;contactFromKade();const summoned=p.willardInvited&&!p.mission&&obj()?.destination==='New York';
 save();var stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const restored=!p.mission&&obj()?.destination==='New York';
 const job={source:'job',def:{steps:[{kind:'dock',count:1}],reward:350,title:'Tail escort'},step:0,n:0,system:p.system};
 p.mission=JSON.parse(JSON.stringify(job));routeEnd=null;abandonContract();const afterAbandon=routeEnd==='New York'&&obj()?.destination==='New York';
 p.mission=JSON.parse(JSON.stringify(job));routeEnd=null;failContract('Left the patrol');const afterFail=routeEnd==='New York';
 p.mission=JSON.parse(JSON.stringify(job));routeEnd=null;progressStage();const afterPay=routeEnd==='New York'&&obj()?.destination==='New York';
 arrive('New York');const marker=obj()===laneRoutePort('Manhattan');
 dockAt(receivingShip());startMission('story',2);const independent=!p.mission&&p.willardCourse;
 launch();if(mode==='approach')finishApproach();dockAt(laneRoutePort('Manhattan'));
 `);
 assert.ok(run('summoned&&restored&&afterAbandon&&afterFail&&afterPay&&marker&&independent&&atWillardMeeting()&&!p.willardCourse'));
 assert.ok(run("ui.innerHTML.includes(warningRooms.apron[0][1])"));
});

test('the Sunward patrol leader drops one recoverable turret that survives a save, fits and fires',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=2;p.system='California';p.port=null;
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:4,witness:{age:30,heard:3,ships:{},lost:[],volley:0}};
 spawnLocal();enterFlight();const leader=witnessShip('navy0');leader.shield=0;
 hurt(leader,leader.maxHealth*.01,0,'laser');const intact=!leader.dead&&!p.rellTurret;
 hurt(leader,leader.maxHealth*.02,0,'laser');const crate=()=>world.find(e=>e.rellTurret&&!e.dead);
 var at=crate().pos.slice(),index=crate().equipmentIndex,gunSpec=U.guns[index];
 const dropped=leader.dead&&Math.abs(dist(at,leader.pos)-50)<.001;
 save();var stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 p.system='New York';spawnLocal();const absentAway=!crate();p.system='California';spawnLocal();restoreRellTurret();
 const restored=absentAway&&dist(crate().pos,at)<.001&&world.filter(e=>e.rellTurret&&!e.dead).length===1;
 flight.pos=V.add(crate().pos,[0,0,-850]);focusId=crate().id;collect(true);updateSalvageTractor(.75);
 const halfway=crate().pos.slice(),clock=crate().tractor.haul;
 save();stored=JSON.stringify(p);startPilot('classic');
 const resumed=world.filter(e=>e.rellTurret&&!e.dead).length===1&&dist(crate().pos,halfway)<1e-8&&crate().tractor.haul===clock;
 updateSalvageTractor(2);
 const collected=resumed&&p.rellTurret.recovered&&inventoryCounts()[index]===1;
 save();stored=JSON.stringify(p);startPilot('classic');restoreRellTurret();
 const stillRecovered=!crate()&&p.notebook[JSON.stringify(['gun',index])].source==='Tractor recovery';
 p.ship=7;p.turretMounts=[];
 const fits=refitTurret(index)&&!refitBank(index);const inBank=weaponMounts().some(m=>m.key==='t0'&&m.index===index);
 flight.view='turret';flight.turretYaw=Math.PI;renderer.cam=chaseCam(0);mouse.inside=false;
 world=[];bolts=[];flight.mountAim={};updatePlayerEquipment(.5);
 const partialTurn=Math.abs(flight.mountAim.t0.yaw);
 for(let i=0;i<90;i++)updatePlayerEquipment(1/30);
 const reserve=flight.energy;firePrimary();
 const draw=reserve-flight.energy;
 const powerPaid=draw>0&&draw<=778/ShieldMarkets.reactor(ship())+1e-9&&
  Math.abs(draw-pilotGunPowerPercent(gunSpec,ship()))<1e-9;
 const shots=()=>bolts.filter(b=>b.who==='player'&&Math.abs(b.damage-37.400002*.15)<1e-8&&Math.abs(V.len(b.vel)-700)<.001).length;
 const first=shots();simTime+=.119;firePrimary();const cooling=shots();simTime+=.002;firePrimary();
 const shot=first===1&&cooling===1&&shots()===2;
 p.turretMounts=[];const jettisoned=jettisonEquipment(index)&&!inventoryCounts()[index];
 const loose=world.find(e=>!e.dead&&e.equipmentIndex===index);interact(loose);
 const reeling=!!loose.tractor&&!inventoryCounts()[index];
 updateSalvageTractor(2);restoreRellTurret();
 const recaptured=reeling&&loose.dead&&inventoryCounts()[index]===1&&!crate();
 `);
 for(const check of ['intact','dropped','restored','collected','stillRecovered','fits','inBank','partialTurn>0&&partialTurn<=Math.PI/4+.00001','shot','powerPaid','jettisoned','recaptured','gunSpec.tier===3&&gunSpec.range===700&&gunSpec.rate===1/.12'])assert.ok(run(check),check);
});

test('Sunward patrol challenge depends on ship separation and survivors fly back through the gate',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'California',port:null});
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:4};
 spawnLocal();enterFlight();const gate=witnessGate(),lead=witnessShip('navy0'),lighter=witnessShip('lighter'),s=witnessState();
 const deployment=dist(lead.pos,witnessPatrolPoint('navy0',false))<.01&&dist(lighter.pos,witnessPoint(59941,50,-42880))<.01&&
   dist(lead.pos,lighter.pos)>5000&&Math.abs(dist(lead.pos,witnessShip('navy1').pos)-Math.hypot(45,14))<.01;
 updateWitness(.1);const follows=getE(flight.auto)?.witnessFix;
 for(let i=0;i<1000;i++)updateWitness(.1);
 const waited=s.contactAge==null&&s.heard===3&&!bolts.some(b=>b.witnessVolley);
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const resumed=getE(flight.auto)?.witnessFix;let challengeDistance=null,hitCount=0,restoredVolley=false;
 for(let i=0;i<1000&&step().kind==='witness';i++){
   const state=witnessState();updateLocalWorld(.1);
   if(challengeDistance==null&&state.contactAge!=null)challengeDistance=dist(witnessShip('navy0').pos,witnessShip('lighter').pos);
   hitCount=Math.max(hitCount,state.hits||0);
   const missile=bolts.find(b=>b.witnessVolley&&b.age>.1);
   if(missile&&!restoredVolley&&!state.ending){
     const at=missile.pos.slice(),age=missile.age;save();stored=JSON.stringify(p);startPilot('classic');
     restoredVolley=bolts.some(b=>b.witnessVolley&&b.age===age&&dist(b.pos,at)<.001&&getE(b.victim)===witnessShip('lighter'));
   }
 }
 const departing=()=>world.filter(e=>e.witnessDeparture&&!e.dead);
 const resolved=p.sunwardWitness==='silence'&&departing().length===3&&hitCount===2;
 save();stored=JSON.stringify(p);startPilot('classic');const restored=departing().length===3;
 const escorts=departing().slice(),exit=witnessGate();for(let i=0;i<500&&departing().length;i++)updateLocalWorld(.1);
 const crossed=escorts.every(e=>e.dead&&dist(e.pos,exit.pos)<.01);
 save();stored=JSON.stringify(p);startPilot('classic');const gone=!departing().length&&!p.sunwardDeparture;
 `);
 for(const condition of ['deployment','follows','waited','resumed','restoredVolley','challengeDistance>450&&challengeDistance<=500','resolved','restored','crossed','gone'])assert.ok(run(condition),condition);
});

test('Rell interrupts a crossing on a signed board job and leaves the job docket intact',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'New York',port:null});
 p.copperWork={source:'story',index:2,step:1,n:0,system:'California',willardRevision:4,copperOnContract:true};
 p.mission={source:'job',index:0,n:0,step:0,system:'California',def:{title:'Freight clearance',system:'California',reward:300,
 steps:[{kind:'dock',system:'California',targetName:'Los Angeles'}]}};
 spawnLocal();enterFlight();const gate=laneRoutePort('gate:California');arrive('California',{e:gate,previous:'New York',axis:[0,0,1]});
 const placement=dist(flight.pos,witnessPoint(59917,30,-42843))<.01;
 const job=()=>p.mission?.def?.title==='Freight clearance'&&p.mission.step===0;
 const active=job()&&obj()?.name==='Los Angeles'&&witnessShip('navy2');
 for(let i=0;i<250;i++)updateLocalWorld(.1);save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const stayed=job()&&obj()?.name==='Los Angeles'&&!!witnessShip('navy0');
 renderer.cam=flightCamera(0);leaveFlightBroadcast();const manual=!flight.auto&&!witnessCameraActive();
 save();stored=JSON.stringify(p);startPilot('classic');const manualRestored=!flight.auto&&!witnessCameraActive();
 for(let i=0;i<1200&&p.copperWork.step===1;i++)updateLocalWorld(.1);
 const unbroken=job()&&obj()?.name==='Los Angeles'&&p.copperWork.step===2&&p.sunwardWitness==='silence';
 const navy=world.filter(e=>e.witnessDeparture&&!e.dead);hurt(navy[1],1,1,'laser');
 const retaliated=navy.length===3&&navy.every(e=>e.retaliating)&&radio.line===witnessRadio.retaliation[1];
 const lead=navy.find(e=>e.witnessDeparture==='navy0');hurt(lead,1e4,1e4,'laser');const recovered=lead.dead&&!!p.rellTurret;
 progressStage();const onward=step()?.willardMeeting==='moon'&&!p.copperWork;
 `);
 for(const condition of ['placement','active','stayed','manual','manualRestored','unbroken','retaliated','recovered','onward'])assert.ok(run(condition),condition);
});

test('Sunward interception restores surviving ships and resolves through tracking missiles',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=2;p.system='California';p.port=null;
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:1};spawnLocal();enterFlight();
 flight.pos=V.add(witnessShip('lighter').pos,[-65,50,0]);
 const lighter=witnessShip('lighter'),first=lighter.pos.slice();const freightModel=U.ships[lighter.model].role;
 for(let i=0;i<360;i++)updateLocalWorld(.1);const moved=dist(first,lighter.pos)>20;
 hurt(witnessShip('navy2'),1e4);const before=witnessShip('lighter').pos.slice();save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const restored=!witnessShip('navy2')&&dist(before,witnessShip('lighter').pos)<.001;
 let tracked=false;for(let i=0;i<800&&step().kind==='witness';i++){updateLocalWorld(.1);tracked||=bolts.some(b=>b.witnessVolley&&b.track)}
 `);assert.ok(run("freightModel==='Freighter'&&moved&&restored&&tracked&&p.sunwardWitness==='silence'&&step().targetName==='California Minor'"));
});

test('Kade’s return button routes the marked leg and leaves manual courses alone',()=>{
 const run=game(true);
 run(`AudioDeck.unlock=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',
  port:'Willard Research Station',rank:5,concordClearance:true,storyWork:{chapter:2,target:1,earned:true}});
  spawnLocal();plotKadeMeeting();launch();finishApproach();
  const control=()=>kadeReturnControl(),gateButton=control().action;
  doAction(gateButton);doAction(gateButton)`);
 // Undiscovered lanes leave a new pilot on a direct docking approach.
 assert.ok(run("!control()&&(flight.localCourse?flight.localCourse.requestDock&&flight.localCourse.destination===obj().id:flight.autoMode==='dock'&&flight.auto===obj().id)"));
 run("arrive('New York');enterFlight();doAction(gateButton)");
 assert.ok(run("!flight.localCourse&&obj().name==='Manhattan'&&control().label.includes('Hearth')"));
 run("const home=control().action;routeEnd='Colorado';doAction(home)");
 assert.ok(run('!flight.localCourse&&!control()'));
});

test('the Slate Reach handoff explains the next 5,200 cr, Kade’s call and the conversations at Hearth',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,port:'Battleship Platte',ashbyQuestion:'windows'});
  spawnLocal();beginStoryInterval();stationPage('concourse');
  const reload=()=>{save();const copy=JSON.stringify(p);readStore=()=>JSON.parse(copy);startPilot('classic')};`);
 assert.match(run('ui.innerHTML'),/Ashby is in custody.*5,200 cr more in net worth/);
 run('p.credits+=5199;reload();openPage("log")');
 assert.match(run('ui.innerHTML'),/Earn 1 cr more/);
 run("p.credits++;pilotRank();stationPage('concourse')");
 assert.match(run('ui.innerHTML'),/Plot the return to Hearth/);
 run("AudioDeck.unlock=()=>{};doAction('acceptstory');reload();launch();finishApproach()");
 assert.ok(run("initialPortDisplay()==='orders'&&obj().name==='Manhattan'"));
 assert.match(run("independentBrief()"),/Dock .*Hearth/);
 run("dockAt(obj())");
 assert.match(run('assignmentText()'),/Speak to him on the landing apron/);
 run("for(let i=0;i<14&&p.mission.warningRoom!=='bar';i++)warningAction('next');reload()");
 assert.match(run('assignmentText()'),/ask the bartender about Kade/);
 run("stationPage('bar');warningAction('open');while(p.mission.warningLine<warningRooms.bar.length-1)warningAction('next');warningAction('work');reload()");
 assert.match(run('independentBrief()'),/Resume the trip to Copper Reach/);
 run("doAction('acceptstory')");
 assert.match(run('assignmentText()'),/Copper Reach.*Launch/);
});

test('Kade’s next private invitation follows independent net worth and never interrupts a live contract',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.port='Battleship Platte';spawnLocal();stationPage('dispatch');
 const waiting=ui.innerHTML.includes('pilot rank 5');startMission('story',2);const remained=!p.mission;
 p.credits=rankThresholds[4];p.mission={source:'job',def:jobs()[0],system:p.system,step:0,n:0};radio=null;contactFromKade();const quiet=!p.willardInvited;
 p.mission=null;enterFlight();contactFromKade();const first=p.log.length;radio=null;contactFromKade();`);
 assert.ok(run("waiting&&remained&&quiet&&p.willardInvited&&p.log.length===first&&pilotRank()>=5"));
});

test('the survivor can escape if all three interceptors fall and Kade hears that account',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:1};spawnLocal();enterFlight();flight.pos=witnessShip('lighter').pos.slice();
 for(let i=0;i<310;i++)updateWitness(.1);
 for(const role of ['navy0','navy1','navy2'])hurt(witnessShip(role),1e4);
 for(let i=0;i<100&&step().kind==='witness';i++)updateWitness(.1);
 const escaped=world.find(e=>e.name.includes('Milo Rell')&&!e.dead);
 `);assert.ok(run("p.sunwardWitness==='saved'&&escaped.routeDestination&&step().willardMeeting==='moon'&&warningDialogue('moon').some(line=>line[1]===witnessReport.saved[1])"));
});

test('earlier third-chapter saves keep their convoy, scan, combat or berth progress',()=>{
 for(let i=0;i<4;i++){const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';p.mission={source:'story',index:2,step:${i},n:0,system:p.system};
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
 assert.ok(run("p.mission.step==="+([3,5,8,9][i])+"&&p.mission.willardRevision===3&&p.lonnerBulletin"))}
});

test('the civilian view blends in, tracks the last known position and yields to manual flight',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:1};spawnLocal();enterFlight();
 const s=witnessState(),lighter=witnessShip('lighter');flight.pos=V.add(lighter.pos,[0,20,-100]);s.started=true;s.age=28;
 const chase=chaseCam(0),entry=flightCamera(0),joined=dist(chase.eye,entry.eye)<.001;
 s.age=46;const close=dist(flightCamera(0).eye,lighter.pos)<70;renderer.cam=flightCamera(0);leaveFlightBroadcast();
 const restored=dist(renderer.cam.eye,flightCamera(0).eye)<.001;
 s.manualCamera=false;hurt(lighter,1e5,1e5,'explosive',false);const holds=witnessCameraActive();s.endAge=9;
 const exits=dist(chaseCam(0).eye,flightCamera(0).eye)<.001;`);
 assert.ok(run('joined&&close&&restored&&holds&&exits'));
});

test('border clearance requires the assigned lane, expires on flight time and resumes at the launch pad',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:'California Minor',copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};spawnLocal();stationPage('concourse');launch();
 const charted=lastPortTab==='borderBrief'&&ui.innerHTML.includes('borderlaunch');
 enterFlight();const first=borderEntry(),rings=first.gridRings.map(getE);
 const surveyed=rings.length===10&&rings.every((e,i)=>dist(e.pos,copperSurveyPoint(...borderRings[i]))<.01);
 flight.pos=laneRoutePort('San Diego Border Station').pos.slice();updatePassage(29.9);
 const held=passageState().phase==='border'&&!passageShip('lead')&&borderLaneHold(rings[1]);
 updatePassage(.11);const reminder=passageState().calls.includes('remind');
 updatePassage(30);updatePassage(60);const repeated=passageState().hurryCount===2;
 save();const backup=JSON.stringify(p);readStore=()=>JSON.parse(backup);startPilot('classic');
 const restored=passageState().age>119&&passageState().age<121;
 updatePassage(171);const reset=mode==='station'&&p.port==='California Minor'&&passageState().age===0&&p.mission.step===3;
 launch();const retry=lastPortTab==='borderBrief';
 `);
 for(const check of ['charted','surveyed','held','reminder','repeated','restored','reset','retry'])assert.equal(run(check),true,check);
});
test('border control releases two convoy transponders and starts a fresh rendezvous clock',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};spawnLocal();enterFlight();
 const first=borderEntry();flight.pos=V.sub(first.pos,[0,0,40]);transitStart(first);const ride=transit;
 const boarded=passageState().boarded&&ride.lane;manualFlight();const locked=transit===ride;
 passageState().age=288;updatePlayerLane(ride.duration);
 const crossing=passageState().phase==='clearance'&&!passageShip('lead');
 for(let i=0;i<85;i++){updateRadio(1);updatePassage(1);if(passageState().phase==='meet')break}
 const lead=passageShip('lead'),identified=!!lead&&!!passageShip('wing')&&!passageState().age;
 flight.pos=V.add(lead.pos,[2501,0,0]);updatePassage(30.1);const warned=passageState().calls.includes('find');
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);
 updatePassage(260);const missed=p.port==='California Minor'&&passageState().phase==='border'&&!passageShip('lead');
 startPilot('classic');flight.pos=V.add(passageShip('lead').pos,[2499,0,0]);updatePassage(.1);
 const met=passageState().phase==='travel';
 `);
 for(const check of ['boarded','locked','crossing','identified','warned','missed','met'])assert.equal(run(check),true,check);
});
test('the Copper Reach lane carries the pilot through each surveyed aperture in both directions',()=>{
 const run=game();run(`p.system='California';spawnLocal();const first=borderEntry(),rings=first.gridRings.map(getE);
 function offsets(reverse){
  const path=reverse?rings.slice().reverse():rings,entry=path[0],exit=path.at(-1),axis=V.unit(V.sub(exit.pos,entry.pos));
  const ride=gridLaneRide(entry,V.sub(entry.pos,V.mul(axis,50)),[0,0,0],V.add(exit.pos,V.mul(axis,95)),axis,60);
  return path.slice(1).map(r=>{let lo=0,hi=ride.duration;for(let i=0;i<38;i++){const mid=(lo+hi)/2;
   if(V.dot(V.sub(gridLanePose(ride,mid).pos,r.pos),axis)<0)lo=mid;else hi=mid}
   return dist(r.pos,gridLanePose(ride,hi).pos)});
 }`);
 assert.ok(run('Math.max(...offsets(false),...offsets(true))<.01'));
});
test('surveyed convoy triggers at physical buoys, takes one mine hit and retains the three relief ships across reload',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
 spawnLocal();enterFlight();passageState().phase='meet';buildStage(false);
 let lead=passageShip('lead');flight.pos=lead.pos.slice();updatePassage(.1);
 const s=passageState(),near=(point,meters)=>V.add(point,[meters,0,0]);
 s.calls=[];flight.pos=near(passageMark(1).pos,701);updatePassage(.1);const entranceHeld=!s.entrance;
 flight.pos=near(passageMark(1).pos,699);updatePassage(.1);const checkpoint=!!s.checkpoint&&s.entrance;
 lead.pos=passageMark(1).pos.slice();s.arrived=true;updatePassage(.1);
 lead.pos=near(passageMark(2).pos,601);updatePassage(.1);const firstHeld=!s.firstBuoy;
 lead.pos=near(passageMark(2).pos,599);updatePassage(.1);s.arrived=true;updatePassage(.1);
 lead.pos=near(passageMark(3).pos,301);updatePassage(.1);const secondHeld=!s.secondBuoy;
 lead.pos=near(passageMark(3).pos,299);updatePassage(.1);s.arrived=true;updatePassage(.1);
 const trigger=passagePoint(-33317,-150,61122);lead.pos=near(trigger,1901);updatePassage(.1);
 const quiet=s.phase==='travel';lead.pos=near(trigger,1899);flight.pos=near(lead.pos,150);updatePassage(.1);
 const deployed=passageRaiderFixes.every(([x,z],i)=>dist(passageShip('raider'+i).pos,copperSurveyPoint(x,z))<.01);
 for(let i=0;i<210&&!s.relief;i++){updateRadio(1);updatePassage(1)}
 const damage=lead.health,responded=s.mineGone&&s.relief&&!!passageShip('linden2')&&damage<lead.maxHealth;
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 lead=passageShip('lead');updatePassage(.1);const oneHit=lead.health===damage;
 const waypoint=passageState().restartPose.pos.slice(),ammo=passageState().restartStores.missiles,credit=p.credits;
 p.missiles=0;p.hull=12;flight.pos=near(lead.pos,1800);updatePassage(.1);const limit=passageState().outside&&passageOrders()[0].includes('escort radius');
 hurt(lead,1e5,1e5,'explosive',false);const retry=passageState().phase==='fight'&&!passageState().mineGone&&dist(flight.pos,waypoint)<.01&&p.missiles===ammo&&p.credits===credit;
 readStore=()=>JSON.parse(stored);startPilot('classic');
 for(const e of world.filter(q=>q.passageFoe&&!q.dead))hurt(e,1e5,1e5,'laser',false);
 updatePassage(.1);const clear=passageState().phase==='travel'&&passageState().mark===5;
 save();const after=JSON.stringify(p);readStore=()=>JSON.parse(after);startPilot('classic');
 const escorts=[0,1,2].every(i=>!!passageShip('linden'+i))&&world.filter(q=>q.passageFoe&&!q.dead).length===0;
 `);
 for(const key of ['entranceHeld','checkpoint','firstHeld','secondHeld','quiet','deployed','responded','oneHit','limit','retry','clear','escorts'])assert.ok(run(key),key);
});
test('crossfire is recorded, but only a direct hit closes a formation slot through the Pale Reach approach and Continue',()=>{
 for(const alternate of ['available','lost','refused']){
  const run=game(true);
  run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:null});
   p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
   const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
   spawnLocal();enterFlight();
   Object.assign(passageState(),{phase:'travel',mark:6,convoyOrders:true,entrance:true,relief:true});
   buildStage(false);
   const lead=()=>passageShip('lead'),wing=()=>passageShip('wing');
   const reload=()=>{save();startPilot('classic')};
   lead().pos=V.add(defenseStation().pos,[4200,0,0]);
   flight.pos=V.add(lead().pos,[50,10,-90]);wing().pos=V.add(lead().pos,[50,-50,0]);
   maneuver('formation',lead());
   hurt(lead(),4,4,'laser',true,true);
   updatePassage(.1);`);
  assert.ok(run("flight.auto===lead().id&&!isHostile(lead())&&!passageRefusal(lead())"));
  assert.equal(run("savePassage();passageDamageCrew()"),'lead');
  assert.ok(run("!passageState().poses.lead.aggressed&&passageState().formationRole==='lead'"));
  run("hurt(lead(),4,4,'laser',true,false);updatePassage(.1)");
  assert.equal(run("savePassage();passageDamageCrew()"),'lead');
  assert.ok(run("!flight.auto&&!flight.autoMode&&!passageState().formationRole"));
  assert.match(run('passageRefusal(lead())'),/Alder refused formation.*Iona/);
  if(alternate==='lost')run("hurt(wing(),1e5,1e5,'explosive',false)");
  if(alternate==='refused')run("hurt(wing(),4,4,'laser',true,false)");
  run(`lead().pos=V.add(defenseStation().pos,[3400,0,0]);updatePassage(.1);
   maneuver('dock',defenseStation());`);
  const course=alternate==='available'?"flight.autoMode==='formation'&&flight.auto===wing().id":
   "flight.autoMode==='goto'&&flight.auto===defenseStation().id";
  assert.ok(run('flight.berthQueued&&'+course),alternate);
  run('reload()');
  assert.ok(run('isHostile(lead())&&flight.berthQueued&&'+course),'resume '+alternate);
  if(alternate==='available'){
   run("hurt(wing(),4,4,'laser',true,false);updatePassage(.1);reload()");
   assert.ok(run("flight.berthQueued&&flight.autoMode==='goto'&&flight.auto===defenseStation().id"));
  }
  run('manualFlight();reload()');
  assert.ok(run('!flight.berthQueued&&!flight.auto'));
 }
});

test('a refused bridge still delivers its cargo and retains the assigned collar ahead of Rook across Continue',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:null});
  p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
  spawnLocal();enterFlight();
  Object.assign(passageState(),{phase:'hold',mark:6,convoyOrders:true,stationOrders:true,approachCall:true,relief:true});
  buildStage(false);
  flight.pos=V.add(defenseStation().pos,[1400,0,0]);
  hurt(passageShip('lead'),4,4,'laser',true,false);
  queuePassageBerth(defenseStation());updatePassage(.1);
  const first=()=>world.find(e=>e.paleArrivalRole==='lead');
  const check=()=>{
   const e=first();
   return e.aggressed&&e.retaliating&&updateNpcPort(e,.05)&&e.npcPort?.ticket<flight.portRequest?.ticket;
  };`);
 assert.ok(run('step().convoyStop&&check()'));
 run("save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')");
 assert.ok(run('check()'));
});

test('Pale Reach patrol challenges at 3.5 km and clearance waits for identification and the pilot’s 1.5 km crossing',()=>{
 for(const damaged of [false,true]){
  const run=game(true);
  run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
  p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
  spawnLocal();enterFlight();Object.assign(passageState(),{phase:'travel',mark:6,convoyOrders:true,entrance:true,relief:true});buildStage(false);
  let lab=defenseStation(),lead=passageShip('lead'),s=passageState();
  const paint=e=>[npcHullIdentity(e),...npcHullFinish(e)].join();
  const convoyPaint=['lead','wing','kade'].map(role=>paint(passageShip(role))).join('|');
  const near=(pos,n)=>V.add(pos,[-n,0,0]);
  const patrol=passageShip('station0'),anchor=patrol.pos.slice();
  const stationed=dist(anchor,passagePoint(-10599,0,49370))<.01&&!!passageShip('station2')&&dist(defenseVessel('guard').pos,passagePoint(-8467,54,49192))<.01;
  flight.pos=near(lab.pos,1501);lead.pos=near(lab.pos,3501);updatePassage(.1);
  const waiting=!s.approachCall&&queuePassageBerth(lab)&&!flight.berthQueued;
  lead.pos=near(lab.pos,3499);updatePassage(.1);movePassageShip(patrol,1);
  const challenged=s.approachCall&&dist(patrol.pos,anchor)>5&&passageTarget()===lab;
  maneuver('dock',lab);const queued=flight.auto===lead.id&&flight.berthQueued;
  let heardCalls=[];function tick(){updateRadio(.1);updatePassage(.1);if(s.stationAir&&heardCalls.at(-1)!==s.stationAir)heardCalls.push(s.stationAir)}
  for(let i=0;i<350&&s.stationAir!=='challenge';i++)tick();
  save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);radio=null;startPilot('classic');
  s=passageState();lead=passageShip('lead');lab=defenseStation();
  const resumed=flight.berthQueued&&flight.auto===lead.id&&s.calls[0]==='challenge';
  for(let i=0;i<350;i++)tick();
  const outer=s.phase==='travel'&&heardCalls.includes('identify')&&heardCalls.includes('hold');
  flight.pos=near(lab.pos,1499);p.hull=maxHull()*${damaged ? .8 : 1};tick();
  const inner=s.phase==='hold';for(let i=0;i<500&&step().barrera;i++)tick();
  const landedOrder=step().convoyStop&&heardCalls.includes('farewell')&&heardCalls.includes('open')&&heardCalls.includes('${damaged?'repair':'outfit'}');
  const guard=defenseVessel('guard'),guardCount=world.filter(q=>q.defenseRole==='guard'&&!q.dead).length;
  const permitted=checkDocking(lab)&&!checkDocking(laneRoutePort('California Minor'))&&!checkDocking(borderEntry());
  const released=p.passageArrival==='both'&&guardCount===1&&!!world.find(q=>q.name.startsWith('Nami Kade')&&q.npcPort?.port===lab.id);
  const ahead=()=>world.filter(e=>e.paleArrivalRole&&e.npcPort?.ticket<flight.portRequest?.ticket).map(e=>e.paleArrivalRole).sort().join();
  const reserved=flight.portRequest?.port===lab.id&&flight.portRequest.kind==='inbound'&&ahead()==='kade,lead,wing';
  startNpcPortVisit(world.find(e=>e.paleArrivalRole==='station0'),lab);
  const berthed=world.filter(e=>e.paleArrivalRole&&e.npcPort).map(e=>[e.paleArrivalRole,e.npcPort.phase]);
  save();const dispatch=JSON.stringify(p);readStore=()=>JSON.parse(dispatch);radio=null;startPilot('classic');lab=defenseStation();
  const restored=world.filter(e=>e.paleArrivalRole&&e.npcPort).map(e=>[e.paleArrivalRole,e.npcPort.phase]);
  const arrivalPaint=['lead','wing','kade'].map(role=>paint(world.find(e=>e.paleArrivalRole===role))).join('|');
  const queueRestored=reserved&&ahead()==='kade,lead,wing'&&JSON.stringify(berthed)===JSON.stringify(restored)&&berthed.length===4&&flight.auto===lab.id&&flight.autoMode==='dock';
  const ticket=flight.portRequest?.ticket,inbound=flight.portRequest?.kind==='inbound';
  stationTransition('dock',lab,()=>{});
  const hold=inbound&&flight.portRequest?.ticket===ticket&&flight.portRequest.kind==='dock'&&pilotBerthQueue().ahead===3;
  manualFlight();savePassage();const cancelled=!flight.portRequest&&!p.mission.passage.resumeDock&&!p.mission.passage.berthTicket;
  hurt(defenseVessel('guard'),1e5,1e5,'laser',false);buildStage(false);const casualty=!defenseVessel('guard')&&p.mission.defense.lost.includes('guard');
  `);
  for(const key of ['stationed','waiting','challenged','queued','resumed','outer','inner','landedOrder','permitted','released','reserved','queueRestored','hold','cancelled','casualty'])assert.ok(run(key),key);
  assert.equal(run('arrivalPaint'),run('convoyPaint'));
 }
});
test('Sable Passage haulers hold for the escort, expose real manifests and resume a damaged ambush',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=2;p.system='California';p.port=null;p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:2};
 spawnLocal();enterFlight();const border=laneRoutePort('San Diego Border Station'),station=laneRoutePort('Willard Research Station');
 flight.pos=border.pos.slice();updatePassage(.1);p.wardReply='iona';flight.pos=passageShip('lead').pos.slice();updatePassage(.1);const lamps=passageState().calls.includes('bulbs');
 scanShip(passageShip('wing'));const scan=p.passageScanned&&passageShip('wing').scanReport.cargo.Artifacts;
 const mark=passageMark(0);flight.pos=mark.pos.slice();interact(mark);const current=step();
 flight.pos=border.pos.slice();const start=passageShip('lead').pos.slice();movePassageShip(passageShip('lead'),20);
 const held=dist(start,passageShip('lead').pos)<.01;
 for(let i=0;i<550&&passageState().phase==='travel';i++){let lead=passageShip('lead');flight.pos=lead.pos.slice();movePassageShip(lead,.25);movePassageShip(passageShip('wing'),.25);updatePassage(.25)}
 const fought=passageState().phase==='fight';hurt(passageShip('raider0'),1e5);hurt(passageShip('wing'),1e5,1e5,'explosive',false);
 passageShip('lead').health=307;save();const saved=JSON.stringify(p);readStore=()=>JSON.parse(saved);startPilot('classic');
 const resumed=passageState().phase==='fight'&&passageShip('lead').health===307&&!passageShip('wing')&&!passageShip('raider0');
 hurt(passageShip('lead'),1e5,1e5,'explosive',false);
 const retry=passageState().phase==='fight'&&!!passageShip('wing')&&!!passageShip('raider0')&&!!passageShip('lead');
 `);
 assert.equal(run('scan'),9);assert.ok(run('lamps&&held&&fought&&retry&&resumed&&current.barrera&&!mark.dead'));
});
test('freight receipt requires a scan for physical evidence and remembers the surviving captain',()=>{
 const run=game();run(`p.chapter=2;p.system='California';p.port='Willard Research Station';mode='station';stationPage=()=>{};p.passageArrival='leader';
 passageDeskAction('read');const blocked=!p.passageReply;passageDeskAction('listen');const pilot=passageDeskLines[passageDeskKey()][0];
 passageDeskAction('continue');const response=passageDeskKey();p=JSON.parse(JSON.stringify(p));
 const locked=passageDeskBody();passageDeskAction('read');`);
 assert.ok(run("blocked&&pilot==='Elias Rook'&&response==='accountLoss'&&p.passageStatement==='listen'&&locked.includes('washers')"));
});

test('standby needs two survivors and the venting call, independently of who hit Alder',()=>{
 for(const key of ['leave','pay']){
  const run=game();
  run(`Object.assign(p,{chapter:2,system:'California',port:'Willard Research Station',passageArrival:'both',passageStatement:'read'});
   mode='station';stationPage=()=>{};const balance=p.credits;
   const lead={health:10,damageContributors:[[17,220],['player',0]]};
   p.mission={passage:{poses:{lead}}};passageDeskAction('pay')`);
  assert.ok(run("!p.passageStandby&&!passageStandbySlip()&&!passageDamageCrew()"));
  run("p.mission.passage.critical=true;p.passageArrival='leader';passageDeskAction('leave')");
  assert.ok(run("!p.passageStandby&&!passageStandbySlip()"));
  run("p.passageArrival='both';delete p.passageStatement;passageDeskAction('pay')");
  assert.ok(run("!p.passageStandby&&!passageStandbySlip()"));
  assert.match(run("p.passageStatement='read';passageDeskBody()"),/One slip below/);
  assert.match(run("lead.damageContributors[1][1]=73.35;passageDeskBody()"),/Two slips below/);
  run(`passageDeskAction('${key}');p=JSON.parse(JSON.stringify(p));passageDeskAction('pay');passageDeskAction('leave');passageDeskAction('crew')`);
  assert.equal(run('p.passageStandby'),key);
  assert.ok(run("balance===p.credits&&p.passageDamage.crew==='lead'&&p.passageDamage.copy==='crew'"));
  assert.doesNotMatch(run('passageDeskBody()'),/slips? below|freightdesk:pay|freightdesk:leave/);
 }
});
test('the damage slip needs a statement and a surviving crew that reports a hit, and seals only once',()=>{
 const run=game();
 run(`Object.assign(p,{chapter:2,system:'California',port:'Willard Research Station',passageArrival:'both',mission:null});
 mode='station';stationPage=()=>{};const balance=p.credits;
 const poses={lead:{health:10},wing:{health:5,aggressed:true}};
 p.mission={passage:{poses}};passageDeskAction('crew');`);
 assert.ok(run("!p.passageDamage&&!passageDamageSlip()"));
 assert.equal(run("p.passageStatement='listen';passageDamageCrew()"),'wing');
 assert.equal(run("p.passageArrival='leader';passageDamageSlip()"),'');
 assert.equal(run("p.passageArrival='both';poses.wing.aggressed=false;passageDamageSlip()"),'');
 assert.ok(run("passageDeskAction('office');!p.passageDamage"));
 assert.match(run("poses.lead.aggressed=poses.wing.aggressed=true;passageDeskBody()"),/Write to Alder and Iona/);
 run("passageDeskAction('crew');p=JSON.parse(JSON.stringify(p));p.mission=null;passageDeskAction('office')");
 assert.ok(run("p.passageDamage.crew==='both'&&p.passageDamage.copy==='crew'&&balance===p.credits"));
 assert.match(run("passageDeskBody()"),/second envelope/);
 assert.doesNotMatch(run("passageDeskBody()"),/freightdesk:office/);
});

test('the first Pale Reach relaunch intercepts any course at 6.5 km and sends Kade to the moon after the 8 km and 5 km calls',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,port:'Willard Research Station',copperSurvey:1,borderSurvey:1,passageStatement:'listen'});
 p.mission={source:'story',index:2,step:5,system:p.system,n:0,willardRevision:6,passage:{stationOrders:true}};
 spawnLocal();finishLaunch();let s=sunwardFlight(),lab=defenseStation(),moon=returnPorts().moon;
 const birth=dist(returnShip('kade').pos,passagePoint(-9463,0,50189))<.01&&s.air==='departure';
 const point=(body,n)=>V.add(body.pos,[0,n,0]);flight.pos=point(lab,6499);flight.vel=[0,0,0];
 const tick=()=>{updateRadio(.1);updateSunwardFlight(.1)};
 for(let i=0;i<800;i++)tick();const held=s.routeGiven&&s.phase==='crossing'&&p.heardFreightReceipt&&!s.calls.length&&!s.air;
 flight.pos=point(lab,6501);tick();const detected=s.phase==='hails'&&!returnFighters().length;
 for(let i=0;i<39;i++)tick();const unseen=!returnFighters().length;for(let i=0;i<3;i++)tick();
 const neutral=returnFighters().length===3&&returnFighters().every(e=>!isHostile(e))&&Math.abs(dist(s.patrolAnchor,s.hailOrigin)-400)<.01;
 for(let i=0;i<160&&s.air!=='hail';i++)tick();
 const actor=returnFighters()[1];actor.scanned=true;leaveFlightBroadcast();save();const cached=JSON.stringify(p);readStore=()=>JSON.parse(cached);radio=null;startPilot('classic');
 s=sunwardFlight();lab=defenseStation();moon=returnPorts().moon;
 const recalled=s.calls[0]==='hail'&&returnFighters()[1].scanned&&!returnCameraActive();let silent;
 for(let i=0;i<400&&s.phase==='hails';i++){tick();if(s.air==='repeat'&&silent===undefined)silent=s.age-s.silence}
 const hostile=returnFighters().every(e=>e.kind==='enemy')&&silent>=2&&!p.mission.firstShot;
 const original=p.missiles;p.missiles=0;hurt(returnShip('kade'),1e6,1e6,'kinetic',false);const retry=s.phase==='hails'&&!returnFighters().length&&p.missiles===original&&dist(flight.pos,s.interceptPilot.pos)<.01;
 for(let i=0;i<300&&!s.patrolAnchor;i++)tick();hurt(returnFighters()[0],2,2,'laser',true);
 const early=p.mission.firstShot&&s.phase==='combat';
 for(const e of returnFighters())hurt(e,1e5,1e5,'kinetic',false);tick();
 flight.pos=point(moon,8001);for(let i=0;i<80;i++)tick();const outer=!s.inner;
 flight.pos=point(moon,7999);returnShip('kade').pos=point(moon,5001);for(let i=0;i<500;i++)tick();
 const away=s.inner&&!s.landing&&step().kind==='returnPatrol';returnShip('kade').pos=point(moon,4999);tick();
 const dockingCall=s.air==='land';for(let i=0;i<80&&step().kind==='returnPatrol';i++)tick();
 const onward=step().captainMeeting&&world.some(e=>e.name==='Nami Kade'&&e.npcPort?.port===moon.id);
  maneuver('dock',moon);save();const home=JSON.stringify(p);readStore=()=>JSON.parse(home);startPilot('classic');
  const restoredBerth=flight.auto===returnPorts().moon.id&&world.some(e=>e.returnToCanteen&&e.npcPort?.port===returnPorts().moon.id);`);
 for(const key of ['birth','held','detected','unseen','neutral','recalled','hostile','retry','early','outer','away','dockingCall','onward','restoredBerth'])assert.ok(run(key),key);
});
test('Copper Reach challenges the same three physical ships twice and restores their poses before combat',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=2;p.system='California';p.mission={source:'story',index:2,step:5,n:0,system:p.system,willardRevision:3};
 spawnLocal();enterFlight();flight.pos=returnPorts().fix;for(let i=0;i<52;i++)updateSunwardFlight(1);
 const ids=returnFighters().map(e=>e.id);const neutral=returnFighters().every(e=>!isHostile(e));
 for(let i=0;i<19;i++){for(const e of returnFighters())moveReturnActor(e,1);updateSunwardFlight(1)}
 const hailsHeard=sunwardFlight().line;const camera=returnCameraActive();leaveFlightBroadcast();
 const before=returnFighters()[0].pos.slice();save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const held=sunwardFlight().line===hailsHeard&&dist(returnFighters()[0].pos,before)<.01&&!returnCameraActive();
 const contacts=returnFighters().map(e=>e.id);for(let i=0;i<7;i++)updateSunwardFlight(1);
 const armed=returnFighters().every(e=>contacts.includes(e.id)&&isHostile(e)&&e.kind==='enemy');`);
 assert.ok(run('ids.length===3&&neutral&&camera&&held&&armed&&hailsHeard===3'));
});

test('opening fire during the hails changes Kade’s testimony at the canteen',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';p.mission={source:'story',index:2,step:5,n:0,system:p.system,willardRevision:3};
 spawnLocal();enterFlight();sunwardFlight().hailOrigin=returnPorts().fix;setReturnPhase('hails');hurt(returnFighters()[0],5);
 const early=p.mission.firstShot&&sunwardFlight().phase==='combat';
 p.mission.step=6;p.port='California Minor';p.mission.captainLine=4;showCaptainTable();const testimony=ui.innerHTML;
 captainAction('next');captainAction('next');const blocked=p.mission.captainLine===5;captainAction('freedom');showCaptainTable();captainAction('next');
 const response=ui.innerHTML;`);assert.ok(run("early&&blocked&&testimony.includes('Rook fired')&&p.striderReply==='freedom'&&response.includes('Civilian frequency')"));
});

test('the captain’s offer survives a reload and returning to the concourse preserves the response',()=>{
 for(const reply of ['duty','freedom']){
  const run=game(true);
  run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.system='California';p.port='California Minor';
  p.mission={source:'story',index:2,step:ClassicStory[2].steps.findIndex(st=>st.captainMeeting),n:0,system:p.system,willardRevision:6};
  spawnLocal();stationPage('bar');captainAction('open');const greeting=p.mission.captainLine===-1&&storyBackdrop==='strider-rook';
  while(captainSequence()[p.mission.captainLine]!=='offer')captainAction('next');
  var snap=JSON.stringify(p);readStore=()=>JSON.parse(snap);startPilot('classic');
  var offered=lastPortTab==='captain'&&storyBackdrop==='strider-canteen';captainAction('${reply}');
  stationPage('concourse');snap=JSON.stringify(p);startPilot('classic');const left=lastPortTab==='concourse';
  captainAction('open');const returned=captainSequence()[p.mission.captainLine]===p.striderReply&&storyBackdrop==='strider-rook';
  captainAction('next');captainAction('next');const rising=storyBackdrop==='strider-exit';captainAction('next');`);
  assert.equal(run("greeting&&offered&&left&&returned&&rising&&storyBackdrop==='strider-chart'"),true);
  run("captainAction('next')");assert.equal(run("step().kind==='cruiserRun'&&!p.mission.captainSeated"),true);
 }
});

test('heavy torpedoes can be intercepted, survive save/load, hit their assigned hull and end the battle only after impact',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=2;p.system='California';p.mission={source:'story',index:2,step:8,n:0,system:p.system,willardRevision:3};
 spawnLocal();enterFlight();flight.pos=V.add(defenseStation().pos,[300,0,0]);updateDefense(.1);defenseState().age=48;updateDefense(.1);
 const guard=defenseVessel('guard');const bomber=defenseVessel('bomber0');
 bomber.pos=V.add(guard.pos,[0,0,410]);fireDefenseTorpedo(bomber,guard);fireDefenseTorpedo(bomber,guard);
 const intercepted=world.find(e=>e.torpedoSerial);applyProjectileImpact({who:'player',age:0,ttl:2,damage:20}, {entity:intercepted,point:intercepted.pos});
 const one=defenseState().torpedoes.length===1;
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const torpedo=world.find(e=>e.torpedoSerial&&!e.dead),tracked=torpedo.victimRole==='guard'&&isHostile(torpedo);
 for(const e of defenseHostiles())hurt(e,1e6);updateDefense(1);const live=step().kind==='stationDefense';
 const h=defenseVessel('guard').health;for(let i=0;i<20&&!torpedo.dead;i++)flyDefenseTorpedo(torpedo,.5);
 const hit=defenseVessel('guard').health<h;updateDefense(.1);
 `);assert.ok(run("one&&tracked&&live&&hit&&step().kind==='standDown'"));
});

test('relief checkpoints restore the squadron, preserve earned bounties and reduce pay if a protected ship is lost',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';p.mission={source:'story',index:2,step:8,n:0,system:p.system,willardRevision:3};
 spawnLocal();enterFlight();flight.pos=V.add(defenseStation().pos,[230,0,0]);updateDefense(.1);
 hurt(defenseVessel('fighter0'),1e5);const earned=p.credits;defenseImpact(defenseStation(),1e5);updateDefense(.1);
 hurt(defenseVessel('fighter0'),1e5);const once=earned===p.credits;
 hurt(defenseVessel('guard'),1e5,1e5,'explosive',false);for(const e of defenseHostiles())hurt(e,1e5);
 defenseState().age=50;updateDefense(.1);for(const e of defenseHostiles())hurt(e,1e5);updateDefense(.1);
 const base=p.credits;for(let i=0;i<36&&p.mission;i++)updateDefense(1);
 `);assert.ok(run("once&&p.researchRescue==='casualties'&&p.chapter===3&&p.credits-base===6100&&mode==='flight'"));
});

test('a delayed draw cannot bring a dismissed broadcast camera into a later battle',()=>{
 const run=game();run(`flight.pos=[11000,700,15000];flight.cam=null;flight.broadcastReturn={age:.02,started:simTime,cam:lookAt([0,1,-8],[0,0,5])};
 simTime+=4;const pose=flightCamera(0);`);assert.ok(run('!flight.broadcastReturn&&dist(pose.eye,flight.pos)<30'));
});

test('squadron transponders and cargo scans identify friendly cruisers and their two fitted batteries',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';p.rep['Liberty Navy']=-60;p.mission={source:'story',index:2,step:8,n:0,system:p.system,willardRevision:3};spawnLocal();enterFlight();
 flight.pos=V.add(defenseStation().pos,[210,0,0]);updateDefense(.1);const greyfin=returnShip('cruiser0'),boat=defenseVessel('gunboat0');
 const scanAt=e=>{flight.pos=V.add(e.pos,[0,62,0]);scanShip(e);return e.scanReport};
 const blue=scanAt(greyfin),red=scanAt(boat);focusId=greyfin.id;const hud=sensorReadout();
 `);assert.ok(run("isFriendly(greyfin)&&!isHostile(greyfin)&&hud.includes('Concord cruiser')&&blue.weapons.length===2&&blue.weapons.every(m=>m.name==='Stormguard Turret 6')&&red.weapons.length===2&&red.weapons.every(m=>m.name==='Kiln Turret 6')"));
});

test('Pale Reach grants rank six and the rank-seven invitation leaves independent jobs available',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.system='California';p.port='Willard Research Station';spawnLocal();
 stationPage('dispatch');const locked=pilotRank()===6&&ui.innerHTML.includes('pilot rank 7');
 startMission('story',3);const stayed=!p.mission&&!p.departureInvited;
 p.credits=rankThresholds[6];pilotRank();enterFlight();radio=null;
 updateDepartureInvitation(6.9);const quiet=!p.departureInvited;
 updateDepartureInvitation(.11);const heard=p.departureInvited&&!p.departureCourse&&radio.speaker==='Kade';
 updateRadio(20);updateDepartureInvitation(.1);const independent=!p.mission&&p.departureCourse&&routeEnd==='New York'&&obj()?.destination==='New York';
 p.port='Willard Research Station';stationPage('dispatch');
 const job=jobs()[0];p.rep[job.employer]=50;startMission('job',0,job);`);
 assert.ok(run("locked&&stayed&&quiet&&heard&&independent&&p.mission.source==='job'"));
 assert.equal(run("p.log.filter(s=>s.includes('Private dispatch · Kade asked')).length"),1);
});

test('Kade waits for free airtime and restores the Hearth course after a mid-call save',()=>{
 const run=game(true);run(`const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)??null;
 p=newPilot('classic');Object.assign(p,{chapter:3,rank:7,system:'New York',port:null});spawnLocal();enterFlight();
 let speaking=false;AudioDeck.isSpeaking=()=>speaking;AudioDeck.speak=()=>{speaking=true};
 radio={speaker:'Port control',time:2};updateDepartureInvitation(7);const queued=!p.departureInvited;
 updateRadio(2);updateDepartureInvitation(.1);const talking=radio.speaker==='Kade'&&!p.departureCourse;
 save();radio=null;speaking=false;startPilot('classic');updateDepartureInvitation(.1);
 const replay=radio.speaker==='Kade'&&speaking&&!p.departureCourse;
 updateRadio(25);updateDepartureInvitation(.1);const held=!p.departureCourse;
 speaking=false;updateDepartureInvitation(.1);const plotted=p.departureCourse&&obj()?.name==='Manhattan';
 save();startPilot('classic');updateDepartureInvitation(10);`);
 assert.ok(run("queued&&talking&&replay&&held&&plotted&&obj()?.name==='Manhattan'&&!p.mission"));
 assert.equal(run("p.log.filter(s=>s.includes('Private dispatch · Kade asked')).length"),1);
});

test('Kez’s evidence survives deferral, visiting the equipment counter, and reloading the apron',()=>{
 for(const q of ['buyer','ledger']){
  const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.rank=7;p.system='New York';p.port='Manhattan';p.striderReply='duty';p.sunwardWitness='saved';spawnLocal();startMission('story',3);
   const state=()=>p.mission.departure;while(state().line<departureDialogue(state()).length-1)departureAction('next');
   const remembered=departureDialogue(state()).some(row=>row[1]===departureTalk.captainDuty[1]);
   departureAction('review');const terms=ui.innerHTML.includes('7,000 credits')&&ui.innerHTML.includes('Trace the Greyfin');
   departureAction('later');while(p.mission)departureAction('next');
   stationPage('outfit');startMission('story',3);const returned=state().room==='reoffer';
   departureAction('next');departureAction('review');departureAction('join');departureAction('join');
   while(state().room==='accepted')departureAction('next');
   while(state().line<departureDialogue(state()).length-1)departureAction('next');departureAction('${q}');
   const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');departureAction('open');
   const kept=state().question==='${q}'&&departureDialogue(state()).at(-1)[1]===departureTalk.milo[1];
   while(state().room==='witness')departureAction('next');
   while(state().line<departureDialogue(state()).length-1)departureAction('next');
   departureAction('leave');departureAction('leave');cargoPage();`);
  assert.ok(run("terms&&returned&&remembered&&kept&&p.mission.step===1&&ui.innerHTML.includes('Haven stone')"));
  assert.equal(run('p.havenStone.evidence'),q==='buyer'?'ticket':'ladder');
  assert.equal(run("Object.values(p.notebook).filter(e=>e.id==='kez-ticket').length"),q==='buyer'?1:0);
 }
});

test('the Hearth plan can be declined repeatedly while the pilot takes independent work',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)??null;
 p=newPilot('classic');Object.assign(p,{chapter:3,rank:7,port:'Manhattan',system:'New York',departureBookmark:{room:'ledger',line:5}});
 spawnLocal();startMission('story',3);const cash=p.credits,room=()=>p.mission?.departure?.room;
 const previousSave=room()==='reoffer';departureAction('next');departureAction('review');startPilot('classic');
 const restored=room()==='offer'&&lastPortTab==='departure'&&ui.innerHTML.includes('Proposed fee');
 for(let i=0;i<2;i++){
  departureAction('later');departureAction('next');departureAction('next');
  if(p.mission||!p.departureBookmark)throw Error('Contract slot still occupied');
  const job=jobs()[0];p.rep[job.employer]=50;startMission('job',0,job);const active=p.mission;
  if(active?.source!=='job'||startMission('story',3)!==false||p.mission!==active)throw Error('Independent contract replaced');
  abandonContract();enterFlight();dockAt(laneRoutePort('Manhattan'));if(room()!=='reoffer')throw Error('Missing arrival reoffer');
  departureAction('next');departureAction('review');
 }
 departureAction('join');departureAction('join');startPilot('classic');
 const signed=room()==='accepted'&&p.log.filter(line=>line.includes('Signed · Kade')).length===1&&p.credits===cash;
 stationPage('concourse');startPilot('classic');const ashore=lastPortTab==='concourse';departureAction('open');
 departureAction('next');departureAction('next');`);
 assert.ok(run("previousSave&&restored&&signed&&ashore&&room()==='witness'&&p.mission.step===0"));
});

test('Jori’s letter waits through Continue and a second offer keeps the tuning without paying the flight fee',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:3,rank:7,port:'Manhattan',system:'New York',
   paleWatch:{rescue:'the lab',transfer:true}});spawnLocal();startMission('story',3);
 const plan=()=>p.mission.departure,act=departureAction,credits=p.credits;
 while(plan().line<departureDialogue(plan()).length-1)act('next');
 act('review');act('message');act('tune');`);
 assert.ok(run("!plan().message&&!p.paleWatch.receiver&&!ui.innerHTML.includes('Jori Olt')"));
 run(`delete p.paleWatch.transfer;showDeparturePad();act('message');act('join');`);
 assert.ok(run("plan().message&&ui.innerHTML.includes('wash')&&plan().room==='offer'"));
 run(`act('close');p.paleWatch.ferry={early:true};act('message')`);
 assert.ok(run("ui.innerHTML.includes('pie')"));
 run(`act('close');p.paleWatch.ferry.early=false;act('message');
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.ok(run("ui.innerHTML.includes('turned our ferry back')&&plan().message"));
 run(`act('tune');act('tune');act('later');act('next');act('next');startMission('story',3);act('next');act('review')`);
 assert.ok(run("p.paleWatch.receiver&&ui.innerHTML.includes('cradle tuned')&&p.credits===credits&&p.log.filter(l=>l.includes('Tuned my rescue cradle')).length===1"));
 run(`act('join');act('next');act('next');for(let i=0;i<4;i++)act('next')`);
 assert.ok(run("ui.innerHTML.includes('Jori’s cuff')&&plan().room==='witness'"));
});

test('the rescue cradle picks a free drifting boat by key or by Nav and leaves the escape route intact',()=>{
 const run=game(true);blockadePilot(run,'rescue');
 run(`s.boats=[1250,320,680].map(z=>({pos:V.add(flight.pos,[0,0,z]),vel:[0,0,0]}));restoreResoluteBoats(s);
 const goal=objectiveId;const selectBoat=()=>keyFlight('KeyN',{shiftKey:true});
 selectBoat();`);
 assert.ok(run("focusId===goal&&!consoleMarkup('Nav').includes('Locate lifeboat')"));
 run('p.paleWatch={receiver:true};selectBoat()');
 assert.ok(run("target().boatIndex===1&&consoleMarkup('Nav').includes('Locate lifeboat')&&escapeOrders()[1].includes('Shift + N')"));
 run(`const consolePanel={dataset:{},isConnected:true},element=ui.querySelector;
   ui.querySelector=sel=>sel==='.flight-console'?consolePanel:element(sel);
   flight.consolePage='Nav';interact(target());consoleCommand('lifeboat')`);
 assert.equal(run('consolePanel.dataset.open'),'false');
 assert.ok(run("target().boatIndex===2&&objectiveId===goal&&world.find(e=>e.boatIndex===1).tractor"));
 run("updateSalvageTractor(2);keyFlight('KeyN',{shiftKey:false})");
 assert.ok(run("s.boats[1].aboard&&focusId===goal"));
});

function blockadePilot(run,phase){
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.rank=7;p.havenStone={witness:'Kez Marr',evidence:'ticket'};p.system='New York';p.port=null;
 p.mission={index:3,source:'story',step:1,n:0,system:p.system,departureRevision:1};spawnLocal();enterFlight();const s=escapeState();
 s.relieved=${!['siege','launch'].includes(phase)};escapePhase('${phase}');`);
}

test('the marked Juniper approach stays inside the cordon before and after Kade diverts',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();
 const start=flight.pos.slice(),end=escapeLane('Manhattan → Fort Bush'),academy=escapeLane(escapeRoutes[0]);
 const route=(a,b)=>{for(let i=0;i<=100;i++){
   flight.pos=V.mix(a,b,i/100);updateEscapeFlight(.01);
   if(mode!=='flight'||escapeState().warned)throw Error('Unsafe marked approach at '+i);
 }};
 route(start,end.pos);flight.auto=end.id;flight.throttle=1;flight.cruise=true;transitStart(end);
 const waiting=!flight.auto&&!flight.cruise&&!flight.throttle&&!transit;
 escapePhase('siege');route(end.pos,academy.pos);route(academy.pos,end.pos);
 flight.pos=V.add(end.pos,[-2600,0,0]);updateEscapeFlight(.01);
 const warned=escapeState().warned&&escapeOrders()[1].includes(displayDistance(1000));
 flight.pos=end.pos.slice();updateEscapeFlight(.01);`);
 assert.ok(run("waiting&&warned&&!escapeState().warned&&mode==='flight'"));
});

test('the Hearth escape climbs through the surveyed ring with both cruiser screens and no solid inside the planet',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';p.mission={index:3,source:'story',step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();const earlierRadius=laneRoutePort('Manhattan').r;launch();
 const home=laneRoutePort('Manhattan'),seq=flight.sequence,berth=berthFrame(home),radii=[],climb=seq.orbitClimb;
 for(let i=0;i<=22;i++){approachPose(seq,i/22);radii.push(dist(flight.pos,home.pos))}
 approachPose(seq,3.8/seq.duration);const ringClear=dist(flight.pos,climb.from);
 finishApproach();const launchPos=flight.pos.slice(),kade=escapeShip('kade'),screen=escapeShip('screen3');
 const inside=world.filter(e=>e!==home&&!e.dead&&dist(home.pos,e.pos)<home.r+e.r).map(e=>e.name);
 const flightCount=escapeShips().filter(e=>e.cordonWing).length;
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.equal(run('earlierRadius'),42000);assert.equal(run('home.r'),42000);
 assert.equal(run('Math.round(dist(home.orbitalChart.origin,berth.mouth))'),4229);assert.ok(run('Math.min(...radii)>home.r+1500'));
 assert.ok(run('ringClear<.001&&dist(launchPos,slateSurveyPoint(-33375,0,-28512))<.001'));
 assert.deepEqual(Array.from(run('inside')),[]);assert.equal(run('flightCount'),11);
 assert.equal(run('Math.round(dist(kade.pos,screen.pos))'),4892);
 assert.ok(run("dist(flight.pos,launchPos)<.001&&escapeShip('screen2')&&escapeShip('flag')&&p.foundryReturnSurvey"));
});

test('the patrol flyby waits for Kade, leaves the helm live and remembers a dismissed camera',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();const s=escapeState();updateEscapeFlight(.1);
 updateEscapeFlight(4);const silent=!cordonCameraActive();updateRadio(20);updateEscapeFlight(.1);
 const intro=cordonCameraActive()&&s.cue===1;updateEscapeFlight(1.1);
 const origin=flight.pos.slice();keys.add('KeyW');for(let i=0;i<40;i++)updateFlight(.05);keys.delete('KeyW');
 const shot=flightCamera(.05),lead=escapeShip('Kite0'),planet=laneRoutePort('Manhattan');
 const airborne=dist(shot.eye,planet.pos)>planet.r&&dist(shot.eye,lead.pos)<300&&dist(origin,flight.pos)>10;
 leaveFlightBroadcast();save();const saved=JSON.stringify(p);readStore=()=>JSON.parse(saved);startPilot('classic');`);
 assert.ok(run("silent&&intro&&airborne&&!cordonCameraActive()&&escapeState().manualCamera"));
});

test('Kade closes the lane at two kilometres and relief orders follow the ships through the cordon',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.port='Manhattan';p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();
 let s=escapeState(),kade=escapeShip('kade'),screen=escapeShip('screen3'),flag=escapeShip('flag');
 const call=()=>{updateRadio(20);updateEscapeFlight(.1)};
 flight.pos=screen.pos.slice();for(let i=0;i<55;i++)call();
 const held=s.phase==='launch'&&s.pursuit&&!s.closing;
 hurt(screen,1e5);hurt(flag,1e5);kade.pos=V.add(screen.pos,[2400,0,0]);call();
 const first=s.phase==='launch'&&s.closing;kade.pos=V.add(screen.pos,[1990,0,0]);call();
 let lead=escapeShip('cruiser0');const initial=dist(flag.pos,lead.pos);
 kade.pos=V.add(flag.pos,[2980,0,0]);call();call();
 lead.pos=V.add(flag.pos,[3950,0,0]);call();const score=s.chase&&!s.incoming;
 lead.pos=V.add(flag.pos,[2400,0,0]);call();const report=radio.line;
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');s=escapeState();flag=escapeShip('flag');lead=escapeShip('cruiser0');
 lead.pos=V.add(flag.pos,[1450,0,0]);call();const resumed=s.phase==='siege'&&radio.line===report;
 call();const rescue=s.phase;
 s.age=30;call();call();hurt(flag,1e6);const limit=flag.health/flag.maxHealth;
 call();const mayday=radio.line;call();updateEscapeFlight(3.1);const order=radio.line;
 const boats=world.filter(e=>e.boatIndex!==undefined);flight.pos=boats[0].pos.slice();interact(boats[0]);updateSalvageTractor(1.1);
 save();const secondSave=JSON.stringify(p);readStore=()=>JSON.parse(secondSave);startPilot('classic');s=escapeState();call();
 const replay=radio.line;call();call();`);
 assert.ok(run('held&&first&&score&&resumed'));assert.equal(run('Math.round(initial)'),9211);
 assert.equal(run('report'),run('escapeRadio.incoming[1]'));assert.equal(run('rescue'),'rescue');
 assert.equal(run('limit'),.2);assert.equal(run('mayday'),run('escapeRadio.codeRed[1]'));assert.equal(run('order'),run('escapeRadio.abandon[1]'));
 assert.ok(run("boats.length===3&&s.boats[0].aboard&&world.filter(e=>e.boatIndex!==undefined&&!e.dead).length===2"));
 assert.equal(run('replay'),run('escapeRadio.abandon[1]'));assert.ok(run("!escapeShip('flag')&&s.phase==='academy'"));
});

test('the Resolute counts three seconds from the recorded emergency and launches boats during incidental warnings',()=>{
 const run=game(true);blockadePilot(run,'rescue');run(`p.hearthSurvey=1;let speaking=false;
 AudioDeck.isSpeaking=()=>speaking;AudioDeck.speak=()=>{speaking=true};
 s.cue=2;s.distress='hit';radio=null;updateResoluteDistress(s,.1);
 const started=radio.orbitVoiced&&radio.orbitOrder==='codeRed';updateResoluteDistress(s,5);
 const waiting=s.distress==='codeRed';speaking=false;updateResoluteDistress(s,.05);
 const armed=s.distress==='boats'&&s.fuse===3&&radio.time>0;
 radio={priority:0,time:8,line:'Incoming missile. Deploy countermeasures.'};speaking=true;
 updateResoluteDistress(s,2.95);const held=!s.boats;updateResoluteDistress(s,.06);
 const order=radio.orbitOrder,launchCount=s.boats.length;speaking=false;updateResoluteDistress(s,.05);`);
 assert.ok(run("started&&waiting&&armed&&held&&order==='abandon'&&launchCount===3&&!escapeShip('flag')"));
});

test('a lost wing brings reserves, and leaving the orbital engagement supports a clean retry',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();const home=laneRoutePort('Manhattan');createWaypoint(home.pos.slice());launch();finishApproach();
 const entry=escapeState().launchPilot.pos.slice();const safe=dist(home.pos,waypointRecords()[0].pos)>4000;
 const far=createWaypoint(laneRoutePort('gate:Texas').pos);const targetMark=far.pos.slice();
 for(let i=0;i<5;i++)hurt(escapeShip('Kite'+i),1e5);
 const replacements=escapeShips().filter(q=>q.cordonWing==='Gold').length;
 for(let i=0;i<3;i++)hurt(escapeShip('Gold'+i),1e5);
 const reserve=escapeShips().filter(q=>q.cordonWing==='Gold reserve').length;
 const kills=p.kills;const wing=escapeShip('kade');maneuver('formation',wing);
 flight.vel=[63,-5,7];flight.throttle=.78;save();const snapshot=JSON.stringify(p);readStore=()=>JSON.parse(snapshot);startPilot('classic');
 const held=flight.auto===escapeShip('kade').id&&flight.throttle===.78&&flight.vel[0]===63;
 flight.pos=V.add(escapeLane(escapeRoutes[0]).pos,[7000,0,0]);updateEscapeFlight(.1);const lost=mode==='dead'&&flight.leftCordon;
 respawn();const again=escapeShip('Kite0');hurt(again,1e5);`);
 assert.ok(run('safe&&lost&&held'));assert.equal(run('replacements'),3);assert.equal(run('reserve'),5);
 assert.ok(run("!p.havenWarrant&&mode==='flight'&&dist(flight.pos,entry)<.001&&p.kills===kills&&escapeState().phase==='launch'"));
 assert.ok(run('waypointRecords().some(w=>dist(w.pos,targetMark)<.001)'));
});

test('Resolute blocks coupling until the ship is destroyed and the same damaged fleet reloads',()=>{
 const run=game(true);blockadePilot(run,'siege');run(`const ring=escapeGeometry().ring;flight.pos=ring.pos.slice();transitStart(ring);
 const locked=!transit;hurt(escapeShip('interceptor0'),1e5);const flagship=escapeShip('flag');flagship.health=340;save();
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const restored=escapeShip('flag').health===340&&!escapeShip('interceptor0');escapeState().relieved=true;escapePhase('rescue');
 for(let i=0;i<1000&&escapeShip('flag');i++) {
  for(const e of escapeShips().filter(q=>q.escapeBattery))moveEscapeShip(e,.1);
  for(const bolt of bolts)updateProjectile(bolt,.1);bolts=bolts.filter(b=>b.age<b.ttl);
 }
 const sunk=!escapeShip('flag');escapeState().age=45;escapeState().cue=2;updateEscapeFlight(.1);`);
 assert.ok(run("locked&&restored&&sunk&&escapeState().phase==='academy'"));
});

test('reloading during the academy lane preserves player transit and the pursuing wing',()=>{
 const run=game(true);blockadePilot(run,'academy');run(`const entry=escapeObjective();flight.pos=entry.pos.slice();transitStart(entry);
 for(let i=0;i<90;i++)updateFlight(1/60);save();const age=transit.age,pos=flight.pos.slice(),json=JSON.stringify(p);
 readStore=()=>JSON.parse(json);startPilot('classic');const resumes=transit&&transit.e.laneRoute===escapeRoutes[0]&&transit.age===age&&dist(pos,flight.pos)<.001;
 for(let i=0;i<5000&&escapeState().phase==='academy';i++)updateFlight(1/60);
 const newRing=escapeObjective();`);assert.ok(run("resumes&&escapeState().phase==='relay'&&newRing.laneRoute===escapeRoutes[1]"));
});

function academyPilot(run){
 run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={index:3,source:'story',step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();escapeState().relieved=true;escapeState().lost.push('flag');escapePhase('academy');
 let s=escapeState(),a=s.academyRun,entry=escapeObjective();flight.pos=entry.pos.slice();`);
}

for(const [phase,fraction] of [['academy',.5],['relay',.7]])test(phase+' forward coupling adds hull to Kade and Ward once, preserving shields and post-repair damage on Continue',()=>{
 const run=game(true);academyPilot(run);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 if('${phase}'==='relay')escapePhase('relay');s=escapeState();a=s.academyRun;s.age=8;a.open=true;
 entry=escapeLane(escapeRoutes['${phase}'==='relay'?1:0]);
 const kade=escapeShip('kade'),ward=escapeShip('ward');kade.health=.23*kade.maxHealth;ward.health=.91*ward.maxHealth;kade.shield=7;ward.shield=4;
 const other=getE(entry.mate);followEscapeLane(other);const stillWounded=kade.health===.23*kade.maxHealth;
 flight.pos=entry.pos.slice();focusId=entry.id;keyFlight('F3',{});
 const boarded=!!transit&&Math.abs(kade.health/kade.maxHealth-(.23+${fraction}))<1e-9&&ward.health===ward.maxHealth;
 const noShield=kade.shield===7&&ward.shield===4;kade.health-=10;const after=kade.health;
 save();startPilot('classic');followEscapeLane(escapeLane(escapeRoutes['${phase}'==='relay'?1:0]));
 const preserved=escapeShip('kade').health===after&&escapeShip('ward').shield===4;`);
 for(const name of ['stillWounded','boarded','noShield','preserved'])assert.ok(run(name),name);
});

test('academy flights muster at twenty kilometres and each reserve launches once on the second loss',()=>{
 const run=game(true);academyPilot(run);
 run(`const origin=slateSurveyPoint(-33270,0,-33039);flight.pos=V.add(origin,[19999,0,0]);updateEscapeFlight(.1);
 const held=!a.muster;flight.pos=V.add(origin,[20001,0,0]);updateEscapeFlight(.1);
 const twelve=escapeShips().filter(e=>e.academyWing).length;
 const red=escapeShip('academy-Red-0-0'),distance=dist(red.pos,slateSurveyPoint(-37274,-19,28871));
 // west_point_init arms the four casualty counters two seconds after the first lane exit.
 flight.pos=getE(entry.mate).pos.slice();exitEscapeLane(entry);updateEscapeFlight(2);
 hurt(red,1000);const first=a.reserves.length;hurt(escapeShip('academy-Red-0-1'),1000);
 save();let data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('classic');s=escapeState();a=s.academyRun;
 hurt(escapeShip('academy-Red-0-2'),1000);`);
 assert.ok(run('held&&twelve===12&&distance<.001&&first===0&&a.reserves.length===1&&escapeShips().filter(e=>e.academyReserve).length===3'));
 assert.ok(run("!escapeShip('screen3')&&!escapeShip('flag')&&!escapeShip('academy-Red-0-0')"));
});

test('the escape can save both covering pilots and restore the interchange on a missed tether',()=>{
 const run=game(true);academyPilot(run);
 run(`boardAcademyRoute(s,entry);flight.pos=getE(entry.mate).pos.slice();exitEscapeLane(entry);
 let gate=escapeObjective(),kade=escapeShip('kade');const locked=laneOffline(gate);
 kade.pos=slateSurveyPoint(-34904,0,29594);updateEscapeFlight(2);
 const open=!laneOffline(gate);
 for(const wing of ['Red','Blue']){
  for(let n=0;n<2;n++)hurt(escapeShip('academy-'+wing+'-0-'+n),1000);
  updateEscapeFlight(.1);
 }
 const saved=a.safe.join(',')==='0,1'&&!s.lost.includes('flank0')&&a.calls.includes('fiveClear');
 flight.pos=V.add(gate.pos,[1500,0,0]);updateEscapeFlight(30);const warned=escapeOrders()[0];updateEscapeFlight(60);
 const failed=mode==='dead'&&flight.leftAcademy;respawn();s=escapeState();a=s.academyRun;
 const restored=s.phase==='relay'&&a.safe.length===0&&s.paid.includes('academy-Red-0-0')&&!!escapeShip('academy-Red-0-0');
 flight.pos=V.add(escapeObjective().pos,[11001,0,0]);updateEscapeFlight(.1);`);
 assert.ok(run("locked&&open&&saved&&warned.includes('coupling ring')&&failed&&restored&&mode==='dead'"));
});

test('a coupled formation reloads on its leader and finishes both corridors under F4',()=>{
 const run=game(true);academyPilot(run);
 run(`const kade=escapeShip('kade');s.age=8;kade.pos=entry.pos.slice();flight.pos=V.add(entry.pos,[10,0,10]);maneuver('formation',kade);
 moveEscapeShip(kade,.02);const joined=transit?.formation===kade.id&&a.firstRide;
 for(let i=0;i<30;i++)updateFlight(.05);const age=transit.age;save();
 const data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('classic');s=escapeState();a=s.academyRun;
 const leader=escapeShip('kade'),continued=transit?.formation===leader.id&&transit.path===leader.npcLane&&age===transit.age;
 for(let i=0;i<6500&&mode==='flight'&&!a.retired;i++){updateFlight(.05);if(p.shield<maxShield()*.3)useSupply('bat');if(p.hull<maxHull()*.65)useSupply('bot')}
 `);
 assert.ok(run("joined&&continued&&a.secondRide&&s.phase==='dust'&&a.flank===2&&a.retired"));
});

test('academy transmissions repeat an interrupted recording after reload before advancing the queue',()=>{
 const run=game(true);academyPilot(run);
 run(`queueFlightOrders(a,'contact','cover');radio=null;playFlightOrders(a,escapeRadio);save();const data=JSON.stringify(p);
 readStore=()=>JSON.parse(data);startPilot('classic');a=escapeState().academyRun;radio=null;playFlightOrders(a,escapeRadio);
 const restarted=radio.flightOrder==='contact'&&a.heard.length===0;radio.time=0;playFlightOrders(a,escapeRadio);
 const coverage=radio.flightOrder==='cover'&&a.heard.join(',')==='contact';radio.time=0;playFlightOrders(a,escapeRadio);`);
 assert.ok(run("restarted&&coverage&&a.calls.length===0&&a.heard.join(',')==='contact,cover'"));
});

test('delayed academy radio drops fallen speakers and Ward reports both flanks before signing off',()=>{
 for(const safe of [0,1,2]){
  const run=game(true);academyPilot(run);
  run(`escapePhase('dust');a.farewell=true;a.retired=true;a.flank=2;
   queueFlightOrders(a,'fourCover','fiveCover','cover');
   for(let i=0;i<2;i++){
    if(i<${safe})a.safe.push(i);
    else {s.lost.push('flank'+i);academyWingLost(escapeShip('flank'+i),s)}
   }
   const lines=[];let lastCall;
   for(let i=0;i<3200&&!a.heard.includes('lab');i++){
    updateRadio(.05);updateEscapeFlight(.05);
    if(radio?.flightOrder&&radio.flightOrder!==lastCall){
     lastCall=radio.flightOrder;lines.push([lastCall,radio.speaker,!!s.wardAway]);
    }
   }`);
  const heard=Array.from(run('a.heard')),report=['bothLost','lost','survived'][safe];
  assert.ok(heard.includes('lab')&&heard.includes(report)&&heard.indexOf(report)<heard.indexOf('part'));
  assert.ok(run("lines.every(([,speaker,away])=>!away||speaker!=='Ward')"));
  if(safe<2)assert.ok(run("lines.every(([,speaker])=>!speaker.startsWith('Larch'))"));
  else assert.ok(heard.includes('fourCover')&&heard.includes('fiveCover'));
 }
});

test('Cresset survivors and personal evidence reach Beckford without exposing a premature news warrant',()=>{
 const run=game();blockadePilot(run,'relay');run(`const hidden=!availablePortReports().some(r=>r.id==='hearth-warrant');p.havenWarrant=true;
 const port=laneRoutePort('Manhattan'),blocked=!dockingAllowed(port);const report=availablePortReports().find(r=>r.id==='hearth-warrant');
 hurt(escapeShip('flank0'),10000);exitEscapeLane(escapeObjective());const lab=laneRoutePort('Beckford Research Station');
 flight.pos=V.add(lab.pos,[0,4000,0]);maneuver('dock',lab);const approach=flight.auto===lab.id;flight.pos=navigationPoint(lab).slice();const queued=dist(flight.pos,lab.pos)>fieldRange(lab)&&!checkDocking(lab)&&flight.berthQueued;escapeState().age=60;escapeState().cue=4;updateEscapeFlight(.1);
 if(mode==='approach')finishApproach();else dockAt(lab);
 const mentions=beckfordLines().some(row=>row[1]===beckfordTalk.ticket[1]);`);
 assert.ok(run("hidden&&blocked&&reportNote(report).includes('Kez Marr')&&approach&&queued&&atBeckford()&&mentions"));
});

test('the Beckford optical bench restores a turn mid-motion and records only a lit examination',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=3;p.system='New York';p.port='Beckford Research Station';
 p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.labMeeting),n:0,departureRevision:2,system:p.system};
 spawnLocal();showBeckford();beckfordAction('bench');
 const locked=!p.mission.labBench;
 for(let i=0;i<beckfordTalk.door.length;i++)beckfordAction('next');
 beckfordAction('bench');beckfordAction('lamp');beckfordAction('left');renderBeckfordLab(.12);
 const partial=p.mission.labBench.position,age=beckfordVisit.age,slot=JSON.stringify(p);
 readStore=()=>JSON.parse(slot);startPilot('classic');
 const restored=lastPortTab==='beckford'&&p.mission.labBench.inspecting&&p.mission.labBench.position===partial&&beckfordVisit.age===age;
 renderBeckfordLab(1);beckfordAction('next');
 const stayed=p.mission.labLine===beckfordTalk.door.length&&p.mission.labBench.position===-12&&!p.mission.labBench.watched;
 beckfordAction('lamp');beckfordAction('right');renderBeckfordLab(.10);
 const key=JSON.stringify(['artifact','kez-stone']),early=!p.notebook[key];
 renderBeckfordLab(.35);const entry=p.notebook[key];beckfordAction('right');renderBeckfordLab(1);
 beckfordAction('bench');beckfordAction('next');`);
 assert.ok(run("locked&&partial<0&&partial>-12&&restored&&stayed&&early&&p.notebook[key]===entry&&entry.source==='Examined at Beckford'"));
 assert.ok(run("p.mission.labLine===beckfordTalk.door.length+1&&notebookNote(entry).includes('dark edge')"));
});

test('a fixed-angle comparison survives Continue and the notebook attributes only what Kez told Rook',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.system='New York';p.port='Beckford Research Station';
 p.havenStone={evidence:'ladder'};p.mission={source:'story',index:3,step:2,n:0,departureRevision:2,system:p.system,labLine:8};
 spawnLocal();showBeckford();beckfordAction('bench');beckfordAction('left');renderBeckfordLab(1);
 const note=()=>notebookNote(p.notebook[JSON.stringify(['artifact','kez-stone'])]);
 beckfordAction('lamp');renderBeckfordLab(.2);beckfordAction('lamp');`);
 assert.ok(run("!p.beckfordOptics&&note().includes('bent rung')&&!note().includes('ticket')"));
 run(`beckfordAction('lamp');renderBeckfordLab(.7);beckfordAction('right');renderBeckfordLab(.1);beckfordAction('lamp');renderBeckfordLab(1)`);
 assert.ok(run("!p.beckfordOptics"));
 run(`beckfordAction('left');renderBeckfordLab(1);beckfordAction('lamp');renderBeckfordLab(.7);
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');beckfordAction('lamp');
 beckfordAction('lamp');renderBeckfordLab(1);beckfordAction('lamp');`);
 assert.ok(run("p.beckfordOptics.angle===315&&note().includes('315°')&&p.log.filter(l=>l.includes('dimmed the lamp')).length===1"));
 run("p.havenStone.evidence='ticket'");
 assert.ok(run("note().includes('ticket')&&!note().includes('bent rung')"));
});

test('Van Esch sights along the loupe and withdraws his measuring hand before Rook takes the stage',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=3;p.system='New York';p.port='Beckford Research Station';
 p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.labMeeting),n:0,departureRevision:2,system:p.system,labLine:8};
 spawnLocal();let scientist=false,tip,eye;
 renderer.mesh=(key,mesh,at,scale,axes)=>{
   if(key.startsWith('arrival uniform '))scientist=key==='arrival uniform van-esch';
   if(key==='arrival head van-esch')eye=mountToWorld([.0405,.144,.102],at,axes,scale);
   if(scientist&&key==='resting hand -1')tip=mountToWorld([-.007,-.0098,.1763],at,axes,1);
 };
 showBeckford();const measured=tip.slice(),before=eye.slice();
 const focusRadius=Math.hypot(tip[1]-1.056,tip[2]+.155);
 beckfordAction('bench');renderBeckfordLab(1);
 const jaws=Landmarks.beckfordStage(),clear=Math.hypot(tip[0]-.19,tip[2]-.03)>.096&&tip[1]>.82;
 const notes=['ticket','ladder'].map(e=>{p.havenStone={evidence:e};return beckfordLines().some(row=>row===beckfordTalk[e])});
 `);
 assert.ok(run("Math.abs(focusRadius-.020)<.003&&measured[0]>.285&&measured[0]<.315&&clear&&dist(tip,measured)>.20"));
 assert.ok(run("dist(before,[.422,1.217,-.365])<.003&&notes.every(Boolean)&&jaws.p.length>0"));
});

test('a pilot berthed early at Beckford restores at the intake with unfinished dialogue and crew intact',()=>{
 const run=game(true);blockadePilot(run,'dust');run(`escapeState().cue=2;escapeState().age=35;
 escapeState().boats=[{aboard:true}];p.paleWatch={receiver:true};p.port='Beckford Research Station';
 const stuck=JSON.stringify(p);readStore=()=>JSON.parse(stuck);startPilot('classic');
 const lab=laneRoutePort('Beckford Research Station'),waiting=mode==='flight'&&flight.berthQueued&&nearBerthEntry(lab,flight.pos)&&escapeState().cue===2;
 radio=null;updateEscapeFlight(2);const departure=escapeState().cue===3&&p.mission.step===1;
 radio=null;updateEscapeFlight(23);if(mode==='approach')finishApproach();else dockAt(lab);`);
 assert.ok(run("waiting&&departure&&atBeckford()&&p.resoluteBoatCrews===1"));
 run('showBeckford()');
 assert.ok(run("ui.innerHTML.includes('taps three times')&&p.log.filter(l=>l.includes('To Jori Olt')).length===1"));
});

test('the Cresset run follows seven surveyed rings and restores an active approach through the dust',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();const lane=escapeLane(escapeRoutes[1]),rings=lane.gridRings.map(getE);
 const length=rings.slice(1).reduce((total,e,i)=>total+dist(e.pos,rings[i].pos),0);
 const axis=V.unit(V.sub(rings.at(-1).pos,lane.pos));
 const ride=gridLaneRide(lane,lane.pos,[0,0,0],V.add(rings.at(-1).pos,V.mul(axis,95)),axis,60);
 const accurate=rings.slice(1).every((e,i)=>dist(V.add(ride.legs[i].start,V.mul(ride.legs[i].dir,ride.legs[i].length)),e.pos)<.001);
 escapePhase('dust');let lab=laneRoutePort('Beckford Research Station'),s=escapeState();
 const clear=environmentAt(lab.pos),fog=environmentAt(rings.at(-1).pos),first=escapeObjective();
 const berth=berthFrame(lab),shutters=berthSurface(lab,berth.exit,V.mul(berth.axis,-1),150);
 const core=Landmarks.collectionStation(),pieces=[-1,0,1,2].map(i=>Landmarks.collectionStation(i));
 const hardware=shutters&&hasFixedBerth(lab)&&hasShutters(lab)&&dist(berth.exit,navigationPoint(lab))<.001&&
   core.p.length===pieces.reduce((n,m)=>n+m.p.length,0)&&pieces.every(m=>m.p.length>300);
 flight.pos=first.pos.slice();maneuver('goto',first);updateEscapeFlight(.1);save();
 const data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('classic');s=escapeState();
 const retained=s.approachFix===1&&getE(flight.auto)===escapeObjective()&&escapeObjective().name==='Cold antenna';
 flight.pos=escapeObjective().pos.slice();updateEscapeFlight(.1);flight.pos=escapeObjective().pos.slice();updateEscapeFlight(.1);
 lab=laneRoutePort('Beckford Research Station');const berthed=s.approachFix===3&&escapeObjective()===lab;
 const labSite=lab.pos.slice();p.beckfordDestroyed=true;p.beckfordWreckAge=4;spawnLocal(true);
 const wreck=world.find(e=>e.collectorFragment&&e.part<0),persisted=dist(labSite,wreck.pos)<4&&!laneRoutePort('Beckford Research Station');`);
 assert.equal(run('rings.length'),7);assert.equal(run('Math.round(length)'),45003);
 assert.ok(run('accurate&&retained&&berthed&&persisted&&hardware'));
 assert.ok(run('clear.sensorRange===5000&&fog.sensorRange===1000&&clear.cressetDust<fog.cressetDust'));
});

test('old Chapter Four saves keep their patrol kills or their existing escape progress',()=>{
 for(const stage of [0,1,2]){
  const run=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.system='New York';p.mission={source:'story',index:3,step:${stage},n:${stage===0?2:0},system:p.system};
   const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
  assert.equal(run('p.mission.step'),stage+1);assert.equal(run('p.havenStone.evidence'),'stone');
  if(stage===0)assert.ok(run("escapeState().phase==='siege'&&!escapeShip('interceptor0')&&!escapeShip('interceptor1')&&escapeShip('interceptor2')"));
 }
});

test('the convoy marker puts Alder’s attackers ahead of nearer raiders on Iona',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
 spawnLocal();enterFlight();
 const s=passageState();Object.assign(s,{convoyOrders:true,phase:'fight',mark:4});buildStage(false);
 const lead=passageShip('lead'),wing=passageShip('wing');
 const a=world.filter(e=>e.passageFoe&&passageOpponent(e)===lead),b=world.filter(e=>e.passageFoe&&passageOpponent(e)===wing);
 a.forEach((e,i)=>{e.pos=V.add(lead.pos,[600+i*50,0,0])});b.forEach((e,i)=>{e.pos=V.add(wing.pos,[250+i*50,0,0])});
 objectiveId=b[0].id;`);
 assert.ok(run('a.length&&b.length&&a.includes(passageThreat(lead))'));
 run('a.forEach(e=>e.dead=true)');
 assert.ok(run('b.includes(passageThreat(lead))'));
});

test('the convoy reports threats to each carrier without taking the pilot’s selection',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
 spawnLocal();enterFlight();
 const s=passageState();Object.assign(s,{convoyOrders:true,phase:'fight',mark:4});buildStage(false);
 const lead=passageShip('lead'),wing=passageShip('wing'),decoy=passageShip('raider0'),
 a=passageShip('raider1'),b=passageShip('raider3');
 const move=(foe,ship,range)=>{foe.pos=V.add(ship.pos,[range,0,0])};
 flight.pos=lead.pos.slice();move(decoy,lead,20);move(a,lead,300);move(b,wing,500);
 focusId=decoy.id;updatePassage(.1);`);
 assert.ok(run("target()===decoy&&obj()===a&&passageOrders()[1].includes('closing on Alder')"));
 run("move(b,wing,270);updatePassage(1.1)");
 assert.ok(run("obj()===a"));
 run("move(b,wing,80);updatePassage(1.1)");
 assert.ok(run("target()===decoy&&obj()===b&&passageOrders()[1].includes('closing on Iona')"));
 run('navigator.maxTouchPoints=5');
 assert.match(run('passageOrders()[1]'),/Nav → Objective/);
 run("missionTarget()");
 assert.ok(run("target()===b"));
 run('findTarget(true,0)');
 assert.ok(run('target()===decoy&&obj()===b&&nearest(world.filter(radioThreat))===decoy'));
 run("hurt(lead,4,4,'laser',true,false);findTarget(true,0)");
 assert.ok(run("isHostile(lead)&&!radioThreat(lead)&&!sensedHostiles().includes(lead)&&target()===decoy"));
 run("missionTarget()");
 assert.ok(run('target()===b'));
 run("maneuver('formation',wing);missionTarget();keyFlight('F4',{})");
 assert.ok(run("target()===b&&currentManeuver()==='manual'"));
 run("keyFlight('F4',{})");
 assert.ok(run("!flight.auto&&target()===b"));
});

test('the Orders scanner records Iona’s manifest only in range and keeps Alder in formation',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:null,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:6};
 spawnLocal();enterFlight();const s=passageState();s.phase='meet';buildStage(false);
 AudioDeck.unlock=()=>{};
 const lead=passageShip('lead'),wing=passageShip('wing'),scan=()=>doAction('carrierscan');
 flight.pos=V.add(wing.pos,[950,0,0]);scan();`);
 assert.ok(run("!p.passageScanned&&passageScanCandidate()===wing"));
 run("flight.pos=V.add(wing.pos,[190,0,0]);s.phase='fight';scan()");
 assert.ok(run("!p.passageScanned&&!passageScanCandidate()"));
 run("s.phase='travel';focusId=lead.id;maneuver('formation',lead);scan()");
 assert.ok(run("p.passageScanned&&wing.scanReport.cargo.Artifacts===9&&!passageScanCandidate()"));
 assert.ok(run("target()===lead&&flight.auto===lead.id&&passageOrders()[1].includes('Cargo scan filed')"));
});

test('Sable crossfire damages the escort without treating an intercepted shot as deliberate',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
 spawnLocal();enterFlight();
 const s=passageState();Object.assign(s,{convoyOrders:true,phase:'fight',mark:4,relief:true});buildStage(false);
 const kade=passageShip('kade'),foe=passageShip('raider1'),linden=passageShip('linden0');
 foe.pos=V.add(flight.pos,[0,0,250]);foe.vel=[0,0,0];
 focusId=foe.id;const shield=kade.shield,shot=aimingAtPatrolEnemy(flight.pos,[0,0,1],gun());
 focusId=kade.id;hurt(kade,4,4,'laser',true,shot);`);
 assert.ok(run("shot&&kade.shield<shield&&!isHostile(kade)&&patrolWingmate(linden)&&!patrolWingmate(foe)"));
 run(`const lead=passageShip('lead'),prior=lead.shield;
  const slew=aimingAtPatrolEnemy(flight.pos,[.6,0,.8],gun(),foe);
  hurt(lead,4,4,'laser',true,slew)`);
 assert.ok(run("slew&&lead.shield<prior&&!isHostile(lead)"));
 assert.ok(run("!aimingAtPatrolEnemy(flight.pos,[1,0,0],gun(),foe)&&!aimingAtPatrolEnemy(flight.pos,null,{},kade)"));
 run("hurt(kade,4,4,'laser',true,aimingAtPatrolEnemy(flight.pos,null,{},kade))");
 assert.ok(run("isHostile(kade)&&kade.aggressed"));
});

test('the Pale Reach concourse reports the arrivals without borrowing Willow Reach’s sea',()=>{
 const run=game(true);
 run("p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:'Willard Research Station',passageArrival:'both'})");
 assert.match(run("sunwardConcourse()"),/Iona is counting/);
 assert.match(run("p.passageArrival='leader';sunwardConcourse()"),/black tape/);
 assert.match(run("p.chapter=4;sunwardConcourse()"),/freight collars/);
 assert.match(run("p.port='California Minor';sunwardConcourse()"),/seed vaults/);
 assert.equal(run("p.port='Los Angeles';sunwardConcourse()"),undefined);
});

test('Sable roster follows the three working ships and keeps the inspected bridge across Continue',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:null,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:6};
 const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 spawnLocal();enterFlight();const s=passageState();buildStage(false);
 const roster=()=>bandContacts('Convoy').map(e=>e.passageRole).join(',');
 const lead=()=>passageShip('lead'),wing=()=>passageShip('wing');
 const reload=()=>{save();startPilot('classic')};`);
 assert.ok(run("!convoyWatch()&&!roster()&&!consoleMarkup('Nav').includes('Convoy roster')"));
 run("s.phase='travel';s.convoyOrders=true;s.mark=2;buildStage(false);flight.pos=V.add(lead().pos,[0,0,985])");
 assert.equal(run('roster()'),'lead,wing,kade');
 assert.ok(run("passageOrders()[0].includes('waiting')&&consoleMarkup('Nav').includes('Convoy roster')"));
 run("lead().retaliating=true;lead().aggressed=true;reload()");
 assert.ok(run('lead().aggressed&&lead().retaliating&&convoyFormation(wing())'));
 assert.ok(run("!convoyFormation(lead())&&passageOrders()[1].includes('Iona → Form up')"));
 run("delete lead().retaliating;delete lead().aggressed");
 run(`flight.pos=V.add(lead().pos,[0,0,250]);wing().health=wing().maxHealth/2;focusId=lead().id;
  maneuver('formation',lead());focusId=wing().id;scanPassageCargo();reload()`);
 assert.ok(run("p.passageScanned&&target()===wing()&&flight.autoMode==='formation'&&flight.auto===lead().id"));
 assert.ok(run("passageOrders()[1].includes('In formation')&&!passageOrders()[1].includes('Form up')"));
 assert.match(run('reliefTelemetry()'),/Alder 100% · Iona 50%/);
 assert.match(run('sensorReadout()'),/HULL 50%/);
 run("manualFlight();reload()");
 assert.ok(run("!flight.auto&&!p.mission.passage.formationRole"));
 run("Object.assign(passageState(),{phase:'fight',mark:4,relief:true});buildStage(false);const lost=wing();lost.dead=true;passageLoss(lost,false)");
 assert.equal(run("roster()"),'lead,kade');
 assert.ok(run("!convoyFormation(passageShip('raider1'))&&!convoyFormation(passageShip('linden0'))&&reliefTelemetry().includes('Iona lost')"));
 run("p.mission.step=4");
 assert.ok(run("!convoyWatch()&&!roster()&&!receiverBands().includes('Convoy')"));
});

test('three raiders hang back from the depot fight and the marker leaves them until they come in',()=>{
 const fight=`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
 spawnLocal();enterFlight();
 const s=passageState();Object.assign(s,{convoyOrders:true,phase:'fight',mark:4,age:1});buildStage(false);
 const lead=passageShip('lead'),raiders=world.filter(e=>e.passageFoe),held=raiders.filter(passageHeld),first=raiders.filter(e=>!passageHeld(e));`;
 for(const [cause,early] of [['s.age=passageReserveDelay',''],['first.slice(2).forEach(e=>e.dead=true)','first.slice(3).forEach(e=>e.dead=true)'],['held[1].health--',''],['flight.pos=V.add(held[2].pos,[900,0,0])','']]){
  const run=game(true);run(fight);
  assert.equal(run('raiders.length+"/"+held.length'),'8/3');
  run('flight.pos=lead.pos.slice();const at=held[0].pos.slice();movePassageShip(held[0],1)');
  assert.ok(run('dist(at,held[0].pos)===0&&!passageHeld(passageThreat(lead))'));
  run(early+';updatePassageReserve(s)');assert.ok(run('!s.reserveIn'),cause);
  run(cause+';updatePassageReserve(s)');
  assert.ok(run('s.reserveIn&&!held.some(passageHeld)&&!movePassageShip(held[0],.05)'),cause);
  run('held[1].pos=V.add(lead.pos,[300,0,0]);objectiveId=null');
  assert.ok(run('passageThreat(lead)===held[1]'),cause);
 }
});

test('a convoy checkpoint from before the freighters were strengthened keeps its share of hull',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
 spawnLocal();enterFlight();
 const s=passageState();Object.assign(s,{convoyOrders:true,phase:'fight',mark:4,age:1});buildStage(false);savePassage();
 const reload=()=>{world=world.filter(e=>!e.passageRole);buildPassage();return ['lead','wing'].map(k=>passageShip(k).health/passageShip(k).maxHealth).join()};
 s.poses.lead.health=460;s.poses.wing.health=170;delete s.poses.lead.hullRating;delete s.poses.wing.hullRating;`);
 assert.equal(run('reload()'),'1,0.5');
 // The strengthened ships save their own rating, so nothing scales twice.
 run("passageShip('lead').health/=4;savePassage()");
 assert.equal(run('reload()'),'0.25,0.5');
});

test('the bridges can redirect cover under attack without diverting Rook or drawing every escort after the same decoy',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:null,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:6};
 const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 spawnLocal();enterFlight();
 const s=passageState();Object.assign(s,{phase:'fight',convoyOrders:true,mark:4,relief:true});buildStage(false);
 const pick=role=>{focusId=passageShip(role).id},cover=()=>consoleCommand('cover');
 const assign=()=>['kade','linden0','linden1','linden2'].map(role=>passageOpponent(passageShip(role)).passageRole).join(',');
 for(const e of world.filter(q=>q.passageRole))e.pos=V.add(flight.pos,[0,0,e.passageFoe?3000:100]);
 const place=(i,r)=>passageShip('raider'+i).pos=V.add(flight.pos,[0,0,r]);
 place(0,150);place(1,600);place(3,650);
 pick('lead');cover();`);
 assert.ok(run('!s.cover'));
 assert.equal(run('assign()'),'raider3,raider1,raider1,raider0');
 run(`flight.consolePage='Returns';flight.sensorBand='Convoy';pick('kade');cover()`);
 assert.ok(run("!s.cover&&consoleMarkup('Returns').includes('Call cover')"));
 run(`maneuver('formation',passageShip('lead'));pick('wing');const before=[flight.auto,focusId,objectiveId].join();cover()`);
 assert.ok(run("s.cover==='wing'&&convoyReading(target()).startsWith('Cover')&&[flight.auto,focusId,objectiveId].join()===before"));
 assert.equal(run('assign()'),'raider3,raider3,raider1,raider3');
 run("pick('lead');cover();save();startPilot('classic')");
 assert.equal(run('passageState().cover'),'lead');
 assert.equal(run('assign()'),'raider1,raider1,raider3,raider1');
 run("place(6,690)");
 assert.equal(run('assign()'),'raider1,raider1,raider3,raider6');
 run(`const report=()=>consoleCommand('report');
 flight.consolePage='Returns';flight.sensorBand='Convoy';pick('kade');report();
 const ignored=target()===passageShip('kade');
 pick('wing');const escort=[flight.auto,objectiveId].join();report();`);
 assert.ok(run("ignored&&target()===passageShip('raider3')&&!flight.consolePage&&[flight.auto,objectiveId].join()===escort"));
 run("flight.consolePage='Returns';pick('lead');place(6,380);report()");
 assert.ok(run("target()===passageShip('raider6')"));
 run("flight.consolePage='Returns';pick('lead');passageShip('raider6').dead=true;report()");
 assert.ok(run("target()===passageShip('raider1')"));
 run("flight.consolePage='Returns';flight.sensorBand='Convoy';pick('lead');cover()");
 assert.ok(run("!passageState().cover"));
 run("pick('wing');cover();const gone=target();gone.dead=true;passageLoss(gone,false)");
 assert.ok(run("!passageState().cover&&!passageCoverAvailable(gone)"));
 run("pick('lead');passageState().phase='travel';cover()");
 assert.ok(run("!passageState().cover&&!consoleMarkup('Returns').includes('Call cover')"));
});

test('the two receiver switches select the calling bridge without dropping formation or changing the assigned raider',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:null,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:6};
 spawnLocal();enterFlight();
 const s=passageState();Object.assign(s,{phase:'fight',convoyOrders:true,mark:4});buildStage(false);
 const lead=passageShip('lead'),wing=passageShip('wing');
 lead.pos=V.add(flight.pos,[60,0,80]);wing.pos=V.add(flight.pos,[120,0,80]);
 lead.health=lead.maxHealth*.8;wing.health=wing.maxHealth*.3;
 maneuver('formation',lead);const order=objectiveId;
 // This VM has no DOM children. The browser driver tests the rendered rows.
 updateLiveReturns=()=>{};
 const tap=role=>consoleCommand('bridge/'+role);tap('wing');`);
 assert.ok(run("flight.consolePage==='Returns'&&flight.sensorBand==='Convoy'&&target()===wing&&flight.auto===lead.id&&objectiveId===order"));
 assert.equal(run("depotBridges().map(b=>b.condition).join()"),'damaged,critical');
 run("consoleCommand('cover');consoleCommand('report')");
 assert.ok(run("!flight.consolePage&&target().passageFoe&&passageOpponent(target())===wing&&depotBridges()[1].covered"));
 run("tap('lead')");
 assert.ok(run("target()===lead&&flight.auto===lead.id&&objectiveId===order"));
 run("wing.dead=true;tap('wing')");
 assert.ok(run("target()===lead&&depotBridges()[1].condition==='lost'&&!depotBridges()[1].available"));
 run("s.phase='travel';flight.consolePage=null;tap('lead')");
 assert.ok(run("!flight.consolePage&&!depotBridges()"));
});

for(const [loss,cover] of [['lead','wing'],['kade','lead'],['pilot','split']]){
 test('the depot recorder holds the loss of '+loss+' through Continue and retries with '+cover+' cover',()=>{
  const run=game(true);
  run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,projectorIntegrity:.84,mounts:[0]});
   p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
   const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
   spawnLocal();enterFlight();
   Object.assign(passageState(),{phase:'fight',mark:4,convoyOrders:true,entrance:true});
   buildStage(false);
   const lead=()=>passageShip('lead'),wing=()=>passageShip('wing');
   flight.pos=V.add(lead().pos,[50,10,-90]);maneuver('formation',lead());
   const atStart=p.missiles,initial=lead().health,kit=p.mounts.slice();
   const s=passageState();recordPassageCheckpoint(s);
   s.cover='lead';
   for(let i=0;i<=73;i++){
    s.age=i;sampleDepot(s);sampleDepot(s);
   }
   p.missiles-=2;p.projectorIntegrity=.1;p.mounts=[];
   lead().health=initial*.5;
   const role='${loss}';
   if(role==='pilot'){p.shield=0;takeHit(1e6,'laser')}
   else hurt(passageShip(role),1e6,1e6,'laser',false);
   const tape=passageState().depotLoss;`);
  assert.equal(run('mode'),'dead');
  assert.equal(run('tape.role'),loss);
  assert.equal(run('tape.frames.length'),61);
  assert.equal(run('tape.frames[0].at'),13);
  assert.equal(run('tape.frames.at(-1)[role]'),0);
  assert.ok(run('Number.isFinite(tape.frames.at(-1).gap)'));
  assert.equal(run('tape.missiles'),2);
  assert.ok(run("tape.frames.at(-1).cover==='lead'&&passageState().formationRole==='lead'"));
  run("startPilot('classic')");
  assert.ok(run("mode==='dead'&&page==='loss'&&ui.innerHTML.includes('Cover Iona')"));
  assert.equal(run('JSON.stringify(passageState().depotLoss)'),run('JSON.stringify(tape)'));
  run("AudioDeck.unlock=()=>{};doAction('depotretry:bad')");
  assert.equal(run('mode'),'dead');
  run(cover==='split'?'back()':"doAction('depotretry:"+cover+"')");
  assert.ok(run("mode==='flight'&&flight.autoMode==='formation'&&flight.auto===lead().id"));
  assert.ok(run("p.missiles===atStart&&p.projectorIntegrity===.84&&p.mounts.join()===kit.join()&&lead().health===initial"));
  assert.equal(run("passageState().cover||'split'"),cover);
  assert.ok(run("!passageState().depotLoss&&!passageState().depotTape"));
  run("save();startPilot('classic')");
  assert.ok(run("mode==='flight'&&flight.auto===lead().id&&!passageState().depotLoss"));
  assert.equal(run("passageState().cover||'split'"),cover);
  run("p.mounts.length=0;p.bats=0;takeHit(1e6,'laser')");
  assert.ok(run("mode==='dead'&&passageState().depotLoss.role==='pilot'&&p.mounts.join()===kit.join()"));
  run("doAction('respawn')");
  assert.ok(run("mode==='flight'&&p.bats===passageState().restartStores.bats&&!passageState().cover"));
 });
}

test('damage reports keep the distress call in order, then use the first quiet gap for critical warnings',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
 spawnLocal();enterFlight();
 const s=passageState();Object.assign(s,{phase:'fight',mark:4,convoyOrders:true,entrance:true,mineGone:true});
 buildStage(false);
 const lead=passageShip('lead'),wing=passageShip('wing');
 flight.pos=V.add(lead.pos,[75,0,0]);
 s.calls=['attack','damage'];lead.health=110;wing.health=85;
 updatePassageConvoy(s,lead);
 `);
 assert.equal(run("s.calls.join()"),'attack,critical,wingCritical');
 assert.ok(run("Number.isFinite(s.ventAt)&&s.ventAt===s.age"));
 assert.ok(run("const onset=s.ventAt;s.age+=.5;updatePassageConvoy(s,lead);s.ventAt===onset"));
 run("updatePassageRadio(s,0)");
 assert.ok(run("s.requestSent&&radio.line===barreraRadio.attack[1]"));
 run(`s.calls.unshift('relief');
 const tick=n=>{updateRadio(n);updatePassageRadio(s,n)};
 tick(2);const early=radio.line;
 AudioDeck.isSpeaking=()=>true;tick(4);const speaking=radio.line;
 AudioDeck.isSpeaking=()=>false;tick(.1)`);
 assert.ok(run("early===barreraRadio.attack[1]&&speaking===early&&radio.line===barreraRadio.critical[1]"));
 assert.equal(run('s.calls.join()'),'relief,wingCritical');
 run("hurt(wing,1e6,1e6,'laser',false)");
 assert.equal(run("s.calls.join()"),'relief,loss');
});
