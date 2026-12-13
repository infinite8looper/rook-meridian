// Start with the pardoned pilot at Sable Anchor from the night class.
// Revisit the room between shifts until Padra offers the recovery run.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
export default async function sableJob(play){
 await play.loadSave(process.env.AMBER_PILOT);
 return visitPadra(play);
}
export async function visitPadra(play){
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(430)};
 assert.ok(await read("p.port==='Padua Base'&&!p.mission"));
 const capture=async name=>{
  const file=await play.shot(name);
  const pilot=JSON.parse(await read("localStorage.getItem(slotKey('classic'))"));
  await writeFile(file.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  play.note(JSON.stringify([name,pilot.system,pilot.port,pilot.credits,pilot.contracts,pilot.residentHistory?.['Padua Base']?.pad?.missionResult]));
 };
 await click('dock:bar');
 if(await read('!!residentVisit()?.selected'))await click('residentleave');
 if(await read("blackoutStage()==='report'")){
  const select=async id=>{
   if(await read('!!residentVisit()?.selected'))await click('residentleave');
   for(let i=0;i<36;i++){
    if(await read("!!ui.querySelector('[data-action=\"talkresident:"+id+"\"]')")){
     await click('talkresident:'+id);return;
    }
    await click('dock:concourse');await click('dock:bar');
   }
   assert.fail('No shift for '+id);
  };
  const choice=process.env.AMBER_CASE||'seal';
  assert.ok(['seal','name'].includes(choice));
  const balance=await read('[p.contracts,p.credits]');
  await select('pad');await capture('padra-receipt');await click('blackout:line');
  await click('log');assert.ok(await read("ui.innerText.includes('Fen Osei')"));await play.shot('third-case');await click('back');
  await select('fen');await capture('witness');await click('blackout:'+choice);
  for(const action of ['pause','home','campaigns','slot:classic'])await click(action);
  assert.equal(await read("p.residentHistory['Padua Base'].pad.blackout"),choice);
  await capture('copy');await select('pad');await capture('carbon');await click('blackout:'+(choice==='seal'?'match':'file'));
  assert.ok(await read("!blackoutLog()"));await capture('second-whistle');
  await select('fen');await capture('next-shift');
  assert.deepEqual(await read('[p.contracts,p.credits]'),balance);play.assertNoErrors();return;
 }
 for(let i=0;i<36;i++){
  if(await read("!!ui.querySelector('[data-action=\"talkresident:pad\"]')")){
   await click('talkresident:pad');
   if(await read("!!ui.querySelector('[data-action=\"blackout:museum\"]')")){
    await capture('envelope');await click('blackout:museum');
    const order=await read("quietOccupants().find(q=>q.id==='pad').offer.job");
    assert.equal(order.steps[0].criticalId,57);
    await click('blackout:ordinary');await click('blackout:museum');
    assert.deepEqual(await read("quietOccupants().find(q=>q.id==='pad').offer.job"),order);
   }
   if(await read("ui.innerText.includes('Recover Artifact custody reports')")){
    await capture('padra-offer');await click('residentaccept:pad');
    await play.waitFor("mode==='flight'&&!flight.sequence",45000);
    assert.ok(await read("p.mission?.def?.barPatron.id==='pad'&&p.mission.recovery.phase==='log'"));
    await play.wait(1500);await capture('signed');play.assertNoErrors();return;
   }
   await click('residentleave');
  }
  await click('dock:concourse');await click('dock:bar');
 }
 assert.fail('No offer of the custody reports on this pilot');
}
