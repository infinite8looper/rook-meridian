// Start with an earned recovery-deck.json or recovery-complete.json.
import assert from 'node:assert/strict';

export default async function returns(play){
 await play.loadSave(process.env.AMBER_PILOT);
 const read=play.evaluate;
 const reported=await read("p.chapter>=11&&p.wardRecorder==='Vigil'");
 const page=async id=>{
  const sel='#vigil-'+id;
  if(!await read("document.querySelector('"+sel+"').open")){
   await play.clickSelector(sel+' summary');
   await play.waitFor("document.querySelector('"+sel+"').open");
   await read("document.querySelector('"+sel+"').scrollIntoView({block:'center'});true");
  }
  await play.wait(320);
  const [text,visible]=await read(`(()=>{
   const item=document.querySelector('${sel}'),box=item.getBoundingClientRect();
   return [item.innerText,box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=innerHeight&&item.scrollWidth<=item.clientWidth+1];
  })()`);
  assert.ok(visible,'Clipped log page '+id);
  await play.shot(id);
  return text;
 };
 if(!reported){
  await play.shot('concourse');
  await play.clickSelector('[data-action="downriverCopy"]');
  await play.waitFor('!!document.querySelector("#vigil-evacuation[open]")');
 }else await play.clickSelector('[data-action="log"]');
 await play.waitFor('!!document.querySelector("#vigil-evacuation")');
 const names=await page('evacuation');
 for(const [i,name] of ['Dipper','Linnet','Little May'].entries()){
  const [escaped,lost]=await read(`[p.downriverBoats.escaped.includes(${i}),p.downriverBoats.lost.includes(${i})]`);
  if(escaped!==lost)assert.ok(names.includes(name+' · '+(escaped?'through the gate':'lost')));
  else assert.ok(!names.includes(name));
 }
 const ticket=await read("p.plateQuestion==='ticket'");
 assert.match(await page('berth'),ticket?/shirts to wash/:/on her piano/);
 assert.match(await page('ward'),/empty saucer/);
 if(reported){
  assert.match(await page('report'),ticket?/through the laundry/:/plate into the envelope/);
  assert.ok(await read("!!document.querySelector('#greyfin-letter')"));
 }else{
  assert.ok(await read("!document.querySelector('#vigil-report,#greyfin-letter')"));
  await play.tap('Escape');
  await play.waitFor("mode==='station'&&lastPortTab==='concourse'");
  await play.clickSelector('[data-action="dock:president"]');
  await play.waitFor("lastPortTab==='president'&&presidentialRoom()==='report'");
  assert.equal(await read("rescueLine('report')"),'hand');
 }
 play.assertNoErrors();
}
