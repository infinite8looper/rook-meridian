import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function loadWagerHeat(){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Dublin',chapter:5,port:'Battleship Wager',
 mission:{source:'story',index:5,step:1,n:0,wagerRevision:3,wagerTrack:'founders',system:'Dublin'}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 spawnLocal();stationPage('concourse');launch();finishApproach();let s=wagerState();
 const cross=(gate,dt)=>{s.previous=V.sub(gate.pos,V.mul(gate.gateAxis,5));flight.pos=V.add(gate.pos,V.mul(gate.gateAxis,5));updateWagerRace(dt)};`);
 return run;
}
test('Hollis gives Rook a chart of the physical ore lane that survives reload and can mark each fix',()=>{
 const run=loadWagerHeat();run(`p.mission.wagerRevision=4;s.phase='won';s.finish=73;dockAt(laneRoutePort('Battleship Wager'));
 const opening=lastPortTab==='wager'&&wagerLines('winner').length===16;
 const cue=()=>wagerLines('winner')[p.mission.wagerLine];
 while(cue()!=='fix')wagerRoomAction('next');
 updateHollisPayout(200);const waiting=cue()==='fix'&&!p.notebook[hollisChartKey]&&ui.innerHTML.includes('Copy the route');
 startPilot('classic');wagerRoomAction('next');const fixes=p.notebook[hollisChartKey].oreChart;
 const match=fixes.every((pos,i)=>dist(pos,hollisChartFixes()[i])<.001);startPilot('classic');
 const restored=cue()==='gap';while(wagerRoom())wagerRoomAction('next');
 notebookGroup='station';notebookChoice=hollisChartKey;openPage('notebook');const catalog=ui.innerHTML.includes('Mark Channel light')&&ui.innerHTML.includes('Denny drew');
 AudioDeck.unlock=()=>{};doAction('hollispin:2');doAction('hollispin:2');const pinned=waypointRecords().length===1&&dist(getE(focusId).pos,bellLamp)<.001;
 p.mission.wagerRevision=3;`);
 assert.ok(run("opening&&waiting&&match&&restored&&catalog&&pinned&&wagerLines('winner').length===5"));
});
test('the Wager gallery keeps Rook visible at launch and both racers in frame at the grid',()=>{
 const run=loadWagerHeat();
 run(`function inShot(pos){
  const cam=wagerDepartureCamera(),d=V.sub(pos,cam.eye);
  return V.dot(d,cam.basis[2])>8&&Math.acos(V.dot(V.unit(d),cam.basis[2]))<cam.fov*.47
 }
 const launched=inShot(flight.pos);
 flight.pos=wagerGrid();wagerRival().pos=hollisGrid();`);
 assert.ok(run('launched&&inShot(flight.pos)&&inShot(wagerRival().pos)'));
});
test('Wager formation can be flown manually, recalled and disqualified across a save',()=>{
 const run=loadWagerHeat();
 assert.ok(run("!wagerDepartureCameraActive()&&departureRelay()==='Wager'"));
 run("consoleCommand('launchFeed')");
 assert.ok(run("dist(flight.pos,wagerGrid())>5000&&dist(flight.pos,wagerRival().pos)<400&&getE(flight.auto)?.wagerGrid&&wagerDepartureCameraActive()"));
 run("leaveFlightBroadcast();save();startPilot('classic');s=wagerState()");
 assert.ok(run("!flight.auto&&!wagerDepartureCameraActive()&&!checkDocking(laneRoutePort('Battleship Wager'))"));
 run("cross(wagerGate(0),.1);flight.pos=wagerGrid();wagerRival().pos=hollisGrid();updateWagerRace(2);updateWagerRace(3.1)");
 assert.ok(run("s.falseStarts===1&&s.phase==='countdown'&&s.passed===0"));
 run("save();startPilot('classic');s=wagerState();cross(wagerGate(0),.1)");
 assert.ok(run("s.phase==='retry'&&s.attempt===3&&s.failure==='recalled'&&wagerObjective().wagerShip&&checkDocking(wagerObjective())"));
});
test('a reload keeps the gallery angle and the most recent missed crossing',()=>{
 const run=loadWagerHeat();
 run(`flight.pos=wagerGrid();wagerRival().pos=hollisGrid();stageWagerGrid();
 const shot=()=>JSON.stringify(wagerGridCamera(chaseCam(0))),opening=shot();
 startPilot('classic');s=wagerState();`);
 assert.ok(run("s.phase==='countdown'&&opening===shot()"));
 run(`startWagerLap(s);
 const hoop=wagerGate(0),outside=V.add(hoop.pos,[0,300,0]);
 s.previous=V.sub(outside,hoop.gateAxis);flight.pos=V.add(outside,hoop.gateAxis);flight.thruster=17;
 updateWagerRace(.2);startPilot('classic');s=wagerState();`);
 assert.ok(run("s.missed===0&&s.passed===0&&s.time===.2&&dist(flight.pos,outside)<2&&flight.thruster===17"));
 run('stageWagerGrid()');
 assert.ok(run('s.missed==null'));
});
test('the briefing renders at the browser viewport and releases both racers on acknowledgement',()=>{
 const run=loadWagerHeat();
 run("flight.pos=wagerGrid();s.phase='clearance';showWagerStart()");
 assert.ok(run("page==='wagerStart'&&renderer.cam.eye.every(Number.isFinite)&&dist(renderer.cam.eye,wagerBriefingCamera(1280/800).eye)<.001"));
 run('acceptWagerStart()');
 assert.ok(run("mode==='flight'&&s.phase==='lap'&&s.time===0"));
});
test('Founders shows the opening pair during clearance and keeps the scoring aperture clear at both detail levels',()=>{
 const run=loadWagerHeat();
 run("s.phase='clearance'");
 assert.equal(run("world.filter(e=>wagerFrameSignal(e)==='active').length"),1);
 assert.equal(run("world.filter(e=>wagerFrameSignal(e)==='next').length"),1);
 assert.ok(run("wagerFrameSignal(wagerGate(0))==='active'&&wagerFrameSignal(wagerGate(1))==='next'"));
 for(const signal of ['active','next','idle']){
  let last=0;
  for(const near of [false,true]){
   const mesh=run(`Landmarks.wagerFrame('${signal}',${near})`);
   assert.ok(mesh.p.length>last);
   last=mesh.p.length;
   for(const values of [mesh.p,mesh.n,mesh.c,mesh.e])assert.ok(values.every(Number.isFinite));
   // The radius at each vertex alone misses straight chords across the opening.
   for(let j=0;j<mesh.p.length;j+=9){
    const p=mesh.p,x=p[j]+p[j+3]+p[j+6],y=p[j+1]+p[j+4]+p[j+7],length=Math.hypot(x,y);
    for(let k=j;k<j+9;k+=3)assert.ok(p[k]*x+p[k+1]*y>=length);
   }
  }
 }
});
test('copper scree leaves room for the whole gate, crossing turns and the Hollis spline on every leg',()=>{
 const run=loadWagerHeat();
 run(`const fragments=world.filter(e=>e.foundersScree);
 let corridor=Infinity,curved=Infinity;
 for(let i=0;i<wagerGateCount;i++){
  const a=i?foundersGate(i-1).pos:wagerSurveyPosition([-10880,0,-11443]),b=foundersGate(i).pos;
  const {start,end}=foundersRivalLeg(i);
  for(const e of fragments) corridor=Math.min(corridor,segmentGap(a,b,e.pos)-e.r*1.5);
  for(let j=0;j<=60;j++){
   const at=foundersSpline(i,start,end,j/60);
   for(const e of fragments)curved=Math.min(curved,dist(e.pos,at)-e.r*1.5);
  }
 }`);
 assert.ok(run('fragments.length>80&&corridor>=130&&curved>70'));
});
test('the two glass inserts clear the aperture on both circuits and stop at the flag',()=>{
 const run=loadWagerHeat();
 run(`startWagerLap(s);p.quayPair={lamps:{}};
 const lens=Landmarks.quayLens();
 if(![lens.p,lens.n,lens.c,lens.e].every(a=>a.every(Number.isFinite)))throw Error('invalid lens');
 for(const track of ['founders','long']){
  p.mission.wagerTrack=track;
  if(track==='long'&&!wagerGate(0))layWagerCourse();
  for(s.passed=0;s.passed<wagerGateCount;s.passed++){
   const gate=wagerGate(s.passed),hits=[];
   quayLampCue(gate,{mesh(key,build,pos,scale,basis){
    if(build()!==lens)throw Error('unexpected lamp');
    const d=V.sub(pos,gate.pos);
    if(Math.abs(V.dot(d,gate.gateAxis))>.001)throw Error('lamp off frame');
    for(let i=0;i<lens.p.length;i+=3){
     const x=V.dot(d,basis[0])/scale+lens.p[i],y=V.dot(d,basis[1])/scale+lens.p[i+1];
     if(Math.hypot(x,y)<1.005)throw Error('lens in opening');
    }
    hits.push(pos);
   },glow(){}},flight.pos,200);
   if(hits.length!==(s.passed===wagerGateCount-1?0:2))throw Error('lamp count at '+track+s.passed);
   if(hits.length){
    const eye=s.passed?wagerGate(s.passed-1).pos:wagerGrid(),nose=V.sub(gate.pos,eye);
    const bearing=pos=>V.unit(V.cross(nose,V.sub(pos,eye)));
    const lights=bearing(V.mix(hits[0],hits[1],.5)),next=bearing(wagerGate(s.passed+1).pos);
    if(V.dot(lights,next)<.9999)throw Error('wrong turn from the seat at '+track+s.passed);
   }
  }
 }`,12000);
});
test('a story lap can carry the Cedar Crossing trace without taking over the race',()=>{
 const run=loadWagerHeat();
 run(`AudioDeck.unlock=()=>{};p.quayPair={returned:true,letter:true,sponsor:'hobb',arrival:1,lamps:{}};
 p.regionalBarArrivals={Leeds:2};
 startWagerLap(s);cross(wagerGate(0),.1);save();startPilot('classic');s=wagerState();
 cross(wagerGate(1),.1);cross(wagerGate(2),.1);
 doAction('log');doAction('quay:keep');doAction('back');
 const lamps=p.quayPair.lamps,lit=[];
 quayLampCue(wagerGate(3),{mesh(){},glow:v=>lit.push(v)},flight.pos,300);
 quayLetter(3);`);
 assert.equal(run('lamps.trace.join()'),'0,0,0');
 assert.ok(run("lamps.vote==='keep'&&lit.length===2&&quayMail().includes('pit boots')"));
 assert.ok(run("mode==='flight'&&s.phase==='lap'&&s.passed===3&&wagerGate(3).id===objectiveId"));
});
test('the blue turn lights advance into the shared finish, never past it, and the flag frames Rook',()=>{
 const run=loadWagerHeat();
 run(`prefs.difficulty='Ace';startWagerLap(s);s.passed=20;selectWager();
 const lights=()=>world.filter(e=>wagerFrameSignal(e)==='next');
 const approach=lights().length===1&&lights()[0]===wagerGate(0)&&wagerFrameSignal(wagerGate(20))==='active';
 prefs.difficulty='Pilot';save();startPilot('classic');s=wagerState();
 cross(wagerGate(20),.1);const last=lights().length===0&&wagerFrameSignal(wagerGate(0))==='active';
 cross(wagerGate(21),.1);const cam=wagerFinishCamera(chaseCam(0)),delta=V.sub(flight.pos,cam.eye);`);
 assert.ok(run("s.difficulty==='Ace'&&approach&&last&&s.phase==='won'&&V.len(delta)>8&&V.dot(cam.basis[2],V.unit(delta))>.99"));
});
test('the short cockpit projects a rim and a lens for each installed white behind the sill',()=>{
 const run=loadWagerHeat();
 run(`startWagerLap(s);const first=wagerGate(0);
 bolts=[];p.quayPair={lamps:{}};
 renderer.cam.eye=wagerGrid();renderer.project=()=>({x:.5,y:.5,z:145});
 const outlines=()=>{
  let count=0;
  const ctx={beginPath(){},moveTo(){},lineTo(){},stroke(){if(this.strokeStyle==='#fffdeb')count++}};
  drawProjectorContacts(ctx,667,275,()=>0,{contact:()=>[333,138]},ctx,null,null,{only:first});
  return count;
 };`);
 assert.equal(run("outlines()"),4);
 assert.equal(run("p.quayPair.lamps.vote='strip';outlines()"),0);
});
test('the cockpit wire follows the timing frame and carries the dashed turn cue through the pillar',()=>{
 const run=loadWagerHeat();
 run(`startWagerLap(s);const next=wagerGate(1),paths=[],points=[];
 const ctx={beginPath(){},moveTo(){},lineTo(){},stroke(){paths.push(this.strokeStyle)}};
 world=[next];bolts=[];
 renderer.project=q=>{points.push(dist(next.pos,q)/next.scale);return {x:.5,y:.5,z:500}};
 drawProjectorContacts(ctx,800,600,()=>0,{contact:()=>[400,300]});`);
 assert.ok(run("paths.length===17&&paths.every(color=>color==='#76dfff')"));
 assert.ok(run('Math.max(...points)<1.131&&Math.max(...points)>1.129&&points.slice(1).every(d=>d>=1.005)'));
});
test('Wager no-show and gate clocks use flight time and survive reload',()=>{
 const run=loadWagerHeat();
 run("leaveFlightBroadcast();updateWagerRace(45);");
 assert.ok(run("s.gridAway===45&&radio.line===wagerTalk.distant[1]"));
 run("save();startPilot('classic');s=wagerState();updateWagerRace(20);");
 assert.ok(run("s.failure==='absent'&&s.phase==='retry'&&s.attempt===3"));
 run("dockAt(laneRoutePort('Battleship Wager'));launch();finishApproach();s=wagerState();startWagerLap(s);"+
  "s.time=29.89;cross(wagerGate(0),.2);const onTime=s.phase==='lap'&&s.passed===1&&Math.abs(s.gateStart-29.99)<.001;save();startPilot('classic');s=wagerState();");
 assert.ok(run("onTime&&Math.abs(s.gateStart-29.99)<.001"));
 run("s.time=s.gateStart+29.95;cross(wagerGate(1),.2)");
 assert.ok(run("s.failure==='expired'&&s.attempt===2&&s.passed===1"));
});
test('Hollis and Rook fly back from the first loss, restore guidance by leg and get one rematch signal',()=>{
 const run=loadWagerHeat();
 run(`startWagerLap(s);wagerLose();const turn=wagerObjective().pos.slice(),h=wagerRival(),before=h.pos.slice();
 updateWagerRace(2.1);save();startPilot('classic');s=wagerState();`);
 assert.ok(run("dist(before,wagerRival().pos)>10&&getE(flight.auto)?.wagerTurn&&wagerRematchCameraActive()"));
 run("flight.pos=turn;updateWagerRace(.1);save();startPilot('classic');s=wagerState()");
 assert.ok(run("getE(flight.auto)?.wagerGrid&&!world.some(e=>e.wagerTurn)&&!checkDocking(laneRoutePort('Battleship Wager'))"));
 run("leaveFlightBroadcast();save();startPilot('classic');s=wagerState()");
 assert.ok(run("!flight.auto&&!wagerRematchCameraActive()&&s.regrid.manual"));
 run(`flight.pos=wagerGrid();wagerRival().pos=hollisGrid();for(let i=0;i<1600&&s.phase==='retry';i++){updateRadio(.1);updateWagerRace(.1)}
 const linedUp=s.phase==='countdown'&&!s.regrid&&!wagerGridCameraActive();
 updateWagerRace(3.1);cross(wagerGate(0),.1);`);
 assert.ok(run("linedUp&&s.attempt===3&&s.failure==='rematchEarly'&&wagerObjective().wagerShip"));
});
test('Hollis calls a pair of range pilots from the firing mark and recalls surviving ships when the heat ends',()=>{
 const run=loadWagerHeat();run(`startWagerLap(s);s.passed=19;s.rivalPassed=19;s.rangeChecks={16:true,18:true};
 s.passed=20;updateFoundersBatteries(s,wagerRival());const wing=()=>world.filter(e=>e.wagerWing);
 const fix=wagerSurveyPosition([-8632,300,-12570]),rightEntry=dist(wing()[0].pos,fix)<.001;
 const e=wing()[0];e.health-=12;const hull=e.health;flyWagerWing(e,.5);const moved=dist(e.pos,fix)>100;
 hurt(wing()[1],1e5,1e5,'laser',false);world=world.filter(e=>!e.dead);save();startPilot('classic');s=wagerState();`);
 assert.ok(run("rightEntry&&moved&&wing().length===1&&isHostile(wing()[0])&&wing()[0].health===hull"));
 run("wagerLose();const pilot=wing()[0],port=laneRoutePort('Battleship Wager'),before=dist(pilot.pos,port.pos);flyWagerWing(pilot,1)");
 assert.ok(run("isFriendly(pilot)&&dist(pilot.pos,port.pos)<before"));
 run("stageWagerGrid();startWagerLap(s);s.rivalPassed=11;updateFoundersBatteries(s,wagerRival());const gunsOnly=s.rangeLive&&wing().length===1;"+
  "s.passed=13;updateFoundersBatteries(s,wagerRival());");
 assert.ok(run("gunsOnly&&wing().filter(isHostile).length===2&&wing().filter(isFriendly).length===1"));
});
test('losing the rematch closes the entry and restores the signed flight deck and launch stores after reload',()=>{
 const run=loadWagerHeat();
 run(`const initial=s.entry.stores,crew=s.entry.wrecks.slice();s.attempt=2;startWagerLap(s);p.bots=0;p.cm=0;p.wagerRangeWrecks=['founders-1'];
 wagerLose();const closing=s.closed.calls.slice();for(let i=0;i<1200&&mode!=='dead';i++){updateRadio(.1);updateWagerRace(.1)}
 const failed=s.closed.failed&&s.closed.heard.join()===closing.join();startPilot('classic');const retry=mode==='dead'&&ui.innerHTML.includes('Wager flight deck');respawn();`);
 assert.ok(run("failed&&retry&&p.port==='Battleship Wager'&&mode==='station'&&p.bots===initial.bots&&p.cm===initial.cm&&p.wagerRangeWrecks.join()===crew.join()"));
 run("launch();finishApproach();s=wagerState()");
 assert.ok(run("s.phase==='grid'&&s.attempt===1&&getE(flight.auto)?.wagerGrid&&s.gallery&&!s.closed"));
});

test('a missed Wager return restores the winning crossing, with the crew, position and earned time intact',()=>{
 const run=loadWagerHeat();
 run(`startWagerLap(s);s.passed=21;s.rivalPassed=20;s.rangeLive=true;s.time=71;s.gateStart=68;callWagerWing(s,20);
 cross(wagerGate(21),.1);const elapsed=s.finish,location=flight.pos.slice(),winHull=p.hull;
 const hostileCalls=s.payout.calls.includes('rangeOff')&&s.payout.calls.includes('finishWhistle');
 const port=laneRoutePort('Battleship Wager');maneuver('dock',port);const held=flight.berthQueued&&flight.autoMode==='goto';
 manualFlight();const released=!flight.berthQueued;
 for(let i=0;i<1200&&mode!=='dead';i++){updateRadio(.25);updateWagerRace(.25)}
 const closed=mode==='dead'&&s.payout.failed&&s.payout.heard.includes('deckOpen')&&s.payout.heard.includes('berthReminder');
 startPilot('classic');const savedLoss=mode==='dead'&&ui.innerHTML.includes('finish line');
 p.hull=1;respawn();s=wagerState();`);
 assert.ok(run('hostileCalls&&held&&released&&closed&&savedLoss'));
 assert.ok(run("mode==='flight'&&s.phase==='won'&&s.finish===elapsed&&s.passed===22&&dist(flight.pos,location)<.001&&p.hull===winHull&&!s.payout.failed&&!s.payout.checkpoint.race.payout"));
});

test('Wager scoring requires a forward crossing inside the octagonal frame in gate order',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,wagerRevision:1,step:1,n:0,system:'Dublin'}});spawnLocal();enterFlight();
 const s=wagerState(),gate=wagerGate(0),b=V.basis(gate.yaw,gate.pitch),line=(n,side)=>V.add(gate.pos,V.add(V.mul(gate.gateAxis,n),V.mul(b[0],side)));
 s.phase='lap';s.previous=line(10,0);flight.pos=line(-10,0);updateWagerRace(.1);`);
 assert.equal(run('s.passed'),0);
 run('s.previous=line(-250,120);flight.pos=line(250,120);updateWagerRace(.1)');assert.equal(run('s.passed'),0);
 run('s.previous=line(-250,0);flight.pos=line(250,0);updateWagerRace(.1)');assert.equal(run('s.passed'),1);
 run('s.previous=line(-250,0);updateWagerRace(.1)');assert.equal(run('s.passed'),1);
 assert.equal(run('world.filter(e=>e.wagerGate!==undefined).length'),22);
});

test('Wager race awards the rival a real finish, offers a rematch and preserves destroyed range platforms',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,step:1,n:0,wagerRevision:1,system:'Dublin'}});spawnLocal();enterFlight();
 const turret=world.find(e=>e.wagerPlatform!==undefined);hurt(turret,5000);let s=wagerState();s.phase='lap';s.rivalPassed=21;wagerRival().pos=V.add(wagerGate(21).pos,V.mul(V.basis(wagerGate(21).yaw,wagerGate(21).pitch)[0],31));updateWagerRace(.2);`);
 assert.equal(run("s.phase==='retry'&&s.attempt===2&&!p.hollisTime"),true);
 run("flight.pos=wagerGrid();updateWagerRace(2);updateWagerRace(11);wagerWeaponDischarge()");
 assert.equal(run("s.phase==='retry'&&s.attempt===3"),true);
 run("mountViewer=()=>{};dockAt(laneRoutePort('Battleship Wager'));spawnLocal();");
 assert.equal(run("wagerState().attempt"),1);assert.equal(run("world.some(e=>e.wagerPlatform===turret.wagerPlatform)"),false);
});

test('older wager pilots keep their gate count, defeated mine attackers and survey hull when loading',()=>{
 for(const old of [0,1,2]){
  const run=game(true);run(`const old=newPilot('classic');Object.assign(old,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,step:${old},n:2,system:'Dublin',escortState:{health:60}}});
   localStorage.getItem=k=>k===slotKey('classic')?JSON.stringify(old):null;startPilot('classic');`);
  assert.equal(run('p.mission.step'),[1,3,5][old]);
  if(old===0){assert.equal(run('wagerState().passed'),8);assert.ok(run('dist(flight.pos,wagerGate(8).pos)')<500)}
  if(old===1){assert.equal(run('bellFoes().length'),4);assert.equal(run('bellState().phase'),'battle')}
  if(old===2){assert.equal(run("bellShip('quill').health"),380);assert.equal(run('p.quillAgreed'),true)}
 }
});

test('Bellwether station damage and cleared mining charges survive reload and a destroyed station restarts its defense',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,step:3,n:0,wagerRevision:1,system:'Dublin'}});
 spawnLocal();enterFlight();setBellPhase('battle');
 const hauler=world.find(e=>e.kind==='traffic'&&!e.mission);if(queueNpcBerth(hauler,bellPort()))throw Error('Civilian admitted during the defense');
 hitBellStation(bellPort(),350,350,'explosive',false);
 const previous=bellPort().health,charge=world.find(e=>e.bellCharge);detonateBellCharge(charge);
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);`);
 assert.ok(run('previous<1800&&previous>0&&bellPort().health===previous'));
 assert.equal(run('world.some(e=>e.bellCharge&&e.chargeId===charge.chargeId)'),false);
 run("hurt(bellShip('battle-0'),1e5);const kills=p.kills;hitBellStation(bellPort(),1e5,1e5,'explosive',false)");
 assert.equal(run('bellFoes().length'),6);assert.equal(run('bellPort().health'),1800);
 run("hurt(bellShip('battle-0'),1e5)");assert.equal(run('p.kills'),run('kills'));
});

test('the Directorate battery traverses onto the closed freight lock and damages the defended station',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',mission:{source:'story',index:5,step:3,n:0,wagerRevision:1,system:'Dublin'}});
  spawnLocal();enterFlight();setBellPhase('battle');const mine=bellPort(),frame=berthFrame(mine),gunboat=bellFoes().find(e=>e.gunboat);
  world=[mine,gunboat];const initial=mine.shield+mine.health,apply=applyProjectileImpact;let shutterHits=0;
  applyProjectileImpact=(bolt,hit)=>{
   if(hit.entity===mine&&bolt.source===gunboat.id){
    const off=V.sub(hit.point,frame.mouth),depth=V.dot(off,frame.axis);
    if(depth<0&&depth>-8&&Math.abs(V.dot(off,frame.basis[0]))<30&&Math.abs(V.dot(off,frame.basis[1]))<12)shutterHits++;
   }
   apply(bolt,hit);
  };
  for(let i=0;i<720&&shutterHits<2;i++)updateFlight(1/60);`);
 assert.ok(run("shutterHits>=2&&mine.shield+mine.health<initial&&shutterOpening(mine)===0"));
});

test('the Bellwether meeting opens on landing, waits for evidence and resumes the same line after a reload',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,havenStone:{evidence:'ticket'},mission:{source:'story',index:5,step:4,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);mountViewer=()=>{};
  spawnLocal();enterFlight();dockAt(bellPort());`);
 assert.equal(run("lastPortTab==='bell'&&bellRoom()==='mine'"),true);
 run("for(let i=0;i<6;i++)updateBellMeeting(15);save();startPilot('classic');updateBellMeeting(60)");
 assert.ok(run("lastPortTab==='bell'&&bellLines('mine')[p.mission.bellLine]==='stop'"));
 run("bellRoomAction('receipt');for(let i=0;i<6;i++)updateBellMeeting(15)");
 assert.ok(run("p.quillProof==='receipt'&&p.quillAgreed&&lastPortTab==='concourse'&&bellLeg()==='convoy'"));
});
test('Rook remembers the route and the proof independently after Quill agrees to leave',()=>{
 const run=loadWagerHeat();
 run(`const paper={bellStation:true,oreChart:[1],oreApproach:'outer'};
 const note=()=>notebookNote(paper);p.quillProof='print';`);
 assert.ok(run("note().includes('Five cold rings')&&!note().includes('third line')"));
 run("p.quillAgreed=true;save();startPilot('classic')");
 assert.ok(run("note().includes('third line')&&!note().includes('lift receipt')"));
 run("p.quillProof='receipt';paper.oreApproach='survey'");
 assert.ok(run("note().includes('lift receipt')&&note().includes('Three broken coils')&&!note().includes('third line')"));
});
test('the convoy receiver keeps flight order and live hull readings through losses and reload',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();const roster=()=>bandContacts('Convoy').map(e=>e.bellRole).join(',');
  let q=bellShip('quill');q.health=411;q.shield=15;focusId=q.id;`);
 assert.equal(run('roster()'),'quill,pike0,pike1,pike2');
 assert.match(run('sensorReadout()'),/Convoy transport.*SHIELD 15.*HULL 44%/);
 assert.match(run('reliefTelemetry()'),/44% · 3\/3 escorts/);
 assert.match(run("consoleMarkup('Nav')"),/Convoy roster/);
 run(`const gone=bellShip('pike1');gone.dead=true;bellLoss(gone,true);
  save();startPilot('classic');q=bellShip('quill');focusId=q.id;`);
 assert.equal(run('roster()'),'quill,pike0,pike2');
 assert.equal(run("contactClass(bellShip('pike2'))"),'Escort · Three');
 assert.match(run('reliefTelemetry()'),/44% · 2\/3 escorts/);
 run("q.driveOut=true");
 assert.match(run('convoyReading(q)'),/Drive out · 44%/);
 assert.match(run('sensorReadout()'),/Transport · drive out/);
 run("q.docked=true");
 assert.equal(run('roster()'),'pike0,pike2');
 assert.equal(run('convoyFormation(q)'),false);
 run('p.mission=null');
 assert.ok(run("!receiverBands().includes('Convoy')&&!roster()"));
});

test('during the escort, R can peel off a close interceptor while N retains the distant objective',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  spawnLocal();enterFlight();setBellPhase('ambush');
  const gunboat=bellShip('ambush-gun'),far=bellShip('ambush-2'),near=bellShip('ambush-1');
  for(const e of bellFoes()){e.cloak=0;e.pos=V.add(flight.pos,[0,0,2200])}
  near.pos=V.add(flight.pos,[55,0,0]);objectiveId=gunboat.id;findTarget(true);`);
 assert.ok(run('target()===gunboat'));
 run('gunboat.dead=true;objectiveId=far.id;findTarget(true)');
 assert.ok(run('target()===near&&obj()===far'));
 run('missionTarget()');
 assert.ok(run('target()===far'));
});

test('the surveyed convoy waits for Quill’s call and 500 metre rendezvous, then reveals the gunboat at the ambush fix',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();let q=bellShip('quill'),s=bellState();radio=null;
  flight.pos=V.add(q.pos,[450,0,0]);updateBell(8.9);`);
 assert.ok(run("s.surveyConvoy&&!s.heard.includes('rendezvous')&&bellFoes().length===6&&bellFoes().every(e=>!sensorVisible(e)&&!isHostile(e))"));
 run("updateBell(.11);updateBell(.02);updateRadio(3);updateBell(3);save();startPilot('classic');q=bellShip('quill');s=bellState();updateBell(.02)");
 assert.ok(run("s.phase==='start'&&radio.line===bellTalk.rendezvous[1]&&dist(q.pos,bellRallyPoint())<1"));
 run("flight.pos=V.add(q.pos,[502,0,0]);updateRadio(12);updateBell(12)");
 assert.equal(run("s.phase"),'start');
 run("flight.pos=V.add(q.pos,[498,0,0]);updateBell(.02);moveBell(bellShip('pike1'),.1);const fix=bellConvoyFix(s)");
 assert.ok(run("s.phase==='run'&&s.heard.indexOf('oil')<s.heard.indexOf('phase')&&bellShip('pike1').slotLeader===q.id&&dist(obj().pos,fix)<1"));
 run("flight.pos=V.add(fix,[1510,0,0]);updateBell(.1);const outside=s.phase;flight.pos=V.add(fix,[1490,0,0]);updateBell(.1);const hidden=bellFoes().every(e=>!sensorVisible(e));updateBell(2);for(const e of bellFoes())moveBell(e,.01)");
 assert.ok(run("outside==='run'&&s.phase==='ambush'&&hidden&&bellFoes().filter(sensorVisible).length===4&&dist(bellShip('ambush-gun').pos,V.add(fix,[0,125,0]))<2"));
 run("updateBell(5);for(const e of bellFoes())moveBell(e,.01);const before=q.pos.slice();moveBell(q,1)");
 assert.ok(run("bellFoes().filter(sensorVisible).length===6&&q.driveOut&&Math.abs(dist(q.pos,before)-50)<.01"));
 // Load the transition's own autosave, without taking another manual save.
 run("startPilot('classic');s=bellState()");
 assert.ok(run("s.phase==='ambush'&&s.heard.includes('siege')&&p.mission.bellCalls.slice(-2).join(',')==='siege,screen'"));
 run(`s.heard=s.heard.filter(k=>!['siege','screen'].includes(k));
  p.mission.bellCalls=p.mission.bellCalls.slice(0,-2);
  save();startPilot('classic');save();startPilot('classic');`);
 assert.equal(run("p.mission.bellCalls.filter(k=>['siege','screen'].includes(k)).join(',')"),'siege,screen');
});

test('Quill’s ambush keeps the cover wing on the transport and calls the surviving enemy force',()=>{
 for(const gunFirst of [true,false]){
  const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
   spawnLocal();enterFlight();setBellPhase('ambush');updateBell(7);
   const s=bellState(),transport=bellShip('quill'),pike=bellShip('pike0'),cover=bellShip('pike1');
   const gunboat=bellShip('ambush-gun'),guard=bellShip('ambush-0'),fighters=bellFoes().filter(e=>!e.gunboat);
   for(const e of bellFoes())moveBell(e,.01);
   transport.pos=[5000,0,0];pike.pos=cover.pos=[5000,0,40];gunboat.pos=[6400,0,0];
   for(const e of fighters)e.pos=[6450,0,50];const assigned=bellOpponent(pike)===gunboat&&!bellOpponent(cover);
   guard.pos=[5600,0,300];moveBell(guard,.1);const guarding=guard.slotLeader===gunboat.id;
   fighters[1].pos=[5200,0,0];const covering=bellOpponent(cover)===fighters[1];
   cover.pos=[5900,0,0];moveBell(cover,.1);const returned=cover.slotLeader===transport.id;`);
  assert.ok(run('assigned&&guarding&&covering&&returned'));
  if(gunFirst){
   run("hurt(gunboat,1e6);updateBell(.1);const before=transport.pos.slice();moveBell(transport,.1)");
   assert.ok(run("s.heard.includes('fightersLeft')&&s.pump&&!transport.driveOut&&dist(before,transport.pos)>4.9"));
   run("for(const e of fighters)hurt(e,1e6);updateBell(.1)");
  }else{
   run("for(const e of fighters)hurt(e,1e6);updateBell(.1)");
   assert.ok(run("s.phase==='ambush'&&s.heard.includes('gunLeft')&&!s.pump&&transport.driveOut"));
   run("hurt(gunboat,1e6);updateBell(.1)");
   assert.ok(run("s.heard.includes('pumpClear')&&!s.heard.includes('fightersLeft')"));
  }
  assert.equal(run('s.phase'),'ambush');
  run("for(let i=0;i<120&&s.phase==='ambush';i++){updateRadio(1);updateBell(1)}");
  assert.equal(run('s.phase'),'approach');
 }
});

test('the first interception and delayed helm report use the original ambush wing and survive a reload',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
 const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 spawnLocal();enterFlight();setBellPhase('run');flight.pos=bellConvoyFix(bellState());updateBell(.01);updateBell(7);for(const e of bellFoes())moveBell(e,.01);
 let s=bellState();for(const role of ['ambush-4','ambush-3','ambush-0'])hurt(bellShip(role),1e6);
 const early=s.driveReportAt;hurt(bellShip('ambush-1'),1e6);hurt(bellShip('ambush-2'),1e6);updateBell(1.75);
 save();startPilot('classic');s=bellState();updateBell(.24);
 const waiting=!s.heard.includes('driveReport');updateBell(.02);`);
 assert.ok(run("!early&&waiting&&s.heard.filter(k=>k==='driveReport').length===1&&s.heard.filter(k=>k==='firstInterceptor').length===1"));
 run("hurt(bellShip('quill'),1e6);updateBell(.1)");
 assert.ok(run("!s.heard.includes('driveReport')&&!s.heard.includes('firstInterceptor')&&s.driveReportAt==null"));
});

test('Greyhaven assigns the lane after Quill speaks and preserves both reflection delays across save and landing approach',()=>{
 for(const pikeAlive of [true,false]){
  const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Leeds',greyhavenSurvey:1,mission:{source:'story',index:5,step:6,n:0,wagerRevision:4,bellTether:true,system:'Leeds',lostWatch:${pikeAlive?'[]':'[0]'}}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();let s=bellState();flight.pos=V.add(bellShip('quill').pos,[100,0,0]);radio=null;
  const firstMarker=obj()===bellShip('quill'),calls=[],originalSay=bellSay;
  bellSay=k=>{calls.push(k);originalSay(k)};
  function tick(dt){updateRadio(dt);if(bellLeg())updateBell(dt);else speakBell(dt)}
  for(let i=0;i<60&&!s.laneOrdered;i++)tick(.5);
  const ordered=obj()===bellLane(),firstWait=s.reflection.wait;
  tick(4);save();startPilot('classic');s=bellState();tick(7.99);
  const waiting=!s.heard.includes('firstLetter');tick(.02);
  for(let i=0;i<90&&s.completedCall!=='firstLetter';i++)tick(.25);
  const secondWait=s.reflection.wait;exitBellLane(bellLane());tick(9.99);
  const silent=!s.heard.includes('lastLetter');tick(.02);
  for(let i=0;i<60&&!calls.includes('lastLetter');i++)tick(.5);`);
  assert.ok(run("firstMarker&&ordered&&firstWait===12&&waiting&&secondWait===10&&silent&&calls.includes('lastLetter')"));
  assert.equal(run("calls.filter(k=>['countHome','home','takeWing'].includes(k)).join()"),pikeAlive?'countHome,home,takeWing':'home');
 }
});

test('Greyhaven keeps the escort’s lane exit independent of the pilot, pays on landing and remembers the departing ships',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:5,system:'Leeds',greyhavenSurvey:1,mission:{source:'story',index:5,step:6,n:0,wagerRevision:4,bellTether:true,system:'Leeds',lostWatch:[1]}});
 const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 spawnLocal();enterFlight();let s=bellState(),entry=bellLane();s.laneOrdered=true;
 boardBellLane(entry);for(const e of [bellShip('quill'),bellShip('pike0'),bellShip('pike2')]){
  e.pos=V.add(entry.pos,[0,10,0]);
  for(let i=0;i<100&&!e.npcLane;i++)moveBell(e,.05);
  if(!e.npcLane)throw Error(e.name+' never lined up with the relay');
 }
 exitBellLane(entry);save();startPilot('classic');s=p.mission.bellFlight;
 const arrival=resolveEscortLane(s.arrivalRelay);
 const playerClear=step().bellRoom==='home'&&obj().name==='Leeds'&&!s.releaseCalled&&!bellShip('pike1');
 const leader=bellShip('pike0'),riding=leader.npcLane.exit===arrival.id;
 moveBell(leader,leader.npcLane.duration);moveBell(leader,.1);
 const channel=p.mission.bellCalls.slice();moveBell(bellShip('quill'),300);moveBell(bellShip('pike2'),300);
 for(let i=0;i<100&&!s.homeOrders;i++){updateRadio(.5);speakBell(.5)}
 for(const role of ['pike0','pike2']){
  const e=bellShip(role);for(let i=0;i<400&&!e.npcLane;i++)moveBell(e,.1);
  if(getE(e.npcLane.exit)!==getE(arrival.gridRings[0]))throw Error('Escort entered the wrong outbound relay');
  moveBell(e,e.npcLane.duration);moveBell(e,300);
 }
 save();startPilot('classic');const returned=!bellShip('pike0')&&!bellShip('pike2')&&!!bellShip('quill');
 const port=laneRoutePort('Leeds'),credits=p.credits;dockAt(port);save();startPilot('classic');dockAt(laneRoutePort('Leeds'));
 const delivered=p.credits-credits,home=bellRoom()==='home';showBellRoom();
 for(let i=0;i<40&&bellRoom();i++)bellRoomAction('next');`);
 assert.ok(run("playerClear&&riding&&channel.includes('watchRelease')&&channel.indexOf('pad')>channel.indexOf('watchRelease')&&returned"));
 assert.ok(run("delivered===7000&&p.credits===credits+7000&&home&&p.quillReturned&&p.mineWatchLost.join()==='1'"));
});

test('the Long Measure landing card keeps escort names and losses separate from the shift roll',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  spawnLocal();enterFlight();`);
 assert.ok(run("bellShip('pike1').name==='Ned Carrow · Two'&&bellShip('pike2').name==='Dinah Holt · Three'"));
 assert.match(run('bellLandingCard()'),/Escort roll · 3\/3/);
 run("p.mission.lostWatch=[2]");
 assert.match(run("bellLossCaption('lostWing')"),/Dinah Holt/);
 run("p.mission.lostWatch.push(0)");
 assert.doesNotMatch(run("bellLossCaption('lostPike')"),/Dinah Holt/);
 assert.match(run("bellLossCaption('losses')"),/Orla Pike · Dinah Holt/);
 run("p.mineWatchLost=[2,0];p.quillReturned=true;p.mission=null");
 assert.match(run('bellLandingCard()'),/Landing card · 1\/3.*Orla Pike · Lost on escort.*Ned Carrow · Reached Greyhaven.*Dinah Holt · Lost on escort/);
 assert.doesNotMatch(run('bellLandingCard()'),/Bea North/);
 run("p.mineWatchLost=[]");
 assert.doesNotMatch(run('bellLandingCard()'),/Lost on escort/);
});

test('losing Quill after lane release restores the Greyhaven entry roster and loadout on retry',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:5,system:'Leeds',greyhavenSurvey:1,credits:3250,mission:{source:'story',index:5,step:6,n:0,wagerRevision:4,bellTether:true,system:'Leeds',lostWatch:[2]}});
 const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 spawnLocal();enterFlight();boardBellLane(bellLane());exitBellLane(bellLane());
 p.credits+=200;hurt(bellShip('quill'),1e6);startPilot('classic');
 const failed=mode==='dead'&&p.mission.bellFlight.transportLost;respawn();`);
 assert.ok(run("failed&&mode==='flight'&&p.credits===3250&&p.mission.step===6&&bellShip('quill')&&!bellShip('pike2')&&dist(flight.pos,laneRoutePort('hole:Dublin').pos)<230"));
});

test('Quill’s repairs use surviving hulls, rearm after the departure call and persist across a reload',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();setBellPhase('ambush');updateBell(7);
  let q=bellShip('quill'),s=bellState();q.health=280;updateBell(.02);const patched=q.health;
  q.health=265;updateBell(.02);save();startPilot('classic');q=bellShip('quill');s=bellState();updateBell(.02);
  const held=q.health;bellShip('pike0').health=22;
  for(const e of bellFoes()){moveBell(e,.01);hurt(e,1e6)}updateBell(.01);
  const waiting=s.phase==='ambush'&&q.health===265;
  for(let i=0;i<140&&s.phase==='ambush';i++){updateRadio(1);updateBell(1)}
  const regroup=[q.health,bellShip('pike0').health];q.health=250;updateBell(.02);const secondPatch=q.health;
  setBellPhase('screen');hurt(bellShip('pike2'),1e6);updateBell(6.1);buildBell();
  for(const e of bellFoes())hurt(e,1e6);
  q.health=305;bellShip('pike1').health=35;updateBell(.1);updateBell(2.01);
  const clear=[q.health,bellShip('pike0').health,bellShip('pike1').health];
  save();startPilot('classic');retryBellWindow();`);
 assert.ok(run('patched===707.5&&held===265&&waiting'));
 assert.equal(run('regroup.join()'),'950,172');assert.equal(run('secondPatch'),677.5);
 assert.equal(run('clear.join()'),'685,200,95');
 assert.ok(run("bellShip('quill').health===685&&!bellShip('pike2')&&p.mission.lostWatch.includes(2)&&bellState().heard.includes('lostThree')"));
});

test('the three hole interceptors arrive three seconds apart, including after a reload between arrivals',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();setBellPhase('ambush');updateBell(7);
  for(const e of bellFoes()){moveBell(e,.01);hurt(e,1e5)}updateBell(.05);
  for(let i=0;i<120&&bellState().phase==='ambush';i++){updateRadio(1);updateBell(1)}
  const hole=bellHole(),origin=hole.pos.slice();flight.pos=V.add(origin,[3250,0,0]);updateBell(.05);
  const outside=bellState().phase;flight.pos=V.add(origin,[3150,0,0]);updateBell(.05);
  const first=bellShip('screen-0').pos.slice();hurt(bellShip('screen-0'),1e5);updateBell(1.25);save();startPilot('classic');
  let s=bellState();const between=s.phase==='screen'&&!bellFoes().length;updateBell(1.76);
  const second=bellShip('screen-1').pos.slice();hurt(bellShip('screen-1'),1e5);updateBell(3.01);
  const third=bellShip('screen-2').pos.slice();hurt(bellShip('screen-2'),1e5);updateBell(.05);updateBell(2.01);
  const open=bellCrossing(bellHole()),track=dist(origin,bellSurveyPoint(3756,0,-21246));
  const wing=bellShip('pike1');wing.health=96;wing.shield=12;bellShip('quill').health=770;
  finishBellLeg();p.system='Leeds';p.mission.system='Leeds';spawnLocal();`);
 assert.ok(run("outside==='approach'&&between&&open&&track<.001"));
 assert.ok(run("[first,second,third].every((pos,i)=>dist(pos,V.add(origin,[[229,100,226],[47,200,-230],[-280,-150,119]][i]))<.001)"));
 assert.ok(run("bellShip('pike1').health===96&&bellShip('pike1').shield===12&&bellShip('quill').health===770"));
});

test('Pike checks the flight before giving orders and Quill reports a clear course after a fast rescue',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  spawnLocal();enterFlight();setBellPhase('ambush');updateBell(7);
  const s=bellState(),call=(...lines)=>{radio=null;delete s.onAir;p.mission.bellCalls=lines;speakBell();return s.onAir};
  for(const e of bellFoes())moveBell(e,.01);
  hurt(bellShip('pike2'),1e6);`);
 assert.equal(run("call('splitGuard','lostThree')"),'lostThree');
 assert.match(run('reliefTelemetry()'),/Drive offline/);
 run("hurt(bellShip('ambush-gun'),1e6);updateBell(.1)");
 assert.equal(run("call('siege','screen','restart')"),'restart');
 assert.match(run('reliefTelemetry()'),/2\/3 escorts/);
 run("for(const e of bellFoes())hurt(e,1e6)");
 assert.equal(run("call('screen','restart','fightersLeft')"),'pumpClear');
});

test('an early Dock waits through Quill’s reply, survives reload and starts the crossing once',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();setBellPhase('hole');const s=bellState();
  s.windowEntry=JSON.parse(JSON.stringify(p));bellCall('window','clear');
  flight.pos=V.add(bellHole().pos,[0,45,0]);bellShip('quill').pos=V.add(flight.pos,[50,0,0]);
  transitStart(bellHole());`);
 assert.ok(run("flight.gateQueued&&!transit&&reliefTelemetry().includes('Jump queued')"));
 assert.ok(run("!convoyFormation(bellShip('quill'))"));
 run("startPilot('classic')");
 assert.ok(run('flight.gateQueued&&!transit'));
 assert.equal(run("currentManeuver()"),'dock');
 run("focusId=bellHole().id;keyFlight('F3',{});startPilot('classic')");
 assert.ok(run("!flight.gateQueued&&currentManeuver()!=='dock'"));
 run("transitStart(bellHole());maneuver('goto',bellShip('quill'));startPilot('classic')");
 assert.ok(run("!flight.gateQueued&&currentManeuver()!=='dock'"));
 run("transitStart(bellHole());manualFlight();startPilot('classic')");
 assert.ok(run('!flight.gateQueued&&!transit'));
 run("transitStart(bellHole());startPilot('classic')");
 assert.ok(run('flight.gateQueued&&!transit'));
 run(`for(let i=0;i<600&&!transit;i++){updateRadio(.1);updateBell(.1)}`);
 assert.ok(run("transit?.e===bellHole()&&!flight.gateQueued&&bellState().completedCall==='joined'"));
});

test('Quill’s passage warnings follow the hole radii, survive reload and offer the cleared-screen retry',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();hurt(bellShip('pike1'),1e5);const setRange=n=>flight.pos=V.add(bellHole().pos,[n,0,0]);
  setBellPhase('ambush');updateBell(7);for(const e of bellFoes()){moveBell(e,.01);hurt(e,1e5)}updateBell(.1);
  setRange(2400);setBellPhase('screen');for(const delay of [.02,3,3]){updateBell(delay);for(const e of bellFoes())hurt(e,1e5)}
  updateBell(.01);updateBell(2.01);let s=bellState();const entryKills=p.kills,entryHull=p.hull;
  const tick=n=>{for(let i=0;i<Math.round(n*10);i++){updateRadio(.1);updateBell(.1)}};
  for(let i=0;i<600&&!s.windowOrdered;i++)tick(.1);
  tick(19.5);const early=!!s.warnedWindow;tick(.6);
  setRange(2000);tick(40);save();startPilot('classic');s=bellState();`);
 assert.ok(run("s.warnedWindow&&!early&&s.heard.includes('closing')&&!s.missedWindow&&s.windowTime<1"));
 run("setRange(2400);tick(23);setRange(999);tick(.1);setRange(3500);tick(42)");
 assert.ok(run("s.joinedWindow&&!s.missedWindow&&bellCrossing(bellHole())"));
 run(`retryBellWindow();s=bellState();setRange(2800);tick(80);
  const denied=s.missedWindow&&holdBell(bellHole());startPilot('classic');`);
 assert.ok(run("denied&&mode==='dead'&&p.mission.bellFlight.windowLost"));
 run("respawn();s=bellState()");
 assert.ok(run("mode==='flight'&&s.phase==='hole'&&!s.missedWindow&&!s.warnedWindow&&p.kills===entryKills&&p.hull===entryHull&&!bellShip('pike1')&&!bellFoes().length"));
});
test('convoy separation uses the outbound and picket radii and releases the pilot to attack the gunboat',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  spawnLocal();enterFlight();const s=bellState(),offset=n=>flight.pos=V.add(bellShip('quill').pos,[n,0,0]);
  setBellPhase('run');offset(4999);updateBellSeparation(s);const together=!s.separated;
  offset(5001);updateBellSeparation(s);const outside=s.separated&&bellOrders()[0].includes('Long Measure');
  offset(4980);updateBellSeparation(s);const returned=!s.separated&&!p.mission.bellCalls.includes('returnToWing');
  setBellPhase('ambush');s.time=7;offset(5500);updateBellSeparation(s);const free=!s.separated;
  setBellPhase('screen');offset(4001);updateBellSeparation(s);`);
 assert.ok(run("together&&outside&&returned&&free&&s.separated"));
});

test('Quill needs the gunboat cleared and his transport at the hole, and lost pilots are remembered at home',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,step:5,n:0,wagerRevision:1,system:'Dublin'}});
 spawnLocal();enterFlight();const s=bellState();s.contact=bellAmbush.slice();setBellPhase('ambush');
 hurt(bellShip('pike0'),1e5,1e5,'explosive',false);p=JSON.parse(JSON.stringify(p));spawnLocal(true);`);
 assert.equal(run("bellShip('pike0')"),undefined);assert.ok(run("bellShip('quill').driveOut"));
 run("hurt(bellShip('ambush-gun'),1e5);updateBell(.1)");assert.equal(run("bellShip('quill').driveOut"),false);
 assert.equal(run("holdBell(bellHole())"),true);
 run(`for(const foe of bellFoes())hurt(foe,1e5);updateBell(.1);setBellPhase('hole');flight.pos=V.add(bellHole().pos,[0,0,50]);`);
 assert.ok(run('holdBell(bellHole())'));
 run("bellShip('quill').pos=V.add(bellHole().pos,[250,70,60]);");
 assert.equal(run('holdBell(bellHole())'),false);assert.ok(run("bellLines('home').includes('lostPike')"));
});

test('the outer chart brings the surviving escort home and lets Quill tell the story of the letters',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Leeds',port:null,bellSurvey:true,greyhavenSurvey:1,oreApproach:'outer',
  mission:{source:'story',index:5,step:6,n:0,wagerRevision:4,system:'Leeds',lostWatch:[2,0]}});
  spawnLocal();enterFlight();const s=bellState();
  for(let i=0;i<650;i++){updateRadio(.1);updateBell(.1)}`);
 assert.ok(run('s.surveyInbound&&s.laneOrdered&&s.returnEntry&&bellShip("pike1")&&!bellShip("pike0")&&!bellShip("pike2")'));
 assert.equal(run("s.heard.join()"),'home,firstLetter,lastLetter');
});

test('Greyhaven convoy recovery uses the active lane and restores the surviving escort',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Leeds',port:null,mission:{source:'story',index:5,step:6,n:0,wagerRevision:1,system:'Leeds',lostWatch:[1]}});
 spawnLocal();enterFlight();const entrance=bellLane().pos;hurt(bellShip('quill'),1e5,1e5,'explosive',false);`);
 assert.ok(run("dist(bellShip('quill').pos,entrance)<500&&dist(flight.pos,entrance)<600"));
 assert.ok(run("bellShip('pike0')&&!bellShip('pike1')"));
});

test('Wager shipyard hulls expose model hardpoints, local dealers and separate beam emitters',()=>{
 const run=game();run(`const racer=U.ships.find(s=>s.name==='Mainspring'),sounder=U.ships.find(s=>s.name==='Sounder'),saw=U.guns.find(g=>g.name==='Parting Saw');
 const query=(system,port,stock,item)=>Regions.dealer(system,port)[stock].includes((stock==='ships'?U.ships:U.guns).indexOf(item));
 world=[];const rock=add('rock','Sample',[0,0,120],{hp:50,r:9,ore:1});fireBeam([0,0,0],[0,0,1],saw,0,[0,1,0]);const beams=[];renderBeams({beam(...seg){beams.push(seg)},glow(){}});`);
 assert.ok(run("query('Dublin','Battleship Wager','ships',racer)&&query('Leeds','Leeds','ships',sounder)&&query('Dublin','Bellwether Mine','guns',saw)"));
 assert.equal(run("query('New York','Manhattan','ships',racer)||query('New York','Manhattan','guns',saw)"),false);
 for(const ship of ['racer','sounder'])assert.ok(run(`Models.ship(${ship}.model).exhaust.length===2&&Models.ship(${ship}.model).hardpoints.length===${ship}.mounts`));
 assert.equal(run('beams.length'),4);assert.ok(run('beams[0][0][1]<0&&beams[2][0][1]>0'));
 assert.ok(run('dist(beams[1][1],beams[3][1])<1e-8&&rock.hp===50-saw.damage'));
});

test('a beam seen from the pilot seat starts ahead of the windshield while exterior cameras see it leave the muzzle',()=>{
 const run=game();
 run(`world=[];beamShots=[];bolts=[];const lance=U.guns.find(g=>g.name==='Quarry I'),muzzle=[-2.9,.5,-.8],seen=view=>{const beams=[],glows=[];
  renderBeams({cam:{eye:view},beam(...seg){beams.push(seg)},glow(...spot){glows.push(spot)}});return {beams,glows}};
  fireBeam(muzzle,[0,0,1],lance,0,[1,0,0]);const end=beamShots[0].to,seat=seen([0,.9,3]),chase=seen([0,4.7,-15.2])`);
 assert.equal(run('chase.beams.length'),1);
 // Exterior: the whole beam and both end glows.
 assert.ok(run('dist(chase.beams[0][0],muzzle)<1e-9&&dist(chase.beams[0][1],end)<1e-9&&chase.glows.length===2&&dist(chase.glows[0][0],muzzle)<1e-9'));
 // Seat: the same line and the same end, picked up 8 m out, widening in steps to full width over 12 m, with no glow beside the pilot's head.
 assert.ok(run('seat.beams.length===6&&Math.abs(dist(seat.beams[0][0],muzzle)-8)<1e-6&&dist(seat.beams.at(-1)[1],end)<1e-9'));
 assert.ok(run('seat.beams.every((seg,i)=>i===0||dist(seg[0],seat.beams[i-1][1])<1e-9)'));
 assert.ok(run('seat.beams.every(seg=>Math.abs(seg[0][0]-muzzle[0])<1e-9&&Math.abs(seg[0][1]-muzzle[1])<1e-9&&seg[1][2]>seg[0][2])'));
 assert.ok(run('seat.beams.every((seg,i)=>i===0||seg[3]>seat.beams[i-1][3])&&seat.beams[0][3]<chase.beams[0][3]*.2&&Math.abs(seat.beams.at(-1)[3]-chase.beams[0][3])<1e-9&&chase.beams[0][3]>lance.beamWidth*.8'));
 assert.ok(run('Math.abs(dist(seat.beams.at(-1)[0],muzzle)-20)<1e-6'));
 assert.ok(run('seat.glows.length===1&&dist(seat.glows[0][0],end)<1e-9'));
 // A target close ahead keeps a short beam visible and never reverses it.
 run(`beamShots=[];const near=add('rock','Close rock',[-2.9,.5,11],{hp:500,r:4});fireBeam(muzzle,[0,0,1],lance,0,[1,0,0]);const short=seen([0,.9,3]).beams,span=dist(muzzle,beamShots[0].to)`);
 assert.ok(run('span<14&&Math.abs(dist(short[0][0],muzzle)-span*.6)<1e-6&&dist(short.at(-1)[1],beamShots[0].to)<1e-9&&short.every(seg=>seg[1][2]>seg[0][2])'));
 // The tractor tether is unchanged: it still leaves the nose.
 run(`beamShots=[];const can=add('salvage','Canister',[0,0,90],{r:3});tractorEffect(can);const tethers=seen([0,.9,3]).beams,tether=tethers[0]`);
 assert.ok(run('tethers.length===1&&dist(tether[0],forwardPoint(3))<1e-9&&dist(tether[1],can.pos)<1e-9'));
});

test('ore rings reject reverse crossings and flybys, and their actual rims stop ships and shots',()=>{
 const run=game();const result=run(`(()=>{
  p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',mission:{source:'story',index:5,step:3,n:0,wagerRevision:1,system:'Dublin'}});
  spawnLocal();enterFlight();const gate=bellLane(),b=V.basis(gate.yaw,gate.pitch),local=(x,z)=>mountToWorld([x,0,z],gate.pos,b,1);
  world=[gate];flight.direction=b;const pass=(x,start,end)=>{flight.pos=local(x,end);updateBell(.1,local(x,start))};
  pass(0,45,-45);pass(51,-45,45);pass(0,-95,-5);
  const before=bellState().section,ray=x=>projectileImpact({who:'player'},local(x,-75),local(x,75));
  const rim=ray(54),open=ray(0);const cast=x=>{const pos=local(x,75),f={...flight,pos,direction:b};return transitPilotContact(gate,fittedPilotSweep(local(x,-75),pos,f))};
  const graze=cast(54),clear=cast(0);pass(0,-80,80);
  return [before,bellState().section,rim?.entity===gate,!!graze,open,clear];
 })()`);assert.deepEqual(Array.from(result),[0,1,true,true,null,null]);
});

test('Go To recovers the approach side and threads all five unpowered ore frames',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',mission:{source:'story',index:5,step:3,n:0,wagerRevision:1,system:'Dublin'}});
  spawnLocal();enterFlight();const first=bellLane();flight.pos=V.add(first.pos,V.mul(first.gateAxis,400));
  world=world.filter(e=>e.oreAid||e.bellStation||e.wagerShip);spawnClock=1e6;maneuver('goto',first);
  for(let i=0;i<1800&&bellState().phase==='start';i++)updateFlight(1/30);`);
 assert.ok(run("bellState().phase==='lamp'&&bellState().section===5&&getE(flight.auto)?.channelLamp&&flight.lastHit<0"));
});

test('the Bellwether weighhouse tracks a real ore skip with moving collision geometry',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:'Bellwether Mine',mission:{source:'story',index:5,step:4,n:0,wagerRevision:1,system:'Dublin',bellLine:4}});
  spawnLocal();const mine=bellPort(),rot=V.basis(mine.yaw,mine.pitch,mine.roll);worldClock=0;stationPage('bellWindow-hoist');
  const pose=bellHoistPose(mine,rot,1),goal=V.mix(pose.skip,pose.trolley,.33);
  const matches=V.dot(renderer.cam.basis[2],V.unit(V.sub(goal,renderer.cam.eye)))>.99999;
  const sample=mountToWorld([24,-6,0],pose.skip,rot,1),inward=V.mul(rot[0],-1);
  const ray=()=>berthSurface(mine,sample,inward,30);const solid=ray();worldClock+=12;const away=ray();
  stationPage('bell');`);
 assert.ok(run("matches&&solid&&solid.distance<24&&!away&&p.mission.bellLine===4&&lastPortTab==='bell'"));
});

test('Bellwether leaves its central docking channel and a full hoist cycle clear of stationary hardware',()=>{
 const run=game();
 run(`const frame=Landmarks.bellOreWorks(),oreShell=Landmarks.bellOreShell(),mine={pos:[0,0,0],scale:1};
 const obstruction=(start,axis,range)=>meshContact(frame,start,axis,range)||meshContact(oreShell,start,axis,range);
 const eye=[.815,.455,1.19],blocked=[];
 for(let j=0;j<200;j++){
  const pose=bellHoistPose(mine,V.basis(),1,j/200*Math.PI*2/.21);
  const wall=V.add(pose.skip,[0,-.056,0]),axis=V.unit(V.sub(wall,eye));
  if(obstruction(eye,axis,dist(eye,wall)))blocked.push(j);
 }
 // Sample the clear 51.3 m by 25.2 m rectangle at 45 cm intervals.
 for(let i=-57;i<=57;i++)for(let j=-28;j<=28;j++){
  if(obstruction([i*.005,j*.005,2],[0,0,-1],1.41))blocked.push([i,j]);
 }`);
 assert.equal(run('JSON.stringify(blocked.slice(0,4))'),'[]');
 // The WebGL vertex shader cuts rock on the positive side of the fault
 // before scaling it. Neither operation may move the surveyed mine shell.
 assert.ok(run(`(()=>{
  const fault=oreShell.rockStrata;
  if(!fault)return true;
  if(!fault.axes.every(n=>n===1))return false;
  for(let i=0;i<oreShell.p.length;i+=3)
   if(V.dot(oreShell.p.slice(i,i+3),fault.plane)>fault.depth)return false;
  return true;
 })()`));
 assert.ok(run("oreShell!==Landmarks.researchLab(true)&&[frame,oreShell,Landmarks.bellOreSkip(),Landmarks.bellTrolley()].every(m=>m.p.every(Number.isFinite)&&m.p.length===m.n.length&&m.p.length===m.c.length)"));
});

test('both Bellwether rams nest through the full stroke and each shadow follows its own load',()=>{
 const run=game();
 run(`const mine={pos:[0,0,0],scale:1},axes=V.basis(),failed=[];
 const extent=m=>{
  const heights=m.p.filter((_,i)=>i%3===1);return [Math.min(...heights),Math.max(...heights)];
 };
 const [foot,rod]=extent(Landmarks.bellOreSkip()),[lower,upper]=extent(Landmarks.bellSleeve());
 const [jack,wheel]=extent(Landmarks.bellTrolley());
 const frame=Landmarks.bellOreWorks();
 for(let j=0;j<200;j++){
  worldClock=j/200*Math.PI*2/.21;
  const parts=new Map();
  visitBellHardware(mine,{mesh(key,build,pos,size,basis,material){
   if(key==='bell-ore-docks')parts.set('shadows',material.bellSkips);
   else parts.set(key+Math.sign(pos[0]),pos);
  }},axes);
  for(const side of [-1,1]){
   const [x,y,z]=parts.get('bell-ore-skip'+side),s=parts.get('bell-sleeve'+side),t=parts.get('bell-trolley'+side);
   const i=side<0?0:2;
   if(parts.get('shadows')[i]!==z||parts.get('shadows')[i+1]!==y||s[0]!==x||s[2]!==z||
      s[1]+upper<t[1]+jack+.01||s[1]+lower>y+rod-.01||
      s[1]+lower<y+.03||s[1]+upper>t[1]-.054||y+rod>=t[1]-.054||
      y+foot<=.07||Math.abs(t[1]+wheel-.676)>1e-6)failed.push([j,side]);
   // Trace the gap under the two bottom corners to the service plates.
   for(const dx of [-.08,.08]){
    const hit=meshContact(frame,[x+dx,y+foot,z],[0,-1,0],.5);
    if(!hit||hit.distance<.07||hit.distance>.32)failed.push([j,side,dx]);
   }
  }
 }`);
 assert.equal(run('JSON.stringify(failed.slice(0,5))'),'[]');
});

test('a travelling ore skip pushes a stationary fitted hull and clears a ship beneath it',()=>{
 for(const height of [-.05,-.72]){
  const run=game();const result=run(`(()=>{
   p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',mission:{source:'story',index:5,step:4,n:0,wagerRevision:1,system:'Dublin'}});
   spawnLocal();enterFlight();const mine=bellPort(),rot=V.basis(mine.yaw,mine.pitch,mine.roll);world=[mine];
   const center=bellHoistPose(mine,rot,1,2.3).skip,start=mountToWorld([0,${height},0],center,rot,mine.scale);
   flight.pos=start.slice();flight.vel=[0,0,0];flight.direction=rot;worldClock=0;
   for(let i=0;i<180&&V.len(flight.vel)<.01;i++){worldClock+=1/60;sweepFlightSolids(flight.pos,flight.pos,1/60);}
   return [dist(start,flight.pos),V.len(flight.vel)];
  })()`);
  if(height>-.1)assert.ok(result[0]>.05&&result[1]>1);else assert.deepEqual(Array.from(result),[0,0]);
 }
});

test('Quill keeps his launch reservation, position and shutter travel across a docked save',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:'Bellwether Mine',quillAgreed:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:1,system:'Dublin'}});
  mountViewer=()=>{};spawnLocal();mode='station';stationPage('bellWindow-berth');
  let mine=bellPort(),q=bellShip('quill');const b=berthFrame(mine),start=q.pos.slice();
  updatePortDeparture(.05);updatePortDeparture(shutterTravelTime*.45);
  const opening=shutterOpening(mine),age=q.npcPort.age,position=q.pos.slice();
  const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);save();startPilot('classic');
  mine=bellPort();q=bellShip('quill');const restored=shutterOpening(mine);
  if(dist(position,q.pos)>1e-7||Math.abs(age-q.npcPort.age)>1e-7)throw Error('Freight launch restarted');
  launch();const waiting=!!flight.portRequest&&!flight.sequence;
  for(let i=0;i<250&&mode==='station';i++)updatePortDeparture(.05);
  if(!flight.sequence)throw Error('Pilot never received clearance');
  for(let i=0;i<250&&mode==='approach';i++)approachFrame(.05);
  q=bellShip('quill');`);
 assert.ok(run("opening>.1&&opening<.9&&Math.abs(opening-restored)<1e-7&&dist(start,b.inside)<1e-7&&waiting"));
 assert.ok(run("mode==='flight'&&bellLeg()==='convoy'&&q.health===950&&!q.npcPort&&dist(q.pos,flight.pos)>100&&world.filter(e=>e.bellRole==='quill').length===1"));
});

test('the Bellwether ore frames lead the pilot through open space before the Directorate demands Quill',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,wagerRevision:1,step:3,n:0,system:'Dublin'}});spawnLocal();enterFlight();const s=bellState();
 const frames=world.filter(e=>e.oreFrame!==undefined);for(const f of frames){flight.pos=V.add(f.pos,V.mul(f.gateAxis,50));updateBell(.1,V.sub(f.pos,V.mul(f.gateAxis,50)))};`);
 assert.equal(run("frames.length===5&&frames.every(e=>!e.mate&&e.kind==='waypoint')&&!transit"),true);
 assert.equal(run('s.phase'),'lamp');
 run("flight.pos=bellLamp.slice();updateBell(.1);flight.pos=V.add(bellPosition,[0,0,2500]);updateBell(1)");
 assert.equal(run("s.phase==='challenge'&&bellFoes().length===6&&bellFoes().every(e=>!isHostile(e))"),true);
 run("const gunboat=bellFoes().find(e=>e.gunboat);hurt(gunboat,30,30,'plasma',true)");
 assert.equal(run("s.phase==='battle'&&isHostile(gunboat)&&gunboat.shield<42"),true);
});

test('Hollis plots both approaches to the same mine and a pilot can skip the broken coils',()=>{
 for(const route of ['survey','outer']){
  const run=loadWagerHeat();
  run(`p.mission.wagerRevision=4;s.phase='won';dockAt(laneRoutePort('Battleship Wager'));
   while(wagerLines('winner')[p.mission.wagerLine]!=='fix')wagerRoomAction('next');`);
  if(route==='outer')run("wagerRoomAction('chartRoute')");
  run(`while(wagerRoom())wagerRoomAction('next');startPilot('classic');launch();finishApproach();
   const wager=laneRoutePort('Battleship Wager'),mine=bellPort(),fix=world.find(e=>e.oreEntry);
   const spars=world.filter(e=>e.sparIndex!==undefined);
   const miles=dist(wager.pos,mine.pos),fixDistance=dist(wager.pos,fix.pos);
   const loggedFixes=p.notebook[hollisChartKey].oreChart,goal=bellObjective();`);
  assert.equal(run('p.oreApproach'),route);
  assert.ok(run('miles>13575&&miles<13590&&fixDistance>5830&&fixDistance<5840&&spars.length===3'));
  assert.ok(run("new Set(spars.map(e=>e.yaw)).size===3&&spars.every(e=>navigationFrameMesh(e)===Landmarks.brokenOreCoil())"));
  assert.ok(run(`spars.every(e=>{
   const basis=V.basis(e.yaw,e.pitch,e.roll);
   const ray=a=>transitFrameContact(e,mountToWorld([Math.sin(a)*1.87,Math.cos(a)*1.87,-3],e.pos,basis,e.scale),basis[2],e.scale*6);
   return !!ray(Math.PI)&&!ray(7*Math.PI/16);
  })`));
  assert.ok(run('dist(loggedFixes[3],mine.pos)<.001&&dist(loggedFixes[0],goal.pos)<.001&&bellFoes().every(e=>!sensorVisible(e)&&!isHostile(e))'));
  assert.ok(run(`dist(loggedFixes[1],world.find(e=>innerOreCourse()?e.sparIndex===1:e.oreTip).pos)<.001&&
   dist(loggedFixes[2],world.find(e=>e.channelLamp&&!!e.inshore===innerOreCourse()).pos)<.001`));
  run("updateBell(2.1);for(const e of bellFoes())moveBell(e,0)");
  assert.ok(run("bellFoes().length===5&&bellFoes().every(e=>sensorVisible(e)&&!isHostile(e))"));
  if(route==='survey'){
   run("flight.pos=V.add(mine.pos,[0,0,6020]);updateBell(.1);const outside=bellState().phase;flight.pos=V.add(mine.pos,[0,0,5999]);updateBell(.1)");
   assert.ok(run("outside==='start'&&bellState().phase==='challenge'&&world.filter(e=>e.bellRole?.startsWith('mine')).length===4"));
  }else assert.ok(run("goal.oreFrame===0&&world.filter(e=>e.oreFrame!==undefined).length===5"));
 }
});
test('the ore survey fix hands Go To to the mine and combat waits for the recorded response across reload',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,bellSurvey:true,oreApproach:'survey',mission:{source:'story',index:5,step:3,wagerRevision:4,n:0,system:'Dublin'}});
  const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  spawnLocal();enterFlight();const fix=bellObjective(),mine=bellPort();
  maneuver('goto',fix);flight.pos=V.add(fix.pos,[154,0,0]);updateBell(.1);
  const outside=bellState().phase;flight.pos=V.add(fix.pos,[-154,0,0]);updateBell(.1,V.add(fix.pos,[154,0,0]));
  const handover=bellState().phase==='approach'&&flight.auto===bellObjective().id;
  flight.pos=V.add(mine.pos,[0,0,5999]);updateBell(.1);
  const gunboat=bellShip('battle-gun');hurt(gunboat,1e5);const held=bellState().phase==='challenge'&&!gunboat.dead;
  // Allow a long real recording to finish while the simulated radio clock advances.
  let talking=false;AudioDeck.isSpeaking=()=>talking;
  const tick=()=>{updateRadio(1);updateBell(1)};
  for(let i=0;i<100&&bellState().onAir!=='refuseBoarding';i++)tick();
  talking=true;for(let i=0;i<50;i++)tick();
  const waiting=bellState().phase==='challenge'&&bellState().onAir==='refuseBoarding';save();radio=null;startPilot('classic');tick();
  const resumed=radio.line===bellTalk.refuseBoarding[1];talking=false;
  for(let i=0;i<30&&bellState().phase!=='battle';i++)tick();
  const choice=bellState().standoff&&bellFoes().every(e=>!isHostile(e))&&reliefTelemetry().includes('Hold or engage');
  hurt(bellShip('battle-gun'),1e5);const guard=bellShip('battle-gun'),guarded=guard.health===guard.maxHealth*.9&&isHostile(guard);
  for(let i=0;i<100&&!bellState().weaponsFree;i++)tick();
  hurt(bellShip('battle-gun'),1e5);const released=bellShip('battle-gun')===undefined;
  const recorder=bellState().recorder;p.bots=0;p.mounts=[null];hurt(bellPort(),1e5);const lost=mode==='dead'&&page==='loss';
  startPilot('classic');const persisted=mode==='dead'&&ui.innerHTML.includes('Retry from the mine');AudioDeck.unlock=()=>{};doAction('respawn');
  const retry=mode==='flight'&&bellState().phase==='challenge'&&dist(flight.pos,recorder.pos)<.01&&p.bots===recorder.stores.bots&&bellFoes().length===5&&p.kills===recorder.gear.kills;

 `);
 assert.ok(run("outside==='start'&&handover&&held&&waiting&&resumed&&choice&&guarded&&released&&lost&&persisted&&retry"));
});

test('a passive Bellwether pilot can hear the order through a reload before the fighting starts',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,bellSurvey:true,mission:{source:'story',index:5,step:3,wagerRevision:4,n:0,system:'Dublin'}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 spawnLocal();enterFlight();flight.pos=V.add(bellPosition,[0,0,5900]);updateBell(.1);
 let talking=false;AudioDeck.isSpeaking=()=>talking;
 const tick=()=>{updateRadio(1);updateBell(1)};
 for(let i=0;i<100&&bellState().onAir!=='openFire';i++)tick();
 talking=true;const oldPilot=JSON.parse(JSON.stringify(p));
 maneuver('goto',bellPressureMark());flight.throttle=0;selectBell();save();radio=null;startPilot('classic');tick();
 const helm=getE(flight.auto)?.bellMark==='Bellwether pressure doors'&&target()?.gunboat&&flight.throttle===0;
 manualFlight();flight.throttle=.29;save();startPilot('classic');tick();
 const manual=flight.auto==null&&flight.throttle===.29;
 const gunboat=bellShip('battle-gun'),pos=gunboat.pos.slice();
 for(let i=0;i<30;i++){tick();moveBell(gunboat,1)}
 const held=bellState().standoff&&bellState().onAir==='openFire'&&dist(pos,gunboat.pos)===0&&
   !bellFoes().some(isHostile)&&reliefTelemetry()==='Bellwether 100% · Hold or engage first';
 talking=false;for(let i=0;i<30&&!bellState().weaponsFree;i++)tick();
 const released=!bellState().standoff&&bellState().weaponsFree&&bellFoes().every(e=>isHostile(e));
 save();startPilot('classic');`);
 assert.ok(run("held&&released&&reliefTelemetry()==='Bellwether 100% · 5 hostiles'&&isHostile(bellShip('battle-gun'))"));
 assert.ok(run('helm&&manual'));
 run("delete oldPilot.loc.chartHelm;delete oldPilot.loc.manualDrive;localStorage.setItem(slotKey('classic'),JSON.stringify(oldPilot));startPilot('classic')");
 assert.ok(run('bellState().standoff&&flight.throttle===0'));
});

test('the surviving mine watch regroups, holds for twenty seconds and takes separate berths across reloads',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,bellSurvey:true,mission:{source:'story',index:5,step:3,wagerRevision:4,n:0,system:'Dublin'}});
  const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  spawnLocal();enterFlight();flight.pos=V.add(bellPosition,[0,0,5900]);updateBell(.1);
  bellState().weaponsFree=true;setBellPhase('battle');hurt(bellShip('mine1'),1e5);
  for(const e of bellFoes())hurt(e,1e5);updateBell(.1);updateBell(2.1);
  const w=()=>p.mission.mineWatch,crew=()=>world.filter(e=>e.mineWatchSlot!=null&&!e.dead&&!e.docked);
  const started=w().phase==='orders'&&crew().length===3&&crew().every(isFriendly)&&isFriendly(bellPort());
  const tick=()=>{worldClock+=.05;updateMineWatch(.05)};
  for(let i=0;i<58;i++)tick();const order=w().phase==='orders';
  for(let i=0;i<1800&&w().phase!=='hold';i++)tick();
  const slots=crew().map(e=>Math.round(dist(e.pos,bellPosition))),assembled=w().phase==='hold'&&slots.every(n=>n>=990&&n<1040);
  for(let i=0;i<118;i++)tick();const before=w().age;save();startPilot('classic');
  const wait=w().phase==='hold'&&w().age===before;
  for(let i=0;i<270;i++)tick();const held=w().phase==='hold'&&crew().every(e=>!e.npcPort);
  for(let i=0;i<450&&crew().every(e=>e.npcPort?.phase!=='approach');i++)tick();
  const list=()=>crew().map(e=>[e.mineWatchSlot,e.npcPort?.phase,e.npcPort?.age,e.pos.slice()]).sort((a,b)=>a[0]-b[0]);
  const approach=list();save();startPilot('classic');
  const resumed=JSON.stringify(approach)===JSON.stringify(list());
  let occupied=0;
  for(let i=0;i<9000&&w().phase!=='landed';i++){tick();occupied=Math.max(occupied,crew().filter(e=>e.npcPort?.phase==='approach').length)}
  const landed=w().phase==='landed'&&w().members.every(m=>m.landed)&&!crew().length;
  save();startPilot('classic');const absent=crew().length===0;
  mountViewer=()=>{};notebookGroup='station';notebookChoice=hollisChartKey;openPage('notebook');
  const names=ui.innerHTML.includes('Bea North · Lost at Bellwether')&&ui.innerHTML.includes('Tavi Moss · Back aboard');`);
 for(const check of ['started','order','assembled','wait','held','resumed','occupied===1','landed','absent','names'])assert.ok(run(check),check);
});

test('Krell keeps a deferred berth open and remembers the three homecoming visits across saves',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Leeds',port:'Leeds',chapter:6,rank:12});spawnLocal();stationPage('concourse');
 showKrellRoom();krellRoomAction('next');krellRoomAction('next');krellRoomAction('later');stationPage('outfit')`);
 assert.equal(run('lastPortTab'),'outfit');assert.equal(run('p.mission'),null);
 run("startPilot('classic');stationPage('krell')");assert.match(run('ui.innerHTML'),/freight lift/);
 run("krellRoomAction('later');stationPage('krell');krellRoomAction('sign');krellRoomAction('next');krellRoomAction('call')");
 assert.equal(run('p.tobinPromise'),'call');
 run(`p.chapter=7;p.metHasumi=true;p.krellQuestion='debt';p.krellWire='ink';p.mission=null;stationPage('bar');showKrellRoom(true);krellRoomAction('next');save();startPilot('classic');showKrellRoom(true)`);
 assert.match(run('ui.innerHTML'),/brought a cup/);
 run("krellRoomAction('next');krellRoomAction('next')");assert.equal(run('krellVisit()'),null);
 run(`function visit(system,port){p.system=system;p.port=port;spawnLocal();stationPage('bar');if(!ui.innerHTML.includes('dock:krellVisit'))throw Error('Visit missing from bar');showKrellRoom(true)}
 visit('Tau-23','Cali Base')`);assert.match(run('ui.innerHTML'),/kept the tug pilots fed/);
 run("for(let i=0;i<3;i++)krellRoomAction('next');visit('Tau-29','Shinkaku Station');krellRoomAction('next')");assert.match(run('ui.innerHTML'),/handwriting/);
 run("krellRoomAction('next');krellRoomAction('next');visit('Tau-23','Cali Base')");assert.match(run('ui.innerHTML'),/kitchen window/);
 run("krellRoomAction('next');krellRoomAction('next');save();startPilot('classic')");assert.equal(run('krellVisit()'),null);
});
test('existing Chapter Seven saves retain kill credit, escort hull and agreed pay',()=>{
 for(const old of [0,1,2]){
  const run=game(true);run(`let oldPilot=newPilot('classic');Object.assign(oldPilot,{chapter:6,system:'Tau-23',port:null,mission:{source:'story',index:6,system:'Tau-23',step:${old},n:2,escortState:{health:51}}});
  let saved=JSON.stringify(oldPilot);localStorage.getItem=()=>saved;localStorage.setItem=(k,v)=>saved=v;startPilot('classic');`);
  assert.equal(run('p.mission.step'),[5,6,7][old]);assert.equal(run('p.mission.legacyReward'),12000);
  if(old===0){assert.equal(run('p.system'),'Tau-29');assert.equal(run("expeditionHostiles().filter(q=>q.expeditionRole.startsWith('outerWing')).length"),4)}
  if(old===1)assert.equal(run("expeditionShip('quill').health"),323);
  run("save();startPilot('classic')");assert.equal(run('p.mission.step'),[5,6,7][old]);
 }
});
test('Shear torpedoes deal damage once after reload and a lost tug stays lost after a convoy retry',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:6,system:'Tau-29',port:null,mission:{source:'story',index:6,system:'Tau-29',step:5,n:0,krellRevision:1}});
 spawnLocal();enterFlight();krellPhase('fleet',krellFleetFix);let state=expeditionState();state.age=6;shearBroadside(state,.2);save();startPilot('classic');state=expeditionState();`);
 assert.equal(run('Object.keys(state.salvo).length'),5);
 run("shearBroadside(state,20);let health=expeditionShip('sundial').health;shearBroadside(state,20)");
 assert.ok(run('health')<1550);assert.equal(run("expeditionShip('sundial').health===health"),true);
 run("p.system='Leeds';p.mission.system=p.system;p.mission.step=1;spawnLocal();krellPhase('blockade',krellPortal().pos);updateKrellFlight(9);hurt(expeditionShip('tug1'),9999);hurt(expeditionShip('quill'),9999);save();startPilot('classic')");
 assert.equal(run("!!expeditionShip('tug1')"),false);assert.equal(run("expeditionShip('quill').health"),950);assert.equal(run('expeditionState().phase'),'blockade');
});
test('Hasumi dispatch opens after independent earnings and survives spending them',()=>{
 const run=game();run("p=newPilot('classic');Object.assign(p,{chapter:7,rank:13,metHasumi:true});p.hasumiWorth=pilotWorth();startMission('story',7)");
 assert.equal(run('waitingForHasumi()'),true);assert.equal(run('p.mission'),null);run('p.credits+=14000');
 assert.equal(run('waitingForHasumi()'),false);run('p.credits=0');assert.equal(run('pilotRank()'),14);
});
test('the night watch can be rescued by tractor and each pod survives reload independently',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',port:null,yardPromise:'roll',mission:{source:'story',index:7,step:2,n:0,system:'Honshu',yardRevision:1}});
 spawnLocal();enterFlight();expeditionPhase('watch');let receiver=yardObjective();flight.pos=V.add(receiver.pos,[900,0,0]);`);
 assert.equal(run('signalYardWatch(receiver)'),false);
 run(`flight.pos=receiver.pos.slice();focusId=receiver.id;scanTarget();hurt(yardShip('battery0'),9999);updateYardFlight(.2);
 let pod=world.find(e=>e.yardPatient==='Masu');flight.pos=pod.pos.slice();focusId=pod.id;collect(true);collect(true);
 let remaining=p.mission.yardPatients[1];updateYardPods(3,false);let before=remaining.pos.slice(),air=remaining.oxygen;save();startPilot('classic');`);
 assert.equal(run('p.mission.step'),2);assert.equal(run("yardRollCall()"),'masuSafe');
 assert.equal(run("world.filter(e=>e.yardPatient&&!e.dead).length"),1);
 assert.equal(run("dist(world.find(e=>e.yardPatient==='Iri').pos,before)"),0);
 run("updateYardPods(air+1,false);save();startPilot('classic')");
 assert.equal(run("world.filter(e=>e.yardPatient&&!e.dead).length"),0);assert.equal(run("yardRollCall()"),'masuSafe');
 assert.ok(run("yardLines('hold').includes('rememberRoll')&&yardLines('hold').includes('masuSafe')"));
});
test('original shipyard saves keep battery credit, escort credit and convoy damage',()=>{
 for(const old of [0,1,2]){
  const run=game(true);run(`let oldPilot=newPilot('classic');Object.assign(oldPilot,{chapter:7,system:'Honshu',port:null,mission:{source:'story',index:7,step:${old},system:'Honshu',n:1,escortState:{health:75}}});
  let saved=JSON.stringify(oldPilot);localStorage.getItem=()=>saved;localStorage.setItem=(k,v)=>saved=v;startPilot('classic');save();startPilot('classic');`);
  assert.equal(run('expeditionState().phase'),['assault','board','escort'][old]);
  if(old===0)assert.equal(run('expeditionHostiles().filter(e=>e.yardBattery).length'),1);
  if(old===1)assert.equal(run('expeditionHostiles().length'),5);
  if(old===2)assert.equal(run("yardShip('heron').health"),660);
 }
});
test('Sumi remembers the workers after the mission and recognizes an archived punch on a later visit',()=>{
 const run=game(true);run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Chugoku',port:'Kyoto Base',chapter:8,rank:15,heronSecured:true,yardRescued:['Iri'],mission:{source:'job',index:0,step:0,system:'Chugoku',def:{title:'Freight',steps:[{kind:'dock'}]}}});
 spawnLocal();stationPage('yardVisit');advanceYardVisit();save();startPilot('classic');stationPage('yardVisit');`);
 assert.match(run('ui.innerHTML'),/Iri brought/);run("for(let i=0;i<5;i++)advanceYardVisit()");
 assert.equal(run('yardVisit()'),null);assert.equal(run('p.mission.def.title'),'Freight');
 run("p.artifacts={'quiet-landing-shore-punch':{system:'Honshu'}};stationPage('yardVisit');advanceYardVisit()");
 assert.match(run('ui.innerHTML'),/the clinic/);run('advanceYardVisit();advanceYardVisit()');assert.equal(run('yardVisit()'),null);
});
test('Onda requires independent earnings and a physical return to Brass Spire',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:8,rank:15,heronSecured:true,system:'Honshu',port:'Yukawa Shipyard'});p.yardWorth=pilotWorth();spawnLocal();startMission('story',8)`);
 assert.equal(run('waitingForOnda()'),true);run("p.credits+=18000;startMission('story',8)");
 assert.equal(run('p.rank'),16);assert.equal(run('p.mission'),null);assert.equal(run('routeEnd'),'Chugoku');
 run("arrive('Chugoku');dockAt(yardPort());startMission('story',8);while(!p.mission){const key=archLines('map')[p.archBookmark||0];archRoomAction(key==='offer'?'sign':'next')}");
 assert.equal(run('p.mission.index'),8);assert.equal(run('p.ondaCourse'),undefined);
});
test('shipyard retries retain rescued workers and lost wingmates and blend the release camera',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',port:null,mission:{source:'story',index:7,system:'Honshu',step:2,n:0,yardRevision:1}});
 spawnLocal();enterFlight();yardCheckpoint('assault');openYardPods();const worker=world.find(e=>e.yardPatient==='Iri');flight.pos=worker.pos.slice();interact(worker);
 hurt(yardShip('serpent1'),9999);hurt(yardShip('heron'),9999);save();startPilot('classic');`);
 assert.equal(run("yardRollCall()"),'iriSafe');assert.equal(run("!!yardShip('serpent1')"),false);assert.equal(run("yardShip('heron').health"),1320);
 run(`yardCheckpoint('release');const originCamera=chaseCam(0);let initialShot=heronCamera(originCamera);expeditionState().age=4;let fullShot=heronCamera(originCamera);renderer.cam=fullShot;leaveFlightBroadcast();`);
 assert.equal(run('dist(originCamera.eye,initialShot.eye)'),0);assert.ok(run('dist(fullShot.eye,originCamera.eye)')>50);
 assert.equal(run('heronCameraActive()'),false);assert.ok(run('!!flight.broadcastReturn'));
});

test('Pike resumes the saved syllable after a higher-priority call, with a silent caption tail',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Leeds',greyhavenSurvey:1,
 mission:{source:'story',index:5,step:6,n:0,wagerRevision:4,bellTether:true,system:'Leeds',lostWatch:[]}});
 const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 spawnLocal();enterFlight();let s=bellState();radio=null;
 const offsets=[],[actor,line]=bellTalk.takeWing,voice=VoiceBank.key(line,actor);
 let speaking=true;
 AudioDeck.speak=(text,speaker,offset)=>{if(text===line)offsets.push(offset)};
 AudioDeck.isSpeaking=()=>speaking;AudioDeck.recordedTime=k=>k===voice?1.75:null;
 s.onAir='takeWing';bellSay('takeWing');updateRadio(1.75);save();startPilot('classic');s=bellState();
 radio={line:'Stand by',speaker:'Traffic',priority:2,time:1};speakBell();
 const held=radio.line==='Stand by'&&offsets.length===1;
 radio=null;speakBell();
 const resumed=radio.line===line&&Math.abs(radio.time-(4.56-1.75))<.001&&offsets.join() === '0,1.75';
 openPage('log');const paused=!radio&&mode==='menu';back();speakBell();
 const returned=mode==='flight'&&offsets.join()==='0,1.75,1.75';
 speaking=false;updateRadio(2.5);save();startPilot('classic');s=bellState();speakBell();
 const silent=offsets.length===3&&Math.abs(radio.time-.31)<.001;
 updateRadio(.32);speakBell();const completed=s.completedCall==='takeWing'&&!s.recording&&!s.onAir;`);
 for(const key of ['held','resumed','paused','returned','silent','completed'])assert.ok(run(key),key);
});
