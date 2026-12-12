// Stage the two ports for an isolated desk review. With --from, reuse the
// actual detention evidence but still stage the later chapter and docking.
import assert from 'node:assert/strict';
import {parseArgs} from 'node:util';
import {readFile} from 'node:fs/promises';
import {reviewControls} from './control-review.mjs';

const {values:{build,out,from}}=parseArgs({options:{build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/fenn-claim'},from:{type:'string'}}});
const pilot=from&&JSON.parse(await readFile(from,'utf8')).pilot;
if(from)assert.ok(pilot?.slot==='classic'&&pilot.fennTestimony&&pilot.fennStop,'Use a save after Fenn’s release');
await reviewControls({build,out,port:36006},async({width,tab,ev,click,shot,home})=>{
 const decision=width===390?'appeal':'print';
 const act=action=>click('fenn:'+action);
 const resume=async()=>{
  await tab.send('Page.reload',{ignoreCache:true});await home();
  await click('campaigns');await click('slot:classic');
  await tab.waitFor("mode==='station'",12000);
 };
 const frame=async (name,selector)=>{
  const fits=await ev(`(()=>{
   const el=document.querySelector('${selector}');
   if(!el)return false;
   el.scrollIntoView({block:'center',behavior:'instant'});
   const r=el.getBoundingClientRect();
   return r.left>=-1&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1;
  })()`);
  assert.ok(fits,'overflow or missing '+name+' at '+width);await shot(name);
 };
 const stop=pilot?.fennStop??{reader:'Ward',pieces:20,held:58,hull:47,camera:true};
 await ev(`p=newPilot('classic');Object.assign(p,{chapter:2,rank:4,port:'Battleship Platte',fennTestimony:true,fennStop:${JSON.stringify(stop)},concordClearance:true});spawnLocal();stationPage('concourse');save()`);
 await act('story');await act('open');await act('bond');await act('pod');await act('send');
 await frame('correction','.fenn-claim');
 assert.ok(await ev("!!p.fennClaim.error&&!p.fennClaim.sent"));
 await resume();await click('dock:news');await click('readnews:fenn');
 assert.ok(await ev("p.fennClaim.bond&&p.fennClaim.pod"));
 await act('pod');await act('drive');await act('send');
 assert.ok(await ev('p.fennClaim.sent'));
 await frame('reply','.port-news article aside');
 await ev("p.system='Colorado';p.port='Pueblo Station';spawnLocal();stationPage('concourse');save()");
 await click('dock:bar');await act('meet');
 await frame('choice','.fenn-counter');
 await act(decision);await frame(decision,'.fenn-counter');await act('keep');
 await resume();await click('dock:news');
 assert.equal(await ev("!!document.querySelector('[data-action=\"readnews:tow\"]')"),decision==='print');
 if(decision==='print'){
  await click('readnews:tow');await click('clipnews:tow');await frame('story','.port-news article');
  assert.ok(await ev("clippingArchive().includes('yard at Verdant Reach')"));
 }
 assert.equal(await ev('p.fennClaim.decision'),decision);
 console.log(width,decision,'saved');
});
