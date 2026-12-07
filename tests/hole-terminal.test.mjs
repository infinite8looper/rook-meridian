import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a dock request lights only its own terminal inside 2.5 km and holds the clock across two users',()=>{
 const {run}=game();
 run(`arrive('Hamburg');
  const [a,b]=world.filter(e=>e.kind==='hole'&&e.destination==='Frankfurt');
  const mount=mountToWorld([.146,-.438,-28.1581],a.pos,V.basis(a.yaw,a.pitch,a.roll),1);
  worldClock=20;holdHoleTerminal(a,V.add(mount,[2501,0,0]));const tooFar=!a.holeDoor;
  holdHoleTerminal(a,V.add(mount,[2499,0,0]));const dark=holeActivationAge(a,21);
  const flashed=holeActivationAge(a,21.1);worldClock=22;holdHoleTerminal(a,mount);
  const kept=holeActivationAge(a,24),closing=holeActivationAge(a,27);
  worldClock=28;holdHoleTerminal(a,mount);const reset=holeActivationAge(a,29.1);`);
 assert.ok(run('tooFar&&dark===undefined&&Math.abs(flashed-.1)<1e-8'));
 assert.ok(run('kept===3&&closing===6&&Math.abs(reset-8.1)<1e-8&&!b.holeDoor'));
});

test('passing a jump hole or selecting Go To leaves it dark and F3 starts its terminal before transit',()=>{
 const {run}=game();
 run(`arrive('Hamburg');const hole=world.find(e=>e.kind==='hole'&&e.destination==='Frankfurt');
  flight.pos=V.add(hole.pos,[0,0,1300]);flight.vel=[0,0,0];flight.throttle=0;
  updateFlight(.05);const pass=!hole.holeDoor;
  maneuver('goto',hole);updateFlight(.05);const goto=!hole.holeDoor;manualFlight();
  maneuver('dock',hole);updateFlight(.05);const opened=hole.holeDoor?.openedAt;
  for(let i=0;i<24;i++)updateFlight(.05);
  const age=gateFieldState(hole,worldClock).holeActivationAge;
  manualFlight();const remaining=hole.holeDoor.closeAt-worldClock;
  save();const slot=p.slot;startPilot(slot);const loaded=world.find(e=>e.name===hole.name);
  const restored=gateFieldState(loaded,worldClock).holeActivationAge;`);
 assert.ok(run('pass&&goto&&Number.isFinite(opened)&&age>0&&age<.3'));
 assert.ok(run('Math.abs(restored-age)<1e-7&&Math.abs(loaded.holeDoor.closeAt-worldClock-remaining)<1e-7'));
 run("arrive('Frankfurt');const far=world.find(e=>e.kind==='hole'&&e.destination==='Hamburg');");
 assert.equal(run('gateFieldState(far,worldClock).holeActivationAge'),undefined);
});
