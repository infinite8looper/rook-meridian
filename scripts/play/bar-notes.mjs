// Stage a first landing. The room, speakers and recordings come from play.
import assert from 'node:assert/strict';
export default async function barNotes(play){
 const read=play.evaluate;
 const click=async action=>{
  await play.clickSelector('[data-action="'+action+'"]');
  await play.wait(260);
 };
 const pilot=await read("Object.assign(newPilot('free'),{system:'Cortez',port:'Curacao',visited:['New York','Cortez'],credits:40000,hullRegistry:3})");
 await play.loadSave(pilot);
 await click('dock:bar');
 for(const name of ['vera','tess']){
  await click('talkresident:'+name);
  await play.shot(name);
  await click('residentleave');
 }
 const state=()=>read('[p.barNotes,p.rep,p.residentHistory,p.credits,p.log,p.mission,routeEnd,residentVisit()]');
 const before=await state();
 assert.equal(before[0]?.length,2);
 await click('log');await click('addresses');await click('addressview:tips');
 await play.shot('notes');
 assert.equal(await read("ui.querySelectorAll('.address-cards article').length"),2);
 assert.ok(await read("ui.scrollWidth<=ui.clientWidth+1"));
 await play.clickSelector('.address-search');await play.insertText('cuffs');await play.wait(400);
 const filtered="ui.querySelectorAll('.address-cards article:not([hidden])')";
 assert.equal(await read(filtered+'.length'),1);
 assert.equal(await read(filtered+"[0].querySelector('h3').textContent"),'Tess Vey');
 await play.shot('cuffs');
 await click('addressplay:0');
 const key="VoiceBank.key(anchorRoom.lines.anchorCuffs,'Tess Vey')";
 await play.waitFor('AudioDeck.recordedTime('+key+')>.08');
 await click('addressplay:stop');
 assert.ok(await read('AudioDeck.recordedTime('+key+')===null'));
 await click(await read(filtered+"[0].querySelector('.address-place button').dataset.action"));
 assert.ok(await read("page==='map'&&chartSelectedContact()?.name==='Curacao'"));
 await click('back');
 assert.ok(await read("page==='addresses'&&addressView==='tips'&&addressSearch==='cuffs'&&"+filtered+".length===1"));
 await click('back');await click('back');
 assert.deepEqual(await state(),before);
 play.assertNoErrors();
}
