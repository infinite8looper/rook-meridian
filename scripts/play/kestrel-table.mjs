// Stage the patrol return and later reply. Fly both errands with the real
// launch and dock controls, advancing simulation time between inputs.
import {parseArgs} from 'node:util';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const {values:{build,out,from}}=parseArgs({options:{from:{type:'string'},build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/kestrel-table'}}});
const pilot=from&&JSON.parse(await readFile(from,'utf8')).pilot;
if(from)assert.ok(pilot?.slot==='classic'&&pilot.homewardRecorded&&pilot.port==='Pittsburgh'&&pilot.chapter===1&&!pilot.kestrelTable,'Choose a Foundry save before accepting the letter');
await mkdir(out,{recursive:true});
const server=await startServer(path.resolve(build),35992);
let chrome;
try{
 chrome=await startChrome(server.port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 for(const [width,height,delivery] of [[1366,768,'table'],[390,844,'ward']]){
  const tab=await Tab.open(chrome.endpoint,30000),ev=s=>tab.evaluate(s);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390});
  if(width===390)await tab.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  const home=async()=>tab.waitFor("document.readyState==='complete'&&typeof mode!=='undefined'&&mode==='home'",20000);
  await tab.send('Page.navigate',{url:server.url});await home();
  const click=async key=>{
   const point=await ev(`(async()=>{
    const button=document.querySelector('[data-action="${key}"]');if(!button||button.disabled)return;
    button.scrollIntoView({block:'center',behavior:'instant'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const r=button.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    if(button.contains(document.elementFromPoint(x,y)))return [x,y];
   })()`);
   assert.ok(point,width+' '+key);
   const [x,y]=point;
   if(width===390){
    await tab.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await tab.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else await tab.clickAt(x,y);
  };
  const act=key=>click('kestrel:'+key);
  const shot=async name=>{
   const inside=await ev(`(async()=>{
    const card=document.querySelector('.kestrel-mail');
    (card.querySelector('.key-track')||card).scrollIntoView({block:'start',behavior:'instant'});
    await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return card.getBoundingClientRect().right<=innerWidth+1&&card.scrollWidth<=card.clientWidth+1;
   })()`);
   assert.ok(inside,'overflow '+width+' '+name);
   const frame=await tab.send('Page.captureScreenshot',{format:'png'});
   await writeFile(path.join(out,width+'-'+name+'.png'),Buffer.from(frame.data,'base64'));
  };
  const visit=async port=>ev(`p.port='${port}';spawnLocal();stationPage('concourse');`);
  const fly=async port=>{
   await act('plot');
   assert.equal(await ev('p.launchTarget'),port);
   await click('launch');
   await ev(`for(let i=0;i<2400&&mode!=='flight';i++){
    if(mode==='approach')approachFrame(1/30);else if(mode==='station')updatePortDeparture(1/30);
   }`);
   assert.equal(await ev("mode==='flight'&&target()?.name"),port);
   await click('huddock');
   const start=await ev('simTime');
   for(let i=0;i<75;i++){
    const [mode,at,t]=await ev(`(()=>{
     for(let j=0;j<1200;j++){
      if(mode==='flight')updateFlight(1/120);else if(mode==='approach')approachFrame(1/120);else break;
     }
     return [mode,p.port,simTime];
    })()`);
    if(mode==='station'){
     assert.equal(at,port);
     console.log(width,port,'docked in',Math.round(t-start),'simulation seconds');
     return;
    }
    assert.ok(['flight','approach'].includes(mode),mode);
   }
   throw Error('Docking timed out at '+port);
  };
  if(pilot){
   await ev(`localStorage.setItem(slotKey('classic'),${JSON.stringify(JSON.stringify(pilot))})`);
   await click('campaigns');await click('slot:classic');
  }else{
   // Accepting the convoy opens all three survey flags. A bare newPilot
   // would place Foundry in the compact legacy system near Waystation Nine.
   await ev("p=newPilot('classic');Object.assign(p,{chapter:1,mission:null,homewardRecorded:true,juniperGrid:1,slateSurvey:1,foundryReturnSurvey:1})");
   await visit('Pittsburgh');
  }
  await click('dock:bar');await shot('letter');await act('take');
  await fly('Newark Station');await click('dock:bar');
  for(const i of [0,1,2]){await act('play'+i);await act('label'+i)}
  await act('check');await shot('duplicates');
  await tab.send('Page.reload');await home();
  await click('campaigns');await click('slot:classic');await click('dock:bar');
  assert.equal(await ev("p.kestrelTable.labels.join()"),'2,2,2');
  await act('label0');await act('label1');await act('label1');await shot('sleeves');
  await act('check');await fly('Manhattan');await click('dock:bar');await shot('counter');await act(delivery);await shot('receipt');
  const saved=await ev("JSON.parse(localStorage.getItem(slotKey('classic')))");
  assert.equal(saved.kestrelTable.delivery,delivery);
  await writeFile(path.join(out,width+'-handover.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:saved}));
  await ev('p.chapter=2');await visit('Pittsburgh');await click('dock:bar');await shot('reply');await act('keep');
  assert.ok(await ev("p.kestrelTable.read&&kestrelLog().includes('Suvi Pell')"));
  console.log(width,delivery,'passed');
 }
}finally{await chrome?.close();await server.close()}
