// Earn the recorder with campaign-driver --tide-board kade. Use its
// tide-strip checkpoint before testing any departures.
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
 const rows=await read("Array.from(document.querySelectorAll('.ferry-strip tbody tr'),r=>[...r.cells].slice(1,3).map(c=>parseFloat(c.textContent)))");
 const west=rows.findIndex(r=>r[0]<2.4);
 const east=rows.findIndex((r,i)=>r[0]>=2.4&&rows[i+1]?.[1]<2.4);
 const ok=rows.findIndex((r,i)=>r[0]>=2.4&&rows[i+1]?.[1]>=2.4);
 assert.ok(west>=0&&east>=0&&ok>=0);
 const before=await read('p.credits');
 const sail=i=>press('surveyhandoff:sail'+i);
 const status=()=>read(panel+".querySelector('p').innerText");
 const position=()=>read('Number('+panel+".querySelector('input').value)");
 await capture('strip','Compare the west reading with the east reading one row later.');
 await sail(west);assert.match(await status(),/shallow at departure/);
 await capture('west','The ferry cannot leave. Check the red signal on the west bank.');
 await sail(east);assert.match(await status(),/ground on arrival/);
 await point('button');
 const pause=await position();await play.wait(240);assert.equal(await position(),pause);
 await point('input',.5);assert.ok(Math.abs(await position()-10)<.5);
 await capture('half','The wake follows the ferry. The red light is on the far shore.');
 await point('input',.88);await point('button');
 await play.waitFor(panel+".querySelector('button').innerText.toLowerCase()==='replay'");
 await capture('east','The east ramp is too shallow to land.');
 await point('button');await play.wait(270);assert.ok(await position()<5&&await position()>0);
 await sail(ok);assert.match(await status(),/Both ramps clear/);
 const draft=await saved();assert.equal(draft.credits,before);assert.equal(draft.mission.fieldSurvey.sailing,ok);
 await desk(draft);await point('input',.5);
 await capture('crossing','Two clear ramps. Pause or drag the time control to inspect the crossing.');
 await point('input',.99);await play.waitFor('Number('+panel+".querySelector('input').value)===20");
 await capture('arrival','The ferry settles at the east landing. Neri is waiting for a decision.');
 await press('surveyhandoff:boat');
 const filed=await saved();
 assert.equal(filed.credits,before+7200);assert.equal(filed.tideBook.card,'boat');assert.ok(!filed.mission);
 play.assertNoErrors();
 writeFlightReview(path.dirname(frames[0].file),frames,'The shallow crossing',[
  {title:'Short of the east ramp and safely alongside',referenceLabel:'east',label:'arrival'},
  {title:'The two east signals',referenceLabel:'half',label:'crossing'}
 ]);
}
