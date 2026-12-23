import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function panel(){
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Waylark');mode='flight';warp=null;transit=null;flight.sequence=null;
  const dock=world.find(e=>e.kind==='station'),escort=add('traffic','Courier escort',V.add(flight.pos,[20,40,630]),{r:8});
  const deck={stage:document.createElement('div')};
  const paint=()=>updateCourierManeuvers(deck,courierManeuverReadings(),false,1366,850);
  const press=i=>{const k=deck.courierLevers.keys[i];if(!k.disabled)doAction(k.dataset.action);paint()};
  const lit=()=>deck.courierLevers.keys.map(k=>k.selected?'1':'0').join('');
  focusId=dock.id;paint();`);
 return run;
}
test('courier latches follow shared keyboard, physical selection, target eligibility and release',()=>{
 const run=panel();
 assert.equal(run("press(0);currentManeuver()+'/'+lit()"),'goto/100');
 assert.equal(run("keyFlight('F3',{});paint();currentManeuver()+'/'+lit()"),'dock/010');
 assert.ok(run('flight.auto===dock.id&&deck.courierLevers.keys[2].disabled'));
 assert.equal(run("press(1);currentManeuver()+'/'+lit()"),'manual/000');
 assert.equal(run("focusId=escort.id;paint();press(2);currentManeuver()+'/'+lit()"),'wing/001');
 assert.ok(run('flight.auto===escort.id&&deck.courierLevers.keys[1].disabled'));
 assert.equal(run("press(2);currentManeuver()+'/'+lit()"),'manual/000');
 assert.ok(run("flight.sequence={kind:'dock'};paint();deck.courierLevers.keys.every(k=>k.disabled)&&lit()==='010'"));
});
test('a marked pursuer leaves the physical formation switch ready to break away',()=>{
 const run=panel();
 run(`focusId=escort.id;paint();press(2);
  const raider=makeEnemy(V.add(flight.pos,[0,0,260]));focusId=raider.id;paint();
  const wing=deck.courierLevers.keys[2]`);
 assert.ok(run("!wing.disabled&&wing.title==='Break formation (F4)'"));
 run('press(2)');
 assert.ok(run("!flight.auto&&target()===raider&&wing.disabled&&wing.title==='Formation (F4)'"));
 assert.equal(run('deck.courierLevers.keys[0].title'),'Track (F2)');
 run('press(0)');
 assert.equal(run('deck.courierLevers.keys[0].title'),'Release (F2)');
});
test('courier thumb targets keep separate centres in portrait and clipped landscape',()=>{
 const run=panel();
 assert.ok(run(`(()=>{
  const fit=cockpitFit(ship()),narrow=courierAuxiliaryBank(900,680,fit),tall=courierAuxiliaryBank(390,844,fit);
  if(narrow!=='landscape'||tall!=='portrait'||courierAuxiliaryBank(1366,850,fit))return false;
  for(const [layout,w,h] of [[narrow,1090,715],[tall,1170,855]]){
   const a=courierRepairBox(layout,w,h),b=courierManeuverBox(layout,w,h);
   if(a[0]+a[2]>=b[0]||b[2]*w/700*.313<44||b[3]*h/394<44)return false;
  }
  updateCourierManeuvers(deck,null,false,1366,850);return deck.courierLevers.hidden;
 })()`));
});
