// Start at the second Silver Anchor landing, before visiting Paz.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
export default async function anchorContract(play){
 await play.loadSave(process.env.AMBER_PILOT);
 return visitAnchorEmployer(play,process.env.ANCHOR_EMPLOYER||'min');
}
export async function visitAnchorEmployer(play,id){
 const type={min:'ships',nel:'installation',dev:'recover'}[id];
 assert.ok(['min','nel','dev'].includes(id));
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(350)};
 assert.ok(await read("p.port==='Curacao'&&!p.mission&&p.pardonGranted"));
 const person="anchorRoom.byId.get('"+id+"')";
 const memory='p.residentHistory?.Curacao?.'+id;
 const result=await read(memory+'?.pendingResult||null');
 const returning=!!result;
 const balance=await read('[p.contracts,p.credits]');
 await click('dock:bar');
 for(let i=0;i<36;i++){
  if(await read(`quietOccupants().some(q=>q.id==='${id}'&&(${returning}||q.offer?.job?.terminalType==='${type}'))`)){
   await click('talkresident:'+id);
   if(returning){
    const reply=await read('residentVisit().reply');
    assert.equal(reply,await read(`${person}.missionReplies[${JSON.stringify(result)}]`));
    await play.waitFor(`AudioDeck.recordedTime(VoiceBank.key(residentVisit().reply,${person}.name))>.06`,12000);
    assert.ok(await read(`ui.innerText.includes(residentVisit().reply)&&!${memory}.pendingResult`));
    await play.shot('receipt');
    for(const key of ['pause','home','campaigns','slot:classic'])await click(key);
    assert.deepEqual(await read('[p.contracts,p.credits,residentVisit().reply]'),[...balance,reply]);
    play.note(JSON.stringify([balance,reply]));play.assertNoErrors();return;
   }
   const job=await read(`quietOccupants().find(q=>q.id==='${id}').offer.job`);
   await play.shot(id+'-offer');await click('residentaccept:'+id);
   await play.waitFor("mode==='flight'&&!flight.sequence",45000);
   assert.ok(await read(`p.mission.def.barPatron.id==='${id}'&&${memory}.pendingResult==='active'`));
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
 assert.fail('No matching shift for '+id);
}
