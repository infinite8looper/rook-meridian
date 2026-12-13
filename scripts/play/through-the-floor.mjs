// Called by amber-route with AMBER_KNOCK=home or awake. Start at the end
// of the lesson or at a receipt along this trip. All signals are clicks.
import assert from 'node:assert/strict';

export async function throughFloor({play,click,read,checkpoint,go}){
 const question=process.env.AMBER_KNOCK;
 assert.ok(['home','awake'].includes(question));
 const tap=key=>click('sorn:'+key);
 const select=async id=>{
  await click('dock:bar');
  if(await read('!!residentVisit()?.selected'))await click('residentleave');
  await click('talkresident:'+id);
  assert.equal(await read('residentVisit().selected'),id);
 };
 const resume=async()=>{
  await click('pause');await click('home');await click('campaigns');await click('slot:classic');
 };
 const code=async phase=>{
  await play.clickSelector('.quiet-conversation details summary');
  await play.wait(350);
  const pattern=await read(`[...document.querySelector('.quiet-conversation details[open] p').innerText.toLowerCase().matchAll(/short|long/g)].map(m=>m[0][0]).join('')`);
  assert.equal(pattern.length,3);
  await play.shot(phase+'-notes');
  for(let i=0;i<3;i++){
   await tap(phase+i+pattern[i]);
   if(i===0){
    await resume();
    await play.waitFor("!!document.querySelector('.quiet-conversation details')");
    assert.equal(await read('p.sornCall.taps'),pattern[i]);
    await play.shot(phase+'-continue');
   }
  }
 };
 if(!await read('!!p.sornCall')){
  await select('edda');await play.shot('keeper');await tap(question);
  assert.equal(await read('p.sornCall.call'),question);
  await checkpoint('spoon');await click('residentleave');
  await click('log');assert.ok(await read("ui.innerText.includes('Through the floor')"));await play.shot('rhythm');await click('back');
  if(process.env.AMBER_ROOM_ONLY)return;
 }
 if(!await read('!!p.sornCall.reply')){
  if(await read("p.system==='Galileo'")){
   if(!await read("knownPassage('Galileo','Kepler')")){
    const balance=await read('p.credits');
    await click('dock:bar');await click('buychart:Kepler');
    assert.equal(await read('p.credits'),balance-700);
   }
   await go('Kepler','hole');
  }
  if(!await read("p.port==='Ames Research Station'"))await go('Ames Research Station');
  await select('uli');await play.shot('parts-counter');
  for(let i=0;i<3;i++)await tap('out'+i+'s');
  assert.ok(await read("p.sornCall.miss&&!p.sornCall.reply"));await play.shot('missed');
  await code('out');
  assert.ok(await read("p.sornCall.reply&&!p.sornCall.done"));
  await checkpoint('bunk');await click('residentleave');
 }
 if(await read("p.system==='Kepler'"))await go('Galileo','hole');
 if(!await read("p.port==='Padua Base'"))await go('Padua Base');
 await select('edda');await play.shot('answer');
 await code('back');await resume();
 assert.ok(await read("p.sornCall.done&&!knockLog()&&!p.mission&&p.swimSchool.crossed"));
 await checkpoint('sibling');play.assertNoErrors();
}
