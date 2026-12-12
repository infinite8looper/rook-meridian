import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function sector(slot='free'){
 const {run}=game();
 run(`p=newPilot('${slot}');p.chapter=${slot==='classic'?13:0};arrive('Sigma-13');p.rep['Gas Miners Guild']=0;
 renderer.card=()=>{};mountViewer=()=>{};const pump=n=>laneRoutePort(veil13PumpName(n));
 const shipFor=role=>{p.ship=role?U.ships.findIndex(s=>s.mooring===role):0};
 const atMoor=()=>{for(let i=0;i<500&&mode==='approach';i++)approachFrame(.06)}`);return run;
}
for(const slot of ['free','classic'])test(slot+' chart has eleven independently placed Guild pressure hulls and 44 reachable medium couplings',()=>{
 const run=sector(slot);
 assert.equal(run("world.filter(e=>e.veil13Rig).length"),11);
 assert.equal(run("world.filter(e=>e.veilPart==='pump').length"),0);
 assert.ok(run(`shipFor('medium');veilMachinery.pump.every(([id,x,y,z,yaw])=>{
  const rig=pump(id);if(!rig||dist(rig.pos,[x,y,z])||rig.veil19Miner!==id||rig.yaw!==yaw*Math.PI/180||
   rig.stationGuns.join()!=='3,3,3,3,3,3,3,3'||portOwner(rig)!=='Gas Miners Guild'||
   !dockingAllowed(rig)||environmentAt(rig.pos).stellarDamage||!CommodityMarkets.external(p.system,rig.name))return false;
  return veil19MinerSlots(rig,flight).length===4&&[2,3,4,5].every(i=>{
   const f=cobaltDockFrame(rig,i);flight.pos=f.exit.slice();assignCobaltBay(rig,flight);
   return f.trigger===2.5&&cobaltBaySlot(flight,rig)===i&&dist(f.mount,mountToWorld(veil19MinerDocks[i].mount,rig.pos,V.basis(rig.yaw),1))<.001;
  })
 })`));
 assert.ok(run(`[null,'large'].every(role=>{shipFor(role);return !dockingAllowed(pump(16))&&!queueNpcBerth({pos:flight.pos,mooring:role},pump(16))})`));
});
test('a field purchase, assigned hose and one damaged turret survive Continue and separate sector revisits',()=>{
 const run=sector();
 run(`shipFor('medium');const rig=pump(16),m=npcWeaponMounts(rig)[3];hitNpcFitting(rig,m,17,null,false);
 const key=m.key,worn=rig.fittingHealth[key],frame=cobaltDockFrame(rig,4);if(!(worn>0&&worn<npcFittingStrength(m)))throw Error('Turret did not take damage');
 flight.pos=frame.exit.slice();focusId=rig.id;keyFlight('F3',{});approachFrame(.4);
 const saved=JSON.stringify([flight.pos,flight.sequence.t]);save();startPilot('free');`);
 assert.ok(run(`mode==='approach'&&p.cobaltBay===4&&flight.sequence.port===pump(16)&&JSON.stringify([flight.pos,flight.sequence.t])===saved`));
 run(`atMoor();const before=p.credits,price=quoteAt(U.goods.find(g=>g.name==='H-Fuel')).buy;
 doAction('pickware:'+U.goods.findIndex(g=>g.name==='H-Fuel'));doAction('transact');save();startPilot('free');`);
 assert.ok(run(`dockedVeil19Field()===pump(16)&&p.cargo['H-Fuel']===1&&p.credits===before-price&&price===6&&p.cobaltBay===4`));
 assert.ok(run(`doAction('launch');atMoor();arrive('Sigma-19');const other=laneRoutePort(veil19RigName(16));
 !other.fittingHealth?.[key]&&other.damageId!==rig.damageId&&(arrive('Sigma-13'),pump(16).fittingHealth[key]===worn)`));
});
test('a pilot saved in the old pump can depart safely, and a new scan updates the original notebook entry',()=>{
 const run=sector();run(`flight.pos=pump(10).pos.slice();save();const old=readStore(slotKey('free'));delete old.veil13FreightSurvey;
 const name=veil13PumpName(10),notekey=JSON.stringify(['installation',['Sigma-13',name]]);
 old.notebook[notekey]={name,type:'installation',id:['Sigma-13',name],system:'Sigma-13',veilPart:'pump'};
 localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free');`);
 assert.ok(run(`world.filter(e=>e.veilPart==='pump').length===11&&!pump(10)&&dist(flight.pos,[-7693,100,-10279])<.001`));
 assert.ok(run(`arrive('New Berlin');arrive('Sigma-13');observeContact(pump(10),'Ship scan');const note=p.notebook[notekey];
 note.veil13Rig&&note.veil19Miner===10&&!note.veilPart&&notebookNote(note).includes('Four hoses')`));
});
