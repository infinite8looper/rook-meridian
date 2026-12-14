// Start from a recovery interview, or at Hearth before or after answering
// the letter. A pilot who already sent the list can collect the replies.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {paperControl} from './kez-ticket.mjs';

export default async function nightList(play){
 const press=paperControl(play),read=play.evaluate;
 const line=k=>press('nightList:'+k);
 await play.loadSave(process.env.AMBER_PILOT);
 const state='[p.port,p.greyfinPost,p.chapter,p.credits,p.plateQuestion,p.downriverBoats]';
 const saved='JSON.parse(localStorage.getItem(slotKey(p.slot)))';
 const before=await read(state);
 const visible=async selector=>{
  assert.ok(await read(`(()=>{
   const panel=document.querySelector('.panelmain').getBoundingClientRect();
   const entry=document.querySelector('${selector}').getBoundingClientRect();
   return entry.top>=panel.top-1&&entry.bottom<=panel.bottom+1;
  })()`),'Clipped entry '+selector);
 };
 const fit=async name=>{
  await play.wait(240);
  assert.ok(await read('Array.from(document.querySelectorAll(".panelmain,.night-list")).every(e=>e.scrollWidth<=e.clientWidth+1)'),name+' horizontal overflow');
  await play.shot(name);
 };
 await fit('arrival');
 await line('start');await fit('board');
 if(!await read('p.downriverDesk.sent')){
  await line('hear0');await line('set00');
  const resume=await read(saved);
  await play.loadSave(resume);
  await line('start');
  assert.deepEqual(await read('p.downriverDesk.seats'),[0,null,null]);
  await line('hear1');await line('set11');await line('hear2');await line('set22');
  await fit('drill');
  await line('send');
  assert.ok(await read('p.downriverDesk.missed&&!p.downriverDesk.sent'));
  await fit('hold');
  await visible('.night-list footer');
  await line('set01');await line('set12');await line('set20');
  await line('send');await fit('sent');
  assert.ok(await read('p.downriverDesk.sent'));
  const pilot=await read(saved);
  await writeFile(join(play.output,'sent.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 }
 if(await read('nightListHome()')){
  for(let i=0;i<3;i++){
   await line('read'+i);await fit('reply-'+i);
   await visible('#night-read'+i);
  }
  assert.equal(await read(saved+'.downriverDesk.read'),7);
  await press('dock:concourse');
  if(before[1]==='open')assert.ok(await read('!!document.querySelector(\'[data-action="greyfinPost:clock"]\')'));
  await fit('return');
  await press('log');await play.clickSelector('#night-list summary');
  await fit('book');
 }
 assert.deepEqual(await read(state),before);
 play.note(JSON.stringify({before,desk:await read('p.downriverDesk')}));
 play.assertNoErrors();
}
