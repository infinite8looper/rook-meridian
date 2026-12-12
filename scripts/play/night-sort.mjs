// Replay an earned buoy checkpoint with real taps. Stage only the observer
// after checking the receiver. The tender follows its own clock and berth.
import {parseArgs} from 'node:util';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const {values:{build,out,from}}=parseArgs({options:{from:{type:'string'},build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/night-sort'}}});
const pilot=from&&JSON.parse(await readFile(from,'utf8')).pilot;
assert.ok(pilot?.slot==='classic'&&pilot?.mission?.fieldSurvey?.readings.source&&pilot.mission.fieldSurvey.post&&!pilot.hearthPost,'Use an unsent Hearth weather archive from the buoy');
await mkdir(out,{recursive:true});
const server=await startServer(path.resolve(build),35996);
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
    const button=[...document.querySelectorAll('[data-action="${key}"]')].find(b=>b.getClientRects().length);if(!button||button.disabled)return;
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
  const shot=async name=>{
   await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
   const frame=await tab.send('Page.captureScreenshot',{format:'png'});
   await writeFile(path.join(out,width+'-'+name+'.png'),Buffer.from(frame.data,'base64'));
  };
  await ev(`localStorage.setItem(slotKey('classic'),${JSON.stringify(JSON.stringify(pilot))})`);
  await click('campaigns');await click('slot:classic');
  await tab.waitFor("mode==='flight'&&!!hearthPacket()",12000);
  const nav=async()=>{await click('console:Helm');await click('console:Nav')};
  await nav();await click('console:Receiver');await shot('receiver');
  await click('post:track');
  assert.ok(await ev('target()?.hearthPacket'));
  await nav();await click('flightcmd:KeyP');
  await tab.waitFor("radio?.speaker?.includes('Ira Noll')",3500);
  await click('console:Receiver');await click('post:send');
  await tab.waitFor("p.hearthPost?.early",3000);
  await click('console:close');
  console.log(width,'forecast sent');
  const observe=async (position,offset)=>ev(`(()=>{
    const frame=berthFrame(laneRoutePort('Manhattan'));
    flight.pos=mountToWorld([${position}],frame.mouth,frame.basis,1);
    const view=V.unit(V.sub(mountToWorld([0,0,${offset}],frame.mouth,frame.basis,1),flight.pos));
    flight.yaw=Math.atan2(view[0],view[2]);flight.pitch=Math.asin(view[1])-.065;
    flight.roll=flight.speed=flight.throttle=0;flight.direction=V.basis(flight.yaw,flight.pitch);
  })()`);
  // Keep both ends of the approach in the narrow portrait field of view.
  await observe(width===390?[-243,85,158]:[-175,68,210],width===390?58:105);
  await tab.waitFor("hearthPacket()?.npcPort?.phase==='approach'",60000);
  await shot('approach');
  await tab.waitFor("hearthPacket()?.npcPort?.age>hearthPacket()?.npcPort?.duration*.64",10000);
  await shot('inbound');
  await tab.waitFor('p.hearthPost.arrived&&!hearthPacket()',24000);
  await tab.waitFor("document.querySelector('.deck-notice')?.textContent.includes('Night Sort has landed')",4000);
  assert.ok(await ev(`document.querySelector('.deck-notice').getBoundingClientRect().bottom <
   document.querySelector('.deck-center .console-open').getBoundingClientRect().top`),'Controls cover the landing notice');
  await shot('landed');
  assert.ok(await ev("step().fieldHandoff&&p.credits==="+pilot.credits));
  await observe([43,11,115],0);await shot('rim');
  await observe([-51,16,-116],0);await shot('reverse');
  await tab.close();
  console.log(width,'landed with archive still unpaid');
 }
}finally{await chrome?.close();await server.close()}
