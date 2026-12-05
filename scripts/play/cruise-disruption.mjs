/* Cruise interception both ways.
   A. The pilot charges cruise with C while an armed hostile is near; the
      hostile's disruptor (its own decision) cancels the drive. The pilot
      presses C during the lockout and again after it.
   B. The pilot fits a disruptor and launches it with Q at a hostile that is
      fleeing under cruise (its hull is staged below the 30% break-off line).
     node scripts/play-driver.mjs --scenario scripts/play/cruise-disruption.mjs --output <dir> [--canvas] --max-seconds 600 */
import assert from 'node:assert/strict';
import * as stage from './staging.mjs';
import * as ord from './ordnance-telemetry.mjs';
export const name='cruise-disruption';

const spot=[0,2600,0];
export default async function cruiseDisruption(play){
 await play.freeFlight();
 await stage.gotoSystem(play,'Dublin');
 await ord.install(play);
 const reset=async()=>{
  await play.releaseAll();
  await stage.placePlayer(play,{pos:spot,yaw:0,pitch:0,speed:0,throttle:0});
  await stage.clearShips(play,9000);await stage.setCondition(play,{hull:1,shield:1,energy:1});
  await play.wait(250);await ord.drain(play);
 };

 // A. Hostile disruptor against the pilot's cruise.
 let hit=null;
 for(let attempt=0;attempt<4&&!hit;attempt++){
  await reset();
  await stage.spawnShip(play,{stance:'hostile',ahead:520});await stage.spawnShip(play,{stance:'hostile',ahead:480,side:240});
  await play.wait(300);
  await ord.filmStart(play,{count:24,every:200});await play.wait(160);
  await play.tap('KeyC');
  await play.wait(250);
  const charging=await play.sample('after C');
  hit=await play.waitFor('p.cruiseDisabled>0',9000,40).then(()=>true).catch(()=>false);
  const frames=await ord.filmEnd(play,'a-disrupted-'+attempt);
  if(!hit){play.note('A attempt '+(attempt+1)+': cruise was not disrupted; charge '+charging.charge+', cruise now '+await play.evaluate('flight.cruise'));await play.tap('Escape');continue}
  await play.sheet('a-1-disrupted-sheet',frames,{cols:6});
  await play.shot('a-2-lockout-cockpit');
  await play.tap('KeyC');await play.wait(200);
  const refused=await play.sample('C during the lockout');
  await play.tap('F5');await play.wait(500);await play.shot('a-3-lockout-chase');await play.tap('F5');
  await stage.clearShips(play,9000);
  await play.waitFor('!(p.cruiseDisabled>0)',9000,50);
  const freed=await play.sample('lockout ended');
  await play.tap('KeyC');await play.wait(300);
  const again=await play.sample('C after the lockout');
  await play.wait(2200);
  const cruising=await play.sample('2.5 s after the second C');
  await play.tap('KeyC');
  const data=await ord.drain(play),lock=data.state.filter(s=>s.cruiseDisabled>0),a=lock[0],b=lock[lock.length-1];
  const rounds=ord.summarise(data).filter(r=>r.who==='enemy'&&r.kind==='disruptor');
  const report={chargeAfterC:charging.charge,speedline:[charging.hud.speedline,refused.hud.speedline,freed.hud.speedline,again.hud.speedline,cruising.hud.speedline],refusedToast:refused.hud.toast,
   lockoutFirst:a?.cruiseDisabled,lockoutLast:b?.cruiseDisabled,lockoutSimSpan:a&&b?Math.round((b.t-a.t)*100)/100:null,lockoutWallSpan:a&&b?Math.round((b.wall-a.wall)/10)/100:null,
   rounds,toasts:[...new Set(data.state.map(s=>s.toast).filter(Boolean))],radio:[...new Set(data.state.map(s=>s.radio).filter(Boolean))],cues:[...new Set(data.events.filter(e=>e.type==='cue').map(e=>e.name+(e.kind?':'+e.kind:'')))],
   chargingAgain:again.charge,cruiseAgain:cruising.cruise,shield:[charging.shield,freed.shield]};
  play.note('A '+JSON.stringify(report));
  assert.ok(rounds.length,'No hostile disruptor was seen in flight');
  assert.ok(again.charge>0||again.cruise,'C did not charge the drive after the lockout');
 }
 if(!hit)play.note('A NOT ESTABLISHED: no hostile disrupted the drive in four attempts');

 // B. The pilot's disruptor against a fleeing hostile under cruise.
 const disruptor=(await stage.listOrdnance(play)).secondaries.find(l=>l.kind==='disruptor');
 await reset();
 await stage.giveAmmo(play,{missiles:6,secondary:disruptor.id});
 const foe=await stage.spawnShip(play,{stance:'hostile',ahead:330,hull:400,shield:0});
 await play.stage(id=>{const e=getE(id);e.health=e.maxHealth*.25;e.cmStock=0},foe.id);
 await play.tap('KeyR');
 const began=await play.waitFor('getE('+foe.id+')?.cruise===true',9000,40).then(()=>true).catch(()=>false);
 const before=await stage.findShip(play,{stance:'hostile'}),state0=await play.evaluate('({cruise:getE('+foe.id+')?.cruise,fleeing:getE('+foe.id+')?.fleeing,speed:V.len(getE('+foe.id+')?.vel||[0,0,0])})');
 play.note('B foe before launch '+JSON.stringify({began,...state0,dist:before?.dist}));
 await ord.filmStart(play,{count:24,every:150});await play.wait(160);
 await ord.steer(play,foe.id,6000,{each:async b=>{
  if(!b)return true;
  if(await play.evaluate('p.missiles')<6)return !(await play.evaluate("bolts.some(b=>b.who==='player'&&b.missileModel)"));
  if(b.ahead>.6)await play.tap('KeyQ',40);
  return false;
 }});
 const frames=await ord.filmEnd(play,'b-player-disruptor');await play.sheet('b-1-player-disruptor-sheet',frames,{cols:6});
 await play.wait(300);await play.shot('b-2-after-impact');
 const data=await ord.drain(play),rounds=ord.summarise(data).filter(r=>r.who==='player');
 const tracked=data.state.filter(s=>s.target&&s.target.id===foe.id),stopped=tracked.find(s=>s.target.cruiseDisabled>0);
 const after=await play.sample('after the disruptor');
 play.note('B '+JSON.stringify({launcher:disruptor.name,missiles:after.missiles,rounds,foeCruiseBefore:state0.cruise,disruptedAt:stopped?.t??null,foeLockout:stopped?.target.cruiseDisabled??null,foeCruiseAfter:tracked.slice(-1)[0]?.target.cruise,targetPanel:after.hud.targetPanel,toasts:[...new Set(data.state.map(s=>s.toast).filter(Boolean))]}));
 assert.ok(after.missiles<6,'Q did not launch the disruptor');
 await stage.clearShips(play,9000);
 await play.measureRate(2000,'after both cases');
 play.assertNoErrors();
}
