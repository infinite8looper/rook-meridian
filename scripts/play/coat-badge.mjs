// Try an earned badge.json before departure and the two lining.json
// checkpoints after visiting Jen. Older pilots have no badge entry yet.
import assert from 'node:assert/strict';

export default async function badge(play){
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(330)};
 await play.loadSave(process.env.AMBER_PILOT);
 const before=await read('[coatState(),p.credits,p.log,p.rep]');
 const [strip]=before;
 if(!strip.done){
  if(!await read("lastPortTab==='bar'"))await click('dock:bar');
  await click('coat:inspect');
 }else{
  await click('log');await click('notebook');await click('bookgroup:artifact');
  const i=await read("notebookRows.findIndex(([,e])=>e.id==='veil-badge')");
  assert.ok(i>=0);await click('bookentry:'+i);
 }
 await play.waitFor("counter.view?.key?.startsWith('veil-badge-')");
 assert.equal(await read('counter.spin'),false);
 assert.equal(await read('!!document.querySelector(".veil-strips")'),strip.seconds>=10);
 assert.equal(await read("ui.innerText.includes('Two bites')"),strip.side==='outside');
 await play.wait(600);await play.shot('face');
 const bounds=await read(`(()=>{
  const points=counter.view.mesh.p;
  const box=[1,1,0,0];
  for(let j=0;j<points.length;j+=3){
   const q=modelRenderer.project(points.slice(j,j+3));
   box[0]=Math.min(box[0],q.x);box[1]=Math.min(box[1],q.y);
   box[2]=Math.max(box[2],q.x);box[3]=Math.max(box[3],q.y);
  }
  return box;
 })()`);
 play.note('badge bounds '+JSON.stringify(bounds));
 assert.ok(bounds.every(n=>n>0&&n<1));
 await click('orbit:left');await click('orbit:in');await play.shot('close');
 for(let j=0;j<9;j++)await click('orbit:left');
 await play.shot('spring');
 if(!strip.done){
  await click('back');
  assert.ok(await read("mode==='station'&&lastPortTab==='bar'&&!!residentVisit().selected"));
 }
 assert.deepEqual(await read('[coatState(),p.credits,p.log,p.rep]'),before);
 play.assertNoErrors();
}
