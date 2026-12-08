// node scripts/play/harbor-hull-reflection.mjs <compiled game> <proof directory> [webgl|canvas]
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {cueHarborCrossing} from '../previews/harbor-motion.mjs';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const [build,out,engine='webgl']=process.argv.slice(2);
if(!build||!out||!['webgl','canvas'].includes(engine))throw Error('Supply a compiled game, output directory and webgl or canvas.');
await mkdir(out,{recursive:true});
const port=Number(process.env.ROOK_CAPTURE_PORT)||(engine==='canvas'?29982:29984);
const width=1280,height=800;
const shots=[6,10.25];
const pathname=name=>path.join(out,name+'.png');
function pixels(file){
 const data=execFileSync('ffmpeg',['-nostdin','-v','error','-i',file,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:width*height*4});
 assert.equal(data.length,width*height*3);return data;
}
function compare(on,off,pose){
 const result={changed:0,above3:0,above10:0,fore:0,mid:0,aft:0,outside:0,aboveWaterline:0,
  max:0,bounds:[width,height,-1,-1]};
 const [left,top,right,bottom]=pose.bounds;
 for(let k=0;k<on.length;k+=3){
  const difference=Math.max(Math.abs(on[k]-off[k]),Math.abs(on[k+1]-off[k+1]),Math.abs(on[k+2]-off[k+2]));
  if(!difference)continue;
  const x=k/3%width,y=Math.floor(k/3/width),bounds=result.bounds;
  if(x<left||x>right||y<top||y>bottom)result.outside++;
  const seam=pose.waterline;
  for(let i=1;i<seam.length;i++){
   const [x1,y1]=seam[i-1],[x2,y2]=seam[i];
   if(x<x1||x>x2)continue;
   if(y<y1+(y2-y1)*(x-x1)/(x2-x1)-3)result.aboveWaterline++;
   break;
  }
  result.changed++;result.max=Math.max(result.max,difference);
  bounds[0]=Math.min(x,bounds[0]);bounds[1]=Math.min(y,bounds[1]);bounds[2]=Math.max(x,bounds[2]);bounds[3]=Math.max(y,bounds[3]);
  if(difference<3)continue;
  result.above3++;if(difference>=10)result.above10++;
  const fraction=(x-pose.bow)/(pose.stern-pose.bow);
  result[fraction<1/3?'fore':fraction<2/3?'mid':'aft']++;
 }
 return result;
}
const server=await startServer(build,port);
let chrome;
try{
 chrome=await startChrome(port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 const tab=await Tab.open(chrome.endpoint,60000),ev=source=>tab.evaluate(source,60000);
 await tab.send('Page.enable');await tab.send('Runtime.enable');
 await tab.send('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1});
 await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:`
  const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);
  let randomState=2026;Math.random=()=>((randomState=Math.imul(randomState,1664525)+1013904223>>>0)/4294967296);
  ${engine==='canvas'?`const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /webgl/i.test(kind)?null:get.call(this,kind,...args)};`:''}`});
 const setup=await readFile(new URL('../previews/setup.js',import.meta.url),'utf8');
 const receipt={engine,buildSHA256:createHash('sha256').update(await readFile(path.join(build,'src/rook-meridian.js'))).digest('hex'),width,height,shots:{}};
 for(const cold of [false,true]){
  if(cold)await tab.send('Page.reload',{ignoreCache:true});else await tab.send('Page.navigate',{url:server.url});
  await tab.waitFor("document.readyState==='complete'&&typeof mode!=='undefined'&&mode==='home'");
  if(!cold){
   await ev(setup);
   await ev("preparePreview({kind:'portApron',system:'Stuttgart',port:'Stuttgart',walkApron:true,nativePixels:true})");
   receipt.registry=await ev('p.hullRegistry');
   receipt.start=await cueHarborCrossing(ev);
  }else{
   await ev("prefs.quality='native';ui.querySelector('[data-action=\"slot:free\"]').click();ui.querySelector('[data-action=apron]').click();renderPortVista();true");
   await tab.waitFor("renderPortVista();!!dockVista.camera.atmosphere?.water?.wake");
   assert.equal(await ev('p.hullRegistry'),receipt.registry);
   receipt.restoredClock=await ev('dockVista.elapsed');assert.equal(receipt.restoredClock,receipt.savedClock);
   assert.equal(await ev("p.port==='Stuttgart'&&ui.classList.contains('apron-view')"),true);
  }
  assert.equal(await ev('!!renderer.gl'),engine==='webgl');
  await ev(`const originalHullMirror=paintHarborHullMirror;
   let mirrorMode="on",visits=0,mirrorMs=0;
   paintHarborHullMirror=function(g,b,p,t,sx,sy,water){
    visits++;
    if(mirrorMode==="prior")return paintHarborBroadsideMirror(g,b,p,t,sx,sy,water);
    if(mirrorMode!=="off"){
     const before=performance.now(),result=originalHullMirror(g,b,p,t,sx,sy,water);
     mirrorMs=performance.now()-before;return result;
    }
    const wake=water.wake;
    try{water.wake=null;return originalHullMirror(g,b,p,t,sx,sy,water)}
    finally{water.wake=wake}
   };
   globalThis.reflectionFrame=mode=>{
    const s=dockVista.camera.atmosphere,w=s.water,b=s.boat,wake=w.wake;
    mirrorMode=mode;visits=0;s.last=-1;renderer.horizonFrame=-1;renderPortVista();
    if(visits!==1||!wake.active||w.wake!==wake)throw Error('Failed to isolate one active hull mirror');
    const p=harborVesselPose(b,dockVista.elapsed,w),[ox,oy,vw,vh]=renderer.surfacePlateRect;
    const rect=renderer.canvas.getBoundingClientRect();
    const screen=point=>{const [x,y]=harborWaterline(b,p,point);return [rect.x+(x/w.pw-ox)/vw*rect.width,rect.y+(y/(s.canvas.height/s.sy)-oy)/vh*rect.height]};
    const x=b.tile.x/s.sx,y=b.mirror.top,r=x+b.mirror.sheet.width/s.sx,d=y+b.mirror.sheet.height/s.sy;
    const corners=[[x,y],[r,y],[x,d],[r,d]].map(screen),xs=corners.map(a=>a[0]),ys=corners.map(a=>a[1]);
    // Include wave displacement and the resampling footprint at the image edges.
    return {elapsed:dockVista.elapsed,waterline:b.waterline.map(screen),bow:screen(b.bow)[0],stern:screen(b.stern)[0],bounds:[Math.floor(Math.min(...xs))-8,Math.floor(Math.min(...ys))-8,Math.ceil(Math.max(...xs))+8,Math.ceil(Math.max(...ys))+8]};
   };true`);
  for(const time of cold?shots.toReversed():shots){
   const label=String(time),prefix=cold?'reload-':'';
   if(!cold||time!==shots.at(-1))await ev('updatePortVista('+String(receipt.start+time)+'-dockVista.elapsed,false);true');
   let pose;
   for(const mode of cold?['on','off']:['on','off','prior','repeat']){
    pose=await ev('reflectionFrame('+JSON.stringify(mode)+')');
    await tab.screenshot(pathname(prefix+label+'-'+mode),writeFile);
   }
   const on=pixels(pathname(label+'-on'));
   const launch=await ev(`(()=>{
    const s=dockVista.camera.atmosphere,clock=dockVista.elapsed;
    const sheet=s.launch.sprite;
    return {image:sheet.toDataURL(),stern:copperfieldLaunchTrack(clock).stern};
   })()`);
   const warehouse={pixelHash:createHash('sha256').update(launch.image).digest('hex'),stern:launch.stern};

   if(cold){
    assert.deepEqual(warehouse,receipt.shots[label].warehouse,'Cold Continue changed the warehouse launch');
    const again=pixels(pathname(prefix+label+'-on')),off=pixels(pathname(label+'-off')),againOff=pixels(pathname(prefix+label+'-off'));
    const [left,top,right,bottom]=pose.bounds;
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
     const k=3*(x+width*y);
     for(let c=0;c<3;c++){
      assert.equal(again[k+c],on[k+c],'Cold Continue changed the reconstructed hull');
      assert.equal(againOff[k+c],off[k+c],'Cold Continue changed the wake-off hull');
     }
    }
    // In this fixed apron view the recorder and its broken reflection are
    // clear of the tug's mirror. Check its own receiving patch after reload.
    for(let y=425;y<515;y++){
     const at=3*(y*width+790),end=at+3*70;
     assert.ok(again.subarray(at,end).equals(on.subarray(at,end)),'Cold Continue changed the wave recorder');
    }
    receipt.shots[label].reloadIdentical=true;receipt.shots[label].gaugeRestored=true;
   }else{
    assert.ok(on.equals(pixels(pathname(label+'-repeat'))),'Restoring wake contribution failed');
    const result=compare(on,pixels(pathname(label+'-off')),pose);
    receipt.shots[label]={pose,...result,warehouse,previousMirror:compare(on,pixels(pathname(label+'-prior')),pose)};
    assert.ok(result.above3>0,'Wake produced no visible change on the hull mirror');
    assert.equal(result.outside,0,JSON.stringify(receipt.shots[label]));
    assert.equal(result.aboveWaterline,0,'The mirror has changed the solid hull');
   }
  }
  if(!cold){
   receipt.timing=await ev(`(()=>{
    const frames=[],mirrors=[];
    for(let i=0;i<30;i++){
     const from=performance.now();
     updatePortVista(1/24,false);
     frames.push(performance.now()-from);mirrors.push(mirrorMs);
    }
    const percentiles=a=>{a.sort((x,y)=>x-y);return {median:a[15],p95:a[28]}};
    return {portUpdateMs:percentiles(frames),mirrorMs:percentiles(mirrors)};
   })()`);
   receipt.savedClock=await ev('updatePortVista('+String(receipt.start+shots.at(-1))+'-dockVista.elapsed,false);save();p.quayClock');
  }
 }
 if(engine==='canvas'){
  receipt.waterCrops=[];
  for(const viewport of [{width,height},{width:390,height:844}]){
   await tab.send('Emulation.setDeviceMetricsOverride',{...viewport,mobile:false,deviceScaleFactor:1});
   const samples=await ev(`(async()=>{
    const s=dockVista.camera.atmosphere,camera=dockVista.camera,oldPan=camera.surfacePan;
    const original=paintPortWaterPixels,checks=[];
    async function renderedPixels(){
     renderPortVista();
     const c=renderer.canvas;
     const bytes=renderer.ctx.getImageData(0,0,c.width,c.height).data;
     return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join(',');
    }
    try{
     for(const pan of [.16,.81]){
      camera.surfacePan=pan;
      // Pan with the game clock frozen. Any newly exposed strip must repaint.
      const cropped=await renderedPixels();
      paintPortWaterPixels=(w,t)=>original(w,t);s.last=-1;
      checks.push({pan,width:renderer.canvas.width,identical:cropped===await renderedPixels()});
      paintPortWaterPixels=original;
     }
    }finally{paintPortWaterPixels=original;camera.surfacePan=oldPan;s.last=-1;renderPortVista()}
    return checks;
   })()`);
   for(const sample of samples){assert.ok(sample.identical,JSON.stringify(sample));assert.equal(sample.width,viewport.width)}
   receipt.waterCrops.push(...samples);
  }
 }
 assert.deepEqual(tab.exceptions,[]);await tab.close();
 await writeFile(path.join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(receipt);
}finally{if(chrome)await chrome.close();await server.close()}
