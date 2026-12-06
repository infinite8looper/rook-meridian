import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a surveyed reciprocal releases a stopped pilot on its own rotated ring and keeps the pose on reload',()=>{
 const {run}=game();
 run(`p.slot='free';arrive('Hamburg');
  const mouths=world.filter(e=>e.kind==='hole'&&e.destination==='Frankfurt');
  const enter=n=>placeJumpArrival({e:{kind:'hole',portalIndex:mouths[n].portalIndex},previous:'Frankfurt',axis:[0,1,0]});
  enter(0);const first=dist(flight.pos,mouths[0].pos);
  const mouth=mouths[1];mouth.pitch=.97;mouth.roll=-.42;
  const basis=V.basis(mouth.yaw,mouth.pitch,mouth.roll);enter(1);
  const offset=V.sub(flight.pos,mouth.pos),radial=Math.hypot(V.dot(offset,basis[0]),V.dot(offset,basis[1]));
  const normal=V.dot(offset,basis[2]),up=V.dot(flight.direction[1],basis[1]),nose=V.dot(flight.direction[2],basis[2]);
  const stopped=flight.speed===0&&flight.throttle===0&&V.len(flight.vel)===0;
  const pose=[...flight.pos,flight.yaw,flight.pitch,flight.roll];save();startPilot('free');`);
 assert.ok(run('Math.abs(first-Math.hypot(350,500))<1e-7&&Math.abs(radial-500)<1e-7&&Math.abs(normal+350)<1e-7'));
 assert.ok(run('up>1-1e-12&&nose< -1+1e-12&&stopped'));
 assert.ok(run('JSON.stringify(pose)===JSON.stringify([...flight.pos,flight.yaw,flight.pitch,flight.roll])'));
 assert.ok(run('flight.throttle===0&&flight.speed===0&&flight.holeArrivalRest'));
 assert.ok(run('flight.throttle=.5;save();!p.loc.holeArrivalRest'));
});

test('arrival seeks a clear azimuth when an obstacle blocks the following 180 m, and leaves an enclosed ring safely',()=>{
 const {run}=game();
 run(`p.slot='free';arrive('Hamburg');
  const port=world.find(e=>e.kind==='hole'&&e.destination==='Frankfurt'),basis=V.basis(port.yaw);
  world=[port];hazardZones=[];const random=Math.random;Math.random=()=>0;
  const nose=V.mul(basis[2],-1),base=jumpHoleReleasePosition(port,basis);
  const blocker=add('planet','Test moon',V.add(base,V.mul(nose,150)),{r:40,scale:40,uninhabited:true});
  const alternate=jumpHoleReleasePosition(port,basis);
  const beyond=V.add(alternate,V.mul(nose,180));
  const altClear=segmentGap(alternate,beyond,blocker.pos);
  world=[port];hazardZones=[{pos:port.pos,star:{lethalRadius:950,lethalCenter:port.pos}}];
  const outside=jumpHoleReleasePosition(port,basis);
  Math.random=random;`);
 assert.ok(run('dist(base,blocker.pos)>blocker.r+pilotModelRadius()&&dist(base,alternate)>1&&altClear>blocker.r+pilotModelRadius()'));
 assert.ok(run('Math.abs(dist(port.pos,alternate)-Math.hypot(500,350))<1e-7'));
 assert.ok(run('dist(port.pos,outside)>950+pilotModelRadius()&&segmentGap(outside,V.add(outside,V.mul(nose,180)),port.pos)>950+pilotModelRadius()'));
});

test('the Tau-37 return clears the fitted rock gun beside its Omicron Alpha release ring',()=>{
 const {run}=game();
 run(`p.slot='free';arrive('Omicron Alpha');
  const hole=world.find(e=>e.kind==='hole'&&e.destination==='Tau-37'),watch=world.find(e=>e.name==='Driftside watch 2');
  const basis=V.basis(hole.yaw,hole.pitch,hole.roll),nose=V.mul(basis[2],-1);
  const intended=mountToWorld([500,0,-350],hole.pos,basis,1);
  const sweep=from=>strikeContact(watch,fittedPilotSweep(from,V.add(from,V.mul(nose,180))).mesh);
  const oldRandom=Math.random;Math.random=()=>0;
  const actual=jumpHoleReleasePosition(hole,basis);Math.random=oldRandom;`);
 assert.ok(run('sweep(intended)&&!sweep(actual)&&dist(actual,intended)>1'));
 assert.ok(run('Math.abs(dist(actual,hole.pos)-Math.hypot(350,500))<1e-7'));
});

test('a pre-survey airborne sector and an authored mission keep their established arrival behaviour',()=>{
 const {run}=game();
 run(`p.slot='free';arrive('Hamburg');const port=world.find(e=>e.kind==='hole'&&e.destination==='Frankfurt');
  const origin={e:{kind:'hole',portalIndex:port.portalIndex},previous:'Frankfurt',axis:[1,0,0]};
  delete p.jumpHoleSurveys.Hamburg;
  flight.pos=V.add(port.pos,[0,67,0]);save();const old=flight.pos.slice();startPilot('free');
  const retained=dist(old,flight.pos)===0;placeJumpArrival(origin);const legacy=flight.speed;
  p.jumpHoleSurveys.Hamburg=true;p.mission={source:'story',index:0,step:0};placeJumpArrival(origin);const story=flight.speed;`);
 assert.ok(run('retained&&legacy===60&&story===60'));
});
