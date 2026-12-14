// Start with the return.json saved by third-lamp.mjs. Read both physical
// strips in the UI, then inspect both castings using separate pilot copies.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import {paperControl} from './kez-ticket.mjs';
import {writeFlightReview} from './flight-review.mjs';

export default async function review(play){
 const read=play.evaluate,press=paperControl(play),frames=[];
 const saved=()=>read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
 async function desk(pilot){
  await play.loadSave(pilot);
  if(await read("lastPortTab!=='bar'"))await press('dock:bar');
  await play.waitFor("!!document.querySelector('.lamp-office')");
 }
 async function capture(label,note,selector='.lamp-office',checkpoint=false){
  const el='document.querySelector('+JSON.stringify(selector)+')';
  await read(el+'.scrollIntoView({block:"center",behavior:"instant"});true');
  await play.wait(230);
  assert.ok(await read(el+'.getBoundingClientRect().right<=innerWidth+1'),label);
  const file=await play.shot(label);
  frames.push({label,note,file});
  if(checkpoint)await writeFile(file.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:await saved()}));
 }
 await desk(process.env.AMBER_PILOT);
 const before=await read('p.credits'),act=k=>press('lamplog:'+k);
 const marks=await read("Array.from(document.querySelectorAll('.lamp-tape'),t=>[...t.children].slice(1).map(e=>e.innerText.toLowerCase()))");
 assert.equal(marks[0][2],marks[1][2]);
 const pattern=marks[0].slice(0,3).concat(marks[1].slice(3));
 assert.ok(pattern.length===5&&pattern.every(k=>['long','short'].includes(k)));
 await capture('strips','The central mark survives on both records.');
 await act('unlock');assert.equal(await read('p.thirdLamp.miss'),'escort');
 for(let i=0;i<3;i++)if(pattern[i]==='long')await act('key'+i);
 if(!pattern.slice(3).includes('long'))await act('key3');
 await act('unlock');assert.equal(await read('p.thirdLamp.miss'),'tender');
 await capture('tail','The escort agrees. The final pair still needs work.');
 const partial=await saved();await desk(partial);
 for(let i=3;i<5;i++){
  if((await read("document.querySelectorAll('.lamp-rockers button')["+i+"].getAttribute('aria-pressed')==='true'"))!==(pattern[i]==='long'))await act('key'+i);
 }
 await act('play');await play.waitFor("!!document.querySelector('.lamp-rockers .lit')");
 await capture('playback','The five keys light in sequence as the call sounds.');
 await act('unlock');
 const open=await saved();assert.ok(open.thirdLamp.open);assert.equal(open.credits,before);
 await capture('record','The archive has one piece of brass. Neri leaves the decision to Rook.','.lamp-office',true);
 for(const choice of ['names','bell']){
  await desk(open);await act(choice);
  const receipt=await saved();assert.equal(receipt.credits,before+6400);
  assert.equal(receipt.thirdLamp.ending,choice);
  await desk(receipt);await capture(choice+'-reply','Neri’s reply.','.lamp-office',true);
  await act('proof');await play.waitFor("page==='notebook'&&counter.view?.key?.startsWith('grebe-foundry-')");
  await play.wait(300);
  await capture(choice,choice==='bell'?'Grebe’s call is cast into the skirt.':'Ise and Tam on the same plate.','#modelbox');
  await act('play');await play.waitFor("!!document.querySelector('.lamp-rockers .lit')");
  if(choice==='bell')assert.ok(await read('Number.isFinite(counter.view.hammer.strike)&&counter.view.orbitEnvelope.some(s=>s.low< -1)'));
  await press('back');await play.waitFor("lastPortTab==='bar'&&mode==='station'");
  assert.equal(await read('p.credits'),before+6400);
 }
 play.assertNoErrors();
 writeFlightReview(path.dirname(frames[0].file),frames,'The third lamp',[
  {title:'Two castings from one piece of brass',referenceLabel:'names',label:'bell'},
  {title:'Setting the watch key',referenceLabel:'strips',label:'playback'}
 ]);
}
