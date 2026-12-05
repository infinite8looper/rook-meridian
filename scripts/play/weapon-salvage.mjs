/* Floating weapons: stage a salvage-eligible pilot and two known loot rolls.
   Destroy each raider with real gunfire, inspect the dropped weapon and recover it with B,
   then open the manifest from the pause menu with real clicks, jettison the
   spare, look back at it and recover it again with Shift+B.
     node scripts/play-driver.mjs --scenario scripts/play/weapon-salvage.mjs --output <dir> [--canvas] */
import assert from 'node:assert/strict';
import {placePlayer,clearShips,setCondition,parkTarget,screenOf,setTarget} from './staging.mjs';
export const name='weapon-salvage';

const state=play=>play.stage(()=>({mode,page,view:flight.view,kills:p.kills,energy:Math.round(flight.energy),
 guns:world.filter(e=>e.kind==='salvage'&&!e.dead&&Number.isInteger(e.equipmentIndex)).map(e=>({id:e.id,index:e.equipmentIndex,name:e.name,dist:Math.round(dist(e.pos,flight.pos)),pos:e.pos.map(Math.round)})),
 stock:Object.fromEntries(Object.entries(inventoryCounts()).map(([i,n])=>[U.guns[i].name,n])),tethers:beamShots.filter(b=>b.tractor&&simTime-b.born<b.life).length,
 toast:document.querySelector('#toast')?.textContent||''}));
const buttons=play=>play.stage(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>({action:b.dataset.action||'',text:b.textContent.trim().slice(0,40),disabled:b.disabled})));

export default async function weaponSalvage(play){
 await play.freeFlight();
 await clearShips(play,60000);await placePlayer(play,{speed:0,throttle:0});await play.hold('KeyS',1200);
 // Keep combat, drops and recovery on their normal paths. Control only the random
 // loot roll for the marked ship, so eligibility changes cannot silently skip a drop.
 await play.stage(()=>{
  p.credits=1500000;
  const release=dropShipEquipment,rolls=[1,0];
  dropShipEquipment=(ship,roll)=>release(ship,ship.playTarget?rolls.shift():roll);
 });
 let dropped=null,kills=0;
 for(let attempt=1;attempt<=2;attempt++){
  await setCondition(play,{hull:1,shield:1,energy:1});
  await parkTarget(play,{ahead:170,hull:12,shield:0});
  const mark=await screenOf(play);await play.mouseMove(mark.x,mark.y,{steps:4,ms:100});
  const before=await state(play);
  await play.mouseDown('right');
  let frames=null;
  if(attempt===1)frames=await play.sequence('01-kill',6,150);
  try{await play.waitFor('!target()',5000,60)}finally{await play.mouseUp('right')}
  if(frames)await play.sheet('01-kill-sheet',frames,{cols:3,width:2400});
  await play.wait(350);
  const after=await state(play);kills++;
  play.note('kill '+attempt+': kills '+before.kills+'->'+after.kills+' floating weapons '+JSON.stringify(after.guns));
  if(attempt===1)assert.equal(after.guns.length,0,'Failed loot roll released equipment');
  if(after.guns.length)dropped=after.guns[0];
  else await clearShips(play,60000);
 }
 assert.ok(dropped,'The eligible ship did not release a surviving gun on a winning loot roll');
 play.note('weapon dropped after '+kills+' kills: '+JSON.stringify(dropped));

 // Look at it: select it with a real click on its marker, then stills in cockpit and chase.
 const spot=await screenOf(play,dropped.id);
 play.note('floating weapon on screen '+JSON.stringify(spot));
 if(spot.onScreen){await play.click(spot.x,spot.y,'left');await play.wait(400)}
 const picked=await play.evaluate('target()?.id');
 play.note('left click on the floating weapon selected '+(picked===dropped.id?'it':'contact '+picked));
 if(picked!==dropped.id)await setTarget(play,dropped.id);
 await play.shot('02-floating-weapon-cockpit');
 await play.tap('F5');await play.wait(900);
 await play.shot('03-floating-weapon-chase');
 // It floats outside tractor range (about 119 m): close on it with the real throttle, then stop.
 await play.keyDown('KeyW');
 try{await play.waitFor('dist(getE('+dropped.id+').pos,flight.pos)<95',20000,60)}finally{await play.keyUp('KeyW')}
 await play.hold('KeyS',1300);
 play.note('closed to '+(await play.evaluate('Math.round(dist(getE('+dropped.id+').pos,flight.pos))'))+' m with W');
 await play.shot('03b-floating-weapon-chase-close');
 const stockBefore=(await state(play)).stock;
 const pre=await play.sequence('04-recover-before',1,40);
 await play.tap('KeyB');
 const frames=await play.sequence('04-recover',5,200);
 await play.sheet('04-recover-sheet',[...pre,...frames],{cols:3,width:2400});
 await play.wait(600);
 const got=await state(play);
 play.note('B: stock '+JSON.stringify(stockBefore)+' -> '+JSON.stringify(got.stock)+' toast "'+got.toast+'" floating '+got.guns.length);
 assert.equal(got.guns.length,0,'B did not recover the floating weapon');
 const gunName=dropped.name.replace(/ · equipment$/,'');
 assert.equal((got.stock[gunName]||0),(stockBefore[gunName]||0)+1,'The recovered weapon is not in the locker');

 // Manifest: pause with F1, find the manifest and jettison the spare with real clicks.
 await play.tap('F1');await play.wait(700);
 let list=await buttons(play);
 play.note('pause menu buttons '+JSON.stringify(list.map(b=>b.action+'|'+b.text)));
 await play.shot('05-pause-menu');
 const cargo=list.find(b=>/cargo/i.test(b.action)||/cargo|manifest/i.test(b.text));
 assert.ok(cargo,'No cargo or manifest control on the pause menu');
 await play.clickSelector('button[data-action="'+cargo.action+'"]');await play.wait(700);
 list=await buttons(play);
 await play.shot('06-manifest');
 const jet=list.find(b=>b.action==='jettisongun:'+dropped.index);
 play.note('manifest buttons '+JSON.stringify(list.map(b=>b.action+'|'+b.text+(b.disabled?'|disabled':''))));
 assert.ok(jet&&!jet.disabled,'No enabled Jettison one control for the spare weapon');
 await play.clickSelector('button[data-action="'+jet.action+'"]');await play.wait(600);
 await play.shot('07-manifest-after-jettison');
 list=await buttons(play);
 const afterJet=await state(play);
 play.note('after jettison: mode '+afterJet.mode+' stock '+JSON.stringify(afterJet.stock)+' floating '+JSON.stringify(afterJet.guns));
 assert.equal(afterJet.guns.length,1,'Jettison did not release a floating weapon');
 assert.equal(afterJet.guns[0].index,dropped.index,'The manifest released a different weapon');
 // Back to flight with real input.
 for(let i=0;i<4&&(await state(play)).mode!=='flight';i++){
  const now=await buttons(play),resume=now.find(b=>/resume|return to flight|back to flight/i.test(b.text))||now.find(b=>/back|close/i.test(b.text));
  if(resume)await play.clickSelector('button[data-action="'+resume.action+'"]');else await play.tap('Escape');
  await play.wait(600);
 }
 const flying=await state(play);
 assert.equal(flying.mode,'flight','Could not return to flight from the manifest: mode '+flying.mode);
 // It floats 20 m astern: look back at it in chase and cockpit, then recover the selected canister with Shift+B.
 await setTarget(play,flying.guns[0].id);
 await play.keyDown('KeyV');await play.wait(600);await play.shot('08-jettisoned-chase-rear');
 await play.keyUp('KeyV');await play.tap('F5');await play.wait(900);
 await play.keyDown('KeyV');await play.wait(600);await play.shot('09-jettisoned-cockpit-rear');
 const pre2=await play.sequence('10-recover-selected-before',1,40);
 await play.chord(['ShiftLeft','KeyB'],80);
 const frames2=await play.sequence('10-recover-selected',5,200);
 await play.keyUp('KeyV');
 await play.sheet('10-recover-selected-sheet',[...pre2,...frames2],{cols:3,width:2400});
 await play.wait(500);
 const end=await state(play);
 play.note('Shift+B: stock '+JSON.stringify(end.stock)+' toast "'+end.toast+'" floating '+end.guns.length);
 assert.equal(end.guns.length,0,'Shift+B did not recover the jettisoned weapon');
 assert.equal(end.stock[gunName],got.stock[gunName],'Jettison and recovery changed the weapon count');
 await play.measureRate(2000,'after salvage');
 play.assertNoErrors();
}
