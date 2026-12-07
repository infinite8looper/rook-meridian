import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Texas lane tender retains both physical blue pods and its five turret collars',()=>{
 const {run}=game();
 run(`arrive('Texas');const tender=world.find(e=>e.name==='Switch Tender');
  const pose=solarWreckAttitude([-6,-20,15]);`);
 assert.ok(run('tender&&dist(tender.pos,[-35705,1000,59671])===0'));
 assert.ok(run("Models.names[tender.model]==='Two-pod Transport'&&tender.fixedTurrets===5&&tender.podPaint==='#3f6484'"));
 assert.ok(run('pose.every((angle,i)=>Math.abs(angle-[tender.pitch,tender.yaw,tender.roll][i])<1e-8)'));
 assert.deepEqual(JSON.parse(run('JSON.stringify(dawnManifest(tender).map(lot=>[lot.name,lot.count,lot.bay]))')),
  [['Gate/Lane Parts',10,0],['Gate/Lane Parts',10,1]]);
});

test('a damaged freight clamp resumes before release and each gate-parts bay settles independently',()=>{
 const {run}=game();
 run(`arrive('Texas');const wreck=()=>world.find(e=>e.name==='Switch Tender');
  const pod=i=>world.find(e=>e.kind==='salvage'&&!e.dead&&e.burialSerial===wreck().burialSerial&&e.trainBay===i);
  flight.pos=V.add(wreck().pos,[0,0,-230]);
  const trigger=retailGunDamage(10).damage;damageDawnStores(wreck(),wreck().pos,trigger*.6);save();startPilot('free');`);
 assert.ok(run('!pod(0)&&!graveState(wreck()).open&&Math.abs(graveState(wreck()).fuseDamage-trigger*.6)<1e-8'));
 run(`damageDawnStores(wreck(),wreck().pos,trigger*.4);
  const initial=[pod(0).pos.slice(),pod(1).pos.slice()];updateEnvironment(.8);
  const traveled=initial.map((pos,i)=>dist(pos,pod(i).pos));save();startPilot('free');`);
 assert.ok(run('traveled[0]>traveled[1]&&traveled[1]>0&&graveState(wreck()).bayReleaseAge===.8'));
 run(`p.cargo={Water:holdSize()-3};focusId=pod(1).id;keyFlight('KeyB',{shiftKey:true});updateSalvageTractor(.6);
  const mid=pod(1).pos.slice(),remaining=pod(1).tractor.haul;save();startPilot('free');`);
 assert.ok(run('dist(mid,pod(1).pos)<1e-8&&pod(1).tractor.haul===remaining&&!p.cargo["Gate/Lane Parts"]'));
 run('updateEnvironment(2);updateSalvageTractor(2);save();startPilot(\'free\');');
 assert.ok(run('p.cargo["Gate/Lane Parts"]===3&&pod(1).name==="Gate/Lane Parts × 7"&&pod(0).name==="Gate/Lane Parts × 10"'));
 run(`delete p.cargo.Water;keyFlight('KeyB',{});updateSalvageTractor(3);save();startPilot('free');`);
 assert.ok(run('p.cargo["Gate/Lane Parts"]===20&&!pod(0)&&!pod(1)&&wreck().salvaged'));
});

test('a safe stand-off beside a charted derelict completes the course with debris between the pilot and the hull',()=>{
 const {run}=game();
 run(`arrive('Texas');const hull=world.find(e=>e.name==='Switch Tender');
  flight.pos=V.sub(hull.pos,[0,0,hull.r+60]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  const obstacle=add('rock','Loose plating',V.sub(hull.pos,[0,0,hull.r+10]),{r:6,scale:6});
  rememberLocation(hull);plotLocalCourse(hull);
  const obstruction=autopilotObstacle(hull,flight,navigationPoint(hull));
  const range=dist(hull.pos,flight.pos);updateFlight(.04);`);
 assert.ok(run('obstruction&&range>hull.r+56&&range<hull.r+74'));
 assert.ok(run('!flight.auto&&!flight.localCourse&&target()===hull&&p.hull>0'));
});
