// node scripts/play/copperfield-plumes.mjs <compiled game> <output> [webgl|canvas]
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const [build,out,engine='webgl']=process.argv.slice(2);
if(!build||!out)throw Error('Supply a built game and an evidence directory');
await mkdir(out,{recursive:true});
const port=Number(process.env.ROOK_CAPTURE_PORT)||(engine==='canvas'?29574:29576);
const server=await startServer(build,port);
const chrome=await startChrome(port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
try{
 const tab=await Tab.open(chrome.endpoint,60000);
 await tab.send('Page.enable');
 await tab.send('Emulation.setDeviceMetricsOverride',{width:1600,height:800,mobile:false,deviceScaleFactor:1});
 const fallback=engine==='canvas'?"const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /webgl/i.test(kind)?null:get.call(this,kind,...args)};":'';
 await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:fallback+"const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='gameLoop'?0:raf(fn);"});
 await tab.send('Page.navigate',{url:server.url});await tab.waitFor("typeof mode!=='undefined'&&mode==='home'");
 await tab.evaluate(`p=newPilot('free');p.system=p.port='Stuttgart';localStorage.setItem(slotKey('free'),JSON.stringify(p));startPilot('free');renderPortVista();true`);
 const [x,y]=await tab.evaluate(`(()=>{const b=ui.querySelector('[data-action="apron"]').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
 await tab.clickAt(x,y);await tab.waitFor('renderPortVista();!!dockVista.camera?.atmosphere?.boat');
 const receipt=await tab.evaluate(`(()=>{
  const life=dockVista.camera.atmosphere,regions=life.regions.filter(r=>r.flue);
  // Isolate the weather pass of the real scene. Window lamps are keyed
  // separately and appear well below the source mouths we measure here.
  const probe=motionCanvas(life.canvas.width,life.canvas.height),g=probe.getContext('2d',{willReadFrequently:true});
  const dimensions=regions.map(r=>[r.width,r.height]),protectedPixels=[],active=[];
  const times=[];
  function draw(t){
   g.drawImage(life.base,0,0);
   const start=performance.now();
   for(const region of regions){
    paintCopperfieldFlue(region,t);g.drawImage(region.sheet,region.x,region.y);
   }
   times.push(performance.now()-start);
   return g.getImageData(0,0,probe.width,probe.height).data;
  }
  for(const t of [12,9137]){
   const a=draw(t),b=draw(t+.75);
   const allowed=new Uint8Array(probe.width*probe.height);
   const counts=regions.map(r=>{
    let changed=0;
    for(let j=0;j<r.height;j++)for(let i=0;i<r.width;i++){
     if(!r.flue.frame.data[4*(j*r.width+i)+3])continue;
     const k=(j+r.y)*probe.width+i+r.x;allowed[k]=1;
     if(Math.abs(a[k*4]-b[k*4])>=4)changed++;
    }
    return changed;
   });
   let leak=0;for(let k=0;k<allowed.length;k++)if(!allowed[k]&&(a[4*k]!==b[4*k]||a[4*k+1]!==b[4*k+1]||a[4*k+2]!==b[4*k+2]))leak++;
   const fixedMetal=[[692,83.6],[692,85],[705.2,88.3],[705.2,89.4],[738,81.5]];
   const coveredMetal=fixedMetal.filter(([x,y])=>allowed[Math.floor(y*probe.height/347)*probe.width+Math.floor(x*probe.width/1040)]);
   protectedPixels.push({fixed:allowed.length-allowed.reduce((a,b)=>a+b,0),leak,coveredMetal});active.push(counts);
  }
  for(let i=0;i<36;i++){
   const start=performance.now();for(const r of regions)paintCopperfieldFlue(r,i/12);
   times.push(performance.now()-start);
  }
  times.sort((a,b)=>a-b);
  return {engine:renderer.gl?'webgl':'canvas',dimensions,active,protectedPixels,medianRenderMs:times[Math.floor(times.length/2)],p95RenderMs:times[Math.ceil(times.length*.95)-1]};
 })()`);
 assert.equal(receipt.engine,engine);
 assert.equal(receipt.dimensions.length,6);
 for(const counts of receipt.active)assert.ok(counts.every(x=>x>100),JSON.stringify(counts));
 for(const p of receipt.protectedPixels){assert.ok(p.fixed>1e6);assert.equal(p.leak,0);assert.deepEqual(p.coveredMetal,[])}
 for(const [key,t] of [['first',25],['later',26]]){
  await tab.evaluate('updatePortVista('+t+'-dockVista.elapsed,false);renderPortVista();true');
  const shot=await tab.send('Page.captureScreenshot',{format:'png'});
  await writeFile(out+'/'+engine+'-'+key+'.png',Buffer.from(shot.data,'base64'));
  // The plate is saved separately because the awning naturally occludes two
  // of the outlets in the walking view. It is the actual composited sky.
  const src=await tab.evaluate("dockVista.camera.atmosphere.background.toDataURL('image/png').split(',')[1]");
  await writeFile(out+'/'+engine+'-backdrop-'+key+'.png',Buffer.from(src,'base64'));
 }
 assert.deepEqual(tab.exceptions,[]);
 await writeFile(out+'/'+engine+'.json',JSON.stringify(receipt,null,2)+'\n');
 console.log(JSON.stringify(receipt));await tab.close();
}finally{await chrome.close();await server.close()}
