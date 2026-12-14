// An earned unread reply save at Cedar Harbor. Exercise the actual controls
// and optionally carry the parcel on a continuous flight to the yard.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export default async function laundry(play){
 const read=play.evaluate,method=process.env.SHIRT_ROUTE||'carry';
 const press=async action=>{
  await play.clickSelector('[data-action="'+action+'"]');await play.wait(280);
 };
 async function keep(label){
  const pilot=await read('(()=>{save();return JSON.parse(localStorage.getItem(slotKey(p.slot)))})()');
  await writeFile(join(play.output,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  await play.shot(label);
 }
 await play.loadSave(process.env.AMBER_PILOT);
 const initial=await read('p.credits');
 if(await read('!!wardInbox()')){
  await press('wardroll:inbox');
  await play.waitFor('p.wardPost.read');
  await play.tap('Escape');await play.waitFor("mode==='station'");
  await play.shot('notice');await press('dock:bar');
  await play.shot('locals');
  await press('dock:concourse');await press('laundry:meet');
  const said="AudioDeck.recordedTime(VoiceBank.key(laundryLines[laundryStage()],'Hettie March'))>.12";
  await play.waitFor(said,17000);
  assert.equal(await read("laundryStage()"),await read("p.wardPost.to==='laundry'?'thanks':'seal'"));
  await play.shot('welcome');
  await press('laundry:find');
  await play.waitFor(said);
  await play.shot('tag');
  await play.clickSelector('.shirt-sample summary');await play.wait(240);
  assert.ok(await read("document.querySelector('.shirt-sample .slip svg').getBoundingClientRect().width>200"));
  await play.shot('overleaf');
  await play.clickSelector('.shirt-sample summary');
  await press('laundry:bed0');assert.equal(await read('laundryStage()'),'retry');
  await play.clickSelector('.laundry-statements summary');await play.wait(350);
  await press('laundry:play1');
  await play.waitFor("AudioDeck.recordedTime(VoiceBank.key(wardTrack(1).line,wardRecorder))>3.45");
  assert.equal(await read('laundryStage()'),'retry');
  await play.shot('witnesses');
  await press('laundry:bed1');await play.waitFor(said);
  assert.equal(await read('laundryStage()'),'owner');
  assert.ok(await read("document.querySelector('.laundry-ticket').scrollWidth<=document.querySelector('.laundry-ticket').clientWidth+1"));
  await keep('choice');
  await press('laundry:'+method);await play.waitFor(said);
  assert.equal(await read('laundryStage()'),method);
  assert.equal(await read('p.credits'),initial-(method==='tender'?160:0));
  await keep(method);
 }
 if(process.env.SHIRT_FLY!=='1'){play.assertNoErrors();return}
 const back=await read("p.port===laundryYard");
 const dest=back?'laundryRoom.port':'laundryYard';
 await press('launch');await play.waitFor("mode==='flight'",60000);
 const id=await read('world.find(e=>e.name==='+dest+')?.id');
 assert.ok(id);
 assert.ok(await read('canRouteToBerth(getE('+id+'))'));
 await play.tap('KeyM');await play.waitFor("page==='map'");
 await press('navlevel:local');
 if(!await read("document.querySelector('#chartDirectory').open"))await play.clickSelector('#chartDirectory summary');
 await press('navcontact:'+id);await play.shot('course');
 await press('lanedock:'+id);await play.waitFor("mode==='flight'");
 for(let i=0;i<160;i++){
  const progress=await read("[mode,flight.auto,Math.round(p.hull),Math.round(dist(flight.pos,getE("+id+").pos)),Math.round(flight.speed),flight.pos.map(Math.round),flight.orbitalDetour,flight.cruise]");
  if(i%3===0)play.note(JSON.stringify(progress));
  if(progress[0]!=='flight')break;
  await play.wait(4000);
 }
 await play.waitFor("mode==='station'&&p.port==="+dest,60000);
 await play.wait(1150);
 await keep('arrived');
 if(!back&&method==='carry'){
  await press('laundry:deliver');await play.waitFor("laundryStage()==='ears'");
 }else if(back){
  await press('dock:bar');await press('talkresident:hettie');
  assert.equal(await read('laundryStage()'),method==='carry'?'ears':'receipt');
  assert.ok(await read('p.wardPost.shown&&!laundryDesk()'));
 }
 await keep('ticket');play.assertNoErrors();
}
