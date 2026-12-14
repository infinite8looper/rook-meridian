// Run from the earned folio-choose.json with no evidence selected.
import assert from 'node:assert/strict';

export default async function inspectBench(play){
 const read=play.evaluate,click=action=>play.clickSelector('[data-action="'+action+'"]');
 const fits=async()=>assert.ok(await read(`(()=>{
  const box=ui.querySelector('.lab-evidence').getBoundingClientRect();
  return box.left>=0&&box.top>=0&&box.right<=innerWidth+1&&
   [...ui.querySelectorAll('.actions button,.lab-evidence button')].every(button=>{
    const r=button.getBoundingClientRect();
    return r.bottom<=innerHeight+1&&button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
   });
 })()`),'Bench or controls off screen');
 for(const source of ['print','tape']){
  await play.loadSave(process.env.AMBER_PILOT);
  await click('dock:lair');
  assert.equal(await read("lairLine('lab')"),'choose');
  await click('lair:'+source);
  await click('lair:next');
  await play.wait(700);
  await play.shot(source);
  await fits();
  const tape=source==='tape';
  await click(tape?'lair:cue0':'lair:turn');
  await play.wait(510);
  await click('lair:file');
  await play.shot(source+'-hint');
  assert.ok(await read("!p.folioStudy"));
  await click(tape?'lair:cue1':'lair:turn');
  await play.wait(700);
  await play.shot(source+'-ready');
  await fits();
  if(tape){
   assert.ok(await read("ui.textContent.includes('six occupied beds')"));
   if(!await read("matchMedia('(prefers-reduced-motion: reduce)').matches")){
    await play.waitFor("parseFloat(ui.querySelector('.ward-playhead').style.left)>2",4000);
    play.note('Ward play head '+await read("ui.querySelector('.ward-playhead').style.left"));
   }
  }
  await click('lair:file');
  assert.ok(await read("p.folioStudy.source===p.lairReading&&!p.folioStudy.guided&&p.cellCustody==='Senet'"));
  if(tape){
   await play.wait(1800);
   await click('lair:listen');
   assert.equal(await read("lairLine('lab')"),'answer');
  }
  await click('lair:next');
  assert.equal(await read("lairLine('lab')"),'sound');
  await click('lair:sound');
  await play.wait(1100);
  await play.shot(source+'-reader');
 }
 play.assertNoErrors();
}
