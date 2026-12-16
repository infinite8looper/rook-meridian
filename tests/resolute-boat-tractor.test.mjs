import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function cordon(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.port='Manhattan';p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
  spawnLocal();launch();finishApproach();let s=escapeState();s.relieved=true;escapePhase('rescue');s.cue=2;
  const flag=escapeShip('flag');flag.shield=0;hurt(flag,flag.maxHealth);const code=s.distress==='hit';
  radio=null;updateResoluteDistress(s,.02);const red=radio.orbitOrder==='codeRed';updateRadio(60);updateResoluteDistress(s,.02);
  updateResoluteDistress(s,2.99);const waiting=!s.boats;updateResoluteDistress(s,.02);const abandon=radio.orbitOrder==='abandon';
  const boat=i=>world.find(e=>e.boatIndex===i&&!e.dead),park=(point)=>{flight.pos=point.slice();flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.auto=null};
  const pull=(i,all=false)=>{focusId=boat(i).id;keyFlight('KeyB',{shiftKey:!all})};
  const fly=(n)=>{for(let i=0;i<n;i++)updateFlight(.025)},snapshot=()=>JSON.stringify(s.boats.map((b,i)=>b.aboard||[boat(i).pos,boat(i).vel,boat(i).tractor,rescuePodBasis(boat(i),simTime)]));
  const reload=()=>{save();startPilot('classic');s=escapeState()};park(V.add(flag.pos,[0,20,-850]));`);
 return run;
}

test('the evacuation radio releases three distinct drifting boats; target-only, reach and haul survive a save',()=>{
 const run=cordon();
 assert.ok(run('code&&red&&waiting&&abandon&&s.boats.length===3&&s.boats.every(b=>Math.abs(V.len(b.vel)-21)<1e-9)'));
 run(`const first=boat(0).pos.slice(),v=boat(0).vel.slice(),unchosen=boat(2).pos.slice(),v2=boat(2).vel.slice();
  pull(0);fly(5);const early=boat(0).tractor?.haul===null&&boat(0).tractor.reach===250&&!boat(1).tractor&&!boat(2).tractor;
  const drift=dist(boat(0).pos,V.add(first,V.mul(v,.125)))<1e-6,poses=snapshot();reload();const same=poses===snapshot()&&target()===boat(0)&&obj()!==boat(0);
  fly(22);const mid=boat(0).tractor?.haul>0&&boat(0).tractor.haul<1&&!s.boats[0].aboard;
  const clear=dist(boat(2).pos,V.add(unchosen,V.mul(v2,.675)))<1e-6,haul=snapshot();reload();const exact=haul===snapshot()&&target()===boat(0);
  p.cargo.Water=holdSize();fly(47);reload();`);
 assert.ok(run('early&&drift&&same&&mid&&clear&&exact'));
 assert.ok(run('s.boats[0].aboard&&!boat(0)&&!s.boats[1].aboard&&!s.boats[2].aboard&&load()===holdSize()'));
});

test('the cradle finds a loose crew, then Orders tractors only that boat and can still leave',()=>{
 const run=cordon();
 assert.ok(run("!escapeHelmControl()"));
 assert.equal(run("p.paleWatch={receiver:true};const press=()=>doAction(escapeHelmControl().action);escapeHelmControl().label"),'Locate lifeboat');
 assert.ok(run("press();const firstBoat=target(),tow=escapeHelmControl();tow.key==='tow'&&firstBoat.boatIndex!==undefined"));
 assert.ok(run("focusId=objectiveId;doAction(tow.action);!firstBoat.tractor"));
 assert.ok(run("press();press();doAction(tow.action);firstBoat.tractor&&flight.tractorTargets.size===1"));
 assert.ok(run("fly(10);reload();escapeHelmControl().key==='locate'"));
 assert.ok(run("fly(60);s.boats.filter(b=>b.aboard).length===1"));
 assert.ok(run("press();const other=target(),old=escapeHelmControl().action;park(V.add(other.pos,[0,0,-1830]));doAction(old);!other.tractor&&escapeHelmControl().key==='goto'"));
 assert.ok(run("s.phase='academy';focusId=objectiveId;escapeHelmControl().key==='dock'"));
});

test('all three beams advance independently and a snapped boat coasts from its last hauled position',()=>{
 const run=cordon();
 run(`const emitter=tractorOrigin();pull(1,true);fly(25);const starts=[0,1,2].map(i=>boat(i).tractor?.haul);
  const mixed=starts.every(t=>t>0&&t<1)&&Math.max(...starts)-Math.min(...starts)>.004;
  const before=snapshot();reload();const exact=before===snapshot()&&flight.tractorTargets.size===3;
  const from=boat(1).pos.slice(),v=boat(1).vel.slice();park(V.add(from,[0,0,-1650]));fly(2);
  const loose=dist(boat(1).pos,V.add(from,V.mul(v,.05)))<1e-6&&!boat(1).tractor;
  const snapped=snapshot();reload();const still=snapped===snapshot();park(V.add(boat(1).pos,[0,0,-80]));pull(1);fly(48);
  const logs=p.log.filter(l=>l.includes('recovered the crew of boat 2')).length;reload();`);
 assert.ok(run('mixed&&exact&&loose&&still&&logs===1&&s.boats[1].aboard&&!boat(1)&&!s.boats[0].aboard&&!s.boats[2].aboard'));
});

test('loose crews survive crossfire and the infirmary signs once for the optional crews actually returned',()=>{
 const run=cordon();
 run(`const e=boat(0),shot=launchBolt(V.add(e.pos,[-14,0,0]),[700,0,0],{who:'enemy',damage:200,ttl:.04});fly(2);
  const alive=!!boat(0)&&!s.boats[0].aboard&&world.some(q=>q.blockadeFoe&&isHostile(q));
  park(V.add(boat(0).pos,[0,0,-110]));pull(0);fly(55);
  s.phase='academy';s.leg=0;const entry=escapeLane(escapeRoutes[0],s.leg);exitEscapeLane(entry);
  const departed=s.phase==='relay'&&!world.some(q=>q.boatIndex!==undefined)&&s.boats.filter(b=>b.aboard).length===1;
  s.phase='dust';s.cue=4;s.age=62;s.wardAway=true;delete s.academyRun;p.cressetSurvey=0;
  const lab=laneRoutePort('Beckford Research Station');park(V.add(lab.pos,[0,200,0]));updateEscapeFlight(.025);dockAt(lab);reload();
  const paid=p.log.filter(l=>l.includes('Beckford infirmary')).length;`);
 assert.ok(run('alive&&departed&&atBeckford()&&p.resoluteBoatCrews===1&&paid===1'));
});

test('a pilot who saved after picking up one legacy boat keeps its crew and the other two original trajectories',()=>{
 const run=cordon();
 run(`s.boats[1].aboard=true;boat(1).dead=true;const oldPos=boat(2).pos.slice(),oldVel=boat(2).vel.slice();save();
  const pilot=JSON.parse(localStorage.getItem(slotKey('classic')));delete pilot.mission.escapeFlight.boatFocus;
  for(const b of pilot.mission.escapeFlight.boats){delete b.tractor;delete b.spin}
  localStorage.setItem(slotKey('classic'),JSON.stringify(pilot));startPilot('classic');s=escapeState();
  const migrated=!boat(1)&&s.boats[1].aboard&&dist(boat(2).pos,oldPos)===0&&dist(boat(2).vel,oldVel)===0;
  park(V.add(boat(2).pos,[0,0,-430]));pull(2);fly(57);reload();`);
 assert.ok(run('migrated&&s.boats.filter(b=>b.aboard).length===2&&!!boat(0)&&!boat(1)&&!boat(2)'));
});

test('an outward boat can outrun the last metres of tractor range and the escape can continue with zero crews',()=>{
 const run=cordon();
 run(`const e=boat(0),axis=V.unit(e.vel),socket=V.sub(tractorOrigin(),flight.pos);
  park(V.sub(V.sub(e.pos,V.mul(axis,1495)),socket));pull(0);
  const started=!!e.tractor;fly(34);const escaped=!e.tractor&&!s.boats[0].aboard&&dist(e.pos,tractorOrigin())>1500;
  s.phase='academy';s.leg=0;exitEscapeLane(escapeLane(escapeRoutes[0]));s.phase='dust';s.cue=4;s.age=62;s.wardAway=true;delete s.academyRun;p.cressetSurvey=0;
  const lab=laneRoutePort('Beckford Research Station');park(V.add(lab.pos,[0,200,0]));updateEscapeFlight(.025);dockAt(lab);reload();`);
 assert.ok(run("started&&escaped&&atBeckford()&&!p.resoluteBoatCrews&&!p.log.some(l=>l.includes('Beckford infirmary'))"));
});
