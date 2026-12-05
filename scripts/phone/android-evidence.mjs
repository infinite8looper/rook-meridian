/* First evidence from Chrome on the Android emulator, driven by scripts/phone/android-chrome.mjs.

   node scripts/phone/android-evidence.mjs --output <dir> [--port 8472] [--cdp 9372] [--only cold,views,touch,motion,layout]

   Writes screenshots (adb screencap: what the user sees, browser and system bars included) and
   results.json into <dir>. Every step says whether its input was a real Android touch or page
   script. The emulator runs on Mac hardware: timings are not phone timings. */
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {androidChrome} from './android-chrome.mjs';

const arg=(name,fallback)=>{const i=process.argv.indexOf(name);return i>0?process.argv[i+1]:fallback};
const output=arg('--output');if(!output)throw Error('--output <dir> is required');
const only=arg('--only','cold,views,touch,motion,layout').split(',');
const port=Number(arg('--port',8472));
await mkdir(output,{recursive:true});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const phone=await androidChrome({port,cdpPort:Number(arg('--cdp',9372))});
const resultsPath=join(output,'results.json');
const results=await readFile(resultsPath,'utf8').then(JSON.parse,()=>({}));
const shot=name=>phone.screenshot(join(output,name+'.png'));
const until=async(expression,label,tries=100)=>{
 for(let i=0;i<tries;i++){if(await phone.evaluate(expression))return;await sleep(100)}
 assert.fail('Timed out: '+label);
};
const center=selector=>phone.evaluate(`(()=>{const node=[...document.querySelectorAll(${JSON.stringify(selector)})].find(n=>n.getClientRects().length);
 if(!node)return null;const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);
 return {x,y,width:r.width,height:r.height,hit:hit===node||node.contains(hit),over:hit?(hit.dataset?.action||hit.className||hit.tagName):null}})()`);
// A real Android tap on a control, refused when something else covers it.
const tapOn=async selector=>{
 const point=await center(selector);assert.ok(point,'No visible '+selector);
 assert.ok(point.hit,selector+' is covered by '+point.over);
 await phone.tap(point.x,point.y);await sleep(250);return point;
};
const freeFlight=async()=>{
 await phone.navigate();
 await phone.evaluate(`ui.querySelector('[data-action="slot:free"]').click()`);
 await until("mode==='flight'",'free flight');
 await phone.evaluate("flight.throttle=0;flight.vel=[0,0,0];flight.auto=null;radio=null");
};
const setView=async view=>{
 await phone.evaluate(`if(flight.view!==${JSON.stringify(view)}){flight.view=${JSON.stringify(view)};prefs.pilotView=flight.view;flight.cam=null}overlayFlight();updateHUD()`);
 await sleep(900);
};

try{
 results.device={
  what:'Android emulator (AVD Medium_Phone_API_35) on Mac hardware, not a phone',
  chrome:(await(await fetch('http://127.0.0.1:'+arg('--cdp',9372)+'/json/version')).json()).Browser,
  android:(await phone.shell('getprop ro.build.version.release')).trim(),
  glRenderer:await phone.evaluate(`(()=>{const gl=document.createElement('canvas').getContext('webgl');if(!gl)return null;const info=gl.getExtension('WEBGL_debug_renderer_info');return info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)})()`),
 };

 if(only.includes('cold')){
  // Navigation start to the home menu, then the Free flight click to the first flight frames.
  const {identifier}=await phone.send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{const t=window.__cold={};
   new MutationObserver(()=>{if(t.home==null&&document.querySelector('[data-action="slot:free"]')){t.home=performance.now();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{t.homeFrame=performance.now()}))}}).observe(document,{childList:true,subtree:true})})()`});
  const runs=[];
  for(let i=0;i<3;i++){
   await phone.navigate('about:blank',{wait:false});await sleep(500);
   await phone.navigate(undefined,{clearCache:true});
   await until('__cold.homeFrame>0','home frame');
   const flightTimes=await phone.evaluate(`new Promise(resolve=>{
    const start=performance.now();let frames=0,first=0;
    ui.querySelector('[data-action="slot:free"]').click();
    const tick=()=>{if(mode==='flight'&&++frames===1)first=performance.now();
     const fit=mode==='flight'&&cockpitFit(ship()),plate=fit&&Art.images.get(fit.path);
     if(frames>=2&&plate?.complete&&plate.naturalWidth)resolve({click:start,firstFrame:first,cockpitArt:performance.now(),renderer:renderer.gl?'WebGL':'Canvas'});
     else requestAnimationFrame(tick)};
    requestAnimationFrame(tick)})`);
   const load=await phone.evaluate(`(()=>{const nav=performance.getEntriesByType('navigation')[0],res=performance.getEntriesByType('resource');
    return {cold:{...__cold},domContentLoaded:nav.domContentLoadedEventEnd,loadEvent:nav.loadEventEnd,
     firstContentfulPaint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null,
     resources:res.length,fromNetwork:res.filter(r=>r.transferSize>0).length,transferKB:Math.round(res.reduce((sum,r)=>sum+r.transferSize,0)/1024),lastResponseEnd:Math.max(...res.map(r=>r.responseEnd))}})()`);
   const round=value=>value==null?null:Math.round(value);
   runs.push({run:i+1,renderer:flightTimes.renderer,domContentLoadedMs:round(load.domContentLoaded),loadEventMs:round(load.loadEvent),firstContentfulPaintMs:round(load.firstContentfulPaint),
    homeMenuMs:round(load.cold.home),homeFrameMs:round(load.cold.homeFrame),clickAtMs:round(flightTimes.click),clickToFirstFlightFrameMs:round(flightTimes.firstFrame-flightTimes.click),
    clickToCockpitArtMs:round(flightTimes.cockpitArt-flightTimes.click),navigationToFirstFlightFrameMs:round(flightTimes.firstFrame),
    resourcesAtFlight:load.resources,fetchedFromNetwork:load.fromNetwork,transferKB:load.transferKB,lastResponseEndMs:round(load.lastResponseEnd)});
  }
  await phone.send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  results.coldLoad={note:'HTTP cache cleared before each run (Network.clearBrowserCache); static python server on the Mac reached through adb reverse; Free flight clicked by script as soon as the home menu had painted',input:'script',runs};
 }

 if(only.includes('views')){
  await phone.rotate('portrait');await phone.navigate();await sleep(800);
  const views={trust:await phone.inputTrust()};
  views.homePortrait={viewport:await phone.viewport(),shot:await shot('home-portrait')};
  await phone.rotate('landscape');await sleep(600);
  views.homeLandscape={viewport:await phone.viewport(),shot:await shot('home-landscape')};
  await phone.rotate('portrait');await sleep(600);
  // Free flight by a real tap.
  views.freeFlightTap=await tapOn('[data-action="slot:free"]');
  await until("mode==='flight'",'free flight from a real tap');
  views.freeFlightTap.input='adb input tap (trusted)';views.freeFlightTap.mode=await phone.evaluate('mode');
  views.renderer=await phone.evaluate("renderer.gl?'WebGL':'Canvas'");
  await phone.evaluate("flight.throttle=0;flight.vel=[0,0,0];flight.auto=null;radio=null");
  for(const orientation of ['portrait','landscape']){
   await phone.rotate(orientation);
   for(const view of ['cockpit','chase']){
    await setView(view);
    views[view+'-'+orientation]={viewport:await phone.viewport(),canvas:await phone.evaluate('({width:space.width,height:space.height,cssWidth:space.clientWidth,cssHeight:space.clientHeight})'),shot:await shot(view+'-'+orientation)};
   }
   // The Controls console, opened by a real tap in chase view.
   await tapOn('[data-action="console:Helm"]');
   await until("flight.consolePage==='Helm'",'Helm console');await sleep(600);
   views['console-'+orientation]={shot:await shot('console-chase-'+orientation),
    tilt:await center('.flight-console [data-action="tilthelm"]')};
   await tapOn('.flight-console [data-action="console:close"]');
   await until('!flight.consolePage','console closed');
  }
  await phone.rotate('portrait');
  results.views=views;
 }

 if(only.includes('touch')){
  const touch={};
  for(const orientation of ['landscape','portrait']){
   await phone.rotate('portrait');await freeFlight();await phone.rotate(orientation);await setView('chase');
   const view=await phone.viewport(),x=view.width*.5,y=view.height*.45,entry={};
   await phone.evaluate("world=world.filter(e=>!['enemy','traffic','escort'].includes(e.kind));flight.yaw=0;flight.pitch=0;flight.gunTimers=[];flight.energy=100;bolts.length=0;window.__steer=[]");
   const before=await phone.evaluate('({yaw:flight.yaw,pitch:flight.pitch,fired:Object.keys(flight.mountFired||{}).length,sim:simTime})');
   // One finger down and dragged right: steering. A second finger taps open space: a shot.
   await phone.touches([{id:1,x,y,phase:'start'}]);
   for(let i=1;i<=6;i++)await phone.touches([{id:1,x:x+i*view.width*.04,y,phase:'move'}]);
   await sleep(500);
   entry.dragging=await phone.evaluate('({steer:mouse.steer,x:mouse.x,y:mouse.y,press:!!touchPress,drag:touchPress?.drag,yawChange:normAngle(flight.yaw-'+before.yaw+')})');
   await phone.touches([{id:2,x:x-view.width*.2,y:y+view.height*.1,phase:'start'}]);await sleep(60);
   entry.second=await phone.evaluate('({held:!!secondTouch,steerStill:mouse.steer})');
   await phone.touches([{id:2,phase:'end'}]);await sleep(900);
   entry.afterSecond=await phone.evaluate(`({steerStill:mouse.steer,shots:Object.values(flight.mountFired||{}).filter(t=>t>${before.sim}).length,bolts:bolts.length})`);
   await shot('drag-fire-'+orientation);
   await phone.touches([{id:1,phase:'end'}]);await sleep(300);
   entry.released=await phone.evaluate('({steer:mouse.steer,fire:mouse.fire,pointer:flightPointer,second:!!secondTouch})');
   entry.input='adb emu event send, two real fingers (trusted)';
   // A plain swipe by `input swipe` as well.
   const yaw=await phone.evaluate('flight.yaw');
   await phone.swipe(x,y,x-view.width*.3,y,700);
   entry.swipeYawChange=await phone.evaluate('normAngle(flight.yaw-'+yaw+')');
   touch[orientation]=entry;
  }
  await phone.rotate('portrait');
  results.touch=touch;
 }

 if(only.includes('motion')){
  // Tilt steering with real taps and the emulator's virtual accelerometer. Values are what a
  // phone reports (the reading points away from the ground, in the unrotated device frame):
  // upright portrait is 0:9.8:0, upright landscape (turned left) is 9.8:0:0.
  const motion={input:'adb input tap (trusted) + adb emu sensor set acceleration'},save=()=>{results.motion=motion;return writeFile(resultsPath,JSON.stringify(results,null,1))};
  const pose=async(x,y,z)=>{await phone.sensor('acceleration',[x,y,z]);await sleep(1500)};
  const helm=()=>phone.evaluate(`({mode:motionHelm.mode,angle:motionHelm.angle,yaw:+motionHelm.yaw.toFixed(3),pitch:+motionHelm.pitch.toFixed(3),active:tiltActive(),
   label:ui.querySelector('[data-action="tilthelm"]')?.textContent,centerDisabled:ui.querySelector('[data-action="tiltcenter"]')?.disabled,readings:__motion.count,last:__motion.last,maxGapMs:__motion.maxGapMs})`);
  // Does the ship turn? Positive yaw is the same turn a drag to the right gives.
  const turning=()=>phone.evaluate(`new Promise(resolve=>{const yaw=flight.yaw,pitch=flight.pitch;setTimeout(()=>resolve({yawChange:+normAngle(flight.yaw-yaw).toFixed(4),pitchChange:+(flight.pitch-pitch).toFixed(4)}),300)})`);
  const prepare=`window.__motion={count:0,last:null,at:0,maxGapMs:0};addEventListener('devicemotion',e=>{__motion.count++;const now=performance.now();if(__motion.at)__motion.maxGapMs=Math.max(__motion.maxGapMs,Math.round(now-__motion.at));__motion.at=now;const g=e.accelerationIncludingGravity;__motion.last=g&&[g.x,g.y,g.z].map(v=>v==null?null:+v.toFixed(2))});
   window.__notes=[];{const say=notify;notify=text=>{__notes.push(text);say(text)}}
   world=world.filter(e=>!['enemy','traffic','escort'].includes(e.kind));flight.throttle=0;flight.vel=[0,0,0];flight.auto=null;radio=null`;
  await phone.rotate('portrait');await freeFlight();await setView('chase');await phone.evaluate(prepare);
  motion.secure=await phone.evaluate('({secure:isSecureContext,origin:location.origin,hasDeviceMotion:typeof DeviceMotionEvent,needsPermission:typeof DeviceMotionEvent?.requestPermission})');
  await pose(0,6.94,6.94);
  await tapOn('.touch-helm [data-action="tilthelm"]');
  await until("motionHelm.mode==='on'",'tilt steering on',300);
  motion.on=await helm();await shot('tilt-on-portrait');
  await pose(-1.7,6.83,6.83);motion.portraitRightEdgeDown={...await helm(),...await turning()};
  await pose(1.7,6.83,6.83);motion.portraitLeftEdgeDown={...await helm(),...await turning()};
  await pose(0,8.04,5.63);motion.portraitTopTowardPilot={...await helm(),...await turning()};
  await pose(-1.7,6.83,6.83);await tapOn('.touch-helm [data-action="tiltcenter"]');await sleep(800);
  motion.portraitCenterWhileRolled={...await helm(),...await turning(),notes:await phone.evaluate('__notes.splice(0)')};
  await save();
  // Turn the phone in flight: the neutral must be taken again and the axes follow the screen.
  await phone.sensor('acceleration',[6.94,0,6.94]);await phone.rotate('landscape');await sleep(1500);
  motion.afterRotation={...await helm(),...await turning(),mode:await phone.evaluate('mode')};await shot('tilt-landscape');
  await pose(6.83,1.7,6.83);motion.landscapeRightEdgeDown={...await helm(),...await turning()};
  await pose(6.83,-1.7,6.83);motion.landscapeLeftEdgeDown={...await helm(),...await turning()};
  await pose(8.04,0,5.63);motion.landscapeTopTowardPilot={...await helm(),...await turning()};
  await pose(6.83,1.7,6.83);await tapOn('.touch-helm [data-action="tiltcenter"]');await sleep(800);
  motion.landscapeCenterWhileRolled={...await helm(),...await turning()};
  await tapOn('.touch-helm [data-action="tilthelm"]');motion.off=await helm();
  await save();
  // No readings: sensors blocked for the site.
  await phone.rotate('portrait');await phone.sensor('acceleration',[0,9.78,0.81]);
  try{
   await phone.send('Browser.setPermission',{permission:{name:'accelerometer'},setting:'denied',origin:phone.origin});
   await freeFlight();await setView('chase');await phone.evaluate(prepare);
   await tapOn('.touch-helm [data-action="tilthelm"]');
   motion.blockedStart=await helm();await sleep(6500);
   motion.blockedAfter5s={...await helm(),notes:await phone.evaluate('__notes.splice(0)')};
  }catch(error){motion.blocked='not checked: '+error.message}
  finally{await phone.send('Browser.setPermission',{permission:{name:'accelerometer'},setting:'granted',origin:phone.origin}).catch(()=>{})}
  await save();
 }

 if(only.includes('layout')){
  const layout={};
  const insets=()=>phone.evaluate(`(()=>{const probe=document.createElement('div');probe.style.cssText='position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
   document.body.append(probe);const s=getComputedStyle(probe),out={top:s.paddingTop,right:s.paddingRight,bottom:s.paddingBottom,left:s.paddingLeft};probe.remove();
   return {insets:out,inner:[innerWidth,innerHeight],visual:[visualViewport.width,visualViewport.height,visualViewport.scale],client:[document.documentElement.clientWidth,document.documentElement.clientHeight],fullscreen:!!document.fullscreenElement}})()`);
  await phone.rotate('portrait');await phone.navigate();
  layout.portraitJustLoaded=await insets();await sleep(2500);layout.portrait=await insets();
  layout.inputLabel=await phone.evaluate("document.querySelector('#inputstatus')?.textContent.trim()");
  // Pull down from the top of the page: a reload would lose the marker.
  await phone.evaluate('window.__marker=1');
  const view=await phone.viewport();
  await phone.swipe(view.width/2,view.height*.2,view.width/2,view.height*.85,400);await sleep(2500);
  layout.pullDownAtHome={reloaded:await phone.evaluate('window.__marker!==1').catch(()=>true),shot:await shot('pull-down-home')};
  await until("typeof showHome==='function'",'page',200);
  // Fullscreen from a real tap.
  await tapOn('[data-action="full"]');await sleep(2500);
  layout.fullscreenPortrait={...await insets(),shot:await shot('fullscreen-home-portrait')};
  await phone.evaluate(`ui.querySelector('[data-action="slot:free"]').click()`);await until("mode==='flight'",'flight');
  await phone.evaluate("flight.throttle=0;flight.vel=[0,0,0];flight.auto=null;radio=null;window.__marker=1;window.__menus=[];addEventListener('contextmenu',e=>__menus.push({prevented:e.defaultPrevented,target:e.target.dataset?.action||e.target.tagName}),true)");
  await setView('chase');layout.fullscreenChasePortrait={shot:await shot('fullscreen-chase-portrait'),bar:await center('.maneuvers')};
  await phone.rotate('landscape');await setView('chase');
  layout.fullscreenLandscape={...await insets(),shot:await shot('fullscreen-chase-landscape')};
  await phone.evaluate('document.exitFullscreen?.()').catch(()=>{});await sleep(1500);
  layout.landscape=await insets();
  // In flight: pull down, pinch, and a long press on a hold control.
  const land=await phone.viewport(),cx=land.width/2,cy=land.height/2;
  await phone.swipe(cx,land.height*.15,cx,land.height*.9,400);await sleep(1500);
  layout.pullDownInFlight={reloaded:await phone.evaluate('window.__marker!==1').catch(()=>true),mode:await phone.evaluate('mode').catch(()=>null)};
  await phone.gesture([{points:[{id:1,x:cx-40,y:cy,phase:'start'},{id:2,x:cx+40,y:cy,phase:'start'}],wait:80},
   ...[1,2,3,4].map(i=>({points:[{id:1,x:cx-40-i*30,y:cy},{id:2,x:cx+40+i*30,y:cy}],wait:60})),
   {points:[{id:1,phase:'end'},{id:2,phase:'end'}],wait:400}]);
  layout.pinchInFlight={scale:await phone.evaluate('visualViewport.scale'),input:'adb emu event send, two fingers'};
  await tapOn('[data-action="console:Helm"]');await until("flight.consolePage==='Helm'",'Helm console');await sleep(600);
  const hold=await center('.flight-console [data-action="flighthold:Tab"]');
  await phone.longPress(hold.x,hold.y,1500);await sleep(500);
  layout.longPressOnBoost={target:hold,contextmenu:await phone.evaluate('__menus'),selection:await phone.evaluate('String(getSelection())'),shot:await shot('long-press-boost-landscape')};
  await phone.rotate('portrait');
  results.layout=layout;
  await writeFile(resultsPath,JSON.stringify(results,null,1));
 }

 await writeFile(resultsPath,JSON.stringify(results,null,1));
 if(phone.exceptions.length)console.log('Uncaught page exceptions: '+JSON.stringify(phone.exceptions));
 results.exceptions=phone.exceptions;results.consoleLines=phone.consoleLines.slice(0,40);
 await writeFile(resultsPath,JSON.stringify(results,null,1));
 console.log(JSON.stringify(Object.fromEntries(only.filter(key=>results[key==='cold'?'coldLoad':key]).map(key=>[key,results[key==='cold'?'coldLoad':key]])),null,1));
}finally{
 await phone.rotate('portrait').catch(()=>{});
 await phone.close({keepEmulator:true,keepServer:true});
}
