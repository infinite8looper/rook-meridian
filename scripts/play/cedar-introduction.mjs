// Arrive on the earned Aster berth before the parts-window conversation.
// Confirm the same price and standing at Sol’s table and the public desk.
import assert from 'node:assert/strict';
export default async function compare(play){
 const read=play.evaluate,click=async key=>{await play.clickSelector('[data-action="'+key+'"]');await play.wait(460)};
 const payPublic=process.env.CEDAR_DESK==='public';
 await play.loadSave(process.env.AMBER_PILOT);
 const [balance,price,standing,sibling]=await read("[p.credits,reconciliationCost('Universal Shipping'),factionStanding('Universal Shipping'),p.sornCall]");
 const service='reconcile:Universal%20Shipping';
 assert.ok(standing>=0&&standing<60&&price>0&&balance>=price);
 await click('dock:bar');await click('talkresident:sol');
 assert.ok(await read("ui.innerText.includes('Longhaul Union')&&ui.innerText.includes(num("+price+"))"));
 await play.shot('sol');
 if(payPublic){
  await click('residentleave');
  await play.clickSelector('details:has([data-action="'+service+'"]) summary');await play.wait(300);
  await read("document.querySelector('[data-action=\""+service+"\"]').scrollIntoView({block:'center'})");
  await play.wait(240);await play.shot('desk');await click(service);
 }else await click('residentaccept:sol');
 for(const key of ['pause','home','campaigns','slot:classic'])await click(key);
 assert.deepEqual(await read("[p.credits,factionStanding('Universal Shipping'),introductionReceipt('Universal Shipping').source,p.sornCall]"),
   [balance-price,60,payPublic?'Bar broker':'Sol Kemble',sibling]);
 if(payPublic)await click('talkresident:sol');
 assert.ok(await read("!ui.querySelector('[data-action=\"residentaccept:sol\"]')"));
 await play.shot('settled');await click('residentleave');
 assert.ok(await read("!ui.querySelector('[data-action=\""+service+"\"]')"));
 await click('log');await click('addresses');await click('addressview:brokers');
 await play.clickSelector('.address-search');await play.insertText('longhaul union');await play.wait(330);
 assert.ok(await read("ui.innerText.includes('Last introduction')"));
 await play.shot('receipt');
 play.note(await read("JSON.stringify([p.credits,p.rep['Universal Shipping'],p.rep['Lane Hackers'],introductionReceipt('Universal Shipping')])"));
 play.assertNoErrors();
}
