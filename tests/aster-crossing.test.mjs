import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function group(south=true){
 const {run}=game();
 run(`arrive('Kepler');spawnClock=1e6;
 const south=${south},destination=south?'Colorado':'Shikoku',portName=south?'Pueblo Station':'Deshima Station';
 const gate=()=>laneRoutePort('gate:'+destination),dock=()=>laneRoutePort(portName);
 const cargo=()=>world.filter(e=>e.asterGroup===16&&!e.dead);
 const lead=()=>cargo()[0],pilot=()=>getE(flight.auto),reload=()=>{save();startPilot('free')};
 const leave=e=>{e.pos=gate().pos.slice();flyAsterTrade(e,.05)};
 const complete=()=>updateTransit(transit.duration-transit.age);
 const cross=()=>{if(!transit)transitStart(gate());complete();complete()};
 p.asterTraffic={heartbeat:3,next:17};
 for(const [i,role] of ['transport','escort'].entries()){
  const e=createAsterTrader(0,role,i,16,false,south,V.add(gate().pos,[0,0,-150-i*160]));
  e.asterLeg='gate';
 }
 flight.pos=V.add(gate().pos,[300,0,-400]);
 flight.vel=[0,0,0];flight.speed=0;
 maneuver('formation',lead())`);
 return run;
}

for(const south of [true,false])test('Aster '+(south?'south':'north')+' freight stays together through clearance, both tunnels and Continue',()=>{
 const run=group(south);
 assert.ok(run(`lead().health-=8;lead().cargo={Oxygen:17};scanShip(lead());
  const before=lead().health,birth=lead().hullBirth;
  cargo()[1].mineStock=4;leave(cargo()[1]);reload();
  pilot()===lead()&&cargo().length===1&&p.asterCrossing.ships.length===1`));
 assert.ok(run("leave(lead());reload();pilot()===gate()&&flight.autoMode==='dock'"));
 assert.ok(run("transitStart(gate());reload();transit.passagePhase==='launch'"));
 assert.ok(run("complete();reload();transit.passagePhase==='out'"));
 assert.ok(run("complete();reload();transit.passagePhase==='in'&&cargo().length===2"));
 assert.ok(run("complete();reload();pilot()===lead()&&flight.autoMode==='formation'&&lead().asterSlot===0"));
 assert.ok(run(`p.system===destination&&lead().health===before&&lead().hullBirth===birth&&
  lead().scanReport.destination===portName&&npcCargo(lead()).Oxygen===17&&cargo()[1].mineStock===4&&
  cargo().every(e=>getE(e.routeDestination)===dock())`));
 assert.ok(run(`const entry=berthFrame(dock(),lead()).exit;
  lead().pos=entry;lead().vel=[0,0,0];flyAsterTrade(lead(),.05);reload();
  flight.auto==null&&lead().npcPort.phase==='approach'`));
 assert.ok(run(`const first=lead();for(let i=0;i<600&&!first.dead;i++)updateNpcPort(first,.05);
  first.dead&&p.log.some(line=>line.includes('Cargo delivered'))`));
 run("reload()");
 assert.equal(run("cargo().length"),1);
});

test('watching from a distance, flying a mission or leaving formation never orders a jump',()=>{
 for(const change of ['manualFlight()','flight.pos=[0,0,0]','p.mission={source:"story"}','recordAggression(lead())']){
  const run=group();
  run(change+';leave(lead());leave(lead());saveAsterDelivery()');
  assert.ok(run('!p.asterCrossing&&!transit&&flight.autoMode!=="dock"'),change);
 }
});

test('a manual break before clearance cancels the escort even after Continue',()=>{
 const run=group();
 assert.ok(run("leave(lead());leave(lead());!!p.asterCrossing?.jump"));
 assert.ok(run("manualFlight();reload();!p.asterCrossing&&flight.auto==null"));
});

test('setting a different arrival order keeps the freight in space and the pilot on the new heading',()=>{
 const run=group(false);
 run(`leave(lead());leave(lead());cross();
  transit.arrivalOrder={target:chartHelmContact(dock()),kind:'goto'};complete()`);
 assert.ok(run("pilot()===dock()&&flight.autoMode==='goto'&&cargo().length===2"));
});

test('a helm override cancels clearance without needing a save or a second command',()=>{
 const run=group();
 run('leave(lead());leave(lead());toggleCruise();updateFlight(.03)');
 assert.ok(run('!p.asterCrossing&&!transit&&flight.auto==null'));
});

test('a dead member stays behind and the surviving formation resumes at cruise speed',()=>{
 const run=group();
 run(`cargo()[1].dead=true;leave(lead());cross();complete();
  flight.vel=[320,0,175];flight.cruise=true;lead().cruise=true;reload()`);
 assert.ok(run('cargo().length===1&&pilot()===lead()&&lead().cruise&&flight.cruise&&flight.speed===V.len([320,0,175])'));
 assert.ok(run('manualFlight();reload();cargo().length===1&&flight.auto==null'));
});

test('each freight station keeps the delivery turning circle clear of generated rocks',()=>{
 const run=group();
 for(const [system,name] of [['Shikoku','Deshima Station'],['Colorado','Pueblo Station']]){
  assert.ok(run(`arrive('${system}');world.filter(e=>e.kind==='rock').every(e=>{
   const port=laneRoutePort('${name}');return dist(e.pos,port.pos)>=port.r+e.r+310;
  })`),name);
 }
});

test('a blackout during the Four Winds ride releases both ships in place and survives Continue',()=>{
 const run=group(false);
 run(`leave(lead());leave(lead());cross();complete();
  const ring=npcRouteLane(lead(),dock()),ref=escortLaneKey(ring);
  lead().pos=ring.pos.slice();flight.pos=V.add(ring.pos,[30,0,0]);startNpcLane(lead(),ring);
  const advance=()=>{updateTransit(.05);updateNpcLane(lead(),.05)};
  for(let i=0;i<80;i++)advance();
  const point=lead().pos.slice();
  reload()`);
 assert.ok(run("transit.formation===lead().id&&lead().npcLane===transit.path&&dist(point,lead().pos)<.01"));
 assert.ok(run("damageLane(escortRing(ref),200);advance();!transit&&!lead().npcLane&&dist(point,lead().pos)<.01"));
 assert.ok(run(`simTime+=7;reload();
  const offline=escortRing(ref);
  laneOffline(offline)&&Math.abs(offline.disabledUntil-simTime-23)<1e-6&&flight.auto==null`));
 assert.ok(run('simTime+=24;updateLaneRepairs();!laneOffline(offline)&&offline.laneHull===180'));
});
