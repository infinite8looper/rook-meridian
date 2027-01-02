import assert from 'node:assert/strict';
import test from 'node:test';
import {rehearseMine,wagerVisit} from '../scripts/play/wager-pilot.mjs';

function chart(){
 const run=wagerVisit();
 run(`reach('door');reply('fare');reach('offer');reply('sign');reach(null);
 doAction('launch');finishApproach();p.mission.wagerRevision=4;
 wagerState().phase='won';dockAt(laneRoutePort('Battleship Wager'));reach('fix')`);
 return run;
}

test('Bellwether offers the gunboat lock only when weapons are free and preserves the pressure door objective',()=>{
 const run=chart();
 run(`reach(null);doAction('launch');finishApproach();
 const battle=bellState();battle.standoff=true;setBellPhase('battle');
 const originalOrder=obj(),mine=bellPort();focusId=mine.id`);
 assert.ok(run('helmButton().hidden'));
 run('delete battle.standoff;battle.weaponsFree=true');
 assert.equal(run('helmButton().textContent'),'Target gunboat');
 assert.match(run('brief()'),/pressure doors.*Mine 100%/);
 run('tapHelm()');
 assert.ok(run('target()?.gunboat&&obj()===originalOrder'));
});

test('corridor sweeps clear the centre but hit both Bellwether’s built-in lock and Wager’s separate gallery',()=>{
 const run=chart();
 run("reach(null);doAction('launch');finishApproach()");
 const probes=run(`[bellPort(),laneRoutePort('Battleship Wager')].map((port,i)=>{
  const frame=berthFrame(port),delta=V.mul(frame.axis,-132);
  const sweep=x=>{
   const start=mountToWorld([x,0,120],frame.mouth,frame.basis,1);
   return yardCorridorContact(port,frame,start,delta,2);
  };
  // Sweep from 120 m outside to 12 m inside, once down the clear
  // centreline and once across each lock's starboard door jamb.
  return {separate:!!frame.mesh,clear:!sweep(0),jamb:sweep(i?18:36)?.distance};
 })`);
 assert.equal(probes[0].separate,false);
 assert.equal(probes[1].separate,true);
 for(const probe of probes)assert.ok(probe.clear&&probe.jamb>105&&probe.jamb<120,JSON.stringify(probe));
});

test('the surveyed flight reveals the hail, releases docking and brings Quill back to the instruments',async()=>{
 const run=chart();
 await rehearseMine(run,id=>{
  switch(id){
   case 'oredeparture':
    assert.match(run('brief()'),/Quill.*Launch.*surveyed/);break;
   case 'minehail':
    assert.match(run('brief()'),/distress call.*on hold/);
    assert.ok(run('helmButton().hidden'));
    run("advanceUntil(()=>bellState().onAir==='refuseBoarding',45)");
    assert.match(run('brief()'),/Pike’s reply/);break;
   case 'minelock':
    assert.equal(run('helmButton().textContent'),'Dock at Bellwether');
    assert.match(run('brief()'),/loading apron.*Dock/);break;
   case 'quillproof':
    assert.match(run('brief()'),/Describe her field print\.$/);
    run("doAction('dock:bellWindow-hoist')");
    assert.match(run('brief()'),/Return to Quill/);
    run("doAction('dock:bell')");
    assert.match(run('brief()'),/proof/);break;
   case 'longmeasure':
    assert.match(run('brief()'),/instruments.*Launch.*Long Measure/);break;
  }
 });
});

test('the outer route keeps its own rings, guide and stale button protection',()=>{
 const run=chart();
 run("reply('chartRoute');reach(null);resume();doAction('launch');finishApproach()");
 assert.match(run('brief()'),/ring 1 of 5.*Go To/);
 assert.doesNotMatch(run('brief()'),/defend|gunboat|survey fix/i);
 run("const firstTap=helmButton().dataset.action;tapHelm();advanceUntil(()=>bellState().section===1,45)");
 assert.match(run('brief()'),/ring 2 of 5.*Autopilot/);
 run("keyFlight('Escape',{});doAction(firstTap)");
 assert.ok(run('!flight.auto'));
 run("tapHelm();tapHelm();advanceUntil(()=>bellState().phase==='lamp',80)");
 assert.match(run('brief()'),/channel light/);
});

test('Quill can compare Kez’s receipt with the matching brake log after Continue',()=>{
 const run=chart();
 run(`reach(null);p.port='Bellwether Mine';p.mission.step=ClassicStory[5].steps.findIndex(s=>s.bellRoom==='mine');
 p.havenStone={evidence:'ticket',witness:'Kez Marr'};p.lastCar={matched:true};spawnLocal();stationPage('bell');doAction('bell:next')`);
 assert.match(run('brief()'),/Senet sent Rook.*Hollis supplied the route/);
 run("for(let i=0;i<4;i++)doAction('bell:next');resume()");
 assert.match(run('brief()'),/or show the lift receipt/);
 run("doAction('ticket:open')");
 assert.match(run('brief()'),/Compare the brake log/);
 run("doAction('bell:compare')");
 assert.match(run('brief()'),/Show Quill both papers/);
 run("doAction('bell:both');doAction('bell:next')");
 assert.match(run('brief()'),/Return to Quill/);
});

test('touch orders follow the actual mine control and a delayed count cannot announce a dead flight',()=>{
 const run=chart();
 run("navigator.maxTouchPoints=5;reach(null);doAction('launch');finishApproach()");
 assert.ok(run("brief().includes('Orders → '+bellMineControl(step()).label)"));
 assert.doesNotMatch(run('brief()'),/\[N\]|\[1\]/);
 run(`const s=bellState();setBellPhase('battle');s.weaponsFree=true;
 radio=null;delete s.onAir;p.mission.bellCalls=['heavyThree','watchOne'];speakBell()`);
 assert.equal(run('s.onAir'),'watchOne');
 run("p.notebook[hollisChartKey]={watchRoll:['lost','returning','lost','berthed']}");
 assert.equal(run('bellWatchReport()'),'Lost at the pressure doors · Tavi Moss · Ivo Page');
 run("p.notebook[hollisChartKey].watchRoll.fill('returning')");
 assert.match(run('bellWatchReport()'),/All four/);
});
