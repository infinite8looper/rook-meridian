// Start at the hotel after finishing a paid job for Nel or Dev.
// No staged objectives, jumps, currency or relationship changes.
import assert from 'node:assert/strict';
export default async function earlyBoat(play){
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(320)};
 const resume=async()=>{for(const key of ['pause','home','campaigns','slot:classic'])await click(key)};
 await play.loadSave(process.env.AMBER_PILOT);
 const [id,balance]=await read("[anchorWatchEarned('nel')?'nel':'dev',[p.credits,p.contracts]]");
 const claim=process.env.ANCHOR_CLAIM||'cash';
 assert.ok(['cash','book'].includes(claim));
 assert.ok(await read("p.port==='Curacao'&&!p.harborWatch&&!p.mission&&anchorWatchEarned('"+id+"')"));
 async function desk(who){
  if(await read('!!residentVisit()?.selected'))await click('residentleave');
  await click('dock:bar');
  if(await read("!!ui.querySelector('.harbor-receipt:not([open])')")){
   await play.clickSelector('.harbor-receipt summary');await play.wait(250);
  }
  const seated=await read("quietOccupants().some(q=>q.id==='"+who+"')");
  if(!seated)await play.shot('page-'+who);
  await click((seated?'talkresident:':'anchorwatch:page-')+who);
  assert.equal(await read('residentVisit().selected'),who);
 }
 async function hear(who,stage){
  await play.waitFor(`AudioDeck.recordedTime(VoiceBank.key(anchorWatchLines.${who}.${stage},anchorRoom.byId.get('${who}').name))>.075`,18000);
  assert.ok(await read(`ui.innerText.includes(anchorWatchLines.${who}.${stage})`));
 }
 for(const who of [id,id==='dev'?'nel':'dev']){
  await desk(who);await hear(who,'start');
  const clue=who==='dev'?'clock':'lights';
  await click('anchorwatch:'+clue);await hear(who,clue);await play.shot(clue);
 }
 if(id==='nel')await desk('nel');
 await click('anchorwatch:SOUTH');
 assert.ok(await read("p.harborWatch.miss==='SOUTH'&&!p.harborWatch.proof"));
 await resume();
 assert.ok(await read("ui.innerText.includes('Right lamps')"));
 await click('anchorwatch:WEST');await play.shot('plates');
 assert.ok(await read("ui.innerText.includes('Right time')"));
 await click('anchorwatch:EAST');await hear('nel','proof');
 await desk('dev');await hear('dev','proof');
 await play.shot('choice');
 await click('anchorwatch:'+claim);await hear('dev',claim);
 await resume();await play.shot('filed');
 assert.equal(await read('p.harborWatch.claim'),claim);
 await desk('nel');await hear('nel',claim);await play.shot('response');
 if(claim==='book'){
  await click('launch');
  await play.waitFor("mode==='flight'&&!flight.sequence",55000);
  assert.ok(await read("target()?.name==='Curacao'&&p.harborWatch.claim==='book'"));
  await play.tap('F3');
  await play.waitFor("mode==='station'&&p.port==='Curacao'",100000);
  assert.equal(await read('p.harborWatch.claim'),'settled');
  for(const who of ['nel','dev']){
   await desk(who);await hear(who,'settled');await play.shot('settled-'+who);
  }
 }
 assert.deepEqual(await read('[p.credits,p.contracts]'),balance);
 play.assertNoErrors();
}
