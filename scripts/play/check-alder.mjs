// Exercise the local review with full-resolution frames from both renderers.
import assert from 'node:assert/strict';
export default async function checkAlder(play){
 const url=new URL(process.env.ALDER_REVIEW);
 assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
 const read=play.evaluate;
 await read('location.assign('+JSON.stringify(url.href)+');true');
 await play.wait(650);
 await play.waitFor("!!document.querySelector('#divider')");
 const shots=await read("Array.from(document.querySelectorAll('[data-view]'),b=>b.dataset.view)");
 if(process.env.FREIGHT_HOME){
  assert.equal(shots.length,13);
  assert.ok(shots.includes('sunward')&&shots.includes('glass')&&!shots.includes('drives'));
 }else assert.equal(shots.length,16);
 for(const key of shots){
  await play.clickSelector('[data-view="'+key+'"]');
  const event=['signal','release','stream','fade'].includes(key);
  await play.waitFor('document.querySelector("#right").src.endsWith("'+(event?3:1)+'-'+key+'.png")');
  await play.waitFor("Array.from(document.images).every(img=>img.hidden||img.complete&&img.naturalWidth===1600&&img.naturalHeight===1000)");
  assert.equal(await read("document.querySelector('#divider').hidden"),event);
  assert.ok(await read("document.documentElement.scrollWidth<=innerWidth"));
  if(!event&&await read("matchMedia('(orientation:landscape) and (max-height:500px)').matches")){
   assert.ok(await read("['main','#divider'].every(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})"));
  }
  if(['wheelhouse','latches','stream'].includes(key))await play.shot(key);
  if(key==='wheelhouse'){
   await play.clickSelector('input');
   assert.ok(await read('document.querySelector("input").value!=="38"'));
   await play.clickSelector('#fallback');
   await play.waitFor("document.querySelector('#left').src.endsWith('2-wheelhouse.png')");
  }
 }
 play.assertNoErrors();
}
