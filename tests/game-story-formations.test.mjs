import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('target status shares contact geometry and mount positions with flight, and a destroyed gun loses its lock',()=>{
 const run=game();
 run(`AudioDeck.unlock=()=>{};renderer.sphere=sphereMesh();const hull=makeEnemy(forwardPoint(90),false,0,{model:7});focusId=hull.id;
 const cold=schematicMounts(hull);scanShip(hull);const fitted=schematicMounts(hull),mark=fitted[0];
 if(!mark||cold[0]?.key!==mark.key||dist(mark.anchor,npcMountPose(hull,mark,fitted).anchor)>1e-8)throw Error('Unverified fitting position');
 const views=['Plan','Profile','Oblique'].map(view=>statusGeometry(hull,view));
 if(views.some(v=>!v.faces.length||v.minX>=v.maxX||v.minY>=v.maxY))throw Error('Missing projection');
 const before=views[0].project(mark.anchor);hull.yaw+=1.2;hull.roll=.76;hull.pos=V.add(hull.pos,[900,310,450]);
 const after=statusGeometry(hull,'Plan').project(schematicMounts(hull)[0].anchor);if(dist(before,after)>1e-7)throw Error('Ship-relative marker drift');
 doAction('trackgun:'+hull.id+':'+mark.key);if(hull.trackedGun!==mark.key)throw Error('No lock');
 hull.shield=0;hitNpcFitting(hull,mark,fittingStrength(mark.index)+2,hull.pos,true);
 if(hull.trackedGun!=null||schematicMounts(hull).find(m=>m.key===mark.key).integrity!==0)throw Error('Lost fitting still active');
 doAction('trackgun:'+hull.id+':'+mark.key)`);
 assert.ok(run('hull.trackedGun==null'));
});
test('contact bands respect sensor visibility and schematics distinguish physical structures from navigation signals',()=>{
 const run=game();run(`renderer.sphere=sphereMesh();const port=world.find(e=>e.kind==='station'),cargo=add('salvage','Sample',forwardPoint(50),{scale:2,r:3});
 const ghost=add('salvage','Collected',forwardPoint(60),{scale:2,r:3,dead:true}),rock=world.find(e=>e.kind==='rock');rock.pos=forwardPoint(100);
 const marker=add('waypoint','Course',forwardPoint(200),{mission:true,r:5});focusId=port.id;objectiveId=marker.id;
 const leader=world.find(q=>q.kind==='traffic'),wing=world.find(q=>q.kind==='traffic'&&q!==leader);flight.auto=leader.id;flight.autoMode='formation';wing.pos=V.add(leader.pos,[0,4,0]);followWingSlot(wing,.1,[-60,4,-80],leader);
 if(!bandContacts('Formation').includes(leader)||!bandContacts('Formation').includes(wing))throw Error('Formation member missing');
 flight.auto=null;flight.autoMode=null;if(bandContacts('Formation').includes(wing))throw Error('Departed formation');
 for(const band of contactBands)if(bandContacts(band).includes(ghost))throw Error('Dead contact shown');
 if(!bandContacts('Solars').includes(port)||bandContacts('Ships').includes(port)||!bandContacts('Loot').includes(cargo)||!bandContacts('Important').includes(marker)||!bandContacts('All').includes(rock))throw Error('Wrong band');
 for(const e of [port,rock,cargo,world.find(e=>e.kind==='gate'),world.find(e=>e.kind==='planet')])if(!statusGeometry(e,'Oblique').faces.length)throw Error(e.kind);
 if(statusGeometry(marker,'Plan').faces.length)throw Error('Navigation fix given a hull')`);
});

for(const watch of [false,true])test('Ward and Rook leave Hearth '+(watch?'on the optional relay':'in the cockpit'),()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.port='Manhattan';p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.kind==='crossing'),system:p.system,n:0,ashbyRevision:3};
 spawnLocal();launch();finishApproach();const origin=flight.pos.slice();
 const wing=()=>world.find(e=>e.caseWing&&!e.dead);
 for(let i=0;i<360;i++)updateFlight(.05);`);
 assert.ok(run("flight.view==='cockpit'&&!flightBroadcastName()&&departureRelay()==='Gamma Six'"));
 assert.ok(run("dist(flight.pos,origin)>1000&&dist(flight.pos,wing().pos)<110&&p.mission.outbound.calls.debt"));
 assert.ok(run("world.some(e=>e.gateWatch&&e.model===36&&e.name==='CV Vigilant'&&e.scale===34)"));
 if(watch){
  run("consoleCommand('launchFeed')");
  assert.equal(run('departureCameraActive()'),true);
  run('const last=flight.pos.slice();leaveFlightBroadcast()');
  assert.ok(run('!departureCameraActive()&&!flight.auto&&dist(last,flight.pos)===0'));
 }else{
  run('for(let i=0;i<760;i++){updateFlight(.05);if(flightBroadcastName())throw Error(flightBroadcastName())}');
  assert.ok(run("!flight.auto&&!departureRelay()&&flight.view==='cockpit'"));
 }
});

test('Juniper relays keep the right travel direction after disruption and hold the gate for both lanes',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.port=null;p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.kind==='crossing'),system:p.system,n:0,ashbyRevision:3};
 spawnLocal();enterFlight();const gate=laneRoutePort('gate:Colorado'),s=p.mission.outbound;
 const [one,two]=[ashbyLaneRing(0),ashbyLaneRing(1)],last=ashbyLaneRing(0,true);
 flight.pos=gate.pos.slice();transitStart(gate);`);
 assert.ok(run("!transit&&!p.mission.gateCleared&&s.leg===0"));
 assert.ok(run("one.gridRings.length===6&&two.gridRings.length===5&&Math.abs(dist(one.pos,last.pos)-37500)<2&&Math.abs(dist(two.pos,ashbyLaneRing(1,true).pos)-30000)<2"));
 run(`flight.pos=one.pos.slice();transitStart(one);updateTransit(7);updateAshbyGate(.05);
 const rel=getE(one.gridRings[2]);damageLane(rel,200);updateTransit(.05);updateAshbyGate(.05);`);
 assert.ok(run('!transit&&laneOffline(last)&&s.leg===0&&ashbyDepartureTarget().throughRelay'));
 assert.match(run('assignmentText()'),/Rejoin the Juniper lane.*Dock/);
 run(`simTime+=31;const rejoin=ashbyDepartureTarget();flight.pos=rejoin.pos.slice();transitStart(rejoin);
 updateAshbyGate(.05);updateTransit(transit.duration+1);`);
 assert.ok(run('!transit&&s.leg===1&&ashbyDepartureTarget()===two'));
 assert.match(run('assignmentText()'),/Change lanes at Juniper.*Red Mesa.*Dock/);
 run('flight.pos=two.pos.slice();transitStart(two);updateAshbyGate(.05);updateTransit(transit.duration+1);flight.pos=gate.pos.slice();updateAshbyGate(8)');
 assert.ok(run('s.leg===2&&s.request&&!p.mission.gateCleared'));
 run("transitStart(gate)");
 assert.match(run('assignmentText()'),/Jump queued/);
 assert.doesNotMatch(run('assignmentText()'),/Dock \(F3\)/);
 run('updateAshbyGate(8)');assert.ok(run('p.mission.gateCleared'));
});

test('the Red Mesa patrol holds off the ring and intercepts a three-ship convoy arriving from Verdant Reach',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:4};spawnLocal();enterFlight();
 const gate=laneRoutePort('gate:New York'),outer=watchLane(),inner=getE(outer.mate),post=watchAxes().post;
 const s=p.mission.customs,ward=world.find(e=>e.caseWing);
 flight.pos=gate.pos.slice();updateCustoms(1);updateCustoms(48);const warned=s.calls.nag;updateCustoms(60);
 const retried=s.time===0&&!s.calls.nag&&s.phase==='post';flight.pos=post.slice();updateCustoms(26);updateCustoms(18);
 const convoy=watchConvoy().map(spec=>watchShip(spec.role)),pickup=getE(outer.gridRings[4]);
 const fromStation=convoy.every(e=>dist(e.pos,pickup.pos)<1700&&dist(e.pos,outer.pos)>30000);
 const reports=convoy.map(e=>npcCargo(e));damageLane(pickup,300);const live=!laneOffline(outer);
 for(let i=0;i<480;i++){for(const e of convoy)moveWatchCivilian(e,.1);moveInspectionWing(ward,.1);updateCustoms(.1)}
 const atExit=convoy.every(e=>e.watchArrival==null&&dist(e.pos,outer.pos)<1000);
 const declared=s.phase==='inspect'&&s.release>18&&bandContacts('Watch').length===3;
 const vessel=convoy[0];flight.pos=vessel.pos.slice();focusId=vessel.id;scanShip(vessel);
 const held=target()===vessel&&vessel.scanReport.cargo['Super Alloy']===48;
 for(let i=0;i<550&&s.phase==='inspect';i++){for(const e of convoy)moveWatchCivilian(e,.1);moveInspectionWing(ward,.1);updateCustoms(.1)}`);
 assert.ok(run("outer.gridRings.length===10&&Math.abs(dist(outer.pos,inner.pos)-67500)<2&&Math.abs(dist(gate.pos,post)-4033)<2&&Math.abs(dist(outer.pos,post)-1316)<2"));
 assert.ok(run('warned&&retried&&fromStation&&live&&atExit&&declared&&held'));
 assert.ok(run("reports[1]['Construction Machinery']===32&&reports[2].Artifacts===20&&s.wardScan&&s.phase==='order'&&!s.scans.includes('survey')"));
 assert.ok(run('dist(ward.pos,watchShip("survey").pos)<700'));
});

test('Fenn runs at the refusal, can surrender at half hull and keeps his record across a reload',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:4};spawnLocal();enterFlight();
 const s=p.mission.customs;flight.pos=watchAxes().post;updateCustoms(26);updateCustoms(18);
 let fenn=watchShip('survey');moveWatchCivilian(fenn,80);flight.pos=fenn.pos.slice();focusId=fenn.id;scanShip(fenn);
 updateCustoms(9);const start=fenn.pos.slice();
 for(let i=0;i<71;i++){moveWatchCivilian(fenn,.1);updateCustoms(.1)}
 const ran=dist(start,fenn.pos)>640&&s.phase==='disable'&&s.breakaway;
 snapshotCustoms();p.loc={pos:flight.pos.slice()};const record=JSON.stringify(p);p=JSON.parse(record);spawnLocal(true);fenn=watchShip('survey');
 const resumed=p.mission.customs.breakaway&&Math.abs(p.mission.customs.runTime-7.1)<.01;
 hurt(fenn,fenn.maxHealth*.52+fenn.shield,undefined,'pulse');const alive=!fenn.dead&&fenn.driveOut&&p.mission.customs.phase==='statement';
 const beforeIdentity=assignmentText();for(let i=0;i<23;i++)updateCustoms(1);
 const afterIdentity=assignmentText();for(let i=23;i<59;i++)updateCustoms(1);`);
 assert.doesNotMatch(run('beforeIdentity'),/Merrit|Fenn/);
 assert.match(run('afterIdentity'),/Merrit Fenn/);
 assert.match(run('assignmentText()'),/Fenn had a valid license.*Verdant Reach/);
 assert.deepEqual(Array.from(run('[ran,resumed,alive,p.fennTestimony,p.mission.customs.phase]')),[true,true,true,true,'relief']);
});

test('losing a transport restores one intact convoy and a new inspection window',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:4};spawnLocal();enterFlight();
 const s=p.mission.customs;flight.pos=watchAxes().post;updateCustoms(26);updateCustoms(18);
 for(const spec of watchConvoy())moveWatchCivilian(watchShip(spec.role),60);updateCustoms(.1);
 const old=watchShip('survey');flight.pos=old.pos.slice();scanShip(old);hurt(watchShip('tools'),1e5);`);
 assert.ok(run("s.phase==='inspect'&&s.scans.length===0&&s.release==null&&world.filter(e=>e.watchRole&&!e.dead).length===3&&!p.mission.bondedReport"));
 assert.ok(run("watchShip('survey')!==old&&watchShip('survey').watchArrival===0&&dist(flight.pos,watchAxes().post)<1"));
});

test('the Verdant emergency run resumes toward the works after a relay disruption',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=p.reachWorks=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:5};spawnLocal();enterFlight();
 const s=p.mission.customs,first=watchLane(),last=getE(first.mate);setWatchPhase('relief');
 flight.pos=first.pos.slice();transitStart(first);updateTransit(12);updateCustoms(.05);
 const counts=[world.filter(e=>e.watchRaider&&!e.dead).length,world.filter(e=>e.huntFreight).length,world.filter(e=>e.huntFoe).length];
 damageLane(getE(first.gridRings[6]),200);updateTransit(.05);updateCustoms(.05);`);
 assert.deepEqual(Array.from(run('counts')),[6,2,4]);
 assert.ok(run("!transit&&s.rejoin&&reliefEntry()!==first&&s.phase==='relief'"));
 run('simTime+=31;const ring=reliefEntry();flight.pos=ring.pos.slice();transitStart(ring);updateCustoms(.05)');
 assert.ok(run('transit&&V.dot(transit.axis,V.unit(V.sub(last.pos,ring.pos)))>.99'));
});

test('pressure-section hits, defense retry and the live tug signal survive the Verdant handoff',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=p.reachWorks=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:5};spawnLocal();enterFlight();
 let s=p.mission.customs,port=watchPort();setWatchPhase('relief');
 flight.pos=V.add(port.pos,[9500,0,0]);updateCustoms(.1);
 const prepared=s.prepared&&!s.engaged,wing=()=>world.filter(e=>e.watchRaider&&!e.dead);
 flight.pos=V.add(port.pos,[8000,0,0]);updateCustoms(.1);
 const striker=wing().find(e=>e.stationStriker),start=s.hull;
 hitWatchPort(port,30,striker,false,port.pos);const plating=start-s.hull,before=s.hull;
 hitWatchPort(port,30,striker,false,reachLeakPoint(port,1));const pressure=before-s.hull;
 flight.pos=V.add(port.pos,[2400,0,0]);updateCustoms(.1);hurt(striker,1e5);const paid=p.kills;
 wing()[0].health=27;snapshotCustoms();snapshotHunt();const damaged=wing()[0].watchRole;
 p.loc={pos:flight.pos.slice()};p=JSON.parse(JSON.stringify(p));spawnLocal(true);s=p.mission.customs;port=watchPort();
 const restored=wing().length===5&&watchShip(damaged).health===27;
 hitWatchPort(port,1e5,wing().find(e=>e.stationStriker),true,reachLeakPoint(port,0));
 const retry=wing().length===6&&s.hull===300;hurt(watchShip(striker.watchRole),1e5);
 const once=paid===p.kills;for(const e of wing())hurt(e,1e5);
 const tagged=huntShip('freight0'),ids=world.filter(e=>e.huntRole&&!e.dead).map(e=>e.id);updateCustoms(.1);
 for(let i=0;i<65&&p.mission.customs;i++)updateCustoms(1);`);
 assert.ok(run('prepared&&pressure>plating*5&&restored&&retry&&once'));
 assert.ok(run("step().kind==='hunt'&&p.mission.reachDamage>0&&obj()===tagged&&ids.length===6&&ids.every(id=>getE(id))"));
 run('flight.pos=tagged.pos.slice();updateHunt(16)');
 assert.ok(run("p.mission.hunt.waited&&p.mission.hunt.phase==='trail'&&obj()===tagged"));
});

test('Brasswater dispatch converges on the live escort, clears all four pickets and keeps the transfer manifests through reload',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=p.reachWorks=true;
 p.mission={source:'story',index:1,step:3,n:0,system:p.system,ashbyRevision:6};spawnLocal();enterFlight();
 let s=p.mission.hunt;const ships=()=>world.filter(e=>e.huntRole&&!e.dead);
 for(const e of ships()){e.pos=reachConvoyBerth(e.huntRole);e.vel=[0,0,0]}
 const post=huntShip('guard2').pos.slice();flight.pos=V.add(post,[2050,0,0]);updateHunt(1);
 const outside=!s.navy&&s.phase==='trail'&&!isHostile(huntShip('guard2'));
 flight.pos=V.add(post,[1999,0,0]);updateHunt(.05);
 const engaged=s.phase==='screen'&&s.navy&&fieldGuards().every(isHostile)&&ships().filter(e=>e.huntNavy).length===4;
 const lead=huntShip('navy0'),from=lead.pos.slice();moveHuntTraffic(lead,1);const inbound=dist(from,lead.pos)>120&&dist(from,post)>1400;
 updateHunt(15);const sample=huntShip('freight0');flight.pos=sample.pos.slice();scanShip(sample);
 const cargo=sample.scanReport.cargo.Artifacts===10&&npcCargo(huntShip('freight1')).Artifacts===2;
 hurt(huntShip('guard0'),1e5);hurt(huntShip('guard2'),1e5);hurt(huntShip('guard1'),1e5);
 const last=huntShip('guard3');last.health=23;updateHunt(100);
 const waiting=s.phase==='screen'&&!huntShip('ashby')&&s.down.length===3;
 snapshotHunt();p=JSON.parse(JSON.stringify(p));spawnLocal(true);s=p.mission.hunt;
 const restored=huntShip('freight0').scanReport?.cargo.Artifacts===10&&fieldGuards().length===1&&huntShip('guard3').health===23&&s.down.length===3&&s.handedOver===12&&npcCargo(huntShip('freight1')).Artifacts===12;
 hurt(huntShip('guard3'),1e5);updateHunt(.05);
 const escaped=s.phase==='chase'&&obj()===huntShip('ashby')&&dist(obj().pos,huntDrop())<.001;
 const subject=huntShip('ashby'),officer=huntShip('navy0'),gap=dist(officer.pos,subject.pos);moveHuntTraffic(officer,1);
 const follows=dist(officer.pos,subject.pos)<gap;
 `);
 assert.deepEqual(Array.from(run('[outside,engaged,inbound,cargo,waiting,restored,escaped,follows]')),Array(8).fill(true));
});

test('a border hold finishes the case already between the ships and preserves its cargo on both scans',()=>{
 const run=game();
 run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;p.mission={source:'story',index:1,step:3,n:0,system:'Colorado',ashbyRevision:6};spawnLocal();enterFlight();
 const s=p.mission.hunt,a=huntShip('freight0'),b=huntShip('freight1');
 for(const e of world.filter(e=>e.huntRole))e.pos=reachConvoyBerth(e.huntRole);
 flight.pos=huntShip('guard2').pos.slice();updateHunt(.1);
 updateFieldCargo(s,9);s.cargoHold=true;updateFieldCargo(s,2.5);
 const inMotion=!s.cargoSealed&&s.handedOver===1&&npcCargo(a).Artifacts===11;
 updateFieldCargo(s,1);updateFieldCargo(s,12);const stopped=s.cargoSealed&&s.hoistTime===12&&s.handedOver===2;
 const meshes=[];drawFieldCargo({mesh:(key,build,pos,scale)=>meshes.push([key,build().p.length,scale]),beam(){},glow(){}},a);
 flight.pos=b.pos.slice();scanShip(b);`);
 assert.ok(run("inMotion&&stopped&&b.scanReport.cargo.Artifacts===2&&npcCargo(a).Artifacts===10&&meshes.length===5&&meshes.every(m=>m[1]>0&&m[2]>0)"));
});

test('Brasswater restores the selected hull, flight controls and unfinished radio exchange',()=>{
 const run=game();run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;p.mission={source:'story',index:1,step:3,system:'Colorado',n:0,ashbyRevision:6};
 spawnLocal();enterFlight();let s=p.mission.hunt;
 maneuver('formation',huntShip('freight0'));flight.speed=217;flight.vel=[63,1,207];flight.cruise=true;flight.energy=39;
 focusId=huntShip('freight1').id;radio=null;fieldTransmission(s,'locate');fieldTransmission(s,'answer');snapshotHunt();
 const first=radio.line;radio=null;p=JSON.parse(JSON.stringify(p));spawnLocal(true);enterFlight();resumeFieldFlight();s=p.mission.hunt;
 const resumed=getE(flight.auto)===huntShip('freight0')&&flight.autoMode==='formation'&&target()===huntShip('freight1')&&flight.speed===217&&flight.vel[2]===207&&flight.cruise&&flight.energy===39;
 const uninterrupted=radio.line===first&&s.channel.length===1;updateRadio(25);playFieldChannel(s);fieldTransmission(s,'answer');
 const paint=Models.cabinStripe(shipMesh(28)),pair=paint.p.some((x,i)=>i%3===0&&x>.1)&&paint.p.some((x,i)=>i%3===0&&x<-.1);`);
 assert.ok(run("resumed&&uninterrupted&&radio.fieldKey==='answer'&&s.channel.length===0&&pair&&paint.p.every(Number.isFinite)"));
});

test('Ashby holds at the surveyed intercept and the live pod survives reload with its remaining air',()=>{
 const run=game(true);
 run(`const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k);
 p=newPilot('classic');p.chapter=1;p.system='Colorado';p.redMesaSurvey=1;p.brasswaterSurvey=1;
 p.mission={source:'story',index:1,step:3,n:0,system:'Colorado',ashbyRevision:7,
 hunt:{phase:'chase',time:0,chaseTime:0,leg:0,navy:true,ships:{},down:['guard0','guard1','guard2','guard3']}};
 spawnLocal();enterFlight();let s=p.mission.hunt,ash=huntShip('ashby');const exit=recoverySite();
 const hole=world.find(e=>e.kind==='hole'&&e.destination==='New York');
 const first=dist(huntDrop(),exit),second=dist(exit,hole.pos),count=world.filter(e=>e.pursuitReserve).length;
 flight.pos=huntDrop();for(let i=0;i<140;i++)flyAshby(ash,1);
 const held=s.phase==='chase'&&dist(ash.pos,exit)<1;
 flight.pos=V.add(exit,[600,0,0]);flyAshby(ash,.05);
 ash.shield=0;hurt(ash,ash.maxHealth*.501);const warned=radio.fieldKey==='half'&&!ash.dead;
 hurt(ash,ash.maxHealth*.151);const ejected=step().livePod&&Math.abs(dist(ash.pos,obj().pos)-50)<.01;
 maneuver('goto',obj());updatePodRecovery(60);save();startPilot('classic');s=p.mission.hunt;
 const podCourse=flight.auto===obj().id&&target()===obj();
 const rescueAdvice=assignmentText();
 flight.pos=V.add(obj().pos,[0,0,-620]);focusId=objectiveId;p.cargo.Water=holdSize();collect(true);
 const towingAdvice=assignmentText();
 const full=step().livePod&&!p.mission.prisoner&&s.recoveryTime===60&&s.fieldCalls.minute&&sensorReadout().includes('AIR 2:00');
 updatePodRecovery(60);const warning=s.fieldCalls.reserve&&holdRecoveryDeparture(hole);updatePodRecovery(60);
 const lost=mode==='menu'&&page==='podLoss'&&s.recoveryTime===180&&!p.mission.prisoner;
 startPilot('classic');const persisted=page==='podLoss'&&!world.some(e=>e.rescuePod&&!e.dead);
 retryAshbyRecovery();ash=huntShip('ashby');s=p.mission.hunt;const retry=s.phase==='duel'&&ash&&!p.cargo.Water&&mode==='flight';
 ash.shield=0;hurt(ash,ash.maxHealth);flight.pos=obj().pos.slice();focusId=objectiveId;p.cargo.Water=holdSize();collect(true);updateSalvageTractor(1.1);
 const recovered=load()===holdSize()&&p.mission.prisoner&&step().custodyCrossing&&p.mission.slateReleased&&!p.mission.recoveryCheckpoint;
 `);
 assert.match(run('rescueAdvice'),/Air 2:00.*Tractor \(B\)/);
 assert.match(run('towingAdvice'),/Tractor attached/);
 assert.ok(Math.abs(run('first')-25608.874)<.01);assert.ok(Math.abs(run('second')-5410.882)<.01);assert.equal(run('count'),4);
 for(const check of ['held','warned','ejected','podCourse','full','warning','lost','persisted','retry','recovered'])assert.ok(run(check),check);
});

test('a saved Ward disruptor follows the same physical lure after the encounter is rebuilt',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.redMesaSurvey=1;
 p.mission={source:'story',index:1,step:3,n:0,system:p.system,ashbyRevision:7,hunt:{phase:'chase',time:0,chaseTime:10.99,wardFireAt:11,fieldCalls:{charge:true},leg:0,ships:{},down:['guard0','guard1','guard2','guard3']}};
 spawnLocal();enterFlight();let s=p.mission.hunt,ash=huntShip('ashby'),ward=world.find(e=>e.caseWing);
 ward.pos=V.add(ash.pos,[0,0,-110]);const rail=wardMissileRail(ward),loaded=[];drawWardRail({mesh:k=>loaded.push(k)},ward);flyAshby(ash,.05);const first=bolts.find(b=>b.ashbyDisruptor);
 const empty=[];drawWardRail({mesh:k=>empty.push(k)},ward);const solid=[];visitVesselSolids(ward,mesh=>solid.push(mesh));const leftRail=solid.includes(rail.model())&&dist(first.pos,rail.pos)<.001&&V.dot(V.unit(first.vel),rail.basis[2])>.999999&&loaded.includes(rail.key)&&empty.join()===rail.key;
 const flare=getE(first.decoy);snapshotHunt();saveAshbyWing();p=JSON.parse(JSON.stringify(p));spawnLocal(true);enterFlight();resumeFieldFlight();
 const second=bolts.find(b=>b.ashbyDisruptor),lure=getE(second.decoy);
 const restored=dist(second.pos,first.pos)===0&&second.age===first.age&&dist(flare.pos,lure.pos)===0&&lure.ownerEntity===huntShip('ashby');
 second.ttl=second.age+.001;updateProjectile(second,.01);const missed=p.mission.hunt.calledMiss&&p.mission.hunt.fieldCalls.missed;`);
 assert.ok(run('leftRail&&restored&&missed'));
});

test('the return fix and two gate approach orders follow the recovering pilot across a save',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.port=null;p.redMesaSurvey=1;p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.custodyCrossing),
  system:p.system,n:0,ashbyRevision:8,prisoner:true,slateReleased:true};
 startHomebound();spawnLocal();enterFlight();let h=homeboundState();
 let gate=laneRoutePort('gate:New York');flight.pos=V.add(gate.pos,[16000,0,0]);radio=null;
 updateCustodyCrossing(1);const silent=!h.onAir;updateCustodyCrossing(1);
 const opening=h.onAir==='relieve'&&!h.checkIn&&obj()===homeboundWing();
 for(let i=0;i<24;i++){updateRadio(20);updateCustodyCrossing(20)}
 const gateFix=assignmentText();
 const held=h.marked&&!h.checkIn&&!h.docking&&obj()===gate&&!h.spoken.includes('challenge');
 flight.pos=V.add(gate.pos,[15000,0,0]);updateCustodyCrossing(.1);
 const called=h.checkIn&&radio.homeward==='check'&&!h.docking;
 maneuver('dock',gate);flight.speed=132;flight.vel=[32,0,128];rememberHomebound();
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);enterFlight();resumeHomebound();
 h=homeboundState();gate=laneRoutePort('gate:New York');
 const resumed=getE(flight.auto)===gate&&flight.speed===132&&flight.vel[2]===128&&radio.homeward==='check';
 flight.pos=V.add(gate.pos,[2000,0,0]);updateCustodyCrossing(.1);
 const docking=h.docking&&obj()===gate&&homeboundOrders()[0].includes('Dock')&&!concordGateRestriction(gate);`);
 assert.match(run('gateFix'),/Objective .*Go To/);
 assert.match(run('assignmentText()'),/Dock \(F3\)/);
 for(const check of ['silent','opening','held','called','resumed','docking'])assert.ok(run(check),check);
});

test('Juniper custody retains the five-ring junction, the ten-ring naval lane and the player’s direction after an interruption',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';p.port=null;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(st=>st.kind==='custody'),ashbyRevision:9,system:p.system,n:0,prisoner:true};
 startHomebound();homeboundState().laneMarked=true;spawnLocal();enterFlight();
 let s=custodyState(),first=custodyLane(0,0),last=custodyLane(1,0),end=escortLaneExit(0),base=receivingShip();
 const layout=[first.gridRings.length,last.gridRings.length,dist(first.pos,end.pos),dist(last.pos,escortLaneExit(1).pos),dist(escortLaneExit(1).pos,base.pos)];
 flight.pos=custodyFort().pos.slice();
 for(let i=0;i<200;i++){updateRadio(1);updateCustodyEscort(1)}
 const noSkip=s.phase==='inbound'&&!world.some(e=>e.custodyRole);
 const relay=getE(first.gridRings[2]);flight.pos=relay.pos.slice();s.boarded=true;trackCustodyLane(s,0);
 const rejoined=escortLaneGoal(s,0)===relay&&coupledExit(relay,V.sub(first.pos,end.pos))===end;
 flight.pos=first.pos.slice();const wrong=exitCustodyLane(end);
 flight.pos=end.pos.slice();const released=exitCustodyLane(relay);s.wardExit=0;updateCustodyEscort(.1);
 const approach=s.phase==='contact'&&world.filter(e=>e.custodyRole).length===4&&!isHostile(custodyShip('pursuer0'));
 updateCustodyEscort(4.95);const waiting=!custodyShip('wing0');updateCustodyEscort(.1);
 const challenge=s.phase==='ambush'&&isHostile(custodyShip('pursuer0'))&&!!custodyShip('wing0')&&!custodyShip('wing1');
 for(let i=0;i<150&&s.scrambleAt==null;i++){updateRadio(.5);updateCustodyEscort(.5)}
 const clearance=radio.juniper==='launch'&&s.patrolCount===1;
 updateRadio(1);updateCustodyEscort(1);const five=s.patrolCount===5&&world.filter(e=>e.custodyAlly&&!e.dead).length===5;
 hurt(custodyShip('pursuer2'),1e5);const other=custodyShip('pursuer0');other.health=43;save();p=JSON.parse(JSON.stringify(p));spawnLocal(true);enterFlight();
 const restored=!custodyShip('pursuer2')&&custodyShip('pursuer0').health===43&&world.filter(e=>e.custodyAlly).length===5;
 delete p.slateSurvey;spawnLocal();const legacy=!custodyLane(1,0).gridRings&&dist(receivingShip().pos,base.pos)>10000;`);
 const [first,last,length,naval,gap]=run('layout');
 assert.equal(first,5);assert.equal(last,10);
 assert.ok(Math.abs(length-30000)<20&&Math.abs(naval-67500)<20&&gap>2750&&gap<2850);
 for(const flag of ['noSkip','rejoined','!wrong','released','approach','waiting','challenge','clearance','five','restored','legacy'])assert.ok(run(flag),flag);
});

test('Greyfin waits for the private call and restores the distress checkpoint with its screen',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();var s=sunwardFlight(),flag=returnShip('cruiser0');
 const tick=t=>{for(let i=0;i<t;i++){updateRadio(1);updateSunwardFlight(1)}};
 flight.pos=V.add(flag.pos,[0,10001,0]);tick(80);`);
 assert.equal(run('!!s.squadron.ward'),false);
 assert.equal(run('world.filter(e=>e.fleetScreen&&isFriendly(e)).length'),3);
 run(`flight.pos=V.add(flag.pos,[0,9999,0]);tick(70);flight.pos=V.add(flag.pos,[0,1001,0]);tick(2)`);
 assert.equal(run('s.phase'),'assembly');
 run(`flight.pos=V.add(flag.pos,[0,999,0]);tick(1)`);
 assert.equal(run('s.air'),'privateChannel');
 run(`hurt(returnShip('screen0'),1e5);maneuver('formation',flag);tick(65);
 var checkpoint=s.squadron.diversionPilot.pos.slice(),at=returnShip('screen1').pos.slice(),shieldAt=returnShip('screen1').shield;
 const stores=s.squadron.diversionPilot.stores.missiles;p.missiles=0;flight.pos=[0,0,0];
 hurt(returnShip('screen1'),1e5);hurt(flag,1e5);const flagshipHeld=!flag.dead&&flag.health===flag.maxHealth*.1;
 p.hull=0;mode='dead';respawn();s=sunwardFlight();flag=returnShip('cruiser0');`);
 assert.equal(run("flagshipHeld&&s.phase==='relief'&&dist(flight.pos,checkpoint)<.01&&p.missiles===stores"),true);
 assert.equal(run("!returnShip('screen0')&&dist(returnShip('screen1').pos,at)<.01&&returnShip('screen1').shield===shieldAt"),true);
 run(`maneuver('formation',flag);save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.equal(run("flight.autoMode==='formation'&&flight.auto===returnShip('cruiser0').id"),true);
});

test('Pale Reach launches the bomber wing sixty seconds after the flagship arrives',()=>{
 const run=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();var s=sunwardFlight(),port=defenseStation();s.phase='relief';s.calls=[];s.air=null;s.wait=0;
 flight.pos=V.add(port.pos,[0,2999,0]);updateSunwardFlight(.1);updateDefense(.1);
 var d=defenseState(),flag=returnShip('cruiser0');updateDefense(90);`);
 assert.equal(run("step().kind==='stationDefense'&&d.phase==='battle'&&defenseHostiles().length===12&&!d.bombers"),true);
 run(`flag.pos=V.add(port.pos,[0,2900,0]);updateDefense(59.9);`);
 assert.equal(run('!!d.bombers'),false);
 run(`updateDefense(.2);const bomber=defenseVessel('bomber0');`);
 assert.equal(run("defenseHostiles().filter(e=>e.bombRun).length===3&&dist(bomber.pos,passagePoint(-15637,0,51646))<.01"),true);
 run(`const oldHull=d.hull;defenseImpact(port,100);defenseImpact(port,100,true);`);
 assert.equal(run('oldHull-d.hull'),112);
});

test('Kade credits the spoken relief balance once, including across a saved transmission',()=>{
 for(const [lost,amount] of [[false,3000],[true,2000]]){
  const run=game(true);
  run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
  p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,advancePaid:3000,step:ClassicStory[2].steps.findIndex(st=>st.kind==='standDown')};
  spawnLocal();enterFlight();beginStriderFlight();var s=sunwardFlight(),d=defenseState();s.calls=[];d.phase='secured';if(${lost})d.lost.push('guard');
  buildStage(false);const initial=p.credits;
  for(let i=0;i<90&&!p.mission.balancePaid;i++){updateRadio(1);updateDefense(1)}
  const announced=s.air,atTransfer=p.credits;save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
  for(let i=0;i<100&&p.mission;i++){updateRadio(1);updateDefense(1)}`);
  assert.equal(run('announced'),lost?'transferLoss':'transferFull');
  assert.equal(run('atTransfer-initial'),amount);
  assert.equal(run('p.credits-atTransfer'),0);
  assert.equal(run('p.chapter'),3);
  assert.equal(run("['Liberty Navy','Liberty Security Force','Liberty Police, Inc.'].map(factionStanding).join(',')"),'91,95,75');
  assert.equal(run('p.storyWork.target-pilotWorth()'),7000);
  assert.equal(run("p.paleRepairs.ships.some(e=>e.paleRepairRole==='guard')"),!lost);
  run(`mountViewer=()=>{};var repairCraft=role=>world.find(e=>e.paleRepairRole===role),station=defenseStation();
  var kade=repairCraft('kade'),flag=repairCraft('cruiser0'),fix=passagePoint(-10125,0,48685);
  p.port=station.name;mode='station';var before=dist(flag.pos,fix);
  for(let i=0;i<1800&&!kade.docked;i++)updatePortDeparture(.5);
  save();var after=JSON.stringify(p);readStore=()=>JSON.parse(after);startPilot('classic');`);
  assert.equal(run("repairCraft('kade').docked&&repairCraft('kade').npcPort.phase==='docked'"),true);
  assert.equal(run("dist(repairCraft('cruiser0').pos,fix)<before||before<.1"),true);
  run(`for(let i=0;i<1000;i++)updatePortDeparture(1)`);
  assert.equal(run("repairCraft('kade').docked&&dist(repairCraft('cruiser0').pos,fix)<.1"),true);
 }
});

test('Golden Anchor keeps the inspected cut and loaded rack through reload, including with a full hold',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.riftSurvey=1;p.cargo.Food=holdSize();
 const index=ClassicStory[4].steps.findIndex(s=>s.quillRoom==='dig'),st=ClassicStory[4].steps[index];
 p.system=st.system;p.port=st.targetName;p.mission={source:'story',index:4,step:index,system:p.system,n:0,quillRevision:1,universityOffer:true};
 mountViewer=()=>{};spawnLocal();showExpeditionRoom();
 const advance=()=>expeditionRoomAction(({beacon:'shelf',fieldFootsteps:'walk',stone:'show',trenchLeave:'ramp'})[goldenCue()]||'next');
 Object.assign(counter,{heading:.88,spin:true,zoom:.79,tilt:.37});
 for(let i=0;i<40&&goldenCue()!=='panelCut';i++)advance();
 const still=!counter.spin&&Math.abs(counter.heading)<.1&&counter.zoom>1;
 expeditionRoomAction('trace');const locked=goldenCue()==='panelCut';
 expeditionRoomAction('light');startPilot('classic');const lamp=p.mission.goldenVisit.rakingLight&&!counter.spin;
 expeditionRoomAction('trace');
 const restored=counter.spin&&counter.heading===.88&&counter.zoom===.79&&counter.tilt===.37;
 for(let i=0;i<30&&goldenCue()!=='rackCall';i++)advance();
 expeditionRoomAction('next');const waiting=goldenCue()==='rackCall'&&!p.senetPanels;
 const capacity=load();expeditionRoomAction('stow');startPilot('classic');expeditionRoomAction('stow');
 const secured=p.senetPanels==='aboard'&&load()===capacity&&goldenCue()==='rackSeat';
 const notes=Object.values(p.notebook).filter(e=>e.id==='golden-anchor-panels');
 for(let i=0;i<8&&goldenCue()!=='rackRelease';i++)advance();expeditionRoomAction('board');startPilot('classic');const brief=p.mission.goldenVisit.briefing&&ui.innerHTML.includes('Survival');expeditionRoomAction('depart');`);
 for(const expr of ['locked','lamp','still','restored','waiting','secured','brief','notes.length===1','p.senetPrint&&!p.mission.goldenVisit&&mode==="approach"'])assert.ok(run(expr),expr);
});

test('Golden Anchor keeps both landing marks clear of equipment, with continuous dressed rock behind the laboratory',()=>{
 const run=game();
 const checks=run(`(()=>{
  const pad=Landmarks.goldenPad(),stone=Landmarks.goldenCutFace(),bench=Landmarks.goldenSurveyBench();
  const floor=(x,z)=>meshContact(pad,[x,12,z],[0,-1,0])?.distance;
  const resting=[-5,13].every(x=>Math.abs(floor(x,0)-12)<.002);
  const noHoles=[-25,-8,3,17,25].every(x=>[10,14,19,22].every(y=>{
    const rock=meshContact(stone,[x,y,27.58],[0,0,1]),steel=meshContact(pad,[x,y,27.58],[0,0,1]);
    return rock&&(!steel||rock.distance<steel.distance);
  }));
  const kettle=meshContact(bench,[-.87,2,-.10],[0,-1,0]),foot=meshContact(bench,[-1.19,-.2,-.66],[0,1,0]);
  const models=[0,6],hulls=models.map((model,i)=>({model,pos:[i?13:-5,2,895]}));
  p=newPilot('classic');const light=goldenShelfLight(895,0,hulls,[10,5,-10]);
  const sample=(x,z)=>light.pixels[Math.floor((z-light.z0)*light.density)*light.w+Math.floor((x-light.x0)*light.density)];
  const shaded=sample(-5,0)<sample(-5,-19),before=light.lamps.slice();
  goldenShelfLight(895,0,hulls,[-9,2,4]);
  return {resting,noHoles,kettle:kettle?.distance<.58,foot:Math.abs(foot?.distance-.20)<.002,
   shaded,moving:before.some((value,i)=>value!==light.lamps[i])};
 })()`);
 assert.ok(Object.values(checks).every(Boolean),JSON.stringify(checks));
});

test('a legacy excavation save retains its dialogue cursor',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=4;p.riftSurvey=1;
 const i=ClassicStory[4].steps.findIndex(s=>s.quillRoom==='dig'),st=ClassicStory[4].steps[i];
 p.system=st.system;p.port=st.targetName;p.mission={source:'story',index:4,step:i,system:p.system,n:0,universityOffer:true,quillLine:9};
 spawnLocal();showExpeditionRoom();`);
 assert.ok(run("!p.mission.goldenVisit&&expeditionLines('dig')[p.mission.quillLine]==='plate'"));
});

test('Golden Anchor evacuation restores the live fuse, assigned pursuit and replacement fighters',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.senetPanels='aboard';p.port='Sprague';p.system='Omega-3';
 const i=ClassicStory[4].steps.findIndex(st=>st.expedition==='ice');
 p.mission={source:'story',index:4,step:i,n:0,system:p.system,quillRevision:1,escapeCollar:true};
 spawnLocal();launch();finishApproach();const before=collarCameraActive()&&expeditionHostiles().length===0;
 updateExpedition(1.99);const intact=!p.digRingLost;updateExpedition(.02);
 const targets=expeditionHostiles().map(e=>e.collarPursuit);
 const fleet=targets.length===8&&targets.filter(t=>t==='pilot').length===4&&targets.filter(t=>t==='senet').length===2;
 const cam=flightCamera(.1);const visible=cam.eye.every(Number.isFinite);
 save();startPilot('classic');const restored=p.digRingLost&&collarCameraActive()&&expeditionHostiles().length===8;
 for(const role of ['senet','kade'])hurt(expeditionShip(role),100000,100000,'laser',false);
 const safe=['senet','kade'].every(role=>expeditionShip(role).health===expeditionShip(role).maxHealth*.1);
 for(const foe of expeditionHostiles())hurt(foe,100000,100000,'laser',false);
 updateExpedition(.1);const reserves=expeditionHostiles().length===5&&expeditionState().escapeCollar.wave===1;
 save();startPilot('classic');const same=expeditionHostiles().every(e=>e.expeditionRole.startsWith('reserve1-'));
 leaveFlightBroadcast();const released=!collarCameraActive();retryDigApproach();
 const reset=collarCameraActive()&&!p.digRingLost&&p.senetPanels==='aboard'&&expeditionHostiles().length===0;
 updateExpedition(12);const helm=!collarCameraActive()&&expeditionHostiles().length===8;`);
 for(const expr of ['before','intact','fleet','visible','restored','safe','reserves','same','released','reset','helm'])assert.ok(run(expr),expr);
});

test('Wick backs onto its surveyed apron and keeps its hoist solid on the drifting gallery',()=>{
 const run=game();const state=run(`(()=>{
   const port={name:'Wick Sound Survey Station',kind:'station',wick:true,pos:[60,-40,85],r:74,scale:29,yaw:.43,pitch:.08,roll:-.12};
   const pose=wickDeckPose(port),frame=berthFrame(port),rotation=V.basis(port.yaw,port.pitch,port.roll);
   const craft={pos:V.add(frame.exit,V.mul(frame.basis[0],12)),vel:[0,0,0],direction:V.basis()};
   const route=dockingRoute(port,craft);
   const landing=dockingRoutePose(route,route.duration),facing=dockingAttitude(route,route.duration,1,.2,0);
   let hits=0,previous=dockingRoutePose(route,0).pos;
   for(let n=1;n<=48;n++){
     const t=route.duration*n/48,where=dockingRoutePose(route,t).pos,basis=dockingAttitude(route,t,1,.2,0).basis;
     if(dist(previous,where)>.01){
       const h=sweepHullMesh(shipMesh(ship().model),previous,where,basis,pilotHullScale,Landmarks.wickSurvey(),port.pos,rotation,48);
       if(h)hits++;
     }
     previous=where;
   }
   const piece={wickPart:1,pos:[-54,120,-43],yaw:-1.2,pitch:.28,roll:.55,scale:48,kind:'wreck'};
   function beam(e){
     const b=V.basis(e.yaw,e.pitch,e.roll),from=mountToWorld([1.09-20/48,-.0325+7/48,.92+17/48],e.pos,b,48);
     return weaponRayContact(from,V.mul(b[1],-1),e,10)?.distance;
   }
   const atPort=beam(port),onPiece=beam(piece);
   const lamps=[],r={mesh(){},glow(...args){lamps.push(args)}};
   p.mission={};drawWickSurvey(port,r,rotation,0);
   const green=lamps.length===2&&lamps.every(l=>l[1]==='#66ffb5');lamps.length=0;
   p.mission={wickPrint:true};drawWickSurvey(port,r,rotation,0);const on=lamps.length;
   drawWickSurvey(piece,r,rotation,0);drawWickSurvey(port,r,rotation,Math.PI/5);
   return {hits,atPort,onPiece,on,green,sealed:lamps.every(l=>l[1]!=='#66ffb5'),total:lamps.length,aim:V.dot(facing.basis[2],pose.basis[2]),
     fix:dist(navigationPoint(port),frame.exit),land:dist(landing.pos,pose.pos),near:inInteractionRange(port,craft.pos),off:inInteractionRange(port,port.pos)};
 })()`);
 assert.equal(state.hits,0,JSON.stringify(state));assert.ok(state.near&&!state.off);
 assert.ok(state.fix<1e-6&&state.land<1e-6&&state.aim>.99999,JSON.stringify(state));
 assert.ok(state.atPort>1&&state.atPort<1.3&&Math.abs(state.atPort-state.onPiece)<1e-6,JSON.stringify(state));
 assert.ok(state.green&&state.sealed);assert.equal(state.on,4);assert.equal(state.total,6);
});

test('Wick pressure shell stays solid beside and above the lane and clears every player hull',()=>{
 const run=game();
 const check=run(`(()=>{
   const port={name:'Wick Sound Survey Station',kind:'station',wick:true,pos:[70,200,-120],r:74,scale:29,yaw:-.09,pitch:.32,roll:.27};
   const rotation=V.basis(port.yaw,port.pitch,port.roll),station=Landmarks.wickSurvey();
   const blocked=[],visited=new Set();
   for(const [i,s] of U.ships.entries()){
     if(visited.has(s.model))continue;
     visited.add(s.model);p.ship=i;
     const frame=berthFrame(port);
     if(sweepHullMesh(shipMesh(s.model),frame.inside,frame.exit,frame.basis,pilotHullScale,station,port.pos,rotation,48))blocked.push(s.name);
   }
   const roofAndSides=[rotation[1],rotation[0],V.mul(rotation[0],-1)].map(dir=>
     weaponRayContact(wickGalleryPoint(port,[1.09,-.0325+7/48,.92]),dir,port,40)?.distance);
   const darkroom=wickGalleryPoint(port,[1.08,.26,.316]);
   const sky=weaponRayContact(darkroom,rotation[2],port,75);
   return {blocked,roofAndSides,clearView:!sky};
 })()`);
 assert.equal(check.blocked.length,0,check.blocked.join(', '));
 assert.ok(check.clearView,JSON.stringify(check));
 // Rays start seven metres above the landing surface. The lower edge
 // of the central roof crossbeam is 11.66 m up, the ribs 27.63 m out.
 assert.ok(check.roofAndSides.every((d,i)=>Math.abs(d-(i?27.63:4.66))<.01),JSON.stringify(check));
});

test('Wick Sound returns the field print and perimeter contacts to the launch deck after reload',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Omega-3';p.port='Wick Sound Survey Station';p.senetPanels='aboard';
 const i=ClassicStory[4].steps.findIndex(s=>s.quillRoom==='darkroom');
 p.mission={source:'story',index:4,step:i,n:0,system:p.system,quillRevision:1,escapeCollar:true};
 spawnLocal();showExpeditionRoom();const bench=!!p.mission.wickVisit&&ui.innerHTML.includes('wick-print');
 wickSceneAction('next');const requiresPrint=p.mission.quillLine===0;
 for(const action of ['print','next','next','next','window'])wickSceneAction(action);
 startPilot('classic');const glass=p.mission.quillLine===5&&lastPortTab==='expedition';
 wickSceneAction('next');wickSceneAction('next');wickSceneAction('receive');startPilot('classic');
 const alarm=p.mission.wickVisit.alarm&&world.filter(e=>e.wickPicket!=null).length===7;
 const contacts=world.filter(e=>e.wickPicket!=null).map(e=>[e.wickPicket,e.pos.slice()]);
 wickSceneAction('next');wickSceneAction('deck');startPilot('classic');
 const sameTracks=contacts.every(([i,pos])=>dist(world.find(e=>e.wickPicket===i).pos,pos)<.001);
 const deck=lastPortTab==='wickDeck'&&p.mission.wickPrint&&expeditionHostiles().length===7;
 launch();finishApproach();const sortie=mode==='flight'&&expeditionHostiles().length===7;
 p.mission={escapeCollar:true,quillLine:3};const legacy=!beginWickVisit()&&!p.mission.wickVisit;`);
 for(const key of ['bench','requiresPrint','glass','alarm','sameTracks','deck','sortie','legacy'])assert.ok(run(key),key);
});

test('surveyed Rift stellar atmosphere warns before its lethal boundary and diverts autopilot',()=>{
 const run=game();
 run(`p.system='Omega-3';p.riftSurvey=true;spawnLocal();world=[];
 delete p.riftStellarSurvey;p.loc={pos:[100,0,0]};spawnLocal(true);const migrated=dist(flight.pos,riftSun.pos)>8000;
 spawnLocal(true);const exact=dist(flight.pos,p.loc.pos)===0;world=[];
 const edge=environmentAt([7800,0,0]),outside=environmentAt([8001,0,0]);
 flight.pos=[8400,0,0];flight.speed=120;const dest={pos:[-15000,0,0]};
 const detour=autopilotObstacle(dest,flight);const miss=segmentGap(flight.pos,detour,riftSun.pos);
 flight.pos=[6999,0,0];updateEnvironment(.2);const lethal=mode==='dead';
 p.riftSurvey=false;setupEnvironment();const old=environmentAt([4000,0,0]);`);
 assert.ok(run("edge.labels.some(s=>s.includes('stellar atmosphere'))&&!edge.stellarDamage&&!outside.labels.some(s=>s.includes('stellar'))"));
 assert.ok(run('migrated&&exact&&miss>=riftSun.atmosphere&&lethal&&!old.stellarDamage'));
});

test('Wick Sound assault keeps its ten-second fuse, sealed berth, attackers and launch retry across saves',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Omega-3';p.port='Wick Sound Survey Station';p.senetPanels='aboard';
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='breakout'),n:0,system:p.system,quillRevision:1,wickPrint:true};
 spawnLocal();launch();finishApproach();
 const checkpoint=!!expeditionState().wickCheckpoint&&wickBreakupCameraActive();
 const shut=!checkDocking(laneRoutePort('Wick Sound Survey Station'));
 updateExpedition(2);const vents=expeditionState().wickAssault.cue===2&&!p.wickDestroyed;
 save();startPilot('classic');updateExpedition(2.83);const restored=expeditionState().wickAssault.cue===4;
 updateExpedition(.02);const doors=expeditionState().wickAssault.cue===6;
 leaveFlightBroadcast();const helm=!wickBreakupCameraActive();
 const assigned=()=>expeditionHostiles().filter(e=>!wickAssaultTarget(e)).length;
 prefs.difficulty='Pilot';const two=assigned()===2;prefs.difficulty='Ace';const three=assigned()===3;
 hurt(expeditionShip('fighter0'),1e6);const replaced=assigned()===3;
 hurt(expeditionShip('senet'),1e6);const survived=expeditionShip('senet').health===80;
 updateExpedition(5.14);const lastFlash=!p.wickDestroyed&&expeditionState().wickAssault.cue===17;
 updateExpedition(.02);const fractured=p.wickDestroyed&&world.filter(e=>e.wickPart!=null).length===3;
 save();startPilot('classic');const gone=world.filter(e=>e.wickPart!=null).length===3&&expeditionHostiles().length===6;
 respawn();const fresh=!p.wickDestroyed&&expeditionState().wickAssault.cue===0&&expeditionHostiles().length===7&&p.senetPanels==='aboard';`);
 for(const k of ['checkpoint','shut','vents','restored','doors','helm','two','three','replaced','survived','lastFlash','fractured','gone','fresh'])assert.ok(run(k),k);
});

test('Wick clearances use the 2.5 km mouth, surveyed return relay and two-second cloak hold',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=4;p.system='Omega-3';p.port=null;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='breakout'),n:0,system:p.system,quillRevision:1,wickPrint:true};
 spawnLocal();const s=expeditionState();s.phase='hole';s.wickAssault={cue:17,calls:[],heard:['back'],formation:true};p.wickDestroyed=true;p.mission.wickPassage=true;
 const h=expeditionPortal('hole','Cambridge');flight.pos=V.add(h.pos,[2501,0,0]);updateExpedition(.1);const closed=!expeditionCrossing(h);
 flight.pos=V.add(h.pos,[2499,0,0]);updateExpedition(.1);const open=expeditionCrossing(h)&&s.wickAssault.clearanceRange===2499;
 finishExpeditionLeg();arrive('Cambridge',{e:h,previous:'Omega-3',axis:[0,0,1]});
 const r=expeditionState().wickReturn,ring=wickReturnRing();
 const arrival=dist(flight.pos,[67162,78,-49450])<.001&&dist(ring.pos,[77096,0,-16835])<.001&&r.calls.includes('wickFirst')&&!expeditionCrossing(expeditionPortal('hole','Omega-3'));
 r.calls=[];updateExpedition(2.9);const quiet=!r.calls.length;updateExpedition(.11);const radioStarted=r.calls.includes('wickAcross');
 r.calls=[];r.heard.push('wickLead','wickOrigin');flight.pos=V.add(ring.pos,[0,0,22001]);updateExpedition(.1);
 const outside=!expeditionShip('defector0');flight.pos=V.add(ring.pos,[0,0,21999]);updateExpedition(.1);
 const lead=expeditionShip('defector0'),hidden=lead.cloak===1&&!sensorVisible(lead)&&!isFriendly(lead)&&Math.abs(dist(flight.pos,lead.pos)-500)<.01;
 updateExpedition(1.99);const held=expeditionState().phase==='decloak';updateExpedition(.02);moveExpedition(lead,.1);
 updateExpedition(.55);moveExpedition(lead,.55);
 const revealing=lead.cloak>0&&lead.cloak<1&&vollHailCameraActive()&&flightCamera(.1).eye.every(Number.isFinite);
 const rays=[];drawPhasingShip(lead,{cache:new Map(),beam(){},mesh:(...a)=>rays.push(a),glow(){}},V.basis());
 const mesh=rays[0][1],cut=rays[0][9],bounds=contactTree(mesh);
 const clipped=bounds.lo[2]<cut&&cut<bounds.hi[2];
 r.heard.push('defect');hurt(lead,1e6,1e6,'laser',false);const friendly=isFriendly(lead)&&lead.health===lead.maxHealth*.1;leaveFlightBroadcast();const skipped=!vollHailCameraActive();`);
 for(const k of ['closed','open','arrival','quiet','radioStarted','outside','hidden','held','revealing','clipped','friendly','skipped'])assert.ok(run(k),k);
});

test('Margravine’s twelve-kilometre checkpoint restores the approach, five escorts and four allies',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Cambridge';p.port=null;p.senetPanels='aboard';
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='defectors'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();const s=expeditionState();s.margravineSurvey=true;expeditionPhase('guide');
 const flag=expeditionShip('flag'),screen=expeditionHostiles().filter(e=>e.margravineGuard);
 const fixed=dist(flag.pos,margravineFix)===0&&screen.length===5&&dist(screen[0].pos,margravineScreen)===0;
 flight.pos=V.add(flag.pos,[12001,0,0]);updateExpedition(.01);const outside=!s.margravineCheckpoint;
 flight.pos=V.add(flag.pos,[11999,0,0]);updateExpedition(.01);const captured=!!s.margravineCheckpoint;
 hurt(expeditionShip('fighter0'),1e6);p.senetPanels=null;save();startPilot('classic');const resumed=expeditionHostiles().length===5;
 takeHit(1e6,'laser',1e6);const lost=mode==='dead';respawn();
 const reset=mode==='flight'&&p.senetPanels==='aboard'&&expeditionState().margravineRetry&&expeditionHostiles().length===6;
 const staged=dist(flight.pos,[67434,74,-45322])===0&&dist(expeditionShip('kade').pos,[64523,-140,-49422])===0&&dist(expeditionShip('senet').pos,[64316,-136,-49240])===0;
 const simple=!JSON.stringify(expeditionState().margravineCheckpoint).includes('margravineCheckpoint');`);
 for(const k of ['fixed','outside','captured','resumed','lost','reset','staged','simple'])assert.ok(run(k),k);
});

test('Margravine challenge follows range, radio and Voll’s hull before the second wing takes over',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Cambridge';p.port=null;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='defectors'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();let s=expeditionState();s.margravineSurvey=true;expeditionPhase('guide');
 flight.pos=V.add(margravineFix,[9501,0,0]);updateExpedition(5);const outside=s.phase==='guide'&&s.margravineRun.calls.includes('margravinePlan');
 flight.pos=V.add(margravineFix,[9499,0,0]);updateExpedition(.01);const crossing=s.phase==='intercept'&&s.margravineRun.contactRange===9499;
 let run=s.margravineRun;run.heard=['margravinePlan','margravineVeil','margravineContact','ambush'];run.calls=[];radio=null;updateExpedition(.01);
 const lead=expeditionShip('defector0');s.age=run.runAt+8.9;lead.pos=V.add(margravineFix,[1201,0,0]);moveExpedition(lead,0);const hiddenLater=!margravineChaseActive()&&!lead.cloak;
 s.age=run.runAt+10.2;moveExpedition(lead,0);updateExpedition(.01);const hidden=lead.cloak===1&&margravineChaseActive()&&run.nearAt==null;
 lead.pos=V.add(margravineFix,[1199,0,0]);updateExpedition(.01);const close=run.nearAt===s.age;
 updateExpedition(1.9);const stillHidden=!run.revealed;updateExpedition(.11);const shown=run.revealed&&dist(flight.pos,[60693,25,-57100])===0;
 run.heard.push('margravineDemand','margravineEngage','margravineAlarm');run.calls=[];s.age=run.runAt+30;updateExpedition(.01);
 const attack=s.phase==='attack';const flag=expeditionShip('flag');hurt(flag,1e7,1e7,'explosive',false);
 const held=!flag.dead&&flag.health===1;s.salvo={test:{hit:true}};run.heard.push('margravineMayday');updateExpedition(.1);
 const fuse=run.fuseAt!=null&&expeditionHostiles().length===1;updateExpedition(6);save();startPilot('classic');s=expeditionState();run=s.margravineRun;
 const restored=run.fuseAt!=null&&expeditionHostiles().length===1&&s.age-run.fuseAt>=6;
 const pieces=[];visitMargravineSections(expeditionShip('flag'),8,(key,build,pos)=>pieces.push({key,points:build().p.length,pos}));
 const hullParts=pieces.length===5&&new Set(pieces.map(x=>x.points)).size>=4&&pieces.every(x=>x.points>0)&&dist(pieces[1].pos,pieces[0].pos)>20;
 s.age=run.fuseAt+20.98;updateExpedition(.01);const waiting=!!expeditionShip('flag');updateExpedition(.02);
 const relief=expeditionHostiles();const second=s.phase==='battle'&&relief.length===5&&relief.every(e=>e.margravineRelief)&&Math.abs(dist(run.secondWing,flight.pos)-2000)<.01;
 const attackers=relief.filter(e=>!expeditionVictim(e)).length;const kade=expeditionShip('kade');
 flight.pos=V.add(kade.pos,[3001,0,0]);updateExpedition(.01);const warning=run.calls.includes('margravineRange');
 hurt(relief[0],1e6,1e6,'laser',false);save();startPilot('classic');
 const preserved=expeditionHostiles().length===4&&!expeditionShip('flag');`);
 for(const name of ['outside','crossing','hiddenLater','hidden','close','stillHidden','shown','attack','held','fuse','restored','hullParts','waiting','second','warning','preserved'])assert.ok(run(name),name);
 assert.equal(run('attackers'),2);
});

test('Greyhaven releases two friendly pilots and clears the inbound lane or direct orbit at the surveyed distances',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Leeds';p.port=null;p.greyhavenSurvey=true;p.senetPanels='aboard';
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='homeward'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();let home=expeditionState();
 const finish=e=>[vollWingSlot(e),skinFor(e),String(npcHullFinish(e))].join('/');
 const inbound=[0,1].map(i=>finish(expeditionShip('defector'+i)));
 home.homeFlight.heard.push('homeThanks','homeFarewell','surrender','homeLane','homeAsk','homeTobin');
 flight.pos=V.add(greyhavenHomeApproach,[3001,0,0]);updateExpedition(.01);
 const waiting=!home.homeFlight.calls.includes('homeBoard')&&!expeditionEntrance();
 const released=world.filter(e=>e.greyhavenSurrender!=null);
 const peaceful=released.length===2&&released.every(e=>isFriendly(e)&&!isHostile(e));
 const pilotFix=released[0].pos.slice();moveGreyhavenWing(released[0],.2);save();startPilot('classic');home=expeditionState();
 const resumed=world.filter(e=>e.greyhavenSurrender!=null);const separate=resumed.length===2&&!expeditionShip('defector0')&&dist(resumed[0].pos,pilotFix)>0;
 const sameShips=resumed.every((e,i)=>finish(e)===inbound[i]&&skinFor(e)==='#72765a'&&vollWingSlot(e)===i&&!e.hiddenDefector);
 flight.pos=V.add(greyhavenHomeApproach,[2999,0,0]);updateExpedition(.01);const clearance=home.homeFlight.calls.includes('homeBoard');
 home.homeFlight.heard.push('homeBoard');updateExpedition(.01);const gate=expeditionEntrance()?.gridIndex===2;
 const landing=laneRoutePort('Leeds').landingRing;flight.pos=V.add(landing,[4001,0,0]);updateExpedition(.01);const outer=home.phase==='start';
 flight.pos=V.add(landing,[3999,0,0]);updateExpedition(.01);const inner=home.phase==='orbit'&&home.homeFlight.calls.includes('homeMeet');
 home.homeFlight.heard.push('homeMeet');updateExpedition(.01);const destination=step().quillRoom==='shop'&&p.senetPanels==='aboard';`);
 for(const name of ['waiting','peaceful','separate','sameShips','clearance','gate','outer','inner','destination'])assert.ok(run(name),name);
});

test('Tobin keeps the excavation rack aboard until signed and resumes the workshop conversation after reload',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system=p.port='Leeds';p.senetPanels='aboard';p.greyhavenSurvey=true;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),n:0,system:p.system,quillRevision:1,wickPassage:true,quillLine:2};
 mountViewer=()=>{counter.view=null};showExpeditionRoom();const legacy=!p.mission.shopVisit&&expeditionLines('shop').length===5;
 delete p.mission.quillLine;showExpeditionRoom();const count=expeditionLines('shop').length;
 for(let i=0;i<tobinHomeLines.indexOf('shopRack');i++)expeditionRoomAction('next');
 updateTobinHome(200);expeditionRoomAction('next');const held=tobinHomeLines[p.mission.quillLine]==='shopRack'&&p.senetPanels==='aboard';
 save();startPilot('classic');const restored=lastPortTab==='expedition'&&tobinHomeLines[p.mission.quillLine]==='shopRack';
 expeditionRoomAction('receipt');const signed=p.senetPanels==='delivered';save();startPilot('classic');
 const onward=tobinHomeLines[p.mission.quillLine]==='notes';
 while(p.mission?.shopVisit)expeditionRoomAction('next');
 const home=p.senetSheltered&&p.chapter===5&&p.rank>=10&&p.rep['Bounty Hunters Guild']===-70&&p.rep['Bretonia Police']===0&&p.rep['Liberty Navy']===-90;`);
 assert.equal(run('count'),21);
 for(const name of ['legacy','held','restored','signed','onward','home'])assert.ok(run(name),name);
});

test('Senet turns from her chest and eyes and puts both hands on the cart before the wheels travel',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,senetPanels:'aboard'});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),n:0,system:p.system,wickPassage:true};
 spawnLocal();showExpeditionRoom();for(let i=0;i<tobinHomeLines.indexOf('shopTease');i++)expeditionRoomAction('next');
 let chest,shirtPoint,headFrame,eyes,cart,role='',grips={};
 renderer.mesh=(key,build,pos,scale,axes,material)=>{
  if(key.startsWith('arrival uniform '))role=key.slice('arrival uniform '.length);
  if(key==='arrival uniform senet'){chest=axes[2];shirtPoint=mountToWorld([0,1.22,0],pos,axes,scale[1])}
  if(key==='arrival head senet'){headFrame=axes;eyes=material.eyes||[0,0]}
  if(key==='Greyhaven panel cart')cart=pos.slice();
  if(role==='senet'&&key.startsWith('tool grip ')){
   const side=Number(key.split(' ').at(-1));grips[side]=mountToWorld([0,-.035,.09],pos,axes,scale);
  }
 };
 const visit=p.mission.shopVisit,yaw=axis=>Math.atan2(axis[0],axis[2]);
 const pose=()=>({frame:headFrame,pupils:eyes});
 const angularStep=(a,b)=>Math.acos(clamp((a.frame.reduce((sum,axis,i)=>sum+V.dot(axis,b.frame[i]),0)-1)/2,-1,1));
 const pupilStep=(a,b)=>Math.hypot(a.pupils[0]-b.pupils[0],a.pupils[1]-b.pupils[1]);
 updateTobinHome(1/24);const waiting=pose();expeditionRoomAction('next');const entry=pose();
 let ext=0,eyeLead=0,previous=entry,maxStep=0,moving=0;const chestTrace=[];
 for(let i=0;i<72;i++){
  updateTobinHome(1/24);const current=pose();
  ext=Math.max(ext,Math.abs(normAngle(yaw(current.frame[2])-yaw(chest))));eyeLead=Math.max(eyeLead,Math.abs(eyes[0]));
  const step=angularStep(previous,current);maxStep=Math.max(maxStep,step);if(step>.02)moving++;
  previous=current;chestTrace.push(yaw(chest));
 }
 const view=V.sub(renderer.cam.eye,shirtPoint);view[1]=0;
 const shirtFacing=V.dot(V.unit([chest[0],0,chest[2]]),V.unit(view));
 const parked=cart.slice(),held=pose();expeditionRoomAction('next');const exit=pose();
 let early=0,contact=0,seen=0;
 for(let i=1;i<99;i++){
  visit.walk=i/100;renderTobinHome(0);
  if(visit.walk<=.23)early=Math.max(early,dist(cart,parked));
  if(visit.walk>=.23)for(const side of [-1,1])if(grips[side]){
   contact=Math.max(contact,dist(grips[side],V.add(cart,[-.36,1.02,-side*.127])));seen++;
  }
 }`);
 for(const [before,after] of [['waiting','entry'],['held','exit']]){
  const [head,pupils]=run(`[angularStep(${before},${after}),pupilStep(${before},${after})]`);
  assert.ok(head<.015&&pupils<.015,`${after} changed head or pupil orientation by ${head}, ${pupils} radians`);
 }
 assert.ok(run("maxStep<.14&&moving>18&&Math.abs(chestTrace.at(-1)-chestTrace[0])>.15"),run('[maxStep,moving].join()'));
 assert.ok(run("Math.abs(shirtFacing)<.18"),"the camera should see the front and rear straps around the near sleeve");
 assert.ok(run("ext<=1.07&&ext>.7&&eyeLead>.20"),run('[ext,eyeLead].join()'));
 assert.ok(run("early<.00001&&cart[0]-parked[0]>1.1&&seen>145&&contact<.008"),run('[early,seen,contact].join()'));
});

test('Senet writes the saved custody signature with the pencil held between her fingers',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,senetPanels:'aboard'});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();showExpeditionRoom();
 for(let i=0;i<tobinHomeLines.indexOf('shopRack');i++){updateTobinHome(2.8);expeditionRoomAction('next')}
 const visit=p.mission.shopVisit;let role='',grip,tip,actual,ink=0,miss=0,onPaper=0;
 renderer.mesh=(key,build,at,size,axes)=>{
   if(typeof key!=='string')return;
   if(key.startsWith('arrival uniform '))role=key.slice(16);
   if(key==='Lantern tally pencil'){tip=at;grip=mountToWorld([0,.044,0],at,axes,size)}
   if(key==='ledger writing hand 1'&&role==='senet')actual=mountToWorld([-.031,-.037,.117],at,axes,size);
   if(key==='Senet pencil stroke')ink++;
 };
 updateTobinHome(4);const poised=visit.walk===1&&visit.aisle===1&&visit.rackSlide===1&&visit.signature===0&&p.senetPanels==='aboard'&&tip[1]>rackDocketAt[1]+.04;
 counter.heading=.75;counter.zoom=1.5;counter.tilt=.56;updateTobinHome(.02);save();startPilot('classic');
 const rotated=p.mission.shopVisit.heading===.75&&counter.zoom===1.5&&counter.tilt===.56;
 expeditionRoomAction('receipt');let restoredStroke=false,last=0,backtrack=false;
 for(let i=0;i<135;i++){
   const v=p.mission.shopVisit;ink=0;renderTobinHome(.02);
   if(v.penTravel<3.72)miss=Math.max(miss,dist(actual,grip));
   if(v.signature>0&&v.signature<1){onPaper++;miss=Math.max(miss,dist(tip,senetSignature(v.signature)))}
   if(v.signature<last)backtrack=true;last=v.signature;
   if(i===48){save();startPilot('classic');restoredStroke=p.mission.shopVisit.signature===last&&last>0&&last<1}
 }
 const marks=ink;renderTobinHome(.45);const complete=p.mission.shopVisit.signature===1&&marks===13;
 const stowed=tip[1]<rackDocketAt[1]+.011&&p.senetPanels==='delivered';
 `);
 for(const k of ['poised','rotated','restoredStroke','complete','stowed'])assert.ok(run(k),k);
 assert.ok(run('miss')<.001);assert.ok(run('onPaper')>60);assert.equal(run('backtrack'),false);
});

test('Hollis dispatch keeps the launch clearance for twelve seconds and plots the known route after Kade signs off',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,senetSheltered:true,system:'Leeds',port:'Leeds',knownPassages:{},visited:['Leeds']});spawnLocal();finishLaunch();
 const port=laneRoutePort('Leeds');updateWagerCall(11.9);const waiting=!p.hollisCalled&&!checkDocking(port)&&!p.wagerCourse;
 save();startPilot('classic');updateWagerCall(.11);const calling=p.hollisCalled&&radio?.flightOrder==='summons'&&!p.wagerCourse;
 radio.time=0;updateWagerCall(.01);const plotted=p.wagerCourse&&checkDocking(laneRoutePort('Leeds'))&&routeEnd==='Dublin'&&getE(objectiveId)===routeTarget();
 const itinerary=p.wagerPath.join('/'),secret=knownPassage('Leeds','Dublin');save();startPilot('classic');const restored=p.wagerCourse&&!p.wagerDispatch&&routeTarget()===getE(objectiveId);`);
 for(const key of ['waiting','calling','plotted','restored'])assert.ok(run(key),key);
 assert.equal(run('itinerary'),'Leeds/New London/Dublin');assert.equal(run('secret'),false);
});

test('a pilot who qualifies in space gets the Wager course with the call, including a previously discovered shortcut',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,senetSheltered:true,system:'Leeds',port:null,knownPassages:{[passageKey('Leeds','Dublin')]:true}});
 spawnLocal();enterFlight();p.storyWork={chapter:5,target:pilotWorth()};pilotRank();updateWagerCall(.01);
 const immediate=p.hollisCalled&&p.wagerCourse&&!holdWagerCall(laneRoutePort('Leeds'))&&radio.flightOrder==='summons';
 const itinerary=p.wagerPath.join('/');radio.time=0;updateWagerCall(.01);
 const finished=!p.wagerDispatch;delete p.wagerCourse;prepareWagerCall(false);const migrated=p.wagerCourse&&!p.wagerDispatch;`);
 for(const key of ['immediate','finished','migrated'])assert.ok(run(key),key);
 assert.equal(run('itinerary'),'Leeds/Dublin');
});

test('Greenwater directions from Edinburgh use the fourteen-ring inbound lane and resume the ride',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,senetSheltered:true,greyhavenSurvey:true,system:'Edinburgh',port:null,knownPassages:{}});
 spawnLocal();enterFlight();plotWagerCourse();arrive('Leeds');const entry=wagerApproachLane();
 const source=entry.gridRings.length===14&&dist(entry.pos,[-86963,0,31867])<.01;
 flight.pos=entry.pos.slice();transitStart(entry);updateTransit(.9);const at=flight.pos.slice(),age=transit.age;
 save();startPilot('classic');const restored=transit.e===wagerApproachLane()&&transit.age===age&&dist(flight.pos,at)<.01;
 updateTransit(transit.duration+1);const next=wagerApproachLane().laneRoute==='Leeds → gate:New London'&&!p.wagerRide;`);
 for(const key of ['source','restored','next'])assert.ok(run(key),key);
});

test('the Wager renders the same cleaved ore mesh used for collisions and arms its platforms only on the closing turns',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null});
 p.mission={source:'story',index:5,system:'Dublin',step:ClassicStory[5].steps.findIndex(st=>st.kind==='wagerRace'),n:0};spawnLocal();enterFlight();
 const rock=world.find(e=>e.wagerTailings),platform=world.find(e=>e.wagerPlatform!=null),race=wagerState(),sector=asteroidMesh(rock);
 const meshes=[];drawContact(rock,{mesh:(key,make)=>meshes.push(make())},{eye:V.add(rock.pos,[0,0,200])},1);
 const solid=meshes[0]===sector&&sector.p.length>Models.rock(rock.model+11).p.length;
 const ray=orientedMeshContact(sector,rock.pos,asteroidBasis(rock),rock.scale,V.add(rock.pos,[0,0,-250]),[0,0,1]);
 const struck=ray?.distance>0;
 race.phase='lap';race.passed=15;flight.pos=V.add(platform.pos,[0,0,80]);const quiet=isFriendly(platform)&&!isHostile(platform);
 fireWagerPlatform(platform,2);const held=bolts.length===0;race.passed++;const alarm=isHostile(platform)&&!isFriendly(platform);
 fireWagerPlatform(platform,2);const fired=bolts.some(b=>b.source===platform.id);
 race.phase='won';const cease=isFriendly(platform)&&!isHostile(platform);`);
 for(const key of ['solid','struck','quiet','held','alarm','fired','cease'])assert.ok(run(key),key);
});

test('Drift-31 keeps its working coils, unfinished frames and planetary landing approach distinct',()=>{
 const run=game();
 run("p.system='Tau-31';spawnLocal();const planet=laneRoutePort('Harris'),home=laneRoutePort('gate:Leeds');");
 assert.equal(run("planet.r===35000&&dist(berthFrame(planet).mouth,[-33884,0,-170])<.01"),true);
 assert.equal(run("dist(home.pos,[-33077,0,35201])"),0);
 assert.equal(run("cedarLanes.map(l=>escapeLane(l.from+' → '+l.to).gridRings.length).join()"),'7,5,4');
 assert.equal(run("world.filter(e=>e.constructionFrame&&!e.mate&&e.kind==='waypoint').length"),9);
 assert.equal(run("world.filter(e=>e.channelLamp).length"),11);
 assert.ok(run("world.filter(e=>e.constructionFrame).every(e=>dist(navigationPoint(e),e.pos)>e.r+80)"));
 assert.equal(run("world.filter(e=>e.ice).length>40&&environmentAt([17000,0,7000]).crystals>0&&!environmentAt([0,0,0]).crystals"),true);
 assert.equal(run("dist(gridRing([krellLanes.iceRun[1],0]).pos,[16236,0,10733])"),0);
 run("delete p.cedarSurvey;spawnLocal(true)");
 assert.equal(run("dist(laneRoutePort('Holman Outpost').pos,[-3500,500,-3400])"),0);
 assert.equal(run("world.some(e=>e.constructionFrame)"),false);
});

test('Cedar waits for its calls, conceals both flanks and remembers the convoy at the unfinished lane',()=>{
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-31',chapter:6,port:null,mission:{source:'story',step:2,index:6,n:0,system:'Tau-31',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.cedarFlight;
 const hidden=expeditionHostiles().length===8&&expeditionHostiles().every(e=>!sensorVisible(e)&&!isHostile(e));
 const hp=expeditionShip('wall').health;hurt(expeditionShip('wall'),10000);const immune=expeditionShip('wall').health===hp;
 const held=krellLane()===null;
 r.heard.push('cedarLane');updateCedarFlight(s,0);const first=krellLane()===gridRing([krellLanes.iceRun[0],0]);
 krellPhase('approach');r.pumpWatch=r.outbound=true;flight.pos=V.add(cedarFlagFix,[4501,0,0]);updateCedarFlight(s,1);
 function continueCedar(){
  const fix=krellObjective().name;
  maneuver('goto',krellObjective());flight.cruise=true;flight.throttle=.82;flight.vel=[11,12,13];
  save();startPilot('classic');s=expeditionState();r=s.cedarFlight;
  if(getE(flight.auto)?.name!==fix||flight.autoMode!=='goto'||!flight.cruise||flight.throttle!==.82||flight.vel[2]!==13)
   throw Error('Lost helm at '+fix);
  manualFlight();
 }
 continueCedar();
 const outside=r.hailAge==null;flight.pos=V.add(cedarFlagFix,[4499,0,0]);updateCedarFlight(s,.5);
 flight.pos=V.add(cedarFlagFix,[2900,0,0]);updateCedarFlight(s,2);const waited=!r.revealed;
 save();startPilot('classic');s=expeditionState();r=s.cedarFlight;flight.pos=V.add(cedarFlagFix,[3001,0,0]);updateCedarFlight(s,1);
 const rangeHeld=!r.revealed;flight.pos=V.add(cedarFlagFix,[2999,0,0]);updateCedarFlight(s,.05);
 const revealed=s.phase==='divert'&&r.revealed&&krellObjective().constructionFrame==='A8';
 continueCedar();
 const t=expeditionShip('tug0');moveCedarShip(t,s,.1);const diversion=cedarVictim(t)===expeditionShip('wall');
 flight.pos=krellObjective().pos.slice();updateCedarFlight(s,.05);const checkpoint=!!s.cedarCheckpoint&&expeditionShip('rearGun0').health===410;
 const neutral=!isHostile(expeditionShip('rearGun0'));r.heard.push('cedarFrames');updateCedarFlight(s,.05);
 let ring=krellLane();flight.pos=ring.pos.slice();const queued=holdCedarRing(ring)&&r.waiting;
 manualFlight();const cancelled=!r.waiting;holdCedarRing(ring);
 for(const role of cedarLeadRoles){const e=expeditionShip(role);e.pos=V.add(ring.pos,[0,0,-1200])}
 updateCedarFlight(s,.05);const resumed=transit?.e===ring&&!t.pendingLane;
 flight.pos=gridRing([ring.laneRoute,2]).pos.slice();const atBreak=cedarLaneBreak(transit);interruptKrellLane(ring);
 const firing=isHostile(expeditionShip('rearGun0'));hurt(expeditionShip('rearGun0'),.1,.1,'laser',false);
 const alliedHits=r.gunHits||0;for(let i=0;i<30;i++)hurt(expeditionShip('rearGun0'),.1,.1,'laser');
 for(const key of ['rearGun0','rearGun1'])hurt(expeditionShip(key),10000);
 updateCedarFlight(s,0);
 if(!r.calls.includes('cedarRefuse')||r.calls.some(key=>['cedarGuns','guard','cedarKill','cedarFar'].includes(key)))throw Error('Stale rearguard orders');
 r.heard.push('cedarRefuse');
 updateCedarFlight(s,0);const cleared=s.phase==='rally';
 flight.pos=V.add(cedarRallyPoint(),[2599,0,0]);updateCedarFlight(s,.05);const credited=r.calls.includes('proud')&&!r.calls.includes('cedarScold');
 hurt(expeditionShip('quill'),10000);const recovery=expeditionState().phase==='divert'&&expeditionState().cedarFlight.inspected&&!expeditionState().cedarFlight.debrief;
 `);
 for(const name of ['hidden','immune','held','first','outside','waited','rangeHeld','revealed','diversion','checkpoint','neutral','queued','cancelled','resumed','atBreak','firing','cleared','credited','recovery'])assert.ok(run(name),name);
 assert.equal(run('alliedHits'),0);
});

test('Drift-29 charts distinct commercial lanes, mining channels and recoverable minerals',()=>{
 const run=game();
 run("p.system='Tau-29';spawnLocal();const gate=laneRoutePort('gate:Tau-31'),hole=laneRoutePort('hole:Tau-31');");
 assert.ok(run("dist(gate.pos,hole.pos)>14000&&dist(laneRoutePort('Shinkaku Station').pos,[-20505,0,2897])===0"));
 assert.equal(run("hollowLanes.map(l=>escapeLane(l.from+' → '+l.to).gridRings.length).join()"),'5,4,5');
 assert.ok(run("world.filter(e=>e.channelLamp).length===10&&world.some(e=>e.channelLamp&&e.pos[1]===143)"));
 assert.ok(run("['Water','Oxygen','Hydrocarbons'].every(g=>world.some(e=>e.fieldRock&&e.good===g&&e.ore>0))"));
 assert.ok(run("hazardZones.filter(z=>z.kind==='gas').length===3&&world.filter(e=>e.kind==='hazard').every(e=>hazardZones.some(z=>z.kind==='gas'&&dist(z.pos,e.pos)<z.r))"));
 assert.ok(run("!world.some(e=>e.fieldRock&&e.good==='Hydrocarbons'&&insideHollowClearing(e.pos,e.r,hollowClearings.eastLights))"));
 run(`const relay=laneRoutePort('Shinkaku Station'),rot=V.basis(relay.yaw,relay.pitch,relay.roll);
 const visible=[],solid=[],frames=[];
 visitHollowRelay(relay,{mesh:(key,make,pos,size,axes)=>visible.push(make())},rot);
 berthBodyContact(relay,(mesh)=>{solid.push(mesh);return null});
 for(const t of [0,5])visitHollowRelay(relay,{mesh:(key,make,pos,size,axes)=>{if(key==='juniper-wire-dish')frames.push(axes)}},rot,t);
 const hullRay=berthSurface(relay,mountToWorld([51,-7,-160],relay.pos,rot,1),rot[2],210);
 observeContact(relay,'Landing clearance');const entry=Object.values(p.notebook).find(e=>e.hollowRelay);
 const parts=[];const viewer=notebookModel(entry,{mesh:(key,make)=>parts.push(make())});viewer.extra();`);
 assert.ok(run("visible.every(m=>solid.includes(m)&&parts.includes(m))&&dist(frames[0][1],frames[1][1])>.15"));
 assert.ok(run("hullRay.distance>60&&hullRay.distance<110"));
 run("delete p.hollowSurvey;spawnLocal(true)");
 assert.ok(run("!world.some(e=>e.channelLamp)&&dist(laneRoutePort('Shinkaku Station').pos,[-20505,0,2897])>1000"));
});

test('Juniper Hollow queues the pilot behind Quill, resumes the approach and lets the pilot cancel',()=>{
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,mission:{source:'story',step:3,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.hollowFlight,port=krellPort(),q=expeditionShip('quill');
 const closed=holdHollowBerth(port)&&!r.waiting&&krellObjective()===expeditionShip('kade');
 r.heard.push('hollowHeading');flight.pos=V.add(port.pos,[2150,0,0]);updateHollowApproach(s);
 const marked=r.marked&&!r.hailed&&krellObjective()===port;
 maneuver('goto',port);save();startPilot('classic');s=expeditionState();r=s.hollowFlight;port=krellPort();
 if(flight.auto!==port.id||flight.autoMode!=='goto')throw Error('Lost station Go To');
 maneuver('dock',port);save();startPilot('classic');s=expeditionState();r=s.hollowFlight;port=krellPort();q=expeditionShip('quill');
 const approach=flight.auto===port.id&&flight.autoMode==='dock';flight.pos=V.add(port.pos,[1999,0,0]);updateHollowApproach(s);
 const stationHailed=r.hailed&&r.calls.includes('hollowFirst')&&!r.landing;
 flight.pos=berthFrame(port).exit.slice();holdHollowBerth(port);const queued=r.waiting;manualFlight();
 const cancelled=!r.waiting;holdHollowBerth(port);r.heard.push('hollowFirst');updateHollowApproach(s);
 const firstBerthHeld=!!s.hollowCheckpoint&&!r.landing&&!q.npcPort;
 r.heard.push('hollowClear');updateHollowApproach(s);
 q.pos=berthFrame(port).exit.slice();moveQuillToBerth(q,r,.05);moveQuillToBerth(q,r,.75);
 const at=q.pos.slice(),age=q.npcPort.age;save();startPilot('classic');s=expeditionState();r=s.hollowFlight;port=krellPort();q=expeditionShip('quill');
 const restored=q.npcPort.port===port.id&&q.npcPort.age===age&&dist(at,q.pos)<.001&&r.waiting&&!!s.hollowCheckpoint;
 moveQuillToBerth(q,r,120);updateNpcPort(q,120);const berth=r.docked&&q.docked&&q.npcPort.phase==='docked'&&p.mission.step===3;
 manualFlight();updateHollowApproach(s);const released=p.mission.step===4&&mode==='flight'&&!flight.sequence&&!s.hollowCheckpoint;
 `);
 for(const key of ['closed','marked','approach','stationHailed','queued','cancelled','firstBerthHeld','restored','berth','released'])assert.ok(run(key),key);
});

test('the methane departure keeps Tobin at the gate and holds each fleet reveal for its radio and range',()=>{
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,krellWire:'ink',mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.fieldDeparture;
 const hidden=expeditionHostiles().length===12&&expeditionHostiles().every(e=>!sensorVisible(e)&&!isHostile(e));
 const picket=expeditionShip('patrolGun0'),hp=picket.health;hurt(picket,10000);const safe=picket.health===hp;
 updateFieldDeparture(s);const signed=r.calls.includes('fieldReading')&&!r.calls.includes('fieldPhoto')&&krellObjective()===expeditionShip('kade');
 r.heard.push('fieldReading');flight.pos=V.add(hollowFleetFix(),[17001,0,0]);updateFieldDeparture(s);
 const marked=r.course&&dist(krellObjective().pos,hollowFleetFix())===0&&!r.tobinAway;
 r.heard.push('farewellCrew');updateFieldDeparture(s);const far=r.tobinAway&&!r.outer;
 flight.pos=V.add(hollowFleetFix(),[16999,0,0]);updateFieldDeparture(s);const outer=r.outer&&!r.near;
 const tug=expeditionShip('tobin'),gate=expeditionPortal('gate','Tau-31');for(let i=0;i<1000&&!tug.dead;i++)moveFieldTobin(tug,s,.1);
 const atGate=tug.dead&&dist(tug.pos,gate.pos)<40&&dist(tug.pos,expeditionPortal('hole','Tau-31').pos)>14000;
 flight.pos=V.add(hollowFleetFix(),[2999,0,0]);updateFieldDeparture(s);const near=r.near&&!r.sighted;
 flight.pos=V.add(hollowFleetFix(),[499,0,0]);updateFieldDeparture(s);const waiting=!r.sighted;
 r.heard.push('fieldShadow');flight.pos=V.add(hollowFleetFix(),[501,0,0]);updateFieldDeparture(s);const rangeHeld=!r.sighted;
 flight.pos=V.add(hollowFleetFix(),[499,0,0]);updateFieldDeparture(s);const revealed=r.sighted&&s.phase==='fleet';
 const groups=[];for(const t of [1,3,5,10,15]){
  s.age=t;for(const foe of expeditionHostiles())moveFieldShip(foe,s,.1);groups.push(expeditionHostiles().filter(sensorVisible).length);
 }
 const hull=expeditionShip('sundial'),before=hull.cloak;save();startPilot('classic');s=expeditionState();r=s.fieldDeparture;
 const reload=expeditionShip('sundial').cloak===before&&expeditionHostiles().length===12&&!expeditionShip('tobin')&&!r.battle;
 const mesh=Landmarks.sundial(),outline=sundialCloakBand(mesh,0);const band=outline.some(Boolean)&&sundialCloakBand(mesh,0)===outline;
 `);
 for(const key of ['hidden','safe','signed','marked','far','outer','atGate','near','waiting','rangeHeld','revealed','reload','band'])assert.ok(run(key),key);
 assert.equal(run('groups.join()'),'1,3,7,8,12');
});

test('Legacy Shear torpedoes use their mounted rails and recover a mid-salvo save before the transports escape',()=>{
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.fieldDeparture;r.course=r.tobinAway=r.sighted=true;krellPhase('fleet',hollowFleetFix());s.age=18;
 const empty=!expeditionShip('shear0');r.heard.push('fleetLatch');fieldFight(s,.05);
 const wing=expeditionShips().filter(e=>e.shearRail).length===4;let lead=expeditionShip('shear0'),flag=expeditionShip('sundial');
 for(let i=0;i<500;i++)for(const e of expeditionShips().filter(e=>e.shearRail))moveFieldShip(e,s,.05);
 const meshes=[];visitNpcEquipment(lead,{mesh:key=>meshes.push(key)});const loaded=meshes.includes('rack-missile-torpedo');
 const rail=shearRack(lead),hull=flag.health;
 // Campaign records written before the timed salvo already had the
 // first launch authorised when Palinode stopped speaking.
 r.heard.push('shearPicket');r.firing=true;r.interceptAt=s.age;fieldFight(s,.1);
 const surface=orientedMeshContact(vesselHullMesh(flag),flag.pos,V.basis(flag.yaw,flag.pitch,flag.roll),flag.scale,rail.pos,rail.basis[2],1600);
 const launched=dist(rail.pos,s.salvo.shear0.from)<.001&&dist(s.salvo.shear0.to,V.add(rail.pos,V.mul(rail.basis[2],surface.distance)))<.00001&&s.salvo.shear0.t>0&&!s.salvo.shear0.hit;
 const body=missileBody('torpedo'),jet=[],scale=s.salvo.shear0.bodyScale;
 drawRocketPlume({beam:(a,b)=>jet.push([a,b]),glow:()=>{}},rail.pos,rail.basis[2],body,scale,'torpedo',1);
 const attached=scale===.52&&dist(jet[0][0],V.add(rail.pos,V.mul(rail.basis[2],contactTree(body).lo[2]*scale)))<.0001&&
  jet.slice(1).every(([a],i)=>dist(a,jet[i][1])<.0001);
 meshes.length=0;visitNpcEquipment(lead,{mesh:key=>meshes.push(key)});const bare=meshes.includes(rail.key)&&!meshes.includes('rack-missile-torpedo');
 const elapsed=s.salvo.shear0.t;save();startPilot('classic');s=expeditionState();r=s.fieldDeparture;flag=expeditionShip('sundial');
 const restore=s.salvo.shear0.t===elapsed&&expeditionShip('shear0').shearRail;
 const shot=s.salvo.shear0,chase=lookAt([0,0,0],[0,0,1]);shot.t=shot.duration-.001;
 const beforeImpact=sundialCamera(s,chase);shot.t=shot.duration;shot.hit=true;r.hitAt=s.age;s.age+=.001;
 const afterImpact=sundialCamera(s,chase),continuous=dist(beforeImpact.eye,afterImpact.eye)<1&&V.dot(beforeImpact.basis[2],afterImpact.basis[2])>.999;
 shot.hit=false;shot.t=elapsed;delete r.hitAt;
 s.age+=10;fieldFight(s,10);const struck=s.salvo.shear0.hit&&flag.health<hull&&!r.battle;
 const scars=()=>{
  const plates=[],gas=[];
  drawSundialScars(s,flag,{mesh:(key,build,pos,scale,b)=>plates.push({key,pos,n:b[2],vertices:build().p.length}),
   card:(id,pos,size,spin,side,a)=>gas.push({pos,size,a}),glow:()=>{}},V.basis(flag.yaw,flag.pitch,flag.roll),150);
  return {plates,gas};
 };
 s.age+=1.5;
 const damage=scars(),rim=damage.plates[0];
 if(!rim||dist(rim.pos,s.salvo.shear0.to)>.001||V.dot(rim.n,V.sub(rim.pos,flag.pos))<0||!rim.vertices||
   !damage.gas.length||damage.gas.some(g=>!g.pos.every(Number.isFinite)||g.a<0||g.a>1))throw Error('Breach missed the hull');
 save();startPilot('classic');s=expeditionState();r=s.fieldDeparture;flag=expeditionShip('sundial');
 if(JSON.stringify(damage)!==JSON.stringify(scars()))throw Error('Hull damage jumped on Continue');
 const oldShot=s.salvo.shear0,oldHealth=flag.health;
 oldShot.to=V.mix(oldShot.from,oldShot.to,1.002);
 oldShot.plate={at:[0,0,0],normal:[0,1,0]};
 save();startPilot('classic');s=expeditionState();r=s.fieldDeparture;flag=expeditionShip('sundial');
 if(dist(scars().plates[0].pos,rim.pos)>.001||flag.health!==oldHealth||!s.salvo.shear0.hit)throw Error('Legacy scar inside rebuilt hull');
 delete s.salvo.shear0.plate;save();startPilot('classic');s=expeditionState();r=s.fieldDeparture;flag=expeditionShip('sundial');
 if(dist(scars().plates[0].pos,rim.pos)>.001)throw Error('Missing legacy damage');
 r.heard.push('shearBreach','shearBreak');fieldFight(s,.05);const free=r.battle&&r.running&&!!s.fieldCheckpoint&&isHostile(flag);
 hurt(expeditionShip('shear2'),1e5);fieldFight(s,.05);const reserve=r.reserve&&expeditionShip('shear4')&&!expeditionShip('shear2');
 const q=expeditionShip('quill');q.pos=V.add([-22187,1000,-21364],[-95,0,60]);moveFieldShip(q,s,.1);
 const bend=r.pastFleet.quill;hurt(q,1e5);s=expeditionState();r=s.fieldDeparture;const retry=r.battle&&!r.reserve&&!!expeditionShip('shear2')&&!r.pastFleet?.quill;
 r.victory=true;krellPhase('open');const hole=krellPortal();flight.pos=hole.pos.slice();
 const hold=holdFieldPassage(s,hole)&&r.waiting&&!expeditionCrossing(hole);manualFlight();const cancelled=!r.waiting;
 fieldFight(s,.05);const last=r.holeHail&&r.calls.includes('fieldJump')&&!r.jumpCleared;r.heard.push('fieldJump');fieldFight(s,.05);const open=expeditionCrossing(hole)&&!s.fieldCheckpoint&&!transit;
 `);
 for(const key of ['empty','wing','loaded','launched','attached','bare','restore','continuous','struck','free','reserve','bend','retry','hold','cancelled','last','open'])assert.ok(run(key),key);
});

test('Verdant Gate brings only surviving ships through the aperture, with their hull and shields, and clears the physical colony',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState();s.fieldDeparture.shear=true;s.fieldDeparture.reserve=true;buildFieldShear(s);
 const hurtBoat=expeditionShip('shear2');hurtBoat.health=287;hurtBoat.shield=31;krellCasualty(expeditionShip('shear1'));
 const q=expeditionShip('quill');q.health=685;q.shield=17;finishExpeditionLeg();
 p.system=p.mission.system='Tau-23';spawnLocal(false,{e:{kind:'hole'},previous:'Tau-29',axis:[0,0,1]});enterFlight();
 s=expeditionState();const r=s.verdantApproach,port=krellPort(),survivors=expeditionShips().filter(e=>e.expeditionRole.startsWith('shear'));
 const roster=survivors.length===4&&!!expeditionShip('shear4')&&!expeditionShip('shear1')&&expeditionShip('shear2').health===287&&expeditionShip('shear2').shield===31&&expeditionShip('quill').health===685&&expeditionShip('quill').shield===17;
 const lookouts=world.filter(e=>e.verdantBattery&&e.faction==='Outcasts'),guards=lookouts.length===3&&lookouts.every(e=>isFriendly(e)&&!isHostile(e)&&hasStrikeGeometry(e));
 const map=world.filter(e=>e.constructionFrame).length===3&&world.filter(e=>e.channelLamp).length===8&&world.filter(e=>e.verdantBattery).length===10&&dist(flight.pos,port.pos)>14500;
 const veins=['Niobium','Beryllium'].every(g=>world.some(e=>e.verdantStone&&e.good===g))&&hazardZones.filter(z=>z.kind==='minefield').length===3&&environmentAt(port.pos).radiation===0;
 const chips=Models.rock(11,false,false,true),stone=chips!==Models.rock(11)&&chips===asteroidMesh({model:0,verdantStone:true})&&chips.p.length>Models.rock(11).p.length*3;
 const b=berthFrame(port),rot=V.basis(port.yaw,port.pitch,port.roll);
 const bearing=V.unit(V.sub(port.pos,flight.pos));flight.pos=V.sub(port.pos,V.mul(bearing,4502));updateVerdantApproach(s);
 const quiet=!r.hailed;flight.pos=V.sub(port.pos,V.mul(bearing,4498));updateVerdantApproach(s);
 const watchHail=r.hailed&&!r.cleared&&r.calls.includes('hail');
 const outside=holdVerdantBerth(port)===false;flight.pos=b.exit.slice();const wait=holdVerdantBerth(port)&&r.waiting;manualFlight();
 const cancel=!r.waiting;
 const mouthClear=!berthBodyContact(port,(mesh,pos,basis,size)=>orientedMeshContact(mesh,pos,basis,size,b.exit,V.mul(b.axis,-1),dist(b.exit,b.inside)-.1));
 const outcrop=berthBodyContact(port,(mesh,pos,basis,size)=>orientedMeshContact(mesh,pos,basis,size,mountToWorld([58,0,-300],port.pos,rot,1),rot[2],600));
 const contact=mouthClear&&!!outcrop;
 r.heard.push('verdantBearing');updateVerdantApproach(s);const checkpoint=!!s.verdantCheckpoint;
 hurt(expeditionShip('quill'),1e5);const reset=p.mission.step===6&&expeditionShip('quill').health===685&&!expeditionState().verdantApproach.landing;
 updateVerdantApproach(expeditionState());p.hull=0;respawn();const pilotRestored=p.hull>0&&p.mission.step===6&&expeditionShip('quill').health===685;
 `);
 for(const k of ['roster','guards','map','veins','stone','quiet','watchHail','outside','wait','cancel','contact','checkpoint','reset','pilotRestored'])assert.ok(run(k),k);
});

test('the outbound guide waits for the scientists’ call and physically turns home at the Azure Coast hole',()=>{
 const run=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:null,chapter:6,mission:{source:'story',step:9,index:6,n:0,system:'Tau-23',krellRevision:3}});
 spawnLocal();enterFlight();const s=expeditionState(),r=s.coastGuide,hole=krellPortal(),guide=expeditionShip('shear0'),port=laneRoutePort('Cali Base');
 const roster=expeditionShips().length===2&&!expeditionShip('quill')&&krellObjective()===guide;
 r.heard.push('coastLead');flight.pos=V.add(hole.pos,[0,0,7005]);updateCoastDeparture(s);const quiet=r.course&&!r.called;
 flight.pos=V.add(hole.pos,[0,0,6999]);updateCoastDeparture(s);const received=r.calls.includes('callBack')&&!r.farewell;
 r.heard.push('coastAnswer');flight.pos=V.add(hole.pos,[0,0,999]);updateCoastDeparture(s);const contested=s.phase==='patrol'&&!r.farewell;
 for(const foe of expeditionHostiles().slice())hurt(foe,1e5);updateCoastDeparture(s);
 flight.pos=V.add(hole.pos,[0,0,1001]);updateCoastDeparture(s);const noFarewell=!r.farewell;
 flight.pos=V.add(hole.pos,[0,0,999]);updateCoastDeparture(s);const addressed=r.farewell&&!r.turning&&r.calls.includes('coastTurn');
 r.heard.push('coastTurn');updateCoastDeparture(s);guide.pos=hole.pos.slice();const originalGap=dist(guide.pos,port.pos);moveCoastGuide(guide,s,.25);
 const returns=r.turning&&dist(guide.pos,port.pos)<originalGap&&!expeditionCrossing(hole);
 flight.pos=hole.pos.slice();const pending=holdExpedition(hole)&&r.waiting;manualFlight();const cancelled=!r.waiting;
 r.heard.push('coastClear');updateCoastDeparture(s);const clearance=expeditionCrossing(hole);
 `);
 for(const k of ['roster','quiet','received','contested','noFarewell','addressed','returns','pending','cancelled','clearance'])assert.ok(run(k),k);
});


test('Continue restores Cedar and both ferry couplings without restarting the approach',()=>{
 for(const [system,step,route] of [['Tau-31',2,0],['Kyushu',10,0],['Kyushu',10,1]]){
  const run=game(true);
  run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
   p=newPilot('classic');Object.assign(p,{system:'${system}',port:null,chapter:6,mission:{source:'story',step:${step},index:6,n:0,system:'${system}',krellRevision:3}});
   spawnLocal();enterFlight();const s=expeditionState();
   if(s.azureFlight){s.route=${route};s.azureFlight.course=true}else s.cedarFlight.laneOpen=true;
   const ring=krellLane(),i=ring.gridIndex;
   flight.pos=V.add(ring.pos,[0,15,38]);maneuver('goto',ring);save();transitStart(ring);
   startPilot('classic');
   if(!transit?.gridRide||transit.e.gridIndex!==i||flight.auto!=null||!expeditionShip('kade').pendingLane)
    throw Error('Lost coupling at '+ring.name);
   updateTransit(.25);save();startPilot('classic');updateTransit(.25);
   if(transit.age!==.5||!flight.pos.every(Number.isFinite)||flight.auto!=null)throw Error('Restarted the approach');
  `);
 }
});

test('the Azure Coast ferry flight listens to Kade’s position, passes Vesper and clears the orbital ring',()=>{
 const run=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Kyushu',port:null,chapter:6,mission:{source:'story',step:10,index:6,n:0,system:'Kyushu',krellRevision:3}});
 spawnLocal(false,{e:{kind:'hole'},previous:'Tau-23',axis:[0,0,1]});enterFlight();
 const s=expeditionState(),r=s.azureFlight,coast=krellPort(),kade=expeditionShip('kade'),hole=expeditionPortal('hole','Tau-23'),giant=laneRoutePort('Vesper');
 const map=azureLanes.every((lane,i)=>world.filter(e=>e.laneRoute===lane.from+' → '+lane.to).length===[12,9,7][i])&&dist(hole.pos,azureRing)>100000;
 const gate=expeditionPortal('gate','New Tokyo'),lastRelay=gridRing(['Kyushu → gate:New Tokyo',6]);
 const gateApproach=dist(gate.pos,lastRelay.pos)<4000&&dist(gate.pos,azurePoint(83793,0,-40759))<1;
 const clear=azureLanes.every(lane=>lane.rings.every(([x,z])=>dist([x,0,z],coast.pos)>coast.r&&dist([x,0,z],giant.pos)>giant.r));
 const globe=coast.r===45000&&dist(coast.pos,azureRing)>coast.r&&!dockingAllowed(giant)&&giant.texture==='amethyst';
 flight.pos=V.add(giant.pos,[0,giant.r+1200,0]);interact(giant);
 const surveyed=mode==='flight'&&p.notebook[JSON.stringify(['planet',['Kyushu','Vesper']])].gasGiant;
 r.heard.push('azureArrival');kade.pos=V.add(hole.pos,[14999,0,0]);updateAzureFlight(s);
 const waiting=r.course&&!r.outer&&azureEntry(s).gridIndex===6;
 kade.pos=V.add(hole.pos,[15001,0,0]);flight.pos=V.add(vesperFix,[0,15001,0]);updateAzureFlight(s);
 const wake=r.outer&&!r.tides&&r.calls.includes('azureWake');
 flight.pos=V.add(vesperFix,[0,14999,0]);updateAzureFlight(s);
 const tides=r.tides&&!r.harbour&&r.calls.includes('coast');
 const outerEntry=azureEntry(s);transit={lane:true,e:outerEntry};const aboard=krellOrders()[0].includes('Ride the factory');transit=null;
 exitKrellLane(outerEntry);const transfer=s.route===1&&azureEntry(s).gridIndex===0&&azureEntry(s).laneRoute===azureRelayCourses[1];exitKrellLane(azureEntry(s));
 flight.pos=V.add(chartOrigin(coast),[0,5001,0]);updateAzureFlight(s);const outside=!r.harbour;
 flight.pos=V.add(chartOrigin(coast),[0,4999,0]);updateAzureFlight(s);const harbourHail=r.harbour&&r.calls.includes('azureHorizon')&&r.calls.includes('azureClear');
 flight.pos=berthFrame(coast).exit.slice();const hold=holdAzureBerth(s,coast)&&r.waiting;manualFlight();const cancelled=!r.waiting;
 r.heard.push('azureClear');updateAzureFlight(s);const approved=p.mission.step===11&&mode==='flight';
 `);
 for(const k of ['map','gateApproach','clear','globe','surveyed','waiting','wake','tides','aboard','transfer','outside','harbourHail','hold','cancelled','approved'])assert.ok(run(k),k);
});

test('an early ring request or a saved hold before Vesper returns to a reachable ferry relay',()=>{
 const run=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Kyushu',port:null,chapter:6,mission:{source:'story',step:10,index:6,n:0,system:'Kyushu',krellRevision:3}});
 spawnLocal(false,{e:{kind:'hole'},previous:'Tau-23',axis:[0,0,1]});enterFlight();
 const s=expeditionState(),r=s.azureFlight,port=krellPort();
 r.heard.push('azureArrival');r.course=r.outer=true;
 flight.pos=berthFrame(port).exit.slice();flight.charge=1;
 const denied=holdAzureBerth(s,port);`);
 assert.ok(run('denied&&!r.waiting&&!heldDockOrder()&&flight.charge===0&&obj()===azureEntry(s)&&s.route===0'));
 run('s.route=2;r.waiting=true;selectExpedition();updateAzureFlight(s)');
 assert.ok(run('!r.waiting&&!r.tides&&s.route===1&&obj()===azureEntry(s)&&target()===obj()'));
 assert.match(run('krellOrders()[0]'),/Willow Landing/);
 run('flight.pos=obj().pos.slice();updateAzureFlight(s);updateAzureFlight(s)');
 assert.ok(run("r.tides&&!r.harbour&&r.calls.filter(k=>k==='coast').length===1"));
 run('exitKrellLane(azureEntry(s));flight.pos=berthFrame(port).exit.slice();updateAzureFlight(s);holdAzureBerth(s,port)');
 assert.ok(run('s.route===2&&r.harbour&&r.waiting&&heldDockOrder().target===port'));
});

test('Hoshin’s surveyed factory network and freight concourse remain usable from either Azure passage',()=>{
 const run=game(true);
 run(`const saves=new Map();localStorage.getItem=key=>saves.get(key)||null;localStorage.setItem=(key,value)=>saves.set(key,value);
 p=newPilot('classic');Object.assign(p,{system:'New Tokyo',chapter:7,rank:14,port:null,metHasumi:true,yardCourse:true,yardRoute:['Kyushu','New Tokyo'],yardLaneLegs:{}});
 const inlet={e:{kind:'gate'},previous:'Kyushu',axis:[1,0,0]};spawnLocal(false,inlet);enterFlight();
 const port=laneRoutePort('Shinagawa Station'),planet=laneRoutePort('New Tokyo'),bays=berthFrame(port),basis=V.basis(port.yaw,port.pitch,port.roll);
 const grid=hoshinLanes.length===9&&world.filter(e=>e.gridIndex!=null).length===69&&world.filter(e=>e.uninhabited).length===3;
 const scaled=planet.r===57000&&dist(planet.pos,planet.landingRing)>planet.r&&world.filter(e=>e.uninhabited).every(e=>!dockingAllowed(e));
 const traffic=hazardZones.some(z=>z.kind==='stellar atmosphere')&&hazardZones.filter(z=>z.kind==='asteroids').length===2&&world.some(e=>e.name==='Winter Drift fragment');
 const axes=hoshinInbound.map((_,i)=>{p.yardLaneLegs['New Tokyo']=i;return escortLaneMarker(yardApproachLane())});
 const connections=axes.map(a=>a.index).join(',')==='0,8,0'&&axes[2].route==='New Tokyo → Shinagawa Station';
 plotYardInvitation();const preserved=p.yardLaneLegs['New Tokyo']===2;
 const crossing=yardApproachLane();transit={e:crossing,gate:crossing.id,lane:true,age:7,duration:27};save();startPilot('classic');
 const resumed=transit?.e===yardApproachLane()&&transit.e.laneRoute===crossing.laneRoute&&transit.age===7;transit=null;
 const clear=!berthBodyContact(port,(mesh,pos,rot,size)=>orientedMeshContact(mesh,pos,rot,size,bays.exit,V.mul(bays.axis,-1),dist(bays.exit,bays.inside)-.1));
 const trolley=t=>{let car;visitSlateLanding(port,{mesh:(key,build,pos)=>{if(key==='slate-freight-trolley')car=pos}},basis,t);return car};
 const carriage=dist(trolley(0),trolley(12))>40;
 flight.pos=port.pos.slice();plotHoshinLanes({previous:'Kyushu',e:{kind:'hole'}});const local=!yardApproachLane()&&invitedPort().name===port.name;
 `);
 for(const k of ['grid','scaled','traffic','connections','preserved','resumed','clear','carriage','local'])assert.ok(run(k),k);
});

test('Onda remembers each night-watch request on a deferred or repeated offer',()=>{
 for(const [promise,reply] of [['warn','returnLamp'],['roll','returnRoll']]){
  const run=game(true);
  run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'New Tokyo',chapter:7,rank:14,credits:85000,metHasumi:true,port:'Shinagawa Station',yardPromise:'${promise}'});
  spawnLocal();stationPage('bar');p.yardBookmark=yardLines('offer').indexOf('offer');showYardRoom();yardRoomAction('later');
  const deferred=p.yardDeferred&&!p.mission&&p.yardBookmark===0;
  stationPage('bar');showYardRoom();yardRoomAction('next');const branch=yardLines('offer')[p.yardBookmark]==='${reply}';yardRoomAction('next');yardRoomAction('later');
  stationPage('bar');showYardRoom();yardRoomAction('next');yardRoomAction('next');yardRoomAction('sign');
  const signed=p.mission.yardRevision&&yardLines('offer')[p.mission.yardLine]==='toast'&&factionStanding('Blood Dragons')===60;
  yardRoomAction('next');const closed=p.mission.step===1&&!p.yardDeferred;`);
  for(const k of ['deferred','branch','signed','closed'])assert.ok(run(k),promise+' '+k);
 }
});


test('Onda’s relay exit, 9 km challenge and 800 m clearance govern the Serpent rendezvous',()=>{
 const run=game(true);
 run(`const saves=new Map();localStorage.getItem=key=>saves.get(key)||null;localStorage.setItem=(key,value)=>saves.set(key,value);
 p=newPilot('classic');Object.assign(p,{system:'New Tokyo',port:null,chapter:7,mission:{source:'story',step:1,index:7,n:0,system:'New Tokyo',yardRevision:2}});
 spawnLocal();enterFlight();const s=expeditionState(),r=s.serpentFlight,onda=yardShip('onda'),wing=yardShip('serpent1'),lead=yardShip('serpent0'),hole=yardPortal();
 const initial=dist(lead.pos,serpentWatchPositions[0])===0&&yardObjective()===onda&&yardLane()===null;
 const watch=lead.pos.slice();moveYardShip(lead,.2);const holdStation=dist(watch,lead.pos)===0;
 updateSerpentFlight(s);r.heard.push('launch');updateSerpentFlight(s);const entry=yardLane();boardExpeditionLane(entry);
 const separated=!!onda.pendingLane&&!lead.pendingLane&&r.coupled&&!!s.serpentCheckpoint;
 exitExpeditionLane(entry);onda.pos=gridRing([serpentGateLine,7]).pos.slice();updateSerpentFlight(s);const gateHold=!r.ondaOut;
 delete onda.pendingLane;updateSerpentFlight(s);const gateRelease=r.ondaOut&&r.calls.includes('detour')&&!r.diverted;
 r.heard.push('detour');onda.pos=V.add(hole.pos,[9001,0,0]);updateSerpentFlight(s);const distant=r.diverted&&!r.met;
 onda.pos=V.add(hole.pos,[8999,0,0]);updateSerpentFlight(s);moveYardShip(lead,.2);const joined=r.met&&r.calls.includes('serpentWatch')&&dist(lead.pos,watch)>0;
 r.heard.push('serpentHole');onda.pos=V.add(hole.pos,[801,0,0]);updateSerpentFlight(s);const channel=r.holeMarked&&!r.atHole;
 onda.pos=V.add(hole.pos,[799,0,0]);updateSerpentFlight(s);const near=r.atHole&&r.calls.includes('serpentClear');
 r.heard.push('serpentClear');updateSerpentFlight(s);flight.pos=hole.pos.slice();
 const wait=r.cleared&&!expeditionCrossing(hole)&&holdSerpentHole(s,hole)&&r.waiting;manualFlight();const cancel=!r.waiting;
 for(const role of ['kade','serpent1'])yardShip(role).pos=onda.pos.slice();const open=expeditionCrossing(hole);
 wing.health=247;wing.shield=27;yardCasualty(yardShip('serpent2'));finishExpeditionLeg();
 p.system=p.mission.system='Honshu';spawnLocal(false,{e:{kind:'hole'},previous:'New Tokyo',axis:[0,0,1]});enterFlight();
 const transfer=yardShip('serpent1').health===247&&yardShip('serpent1').shield===27&&!yardShip('serpent2');
 `);
 for(const k of ['initial','holdStation','separated','gateHold','gateRelease','distant','joined','channel','near','wait','cancel','open','transfer'])assert.ok(run(k),k);
});

test('the Heartwater approach follows Onda’s range, the physical scout and the original nine relay lines',()=>{
 const run=game(true);run(`
 p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',mission:{source:'story',index:7,step:2,system:'Honshu',yardRevision:2}});
 spawnLocal();enterFlight();const s=expeditionState(),r=s.heartwaterFlight,heron=yardShip('heron'),onda=yardShip('onda');
 const yard=laneRoutePort('Yukawa Shipyard'),basis=V.basis(yard.yaw,yard.pitch,yard.roll),b=berthFrame(yard);
 const physical=dist(V.add(yardWorksCenter(yard,basis),[196,8,8]),heron.pos)<.001&&dist(yardShip('yardScout').pos,yardScoutStation)<.001;
 const grid=heartwaterLanes.every(line=>line.rings.every(([x,z],i)=>dist(gridRing([line.from+' → '+line.to,i]).pos,[x,0,z])<.001));
 const worldScale=laneRoutePort('Honshu').r===49000&&dist(heronCradle,expeditionPortal('hole','New Tokyo').pos)>24000;
 const approachClear=!berthBodyContact(yard,(mesh,pos,rot,size)=>orientedMeshContact(mesh,pos,rot,size,b.exit,V.mul(b.axis,-1),dist(b.exit,b.inside)-.1));
 const screen=expeditionHostiles().filter(e=>e.yardScreen),first=screen[0],h=first.health,sh=first.shield;
 const hidden=screen.length===8&&screen.every(e=>e.cloak===1&&!sensorVisible(e)&&!isHostile(e)&&e.faction==='Rheinland Military');
 hurt(first,1000);const immune=h===first.health&&sh===first.shield;
 updateYardFlight(.1);r.heard.push('harbourOrder');flight.pos=heron.pos.slice();onda.pos=V.add(heron.pos,[8001,0,0]);
 updateYardFlight(.1);const playerAlone=r.marked&&!r.revealed;
 onda.pos=V.add(heron.pos,[7999,0,0]);updateYardFlight(.1);moveYardShip(first,1);
 const unveiled=r.revealed&&!r.weapons&&sensorVisible(first)&&!isHostile(first);
 onda.pos=V.add(heron.pos,[3001,0,0]);updateYardFlight(.1);const outside=!r.close;
 onda.pos=V.add(heron.pos,[2999,0,0]);updateYardFlight(.1);const inside=r.close;
 r.heard.push('veilGuns');updateYardFlight(.1);const armed=isHostile(first)&&expeditionHostiles().filter(e=>e.heartwaterPlatform).length===2&&yardObjective().yardWatch;
 `);for(const k of ['physical','grid','worldScale','approachClear','hidden','immune','playerAlone','unveiled','outside','inside','armed'])assert.ok(run(k),k);
});

test('the shipyard pressure clocks, six-guard withdrawal, boarding car and armed checkpoint survive either combat order',()=>{
 for(const guardsFirst of [false,true]){
  const run=game(true);run(`
  mountViewer=()=>{};const records=new Map();localStorage.getItem=k=>records.get(k)||null;localStorage.setItem=(k,v)=>records.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',yardPromise:'roll',mission:{source:'story',index:7,step:2,n:0,system:'Honshu',yardRevision:2}});
  spawnLocal();enterFlight();let s=expeditionState(),r=s.heartwaterFlight;
  yardShip('onda').pos=V.add(heronCradle,[900,30,60]);r.heard.push('harbourOrder','veilGuns');updateYardFlight(.1);
  const clockOne=r.remaining>129&&r.remaining<=130;
  updateYardFlight(131);s=expeditionState();r=s.heartwaterFlight;
  const retried=r.weapons&&r.remaining===130&&!r.first&&!p.mission.yardWatchConfirmed&&expeditionHostiles().length===10;
  const clock=yardObjective();flight.pos=V.add(clock.pos,[0,0,140]);signalYardWatch(clock);
  const radiator=yardObjective();flight.pos=V.add(radiator.pos,[0,0,140]);signalYardWatch(radiator);
  function fightGuards(){for(let i=0;i<6;i++)hurt(yardShip('escort'+i),5000)}
  if(${guardsFirst})fightGuards();
  hurt(yardShip('battery1'),5000);updateYardFlight(2);const interrupted=r.first&&r.remaining==null;
  r.heard.push('one');updateYardFlight(.2);const secondClock=r.secondClock&&r.remaining>129;
  const reserve=r.remaining;save();startPilot('classic');s=expeditionState();r=s.heartwaterFlight;
  const resumed=r.remaining===reserve&&!yardShip('battery1')&&yardShip('battery0')&&p.mission.yardPatients.length===2;
  hurt(yardShip('battery0'),5000);updateYardFlight(.1);const board=s.phase==='board'&&r.remaining==null;
  if(!${guardsFirst})fightGuards();const guards=expeditionHostiles().filter(e=>e.yardScreen);
  const survivors=r.six&&guards.length===2&&guards.every(e=>!isHostile(e))&&p.kills===8;
  const departing=guards[0],pos=departing.pos.slice(),hp=departing.health;
  hurt(departing,5000);moveYardShip(departing,1);const escaped=departing.health===hp&&dist(pos,departing.pos)>0&&p.kills===8;
  r.heard.push('yardCarCall','free');updateYardFlight(yardBoardTime+.1);const release=s.phase==='release';
  `);for(const k of ['clockOne','retried','interrupted','secondClock','resumed','board','survivors','escaped','release'])assert.ok(run(k),k+' guardsFirst='+guardsFirst);
 }
});

test('Glass Heron clears the last siding, holds for four pursuers and crosses the hole with Kade and Onda',()=>{
 const run=game(true);run(`
 mountViewer=()=>{};const records=new Map();localStorage.getItem=k=>records.get(k)||null;localStorage.setItem=(k,v)=>records.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',mission:{source:'story',index:7,step:3,n:0,system:'Honshu',yardRevision:2}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.heronEscort,h=yardShip('heron'),onda=yardShip('onda'),hole=yardPortal();
 updateYardFlight(.1);const sailing=h.pos.slice();moveYardShip(h,.25);const leaves=dist(sailing,h.pos)>0&&r.calls.includes('heronGather');
 h.pos=V.add(heronSidingExit,[501,0,0]);updateYardFlight(.05);const outside=!r.siding;
 h.pos=V.add(heronSidingExit,[499,0,0]);onda.pos=V.add(hole.pos,[18001,0,0]);flight.pos=V.add(hole.pos,[8100,120,0]);updateYardFlight(.05);
 const turned=r.siding&&!r.contacts&&heronEscortObjective(s)===h;
 h.health=610;checkHeronDamage(s);checkHeronDamage(s);const hullCall=r.calls.filter(k=>k==='heronHalf').length===1;
 onda.pos=V.add(hole.pos,[17999,0,0]);updateYardFlight(.05);let guards=expeditionHostiles();
 const four=s.phase==='intercept'&&guards.length===4&&guards.every((e,i)=>e.heronPursuer&&e.faction==='Rheinland Military'&&Math.abs(dist(e.pos,flight.pos)-(2500-25*i))<.001);
 const anchor=h.pos.slice();h.vel=[0,0,0];moveYardShip(h,.5);const stopped=dist(h.pos,anchor)===0;
 guards[0].cloak=0;hurt(guards[0],5000);save();startPilot('classic');s=expeditionState();r=s.heronEscort;h=yardShip('heron');onda=yardShip('onda');hole=yardPortal();
 const resumed=expeditionHostiles().length===3&&h.health===610&&s.heartwaterCheckpoint.mission.expeditionState.lost.length===0;
 for(const fighter of expeditionHostiles()){fighter.cloak=0;hurt(fighter,5000)}
 onda.pos=V.add(hole.pos,[801,0,0]);updateYardFlight(.1);const rejoin=r.fought&&!r.atHole&&s.phase==='run';
 onda.pos=V.add(hole.pos,[799,0,0]);updateYardFlight(.1);r.heard.push('aftPermission');updateYardFlight(.1);
 flight.pos=hole.pos.slice();const waiting=r.cleared&&!expeditionCrossing(hole)&&holdHeronHole(s,hole)&&r.waiting;manualFlight();const canceled=!r.waiting;
 for(const role of ['onda','kade','heron'])yardShip(role).pos=V.add(hole.pos,[0,100,0]);const grouped=expeditionCrossing(hole);
 h.shield=17;finishExpeditionLeg();p.system='Chugoku';spawnLocal();enterFlight();
 const intact=yardShip('heron').health===610&&yardShip('heron').shield===17;
 `);for(const k of ['leaves','outside','turned','hullCall','four','stopped','resumed','rejoin','waiting','canceled','grouped','intact'])assert.ok(run(k),k);
});

test('the three excavated ports retain an open receiving cut and distinct mineral beds',()=>{
 const run=game();
 const reports=run(`[Landmarks.spireRock(),Landmarks.amberRock(),Landmarks.badlandsRock()].map(rock=>{
  const ray=(x,y)=>orientedMeshContact(rock,[0,0,0],V.basis(0,0,0),1,[x,y,-171],[0,0,1])?.distance;
  const wall=new Set();
  for(let i=0;i<rock.p.length;i+=3){
   const [x,y,z]=rock.p.slice(i,i+3);
   if(z>-145&&z<-95&&Math.hypot(x,y)<55)wall.add(rock.c.slice(i,i+3).map(v=>Math.round(v*255)).join(','));
  }
  return {clear:[-18,0,18].every(x=>[-10,0,10].every(y=>ray(x,y)>80&&ray(x,y)<88)),
   finite:[rock.p,rock.c,rock.n].every(a=>a.every(Number.isFinite)),wall:[...wall]};
 })`);
 for(const r of reports){
  assert.ok(r.clear&&r.finite);
  assert.ok(r.wall.length>50,'Carry the stone colour through the bore');
 }
 assert.equal(new Set(reports.map(r=>r.wall.join('/'))).size,3);
});
test('Brass Spire has four charted holes, six batteries and a navigable receiving cut in the basalt',()=>{
 const run=game();const result=run(`(()=>{p.system='Chugoku';spawnLocal();enterFlight();
  const port=yardPort(),berth=berthFrame(port);
  const chart=spirePorts.every(([name,x,z])=>dist(laneRoutePort(name).pos,[x,0,z])<.001);
  const field=hazardZones[0],outside=expeditionPortal('hole','Honshu').pos;
  const cloud=environmentAt(outside),pocket=environmentAt(port.pos);
  flight.pos=outside.slice();updateSpireRocks();const stone=world.find(e=>e.spireStone),pos=stone.pos.slice(),id=stone.spireStone;
  flight.pos=V.add(outside,[9000,0,0]);updateSpireRocks();const unloaded=!world.some(e=>e.spireStone===id);
  flight.pos=outside.slice();updateSpireRocks();const returnRock=world.find(e=>e.spireStone===id);
  const repeats=!!returnRock&&dist(returnRock.pos,pos)===0;
  const axis=V.mul(berth.axis,-1),rock=Landmarks.spireRock(),basis=V.basis(port.yaw,port.pitch,port.roll);
  const interior=orientedMeshContact(rock,port.pos,basis,1,berth.mouth,axis);
  const wall=orientedMeshContact(rock,port.pos,basis,1,mountToWorld([75,0,-250],port.pos,basis,1),basis[2]);
  const noPlanet=!world.some(e=>e.kind==='planet'||e.kind==='lane');
  const six=world.filter(e=>e.spireBattery).length===6;
  const zones=field.r===100000&&cloud.sensorRange===1300&&pocket.sensorRange===10000&&!pocket.stellarDamage;
  observeContact(port,'Landing clearance');const entry=Object.values(p.notebook).find(e=>e.brassSpire);
  let rockRendered=false;const view=notebookModel(entry,{mesh:key=>{if(key==='brass-spire-rock')rockRendered=true}});view.extra();
  const fitted=p.ship;p.ship=U.ships.findIndex(h=>h.name==='Bale');
  const gateClear=!berthBodyContact(port,(mesh,at,b,size)=>sweepHullMesh(shipMesh(ship().model),berth.mouth,berth.inside,berth.basis,pilotHullScale,mesh,at,b,size));p.ship=fitted;
  const hardware=interior&&interior.distance>65&&wall&&wall.distance<155&&gateClear;
  p.brassSpireSurvey=0;spawnLocal();const legacy=!yardPort().brassSpire&&dist(yardPort().pos,[-6700,780,17800])<.001;
 return {chart,six,noPlanet,zones,unloaded,repeats,hardware,rockRendered,legacy};})()`);for(const [name,value] of Object.entries(result))assert.ok(value,name);
});

test('the Brass Spire watch releases the convoy on Kade’s fifth call and settles the account on landing',()=>{
 const run=game(true);const result=run(`(()=>{mountViewer=()=>{};const records=new Map();localStorage.getItem=k=>records.get(k)||null;localStorage.setItem=(k,v)=>records.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:7,system:'Chugoku',mission:{source:'story',index:7,step:4,n:0,system:'Chugoku',yardRevision:2,
   yardPatients:[{name:'Masu',state:'aboard'},{name:'Iri',state:'lost'}],expeditionHull:{heron:615},serpentShields:{heron:67}}});
  spawnLocal(false,{e:{kind:'hole',portalIndex:0},previous:'Honshu',axis:[0,0,1]});enterFlight();
  let s=expeditionState(),r=s.spireArrival,ship=yardShip('heron'),watch=yardShip('patrol'),port=yardPort();
  const picket=dist(watch.pos,spirePicket)<.01&&world.filter(e=>e.spireBattery).every(e=>!isHostile(e));
  const start=ship.pos.slice();updateYardFlight(.05);moveYardShip(ship,.1);
  const stationary=!r.inbound&&dist(ship.pos,start)===0&&r.calls.join()===spireArrivalCalls.join();
  let i=0;while(!r.inbound&&i++<1200){updateYardFlight(.1);updateRadio(.1)}
  const ordered=r.heard.includes('spireCourse')&&!r.heard.includes('spireCase');moveYardShip(ship,.2);
  const moved=dist(start,ship.pos)>0;ship.pos=spireMooring.slice();moveYardShip(ship,.1);
  flight.pos=V.add(port.pos,[0,0,2001]);updateYardFlight(.2);const specific=!r.permit&&r.moored&&ship.health===615&&ship.shield===67;
  save();startPilot('classic');s=expeditionState();r=s.spireArrival;port=yardPort();ship=yardShip('heron');
  const reload=r.inbound&&!r.permit&&r.moored&&dist(ship.pos,spireMooring)<.01;
  flight.pos=V.add(port.pos,[0,0,1999]);updateYardFlight(.1);const cash=p.credits;
  const permitted=s.phase==='berth'&&yardObjective()===port&&dockingAllowed(port)&&!p.port&&!p.mission.spireSettlement;
  dockAt(port);const land=p.credits===cash+10000&&p.mission.spireSettlement&&p.mission.spireRecalled.includes('spireLand');
  save();startPilot('classic');dockAt(yardPort());paySpireArrival(p.mission);
  const packet=world.find(e=>e.spireFreighter);const boarded=packet&&packet.health===615&&packet.shield===67;
  for(let i=0;i<1700&&p.spireFreighter.link!==1;i++)updatePortDeparture(.1);
  const quay=p.spireFreighter.phase==='unloading'&&p.spireFreighter.link===1&&packet.thrust===0;
  const atQuay=packet.pos.slice();save();startPilot('classic');
  const persisted=dist(world.find(e=>e.spireFreighter).pos,atQuay)<.01&&p.spireFreighter.link===1;
  const cameraBefore=renderer.cam;stationPage('spireWindow-quay');const gallery=lastPortTab==='spireWindow-quay'&&renderer.cam!==cameraBefore;
  const once=p.credits===cash+10000&&p.rep['Blood Dragons']===65&&p.rep['Kusari State Police']===-80&&spireCommercialFactions.every(f=>p.rep[f]===-65);
  stationPage('yard');for(let j=0;j<40&&p.mission;j++){const key=yardLines('hold')[p.mission.yardLine||0];yardRoomAction(key==='choiceEnd'?'lend':'next')}
  const settled=p.chapter===8&&p.heronSecured&&p.yardRescued.join()==='Masu'&&p.credits===cash+11600&&p.rep['Blood Dragons']===65;
 return {picket,stationary,ordered,moved,specific,reload,permitted,land,boarded,quay,persisted,gallery,once,settled};})()`);for(const [name,value] of Object.entries(result))assert.ok(value,name);
});

test('Onda keeps the second offer at the bar across a reload and waits for independent earnings',()=>{
 const run=game(true);run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,rank:15,system:'Chugoku',port:'Kyoto Base',heronSecured:true,yardSlip:'copy'});beginStoryInterval();spawnLocal();stationPage('concourse');`);
 assert.equal(run('p.storyWork.target-pilotWorth()'),30000);
 run('p.credits+=29999;startMission("story",8)');assert.equal(run('archRoom()'),null);
 run("p.credits++;stationPage('arch');while(archLines('map')[p.archBookmark||0]!=='offer')archRoomAction('next');archRoomAction('later');save();startPilot('classic');stationPage('arch')");
 assert.equal(run('p.mission'),null);assert.equal(run('p.rank'),16);assert.match(run('ui.innerHTML'),/Sumi needed the table back/);
 run("archRoomAction('next');archRoomAction('next');archRoomAction('sign')");
 assert.equal(run("archLines('map')[p.mission.archLine]"),'ask');assert.equal(run('p.mission.archRevision'),2);
 run("while(archRoom())archRoomAction('next')");assert.equal(run('p.archDeferred'),undefined);assert.equal(run('expeditionLeg()'),'archDeparture');
});

test('Silent Arch departure records the flight orders at their own ranges and restores the pilot’s hold',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Chugoku',port:null,mission:{source:'story',index:8,system:'Chugoku',step:1,n:0,archRevision:2}});
 spawnLocal();enterFlight();AudioDeck.setVoice(false);let s=expeditionState(),r=s.archDeparture,onda=expeditionShip('onda'),hole=archPortal();
 const advance=()=>{if(radio)radio.time=0;updateArchDeparture(s)},range=n=>{flight.pos=V.add(hole.pos,[-n,0,0])};
 range(14001);advance();advance();`);
 assert.equal(run('r.marked&&!r.called'),true);assert.equal(run("!!expeditionShip('kade')"),false);
 run('range(13999);advance();range(3001);for(let i=0;i<9;i++)advance()');
 assert.equal(run('r.heard.join(",")'),'archPassage,archWhere,archPatrolChannel,archAnswerBack,archReason,archIsarNews,archPower,archFollow');assert.equal(run('!!r.near'),false);
 run('range(2999);advance();advance();advance();range(1001);advance()');
 assert.equal(run("r.heard.at(-1)"),'archQuietApproach');assert.equal(run('!!r.aperture'),false);
 run("range(999);advance();advance();advance();range(42);holdArchDeparture(hole);manualFlight()");
 assert.equal(run('!!r.waiting'),false);
 run("holdArchDeparture(hole);save();startPilot('classic');s=expeditionState();r=s.archDeparture;onda=expeditionShip('onda');hole=archPortal()");
 assert.equal(run('r.waiting'),true);assert.equal(run('r.heard.length'),10);assert.equal(run('archDepartureReady()'),false);
 run("hurt(onda,2000,2000,'pulse',false);onda.pos=V.add(hole.pos,[45,0,0]);updateArchDeparture(s);while(transit)updateTransit(.1)");
 assert.equal(run('p.system'),'Tohoku');assert.equal(run("expeditionShip('onda').health"),666);assert.equal(run("expeditionShip('onda').shield"),0);
});

test('Silent Arch has two charted passages, a working ore lift, radiation shelf and a 1.2 km fog limit',()=>{
 const run=game();run(`p=newPilot('free');p.system='Tohoku';p.port='Ryuku Base';spawnLocal();
 const port=laneRoutePort('Ryuku Base'),hole=expeditionPortal('hole','Chugoku'),east=expeditionPortal('hole','Hokkaido');
 const lift=t=>{let y;visitSilverSpire(port,{mesh:(key,fn,at)=>{if(key==='silver-ore-lift')y=at[1]}},V.basis(),t);return y};
 const intake=berthFrame(port),farField=V.add(silverFields[1].pos,[100,0,300]);`);
 assert.equal(run('world.filter(e=>e.kind==="planet"||e.kind==="lane").length'),0);assert.equal(run('world.filter(e=>e.archCrag).length'),9);
 assert.equal(run('hole.pos.join(",")'),'-59029,0,16706');assert.equal(run('east.pos.join(",")'),'-48041,1000,34322');
 assert.equal(run('world.filter(e=>e.silverSupply&&e.routeDestination===port.id).length'),2);
 assert.equal(run('world.filter(e=>e.spireBattery).length'),3);assert.equal(run('environmentAt(silverFields[0].pos).sensorRange'),1200);
 assert.equal(run('environmentAt(port.pos).density'),0);assert.ok(run('silverViewFog(port.pos,environmentAt(port.pos)).density')>0);assert.equal(run('environmentAt([-38282,1099,19725]).radiation'),20);
 assert.equal(run('environmentAt([-38282,1101,19725]).radiation'),0);assert.equal(run('environmentAt([8999,0,0]).stellarDamage'),10000);
 assert.ok(run('lift(10)-lift(0)')>15);assert.equal(run('hasFixedBerth(port)&&hasShutters(port)'),true);
 run("stationPage('silverWindow-lift');const t=worldClock;updatePortDeparture(.2);stationPage('silverWindow-cut')");assert.equal(run('lastPortTab'),'silverWindow-cut');assert.ok(run('worldClock-t')>.19);
 run('flight.pos=farField;updateSilverRocks();const stone=world.find(e=>e.silverCell);p.spireMined={[stone.spireStone]:true};flight.pos=port.pos;updateSilverRocks();flight.pos=farField;updateSilverRocks()');
 assert.equal(run('world.some(e=>e.spireStone===stone.spireStone)'),false);
 run("delete p.silentArchSurvey;p.port=null;p.loc={pos:[123,45,678]};spawnLocal(true)");
 assert.equal(run('flight.pos.join(",")'),'123,45,678');assert.equal(run('laneRoutePort("Ryuku Base").pos.join(",")'),'-8800,650,-9600');
});

test('each Silver Spire patrol waits for its own 2.5 km crossing, reveals at 1 km and withdraws at the lift',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tohoku',chapter:8,port:null,mission:{source:'story',index:8,step:2,n:0,system:'Tohoku',archRevision:2}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.silverFlight;
 const at=(pos,d)=>{flight.pos=V.add(pos,[0,d,0])};
 const tick=()=>{if(radio)radio.time=0;updateArchFlight(.1)};
 for(let i=0;i<4;i++){
  at(silverPatrolSites[i],2501);updateSilverPatrols(s,.1);if(r.patrols[i])throw Error('Early intercept');
  at(silverPatrolSites[i],2499);updateSilverPatrols(s,.1);
  const lead=expeditionShip('picket'+i+'-0');if(!lead||archActors('picket'+i+'-').length!==4||isHostile(lead)||sensorVisible(lead))throw Error('Hidden wing '+i);
  at(lead.pos,1001);updateSilverPatrols(s,.1);if(r.patrols[i].engaged)throw Error('Early reveal');
  at(lead.pos,999);updateSilverPatrols(s,.1);if(!isHostile(lead)||!sensorVisible(lead))throw Error('Missing reveal');
 }
 const damaged=expeditionShip('picket1-0');hurt(damaged,95,95,'pulse',false);const hp=damaged.health;save();startPilot('classic');s=expeditionState();r=s.silverFlight;
 const port=laneRoutePort('Ryuku Base');at(port.pos,9100);for(let i=0;i<15;i++)tick();`);
 assert.equal(run('r.marked&&!r.half'),true);assert.equal(run('expeditionShip("picket1-0").health'),run('hp'));
 assert.equal(run('expeditionShips().filter(e=>e.silverWing!=null).length'),7);
 run('at(port.pos,8999);tick();at(port.pos,4999);tick();at(port.pos,1501);tick()');
 assert.equal(run('r.half&&r.near&&!r.inside'),true);
 run('at(port.pos,1499);tick();const sampled=r.liftHeight;for(let i=0;i<12;i++)tick();save();startPilot("classic");s=expeditionState();r=s.silverFlight');
 assert.equal(run('r.joined&&r.inside'),true);assert.equal(run('archObjective()===archPort()'),true);assert.ok(run('r.liftHeight')>=run('sampled'));
 run('updateSilverPatrols(s,6);for(let i=0;i<6;i++)tick()');
 assert.equal(run('archActors("picket").length'),0);assert.equal(run('r.heard.length'),13);
 run('at(archPort().pos,14751);tick()');assert.equal(run('s.phase'),'approach');
 run('at(archPort().pos,14749);tick()');assert.equal(run('s.phase'),'patrol');assert.equal(run('archActors("advance").length'),7);
 assert.ok(Math.abs(run('dist(flight.pos,r.ambushAt)')-2500)<.001);
});

for(const give of [false,true])test('Golden Anchor remembers the copy Rook '+(give?'gave to Senet':'kept in his pocket'),()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.riftSurvey=1;p.vossQuestion='pilot';
 const index=ClassicStory[4].steps.findIndex(s=>s.quillRoom==='dig'),st=ClassicStory[4].steps[index];
 p.system=st.system;p.port=st.targetName;p.mission={source:'story',index:4,step:index,system:p.system,n:0,quillRevision:1,universityOffer:true};
 const notes=()=>Object.values(p.notebook).filter(e=>e.id==='voss-docket');
 recordObservation('artifact','voss-docket','Voss’s blue docket','At the university table with Voss');
 const original=notebookModel(notes()[0]);
 mountViewer=()=>{};spawnLocal();showExpeditionRoom();
 const advance=()=>expeditionRoomAction(({beacon:'shelf',fieldFootsteps:'walk',stone:'show',trenchLeave:'ramp',rackCall:'stow'})[goldenCue()]||'next');
 for(let i=0;i<12&&goldenCue()!=='dig';i++)advance();
 let draws=0;viewerFrame=()=>{draws++};
 updateGoldenScene(90);startPilot('classic');
 const offered=draws===1&&goldenCue()==='dig'&&ui.innerHTML.includes('GA 4716')&&ui.innerHTML.includes('Let Kade answer');
 expeditionRoomAction('${give?'give-docket':'next'}');startPilot('classic');
 const reply=goldenCue()==='voss'&&p.docketCustody==='${give?'senet':'rook'}';
 for(let i=0;i<40&&goldenCue()!=='rackRelease';i++){
  if(goldenCue()==='panelCut'){expeditionRoomAction('light');expeditionRoomAction('trace')}else advance();
 }
 startPilot('classic');
 const copy=notebookModel(notes()[0]),tally=ui.innerHTML.includes('Nell’s count');
 const memo=notebookNote(notes()[0]);
 expeditionRoomAction('board');`);
 assert.ok(run('offered&&reply&&notes().length===1&&p.mission.goldenVisit.briefing&&counter.spin'));
 assert.equal(run('tally&&!!p.vossStamps'),give);
 assert.equal(run('copy.mesh.p.length>original.mesh.p.length&&copy.key!==original.key'),give);
 assert.match(run('memo'),give?/Six pencil marks/:/pocket/);
});

test('Golden Anchor dust drifts across the cut and each jet lifts grit only near the deck',()=>{
 const run=game();
 run(`const gusts=(time,...hulls)=>{
  const sheets=[];
  goldenDust({card(path,pos,width,angle,flip,alpha,add,axes){
   if(!/^golden-dust[/][012]$/.test(path)||add||!pos.every(Number.isFinite)||!(alpha>=0&&alpha<=1)||!(V.len(axes[1])<.3))throw Error('Invalid dust sheet');
   sheets.push({pos,width});
  }},{eye:[0,10,750],basis:V.basis()},time,hulls);
  return sheets;
 };
 const ground={pos:[-5,2,895],clearance:2,wash:1},wind=gusts(1),shift=gusts(1.25);
 const jets=(...craft)=>gusts(1,...craft).filter(s=>s.width<20);`);
 assert.ok(run('wind.length>0&&wind.some((s,i)=>s.pos[0]<shift[i].pos[0])'));
 assert.equal(run('jets({...ground,wash:0},{...ground,pos:[13,22,850]}).length'),0);
 assert.ok(run('jets(ground).length>0&&jets(ground,{...ground,pos:[13,2,895]}).length===2*jets(ground).length'));
});

test('the landing deck occludes sunlight above the Golden Anchor wash',()=>{
 const run=game();
 const probe=run(`(()=>{
  const {sunMap:map}=Landmarks.goldenCanyon(true),cx=1.3*Math.sin(895/180);
  const height=(x,z)=>map.pixels[Math.floor((z-map.z0)*map.density)*map.w+Math.floor((x-map.x0)*map.density)]/map.density-2;
  return {deck:height(cx,40),shed:height(cx+2.4,45.4-1.25*1.2),wash:height(cx,38),preview:!!Landmarks.goldenCanyon(false).sunMap};
 })()`);
 assert.ok(probe.deck>=-.05&&probe.shed>=1.1&&probe.wash<-.3&&!probe.preview,JSON.stringify(probe));
});

for(const custody of ['rook','tally'])test('Wick Sound compares the stone to the print with the '+custody+' copy',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Omega-3';p.port='Wick Sound Survey Station';p.senetPanels='aboard';
 p.docketCustody='${custody}';p.havenStone={evidence:'ticket'};
 const i=ClassicStory[4].steps.findIndex(s=>s.quillRoom==='darkroom');
 p.mission={source:'story',index:4,step:i,n:0,system:p.system,quillRevision:1,escapeCollar:true};
 mountViewer=()=>{};spawnLocal();showExpeditionRoom();
 wickSceneAction('compare');const empty=!p.wickComparison&&!ui.innerHTML.includes('14 Mar · Pryce');
 wickSceneAction('print');const exposed=ui.innerHTML.includes('14 Mar · Pryce');
 for(const action of ['next','next','next','compare'])wickSceneAction(action);
 startPilot('classic');const held=p.mission.wickVisit.compare&&!counter.spin&&ui.innerHTML.includes('Rook’s notebook');
 wickSceneAction('compare');wickSceneAction('compare');wickSceneAction('window');
 const left=!p.mission.wickVisit.compare&&p.mission.quillLine===5;
 const entries=Object.values(p.notebook).filter(e=>e.id==='kez-stone'),note=notebookNote(entries[0]);`);
 assert.ok(run("empty&&exposed&&held&&left&&p.wickComparison&&entries.length===1&&note.includes('half-ticket')"));
 assert.equal(run("note.includes('Nell’s count')"),custody==='tally');
 assert.equal(run("note.includes('Two signatures')"),custody==='rook');
});

test('Wick apron contact light follows the ship, the landing feet and the hoist',()=>{
 const run=game();
 const state=run(`(()=>{
  p=newPilot('classic');
  const map=wickContactLight(),axes=V.basis(-.18);
  const sample=(x,z)=>map.pixels[Math.floor((z-map.z0)*map.density)*map.w+Math.floor((x-map.x0)*map.density)];
  const clear=sample(1.47,.91),hoist=sample(1.09-20/48,.92+21/48);
  const feet=parkedGearSockets(shipMesh(ship().model)).map(([x,,z])=>{
   const pt=mountToWorld([x*1.08,0,z*1.035],[1.04,0,1.07],axes,1/48);
   return sample(pt[0],pt[2]);
  });
  const reused=wickContactLight()===map;
  p.ship=U.ships.findIndex(h=>h.model!==ship().model);
  return {clear,hoist,feet,reused,changed:wickContactLight()!==map};
 })()`);
 assert.ok(state.reused&&state.changed&&state.clear===255&&state.hoist<80&&state.feet.length===3&&state.feet.every(v=>v<72),JSON.stringify(state));
});

test('Wick approach velocities match the view through the glass and stop at the orbital fixes',()=>{
 const run=game();
 run(`const s={age:4,alertAt:1},port={pos:[1,2,3],yaw:0,pitch:0,roll:0};
 const track=age=>{s.age=age;wickVisitors(port,s);approachWickWindows(s);
   return world.filter(e=>e.wickVisitor||e.wickPicket!=null).map(e=>({pos:e.pos,vel:e.vel}))};
 const before=track(3.999),mid=track(4),after=track(4.001),stop=track(11),parked=track(16);`);
 assert.ok(run('mid.length===9&&mid.every((e,i)=>dist(e.vel,V.mul(V.sub(after[i].pos,before[i].pos),500))<.00001&&V.len(e.vel)>0)'));
 assert.ok(run('stop.every((e,i)=>dist(e.pos,parked[i].pos)<.00001&&V.len(e.vel)===0)'));
});

test('Wick perimeter holds the station in frame and carries the intercepted call and leaks through a reload',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Omega-3';p.port='Wick Sound Survey Station';p.senetPanels='aboard';
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='breakout'),n:0,system:p.system,quillRevision:1,wickPrint:true};
 spawnLocal();launch();const seat=!wickBreakupCameraActive();finishApproach();
 const cam=flightCamera(0),framed=V.dot(cam.basis[2],V.unit(V.sub(wickSite(),cam.eye)))>.99;
 const leaks=e=>{const points=[];drawWickBreaches({glow:pos=>points.push(pos),beam(){}},e,V.basis(e.yaw,e.pitch,e.roll),e.wickPart??null);return points};
 const current=()=>leaks(laneRoutePort('Wick Sound Survey Station'));
 const cold=!current().length;updateExpedition(.5);const first=current().length;
 updateRadio(10);updateExpedition(5.5);
 const line=radio.flightOrder==='wickRefusal'&&radio.speaker==='Wick perimeter channel'&&VoiceBank.canonical(radio.speaker)==='Hanne Voll';
 const hot=current();updateRadio(.8);const time=radio.time;save();startPilot('classic');updateExpedition(.001);
 const restored=radio.flightOrder==='wickRefusal'&&Math.abs(radio.time-time)<.01&&dist(hot[0],current()[0])<.001;
 updateRadio(10);updateExpedition(4.1);
 const once=radio.flightOrder==='brawl'&&expeditionState().wickAssault.heard.filter(k=>k==='wickRefusal').length===1;
 const parts=world.filter(e=>e.wickPart!=null),torn=parts.length===3&&parts.every(e=>leaks(e).length>0);
 p.wickFractureAge=2;parts.forEach(positionWickFragment);
 const gallery=parts.find(e=>e.wickPart===1),attached=dist(leaks(gallery)[0],wickGalleryPoint(gallery,wickBreaches[0][2]))<.001;
 p.wickFractureAge=18;const cooled=parts.every(e=>!leaks(e).length);
 respawn();const retry=expeditionState().age===0&&!current().length&&!p.wickDestroyed;`);
 for(const key of ['seat','framed','cold','first>0&&hot.length>first','line','restored','once','torn','attached','cooled','retry'])assert.ok(run(key),key);
});

test('Amber Crossing links three actual saved transmissions only once Senet recognizes Voll',()=>{
 const run=game();
 run(`const call=k=>recordTransmission(quillTalk[k][1],quillTalk[k][0]);
 call('wickRefusal');call('defect');const before=wickRecordings();
 call('vollWitness');call('wickRefusal');const note=wickRecordings();
 const picked=[...note.matchAll(/playcomm:([0-9]+)/g)].map(m=>recorderEntry(Number(m[1]))[0]);
 p.transmissions.shift();const old=wickRecordings();`);
 assert.equal(run('before+old'),'');
 assert.equal(run("picked.join('/')"),'Wick perimeter channel/Hanne Voll/Mara Senet');
});

test('Margravine can recover an interrupted broadside once clear but respects a manual exit or active helm',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=4;p.system='Cambridge';p.port=null;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='defectors'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();const s=expeditionState();s.phase='attack';s.pass={start:4};s.margravineRun={revealed:true};
 flight.throttle=0;simTime=14;s.age=12;
 takeHit(1,'laser');const returnedToHelm=!vollCameraActive()&&s.pass.interruption;
 s.margravineRun.fuseAt=12;simTime+=3;s.age+=1.4;resumeMargravineCamera(s);const waited=!vollCameraActive();
 s.age+=.2;resumeMargravineCamera(s);const resumed=vollCameraActive()&&s.pass.resumeAt===s.age;
 leaveFlightBroadcast();resumeMargravineCamera(s);const skipped=!vollCameraActive();
 s.pass={start:4};delete s.margravineRun.fuseAt;takeHit(1,'laser');
 flight.throttle=.2;resumeMargravineCamera(s);flight.throttle=0;
 s.margravineRun.fuseAt=s.age;simTime+=3;s.age+=3;resumeMargravineCamera(s);
 const steered=!vollCameraActive()&&!s.pass.interruption;`);
 for(const key of ['returnedToHelm','waited','resumed','skipped','steered'])assert.ok(run(key),key);
});

for(const custody of ['tally','rook'])test('Tobin keeps the '+custody+' copy on the bench and the receipt in the notebook',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system=p.port='Leeds';p.senetPanels='aboard';p.docketCustody='${custody}';p.wickComparison=p.docketCustody==='tally';
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),n:0,system:p.system,quillRevision:1,wickPassage:true,quillLine:tobinHomeLines.indexOf('shopRack'),shopVisit:{age:0}};
 recordObservation('artifact',senetPanelEntry.id,senetPanelEntry.name,'At the trench');
 const field=notebookNote(senetPanelEntry);
 showTobinHome();expeditionRoomAction('copy');const missing=!p.mission.shopVisit.reading&&!ui.innerHTML.includes('GA 4716');
 recordObservation('artifact',blueDocket.id,blueDocket.name,'At the university');
 let lines=0;AudioDeck.speak=()=>lines++;showTobinHome();
 counter.heading=.49;counter.tilt=.62;counter.zoom=1.1;counter.spin=false;updateTobinHome(.1);
 expeditionRoomAction('copy');updateTobinHome(1);const inspected=p.mission.shopVisit.copyFocus===1&&ui.innerHTML.includes('Rook’s notebook');
 expeditionRoomAction('flip');updateTobinHome(.32);
 const copy=tobinFieldCopy(p.mission.shopVisit,0),height=copy.at[1]-2.2*copy.axes[0][1]*copy.scale;
 const turning=copy.angle>0&&copy.angle<Math.PI&&height>tobinCounterHeight;
 save();startPilot('classic');updateTobinHome(1);
 const restored=p.mission.shopVisit.reading&&p.mission.shopVisit.pageTurn===1&&ui.innerHTML.includes('Read the signatures')&&lines===1;
 expeditionRoomAction('copy');updateTobinHome(1);
 const returned=counter.heading===.49&&counter.tilt===.62&&counter.zoom===1.1&&p.senetPanels==='aboard';
 expeditionRoomAction('receipt');save();startPilot('classic');
 const note=notebookNote(senetPanelEntry),count=Object.values(p.notebook).filter(e=>e.id===senetPanelEntry.id).length;`);
 for(const key of ['missing','inspected','turning','restored','returned'])assert.ok(run(key),key);
 assert.ok(run("count===1&&note.startsWith(field)&&note.includes('inside GA 4716')&&!field.includes('receipt')"));
 assert.equal(run("note.includes('Six from the trench')"),custody==='tally');
 assert.equal(run("note.includes('print at Wick')"),custody==='tally');
 assert.equal(run("note.includes('Two signatures')"),custody==='rook');
});

test('Amber Crossing keeps all three ships separated and composed when the pilot banks or the viewport narrows',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=4;p.system='Cambridge';p.port=null;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='defectors'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();const state=expeditionState();
 state.defectorFix=V.add(flight.pos,[0,0,500]);expeditionPhase('hail');
 state.wickReturn.heard.push('vollContact');
 const pair=['defector0','defector1'].map(expeditionShip);
 const frame=(aspect,age)=>{
   const cam=vollCloseCamera(age,aspect),h=Math.tan(cam.fov/2),lens=[h*aspect,h];
   return [...pair.map(e=>e.pos),flight.pos].map(pos=>SpaceRenderer.prototype.project.call({cam,lens},pos));
 };
 const shots=[];
 for(const angles of [[0,0,0],[1.8,-.32,.61],[-2.6,1.35,-2.9]]){
   flight.direction=V.basis(...angles);
   for(let i=0;i<420;i++)for(const e of pair)moveHailingDefector(e,state,.05);
   if(dist(pair[0].pos,pair[1].pos)<16||pair.some(e=>dist(e.pos,flight.pos)<pilotModelRadius()+7))throw Error('Unsafe spacing');
   const [side,rise]=vollCloseFrame();
   for(const aspect of [1.6,.48,.4])for(const age of [8,26,43])shots.push(frame(aspect,age));
   for(const e of pair){
     const [,up,bow]=V.basis(e.yaw,e.pitch,e.roll);
     if(V.dot(up,rise)<.96||V.dot(bow,side)>-.98)throw Error('Broadside lost on bank');
     // Even a tiny residual drift across the fix can reverse the bearing.
     e.pos=V.add(e.pos,V.mul(side,-.25));
     moveHailingDefector(e,state,.05);
     if(V.dot(bow,V.basis(e.yaw,e.pitch,e.roll)[2])<.9999)throw Error('Nose swung during station keeping');
   }
 }`);
 const shots=JSON.parse(run('JSON.stringify(shots)'));
 for(const [lead,wing,rook] of shots){
  assert.ok([lead,wing,rook].every(q=>q.x>.08&&q.x<.92&&q.y>.08&&q.y<.92&&q.z>0),JSON.stringify([lead,wing,rook]));
  assert.ok(lead.x<wing.x&&wing.x<rook.x&&wing.y<lead.y&&lead.y<rook.y);
 }
 const [lead,wing,rook]=shots[0];
 for(const [point,x,y] of [[lead,.3,.42],[wing,.65,.25],[rook,.77,.71]]){
  assert.ok(Math.hypot(point.x-x,point.y-y)<.09,JSON.stringify(point));
 }
});

for(const choice of ['baker','hold','tobin'])test('Greyhaven breakfast · '+choice+' survives reload and gets one letter at the next port',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 mountViewer=()=>{};AudioDeck.unlock=()=>{};p=newPilot('classic');p.chapter=5;p.port=p.system='Leeds';p.senetSheltered=true;p.mission=null;
 p.credits=0;p.cargo={};p.cargoAge={};beginStoryInterval();spawnLocal();stationPage('concourse');
 doAction('pantry:hold');doAction('pantry:baker');doAction('pantry:unknown');const guarded=!p.quayBreakfast;
 p.credits=100;p.cargo['Food Rations']=1;beginStoryInterval();const cost=p.storyWork.target;
 p.mission={source:'job'};answerTobinBill('tobin');p.mission=null;const reserved=!p.quayBreakfast;
 stationPage('concourse');const offered=ui.innerHTML.includes('pantry:baker')&&ui.innerHTML.includes('pantry:hold')&&
   ui.innerHTML.includes('Independent flight')&&ui.innerHTML.includes('16,000 cr')&&!ui.innerHTML.includes('Hollis');
 doAction('pantry:${choice}');doAction('pantry:baker');doAction('pantry:hold');
 startPilot('classic');const order=p.quayBreakfast;
 const same=order.choice==='${choice}'&&cost===p.storyWork.target&&waitingForHollis()&&!ui.innerHTML.includes('pantry:hold');
 receiveTobinPost('Leeds');const early=!!order.reply;
 const berth=world.find(e=>e.kind==='station');dockAt(berth);
 const letter=order.reply,visible=ui.innerHTML.includes('pantry:file');receiveTobinPost(berth.name);
 doAction('pantry:file');save();startPilot('classic');
 const note=notebookNote({type:'planet',texture:'greyhaven'});
 const filed=p.quayBreakfast.read&&!ui.innerHTML.includes('pantry:file')&&note.includes(letter)&&note.includes(order.note);
 const once=p.log.filter(line=>line.includes('Private post · Tobin Hobbs')).length===1;`);
 for(const key of ['guarded','reserved','offered','same','!early','visible','filed','once'])assert.ok(run(key),key);
 assert.equal(run('p.credits'),choice==='baker'?52:100);
 assert.equal(run("p.cargo['Food Rations']"),choice==='hold'?0:1);
});

test('Kade connects a remote berth to the outbound route, preserving the return bore on reload',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,senetSheltered:true,greyhavenSurvey:true,system:'Leeds',port:'Stokes Mining Station',knownPassages:{}});
 spawnLocal();finishLaunch();flight.pos=escortExit(laneRoutePort('Stokes Mining Station'));updateWagerCall(12.1);radio.time=0;updateWagerCall(.01);
 const entry=wagerApproachLane();
 const correct=entry.laneRoute==='Leeds → Stokes Mining Station'&&!entry.laneForward&&getE(objectiveId)===entry;
 flight.pos=entry.pos.slice();transitStart(entry);updateTransit(.9);const at=flight.pos.slice(),age=transit.age;
 // The checkpoint must be made by the lane itself.
 startPilot('classic');
 const restored=transit?.e===wagerApproachLane()&&!transit.e.laneForward&&transit.age===age&&dist(flight.pos,at)<.01;
 for(let i=0;i<81;i++)updateTransit(.1);
 const mid=p.wagerRide.motion.age;
 startPilot('classic');
 const advanced=transit.age===mid&&mid>=8.75&&mid<9;
 updateTransit(transit.duration+1);
 const outbound=wagerApproachLane();
 const next=outbound.laneRoute==='Leeds → gate:New London'&&outbound.laneForward&&getE(objectiveId)===outbound&&!p.wagerRide;`);
 for(const key of ['correct','restored','advanced','next'])assert.ok(run(key),key);
});

test('a patrol can join midway in the outbound direction or fly straight to the gate when already there',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,senetSheltered:true,greyhavenSurvey:true,system:'Leeds',port:null,knownPassages:{}});
 spawnLocal();enterFlight();
 const head=escapeLane('Leeds → gate:New London'),relay=getE(head.gridRings[2]),exit=getE(head.mate);
 const axis=V.unit(V.sub(exit.pos,relay.pos));
 flight.pos=V.add(relay.pos,V.mul(axis,60));plotWagerCourse();
 const forward=wagerApproachLane()===relay&&wagerConnectionExit(relay)===exit;
 transitStart(relay);
 const correct=V.dot(transit.axis,axis)>.999;
 updateTransit(transit.duration+1);
 const border=world.find(e=>e.kind==='gate'&&e.destination==='New London');
 const arrived=routeTarget()===border;
 flight.pos=contactFix(border);plotWagerCourse();
 const direct=routeTarget()===border&&!wagerApproachLane();`);
 for(const key of ['forward','correct','arrived','direct'])assert.ok(run(key),key);
});

test('the shared Wager lane still advances an explicit local course without a reload',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,senetSheltered:true,greyhavenSurvey:true,system:'Leeds',port:null,knownPassages:{}});
 spawnLocal();enterFlight();flight.pos=escortExit(laneRoutePort('Stokes Mining Station'));plotWagerCourse();
 const border=world.find(e=>e.kind==='gate'&&e.destination==='New London');
 const entry=wagerApproachLane();plotLocalCourse(border);
 const shared=flight.localCourse.nextLane===entry.id;
 flight.pos=entry.pos.slice();transitStart(entry);updateTransit(transit.duration+1);
 const next=wagerApproachLane();
 const continuing=next!==entry&&flight.auto===next.id&&flight.localCourse.nextLane===next.id&&flight.localCourse.used.includes(entry.id);
 flight.pos=next.pos.slice();transitStart(next);updateTransit(transit.duration+1);
 const direct=routeTarget()===border&&flight.auto===border.id&&flight.localCourse.nextLane==null;`);
 for(const key of ['shared','continuing','direct'])assert.ok(run(key),key);
});

test('an intermediate Cobalt relay goes straight home toward the junction across a reload',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,senetSheltered:true,greyhavenSurvey:true,system:'Leeds',port:null,knownPassages:{}});
 spawnLocal();enterFlight();
 const home=escapeLane('Leeds → Stokes Mining Station'),relay=getE(home.gridRings[3]);
 flight.pos=relay.pos.slice();plotWagerCourse();save();startPilot('classic');
 const entry=wagerApproachLane();
 const homeward=entry.gridIndex===3&&wagerConnectionExit(entry).gridIndex===0;
 transitStart(entry);updateTransit(1);startPilot('classic');
 const inward=V.dot(transit.axis,V.unit(V.sub(home.pos,relay.pos)))>.999;
 updateTransit(transit.duration+1);
 const next=wagerApproachLane().laneRoute==='Leeds → gate:New London';`);
 for(const key of ['homeward','inward','next'])assert.ok(run(key),key);
});

test('a pilot-plotted course shows the right exit and keeps the choice through Continue',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:5,rank:10,senetSheltered:true,greyhavenSurvey:true,system:'Leeds',port:null});
 spawnLocal();enterFlight();
 const home=escapeLane('Leeds → Stokes Mining Station'),relay=getE(home.gridRings[3]);
 flight.pos=V.add(relay.pos,[0,600,0]);plotLocalCourse(laneRoutePort('Leeds'));
 const initial=localCourseGuides()[1].entity===home;
 save();startPilot('classic');
 const entry=getE(flight.localCourse.nextLane);
 const plotted=entry.gridIndex===3&&localCourseGuides()[1].entity.gridIndex===0&&plottedLaneExit(entry).gridIndex===0;
 transitStart(entry);updateTransit(transit.duration+1);
 const done=flight.auto===laneRoutePort('Leeds').id&&flight.localCourse.used[1]===escapeLane('Leeds → Stokes Mining Station').id;`);
 for(const key of ['initial','plotted','done'])assert.ok(run(key),key);
});

test('Voll’s marked passage accepts a docking approach before clearance without queuing a jump',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=4;p.system='Cambridge';p.port=null;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(q=>q.expedition==='defectors'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();const s=expeditionState(),hole=expeditionPortal('hole','Leeds');
 s.margravineSurvey=true;s.phase='guide';
 maneuver('dock',hole);`);
 assert.ok(run("flight.auto===hole.id&&flight.autoMode==='goto'&&!transit&&!expeditionCrossing(hole)"));
 run("flight.charge=1.4;maneuver('dock',hole)");
 assert.ok(run("flight.charge===1.4&&flight.auto===hole.id&&!transit"));
 run("s.phase='intercept';maneuver('dock',hole)");
 assert.ok(run("flight.auto==null&&!transit&&!expeditionCrossing(hole)"));
 run("s.phase='hole';maneuver('dock',hole)");
 assert.ok(run("flight.auto===hole.id&&flight.autoMode==='dock'&&expeditionCrossing(hole)"));
});

test('Greyhaven accepts an approach to the marked relay and waits for the freighter before coupling',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=4;p.system='Leeds';p.port=null;p.greyhavenSurvey=true;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='homeward'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();const s=expeditionState(),run=s.homeFlight,ring=greyhavenEscortRing(false);
 run.marked=true;flight.pos=V.add(ring.pos,[4100,0,0]);maneuver('dock',ring)`);
 assert.ok(run("flight.auto===ring.id&&!transit&&!expeditionEntrance()"));
 run("flight.pos=ring.pos.slice();maneuver('dock',ring)");
 assert.ok(run("heldDockOrder()?.target===ring&&flight.auto==null&&!transit"));
 run("manualFlight(false)");
 assert.ok(run("!heldDockOrder()&&!run.waiting"));
 run("maneuver('dock',ring);run.heard.push('homeBoard');updateGreyhavenHome(s)");
 assert.ok(run("!heldDockOrder()&&run.open&&transit?.lane&&transit.e===ring"));
});
