// AMBER_PILOT is a freight receipt with both carriers, a venting call
// and player crossfire on Alder. Run both choices from that same receipt.
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';

export default async function review(play){
 const read=play.evaluate,press=paperControl(play);
 const account="[p.credits,p.passageArrival,p.passageStatement,p.weighHouse,p.rellStatement]";
 for(const [watch,report] of [['pay','office'],['leave','crew']]){
  await play.loadSave(process.env.AMBER_PILOT);
  const before=await read(account);
  assert.ok(await read("passageStandbyAvailable()&&passageDamageCrew()==='lead'&&!p.mission.passage.poses.lead.aggressed"));
  await press('dock:bar');
  assert.match(await read('ui.textContent'),/Two slips below/);
  await play.shot(watch+'-before');
  for(const action of watch==='pay'?[watch,report]:[report,watch]){
   await press('freightdesk:'+action);
   const id=action===watch?'freight-standby':'freight-damage';
   assert.ok(await read(`(()=>{
    const heading=document.querySelector('#${id} b'),r=heading.getBoundingClientRect();
    return heading.contains(document.elementFromPoint(r.left+3,r.top+r.height/2));
   })()`),'Show the answer after signing '+action);
   await play.shot(action);
   const saved=await read("JSON.parse(localStorage.getItem(slotKey(p.slot)))");
   await play.loadSave(saved);
   await press('dock:bar');
  }
  assert.deepEqual(await read('[p.passageStandby,p.passageDamage.copy,p.passageDamage.crew]'),[watch,report,'lead']);
  assert.deepEqual(await read(account),before);
  assert.match(await read("ui.textContent"),watch==='pay'?/spells his surname/:/already on the ferry/);
  assert.ok(await read('!ui.querySelector(\'[data-action="freightdesk:pay"],[data-action="freightdesk:crew"]\')'));
  await play.shot(watch+'-restored');
  // Stage only the later visit and its prerequisites. The two decisions
  // above must come from the chapter two save, even without the mission.
  const slot="JSON.parse(localStorage.getItem(slotKey(p.slot)))";
  const later=await read(slot);
  Object.assign(later,{chapter:13,pardonGranted:true,orderContact:true,mission:null,
   secondCopy:{step:'drawer',channel:'service'}});
  await play.loadSave(later);
  await press('dock:bar');
  await press('copydesk:crew');
  await play.loadSave(await read(slot));
  await press('dock:bar');
  const sheet=await read("ui.querySelector('.green-copy').textContent");
  assert.match(sheet,watch==='pay'?/pay stub/:/two ferry tickets/);
  assert.match(sheet,report==='office'?/blue carbon/:/sew that button/);
  await play.shot(watch+'-tally');
  await press('copydesk:carry');
  const note=await read(slot+".secondCopy.letters.find(entry=>entry.key==='carry').lines.join(' ')");
  assert.match(note,watch==='pay'?/pay stub/:/two ferry tickets/);
 }
 play.assertNoErrors();
}
