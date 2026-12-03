// Capture the deployed build with a separate browser profile; Node 22, Chrome.
import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {access,readFile,mkdtemp,mkdir,rename,rm,stat,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {parseArgs} from 'node:util';
import {scenes} from './previews/scenes.mjs';

const {values}=parseArgs({options:{only:{type:'string'},video:{type:'boolean'},stills:{type:'string'},list:{type:'boolean'},output:{type:'string',default:'dist/previews'}}});
if(values.stills&&!values.video)throw Error('--stills requires --video');
const filmStills=new Map([[25,'frostline-gate'],[138,'jump-tunnel']]);
const names=values.video?[]:values.only?.split(',')??Object.keys(scenes);
for(const name of names)if(!Object.hasOwn(scenes,name))throw Error('Unknown preview '+name);
if(values.list){console.log(names.join('\n'));process.exit(0)}
const root=path.resolve('dist');
await access(path.join(root,'index.html'));
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg','.json':'application/json'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)||!(await stat(file)).isFile())throw Error();
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');createReadStream(file).pipe(res);
 }catch{res.writeHead(404).end()}
});
const profile=await mkdtemp(path.join(tmpdir(),'rook-capture-'));
await mkdir(path.dirname(path.resolve(values.output)),{recursive:true});
const drafts=await mkdtemp(path.join(path.dirname(path.resolve(values.output)),'.rook-previews-'));
let chrome,endpoint;
async function capture(name,url,take){
 const page=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();
 const ws=new WebSocket(page.webSocketDebuggerUrl),jobs=new Map(),errors=[];
 try{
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
   const id=++sequence,timer=setTimeout(()=>reject(Error('Timeout '+name+' '+method)),90000);
   jobs.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));
  });
  const evaluate=async expression=>{
   const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
   if(r.exceptionDetails)throw Error(name+' '+(r.exceptionDetails.exception?.description||r.exceptionDetails.text));
   return r.result.value;
  };
  await send('Page.enable');await send('Runtime.enable');await send('Emulation.setFocusEmulationEnabled',{enabled:true});
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false,...scenes[name]?.viewport});
  if(scenes[name]?.viewport?.mobile)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.requestAnimationFrame=()=>0;
   Object.defineProperty(window,'localStorage',{value:sessionStorage});let seed=2026;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);`});
  await send('Page.navigate',{url});
  let ready=false;
  for(let i=0;i<200;i++){if(await evaluate("document.readyState==='complete'&&typeof renderer!=='undefined'&&!!renderer")){ready=true;break}await delay(100)}
  if(!ready)throw Error('Game failed to start');
  if(take){
   await evaluate(await readFile(new URL('./previews/frostline.js',import.meta.url),'utf8'));
   if(take==='sound'){
    // The audio pass plays back at wall-clock speed, independent of GPU speed.
    await evaluate('frostlineFlight().then(f=>globalThis.frostlineAudioFlight=f)');
    const data=await evaluate('frostlineSound()');await writeFile(path.join(drafts,'audio.webm'),Buffer.from(data,'base64'));
   }else{
    await evaluate('frostlineFlight().then(f=>globalThis.previewFlight=f)');
    for(let i=0;i<180;i++){
     await evaluate('previewFlight.step(true)');
     const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:95});
     await writeFile(path.join(drafts,String(i).padStart(3,'0')+'.jpg'),Buffer.from(data,'base64'));
     if(values.stills&&filmStills.has(i)){
      const still=await send('Page.captureScreenshot',{format:'webp',quality:90});
      await writeFile(path.join(drafts,filmStills.get(i)+'.webp'),Buffer.from(still.data,'base64'));
     }
    }
    const state=await evaluate('previewFlight.result()');
    if(!state.entered||!state.tunnel||!state.exited)throw Error('Incomplete crossing '+JSON.stringify(state));
   }
   if(errors.length)throw Error(errors.join('\n'));return;
  }
  if(scenes[name].kind==='custody')await evaluate(await readFile(new URL('./previews/custody.js',import.meta.url),'utf8'));
  if(scenes[name].kind==='cockpit')await evaluate(await readFile(new URL('./previews/cockpit.js',import.meta.url),'utf8'));
  await evaluate(await readFile(new URL('./previews/setup.js',import.meta.url),'utf8'));
  await evaluate('preparePreview('+JSON.stringify(scenes[name])+')');
  if(errors.length)throw Error(name+' '+errors.join('\n'));
  if(await evaluate("mode==='menu'&&page==='pause'"))throw Error(name+' lost focus before capture');
  const selector=scenes[name].clip;
  const clip=selector&&await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:Math.floor(r.left)-14,y:Math.floor(r.top)-12,width:Math.ceil(r.width)+28,height:Math.ceil(r.height)+24,scale:1}})()`);
  const shot=await send('Page.captureScreenshot',{format:'webp',quality:90,...(clip?{clip}:{})});
  await writeFile(path.join(drafts,name+'.webp'),Buffer.from(shot.data,'base64'));console.log('Captured '+name);
 }finally{for(const job of jobs.values())clearTimeout(job.timer);ws.close();await fetch(endpoint+'/json/close/'+page.id)}
}
try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 endpoint=process.env.ROOK_CDP_URL;
 if(!endpoint){
  const bin=process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome');
  chrome=spawn(bin,['--headless=new','--no-first-run','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
  let launchError;chrome.on('error',e=>{launchError=e});
  for(let i=0;i<200;i++){
   if(launchError)throw launchError;if(chrome.exitCode!==null)throw Error('Chrome exited '+chrome.exitCode);
   const port=await readFile(path.join(profile,'DevToolsActivePort'),'utf8').catch(()=>null);
   if(port){endpoint='http://127.0.0.1:'+port.split('\n')[0];break}await delay(100);
  }
  if(!endpoint)throw Error('Chrome did not open its debugging port');
 }
 const url='http://127.0.0.1:'+server.address().port+'/';
 if(values.video){
  await capture('frostline-crossing',url,'frames');await capture('frostline-crossing',url,'sound');
  execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','30','-i','%03d.jpg','-i','audio.webm','-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-af','apad','-t','6','-movflags','+faststart','frostline-crossing.mp4'],{cwd:drafts,stdio:'inherit'});
  if(values.stills){
   await mkdir(values.stills,{recursive:true});
   for(const name of filmStills.values())await rename(path.join(drafts,name+'.webp'),path.join(values.stills,name+'.webp'));
  }
  await mkdir(values.output,{recursive:true});
  await rename(path.join(drafts,'frostline-crossing.mp4'),path.join(values.output,'frostline-crossing.mp4'));
  console.log('Recorded six seconds of cockpit flight and game audio');
 }
 for(const name of names)await capture(name,url);
 await mkdir(values.output,{recursive:true});
 for(const name of names)await rename(path.join(drafts,name+'.webp'),path.join(values.output,name+'.webp'));
}finally{
 if(chrome&&chrome.exitCode===null&&chrome.pid){const closed=new Promise(r=>chrome.once('exit',r));chrome.kill();await closed}
 server.close();server.closeAllConnections();await rm(profile,{recursive:true,force:true,maxRetries:8,retryDelay:200});await rm(drafts,{recursive:true,force:true});
}
