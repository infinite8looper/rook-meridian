// Start from the earned noon-desk checkpoint before Els takes the original.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function noonClock(play){
 const read=play.evaluate,touch=process.env.CLOCK_TOUCH==='1',file=process.env.CLOCK_FILE==='1';
 const store=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const act=async action=>{
  const selector='[data-action="'+action+'"]';
  await read("document.querySelector('"+selector+"').scrollIntoView({block:'center',behavior:'instant'});true");
  await play.wait(240);
  const point=await read(`(()=>{
   const b=document.querySelector('${selector}'),r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   if(!b.disabled&&b.contains(document.elementFromPoint(x,y)))return [x,y];
  })()`);
  assert.ok(point,'Cannot reach '+action);
  if(touch)await play.touch(...point);else await play.click(...point);
  await play.wait(400);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 const funds=await read('p.credits');
 await act('dock:dispatch');
 assert.ok(await read("document.querySelector('.noon-paper').textContent.includes('forty cups')"));
 await play.shot('paper');await store('paper');
 await read("document.querySelector('.noon-desk details').open=true");
 await play.wait(820);
 await play.shot('clocks');
 const slips=await read(`Array.from(document.querySelectorAll('.noon-slip')).map(s=>({key:s.dataset.clock,
   overflow:s.scrollWidth-s.clientWidth,stamp:s.querySelector('.noon-head span').textContent}))`);
 play.note(JSON.stringify(slips));assert.equal(slips.length,3);
 assert.ok(slips.every(s=>s.overflow<=1));
 const times=await read("Array.from(document.querySelectorAll('.noon-time'),s=>s.textContent)");
 assert.equal(times.filter(t=>t.includes('11:59:57')).length,1);
 assert.equal(times.filter(t=>t.includes('12:00:00')).length,2);
 await act('surveyhandoff:'+(file?'record':'deliver'));
 assert.equal(await read('p.credits'),funds+4800);
 assert.equal(await read("!!availablePortReports().find(r=>r.id==='last-watch')"),file);
 if(file){
  await act('dock:news');await act('readnews:last-watch');
  await play.shot('correction');
  await act('clipnews:last-watch');
  assert.ok(await read("p.newsClips.includes('last-watch')"));
 }
 await store('paid');play.assertNoErrors();
}
