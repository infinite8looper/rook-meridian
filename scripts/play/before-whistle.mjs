// Follow the same numbered case across the receiving door to the second
// carrier. Use real launch, scan, formation, lane and docking commands.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const [, , folder,choice='wash',scenario='direct']=process.argv;
assert.ok(['wash','oven'].includes(choice));
assert.ok(['direct','outage','miss'].includes(scenario));
if(folder)mkdirSync(folder,{recursive:true});
const {run}=game(),tick=code=>run(code,180000);
tick(`Math.random=seeded('The last whistle');
 mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
 arrive('Leeds');dockAt(laneRoutePort('Glasgow Outpost'));
 const dt=.05,hit=resolveHullImpact,share=shareTrafficImpulse;
 let contacts=0,key='rotor';
 resolveHullImpact=(...a)=>{contacts++;return hit(...a)};
 shareTrafficImpulse=(a,b,...args)=>{if(a.cedarHaul?.shift||b.cedarHaul?.shift)contacts++;return share(a,b,...args)};
 const ferry=()=>shiftHull(key);
 function status(){return JSON.stringify([mode,p.port,p.pumpExchange,p.credits,transit?.age,
  !!transit?.formation,transit||p.port?null:flight.autoMode,p.asterWaybills?.length,shiftServices.map(s=>{
   const e=shiftHull(s.key);
   return e&&[e.name,e.hullBirth,e.pos,e.vel,e.npcPort?.phase,e.npcLane?.age,e.cedarHaul,e.cargo,e.scanReport?.cargo]
  })])}
 function fly(until){
  for(let j=0;j<3400&&!until();j++){
   gameClock+=dt;
   if(mode==='flight')updateFlight(dt);
   else if(mode==='approach')approachFrame(dt);
   else if(mode==='station')updatePortDeparture(dt);
   else throw Error(status());
  }
  if(!until())throw Error(status())
 }`);
function reach(until){tick('fly(()=>'+until+')')}
function record(name){
 const before=tick('status()'),pilot=JSON.parse(tick('save();localStorage.getItem(slotKey(p.slot))'));
 if(folder)writeFileSync(join(folder,name+'.json'),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
 console.log(name,tick('gameClock.toFixed(2)'),tick('p.hull'));
 tick("doAction('slot:'+p.slot)");
 assert.equal(tick('status()'),before,name);
}
function click(action){
 assert.ok(tick('ui.innerHTML.includes('+JSON.stringify(action)+')'),action);
 tick('doAction('+JSON.stringify(action)+')');
}
function ride(name,cargo){
 reach("mode==='flight'&&worksInReach(ferry())&&canScanShip(ferry())");
 record(name);
 tick("doAction('log')");
 if(cargo){
  click('shiftscan:'+tick('ferry().id'));
  assert.deepEqual(JSON.parse(tick('JSON.stringify(ferry().scanReport.cargo)')),cargo);
  if(cargo['Engine Components']===1)assert.ok(tick('ferry().scanReport.seal===p.pumpExchange.seal&&!!p.pumpExchange.seal'));
 }
 click('contactwing:'+tick('ferry().id'));
 reach("transit?.formation===ferry().id&&transit.age>5");
 record(name+'-line');
 if(scenario==='outage'&&name==='rotor'){
  tick('damageLane(gridRing([shiftService(ferry()).lane,3]),180)');
  reach('!transit&&!ferry().npcLane');
  assert.ok(tick('!flight.auto&&laneOffline(gridRing([shiftService(ferry()).lane,3]))'));
  record('outage');
  assert.ok(tick('laneOffline(gridRing([shiftService(ferry()).lane,3]))'));
  tick("doAction('contactwing:'+ferry().id)");
  reach('transit?.formation===ferry().id');
  assert.ok(tick('getE(ferry().npcLane.entry).throughRelay'));
  record('rejoin');
 }
 reach("ferry().npcPort?.phase==='approach'&&ferry().npcPort.age>1");
 record(name+'-approach');
 reach("ferry().npcPort?.phase==='docked'");
 if(cargo)assert.ok(tick("p.asterWaybills[0].carrier===ferry().name&&!flight.auto"));
}
record('desk');
click('pump:book');tick("doAction('launch')");
ride('parts',{'Engine Components':8});
assert.ok(tick('p.pumpExchange.rotor&&!p.pumpExchange.received'));
record('handover');tick("key='bread'");
if(scenario==='miss'){
 ride('unsigned',null);
 assert.ok(tick("!p.pumpExchange.received&&p.pumpExchange.caseAt==='Leeds'"));
 record('refused');
 ride('bond',{'Food Rations':23,'Engine Components':1});
 assert.ok(tick("p.pumpExchange.caseAt===shiftHub&&!p.pumpExchange.received"));
 record('retry');
}
ride('rotor',{'Basic Alloy':16,'Engine Components':1});
assert.ok(tick('p.pumpExchange.received&&!p.pumpExchange.choice'));
tick("doAction('contactdock:'+laneRoutePort('Leeds').id)");
reach("mode==='station'&&p.port==='Leeds'");
record('choice');
const credits=tick('p.credits');
click('pump:'+choice);
tick("doAction('pump:oven');doAction('pump:wash')");
assert.equal(tick('p.credits'),credits+3600);
assert.equal(tick('p.pumpExchange.choice'),choice);
record('valve');tick("doAction('launch')");
ride('followup',choice==='wash'?{'Food Rations':12,Water:12}:{'Food Rations':24});
assert.ok(tick('p.pumpExchange.seen'));
record('signed');
assert.equal(tick('contacts'),0);
