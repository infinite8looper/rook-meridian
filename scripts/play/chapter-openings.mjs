// Place chapter-NN-start.json (or chapter-NN-step-00.json or a seed from
// seed-chapter) under $ROOK_CHAPTERS/{classic,register}/. Use play-driver
// with a temporary profile. The input checkpoints are never written.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {join} from 'node:path';

export const name='chapter-openings';
export default async function(play){
 const {evaluate,loadSave,wait,waitFor,clickSelector,shot,note}=play;
 const root=process.env.ROOK_CHAPTERS;
 assert.ok(root,'Set ROOK_CHAPTERS to the two checkpoint directories');
 const pick=process.env.OPENINGS?.split(',');
 async function inspect(id){
  await wait(600);
  const view=await evaluate(`(()=>{
   const header=ui.querySelector('.port-order'),task=header?.querySelector('button');
   const rect=task?.getBoundingClientRect();
   return {mode,slot:p.slot,chapter:p.chapter+1,step:p.mission?.step,tab:lastPortTab,
    action:task?.dataset.action,goal:header?.innerText?.trim()||ui.orderPlate?.innerText?.trim(),
    clipped:!!(rect?.width&&(rect.x< -1||rect.right>innerWidth+1||rect.bottom>innerHeight+1)),
    overflow:document.documentElement.scrollWidth>innerWidth+2,
    invalid:/\\b(NaN|undefined)\\b/.test(ui.innerText)};
  })()`);
  note(id+' '+JSON.stringify(view));
  await shot(id);
  assert.ok(!view.invalid&&!view.clipped&&!view.overflow,id+' layout or text');
  return view;
 }
 for(const slot of ['classic','register'])for(let chapter=1;chapter<=13;chapter++){
  const n=String(chapter).padStart(2,'0'),id=slot+'-'+n;
  if(pick&&!pick.includes(id))continue;
  const file=['start','step-00','seed'].map(tag=>join(root,slot,'chapter-'+n+'-'+tag+'.json')).find(existsSync);
  assert.ok(file,'Missing '+id);
  await loadSave(file);
  // A fresh touch profile asks how to steer before accepting flight input.
  if(await evaluate("!!document.querySelector('[data-action=tiltdrag]')")){
   await clickSelector('[data-action=tiltdrag]');
   await waitFor("!document.querySelector('[data-action=tiltdrag]')");
  }
  const start=await inspect(id);
  assert.equal(start.slot,slot,id);
  assert.equal(start.chapter,chapter,id);
  if(slot!=='classic'||chapter<5||start.mode!=='station'||start.step!=null)continue;
  await clickSelector('[data-action="dock:dispatch"]');
  await waitFor("lastPortTab==='dispatch'");
  const dispatch=await inspect(id+'-dispatch');
  if(dispatch.action==='acceptstory'){
   await clickSelector('.port-order [data-action="acceptstory"]');
   const next=await inspect(id+'-next');
   assert.ok(next.tab!=='dispatch'||next.action!=='acceptstory'||next.mode!=='station',id+' did not respond');
   if(next.action==='launch'&&next.tab==='dispatch'){
    const charge=await evaluate('p.credits');
    await loadSave(await evaluate('JSON.parse(localStorage.getItem(slotKey(p.slot)))'));
    assert.equal(await evaluate('p.credits'),charge);
    assert.ok(await evaluate('!!plottedInvitation()'),id+' course lost on reload');
    await inspect(id+'-resume');
   }
  }
 }
}
