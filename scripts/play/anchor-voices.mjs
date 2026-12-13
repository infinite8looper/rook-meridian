// Use an exported badge, survey, witness or third-case return. Captures
// real media playheads in the muted driver, including a replay after load.
import assert from 'node:assert/strict';

export default async function anchorVoices(play){
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(200)};
 await play.loadSave(process.env.AMBER_PILOT);
 if(!await read("lastPortTab==='bar'"))await click('dock:bar');
 if(!await read('residentVisit()?.selected'))await click('talkresident:pad');
 const id=await read('residentVisit().selected');
 const [name,lines]=await read(`(()=>{
  const person=residentRoom().byId.get(residentVisit().selected);
  return [person.name,residentDialogue(person,quietOccupants().find(r=>r.id===person.id))];
 })()`);
 assert.ok(lines.length>=2,name+' needs a story reply');
 const state='[p.credits,p.rep,p.residentHistory,p.regionalBar,p.coatBadge??null,p.log]';
 const before=await read(state);
 const time=line=>'AudioDeck.recordedTime(VoiceBank.key('+JSON.stringify(line)+','+JSON.stringify(name)+'))';
 const hear=async line=>{
  assert.ok(await read('ui.innerText.includes('+JSON.stringify(line)+')'),line);
  await play.waitFor(time(line)+'>.06',24000);
  play.note(JSON.stringify([name,line,await read(time(line))]));
 };
 await click('residentreplay:'+id);await hear(lines[0]);
 await click('residentstop:'+id);assert.equal(await read(time(lines[0])),null);
 await click('residentreplay:'+id);await play.shot('replay-'+id);
 for(const line of lines)await hear(line);
 assert.deepEqual(await read(state),before);
 if(id==='jen'){
  const side=await read('coatState().side');
  await click('coat:check-'+(side==='inside'?'outside':'inside'));
  await hear(await read('coatLines.jen.retry'));
  await click('coat:check-'+side);await hear(await read('coatProof(coatState())'));
 }else if(id==='fen'){
  await click('blackout:name');await hear(await read('blackoutLines.fen.name'));
 }else if(id==='pad'){
  await click('blackout:line');await hear(await read('blackoutLines.pad.line'));
 }else assert.equal(id,'san');
 await play.shot('answer-'+id);
 await click('residentleave');
 assert.equal(await read('AudioDeck.isSpeaking()'),false);
 play.assertNoErrors();
}
