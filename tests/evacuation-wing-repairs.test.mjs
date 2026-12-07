import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function briefing(step,chart){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1});
  p.mission={source:'story',index:12,step:${step},system:p.system,n:0,evacRevision:1,${chart}:1};
  stationFerry(p.system);spawnLocal();enterFlight();
  const tick=dt=>updateEvacuationFlight(dt),state=()=>expeditionState(),ally=role=>expeditionShip(role);
  const reload=()=>{save();startPilot('classic')};
  const wound=()=>{ally('ward').health=.1*ally('ward').maxHealth;ally('kade').health=.7*ally('kade').maxHealth;
   ally('ward').shield=6;p.hull=37;p.shield=5};
  const before=()=>ally('ward').health===.1*ally('ward').maxHealth;
  const repaired=()=>Math.abs(ally('ward').health-.85*ally('ward').maxHealth)<1e-9&&ally('kade').health===ally('kade').maxHealth
   &&ally('ward').shield===6&&p.hull===37&&p.shield===5;`);
 return run;
}

test('the siege ship arriving after the orbital call caps friendly hull repairs and preserves the paid trigger',()=>{
 const run=briefing(1,'orbitChart');
 run(`tick(.01);wound();hurt(ally('amberTwo'),1e6);const foe=ally(ridgeInterceptorRole(0,0,0));foe.health=73;
  state().ridgeFlight.heard.push('amber');tick(.01);tick(14.99);const waiting=before()&&state().ridgeFlight.heavyAt==null;
  tick(.02);const check=repaired()&&foe.health===73&&!ally('amberTwo');reload();tick(.2);`);
 assert.ok(run("waiting&&check&&repaired()&&!ally('amberTwo')&&state().phase==='capital'"));
});

test('the relief rendezvous heals the lighter and fighters only inside Kade’s 1,500 m range',()=>{
 const run=briefing(3,'liftChart');
 run(`tick(.01);wound();const lighter=ally('lighter');lighter.health=.25*lighter.maxHealth;
  const slate=ally('escort6-0');flight.pos=slate.pos.slice();ally('kade').pos=V.add(slate.pos,[1500,0,0]);
  tick(.01);const waiting=before()&&!state().liftRun.relief;reload();
  const foe=ally('raid0-0');foe.health=50;ally('kade').pos=V.add(ally('escort6-0').pos,[1499.9,0,0]);
  tick(.01);const applied=repaired()&&foe.health===50&&ally('lighter').health===ally('lighter').maxHealth;
  ally('ward').health=101;reload();tick(1);`);
 assert.ok(run("waiting&&applied&&ally('ward').health===101&&state().liftRun.relief"));
});

test('only loss of the gate capital pays its escort hull repair and opens the passage',()=>{
 const run=briefing(5,'sortieChart');
 run(`tick(.01);wound();const gate=evacGate();flight.pos=V.add(gate.pos,[0,0,2499]);tick(.02);tick(4);const cap=ally('gateCapital');
  moveSortieShip(cap,state(),.03);cap.health=20;const guard=ally('gateRaid0-0');guard.health=66;tick(.01);const waiting=before()&&state().phase==='guard';
  hurt(cap,1000);tick(.01);const check=repaired()&&guard.health===66&&state().phase==='open';
  reload();tick(.1);`);
 assert.ok(run("waiting&&check&&repaired()&&!ally('gateCapital')&&expeditionCrossing(evacGate())"));
});
