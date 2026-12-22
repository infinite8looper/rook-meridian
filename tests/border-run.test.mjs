import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function crossing(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('classic');
 Object.assign(p,{chapter:2,rank:5,system:'California',port:'California Minor',copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:7};
 spawnLocal();stationPage('concourse');launch();doAction('borderlaunch');finishApproach();
 const exit=()=>getE(borderEntry().mate),kade=()=>passageShip('kade');
 const reload=(old=false)=>{
  save();if(old)delete p.mission.copperRide.sight;
  const backup=JSON.stringify(p);readStore=()=>JSON.parse(backup);startPilot('classic')
 };
 flight.pos=V.add(borderEntry().pos,[0,0,40]);transitStart(borderEntry());`);
 return run;
}

test('border sight follows the far aperture through reload and the controller on release',()=>{
 const run=crossing();
 assert.ok(run("transit.lane&&target()===exit()&&obj()===exit()&&passageTarget()===exit()"));
 run("updatePlayerLane(transit.duration/2);const age=transit.age;reload()");
 assert.ok(run("transit.age===age&&target()===exit()&&obj()===exit()"));
 run("reload(true)");
 assert.ok(run("transit.age===age&&target()===exit()&&obj()===exit()"));
 run("updatePlayerLane(transit.duration)");
 assert.ok(run("!transit&&target()===obj()&&obj()===laneRoutePort('San Diego Border Station')"));
 run("reload()");
 assert.ok(run("!p.mission.copperRide&&passageState().phase==='clearance'&&target()===obj()"));
});

test('manual sight survives a mid-lane Continue, without changing the escort destination',()=>{
 const run=crossing();
 run("updatePlayerLane(3);focusId=null;reload()");
 assert.ok(run("target()==null&&obj()===exit()"));
 run("focusId=kade().id;reload()");
 assert.ok(run("target()===kade()&&obj()===exit()"));
 run("updatePlayerLane(transit.duration)");
 assert.ok(run("target()===kade()&&obj()===laneRoutePort('San Diego Border Station')"));
});

test('an interrupted ride can reacquire its exit without replaying the boarding conversation',()=>{
 const run=crossing();
 run(`transit=null;const rings=borderEntry().gridRings.map(getE),relay=rings[6];
 flight.pos=V.add(relay.pos,[40,0,0]);focusId=relay.id;transitStart(relay)`);
 assert.ok(run('transit?.e===relay&&target()===exit()&&obj()===exit()'));
 assert.equal(run("passageState().calls.filter(c=>c==='cargo').length"),1);
 run('reload();updatePlayerLane(transit.duration)');
 assert.ok(run("passageState().phase==='clearance'&&target()===obj()"));
});

test('an early manifest scan retires the queued hint without skipping the next transmission',()=>{
 const run=crossing();
 run(`const s=passageState();s.calls=['entry','first'];s.delay=2;radio=null;
 p.passageScanned=true;updatePassageRadio(s,.1)`);
 assert.ok(run("!radio&&s.calls.join()==='first'&&s.delay>1"));
 run('updatePassageRadio(s,2)');
 assert.ok(run('radio.line===barreraRadio.first[1]'));
 run("radio=null;s.calls=['entry'];s.delay=0;p.passageScanned=false;updatePassageRadio(s,.1)");
 assert.ok(run('radio.line===barreraRadio.entry[1]'));
});
