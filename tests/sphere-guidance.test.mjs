import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function sphereVisit(inside=false){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
   source:'story',index:12,step:${inside?7:6},n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,
   insideWall:${inside},sphereWing:{orrel:{},kade:{},ward:{},otto:{}}}});
   spawnLocal();enterFlight();updateSphereFlight(.02);
   const current=()=>expeditionState(),tick=dt=>updateSphereFlight(dt),lead=()=>expeditionShip('kade');`);
 return run;
}
test('Join Kade through interference, break before the generator run and request the airlock as the shield drains',()=>{
 const run=sphereVisit();
 assert.match(run('brief()'),/Go To offline/);
 run('const stale=helmButton().dataset.action;tapHelm();doAction(stale)');
 assert.ok(run("flight.auto===lead().id&&flight.autoMode==='formation'&&helmButton().hidden"));
 assert.match(run("brief()"),/In formation with Kade/);
 run("expeditionShip('otto').pos=outerMoonFix.slice();tick(.02);lead().pos=[0,3499,0];tick(.02);tapHelm();doAction(stale)");
 assert.ok(run("!flight.auto&&current().outerFlight.centre"));
 run("current().outerFlight.heard.push('outerAssign');tick(.03);resume();focusId=null;tapHelm()");
 assert.ok(run("target()?.feedIndex!=null&&helmButton().hidden"));
 assert.match(run('brief()'),/0 \/ 4 generators/);
 run("for(let i=0;i<4;i++)hurt(expeditionShip('feed'+i),1e5);tick(.1);focusId=null;tapHelm();tapHelm()");
 assert.match(run('brief()'),/clearance received/);
 assert.ok(run("current().outerFlight.dockRequested&&helmButton().hidden"));
 run("tick(5.1)");
 assert.ok(run("flight.autoMode==='goto'&&outerLockTarget(getE(flight.auto))"));
});
test('The city briefing follows the spoken bearing on restore',()=>{
 const run=sphereVisit(true);
 assert.match(run('brief()'),/receiving lock/);
 run("current().innerFlight.heard.push('innerBearing');tick(.1);resume();focusId=null;tapHelm()");
 assert.match(run('brief()'),/Ward’s coordinates/);
 assert.ok(run("target()?.spherePart==='sphereCity'&&!helmButton().hidden"));
 run("tapHelm()");
 assert.ok(run("flight.auto===obj().id&&flight.autoMode==='goto'&&helmButton().hidden"));
 run("flight.pos=V.add(innerCity,[0,8600,0]);tick(.02);tapHelm()");
 assert.ok(run("!flight.auto&&helmButton().hidden"));
 assert.match(run('brief()'),/Change height/);
});
