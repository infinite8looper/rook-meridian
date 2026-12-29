// Use play-driver with ROOK_ORDERS set to the output of order-checkpoints.
// Each restore goes through the normal campaign menu in a temporary profile.
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {join} from 'node:path';

export const name='order-review';
export default async function({loadSave,evaluate,shot,clickSelector,waitFor,wait,note}){
 const root=process.env.ROOK_ORDERS,prefix=process.env.ORDER_PREFIX||'';
 const touch=process.env.ROOK_TOUCH==='1';
 assert.ok(root,'Set ROOK_ORDERS to the walkthrough checkpoint directory');
 const files=readdirSync(root).filter(f=>/^(classic|register)-\d\d-\d\d\.json$/.test(f)&&f.startsWith(prefix)).sort();
 assert.ok(files.length,'No matching order checkpoints');
 const faults=[];
 for(const file of files){
  const id=file.slice(0,-5),[slot,chapter,order]=id.split('-');
  try{
   await loadSave(join(root,file),touch);
   if(await evaluate("!!document.querySelector('[data-action=tiltdrag]')?.getClientRects().length")){
    await clickSelector('[data-action=tiltdrag]',touch);
    await waitFor("!document.querySelector('[data-action=tiltdrag]')");
   }
   await wait(520);
   const view=await evaluate(`(()=>{
    const goal=mode==='flight'?ui.orderPlate:ui.querySelector('.port-order');
    const r=goal?.getBoundingClientRect();
    const bar=ui.querySelector('.flight-strip'),rect=bar?.getBoundingClientRect();
    const instruments=mode==='flight'&&!!(rect?.width&&rect.height&&rect.left>=0&&rect.top>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight&&
     getComputedStyle(bar).visibility==='visible'&&[...bar.querySelectorAll('b')].filter(b=>b.innerText.trim()).length===4);
    return {slot:p.slot,chapter:p.chapter+1,order:p.mission?.step,mode,source:p.mission?.source,
     instruments,device:mode==='flight'?taskInput():null,cap:goal?.parts?.cap?.textContent,
     text:step()?.text,visible:goal?.innerText?.trim(),bad:/\\b(NaN|undefined)\\b/.test(ui.innerText),
     overflow:document.documentElement.scrollWidth>innerWidth+2,
     clipped:!!(r?.width&&r.height&&(r.x< -2||r.right>innerWidth+2||r.bottom>innerHeight+2))};
   })()`);
   note(id+' '+JSON.stringify(view));
   await shot(id);
   assert.equal(view.slot,slot,'wrong slot');
   assert.ok(!view.bad&&!view.overflow&&!view.clipped,'inspect layout');
   if(view.mode==='flight'){
    assert.ok(view.instruments,'missing flight instruments');
    if(touch){
     assert.equal(view.device,'touch');
     assert.ok(!view.cap||['TAP','HOLD'].includes(view.cap),'keyboard cue on touch screen');
    }
   }
   assert.ok(['flight','station','cine'].includes(view.mode),'failed restore in '+view.mode);
   assert.equal(view.chapter,+chapter,'wrong chapter');
   assert.equal(view.source,'story','lost contract');
   assert.equal(view.order,+order,'unexpected step '+view.order);
   assert.ok(view.text?.trim(),'no order');
  }catch(e){
   faults.push(id+' '+e.message);
   note('Review '+faults.at(-1));
  }
 }
 assert.deepEqual(faults,[]);
}
