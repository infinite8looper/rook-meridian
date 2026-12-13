// Load an earned archive receipt and fly both legs with the station controls.
// The saved copies permit checking each handover without editing pilot state.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export default async function postcard(play){
 const read=play.evaluate,plain=process.env.PLAIN_CARD==='1';
 const touch=process.env.POST_TOUCH==='1';
 const click=async id=>{
  const selector='[data-action="'+id+'"]';
  if(touch){
   const hit=await read(`(()=>{
    const b=document.querySelector(${JSON.stringify(selector)});
    if(!b||b.disabled)return null;
    b.scrollIntoView({block:'nearest',behavior:'instant'});
    const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    return b.contains(document.elementFromPoint(x,y))?[x,y]:null;
   })()`);
   assert.ok(hit,'Unreachable by touch: '+id);await play.touch(...hit);
  }else await play.clickSelector(selector);
  await play.wait(240);
 };
 const openNav=async()=>{
  if(!await read('flight.consolePage'))await click('console:Helm');
  if(!await read("flight.consolePage==='Nav'"))await click('console:Nav');
 };
 const act=async id=>{
  await click('postcard:'+id);
  const page=await read('postcardPage()');
  if(page?.line&&id!=='plot'){
   const {speaker,line}=page;
   const time='AudioDeck.recordedTime(VoiceBank.key('+JSON.stringify(line)+','+JSON.stringify(speaker)+'))';
   await play.waitFor(time+'>.04',5000);
   play.note(JSON.stringify([speaker,line,await read(time)]));
  }
  assert.ok(await read("Array.from(document.querySelectorAll('.post-desk,.postcard')).every(e=>e.scrollWidth<=e.clientWidth+1)"));
 };
 const store=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const fly=async (port,stamp=false,revisit=false)=>{
  if(revisit){
   // A completed letter has no route button. Plot an ordinary departure.
   await click('map');await click('navlevel:local');
   const id=await read('laneRoutePort('+JSON.stringify(port)+').id');
   const directory=()=>read("document.querySelector('#chartDirectory').open");
   if(!await directory())await play.clickSelector('#chartDirectory summary');
   await click('navcontact:'+id);
   if(await directory())await play.clickSelector('#chartDirectory summary');
   await click('chartgoto:'+id);
  }else await act('plot');
  assert.equal(await read('p.launchTarget'),port);
  await click('launch');
  await play.waitFor("mode==='flight'&&!flight.sequence",34000);
  assert.equal(await read('target()?.name'),port);
  if(stamp){
   const nav=async stop=>{
    await openNav();
    await click('postcard:'+stop);
   };
   play.note('Foundry departure '+JSON.stringify(await read('[target()?.name,dist(flight.pos,laneRoutePort("Pittsburgh").pos)-laneRoutePort("Pittsburgh").r]')));
   await nav('foundry');
   assert.equal(await read('target()?.name'),'Pittsburgh');
   if(touch){await openNav();await click('flightcmd:KeyO')}
   else await play.tap('KeyO');
   await play.waitFor('p.hearthPost.card.ships?.length',3000);
   await play.shot('stamp');await store('stamped');
   await nav('hearth');
   assert.equal(await read('target()?.name'),port);
  }
  if(process.env.POST_LANES==='1'){
   const id=await read('target().id');
   await openNav();await play.shot('course-'+port);
   await click('flightcmd:berth/'+id);
   play.note(JSON.stringify(await read('flight.localCourse')));
  }else if(touch){await openNav();await click('flightcmd:F3')}
  else await play.tap('F3');
  await play.waitFor("mode==='station'||mode==='approach'||!!flight.auto",5000);
  for(let i=0;i<80;i++){
   const row=await read('[mode,p.port,target()?.name,flight.auto,flight.speed,Math.round(dist(flight.pos,laneRoutePort('+JSON.stringify(port)+').pos))]');
   if(i%3===0)play.note(JSON.stringify(row));
   if(row[0]==='station')break;
   assert.ok(['flight','approach'].includes(row[0]),JSON.stringify(row));
   await play.wait(5000);
  }
  assert.equal(await read('p.port'),port);
  await play.wait(600);await store(port==='Pittsburgh'?'foundry':'return');
  await click('dock:bar');
 };
 await play.loadSave(process.env.AMBER_PILOT);
 const from=await read('p.port'),credits=await read('p.credits');
 if(await read('!!p.hearthPost?.card?.done')){
  const print=await read('p.hearthPost.card.ships||[]');
  if(from!=='Pittsburgh')await fly('Pittsburgh',false,true);
  else await click('dock:bar');
  assert.ok(await read('!postcardPage()'));
  await click('talkresident:'+await read('haroSeat'));
  await act('drawings');await play.shot('drawings');
  assert.ok(await read('p.hearthPost.card.drawings&&postcardPage().line===haroLines.back'));
  assert.deepEqual(await read('p.hearthPost.card.ships||[]'),print);
  assert.equal(await read('p.credits'),credits);
  await store('revisited');play.assertNoErrors();return;
 }
 await click('dock:bar');
 if(from==='Manhattan'&&!await read('p.hearthPost?.card?.reply')){
  if(!await read('p.hearthPost?.card'))await act('meet');
  if(!await read('p.hearthPost.card.taken')){
   if(!await read('p.hearthPost.card.offered'))await act('ask');
   if(!await read('p.hearthPost.card.asked'))await act('why');
   await play.shot('drawing');await act('take');await store('outbound');
  }
  await fly('Pittsburgh');
 }
 if(await read("p.port==='Pittsburgh'")){
  if(!await read('p.hearthPost.card.reply')){
   await act('talk');await act('deliver');await act('stairs');await act('answer');await play.shot('haro');
   await act('reply');await store('reply');await play.shot('address');
  }
  if(process.env.STOP_AT_FOUNDRY==='1')return;
  await fly('Manhattan',!plain);
 }
 await play.shot('arrival');await act('give');await play.shot('answer');await act('later');
 assert.ok(await read('p.hearthPost.card.done&&p.hearthPost.card.followed'));
 assert.equal(await read('!!p.hearthPost.card.ships'),!plain);
 assert.equal(await read('p.credits'),credits);
 await store('complete');play.assertNoErrors();
}
