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
 const cards=await read(`Array.from(document.querySelectorAll('.post-card')).map(b=>({
   from:b.querySelector('s').textContent,to:b.querySelector('b').textContent,action:b.dataset.action,
   width:b.clientWidth,overflow:b.scrollWidth-b.clientWidth}))`);
 play.note(JSON.stringify(cards));assert.equal(cards.length,4);
 assert.ok(cards.every(c=>c.overflow<=1&&c.width>150));
 const from=address=>cards.find(c=>c.from===address);
 await act(from('Clock loft').action);
 assert.ok(await read("document.querySelector('.birthday-desk [role=status]').textContent.includes('broom store')&&p.mission.postBag.count===0"));
 await play.shot('miss');
 let address='Broom store';
 for(let i=1;i<=4;i++){
  const card=from(address);
  await act(card.action);
  assert.equal(await read("document.querySelectorAll('.post-route li.inked').length"),i);
  assert.equal(await read('p.credits'),funds);
  if(i===2){
   await play.shot('pair');await store('pair');
   await play.loadSave(join(play.output,'pair.json'));
   await act('dock:dispatch');
   assert.equal(await read("document.querySelectorAll('.post-card').length"),2);
  }
  address=card.to;
 }
 assert.equal(address,'Night ferry');await play.shot('ferry');await store('ferry');
 await act('birthday:'+choice);
 await play.waitFor("!p.mission&&!!p.noonCopy.delivery");
 assert.equal(await read('p.noonCopy.delivery.choice'),choice);
 assert.equal(await read('p.credits'),funds+2100);
 await store('signed');await play.loadSave(join(play.output,'signed.json'));await act('dock:dispatch');
 assert.ok(await read("p.rank===9&&ui.textContent.includes('Pip Orr')&&!birthdayJob()"));
 await play.shot('signed');play.assertNoErrors();
}
