// Start with an earned suit-tag or private-plan export. The page's media
// clock verifies installed recordings independently of the captions.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function oltFamily(play){
 const read=play.evaluate,press=paperControl(play);
 const heard=async(speaker,line,timeout=4000)=>{
  const key='VoiceBank.key('+line+',"'+speaker+' Olt")';
  await play.waitFor('AudioDeck.recordedTime('+key+')>.05',timeout);
  play.note(speaker+' · '+await read(line));
 };
 const mina=k=>heard('Mina',"oltLines['Mina Olt']."+k);
 const jori=i=>heard('Jori','oltLetter()['+i+']',15000);
 const save=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(play.output+'/'+name+'.json',JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  return pilot;
 };
 const expand=async css=>{
  const [x,y]=await read(`(()=>{
   const el=document.querySelector('${css}');
   el.scrollIntoView({block:'center',behavior:'instant'});
   const r=el.getBoundingClientRect();
   return [r.left+r.width/2,r.top+r.height/2];
  })()`);
  if(process.env.TAP)await play.touch(x,y);else await play.click(x,y);
  await play.wait(250);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 const before=await read('p.credits'),arrival=await read("p.port==='Manhattan'");
 if(arrival){
  if(!await read("lastPortTab==='departure'"))await press('departure:open');
  await press('departure:message');await jori(0);await play.shot('message');
  await press('departure:signal');await play.shot('pulse');
  assert.ok(await read("!AudioDeck.isSpeaking()&&document.querySelectorAll('.suit-trace path[fill]').length===6"));
  await play.wait(1950);
  await press('departure:listen');await jori(0);await jori(1);await jori(2);
  await play.waitFor('!AudioDeck.isSpeaking()',15000);
  await press('departure:tune');await play.shot('tuned');
  assert.ok(await read("p.paleWatch.receiver&&p.mission.departure.room==='offer'"));
 }else{
  await press('dock:dispatch');await press('surveyhandoff:mina');await mina('name');await play.shot('printed');
  await press('surveyhandoff:tag');await mina('disc');await play.shot('disc');
  await play.waitFor('!AudioDeck.isSpeaking()',12000);
  await press('surveyhandoff:listen');await mina('disc');
  assert.equal(await read('p.credits'),before);
  await press('surveyhandoff:jori');await mina('phone');await play.shot('call');
  await play.waitFor('!AudioDeck.isSpeaking()',13000);
  await press('olt:phone');await mina('phone');
 }
 assert.equal(await read('p.credits'),before+(arrival?0:4600));
 await press('dock:concourse');
 const saved=await save('filed');
 await play.loadSave(saved);
 await press('log');
 await expand('details:has([data-action="olt:phone"]) > summary');
 if(arrival){
  await expand('details:has(> [data-action="olt:mail"]) > summary');
  await press('olt:mail');await jori(0);
 }else{
  await press('olt:phone');await mina('phone');
 }
 await play.shot('log');
 await press('back');assert.ok(await read('!AudioDeck.isSpeaking()'));
 play.assertNoErrors();
}
