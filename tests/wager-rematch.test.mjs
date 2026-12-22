import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

// Reproduce missed-wager.py's touch flight without waiting for a real lap.
// Cross the plane above the rim, then fly back to the entry sight facing away.
function roundedRim(){
 const run=wagerVisit();
 run(`navigator.maxTouchPoints=5;innerWidth=844;innerHeight=390;
 reach('door');reply('watch');reach('offer');reply('sign');reach(null);
 doAction('launch');finishApproach();
 let s=wagerState();
 flight.pos=wagerGrid();wagerRival().pos=hollisGrid();stageWagerGrid();startWagerLap(s);
 const gate=wagerGate(0),axis=gate.gateAxis,above=V.add(gate.pos,[0,190,0]);
 function face(point){
  const d=V.unit(V.sub(point,flight.pos));
  flight.yaw=Math.atan2(d[0],d[2]);flight.pitch=Math.asin(d[1]);flight.roll=0;
  flight.direction=V.basis(flight.yaw,flight.pitch);
 }
 flight.cruise=true;s.previous=V.sub(above,axis);flight.pos=V.add(above,axis);
 updateWagerRace(.1);`);
 assert.match(run('brief()'),/Cancel cruise.*purple diamond/i);
 assert.doesNotMatch(run('brief()'),/\(C\)/);
 assert.equal(run('wagerControl().label'),'Cancel cruise');
 run(`doAction(wagerControl().action);
 const sight=missedFrameGuide().point;
 flight.pos=sight;face(V.sub(sight,axis));updateWagerRace(.2);`);
 return run;
}

test('phone Orders keep the turn back to gate one through Continue before offering cruise',()=>{
 const run=roundedRim();
 function checkTurn(){
  assert.ok(run('s.reentry===0&&s.missed==null&&!missedFrameGuide()&&!s.passed&&s.gateStart===0'));
  assert.match(run('brief()'),/Turn back through the gold frame/);
  assert.equal(run('wagerControl()'),undefined);
 }
 checkTurn();
 run('resume();s=wagerState()');
 checkTurn();
 run('clearFlightTarget()');
 assert.equal(run('wagerControl().label'),'Select gate 1');
 run('doAction(wagerControl().action);face(gate.pos)');
 assert.equal(run('wagerControl().label'),'Engage cruise');
 run('flight.pos=V.add(gate.pos,axis);updateWagerRace(.1)');
 assert.ok(run('s.passed===1&&s.reentry==null&&s.gateStart>0&&obj()===wagerGate(1)'));
});

test('expiry during reentry returns via the outside turn and resets the same gate for heat two',()=>{
 const run=roundedRim();
 run('s.time=29.95;updateWagerRace(.1)');
 assert.ok(run("s.failure==='expired'&&s.attempt===2&&s.regrid.leg==='turn'"));
 run('updateWagerRace(2.1);flight.pos=wagerObjective().pos.slice();updateWagerRace(.1)');
 assert.ok(run("s.regrid.leg==='grid'&&getE(flight.auto)?.wagerGrid"));
 run(`flight.pos=wagerGrid();flight.auto=null;wagerRival().pos=hollisGrid();
 for(let i=0;i<1600&&s.phase==='retry';i++){updateRadio(.1);updateWagerRace(.1)}`);
 assert.ok(run("s.phase==='countdown'&&!s.regrid&&s.reentry==null&&s.missed==null"));
 run('updateWagerRace(14.9)');
 assert.equal(run('s.phase'),'countdown');
 run('updateWagerRace(.2);resume();s=wagerState()');
 assert.ok(run("s.phase==='lap'&&s.attempt===2&&s.passed===0&&wagerTimeLeft(s)===30"));
 assert.equal(run('wagerControl().label'),'Engage cruise');
 assert.doesNotMatch(run('brief()'),/purple diamond|Turn back/);
});

test('starting from rest by touch reserves full thrust for a cruise outage without overriding later commands',()=>{
 const run=wagerVisit();
 run(`navigator.maxTouchPoints=5;
 reach('door');reply('watch');reach('offer');reply('sign');reach(null);
 doAction('launch');finishApproach();const s=wagerState();
 flight.pos=wagerGrid();wagerRival().pos=hollisGrid();stageWagerGrid();startWagerLap(s);
 const start=wagerControl().action;
 doAction(start+'-old');`);
 assert.equal(run('flight.throttle'),0);
 run('doAction(start)');
 assert.ok(run('flight.charge>0&&flight.throttle===1&&projectorDriveLevels()[1]===1'));
 run('flight.charge=0;p.cruiseDisabled=4');
 assert.match(run('brief()'),/Cruise out.*Boost/);
 run('p.cruiseDisabled=0;setCockpitThrottle(0);doAction(wagerControl().action)');
 assert.ok(run('flight.throttle===0&&flight.charge>0'));
});
