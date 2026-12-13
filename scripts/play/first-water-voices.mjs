// AMBER_PILOT may point at friendly.json, water-run.json, the pre-sale
// Indigo berth, indigo.json or booked.json. The driver stays muted.
import assert from 'node:assert/strict';
export default async function schoolVoices(play){
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(250)};
 await play.loadSave(process.env.AMBER_PILOT);
 const before=await read('[p.credits,p.swimSchool??null,p.rep]');
 const desk=await read('swimDesk()');
 const speech=await read('swimSpeech(swimDesk())');
 assert.ok(speech,'No school speaker at this landing');
 const [speaker,lines]=speech;
 const time=line=>'AudioDeck.recordedTime(VoiceBank.key('+JSON.stringify(line)+','+JSON.stringify(speaker)+'))';
 const started=async line=>{
  await play.waitFor(time(line)+'>.06',20000);
  play.note(JSON.stringify([speaker,line,await read(time(line))]));
 };
 await click('dock:bar');await started(lines[0]);await play.shot('listen-'+desk);
 await click('dock:concourse');
 assert.equal(await read(time(lines[0])),null);
 await click('dock:bar');
 for(const line of lines)await started(line);
 await click('swim:replay');await started(lines[0]);
 await click('dock:concourse');
 assert.equal(await read(time(lines[0])),null);
 assert.deepEqual(await read('[p.credits,p.swimSchool??null,p.rep]'),before);
 play.assertNoErrors();
}
