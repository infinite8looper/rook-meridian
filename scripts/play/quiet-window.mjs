// node scripts/play/quiet-window.mjs <built game> <evidence directory> [canvas]
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {startServer,startChrome,Tab} from '../menu-walk/browser.mjs';
const [build,out,engine='webgl']=process.argv.slice(2);
const film=process.argv.includes('--film');
if(!build||!out)throw Error('Supply a built game and an output directory');
await mkdir(out,{recursive:true});
const server=await startServer(build,29932),chrome=await startChrome(29933,process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
try{
 for(const [layout,width,height] of [['desktop',1366,850],['portrait',390,844]]){
  const tab=await Tab.open(chrome.endpoint,60000),ev=s=>tab.evaluate(s);
  await tab.send('Page.enable');await tab.send('Runtime.enable');
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,mobile:layout==='portrait',deviceScaleFactor:1});
  await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:"window.pauseProbe=true;window.requestAnimationFrame=((raf)=>fn=>fn.name==='gameLoop'&&window.pauseProbe?(window.tickProbe=fn,0):raf(fn))(requestAnimationFrame);"+(engine==='canvas'?"const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...a){return /webgl/i.test(kind)?null:get.call(this,kind,...a)};":"")});
  await tab.send('Page.navigate',{url:server.url});await tab.waitFor("typeof renderer!=='undefined'&&mode==='home'");
  await ev("startPilot('free');p.system='Omicron Theta';p.port='Freeport 9';spawnLocal(true);stationPage('concourse');true");
  async function click(selector){
   const [x,y]=await tab.call(sel=>{const el=document.querySelector(sel);el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},selector);
   await tab.clickAt(x,y);
  }
  await click('[data-action="dock:bar"]');await tab.waitFor("portMotion?.quietWindow&&Art.image('art/bar.webp')");
  const frames=[],picture=async (at,name)=>{
   const frame=await ev(`(()=>{const s=portMotion;
    animatePort(Math.max(0,${at}-s.t));const c=s.el,p=s.pane,r=p.getBoundingClientRect();return {time:s.t,offset:s.offset,pane:[r.x,r.y,r.width,r.height],renderer:renderer.gl?'webgl':'canvas',pixels:c.toDataURL().split(',')[1]}})()`);
   const bytes=Buffer.from(frame.pixels,'base64');delete frame.pixels;
   const prefix=out+'/'+layout+'-'+name;await writeFile(prefix+'-overlay.png',bytes);
   await tab.screenshot(prefix+'.png',writeFile);frames.push(frame);return bytes;
  };
  await ev("portMotion.pane.scrollIntoView({block:'center'});true");
  const initial=await picture(0,'holding'),still=await picture(2,'holding-later');assert(initial.equals(still));
  const passage=await picture(5.5,'leaving'),departed=await picture(13,'at-dock');
  assert(!initial.equals(passage)&&!passage.equals(departed));
  const hidden=await picture(20,'empty'),hiddenLater=await picture(28,'empty-later');assert(hidden.equals(hiddenLater));
  await picture(38,'incoming');
  const screenshots=await Promise.all(['holding','leaving','empty','incoming'].map(async name=>(await readFile(out+'/'+layout+'-'+name+'.png')).toString('base64')));
  const measure=await tab.call(async shots=>{
   const rect=portMotion.pane.getBoundingClientRect(),w=Math.floor(rect.width-2),h=Math.floor(rect.height-2);
   const left=Math.ceil(rect.left),top=Math.ceil(rect.top),scale=Math.max(rect.width/1920,rect.height/1080);
   const origin=[rect.left+(rect.width-1920*scale)*.64,rect.top+(rect.height-1080*scale)*.22];
   const ref=document.createElement('canvas');ref.width=w;ref.height=h;
   const g=ref.getContext('2d',{willReadFrequently:true});
   const data=await Promise.all(shots.map(async shot=>{
    const im=new Image();im.src='data:image/png;base64,'+shot;await im.decode();
    g.drawImage(im,-left,-top);return g.getImageData(0,0,w,h).data;
   }));
   g.clearRect(0,0,w,h);g.save();g.translate(origin[0]-left,origin[1]-top);g.scale(scale,scale);g.translate(960,25);
   g.beginPath();for(const poly of quietGlass)quietWindowPolygon(g,poly);g.fill();g.lineWidth=4/scale;g.stroke();g.restore();
   const glass=g.getImageData(0,0,w,h).data;let altered=0,leaks=0,stationary=0;
   for(let i=0;i<data[0].length;i+=4){
    if(!glass[i+3])stationary++;
    if(!data.slice(1).some(frame=>frame[i]!==data[0][i]||frame[i+1]!==data[0][i+1]||frame[i+2]!==data[0][i+2]))continue;
    altered++;if(!glass[i+3])leaks++;
   }
   return {altered,leaks,stationary};
  },screenshots);
  assert(measure.altered>100,JSON.stringify(measure));assert.equal(measure.leaks,0,JSON.stringify(measure));
  const clock=await ev('portMotion.t');await click('[data-action^="talkresident:"]');assert.equal(await ev('portMotion.t'),clock);
  await click('[data-action="residentleave"]');assert.equal(await ev('portMotion.t'),clock);
  await ev('window.pauseProbe=false;requestAnimationFrame(window.tickProbe);true');
  await tab.waitFor('portMotion.t>'+String(clock+.15));await ev('window.pauseProbe=true;true');await tab.frames(2);
  if(film&&layout==='desktop'){
   const r=await ev("(()=>{const r=portMotion.pane.getBoundingClientRect();return {x:Math.ceil(r.x),y:Math.ceil(r.y),width:Math.floor(r.width/2)*2,height:Math.floor(r.height/2)*2,scale:1}})()");
   const encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','12','-i','pipe:0','-c:v','libx264','-crf','18','-pix_fmt','yuv420p',out+'/window.mp4'],{stdio:['pipe','ignore','inherit']});
   const done=once(encoder,'exit');await ev('portMotion.t=0;animatePort(0);true');
   try{for(let frame=0;frame<45*12;frame++){
    await ev('animatePort(1/12);true');
    const shot=await tab.send('Page.captureScreenshot',{format:'jpeg',quality:92,clip:r});
    if(!encoder.stdin.write(Buffer.from(shot.data,'base64')))await once(encoder.stdin,'drain');
   }}finally{encoder.stdin.end()}
   assert.equal((await done)[0],0);
  }
  assert.deepEqual(tab.exceptions,[]);await writeFile(out+'/'+layout+'.json',JSON.stringify({layout,engine,frames,measure,errors:tab.exceptions},null,2));await tab.close();
 }
}finally{await chrome.close();await server.close()}
