// Use a chapter-five university-bar checkpoint after deferring Kade.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';
export default async function review(play){
 const read=play.evaluate,press=paperControl(play);
 const stop=async name=>{
  const file=await play.shot(name),pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
  await writeFile(file.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 await play.loadSave(process.env.AMBER_PILOT);
 await play.shot('choice');
 await press('dock:universityCounter');
 await press('talkresident:denby');
 await press('bicycle:wait');
 await stop('lead');
 await press('residentleave');
 const next=await read('quietOccupants().slice(1).find(q=>quietCanTalk(scholarRoom.byId.get(q.id))).id');
 await press('talkresident:'+next);await press('bicycle:'+next);
 await stop('witness');
 await press('residentleave');await press('talkresident:denby');
 await stop('claim');
 const claim=await read(`Array.from(document.querySelectorAll('.bicycle-case button'),b=>{
  const r=b.getBoundingClientRect();
  return r.height>=44&&[r.top+2,r.bottom-2].every(y=>b.contains(document.elementFromPoint(r.x+r.width/2,y)));
 })`);
 assert.deepEqual(claim,[true,true,true]);
 await press('bicycle:rail');
 assert.ok(await read("p.bicycle.ticket==='wrong'"));
 await press('bicycle:pair');await press('bicycle:sent');
 await stop('receipt');
 assert.ok(await read("!p.mission&&canMeetVoss()&&p.bicycle.sent"));
 await press('residentleave');await press('dock:expedition');
 assert.ok(await read("p.mission.quillReoffer&&expeditionRoom()==='pub'"));
 await play.shot('table');
 await press('expedition:next');await press('expedition:join');
 const path=process.env.VOSS_PATH||'paper';
 for(let i=0;i<20;i++){
  const key=await read("expeditionRoom()==='pub'?expeditionLines('pub')[p.mission.quillLine]:null");
  if(!key)break;
  await press('expedition:'+(key==='empty'?path:'next'));
 }
 await press('dock:bar');await press('talkresident:denby');await press('bicycle:'+path);
 await stop('after');
 assert.ok(await read("expeditionLeg()==='yards'&&p.bicycle.sent&&p.vossQuestion===p.bicycle.heardFromRuth"));
 play.assertNoErrors();
}
