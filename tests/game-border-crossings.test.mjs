import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function surveyedCollectorFlight(){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.port=null;p.cressetSurvey=true;p.hearthSurvey=true;
 p.mission={source:'story',index:3,step:3,n:0,system:p.system,collectorSurvey:true,departureRevision:2};spawnLocal();enterFlight();
 flight.pos=slateSurveyPoint(-10157,150,77236);
 const s=outlawState(),u=s.collector,lab=laneRoutePort('Beckford Research Station'),lead=outlawShip('cruiser0'),gate=surveyGate('Magellan');`);
 return run;
}

test('Beckford’s collector station takes two physical hits from the lead cruiser before the final broadcast and breakup',()=>{
 const run=surveyedCollectorFlight();
 assert.equal(run("outlawGroup().filter(e=>e.outlawFoe).length"),21);
 assert.equal(run("Math.round(dist(lead.pos,lab.pos))"),4749);
 run(`collectorImpact(lab,{source:outlawShip('cruiser1').id},lab.pos);collectorImpact(lab,{who:'player'},lab.pos);
 const ignored=u.hits===0;u.attack=true;collectorImpact(lab,{source:lead.id},lab.pos);
 s.age=160;updateCollectorAssault(s,.1);const intact=!p.beckfordDestroyed&&u.hits===1;
 collectorImpact(lab,{source:lead.id},lab.pos);s.age+=7;updateCollectorAssault(s,.1);
 const shot=collectorCameraShot(s),hp=p.shield;takeHit(40);const held=hp===p.shield;
 snapshotOutlaws();const saved=JSON.stringify(p);readStore=()=>JSON.parse(saved);startPilot('classic');
 const restored=outlawState();restored.age+=7.99;updateCollectorAssault(restored,.1);
 const before=!p.beckfordDestroyed&&collectorCameraShot(restored)==='final';
 restored.age+=.01;updateCollectorAssault(restored,.1);updateCollectorAssault(restored,.1);
 const pieces=world.filter(e=>e.collectorFragment).length;`);
 assert.ok(run("ignored&&intact&&shot==='final'&&held&&before&&p.beckfordDestroyed&&pieces===4"));
});

test('Mair keeps hold of the ratchet and Kade steadies its clamp through every loaded and return stroke',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.system='Magellan';p.port='Mactan Base';p.wayfarerSurvey=1;
 p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.refugeRoom==='lantern'),n:0,departureRevision:2,system:p.system,refugeLine:1};
 spawnLocal();let person='',slip=0,pressGap=0,operators=new Set(),lastRotation=-1;
 renderer.mesh=(k,build,at,scale,axes)=>{
   if(typeof k!=='string')return;
   if(k.startsWith('arrival uniform '))person=k.slice(16);
   const pose=lanternPressPose(p.mission.seatPress);
   if(k.startsWith('tool grip ')){
     const goal=person==='mair'?pose.hand:V.add(lanternBench.clamp,[0,-.04,0]);
     slip=Math.max(slip,dist(mountToWorld([0,-.035,.09],at,axes,scale),goal));operators.add(person);
   }
   if(k==='Lantern pressure screw'){
     pressGap=Math.max(pressGap,Math.abs(at[1]-.153-lanternRailHeight(.5,pose.compression)-.005));
   }
 };
 showOutlawRoom();outlawRoomAction('inspect');outlawRoomAction('stroke');renderLanternWorkshop(.21);outlawRoomAction('stroke');
 const s=p.mission.seatPress,locked=s.target===1&&s.travel>0&&s.travel<1;
 const serialized=JSON.stringify(p);readStore=()=>JSON.parse(serialized);startPilot('classic');
 const restored=lastPortTab==='refuge'&&p.mission.seatPress.inside&&p.mission.seatPress.travel===s.travel;
 let reversed=false,observedReturn=false,previous=0,priorAngle=0;
 for(let stage=1;stage<=3;stage++){
   if(stage>1)outlawRoomAction('stroke');
   for(let j=0;j<40;j++){
     renderLanternWorkshop(.1);const pose=lanternPressPose(p.mission.seatPress);
     reversed||=pose.rotation<lastRotation-1e-7;
     observedReturn||=pose.angle<priorAngle&&Math.abs(previous-pose.rotation)<1e-7;
     previous=lastRotation=pose.rotation;priorAngle=pose.angle;
   }
 }
 const entry=p.notebook[JSON.stringify(['consignment','lantern-ejector-seat'])],view=notebookModel(entry,renderer);
 const held=p.mission.refugeLine;outlawRoomAction('next');const retained=p.mission.refugeLine===held;
 outlawRoomAction('inspect');outlawRoomAction('next');`);
 assert.ok(run("locked&&restored&&operators.size===2&&slip<.001&&pressGap<.0001&&!reversed&&observedReturn"));
 assert.ok(run("retained&&p.mission.refugeLine===2&&p.mission.seatPress.travel===3&&view.mesh===Landmarks.lanternSeat()&&notebookNote(entry).includes('eighteen millimetres')"));
});

test('the Lantern lookout tallies individual cutters and both unnamed visitors at the same desk after a reload',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.system='Magellan';p.port='Mactan Base';p.wayfarerSurvey=1;
 p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.refugeRoom==='lantern'),n:0,departureRevision:2,system:p.system,refugeLine:2};
 spawnLocal();showOutlawRoom();
 const legacy=lanternTrafficReturns();p.lanternFour=true;p.lanternMissing=['cutter1'];
 const lamps=lanternTrafficReturns(),signals=new Set(),marks=[],hands=[];
 let pencil,axis,knuckles,maxSlip=0;
 renderer.mesh=(key,m,pos,scale,axes)=>{
   if(key==='Lantern tally pencil'){pencil=pos;axis=axes[1]}
   if(key==='ledger writing hand 1')knuckles=mountToWorld([-.031,-.037,.117],pos,axes,scale);
   if(key.startsWith?.('Lantern crew lamp '))signals.add(key.slice('Lantern crew lamp '.length));
   if(key.startsWith?.('Lantern register '))marks.push(key.slice(17));
 };
 outlawRoomAction('desk');renderLanternWorkshop(.7);outlawRoomAction('next');
 const serial=JSON.stringify(p),near=p.mission.seatPress.deskApproach;
 readStore=()=>JSON.parse(serial);startPilot('classic');const restored=p.mission.seatPress.atDesk&&p.mission.seatPress.deskApproach===near;
 const retained=p.mission.refugeLine===2;marks.length=0;
 for(let i=0;i<16;i++){
   renderLanternWorkshop(.45);hands.push(pencil[1]);maxSlip=Math.max(maxSlip,dist(knuckles,V.add(pencil,V.mul(axis,.044))));
 }
 const tally=marks.slice(-6),desk=renderer.cam.eye.slice();outlawRoomAction('desk');renderLanternWorkshop(2);
 const visit=dist(desk,renderer.cam.eye);
 outlawRoomAction('next');`);
 assert.deepEqual([...run('legacy')],['home','home','home','off','home','home']);
 assert.deepEqual([...run('lamps')],['home','missing','home','home','home','home']);
 assert.ok(run("signals.has('missing')"));
 assert.deepEqual([...run('tally')],['home','missing','home','home','visitor','visitor']);
 assert.ok(run('restored&&retained&&visit>2&&p.mission.refugeLine===3&&Math.max(...hands)-Math.min(...hands)>.018'));
 assert.ok(run('maxSlip<.001'),'The pencil must stay between thumb and index');
});

test('Beckford gate requests wait for Kade to fly through and manual flight cancels a queued crossing',()=>{
 const run=surveyedCollectorFlight();
 run(`s.open=true;p.beckfordDestroyed=true;u.atGate=true;u.gaveUp=true;u.heard.push('firstThrough');
 const kade=outlawShip('kade');flight.pos=gate.pos.slice();
 maneuver('dock',gate);const waiting=u.waiting&&!transit;manualFlight();const cancelled=!u.waiting;
 updateCollectorAssault(s,.1);const blocked=!outlawCrossing(gate);
 kade.pos=V.add(gate.pos,[5,3,-40]);moveCollectorShip(kade,s,.05);updateCollectorAssault(s,.1);
 const ready=s.departed&&outlawCrossing(gate)&&!transit;`);
 assert.ok(run('waiting&&cancelled&&blocked&&ready'));
});

test('leaving the Beckford inspection wing beyond six kilometres restores the sortie at its departure checkpoint',()=>{
 const run=surveyedCollectorFlight();
 run(`const origin=flight.pos.slice();updateCollectorAssault(s,.1);
 flight.pos=V.add(outlawShip('kade').pos,[6100,0,0]);updateCollectorAssault(s,.1);
 const lost=mode==='dead'&&flight.collectorLost;retryCollectorSiege();
 const fresh=outlawState().collector;`);
 assert.ok(run("lost&&!flight.collectorLost&&mode==='flight'&&dist(flight.pos,origin)<1&&fresh.hits===0&&outlawGroup().length===22"));
});

test('Wayfarer’s system survey places both ports and independent gate and hole exits at their flight coordinates',()=>{
 const run=game();run(`p.system='Magellan';spawnLocal();const inlet=laneRoutePort('gate:New York'),shop=laneRoutePort('Freeport 4'),anchor=laneRoutePort('Mactan Base');
 const survey=dist(inlet.pos,shop.pos),separation=dist(laneRoutePort('gate:Manchester').pos,laneRoutePort('hole:Manchester').pos);
 const fog=environmentAt(anchor.pos),clear=environmentAt(shop.pos),east=environmentAt([58768,0,-4105]);
 const chunks=world.filter(e=>e.name.startsWith('Lantern ice shelf'));
 placeJumpArrival({e:{portalIndex:inlet.portalIndex},previous:'New York',axis:[0,0,1]});
 const aligned=Math.abs(V.dot(V.unit(flight.vel),V.basis(inlet.yaw,inlet.pitch)[2]))>.999;
 delete p.wayfarerSurvey;spawnLocal();const old=laneRoutePort('gate:New York');`);
 assert.equal(run('Math.round(survey)'),20218);
 assert.ok(run("separation>20000&&aligned&&fog.sensorRange===2000&&fog.barrier===1&&clear.density===0&&east.density===0&&east.crystals===1&&chunks.length===7"));
 assert.ok(run("old.pos[0]===-25600&&!world.some(e=>e.surveyedPath)"));
});

test('Wayfarer’s eleven trade rings carry ships through every surveyed aperture in either direction',()=>{
 const run=game();run(`p.system='Magellan';spawnLocal();
 const entries=world.filter(e=>e.laneForward&&e.surveyedPath),gaps=[];
 for(const head of entries){
  const rings=head.gridRings.map(getE);
  for(const path of [rings,rings.slice().reverse()]){
   const entry=path[0],exit=path.at(-1),axis=V.unit(V.sub(exit.pos,entry.pos));
   const ride=gridLaneRide(entry,V.sub(entry.pos,V.mul(axis,55)),[0,0,0],V.add(exit.pos,V.mul(axis,95)),axis,60);
   for(const ring of path.slice(1)){let lo=0,hi=ride.duration;
    for(let i=0;i<35;i++){const mid=(lo+hi)/2;if(V.dot(V.sub(gridLanePose(ride,mid).pos,ring.pos),axis)<0)lo=mid;else hi=mid}
    gaps.push(dist(gridLanePose(ride,hi).pos,ring.pos));
   }
  }
 }`);
 assert.equal(run("entries.map(e=>e.gridRings.length).sort().join(',')"),'5,6');
 assert.ok(run("gaps.length===18&&Math.max(...gaps)<.01"));
});

test('opening the pause menu replays an interrupted flight order when the pilot returns',()=>{
 const run=surveyedCollectorFlight();run(`let speaking=true,plays=0;
 AudioDeck.isSpeaking=()=>speaking;AudioDeck.speak=()=>{plays++;speaking=true};AudioDeck.stopVoice=()=>{speaking=false};
 radio=null;queueFlightOrders(u,'identify','seize');playFlightOrders(u,wayfarerTalk);
 openPage('pause');back();playFlightOrders(u,wayfarerTalk);
 const repeated=plays===2&&u.heard.length===0&&radio.flightOrder==='identify';
 speaking=false;playFlightOrders(u,wayfarerTalk);`);
 assert.ok(run("repeated&&u.heard.join(',')==='identify'&&radio.flightOrder==='seize'"));
});

test('Lantern Anchor has a solid ice core, an accessible collar and a moving shutter',()=>{
 const run=game();run(`p.system='Magellan';spawnLocal();enterFlight();const port=laneRoutePort('Mactan Base'),b=berthFrame(port);
 const behind=V.sub(port.pos,V.mul(b.axis,290)),surface=berthSurface(port,behind,b.axis,290);
 const from=V.add(b.mouth,V.mul(b.axis,100)),toward=V.mul(b.axis,-1),closed=berthSurface(port,from,toward,118);
 releaseInputs();reserveShutters(port,20);worldClock+=4;
 const open=berthSurface(port,from,toward,118);
 mountViewer=()=>{};p.rep[portOwner(port)]=50;flight.pos=b.exit.slice();focusId=port.id;maneuver('dock',port);const approach=flight.sequence?.port===port;
 if(approach)finishApproach();observeContact(port,'Landing clearance');
 const entry=Object.values(p.notebook).find(e=>e.name==='Mactan Base'),meshes=[];
 const viewer=notebookModel(entry,{mesh(key,build){if(build().p.length)meshes.push(key)}});viewer.extra();`);
 for(const check of ["surface&&surface.distance<245","closed","!open","approach","p.port==='Mactan Base'","meshes.includes('lantern-ice-core')&&meshes.includes('lantern-ore-lift')&&meshes.includes('berth-gallery')"])assert.ok(run(check),check);
});

function wayfarerWarrantPilot(){
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:4,system:p.system,n:0,departureRevision:2};
 spawnLocal();enterFlight();const gate=laneRoutePort('gate:New York');flight.pos=V.add(gate.pos,[199,0,0]);
 const s=outlawState(),u=s.ice;updateOutlaw(.1);updateOutlaw(3.01);`);
 return run;
}
test('four surveyed warrant pairs leave their fixes after one kilometre and issue the demand within two kilometres',()=>{
 const run=wayfarerWarrantPilot();run(`const lead=outlawShip('wing0'),mair=outlawShip('cutter0');
 const count=outlawGroup().length,spacing=dist(lead.pos,outlawShip('wing1').pos);
 flight.pos=V.add(gate.pos,[999,0,0]);updateOutlaw(.1);const held=!u.sent&&!u.hail;
 flight.pos[0]+=2;updateOutlaw(.1);const sent=u.sent&&!u.hail;
 flight.pos=V.add(lead.pos,[2001,0,0]);updateOutlaw(.1);const outside=!u.hail;
 flight.pos[0]-=2;updateOutlaw(.1);const hailed=u.hail&&!u.battle&&!isHostile(lead);
 for(let i=0;i<100&&!u.battle;i++){updateRadio(1);updateOutlaw(1)}
 const hostile=isHostile(lead);mair.pos=V.add(flight.pos,[4001,0,0]);outlawShip('kade').pos=flight.pos.slice();
 for(let i=0;i<20;i++){updateRadio(1);updateOutlaw(1)}
 const far=!u.aidContact;mair.pos[0]-=2;updateOutlaw(.1);`);
 assert.equal(run('count'),13);assert.ok(run('Math.abs(spacing-Math.hypot(45,14))<.02'));
 assert.ok(run('held&&sent&&outside&&hailed&&hostile&&far&&u.aidContact'));
});

test('a Wayfarer pilot can fire early, lose the wing beyond six kilometres and restore the gate checkpoint',()=>{
 const run=wayfarerWarrantPilot();run(`const origin=u.checkpoint.pos.slice();hurt(outlawShip('wing1'),1,1,'laser',true);
 const early=u.firstShot&&u.battle;flight.pos=V.add(outlawShip('kade').pos,[6100,0,0]);updateOutlaw(9.9);
 const grace=mode==='flight';updateOutlaw(.2);const lost=mode==='dead';respawn();
 const restored=outlawState().ice;`);
 assert.ok(run("early&&grace&&lost&&mode==='flight'&&!restored.battle&&dist(origin,flight.pos)<1"));
});

test('Lantern counts all four incoming cutters and remembers a missing pilot through the repair room and relaunch',()=>{
 const run=wayfarerWarrantPilot();run(`u.firstShot=u.hail=u.sent=u.battle=s.engaged=u.joined=true;
 const last=outlawShip('cutter3');hurt(last,1e5,1e5,'laser',false);
 for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
 for(let i=0;i<80&&outlawStage()==='hunters';i++){updateRadio(1);updateOutlaw(1)}
 const guides=world.filter(e=>e.lanternGuide),port=laneRoutePort('Mactan Base');
 const kept=guides.length===4&&!guides.some(e=>e.lanternGuide==='cutter3')&&p.lanternMissing.includes('cutter3');
 p.port=port.name;const mentions=roomDialogue('lantern').includes('lost');
 p.lanternMissing=[];const full=roomDialogue('lantern').includes('daughterFour');`);
 assert.ok(run("p.lanternFour&&kept&&mentions&&full"));
});

test('rebuilding the Wayfarer scene preserves the active course and formation target across changing entity IDs',()=>{
 const run=wayfarerWarrantPilot();run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 const kade=outlawShip('kade');maneuver('formation',kade);save();startPilot('classic');
 const wing=getE(flight.auto)===outlawShip('kade')&&flight.autoMode==='formation'&&flight.auto!==kade.id;
 let state=outlawState();state.ice.hail=state.ice.sent=state.ice.battle=state.engaged=state.ice.joined=true;
 for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
 for(let i=0;i<90&&outlawStage()==='hunters';i++){updateRadio(1);updateOutlaw(1)}
 const port=laneRoutePort('Mactan Base');maneuver('dock',port);save();startPilot('classic');
 const course=flight.autoMode==='dock'&&getE(flight.auto)===laneRoutePort('Mactan Base')&&flight.auto!==port.id;`);
 assert.ok(run('wing'));assert.ok(run('course'));
});

test('Lantern holds an early docking request through reload and keeps two cutters outside the collar',()=>{
 const run=wayfarerWarrantPilot();run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 u.hail=u.sent=u.battle=s.engaged=u.joined=true;
 for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
 for(let i=0;i<90&&outlawStage()==='hunters';i++){updateRadio(1);updateOutlaw(1)}
 const port=laneRoutePort('Mactan Base'),b=berthFrame(port),guide=role=>world.find(e=>e.lanternGuide===role);
 flight.pos=b.exit.slice();guide('kade').pos=V.add(port.pos,[3001,0,0]);maneuver('dock',port);
 const queued=u.waiting&&!flight.sequence;save();startPilot('classic');
 const home=p.mission.outlaw.ice,restored=home.waiting&&dist(guide('kade').pos,port.pos)>3000;
 updateLanternClearance(.1);const calling=home.signalAt!=null&&!home.pilotBerthOpen&&home.waiting;
 guide('kade').pos=V.add(port.pos,[2999,0,0]);for(let i=0;i<80&&!home.berthOpen;i++){updateRadio(1);updateLanternClearance(1)}
 const released=home.berthOpen&&!home.waiting&&flight.sequence?.port.name===port.name;
 for(const role of ['cutter0','cutter2']){const e=guide(role);e.pos=b.exit.slice();guideSurveyedLantern(e,port,.1)}
 const guarding=!guide('cutter0').npcPort&&!guide('cutter2').npcPort;
 guide('cutter3').pos=b.exit.slice();guideSurveyedLantern(guide('cutter3'),laneRoutePort('Mactan Base'),.1);
 const clearForRook=!guide('cutter3').npcPort;flight.pos=V.add(b.exit,[0,800,0]);guide('cutter3').pos=b.exit.slice();guideSurveyedLantern(guide('cutter3'),laneRoutePort('Mactan Base'),.1);`);
 for(const check of ['queued','restored','calling','released','guarding','clearForRook',"guide('cutter3').npcPort?.port===laneRoutePort('Mactan Base').id"])assert.ok(run(check),check);
});

test('a cutter bound for the Lantern berth steers around a pilot holding on its approach line',()=>{
 const run=wayfarerWarrantPilot();run(`const e=outlawShip('cutter1'),goal=V.add(flight.pos,[0,0,350]);
 e.pos=V.add(flight.pos,[0,0,-240]);let minimum=1000;
 for(let i=0;i<180;i++){steerLanternApproach(e,goal,250,.05);minimum=Math.min(minimum,dist(flight.pos,e.pos))}
 const reached=dist(goal,e.pos)<1;`);
 assert.ok(run('reached&&minimum>trafficClearance(flight)+vesselReach(e)'));
});

test('Lantern flashes once per survivor, accepts a cockpit signal inside the cloud and keeps the lookout in the notebook',()=>{
 const run=wayfarerWarrantPilot();run(`u.firstShot=u.hail=u.sent=u.battle=s.engaged=u.joined=true;
 hurt(outlawShip('cutter3'),1e5,1e5,'laser',false);for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
 for(let i=0;i<80&&outlawStage()==='hunters';i++){updateRadio(1);updateOutlaw(1)}
 const port=laneRoutePort('Mactan Base'),guide=world.find(e=>e.lanternGuide==='kade');
 guide.pos=V.add(port.pos,[2990,0,0]);flight.pos=V.add(port.pos,[1999,0,0]);updateLanternClearance(.1);
 let pulses=0,previous=0;for(let i=0;i<625;i++){u.homeAge=u.signalAt+i/100;const lit=lanternWatchLamp(0,u);if(lit&&!previous)pulses++;previous=lit}
 flight.pos=V.add(port.pos,[2001,0,0]);pressCockpitLamp('signal');const outside=!p.lanternAcknowledged&&cockpitLamps()[3];
 focusId=port.id;const farReadout=sensorReadout();
 simTime+=1;flight.pos[0]-=2;
 const offer=sensorAction(port,1999),nearReadout=sensorReadout();
 keyFlight('BracketRight',{});const acknowledged=p.lanternAcknowledged===5;
 const first=u.replyAt;u.homeAge+=1;const reply=lanternWatchLamp(0,u);simTime+=1;pressCockpitLamp('signal');
 const once=u.replyAt===first,entry=Object.values(p.notebook).find(e=>e.name===port.name);
 const book=notebookNote(entry),surface=hullSignalSockets({p:[-2,1,5,-1,0,9,4,3,-1]});`);
 assert.ok(run(`!farReadout.includes('HOIST LAMP')&&nearReadout.includes('HOIST LAMP')&&
   offer[0]==='sensorcmd:BracketRight'&&!offer[2]&&sensorAction(port,1999)?.[0]!==offer[0]&&sensorReadout().includes('5 HOME')`));
 for(const check of ['pulses===5','outside','acknowledged','reply===1','once',"book.includes('5 flashes')","surface[0].pos.join() === '-2,1,5' && surface[1].pos.join() === '4,3,-1'"])assert.ok(run(check),check);
});

test('Lantern records the order of landing and relaunches Kade if the pilot stays outside',()=>{
 for(const branch of ['before','after','outside']){
  const run=wayfarerWarrantPilot();
  run(`u.hail=u.sent=u.battle=s.engaged=u.joined=true;
   for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
   for(let i=0;i<90&&outlawStage()==='hunters';i++){updateRadio(1);updateOutlaw(1)}
   const port=raidPort(),kade=world.find(e=>e.lanternGuide==='kade');
   u.berthOpen=true;kade.docked=true;updateLanternClearance(.1);
   const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
   if('${branch}'==='outside'){
    updateLanternClearance(65.9);save();startPilot('classic');
    if(step()?.refugeRoom!=='lantern')throw Error('Berth offer expired early');
    updateLanternClearance(.11);
   }else{updateLanternClearance('${branch}'==='before'?.9:1.1);dockAt(port)}
  `);
  assert.equal(run('p.mission.lanternDeparture.branch'),branch);
  if(branch==='outside')assert.ok(run("outlawState().raid&&mode==='flight'&&!p.port"));
 }
});

function lanternRaidPilot(){
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1,port:null,lanternBatteries:{1:{health:312,shield:17}}});
 p.mission={source:'story',index:3,step:6,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};
 spawnLocal();enterFlight();const port=raidPort(),b=berthFrame(port);flight.pos=V.add(b.exit,[500,0,0]);
 const s=outlawState(),u=s.raid;`);return run;
}

test('Lantern dispatch uses its physical berth, two pairs of attackers and six timed interceptors',()=>{
 const run=lanternRaidPilot();run(`updateOutlaw(6.99);const empty=!raidShips().some(e=>e.outlawRole==='kade');
 updateOutlaw(.02);const kade=raidShips().find(e=>e.outlawRole==='kade'),queued=kade.docked&&kade.npcPort.phase==='launchqueue';
 for(let i=0;i<1600&&!u.incoming;i++){worldClock+=.05;flyLanternRaid(kade,s,.05);updateRadio(.05);updateOutlaw(.05)}
 const lead=outlawShip('wing0'),spacing=dist(lead.pos,outlawShip('wing1').pos),start=lead.pos.slice();
 s.age=u.incomingAt+9.9;flyLanternRaid(lead,s,.1);const held=dist(start,lead.pos)===0;
 s.age+=.2;flyLanternRaid(lead,s,.1);const moving=dist(start,lead.pos)>0;
 lead.pos=V.add(port.pos,[2999,0,0]);updateOutlaw(.01);const times=[u.launched];
 for(let j=1;j<6;j++){s.age=u.alarmAt+15*j-.1;updateOutlaw(.05);times.push(u.launched);updateOutlaw(.1);times.push(u.launched)}
 kade.health=177;kade.shield=5;
 for(const foe of raidFoes())hurt(foe,1e6,1e6,'laser',false);
 for(let i=0;i<160&&!s.open;i++){updateRadio(1);updateOutlaw(1)}
 const dead=s.lost.filter(r=>r.startsWith('wing')).length;`);
 for(const expr of ['empty&&queued','held&&moving','Math.abs(spacing-Math.hypot(45,14))<.01',
 "times.join() === '1,1,2,2,3,3,4,4,5,5,6'","dead===4&&s.open&&u.heard.includes('fieldClear')","kade.health===177&&kade.shield===5",
 "outlawCrossing(surveyGate('Leeds'))&&!outlawCrossing(surveyGate('Manchester'))"])assert.ok(run(expr),expr);
});

test('only the raid leader can ignite the Lantern gallery and a failed sortie restores the mine checkpoint',()=>{
 const run=lanternRaidPilot();run(`s.age=35;u.incoming=u.launchKade=true;u.incomingAt=s.age;buildLanternRaid(s);
 const lead=outlawShip('wing0'),other=outlawShip('wing1'),kade=raidShips().find(e=>e.outlawRole==='kade');
 kade.docked=false;kade.npcPort=null;armLanternRaid(s);
 for(let i=0;i<5;i++)lanternGalleryHit(port,{source:other.id});
 const untouched=u.hits===0;
 for(let i=0;i<4;i++)lanternGalleryHit(port,{source:lead.id});
 const unlit=!p.lanternGalleryBurned;lanternGalleryHit(port,{lanternRaidLeader:true});
 const fire=p.lanternGalleryBurned&&u.hits===5&&u.calls.includes('mineHit');
 const battery=world.find(e=>e.iceBattery===1);hurt(battery,1e5,1e5,'laser',false);
 const wreck=p.lanternBatteries[1].down;flight.pos=V.add(kade.pos,[6100,0,0]);updateOutlaw(9.9);
 const grace=mode==='flight';updateOutlaw(.2);const lost=mode==='dead';respawn();`);
 for(const expr of ['untouched&&unlit&&fire','wreck&&grace&&lost',"mode==='flight'&&!p.lanternGalleryBurned&&!outlawState().raid.hits",
 "world.find(e=>e.iceBattery===1).health===312","p.mission.lanternDeparture.branch==='after'"])assert.ok(run(expr),expr);
});

test('Greyhaven has forty-five physical relays, an industrial planet, six clear pockets and both later escort entrances',()=>{
 const run=game();run(`p=newPilot('free');p.system='Leeds';spawnLocal();enterFlight();
 const planet=laneRoutePort('Leeds'),b=berthFrame(planet),west=hazardZones.find(z=>z.name.startsWith('West Greyhaven')),
 east=hazardZones.find(z=>z.name.startsWith('East Greyhaven')),two=greyhavenEscortRing(false),six=greyhavenEscortRing(true);
 const saved=escortLaneMarker(two),dock=berthFrame(planet);
 const inventory=greyhavenPorts.every(([name,x,z])=>{const e=laneRoutePort(name);return e&&dist(chartOrigin(e),[x,0,z])===0});
 const ranges=greyhavenLanes.map(l=>world.filter(e=>e.laneRoute===l.from+' → '+l.to).length).join();
 const visible=[west,east].every(z=>passageVisibility(z,z.pockets[0].pos)===9000);
 spawnLocal();const rebound=resolveEscortLane(saved);`);
 for(const expr of ["inventory&&ranges==='7,8,7,14,9'","planet.texture==='greyhaven'&&planet.r===48000",
 "dist(dock.mouth,[13215,0,35862])<.01","west.pockets.length+east.pockets.length===6&&west.visibility===1250&&east.visibility===2000&&visible",
 "dist(two.pos,[8261,0,55178])===0&&dist(six.pos,[-41998,0,33653])===0","rebound!==two&&dist(two.pos,rebound.pos)===0"])assert.ok(run(expr),expr);
});

test('Kade finds both cloaked examiners and waits for the warrant and the survivor’s five-second escape',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 function depart(){
  p=newPilot('classic');Object.assign(p,{chapter:6,greyhavenSurvey:1,system:'Leeds',port:null});
  p.mission={source:'story',index:6,step:1,n:0,system:'Leeds',krellRevision:3};flight=newFlight();radio=null;spawnLocal();enterFlight();
  flight.pos=berthFrame(laneRoutePort('Leeds')).exit.slice();
 }
 function tick(){for(const craft of expeditionShips())moveKrellShip(craft,.1);updateKrellFlight(.1);updateRadio(.1)}
 function until(check,max=1200){for(let n=0;n<max&&!check();n++)tick();if(!check())throw Error('Stalled '+expeditionState().phase+' / '+expeditionState().examinerFlight.calls)}
 for(const first of ['agent0','agent1']){
  depart();const s=expeditionState(),wing=expeditionShip('agent0'),lead=expeditionShip('kade'),initial=lead.pos.slice();
  if(sensorVisible(wing)||isHostile(wing)||dist(wing.pos,[14297,100,31190])>.01)throw Error('Intercept revealed on launch');
  const travel=dist(initial,wing.pos);for(let n=0;n<150;n++)tick();
  if(Math.abs(dist(lead.pos,initial)-345)>1||travel<4000||getE(flight.auto)!==lead)throw Error('Greyhaven departure speed or formation');
  save();startPilot('classic');if(getE(flight.auto)!==expeditionShip('kade'))throw Error('Lost Kade’s formation');
  if(examinerCameraActive()||departureRelay()!=='Greyhaven')throw Error('Expected an optional camera');
  consoleCommand('launchFeed');
  until(()=>expeditionState().phase==='challenge');
  const agent=expeditionShip(first);if(dist(expeditionShip('kade').pos,expeditionShip('agent0').pos)>350)throw Error('Early reveal');
  until(()=>radio?.flightOrder==='warrant');hurt(agent,1e5);
  if(agent.dead||isHostile(agent)||!sensorVisible(agent)||krellLane()||!examinerCameraActive())throw Error('The challenge is still on air');
  if(first==='agent1'){leaveFlightBroadcast();if(examinerCameraActive()||!flight.broadcastReturn)throw Error('Camera release')}
  save();startPilot('classic');until(()=>expeditionState().phase==='agents');
  if(examinerCameraActive()||flight.autoMode==='formation'||!isHostile(expeditionShip(first)))throw Error('Combat clearance');
  hurt(expeditionShip(first),1e5);let survivor=expeditionHostiles()[0];
  hurt(survivor,1e5);if(survivor.dead||isHostile(survivor))throw Error('Missed the immediate withdrawal');
  if(first==='agent1'){
   until(()=>radio?.flightOrder==='wake');hurt(expeditionShip('quill'),1e5);
   if(expeditionHostiles().length!==2||expeditionState().withdraw||expeditionState().examinerFlight.heard.includes('run'))throw Error('Bad convoy recovery');
   hurt(expeditionShip(first),1e5);
  }
  for(let n=0;n<24;n++)tick();save();startPilot('classic');survivor=expeditionHostiles()[0];
  if(!survivor||sensorVisible(survivor)||isHostile(survivor))throw Error('Retreat was lost on reload');
  for(let n=0;n<23;n++)tick();if(!expeditionHostiles().length)throw Error('Left before five seconds');
  until(()=>!expeditionHostiles().length,8);if(krellLane())throw Error('Clearance preceded Kade');
  until(()=>expeditionState().phase==='firstLane');
  const heard=expeditionState().examinerFlight.heard.join(',');
  if(heard!=='launch,roof,trace,stokes,signal,agents,refuse,warrant,run,wake,laneClear'||!krellLane()||p.kills!==1)throw Error(heard);
 }`);
});

test('Cobalt watch tracks four inbound fighters through the reverse relay, a mid-ride reload and the two-loss withdrawal',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:6,system:'Leeds',greyhavenSurvey:1,port:null});
 p.mission={source:'story',index:6,n:0,system:'Leeds',step:1,krellRevision:3,expeditionState:{leg:'greyRun',phase:'firstLane',age:0,section:0,route:0,ships:{},lost:['agent0','agent1'],heard:[],examinerFlight:{calls:[],heard:[],launched:true}}};
 flight=newFlight();spawnLocal();enterFlight();let st=expeditionState(),entry=krellLane(),station=laneRoutePort('Stokes Mining Station');
 flight.pos=V.add(entry.pos,[0,0,55]);transitStart(entry);
 startPilot('classic');st=expeditionState();station=laneRoutePort('Stokes Mining Station');
 if(!transit?.gridRide||!st.exchangeFlight?.riding||!expeditionShip('quill').pendingLane)throw Error('Missing first relay autosave');
 const tick=()=>{if(transit)updateTransit(.05);for(const e of expeditionShips())moveExpedition(e,.05);updateKrellFlight(.05);updateRadio(.05)};
 function until(check,n=3200){for(let i=0;i<n&&!check();i++)tick();if(!check())throw Error('Cobalt flight stalled '+expeditionState().phase+' '+JSON.stringify(expeditionState().exchangeFlight))}
 let last=dist(flight.pos,station.pos);while(!st.exchangeFlight.spawned&&transit){last=dist(flight.pos,station.pos);tick()}
 if(!transit||last<=10000||dist(flight.pos,station.pos)>10000||expeditionHostiles().length!==4)throw Error('Cobalt approach at '+last);
 const exact=[37779,-275,-29685];if(dist(expeditionShip('exchange0').pos,exact)>.01)throw Error('Wrong entrance');
 until(()=>expeditionShip('exchange0').npcLane);const inbound=expeditionShip('exchange0').npcLane;
 if(getE(inbound.entry).gridIndex!==1||getE(inbound.exit).gridIndex!==0)throw Error('Wrong relay direction');
 save();startPilot('classic');st=expeditionState();station=laneRoutePort('Stokes Mining Station');
 if(!expeditionShip('exchange0').npcLane||!st.exchangeFlight.spawned)throw Error('Lost inbound fighter');
 until(()=>st.phase==='pit'&&Object.values(st.exchangeFlight.passage).filter(v=>v==='clear').length===4);
 until(()=>st.exchangeFlight.engaged);hurt(expeditionShip('exchange2'),1e5);
 until(()=>st.exchangeFlight.heard.includes('cobaltCrew'));const transport=expeditionShip('quill');transport.health=.1*transport.maxHealth;
  hurt(expeditionShip('exchange0'),1e5);if(Math.abs(transport.health-.85*transport.maxHealth)>.01)throw Error('Missing convoy repairs');
 for(const e of expeditionHostiles()){hurt(e,1e5);if(e.dead||isHostile(e))throw Error('Fleeing fighter still vulnerable')}
 for(let i=0;i<67;i++)tick();save();startPilot('classic');st=expeditionState();
 if(expeditionHostiles().length!==2||expeditionHostiles().some(e=>!e.krellLeaving)||krellLane())throw Error('Bad withdrawal reload');
 until(()=>!expeditionHostiles().length,45);until(()=>st.phase==='secondLane');
 if(st.exchangeFlight.heard.at(-1)!=='gate'||st.exchangeFlight.losses!==2||p.kills!==2||krellLane().gridIndex!==0)throw Error('Gate clearance');
 `);
});

test('the Drift blockade separates the gate watch and gallery flights and brings Tobin down the final relay',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 AudioDeck.unlock=()=>{};
 function beginGate(){
  p=newPilot('classic');Object.assign(p,{chapter:6,system:'Leeds',greyhavenSurvey:1,port:null,tobinPromise:'call'});
  p.mission={source:'story',index:6,n:0,system:'Leeds',step:1,krellRevision:3,expeditionState:{leg:'greyRun',phase:'secondLane',age:0,section:0,route:0,ships:{},lost:[],heard:[],examinerFlight:{calls:[],heard:[],launched:true}}};
  flight=newFlight();radio=null;spawnLocal();enterFlight();const entry=krellLane();flight.pos=V.add(entry.pos,[0,30,55]);save();
  const s=expeditionState();s.driftCheckpoint=JSON.parse(JSON.stringify(p));transitStart(entry);
 }
 function tick(){if(transit)updateTransit(.1);for(const e of expeditionShips())moveExpedition(e,.1);updateKrellFlight(.1);updateRadio(.1)}
 function until(f,n=2100){for(let i=0;i<n&&!f();i++)tick();if(!f())throw Error('Gate stalled '+JSON.stringify(expeditionState().driftBlockade))}
 beginGate();
 const before=JSON.parse(store.get('sirius.pilot.3.classic'));
 const initial=before.mission.expeditionState;
 if(!initial.transit?.motion.gridRide||!initial.ships.senet.pendingLane)throw Error('Missing second relay autosave');
 startPilot('classic');updateTransit(.1);
 const first=flight.pos.slice();
 for(const key of ['end','startVelocity','startYaw','startPitch','startRoll','gridRide'])delete initial.transit.motion[key];
 for(const ship of Object.values(initial.ships))delete ship.pendingLane;
 store.set('sirius.pilot.3.classic',JSON.stringify(before));
 startPilot('classic');updateTransit(.1);
 if(!transit?.gridRide||!expeditionShip('quill').pendingLane||expeditionHostiles().length!==7||
    !flight.pos.every(Number.isFinite)||dist(first,flight.pos)>.01)throw Error('Lost legacy lane entry');
 for(const early of [true,false]){
  beginGate();let s=expeditionState(),b=s.driftBlockade;
  if(expeditionHostiles().length!==7||dist(expeditionShip('cruiser').pos,[40628,500,-68662])>.01||!laneRoutePort('Glasgow Outpost').driftBreach)throw Error('Wrong gate watch');
  const gallery=expeditionShip('gateWing3'),port=laneRoutePort('Glasgow Outpost');
  const basis=V.basis(port.yaw,port.pitch,port.roll);markDriftBreach(port,mountToWorld([0,-.8,.27],port.pos,basis,port.scale));
  if(dist(b.leaks.at(-1),[0,-.8,.27])>.001)throw Error('Damage shifted away from the hull');
  if(expeditionVictim(gallery)!==port)throw Error('Missed outpost assault');
  gallery.health=.8*gallery.maxHealth;moveExpedition(gallery,.1);
  if(expeditionVictim(gallery)===port||expeditionVictim(expeditionShip('gateWing4'))!==port)throw Error('Gallery wing switched together');
  until(()=>!transit);if(s.phase!=='blockade'||b.engaging)throw Error('Wrong battle start');
  if(early)flight.pos=V.add(expeditionShip('gateWing0').pos,[0,65,0]);
  if(driftRepairBerth()||krellFlightGuide().control)throw Error('Berth or attack order before clearance');
  until(()=>b.engaging);
  focusId=expeditionShip('quill').id;
  const lock=krellFlightGuide().control;
  if(!lock?.action.startsWith('krellhelm:KeyN/'))throw Error('No control to acquire the cruiser');
  doAction(lock.action);
  if(target()!==expeditionShip('cruiser')||krellFlightGuide().control)throw Error('Cruiser lock not acknowledged');
  if(early?b.heard.includes('gateReply'):!b.heard.includes('gateReply')||b.delay<5)throw Error('Gate challenge timing');
  hurt(expeditionShip('gateWing0'),1e5);hurt(expeditionShip('gateWing1'),1e5);
  if(!b.diverted||expeditionVictim(expeditionShip('gateWing4'))===port)throw Error('Remaining gallery fighters held position');
  until(()=>expeditionShip('tobin')?.npcLane);let tobin=expeditionShip('tobin');
  if(getE(tobin.npcLane.entry).gridIndex!==5||getE(tobin.npcLane.exit).gridIndex!==6)throw Error('Relief used wrong relay');
  save();startPilot('classic');s=expeditionState();b=s.driftBlockade;tobin=expeditionShip('tobin');
  if(!tobin.npcLane||!b.calledOff.includes('gateWing3'))throw Error('Lost relief flight');
  if(early){hurt(expeditionShip('quill'),1e5);if(expeditionState().phase!=='secondLane'||expeditionState().driftBlockade)throw Error('No Cobalt checkpoint');continue}
  until(()=>b.arrivals.length===4);
  hurt(expeditionShip('cruiser'),1e5);until(()=>b.heard.includes('gateFighters'));
  if(b.heard.includes('flank'))throw Error('Sent Tobin after a dead cruiser');
  for(const foe of expeditionHostiles())hurt(foe,1e5);
  until(()=>b.cleared);if(expeditionCrossing(krellPortal()))throw Error('Early gate release');
  if(obj()!==krellPortal())throw Error('Objective still points to Kade during clearance');
  maneuver('dock',krellPortal());
  if(heldDockOrder()?.target!==krellPortal()||transit)throw Error('Jump lost before clearance');
  const repair=driftRepairBerth(),command='flightcmd:repairberth/'+repair.id;
  if(!consoleMarkup('Nav').includes(command))throw Error('Missing repair berth on Nav');
  doAction(lock.action);doAction(command);
  if(heldDockOrder()?.target!==krellPortal())throw Error('Stale helm action replaced the jump');
  flight.consolePage='Nav';doAction(command);
  if(driftRepairBerth()||flight.consolePage||obj()!==krellPortal())throw Error('Berth replaced mission or stayed active');
  startPilot('classic');s=expeditionState();b=s.driftBlockade;
  if(heldDockOrder()?.target!==laneRoutePort('Glasgow Outpost'))throw Error('Repair request did not replace jump on reload');
  until(()=>s.phase==='open');if(!b.heard.includes('helpCall')||!b.heard.includes('gateSheet')||!expeditionCrossing(krellPortal())||holdExpedition(laneRoutePort('Glasgow Outpost')))throw Error('Missing gate or outpost clearance');
  tick();if(b.waiting||flight.auto!==laneRoutePort('Glasgow Outpost').id)throw Error('Repair approach did not release');
  startPilot('classic');s=expeditionState();b=s.driftBlockade;
  if(flight.auto!==laneRoutePort('Glasgow Outpost').id||flight.autoMode!=='dock')throw Error('Repair approach lost after clearance');
  const previousSequence=flight.sequence;
  flight.sequence={kind:'dock',port:laneRoutePort('Glasgow Outpost')};
  if(!krellOrders()[0].startsWith('Docking at ')||driftRepairBerth())throw Error('Orders repeated docking during entry');
  flight.sequence=previousSequence;
  manualFlight();
  let gate=krellPortal();flight.pos=gate.pos.slice();expeditionShip('quill').pos=V.add(gate.pos,[1900,0,0]);
  transitStart(gate);if(!b.waiting||transit)throw Error('Missing convoy hold');
  manualFlight();if(b.waiting)throw Error('Gate request survived manual cancellation');
  transitStart(gate);save();startPilot('classic');s=expeditionState();b=s.driftBlockade;gate=krellPortal();
  for(const role of ['quill','senet'])expeditionShip(role).pos=V.add(gate.pos,[200,50,-130]);
  updateKrellFlight(.05);if(b.waiting||transit?.e!==gate)throw Error('Convoy clearance did not release on reload');
  transit=null;
 }
 beginGate();until(()=>expeditionState().driftBlockade.engaging);
 for(const foe of expeditionHostiles())hurt(foe,1e5);
 until(()=>expeditionState().phase==='open');
 const calls=expeditionState().driftBlockade.heard;
 if(!calls.includes('helpCall')||calls.some(key=>['flank','gateRoll','gateFighters'].includes(key)))throw Error('Stale relief orders '+calls);`);
});

test('the Greyhaven departure is reachable with two scientists in an older flight slot and above the new globe',()=>{
 const run=game(true);run(`for(const previous of [true,false]){
  p=newPilot('classic');Object.assign(p,{chapter:6,greyhavenSurvey:1,system:'Leeds',port:null});
  if(previous)delete p.greyhavenHorizon;
  const index=ClassicStory[6].steps.findIndex(st=>st.expedition==='greyRun');
  p.mission={source:'story',index:6,step:index,n:0,system:'Leeds',krellRevision:2};
  if(previous){
   const buried=[16519,110,36885];
   p.mission.expeditionState={leg:'greyRun',phase:'start',age:7,section:0,route:0,origin:buried,ships:{quill:{pos:buried.slice(),health:711}},lost:[],heard:[]};
  }
  spawnLocal(true);enterFlight();const home=laneRoutePort('Leeds'),fix=krellObjective(),frame=berthFrame(home);
  if(home.r!==(previous?3000:48000)||dist(frame.mouth,[13215,0,35862])>.001)throw Error('Changed orbit');
  const above=pos=>dist(pos,home.pos)-home.r;
  if(above(fix.pos)<250||expeditionShips().some(e=>above(e.pos)<e.r))throw Error('Buried departure');
  if(previous&&expeditionShip('quill').health!==711)throw Error('Lost transport damage');
  flight.pos=frame.exit.slice();maneuver('goto',fix);
  for(let n=0;n<650&&expeditionState().phase==='start';n++)updateFlight(.05);
  if(expeditionState().phase!=='challenge')throw Error('Missed examiner rendezvous');
 }`);
});

test('Greyhaven reports the warrant two kilometres from the inlet, clears the ring at five kilometres and pays once at the counter',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Leeds',chapter:3,port:null,greyhavenSurvey:1});
 p.mission={source:'story',index:3,step:7,system:'Leeds',departureRevision:2,n:0,greyhavenArrival:{calls:[],heard:[]}};
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 spawnLocal();enterFlight();const planet=laneRoutePort('Leeds'),a=greyhavenApproach(),before=p.credits;
 flight.pos=[34882,0,50064];updateGreyhavenArrival();const silent=!a.calls.length;
 flight.pos[0]+=2;updateGreyhavenArrival();const first=a.calls.includes('outlawNews');
 flight.pos=V.add(chartOrigin(planet),[5001,0,0]);updateGreyhavenArrival();const waiting=!a.clearance;
 flight.pos[0]-=2;updateGreyhavenArrival();const cleared=a.clearance&&p.rep['Rheinland Military']===-60&&p.rep['Lane Hackers']===0;
 const clearedOrder=assignmentText();dockAt(planet);const unpaid=p.credits===before,landedOrder=assignmentText();stationPage('outfit');const paid=p.credits===before+25000;
 for(let i=0;i<3;i++)outlawRoomAction('next');outlawRoomAction('quiet');save();startPilot('classic');
 const remembered=p.tobinReply==='quiet'&&lastPortTab==='refuge',afterReply=assignmentText();
 while(outlawRoom())outlawRoomAction('next');save();startPilot('classic');
 const leaving=assignmentText(),browsing=p.mission.greyhavenArrival.counter&&p.chapter===3&&lastPortTab==='outfit'&&p.credits===before+25000;
 stationPage('concourse');const settled=p.chapter===4&&!p.mission&&p.rep['Lane Hackers']===20;`);
 assert.match(run('clearedOrder'),/look for Quill.*ring cleared.*Dock/);
 assert.match(run('landedOrder'),/Visit Tobin’s equipment shop/);
 assert.match(run('afterReply'),/Continue with Tobin/);
 assert.match(run('leaving'),/25,000 credits.*optional.*Concourse/);
 for(const expr of ['silent&&first&&waiting&&cleared','unpaid&&paid&&remembered&&browsing&&settled'])assert.ok(run(expr),expr);
});

test('the old apprentice tin opens in two stages, clears its rim and restores the tray and wages across reload',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{system:'Leeds',chapter:3,port:'Leeds',greyhavenSurvey:1});
 p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.refugeRoom==='tobin'),system:'Leeds',n:0,departureRevision:2,greyhavenArrival:{calls:[],heard:[]}};
 const initial=p.credits;spawnLocal();showOutlawRoom();
 for(let i=0;i<3;i++)outlawRoomAction('next');outlawRoomAction('tell');
 while(!p.mission.tobinBench.offered)outlawRoomAction('next');
 const line=p.mission.refugeLine;outlawRoomAction('tin');outlawRoomAction('lift');renderTobinWorkshop(.36);outlawRoomAction('lift');
 const movingHint=assignmentText(),first=p.mission.tobinBench.travel,inFlight=p.mission.tobinBench.target===1;
 const serialized=JSON.stringify(p);readStore=()=>JSON.parse(serialized);startPilot('classic');
 const restored=outlawRoom()==='tobin'&&p.mission.tobinBench.inside&&p.mission.tobinBench.travel===first;
 renderTobinWorkshop(2);const liftHint=assignmentText();outlawRoomAction('lift');
 let crossed=false,clear=true;
 for(let i=0;i<48;i++){
   renderTobinWorkshop(.05);
   const s=p.mission.tobinBench,pose=tobinTinPose(s.slide,s.travel);
   if(pose.across>0&&pose.across<1){crossed=true;clear&&=pose.tray[1]>pose.at[1]+.15&&pose.lid>Math.PI/2}
 }
 const s=p.mission.tobinBench,pose=tobinTinPose(s.slide,s.travel),entry=p.notebook[JSON.stringify(['consignment','greyhaven-tool-tin'])];
 const onMat=Math.abs(pose.tray[1]-pose.at[1])<.0001,finishedHint=assignmentText();
 outlawRoomAction('next');const held=line===p.mission.refugeLine;
 outlawRoomAction('tin');outlawRoomAction('next');const progressed=line+1===p.mission.refugeLine;
 const view=notebookModel(entry,renderer);view.extra();`);
 assert.match(run('movingHint'),/Wait for the mechanism/);
 assert.match(run('liftHint'),/Lift the parts tray/);
 assert.match(run('finishedHint'),/first engine rebuild.*Back to Tobin/);
 for(const condition of ['restored&&inFlight&&first>0','clear&&crossed&&onMat&&held&&progressed','view.mesh===Landmarks.tobinTin("box")&&p.credits===initial+25000'])assert.ok(run(condition),condition);
});

test('Rook keeps hold of the working hasp, lid and tray with both sleeves above the counter',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:3,system:'Leeds',port:'Leeds'});
 p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.refugeRoom==='tobin'),n:0,departureRevision:2,refugeLine:6,system:p.system};
 spawnLocal();showOutlawRoom();const s=p.mission.tobinBench;s.slide=1;s.target=2;s.age=4;s.offered=true;
 let person,grip,slip=0,penetration=0,released=true,clearLid=true;
 renderer.mesh=(key,build,at,k,axes)=>{
   if(typeof key!=='string')return;
   if(key.startsWith('arrival uniform '))person=key.slice(16);
   if(person==='rook'&&key==='tool grip 1')grip=mountToWorld([0,-.035,.09],at,axes,1);
   if(!/^(resting hand |tool grip |arrival forearm )/.test(key))return;
   const m=typeof build==='function'?build():build,pose=tobinTinPose(s.slide,s.travel);
   for(let j=0;j<m.p.length;j+=18){
     const v=mountToWorld(m.p.slice(j,j+3),at,axes,k);
     if(Math.abs(v[0])<1.09&&v[2]>-.421&&v[2]<.442)penetration=Math.max(penetration,tobinCounterHeight-v[1]);
     const lid=V.basis(0,pose.lid).map(axis=>V.dot(axis,V.sub(v,V.add(pose.at,[0,.144,-.133]))));
     if(Math.abs(lid[0])<.212&&lid[2]>.002&&lid[2]<.261&&lid[1]>.001&&lid[1]<.040)clearLid=false;
     if(s.travel<=.39&&Math.abs(v[0]-pose.at[0])<.213&&Math.abs(v[2]-pose.at[2])<.128&&v[1]<pose.at[1]+.144)clearLid=false;
     if(s.travel===2&&Math.abs(v[0]-pose.tray[0])<.201&&Math.abs(v[2]-pose.tray[2])<.121&&v[1]<pose.tray[1]+.049)released=false;
   }
 };
 for(let i=0;i<=250;i++){
   const t=i/125;s.travel=t;renderTobinWorkshop(0);const q=tobinTinPose(1,t);
   const point=t<=.24?tobinCatchPose(q).grasp:
     t>=.39&&t<=.85?mountToWorld([.274,.026,.170],V.add(q.at,[0,.144,-.133]),V.basis(0,q.lid),1):
     t>=1.12&&t<=1.85?V.add(q.tray,[.117,.083,.049]):null;
   if(point)slip=Math.max(slip,dist(grip,point));
 }`);
 assert.ok(run('slip<.001&&penetration<.003&&released&&clearLid'),JSON.stringify(run('({slip,penetration,released,clearLid})')));
});

test('leaving Tobin leads to independent work and the precise university invitation threshold',()=>{
 const run=game(true);
 run('AudioDeck.unlock=()=>{}');
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,tobinGift:true});
 spawnLocal();beginStoryInterval();const starting=independentBrief();
 p.credits+=9750;const remaining=independentBrief();p.credits+=250;stationPage('dispatch');`);
 assert.match(run('starting'),/^Earn 10,000 cr.*rank 9.*Kade.*Quill/);
 assert.doesNotMatch(run('remaining'),/Ashby|buyers/);
 assert.match(run('remaining'),/250 cr/);
 assert.match(run('independentBrief()'),/Dispatch.*Plot a course/);
 assert.match(run('ui.innerHTML'),/Plot a course to Scholar’s Reach/);
 run("doAction('acceptstory')");
 assert.match(run('independentBrief()'),/Launch to follow/);
 run("launch();finishApproach()");
 assert.match(run('independentBrief()'),/Objective.*Dock/);
});

test('the university summons plots public gates after the transmission and respects a previously discovered shortcut',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Edinburgh',chapter:4,rank:9,tobinGift:true,kadeCheckedIn:true,port:null,knownPassages:{},storyWork:{chapter:4,earned:true}});
 spawnLocal();enterFlight();radio=null;contactFromWayfarer();
 const announced=p.quillDispatch&&p.quillPlotPending&&!p.quillCourse,pendingOrder=independentBrief();
 radio.time=0;contactFromWayfarer();const line=chartedPath(p.system,'Cambridge').join('/');
 const plottedOrder=independentBrief(),unknown=!knownPassage('Leeds','Cambridge');
 const unchanged=p.quillPath.slice();p.system='Leeds';const next=chartedPath('Leeds','Cambridge').join('/');
 p.knownPassages[passageKey('Leeds','Cambridge')]=true;plotQuillInvitation();`);
 assert.match(run('pendingOrder'),/transmission to finish/);
 assert.match(run('plottedOrder'),/university bar.*Objective.*Dock/);
 for(const expr of ['announced&&unknown',"line==='Edinburgh/Leeds/New London/Cambridge'","next==='Leeds/New London/Cambridge'","p.quillPath.join('/')==='Leeds/Cambridge'"])assert.ok(run(expr),expr);
});

test('Kade marks the university route without stealing a live combat selection',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Leeds',chapter:4,rank:9,tobinGift:true,kadeCheckedIn:true,port:null,knownPassages:{},storyWork:{chapter:4,earned:true}});
 spawnLocal();enterFlight();
 const foe=makeEnemy(V.add(flight.pos,[180,0,0]),false,0);focusId=foe.id;
 radio=null;contactFromWayfarer();radio.time=0;contactFromWayfarer();
 const kept=target()===foe,route=obj();
 missionTarget();`);
 assert.ok(run("kept&&route.destination==='New London'&&target()===route&&p.quillCourse"));
});

test('Kade holds the third chair through refusal and reload, and asks again before Voss joins the interview',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Cambridge',chapter:4,rank:9,tobinGift:true,kadeCheckedIn:true,port:'Cambridge',storyWork:{chapter:4,earned:true}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 spawnLocal();stationPage('bar');const cue=()=>expeditionLines('pub')[p.mission.quillLine||0];
 while(cue()!=='offer')expeditionRoomAction('next');const funds=p.credits;
 const offered=ui.innerHTML.includes('Unpaid')&&backdrop.style.backgroundImage.includes('university-table');
 expeditionRoomAction('later');expeditionRoomAction('next');save();startPilot('classic');
 const restored=lastPortTab==='expedition'&&cue()==='later';expeditionRoomAction('next');const free=!p.mission&&canMeetVoss(),returnedOrder=independentBrief();
 stationPage('bar');const reoffer=cue()==='backAtTable';expeditionRoomAction('next');expeditionRoomAction('join');
 const joined=cue()==='acceptInterview'&&p.rep['Bretonia Police']===100;
 while(cue()!=='late')expeditionRoomAction('next');const present=backdrop.style.backgroundImage.includes('voss-docket');
 while(expeditionRoom()==='pub')expeditionRoomAction(cue()==='empty'?'paper':'next');
 `);assert.match(run('returnedOrder'),/Return to Kade.*Join Kade at the table/);
 for(const expr of ['offered&&restored&&free','reoffer&&joined&&present',"p.credits===funds&&expeditionLeg()==='yards'"])assert.ok(run(expr),expr);
});

for(const question of ['paper','pilot'])test('the field number on Voss’s docket survives Continue after asking about '+question,()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Cambridge',chapter:4,rank:9,tobinGift:true,port:'Cambridge',storyWork:{chapter:4,earned:true}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 spawnLocal();stationPage('bar');const cue=()=>expeditionLines('pub')[p.mission.quillLine||0];
 const notes=()=>Object.values(p.notebook).filter(r=>r.id==='voss-docket');
 for(let n=0;n<20&&cue()!=='warning';n++)expeditionRoomAction(cue()==='offer'?'join':cue()==='empty'?'${question}':'next');
 const before=notes().length;
 expeditionRoomAction('next');
 const front=ui.innerHTML.includes('GA 4716')&&!counter.spin;
 if('${question}'==='paper')expeditionRoomAction('turn');
 save();startPilot('classic');`);
 assert.ok(run("before===0&&front&&notes().length===1&&cue()==='destination'"));
 assert.equal(run("ui.innerHTML.includes('Two red stamps')"),question==='paper');
 assert.equal(run("notebookNote(notes()[0]).includes('Two red visitor stamps')"),question==='paper');
 assert.match(run("notebookNote(notes()[0])"),question==='paper'?/stair door/:/licence hearing/);
 assert.ok(run('notebookModel(notes()[0]).mesh.p.every(Number.isFinite)'));
 run("expeditionRoomAction('next')");
 assert.ok(run("cue()==='museum'&&counter.spin&&!p.mission.docketBack"));
});

test('the Beckford hull breaks apart in flight, preserves its log through reload and opens only the survey gate',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.port=null;
 p.mission={index:3,source:'story',step:3,n:0,system:'New York',departureRevision:2};spawnLocal();enterFlight();
 const blocked=holdOutlawRoute(surveyGate('Magellan'));const patrol=outlawShip('patrol1');hurt(patrol,10000);
 const hull=outlawShip('kade');hull.health=347;snapshotOutlaws();spawnLocal(true);
 const intact=outlawShip('kade').health===347&&!outlawShip('patrol1');outlawState().cue=8;outlawState().age=105;radio=null;updateOutlaw(.1);
 updateLocalWorld(.5);const core=world.find(e=>e.kind==='wreck'&&e.collectorFragment);
 flight.pos=core.pos.slice();focusId=core.id;collect(true);const beams=beamShots.length;collect(true);
 const once=beamShots.length===beams&&beams>0;save();spawnLocal(true);const parts=world.filter(e=>e.collectorFragment);
 outlawState().open=true;outlawState().cue=12;
 const gate=surveyGate('Magellan'),wrong=world.find(e=>e.kind==='gate'&&e.destination==='California');
 p.tobinReply='tell';`);
 assert.ok(run("intact&&blocked&&p.beckfordDestroyed&&once&&p.beckfordLedger&&!world.some(e=>e.beckford)&&parts.length===4&&parts.find(e=>e.kind==='wreck').salvaged"));
 assert.ok(run("outlawCrossing(gate)&&holdOutlawRoute(wrong)&&roomDialogue('tobin').includes('ledger')"));
});

test('Lantern shelter, a single mentor payment, changed standings and rank-nine dispatch survive the equipment handoff',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.system='Leeds';p.port='Leeds';mountViewer=()=>{};
 p.mission={source:'story',index:3,step:7,n:0,system:'Leeds',departureRevision:2};spawnLocal();stationPage('outfit');
 const before=p.credits,boat=p.ship;
 for(let i=0;i<4;i++)outlawRoomAction('next');
 const held=p.mission.refugeLine===3;outlawRoomAction('quiet');save();
 const saved=JSON.stringify(p);readStore=()=>JSON.parse(saved);startPilot('classic');stationPage('outfit');
 const remembered=p.mission.refugeLine===4&&p.tobinReply==='quiet';
 while(outlawRoom())outlawRoomAction('next');outlawRoomAction('next');const title=dispatchBody();
 const completed=p.chapter===4&&!p.mission&&p.port==='Leeds'&&p.ship===boat&&p.credits===before+25000;
 const blocked=startMission('story',4)===false&&!p.mission;
 const rankNotice=title.includes('Rank 8 → 9')&&title.includes('Grow your net worth by 10,000 cr');
 radio=null;contactFromWayfarer();const callback=radio.line===wayfarerTalk.call[1]&&p.kadeCheckedIn;
 p.credits+=10000;radio=null;contactFromWayfarer();`);
 for(const check of ['held','remembered','completed','blocked','rankNotice','callback','p.quillDispatch'])assert.ok(run(check),check);
 assert.equal(run("factionStanding('Lane Hackers')"),20);
 assert.equal(run("factionStanding('Liberty Navy')"),-90);
});

test('the Cambridge survey places every port and all fifty relays, including the reverse-numbered lane to Rift-3',()=>{
 const run=game();run(`p=newPilot('free');p.system='Cambridge';spawnLocal();
 const flagship=laneRoutePort('Battleship Broadland'),capital=flagship.carrier&&hasFixedBerth(flagship)&&hasShutters(flagship);
 const correct=scholarsReachPorts.every(([name,x,z])=>{const e=laneRoutePort(name);return e&&dist(chartOrigin(e),[x,0,z])===0});
 const count=world.filter(e=>e.kind==='lane'&&e.gridIndex!=null).length,planet=laneRoutePort('Cambridge');
 const routes=expeditionLanes.yards.map(name=>gridRing([name,0])),tubes=routes.map(e=>e.gridRings.length);
 const start=routes[0],finish=getE(routes[1].mate),ring=berthFrame(planet).mouth;
 const inside=environmentAt(laneRoutePort('gate:Omega-3').pos),south=environmentAt([36860,0,46980]);
 const ice=world.filter(e=>e.ice&&e.fieldRock);
 delete p.scholarsReachSurvey;spawnLocal();const older=!world.some(e=>e.surveyedPath);
 `);
 for(const expr of ['correct&&count===50&&older&&capital','inside.sensorRange===1600&&south.sensorRange===1400&&inside.crystals===1&&ice.length>30',"tubes.join()==='8,7'",'dist(start.pos,[-7354,0,36374])===0&&dist(finish.pos,[77096,0,-16835])===0','dist(ring,[-9073,0,36967])<.01'])assert.ok(run(expr),expr);
});

test('Kade clears the research lane, waits for the battleship reply and breaks formation two seconds after the border lane',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Cambridge',port:null,vossQuestion:'pilot',
 mission:{source:'story',index:4,step:1,n:0,system:'Cambridge',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();const dep=expeditionState().departure,kade=expeditionShip('kade'),first=gridRing([expeditionLanes.yards[0],0]),second=gridRing([expeditionLanes.yards[1],0]),gate=expeditionPortal('gate','Omega-3');
 const held=!expeditionObjective()&&holdExpedition(first)&&dist(kade.pos,[-8048,10,36765])<.01;
 const advance=()=>{for(let t=0;t<100;t++){updateRadio(.5);updateExpedition(.5)}};
 advance();const firstOpen=expeditionObjective()===first&&holdExpedition(second);
 boardExpeditionLane(first);advance();exitExpeditionLane(first);const checkpoint=!expeditionObjective()&&holdExpedition(second);
 advance();const secondOpen=expeditionObjective()===second;
 boardExpeditionLane(second);advance();exitExpeditionLane(second);updateExpedition(1.99);
 const closed=!expeditionCrossing(gate)&&holdExpedition(gate);updateExpedition(.02);
 const open=expeditionCrossing(gate)&&expeditionObjective()===gate;advance();
 kade.pendingLane=null;kade.pos=gate.pos.slice();moveExpedition(kade,.01);
 `);
 for(const expr of ['held&&firstOpen&&checkpoint&&secondOpen&&closed&&open','dep.crossed&&kade.docked',
  "dep.heard.join()==='launch,radioPilot,border,borderReply,researchHail,researchReply,watchReport,secondLane,embargo,riftClear'"])assert.ok(run(expr),expr);
});

test('Glass Anchor calls inward freight to berth at three kilometres and Kade sends the dig fix after the last transmission',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Omega-3',port:null,
 mission:{source:'story',index:4,step:2,n:0,system:'Omega-3',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();const station=laneRoutePort('Freeport 1'),state=expeditionState(),contact=state.glassContact;
 updateExpedition(1.99);const waiting=!expeditionObjective();updateExpedition(.02);
 const lane=expeditionEntrance();boardExpeditionLane(lane);flight.pos=V.add(station.pos,[3001,0,0]);updateExpedition(.1);
 const quiet=!contact.hailed;flight.pos[0]-=2;updateExpedition(.1);const hailed=contact.hailed;
 exitExpeditionLane(lane);const withheld=state.phase==='clearance'&&!expeditionObjective();
 for(let i=0;i<500&&state.phase!=='approach';i++){updateRadio(.3);updateExpedition(.3)}
 const plotted=state.phase==='approach'&&expeditionObjective()===laneRoutePort('Sprague');
 `);
 for(const expr of ['waiting&&quiet&&hailed&&withheld&&plotted',
  "contact.heard.join()==='glass,glassHail,glassHold,glassCargo,glassAnswer,glassAck,glassCoordinates'"])assert.ok(run(expr),expr);
});

test('the Rift survey keeps the planet calls separate from the collar ambush and restores the held formation',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Omega-3',port:null,
 mission:{source:'story',index:4,step:2,n:0,system:'Omega-3',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();const port=laneRoutePort('Sprague'),s=expeditionState(),c=s.glassContact;
 const lane=expeditionEntrance;updateExpedition(2);const entry=lane();
 const inbound=entry.gridRings.map(getE),metres=dist(inbound[0].pos,inbound.at(-1).pos);
 const cloud=hazardZones.find(z=>z.name==='Wick Sound ice cloud');
 const corridor=world.filter(e=>e.ice).every(e=>dist(e.pos,wickSite())>3000+e.r);
 s.phase='approach';c.calls=[];c.heard=['glass'];radio=null;
 const datum=[-15863,0,6124];
 const cross=r=>{flight.pos=V.add(datum,[r,0,0]);updateExpedition(.1)};
 cross(19001);const silent=!c.calls.length;cross(19000);const pair=c.calls.join();
 cross(14000);cross(10000);cross(5000);const all=c.calls.join();
 const ring=port.landingRing;flight.pos=V.add(ring,[0,0,3001]);updateExpedition(.1);const outside=s.phase==='approach';
 flight.pos[2]-=2;updateExpedition(.1);const wing=expeditionHostiles(),poses=wing.map(e=>e.pos.join()).join('|');
 updateExpedition(1.99);wing.forEach(e=>moveExpedition(e,.1));
 const hidden=wing.every(e=>!sensorVisible(e)&&!isHostile(e)&&e.cloak===1);
 hurt(wing[0],9999);const intact=wing[0].health===145;snapshotExpedition();spawnLocal(true);
 const restored=expeditionHostiles().map(e=>e.pos.join()).join('|')===poses;
 updateExpedition(2);expeditionHostiles().forEach(e=>moveExpedition(e,.1));
 const held=!digCameraActive()&&s.digListening&&expeditionHostiles().every(e=>e.cloak===1);
 for(let i=0;i<500&&s.digListening;i++){updateRadio(.2);updateExpedition(.2)}
 const timed=c.heard.includes('fieldDock')&&s.age===0&&digCameraActive();
 updateExpedition(2.8);expeditionHostiles().forEach(e=>moveExpedition(e,.1));const phasing=expeditionHostiles().every(e=>e.cloak>0&&e.cloak<1&&!isHostile(e));
 const camera=digCameraActive();renderer.canvas.clientWidth=390;renderer.canvas.clientHeight=844;
 const shot=digCamera(chaseCam(0)),frustum=Math.tan(shot.fov/2)*390/844;
 const visible=expeditionHostiles().every(e=>{const v=V.sub(e.pos,shot.eye);return Math.abs(V.dot(v,shot.basis[0]))+e.r<=V.dot(v,shot.basis[2])*frustum});
 leaveFlightBroadcast();const skipped=!digCameraActive()&&s.phase==='reveal';
 for(let i=0;i<1000&&s.phase==='reveal';i++){updateRadio(.2);updateExpedition(.2);expeditionHostiles().forEach(e=>moveExpedition(e,.2))}
 const live=expeditionHostiles().every(isHostile)&&s.phase==='fight';`);
 for(const expr of ["inbound.length===4&&Math.abs(metres-22500)<2","cloud.visibility===1400&&corridor&&silent&&outside",
 "pair==='fieldPaper,fieldName'&&all==='fieldPaper,fieldName,fieldCarrier,fieldSilence,fieldDock'",
 "wing.length===4&&hidden&&intact&&restored&&held&&timed&&phasing&&camera&&visible&&skipped&&live","c.heard.slice(-2).join()==='reveal,fieldBreak'"])assert.ok(run(expr),expr);
});

test('losing the dig fight restores the flight recorder at Glass Anchor, including supplies and the paid kill ledger',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Omega-3',port:null,
 mission:{source:'story',index:4,step:2,n:0,system:'Omega-3',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();const s=expeditionState();s.phase='clearance';s.glassContact={open:true,hailed:true,heard:['glassCoordinates'],calls:[]};
 flight.pos=V.add(laneRoutePort('Freeport 1').pos,[125,30,-340]);const where=flight.pos.join(),ammo=p.missiles;
 updateExpedition(.1);const point=s.digCheckpoint;s.digWing=true;expeditionPhase('fight');
 hurt(expeditionShip('fighter0'),1e5);p.missiles=1;p.bots=0;flight.pos=[0,0,0];mode='dead';respawn();
 const reset=expeditionState();`);
 assert.ok(run("point&&mode==='flight'&&flight.pos.join()===where&&reset.phase==='approach'&&p.missiles===ammo&&p.bots===5"));
 assert.ok(run("!reset.digWing&&reset.digCheckpoint===point&&!point.mission.expeditionState.digCheckpoint&&!p.mission.expeditionPaid?.length&&!expeditionHostiles().length"));
});

test('a surveyed landing collar intercepts a grazing shot outside the planet and follows its broken quarters',()=>{
 const run=game();run(`p=newPilot('free');p.system='Omega-3';spawnLocal();const planet=laneRoutePort('Sprague'),b=berthFrame(planet);
 const v=[38,0,65],origin=mountToWorld(v,b.mouth,b.basis,1),toward=V.mul(b.axis,-1),impact=berthSurface(planet,origin,toward,90);
 const clear=berthSurface(planet,V.add(b.mouth,V.mul(b.axis,65)),toward,90);
 p.digRingLost=true;p.digFractureAge=15;const piece=world.find(e=>e.digQuarter===0);positionDigCollar(piece);
 const basis=V.basis(piece.yaw,piece.pitch,piece.roll),ray=mountToWorld(v,piece.pos,basis,1),hit=entityRayHit(ray,V.mul(basis[2],-1),piece);`);
 assert.ok(run('impact&&impact.distance<90&&!clear&&!berthFrame(planet).mesh&&hit>0&&hit<90'));
});

test('Quill expedition restores the pilot and escort halfway through the first trade lane',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{rank:9,chapter:4,system:'Cambridge',port:null,mission:{source:'story',index:4,step:1,n:0,system:'Cambridge',quillRevision:1}});
 spawnLocal();enterFlight();const entry=expeditionEntrance();flight.pos=entry.pos.slice();transitStart(entry);
 const escort=expeditionShip('kade');escort.pos=entry.pos.slice();escort.health=410;moveExpedition(escort,.1);updateTransit(.8);save();
 const oldEntry=entry.id,oldPosition=flight.pos.slice();startPilot('classic');`);
 assert.equal(run("transit?.age"),.8);
 assert.equal(run("dist(flight.pos,oldPosition)"),0);
 assert.equal(run("transit.e===expeditionEntrance()&&oldEntry!==transit.e.id"),true);
 assert.equal(run("expeditionShip('kade').health"),410);
 assert.equal(run("getE(expeditionShip('kade').npcLane.entry)===expeditionEntrance()"),true);
 assert.equal(run("holdExpedition(expeditionPortal('gate','Omega-3'))"),true);
 run("updateTransit(transit.duration);");assert.equal(run('expeditionState().route+expeditionState().section'),1);
});

test('Golden Anchor wreckage persists when the expedition leaves the system',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{system:'Omega-3',chapter:4,port:null,mission:{source:'story',index:4,step:4,n:0,system:'Omega-3',quillRevision:1}});spawnLocal();enterFlight();
 const first=world.filter(e=>e.digQuarter!==undefined);updateExpedition(3);updateLocalWorld(5);const broken=first.map(e=>e.pos.join()).join('|');p.mission=null;spawnLocal();`);
 assert.equal(run('first.length'),4);assert.equal(run('p.digRingLost'),true);
 assert.equal(run("new Set(first.map(e=>e.pos.join())).size"),4);
 assert.equal(run("world.filter(e=>e.digQuarter!==undefined).map(e=>e.pos.join()).join('|')"),run('broken'));
});

test('Tobin’s hull registration clears the warrant when the first replacement is actually bought',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:4,tobinGift:true,system:'Leeds',port:'Leeds',credits:0,rank:10});spawnLocal();stationPage=()=>{};
 p.rep['Bounty Hunters Guild']=-65;selectedShip=1;purchaseShip();`);
 assert.equal(run("p.rep['Bounty Hunters Guild']"),-65);
 run("p.credits=1e6;purchaseShip()");assert.equal(run('p.ship'),1);assert.equal(run("p.rep['Bounty Hunters Guild']"),0);
 run("p.rep['Bounty Hunters Guild']=-20;selectedShip=0;purchaseShip()");assert.equal(run('p.ship'),0);assert.equal(run("p.rep['Bounty Hunters Guild']"),-20);
});

test('Senet’s Greyhaven investigation opens at rank eleven and preserves the independent job slot',()=>{
 const run=game();run("p=newPilot('classic');Object.assign(p,{chapter:5,rank:10,senetSheltered:true,system:'Leeds',port:'Leeds'});spawnLocal();");
 assert.equal(run("startMission('story',5)"),false);assert.equal(run("p.mission"),null);
 run("p.rank=11");assert.equal(run("waitingForHollis()"),false);
});

test('Hollis holds the other berth through refusal, independent flight and a repeat visit',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:5,rank:11,system:'Dublin',port:'Battleship Wager',senetSheltered:true,hollisCalled:true,storyWork:{chapter:5,earned:true}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 const cue=()=>wagerLines('offer')[p.mission.wagerLine||0],accepted=()=>p.log.filter(row=>row.startsWith('Accepted · ')).length;
 spawnLocal();stationPage('bar');
 while(cue()!=='offer')wagerRoomAction(cue()==='door'?'watch':'next');
 `);
 assert.ok(run("ui.innerHTML.includes('22 gates in order')&&ui.innerHTML.includes('tell you where Quill is')&&ui.innerHTML.includes('bring him back to Greyhaven')&&!accepted()"));
 run("wagerRoomAction('later');startPilot('classic')");
 assert.ok(run("lastPortTab==='wager'&&cue()==='decline'&&!accepted()"));
 run("wagerRoomAction('next');wagerRoomAction('next');startPilot('classic')");
 assert.ok(run("!p.mission&&dispatchBody().includes('Your place on the grid is open')"));
 run("launch();finishApproach();");
 assert.ok(run("!p.mission&&p.wagerCourse&&invitedPort().name==='Battleship Wager'&&!p.wagerDispatch"));
 run("dockAt(invitedPort());stationPage('bar')");
 assert.equal(run("cue()"),'returnTender');
 run("while(cue()!=='offer')wagerRoomAction('next');wagerRoomAction('later');wagerRoomAction('next');wagerRoomAction('next');p.hollisBookmark=7;stationPage('bar');");
 assert.equal(run("cue()"),'returnTender');
 run("while(cue()!=='offer')wagerRoomAction('next');wagerRoomAction('sign');startPilot('classic');");
 assert.ok(run("cue()==='sign'&&accepted()===1&&p.hollisQuestion==='watch'&&p.hollisBookmark==null"));
 run("wagerRoomAction('next');wagerRoomAction('next');");
 assert.ok(run("step().kind==='wagerRace'&&accepted()===1"));
});

test('Voll’s two wing ships fire three spaced pairs and a saved volley continues from its current rail',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{system:'Cambridge',port:null,chapter:4,mission:{source:'story',index:4,step:7,n:0,system:'Cambridge',quillRevision:1}});
 spawnLocal();enterFlight();let s=expeditionState();s.phase='attack';s.defectorFix=expeditionAnchor();buildStage(false);
 let flag=expeditionShip('flag');for(const [i,role] of ['defector0','defector1'].entries())expeditionShip(role).pos=V.add(flag.pos,[i?80:-80,60,-380]);
 s.age=5;expeditionSalvo(s);const cam=chaseCam(0);let startView=vollCamera(cam);s.age=7.1;expeditionSalvo(s);advanceExpeditionSalvo(s,.3);
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);save();startPilot('classic');s=expeditionState();`);
 assert.equal(run("dist(cam.eye,startView.eye)"),0);
 assert.equal(run("Object.keys(s.salvo).length"),1);assert.equal(run("s.salvo.defector0.t"),.3);
 run("leaveFlightBroadcast();for(let i=0;i<100;i++){s.age+=.1;expeditionSalvo(s);advanceExpeditionSalvo(s,.1)}");
 assert.equal(run("vollCameraActive()"),false);assert.equal(run("Object.keys(s.salvo).length"),6);
 assert.equal(run("Object.values(s.salvo).every(q=>q.hit)&&!expeditionShip('flag')"),true);
});

test('the founders’ race uses a single start and finish ring and keeps its firing marks and rival spline through reload',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,system:'Dublin',port:'Battleship Wager',
 mission:{source:'story',index:5,step:1,n:0,wagerRevision:2,wagerTrack:'founders',system:'Dublin'}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 spawnLocal();stationPage('concourse');const start=wagerGate(0);
 const length=()=>Array.from({length:wagerGateCount},(_,i)=>dist(i?wagerPoint(i-1):wagerGrid(),wagerPoint(i))).reduce((a,b)=>a+b,0);
 const original=length(),shared=start===wagerGate(21);wagerRoomAction('long');const expanded=length(),other=start!==wagerGate(0)&&wagerGate(0)!==wagerGate(21);
 wagerRoomAction('founders');launch();finishApproach();
 let race=wagerState();const physical=world.filter(e=>e.wagerSurveyGate!=null).length,guns=world.filter(e=>e.foundersBattery);
 race.phase='lap';race.passed=15;race.rivalPassed=15;race.rivalArc=0;wagerRival().pos=wagerGate(14).pos.slice();
 updateFoundersBatteries(race,wagerRival());const quiet=!race.rangeLive;
 race.passed=16;updateFoundersBatteries(race,wagerRival());const hot=guns.every(isHostile)&&world.filter(e=>e.wagerPlatform!=null&&!e.foundersBattery).every(isFriendly);
 flyWagerRival(wagerRival(),race,.15);save();const saved=race.rivalPos.slice(),arc=race.rivalArc;
 flyWagerRival(wagerRival(),race,.25);const next=race.rivalPos.slice();startPilot('classic');race=wagerState();
 const loaded=dist(wagerRival().pos,saved)<1e-6&&race.rivalArc===arc&&race.rangeLive;
 flyWagerRival(wagerRival(),race,.25);const smooth=dist(wagerRival().pos,next)<1e-6;
 race.rangeLive=false;race.rangeChecks={};race.passed=15;race.rivalPassed=16;
 updateFoundersBatteries(race,wagerRival());race.passed=16;updateFoundersBatteries(race,wagerRival());const overtaken=!race.rangeLive;
 race.phase='won';const safe=world.filter(e=>e.wagerPlatform!=null).every(isFriendly);`);
 for(const expr of ["original>20525&&original<20527&&expanded>36820&&expanded<36840","physical===21&&guns.length===7&&shared&&other","quiet&&hot&&loaded&&smooth&&overtaken&&safe"])assert.ok(run(expr),expr);
});

test('Kade identifies the second signature in the notebook only after her radio explanation',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Omega-3',port:null,vossQuestion:'paper',
 mission:{source:'story',index:4,step:2,n:0,system:'Omega-3',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();
 recordObservation('artifact','voss-docket','Voss’s blue docket','University');
 const copy=Object.values(p.notebook).find(e=>e.id==='voss-docket');
 const state=expeditionState(),contact=state.glassContact;
 contact.open=true;state.phase='approach';
 queueFlightOrders(contact,'fieldPaper','fieldName');
 updateGlassContact(state);
 const initial=notebookNote(copy);
 for(let i=0;i<150&&!contact.heard.includes('fieldPaper');i++){updateRadio(.25);updateGlassContact(state)}
 const waiting=notebookNote(copy);
 for(let i=0;i<150&&!contact.heard.includes('fieldName');i++){updateRadio(.25);updateGlassContact(state)}`);
 assert.ok(run("initial===waiting&&!waiting.includes('Rowan Quill')"));
 assert.ok(run("p.quillSigned&&notebookNote(copy).includes('Rowan Quill')&&!p.vossStamps"));
});

test('an inspection opened still shows the same rotation state on its button and to a screen reader',()=>{
 const run=game(true);
 run(`const toggle={textContent:'Ⅱ',setAttribute(k,v){this[k]=v}};
 const el={querySelector:()=>toggle};counter.view={el};counter.spin=false;
 bindModelControls(el);`);
 assert.ok(run("toggle.textContent==='▷'&&toggle['aria-pressed']==='false'"));
 run("setModelSpin(true)");
 assert.ok(run("toggle.textContent==='Ⅱ'&&toggle['aria-pressed']==='true'"));
});

test('a shot aimed through Kade at the dig wing damages her without turning her against the pilot on release',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Omega-3',port:null,
 mission:{source:'story',index:4,step:2,n:0,system:'Omega-3',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();const s=expeditionState();s.digWing=true;expeditionPhase('fight');
 const ally=expeditionShip('kade'),foe=expeditionShip('fighter0'),start=ally.health;
 const origin=V.add(foe.pos,[0,0,-240]);ally.pos=V.add(origin,[0,0,120]);ally.shield=0;
 const stray=aimingAtPatrolEnemy(origin,[0,0,1],gun(),foe);
 const deliberate=aimingAtPatrolEnemy(origin,[0,0,1],gun(),ally);
 const wide=aimingAtPatrolEnemy(origin,[1,0,0],gun(),foe);
 const lock=aimingAtPatrolEnemy(origin,null,{},foe);
 hurt(ally,25,25,'laser',true,stray);
 const damaged=ally.health===start-25&&!ally.aggressed&&!ally.retaliating;
 for(const enemy of expeditionHostiles())enemy.dead=true;
 finishExpeditionLeg();
 const landed=ally.pastExpeditionRole==='kade'&&!ally.mission&&ally.routeDestination===laneRoutePort('Sprague').id;
 const green=isFriendly(ally)&&!isHostile(ally);
 hurt(ally,12,12,'laser',true,deliberate);`);
 assert.ok(run('stray&&lock&&!wide&&!deliberate&&damaged'));
 assert.ok(run('landed&&green&&ally.retaliating&&isHostile(ally)'));
});

test('a wing grazed by a wide round during the order stays friendly once it is released',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Omega-3',port:null,
 mission:{source:'story',index:4,step:2,n:0,system:'Omega-3',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();const s=expeditionState();s.digWing=true;expeditionPhase('fight');
 const ally=expeditionShip('kade');ally.shield=0;hurt(ally,25,25,'laser',true,false);
 const grazed=ally.aggressed&&ally.retaliating&&!isHostile(ally);
 for(const enemy of expeditionHostiles())enemy.dead=true;
 finishExpeditionLeg();`);
 assert.ok(run("grazed&&ally.pastExpeditionRole==='kade'"));
 assert.ok(run('isFriendly(ally)&&!isHostile(ally)'));
});

test('the Golden Anchor globe clears the primary and preserves the four physical collar sections',()=>{
 const run=game();
 run(`p=newPilot('free');p.system='Omega-3';spawnLocal();
 const planet=laneRoutePort('Sprague'),b=berthFrame(planet),inward=V.mul(b.axis,-1);
 const quarters=world.filter(e=>e.digQuarter!==undefined);
 const match=piece=>V.basis(piece.yaw,piece.pitch,piece.roll).every((axis,i)=>dist(axis,b.basis[i])<1e-6);
 const sky=V.add(V.mul(inward,Math.cos(.2)),V.mul(b.basis[1],Math.sin(.2)));
 const down=V.sub(planet.pos,b.mouth);
 const limb=ray=>V.dot(down,ray)>0&&V.len(V.cross(ray,down))<planet.r;
 const clear=pos=>dist(pos,planet.pos)>planet.r+1000;
 const axes=quarters.length===4&&quarters.every(q=>match(q)&&dist(q.pos,b.mouth)<.01);
 const fleet=collarFleet.every(row=>clear(row[2]))&&collarReserves.every(clear);
 p.digRingLost=true;p.digFractureAge=12;quarters.forEach(positionDigCollar);
 const broken=quarters.every(q=>clear(q.pos)&&dist(q.pos,b.mouth)>10);
 const old=quarters.map(q=>q.pos);spawnLocal(true);
 const same=world.filter(e=>e.digQuarter!==undefined).every(e=>dist(e.pos,old[e.digQuarter])<.001);`);
 assert.ok(run("planet.r===34000&&dist(chartOrigin(planet),[-15863,0,6124])<.01&&dist(b.mouth,[-16058,0,5177])<.01"));
 assert.ok(run("dist(planet.pos,riftSun.pos)>planet.r+riftSun.atmosphere&&limb(inward)&&!limb(sky)"));
 assert.ok(run('axes&&fleet&&broken&&same'),run('JSON.stringify({axes,fleet,broken,same})'));
});
