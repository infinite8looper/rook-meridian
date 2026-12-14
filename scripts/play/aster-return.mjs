// Start at an actual delivery from aster-through. Follow the same hull back,
// or take the other branch and buy part of its first load.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [input,folder,choice='formation']=process.argv.slice(2);
assert.ok(input&&folder&&['formation','market'].includes(choice),'Supply unloaded.json, a new folder and optionally market');
mkdirSync(folder,{recursive:true});
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
const {run}=game(),tick=s=>run(s,120000);
tick("mountViewer=()=>{};renderPortVista=()=>{};localStorage.setItem(slotKey('free'),"+JSON.stringify(JSON.stringify(pilot))+");startPilot('free')");
tick(`const order=p.asterCrossing,group=order.group;
 const berth=laneRoutePort(order.port),fleet=()=>world.filter(e=>e.asterGroup===group&&!e.dead);
 const first=fleet().find(e=>e.asterSlot===0),birth=first.hullBirth,initial=first.health;
 const lead=()=>fleet().find(e=>e.hullBirth===birth);
 const advance=()=>{for(let i=0;i<10&&mode==='flight';i++){gameClock+=.05;updateFlight(.05)}};
 const state=()=>JSON.stringify([p.system,p.port,mode,transit?.passagePhase,!!transit?.formation,
  fleet().map(e=>[e.hullBirth,e.health,e.pos,e.cargo,e.npcPort?.phase,e.asterVisit?.phase,e.npcLane?.age])]);`);
function checkpoint(stage){
 const before=JSON.parse(tick('state()'));
 const saved=JSON.parse(tick("save();localStorage.getItem(slotKey('free'))"));
 writeFileSync(join(folder,stage+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:saved}),{flag:'wx'});
 tick("startPilot('free')");
 assert.deepEqual(JSON.parse(tick('state()')),before,stage);
}
if(choice==='market'){
 tick("maneuver('dock',berth)");
 for(let i=0;i<300&&tick("mode==='flight'");i++)tick('advance()');
 if(tick("mode==='approach'"))tick("finishApproach()");
 assert.ok(tick("mode==='station'&&p.port===order.port"));
 checkpoint('dealer');
 tick(`const name='Construction Machinery',idx=U.goods.findIndex(g=>g.name===name),g=U.goods[idx];
  doAction('manifestlot:'+idx);const credits=p.credits,price=counterQuote(g).buy`);
 assert.ok(tick("counter.selected.goods===idx&&buybackLot(g)?.count===79&&ui.innerHTML.includes('Offloaded by')"));
 tick("counter.qty=1;doAction('transact')");
 assert.ok(tick("p.cargo[name]===1&&p.credits===credits-price&&buybackLot(g).count===78"));
 checkpoint('purchase');
 assert.ok(tick("buybackLot(g).count===78"));
 console.log(tick("DisplayNames.text(p.port+' · '+name+' · '+price+' cr · '+buybackLot(g).count+' left')"));
}else{
 tick(`let joined=false;
 const phase=()=>transit?.passagePhase||(p.system==='Kepler'?
  (lead()?.asterVisit?.phase==='service'?'delivered':transit?.formation?'aster-lane':'aster'):
  flight.autoMode==='dock'?'clearance':transit?.formation?'lane':!joined?'hold':flight.cruise?'cruise':'formation');`);
 const seen=new Set();
 for(let i=0;i<900;i++){
  assert.equal(tick('mode'),'flight');
  if(tick('!joined&&lead()?.musterTime>0')){
   assert.ok(tick("scanShip(lead());maneuver('formation',lead());joined=true;getE(flight.auto)===lead()&&lead().scanReport.destination===laneRoutePort('gate:Kepler').name"));
   assert.ok(tick("Object.keys(npcCargo(lead())).every(g=>CommodityMarkets.stock(p.system,order.port).includes(g))"));
  }
  const stage=tick('phase()');
  if(!seen.has(stage)){
   seen.add(stage);
   console.log(i/2,stage,tick("DisplayNames.text(p.system+' · '+(lead()?.name||'Gate control'))"));
   checkpoint(stage);
   if(stage==='delivered')break;
  }
  tick('advance()');
 }
 for(const stage of ['hold','formation','clearance','launch','out','in','aster','aster-lane','delivered'])assert.ok(seen.has(stage),stage);
 assert.ok(tick("lead().health===initial&&lead().asterDestination==='freeport'&&!p.asterCrossing"));
 assert.ok(tick("!Object.keys(npcCargo(lead())).length&&p.log.filter(line=>line.includes(lead().name+' · Cargo delivered to Ames Research Station')).length===1"));
}
