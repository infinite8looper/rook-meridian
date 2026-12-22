import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

// Button centres can still be clickable when the SVG's intrinsic height
// pushes the bottom jacks across the instructions. Check both cable ends too.
function boardFault(){
 const board=document.querySelector('.ward-board'),dial=board.querySelector('.ward-dial');
 const bounds=dial.getBoundingClientRect(),jacks=board.querySelectorAll('.ward-row i');
 if(bounds.bottom>innerHeight||bounds.bottom>board.getBoundingClientRect().bottom)return 'readout below board';
 for(const row of board.querySelectorAll('.ward-row')){
  if(row.getBoundingClientRect().bottom>bounds.top)return 'jack overlaps readout';
 }
 for(const button of document.querySelectorAll('.ward-call button:enabled')){
  const r=button.getBoundingClientRect();
  if(r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth||
    !button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))return 'unreachable '+button.dataset.action;
 }
 for(const cord of board.querySelectorAll('.ward-cord')){
  const boat=Number(cord.dataset.jack),room=wardRooms.findIndex(r=>r.boat===boat);
  const wire=cord.querySelector('path');
  for(const [i,at] of [[boat,0],[3+room,wire.getTotalLength()]]){
   const point=wire.getPointAtLength(at).matrixTransform(wire.getScreenCTM());
   const r=jacks[i].getBoundingClientRect();
   if(Math.hypot(point.x-r.x-r.width/2,point.y-r.y-r.height/2)>2)return 'loose cord at jack '+i;
  }
 }
 return null;
}

export default async function nightLaunch(play){
 const read=play.evaluate,touch=process.env.WARD_TOUCH==='1';
 const act=async code=>{
  const point=await read(`(()=>{
   const b=document.querySelector('[data-action="${code}"]');if(!b||b.disabled)return;
   b.scrollIntoView({block:'center',behavior:'instant'});
   const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   return b.contains(document.elementFromPoint(x,y))?[x,y]:null;
  })()`);
  if(!point)await play.shot('blocked');
  assert.ok(point,'Cannot reach '+code);
  if(touch)await play.touch(...point);else await play.click(...point);
  await play.wait(285);
 };
 const store=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const call=async (action,key)=>{
  await act('beckford:'+action);
  assert.equal(await read('p.wardLaunch?.line'),key);
  const clock='(()=>{const [speaker,text]=wardCalls[p.wardLaunch.line];return AudioDeck.recordedTime(VoiceBank.key(text,speaker))})()';
  await play.waitFor(clock+'>.04',5000);
  assert.equal(await read('('+boardFault+')()'),null,'switchboard layout during '+key);
  play.note(JSON.stringify([key,await read(clock)]));
 };
 await play.loadSave(process.env.AMBER_PILOT);
 await play.shot('lab');
 const mask=await read('wardMask()');
 assert.equal(await read('!!document.querySelector(\'[data-action="beckford:phone"]\')'),!!mask);
 if(!mask){
  await act('beckford:next');
  assert.ok(await read("p.mission.labLine===1&&!p.wardLaunch"));
  play.assertNoErrors();return;
 }
 await call('phone','answer');
 await play.waitFor('beckfordVisit.call.level>.22',3500);
 await play.shot('phone');await call('advance','offer');
 let first=true;
 for(const [i,room] of ['quiet','level','warm'].entries()){
  if(!(mask&(1<<i)))continue;
  const key=['one','two','three'][i];
  await call('advance',key);await play.shot('boat-'+(i+1));
  if(first){
   await call(room==='warm'?'level':'warm','wrong');await play.shot('wrong');
   await call('again',key);await store('listening');
   await act('beckford:hang');
   assert.ok(await read("!p.mission.wardOpen&&!p.wardLaunch.patched"));
   await call('phone',key);first=false;
  }
  await call(room,room);
  await play.waitFor('beckfordVisit.call.reduced||beckfordVisit.call.age>=1');
  await play.shot(room);
  assert.equal(await read('document.querySelectorAll(".ward-cord").length'),await read('p.wardLaunch.patched.toString(2).split("1").length-1'));
  if(i===0){
   await store('first');
   await play.loadSave(join(play.output,'first.json'));
   assert.ok(await read("p.mission.wardOpen&&p.wardLaunch.patched===1&&document.querySelectorAll('.ward-cord').length===1"));
  }
 }
 await call('advance','go');await call('advance','stay');await call('advance','repeat');
 await play.shot('reply');await act('beckford:advance');
 assert.ok(await read("p.wardLaunch.sent&&!p.mission.wardOpen&&!p.wardLaunch.answered&&!document.querySelector('[data-action=\"beckford:phone\"]')"));
 await store('lab');await play.shot('return');play.assertNoErrors();
}
