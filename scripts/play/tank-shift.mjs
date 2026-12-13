// Revisit the two counters with a pilot who has never spoken to either sibling.
// Use the actual arriving Sable lesson or independent Cedar cargo receipt.
import assert from 'node:assert/strict';
export default async function tankShift(play){
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(420)};
 await play.loadSave(process.env.AMBER_PILOT);
 const before=await read('[p.credits,p.swimSchool??null,p.rep,p.cargo]');
 await click('dock:bar');
 const [id,speaker,lines]=await read(`(()=>{const q=residentRoom().people[0];return [q.id,q.name,[q.intro,...knockSpeech(q)]]})()`);
 assert.ok(['edda','uli'].includes(id));
 const tip=await read("discoveryRumor()");
 await click('rumor');
 assert.notEqual(await read("discoveryRumor()"),tip);
 await play.shot('wrecks');
 await click('talkresident:'+id);
 assert.equal(await read('document.querySelectorAll(".sable-pool i.pull").length'),0);
 await play.shot(id);
 const time=line=>'AudioDeck.recordedTime(VoiceBank.key('+JSON.stringify(line)+','+JSON.stringify(speaker)+'))';
 for(const line of lines){
  await play.waitFor(time(line)+'>.04',22000);
  play.note(JSON.stringify([speaker,line,await read(time(line))]));
 }
 await click('residentleave');
 assert.equal(await read(time(lines.at(-1))),null);
 if(id==='edda'&&await read("swimDesk()==='line'")){
  assert.equal(await read('document.querySelectorAll(".sable-pool i.pull").length'),3);
  await play.shot('back-to-pool');
 }
 assert.deepEqual(await read('[p.credits,p.swimSchool??null,p.rep,p.cargo]'),before);
 play.assertNoErrors();
}
