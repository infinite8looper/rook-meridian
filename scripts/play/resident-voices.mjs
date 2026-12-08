// Stage a docked pilot and standing, then meet residents through real browser controls.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {startServer,startChrome,Tab} from '../menu-walk/browser.mjs';
import {visitWaystationCounter} from './waystation-counter.mjs';

const {values}=parseArgs({options:{build:{type:'string',default:'dist'},out:{type:'string'},room:{type:'string',default:'quiet-hollow'}}});
assert.ok(['quiet-hollow','waystation-nine'].includes(values.room),'Unknown bar');
const waystation=values.room==='waystation-nine';
values.out??='dist/review/'+values.room+'-voices';
const version=(await readFile(path.join(values.build,'index.html'),'utf8')).match(/rook-meridian\.js\?v=([a-f0-9]+)/)?.[1];
assert.ok(version,'Pass the output of scripts/build.mjs with --build');
await mkdir(values.out,{recursive:true});
const server=await startServer(path.resolve(values.build),29239);
const chrome=await startChrome(29240,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
try{
 const tab=await Tab.open(chrome.endpoint,90000);
 await tab.send('Page.enable');
 await tab.send('Page.navigate',{url:server.url});
 await tab.waitFor("typeof renderer!=='undefined'&&renderer&&mode==='home'",30000);
 async function click(action){
  const point=await tab.call(key=>{
   const element=document.querySelector('[data-action="'+key+'"]');
   if(!element||element.disabled)throw Error('Unavailable control '+key);
   element.scrollIntoView({block:'center'});
   const r=element.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
  },action);
  await tab.clickAt(...point);await tab.frames(2);
 }
 async function stage(registry){
  await tab.call(({id,waystation})=>{
   p=newPilot('free');p.hullRegistry=id;p.credits=200000;
   p.system=waystation?'New York':'Omicron Theta';p.port=waystation?'Newark Station':'Freeport 9';
   for(const person of residentRoom().people)p.rep[person.faction]=40;
   spawnLocal();prefs.voice=true;cfg();stationPage('concourse');
  },{id:registry,waystation});
  await click('dock:bar');
 }
 async function hear(name,line){
  const key=JSON.stringify(name+'\n'+line);
  await tab.waitFor('AudioDeck.recordedTime('+key+')>.04',20000);
  return tab.evaluate('({line:'+JSON.stringify(line)+',clip:VoiceBank.clips['+key+'],playhead:AudioDeck.recordedTime('+key+')})');
 }
 const report={version,speakers:{},purchases:[]};
 const castSize=waystation?14:8;
 for(let registry=1;registry<=64;registry++){
  await stage(registry);
  const occupants=await tab.evaluate(`quietOccupants().map(r=>({id:r.id,name:residentRoom().byId.get(r.id).name,
   offer:r.offer?.kind,quote:residentRoom().fixes?.[r.offer?.id]?.quote}))`);
  for(const {id,name,offer,quote} of occupants){
   const wanted=waystation?!!quote:((id==='ew0401_fix_bartender'&&offer==='bribe')||(id==='ew0401_zoners001_m'&&offer==='knowledge'));
   const purchase=wanted&&!report.purchases.some(row=>row.name===name);
   if(report.speakers[name]&&!purchase)continue;
   await click('talkresident:'+id);
   const {intro,reply}=await tab.evaluate('({intro:residentVisit().greeting,reply:residentVisit().reply})');
   const history=[await hear(name,intro||reply)];
   if(intro&&!waystation)history.push(await hear(name,reply));
   if(quote)history.push(await hear(name,quote));
   report.speakers[name]??={registry,id,history};
   if(purchase){
    if(waystation){
     await click('residentleave');
     await click('talkresident:'+id);
     history.push(await hear(name,await tab.evaluate('residentVisit().reply')));
     history.push(await hear(name,quote));
    }
    const before=await tab.evaluate('p.credits');
    await click('residentaccept:'+id);
    const line=await tab.evaluate('residentVisit().reply');
    const after=await tab.evaluate('p.credits');
    assert.ok(after<before);
    report.purchases.push({name,offer,registry,history,price:before-after,take:await hear(name,line)});
   }
   await click('residentleave');
   assert.equal(await tab.evaluate('AudioDeck.isSpeaking()'),false);
  }
  if(Object.keys(report.speakers).length===castSize&&report.purchases.length===2)break;
 }
 assert.equal(Object.keys(report.speakers).length,castSize);
 assert.deepEqual(report.purchases.map(q=>q.offer).sort(),waystation?['knowledge','knowledge']:['bribe','knowledge']);
 if(waystation)assert.deepEqual(Object.fromEntries(report.purchases.map(q=>[q.name,q.price])),{'Nico Senn':5000,'Ellis Dare':4500});
 if(waystation)report.counter=await visitWaystationCounter(tab,click,hear);
 assert.deepEqual(tab.exceptions,[]);
 await writeFile(path.join(values.out,'cast-playback.json'),JSON.stringify(report,null,2)+'\n');
 console.log(Object.keys(report.speakers).length+' residents spoke. The two paid responses matched their offers.');
}finally{await chrome.close();await server.close()}
