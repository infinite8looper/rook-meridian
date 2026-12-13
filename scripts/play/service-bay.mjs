// Compare workshop screens with an earned docked save. The isolated profile
// reloads the same save for each layout and never overwrites the input file.
import {parseArgs} from 'node:util';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const {values:{build,out,from}}=parseArgs({options:{from:{type:'string'},build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/service-bay'}}});
const {pilot}=JSON.parse(await readFile(from,'utf8'));
assert.ok(pilot.port&&pilot.slot==='classic');
await mkdir(out,{recursive:true});
const server=await startServer(path.resolve(build),35994);
let chrome;
try{
 chrome=await startChrome(server.port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 for(const [width,height] of [[1440,900],[390,844],[320,690]]){
  const tab=await Tab.open(chrome.endpoint,30000),ev=s=>tab.evaluate(s);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
  if(width<500)await tab.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await tab.send('Page.navigate',{url:server.url});
  await tab.waitFor("document.readyState==='complete'&&typeof mode!=='undefined'&&mode==='home'",20000);
  await ev(`localStorage.setItem(slotKey('classic'),${JSON.stringify(JSON.stringify(pilot))})`);
  const click=async key=>{
   const pos=await ev(`(async()=>{
    const el=document.querySelector('[data-action="${key}"]');
    if(!el||el.disabled)return;
    el.scrollIntoView({block:'nearest',behavior:'instant'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    if(el.contains(document.elementFromPoint(x,y)))return [x,y];
   })()`);
   assert.ok(pos,width+' '+key);
   const [x,y]=pos;
   if(width>=500)await tab.clickAt(x,y);
   else{
    await tab.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await tab.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
  };
  const shot=async name=>{
   await tab.frames(4);
   const frame=await tab.send('Page.captureScreenshot',{format:'png'});
   await writeFile(path.join(out,width+'-'+name+'.png'),Buffer.from(frame.data,'base64'));
   assert.ok(await ev("[...document.querySelectorAll('.bay-work')].every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1)"),'overflow '+width);
  };
  await click('campaigns');await click('slot:classic');await click('service');
  await tab.waitFor("!!document.querySelector('.bay-work')",5000);
  await ev('document.fonts.ready.then(()=>true)');
  await shot('arrival');
  const [fee,one,room]=await ev("[supplies().repair[1],repairSupplyPrice.bats,repairSupplyOffer('bats').count]");
  if(fee>0&&pilot.credits>=fee){
   await click('supply:repair');
   assert.ok(await ev("p.hull===maxHull()&&projectorIntegrity()===1&&p.credits==="+(pilot.credits-fee)));
  }
  if(room>1&&pilot.credits>=one+fee){
   await click('onesupply:bats');
   assert.deepEqual(await ev('[p.credits,p.bats]'),[pilot.credits-fee-one,pilot.bats+1]);
   await shot('reserve');
   await click('sellsupply:bats');
   assert.deepEqual(await ev('[p.credits,p.bats]'),[pilot.credits-fee,pilot.bats]);
  }
  await click('armtab:guns');
  assert.ok(await ev("armTab==='guns'&&lastPortTab==='outfit'"));
  console.log(width,pilot.port,{fee,room});
 }
}finally{await chrome?.close();await server.close()}
