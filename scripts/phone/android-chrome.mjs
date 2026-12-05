/* Drive the real game in Chrome on the Android emulator.

   import {androidChrome} from './android-chrome.mjs';
   const phone=await androidChrome({port:8472,cdpPort:9372});

   The page is reached at http://localhost:<port> through `adb reverse`, a secure context, so
   devicemotion fires. Pass origin:'http://10.0.2.2:<port>' to load the insecure origin instead.
   JavaScript runs over the DevTools protocol (`adb forward` to chrome_devtools_remote).

   Input, and whether the page sees it as trusted (measured by `inputTrust()`):
     tap, swipe   `adb shell input`: real Android touches.
     touches      `adb emu event send` (emulator console) writes multi-touch protocol B frames to
                  the virtual touch screen: real Android touches, any number of fingers at once.
                  (`adb shell sendevent` is refused on this image: no root, SELinux.)
     cdpTouches   CDP Input.dispatchTouchEvent: synthesized inside Chrome.
   All coordinates are CSS px in the page viewport. They are converted to screen pixels with a
   mapping measured from two real probe taps that the page never receives (a capturing listener
   swallows them), so the Chrome top bar, system bars and rotation need no assumptions.

   The emulator is a virtual device on Mac hardware: evidence for layout, touch handling and
   Blink behaviour, not for frame rate, heat or thumb reach. */
import {spawn,execFile} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {existsSync,openSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const sdk=process.env.ANDROID_HOME||join(homedir(),'Library/Android/sdk');
const adbPath=join(sdk,'platform-tools/adb'),emulatorPath=join(sdk,'emulator/emulator');
const root=join(dirname(fileURLToPath(import.meta.url)),'..','..');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

function run(file,args,{timeout=90000,binary=false}={}){
 return new Promise((resolve,reject)=>{
  const child=execFile(file,args,{timeout,maxBuffer:64<<20,encoding:binary?'buffer':'utf8'},(error,stdout,stderr)=>{
   if(error){error.message+=' · '+String(stderr).trim();reject(error)}else resolve(stdout);
  });
  child.stdin.end();
 });
}

export async function androidChrome(options={}){
 const port=options.port??8472,cdpPort=options.cdpPort??9372;
 const origin=options.origin??'http://localhost:'+port;
 const avd=options.avd??'Medium_Phone_API_35',gpu=options.gpu??'host';
 const started={emulator:null,server:null};
 let serial=options.serial;
 const adb=(args,settings)=>run(adbPath,serial?['-s',serial,...args]:args,settings);
 const shell=(command,settings)=>adb(['shell',command],settings);

 // Emulator: reuse a running one, or boot the AVD without a window.
 const devices=async()=>(await run(adbPath,['devices'])).split('\n').slice(1).map(line=>line.split('\t')).filter(row=>row[1]==='device').map(row=>row[0]);
 if(!serial){
  let list=(await devices()).filter(name=>name.startsWith('emulator-'));
  if(!list.length){
   if(options.boot===false)throw Error('No Android emulator is running');
   const log=options.emulatorLog?openSync(options.emulatorLog,'a'):'ignore';
   const child=spawn(emulatorPath,['-avd',avd,'-no-snapshot-save','-no-boot-anim','-no-audio','-no-window','-gpu',gpu],{detached:true,stdio:['ignore',log,log]});
   child.unref();started.emulator=child.pid;
   for(let i=0;i<120&&!list.length;i++){await sleep(1000);list=(await devices()).filter(name=>name.startsWith('emulator-'))}
   if(!list.length)throw Error('The Android emulator did not appear in adb devices');
  }
  serial=list[0];
 }
 for(let i=0;;i++){
  if((await shell('getprop sys.boot_completed').catch(()=>'')).trim()==='1')break;
  if(i>180)throw Error('The Android emulator did not finish booting');
  await sleep(1000);
 }

 // Game server: static files from the repository root.
 const reachable=async()=>{try{return (await fetch('http://127.0.0.1:'+port+'/index.html',{signal:AbortSignal.timeout(2000)})).ok}catch{return false}};
 if(!await reachable()){
  const child=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:root,detached:true,stdio:'ignore'});
  child.unref();started.server=child.pid;
  for(let i=0;i<50&&!await reachable();i++)await sleep(100);
  if(!await reachable())throw Error('The game server did not start on port '+port);
 }

 // Chrome: no first-run screens, awake, unlocked, fixed rotation.
 // Setting the debug app stops Chrome, so it is done once per emulator, not per connection.
 // With the emulator's host GPU, Chrome 143 composites every WebGL canvas black (readPixels is
 // right, the screen is not) unless SurfaceControl and Vulkan are off. A changed flag file needs
 // a Chrome restart.
 const flags=options.chromeFlags??'chrome --disable-fre --no-first-run --no-default-browser-check --disable-features=AndroidSurfaceControl,Vulkan';
 if((await shell('cat /data/local/tmp/chrome-command-line 2>/dev/null').catch(()=>'')).trim()!==flags){
  await shell("echo '"+flags+"' > /data/local/tmp/chrome-command-line");
  await shell('am force-stop com.android.chrome');
 }
 if((await shell('settings get global debug_app')).trim()!=='com.android.chrome')await shell('am set-debug-app --persistent com.android.chrome');
 // A starved emulator raises "isn't responding" dialogs for system apps: they would take the taps.
 await shell('settings put global hide_error_dialogs 1; svc power stayon true; input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard');
 await shell('settings put system accelerometer_rotation 0');
 await adb(['reverse','tcp:'+port,'tcp:'+port]);
 await adb(['forward','tcp:'+cdpPort,'localabstract:chrome_devtools_remote']);
 const endpoint='http://127.0.0.1:'+cdpPort;
 const targets=async()=>{try{return await(await fetch(endpoint+'/json',{signal:AbortSignal.timeout(3000)})).json()}catch{return null}};
 const ours=list=>list?.find(target=>target.type==='page'&&target.url.startsWith(origin));
 let target=ours(await targets());
 if(!target){
  await shell("am start -n com.android.chrome/com.google.android.apps.chrome.Main -a android.intent.action.VIEW -d '"+origin+"/'");
  for(let i=0;i<240&&!target;i++){
   await sleep(500);
   // The forward is made before Chrome owns the socket on a cold start.
   if(i%10===9)await adb(['forward','tcp:'+cdpPort,'localabstract:chrome_devtools_remote']);
   target=ours(await targets());
  }
  if(!target)throw Error('Chrome did not open '+origin);
 }else{
  await shell('am start -n com.android.chrome/com.google.android.apps.chrome.Main');
  await fetch(endpoint+'/json/activate/'+target.id).catch(()=>{});
 }
 // Earlier runs can leave copies of the game open: keep one tab, in front.
 for(const copy of (await targets())?.filter(t=>t.type==='page'&&t.url.startsWith(origin)&&t.id!==target.id)??[])await fetch(endpoint+'/json/close/'+copy.id).catch(()=>{});
 {
  await fetch(endpoint+'/json/activate/'+target.id).catch(()=>{});
 }

 // DevTools protocol.
 const ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=()=>reject(Error('DevTools socket refused'))});
 let sequence=0;const pending=new Map(),exceptions=[],consoleLines=[],listeners=new Set();
 ws.onmessage=event=>{
  const message=JSON.parse(event.data);
  if(message.id){
   const job=pending.get(message.id);if(!job)return;
   pending.delete(message.id);clearTimeout(job.timer);message.error?job.reject(Error(job.method+': '+message.error.message)):job.resolve(message.result);
  }else{
   if(message.method==='Runtime.exceptionThrown')exceptions.push(message.params.exceptionDetails.exception?.description||message.params.exceptionDetails.text);
   if(message.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(message.params.type))consoleLines.push(message.params.type+': '+message.params.args.map(a=>a.value??a.description).join(' '));
   for(const listener of listeners)listener(message);
  }
 };
 const send=(method,params={},timeout=60000)=>new Promise((resolve,reject)=>{
  const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},timeout);
  pending.set(id,{resolve,reject,timer,method});ws.send(JSON.stringify({id,method,params}));
 });
 const evaluate=async expression=>{
  const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
  return result.result.value;
 };
 await send('Runtime.enable');await send('Page.enable');await send('Network.enable');
 // Edited game files must reach the phone: Chrome would otherwise reuse its cached copies.
 await send('Network.setCacheDisabled',{cacheDisabled:options.cache!==true});
 // Swallow and record a probe touch before the game can see it.
 const probeSource=`(()=>{if(window.__phoneProbe)return;const probe=window.__phoneProbe={armed:false,hits:[],log:[]};
  for(const type of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','mousedown','mouseup','click'])
   addEventListener(type,event=>{
    if(probe.record)probe.log.push({type,trusted:event.isTrusted,pointerType:event.pointerType||''});
    if(!probe.armed)return;
    if(type==='pointerdown')probe.hits.push({x:event.clientX,y:event.clientY,trusted:event.isTrusted});
    event.stopImmediatePropagation();if(event.cancelable)event.preventDefault();
   },{capture:true,passive:false});
 })()`;
 const scripts=[];
 const onNewDocument=async source=>{scripts.push((await send('Page.addScriptToEvaluateOnNewDocument',{source})).identifier)};
 await onNewDocument(probeSource);
 // A fresh pilot each load, without writing to the saves kept in the emulator's Chrome profile.
 if(options.freshPilot!==false)await onNewDocument("Object.defineProperty(window,'localStorage',{get:()=>sessionStorage})");

 const viewport=()=>evaluate(`({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,
  orientation:innerWidth>innerHeight?'landscape':'portrait',angle:screen.orientation?.angle??0,
  visual:{width:visualViewport.width,height:visualViewport.height,scale:visualViewport.scale,top:visualViewport.offsetTop},
  screen:{width:screen.width,height:screen.height},fullscreen:!!document.fullscreenElement,secure:isSecureContext})`);

 // CSS px -> screen px, measured. `input` takes rotated screen coordinates.
 let mapping=null;
 const screenSize=async()=>{
  const [,w,h]=(await shell('wm size')).match(/(\d+)x(\d+)/).map(Number);
  const rotation=Number((await shell('settings get system user_rotation')).trim())||0;
  return {natural:{w,h},rotation,w:rotation%2?h:w,h:rotation%2?w:h};
 };
 async function calibrate(){
  await evaluate(probeSource);
  const view=await viewport(),size=await screenSize();
  const points=[[Math.round(size.w*.3),Math.round(size.h*.45)],[Math.round(size.w*.7),Math.round(size.h*.7)]],hits=[];
  for(const [x,y] of points){
   await evaluate('__phoneProbe.hits=[];__phoneProbe.armed=true');
   try{
    await shell('input tap '+x+' '+y);
    for(let i=0;i<100;i++){
     const hit=(await evaluate('__phoneProbe.hits'))[0];if(hit){hits.push(hit);break}await sleep(50);
    }
   }finally{await sleep(120);await evaluate('__phoneProbe.armed=false')}
  }
  if(hits.length!==2)throw Error('Probe taps did not reach the page (is another app or a Chrome dialog in front?)');
  const scaleX=(points[1][0]-points[0][0])/(hits[1].x-hits[0].x),scaleY=(points[1][1]-points[0][1])/(hits[1].y-hits[0].y);
  mapping={key:[view.width,view.height,view.angle,view.fullscreen].join(),scaleX,scaleY,
   left:points[0][0]-hits[0].x*scaleX,top:points[0][1]-hits[0].y*scaleY,size,trusted:hits.every(hit=>hit.trusted)};
  return mapping;
 }
 async function toScreen(x,y){
  const view=await viewport();
  if(mapping?.key!==[view.width,view.height,view.angle,view.fullscreen].join())await calibrate();
  return [Math.round(mapping.left+x*mapping.scaleX),Math.round(mapping.top+y*mapping.scaleY)];
 }

 // Multi-touch through the emulator's virtual touch screen. Raw coordinates are 0..32767 on the unrotated panel.
 const slots=new Map();let tracking=100;
 function raw([sx,sy],size){
  // Undo the display rotation: `input` works in rotated pixels, the panel does not rotate.
  const {w,h}=size.natural;let nx=sx,ny=sy;
  if(size.rotation===1){nx=w-1-sy;ny=sx}else if(size.rotation===2){nx=w-1-sx;ny=h-1-sy}else if(size.rotation===3){nx=sy;ny=h-1-sx}
  return [Math.round(nx*32767/(w-1)),Math.round(ny*32767/(h-1))];
 }
 async function frameCommands(points){
  const lines=[];
  for(const point of points){
   const phase=point.phase||'move',id=point.id??0;
   if(phase==='end'||phase==='cancel'){
    if(!slots.has(id))continue;
    lines.push('3:47:'+slots.get(id),'3:57:-1');slots.delete(id);continue;
   }
   const [sx,sy]=await toScreen(point.x,point.y),[rx,ry]=raw([sx,sy],mapping.size);
   if(!slots.has(id)){
    let slot=0;while([...slots.values()].includes(slot))slot++;
    slots.set(id,slot);lines.push('3:47:'+slot,'3:57:'+(tracking++),'3:48:6','3:58:512');
   }else lines.push('3:47:'+slots.get(id));
   lines.push('3:53:'+rx,'3:54:'+ry);
  }
  lines.push('0:0:0');
  return lines;
 }
 // One frame: every listed finger is placed, moved or lifted together.
 async function touches(points){await adb(['emu','event','send',...await frameCommands(points)])}
 // Several frames in order, for drags: [{points:[...],wait:ms}, ...].
 async function gesture(frames){
  for(const frame of frames){await touches(frame.points);if(frame.wait)await sleep(frame.wait)}
 }
 async function tap(x,y){const [sx,sy]=await toScreen(x,y);await shell('input tap '+sx+' '+sy)}
 async function swipe(x1,y1,x2,y2,ms=300){
  const a=await toScreen(x1,y1),b=await toScreen(x2,y2);
  await shell('input swipe '+a.join(' ')+' '+b.join(' ')+' '+Math.round(ms),{timeout:ms+15000});
 }
 async function longPress(x,y,ms=1200){const [sx,sy]=await toScreen(x,y);await shell('input swipe '+sx+' '+sy+' '+sx+' '+sy+' '+ms,{timeout:ms+15000})}
 const cdpIds=new Map();
 async function cdpTouches(points){
  for(const point of points){
   const phase=point.phase||'move';
   if(phase==='end'||phase==='cancel')cdpIds.delete(point.id??0);else cdpIds.set(point.id??0,{x:point.x,y:point.y,id:point.id??0});
  }
  const first=points[0]?.phase||'move';
  const type=first==='start'?'touchStart':first==='end'?'touchEnd':first==='cancel'?'touchCancel':'touchMove';
  await send('Input.dispatchTouchEvent',{type,touchPoints:[...cdpIds.values()]});
 }

 async function rotate(orientation){
  const want=orientation==='landscape'?1:0;
  await shell('settings put system accelerometer_rotation 0; settings put system user_rotation '+want);
  for(let i=0;i<50;i++){
   const view=await viewport();
   if(view.orientation===orientation){await sleep(600);mapping=null;return viewport()}
   await sleep(200);
  }
  throw Error('The page did not rotate to '+orientation);
 }
 async function screenshot(path){await writeFile(path,await adb(['exec-out','screencap','-p'],{binary:true}));return path}
 // The page alone, without browser or system bars, as Chrome composites it.
 async function pageScreenshot(path){
  await writeFile(path,Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));return path;
 }
 async function navigate(url=origin+'/',{clearCache=false,wait=true}={}){
  if(clearCache)await send('Network.clearBrowserCache');
  mapping=null;await send('Page.navigate',{url});
  if(!wait)return;
  for(let i=0;i<300;i++){
   if(await evaluate('document.readyState==="complete"&&typeof showHome==="function"&&!!document.querySelector(\'[data-action="slot:free"]\')').catch(()=>false))return;
   await sleep(100);
  }
  throw Error('The game home screen did not appear at '+url);
 }
 // Virtual sensors through the emulator console: acceleration, gyroscope, ... as [x,y,z].
 async function sensor(name,values){return (await adb(['emu','sensor','set',name,values.join(':')])).trim()}
 async function sensorValue(name){return (await adb(['emu','sensor','get',name])).trim()}
 // Which input methods the page sees as trusted. Events are swallowed, the game is not disturbed.
 async function inputTrust(){
  await calibrate();
  const view=await viewport(),x=view.width*.5,y=view.height*.5,result={};
  const record=async(name,action)=>{
   await evaluate('__phoneProbe.log=[];__phoneProbe.record=true;__phoneProbe.armed=true');
   try{await action();await sleep(250)}finally{
    const log=await evaluate('__phoneProbe.record=false;__phoneProbe.armed=false;__phoneProbe.log');
    result[name]={events:[...new Set(log.map(e=>e.type))],pointerType:log.find(e=>e.pointerType)?.pointerType||'',trusted:log.length?log.every(e=>e.trusted):null};
   }
  };
  await record('adb input tap',()=>tap(x,y));
  await record('adb input swipe',()=>swipe(x,y,x+40,y,200));
  await record('adb emu event send (two fingers)',async()=>{
   await touches([{id:1,x,y,phase:'start'}]);await touches([{id:2,x:x+60,y:y+60,phase:'start'}]);
   await touches([{id:1,phase:'end'},{id:2,phase:'end'}]);
  });
  await record('CDP Input.dispatchTouchEvent',async()=>{await cdpTouches([{id:1,x,y,phase:'start'}]);await cdpTouches([{id:1,phase:'end'}])});
  result['evaluate element.click()']={events:['click'],pointerType:'',trusted:await evaluate(`new Promise(resolve=>{const b=document.createElement('button');b.onclick=e=>resolve(e.isTrusted);b.click()})`)};
  return result;
 }
 async function close({keepEmulator=!started.emulator,keepServer=!started.server}={}){
  for(const id of [...slots.keys()])await touches([{id,phase:'end'}]).catch(()=>{});
  for(const identifier of scripts)await send('Page.removeScriptToEvaluateOnNewDocument',{identifier}).catch(()=>{});
  ws.close();
  await shell('settings put system user_rotation 0').catch(()=>{});
  if(!keepServer&&started.server)try{process.kill(started.server)}catch{}
  if(!keepEmulator){await adb(['emu','kill']).catch(()=>{})}
 }
 return {name:'android-chrome',evaluate,tap,swipe,touches,rotate,screenshot,viewport,close,
  // Extras beyond the shared interface.
  gesture,longPress,cdpTouches,pageScreenshot,navigate,sensor,sensorValue,inputTrust,calibrate,send,adb,shell,
  on:listener=>{listeners.add(listener);return()=>listeners.delete(listener)},
  exceptions,consoleLines,origin,serial,started,gpu:started.emulator?gpu:'not started by this driver',
  trust:{tap:'trusted (adb shell input tap)',swipe:'trusted (adb shell input swipe)',touches:'trusted (adb emu event send, virtual touch screen)',cdpTouches:'see inputTrust()',evaluate:'synthesized (element.click() is untrusted)'}};
}

// node scripts/phone/android-chrome.mjs [--port 8472] [--cdp 9372]: connect, report, leave things running.
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const arg=(name,fallback)=>{const i=process.argv.indexOf(name);return i>0?process.argv[i+1]:fallback};
 const phone=await androidChrome({port:Number(arg('--port',8472)),cdpPort:Number(arg('--cdp',9372))});
 try{
  await phone.navigate();
  console.log(JSON.stringify({viewport:await phone.viewport(),mapping:await phone.calibrate(),trust:await phone.inputTrust(),
   renderer:await phone.evaluate("renderer.gl?'WebGL':'Canvas'"),started:phone.started},null,1));
 }finally{await phone.close({keepEmulator:true,keepServer:true})}
}
