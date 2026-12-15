// Leave either station on the public roster. Only the seed pilot is staged.
// Both runs use the same log buttons and restore each exported checkpoint.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [dir,line]=process.argv.slice(2);
const slots={water:5,carbon:2,sundial:4,pitcher:6,measure:7};
assert.ok(dir&&Object.hasOwn(slots,line),'Supply a new folder and one of '+Object.keys(slots).join(', '));
mkdirSync(dir,{recursive:true});
const {run}=game(),tick=s=>run(s,120000);
tick(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('channel');p.rep.Outcasts=20;arrive('Tau-29');
 const duty=hollowServices.find(s=>s.site.slot===${slots[line]});
 const lead=()=>world.find(e=>!e.dead&&e.saffronPatrol===duty.route.key);
 const book=()=>Object.values(p.notebook||{}).find(e=>e.type==='vessel'&&e.name===duty.route.name);
 dockAt(laneRoutePort(duty.receiver));
 // Later shifts start at a distant rig. Watch their first delivery from
 // the concourse instead of coasting away while waiting for a departure.
 for(let i=0;i<2800&&!lead().docked;i++)updatePortVista(.05,true);
 if(!lead().docked)throw Error('No arrival for '+duty.route.name);
 doAction('launch');
 const impact=resolveHullImpact;let bumps=0,elapsed=0;
 resolveHullImpact=(...args)=>{bumps++;return impact(...args)};
 const status=()=>JSON.stringify([mode,page,lead()?.npcPort?.phase,lead()?.cargo,flight.autoMode,
  getE(flight.auto)?.name,lead()?Math.round(dist(flight.pos,lead().pos)):null,bumps,book()?.waybills?.length]);
 function next(until){
  for(let i=0;i<200;i++){
   elapsed+=.05;gameClock+=.05;
   if(mode==='flight')updateFlight(.05);
   else if(mode==='station')updatePortDeparture(.05);
   else if(mode==='approach')approachFrame(.05);
   else throw Error(status());
   if(until())return true;
  }
  return false;
 }`);
function reach(label,condition){
 for(let n=0;n<14;n++){
  if(!tick('next(()=>'+condition+')'))continue;
  console.log(tick('elapsed.toFixed(2)'),label,tick('status()'));
  const pilot=JSON.parse(tick('save();localStorage.getItem(slotKey(p.slot))'));
  writeFileSync(join(dir,line+'-'+label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
  tick("doAction('slot:'+p.slot)");
  assert.equal(tick('bumps'),0,label);
  return;
 }
 assert.fail(label+' '+tick('status()'));
}
function follow(home){
 assert.ok(tick("doAction('log');ui.innerHTML.includes('hollowscan:'+lead().id)"));
 tick("doAction('hollowscan:'+lead().id)");
 assert.ok(tick(home?'lead().scanReport.cargo[duty.site.product]===duty.load&&asterFreightFixes(lead().name).size===1':
  'lead().scanReport.cargo[duty.supply]===duty.quantity'));
 tick("doAction('contactwing:'+lead().id)");
 assert.ok(tick("flight.auto===lead().id&&flight.autoMode==='formation'"));
}
reach('start',"mode==='flight'&&!lead()?.npcPort&&!lead().patrolReverse&&canScanShip(lead())");
follow(false);
reach('line',"lead().cruise&&lead().cedarHaul.entered");
reach('transfer',"lead().npcPort?.phase==='approach'&&lead().npcPort.age>1");
reach('home',"!lead().npcPort&&lead().patrolReverse&&canScanShip(lead())");
follow(true);
reach('signed',"book()?.waybills?.length===2");
assert.ok(tick('book().waybills[0].lines[0].received===duty.load&&book().waybills[1].lines[0].received===duty.quantity'));
