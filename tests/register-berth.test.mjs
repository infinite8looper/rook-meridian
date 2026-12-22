import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// The Bidder pays in space. Glass Harbor is the first object in the
// sector, but Willow Harbor is much closer to the departing pilot.
function crownwell(){
 const storage=new Map(),{run}=game({startFree:false,storage});
 run(`p=newPilot('register');p.chapter=4;p.system=Story[3].system;
  spawnLocal();enterFlight();flight.pos=V.add(laneRoutePort('Trafalgar Base').pos,[0,0,420]);
  clearFlightTarget()`);
 assert.equal(run('world[0].name'),'Waterloo Station');
 assert.equal(run('valeDispatch().berth.name'),'Trafalgar Base');
 function restore(slot='register'){
  const cold=game({startFree:false,storage}).run;
  cold(`startPilot('${slot}')`);
  return cold;
 }
 return {run,restore};
}

test('continuing after payment keeps Dispatch near Willow Harbor without selecting a distant dock',()=>{
 const {run,restore}=crownwell();
 run('save()');
 const cold=restore();
 assert.equal(cold('valeDispatch().title'),'Half Fare');
 assert.equal(cold('valeDispatch().berth.name'),'Trafalgar Base');
 assert.equal(cold('target()'),undefined);
 assert.equal(cold('valeHelmControl().key'),'port');
 cold('doAction(valeHelmControl().action)');
 assert.equal(cold('target().name'),'Trafalgar Base');
 assert.equal(cold('valeHelmControl().key'),'F3');
});

test('a selected berth still wins, even when it happens to be the first station',()=>{
 for(const name of ['Waterloo Station','Southampton Shipyard']){
  const {run,restore}=crownwell();
  run(`doAction('lock:'+laneRoutePort('${name}').id);save()`);
  assert.equal(run('p.loc.manualDrive.focus.name'),name);
  const cold=restore();
  assert.equal(cold('target().name'),name);
  assert.equal(cold('valeDispatch().berth.name'),name);
  assert.equal(cold('valeHelmControl().key'),'F3');
  assert.ok(cold('!flight.auto'));
 }
});

test('legacy and stale manual bearings fall back to nearby Dispatch',()=>{
 for(const change of ['delete old.loc.manualDrive',"old.loc.manualDrive.focus.name='Retired station'"]){
  const {run,restore}=crownwell();
  run(`doAction('lock:'+world[0].id);save();const old=readStore(slotKey('register'));
   ${change};localStorage.setItem(slotKey('register'),JSON.stringify(old))`);
  assert.equal(restore()('valeDispatch().berth.name'),'Trafalgar Base');
 }
});

test('a plotted course keeps the gate selected between assignments',()=>{
 const {run,restore}=crownwell();
 run("routeEnd='Leeds';save()");
 const cold=restore();
 assert.equal(cold('target().destination'),'Leeds');
 assert.ok(cold('!valeHelmControl()'));
});

test('a manually selected gate survives independently of the Dispatch suggestion',()=>{
 const {run,restore}=crownwell();
 run("doAction('lock:'+world.find(e=>e.destination==='Leeds').id);save()");
 const cold=restore();
 assert.equal(cold('target().destination'),'Leeds');
 assert.equal(cold('valeDispatch().berth.name'),'Trafalgar Base');
 assert.equal(cold('valeHelmControl().key'),'port');
});

test('the default selection is unchanged outside Register handoffs',()=>{
 for(const slot of ['register','classic','free']){
  const {run,restore}=crownwell();
  run(`p.slot='${slot}';if(p.slot==='register')p.chapter=Story.length;save()`);
  const cold=restore(slot);
  assert.equal(cold('valeDispatch()'),undefined);
  assert.equal(cold('target().name'),'Waterloo Station');
 }
});
