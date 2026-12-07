/* Frame-time, frame-pacing, mesh-count, CPU-profile and still-capture driver for the Canvas 2D
   (and, with --webgl, the WebGL) renderer. Launches its own headless Chrome and its own static
   server, stages a preview scene from scripts/previews/, then lets the game's real
   requestAnimationFrame loop run while the camera sways.

   node scripts/canvas-frame-times.mjs --scene kessel-strike,meridian-flight --throttle 1,4 --repeat 3
   node scripts/canvas-frame-times.mjs --survey [--scene a,b] --json survey.json
   node scripts/canvas-frame-times.mjs --scene kessel-strike --profile out.cpuprofile
   node scripts/canvas-frame-times.mjs --scene kessel-strike --capture dir [--advance 12] [--webgl]
   node scripts/canvas-frame-times.mjs --scene kessel-strike --inspect probe.js [--advance 8]
   node scripts/canvas-frame-times.mjs --scene kessel-strike --counts [--advance 12]
   --counts steps a fixed clock (no wall time involved) and reports, per frame, what the Canvas
   painter did inside renderer.finish: meshes, triangles, Canvas 2D calls, fill-style changes,
   comparison-sort callbacks, tiles created and bitmaps transferred, and sampled heap allocation.
   These are the same on a busy machine, unlike the timings.
   --inspect evaluates a file in the staged page before the loop starts, and prints the JSON of
   rookMeasure.report() after the frames have run.

   What the numbers are:
   - cpu: wall time of the game's own gameLoop(now) call on the main thread (simulation, mesh
     projection and Canvas 2D calls; not the browser's raster or compositing).
   - pacing: interval between the timestamps of successive requestAnimationFrame callbacks.
   --throttle uses Emulation.setCPUThrottlingRate. That slows the page's main thread only. It is
   a stand-in for a slower machine, not a measurement of one, and headless Chrome's frame pacing
   may differ from a visible window's. Every timing row carries the machine's 1-minute load
   average at its start and end: a timing taken with the load above the core count is not a
   frame time. */
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {readFile,mkdtemp,mkdir,rm,stat,writeFile} from 'node:fs/promises';
import {tmpdir,loadavg} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {parseArgs} from 'node:util';
import {scenes} from './previews/scenes.mjs';

const {values}=parseArgs({options:{
 scene:{type:'string'},throttle:{type:'string',default:'1'},frames:{type:'string',default:'180'},warm:{type:'string',default:'40'},
 repeat:{type:'string',default:'1'},webgl:{type:'boolean'},survey:{type:'boolean'},profile:{type:'string'},capture:{type:'string'},
 advance:{type:'string',default:'0'},still:{type:'boolean'},json:{type:'string'},root:{type:'string',default:'.'},port:{type:'string',default:'8321'},
 'disable-gpu':{type:'boolean'},inspect:{type:'string'},counts:{type:'boolean'},label:{type:'string',default:''},list:{type:'boolean'},width:{type:'string',default:'1440'},height:{type:'string',default:'900'}}});
if(values.list){console.log(Object.keys(scenes).join('\n'));process.exit(0)}
const names=values.scene?values.scene.split(','):values.survey?Object.keys(scenes).filter(name=>!scenes[name].motion):null;
if(!names)throw Error('Name one or more scenes with --scene, or use --survey');
for(const name of names)if(!Object.hasOwn(scenes,name))throw Error('Unknown scene '+name);
const rates=values.throttle.split(',').map(Number),frames=Number(values.frames),warm=Number(values.warm),repeat=Number(values.repeat);
const root=path.resolve(values.root),canvas=!values.webgl;
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg','.json':'application/json','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)||!(await stat(file)).isFile())throw Error();
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');createReadStream(file).pipe(res);
 }catch{res.writeHead(404).end()}
});
const profileDir=await mkdtemp(path.join(tmpdir(),'rook-frames-'));
let chrome;
async function launch(){
 const bin=process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome');
 const child=spawn(bin,['--headless=new', '--mute-audio','--no-first-run','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows',...(values['disable-gpu']?['--disable-gpu']:[]),'--window-size='+values.width+','+values.height,
  '--remote-debugging-port=0','--user-data-dir='+profileDir,'about:blank'],{stdio:['ignore','ignore','ignore']});
 chrome={process:child,closed:new Promise(resolve=>child.once('close',resolve))};
 const deadline=Date.now()+45000;
 while(Date.now()<deadline&&child.exitCode===null&&child.signalCode===null){
  const file=await readFile(path.join(profileDir,'DevToolsActivePort'),'utf8').catch(()=>null),port=Number(file?.split('\n')[0]);
  if(port>0){
   try{const reply=await fetch('http://127.0.0.1:'+port+'/json/version',{signal:AbortSignal.timeout(2000)});if(reply.ok)return 'http://127.0.0.1:'+port}catch{}
  }
  await delay(100);
 }
 throw Error('Chrome did not start');
}
async function closeBrowser(){
 if(!chrome)return;
 if(chrome.process.exitCode===null&&chrome.process.signalCode===null){
  chrome.process.kill();const force=setTimeout(()=>chrome.process.kill('SIGKILL'),2500);
  try{await chrome.closed}finally{clearTimeout(force)}
 }
}
// Runs before the game's scripts. The game loop stays parked until measure.on is set, as in the
// preview captures, so a scene is staged from a still clock. Once released, every real animation
// frame records its timestamp and the time spent inside gameLoop.
const inject=`(()=>{const browserFrame=window.requestAnimationFrame.bind(window);
 const measure=window.rookMeasure={on:false,frames:[],hook:null,counts:null};
 window.requestAnimationFrame=callback=>{
  if(typeof gameLoop!=='function'||callback!==gameLoop)return browserFrame(callback);
  if(!measure.on)return 0;
  return browserFrame(now=>{if(measure.hook)measure.hook(now);const start=performance.now();callback(now);measure.frames.push(now,start,performance.now())});
 };
 ${canvas?"const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:get.call(this,type,...args)};":''}
 Object.defineProperty(window,'localStorage',{value:sessionStorage});let seed=2026;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);})()`;
// The camera sways a few degrees so cached projections are exercised as they are in play.
const sway=`rookMeasure.step=0;rookMeasure.hook=()=>{const i=rookMeasure.step++;if(mode==='flight'){flight.yaw+=.0016*Math.cos(i*.045);flight.pitch+=.0006*Math.sin(i*.031);flight.cam=flight.cam}};`;
// Per-frame counts through the page's own renderer: meshes queued for the painter, meshes that
// reused a cached picture, triangles in the submitted meshes and triangle paths actually filled.
const counters=`(()=>{const r=renderer,c=rookMeasure.counts={frames:[],now:null};if(r.gl)return;
 const draw=r.drawCanvasMesh,finish=r.finish;let inside=false,paths=0,images=0;
 for(const proto of [CanvasRenderingContext2D.prototype,globalThis.OffscreenCanvasRenderingContext2D?.prototype].filter(Boolean)){
  const begin=proto.beginPath,image=proto.drawImage;
  proto.beginPath=function(){if(inside)paths++;return begin.call(this)};
  proto.drawImage=function(...args){if(inside)images++;return image.apply(this,args)};
 }
 r.drawCanvasMesh=function(o){const f=c.now;inside=true;paths=0;images=0;try{return draw.call(this,o)}finally{inside=false;
  if(f){const n=o.obj.m.p.length/9;f.meshes++;f.submitted+=n;f.drawn+=paths;if(!paths&&images)f.reused++;else if(images)f.tiled++;f.largest=Math.max(f.largest,n)}}};
 r.finish=function(...args){const f=c.now={queued:this.faces?.length||0,meshes:0,submitted:0,drawn:0,reused:0,tiled:0,largest:0,deck:!!args[0]};
  try{return finish.apply(this,args)}finally{c.frames.push(f);c.now=null}};
})()`;
// Deterministic work counts inside renderer.finish, for the same fixed-clock frames on any machine.
const tally=`(()=>{const r=renderer,t=rookMeasure.tally={frames:0,meshes:0,reusedPictures:0,tilesRastered:0,trianglesSubmitted:0,trianglesFilled:0,
  fill:0,beginPath:0,moveTo:0,lineTo:0,closePath:0,fillStyleSets:0,drawImage:0,getContext:0,transferToImageBitmap:0,tilesCreated:0,sortCallbacks:0};
 if(r.gl)return;let inside=false,mesh=false,paths=0,images=0;
 for(const proto of [CanvasRenderingContext2D.prototype,globalThis.OffscreenCanvasRenderingContext2D?.prototype].filter(Boolean)){
  for(const name of ['fill','beginPath','moveTo','lineTo','closePath','drawImage']){
   const original=proto[name];
   proto[name]=function(...a){if(inside){t[name]++;if(mesh){if(name==='beginPath')paths++;if(name==='drawImage')images++}}return original.apply(this,a)};
  }
  const style=Object.getOwnPropertyDescriptor(proto,'fillStyle');
  Object.defineProperty(proto,'fillStyle',{...style,set(v){if(inside)t.fillStyleSets++;style.set.call(this,v)}});
 }
 for(const proto of [HTMLCanvasElement.prototype,globalThis.OffscreenCanvas?.prototype].filter(Boolean)){
  const get=proto.getContext;proto.getContext=function(...a){if(inside)t.getContext++;return get.apply(this,a)};
 }
 if(globalThis.OffscreenCanvas){
  const transfer=OffscreenCanvas.prototype.transferToImageBitmap;
  OffscreenCanvas.prototype.transferToImageBitmap=function(){if(inside)t.transferToImageBitmap++;return transfer.call(this)};
  globalThis.OffscreenCanvas=new Proxy(OffscreenCanvas,{construct(target,a){if(inside)t.tilesCreated++;return new target(...a)}});
 }
 const sort=Array.prototype.sort;
 Array.prototype.sort=function(compare){return mesh&&compare?sort.call(this,(a,b)=>{t.sortCallbacks++;return compare(a,b)}):sort.call(this,compare)};
 const draw=r.drawCanvasMesh,finish=r.finish;
 r.drawCanvasMesh=function(o){mesh=true;paths=0;images=0;try{return draw.call(this,o)}finally{mesh=false;
  t.meshes++;t.trianglesSubmitted+=o.obj.m.p.length/9;t.trianglesFilled+=paths;if(!paths&&images)t.reusedPictures++;else if(images)t.tilesRastered++}};
 r.finish=function(...a){inside=true;try{return finish.apply(this,a)}finally{inside=false;t.frames++}};
})()`;
const quantile=(sorted,q)=>sorted[Math.min(sorted.length-1,Math.max(0,Math.ceil(q*sorted.length)-1))];
const round=v=>Math.round(v*100)/100;
function summary(list){
 const sorted=[...list].sort((a,b)=>a-b);
 return {median:round(quantile(sorted,.5)),p95:round(quantile(sorted,.95)),max:round(sorted.at(-1)),over:round(100*sorted.filter(v=>v>16.7).length/sorted.length)};
}
async function openPage(endpoint,name){
 const page=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT',signal:AbortSignal.timeout(20000)})).json();
 const ws=new WebSocket(page.webSocketDebuggerUrl),jobs=new Map(),errors=[];
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 let sequence=0;
 ws.onmessage=({data})=>{
  const msg=JSON.parse(data);
  if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text);
  const job=jobs.get(msg.id);if(!job)return;
  jobs.delete(msg.id);clearTimeout(job.timer);
  if(msg.error)job.reject(Error(msg.error.message));else job.resolve(msg.result);
 };
 const send=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++sequence,timer=setTimeout(()=>{jobs.delete(id);reject(Error('Timeout '+name+' '+method))},120000);
  jobs.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));
 });
 const evaluate=async expression=>{
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
  if(r.exceptionDetails)throw Error(name+' '+(r.exceptionDetails.exception?.description||r.exceptionDetails.text));
  return r.result.value;
 };
 const close=async()=>{for(const job of jobs.values())clearTimeout(job.timer);ws.close();await fetch(endpoint+'/json/close/'+page.id,{signal:AbortSignal.timeout(10000)}).catch(()=>{})};
 return {send,evaluate,close,errors};
}
async function stage(tab,name,url){
 const {send,evaluate}=tab,scene=scenes[name];
 await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
 await send('Page.enable');await send('Runtime.enable');await send('Emulation.setFocusEmulationEnabled',{enabled:true});
 await send('Emulation.setDeviceMetricsOverride',{width:Number(values.width),height:Number(values.height),deviceScaleFactor:1,mobile:false,...scene.viewport});
 if(scene.viewport?.mobile)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await send('Page.addScriptToEvaluateOnNewDocument',{source:inject});
 await send('Page.navigate',{url});await send('Page.bringToFront');
 let ready=false;
 for(let i=0;i<300;i++){if(await evaluate("document.readyState==='complete'&&typeof renderer!=='undefined'&&!!renderer")){ready=true;break}await delay(100)}
 if(!ready)throw Error('Game failed to start');
 for(const [kind,file] of [['documentation','documentation.js'],['custody','custody.js'],['cockpit','cockpit.js']])
  if(scene.kind===kind)await evaluate(await readFile(new URL('./previews/'+file,import.meta.url),'utf8'));
 await evaluate(await readFile(new URL('./previews/setup.js',import.meta.url),'utf8'));
 await evaluate('preparePreview('+JSON.stringify(scene)+')');
 if(tab.errors.length)throw Error(name+' '+tab.errors.join('\n'));
 return evaluate("({mode,page:typeof page==='string'?page:null,webgl:!!renderer.gl,width:space.width,height:space.height,view:flight?.view||null,hidden:document.hidden})");
}
// Lets the real loop run and returns [timestamp,start,end] triples for the frames after warm-up.
async function run(tab,count){
 const {evaluate}=tab;
 await evaluate(sway+'rookMeasure.frames=[];if(rookMeasure.counts)rookMeasure.counts.frames=[];rookMeasure.on=true;requestAnimationFrame(gameLoop);0');
 const deadline=Date.now()+Math.max(60000,count*400);
 while(Date.now()<deadline){if(await evaluate('rookMeasure.frames.length/3')>=count)break;await delay(200)}
 const data=await evaluate('rookMeasure.on=false;rookMeasure.frames');
 if(data.length/3<count)throw Error('Only '+data.length/3+' of '+count+' frames arrived before the deadline');
 const cpu=[],pacing=[];
 for(let i=warm*3;i<count*3;i+=3){cpu.push(data[i+2]-data[i+1]);pacing.push(data[i]-data[i-3])}
 return {cpu,pacing,seconds:(data[count*3-3]-data[warm*3])/1000};
}
function medianCounts(list){
 if(!list?.length)return null;
 const mid=key=>{const s=list.map(f=>f[key]).sort((a,b)=>a-b);return s[s.length>>1]};
 return {queued:mid('queued'),meshes:mid('meshes'),reused:mid('reused'),tiled:mid('tiled'),submitted:mid('submitted'),drawn:mid('drawn'),largest:mid('largest'),deck:list.at(-1).deck};
}
const results=[];
let endpoint;
// An interrupted run must not leave its browser behind.
for(const signal of ['SIGINT','SIGTERM','SIGHUP'])process.once(signal,()=>{chrome?.process.kill('SIGKILL');process.exit(130)});
try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(Number(values.port),'127.0.0.1',resolve)});
 endpoint=await launch();
 const url='http://127.0.0.1:'+server.address().port+'/';
 const label=(values.label?values.label+' ':'')+(canvas?'Canvas':'WebGL')+(values['disable-gpu']?' (--disable-gpu)':'');
 if(!values.survey&&!values.capture&&!values.profile&&!values.inspect&&!values.counts){
  // Pacing of an empty page: shows whether this browser's animation frames follow a display rate.
  const tab=await openPage(endpoint,'idle');
  try{
   await tab.send('Page.enable');await tab.send('Emulation.setFocusEmulationEnabled',{enabled:true});await tab.send('Page.navigate',{url:'about:blank'});await delay(300);
   const idle=await tab.evaluate(`new Promise(resolve=>{const t=[];const tick=now=>{t.push(now);t.length<150?requestAnimationFrame(tick):resolve(t)};requestAnimationFrame(tick)})`);
   const gaps=idle.slice(31).map((v,i)=>v-idle[i+30]);
   const idleSummary=summary(gaps);results.push({kind:'idle',label,...idleSummary});
   console.log('Idle page requestAnimationFrame interval: median '+idleSummary.median+' ms, p95 '+idleSummary.p95+' ms, max '+idleSummary.max+' ms ('+round(1000/idleSummary.median)+' Hz)');
  }finally{await tab.close()}
 }
 for(const name of names){
  if(values.survey){
   const tab=await openPage(endpoint,name);
   try{
    const state=await stage(tab,name,url);await tab.evaluate(counters);
    const {cpu}=await run(tab,warm+24);
    const counts=medianCounts(await tab.evaluate('rookMeasure.counts.frames.slice(-24)'));
    const row={kind:'survey',scene:name,...state,after:await tab.evaluate('mode'),cpuMedian:summary(cpu).median,...counts};results.push(row);
    console.log(JSON.stringify(row));
   }catch(error){console.error('FAILED '+name+': '+error.message);results.push({kind:'survey',scene:name,error:error.message})}
   finally{await tab.close()}
   continue;
  }
  if(values.capture){
   const tab=await openPage(endpoint,name);
   try{
    const state=await stage(tab,name,url);await mkdir(values.capture,{recursive:true});
    // A fixed clock step and the same camera sway give the same frames on every run.
    const steps=Number(values.advance);
    if(steps)await tab.evaluate(sway+'for(let i=0;i<'+steps+';i++){rookMeasure.hook();gameLoop(lastRender+1000/60)}0');
    const stem=path.join(values.capture,name+'-'+(values.label?values.label+'-':'')+(canvas?'canvas':'webgl')+(steps?'-step'+steps:''));
    if(canvas){
     const data=await tab.evaluate("space.toDataURL('image/png').split(',')[1]");
     await writeFile(stem+'-space.png',Buffer.from(data,'base64'));
    }
    const shot=await tab.send('Page.captureScreenshot',{format:'png'});
    await writeFile(stem+'.png',Buffer.from(shot.data,'base64'));
    console.log('Captured '+name+' '+JSON.stringify(state)+' to '+stem+'.png');
   }catch(error){console.error('FAILED '+name+': '+error.message);process.exitCode=1}
   finally{await tab.close()}
   continue;
  }
  if(values.profile){
   const tab=await openPage(endpoint,name);
   try{
    const state=await stage(tab,name,url);
    await run(tab,warm);
    await tab.send('Profiler.enable');await tab.send('Profiler.setSamplingInterval',{interval:100});await tab.send('Profiler.start');
    const {cpu}=await run(tab,frames);
    const {profile}=await tab.send('Profiler.stop');
    await writeFile(values.profile,JSON.stringify(profile));
    const self=new Map(),byId=new Map(profile.nodes.map(n=>[n.id,n]));let total=0;
    profile.samples.forEach((id,i)=>{
     const n=byId.get(id),f=n.callFrame,dt=profile.timeDeltas[i]/1000;total+=dt;
     const key=(f.functionName||'(anonymous)')+' '+f.url.split('/').pop()+':'+(f.lineNumber+1)+':'+(f.columnNumber+1);
     self.set(key,(self.get(key)||0)+dt);
    });
    const rows=[...self].sort((a,b)=>b[1]-a[1]).slice(0,28).map(([key,ms])=>({function:key,selfMs:round(ms),share:round(100*ms/total)}));
    console.log(name+' '+label+' '+JSON.stringify(state)+': profiled '+frames+' frames, '+round(total)+' ms sampled, frame cpu '+JSON.stringify(summary(cpu)));
    for(const row of rows)console.log(String(row.selfMs).padStart(9)+' ms '+String(row.share).padStart(6)+'%  '+row.function);
    results.push({kind:'profile',scene:name,label,total:round(total),frames,rows});
   }finally{await tab.close()}
   continue;
  }
  if(values.counts){
   const tab=await openPage(endpoint,name);
   try{
    const state=await stage(tab,name,url),steps=Number(values.advance)||12;
    // Four unrecorded frames settle the picture caches, then the counted frames run on a fixed clock.
    await tab.evaluate(sway+'for(let i=0;i<4;i++){rookMeasure.hook();gameLoop(lastRender+1000/60)}0');
    await tab.evaluate(tally);
    await tab.send('HeapProfiler.enable');
    await tab.send('HeapProfiler.startSampling',{samplingInterval:4096,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
    await tab.evaluate('for(let i=0;i<'+steps+';i++){rookMeasure.hook();gameLoop(lastRender+1000/60)}0');
    const {profile}=await tab.send('HeapProfiler.stopSampling');
    const bytes=profile.samples.reduce((sum,sample)=>sum+sample.size,0);
    const totals=await tab.evaluate('rookMeasure.tally'),row={kind:'counts',scene:name,label,mode:state.mode,frames:totals.frames};
    for(const [key,value] of Object.entries(totals))if(key!=='frames')row[key]=Math.round(value/totals.frames);
    row.sampledHeapKilobytes=Math.round(bytes/totals.frames/1024);
    results.push(row);console.log(JSON.stringify(row));
   }catch(error){console.error('FAILED '+name+': '+error.message);results.push({kind:'counts',scene:name,label,error:error.message})}
   finally{await tab.close()}
   continue;
  }
  if(values.inspect){
   const tab=await openPage(endpoint,name);
   try{
    await stage(tab,name,url);await tab.evaluate(await readFile(values.inspect,'utf8'));
    // With --advance the frames run on a fixed clock, so two runs audit the same frames.
    const steps=Number(values.advance);
    if(steps)await tab.evaluate(sway+'for(let i=0;i<'+steps+';i++){rookMeasure.hook();gameLoop(lastRender+1000/60)}0');
    else await run(tab,warm+frames);
    console.log(name+' '+JSON.stringify(await tab.evaluate('rookMeasure.report()'),null,1));
   }finally{await tab.close()}
   continue;
  }
  for(let pass=0;pass<repeat;pass++)for(const rate of rates){
   const tab=await openPage(endpoint,name);
   try{
    const state=await stage(tab,name,url),loadBefore=round(loadavg()[0]);
    await tab.send('Emulation.setCPUThrottlingRate',{rate});
    const {cpu,pacing,seconds}=await run(tab,warm+frames);
    const row={kind:'timing',scene:name,label,rate,pass,mode:state.mode,after:await tab.evaluate('mode'),size:state.width+'x'+state.height,frames:cpu.length,
     fps:round(cpu.length/seconds),cpu:summary(cpu),pacing:summary(pacing),loadBefore,loadAfter:round(loadavg()[0])};
    results.push(row);
    console.log(name+' | '+label+' | '+rate+'x | run '+(pass+1)+' | '+row.mode+' | cpu median '+row.cpu.median+' p95 '+row.cpu.p95+' max '+row.cpu.max+' over16.7 '+row.cpu.over+'% | pacing median '+row.pacing.median+' p95 '+row.pacing.p95+' max '+row.pacing.max+' over16.7 '+row.pacing.over+'% | '+row.fps+' frames/s | load '+row.loadBefore+' to '+row.loadAfter);
   }catch(error){console.error('FAILED '+name+' '+rate+'x: '+error.message);results.push({kind:'timing',scene:name,label,rate,pass,error:error.message})}
   finally{await tab.close()}
  }
 }
 if(values.json)await writeFile(values.json,JSON.stringify(results,null,1));
}finally{
 await closeBrowser();server.close();server.closeAllConnections();
 await rm(profileDir,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
