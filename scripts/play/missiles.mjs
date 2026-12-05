/* Launches each launcher class with Q at three targets: closing ahead (chase view), at the
   edge of the launch cone (and once truly abeam, which the launcher refuses),
   and an armed hostile in a turning fight that the pilot keeps in front with
   real arrow keys. Records launch point, speed, measured turn rate and flight
   time for every round.
     node scripts/play-driver.mjs --scenario scripts/play/missiles.mjs --output <dir> [--canvas] --max-seconds 600 */
import assert from 'node:assert/strict';
import * as stage from './staging.mjs';
import * as ord from './ordnance-telemetry.mjs';
export const name='missiles';

const spot=[0,2600,0];
export default async function missiles(play){
 await play.freeFlight();
 await stage.gotoSystem(play,'Dublin');
 await ord.install(play);
 const launchers=(await stage.listOrdnance(play)).secondaries,results=[];
 const classes=['missile','homing','torpedo','disruptor'].map(kind=>launchers.find(l=>l.kind===kind));
 const reset=async()=>{
  await play.releaseAll();
  await stage.placePlayer(play,{pos:spot,yaw:0,pitch:0,speed:0,throttle:0});
  await stage.clearShips(play,6000);await stage.setCondition(play,{hull:1,shield:1,energy:1});
  await play.wait(250);await ord.drain(play);
 };
 const flyOut=async(label,foe,before)=>{
  await play.waitFor("!bolts.some(b=>b.who==='player'&&b.missileModel)",20000,150).catch(()=>play.note(label+': round still in flight after 20 s'));
  await play.wait(300);
  const data=await ord.drain(play),rounds=ord.summarise(data).filter(r=>r.who==='player'),launch=data.events.find(e=>e.type==='launch'&&e.who==='player');
  const after=await stage.findShip(play,{stance:'hostile'});
  const fx=data.events.filter(e=>e.type==='effect').map(e=>e.effect+'@'+e.range+'m'),cues=[...new Set(data.events.filter(e=>e.type==='cue').map(e=>e.name))];
  const row={label,launch:launch&&{fromPilot:launch.fromPilot,speed:launch.speed,nose:launch.nose},round:rounds[0]||null,targetBefore:{hull:before.hull,shield:before.shield,dist:before.dist},targetAfter:after&&after.id===foe.id?{hull:after.hull,shield:after.shield}:'destroyed',effects:fx,cues,npcLures:data.state.reduce((n,s)=>Math.max(n,s.lures.length),0)};
  results.push(row);play.note(JSON.stringify(row));return row;
 };

 for(const launcher of classes){
  const tag=launcher.kind;
  // 1. Closing target ahead.
  await reset();await stage.giveAmmo(play,{missiles:10,secondary:launcher.id});
  let foe=await stage.spawnShip(play,{stance:'hostile',ahead:850,passive:true});
  await play.tap('KeyR');await play.wait(150);
  let before=await stage.findShip(play,{stance:'hostile'});
  await play.tap('F5');await play.wait(700);
  await ord.filmStart(play,{count:20,every:70});await play.wait(160);
  await play.tap('KeyQ');
  let frames=await ord.filmEnd(play,tag+'-ahead');
  await play.shot(tag+'-1-ahead-chase-hud');
  await play.tap('F5');
  const sent=await play.sample(tag+' ahead after Q');
  assert.equal(sent.missiles,9,tag+': Q did not launch at the target ahead: '+sent.hud.toast);
  await play.sheet(tag+'-1-ahead-chase-sheet',frames,{cols:5});
  await flyOut(tag+' ahead',foe,before);

  // 2. Truly abeam is refused (once); then the edge of the launch cone.
  if(launcher===classes[0]){
   await reset();await stage.giveAmmo(play,{missiles:10,secondary:launcher.id});
   foe=await stage.spawnShip(play,{stance:'hostile',ahead:0,side:600,passive:true});
   await play.tap('KeyR');await play.wait(120);await play.tap('KeyQ');await play.wait(200);
   const refused=await play.sample('abeam 90 degrees after Q');
   play.note('abeam 90 degrees: missiles '+refused.missiles+', toast "'+refused.hud.toast+'"');
   assert.equal(refused.missiles,10,'A launch at a target 90 degrees abeam was accepted');
   await play.shot(tag+'-2-abeam-refused');
  }
  await reset();await stage.giveAmmo(play,{missiles:10,secondary:launcher.id});
  foe=await stage.spawnShip(play,{stance:'hostile',ahead:420,side:560,passive:true});
  await play.stage(id=>{getE(id).cmStock=0},foe.id); // spent lures, so the seeker alone decides this one
  await play.tap('KeyR');await play.wait(120);
  before=await stage.findShip(play,{stance:'hostile'});
  await ord.filmStart(play,{count:20,every:90});await play.wait(160);
  await play.tap('KeyQ');
  frames=await ord.filmEnd(play,tag+'-offbore');
  const side=await play.sample(tag+' off-bore after Q');
  play.note(tag+' off-bore: missiles '+side.missiles+', toast "'+side.hud.toast+'"');
  await play.sheet(tag+'-3-offbore-sheet',frames,{cols:5});
  if(side.missiles===9)await flyOut(tag+' off-bore',foe,before);

  // 3. Armed hostile in a turning fight; the pilot steers onto it with real arrow keys and launches when the rack allows.
  await reset();await stage.giveAmmo(play,{missiles:10,secondary:launcher.id});
  foe=await stage.spawnShip(play,{stance:'hostile',ahead:900,hull:260,shield:120});
  await play.tap('KeyR');await play.keyDown('KeyW');
  await ord.steer(play,foe.id,4500);
  before=await stage.findShip(play,{stance:'hostile'});
  let launched=false;
  await ord.steer(play,foe.id,12000,{each:async b=>{
   if(!b)return true;
   const left=await play.evaluate('p.missiles');
   if(left<10){launched=true;return true}
   if(b.ahead>.6)await play.tap('KeyQ',40);
   return false;
  }});
  play.note(tag+' turning fight: launched '+launched);
  if(launched){
   before=await stage.findShip(play,{stance:'hostile'})||before;
   const chase=ord.steer(play,foe.id,5000,{each:async()=>!(await play.evaluate("bolts.some(b=>b.who==='player'&&b.missileModel)"))});
   await ord.filmStart(play,{count:15,every:120});
   await chase;frames=await ord.filmEnd(play,tag+'-fight');await play.sheet(tag+'-4-fight-sheet',frames,{cols:5});
   await play.keyUp('KeyW');
   await flyOut(tag+' turning fight',foe,before);
  }else await play.keyUp('KeyW');
 }
 await play.releaseAll();
 await play.measureRate(2000,'after the launches');
 play.note('SUMMARY '+JSON.stringify(results.map(r=>({label:r.label,nose:r.launch?.nose,from:r.launch?.fromPilot,speed:r.round?.speed,trackDeg:r.round?.trackDeg,peak:r.round?.peakTurnDeg,mean:r.round?.meanTurnDeg,flight:r.round?.flight,end:r.round?.end,miss:r.round?.miss,diverted:r.round?.diverted,target:r.targetAfter}))));
 play.assertNoErrors();
}
