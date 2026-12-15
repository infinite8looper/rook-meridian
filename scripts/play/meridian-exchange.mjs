// Start on the inbound flight from Aster. The same ship must call at
// Verdant twice, with a signed delivery at Juniper Reach between calls.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [input,folder]=process.argv.slice(2);
assert.ok(input&&folder,'Supply the unloaded pilot from aster-through.mjs south … exchange and an empty output folder');
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=s=>run(s,120000);
tick(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 const saved=${JSON.stringify(pilot)};
 localStorage.setItem(slotKey(saved.slot),JSON.stringify(saved));doAction('slot:'+saved.slot);
 const original=p.asterWaybills[0],hull=()=>world.find(e=>!e.dead&&e.hullBirth===original.hullBirth);
 const stamp=()=>p.asterWaybills[0],count=()=>p.asterWaybills.length;
 const sheet=()=>p.notebook[original.registration];
 const state=()=>JSON.stringify([p.system,transit?.passagePhase?
   [transit.e.destination,transit.passagePhase,transit.age,transit.travelSign]:
   [flight.autoMode,getE(flight.auto)?.name],!!transit?.formation,
   hull()?.name,hull()?.health,hull()?.pos,hull()?.exchangeGate,hull()?.npcPort?.phase,
   hull()?.scanReport?.cargo,hull()?.npcLane?.age,sheet().waybills]);
 const status=()=>JSON.stringify([mode,p.system,flight.autoMode,transit?.passagePhase,
   hull()?.npcPort?.phase,hull()?.asterLeg,hull()?.exchangeGate,hull()?.formedUp,
   hull()&&Math.round(dist(flight.pos,hull().pos)),hull()?.cargo,getE(flight.auto)?.name]);
 let elapsed=0;
 const fly=()=>{for(let j=0;j<10&&mode==='flight';j++){gameClock+=.05;elapsed+=.05;updateFlight(.05)}}`);
function record(label){
 const before=tick('state()');
 const pilot=JSON.parse(tick("save();localStorage.getItem(slotKey(p.slot))"));
 writeFileSync(join(folder,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
 tick("doAction('slot:'+saved.slot)");
 assert.deepEqual(JSON.parse(tick('state()')),JSON.parse(before),label);
 console.log(tick('elapsed.toFixed(1)'),label,tick('status()'));
}
assert.ok(tick("hull()?.exchangeGate==='New York'&&count()===1"),tick('status()'));
for(const [i,[system,port,good]] of [
 ['New York','Fort Bush','Super Alloy'],['Colorado','Pueblo Station','Construction Machinery'],['Kepler','Ames Research Station']
].entries()){
 const name=['east','west','home'][i];
 for(let j=0;j<260&&!tick("hull()&&!hull().docked&&hull().backhaul&&!hull().npcPort");j++)tick('fly()');
 assert.ok(tick('canScanShip(hull())&&!hull().scanReport&&scanShip(hull())'),tick('status()'));
 if(good)assert.ok(tick(`hull().cargo['${good}']>0`),tick('status()'));
 assert.ok(tick(`asterTradeGate(hull()).destination==='${system}'`));
 record(name+'-load');
 tick("doAction('contactwing:'+hull().id)");
 assert.ok(tick("flight.autoMode==='formation'&&getE(flight.auto)===hull()"),tick('status()'));
 const seen=new Set();
 for(let half=0;half<1000&&tick('count()')===i+1;half++){
  tick('fly()');
  assert.equal(tick('mode'),'flight',tick('status()'));
  const stage=tick(`transit?.passagePhase||(transit?.formation?'lane':
    p.system==='${system}'?(hull()?.npcPort?.phase||hull()?.asterVisit?.phase||'arrival'):flight.autoMode)`);
  if(stage&&!seen.has(stage)){seen.add(stage);record(name+'-'+stage)}
  if(half%100===99)console.log(tick('elapsed.toFixed(1)'),tick('status()'));
 }
 assert.ok(tick(`count()===${i+2}&&p.system==='${system}'&&stamp().port==='${port}'&&
  stamp().hullBirth===original.hullBirth&&stamp().registration===original.registration&&
  stamp().lines.every(row=>row.seen===row.received&&row.seen>0)`),tick('status()'));
 assert.ok(seen.has('in')&&seen.has('out')&&seen.has('arrival'));
 record(name+'-receipt');
}
assert.ok(tick(`sheet().waybills.length===4&&sheet().waybills.every((b,i)=>
 b.hullBirth===original.hullBirth&&b.port===p.asterWaybills[i].port)`));
console.log(tick("JSON.stringify(sheet().waybills.map(b=>[DisplayNames.text(b.port),b.lines]))"));
