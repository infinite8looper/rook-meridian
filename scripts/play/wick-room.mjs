// Start with the expedition's darkroom.json. Use the controls on the
// light table and perimeter receiver, including after reversing the phone.
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';

export default async function review(play){
 const press=paperControl(play),read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 async function inspect(name){
  await play.wait(220);
  await play.shot(name);
  const blocked=await read(`Array.from(ui.querySelectorAll('button')).filter(b=>{
   const r=b.getBoundingClientRect();
   return r.width>0&&(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||r.top<0||r.bottom>innerHeight);
  }).map(b=>b.dataset.action)`);
  assert.deepEqual(blocked,[],name+' has an obscured control');
  if(process.env.ROOK_PHONE){
   assert.ok(await read(`(()=>{
    const box=s=>ui.querySelector(s).getBoundingClientRect(),art=box('.wick-instruments'),note=box('.hearth-dialogue');
    const view=backdrop.getBoundingClientRect();
    return art.right<=note.left&&Math.abs(art.left-view.left)<1&&Math.abs(art.top-view.top)<1&&Math.abs(art.width-view.width)<1&&
      Math.abs(art.width/art.height-900/506)<.003&&art.height>=innerHeight*.48;
   })()`),name+' keeps the overlay on the picture, clear of the note');
  }
 }
 await inspect('blank');
 await press('expedition:print','.wick-instruments');
 for(let i=0;i<3;i++)await press('expedition:next');
 await inspect('print');
 await press('expedition:compare');
 await inspect('stone');
 if(await read('carriesKezTicket()')){
  await press('ticket:open');
  await inspect('ticket');
  await press('ticket:close');
 }
 await press('expedition:window');
 await press('expedition:next');await press('expedition:next');
 if(process.env.ROOK_PHONE){
  await play.phoneScreen(play.height,play.width);
  await play.waitFor('turningPhone');
  await play.phoneScreen(play.width,play.height,true,275);
  await play.waitFor('!turningPhone&&innerHeight===275');
 }
 await inspect('receiver');
 await press('expedition:receive','.wick-instruments');
 await press('expedition:next');
 await inspect('alarm');
 await press('expedition:deck');
 await play.waitFor("lastPortTab==='wickDeck'");
 play.assertNoErrors();
}
