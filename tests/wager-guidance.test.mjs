import assert from 'node:assert/strict';
import test from 'node:test';
import {rehearseWager,wagerVisit} from '../scripts/play/wager-pilot.mjs';

test('accept, postpone, fly all 22 timing gates, request a berth and keep the selected chart after Continue',async()=>{
 const run=wagerVisit();
 await rehearseWager(run,id=>{
  switch(id){
   case 'holliswatch':
    assert.match(run('brief()'),/Neither choice/);break;
   case 'hollisagain':
    assert.match(run('brief()'),/Return to Hollis.*Visit the lounge bar/);break;
   case 'wagergrid':
    assert.match(run('brief()'),/Quill.*Founders.*Launch/);break;
   case 'wagerlights':
    assert.equal(run('page'),'wagerStart');
    assert.match(run('brief()'),/Acknowledge.*Boost/);break;
   case 'wagerfinish':
    assert.equal(run('wagerState().passed'),22);
    assert.match(run('brief()'),/Rook wins.*Request a berth/);
    assert.equal(run('helmButton().textContent'),'Request a berth');break;
   case 'wagerdeck':
    assert.equal(run('wagerRoom()'),'winner');
    assert.match(run('brief()'),/in person.*landing deck/);break;
   case 'orechart':
    assert.match(run('brief()'),/surveyed approach/);break;
  }
 });
 run("reply('chartRoute');resume()");
 assert.match(run('brief()'),/Copy the outer five-ring lane/);
 run("reply('next');resume()");
 assert.match(run('brief()'),/route is in the notebook/);
 run("reach('parting')");
 assert.match(run('brief()'),/Launch for Bellwether/);
 run('reach(null);resume()');
 assert.equal(run('p.notebook[hollisChartKey].oreChart.length'),4);
 assert.match(run('brief()'),/Quill is at Bellwether.*Launch.*outer five-ring lane/);
});

test('the offer keeps the prize private and the grid button uses the selected course',()=>{
 const run=wagerVisit();
 assert.match(run('brief()'),/Senet needs Quill.*bartender/);
 run("reach('door');reply('fare');reach('offer');resume()");
 assert.match(run('ui.innerHTML'),/Beat Hollis.*22 gates/);
 assert.doesNotMatch(run('ui.innerHTML'),/Bellwether|artifact/i);
 run("reply('sign');reach(null);reply('long');resume()");
 assert.match(run('brief()'),/Long circuit/);
 run("reply('founders');doAction('launch');finishApproach();keyFlight('Escape',{});clearFlightTarget()");
 assert.match(run('brief()'),/Go To/);
 assert.match(run('helmButton().dataset.action'),/^wagerhelm:KeyN/);
 run("tapHelm();const old=helmButton().dataset.action");
 assert.match(run('old'),/^wagerhelm:F2/);
 run('tapHelm();doAction(old)');
 assert.ok(run('flight.auto===wagerObjective().id&&helmButton().hidden'));
});

test('old in-progress races retain their original arc, including the next gate',()=>{
 const run=wagerVisit();
 run(`reach('door');reply('watch');reach('offer');reply('sign');reach(null);
 const rival={},saved={time:1,rivalPassed:0};
 flyTimedRival(rival,saved,1,(i,d)=>foundersRivalLeg(i,d,false));
 const expected=JSON.parse(JSON.stringify(saved)),actual=JSON.parse(JSON.stringify(saved));
 expected.time=actual.time=4;
 flyTimedRival({},expected,3,(i,d)=>foundersRivalLeg(i,d,false));
 flyFoundersRival({},actual,3)`);
 assert.equal(run('actual.portStart'),false);
 assert.ok(run('actual.rivalPassed>=1&&dist(expected.rivalPos,actual.rivalPos)<.001'));
});

test('a hit from a Briar Front interceptor keeps the Wager docking order unless the pilot targets the attacker',()=>{
 const run=wagerVisit();
 run(`p.port=null;p.mission=null;p.wagerCourse=true;p.wagerPath=['Dublin'];spawnLocal();mode='flight';
 const carrier=laneRoutePort('Battleship Wager');
 flight.pos=V.add(carrier.pos,[0,0,-3000]);objectiveId=focusId=carrier.id;
 const attacker=add('enemy','Mollys interceptor',V.add(flight.pos,[0,0,400]),{model:1,hull:740,r:6});
 flight.lastHit=simTime;refreshOrders()`);
 assert.ok(run('radioThreat(attacker)'));
 assert.match(run('currentTask().action.press'),/^wagercoursehelm:.*\/F3$/);
 run('focusId=attacker.id;refreshOrders()');
 assert.equal(run('currentTask().action.object'),'Briar Front interceptor');
 run('focusId=carrier.id;refreshOrders()');
 assert.match(run('currentTask().action.press'),/^wagercoursehelm:.*\/F3$/);
});

test('Greenwater release clears the carrier and leaves a sightline toward the Wager',()=>{
 const run=wagerVisit();
 run(`p.port=null;p.mission=null;p.wagerCourse=true;p.wagerPath=['Leeds','New London','Dublin'];spawnLocal();
 const start=wagerApproachLane(),end=getE(start.mate);
 const axis=V.unit(V.sub(end.pos,start.pos)),free=V.add(end.pos,V.mul(axis,95));
 const flagship=laneRoutePort('Battleship Blackwater'),toWager=V.unit(V.sub(laneRoutePort('Battleship Wager').pos,free));`);
 assert.ok(run("dist(free,flagship.pos)>flagship.r+350"));
 assert.equal(run('raySphere(free,toWager,flagship.pos,flagship.r+150)'),null);
 assert.equal(run('raySphere(free,axis,flagship.pos,flagship.r+150)'),null);
 assert.equal(run('initialPortDisplay()'),'orders');
 assert.equal(run("flight.portDisplay='ship';initialPortDisplay()"),'ship');
});
