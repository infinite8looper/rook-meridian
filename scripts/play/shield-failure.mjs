/* Three armed hostiles collapse the pilot's shield in a real fight. Captures
   the recovery countdown in the cockpit and in the chase view, times it
   against the wall clock, waits for the restart, then lets the shield fall a
   second time and spends one shield battery with F.
     node scripts/play-driver.mjs --scenario scripts/play/shield-failure.mjs --output <dir> [--canvas] --max-seconds 600 */
import assert from 'node:assert/strict';
import * as stage from './staging.mjs';
import * as ord from './ordnance-telemetry.mjs';
export const name='shield-failure';

const spot=[0,2600,0];
export default async function shieldFailure(play){
 await play.freeFlight();
 await stage.gotoSystem(play,'Dublin');
 await ord.install(play);
 const hulls=await stage.listHulls(play);
 const hull=hulls.filter(h=>h.role!=='Freighter'&&h.weaponClass>=4).sort((a,b)=>b.hull-a.hull)[0];
 const fitted=await stage.giveShip(play,hull.id,{gun:'best'});
 const shieldSpec=await play.stage(()=>{const s=hardwareSpec('shield');return {id:s.id,name:s.name,rebuild:s.rebuild||null,threshold:s.threshold||0,regen:s.regen,max:maxShield()}});
 play.note('hull '+JSON.stringify(fitted)+' shield '+JSON.stringify(shieldSpec));
 const fight=async()=>{
  await stage.placePlayer(play,{pos:spot,yaw:0,pitch:0,speed:0,throttle:0});
  await stage.clearShips(play,8000);await stage.setCondition(play,{hull:1,shield:.35,energy:1});
  await stage.giveAmmo(play,{bats:2});
  for(const [ahead,side] of [[380,0],[340,220],[340,-220],[300,0]])await stage.spawnShip(play,{stance:'hostile',ahead,side});
  await play.wait(150);await ord.drain(play);
  await play.waitFor("p.shield<=0||mode!=='flight'",60000,40);
  assert.equal(await play.evaluate('mode'),'flight','Pilot lost before the shield fell');
 };

 // First collapse: watch the countdown in both views, then the restart.
 await fight();
 const down=await play.sample('shield collapsed'),wall0=Date.now();
 const cockpit=await play.sequence('countdown-cockpit',6,700);
 await play.sheet('1-countdown-cockpit-sheet',cockpit,{cols:3});
 await play.tap('F5');await play.wait(400);
 const chase=await play.sequence('countdown-chase',4,700);
 await play.sheet('2-countdown-chase-sheet',chase,{cols:2});
 await stage.clearShips(play,8000); // the fight ends here so the hull survives the wait
 await play.waitFor('p.shield>0',30000,50);
 const up=await play.sample('shield restarted'),wall1=Date.now();
 await play.wait(400);await play.shot('3-restarted-chase');
 await play.tap('F5');await play.wait(400);
 const first=await ord.drain(play);
 const waits=first.state.filter(s=>s.recovery>0),t0=waits[0],t1=waits[waits.length-1];
 const spoken=first.events.filter(e=>e.type==='speak').map(e=>e.speaker+': '+e.line),cues=[...new Set(first.events.filter(e=>e.type==='cue').map(e=>e.name))];
 const toast=[...new Set(first.state.map(s=>s.toast).filter(Boolean))];
 const report={collapseAt:down.simTime,restartAt:up.simTime,simSeconds:Math.round((up.simTime-down.simTime)*100)/100,wallSeconds:Math.round((wall1-wall0)/100)/10,
  countdownFirst:t0?.recovery,countdownLast:t1?.recovery,countdownSimSpan:t0&&t1?Math.round((t1.t-t0.t)*100)/100:null,countdownWallSpan:t0&&t1?Math.round((t1.wall-t0.wall)/10)/100:null,
  shieldAtRestart:up.shield,maxShield:up.maxShield,spoken,cues,toast,hull:[down.hull,up.hull]};
 play.note('FIRST COLLAPSE '+JSON.stringify(report));
 assert.ok(spoken.some(l=>/Shield failure/.test(l)),'The shield-failure line was not sent to the voice deck');

 // Second collapse: one shield battery.
 await fight();
 await play.wait(900);
 const before=await play.sample('second collapse before F');
 const shots=play.sequence('battery',5,260);await play.wait(200);
 await play.tap('KeyF');
 const frames=await shots;await play.sheet('4-battery-sheet',frames,{cols:5});
 const after=await play.sample('after F');
 await stage.clearShips(play,8000);
 const second=await ord.drain(play);
 play.note('BATTERY '+JSON.stringify({shield:[before.shield,after.shield],bats:[before.bats,after.bats],recoveryBefore:second.state.filter(s=>s.recovery>0).slice(-1)[0]?.recovery,toast:[...new Set(second.state.map(s=>s.toast).filter(Boolean))],cues:[...new Set(second.events.filter(e=>e.type==='cue').map(e=>e.name))]}));
 assert.equal(after.bats,before.bats-1,'F did not spend a shield battery');
 assert.ok(after.shield>0,'The battery did not restart the shield');
 await play.measureRate(2000,'after the fights');
 play.assertNoErrors();
}
