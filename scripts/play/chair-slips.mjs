// CHAIR_PILOT points to receiving.json from spare-chair.mjs. Run with
// ROOK_PHONE=1 ROOK_TOUCH=1 TAP=1 --width 667 --height 275.
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';

export default async function review(play){
 const read=play.evaluate,press=paperControl(play);
 const {credits}=await play.loadSave(process.env.CHAIR_PILOT);
 async function check(stage,n){
  const result=await read(`[...document.querySelectorAll('.chair-slip button')].map(b=>{
   const r=b.getBoundingClientRect(),x=r.left+r.width/2;
   return [b.innerText,r.height,[r.top+1,r.bottom-1].every(y=>b.contains(document.elementFromPoint(x,y)))];
  })`);
  await play.shot(stage);
  assert.equal(result.length,n);
  assert.ok(result.every(([,h,clear])=>h>=44&&clear),JSON.stringify(result));
  return result;
 }
 const count=await read('p.chairRun.scan');
 const names=await check('receiving',3);
 const units=names.map(([text])=>{
  const [trays,loose]=text.match(/\d+/g).map(Number);
  return trays*12+loose;
 });
 assert.equal(units.filter(n=>n===count).length,1);
 await press('chair:slip'+units.find(n=>n!==count));
 await check('try-again',3);
 assert.equal(await read('p.credits'),credits);
 await press('chair:slip'+count);
 await check('decision',2);
 await press('chair:home');
 assert.equal(await read('p.credits'),credits+1000);
 assert.equal(await read('p.chairRun.choice'),'home');
 play.assertNoErrors();
}
