// Phone driver: headless Chrome with device emulation and real (trusted) touch input.
// It serves the working tree itself, so no build and no other server is needed.
//   PHONE_PORT (default 8473)      static game server on 127.0.0.1
//   PHONE_CDP_PORT (default 9373)  Chrome remote debugging port
// Options: {canvas, preset:'iphone'|'android'|'iphone17-safari', dpr, orientation, port, cdpPort, chrome, hardware}
// An emulated phone is evidence for layout and touch handling in Blink. Its frame times
// describe the host compositor. Pass --hardware for host GPU timing; the default is SwiftShader.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {mkdtemp,rm,stat,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

export const presets={
 iphone:{width:390,height:844,dpr:3,platform:'iPhone',
  userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'},
 android:{width:412,height:915,dpr:2.625,platform:'Linux armv81',
  userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'},
 // The page area iPhone 17 Safari leaves visible around its bars, as measured in the iOS Simulator.
 'iphone17-safari':{width:402,height:714,landscape:{width:874,height:338},dpr:3,platform:'iPhone',
  userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'}
};
// isTrusted of the events each input method produces, checked by the survey's own probe too.
export const inputTrust={tap:'trusted',swipe:'trusted',touches:'trusted',evaluate:'synthesized'};

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const types={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.json':'application/json','.bin':'application/octet-stream'};

function serve(port){
 const server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost');
   const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
   if(!file.startsWith(root+path.sep)||!(await stat(file)).isFile())throw Error();
   res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
   createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end()}
 });
 return new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>resolve(server))});
}

export async function createDriver(options={}){
 const preset=presets[options.preset||'iphone'];
 if(!preset)throw Error('Unknown preset '+options.preset+' ('+Object.keys(presets).join(', ')+')');
 const port=Number(options.port||process.env.PHONE_PORT||8473),cdpPort=Number(options.cdpPort||process.env.PHONE_CDP_PORT||9373);
 const dpr=Number(options.dpr||preset.dpr);
 const bin=options.chrome||process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome');
 let orientation=options.orientation==='landscape'?'landscape':'portrait';
 const consoleErrors=[],active=new Map(),jobs=new Map();
 let server,child,closed,profile,ws,pageId,sequence=0;
 const endpoint='http://127.0.0.1:'+cdpPort;
 async function close(){
  for(const job of jobs.values())clearTimeout(job.timer);
  try{if(pageId)await fetch(endpoint+'/json/close/'+pageId,{signal:AbortSignal.timeout(3000)})}catch{}
  try{ws?.close()}catch{}
  if(child&&child.exitCode===null&&child.signalCode===null){
   child.kill();const force=setTimeout(()=>child.kill('SIGKILL'),2500);
   try{await closed}finally{clearTimeout(force)}
  }
  if(server){server.close();server.closeAllConnections()}
  if(profile)await rm(profile,{recursive:true,force:true,maxRetries:8,retryDelay:200});
 }
 try{
  server=await serve(port);
  profile=await mkdtemp(path.join(tmpdir(),'rook-phone-'));
  const graphics=options.hardware
   ? [...(process.platform==='darwin'?['--use-gl=angle','--use-angle=metal']:[]),'--enable-gpu','--ignore-gpu-blocklist']
   : ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
  child=spawn(bin,['--headless=new', '--mute-audio','--no-first-run','--no-default-browser-check','--disable-dev-shm-usage',...graphics,'--autoplay-policy=no-user-gesture-required','--remote-debugging-port='+cdpPort,'--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore']});
  closed=new Promise(resolve=>child.once('close',resolve));
  let up=false;
  for(let i=0;i<300&&child.exitCode===null;i++){
   try{if((await fetch(endpoint+'/json/version',{signal:AbortSignal.timeout(1000)})).ok){up=true;break}}catch{}
   await delay(100);
  }
  if(!up)throw Error('Chrome did not open its debugging port '+cdpPort);
  const page=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT',signal:AbortSignal.timeout(20000)})).json();
  pageId=page.id;ws=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
  ws.onmessage=({data})=>{
   const msg=JSON.parse(data);
   if(msg.method==='Runtime.exceptionThrown')consoleErrors.push('exception: '+(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text));
   else if(msg.method==='Runtime.consoleAPICalled'&&msg.params.type==='error')consoleErrors.push('console.error: '+msg.params.args.map(a=>a.value??a.description??'').join(' '));
   else if(msg.method==='Log.entryAdded'&&msg.params.entry.level==='error')consoleErrors.push('log: '+msg.params.entry.text+' '+(msg.params.entry.url||''));
   const job=jobs.get(msg.id);if(!job)return;
   jobs.delete(msg.id);clearTimeout(job.timer);
   if(msg.error)job.reject(Error(msg.error.message));else job.resolve(msg.result);
  };
 }catch(error){await close();throw error}
 const send=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++sequence,timer=setTimeout(()=>{jobs.delete(id);reject(Error('CDP timeout: '+method))},120000);
  jobs.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));
 });
 const metrics=()=>{
  const wide=orientation==='landscape',width=wide?preset.landscape?.width??preset.height:preset.width,height=wide?preset.landscape?.height??preset.width:preset.height;
  return send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:true,screenWidth:width,screenHeight:height,
   screenOrientation:wide?{type:'landscapePrimary',angle:90}:{type:'portraitPrimary',angle:0}});
 };
 async function evaluate(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
  return r.result.value;
 }
 const touch=(type,touchPoints)=>send('Input.dispatchTouchEvent',{type,touchPoints});
 const point=({id,x,y})=>({id,x,y,radiusX:8,radiusY:8,force:1});
 // phase: 'start' | 'move' | 'end' | 'cancel'. Fingers not named in a call stay where they are.
 async function touches(list){
  const ended=list.filter(t=>t.phase==='end'||t.phase==='cancel');
  if(ended.length){
   const kind=ended.some(t=>t.phase==='cancel')?'touchCancel':'touchEnd';
   for(const t of ended)active.delete(t.id);
   await touch(kind,active.size?ended.map(point):[]);
  }
  const started=list.filter(t=>t.phase==='start');
  if(started.length){for(const t of started)active.set(t.id,point(t));await touch('touchStart',[...active.values()])}
  const moved=list.filter(t=>t.phase==='move'&&active.has(t.id));
  if(moved.length){for(const t of moved)active.set(t.id,point(t));await touch('touchMove',[...active.values()])}
 }
 try{
  await send('Page.enable');await send('Runtime.enable');await send('Log.enable');
  await send('Emulation.setFocusEmulationEnabled',{enabled:true});
  await send('Emulation.setUserAgentOverride',{userAgent:preset.userAgent,platform:preset.platform});
  await metrics();
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Emulation.setEmitTouchEventsForMouse',{enabled:false}).catch(()=>{});
  if(options.canvas)await send('Page.addScriptToEvaluateOnNewDocument',{source:'const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args)};'});
  await send('Page.navigate',{url:'http://127.0.0.1:'+port+'/'});await send('Page.bringToFront');
 }catch(error){await close();throw error}
 return {
  name:'chrome-emulation',inputTrust,
  evaluate,touches,
  async tap(x,y){await touches([{id:0,x,y,phase:'start'}]);await delay(40);await touches([{id:0,x,y,phase:'end'}])},
  async swipe(x1,y1,x2,y2,ms=300){
   const steps=Math.max(2,Math.round(ms/16));
   await touches([{id:0,x:x1,y:y1,phase:'start'}]);
   for(let i=1;i<=steps;i++){await delay(ms/steps);await touches([{id:0,x:x1+(x2-x1)*i/steps,y:y1+(y2-y1)*i/steps,phase:'move'}])}
   await touches([{id:0,x:x2,y:y2,phase:'end'}]);
  },
  async rotate(next){
   if(next!=='portrait'&&next!=='landscape')throw Error('rotate: portrait or landscape');
   orientation=next;await metrics();await delay(250);
  },
  async screenshot(file){
   await mkdir(path.dirname(file),{recursive:true});
   // A loaded machine can stall one capture. Try once more before failing the shot.
   const {data}=await send('Page.captureScreenshot',{format:'png'}).catch(()=>send('Page.captureScreenshot',{format:'png'}));
   await writeFile(file,Buffer.from(data,'base64'));
  },
  viewport:()=>evaluate('({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,orientation:innerWidth>innerHeight?"landscape":"portrait"})'),
  // Extra to the shared interface: errors the browser reported outside page script.
  consoleErrors:()=>consoleErrors.splice(0),
  close
 };
}
export default createDriver;
