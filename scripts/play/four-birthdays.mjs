// Start from the counter checkpoint at the ferry stop with all four cards sealed.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function fourBirthdays(play){
 const read=play.evaluate,touch=process.env.POST_TOUCH==='1',choice=process.env.POST_REPLY==='1'?'reply':'phone';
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
 await play.shot('tray');
 assert.equal(await read("document.querySelectorAll('.post-card[data-action]').length"),0);
 await act('birthday:deliver');
 assert.equal(await read("document.querySelectorAll('.post-route li.inked').length"),4);
 assert.equal(await read('p.credits'),funds);
 await play.shot('ferry');await store('ferry');
 await act('birthday:'+choice);
 await play.waitFor("!p.mission&&!!p.noonCopy.delivery");
 assert.equal(await read('p.noonCopy.delivery.choice'),choice);
 assert.equal(await read('p.credits'),funds+2100);
 await store('signed');await play.loadSave(join(play.output,'signed.json'));await act('dock:dispatch');
 assert.ok(await read("p.rank===9&&ui.textContent.includes('Pip Orr')&&!birthdayJob()"));
 await play.shot('signed');play.assertNoErrors();
}
