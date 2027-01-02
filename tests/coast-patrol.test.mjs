import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';
import {coastPatrolCensus} from '../scripts/play/task-census.mjs';

// Fly the last leg out of Verdant Gate up to the hole, with the saves the game
// writes. `patrol` is absent from any flight begun before the patrol existed.
function approach(){
 const {run,context,updateFlightHud}=game();context.refreshHud=updateFlightHud;
 run(`const kept=new Map();localStorage.getItem=k=>kept.get(k)||null;localStorage.setItem=(k,v)=>kept.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:null,chapter:6,mission:{source:'story',step:9,index:6,n:0,system:'Tau-23',krellRevision:3}});
 spawnLocal();enterFlight();
 const state=()=>expeditionState(),guide=()=>state().coastGuide,tick=()=>updateCoastDeparture(state());
 const inbound=V.unit(V.sub(laneRoutePort('Cali Base').pos,krellPortal().pos));
 const range=n=>{flight.pos=V.add(krellPortal().pos,V.mul(inbound,n));for(const e of expeditionShips())if(!e.expeditionFoe)e.pos=V.add(flight.pos,[60,20,60])};
 const roles=()=>expeditionShips().map(e=>e.expeditionRole).sort().join();
 const down=n=>{for(const foe of expeditionHostiles().slice(0,n))hurt(foe,1e5)};
 guide().course=guide().called=true;guide().heard.push('guide','coastTable','coastLead','callBack');`);
 return run;
}
const contact="guide().heard.push('coastAnswer');range(3900);maneuver('dock',krellPortal());tick();tick()";

test('a Directorate patrol holds the Azure Coast hole until the whole wing is down',()=>{
 const run=approach();
 run("range(4100);tick()");
 assert.equal(run('state().phase'),'start');
 run("range(3900);maneuver('dock',krellPortal());flight.cruise=true;tick();tick()");
 // The wing keeps its cloak and its place until the scientists’ call is over.
 assert.ok(run("state().phase==='patrol'&&!guide().patrol.sighted&&flight.auto==null&&!flight.cruise&&krellObjective()===expeditionShip('kade')"));
 assert.ok(run("expeditionHostiles().every(e=>moveKrellShip(e,1)&&e.cloak===1)"));
 assert.match(run('krellFlightGuide().title'),/Contacts/);
 run("maneuver('formation',expeditionShip('kade'));guide().heard.push('coastAnswer');tick()");
 assert.ok(run("state().phase==='patrol'&&expeditionHostiles().length===8&&flight.auto==null&&guide().calls.includes('azurePatrol')"));
 assert.ok(run("!!expeditionShip('kade')&&!!expeditionShip('shear0')&&!expeditionCrossing(krellPortal())"));
 assert.match(run('krellFlightGuide().title'),/Directorate patrol/);
 assert.ok(run("krellObjective().expeditionFoe"));
 run('down(3);tick()');
 assert.ok(run("!guide().patrol.half"));
 run('down(1);tick()');
 assert.ok(run("guide().patrol.half&&guide().calls.includes('azurePatrolHalf')"));
 run('down(4);tick()');
 assert.ok(run("state().phase==='start'&&guide().patrol.cleared&&guide().calls.includes('azurePatrolClear')&&!guide().calls.includes('azurePatrolHalf')"));
 assert.ok(run("!state().verdantCheckpoint&&krellObjective()===krellPortal()"));
 run("range(900);tick();guide().heard.push('coastTurn','coastClear');tick()");
 assert.ok(run("state().phase==='open'&&expeditionCrossing(krellPortal())"));
});

test('Continue keeps the patrol fight as it was left, and the cleared hole stays clear',()=>{
 const run=approach();
 run(contact);
 run("down(1);expeditionShip('coastWing2').health=61;expeditionShip('kade').health=433;save();startPilot('classic')");
 assert.equal(run('state().phase'),'patrol');
 assert.equal(run('roles()'),'coastWing1,coastWing2,coastWing3,coastWing4,coastWing5,coastWing6,coastWing7,kade,shear0');
 assert.ok(run("expeditionShip('coastWing2').health===61&&expeditionShip('kade').health===433"));
 run("down(7);tick();save();startPilot('classic');range(3000);tick()");
 assert.ok(run("state().phase==='start'&&guide().patrol.cleared&&!expeditionHostiles().length"));
});

test('losing Kade, Shear One or the pilot restores the start of the patrol fight',()=>{
 for(const loss of ["hurt(expeditionShip('kade'),1e5)","hurt(expeditionShip('shear0'),1e5)",'p.hull=0;respawn()']){
  const run=approach();
  run(contact);
  run('down(4);tick();'+loss);
  assert.equal(run('state().phase'),'patrol',loss);
  assert.equal(run('roles()'),'coastWing0,coastWing1,coastWing2,coastWing3,coastWing4,coastWing5,coastWing6,coastWing7,kade,shear0',loss);
  assert.ok(run("p.hull>0&&!guide().patrol.half&&mode==='flight'"),loss);
  run('down(8);tick()');
  assert.ok(run('guide().patrol.cleared'),loss);
 }
});

test('a crossing already under way in an older save meets no patrol',()=>{
 const run=approach();
 run("delete guide().patrol;save();startPilot('classic')");
 run("guide().heard.push('coastAnswer');range(900);tick()");
 assert.ok(run("state().phase==='start'&&!expeditionHostiles().length&&guide().farewell"));
 run("guide().heard.push('coastTurn','coastClear');tick()");
 assert.ok(run("expeditionCrossing(krellPortal())"));
});

test('the cleared patrol is confirmed by its own name',()=>{
 const run=approach();
 run("globalThis.confirm=()=>{refreshHud();return taskConfirmation(currentTask())}");
 run(contact.replace('tick();tick()','tick();confirm();tick();confirm()'));
 run("down(8);tick();simTime+=.1");
 assert.equal(run('confirm()'),'Break the Directorate patrol');
});

test('the order plate names each stage of the patrol and the control for it',()=>{
 const rows=coastPatrolCensus();
 assert.deepEqual(rows.flatMap(r=>r.problems),[]);
 assert.deepEqual(rows.map(r=>[r.goal,r.first]),[
  ['Contacts at the Azure Coast hole','Join formation with Nami Kade [Enter]'],
  ['Break the Directorate patrol','Track Directorate interceptor 1 [Enter]'],
  ['Fly to the Azure Coast hole','Queue jump [Enter]']]);
});
