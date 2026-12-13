// Run against a private build with the same manifest used by review-starts.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

export default async function checkStarts(play){
 const read=play.evaluate;
 const manifest=JSON.parse(await readFile(process.env.REVIEW_MANIFEST,'utf8'));
 const realSlots="['classic','free','register'].map(slot=>localStorage.getItem(slotKey(slot)))";
 const before=await read(realSlots);
 const version=await read("document.querySelector('script[src*=\"rook-meridian.js?v=\"]').src.split('?v=')[1]");
 assert.match(version,/^[a-f0-9]{16}$/);
 for(const [index,{id,file,action}] of manifest.entries()){
  const {pilot}=JSON.parse(await readFile(file,'utf8'));
  const search=new URLSearchParams({review:String(index)});
  if(id)search.set('start',id);
  await read("location.assign('/review-starts.html?"+search+"');true");
  await play.wait(1250);
  await play.waitFor("!!document.querySelector('#rehearse[open] button')");
  assert.ok(await read(`document.querySelector('#rehearse small').textContent.includes('${version}')`));
  const selector='#rehearse nav button:nth-child('+(index+1)+')';
  assert.equal(await read("document.querySelectorAll('#rehearse button').length"),manifest.length);
  if(id)assert.ok(await read("document.querySelector('"+selector+"').matches('[aria-current]')"),id);
  assert.deepEqual(await read(realSlots),[null,null,null]);
  if(!index)await play.shot('starts');
  await play.clickSelector(selector);
  await play.wait(1100);
  assert.deepEqual(await read('[p.slot,p.system,p.port,p.hullRegistry]'),[pilot.slot,pilot.system,pilot.port??null,pilot.hullRegistry??null]);
  if(action==='dock:bar')assert.ok(await read("mode==='station'&&lastPortTab==='bar'"));
  await play.shot('start-'+(id||index+1));
 }
 await read("location.assign('/');true");await play.wait(1700);
 assert.deepEqual(await read(realSlots),before);
 play.assertNoErrors();
}
