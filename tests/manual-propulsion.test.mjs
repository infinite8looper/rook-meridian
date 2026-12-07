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
