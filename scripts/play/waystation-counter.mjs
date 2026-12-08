// Check a fresh visit at each campaign window. Heard rumors accumulate normally.
import assert from 'node:assert/strict';

export async function visitWaystationCounter(tab,click,hear){
 const name='Milo Voss',talk='talkresident:li0108_fix_bartender',accept='residentaccept:li0108_fix_bartender';
 const report={rumors:[],introductions:[]};
 const factions=await tab.evaluate(`(()=>{
  p=newPilot('classic');p.port='Newark Station';p.recruitment=false;p.hullRegistry=811;p.credits=500000;
  const person=residentRoom().people[0];for(const f of person.bribes)p.rep[f]=70;
  spawnLocal();stationPage('concourse');return person.bribes;
 })()`);
 async function arrive(){
  // Model a new landing without flying the docking sequence 50 times.
  await tab.evaluate("delete p.regionalBar;stationPage('concourse');true");
  await click('dock:bar');
  return tab.evaluate('residentVisit().counter.offer');
 }
 const windows=[
  {chapter:0},{chapter:1},{chapter:1,ashbyInvited:true},{chapter:1,ashbyClearance:true},
  {chapter:2,willardInvited:true},{chapter:3},{chapter:3,departureInvited:true}
 ];
 for(const state of windows){
  await tab.call(fields=>{Object.assign(p,fields)},state);
  for(let visit=0;visit<=42;visit++){
   const offer=await arrive();
   if(!offer)break;
   assert.equal(offer.kind,'rumor');
   await click(talk);
   const seen=await tab.evaluate(`({stage:hearthRumorStage(),greeting:residentVisit().greeting,reply:residentVisit().reply,
    heard:!!p.residentHeard[residentVisit().counter.offer.id]})`);
   assert.ok(seen.heard);
   if(seen.greeting)report.firstGreeting=await hear(name,seen.greeting);
   report.rumors.push({id:offer.id,stage:seen.stage,take:await hear(name,seen.reply)});
   await click('residentleave');
  }
 }
 assert.equal(new Set(report.rumors.map(r=>r.id)).size,42);
 assert.equal(report.rumors.length,42);
 for(const faction of factions){
  await tab.call(f=>{for(const name of residentRoom().people[0].bribes)p.rep[name]=name===f?40:70},faction);
  const offer=await arrive();
  assert.equal(offer?.kind,'bribe');assert.equal(offer.faction,faction);
  await click(talk);
  const quote=await tab.call(f=>residentRoom().people[0].bribeLines[f],faction);
  const greeting=await hear(name,await tab.evaluate('residentVisit().reply'));
  const invitation=await hear(name,quote);
  const before=await tab.evaluate('p.credits');
  if(!report.shortPayment){
   // The displayed price was affordable when the offer opened. Verify the
   // transaction also rechecks the wallet when the button is pressed.
   await tab.evaluate('p.credits=0');
   await click(accept);
   report.shortPayment=await hear(name,await tab.evaluate('residentVisit().reply'));
   assert.equal(await tab.call(f=>factionStanding(f),faction),40);
   await tab.call(credits=>{p.credits=credits;stationPage('bar')},before);
  }
  await click(accept);
  const confirmation=await hear(name,await tab.evaluate('residentVisit().reply'));
  assert.equal(before-await tab.evaluate('p.credits'),offer.price);
  assert.equal(await tab.call(f=>factionStanding(f),faction),60);
  report.introductions.push({faction,price:offer.price,greeting,invitation,confirmation});
  await click('residentleave');
 }
 return report;
}
