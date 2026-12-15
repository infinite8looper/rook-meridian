// Start with a normal departure from hollow-haulage.mjs. Each checkpoint
// is loaded back into the running game before flying on.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [source,dir,route='bond',line='water']=process.argv.slice(2);
const lines={water:5,pitcher:6,measure:7};
assert.ok(Object.hasOwn(lines,line),'Choose water, pitcher or measure');
assert.ok(dir&&['bond','guard','hold'].includes(route),'Supply a pilot, new output directory and bond, guard or hold');
mkdirSync(dir,{recursive:true});
const {pilot}=JSON.parse(readFileSync(source,'utf8'));
const {run}=game(),tick=code=>run(code,120000);
tick(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('ice evening');
 const saved=${JSON.stringify(pilot)},act=doAction;
 localStorage.setItem(slotKey(saved.slot),JSON.stringify(saved));act('slot:'+saved.slot);
 const rig=p.nightRegister?.rig??${lines[line]};
 const crew=()=>world.find(e=>e.cedarHaul?.hollow===rig&&!e.dead),job=()=>p.nightRegister;
 let elapsed=0,bumps=0;
 const inspect=()=>JSON.stringify([elapsed.toFixed(2),mode,flight.autoMode,job()?.phase,crew()?.npcPort?.phase,
  crew()?.health,crew()&&Math.round(dist(flight.pos,crew().pos)),world.filter(q=>q.registerWing&&!q.dead).map(q=>[Math.round(dist(q.pos,flight.pos)),isHostile(q)]),p.asterWaybills?.length,bumps]);
 const impact=resolveHullImpact;resolveHullImpact=(...args)=>{bumps++;return impact(...args)};
 function next(stop){
  for(let i=0;i<200;i++){
   elapsed+=.05;gameClock+=.05;
   if(mode==='flight')updateFlight(.05);
   else if(mode==='approach')approachFrame(.05);
   else if(mode==='station')updatePortDeparture(.05);
   if(stop())return true;
   if(mode==='dead'||job()?.phase==='failed')throw Error(inspect());
  }
 }
`);
function fly(goal){
 for(let n=0;n<16;n++)if(tick('next(()=>'+goal+')'))return;
 assert.fail(goal+' '+tick('inspect()'));
}
function record(label){
 console.log(label,tick('inspect()'));
 const data=JSON.parse(tick('save();localStorage.getItem(slotKey(p.slot))'));
 writeFileSync(join(dir,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:data}),{flag:'wx'});
 const before=tick('job()?.phase');
 tick("act('slot:'+p.slot)");
 assert.equal(tick('job()?.phase'),before);
}
function action(key){
 assert.ok(tick('ui.innerHTML.includes('+JSON.stringify(key)+')'),key);
 tick('act('+JSON.stringify(key)+')');
}
if(!tick('job()')){
 tick("act('log');act('hollowscan:'+crew().id)");
 action('register:ride'+tick('crew().id'));
 assert.ok(tick("flight.auto===crew().id&&job().phase==='out'"));
 record('ride');
 fly("job().phase==='loading'");record('cutter');
 fly("job().phase==='claim'");record('hail');
}
assert.equal(tick('job().phase'),'claim');
tick("act('log');act('hollowscan:'+crew().id)");
action('register:'+route);
action('contactwing:'+tick('crew().id'));
record('answer');
if(route==='guard'){
 fly('world.some(e=>e.registerWing&&isHostile(e)&&dist(e.pos,flight.pos)<1050)');
 record('crossing');
}
fly("['failed','filed'].includes(job().phase)");
record('delivery');
if(tick("job().phase==='failed'")){
 assert.equal(route,'guard');
 console.log('Unescorted loss',tick('job().reason'));
}else{
 assert.ok(tick('p.asterWaybills.filter(b=>b.carrier===job().name).length===2&&bumps===0'));
 if(route==='hold'&&tick('registerShortage(job())')){
  tick("act('log')");
  action('register:market');
  fly("mode==='station'&&p.port===registerMarket&&!flight.sequence");
  record('supplier');
  const before=tick('p.credits'),bill=tick("registerShortage(job())*counterQuote(U.goods.find(g=>g.name==='Water')).buy");
  action('register:buy');
  tick("act('register:buy')");
  assert.equal(before-tick('p.credits'),bill);
  assert.equal(tick('p.cargo.Water'),8);
  record('cans');
  tick("act('launch')");
  fly("mode==='flight'&&!flight.sequence");
 }
 tick("act('log')");
 action('register:home');
 fly("mode==='station'&&p.port===registerHome&&!flight.sequence");
 record('cashier');
 const cash=tick('p.credits');
 action('register:collect');
 tick("act('register:collect')");
 assert.equal(tick('p.credits')-cash,route==='bond'?1160:1800);
 record('home');
 assert.ok(tick("job().phase==='paid'&&ui.innerHTML.includes(registerStory[job().choice])"));
}
