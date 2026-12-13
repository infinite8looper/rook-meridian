// Start at the second Silver Anchor landing, before visiting Paz.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
export default async function anchorContract(play){
 await play.loadSave(process.env.AMBER_PILOT);
 return visitMin(play);
}
export async function visitMin(play){
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(350)};
 assert.ok(await read("p.port==='Curacao'&&!p.mission&&p.pardonGranted"));
 const result=await read("p.residentHistory?.Curacao?.min?.pendingResult||null");
 const returning=!!result;
 const balance=await read('[p.contracts,p.credits]');
 await click('dock:bar');
 for(let i=0;i<36;i++){
  if(await read(`quietOccupants().some(q=>q.id==='min'&&(${returning}||q.offer?.job?.terminalType==='ships'))`)){
   await click('talkresident:min');
   if(returning){
    const reply=await read('residentVisit().reply');
    assert.equal(reply,await read(`anchorRoom.byId.get('min').missionReplies[${JSON.stringify(result)}]`));
    await play.waitFor('AudioDeck.recordedTime(VoiceBank.key(residentVisit().reply,"Min Rell"))>.06',12000);
    assert.ok(await read("ui.innerText.includes(residentVisit().reply)&&!p.residentHistory.Curacao.min.pendingResult"));
    await play.shot('receipt');
    for(const key of ['pause','home','campaigns','slot:classic'])await click(key);
    assert.deepEqual(await read('[p.contracts,p.credits,residentVisit().reply]'),[...balance,reply]);
    play.note(JSON.stringify([balance,reply]));play.assertNoErrors();return;
   }
   const job=await read("quietOccupants().find(q=>q.id==='min').offer.job");
   await play.shot('min-offer');await click('residentaccept:min');
   await play.waitFor("mode==='flight'&&!flight.sequence",45000);
   assert.ok(await read("p.mission.def.barPatron.id==='min'&&p.residentHistory.Curacao.min.pendingResult==='active'"));
   await play.wait(1200);
   const file=await play.shot('signed');
   const pilot=JSON.parse(await read("localStorage.getItem(slotKey('classic'))"));
   assert.equal(pilot.mission.def.key,job.key);
   await writeFile(file.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
   play.note(JSON.stringify([balance,job.title,job.reward,pilot.port]));
   play.assertNoErrors();return;
  }
  await click('dock:concourse');await click('dock:bar');
 }
 assert.fail('No matching shift for Min');
}
