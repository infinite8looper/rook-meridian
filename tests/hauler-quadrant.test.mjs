import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function hauler(){
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Capstan');flight.throttle=.4;
  const rail={held:new Set()}, control={closest:()=>rail,disabled:false};
  const press=(id,code)=>beginConsoleHold(id,code,control);
  const advance=n=>{for(let i=0;i<n;i++)updateFlight(.04)};
  const forwardSpeed=()=>V.dot(flight.vel,flight.direction[2]);`);
 return run;
}

test('the closed-console quadrant reverses and boosts through real ship propulsion; dead controls and other hands stay independent',()=>{
 const run=hauler();
 run(`press(4,'KeyX');advance(100);const backing=forwardSpeed();
  consoleHolds.set(5,'KeyJ');clearHaulerHolds({drive:rail});
  const released=!pilotHeld('KeyX')&&consoleHeld('KeyJ');consoleHolds.delete(5);
  keyFlight('KeyZ',{});press(8,'Tab');advance(20);
  const burn=flight.boost&&flight.engineKill&&flight.thruster<100&&forwardSpeed()>80;
  clearHaulerHolds({drive:rail});control.disabled=true;press(9,'KeyX');advance(1)`);
 assert.ok(run('backing<0&&released&&burn&&!pilotHeld("KeyX")&&!flight.boost&&flight.engineKill&&flight.throttle===.4'));
});

test('cold Continue restores throttle and the latched cut with its drift; a momentary grip releases',()=>{
 const run=hauler();
 run(`keyFlight('KeyZ',{});press(8,'Tab');advance(20);const savedSpeed=forwardSpeed();
  save();startPilot('free');const resumed=flight.engineKill&&!pilotHeld('Tab')&&flight.throttle===.4;
  const preserved=forwardSpeed();setCockpitThrottle(40);`);
 assert.ok(run('resumed&&Math.abs(preserved-savedSpeed)<1e-7&&!flight.engineKill&&flight.throttle===.4'));
});

test('hauler controls fit every registered hauler and keep distinct portrait hit regions',()=>{
 const run=hauler();
 for(const width of [320,390,768]){
  const knobs=Array.from(run(`haulerDriveSeats.map((_,i)=>{const [l,,w]=haulerDriveBox(true,${width},844);
   return (l+haulerGripCenter(i,true)*w)*${width}/700})`));
  assert.equal(knobs.length,4);
  assert.ok(knobs[0]>=22&&knobs[3]<=width-22);
  assert.ok(knobs.slice(1).every((x,i)=>x-knobs[i]>=44));
  assert.ok(knobs[1]+22<width/2-13&&knobs[2]-22>width/2+13);
 }
 assert.equal(run("U.ships.filter(h=>cockpitFit(h).frame==='hauler').length"),17);
});
