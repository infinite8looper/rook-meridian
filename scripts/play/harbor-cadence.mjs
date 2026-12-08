// Sample the ordinary game loop. The gallery's fixed-step recording cannot measure live cadence.
import {readFile} from 'node:fs/promises';
import {cueHarborCrossing} from '../previews/harbor-motion.mjs';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const [build,engine='webgl',viewport='desktop']=process.argv.slice(2);
if(!build||!['webgl','canvas'].includes(engine)||!['desktop','phone'].includes(viewport))
 throw Error('Supply a compiled game directory, webgl or canvas, and optionally desktop or phone.');
const metrics=viewport==='phone'?{width:390,height:844,mobile:true,deviceScaleFactor:2}:{width:1280,height:800,mobile:false,deviceScaleFactor:1};
const server=await startServer(build,30584);
let chrome;
try{
 chrome=await startChrome(server.port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
 const tab=await Tab.open(chrome.endpoint,30000);
 await tab.send('Page.enable');
 await tab.send('Emulation.setDeviceMetricsOverride',metrics);
 if(engine==='canvas')await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:`
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind,...args){return /webgl/i.test(kind)?null:get.call(this,kind,...args)};`});
 await tab.send('Page.navigate',{url:server.url});
 await tab.waitFor("typeof mode!=='undefined'&&mode==='home'");
 await tab.evaluate(await readFile(new URL('../previews/setup.js',import.meta.url),'utf8'));
 await tab.evaluate("preparePreview({kind:'portApron',system:'Stuttgart',port:'Stuttgart',walkApron:true,nativePixels:true})");
 await tab.waitFor('!!dockVista?.camera.atmosphere?.water');
 if(await tab.evaluate('!!renderer.gl')!==(engine==='webgl'))throw Error('Requested renderer unavailable.');
 await cueHarborCrossing(source=>tab.evaluate(source));
 // Observe after the running game has had an opportunity to draw. Use wall time
 // for intervals and the normal quay clock for simulated elapsed time.
 const rows=await tab.evaluate(`new Promise(resolve=>{
  const rows=[];
  function observe(timestamp){
   const v=dockVista,life=v.camera.atmosphere;
   rows.push([timestamp,v.elapsed,life.last,life.weatherTick]);
   if(timestamp-rows[0][0]<8000)requestAnimationFrame(observe);else resolve(rows);
  }
  requestAnimationFrame(observe);
 })`,30000);
 const first=rows[0],last=rows.at(-1);
 function intervals(column){
  const times=rows.filter((row,i)=>!i||row[column]!==rows[i-1][column]).map(row=>row[0]);
  const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
  if(!gaps.length)throw Error('No live motion on clock '+column);
  const quantile=p=>Math.round(gaps[Math.ceil(gaps.length*p)-1]*10)/10;
  return {intervals:gaps.length,medianMs:quantile(.5),p95Ms:quantile(.95),longestMs:quantile(1)};
 }
 console.log(JSON.stringify({engine,viewport:metrics,wallSeconds:(last[0]-first[0])/1000,quaySeconds:last[1]-first[1],
  animationCallbacks:intervals(0),waterAndVessel:intervals(2),weather:intervals(3)},null,2));
}finally{
 try{await chrome?.close()}finally{await server.close()}
}
