// A pilot already at Slate can make a real claim from Continue. An earlier
// checkpoint supplies only the evidence. The second desk is always staged.
import assert from 'node:assert/strict';
import {parseArgs} from 'node:util';
import {readFile,writeFile} from 'node:fs/promises';
import {reviewControls} from './control-review.mjs';

const {values:{build,out,from}}=parseArgs({options:{build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/fenn-claim'},from:{type:'string'}}});
const pilot=from&&JSON.parse(await readFile(from,'utf8')).pilot;
const slate=pilot?.chapter>=2&&pilot.port==='Battleship Platte'&&!pilot.fennClaim;
if(from)assert.ok(pilot?.slot==='classic'&&pilot.fennTestimony&&(slate||pilot.fennStop&&!pilot.fennClaim),'Use a save after Fenn’s release and before his claim');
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
  await shot(name);
  if(!fits)console.log(await ev("({tab:lastPortTab,port:p.port,chapter:p.chapter,claim:fennClaimAvailable(),page})"));
  assert.ok(fits,'overflow or missing '+name+' at '+width);
 };
 if(slate){
  await ev(`localStorage.setItem(slotKey('classic'),${JSON.stringify(JSON.stringify(pilot))})`);
  await resume();
  await click('dock:concourse');
  await frame('slate','[data-action="fenn:story"]');
 }else{
  const stop=pilot?.fennStop??{reader:'Ward',pieces:20,held:58,hull:47,camera:true};
  await ev(`p=newPilot('classic');Object.assign(p,{chapter:2,rank:4,port:'Battleship Platte',fennTestimony:true,fennStop:${JSON.stringify(stop)},concordClearance:true});spawnLocal();stationPage('concourse');save()`);
 }
 await act('story');await act('open');await act('bond');await act('pod');await act('send');
 await frame('correction','.fenn-claim');
 assert.ok(await ev("!!p.fennClaim.error&&!p.fennClaim.sent"));
 await resume();await click('dock:news');await click('readnews:fenn');
 assert.ok(await ev("p.fennClaim.bond&&p.fennClaim.pod"));
 await act('pod');await act('drive');await act('send');
 assert.ok(await ev('p.fennClaim.sent'));
 await frame('reply','.port-news article aside');
 if(slate){
  const saved=JSON.parse(await ev("localStorage.getItem(slotKey('classic'))"));
  assert.ok(saved.fennClaim.sent&&saved.port===pilot.port&&saved.chapter===pilot.chapter);
  await writeFile(out+'/'+width+'-signed.json',JSON.stringify({format:'rook-meridian-pilot-3',pilot:saved}));
 }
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
