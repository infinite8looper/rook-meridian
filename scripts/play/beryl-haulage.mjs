// Two independent pilots. One watches a release at Works Two. One follows
// Glass Finch from the receiver, sees the transfer and brings a receipt back.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [folder]=process.argv.slice(2);
assert.ok(folder,'Supply a new output directory');
mkdirSync(folder,{recursive:true});
function start(){
 const {run}=game(),tick=s=>run(s,120000);
 tick(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('rigs');p.rep.Outcasts=20;arrive('Tau-23');
 const carrier=n=>world.find(e=>e.cedarHaul?.beryl===n&&!e.dead);
 const lead=()=>carrier(1),act=doAction;
 let elapsed=0,gap=Infinity;
 const status=()=>JSON.stringify([mode,p.port,flight.autoMode,carrier(1)?.npcPort?.phase,carrier(2)?.npcPort?.phase,p.asterWaybills?.length]);
 `);
 function record(label){
  const before=tick('status()'),pilot=JSON.parse(tick('save();localStorage.getItem(slotKey(p.slot))'));
  writeFileSync(join(folder,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
  tick("act('slot:'+p.slot)");
  assert.equal(tick('status()'),before,label);
  console.log(tick('elapsed.toFixed(2)'),label,before);
 }
 return {tick,record};
}
{
 const {tick,record}=start();
 tick(`p.ship=U.ships.findIndex(h=>h.mooring==='large');
 flight.pos=[-14310,190,22680];startBerylHaulage();
 dockAt(world.find(e=>e.berylRig===2));
 for(let i=0;i<1380;i++){updatePortDeparture(1/60);elapsed+=1/60}`);
 record('rail');
 assert.ok(tick(`act('dock:skidWindow');ui.innerHTML.includes('Loading rail')&&carrier(2).npcPort.phase==='docked'`));
}
{
 const {tick,record}=start();
 tick(`flight.pos=[-14310,190,22680];flight.vel=[0,0,0];flight.speed=flight.throttle=0;
 function follow(until){
  for(let i=0;i<20;i++){
   gameClock+=.05;elapsed+=.05;updateFlight(.05);
   if(mode!=='flight'||!lead())throw Error(status());
   gap=Math.min(gap,dist(lead().pos,flight.pos)-lead().r);
   if(until())return true;
  }
  return false;
 }`);
 function fly(label,condition){
  for(let n=0;n<140;n++)if(tick('follow(()=>'+condition+')'))return record(label);
  assert.fail(label+' '+tick('status()'));
 }
 function join(){
  tick(`act('log');act('berylscan:'+lead().id);act('contactwing:'+lead().id)`);
  assert.ok(tick("lead().scanReport&&flight.auto===lead().id&&flight.autoMode==='formation'"));
 }
 fly('water',"!lead().npcPort&&canScanShip(lead())");
 join();
 fly('outbound',"lead().cruise&&lead().pos[0]>-4000");
 fly('transfer',"lead().npcPort?.phase==='approach'&&lead().npcPort.age>1");
 fly('ore',"!lead().npcPort&&canScanShip(lead())");
 join();
 fly('signed',"p.asterWaybills?.length===2");
 assert.ok(tick(`gap>0&&p.asterWaybills[0].lines[0].received===128&&p.asterWaybills[1].lines[0].received===64&&
  p.notebook[p.asterWaybills[0].registration].waybills.length===2`));
 console.log('Minimum pilot clearance',tick('gap.toFixed(1)'));
}
