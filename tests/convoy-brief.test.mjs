import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function clearance(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('classic');
 Object.assign(p,{chapter:2,rank:5,system:'California',port:'California Minor',copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:7};
 spawnLocal();stationPage('concourse');launch();`);
 return run;
}

test('the chart shows every ring, rendezvous and buoy in order from actual survey fixes',()=>{
 const run=clearance();
 const legs=[...run('borderFlightChart()').matchAll(/polyline points="([^"]+)"/g)].map(m=>m[1]);
 const expected=run(`(()=>{
  const moon=laneRoutePort('California Minor'),border=laneRoutePort('San Diego Border Station');
  const xy=e=>[Math.round(64+(e.pos[0]-border.pos[0])*.0059),Math.round(52+(e.pos[2]-moon.pos[2])*.0059)];
  return [[moon,...borderEntry().gridRings.map(getE),border],
    [border,...passageSurvey.map((_,i)=>passageMark(i)),laneRoutePort('Willard Research Station')]].map(nodes=>nodes.map(xy).join(' '));
 })()`);
 assert.deepEqual([...new Set(legs)],[...expected]);
 const html=run('ui.innerHTML');
 assert.match(html,/Copper Reach.*Glass Reach Station.*Pale Reach Station/);
 assert.match(html,/Enter ring 42.*Go to Alder.*Form up with Alder.*Optional evidence.*700 m/);
 assert.equal(html.match(/datetime="PT290S"/g)?.length,2);
 assert.doesNotMatch(html,/Yard transfer/);
});

test('reviewing a replacement hull or returning to the pad never spends flight clearance',()=>{
 const run=clearance();
 run(`p.foundryWrecks={'USV Larch':{fixes:{}}};
 doAction('dock:concourse');doAction('borderlaunch');`);
 assert.ok(run("mode==='station'&&passageState().age===0"));
 run("launch()");
 assert.match(run('ui.innerHTML'),/Yard transfer.*S42.*old switch/);
 run("doAction('borderlaunch');finishApproach()");
 assert.ok(run("mode==='flight'&&passageClock(passageState())===passageClearanceSeconds"));
 assert.equal(run('passageTarget()===borderEntry()'),true);
});

test('border ring numbers stay attached to the same hardware in either direction',()=>{
 const run=clearance();
 run(`doAction('borderlaunch');finishApproach();
 const rings=borderEntry().gridRings.map(getE),exit=rings.at(-1),relay=rings[4];
 const heading=V.sub(exit.pos,rings[0].pos);`);
 assert.deepEqual([...run('rings.map(pilotSightName)')],Array.from({length:10},(_,i)=>'Ring '+(42+i)+' · Border lane'));
 assert.match(run('sensorReadout()'),/Ring 42 · Border lane/);
 assert.equal(run('pilotSightName(coupledExit(rings[0],heading))'),'Ring 51 · Border lane');
 assert.equal(run('pilotSightName(coupledExit(exit,V.mul(heading,-1)))'),'Ring 42 · Border lane');
 assert.equal(run('pilotSightName(coupledExit(relay,V.mul(heading,-1)))'),'Ring 42 · Border lane');
 assert.equal(run('passageState().boarded=true;pilotSightName(coupledExit(relay,V.mul(heading,-1)))'),'Ring 51 · Border lane');
 assert.ok(run('p.borderSurvey=0;pilotSightName(exit)===exit.name'));
});
