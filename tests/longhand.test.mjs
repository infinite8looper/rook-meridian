import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {watchPostGate} from '../scripts/play/watch-post.mjs';
import {postFlight} from '../scripts/play/longhand.mjs';

function sky(system='Cambridge'){
 const {run}=game();
 run(`Math.random=seeded('Letters');
  mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('${system}');
  const west=laneRoutePort('gate:New London'),east=laneRoutePort('gate:Omega-3');
  const frame=g=>V.basis(g.yaw,g.pitch,g.roll);
  function watch(g,offset){
   flight.pos=mountToWorld(offset,g.pos,frame(g),1);
   flight.vel=[0,0,0];flight.throttle=0;
  }
  function waitForMail(ticks){
   for(let i=0;i<ticks;i++){
    worldClock+=.05;admitLonghand();
    const e=mailShip();
    if(e)flyLonghand(e,.05);
   }
  }`);
 return code=>run(code,120000);
}

for(const [origin,choice] of [['New London','table'],['Omega-3','door']]){
 test('five lanes, both gate handoffs, three stamps and one fee from '+origin,()=>{
  const result=postFlight(origin);
  assert.equal(result.choice,choice);
  assert.ok(result.hull>0&&result.t<540);
 });
 test('a ship from '+origin+' clears the gate on axis and resumes the same exit after Continue',()=>{
  const run=sky();
  run(`const door=laneRoutePort('gate:${origin}');
   watch(door,[0,0,80]);waitForMail(140);`);
  assert.ok(run('!mailShip()'));
  run("watch(door,[1050,40,500]);waitForMail(90)");
  assert.ok(run('!mailShip()&&builtGateDoorTime(door)>0'));
  run('waitForMail(50)');
  assert.ok(run('mailShip()?.driftRun.exit&&builtGateDoorTime(door)===builtGateMotion'));
  const before=run('JSON.stringify([mailShip().pos,mailShip().driftRun,mailShip().cargo])');
  run("save();startPilot('free')");
  assert.equal(run('JSON.stringify([mailShip().pos,mailShip().driftRun,mailShip().cargo])'),before);
  assert.ok(run(`const boat=mailShip(),gate=laneRoutePort('gate:${origin}'),normal=frame(gate)[2];
   Math.abs(V.dot(V.unit(boat.vel),normal))>.99999&&V.len(V.cross(normal,V.sub(boat.pos,gate.pos)))<.01`));
  run('waitForMail(200)');
  assert.ok(run("!mailShip().driftRun.exit&&world.filter(e=>e.longhand&&!e.dead).length===1"));
  assert.equal(run('mailDestination(mailShip()).destination'),origin==='New London'?'Omega-3':'New London');
 });
}

test('the last approach waits for a pilot in the bore and an occupied exit',()=>{
 const run=sky();
 run(`watch(west,[1100,0,0]);waitForMail(130);
  const e=mailShip(),mouth=asterReturnFace(e,east);
  delete e.driftRun.exit;e.pos=mouth.fix;e.returnMouth={sign:mouth.sign,aligned:true};
  flight.pos=V.mix(e.pos,east.pos,.5);
  for(let n=0;n<140;n++){worldClock+=.05;flyLonghand(e,.05)}`);
 assert.ok(run('!e.dead&&dist(e.pos,mouth.fix)<.01&&!p.mailCrossing'));
 run("watch(east,[1000,40,0]);const prior=add('traffic','Prior',V.mix(e.pos,east.pos,.6),{r:9});flyLonghand(e,.05)");
 assert.ok(run('dist(e.pos,mouth.fix)<.01'));
 run("prior.dead=true;for(let i=0;i<150&&!e.dead;i++){worldClock+=.05;flyLonghand(e,.05)}");
 assert.ok(run('e.dead&&p.mailCrossing.to===east.destination&&!p.mailCrossing.follow'));
 run('checkLonghand(89);save();startPilot("free")');
 assert.ok(run('p.mailCrossing.wait===89&&!mailShip()'));
 run('checkLonghand(2)');
 assert.ok(run('!p.mailCrossing&&!mailShip()'));
});

test('mission arrivals and other passages cannot create a second postbag',()=>{
 const run=sky();
 run("watch(west,[1000,0,0]);p.mission={source:'story'};waitForMail(140)");
 assert.ok(run('!mailShip()&&!longhandDesk()'));
 run("p.mission=null;p.mailCrossing={from:'New London',to:'Cambridge',wait:0};receiveLonghand('New London',{kind:'hole'})");
 assert.ok(run('!p.mailCrossing&&!mailShip()'));
});

test('the Crownwell line adds no permanent route to the campaign table',()=>{
 const run=sky('New London');
 assert.ok(run("gridRing(['Waterloo Station → gate:Cambridge',0]).gridRings.length===13"));
 assert.equal(run("authoredLaneRoutes['New London'].length"),2);
 run("save();delete p.glassLine;localStorage.setItem(slotKey(p.slot),JSON.stringify(p));startPilot('free')");
 assert.ok(run("!p.glassLine&&!mailChart()&&!gridRing(['Waterloo Station → gate:Cambridge',0])"));
 run("p.slot='classic';p.chapter=4;arrive('New London')");
 assert.ok(run("!gridRing(['Waterloo Station → gate:Cambridge',0])&&!mailShip()"));
});

test('the concourse holds the first release for a reading pilot and saves that hold',()=>{
 const run=sky('New London');
 run(`dockAt(laneRoutePort(mailEnds[p.system].port));
  for(let i=0;i<400;i++)updateNpcPort(mailShip(),.1);
  save();startPilot('free');`);
 assert.ok(run("mailShip().npcPort.holdDocked&&mailShip().docked"));
 run("doAction('launch');for(let n=0;n<300&&mode==='approach';n++)approachFrame(.05)");
 assert.ok(run("mode==='flight'&&!mailShip().npcPort.holdDocked"));
});

test('a partial bag or a missing stamp cannot authorize a delivery',()=>{
 const run=sky('Omega-3');
 run(`const desk=laneRoutePort(mailEnds[p.system].port);
  dockAt(desk);const e=mailShip();
  e.driftRun.origin='New London';e.cargo={'Consumer Goods':32};
  e.scanReport={cargo:{...e.cargo}};p.glassPost={marks:[0,1]};
  signLonghand(e,desk);`);
 assert.ok(run("!p.glassPost.desk"));
 run(`p.glassPost.marks.push(2);
  e.cargo['Consumer Goods']--;signLonghand(e,desk);
  doAction('longhand:door');`);
 assert.ok(run("!p.glassPost.desk&&!p.glassPost.choice"));
});

test('a manual release cancels rejoining on the other side',()=>{
 const run=sky();
 run(`watch(west,[1100,0,0]);waitForMail(125);
  p.mailRejoin=true;transit={passagePhase:'in',e:west,age:.5,end:flight.pos.slice()};
  manualFlight(false);`);
 assert.ok(run("!p.mailRejoin&&!pendingCourier()"));
});

test('the live watch starts keep an unobstructed berth for both incoming hulls',()=>{
 for(const system of ['New London','Omega-3'])assert.ok(watchPostGate(system)>560);
});
