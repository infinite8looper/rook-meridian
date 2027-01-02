/* Real-input play driver: the game's own requestAnimationFrame loop runs at
   wall-clock speed in headless Chrome while keyboard and mouse events arrive
   through CDP Input.dispatchKeyEvent / Input.dispatchMouseEvent.

   CLI:  node scripts/play-driver.mjs --scenario scripts/play/basic-flight.mjs
           [--canvas] [--output <dir>] [--width 1440 --height 900]
           [--max-seconds 300] [--software]
   A scenario is a module exporting `default async function(play)` and
   optionally `name`. Module use: `import {runPlay} from './play-driver.mjs'`.

   The driver starts its own static server (127.0.0.1, ephemeral port) and its
   own headless Chrome (--remote-debugging-port=0, temporary profile), and
   removes all of them on success, error, timeout and SIGINT/SIGTERM.
   CHROME_BIN overrides the browser binary. Hardware GL is tried first;
   --software (or a failed hardware start) uses SwiftShader. Node >= 22, no
   dependencies. The control table and the staging helpers are documented in
   scripts/play/README.md.

   play API
     evaluate(expr)            run page-side source; for STAGING and READING only
     stage(fnOrSource,...args) evaluate a function (serialised) with JSON arguments
     freeFlight()              real click on Free flight from the home screen
     loadSave(objOrPath)       store a pilot record ({format,pilot} or bare pilot),
                               then start that slot through the game's own menu
     clickSelector(css)        real mouse click on the centre of an element
     touch(x,y)                single touch at CSS pixel coordinates
     touchDown(x,y), touchMove(x,y), touchUp() hold or move one finger
     touchDrag(x,y,toX,toY)    move one finger across the screen and lift it
     insertText(text)          enter text in the focused field
     keyDown(code) keyUp(code) tap(code,holdMs=60) hold(code,ms)
     chord([codes],holdMs)     press several keys together (Shift+B, backquote+1)
     mouseMove(x,y,{steps})    mouseDown(button) mouseUp(button)
     click(x,y,button) drag(x1,y1,x2,y2,{button,steps,ms,holdMs,release})
     wheel(deltaY,x,y) releaseAll()
     wait(ms)                  wall time; the game keeps running
     waitFor(expr,timeoutMs)   poll a page expression until truthy
     shot(name)                PNG of the viewport
     frame(quality)            JPEG bytes of the viewport, not saved
     sequence(name,count,intervalMs)   frames while the game runs
     screencast(listener)       pass JPEG bytes and compositor seconds to a
                                synchronous listener. Pass null to finish.
     sheet(name,frames,{cols,width})   one labelled contact sheet (<= 2400 px wide)
     sample(label)             telemetry row (see pageHelpers below)
     startSampling(hz) stopSampling()
     measureRate(ms)           rAF per wall second and simTime per wall second
     phoneScreen(width,height,reverse=false,viewportHeight=height) rotate a touch phone or shorten its viewport
     reducedMotion()           ask the page for reduced motion, as the system setting does
     note(text) errors() assertNoErrors()
     log                       the object written to <output>/log.json        */
import {spawn} from 'node:child_process';
import {gameServer} from './previews/static-server.mjs';
import {rmSync} from 'node:fs';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// code -> [key, shifted key, windowsVirtualKeyCode, location]
const keyTable={Space:[' ',' ',32],Tab:['Tab','Tab',9],Enter:['Enter','Enter',13],Escape:['Escape','Escape',27],Backspace:['Backspace','Backspace',8],Delete:['Delete','Delete',46],
 ArrowLeft:['ArrowLeft','ArrowLeft',37],ArrowUp:['ArrowUp','ArrowUp',38],ArrowRight:['ArrowRight','ArrowRight',39],ArrowDown:['ArrowDown','ArrowDown',40],
 ShiftLeft:['Shift','Shift',16,1],ShiftRight:['Shift','Shift',16,2],ControlLeft:['Control','Control',17,1],AltLeft:['Alt','Alt',18,1],
 Backquote:['`','~',192],Minus:['-','_',189],Equal:['=','+',187],BracketLeft:['[','{',219],BracketRight:[']','}',221],Backslash:['\\','|',220],
 Semicolon:[';',':',186],Quote:["'",'"',222],Comma:[',','<',188],Period:['.','>',190],Slash:['/','?',191]};
for(let i=0;i<26;i++){const c=String.fromCharCode(65+i);keyTable['Key'+c]=[c.toLowerCase(),c,65+i]}
for(let i=0;i<10;i++){keyTable['Digit'+i]=[String(i),')!@#$%^&*('[i],48+i];keyTable['Numpad'+i]=[String(i),String(i),96+i,3]}
for(let i=1;i<=12;i++)keyTable['F'+i]=['F'+i,'F'+i,111+i];
const modifierBit={ShiftLeft:8,ShiftRight:8,ControlLeft:2,AltLeft:1};
const buttonBit={left:1,right:2,middle:4};
export const keyCodes=Object.keys(keyTable);

/* Page-side helpers. __playSample() reads state only; nothing here writes to
   the game. The rAF counter is an independent callback beside the game loop. */
const pageHelpers=`(()=>{
 const round=(v,n=2)=>Number.isFinite(v)?Math.round(v*10**n)/10**n:null;
 const vec=v=>Array.isArray(v)?v.map(x=>round(x,1)):null;
 // Passive capture-phase listeners: count the trusted events the page really received.
 window.__playSeen={};
 for(const type of ['keydown','keyup','pointerdown','pointerup','pointermove','mousedown','mouseup','wheel'])addEventListener(type,e=>{if(e.isTrusted){__playSeen[type]=(__playSeen[type]||0)+1;if(e.code)__playSeen.lastKey=type+' '+e.code+' key='+e.key+' keyCode='+e.keyCode}},{capture:true,passive:true});
 window.__playShip=e=>({id:e.id,kind:e.kind,name:e.name,display:DisplayNames.text(e.name),faction:e.faction??null,standing:e.faction?factionStanding(e.faction):null,hostile:isHostile(e),friendly:isFriendly(e),hull:e.health,shield:e.shield,model:e.model,dist:Math.round(dist(e.pos,flight.pos)),pos:e.pos.map(Math.round)});
 window.__playSample=()=>{
  const out={simTime:round(simTime,3),mode,page:mode==='menu'?page:'',frames:window.__playFrames||0,keys:[...keys],mouse:{x:round(mouse.x),y:round(mouse.y),steer:mouse.steer,fire:mouse.fire,inside:mouse.inside},seen:{...__playSeen}};
  if(!p||!flight)return out;
  const f=flight,near=(e,range)=>!e.dead&&!e.docked&&dist(e.pos,f.pos)<range;
  Object.assign(out,{system:p.system,view:f.view,rearLook:!!f.rearLook||keys.has('KeyV'),pos:vec(f.pos),vel:vec(f.vel),speed:round(f.speed??V.len(f.vel),1),
   throttle:round(f.throttle),yaw:round(f.yaw,3),pitch:round(f.pitch,3),roll:round(f.roll,3),boost:!!f.boost,cruise:!!f.cruise,charge:round(f.charge||0),engineKill:!!f.engineKill,
   mouseFlight:!!f.mouseFlight,auto:f.auto??null,autoMode:f.autoMode??null,transit:!!transit,warp:!!warp,
   hull:round(p.hull,1),maxHull:round(maxHull(),1),shield:round(p.shield,1),maxShield:round(maxShield(),1),energy:round(f.energy,1),
   ship:ship().name,missiles:p.missiles,mines:p.mines,cm:p.cm,bots:p.bots,bats:p.bats,credits:p.credits,kills:p.kills});
  const t=typeof target==='function'?target():null;
  out.target=t?{id:t.id,kind:t.kind,name:t.name,display:DisplayNames.text(t.name),dist:round(dist(t.pos,f.pos),1),hull:round(t.health,1),maxHull:round(t.maxHealth,1),shield:round(t.shield,1),faction:t.faction??null,hostile:isHostile(t),standing:t.faction?factionStanding(t.faction):null,dead:!!t.dead}:null;
  const ships=world.filter(e=>['enemy','traffic','escort'].includes(e.kind)&&near(e,6000));
  const mine=b=>b.mine||b.kind==='mine'||b.missileKind==='mine',missile=b=>!mine(b)&&(b.track||b.missileModel);
  out.counts={contacts:world.length,ships:ships.length,hostiles:ships.filter(e=>isHostile(e)).length,
   hostilesNear:ships.filter(e=>isHostile(e)&&near(e,1500)).length,
   bolts:bolts.length,playerBolts:bolts.filter(b=>b.who==='player').length,enemyBolts:bolts.filter(b=>b.who!=='player').length,
   missiles:bolts.filter(missile).length,mines:bolts.filter(mine).length+world.filter(e=>e.kind==='mine'&&near(e,3000)).length,
   lures:world.filter(e=>e.kind==='decoy'&&near(e,3000)).length+(typeof countermeasures!=='undefined'&&Array.isArray(countermeasures)?countermeasures.length:0),
   loot:world.filter(e=>e.kind==='salvage'&&near(e,1500)).length,debris:debris.length};
  const text=s=>document.querySelector(s)?.textContent.replace(/\\s+/g,' ').trim()||'';
  const toast=document.querySelector('#toast');
  out.hud={toast:toast&&getComputedStyle(toast).opacity!=='0'?text('#toast'):'',toastText:text('#toast'),notice:f.deckNotice&&f.deckNotice.until>Date.now()?f.deckNotice.text:'',speedline:text('#speedline'),objective:text('.obj'),targetPanel:text('.targetpanel').slice(0,240)};
  return out;
 };
})()`;

export async function runPlay(scenario,options={}){
 const width=Number(options.width)||1440,height=Number(options.height)||900,canvas=!!options.canvas;
 const maxSeconds=Number(options.maxSeconds)||300,quiet=!!options.quiet;
 const output=path.resolve(options.output||path.join(tmpdir(),'rook-play-output-'+process.pid));
 await mkdir(output,{recursive:true});
 const started=Date.now(),wall=()=>Date.now()-started;
 const log={name:options.name||scenario.name||'play',renderer:canvas?'canvas':'webgl',viewport:{width,height},gl:null,chrome:null,fps:[],warnings:[],notes:[],inputs:[],samples:[],screenshots:[],errors:[],startedAt:new Date(started).toISOString()};
 const say=(...a)=>{if(!quiet)console.log('[play '+(wall()/1000).toFixed(1)+'s]',...a)};
 const warn=text=>{log.warnings.push({t:wall(),text});console.warn('\n*** PLAY DRIVER WARNING: '+text+' ***\n')};

 // Chromium needs byte ranges to seek to the saved syllable in a take.
 const server=gameServer(root);
 const profile=await mkdtemp(path.join(tmpdir(),'rook-play-driver-'));
 let chrome=null,ws=null,sheetSocket=null,sampler=null,finished=false;
 const killChrome=()=>{try{if(chrome&&chrome.exitCode===null&&chrome.signalCode===null)chrome.kill('SIGKILL')}catch{}};
 const lastResort=()=>{killChrome();try{rmSync(profile,{recursive:true,force:true})}catch{}};
 let abort;const aborted=new Promise((_,reject)=>{abort=reject});aborted.catch(()=>{});
 const onSignal=signal=>abort(Error('Interrupted by '+signal));
 process.on('exit',lastResort);process.on('SIGINT',onSignal);process.on('SIGTERM',onSignal);
 const deadline=setTimeout(()=>abort(Error('Play run exceeded --max-seconds '+maxSeconds)),maxSeconds*1000);

 async function launch(software){
  const bin=process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome');
  const dir=await mkdtemp(path.join(profile,'browser-'));
  const gl=software?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:process.platform==='darwin'?['--use-gl=angle','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']:['--enable-gpu','--ignore-gpu-blocklist'];
  const child=spawn(bin,['--headless=new','--no-first-run','--no-default-browser-check','--disable-dev-shm-usage','--mute-audio','--autoplay-policy=no-user-gesture-required',
   '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--window-size='+width+','+height,
   ...gl,'--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:['ignore','ignore','pipe']});
  chrome=child;let tail='',failure;
  child.stderr.setEncoding('utf8');child.stderr.on('data',chunk=>{tail=(tail+chunk).slice(-2500)});child.on('error',error=>{failure=error});
  const until=Date.now()+30000;
  while(Date.now()<until&&!failure&&child.exitCode===null&&child.signalCode===null){
   const port=Number((await readFile(path.join(dir,'DevToolsActivePort'),'utf8').catch(()=>''))?.split('\n')[0]);
   if(port>0){
    try{const reply=await fetch('http://127.0.0.1:'+port+'/json/version',{signal:AbortSignal.timeout(2000)});if(reply.ok)return {endpoint:'http://127.0.0.1:'+port,version:(await reply.json()).Browser,flags:gl}}catch{}
   }
   await delay(100);
  }
  killChrome();
  throw Error('Chrome '+(software?'software':'hardware')+' launch failed ('+(failure?.message||child.signalCode||child.exitCode||'startup timed out')+') '+tail.trim());
 }
 async function connect(endpoint,onEvent){
  const target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT',signal:AbortSignal.timeout(20000)})).json();
  const socket=new WebSocket(target.webSocketDebuggerUrl),jobs=new Map();let serial=0;
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=()=>reject(Error('CDP socket failed'))});
  socket.onmessage=({data})=>{
   const msg=JSON.parse(data);
   if(!msg.id){onEvent?.(msg);return}
   const job=jobs.get(msg.id);if(!job)return;
   jobs.delete(msg.id);clearTimeout(job.timer);
   if(msg.error)job.reject(Error(job.method+': '+msg.error.message));else job.resolve(msg.result);
  };
  socket.onclose=()=>{for(const job of jobs.values()){clearTimeout(job.timer);job.reject(Error('CDP socket closed during '+job.method))}jobs.clear()};
  const send=(method,params={})=>new Promise((resolve,reject)=>{
   const id=++serial,timer=setTimeout(()=>{jobs.delete(id);reject(Error('CDP timeout: '+method))},30000);
   jobs.set(id,{resolve,reject,timer,method});socket.send(JSON.stringify({id,method,params}));
  });
  return {socket,send,id:target.id};
 }

 let send,sheetPage=null,endpoint,castListener,castError;
 const evaluate=async expression=>{
  const r=await send('Runtime.evaluate',{expression:String(expression),returnByValue:true,awaitPromise:true,userGesture:true});
  if(r.exceptionDetails)throw Error('Page evaluation failed: '+(r.exceptionDetails.exception?.description||r.exceptionDetails.text)+'\n  in: '+String(expression).slice(0,300));
  return r.result.value;
 };
 const record=(type,detail)=>{log.inputs.push({t:wall(),type,...detail})};
 const held=new Set();let modifiers=0,buttons=0,pointer={x:Math.round(width/2),y:Math.round(height/2)};
 const safeName=name=>String(name).replace(/[^\w.-]+/g,'-');

 const play={
  async phoneScreen(width,height,reverse=false,viewportHeight=height){
   if(![width,height,viewportHeight].every(n=>Number.isInteger(n)&&n>0)||viewportHeight>height)throw Error('Invalid screen size');
   await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
   await send('Emulation.setDeviceMetricsOverride',{width,height:viewportHeight,screenWidth:width,screenHeight:height,
    mobile:true,deviceScaleFactor:1,screenOrientation:width>height?
     (reverse?{type:'landscapeSecondary',angle:270}:{type:'landscapePrimary',angle:90}):{type:'portraitPrimary',angle:0}});
  },
  log,output,width,height,canvas,evaluate,
  // Separate diagnostic flights only. Collection deliberately stalls the page.
  async heapCheckpoint(label){
   const before=await send('Runtime.getHeapUsage');
   await send('HeapProfiler.collectGarbage');
   const after=await send('Runtime.getHeapUsage');
   const {profile}=await send('HeapProfiler.getSamplingProfile');
   const sites=[];
   function visit(node,stack){
    const f=node.callFrame;
    const path=[f.functionName||'@'+(f.lineNumber+1),...stack.slice(0,5)];
    if(node.selfSize)sites.push([node.selfSize,...path]);
    for(const child of node.children)visit(child,path);
   }
   visit(profile.head,[]);
   sites.sort((a,b)=>b[0]-a[0]);
   (log.heap??=[]).push({label,before,after,sites});
   say('Heap '+label+' '+Math.round(before.usedSize/1048576)+' → '+Math.round(after.usedSize/1048576)+' MiB, backing '+Math.round(after.backingStorageSize/1048576)+' MiB');
  },
  async screencast(listener){
   if(listener){
    if(castListener)throw Error('Already capturing a review flight');
    castError=null;castListener=listener;
    await send('Page.startScreencast',{format:'jpeg',quality:92,everyNthFrame:1});
   }else if(castListener){
    await send('Page.stopScreencast');
    castListener=null;
    if(castError)throw castError;
   }
  },
  wall,
  stage:(fn,...args)=>evaluate(typeof fn==='function'?'('+fn+')('+args.map(a=>JSON.stringify(a)).join(',')+')':fn),
  note(text){log.notes.push({t:wall(),text});say(text)},
  wait:ms=>delay(ms),
  async waitFor(expression,timeoutMs=10000,stepMs=100){
   const until=Date.now()+timeoutMs;
   for(;;){const value=await evaluate(expression);if(value)return value;if(Date.now()>until)throw Error('Timed out waiting for '+expression);await delay(stepMs)}
  },
  async insertText(text){
   await send('Input.insertText',{text});
   record('insertText',{text});
  },
  async keyDown(code){
   const row=keyTable[code];if(!row)throw Error('Unknown key code '+code);
   modifiers|=modifierBit[code]||0;
   await send('Input.dispatchKeyEvent',{type:'rawKeyDown',code,key:row[modifiers&8?1:0],windowsVirtualKeyCode:row[2],nativeVirtualKeyCode:row[2],location:row[3]||0,modifiers,autoRepeat:held.has(code),isKeypad:row[3]===3});
   held.add(code);record('keyDown',{code});
  },
  async keyUp(code){
   const row=keyTable[code];if(!row)throw Error('Unknown key code '+code);
   modifiers&=~(modifierBit[code]||0);
   if(code==='ShiftLeft'&&held.has('ShiftRight')||code==='ShiftRight'&&held.has('ShiftLeft'))modifiers|=8;
   await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:row[modifiers&8?1:0],windowsVirtualKeyCode:row[2],nativeVirtualKeyCode:row[2],location:row[3]||0,modifiers,isKeypad:row[3]===3});
   held.delete(code);record('keyUp',{code});
  },
  async tap(code,holdMs=60){await play.keyDown(code);await delay(holdMs);await play.keyUp(code)},
  hold:(code,ms)=>play.tap(code,ms),
  async chord(codes,holdMs=80){for(const code of codes){await play.keyDown(code);await delay(25)}await delay(holdMs);for(const code of [...codes].reverse())await play.keyUp(code)},
  async mouseMove(x,y,{steps=1,ms=0}={}){
   const from={...pointer};
   for(let i=1;i<=steps;i++){
    pointer={x:Math.round(from.x+(x-from.x)*i/steps),y:Math.round(from.y+(y-from.y)*i/steps)};
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:pointer.x,y:pointer.y,button:'none',buttons,modifiers,pointerType:'mouse'});
    if(ms)await delay(ms/steps);
   }
   record('mouseMove',{x:pointer.x,y:pointer.y,buttons});
  },
  async mouseDown(button='left',clickCount=1){
   buttons|=buttonBit[button];
   await send('Input.dispatchMouseEvent',{type:'mousePressed',x:pointer.x,y:pointer.y,button,buttons,modifiers,clickCount,pointerType:'mouse'});
   record('mouseDown',{button,x:pointer.x,y:pointer.y,buttons});
  },
  async mouseUp(button='left',clickCount=1){
   buttons&=~buttonBit[button];
   await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:pointer.x,y:pointer.y,button,buttons,modifiers,clickCount,pointerType:'mouse'});
   record('mouseUp',{button,x:pointer.x,y:pointer.y,buttons});
  },
  async click(x,y,button='left',holdMs=50){await play.mouseMove(x,y);await play.mouseDown(button);await delay(holdMs);await play.mouseUp(button)},
  async touch(x,y){
   await send('Emulation.setTouchEmulationEnabled',{enabled:true});
   await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await delay(70);
   await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   record('touch',{x,y});
  },
  async touchDown(x,y){
   await send('Emulation.setTouchEmulationEnabled',{enabled:true});
   await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   record('touchDown',{x,y});
  },
  async touchUp(){
   await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   record('touchUp',{});
  },
  async touchMove(x,y){
   const point={x,y};
   await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point]});
   record('touchMove',point);
  },
  async touchDrag(x,y,toX,toY,{steps=12,ms=300}={}){
   await play.touchDown(x,y);
   try{
    for(let i=1;i<=steps;i++){
     await delay(ms/steps);
     await play.touchMove(x+(toX-x)*i/steps,y+(toY-y)*i/steps);
    }
   }finally{await play.touchUp()}
  },
  async drag(x1,y1,x2,y2,{button='left',steps=12,ms=300,holdMs=0,release=true}={}){
   await play.mouseMove(x1,y1);await play.mouseDown(button);await play.mouseMove(x2,y2,{steps,ms});
   if(holdMs)await delay(holdMs);if(release)await play.mouseUp(button);
  },
  async wheel(deltaY,x=pointer.x,y=pointer.y,deltaX=0){
   pointer={x,y};await send('Input.dispatchMouseEvent',{type:'mouseWheel',x,y,deltaX,deltaY,buttons,modifiers,pointerType:'mouse'});record('wheel',{x,y,deltaY});
  },
  async releaseAll(){for(const code of [...held])await play.keyUp(code);for(const button of ['left','right','middle'])if(buttons&buttonBit[button])await play.mouseUp(button)},
  async clickSelector(selector,touch=false){
   const box=await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()`);
   if(!box||!box.w||!box.h)throw Error('No visible element for '+selector);
   await (touch?play.touch:play.click)(Math.round(box.x),Math.round(box.y));
  },
  reducedMotion:()=>send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]}),
  async freeFlight(){
   await play.waitFor(`mode==='home'&&!!ui.querySelector('[data-action="slot:free"]')`);
   await play.clickSelector('[data-action="slot:free"]');
   await play.waitFor("mode==='flight'&&!!flight&&!!p");
   say('Free Flight entered: '+await evaluate("p.system+' · '+ship().name+' · view '+flight.view"));
   // The first seconds load flight art and compile shaders; record that hitch, then wait for a steady rate.
   const first=await play.measureRate(1000,'first second of Free Flight (warm-up, art still loading)',false);
   let steady=first;
   for(let i=0;i<8&&(steady.simRate<.95||steady.fps<30);i++)steady=await play.measureRate(1000,'warm-up '+(i+1),false);
   log.warmup={firstSecond:first,settledAfterMs:wall()};
   return play.measureRate(2000,'steady Free Flight');
  },
  async loadSave(source,touch=false){
   let data=typeof source==='string'?JSON.parse(await readFile(source,'utf8')):source;
   const pilot=data.pilot||data;
   if(data.format&&!['sirius-pilot-3','rook-meridian-pilot-3'].includes(data.format))throw Error('Unrecognised pilot format '+data.format);
   // The same storage write the game's Restore pilot button performs, then the game's own menu starts the slot.
   const ok=await evaluate(`(()=>{const s=${JSON.stringify(pilot)};if(!validPilotRecord(s))return false;localStorage.setItem(slotKey(s.slot),JSON.stringify(s));p=null;showHome();return true})()`);
   if(!ok)throw Error('The game rejected this pilot record (validPilotRecord)');
   if(pilot.slot==='free')await play.clickSelector('[data-action="slot:free"]',touch);
   else{await play.clickSelector('[data-action="campaigns"]',touch);await play.waitFor(`!!ui.querySelector('[data-action="slot:${pilot.slot}"]')`);await play.clickSelector(`[data-action="slot:${pilot.slot}"]`,touch)}
   await play.waitFor("!!p&&mode!=='home'");await delay(400);
   const state=await evaluate("({mode,system:p.system,port:p.port,ship:ship().name,credits:p.credits})");
   say('Pilot loaded: '+JSON.stringify(state));return state;
  },
  async sample(label=''){
   const row={t:wall(),label,...await evaluate('__playSample()')};log.samples.push(row);return row;
  },
  startSampling(hz=2,label='auto'){
   play.stopSampling();let busy=false;
   sampler=setInterval(async()=>{if(busy||finished)return;busy=true;try{await play.sample(label)}catch{}busy=false},1000/hz);
  },
  stopSampling(){if(sampler)clearInterval(sampler);sampler=null},
  async measureRate(ms=2000,label='',loud=true){
   const read="({frames:window.__playFrames||0,simTime,mode,now:performance.now(),hidden:document.hidden,focus:document.hasFocus()})";
   const a=await evaluate(read);await delay(ms);const b=await evaluate(read);
   const seconds=(b.now-a.now)/1000,row={t:wall(),label,mode:b.mode,seconds:+seconds.toFixed(2),fps:+((b.frames-a.frames)/seconds).toFixed(1),simRate:+((b.simTime-a.simTime)/seconds).toFixed(3),hidden:b.hidden,focus:b.focus};
   log.fps.push(row);say('frame rate '+row.fps+' rAF/s · simTime '+row.simRate+' s per wall second · mode '+row.mode+(label?' · '+label:''));
   if(!loud)return row;
   if(a.mode==='flight'&&b.mode==='flight'&&(row.simRate<.9||row.simRate>1.1))warn('GAME IS NOT ADVANCING IN REAL TIME: simTime moved '+row.simRate+' s per wall second at '+row.fps+' frames per second ('+log.renderer+', '+(log.gl?.renderer||'unknown GL')+')');
   else if(b.mode==='flight'&&row.fps<30)warn('Low frame rate: '+row.fps+' frames per second ('+log.renderer+')');
   return row;
  },
  async frame(quality=90){
   const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality,optimizeForSpeed:true});
   return Buffer.from(data,'base64');
  },
  async shot(name){
   const began=Date.now(),file=path.join(output,safeName(name)+'.png'),{data}=await send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true});
   const captureMs=Date.now()-began;await writeFile(file,Buffer.from(data,'base64'));
   // Linked review pages have a media clock instead of a running simulation.
   const state=await evaluate("typeof simTime==='undefined'?{page:location.pathname,mediaTime:document.querySelector('video')?.currentTime??null}:({simTime,mode,view:flight?.view??null})");
   log.screenshots.push({t:wall(),name,file,captureMs,...state});say('shot '+file+(captureMs>1500?' (capture took '+captureMs+' ms; the game kept running meanwhile)':''));return file;
  },
  async sequence(name,count=8,intervalMs=250){
   const dir=path.join(output,safeName(name));await mkdir(dir,{recursive:true});
   const frames=[],begin=Date.now();
   for(let i=0;i<count;i++){
    const due=begin+i*intervalMs;if(Date.now()<due)await delay(due-Date.now());
    const [{data},state]=await Promise.all([send('Page.captureScreenshot',{format:'jpeg',quality:88,optimizeForSpeed:true}),evaluate("({simTime,speed:flight?.speed??0,bolts:bolts.length})")]);
    const file=path.join(dir,String(i).padStart(3,'0')+'.jpg');await writeFile(file,Buffer.from(data,'base64'));
    frames.push({file,t:wall(),label:'#'+i+'  +'+((Date.now()-begin)/1000).toFixed(2)+'s  sim '+state.simTime.toFixed(2)+'  spd '+Math.round(state.speed)+'  bolts '+state.bolts});
   }
   log.screenshots.push({t:wall(),name,sequence:frames.map(f=>f.file)});return frames;
  },
  /* Tile frames into one labelled image. This machine's ffmpeg may lack the
     drawtext filter, so the sheet is composed on a canvas in a second, blank
     browser tab; the game tab is not touched. */
  async sheet(name,frames,{cols,width:sheetWidth=2400}={}){
   if(!frames?.length)throw Error('No frames for sheet '+name);
   if(!sheetPage){sheetPage=await connect(endpoint);sheetSocket=sheetPage.socket}
   const run=async expression=>{const r=await sheetPage.send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('Sheet: '+(r.exceptionDetails.exception?.description||r.exceptionDetails.text));return r.result.value};
   cols=cols||Math.min(frames.length,frames.length<=4?frames.length:frames.length<=8?4:5);
   const rows=Math.ceil(frames.length/cols),tileW=Math.floor(Math.min(2400,sheetWidth)/cols),tileH=Math.round(tileW*height/width);
   await run(`(()=>{const c=window.sheet=document.createElement('canvas');c.width=${tileW*cols};c.height=${tileH*rows};const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);return true})()`);
   for(let i=0;i<frames.length;i++){
    const frame=typeof frames[i]==='string'?{file:frames[i],label:'#'+i}:frames[i],bytes=await readFile(frame.file);
    const mime=frame.file.endsWith('.png')?'image/png':'image/jpeg',x=(i%cols)*tileW,y=Math.floor(i/cols)*tileH;
    await run(`(async()=>{const img=new Image();img.src='data:${mime};base64,${bytes.toString('base64')}';await img.decode();const g=window.sheet.getContext('2d');
     g.drawImage(img,${x},${y},${tileW},${tileH});g.strokeStyle='#444';g.strokeRect(${x}+.5,${y}+.5,${tileW}-1,${tileH}-1);
     const text=${JSON.stringify(frame.label||'#'+i)};g.font='bold 15px Menlo,monospace';const w=g.measureText(text).width+12;g.fillStyle='rgba(0,0,0,.78)';g.fillRect(${x},${y},w,22);g.fillStyle='#ffe27a';g.fillText(text,${x}+6,${y}+16);return true})()`);
   }
   const data=await run("window.sheet.toDataURL('image/jpeg',.9).split(',')[1]"),file=path.join(output,safeName(name)+'.jpg');
   await writeFile(file,Buffer.from(data,'base64'));
   log.screenshots.push({t:wall(),name,sheet:file,frames:frames.length,size:[tileW*cols,tileH*rows]});say('sheet '+file+' ('+tileW*cols+'x'+tileH*rows+', '+frames.length+' frames)');return file;
  },
  errors:()=>log.errors.slice(),
  assertNoErrors(){if(log.errors.length)throw Error(log.errors.length+' page error(s):\n'+log.errors.map(e=>e.kind+': '+e.text).join('\n'))},
 };

 let failure=null;
 try{
  await Promise.race([aborted,(async()=>{
   await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
   const url='http://127.0.0.1:'+server.address().port+'/';
   const onEvent=msg=>{
    if(msg.method==='Page.screencastFrame'){
     const {sessionId,metadata,data}=msg.params;
     send('Page.screencastFrameAck',{sessionId}).catch(e=>{castError=e});
     if(!castError&&castListener)try{castListener(Buffer.from(data,'base64'),metadata.timestamp)}catch(e){castError=e}
     return;
    }
    if(msg.method==='Runtime.exceptionThrown'){const d=msg.params.exceptionDetails;log.errors.push({t:wall(),kind:'exception',text:d.exception?.description||d.text,url:d.url,line:d.lineNumber})}
    else if(msg.method==='Runtime.consoleAPICalled'&&['error','assert'].includes(msg.params.type))log.errors.push({t:wall(),kind:'console.'+msg.params.type,text:msg.params.args.map(a=>a.description??String(a.value)).join(' ')});
    else if(msg.method==='Log.entryAdded'&&msg.params.entry.level==='error')log.errors.push({t:wall(),kind:'log',text:msg.params.entry.text,url:msg.params.entry.url});
   };
   const open=async software=>{
    const browser=await launch(software);endpoint=browser.endpoint;
    const main=await connect(endpoint,onEvent);ws=main.socket;send=main.send;
    await send('Page.enable');await send('Runtime.enable');await send('Log.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
    await send('Emulation.setFocusEmulationEnabled',{enabled:true});
    if(process.env.ROOK_PHONE==='1')await play.phoneScreen(width,height);
    else await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    if(process.env.ROOK_TOUCH==='1')await send('Emulation.setTouchEmulationEnabled',{enabled:true});
    // Fresh pilot without touching a real save; frame counter beside the game loop; GL probe before any fallback is forced.
    await send('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(window,'localStorage',{get:()=>sessionStorage});
     window.__playFrames=0;(function tick(){window.__playFrames++;requestAnimationFrame(tick)})();
     window.__playGL=(()=>{try{const g=document.createElement('canvas').getContext('webgl');if(!g)return null;const x=g.getExtension('WEBGL_debug_renderer_info');return {renderer:x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),vendor:x?g.getParameter(x.UNMASKED_VENDOR_WEBGL):g.getParameter(g.VENDOR)}}catch(e){return null}})();
     ${canvas?"const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args)};":''}`});
    if(process.env.ROOK_HEAP_PROFILE==='1'){
     await send('HeapProfiler.enable');
     await send('HeapProfiler.startSampling',{samplingInterval:65536});
    }
    await send('Page.navigate',{url});await send('Page.bringToFront');
    await play.waitFor("document.readyState==='complete'&&typeof renderer!=='undefined'&&!!renderer&&typeof showHome==='function'",30000);
    const gl=await evaluate('window.__playGL');
    log.chrome={version:browser.version,flags:browser.flags,mode:software?'software':'hardware'};
    log.gl={...(gl||{renderer:null,vendor:null}),software:software||/swiftshader|llvmpipe|software/i.test(gl?.renderer||''),gameUsesWebGL:await evaluate('!!renderer.gl')};
    return gl;
   };
   let gl=null;
   if(!options.software){try{gl=await open(false)}catch(error){say('hardware GL start failed: '+error.message);try{ws?.close()}catch{}killChrome()}}
   if(!gl){if(!options.software){say('falling back to SwiftShader');try{ws?.close()}catch{}killChrome()}log.errors.length=0;gl=await open(true)}
   if(!canvas&&!log.gl.gameUsesWebGL)throw Error('The game did not create a WebGL renderer');
   if(canvas&&log.gl.gameUsesWebGL)throw Error('The Canvas fallback was requested but the game is using WebGL');
   if(log.gl.software)warn('Software GL ('+log.gl.renderer+'): frame rate is not representative of real hardware');
   say('renderer '+log.renderer+' · GL '+log.gl.renderer+' · '+log.chrome.version);
   await evaluate(pageHelpers);
   // Opt in on a separate run. The sampling overhead can bias rate checks.
   if(process.env.ROOK_CPU_PROFILE==='1'){
    await send('Performance.enable');
    const {metrics}=await send('Performance.getMetrics');
    // DevTools' CPU sample times are monotonic microseconds. Frame times
    // in the page use milliseconds since navigation.
    log.navigationStart=metrics.find(m=>m.name==='NavigationStart')?.value;
    await send('Profiler.enable');
    await send('Profiler.start');
    await scenario(play);
    const {profile}=await send('Profiler.stop');
    await writeFile(path.join(output,'browser.cpuprofile'),JSON.stringify(profile));
   }else await scenario(play);
  })()]);
 }catch(error){failure=error;log.failure=String(error?.stack||error)}
 finally{
  finished=true;clearTimeout(deadline);play.stopSampling();
  if(send&&ws?.readyState===1){
   try{await Promise.race([play.measureRate(1000,'end of run'),delay(4000)])}catch{}
   if(failure)try{await Promise.race([play.shot('failure'),delay(4000)])}catch{}
  }
  log.wallSeconds=+(wall()/1000).toFixed(1);
  await writeFile(path.join(output,'log.json'),JSON.stringify(log,null,1)).catch(error=>console.error('Could not write log.json',error.message));
  try{ws?.close()}catch{}try{sheetSocket?.close()}catch{}
  if(chrome&&chrome.exitCode===null&&chrome.signalCode===null){
   // 'exit', not 'close': helper processes keep the stderr pipe open after the browser is gone.
   const closed=new Promise(resolve=>chrome.once('exit',resolve));chrome.stderr.destroy();chrome.kill();
   const force=setTimeout(killChrome,2500);await closed;clearTimeout(force);
  }
  server.close();server.closeAllConnections();
  await rm(profile,{recursive:true,force:true,maxRetries:8,retryDelay:200}).catch(()=>{});
  process.off('exit',lastResort);process.off('SIGINT',onSignal);process.off('SIGTERM',onSignal);
 }
 say((failure?'FAILED':'finished')+' · log '+path.join(output,'log.json')+' · '+log.errors.length+' page error(s), '+log.warnings.length+' warning(s)');
 if(failure)throw failure;
 try{(await import('./prune-flight-reviews.mjs')).afterFlight()}
 catch(error){console.warn('Skipped local flight review cleanup:',error.message)}
 return log;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {values}=parseArgs({options:{scenario:{type:'string'},canvas:{type:'boolean'},software:{type:'boolean'},output:{type:'string'},width:{type:'string',default:'1440'},height:{type:'string',default:'900'},'max-seconds':{type:'string',default:'300'}}});
 if(!values.scenario){console.error('Usage: node scripts/play-driver.mjs --scenario <file.mjs> [--canvas] [--software] [--output <dir>] [--width 1440 --height 900] [--max-seconds 300]');process.exit(2)}
 try{
  const module=await import(pathToFileURL(path.resolve(values.scenario)).href);
  if(typeof module.default!=='function')throw Error('Scenario must export default async function(play)');
  await runPlay(module.default,{name:module.name||path.basename(values.scenario,'.mjs'),canvas:values.canvas,software:values.software,output:values.output,width:values.width,height:values.height,maxSeconds:values['max-seconds']});
  process.exit(0);
 }catch(error){console.error(error?.stack||error);process.exit(1)}
}
