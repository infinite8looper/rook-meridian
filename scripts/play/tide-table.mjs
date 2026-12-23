// Earn the recorder with campaign-driver --tide-board kade. Use its
// sailing-card checkpoint before choosing who keeps the drawing.
import assert from 'node:assert/strict';
import path from 'node:path';
import {paperControl} from './kez-ticket.mjs';
import {writeFlightReview} from './flight-review.mjs';
export default async function review(play){
 const read=play.evaluate,press=paperControl(play),frames=[];
 const saved=()=>read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
 async function desk(pilot){
  await play.loadSave(pilot);
  if(await read("lastPortTab!=='dispatch'"))await press('dock:dispatch');
  await play.waitFor("!!document.querySelector('#tide-trial canvas')");
 }
 const panel="document.querySelector('#tide-trial')";
 async function capture(label,note){
  await read(panel+'.scrollIntoView({block:"center",behavior:"instant"});true');
  await play.wait(80);
  const fits=await read('(()=>{const r='+panel+'.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth})()');
  assert.ok(fits,'Model overflows viewport');
  frames.push({label,note,file:await play.shot(label)});
 }
 async function point(selector,u=.5){
  const [x,y,hit]=await read(`(()=>{
   const b=${panel}.querySelector('${selector}');
   b.scrollIntoView({block:"center",behavior:"instant"});
   const r=b.getBoundingClientRect(),x=r.x+r.width*${u},y=r.y+r.height/2;
   return [x,y,document.elementFromPoint(x,y)===b];
  })()`);
  assert.ok(hit,'Covered '+selector);
  if(process.env.TAP)await play.touch(x,y);else await play.click(x,y);
  await play.wait(130);
 }
 await desk(process.env.AMBER_PILOT);
 const before=await read('p.credits');
 const status=()=>read(panel+".querySelector('p').innerText");
 const position=()=>read('Number('+panel+".querySelector('input').value)");
 assert.match(await status(),/Both ramps clear/);
 await capture('departure','Neri has checked both ramps. The pilot can hand over the card immediately.');
 await point('button');
 const pause=await position();await play.wait(240);assert.equal(await position(),pause);
 await point('input',.5);assert.ok(Math.abs(await position()-10)<.5);
 const draft=await saved();assert.equal(draft.credits,before);
 await desk(draft);await point('input',.5);
 await capture('crossing','Two clear ramps. Pause or drag the time control to inspect the crossing.');
 await point('input',.99);await play.waitFor('Number('+panel+".querySelector('input').value)===20");
 await capture('arrival','The ferry settles at the east landing. Neri is waiting for a decision.');
 await press('surveyhandoff:boat');
 const filed=await saved();
 assert.equal(filed.credits,before+7200);assert.equal(filed.tideBook.card,'boat');assert.ok(!filed.mission);
 play.assertNoErrors();
 writeFlightReview(path.dirname(frames[0].file),frames,'The shallow crossing',[
  {title:'School ferry across the channel',referenceLabel:'departure',label:'arrival'}
 ]);
}
