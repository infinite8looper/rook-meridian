// AMBER_RETURN=cylinder via amber-route. Keep the saved six pins, both
// siblings, two old decisions and the actual return passage in one history.
import assert from 'node:assert/strict';

export async function nightCylinder({play,read,click,checkpoint}){
 const tap=async key=>{
  const action='cylinder:'+key;
  await read("document.querySelector('[data-action=\""+action+"\"]').scrollIntoView({block:'center'})");
  await play.wait(150);await click(action);
 };
 const visit=async id=>{
  if(!await read("lastPortTab==='bar'"))await click('dock:bar');
  if(await read("residentVisit()?.selected==='"+id+"'"))return;
  if(await read("!!residentVisit()?.selected"))await click('residentleave');
  await click('talkresident:'+id);
 };
 const unchanged='[p.credits,p.cargo,p.sornCall,p.cedarWinter,p.swimSchool,p.yardSlip,p.mission]';
 const before=await read(unchanged);
 const resume=async()=>{
  await click('pause');await click('home');await click('campaigns');await click('slot:classic');
  await play.waitFor("mode==='station'&&!!residentVisit()?.selected");
 };
 const recorded=(id,line)=>play.waitFor('AudioDeck.recordedTime(VoiceBank.key(cylinderLines.'+id+'.'+line+',"'+(id==='uli'?'Uli':'Edda')+' Sorn"))>.08',24000);
 assert.ok(await read('!!cylinderScore()'));
 if(await read("p.port==='Ames Research Station'")){
  await visit('uli');
  if(!await read('cylinderState()')){
   await tap('ask');
   await recorded('uli',await read('knockState().call'));await checkpoint('bench');
   await play.clickSelector('.manual-cylinder > summary');
   await tap('test');await play.wait(950);await tap('stop');await play.wait(3250);
   assert.ok(await read("!cylinderState().retry&&cylinderState().stage==='setting'"));
   await tap('test');await recorded('uli','call');await play.shot('question');
   await tap('memory');await play.wait(1860);await play.shot('reply-light');
   await play.clickSelector('.night-cylinder details summary');await play.wait(280);
   const pattern=await read(`[...document.querySelector('.night-cylinder details').innerText.matchAll(/short|long/g)].map(m=>m[0][0]).join('')`);
   assert.equal(pattern.length,6);
   for(let i=0;i<6;i++){
    if(pattern[i]==='l')await tap('pin'+i);
    if(i===2){
     await resume();assert.equal(await read('cylinderState().pins.slice(0,3)'),pattern.slice(0,3));
     await tap('test');await recorded('uli','reply');await checkpoint('halfway');
    }
   }
   await tap('test');await recorded('uli','ready');await checkpoint('carry');
   await tap('inspect');
   assert.ok(await read("page==='notebook'&&!!counter.view.cylinder"));
   await play.shot('drum');
   await tap('play');await play.wait(680);
   const phase=await read('counter.view.cylinder.angle');
   assert.ok(phase>0&&phase<Math.PI);await play.shot('playing');
   await play.waitFor('counter.view.cylinder.angle>6.25',4800);
   await click('back');
  }
  assert.equal(await read('cylinderState().stage'),'carry');
 }else{
  await visit('edda');
  if(await read("cylinderState().stage==='carry'")){
   await tap('give');await play.wait(1400);await play.shot('pipes');
   await recorded('edda','offer');await checkpoint('decision');await resume();
  }
  const choice=process.env.CYLINDER_END||'shared';
  await tap(choice);await recorded('edda',choice);await checkpoint(choice);
  assert.ok(await read("cylinderState().stage==='"+choice+"'&&!cylinderLog()"));
  await tap('inspect');
  const shared=choice==='shared';
  assert.equal(await read(`!!ui.querySelector('[data-action="cylinder:class"]')`),shared);
  if(shared){
   await tap('class');
   await play.waitFor("ui.querySelector('.cyl-status').textContent.includes('spoons')",3000);
   await play.shot('third-part');
   await tap('stop');
  }else await play.shot('private');
 }
 assert.deepEqual(await read(unchanged),before);play.assertNoErrors();
}
