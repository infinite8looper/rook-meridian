// A clean, muted profile with the same visible controls for mouse and touch.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

export async function reviewControls({build,out,port},check){
await mkdir(out,{recursive:true});
const server=await startServer(path.resolve(build),port);
let chrome;
try{
 chrome=await startChrome(server.port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 for(const [width,height] of [[1366,768],[390,844]]){
  const tab=await Tab.open(chrome.endpoint,30000),ev=s=>tab.evaluate(s);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390});
  if(width===390)await tab.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  const home=async()=>tab.waitFor("document.readyState==='complete'&&typeof mode!=='undefined'&&mode==='home'",20000);
  await tab.send('Page.navigate',{url:server.url});await home();
  const click=async key=>{
   const point=await ev(`(async()=>{
    const until=performance.now()+3000;
    while(performance.now()<until){
     await new Promise(resolve=>requestAnimationFrame(resolve));
     const button=[...document.querySelectorAll('[data-action="${key}"]')].find(b=>b.getClientRects().length);
     if(!button||button.disabled)continue;
     button.scrollIntoView({block:'center',behavior:'instant'});
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const r=button.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
     if(button.contains(document.elementFromPoint(x,y)))return [x,y];
    }
   })()`);
   if(!point)await shot('unreachable-'+key.replace(':','-'));
   assert.ok(point,width+' '+key);
   const [x,y]=point;
   if(width===390){
    await tab.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await tab.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else await tab.clickAt(x,y);
  };
  const shot=async name=>{
   await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
   const frame=await tab.send('Page.captureScreenshot',{format:'png'});
   await writeFile(path.join(out,width+'-'+name+'.png'),Buffer.from(frame.data,'base64'));
  };
  try{await check({width,tab,ev,click,shot,home})}
  finally{await tab.close()}
 }
}finally{await chrome?.close();await server.close()}
}
