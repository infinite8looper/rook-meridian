import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function cockpit(){
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Waylark');p.shield=1;p.hull=maxHull()*.31;p.bats=p.bots=3;flight.throttle=.4;
 const make=document.createElement;document.createElement=tag=>{const key=make(tag);key.click=()=>doAction(key.dataset.action);return key};
 const deck={stage:make('div')},paint=()=>updateCourierRepairs(deck,cockpitFit(ship()),false,1366,850);paint();`);
 return run;
}
test('courier repair rockers use the same discharge as F/G and retain independent stocks and repairs on Continue',()=>{
 const run=cockpit();
 run(`const oldHull=p.hull,first=repairDischarge(false),second=repairDischarge(true);
  deck.repairs.keys[0].click();paint();const shieldOnly=p.shield===first.restored&&p.bats===3-first.count&&p.bots===3&&p.hull===oldHull;
  deck.repairs.keys[1].click();paint();const hullDone=p.hull===second.restored&&p.bots===3-second.count;
  const before=[p.hull,p.shield,p.bats,p.bots],powered=flight.throttle;startPilot('free');paint();`);
 assert.ok(run('shieldOnly&&hullDone&&powered===.4&&JSON.stringify(before)===JSON.stringify([p.hull,p.shield,p.bats,p.bots])'));
 assert.ok(run('deck.repairs.keys.every(k=>k.disabled)'));
 run("p.shield=1;p.hull=oldHull;p.bats=p.bots=3;keyFlight('KeyF',{});keyFlight('KeyG',{});");
 assert.ok(run('JSON.stringify(before)===JSON.stringify([p.hull,p.shield,p.bats,p.bots])'));
});
test('courier controls follow this family, reserve two distinct touch positions and lock during docking',()=>{
 const run=cockpit();run(`flight.sequence={kind:'dock'};paint();const locked=deck.repairs.keys.every(k=>k.disabled);
 flight.sequence=null;paint();const available=deck.repairs.keys.every(k=>!k.disabled);
 p.ship=U.ships.findIndex(h=>h.name==='Capstan');paint();
 const box=courierRepairBox(true,390,844);`);
 assert.ok(run(`locked&&available&&deck.repairs.hidden&&(courierRepairSockets[1]-courierRepairSockets[0])*box[2]/36*390/700>=44&&
  U.ships.filter(h=>cockpitFit(h).frame==='courier').length===5`));
});
