// Start from a recovery interview, or at Hearth before or after answering
// the letter. A pilot who already sent the list can collect the replies.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {paperControl} from './kez-ticket.mjs';

export default async function nightList(play){
 const press=paperControl(play),read=play.evaluate;
 const line=k=>press('nightList:'+k);
 const manual=async()=>{
  if(!await read("document.querySelector('.night-list details').open"))await play.clickSelector('.night-list details summary');
 };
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
  await manual();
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
  if(await read("ropeRoomReady()&&!p.downriverDesk.ropeRoom?.sent")){
   const audio=async(id,strip)=>{
    await line(id);
    await play.waitFor('(()=>{const [speaker,text]='+strip+';return AudioDeck.recordedTime(VoiceBank.key(text,speaker))>.05})()',3500);
    await play.waitFor("parseFloat(document.querySelector('#rope-room time').textContent)>0",2500);
    assert.ok(await read("document.querySelector('#rope-room canvas').getBoundingClientRect().width>100"));
    play.note('Playing '+id);
   };
   const choice=process.env.STRIP==='watch'?'watch':'captain',first=choice==='watch'?'captain':'watch';
   await audio('request',"['Ellis Ward',ropeRoomLines.request]");
   await audio(first,"ropeRoomStrip('"+first+"')");
   await fit('first-strip');
   assert.ok(await read("document.querySelector('#rope-room .primary').disabled"));
   const pilot=await read(saved);
   await writeFile(join(play.output,'strip.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
   await play.loadSave(pilot);await line('start');
   assert.equal(await read('p.downriverDesk.ropeRoom.selected'),first);
   await audio(choice,"ropeRoomStrip('"+choice+"')");
   await fit('second-strip');await visible('#rope-room .primary');
   await line('strip');
   assert.equal(await read(saved+'.downriverDesk.ropeRoom.sent'),choice);
   await fit('sent-strip');
  }
  if(await read('linnetPlotReady()&&!p.downriverDesk.dispatch')){
   await manual();
   // Solve from the two drawings a player sees. This also catches a
   // transposed axis or a shifted contact that the state tests cannot.
   const inspect=async name=>{
    await read("document.querySelector('.linnet-board svg').scrollIntoView({block:'center',behavior:'instant'})");
    await fit(name);
    await visible('.linnet-board svg');
    const hits=await read(`(()=>{
     const svg=document.querySelector('.linnet-board svg'),path=svg.querySelector('path');
     const a=path.getPointAtLength(0),b=path.getPointAtLength(path.getTotalLength());
     return Array.from(svg.querySelectorAll('g'),g=>{
      const {e:x,f:y}=g.transform.baseVal.getItem(0).matrix;
      const d=Math.abs((x-a.x)*(b.y-a.y)-(y-a.y)*(b.x-a.x))/path.getTotalLength();
      return [x,y,d];
     })
    })()`);
    assert.equal(hits.length,4);
    assert.ok(hits.every(([x,y,d])=>x>10&&x<440&&y>10&&y<220&&(d<1||d>12)),JSON.stringify(hits));
    const on=hits.flatMap(([,,d],i)=>d<1?[i]:[]);
    assert.equal(on.length,2);return on;
   };
   const keep=async name=>{
    const pilot=await read(saved);
    await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
    return pilot;
   };
   const above=await inspect('plan');
   assert.ok(await read("document.querySelector('.night-echoes button').disabled"));
   await line('profile');
   const side=await inspect('profile'),both=above.filter(i=>side.includes(i));
   assert.equal(both.length,1);
   await line('echo'+side.find(i=>i!==both[0]));
   await inspect('held');
   const pilot=await keep('echoes');
   assert.equal(pilot.downriverDesk.redo,'plan');
   assert.ok(!pilot.downriverDesk.dispatch);
   await play.loadSave(pilot);await line('start');
   assert.deepEqual(await inspect('resumed'),side);
   await line('plan');await line('echo'+both[0]);await fit('dispatch');
   assert.equal((await keep('dispatched')).downriverDesk.dispatch.length,3);
  }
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
