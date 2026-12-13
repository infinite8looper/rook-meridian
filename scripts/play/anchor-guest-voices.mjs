// Use an arrival at Cedar where Yves is suspicious and Sol can sell an
// introduction. Check the actual media playhead in a disposable pilot slot.
import assert from 'node:assert/strict';

export default async function guests(play){
 const read=play.evaluate;
 async function click(action){
  const selector='[data-action="'+action+'"]';
  await read("document.querySelector('"+selector+"').scrollIntoView({block:'center'})");
  await play.wait(220);await play.clickSelector(selector);await play.wait(230);
 }
 async function hear(id,line){
  assert.ok(line&&await read('ui.innerText.includes('+JSON.stringify(line)+')'),line);
  const name=await read("spindleRoom.byId.get('"+id+"').name");
  const at='AudioDeck.recordedTime(VoiceBank.key('+JSON.stringify(line)+','+JSON.stringify(name)+'))';
  await play.waitFor(at+'>.06',30000);
  play.note(JSON.stringify([name,line,await read(at)]));
 }
 await play.loadSave(process.env.AMBER_PILOT);
 await click('dock:bar');
 const start=await read('p.credits');
 for(let i=0;i<2;i++){
  await click('talkresident:yves');
  await hear('yves',await read("spindleRoom.byId.get('yves').refusal["+i+"]"));
  assert.equal(await read("!!document.querySelector('[data-action=\"residentaccept:yves\"]')"),false);
  await click('residentleave');
 }
 await click('talkresident:sol');
 const [price,offer,receipt]=await read(`(()=>{
  const person=spindleRoom.byId.get('sol');
  const o=quietAvailableOffer(person,quietOccupants().find(q=>q.id==='sol').offer);
  return [o.price,person.bribeLines[o.faction],person.receipts[o.faction]];
 })()`);
 await hear('sol',offer);await play.shot('terms');
 await click('residentaccept:sol');await hear('sol',receipt);
 await play.shot('paid');await click('residentstop:sol');
 assert.equal(await read('AudioDeck.isSpeaking()'),false);
 await click('residentreplay:sol');await hear('sol',receipt);
 assert.equal(await read('p.credits'),start-price);
 await click('residentleave');play.assertNoErrors();
}
