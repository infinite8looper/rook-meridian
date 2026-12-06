// Capture the actual closing mission through the same renderer the pilot sees.
import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {startServer,startChrome,Tab} from './menu-walk/browser.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const destination=path.join(root,'dist/review/sphere-finale');
const temporary=await mkdtemp(path.join(tmpdir(),'rook-sphere-film-'));
const build=path.join(temporary,'game'),output=path.join(temporary,'captures');
const times=[1,8,17,29.91,36.8,49.7,58.2,66.2,81.3];
const chromePath=process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
await mkdir(output,{recursive:true});

function startCity(){
 p=newPilot('classic');
 Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,cellCustody:'Rook',
  mission:{source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
 spawnLocal();enterFlight();
 // An early strike is playable without waiting for the entire arrival exchange.
 // Let Kade's new acknowledgment finish normally after the two live projectiles.
 AudioDeck.setVoice(false);updateSphereFlight(2);
 const r=expeditionState().innerFlight;r.heard.push(...innerIntro);r.calls=[];radio=null;
 flight.pos=V.add(innerCity,[0,6800,-4300]);flight.throttle=0;flight.vel=[0,0,0];
 for(const index of [1,4]){
  const crystal=expeditionShip('crystal'+index);
  for(let pass=0;pass<4&&!crystal.dead;pass++){
   launchBolt(V.add(crystal.pos,[0,330,0]),[0,-9200,0],{who:'player',damage:15000,shieldDamage:15000,ttl:.48});
   for(let i=0;i<5;i++)updateFlight(.012);
  }
  if(!crystal.dead)throw Error('Live round did not disable crystal '+index);
 }
 for(let i=0;i<3600&&!activeSphereFilm();i++)updateFlight(.1);
 if(!activeSphereFilm())throw Error('The generator fight did not reach the film');
 for(const asset of ['sky-dyson','material-dyson','material-choir','sphere-district','transit-filaments'])Art.cache('art/'+asset+'.webp');
}
function clockedFrame(time){
 const s=activeSphereFilm();
 updateFlight(time-s.age);
 renderFlightFrame(0);updateHUD();
 return {time:s.age,shot:renderer.cam.shot,webgl:!!renderer.gl,eye:renderer.cam.eye.slice(),
  screen:[renderer.canvas.width,renderer.canvas.height],caption:sphereFilmCaption(s.age),cell:p.cellCustody};
}
async function capture(browser,url,backend,portrait=false){
 const tab=await Tab.open(browser.endpoint,60000);
 try{
  await tab.send('Page.enable');await tab.send('Runtime.enable');
  await tab.send('Emulation.setFocusEmulationEnabled',{enabled:true});
  const [width,height]=portrait?[390,844]:[1920,1080];
  await tab.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  const init=()=>{
   const raf=window.requestAnimationFrame;
   window.requestAnimationFrame=callback=>callback.name==='gameLoop'?0:raf.call(window,callback);
  };
  const canvas=()=>{
   const context=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:context.call(this,type,...args)};
  };
  await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:'('+init+')();'+(backend==='canvas'?'('+canvas+')();':'')});
  await tab.send('Page.navigate',{url});await tab.waitFor("typeof renderer!=='undefined'&&!!renderer");
  await tab.call(startCity);
  await tab.waitFor("['sky-dyson','material-dyson','material-choir','sphere-district','transit-filaments'].every(k=>Art.opacity('art/'+k+'.webp')===1)",30000,'decoded inner-sphere materials');
  const frames=[],label=backend+(portrait?'-portrait':'');
  for(const time of portrait?[49.7]:times){
   const frame=await tab.call(clockedFrame,time);frames.push(frame);
   assert.equal(frame.webgl,backend==='webgl');
   assert.ok(Math.abs(frame.screen[0]/frame.screen[1]-1.85)<.02,'Cinematic picture gate changed');
   if(time===49.7){
    await tab.evaluate("document.querySelector('.flight-broadcast .film-pause').focus()");
    await tab.key('Enter');
    assert.ok(await tab.evaluate("page==='pause'&&!!activeSphereFilm()"),'Enter on Pause skipped the film');
    await tab.key('Escape');
    assert.equal(await tab.evaluate("mode"),'flight');
    await tab.evaluate("save();startPilot('classic')");
    assert.deepEqual(await tab.call(clockedFrame,time),frame);
   }
   await tab.screenshot(path.join(output,label+'-'+String(Math.floor(time)).padStart(2,'0')+'.png'),writeFile);
  }
  const home=await tab.evaluate("updateFlight(86.5-activeSphereFilm().age);({mode,port:p.port,room:evacuationRoom(),line:evacuationLine('home'),cell:p.cellCustody})");
  assert.deepEqual(home,{mode:'station',port:'Manhattan',room:'home',line:'bulletin',cell:'Hypergate'});
  assert.deepEqual(tab.exceptions,[]);
  return {backend,portrait,frames,home};
 }finally{await tab.close()}
}
let server,chrome;
try{
 execFileSync(process.execPath,['scripts/build.mjs','--output',build],{cwd:root,stdio:'inherit'});
 const html=await readFile(path.join(build,'index.html'),'utf8');
 const bundle=html.match(/src\/rook-meridian\.js\?v=([a-f0-9]+)/)[1];
 server=await startServer(build,19805);
 chrome=await startChrome(19806,chromePath);
 const receipt=[];
 for(const backend of ['webgl','canvas'])for(const portrait of [false,true])receipt.push(await capture(chrome,server.url,backend,portrait));
 await writeFile(path.join(output,'capture.json'),JSON.stringify({bundle,captures:receipt},null,2)+'\n');
 await mkdir(destination,{recursive:true});await cp(output,destination,{recursive:true});
 console.log('Captured build '+bundle+' in '+destination);
}finally{await chrome?.close();await server?.close();await rm(temporary,{recursive:true,force:true})}
