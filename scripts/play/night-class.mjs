// Use a pilot at the university after the evacuation or in Free Flight.
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

export default async function review(play){
 const read=play.evaluate,choice=process.env.CLASS_QUESTION||'before';
 assert.ok(['before','after'].includes(choice));
 await play.loadSave(process.env.AMBER_PILOT);
 const slot=await read('p.slot');
 const click=async key=>{
  const selector='[data-action="'+key+'"]';
  await play.waitFor('!!ui.querySelector('+JSON.stringify(selector)+')');
  await read('ui.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",behavior:"instant"});true');
  await play.wait(150);await play.clickSelector(selector);await play.wait(240);
 };
 const checkpoint=async label=>{
  const file=await play.shot(label);
  const pilot=JSON.parse(await read('localStorage.getItem(slotKey(p.slot))'));
  await writeFile(file.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const resume=async()=>{
  await click('pause');await click('home');
  if(slot!=='free')await click('campaigns');
  await click('slot:'+slot);
  await play.waitFor("residentVisit()?.selected==='denby'");
 };
 const plate=key=>click('classplate:'+key);
 if(!await read('!!p.nightClass')){
  await click('dock:bar');
  const jobs=await read('JSON.stringify(quietOccupants())');
  await play.shot('counter');await click('talkresident:denby');await play.shot('box');
  await plate('begin');await play.shot('glass');
  const initial=await read('nightClassState()');
  const toward=initial.x>0?'left':'right';
  await plate(toward);await resume();
  assert.equal(await read('nightClassState().x'),Math.sign(initial.x));
  await plate(toward);await plate(initial.y>0?'up':'down');
  await plate('early');await play.shot('first');await plate('late');await play.shot('next');
  await plate('mark'+(initial.window+1)%3);await play.shot('scratch');
  await resume();
  assert.ok(await read("nightClassState().miss==='scratch'&&nightClassState().light==='late'"));
  await plate('mark'+initial.window);await play.shot('found');await plate(choice);await checkpoint('question');
  await resume();
  assert.equal(await read('nightClassState().phase'),choice);
  assert.equal(await read('JSON.stringify(quietOccupants())'),jobs);
  await click('residentleave');await click('log');await plate('inspect');
  await play.wait(810);
  assert.ok(await read("notebookChoice===JSON.stringify(['artifact','night-plates'])"));
  await play.shot('cassette');
  if(!process.env.CLASS_FLIGHT){play.assertNoErrors();return}
  await play.tap('Escape');await play.wait(400);
  if(await read("mode==='menu'")){await play.tap('Escape');await play.wait(400)}
 }
 const go=async name=>{
  if(await read("mode==='station'"))await click('launch');
  await play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",45000);
  const id=await read('world.find(e=>e.name==='+JSON.stringify(name)+')?.id');assert.ok(id);
  await play.tap('Escape');await play.waitFor("page==='pause'");
  await click('log');await plate('locate');await play.waitFor("page==='map'");
  assert.equal(await read('chart.selected'),id);
  await play.shot('course-'+name);
  await click('lanedock:'+id);
  for(let i=0;i<85;i++){
   const state=await read("[mode,p.port,flight.auto,flight.speed,flight.hull]");
   if(state[0]==='station'){assert.equal(state[1],name);return}
   if(i%6===0)play.note(JSON.stringify(state));
   await play.wait(4000);
  }
  assert.fail('Did not arrive at '+name);
 };
 if(!await read("p.nightClass.proof")){
  const target=await read('classSources[p.nightClass.phase].port');
  if(!await read('p.port==='+JSON.stringify(target)))await go(target);
  await checkpoint('desk');
  const wrong=await read('p.nightClass.window');
  await plate('sample'+wrong);assert.ok(await read('p.nightClass.retry&&!p.nightClass.proof'));
  await play.shot('retry');
  await plate('sample'+(wrong+1)%3);assert.ok(await read('p.nightClass.proof'));
  await checkpoint('receipt');
 }
 await go('Cambridge');
 assert.ok(await read("!p.nightClass.told&&nightPlateNote().includes('landing slip')"));
 await click('dock:bar');await click('talkresident:denby');
 await checkpoint('answer');await resume();
 assert.equal(await read('nightClassState().phase'),choice==='before'?'dawn':'echo');
 await play.shot('return');play.assertNoErrors();
}
