// Fly Min's patrol and return with the linen still in the hold. Only
// trade spare inventory on a disposable copy of that earned pilot.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';

export default async function anchorGuild(play){
 const read=play.evaluate;
 const click=async key=>{await play.clickSelector('[data-action="'+key+'"]');await play.wait(240)};
 const guild='Bounty Hunters Guild',broker='reconcile:'+encodeURIComponent(guild);
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("p.port==='Curacao'&&!p.mission&&p.residentHistory.Curacao.min.missionResult==='success'"));
 const [standing,price,linen,fit]=await read(`[factionStanding('Bounty Hunters Guild'),reconciliationCost('Bounty Hunters Guild'),
   U.goods.findIndex(g=>g.name==='Luxury Consumer Goods'),mountedGuns()]`);
 assert.ok(standing<0);
 await click('dock:bar');await click('talkresident:dev');
 assert.ok(await read("residentVisit().reply===residentReplies.coldFirst&&!p.residentHistory.Curacao.dev.introduced"));
 await play.shot('refusal');await click('residentleave');
 await click('dock:market');await click('stock:hold');await click('pickware:'+linen);await click('lot:max');await click('transact');
 assert.equal(await read("p.cargo['Luxury Consumer Goods']||0"),0);
 await play.shot('linen');await click('dock:outfit');await click('stock:hold');
 while(await read('p.credits')<price){
  const offer=await read(`p.gunOwned.map(id=>{
    const used=mountedGuns().filter(n=>n===id).length;
    return {id,available:inventoryCounts()[id]-used,value:spareGunPrice(id,used),before:p.credits}
  }).filter(o=>o.available>0&&o.value>0).sort((a,b)=>b.value-a.value)[0]`);
  assert.ok(offer,'Not enough spare stock to cover the bond');
  await click('pickware:'+offer.id);await click('sellware');
  assert.equal(await read('p.credits'),offer.before+offer.value);
 }
 assert.deepEqual(await read('mountedGuns()'),fit);
 const cash=await read('p.credits');
 await click('dock:bar');
 await play.clickSelector('details:has([data-action="'+broker+'"]) > summary');await play.wait(300);
 await read('document.querySelector(\'[data-action="'+broker+'"]\').scrollIntoView({block:"center"})');
 await play.shot('bond');await click(broker);
 for(const key of ['pause','home','campaigns','slot:classic'])await click(key);
 assert.deepEqual(await read("[p.credits,factionStanding('Bounty Hunters Guild'),mountedGuns()]"),[cash-price,60,fit]);
 await click('talkresident:dev');
 assert.ok(await read("ui.innerText.includes(anchorRoom.byId.get('dev').intro)&&p.residentHistory.Curacao.dev.introduced"));
 await play.shot('admitted');await click('residentleave');
 const file=await play.shot('guild');
 const pilot=JSON.parse(await read("localStorage.getItem(slotKey('classic'))"));
 await writeFile(file.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 play.note(JSON.stringify([standing,price,cash,pilot.credits]));play.assertNoErrors();
}
