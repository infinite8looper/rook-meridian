// AMBER_PILOT points to the chapter five home-safe.json after Tobin.
// Use the displayed clocks and shaft names, independently of the game's matcher.
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';

export default async function review(play){
 const read=play.evaluate,press=paperControl(play);
 const resume=async()=>{
  for(const action of ['pause','home','campaigns','slot:classic'])await press(action);
  await play.waitFor("mode==='station'");
 };
 const travel=async port=>{
  await press('launch');
  await play.waitFor("mode==='flight'",30000);
  if(!await read('!!flight.consolePage'))await press('console:Helm');
  await press('console:Ship');await press('flightcmd:log');
  await press('quay:locate');await play.waitFor("page==='map'");
  assert.equal(await read('getE(chart.selected)?.name'),port);
  await play.shot('route-'+port);
  await press('lanedock:'+await read('chart.selected'));
  await play.waitFor("mode==='station'||mode==='dead'",420000);
  assert.equal(await read('p.port'),port);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='station'&&atTobinPantry()");
 await press('pantry:hold');await press('dock:bar');await press('talkresident:wynn');
 await press('quay:take');
 assert.equal(await read('p.quayPair.kind'),'lamps');
 await play.shot('applications');
 await travel('LD-14');
 const rows=await read(`[...ui.querySelectorAll('.quay-roster fieldset')].map(group=>
  [...group.querySelectorAll('button')].map(b=>[b.dataset.action,b.innerText,b.getBoundingClientRect().height]))`);
 const [wire,lens]=rows.map(group=>group.map(([action,caption,height])=>{
  const [,shaft,h,m]=/^(East|West)\s+(\d\d):(\d\d)$/.exec(caption.trim());
  assert.ok(height>=44,action);
  return {action,shaft,time:Number(h)*60+Number(m)};
 }));
 const pairs=wire.flatMap(a=>lens.filter(b=>a.shaft===b.shaft&&(b.time-a.time+1440)%1440===10).map(b=>[a,b]));
 assert.equal(pairs.length,1);
 const [[a,b]]=pairs,wrong=lens.find(x=>x.shaft!==a.shaft);
 // Check before paperControl scrolls the next control into view. Otherwise
 // the driver can silently correct an off-screen roster or filing button.
 async function checkForm(){
  const controls=await read(`[...ui.querySelectorAll('.quay-form button,.quay-form [role=status]')].map(el=>{
   const r=el.getBoundingClientRect(),x=r.left+r.width/2;
   return {label:el.dataset.action||'status',height:r.height,width:r.width,
    visible:[r.top+2,r.bottom-2].every(y=>el.contains(document.elementFromPoint(x,y)))};
  })`);
  assert.equal(controls.length,8);
  for(const c of controls){
   if(c.label!=='status')assert.ok(c.height>=44&&c.width>=44,c.label);
   assert.ok(c.visible,JSON.stringify(c));
  }
 }
 await press(a.action);await press(wrong.action);
 await checkForm();
 assert.ok(await read(`ui.querySelector('[data-action="quay:file"]').disabled`));
 await play.shot('split');
 await resume();
 assert.deepEqual(await read(`[...ui.querySelectorAll('.quay-roster [aria-pressed=true]')].map(b=>b.dataset.action)`),
  [a.action,wrong.action]);
 await press(b.action);
 await checkForm();
 await play.shot('matched');await press('quay:file');
 assert.ok(await read('p.quayPair.filed&&!!p.quayBreakfast.reply'));
 await press('log');await press('quay:inspect');
 await play.waitFor("page==='notebook'&&counter.view?.key===quayCheckId");
 const check=await read("p.notebook[JSON.stringify(['artifact',quayCheckId])]");
 const time=clock=>Number(clock.slice(0,2))*60+Number(clock.slice(3));
 assert.deepEqual([check.shaft,time(check.evi),time(check.sol)],[a.shaft,a.time,b.time]);
 await play.shot('brass');
 await press('quay:turn');
 await play.waitFor("!counter.view.turn&&Math.cos(counter.heading)<-.95");
 if(process.env.ROOK_PHONE==='1'){
  await play.phoneScreen(play.height,play.width);
  await play.waitFor('turningPhone');
  await play.phoneScreen(play.width,play.height,true);
  await play.waitFor('!turningPhone');
  assert.ok(await read('counter.view?.key===quayCheckId&&Math.cos(counter.heading)<-.95'));
 }
 await play.shot('reverse');
 await press('back');await press('back');
 assert.ok(await read("mode==='station'&&p.port==='LD-14'"));
 await travel('Leeds');
 await press('dock:bar');await press('talkresident:wynn');await press('quay:hand');
 await resume();
 assert.ok(await read("p.quayPair.returned&&!p.quayPair.letter&&ui.textContent.includes(quayLines.receipt)"));
 await play.shot('receipt');
 play.assertNoErrors();
}
