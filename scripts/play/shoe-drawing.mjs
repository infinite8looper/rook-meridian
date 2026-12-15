// Use a real canteen course.json. HEARTH_FIXTURE only stages the desk
// interaction in this isolated browser. Never export it as a flown pilot.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function drawing(play){
 const read=play.evaluate,press=paperControl(play),fixture=process.env.HEARTH_FIXTURE;
 const {pilot}=JSON.parse(await readFile(process.env.AMBER_PILOT,'utf8'));
 if(fixture){
  assert.ok(['queue','home'].includes(fixture));
  play.note('STAGED Hearth counter · '+fixture);
  Object.assign(pilot,{mission:null,port:'Manhattan',system:'New York',chapter:3,loc:null,route:null});
  if(fixture==='queue')delete pilot.weighHouse;
 }
 const fromBook=async()=>{
  await press('log');await press('notebook');await press('bookgroup:artifact');
  const i=await read("notebookRows.findIndex(([,e])=>e.id===shoeDrawingId)");
  assert.ok(i>=0);await press('bookentry:'+i);
 };
 const inspect=async name=>{
  await play.waitFor('viewingShoeDrawing()&&!counter.view.turn');
  await play.wait(370);await play.shot(name);
  assert.ok(await read(`(()=>{
   const box=document.querySelector('#modelbox').getBoundingClientRect();
   const b=document.querySelector('[data-action="eyelet:turn"]').getBoundingClientRect();
   const v=counter.view.mesh.p;
   let l=1,r=0,t=1,d=0;
   for(let i=0;i<v.length;i+=3){
    const {x,y}=modelRenderer.project(v.slice(i,i+3));
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);d=Math.max(d,y);
   }
   return l>0&&r<1&&t>0&&d<1&&Math.max(r-l,d-t)>.55&&box.top>=0&&box.bottom<=innerHeight&&b.width>0&&b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight;
  })()`),'Drawing or turn control clipped on '+name);
 };
 await play.loadSave(pilot);
 if(fixture){
  await press('dock:bar');await press('eyelet:open');
  assert.equal(await read('p.eyelet.answer'),fixture);
  await play.shot('reply');await press('eyelet:inspect');
 }else await fromBook();
 await inspect('front');
 assert.ok(await read("!p.eyelet.verso&&document.querySelector('#shoe-note').textContent.includes('writing on the back')"));
 await press('eyelet:turn');await play.waitFor('p.eyelet.verso===shoeEdition()');
 await inspect('back');
 const note=await read("document.querySelector('#shoe-note').textContent");
 assert.ok(note.includes(await read('shoeVerso[shoeEdition()][0]')));
 await press('eyelet:turn');await inspect('again');
 const saved=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
 assert.equal(saved.eyelet.verso,fixture||'sent');
 await play.loadSave(saved);await fromBook();await inspect('reloaded');
 assert.equal(await read("document.querySelector('#shoe-note').textContent"),note);
}
