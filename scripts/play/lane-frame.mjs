// Photograph the live relay with a stationary pilot in the Hearth system.
import {parseArgs} from 'node:util';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const {values:{build,out}}=parseArgs({options:{build:{type:'string',default:'dist'},out:{type:'string',default:'dist/review/lane-frame'}}});
await mkdir(out,{recursive:true});
const server=await startServer(path.resolve(build),35979);
let chrome;
try{
 chrome=await startChrome(server.port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 const tab=await Tab.open(chrome.endpoint,30000),ev=s=>tab.evaluate(s);
 await tab.send('Page.enable');
 await tab.send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
 await tab.send('Page.navigate',{url:server.url});
 await tab.waitFor("document.readyState==='complete'&&typeof mode!=='undefined'&&mode==='home'",20000);
 await ev(`p=newPilot('classic');p.mission=null;spawnLocal();enterFlight();
  window.relay=world.find(e=>e.kind==='lane'&&!twinLaneRelay(e)&&e.gridIndex===0);
  flight.throttle=flight.speed=0;flight.vel=[0,0,0];flight.view='chase';focusId=relay.id;`);
 for(const [name,x,y,z] of [['approach',0,.35,-5.3],['service',3,.55,-2.2],['outbound',-2.4,.3,3.5],['offline',-2.4,.3,3.5]]){
  await ev(`(()=>{
   relay.convoyJammed=${name==='offline'};
   flight.pos=mountToWorld([${x},${y},${z}],relay.pos,V.basis(relay.yaw,relay.pitch,relay.roll),relay.scale);
   const axis=V.unit(V.sub(relay.pos,flight.pos));
   flight.yaw=Math.atan2(axis[0],axis[2]);flight.pitch=Math.asin(axis[1])-.09;
   flight.direction=V.basis(flight.yaw,flight.pitch);
   return 1;
  })()`);
  const time=await ev("simTime");
  await tab.waitFor('simTime>'+ (time+1.6),12000);
  assert.equal(await ev('!!laneOffline(relay)'),name==='offline');
  assert.ok(await ev("mode==='flight'&&target()===relay"));
  const shot=await tab.send('Page.captureScreenshot',{format:'png'});
  await writeFile(path.join(out,name+'.png'),Buffer.from(shot.data,'base64'));
  console.log(name,await ev('[relay.name,relay.scale,Math.round(dist(flight.pos,relay.pos))]'));
 }
}finally{await chrome?.close();await server.close()}
