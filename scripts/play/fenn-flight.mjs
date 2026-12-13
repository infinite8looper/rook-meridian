// Walk up to Nell after the tow settlement and take the first turn using live controls.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function fennFlight(play){
 const read=play.evaluate,touch=process.env.FENN_TOUCH==='1';
 const act=async code=>{
  const selector='[data-action="'+code+'"]';
  const point=await read(`(()=>{
   const b=document.querySelector(${JSON.stringify(selector)});if(!b||b.disabled)return;
   b.scrollIntoView({block:'center',behavior:'instant'});
   const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   return b.contains(document.elementFromPoint(x,y))?[x,y]:null;
  })()`);
  if(!point)await play.shot('blocked');
  assert.ok(point,'Cannot reach '+code);
  if(touch)await play.touch(...point);else await play.click(...point);
  await play.wait(275);
 };
 const store=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const nav=async code=>{
  if(!touch)return play.tap(code);
  if(!await read('flight.consolePage'))await act('console:Helm');
  if(!await read("flight.consolePage==='Nav'"))await act('console:Nav');
  await act('flightcmd:'+code);
 };
 const listen=async (action,line)=>{
  await act('fenn:'+action);
  const clock='(()=>{const t=fennLine("'+line+'");return AudioDeck.recordedTime(VoiceBank.key(t.line,t.speaker))})()';
  await play.waitFor(clock+'>.04',4200);
  play.note(JSON.stringify([line,await read(clock)]));
  assert.ok(await read("document.querySelector('.fenn-counter').scrollWidth<=document.querySelector('.fenn-counter').clientWidth+1"));
 };
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("p.port==='Pueblo Station'&&!p.mission&&p.fennClaim?.inquiry&&!p.fennClaim.family"));
 const credits=await read('p.credits'),printed=await read("p.fennClaim.decision==='print'");
 await act('dock:bar');await listen('listen',printed?'printed':'private');
 await listen('bench','bench');await listen('house','seal');await play.shot('seal');
 await listen('name','name');await listen('door','door');await play.shot('door');
 await listen('invite','invite');await store('invite');await play.shot('invite');
 await act('fenn:fly');await play.waitFor("mode==='flight'&&!flight.sequence",30000);
 const report=async()=>play.note(JSON.stringify(await read('[target()?.name,flight.autoMode,fennStatus(),Math.round(dist(flight.pos,obj().pos)),radio?.line]')));
 await play.waitFor("radio?.line===fennLine('cold').line",3000);
 await report();await play.wait(1600);await play.shot('cold');
 await nav('KeyN');await nav('KeyO');await play.waitFor('p.mission.fennRide.cold',2200);
 await nav('F4');await report();
 await play.waitFor('p.mission.fennRide.seconds>=10',38000);
 await report();await play.shot('wing');
 const alignment=await read('V.dot(flight.direction[2],V.unit(V.sub(obj().pos,flight.pos)))');
 play.note('Leader alignment '+alignment);assert.ok(alignment>.8,'Merrit should be ahead through the turn');
 await play.waitFor('p.mission.fennRide.hot',30000);await report();await play.shot('warm');
 await play.waitFor("radio?.line===fennLine('hot').line",18000);
 await nav('KeyO');await play.waitFor('p.mission.fennRide.sampled',2200);
 await play.waitFor("step()?.kind==='dock'",60000);await report();
 assert.equal(await read('p.credits'),credits);
 await nav('KeyN');await nav('F3');
 await play.waitFor("mode==='station'&&p.port==='Pueblo Station'",90000);
 await store('home');
 assert.equal(await read('p.credits'),credits+420);
 assert.ok(await read('!p.mission&&p.fennClaim.family.home'));
 assert.equal(await read('lastPortTab'),'bar');
 await listen('listen','home');
 assert.ok(await read("p.fennClaim.family.ranges.length===24&&document.querySelector('.fenn-ledger').textContent.includes('One mark per second')"));
 await play.shot('home');
}
