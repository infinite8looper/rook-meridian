import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('refusing the Hearth offer leaves the ledger intact. Signing it and then leaving the pad produce two distinct standing changes',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:3,rank:7,port:'Manhattan',system:'New York',departureBookmark:{room:'ledger',line:5}});
 p.rep={'Liberty Police, Inc.':82,'Liberty Security Force':-9,'Liberty Navy':22,'Lane Hackers':-88,'Liberty Rogues':35};
 const scores=()=>[...hearthSecurityForces,'Lane Hackers','Liberty Rogues'].map(factionStanding);
 spawnLocal();startMission('story',3);departureAction('next');departureAction('review');departureAction('later');departureAction('next');departureAction('next');
 const declined=scores();enterFlight();dockAt(laneRoutePort('Manhattan'));departureAction('next');departureAction('review');departureAction('join');
 const signed=scores();save();startPilot('classic');const signedAgain=scores();
 const m=p.mission;while(m.departure.room!=='officer'){
  const d=m.departure,choice=d.room==='witness'&&!d.question&&d.line===departureDialogue(d).length-1?'buyer':'next';
  departureAction(choice);
 }
 while(m.departure.line<departureDialogue(m.departure).length-1)departureAction('next');
 departureAction('leave');launch();const climbing=scores();finishApproach();const inSpace=scores();
 p.rep['Liberty Navy']=-41;p.rep['Lane Hackers']=5;save();startPilot('classic');const after=scores();`);
 assert.deepEqual(Array.from(run('declined')),[22,82,-9,-88,35]);
 for(const key of ['signed','signedAgain','climbing'])assert.deepEqual(Array.from(run(key)),[-60,-60,-60,-88,35],key);
 assert.deepEqual(Array.from(run('inSpace')),[-65,-65,-65,20,35]);
 assert.deepEqual(Array.from(run('after')),[-41,-65,-65,5,35]);
});

for(const [question,evidence] of [['buyer','ticket'],['ledger','ladder']]){
 test('the signed '+evidence+' launch resumes Kade and Hearth control before the warrant takes effect',()=>{
  const {run}=game();
  run(`mountViewer=()=>{};p=newPilot('classic');
   Object.assign(p,{chapter:3,rank:7,port:'Manhattan',departureBookmark:{room:'ledger',line:5}});
   spawnLocal();startMission('story',3);departureAction('next');departureAction('review');departureAction('join');
   const d=p.mission.departure;
   for(let i=0;i<60&&p.mission.step===0;i++){
    const last=d.line===departureDialogue(d).length-1;
    departureAction(last&&d.room==='witness'&&!d.question?'${question}':last&&d.room==='officer'?'leave':'next');
   }
   launch();finishApproach();
   const frames=n=>{for(let i=0;i<n;i++){updateRadio(.05);updateEscapeFlight(.05)}};
   const resume=()=>{save();startPilot('classic');frames(1)};
   frames(30);const left=radio.time;resume();
   const intro=radio.flightOrder==='depart'&&Math.abs(radio.time-left)<1e-6&&escapeState().flybyAt==null;
   for(let i=0;i<400&&radio.flightOrder!=='arrest';i++)frames(1);
   const warning=radio.line===escapeRadio.arrest[1];frames(8);resume();
   const pending=radio.line===escapeRadio.arrest[1]&&!p.havenWarrant&&!escapeState().pursuit;
   frames(220);resume();
   const active=p.havenWarrant&&escapeState().pursuit&&!escapeState().cordonCall&&radio?.flightOrder!=='arrest';
   const oneEntry=p.log.filter(line=>line.includes('Hearth warrant')).length===1;`);
  assert.equal(run('p.havenStone.evidence'),evidence);
  for(const key of ['intro','warning','pending','active','oneEntry'])assert.ok(run(key),key);
 });
}

test('the arrest recording seeks on cold restore and the pursuit waits for its last syllable',()=>{
 const storage=new Map(),{run}=game({storage});
 run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
  p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
  spawnLocal();launch();finishApproach();updateEscapeFlight(.05);updateRadio(30);updateEscapeFlight(.05);
  AudioDeck.isSpeaking=()=>true;AudioDeck.recordedTime=()=>1.6;updateEscapeFlight(1.1);save()`);
 assert.equal(run('radio.flightOrder'),'arrest');
 const cold=game({storage,startFree:false}).run;
 cold(`let heard,playing=true;AudioDeck.speak=(line,speaker,offset)=>{heard={line,speaker,offset}};
  AudioDeck.isSpeaking=()=>playing;startPilot('classic');updateEscapeFlight(.05);updateRadio(30);updateEscapeFlight(.05)`);
 assert.ok(cold("heard.offset===1.6&&heard.line===escapeRadio.arrest[1]&&!p.havenWarrant&&!escapeState().pursuit"));
 cold('playing=false;updateRadio(.05);updateEscapeFlight(.05)');
 assert.ok(cold('p.havenWarrant&&escapeState().pursuit&&!escapeState().cordonCall'));
});

test('an airborne escape save from before the warrant update keeps the player’s previously recorded standings',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,port:null,cressetSurvey:true,hearthSurvey:true});
 p.rep={'Lane Hackers':37,'Liberty Navy':-76};
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};spawnLocal();enterFlight();save();startPilot('classic');
 const restored=[factionStanding('Lane Hackers'),factionStanding('Liberty Navy')];`);
 assert.deepEqual(Array.from(run('restored')),[37,-76]);
});

test('the warrant does not turn Kade or Ward hostile as they leave formation to land',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2,commandVariant:true};
 spawnLocal();launch();finishApproach();p.havenWarrant=true;
 const kade=escapeShip('kade'),flag=escapeShip('flag');
 const ward=escapeActor('ward','Ellis Ward',6,V.add(kade.pos,[0,0,100]),460);
 const lab=laneRoutePort('Beckford Research Station');releaseEscapeGroup([]);
 kade.routeDestination=lab.id;kade.reliefWatch=0;`);
 assert.ok(run("wantedByConcord(kade.faction)&&kade.formerEscapeRole==='kade'&&!kade.escapeRole"));
 assert.ok(run("[kade,ward].every(e=>isFriendly(e)&&!isHostile(e)&&contactDisposition(e)==='Friendly')"));
 assert.ok(run("isHostile(flag)&&!isFriendly(flag)&&!dockingAllowed(laneRoutePort('Manhattan'))"));
 run("kade.retaliating=true;ward.docked=true");
 assert.ok(run("isHostile(kade)&&!isFriendly(ward)&&!isHostile(ward)"));
});

test('a sealed ring shows the blockade and a damaged relay uses the last repair on the route',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();simTime=31;
 const ring=escapeLane('Manhattan → Fort Bush');focusId=ring.id;`);
 assert.ok(run("laneOffline(ring)&&sensorReadout().includes('NAVAL BLOCKADE')&&!sensorReadout().includes('REPAIR')"));
 run(`p.mission=null;ring.convoyJammed=true`);
 assert.ok(run("laneReadout(ring).includes('JAMMING SIGNAL')"));
 run(`ring.convoyJammed=false;ring.disabledUntil=32;
 const other=getE(ring.gridRings.at(-1));other.disabledUntil=42.3`);
 assert.ok(run("laneOffline(ring)&&laneReadout(ring).includes('REPAIR 12s')"));
 run("simTime=42.3");
 assert.ok(run("!laneOffline(ring)&&!laneReadout(ring)"));
});

test('Beckford grants a dark berth without broadcasting a refusal while security ports still turn Rook away',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.havenWarrant=true;p.port=null;
 p.mission={source:'story',index:3,step:2,n:0,system:p.system,departureRevision:2};
 setHearthSecurityStanding(-65);spawnLocal();enterFlight();
 const lab=laneRoutePort('Beckford Research Station'),home=laneRoutePort('Manhattan');
 flight.pos=V.add(lab.pos,[0,0,3000]);objectiveId=lab.id;radio=null;
 maneuver('dock',lab)`);
 assert.ok(run("flight.auto===lab.id&&!radio"));
 run("maneuver('dock',home)");
 assert.ok(run("!flight.auto&&radio.line.includes('Docking denied')"));
 run("p.havenWarrant=false;setHearthSecurityStanding(0);radio=null;simTime=10;maneuver('dock',home)");
 assert.ok(run("flight.auto===home.id&&!radio.line.includes('hostile')"));
});
