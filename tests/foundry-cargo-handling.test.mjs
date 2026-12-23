import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function arriving(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.foundryReturnSurvey=1;
  p.mission={source:'story',index:0,step:4,n:0,system:p.system,foundryRevision:6};spawnLocal();enterFlight();
  const handling=()=>p.mission.pittsburghCargo,actor=i=>world.find(e=>e.pittsburghSlot===i&&!e.dead);
  const lead=()=>world.find(e=>e.convoy&&!e.dead),state=()=>p.mission.convoy;
  const prep=slateSurveyPoint(49662,-200,-75732),stand=slateSurveyPoint(50285,-200,-76300),yard=slateSurveyPoint(50017,-900,-79016);
  function reload(){save();startPilot('classic')}
  function fly(until){for(let i=0;i<22000&&!until();i++)advancePittsburghCargo(.1);return !!until()}
  function leaveLane(){
   const entry=lead().rings[1];state().phase='couple';state().pos=lead().pos=entry.pos.slice();
   advanceFoundryConvoy(lead(),.05);advanceFoundryConvoy(lead(),80);
  }`);
 return run;
}

test('Pittsburgh sends one waiting lifter and reforms the surviving freight after the eight- and three-second orders',()=>{
 const run=arriving();
 assert.ok(run('world.filter(e=>e.pittsburghSlot!=null).length===1&&dist(actor(3).pos,slateSurveyPoint(50153,-300,-77896))<.01'));
 run(`advancePittsburghCargo(60);const home=actor(3).pos.slice();leaveLane();
  advancePittsburghCargo(1.99);const waiting=dist(actor(3).pos,home)<.01;advancePittsburghCargo(.02);
  const dispatched=dist(actor(3).pos,home)>.01;
  const reached=fly(()=>handling().prepAt!=null),armedAt=handling().prepAt;
  fly(()=>handling().age-armedAt>=8);const stop=actor(0).pos.slice();advancePittsburghCargo(2.8);
  const holding=dist(actor(0).pos,stop)<.01;reload();
  advancePittsburghCargo(.4);const second=dist(actor(0).pos,stop)>.01;`);
 assert.ok(run('waiting&&dispatched&&reached&&holding&&second'));
 assert.ok(run('dist(actor(0).pos,stand)<dist(stop,stand)&&actor(1).freightPods===2'));
});

test('the lifter approaches Alder, stays for ninety seconds and returns to its published fix after the pilot receives clearance',()=>{
 const run=arriving();
 run(`leaveLane();flight.pos=lead().pos.slice();advanceFoundryConvoy(lead(),.05);
  for(let i=0;i<211;i++){advancePittsburghCargo(.1);if(step().kind==='escape')advanceFoundryConvoy(lead(),.1)}
  const cleared=step().kind==='dock'&&obj().name==='Pittsburgh';
  const damaged=actor(0);damaged.health=380;damaged.fittingHealth={t0:14};reload();
  const retained=actor(0).health===380&&actor(0).fittingHealth.t0===14;
  const joined=fly(()=>handling().meeting),met=dist(actor(3).pos,actor(0).pos);
  const served=fly(()=>handling().serviceAt!=null),close=dist(actor(3).pos,actor(0).pos);
  const at=handling().serviceAt,before=actor(3).pos.slice();
  advancePittsburghCargo(40);reload();advancePittsburghCargo(49.9);const held=dist(actor(3).pos,before)<.01;
  const returned=fly(()=>dist(actor(3).pos,yard)<=500.01);`);
 assert.ok(run('cleared&&retained&&joined&&met<=1000.1&&served&&close<=300.01&&held&&returned'),run('JSON.stringify({cleared,retained,joined,met,served,close,held,returned,at})'));
 assert.ok(run('dist(actor(0).pos,stand)<=500.01&&handling().serviceAt===at'));
 assert.ok(run('dist(actor(1).pos,mountToWorld([0,-50,-300],actor(0).pos,V.basis(actor(0).yaw,actor(0).pitch),1))<.1'));
 run("dockAt(obj())");
 assert.ok(run('!p.mission.pittsburghCargo&&world.every(e=>e.pittsburghSlot==null)'));
});

test('a lost trailer and a destroyed service lifter stay absent across the independent landing clearance',()=>{
 const run=arriving();
 run(`const trailer=lead().freighters[2];igniteFoundryTransport(trailer);advanceFoundryBreakup(trailer,2.5);
  hurt(actor(3),1e6,1e6,'explosive',true);reload();leaveLane();
  flight.pos=lead().pos.slice();advanceFoundryConvoy(lead(),.05);advanceFoundryConvoy(lead(),21);reload();`);
 assert.ok(run("step().kind==='dock'&&actor(0)&&actor(1)&&!actor(2)&&!actor(3)"));
 assert.equal(run('p.mission.foundryMissing[0]'),'USV Larch');
});

test('the Larch rescue fixes survive Continue, the pad keeps its original orders and the next hull inherits the name',()=>{
 const run=arriving();
 run(`const trailer=lead().freighters[2];igniteFoundryTransport(trailer);advanceFoundryBreakup(trailer,2.5);
  const relay=part=>{const wreck=world.find(e=>e.foundryPart===part);flight.pos=V.add(wreck.pos,[20,0,0]);interact(wreck)};
  relay('stern');relay('stern');reload();`);
 assert.ok(run("foundryLarchLoss().fixes.stern&&!foundryLarchLoss().fixes.bow"));
 run(`leaveLane();flight.pos=lead().pos.slice();advanceFoundryConvoy(lead(),.05);advanceFoundryConvoy(lead(),21);
  dockAt(obj());answerWard('iona');reload();`);
 assert.match(run('wardLogEntry()'),/your stern fix/);
 run("launch();finishApproach();relay('bow');reload()");
 assert.ok(run('foundryLarchLoss().fixes.bow&&foundryLarchLoss().fixes.stern'));
 assert.match(run('wardLogEntry()'),/your stern fix/);
 run(`Object.assign(p,{system:'California',port:null,chapter:2,copperSurvey:1,borderSurvey:1});
  p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
  spawnLocal();enterFlight();passageState().phase='meet';buildStage(false);reload()`);
 assert.match(run('borderBriefingBody()'),/new Larch carries plate S42/);
 assert.equal(run('passageShip("wing").name'),'USV Larch · Iona · S42');
 run("p.passageArrival='leader';p.port='Willard Research Station'");
 assert.match(run('passageDeskBody()'),/S42 · No arrival recorded/);
 run(`Object.assign(p,{mission:null,orderContact:true,chapter:13,pardonGranted:true,system:'New York',port:'Manhattan'});
  spawnLocal();stationPage('bar');secondCopyAction('call');secondCopyAction('permit');
  p.system='California';p.port='Willard Research Station';spawnLocal();stationPage('bar');`);
 assert.match(run('ui.innerHTML'),/Two receipts in my hand/);
 run("secondCopyAction('crew');p.secondCopy.step='oldplate';save();reload();stationPage('bar')");
 assert.match(run('ui.innerHTML'),/Struck from service/);
 run("secondCopyAction('newplate');secondCopyAction('crew')");
 assert.match(run('ui.innerHTML'),/receiving line is blank/);
});

test('a failed convoy attempt cannot transfer a lost ship or rescue fixes to the restored flight',()=>{
 const run=arriving();
 run(`const trailer=lead().freighters[2];igniteFoundryTransport(trailer);advanceFoundryBreakup(trailer,2.5);
  for(const section of world.filter(e=>e.foundryWreck))searchWreck(section)`);
 assert.match(run('foundryRescueNote()'),/both beacons/);
 run("retryFoundryConvoy('USV Alder');reload()");
 assert.equal(run('foundryLarchLoss()'),undefined);
 assert.equal(run('foundryRescueNote()'),'');
});

test('the sensor control sends independent fixes, offers the other section and respects range',()=>{
 const run=arriving();
 run(`const shipLost=lead().freighters[1];igniteFoundryTransport(shipLost);advanceFoundryBreakup(shipLost,2.5);
  const bow=world.find(e=>e.foundryPart==='bow'),stern=world.find(e=>e.foundryPart==='stern');
  const action=()=>sensorAction(target(),dist(target().pos,flight.pos));
  focusId=bow.id;flight.pos=V.add(bow.pos,[701+bow.r,0,0]);scanTarget()`);
 assert.ok(run("action()[2]&&!p.foundryWrecks['USV Rowan'].fixes"));
 run('flight.pos=V.add(bow.pos,[699+bow.r,0,0])');
 assert.equal(run('action()[1]'),'Relay bow fix');
 assert.ok(run('!action()[2]'));
 run('scanTarget()');
 assert.equal(run('action()[1]'),'Target stern');
 run('scanTarget()');
 assert.ok(run("target()===stern&&!p.foundryWrecks['USV Rowan'].fixes.stern"));
 run('flight.pos=V.add(stern.pos,[200,0,0]);scanTarget()');
 assert.ok(run("action()[1]==='Drift line sent'&&action()[2]"));
});

function dispatch(){
 const run=arriving();
 run(`const lose=i=>{
   const trailer=lead().freighters.find(e=>e.freightSlot===i);
   trailer.vel=[19,-3,24];igniteFoundryTransport(trailer);advanceFoundryBreakup(trailer,2.5);
  };
  lose(2);
  const loss=()=>p.foundryWrecks['USV Larch'],watch=()=>loss().watch;
  const boat=()=>world.find(e=>e.searchFor==='USV Larch'&&!e.dead);
  const fix=part=>relayFoundryBeacon(world.find(e=>e.foundryWreck==='USV Larch'&&e.foundryPart===part));
  function tick(n){
   for(let i=0;i<n;i++){
    loss().age+=.1;
    for(const e of world)if(e.foundryWreck)positionFoundryWreck(e);
    flyFoundryTender(boat(),.1);
   }
  }`);
 return run;
}

test('the tender approaches continuously, honors the first beacon, resumes, and matches the other half after the survey',()=>{
 const run=dispatch();
 run(`const start=boat().pos.slice();tick(1);const initial=dist(start,boat().pos);
  tick(20);fix('stern');fix('bow');tick(45);
  const before=boat().pos.slice(),velocity=boat().vel.slice(),id=boat().hullBirth;reload();`);
 assert.ok(run("initial>0&&initial<5&&watch().part==='stern'&&dist(start,before)>500"));
 assert.ok(run("dist(before,boat().pos)<.01&&dist(velocity,boat().vel)<.01&&id===boat().hullBirth"));
 run("tick(380);focusId=boat().id;hail()");
 assert.equal(run("watch().checked.join()"),'stern,bow');
 assert.ok(run("watch().alongside&&dist(boat().vel,foundryWreckPose(loss(),'bow',loss().age).vel)<1"));
 assert.match(run('radio.line'),/Both sections marked/);
 assert.equal(run('sensorAction(boat(),150)[0]'),'sensorcmd:KeyP');
 assert.match(run('foundryRescueNote()'),/both beacons.*Both sections marked/);
 run('reload();tick(50)');
 assert.equal(run('watch().checked.length'),2);
});

test('the two crews keep independent watches and a lost tender stays lost across Continue',()=>{
 const run=dispatch();
 run(`lose(1);tick(160);
  const blind=!watch().part&&watch().alongside;
  fix('stern');tick(1);
  const changed=watch().part==='stern';
  const rowan=world.find(e=>e.searchFor==='USV Rowan');
  hurt(rowan,1e6,1e6,'explosive',false);reload();`);
 assert.ok(run("blind&&changed&&boat()&&!world.some(e=>e.searchFor==='USV Rowan')"));
 assert.match(run('foundryRescueNote()'),/USV Rowan.*Tender lost/);
 run("retryFoundryConvoy('USV Alder')");
 assert.ok(run('!world.some(e=>e.searchFor)'));
});

test('a blind crew resolves the drift later and cannot rewrite the original landing desk report',()=>{
 const run=dispatch();
 run("tick(240);p.foundrySearch=foundrySearchOrders();tick(180)");
 assert.ok(run('watch().checked.length<2'));
 run("tick(380)");
 assert.equal(run("watch().checked.join()"),'bow,stern');
 assert.match(run('foundryRescueNote()'),/last position only. A boat answers/);
 assert.ok(run("foundrySearchOrders()['USV Larch'].marked"));
});
