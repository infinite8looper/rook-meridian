// Reopen an earned test ring and visit the two machinists. A pilot who
// cannot approach the yard still hears Ren's answer, without a story leak.
import assert from 'node:assert/strict';

export default async function homecoming(play){
 const read=play.evaluate;
 async function click(key){
  const selector='[data-action="'+key+'"]';
  await read("document.querySelector('"+selector+"').scrollIntoView({block:'center'})");
  await play.wait(200);await play.clickSelector(selector);await play.wait(280);
 }
 await play.loadSave(process.env.AMBER_PILOT);
 const use=await read('winterOrder()?.use');
 assert.ok(['school','solid'].includes(use));
 const ledger='[p.credits,p.rep,p.cedarWinter,p.sornCall,p.log,Object.keys(p.notebook).filter(k=>k.includes("winter-ring"))]';
 const before=await read(ledger);
 if(!await read("lastPortTab==='bar'"))await click('dock:bar');
 if(await read('residentVisit().selected'))await click('residentleave');
 for(const id of ['orla','ren']){
  const waiting="quietOccupants().some(s=>s.id==='"+id+"')";
  for(let i=0;i<20&&!await read(waiting);i++){
   await click('dock:concourse');await click('dock:bar');
  }
  assert.ok(await read(waiting),id);
  const [name,welcome,story,refusal]=await read(`(()=>{
   const who=spindleRoom.byId.get('${id}');
   return [who.name,quietCanTalk(who),winterLines[who.id][winterOrder().use],who.refusal];
  })()`);
  await click('talkresident:'+id);
  const line=welcome?story:await read('residentVisit().reply');
  if(!welcome)assert.ok(refusal.includes(line));
  assert.equal(await read('ui.innerText.includes('+JSON.stringify(story)+')'),welcome);
  if(id==='orla'){
   assert.ok(await read(`!ui.innerText.includes(spindleRoom.lines.spindleScrap)&&
    !residentDialogue(spindleRoom.byId.get('orla'),quietOccupants().find(s=>s.id==='orla'))
     .includes(spindleRoom.lines.spindleScrap)`),'the old shortage is still in the return conversation');
  }
  assert.equal(await read("!!document.querySelector('[data-action=\"winter:inspect\"]')"),welcome);
  const at='AudioDeck.recordedTime(VoiceBank.key('+JSON.stringify(line)+','+JSON.stringify(name)+'))';
  await play.waitFor(at+'>.06',30000);
  play.note(JSON.stringify([id,line,await read(at)]));
  await play.shot(use+'-'+id);await click('residentleave');
 }
 assert.deepEqual(await read(ledger),before);
 play.assertNoErrors();
}
