// Follow Dessa's correspondence in the real flight controller. Render calls
// are suppressed. Use the resulting files in the private browser review.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';
const [dir,end='public']=process.argv.slice(2);
assert.ok(dir&&['public','private'].includes(end));
mkdirSync(dir,{recursive:true});
const {run}=game(),tick=s=>run(s,120000);
tick(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('relief');p.rep.Outcasts=20;arrive('Tau-23');
 dockAt(laneRoutePort(berylReceiver));
 const act=doAction,order=key=>act('relief:'+key),file=()=>p.reliefHand;
 const route=()=>couplingRoutes(file())[0];
 const impact=resolveHullImpact;
 let elapsed=0,hits=0;
 resolveHullImpact=(...args)=>{hits++;return impact(...args)};
 const inspect=()=>JSON.stringify([mode,p.system,p.port,file(),flight.autoMode,getE(flight.auto)?.name,transit?.passagePhase,flight.pos.map(Math.round),Math.round(p.hull),hits]);
 function second(until){
  for(let n=0;n<20;n++){
   gameClock+=.05;elapsed+=.05;
   if(mode==='flight')updateFlight(.05);
   else if(mode==='station')updatePortDeparture(.05);
   else if(mode==='approach')approachFrame(.05);
   else throw Error(inspect());
   if(until())return true;
  }
  return false;
 }`);
function write(label){
 const before=tick('inspect()');
 const pilot=JSON.parse(tick('save();localStorage.getItem(slotKey(p.slot))'));
 writeFileSync(join(dir,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
 tick("act('slot:'+p.slot)");
 console.log(tick('elapsed.toFixed(2)'),label,before);
 assert.equal(tick("JSON.stringify(file())"),JSON.stringify(pilot.reliefHand));
}
function fly(label,until){
 for(let i=0;i<280;i++){
  if(tick('second(()=>'+until+')'))return write(label);
  if(i%30===0)console.log(i,tick("inspect()"));
 }
 assert.fail(tick("inspect()"));
}
function approach(label){
 tick("act('log');order('fly'+route().id)");
 fly(label,"mode==='flight'&&!transit&&!flight.auto&&inInteractionRange(route(),flight.pos)");
 tick("act('log');order('scan'+route().id)");
}
write('offer');
tick("order('accept');act('launch')");
fly('departure',"mode==='flight'&&!flight.sequence");
approach('tap');
assert.equal(tick('file().phase'),'train');
tick("act('back')");
approach('coupling');
assert.equal(tick('file().phase'),'match');
tick("act('back')");
write('card');
tick("act('log');order('card')");
assert.ok(tick("page==='notebook'&&ui.innerHTML.includes('relief:turn')"));
tick("order('read3')");
assert.ok(tick("page==='log'&&file().phase==='claim'"));
tick("act('back')");
write('decision');
if(end==='public'){
 approach('hunter');
 assert.ok(tick('file().film'));
 tick("order('fly'+route().id)");
 fly('crossing',"transit?.passagePhase==='out'");
 fly('through',"p.system==='Tau-31'&&!transit");
}
tick("act('log');order('fly'+couplingRoutes(file()).find(e=>e.kind==='station').id)");
fly('hearing',"mode==='station'");
assert.ok(tick("ui.innerHTML.includes('relief:"+end+"')"),tick("inspect()"));
tick("order('"+end+"')");
write('notice');
assert.equal(tick('file().choice'),end);
assert.equal(tick('hits'),0);
