// Use a pilot who sent Sal the passage letter and reached verdant-keys.
import assert from 'node:assert/strict';
import path from 'node:path';
import {paperControl} from './kez-ticket.mjs';
import {writeFlightReview} from './flight-review.mjs';
export default async function review(play){
 const read=play.evaluate,press=paperControl(play);
 const frames=[];
 async function capture(label,note=''){
  frames.push({label,note,file:await play.shot(label)});
 }
 const draft=async()=>read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
 const dispatch=async pilot=>{
  await play.loadSave(pilot);
  if(await read("lastPortTab!=='dispatch'"))await press('dock:dispatch');
 };
 const inspect=async(kind,prefix)=>{
  await press('bellmail:look');
  await play.waitFor("page==='notebook'&&counter.view?.key==='sal-chart-"+kind+"'");
  await read("document.querySelector('#modelbox').scrollIntoView({block:'center',behavior:'instant'});true");
  await play.wait(440);await capture(prefix,kind==='loft'?'Through the shutters':'Looking aft');
  await press('bellmail:turn-chart');
  await play.waitFor('!counter.view.turn&&Math.cos(counter.heading)<-.95');
  await read("document.querySelector('#modelbox').scrollIntoView({block:'center',behavior:'instant'});true");
  await capture(prefix+'-letter','Click the writing to magnify it.');
  const description=await read("document.querySelector('.product').textContent");
  assert.ok(description.includes(kind==='loft'?'up late':'there he was'));
  await press('back');
  await play.waitFor("mode==='station'&&lastPortTab==='dispatch'");
 };
 await dispatch(process.env.AMBER_PILOT);
 assert.ok(await read("bellVisit(1)?.chart&&!p.bellPost.chart&&!p.bellPost.visits?.[1]"));
 const before=await read('[p.credits,p.mission?.step,p.rank,p.quillLog,p.mineWatchLost,p.bellPost.sent,p.bellPost.enclosed]');
 await capture('arrival');await press('bellmail:visit-1');await capture('question');
 assert.equal(await read("document.querySelector('.bell-post').innerText.includes('six inches')"),await read('!!p.bellPost.enclosed?.[1]'));
 const final=process.env.SAL_VIEW==='loft'?'loft':'wing';
 for(const kind of [final==='loft'?'wing':'loft',final]){
  await press('bellmail:draw-'+kind);await capture('desk-'+kind);
  const saved=await draft();
  assert.equal(saved.bellPost.chart,kind);
  await dispatch(saved);await inspect(kind,kind);
 }
 await press('bellmail:send-chart');
 const posted=await draft();
 assert.ok(posted.bellPost.visits[1]);
 await dispatch(posted);await capture('posted');
 assert.ok(await read("!document.querySelector('[data-action^=\"bellmail:draw-\"]')"));
 await inspect(final,'scan');
 assert.deepEqual(await read('[p.credits,p.mission?.step,p.rank,p.quillLog,p.mineWatchLost,p.bellPost.sent,p.bellPost.enclosed]'),before);
 assert.equal(await read("Object.values(p.notebook).filter(v=>v.id===salChart.id).length"),1);
 play.assertNoErrors();
 const first=final==='loft'?'wing':'loft';
 writeFlightReview(path.dirname(frames[0].file),frames,'The light on Two',[
  {title:'First sketch and the one Rook kept',referenceLabel:first,label:final},
  {title:'What Rowan wrote',referenceLabel:first+'-letter',label:final+'-letter'},
  {title:'Before mailing and after filing',referenceLabel:final,label:'scan'}
 ]);
}
