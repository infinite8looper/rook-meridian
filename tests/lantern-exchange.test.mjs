import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {millRun} from '../scripts/play/mill-run.mjs';

function reach(){
 const {run}=game();
 run(`Math.random=seeded("Reach launch");
  mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('Cambridge');
  const yard=laneRoutePort(millService.receiver),mine=laneRoutePort(millService.site.name);`);
 return run;
}

test('The ninth case rides both ways and pays once after the press is unloaded',()=>{
 const {gap,elapsed}=millRun(null,20,false,'press');
 assert.ok(gap>12&&elapsed<320);
});

test('a failed relay survives reload and the reader goes home through a downstream ring',()=>{
 const {gap,elapsed}=millRun(null,20,true);
 assert.ok(gap>12&&elapsed<350);
});

test('a commercial pilot takes the planned exit even when arriving from the opposite direction',()=>{
 for(const goal of ['mine','yard']){
  const run=reach();
  run(`const port=${goal},line=millLine(),entry=getE(line.gridRings[3]);
   const wanted=port===yard?getE(line.mate):line;
   const side=V.unit(V.sub(wanted.pos,entry.pos));
   const e=add('traffic','Relief clerk',V.add(entry.pos,V.mul(side,16)),{r:6,vel:[0,0,0],yaw:0,pitch:0});
   e.routeDestination=port.id;`);
  assert.ok(run('entry.throughRelay&&coupledExit(entry,V.sub(entry.pos,e.pos))!==wanted'));
  run('updateNpcRoute(e,.05)');
  assert.ok(run('e.npcLane?.entry===entry.id&&e.npcLane.exit===wanted.id&&e.npcLane.age>0'));
 }
});

test('no paperwork for a missing case, an unsigned shipment or an unverified request',()=>{
 const run=reach();
 run(`dockAt(yard);const e=millCarrier();loadWorksCarrier(e);
  doAction('mill:press');`);
 assert.ok(run('e.cargo[millService.supply]===9&&!p.millSlip'));
 run(`p.millSlip={part:'reader'};loadWorksCarrier(e);signMillCase(e,yard);`);
 assert.ok(run('!p.millSlip.accepted'));
 run(`e.scanReport={cargo:{...e.cargo}};signMillCase(e,yard);loadWorksCarrier(e);
  e.scanReport={cargo:{...e.cargo}};e.cargo.Optronics=0;signMillCase(e,mine);`);
 assert.ok(run('p.millSlip.accepted&&!p.millSlip.received'));
 run("doAction('mill:receipt')");
 assert.ok(run('!p.millSlip.paid'));
});

test('traffic waits for a surveyed free pilot and spawns once at the nearest loading door',()=>{
 const run=reach();
 run("flight.pos=yard.pos.slice();p.mission={source:'story'};startMillShift()");
 assert.ok(run("!millCarrier()"));
 run("p.mission=null;startMillShift();startMillShift()");
 assert.ok(run("millCarrier().npcPort.port===yard.id&&world.filter(e=>e.cedarHaul?.mill).length===1"));
});
