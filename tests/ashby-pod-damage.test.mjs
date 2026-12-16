import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function intercept(){
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.redMesaSurvey=1;p.brasswaterSurvey=1;
  p.mission={source:'story',index:1,step:3,n:0,system:p.system,ashbyRevision:8,
   hunt:{phase:'chase',time:0,chaseTime:0,leg:0,navy:true,ships:{},down:['guard0','guard1','guard2','guard3']}};
  spawnLocal();enterFlight();let ash=huntShip('ashby');
  ash.cruiseDisabled=1;flyAshby(ash,.05);
  function eject(){ash=huntShip('ashby');ash.shield=0;hurt(ash,ash.maxHealth)}
  eject();let pod=obj(),from,axis;
  function aim(x=0,y=0){
   const basis=rescuePodBasis(pod,simTime);
   from=mountToWorld([x,y,-25],pod.pos,basis,1);axis=basis[2];
  }
  function shoot(damage,who='player'){
   launchBolt(from,V.mul(axis,1000),{who,damage,ttl:.1});
  }
  flight.pos=V.add(pod.pos,[60,25,48]);`);
 return run;
}

test('crossfire hits the tumbling pod surface, preserves damage and air on reload, and offers the interception after a fatal hit',()=>{
 const run=intercept();
 assert.equal(run('pod.health'),37.5);
 run("aim(0,4.8);shoot(60);updateFlight(.05)");
 assert.equal(run('pod.health'),37.5);
 run(`aim();shoot(7.5,'enemy');updateFlight(.05);focusId=pod.id;
  const readout=sensorReadout(),age=p.mission.hunt.recoveryTime,fix=pod.pos.slice(),basisBefore=rescuePodBasis(pod,simTime);
  save();startPilot('classic');pod=obj();`);
 assert.match(run('readout'),/HULL 80%/);
 assert.ok(run('pod.health===30&&p.mission.hunt.recoveryTime===age&&dist(fix,pod.pos)===0&&dist(basisBefore[2],rescuePodBasis(pod,simTime)[2])===0'));
 run("aim();shoot(30);updateFlight(.05)");
 assert.ok(run("pod.dead&&page==='podLoss'&&ui.innerHTML.includes('escape pod was destroyed')&&p.mission.hunt.podLoss==='destroyed'"));
 run("startPilot('classic')");
 assert.ok(run("page==='podLoss'&&!obj()&&ui.innerHTML.includes('escape pod was destroyed')"));
 run("retryAshbyRecovery()");
 assert.ok(run("p.mission.hunt.phase==='duel'&&mode==='flight'"));
 run("eject();pod=obj()");
 assert.ok(run("pod.health===37.5&&p.mission.hunt.recoveryTime===0"));
});

test('a beam damages the pod and a pending shot cannot fail the mission after tractor pickup',()=>{
 const run=intercept();
 run(`aim();const beamSpec=U.guns.find(w=>w.beam);
  fireBeam(from,axis,{...beamSpec,damage:7.5},'gun0');
  const damaged=pod.health;shoot(45,'enemy');flight.pos=V.add(pod.pos,[12,0,0]);
  p.cargo.Water=holdSize();focusId=pod.id;collect(true);updateSalvageTractor(1.1);updateFlight(.05);save();startPilot('classic');`);
 assert.equal(run('damaged'),30);
 assert.ok(run("p.mission.prisoner&&step().custodyCrossing&&mode==='flight'&&load()===holdSize()&&!p.mission.hunt"));
});

test('mines do not seek the pod but overlapping blasts damage it',()=>{
 const run=intercept();
 run(`const mine=add('mine','Test mine',V.add(pod.pos,[0,0,-12]),{life:10,owner:'npc',vel:[0,0,0],
   mineSpec:{cartridge:true,seek:35,trigger:9,radius:15,damage:6,speed:40,accel:80,drag:.2}});
  const start=mine.pos.slice();guideRetailMine(mine,mine.mineSpec,.1);
  const resting=!mine.dead&&dist(start,mine.pos)===0;
  mine.pos=V.add(pod.pos,[0,0,-40]);detonateMine(mine);const distant=pod.health;
  mine.dead=false;mine.pos=pod.pos.slice();detonateMine(mine);`);
 assert.ok(run('resting&&distant===37.5&&pod.health===31.5'));
});

test('an already ejected legacy pod retains its saved air-only recovery',()=>{
 const run=intercept();
 run(`delete p.mission.hunt.podHull;updatePodRecovery(75);save();startPilot('classic');
  pod=obj();aim();shoot(1000);updateFlight(.05);`);
 assert.ok(run("!pod.ashbyPod&&!pod.dead&&p.mission.hunt.recoveryTime>75"));
 run('updatePodRecovery(105)');
 assert.ok(run("page==='podLoss'&&p.mission.hunt.podLoss==='air'&&ui.innerHTML.includes('reserve air ran out')"));
});

test('a contested ejection marks the physical pod, resumes the beam and releases it where the tractor breaks',()=>{
 const run=intercept();
 run(`const fresh=target()===pod&&obj()===pod&&world.some(e=>e.pursuitReserve&&!e.dead);
  const release=pod.pos.slice();flight.pos=V.add(pod.pos,[0,0,-920]);flight.throttle=flight.speed=0;flight.vel=[0,0,0];
  const loss=()=>[pod.pos,pod.vel,pod.health,pod.tractor,p.mission.hunt.recoveryTime,rescuePodBasis(pod,simTime)];
  const resume=()=>{const old=JSON.stringify(loss());save();startPilot('classic');pod=obj();return old===JSON.stringify(loss())};
  const fly=n=>{for(let i=0;i<n;i++)updateFlight(.025)};
  fly(4);const stationary=dist(release,pod.pos)===0&&V.len(pod.vel)===0;
  focusId=huntShip('reserve0').id;keyFlight('KeyB',{shiftKey:true});const selectedOnly=!pod.tractor;
  focusId=pod.id;keyFlight('KeyB',{shiftKey:true});fly(5);const reaching=pod.tractor?.reach>0&&pod.tractor.haul===null&&resume();
  fly(19);aim();shoot(4,'enemy');fly(1);const hit=pod.health===33.5;
  const hauled=dist(pod.pos,release)>70&&pod.tractor?.haul>0&&pod.tractor.haul<1&&resume()&&target()===pod;
  const reached=pod.pos.slice();flight.pos=V.add(reached,[0,0,-1620]);fly(2);
  const broken=!pod.tractor&&!p.mission.prisoner&&dist(reached,pod.pos)===0&&resume();fly(20);
  const steady=dist(reached,pod.pos)===0;flight.pos=V.add(pod.pos,[0,25,-380]);p.cargo.Water=holdSize();
  keyFlight('KeyB',{});fly(65);save();startPilot('classic');`);
 for(const condition of ['fresh','stationary','selectedOnly','reaching','hit','hauled','broken','steady'])assert.ok(run(condition),condition);
 assert.ok(run('p.mission.prisoner&&p.mission.slateReleased&&step().custodyCrossing&&!world.some(e=>e.rescuePod)&&load()===holdSize()'));
});

test('air continues through reach and haul and the exact deadline wins a same-frame tie',()=>{
 for(const [air,expected] of [[.095,false],[.10,false],[.105,true]]){
  const run=intercept();
  run(`flight.pos=V.add(pod.pos,[0,0,-400]);flight.throttle=flight.speed=0;flight.vel=[0,0,0];
   p.mission.hunt.recoveryTime=59.98;focusId=pod.id;keyFlight('KeyB',{shiftKey:true});updateFlight(.04);
   const minute=p.mission.hunt.fieldCalls.minute&&!p.mission.prisoner;
   p.mission.hunt.recoveryTime=119.99;updateFlight(.03);const reserve=p.mission.hunt.fieldCalls.reserve&&!p.mission.prisoner;
   for(let i=0;i<100&&(pod.tractor.haul===null||pod.tractor.haul>.115);i++)updateFlight(.02);
   const left=pod.tractor.haul;updateSalvageTractor(left-.10);p.mission.hunt.recoveryTime=180-${air};
   save();startPilot('classic');pod=obj();const timed=!!pod.tractor&&!p.mission.prisoner;updateFlight(.12);save();startPilot('classic');`);
  assert.ok(run('minute&&reserve&&timed'));
  assert.equal(run('!!p.mission.prisoner'),expected,air);
  assert.ok(run(expected?'step().custodyCrossing':"page==='podLoss'&&p.mission.hunt.podLoss==='air'&&!obj()"));
 }
});

test('old ejected saves gain a physical tow at their saved fix while a last moment rescue remains winnable',()=>{
 for(const [time,range,physical] of [[72,80,true],[179.98,70,false],[179.98,135,true]]){
  const run=intercept();
  run(`delete p.mission.hunt.podHull;p.mission.hunt.recoveryTime=${time};flight.pos=V.add(pod.pos,[0,0,-${range}]);save();
   const old=JSON.parse(localStorage.getItem(slotKey('classic')));delete old.mission.podTow;
   const locus=old.mission.casePod;localStorage.setItem(slotKey('classic'),JSON.stringify(old));startPilot('classic');pod=obj();
   const position=dist(locus,pod.pos),age=p.mission.hunt.recoveryTime;focusId=pod.id;keyFlight('KeyB',{shiftKey:true});`);
  assert.equal(run('position'),0);assert.equal(run('age'),time);assert.equal(run('!!pod.physicalPod'),physical);assert.equal(run('!!pod.ashbyPod'),false);
  assert.equal(run('!!p.mission.prisoner'),!physical);
 }
});

test('an untimed historical dispatch resumes its saved pod through an ordinary physical haul',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';
  const fix=[800,720,2020];p.mission={source:'story',index:1,system:p.system,step:4,n:0,ashbyRevision:2,casePod:fix.slice()};
  spawnLocal();enterFlight();let pod=obj();flight.pos=V.add(pod.pos,[80,0,0]);focusId=pod.id;keyFlight('KeyB',{shiftKey:true});
  const fresh=pod.physicalPod&&dist(pod.pos,fix)===0&&!pod.ashbyPod&&!p.mission.hunt;updateSalvageTractor(.55);
  const hitched=JSON.stringify([pod.pos,pod.tractor]);save();startPilot('classic');pod=obj();const same=JSON.stringify([pod.pos,pod.tractor])===hitched;
  updateSalvageTractor(.65);`);
 assert.ok(run('fresh&&same&&p.mission.prisoner&&!p.mission.hunt&&!p.mission.podTow&&step().custodyCrossing'));
});

test('a bolt crossing the moving pod before it reaches the socket can destroy it on the last haul frame',()=>{
 for(const before of [true,false]){
  const run=intercept();
  run(`flight.pos=V.add(pod.pos,[0,0,-950]);flight.throttle=flight.speed=0;flight.vel=[0,0,0];focusId=pod.id;keyFlight('KeyB',{shiftKey:true});
   updateSalvageTractor(dist(tractorOrigin(),pod.pos)/tractorReachSpeed+.965);
   const left=pod.tractor.haul,start=pod.pos.slice(),end=tractorOrigin(),time=${before?'.015':'.068'};
   const point=V.mix(start,end,Math.min(1,time/left)),axis2=V.unit(V.cross(V.sub(end,start),[0,1,0]));
   launchBolt(V.sub(point,V.mul(axis2,1000*time)),V.mul(axis2,1000),{who:'player',damage:100,ttl:.08});
   updateLocalWorld(.08,flight.pos.slice());`);
  assert.ok(run('Math.abs(left-.035)<1e-8'));
  assert.ok(run(before?"page==='podLoss'&&p.mission.hunt.podLoss==='destroyed'&&!p.mission.prisoner":'p.mission.prisoner&&step().custodyCrossing'));
 }
});

test('the live pod offers a selective tow then a formation exit while Ward prepares the crossing',()=>{
 const run=intercept();
 run(`AudioDeck.unlock=()=>{};flight.pos=V.add(pod.pos,[20,0,0]);focusId=null;
  const press=()=>doAction(ashbyHelmControl().action)`);
 assert.equal(run('ashbyHelmControl().key'),'KeyN');
 run('press()');
 assert.equal(run('ashbyHelmControl().key'),'KeyB');
 run(`const tow=ashbyHelmControl().action;press();doAction(tow)`);
 assert.ok(run("pod.tractor&&!ashbyHelmControl()"));
 run(`for(let i=0;i<150&&!step().custodyCrossing;i++)updateFlight(1/30);
  if(ashbyHelmControl()?.key==='KeyN')press()`);
 assert.equal(run('ashbyHelmControl()?.key'),'F4');
 run(`const follow=ashbyHelmControl().action;press();doAction(follow);save();startPilot('classic')`);
 assert.ok(run("p.mission.prisoner&&getE(flight.auto)===homeboundWing()&&flight.autoMode==='formation'&&!ashbyHelmControl()"));
 assert.match(run("assignmentText()"),/Flying with Ward/);
 run(`const h=homeboundState();h.marked=true;markReturnTarget(laneRoutePort('gate:New York'));doAction(follow)`);
 assert.equal(run("ashbyHelmControl()?.key"),'F2');
 run("homeboundState().docking=true");
 assert.equal(run("ashbyHelmControl()?.key"),'F3');
});
