// Launch from Amber Hollow, find a scheduled arrival through the pilot log,
// check its cargo and follow it to a signed delivery. No injected contacts.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const dir=process.argv[2];
assert.ok(dir,'Supply a new output folder');
mkdirSync(dir,{recursive:true});
const {run}=game(),tick=s=>run(s,120000);
tick(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('lamp-post');p.rep.Outcasts=20;arrive('Tau-23');
 dockAt(laneRoutePort(berylReceiver));doAction('launch');
 const shipIn=()=>world.find(e=>!e.dead&&e.driftRun&&e.name==='Bearing West');
 const docket=()=>Object.values(p.notebook||{}).find(e=>e.type==='vessel'&&e.name==='Bearing West');
 const impact=resolveHullImpact;let bumps=0;
 resolveHullImpact=(...args)=>{bumps++;return impact(...args)};
 let elapsed=0;
 const inspect=()=>JSON.stringify([mode,page,shipIn()?.npcPort?.phase,shipIn()?.cargo,flight.autoMode,getE(flight.auto)?.name,
  shipIn()?Math.round(dist(flight.pos,shipIn().pos)):null,bumps]);
 function next(until){
  for(let i=0;i<1600;i++){
   elapsed+=.05;gameClock+=.05;
   if(mode==='flight')updateFlight(.05);
   else if(mode==='station')updatePortDeparture(.05);
   else if(mode==='approach')approachFrame(.05);
   else throw Error(inspect());
   if(until())return true;
  }
  return false;
 }`);
function waitFor(condition){
 assert.ok(tick('next(()=>'+condition+')'),tick('inspect()'));
}
function store(label){
 console.log(tick('elapsed.toFixed(2)'),label,tick('inspect()'));
 const pilot=JSON.parse(tick('save();localStorage.getItem(slotKey(p.slot))'));
 writeFileSync(join(dir,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
 tick("doAction('slot:'+p.slot)");
}
waitFor("mode==='flight'&&canScanShip(shipIn())");
store('incoming');
tick("doAction('log')");
assert.ok(tick("ui.innerHTML.includes('driftscan:'+shipIn().id)"));
tick("doAction('driftscan:'+shipIn().id)");
assert.equal(tick("shipIn().scanReport.cargo['Construction Machinery']"),48);
assert.ok(tick("asterFreightFixes('Bearing West').size===1"));
tick("doAction('contactwing:'+shipIn().id)");
waitFor("flight.auto===shipIn().id&&flight.autoMode==='formation'");
store('riding');
assert.ok(tick("flight.auto===shipIn().id&&flight.autoMode==='formation'"));
waitFor("shipIn()?.npcPort?.phase==='approach'");
store('approach');
waitFor('docket()?.waybills?.length===1');
store('receipt');
waitFor('shipIn()?.driftRun.returning&&!shipIn().npcPort&&canScanShip(shipIn())');
store('outgoing');
tick("doAction('log');doAction('driftscan:'+shipIn().id)");
assert.equal(tick('shipIn().scanReport.cargo.Beryllium'),48);
assert.equal(tick('docket().waybills[0].lines[0].received'),48);
assert.equal(tick('bumps'),0);
