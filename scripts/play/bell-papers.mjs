// Load an earned quill-choice, quill-log-front or quill-thumbprint checkpoint.
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';
export default async function review(play){
 const read=play.evaluate,press=paperControl(play);
 await play.loadSave(process.env.AMBER_PILOT);
 const beat="bellLines('mine')[p.mission.bellLine]";
 const sheet=async (key,back,label)=>{
  await play.waitFor("counter.view?.key==='"+key+"'&&!counter.view.turn&&Math.cos(counter.heading)*"+(back?-1:1)+">.95");
  await play.shot(label);
 };
 const ticket=(back,label)=>sheet('kez-ticket',back,label);
 const log=(back,label)=>sheet('haven-brake-log',back,label);
 await play.waitFor("lastPortTab==='bell'");
 if(!await read('carriesKezTicket()')){
  assert.ok(await read("!!document.querySelector('[data-action=\"bell:print\"]')&&!document.querySelector('[data-action=\"bell:receipt\"],[data-action=\"ticket:open\"]')"));
  await play.shot('ladder');play.assertNoErrors();return;
 }
 if(await read(beat)==='stop'){
  if(!await read('!!p.mission.brakeSide')){
   await play.shot('choice');await press('ticket:open');await ticket(false,'ticket');
   await press('ticket:turn');await ticket(true,'date');
   assert.ok(await read("p.havenStone.readStamp"));
   await press('bell:compare');await log(true,'copy');
   await press('bell:turn');
  }
  await log(false,'writing');
  await press('bell:ticket');await ticket(true,'return');
  assert.ok(await read("!p.quillProof&&!p.quillLog&&!p.mission.brakeSide"));
  await press('bell:compare');await log(true,'stamps');
  await press('bell:turn');await log(false,'both');
  await press('bell:both');await ticket(true,'proof');
  await play.waitFor(beat+"==='thumbprint'",13000);
 }
 assert.ok(await read("p.quillProof==='receipt'&&p.quillLog==='crew'"));
 await log(false,'thumbprint');
 assert.match(await read("document.querySelector('.hearth-dialogue p').innerText"),/cleared Kez/);
 await press('bell:turn');await log(true,'ledger');
 await press('bell:next');assert.equal(await read(beat),'ask');
 assert.ok(await read('!p.mission.brakeSide'));
 await play.shot('ask');play.assertNoErrors();
}
