// Use an earned four-flights.json. Check the intercom, its save and the
// handoff back to the flight board using only the visible station controls.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function schoolLine(play){
 const press=paperControl(play),read=play.evaluate;
 const line=()=>read("evacuationLine('briefing')");
 const store=async name=>{
  const pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  return pilot;
 };
 const inspect=async name=>{
  const key=await line();
  await play.waitFor('AudioDeck.recordedTime(VoiceBank.key(evacuationTalk.'+key+'[1],evacuationTalk.'+key+'[0]))>0',4000);
  await play.wait(620);
  await play.shot(name);
  const crop=await read("document.querySelector('.story-camera').style.getPropertyValue('--portrait-focus')");
  assert.equal(crop,await read("evacuationTalk."+key+"[0]==='Ellis Ward'?'11%':'96%'"));
  assert.ok(await read(`(()=>{
   const a=ui.querySelector('.school-phone').getBoundingClientRect(),b=ui.querySelector('.hearth-dialogue').getBoundingClientRect();
   return a.left>=0&&a.top>=0&&a.right<=innerWidth+1&&a.bottom<=innerHeight+1&&b.bottom<=innerHeight+1&&
    b.right<=innerWidth+1&&(a.bottom<=b.top||a.right<=b.left);
  })()`),'Intercom and dialogue need their own space at '+key);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 await press('dock:evac');
 for(let i=0;i<25&&!/^school/.test(await line());i++)await press('evac:next');
 const start=await store('teacher'),desk=start.wardOrder.cup.route==='desk';
 assert.equal(await line(),desk?'schoolDesk':'schoolPocket');
 await inspect('cord');
 await press('evac:next');await inspect('stairs');
 await press('evac:next');
 assert.equal(await line(),start.juniperLeaf==='traced'?'schoolTrace':'schoolPage');
 await inspect('page');
 await press('evac:key');
 const one=await store('one');assert.equal(one.schoolCall.taps,1);
 await play.loadSave(one);await press('dock:evac');
 assert.equal(await read("ui.querySelectorAll('.school-relay i.sent').length"),1);
 if(!process.env.ASSIST){
  await press('evac:knock');await press('evac:key');
  await play.wait(830);await play.shot('answer');
  assert.equal(await read("ui.querySelectorAll('.school-relay i.sent').length"),3);
 }
 await press('evac:next');
 assert.equal(await line(),'schoolLine');await inspect('switch');
 const speaker=!!process.env.CLASS;
 await press(speaker?'evac:jack-class':'evac:jack-bunk');
 await inspect('connected');
 const choice=await store('reply');
 assert.equal(choice.schoolCall.line,speaker?'class':'bunk');
 assert.equal(!!choice.schoolCall.assisted,!!process.env.ASSIST);
 assert.deepEqual(choice.wardOrder,start.wardOrder);
 await play.loadSave(choice);await press('dock:evac');
 assert.equal(await line(),speaker?'schoolClass':'schoolBunk');
 await press('evac:next');
 assert.equal(await line(),'board');
 assert.ok(await read("!!ui.querySelector('.ferry-board')&&!ui.querySelector('.school-phone')"));
 await play.shot('board');
 for(let i=0;i<12&&await read("p.mission.step===4");i++)await press('evac:next');
 assert.ok(await read("p.mission.step===5&&p.mission.sortieChart===1"));
 await store('outbound');
 await press('log');
 await read("document.querySelector('#school-record summary').scrollIntoView({block:'center'});true");
 await play.clickSelector('#school-record summary');
 for(const [actor,key] of [['ward',desk?'schoolDesk':'schoolPocket'],['kade',speaker?'schoolClass':'schoolBunk']]){
  await press('schoolrecord:'+actor);
  await play.waitFor('AudioDeck.recordedTime(VoiceBank.key(evacuationTalk.'+key+'[1],evacuationTalk.'+key+'[0]))>0',3000);
  await play.waitFor('parseFloat(document.querySelector("#school-record time").textContent)>0',3000);
 }
 await play.shot('record');
 await press('schoolrecord:stop');
 assert.ok(await read('!AudioDeck.isSpeaking()'));
 play.assertNoErrors();
}
