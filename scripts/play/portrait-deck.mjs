// Place a stationary pilot in each cockpit family. Read the real transformed
// positions, then use Chrome touch input on the visible hardware.
import {parseArgs} from 'node:util';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {startServer,startChrome,Tab} from '../menu-walk/browser.mjs';
import {giveShip,placePlayer} from './staging.mjs';
const {values:{build,out,quick}}=parseArgs({options:{build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/portrait-deck'},quick:{type:'boolean'}}});
await mkdir(out,{recursive:true});
const server=await startServer(path.resolve(build),35972);
let chrome;
try{
 chrome=await startChrome(server.port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 const tab=await Tab.open(chrome.endpoint,30000),ev=code=>tab.evaluate(code),play={stage:(fn,...args)=>tab.call(fn,...args)};
 await tab.send('Page.enable');
 await tab.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 await tab.send('Page.navigate',{url:server.url});
 await tab.waitFor("document.readyState==='complete'&&typeof mode!=='undefined'&&mode==='home'",20000);
 await ev("p=newPilot('free');spawnLocal();enterFlight();flight.view='cockpit'");
 const report=[];
 for(const [width,height] of quick?[[390,844]]:[[390,844],[320,568],[768,1024],[844,390]]){
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
  for(const frame of ['courier','fighter','scout','hauler']){
   const id=await ev("U.ships.findIndex(h=>cockpitFit(h).frame==='"+frame+"')");
   await giveShip(play,id);
   await placePlayer(play,{speed:0,throttle:0,yaw:0,pitch:0});
   await tab.waitFor("ui.deck?.stage.dataset.frame==='"+frame+"'&&innerWidth==="+width+"&&ui.deck?.stage.dataset.portrait==='"+(width<height)+"'",10000);
   const layout=await ev(`(async()=>{
    await document.fonts.ready;
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const box=el=>{
     const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
     return {label:el.dataset.action||el.title,x,y,w:r.width,h:r.height,disabled:el.disabled,hit:el.contains(document.elementFromPoint(x,y))};
    };
    return {hull:ship().name,frame:ui.deck.stage.dataset.frame,
     controls:[...ui.deck.stage.querySelectorAll('button,.deck-throttle')].filter(e=>e.parentElement!==ui.deck.rail&&!e.closest('.deck-terminal,.deck-center,.deck-keys')&&e.getClientRects().length).map(box)};
   })()`);
   const name=width+'-'+frame;
   report.push({width,height,...layout});
   const shot=await tab.send('Page.captureScreenshot',{format:'png'});
   await writeFile(path.join(out,name+'.png'),Buffer.from(shot.data,'base64'));
   const sig=layout.controls.find(c=>c.label==='decklamp:signal');
   console.log(name,layout.hull,layout.controls.filter(c=>!c.hit&&!c.disabled).map(c=>c.label));
   if(width<height){
    assert.ok(sig?.hit,name+' signal not reachable');
    for(const c of layout.controls){
     if(!c.disabled)assert.ok(c.hit,name+' obscured '+c.label);
     assert.ok(Math.abs(c.x-width/2)>c.w/2+13||Math.abs(c.y-height/2)>c.h/2+13,name+' covers sight '+c.label);
    }
    const tap=async(x,y)=>{
     await tab.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     await tab.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    };
    await tab.waitFor("simTime>=(flight.signalUntil||0)",4000);
    const last=await ev("flight.signalUntil||0");
    await tap(sig.x,sig.y);
    await tab.waitFor('flight.signalUntil>'+last,3000);
    const [selector,test]={
     courier:['flightcmd:KeyG','p.hull>beforeHull'],
     fighter:['weapon:0',"!weaponEnabled('0')"],
     scout:['flightcmd:KeyO','flight.scanSwitchTime>beforeScan'],
     hauler:['flightcmd:KeyZ','flight.engineKill']
    }[frame];
    if(frame==='courier'){
     await ev("p.hull=Math.max(1,p.hull-25);p.bots=3;window.beforeHull=p.hull");
     await tab.waitFor("!ui.deck.repairs.keys[1].disabled",3000);
    }
    if(frame==='scout')await ev('window.beforeScan=flight.scanSwitchTime||0');
    const c=layout.controls.find(e=>e.label===selector);
    assert.ok(c,name+' '+selector);
    await tap(c.x,c.y);
    await tab.waitFor(test,3000);
   }
  }
 }
 await writeFile(path.join(out,'deck.json'),JSON.stringify(report,null,2));
 assert.ok(report.every(row=>row.controls.length>=5));
}finally{await chrome?.close();await server.close()}
