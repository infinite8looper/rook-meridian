// Start with an earned Chapter Four private-plan.json. Rook can leave the
// desk, visit passenger enquiries and return without signing the flight plan.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function brassHooks(play){
 const read=play.evaluate,touch=process.env.RAIL_TOUCH==='1';
 const store=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const point=async code=>read(`(()=>{
  const b=document.querySelector('[data-action="${code}"]');if(!b||b.disabled)return;
  b.scrollIntoView({block:'nearest',behavior:'instant'});
  const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  return b.contains(document.elementFromPoint(x,y))?[x,y]:null;
 })()`);
 const act=async code=>{
  const at=await point(code);
  if(!at)await play.shot('blocked');
  assert.ok(at,code);
  if(touch)await play.touch(...at);else await play.click(...at);
  await play.wait(340);
 };
 const pad=key=>act('departure:'+key);
 await play.loadSave(process.env.AMBER_PILOT);
 const {eyelet,bill,copy}=await read("({eyelet:p.eyelet?.choice,bill:p.weighHouse,copy:p.paleWatch?.copy})");
 const paid=bill?.sent==='fare',privateFare=bill?.sent==='desk'&&!!bill.ticket;
 if(!await read("lastPortTab==='departure'"))await pad('open');
 await play.shot('plan');await pad('paper');await play.shot('dents');
 await pad('shade0');
 assert.equal(await read('p.bunkRail?.marks'),1);
 await store('first');await play.shot('first');
 await act('dock:concourse');await pad('open');
 assert.equal(await read('p.bunkRail.marks'),1);
 if(touch){await pad('shade1');await pad('shade2')}
 else{
  const a=await point('departure:shade1'),b=await point('departure:shade2');
  await play.drag(...a,...b,{steps:12,ms:550});await play.wait(420);
 }
 await play.shot('watch');assert.equal(await read('p.bunkRail.marks'),7);
 const other=await read("railShips().find(row=>row.i&&row.hull)?.i");
 if(other){await pad('hull'+other);await play.shot('try');assert.equal(await read('p.bunkRail.miss'),other)}
 await pad('hull0');await play.shot('signature');await store('signature');
 const answer=copy==='yard'?'torn':'signed';
 await pad(answer);await play.shot('filed');await store('filed');
 await pad('inspect');
 assert.ok(await read("page==='notebook'&&notebookChoice===JSON.stringify(['artifact','bunk-hook'])"));
 await play.shot('hook');
 assert.ok(await read("!p.bunkRail.stamp&&document.querySelector('#hook-note').textContent.includes('Turn it over')"));
 const heading=await read('counter.heading');
 for(let i=0;i<7;i++)await act('orbit:right');
 assert.ok(Math.abs(await read('counter.heading')-heading-2.24)<.001);
 assert.ok(await read("p.bunkRail.stamp&&document.querySelector('#hook-note').textContent.includes('G.47')"));
 await play.shot('stamp');
 await act('back');
 await pad('fold');await act('dock:concourse');await act('dock:bar');
 await play.shot('counter');
 assert.equal(await read('!!document.querySelector(\'[data-action="weigh:stub"]\')'),paid&&!bill.collected);
 if(paid&&!bill.collected){
  await act('weigh:stub');
  await play.waitFor("p.weighHouse.collected&&AudioDeck.recordedTime(VoiceBank.key(willowVoices.back[1],willowVoices.back[0]))>.05");
  await play.shot('stub');
 }
 if(privateFare&&!bill.post)await act('brass:post');
 if(eyelet==='fare'||eyelet==='send'){
  await act('eyelet:open');
  await play.waitFor("!!p.eyelet.answer&&AudioDeck.recordedTime(VoiceBank.key(eyeletLines[p.eyelet.answer][1],'Elias Rook'))>.05");
  assert.equal(await read('p.eyelet.answer'),paid||privateFare?'home':'queue');
  await play.shot('letter');await store('letter');
  await act('eyelet:inspect');
  await play.waitFor('viewingShoeDrawing()');
  await play.shot('drawing');await act('eyelet:turn');
  await play.waitFor('!counter.view.turn&&p.eyelet.verso===shoeEdition()');
  await play.shot('message');await act('back');
 }else assert.ok(await read("!p.eyelet?.answer&&!document.querySelector('.lace-reply')"));
 await act('dock:concourse');await pad('open');
 await store('return');await play.shot('return');
 assert.ok(await read("p.mission.departure.room==='offer'&&!p.mission.departure.railOpen"));
 assert.equal(await read("p.bunkRail.copy"),answer);
 assert.ok(await read('p.bunkRail.stamp'));
 play.assertNoErrors();
}
