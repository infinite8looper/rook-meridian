// node scripts/play/juniper-terrace.mjs <compiled game> <output> [canvas] [--film]
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir,writeFile} from 'node:fs/promises';
import {startChrome,startServer,Tab} from '../menu-walk/browser.mjs';

const [build,out,engine='webgl']=process.argv.slice(2);
if(!build||!out)throw Error('Supply a built game and an evidence directory');
await mkdir(out,{recursive:true});
const port=Number(process.env.ROOK_CAPTURE_PORT)||(engine==='canvas'?29946:29942);
const server=await startServer(build,port);
const chrome=await startChrome(port+1,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
try{
 for(const [layout,width,height] of [['desktop',1366,850],['landscape',668,376]]){
  const tab=await Tab.open(chrome.endpoint,60000);
  const evaluate=expression=>tab.evaluate(expression);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,mobile:layout==='landscape',deviceScaleFactor:1});
  const noGL=engine==='canvas'?"const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /webgl/i.test(kind)?null:get.call(this,kind,...args)};":'';
  await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:noGL+"window.freezeTerrace=false;window.requestAnimationFrame=((raf)=>fn=>fn.name==='gameLoop'&&window.freezeTerrace?(window.heldFrame=fn,0):raf(fn))(requestAnimationFrame);"});
  await tab.send('Page.navigate',{url:server.url});
  // The unbundled game declares a null renderer and home mode before
  // the interface scripts have initialized the pilot and station state.
  await tab.waitFor("document.readyState==='complete'&&typeof renderer!=='undefined'&&!!renderer&&mode==='home'");
  await evaluate(`startPilot('classic');p.chapter=9;p.system='Frankfurt';p.port='Holstein';
   const missionStep=allStory()[9].steps.findIndex(s=>s.kesselRoom==='terrace');
   p.mission={source:'story',index:9,n:0,step:missionStep,system:p.system,kesselRevision:2};
   spawnLocal(true);stationPage('concourse');true`);
  async function click(action){
   const point=await tab.call(a=>{
    const button=document.querySelector('[data-action="'+a+'"]');button.scrollIntoView({block:'center'});
    const box=button.getBoundingClientRect();return [box.x+box.width/2,box.y+box.height/2];
   },action);await tab.clickAt(...point);
  }
  await click('dock:kessel');
  for(const [cue,shot] of [['coat','coat'],['trade','coat'],['wire','wire'],['consent','wire']]){
   await tab.waitFor(`kesselCurrent('terrace')==='${cue}'&&storyBackdrop==='juniper-${shot}'&&!portMotion?.drawRoom`);
   await click('kessel:next');
  }
  await tab.waitFor("portMotion?.art==='juniper-pump'&&portMotion.patches&&portMotion.t>.7&&!document.querySelector('.story-dissolve')");
  await evaluate('window.freezeTerrace=true;true');
  await tab.waitFor('!!window.heldFrame');
  // Only the clock is held for sampling. The authored camera and dialogue remain visible.
  const actual=await evaluate("({engine:renderer.gl?'webgl':'canvas',title:document.querySelector('h1').textContent,clock:portMotion.t})");
  assert.equal(actual.engine,engine);assert.equal(actual.title,'The pump keeper');
  await tab.frames(2);
  async function still(t,label){
   await evaluate('portMotion.t='+t+';drawTerraceWater(portMotion,0);true');
   const {data}=await tab.send('Page.captureScreenshot',{format:'png'});
   await writeFile(out+'/'+layout+'-'+label+'.png',Buffer.from(data,'base64'));return data;
  }
  const stills=[await still(1,'first'),await still(1.47,'second'),await still(2.13,'third')];
  // Keep the original camera, lighting, crop and conversation. Revealing
  // the painting here isolates a change in the set from a change of lens.
  // Clearing the canvases retains their compositing layers. Hiding the
  // parent can change the browser's resampling of the entire photograph.
  await evaluate(`window.restoreWater=[...portMotion.el.querySelectorAll('canvas')].map(c=>{
   const g=c.getContext('2d'),data=g.getImageData(0,0,c.width,c.height);
   g.save();g.resetTransform();g.clearRect(0,0,c.width,c.height);g.restore();
   return ()=>g.putImageData(data,0,0);
  });true`);
  let original;
  try{original=await still(2.13,'reference')}
  finally{await evaluate("window.restoreWater.forEach(fn=>fn());delete window.restoreWater;true")}
  const result=await tab.call(async shots=>{
   const w=innerWidth,h=innerHeight;
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const pixels=await Promise.all(shots.map(async data=>{
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
    ctx.drawImage(image,0,0);return ctx.getImageData(0,0,w,h).data;
   }));
   const reference=pixels.pop();
   const box=portMotion.el.getBoundingClientRect(),scale=box.width/1024;
   // These reference boxes sit inside rigid objects and the sunlit runoff.
   const details={
    stool:[657,361,48,18],hull:[83,272,66,21],
    sleeve:[715,199,34,56],waterOnStone:[475,364,62,32]
   };
   const regions={};
   for(const [name,[x,y,width,height]] of Object.entries(details)){
    const left=Math.max(0,Math.round(box.left+scale*x)),top=Math.max(0,Math.round(box.top+scale*y));
    const right=Math.min(w,Math.round(box.left+scale*(x+width))),bottom=Math.min(h,Math.round(box.top+scale*(y+height)));
    let visible=0,moving=0,different=0;
    for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
     const k=4*(j*w+i);
     const differs=(a,b)=>Math.abs(a[k]-b[k])>2||Math.abs(a[k+1]-b[k+1])>2||Math.abs(a[k+2]-b[k+2])>2;
     visible++;
     if(pixels.some(p=>differs(p,pixels[0])))moving++;
     if(pixels.some(p=>differs(p,reference)))different++;
    }
    regions[name]=visible?{visible,moving,different}:null;
   }
   ctx.clearRect(0,0,w,h);ctx.translate(box.left,box.top);ctx.scale(scale,scale);
   juniperWaterSurfaces.forEach((surface,index)=>{
    ctx.fillStyle=ctx.strokeStyle=['#ff0000','#00ff00','#0000ff'][index];ctx.lineWidth=3/scale;ctx.beginPath();
    for(const polygon of surface.paths){ctx.moveTo(...polygon[0]);for(const pt of polygon.slice(1))ctx.lineTo(...pt);ctx.closePath()}
    ctx.fill();ctx.stroke();
   });
   // Survey the face and foot separately from the wet pavement. Stop before
   // the bench leg. The bearing, oil cans and tools must remain stationary.
   ctx.fillStyle='#ffff00';ctx.fillRect(728,296,49,144);
   const mask=ctx.getImageData(0,0,w,h).data,water=[0,0,0,0],strong=[0,0,0,0];let leaked=0,protectedPixels=0;
   for(let i=0;i<mask.length;i+=4){
    const delta=Math.max(...pixels.slice(1).flatMap(frame=>[0,1,2].map(k=>Math.abs(frame[i+k]-pixels[0][i+k]))));
    const changed=delta>2;
    if(!mask[i+3]){protectedPixels++;if(changed)leaked++}
    else if(changed){const surface=mask[i]&&mask[i+1]?3:mask[i]?0:mask[i+1]?1:2;water[surface]++;if(delta>18)strong[surface]++}
   }
   return {water,strong,leaked,protectedPixels,regions};
  },[...stills,original]);
  assert(Object.values(result.regions).every(Boolean));
  const {waterOnStone,...solid}=result.regions;
  assert(waterOnStone.moving>0);
  for(const region of Object.values(solid))assert.equal(region.moving,0);
  assert.equal(result.leaked,0,JSON.stringify(result));
  const area=(await evaluate('portMotion.el.getBoundingClientRect().width'))**2;
  assert(result.strong[2]>area*.00016,JSON.stringify(result));
  assert(result.water.every(n=>n>area*.00015),JSON.stringify(result));

  if(process.argv.includes('--film')){
   const fps=32,encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-i','pipe:0','-c:v','libx264','-crf','16','-pix_fmt','yuv420p',out+(layout==='desktop'?'/terrace.mp4':'/terrace-landscape.mp4')],{stdio:['pipe','ignore','inherit']});
   const done=once(encoder,'exit');
   try{for(let i=0;i<fps*8;i++){
    await evaluate('portMotion.t='+i/fps+';drawTerraceWater(portMotion,0);true');
    const {data}=await tab.send('Page.captureScreenshot',{format:'jpeg',quality:94});
    if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain');
   }}finally{encoder.stdin.end()}
   assert.equal((await done)[0],0);
  }
  await click('pause');assert(await evaluate('!document.querySelector(".story-camera")'));
  await click('back');await tab.waitFor("storyBackdrop==='juniper-pump'");
  assert.equal(await evaluate('p.mission.kesselLine'),'wet');
  await click('kessel:next');
  await tab.waitFor("storyBackdrop==='juniper-wet'&&!portMotion?.drawRoom");
  assert.equal(await evaluate('p.mission.kesselLine'),'leave');
  assert.deepEqual(tab.exceptions,[]);
  await writeFile(out+'/'+layout+'.json',JSON.stringify({actual,result,continuedLine:'leave',exceptions:tab.exceptions},null,2));
  console.log(engine,layout,result);await tab.close();
 }
}finally{await chrome.close();await server.close()}
