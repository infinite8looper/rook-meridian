// Use either earned Silver Anchor return, carrying linen for the hotel.
// The public desk and Paz share one offer. Compare them on separate copies.
import assert from 'node:assert/strict';
export default async function anchorIntroduction(play){
 const read=play.evaluate,desk=process.env.ANCHOR_DESK==='public';
 const click=async key=>{
  await play.clickSelector('[data-action="'+key+'"]');
  await play.wait(340);
 };
 const focus=async selector=>{
  await read('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center"})');
  await play.wait(250);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 const [ending,price,cash,linen]=await read(`[p.anchorBreakfast,reconciliationCost('Orbital Spa and Cruise'),p.credits,
  U.goods.findIndex(g=>g.name==='Luxury Consumer Goods')]`);
 assert.ok(['send','post'].includes(ending)&&cash<price);
 const pay='residentaccept:paz',broker='reconcile:Orbital%20Spa%20and%20Cruise';
 await click('dock:bar');await click('talkresident:paz');
 const quote='[data-action="'+pay+'"]';
 await focus(quote);
 assert.ok(await read(`ui.innerText.includes('cr short')&&ui.querySelector('[data-action="residentaccept:paz"]').disabled`));
 await play.shot('short');
 await click('residentleave');await click('dock:market');await click('stock:hold');
 await click('pickware:'+linen);await click('lot:max');await click('transact');
 const balance=await read('p.credits');
 assert.ok(balance>=price);await play.shot('delivery');
 await click('dock:bar');await click('talkresident:paz');
 await focus(quote);await play.shot('quote');
 await play.clickSelector('.quiet-offer .introduction-terms summary');await play.wait(310);
 await focus('.quiet-offer .introduction-terms');await play.shot('standing');
 const expected=await read(`reputationChanges('Orbital Spa and Cruise',60-factionStanding('Orbital Spa and Cruise')).map(r=>[r.name,r.after])`);
 await click('anchorbell:rook');await play.shot('bell');
 if(desk){
  await click('residentleave');
  await play.clickSelector('details:has([data-action="'+broker+'"]) > summary');
  await focus('[data-action="'+broker+'"]');await play.shot('desk');await click(broker);
 }else await click(pay);
 for(const key of ['pause','home','campaigns','slot:classic'])await click(key);
 if(desk)await click('talkresident:paz');
 const [paid,source,choice,bell]=await read(`[p.credits,introductionReceipt('Orbital Spa and Cruise').source,p.anchorBreakfast,p.anchorBell]`);
 assert.deepEqual([paid,source,choice,bell],[balance-price,desk?'Bar broker':'Paz Orren',ending,'rook']);
 assert.ok(await read(JSON.stringify(expected)+'.every(([f,value])=>factionStanding(f)===value)'));
 assert.ok(await read(`!ui.querySelector('[data-action="residentaccept:paz"]')&&ui.innerText.includes(${desk?'anchorBellLines.next':'anchorBellLines.hot'})`));
 await play.shot('settled');await click('residentleave');
 assert.ok(await read(`!ui.querySelector('[data-action="${broker}"]')`));
 await click('log');await click('addresses');await click('addressview:brokers');
 await play.clickSelector('.address-search');await play.insertText('celestial retreats');await play.wait(350);
 assert.ok(await read(`ui.innerText.includes('Last introduction')&&ui.innerText.includes('Paz Orren')`));
 await play.shot('receipt');play.note(JSON.stringify({ending,price,balance,paid,source,changes:expected.length}));
 play.assertNoErrors();
}
