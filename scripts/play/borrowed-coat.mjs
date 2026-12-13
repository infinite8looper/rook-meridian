// The night swimmer at Sable, or an export along the way to Cedar.
// No altered standings, crew rosters, exposure or chart discoveries.
import assert from 'node:assert/strict';

export async function borrowedCoat({play,click,read,checkpoint,go}){
 const side=process.env.AMBER_COAT;
 assert.ok(['inside','outside'].includes(side));
 const resume=async()=>{
  for(const key of ['pause','home','campaigns','slot:classic'])await click(key);
 };
 if(!await read("!!coatState()")){
  await click('dock:bar');await click('talkresident:san');
  assert.ok(await read("!quietCanTalk(tankRoom.byId.get('san'))&&!ui.querySelector('[data-action=\"coat:inside\"]')"));
  await play.shot('cold');await click('residentleave');
  const broker='reconcile:Lane%20Hackers';
  const selector='[data-action="'+broker+'"]';
  await play.clickSelector('details:has('+selector+') summary');await play.wait(300);
  await read("document.querySelector('"+selector+"').scrollIntoView({block:'center'})");
  await play.wait(250);await play.shot('standing');
  const [before,price]=await read("[p.credits,reconciliationCost('Lane Hackers')]");
  await click(broker);await resume();
  assert.deepEqual(await read("[p.credits,factionStanding('Lane Hackers'),introductionReceipt('Lane Hackers').price]"),[before-price,60,price]);
  await click('talkresident:san');await play.shot('rail');await click('coat:'+side);
  await checkpoint('badge');await click('residentleave');
  await click('log');await click('addresses');await click('addressview:brokers');
  await play.clickSelector('.address-search');await play.insertText('lane cutters');await play.wait(450);
  assert.ok(await read("ui.innerText.includes('Last introduction')"));
  await play.shot('cleared');await click('back');await click('back');
 }
 assert.equal(await read('coatState().side'),side);
 if(await read("p.system==='Galileo'")){
  if(!await read("knownPassage('Galileo','Kepler')")){
   await click('dock:bar');
   if(await read('!!residentVisit()?.selected'))await click('residentleave');
   await click('buychart:Kepler');
  }
  await go('Kepler','hole');
 }
 if(!await read("p.port==='Ames Research Station'"))await go('Ames Research Station');
 const badge=await read('coatState()');
 play.note(JSON.stringify(badge));
 assert.ok(badge.seconds>=10&&badge.loss>0);
 await click('dock:bar');
 for(let i=0;i<30;i++){
  if(await read("!!ui.querySelector('[data-action=\"talkresident:jen\"]')"))break;
  await click('dock:concourse');await click('dock:bar');
 }
 await click('talkresident:jen');
 assert.ok(await read("!ui.querySelector('[data-action=\"residentaccept:jen\"]')||!ui.innerText.includes('Introduction · Lane Cutters')"));
 await checkpoint('survey');await click('coat:check-'+(side==='inside'?'outside':'inside'));await resume();
 assert.ok(await read('coatState().missed&&!coatState().done'));await play.shot('pinholes');
 await click('coat:check-'+side);await resume();
 assert.ok(await read("coatState().done&&!coatLog()&&p.swimSchool.crossed&&!p.mission"));
 await checkpoint('lining');play.assertNoErrors();
}
