import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(){
 const {run}=game();
 run(`p=newPilot('free');spawnLocal();enterFlight();flight.pos=[12000,3000,42000];flight.vel=[0,0,0];flight.throttle=0;
 const frame=(n=1)=>{for(let i=0;i<n;i++)updateFlight(1/120)};
 const hold=(key,n)=>{keys.add(key);frame(n);keys.delete(key)};
 const longitudinal=()=>V.dot(flight.vel,flight.direction[2]);`);
 return run;
}
const close=(a,b,eps=.0001)=>assert.ok(Math.abs(a-b)<eps,`expected ${b}, got ${a}`);

test('manual throttle and reverse combine with the fitted auxiliary, and release returns to the selected throttle',()=>{
 for(const throttle of [0,.5,1]){
  const run=pilot(),speed=run('ship().speed');
  run(`flight.throttle=${throttle};hold('Tab',360)`);
  close(run('longitudinal()'),speed*(1.5+throttle));
  run("keys.add('KeyX');hold('Tab',360)");
  close(run('longitudinal()'),speed*1.3);
  run('frame(360)');close(run('longitudinal()'),-speed*.2);
  run("keys.clear();frame(360)");close(run('longitudinal()'),throttle*speed);
 }
});

test('five-second manual cruise charge permits a boost while spooling, and reverse cancels charge or cruise',()=>{
 for(const charged of [false,true]){
  const run=pilot();
  run("keyFlight('KeyC',{});hold('Tab',60);const reserveDuringCharge=flight.thruster;frame(539)");
  close(run('flight.charge'),1/120);assert.equal(run('flight.cruise'),false);
  assert.ok(run('reserveDuringCharge')<100);
  if(charged){run('frame(2)');assert.equal(run('flight.cruise'),true)}
  run("hold('KeyX',240)");assert.equal(run('flight.cruise'),false);assert.equal(run('flight.charge'),0);assert.ok(run('pilotSpeedReading()')<0);
  close(run('longitudinal()'),-run('ship().speed')*.2,.01);
 }
});

test('manual throttle takes a second across its range and zero cancels cruise',()=>{
 const run=pilot();run("hold('KeyW',30)");close(run('flight.throttle'),.25);
 run("hold('KeyW',90);keyFlight('KeyC',{});hold('KeyS',121)");
 assert.equal(run('flight.throttle'),0);assert.equal(run('flight.charge'),0);assert.equal(run('flight.cruise'),false);
});

test('a saved drift or partially charged engine resumes exactly; legacy pilots retain their original launch defaults',()=>{
 for(const charge of [false,true]){
  const run=pilot();run("flight.throttle=.3;flight.vel=[40,18,310];"+(charge?"keyFlight('KeyC',{})":"keyFlight('KeyZ',{})")+";frame(61);const state=()=>JSON.stringify([flight.pos,flight.vel,flight.throttle,flight.thruster,flight.engineKill,flight.cruise,flight.charge]);const before=state();save();startPilot('free')");
  assert.ok(run('before===state()'));
  run("const old=readStore(slotKey('free'),null);delete old.loc.manualDrive;localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free')");
  assert.ok(run('flight.engineKill===false&&flight.cruise===false&&!flight.charge&&flight.speed===0'));
 }
});

test('ordinary idle, powered and reversing pilots reopen at the same pose and world velocity',()=>{
 for(const motion of ['idle','powered','reverse']){
  const storage=new Map(),{run}=game({storage});
  run(`flight.pos=[12000,3000,42000];flight.yaw=.71;flight.pitch=-.28;flight.roll=.53;flight.controlBank=.13;
   adjustPilotThrottle(${motion==='idle'?0:.37});${motion==='reverse'?"keys.add('KeyX');":''}
   for(let i=0;i<30;i++)updateFlight(1/120);
   openPage('pause');doAction('home')`);
  const saved=JSON.parse(storage.get('sirius.pilot.3.free')).loc;
  assert.equal(saved.manualDrive.throttle,motion==='idle'?0:.37);
  const cold=game({storage,startFree:false}).run;
  cold("doAction('slot:free')");
  const state=JSON.parse(cold('JSON.stringify({pos:flight.pos,vel:flight.vel,speed:flight.speed,throttle:flight.throttle,rotation:[flight.yaw,flight.pitch,flight.roll,flight.controlBank],reading:pilotSpeedReading()})'));
  assert.deepEqual(state.pos,saved.pos);assert.deepEqual(state.vel,saved.manualDrive.vel);
  close(state.speed,Math.hypot(...state.vel));assert.equal(state.throttle,saved.manualDrive.throttle);
  assert.deepEqual(state.rotation,[saved.yaw,saved.pitch,saved.roll,saved.controlBank]);
  if(motion==='reverse')assert.ok(state.reading<0);
  cold('for(let i=0;i<240;i++)updateFlight(1/120)');
  if(motion==='idle'){
   assert.equal(cold('flight.speed'),0);
   assert.deepEqual(JSON.parse(cold('JSON.stringify(flight.pos)')),saved.pos);
  }else assert.ok(cold('pilotSpeedReading()')>0);
 }
});

test('automated flight and docking keep their own helm snapshots, and older drives keep their fallback',()=>{
 const run=pilot();
 for(const toggle of ["flight.auto=world[0].id","flight.sequence={}", "warp={}", "transit={lane:true}", "p.port='Manhattan'", "mode='approach'"]){
  assert.equal(run(`flight.auto=flight.sequence=warp=transit=p.port=null;mode='flight';${toggle};Object.keys(savedManualDrive()).length`),0);
 }
 run("mode='flight';save();const old=readStore(slotKey('free'),null);delete old.loc.manualDrive;localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free')");
 assert.equal(run('flight.throttle'),.5);assert.equal(run('flight.speed'),0);
 run("old.loc.holeArrivalRest=true;localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free')");
 assert.equal(run('flight.throttle'),0);assert.equal(run('flight.speed'),0);
});

test('a manual flight keeps the selected chart bearing without following it on reload',()=>{
 const storage=new Map(),{run}=game({storage});
 run(`focusId=laneRoutePort('gate:Alaska').id;flight.pos=frostlineLanePoint(5300,525);
  flight.vel=[0,51,0];save()`);
 const key='sirius.pilot.3.free',pilot=JSON.parse(storage.get(key));
 assert.equal(pilot.loc.manualDrive.focus.kind,'gate');
 const cold=game({storage,startFree:false}).run;
 cold("doAction('slot:free')");
 assert.ok(cold("target()===laneRoutePort('gate:Alaska')&&!flight.auto&&frostlineLaneReading().warning"));
 for(const invalid of [{system:'Alaska'},{focus:null},{focus:{kind:'gate',name:'Missing',pos:[0,0,0]}}]){
  const record=structuredClone(pilot);
  Object.assign(record.loc.manualDrive,invalid);storage.set(key,JSON.stringify(record));
  const fallback=game({storage,startFree:false}).run;
  fallback("doAction('slot:free')");
  assert.ok(fallback("target()!==laneRoutePort('gate:Alaska')&&!flight.auto&&flight.vel[1]===51"));
 }
});
