// Exercise both halves of a consignment through the normal flight controls.
// Only seed the origin and reputation. Continue each checkpoint before flying on.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [dir,side='lantern',step='0.05']=process.argv.slice(2);
assert.ok(dir&&['lantern','cedar'].includes(side)&&+step>0&&+step<=.1,
 'node scripts/play/tern-post.mjs output-directory [lantern|cedar] [seconds per tick]');
mkdirSync(dir,{recursive:true});
const {run}=game(),tick=code=>run(code,120000);
tick(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('channel');p.rep.Outcasts=20;
 arrive('${side==='lantern'?'Tau-29':'Tau-31'}');dockAt(laneRoutePort(ternStops[p.system].port));
 const act=doAction,job=()=>p.ternPost,lead=()=>ternShip(),dt=${+step};
 let elapsed=0,bumps=0;
 const inspect=()=>JSON.stringify([Math.round(elapsed),p.system,mode,job()?.phase,job()?.reason,lead()?.npcPort?.phase,
  lead()?.health,lead()&&Math.round(dist(flight.pos,lead().pos)),transit||p.port?null:flight.autoMode,transit?.passagePhase,
  !!transit?.formation,lead()?.cargo,job()?.receipts.length,p.hull,bumps]);
 const collision=resolveHullImpact;resolveHullImpact=(...args)=>{bumps++;return collision(...args)};
 function next(stop){
  for(let i=0;i*dt<10;i++){
   if(stop())return true;
   elapsed+=dt;gameClock+=dt;
   if(mode==='station')updatePortDeparture(dt);
   else if(mode==='approach')approachFrame(dt);
   else if(mode==='flight')updateFlight(dt);
   else throw Error(inspect());
   if(job()?.phase==='lost')throw Error(inspect());
  }
 }`);
function fly(goal){
 for(let n=0;n<30;n++)if(tick('next(()=>'+goal+')'))return;
 assert.fail(goal+' '+tick('inspect()'));
}
function record(label){
 const before=tick('inspect()');
 console.log(label,before);
 const data=JSON.parse(tick('save();localStorage.getItem(slotKey(p.slot))'));
 writeFileSync(join(dir,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:data}),{flag:'wx'});
 tick("act('slot:'+p.slot)");
 assert.equal(tick('inspect()'),before,label);
}
function action(key){
 assert.ok(tick('ui.innerHTML.includes('+JSON.stringify(key)+')'),key);
 tick('act('+JSON.stringify(key)+')');
}
record('offer');
action('tern:book');
record('booked');
action('launch');
for(const leg of ['first','return']){
 fly("mode==='flight'&&job().phase==='outbound'&&!lead().npcPort");
 record(leg+'-scan');
 tick("act('log')");
 action('tern:scan');
 action('contactwing:'+tick('lead().id'));
 fly("transit?.formation&&transit.age>2");
 record(leg+'-lane');
 fly("transit?.passagePhase==='out'");
 record(leg+'-gate');
 fly("transit?.passagePhase==='in'");
 record(leg+'-receive');
 fly("!transit&&job().phase==='inbound'");
 assert.ok(tick("flight.autoMode==='formation'&&flight.auto===lead().id"));
 fly("transit?.formation&&transit.age>2");
 record(leg+'-delivery');
 fly("lead()?.npcPort?.phase==='approach'");
 record(leg+'-berth');
 fly("job().phase==='filed'||job().phase==='loading'");
 record(leg+'-receipt');
}
tick("act('log')");
action('tern:home');
fly("mode==='station'");
record('pay');
const credits=tick('p.credits');
action('tern:pay');
tick("act('tern:pay')");
assert.equal(tick('p.credits'),credits+3600);
assert.equal(tick('bumps'),0);
record('paid');
