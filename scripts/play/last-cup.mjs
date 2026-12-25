// An earned Chapter 11 return, or the same pilot on the Juniper runway.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {paperControl} from './kez-ticket.mjs';

export default async function lastCup(play){
 const press=paperControl(play),read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 const store=async name=>{
  const pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  return pilot;
 };
 if(process.env.RETURN){
  await press('launch');
  await play.waitFor("mode==='flight'&&!flight.sequence",22000);
  await play.tap('KeyM');await play.waitFor("page==='map'");
  if(!await read("!!document.querySelector('[data-action=\"navfilter:ports\"]')"))await press('navlevel:local');
  await press('navfilter:ports');
  if(!await read("document.querySelector('#chartDirectory').open"))await play.clickSelector('#chartDirectory summary');
  const ferry=await read('laneRoutePort(ferryName)?.id');
  assert.ok(ferry);
  await press('navcontact:'+ferry);await play.shot('course');
  await press('localcourse:'+ferry);
  await play.waitFor("mode==='flight'&&!transit&&!flight.auto&&target()?.id==="+ferry,250000,350);
  await play.tap('F3');
  await play.waitFor("mode==='station'&&p.port===ferryName",150000,300);
  await store('aboard');
 }
 const room=await read('lairRoom()');
 assert.ok(['offer','pad'].includes(room));
 const offer=room==='offer',line=()=>read('lairLine(lairRoom())');
 const seat=offer?'dock:wardVisit':'dock:lair';
 await press(seat);
 for(let i=0;i<18&&!/^cup/.test(await line());i++)await press('lair:next');
 const key=await line();assert.match(key,/^cup/);
 if(process.env.SOURCE)assert.equal(key,process.env.SOURCE);
 const pilot=await store('ticket');
 play.note(JSON.stringify({key,cup:pilot.wardOrder.cup}));
 await play.loadSave(pilot);await press(seat);
 assert.equal(await line(),key);
 await play.wait(650);
 await play.shot('ticket');
 assert.ok(await read(`(()=>{
  const a=ui.querySelector('.coffee-ticket').getBoundingClientRect(),b=ui.querySelector('.hearth-dialogue').getBoundingClientRect();
  return a.left>=0&&a.top>=0&&a.right<=innerWidth&&a.bottom<=innerHeight&&(a.bottom<=b.top||a.right<=b.left);
 })()`));
 if(offer){
  const pocket=!!process.env.POCKET;
  await press(pocket?'lair:pocket':'lair:next');
  await press('dock:lair');assert.equal(await line(),'messChair');
  assert.equal((await store('chosen')).wardOrder.cup.route,pocket?'pocket':'desk');
  for(let i=0;i<24&&!await read('inLairPocket()');i++)await press(await line()==='offer'?'lair:sign':'lair:next');
  const start=await store('plasma-deck');
  assert.equal(start.system,'Omicron Beta');
  await play.loadSave(start);await press('wardOrder');
 }else{
  await press('lair:next');assert.equal(await line(),'hand');
  await press('lair:next');
  const landed=await store('handover');assert.equal(landed.cellCustody,'Senet');
  assert.ok(landed.wardOrder.cup.delivered);
  await press('log');await play.clickSelector('#ward-order summary');
 }
 await read("document.querySelector('#coffee-record').scrollIntoView({block:'center',behavior:'instant'});true");
 const heard='parseFloat(document.querySelector("#coffee-record time").textContent)>0';
 assert.ok(await read('!document.querySelector("#toast.show")'));
 const track=key=>'AudioDeck.recordedTime(VoiceBank.key(lairTalk.'+key+'[1],lairTalk.'+key+'[0]))';
 await press('cuprecord:mess');
 await play.waitFor(heard+'&&'+track(pilot.wardOrder.cup.source)+'>0',3500);
 await play.shot('book');
 await press('cuprecord:stop');
 assert.ok(await read('!AudioDeck.isSpeaking()'));
 assert.equal(await read('!!ui.querySelector(\'[data-action="cuprecord:pad"]\')'),!offer);
 await press(offer?'cuprecord:mess':'cuprecord:pad');
 await play.waitFor(track(key)+'>0',2500);
 assert.ok(await read("document.querySelector('#ward-order').scrollWidth<=document.querySelector('#ward-order').clientWidth+1"));
 await play.tap('Escape');await play.waitFor("page!=='log'&&!AudioDeck.isSpeaking()",2500);
 play.assertNoErrors();
}
