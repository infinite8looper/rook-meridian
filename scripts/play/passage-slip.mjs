// Start from landed.json in convoy-refusal, or an ordinary arrival.json.
// The incident report is independent of the cargo testimony and payment.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';
export default async function slip(play){
 const read=play.evaluate,press=paperControl(play);
 const reply=process.env.REPORT||'crew';
 assert.ok(['office','crew','none'].includes(reply));
 const save=async id=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  const path=play.output+'/'+id+'.json';
  await writeFile(path,JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  return path;
 };
 await play.loadSave(process.env.AMBER_PILOT);
 const [credits,alder,iona]=await read("[p.credits,!!p.mission.passage.poses.lead.aggressed,!!p.mission.passage.poses.wing?.aggressed]");
 const crew=alder&&iona?'both':alder?'lead':iona?'wing':null;
 assert.equal(!crew,reply==='none');
 const statement=reply==='office'?'read':'listen';
 await press('freightdesk:'+statement);await press('freightdesk:continue');
 assert.equal(await read('p.passageStatement'),statement);
 const key='[data-action="freightdesk:crew"]';
 assert.equal(await read("!!document.querySelector('"+key+"')"),!!crew);
 if(crew){
  await save('choice');await play.shot('choice');
  await press('freightdesk:'+reply);
  await play.shot('answer');
  await play.loadSave(await save('reported'));
  assert.deepEqual(await read('p.passageDamage'),{crew,copy:reply});
  assert.ok(await read("passageDeskBody().includes('Damage slip')&&!document.querySelector('"+key+"')"));
  await play.shot('restored');
 }
 assert.equal(await read('p.credits'),credits);
 assert.equal(await read('p.passageStatement'),statement);
 play.assertNoErrors();
}
