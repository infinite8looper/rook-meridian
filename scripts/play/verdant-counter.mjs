// A real bar visit, ordinary launch and return. Start on a docked save
// after the tug inquiry. Only the driver's copy of that slot is updated.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function verdantCounter(play){
 const read=play.evaluate,touch=process.env.SUPPER_TOUCH==='1',table=process.env.SUPPER_TABLE||'private';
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
 const meal=async code=>{
  await act('supper:'+code);
  if(!code.startsWith('ask-')&&code!=='counter'){
   const time='(()=>{const q=verdantRoom.byId.get(residentVisit().selected);return AudioDeck.recordedTime(VoiceBank.key(supperSpeech(q),q.name))})()';
   await play.waitFor(time+'>.05',3700);
   play.note(JSON.stringify(await read('[supperStage(p.verdantSupper),'+time+']')));
  }
  assert.ok(await read("Array.from(document.querySelectorAll('.supper,.supper-ticket')).every(q=>q.scrollWidth<=q.clientWidth+1)"));
 };
 const store=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("p.port==='Pueblo Station'&&!p.mission&&!p.verdantSupper"));
 const credits=await read('p.credits');
 await act('dock:bar');await play.shot('counter');
 play.note(JSON.stringify(await read('quietOccupants().map(q=>[q.id,q.offer?.kind])')));
 await act('talkresident:kit');await play.shot('kit');await meal('start');
 for(const guest of (table==='music'?['talla','eben']:['eben','talla'])){
  await meal('ask-'+guest);await meal('shift');await play.shot(guest);
  await meal('counter');
 }
 await store('slips');await play.shot('slips');
 await meal('slot-0');await play.shot('early');
 await meal('slot-35');await play.shot('late');
 await meal('slot-20');await play.shot('choice');
 await meal(table);await play.shot('booking');await store('booked');
 await act('dock:concourse');await act('dock:bar');
 assert.ok(await read('!p.verdantSupper.returned'));
 await act('launch');await play.waitFor("mode==='flight'&&!flight.sequence",30000);
 play.note(JSON.stringify(await read('[target()?.name,flight.view]')));
 assert.equal(await read("target()?.name"),'Pueblo Station');
 if(touch){
  await act('console:Helm');await act('console:Nav');await act('flightcmd:F3');
 }else await play.tap('F3');
 await play.waitFor("mode==='station'&&p.port==='Pueblo Station'",85000);
 await store('landing');await act('dock:bar');await act('talkresident:kit');
 assert.ok(await read('p.verdantSupper.returned'));
 await play.shot('return');
 for(const guest of ['eben','talla']){
  await meal('ask-'+guest);await play.shot('return-'+guest);await meal('counter');
 }
 assert.ok(await read("['kit','talla','eben'].every(id=>p.verdantSupper.heard[id])"));
 assert.equal(await read('p.credits'),credits);
 await store('complete');play.assertNoErrors();
}
