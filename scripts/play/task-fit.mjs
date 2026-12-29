// Print every order the census meets on the real plate and fail if one is cut.
//   node scripts/play-driver.mjs --scenario scripts/play/task-fit.mjs --width 1440 --height 900 --output /tmp/fit
//   ROOK_PHONE=1 ROOK_TOUCH=1 ... --width 667 --height 375 for a phone.
// TASK_LINES names a file that keeps the census between the two sizes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {census,coastPatrolCensus,contractCensus} from './task-census.mjs';

export const name='task-fit';
export default async function taskFit(play){
 const cache=process.env.TASK_LINES,touch=process.env.ROOK_TOUCH==='1';
 let rows=cache&&fs.existsSync(cache)&&JSON.parse(fs.readFileSync(cache));
 if(!rows){
  rows=[...census('classic'),...census('register'),...coastPatrolCensus(),...contractCensus()].map(r=>({id:r.id,lines:r.lines||[]}));
  if(cache)fs.writeFileSync(cache,JSON.stringify(rows));
 }
 const orders=[...new Set(rows.flatMap(r=>r.lines))];
 assert.ok(orders.length>150,'the census met only '+orders.length+' orders');
 await play.freeFlight();
 if(process.env.ROOK_SWAP==='1')await play.evaluate("swapPilotKey('KeyJ','Space');swapPilotKey('KeyN','Tab');swapPilotKey('KeyB','F5')");
 const failed=[];
 for(const view of ['cockpit','behind','outside']){
  await play.evaluate(`document.querySelector('#ui').dataset.taskTouch='${touch}';flight.view='${view==='outside'?'chase':'cockpit'}';flight.rearLook=${view==='behind'};flight.cam=null;true`);
  await play.wait(700);
  const seen=await play.evaluate(`(()=>{
   const kept=taskSources.slice(),out=[];let line;taskSources.length=0;taskSources.push(()=>line);
   for(const raw of ${JSON.stringify(orders)}){
    const [goal,state,action,progress]=JSON.parse(raw);line={id:'free-fit',goal,state,action,progress};
    flight.deckNotice=null;updateTaskGuidance();
    // The forward plate takes its height from the last drawn frame.
    if(ui.orderPlate.seat)renderFlightFrame(.001);
    const q=ui.orderPlate.parts,cut=n=>n.scrollWidth>n.clientWidth,size=n=>parseFloat(getComputedStyle(n).fontSize);
    out.push({goal,full:DisplayNames.text(goal),shown:q.goal.textContent,asked:[action.verb,DisplayNames.text(action.object||'')].filter(Boolean).join(' '),action:(q.verb.textContent+' '+q.object.textContent).trim(),
     cut:cut(q.button)||cut(q.object)||cut(q.goal)||cut(q.goal.parentNode)||q.goal.scrollHeight>q.goal.clientHeight+1||q.button.scrollHeight>q.button.clientHeight+1||q.goal.parentNode.offsetTop+q.goal.parentNode.offsetHeight>ui.orderPlate.clientHeight+1,type:[size(q.button),size(q.goal)],progress:!progress||!!q.progress.textContent});
   }
   taskSources.length=0;taskSources.push(...kept);return out;
  })()`);
  const cut=seen.filter(s=>s.cut),shorter=[...new Set(seen.filter(s=>s.shown!==s.full).map(s=>s.goal+' => '+s.shown))],named=[...new Set(seen.filter(s=>s.action!==s.asked).map(s=>s.asked+' => '+s.action))];
  play.note(view+' '+JSON.stringify({orders:seen.length,cut:cut.length,smallest:[0,1].map(i=>Math.min(...seen.map(s=>s.type[i]))),withoutReading:seen.filter(s=>!s.progress).length,shorter:shorter.length,named:named.length}));
  for(const s of shorter)play.note('  goal '+s);
  for(const s of named)play.note('  action '+s);
  failed.push(...cut.map(s=>view+': '+s.action+' / '+s.shown));
 }
 assert.deepEqual(failed,[]);
 play.assertNoErrors();
}
