// Play a returned pilot's actual exchange. Chrome is muted at the output.
import assert from 'node:assert/strict';

export default async function anchorNightVoices(play){
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(180)};
 const time=(speaker,line)=>'AudioDeck.recordedTime(VoiceBank.key('+JSON.stringify(line)+','+JSON.stringify(speaker)+'))';
 const hear=async (speaker,line)=>{
  assert.ok(await read('ui.innerText.includes('+JSON.stringify(line)+')'),line);
  await play.waitFor(time(speaker,line)+'>.06',28000);
  play.note(JSON.stringify([speaker,line,await read(time(speaker,line))]));
 };
 await play.loadSave(process.env.AMBER_PILOT);
 await click('dock:bar');await click('talkresident:paz');
 const paz='Paz Orren',hot=await read('anchorBellLines.hot');
 await hear(paz,await read('anchorBellLines[p.anchorBreakfast]'));
 await click('anchorbell:asked');
 const [id,name,cover]=await read(`(()=>{
  const guest=quietOccupants().map(s=>anchorRoom.byId.get(s.id)).find(person=>person.cover&&quietCanTalk(person));
  return [guest.id,guest.name,guest.cover];
 })()`);
 await click('talkresident:'+id);await hear(name,cover);
 await click('anchorbell:'+id);await hear(paz,hot);
 const state='[p.credits,p.rep,p.residentHistory,p.regionalBar,p.log,p.anchorBreakfast,p.anchorBell]';
 const before=await read(state);
 await click('residentstop:'+id);assert.equal(await read(time(paz,hot)),null);
 await click('residentreplay:'+id);
 await hear(name,await read('residentVisit().reply||anchorRoom.byId.get(residentVisit().selected).intro'));
 await hear(paz,hot);await play.shot('reply');
 assert.deepEqual(await read(state),before);
 await click('residentleave');assert.equal(await read('AudioDeck.isSpeaking()'),false);
 play.assertNoErrors();
}
