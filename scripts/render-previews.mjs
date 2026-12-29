import {cueHarborCrossing,captureWarehouseLaunch,verifyWarehouseLaunch,verifyEasternVents,captureCopperfieldWake,captureDimBow,captureCopperfieldGauge,verifyCopperfieldGauge,verifyCopperfieldWake,verifyCopperfieldBow,verifyCopperfieldMirror,verifyDimBow,verifyCopperfieldPass,verifyCopperfieldCadence,verifyHarborMotion,verifyHarborLight} from './previews/harbor-motion.mjs';
import {apronRange,writeApronReceipt} from './previews/apron.mjs';
import {audioPreviews} from './previews/parts.mjs';
import {workshopFilm} from './previews/workshop-films.mjs';
import {CaptureCommandTimeout,captureDeadline,captureStill} from './previews/browser-retry.mjs';
import {havenFilm,hearthFilm,barFilm,boothFilm,barTalkFilm,verifyRecordedLines} from './previews/haven.mjs';
// Capture the deployed build with a separate browser profile; Node 22, Chrome.
import {spawn,execFileSync} from 'node:child_process';
import {miningFilm} from './previews/mining-film.mjs';
import {gameServer} from './previews/static-server.mjs';
import {access,readFile,mkdtemp,mkdir,rename,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {parseArgs} from 'node:util';
import {scenes as gallery,recipes as scenes,previewFilename} from './previews/scenes.mjs';

const {values}=parseArgs({options:{apron:{type:'string'},only:{type:'string'},canvas:{type:'boolean'},video:{type:'boolean'},audio:{type:'boolean'},stills:{type:'string'},list:{type:'boolean'},output:{type:'string',default:'dist/previews'}}});
if(values.stills&&!values.video)throw Error('--stills requires --video');
let crossing;
const filmStills=['frostline-gate','jump-tunnel'];
const names=values.video||values.audio?[]:values.only?.split(',')??Object.keys(gallery);
const slice=values.apron!==undefined?apronRange(values.apron):null;
if(slice&&names.join(',')!=='hearth-east-apron')throw Error('An apron worker records only Hearth');
for(const name of names)if(!Object.hasOwn(scenes,name))throw Error('Unknown preview '+name);
if(values.list){console.log(names.join('\n'));process.exit(0)}
const root=process.env.ROOK_CAPTURE_BUILD;
if(!root)throw Error('Use npm run previews to start a fresh game build');
await access(path.join(root,'index.html'));
const server=gameServer(root);
const profile=await mkdtemp(path.join(tmpdir(),'rook-capture-'));
await mkdir(path.dirname(path.resolve(values.output)),{recursive:true});
const drafts=await mkdtemp(path.join(path.dirname(path.resolve(values.output)),'.rook-previews-'));
let chrome,endpoint;
async function closeCaptureBrowser(browser){
 if(!browser)return;
 // A surviving Chrome helper can inherit stderr. Release our read end so a
 // completed capture can publish its files as soon as the browser exits.
 browser.process.stderr.destroy();
 if(browser.process.exitCode===null&&browser.process.signalCode===null&&browser.process.pid){
  browser.process.kill();
  const force=setTimeout(()=>browser.process.kill('SIGKILL'),2500);
  try{await browser.closed}finally{clearTimeout(force)}
 }else await browser.closed;
}
async function launchCaptureBrowser(bin){
 // Keep diagnostics from a signalled process as well as an ordinary nonzero exit.
 let lastError;
 for(let attempt=1;attempt<=2;attempt++){
  const dir=await mkdtemp(path.join(profile,'browser-'));
  const nativeStudy=process.platform==='darwin'&&!values.canvas&&!names.every(name=>scenes[name]?.canvas)&&(slice||names.some(name=>scenes[name]?.requireNativeWebGL||scenes[name]?.nativePixels));
  const gpu=nativeStudy?['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']:['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
  const child=spawn(bin,['--headless=new', '--mute-audio','--no-first-run','--disable-dev-shm-usage','--use-gl=angle',...gpu,'--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:['ignore','ignore','pipe']});
  let tail='',launchError;
  child.stderr.setEncoding('utf8');child.stderr.on('data',chunk=>{tail=(tail+chunk).slice(-3500)});
  child.on('error',err=>{launchError=err});
  chrome={process:child,closed:new Promise(resolve=>{child.once('exit',resolve);child.once('error',resolve)})};
  const deadline=Date.now()+45000;
  while(Date.now()<deadline&&!launchError&&child.signalCode===null&&child.exitCode===null){
   const file=await readFile(path.join(dir,'DevToolsActivePort'),'utf8').catch(()=>null);
   const port=Number(file?.split('\n')[0]);
   if(port>0){
    const address='http://127.0.0.1:'+port;
    try{
     const reply=await fetch(address+'/json/version',{signal:AbortSignal.timeout(2000)});
     if(reply.ok&&(await reply.json()).webSocketDebuggerUrl)return address;
    }catch{}
   }
   await delay(100);
  }
  const reason=launchError?.message||child.signalCode||(child.exitCode==null?'startup timed out':'exit '+child.exitCode);
  await closeCaptureBrowser(chrome);chrome=null;
  lastError=new Error('Chrome capture launch '+attempt+' failed ('+reason+'). '+tail.trim());
  if(attempt<2){console.warn(lastError.message);await delay(500)}
 }
 throw lastError;
}
// Observe the same scene state and visible phases that a pilot sees in the movie.
async function harborFilm(evaluate,hz,warehouse){
 const initial=warehouse?await evaluate("if(!dockVista.camera.atmosphere?.launch)throw Error('Warehouse launch missing');updatePortVista(-dockVista.elapsed,false);dockVista.elapsed"):await cueHarborCrossing(evaluate);
 return {frame:async i=>{if(i)await evaluate('updatePortVista(1/'+hz+',false);true')},
  finish:async()=>{const elapsed=await evaluate('dockVista.elapsed');if(elapsed<=initial+1)throw Error('Harbor clock did not advance');return (elapsed-initial).toFixed(3)+' seconds of live harbor traffic'}};
}
function copperfieldFilm(evaluate,hz,departure,portName='Stuttgart'){
 const completed=departure?"mode==='flight'&&p.port===null":"mode==='station'&&p.port==="+JSON.stringify(portName);
 const views=[];
 return {frame:async i=>{if(i)await evaluate(`if(mode==='approach')approachFrame(1/${hz});
  else if(mode==='flight'){updateFlight(1/${hz});renderFlightFrame(1/${hz});updateHUD()}true`);
  if(!departure||![3,5.5].some(t=>i===Math.round(t*hz)))return;
  const view=await evaluate(`(()=>{
   const life=dockVista?.camera.atmosphere,sky=life?.skyline;
   const output=(life?.worksLayers||life?.bayLayers)?.output;
   if(!sky||!output||flight.view!=='cockpit'||(renderer.gl&&renderer.horizonImage!==output))return null;
   const thumb=motionCanvas(96,54),g=thumb.getContext('2d',{willReadFrequently:true});
   const sample=c=>{g.drawImage(c,0,0,96,54);return g.getImageData(0,0,96,54).data};
   const scene=sample(output),flat=sample(life.canvas);
   let changed=0;
   for(let k=0;k<scene.length;k+=4)if(Math.abs(scene[k+1]-flat[k+1])>12)changed++;
   return {changed,rise:sky.rise,works:!!sky.works};
  })()`);
  if(!view||view.works!==(portName==='Stuttgart')||view.changed<100)throw Error('Missing live waterfront at '+i/hz+'s in '+portName);
  views.push(view);
 },
  finish:async()=>{if(!await evaluate('!flight.sequence&&'+completed))throw Error('Incomplete Copperfield port transfer');
   if(departure&&!(views.length===2&&views[1].rise>views[0].rise))throw Error('No visible ascent over '+portName);
   return portName+(departure?' pad through the outbound ring, skyline samples '+views.map(v=>v.changed).join('/'):' ring clearance through touchdown')}};
}
function slatePassFilm(evaluate){
 const stages=new Set();
 return {async frame(i){
  const sample=await evaluate(`(()=>{
   const button=ui.querySelector('[data-action="yard:turn"]');
   if(!button||button.disabled||storyBackdrop!=='slate-night-pass'||yardLines('offer')[p.yardBookmark]!=='fired')
    throw Error('Lost the gate pass on frame ${i}');
   if(${i===32||i===89})button.click();
   return {face:Math.cos(counter.heading),turning:!!counter.view?.turn,label:ui.querySelector('.vlabel')?.textContent,
    back:!!p.yardPassBack,marks:!!p.ondaMarks};
  })()`);
  if(sample.turning){
   if(Math.abs(sample.face)<.8)stages.add(sample.back?'out':'in');
  }else if(sample.back&&sample.face<-.95&&sample.marks&&sample.label.includes('Six pencil marks'))stages.add('marks');
  else if(!sample.back&&sample.face>.95&&sample.label.includes('06:12'))stages.add(sample.marks?'return':'front');
 },async finish(){
  if([...stages].join()!=='front,out,marks,in,return')throw Error('Incomplete gate pass inspection: '+[...stages]);
  return 'Onda’s 06:12 stamp, six pencil marks and return to the stamp';
 }};
}
async function projectorFilm(evaluate,sable){
 await evaluate('globalThis.launchInk=launchInkProbe();true');
 const stages=[new Set(),new Set(),new Set(),new Set()];
 let coarseFrames=0,fineFrames=0,labelFrames=0,wireFrames=0;
 return {async frame(i){
  const phases=await evaluate(`(()=>{
   if(flight.view!=='cockpit'||lookingBack()||V.dot(renderer.cam.basis[2],flight.direction[2])<.999||
    V.dot(flight.vel,flight.direction[2])<-.001||Number(document.querySelector('#transitionCover')?.style.opacity)>0)
     throw Error('Launch left the forward seat on frame ${i}');
   const b=projectorIgnition();return b?[b.front/Math.PI,b.minor,b.labels,b.wires]:[]
  })()`);
  for(const [index,value] of phases.entries())if(value>0&&value<1)stages[index].add(Math.floor(value*16));
  if(phases.length&&i%3===0){
   const [glass,wires,shell,fine]=await evaluate('launchInk('+ (phases[0]>0&&phases[1]<1) +')');
   if(!phases[0]&&shell>0)throw Error('Projector drew the shell before the emitter was active');
   if(!phases[1]&&fine>0)throw Error('Fine windings appeared during the coarse grid pass');
   if(phases[0]>0&&phases[0]<1&&shell>0)coarseFrames++;
   if(phases[1]>0&&phases[1]<1&&fine>0)fineFrames++;
   if(!phases[2]&&glass>0)throw Error('Windshield markings reached the glass before the label scan');
   if(!phases[3]&&wires>0)throw Error('A wireframe appeared before the wireframe scan: '+wires);
   if(phases[2]>0&&phases[2]<1&&glass>0)labelFrames++;
   if(phases[3]>0&&phases[3]<1&&wires>0)wireFrames++;
  }
 },async finish(){
  const samples=[coarseFrames,fineFrames,labelFrames,wireFrames];
  if(sable&&!await evaluate("mode==='flight'&&!flight.sequence&&projectorSample?.glass.split(',').includes(String(focusId))"))
   throw Error('Sable did not hand back control with the station tagged');
  if(stages.some(stage=>stage.size<8)||samples.some(n=>n<3)||!await evaluate('!projectorIgnition()&&projectorOnline()&&projectorLayer.isConnected&&!projectorLayer.hidden'))
   throw Error('Launch capture missed a visible phase (coarse, fine, labels, wires): '+samples.join(', '));
  return 'visible coarse, fine, label and wire samples '+samples.join(', ');
 }};
}
function foundryFilm(evaluate){
 let burning=0,separated=0,visibleHull=false;
 return {async frame(){
  const [age,pieces,span]=await evaluate(`(()=>{
   const ship=world.find(e=>e.freightSlot===1&&!e.dead);
   const wrecks=world.filter(e=>e.foundryWreck==='USV Rowan');
   return [ship?foundryBreakupAge(ship)??-1:null,wrecks.length,wrecks.length===2?dist(wrecks[0].pos,wrecks[1].pos):0];
  })()`);
  if(age===-1)visibleHull=true;
  if(age!=null&&age>=0)burning++;
  if(pieces===2&&span>5)separated++;
 },finish(){
  if(!visibleHull||burning<38||separated<12)throw Error('Foundry film missed the intact ship, timed breakup or drifting wrecks');
  return burning+' breakup frames, '+separated+' separated hull frames';
 }};
}
async function senetTurnFilm(evaluate,hz){
 const take=await evaluate(`(()=>{
   const [speaker,words]=quillTalk[p.mission.shopVisit.key];
   if(!lastRender)lastRender=performance.now();
   return VoiceBank.clips[VoiceBank.key(words,speaker)];
 })()`);
 if(!take)throw Error("Senet's active line has no recorded take");
 const duration=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',path.join(root,take)],{encoding:'utf8'}));
 if(!(duration>0))throw Error('Invalid dialogue duration for '+take);
 let yard=false,turn=false,pilot=false;
 return {frames:Math.ceil(duration*hz),radio:[{at:0,path:take}],async frame(i){
   const [key,age,door,rack,walk]=await evaluate("(()=>{const v=p.mission.shopVisit;return [v.key,v.age,v.doorCamera,v.rackCamera,v.walk]})()");
   if(key!=='shopClear'||(age>=.91&&door!==1)||rack!==0||walk!==0||Math.abs(age-i/hz)>.001)throw Error('Doorway framing lost at frame '+i);
   yard||=age<1.20;turn||=age>1.45&&age<2.04;pilot||=age>2.29;
 },finish(){
   if(!yard||!turn||!pilot)throw Error('Doorway study missed part of Senet’s turn');
   return 'continuous doorway shot from the yard glance through the turn toward Rook';
 }};
}
function depotFilm(evaluate){
 let approaching=false,cameraFrames=0,burning=0,wreck=0;
 return {async frame(){
  const [missile,camera,fire,split]=await evaluate(`(()=>{
   const s=p.mission.assault;
   return [s.rally.impactAt==null&&bolts.some(b=>b.depotTorpedo&&b.age<b.ttl),depotCameraActive(),
    (s.rally.fuseEvents||0)>0&&!s.destroyed,s.destroyed&&world.some(e=>e.siteKey===depotWreckKey)];
  })()`);
  approaching||=missile;if(camera)cameraFrames++;if(fire)burning++;if(split)wreck++;
 },finish(){
  if(!approaching||cameraFrames<190||burning<165||wreck<12)throw Error('Depot footage missed the torpedo, camera, ten-second fuse or wreck '+JSON.stringify({approaching,cameraFrames,burning,wreck}));
  return burning+' frames of burning hull and '+wreck+' wreck frames';
 }};
}
async function valveFilm(evaluate,scene){
 // The old trolley rig still advances off camera. Observe the actual deck
 // and measure the rendered pointer against the dial's own tilted axes.
 await evaluate(`(()=>{
  const begin=renderer.begin.bind(renderer),mesh=renderer.mesh.bind(renderer);
  renderer.begin=(camera,file,...args)=>{
   globalThis.slateFrame={file,parts:[]};
   return begin(camera,file,...args);
  };
  renderer.mesh=(key,build,pos,scale,basis,...args)=>{
   slateFrame.parts.push(key);
   if(key==='custody-meter')slateFrame.dial=basis;
   if(key==='custody-needle'&&slateFrame.dial){
    const [x,y]=slateFrame.dial;
    slateFrame.angle=Math.atan2(V.dot(basis[0],y),V.dot(basis[0],x));
   }
   return mesh(key,build,pos,scale,basis,...args);
  };
 })()`);
 const readings=new Set();
 let previous=scene.startTime,angle=null,before=0,after=0;
 return {async frame(){
  const {time,file,parts,angle:next}=await evaluate(`(()=>{
   if(mode!=='cine'||cinema.frames[cinema.index].shot!=='deck')throw Error('Left the receiving deck during inspection');
   if(!globalThis.slateFrame)throw Error('Receiving deck did not redraw');
   const frame=slateFrame;globalThis.slateFrame=null;
   return {...frame,time:cinema.deckAge};
  })()`);
  if(!(time>previous))throw Error('Receiving deck clock stalled');
  previous=time;
  if(time<=11.1||time>=16.2){
   // The live deck, its trolley and both speakers, with no painting behind them.
   const needed=['slate deck floor','slate deck hull','custody-cart','rescue-pod','cast rook','cast kade','cast medic','cast guard','cast port-watch'];
   if(file!=='art/sky-liberty.webp'||needed.some(name=>!parts.some(key=>key.startsWith(name))))throw Error('Missing live Slate receiving deck at '+time);
   if(time<=11.1)before++;else after++;
  }else{
   if(parts.join()!=='rescue-pod,custody-meter,custody-needle'||!Number.isFinite(next))
    throw Error('Missing Slate pressure insert at '+time);
   if(angle===null?Math.abs(next-.32)>.001:next<angle-.001)throw Error('Invalid Slate pressure rise at '+time);
   readings.add(Math.round(next*180/Math.PI));
   angle=next;
  }
 },finish(){
  const {frames,hz}=scene.motion;
  if(Math.abs(previous-scene.startTime-frames/hz)>1/hz||!before||!after||readings.size<15||Math.abs(angle-2.74)>.001)
   throw Error('Slate film missed a deck shot or the full gauge sweep');
  return before+' opening deck frames, '+readings.size+' distinct needle angles, '+after+' closing deck frames';
 }};
}
async function capture(name,url,take){
 const page=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT',signal:AbortSignal.timeout(20000)})).json();
 const ws=new WebSocket(page.webSocketDebuggerUrl),jobs=new Map(),errors=[];
 let captureError;
 try{
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
  let sequence=0,prepareMs=0;
  ws.onmessage=({data})=>{
   const msg=JSON.parse(data);
   if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text);
   const job=jobs.get(msg.id);if(!job)return;
   jobs.delete(msg.id);clearTimeout(job.timer);
   if(msg.error)job.reject(Error(msg.error.message));else job.resolve(msg.result);
  };
  const send=(method,params={},stage='')=>new Promise((resolve,reject)=>{
   const id=++sequence,timer=setTimeout(()=>reject(new CaptureCommandTimeout(name,stage?method+' ('+stage+')':method)),captureDeadline(scenes[name],take,stage,prepareMs));
   jobs.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));
  });
  const evaluate=async (expression,stage)=>{
   const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true},stage);
   if(r.exceptionDetails)throw Error(name+' '+(r.exceptionDetails.exception?.description||r.exceptionDetails.text));
   return r.result.value;
  };
  await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
  await send('Network.setBlockedURLs',{urls:['*/docs/screenshots/*','*/previews/*']});
  await send('Page.enable');await send('Runtime.enable');await send('Emulation.setFocusEmulationEnabled',{enabled:true});
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false,...scenes[name]?.viewport});
  if(scenes[name]?.viewport?.mobile)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`const browserFrame=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=callback=>typeof gameLoop==='function'&&callback===gameLoop?0:browserFrame(callback);
   ${values.canvas||scenes[name]?.canvas?"const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:get.call(this,type,...args)};":''}
   Object.defineProperty(window,'localStorage',{value:sessionStorage});let seed=2026;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);`});
  await send('Page.navigate',{url});
  let ready=false;
  for(let i=0;i<200;i++){if(await evaluate("document.readyState==='complete'&&typeof renderer!=='undefined'&&!!renderer")){ready=true;break}await delay(100)}
  if(!ready)throw Error('Game failed to start');
  if(scenes[name]?.visit)await evaluate(await readFile(new URL('./previews/workshop-visit.js',import.meta.url),'utf8'));
  if(scenes[name]?.hearthBar)await evaluate(await readFile(new URL('./previews/bar-visit.js',import.meta.url),'utf8'));
  if(scenes[name]?.boothVisit)await evaluate(await readFile(new URL('./previews/booth-visit.js',import.meta.url),'utf8'));
  if(scenes[name]?.barTalk)await evaluate(await readFile(new URL('./previews/bar-talks.js',import.meta.url),'utf8'));
  const natural=scenes[name]?.kind==='naturalPassage';
  if(natural)await evaluate(await readFile(new URL('./previews/natural-passage.js',import.meta.url),'utf8'));
  if(take){
   await evaluate(await readFile(new URL('./previews/frostline.js',import.meta.url),'utf8'));
   if(take==='landingSound'){
    await evaluate(await readFile(new URL('./previews/setup.js',import.meta.url),'utf8'));
    const ticks=Math.ceil(scenes[name].motion.frames*30/scenes[name].motion.hz);
    const port=scenes[name].port||'Stuttgart';
    console.log(name+' recording game audio over '+ticks+' ticks');
    const data=await evaluate(`surfaceTransferSound(${ticks},${!!scenes[name].departure},${JSON.stringify(port)})`);
    await writeFile(path.join(drafts,name+'.wav'),Buffer.from(data,'base64'));
   }else if(take==='naturalSound'){
    const data=await evaluate(`(async()=>{
     const pilot=naturalPassagePilot();
     const pcm=await recordGameSound(${scenes[name].motion.frames},i=>pilot.step(i,false),()=>AudioDeck.setVoice(true));
     pilot.finish();return pcm;
    })()`);
    await writeFile(path.join(drafts,name+'.wav'),Buffer.from(data,'base64'));
   }else if(take==='workshopSound'){
    const data=await evaluate('workshopVisitSound('+JSON.stringify(scenes[name].visit)+')');
    await writeFile(path.join(drafts,name+'.wav'),Buffer.from(data,'base64'));
   }else if(take==='havenSound'||take==='hearthSound'||take==='barSound'||take==='boothSound'||take==='talkSound'){
    await evaluate(await readFile(new URL('./previews/setup.js',import.meta.url),'utf8'));
    const data=await evaluate(take==='barSound'?'barVisitSound()':take==='boothSound'?'boothVisitSound()':take==='talkSound'?'barTalkSound('+JSON.stringify(scenes[name].barTalk)+')':'openingSound('+String(take==='hearthSound')+')');await writeFile(path.join(drafts,name+'.wav'),Buffer.from(data,'base64'));
   }else if(audioPreviews.includes(take)){
    const {wav,radio}=await evaluate('documentationSound('+JSON.stringify(take)+')');
    await writeFile(path.join(drafts,take+'.wav'),Buffer.from(wav,'base64'));
    if(errors.length)throw Error(errors.join('\n'));
    return radio;
   }else if(take==='sound'){
    // The audio pass plays back at wall-clock speed, independent of GPU speed.
    await evaluate('frostlineFlight().then(f=>globalThis.frostlineAudioFlight=f)');
    const {wav,radio}=await evaluate('frostlineSound('+crossing.frames+')');
    crossing.radio=radio;
    const soundState=await evaluate('frostlineAudioFlight.result()');
    for(const moment of ['tunnelFrame','arrivalFrame']){
     if(soundState[moment]==null||Math.abs(soundState[moment]-crossing[moment])>7)
      throw Error('Frostline sound and picture disagree at '+moment+': '+soundState[moment]+' / '+crossing[moment]);
    }
    await writeFile(path.join(drafts,'audio.wav'),Buffer.from(wav,'base64'));
   }else{
    await evaluate('frostlineFlight().then(f=>globalThis.previewFlight=f)');
    const samples=new Set(),stills=new Set();
    let completed=false;
    // Record the real approach, full transit and the first settled cockpit view.
    // Sixty seconds is a failure deadline for a ship stuck at the gate.
    for(let i=0;i<60*30;i++){
     if(i%120===0)console.log(name+' frame '+(i+1));
     const {still:moment,finished}=await evaluate('previewFlight.step(true)');
     if(moment)stills.add(moment);
     const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:95});
     if(i%15===0)samples.add(data);
     await writeFile(path.join(drafts,String(i).padStart(3,'0')+'.jpg'),Buffer.from(data,'base64'));
     if(values.stills&&moment){
      const still=await send('Page.captureScreenshot',{format:'webp',quality:90});
      await writeFile(path.join(drafts,moment+'.webp'),Buffer.from(still.data,'base64'));
     }
     if(finished){completed=true;break}
    }
    const state=await evaluate('previewFlight.result()');
    if(filmStills.some(name=>!stills.has(name)))throw Error('Recording missed a featured moment');
    console.log('Frostline flight',state);
    if(samples.size<8)throw Error('The flight recording did not capture moving frames');
    if(!completed||!state.entered||!state.tunnel||!state.exited)throw Error('Incomplete crossing '+JSON.stringify(state));
    crossing=state;
   }
   if(errors.length)throw Error(errors.join('\n'));return;
  }
  if(scenes[name].kind==='documentation')await evaluate(await readFile(new URL('./previews/documentation.js',import.meta.url),'utf8'));
  if(scenes[name].kind==='custody')await evaluate(await readFile(new URL('./previews/custody.js',import.meta.url),'utf8'));
  if(['cockpit','projectorLaunch'].includes(scenes[name].kind))await evaluate(await readFile(new URL('./previews/cockpit.js',import.meta.url),'utf8'));
  if(!scenes[name].motion)await evaluate('AudioDeck.setVoiceFallback(false);AudioDeck.setVoice(false);AudioDeck.setMusic(false);AudioDeck.setVolume(0)');
  await evaluate(await readFile(new URL('./previews/setup.js',import.meta.url),'utf8'));
  const started=Date.now();
  await evaluate('preparePreview('+JSON.stringify(scenes[name])+')','prepare '+scenes[name].kind);
  prepareMs=Date.now()-started;
  if(prepareMs>10000)console.log('Prepared '+name+' in '+(prepareMs/1000).toFixed(1)+'s');
  if(errors.length)throw Error(name+' '+errors.join('\n'));
  if(await evaluate("mode==='menu'&&page==='pause'"))throw Error(name+' lost focus before capture');
  async function checkDrawingBuffer(){
   const scene=scenes[name],viewport=scene.viewport,density=viewport.deviceScaleFactor||1;
   const expectedWidth=Math.round(viewport.width*density),expectedHeight=Math.round(viewport.height*density);
   const [width,height,webgl]=await evaluate('renderer.gl?[renderer.gl.drawingBufferWidth,renderer.gl.drawingBufferHeight,true]:[renderer.canvas.width,renderer.canvas.height,false]');
   if(scene.requireNativeWebGL&&!webgl)throw Error(name+' requires WebGL');
   if((values.canvas||scene.canvas)&&webgl)throw Error(name+' requires the software renderer');
   if(!webgl&&scene.nativePixels){
    // A full-frame painting draws directly to the canvas. Keep the
    // buffer check below and require the correct image to have decoded.
    const door=scene.kind==='tobinHome'&&scene.cue==='shopClear';
    const plate=door&&await evaluate('!!(renderer.surfacePlateRect&&Art.image("art/tobin-back-door.webp")&&!renderer.faces.length)');
    const raster=plate?null:await evaluate('renderer.cam.closeupDetail ? [renderer.deckRaster?.width,renderer.deckRaster?.height] : null');
    if(raster&&(raster[0]!==expectedWidth||raster[1]!==expectedHeight))
     throw Error(name+' software close-up rendered internally at '+raster.join('×')+', expected '+expectedWidth+'×'+expectedHeight);
   }
   if(width!==expectedWidth||height!==expectedHeight)
    throw Error(name+' requires '+expectedWidth+'×'+expectedHeight+' scene pixels, got '+width+'×'+height);
  }
  const verifyPixels=scenes[name].nativePixels||scenes[name].requireNativeWebGL;
  if(verifyPixels&&!scenes[name].motion)await checkDrawingBuffer();
  if(scenes[name].motion){
   const {hz,dialogue}=scenes[name].motion,dir=path.join(drafts,name);
   await mkdir(dir);
   const haven=scenes[name].havenOpening!=null,hearth=scenes[name].hearthArrival!=null,bar=!!scenes[name].hearthBar,booth=!!scenes[name].boothVisit,talk=scenes[name].barTalk,visit=scenes[name].visit,opening=haven||hearth||bar||booth||!!talk||!!visit;
   const harbor=scenes[name].harborWatch,landing=scenes[name].kind==='copperfieldLanding';
   // Replay the same simulation steps as preceding workers without paying
   // for duplicate pictures. Install the mesh observer only after the seek.
   if(slice?.start){
    // The bar behind the windows first comes into view midway through
    // the walk. Give newly visible surfaces a real draw and decode before
    // recording the overlap, just as they get on the uninterrupted take.
    await evaluate(`(async()=>{
     for(let i=0;i<${slice.start};i++)updateHearthArrival(1/${hz},i===${slice.start-1});
     await Promise.all([...Art.images.values()].map(im=>im.decode?.()));
    })()`);
    await delay(500);
   }
   const film=scenes[name].slatePass?slatePassFilm(evaluate):scenes[name].ironmereMoor?await miningFilm(evaluate,scenes[name].ironmereMoor,hz):landing?copperfieldFilm(evaluate,hz,scenes[name].departure,scenes[name].port):harbor?await harborFilm(evaluate,hz,harbor==='warehouse'):natural?{frame:i=>evaluate('passagePilot.step('+i+',true)'),finish:()=>evaluate('passagePilot.finish()')}:dialogue?await senetTurnFilm(evaluate,hz):visit?await workshopFilm(evaluate,visit,hz):bar?await barFilm(evaluate):talk?await barTalkFilm(evaluate,talk):booth?await boothFilm(evaluate):hearth?await hearthFilm(evaluate):haven?await havenFilm(evaluate):scenes[name].depot?depotFilm(evaluate):scenes[name].foundryCasualty?foundryFilm(evaluate):scenes[name].kind==='custody'?await valveFilm(evaluate,scenes[name]):await projectorFilm(evaluate,scenes[name].sable);
   const frames=film.frames??scenes[name].motion.frames;
   const lossless=!!scenes[name].losslessFrames,imageExt=lossless?'png':'jpg';
   const first=slice?.start??0;
   for(let i=first;i<(slice?.end??frames);i++){
    if(i===first||i%120===0)console.log(name+' frame '+(i+1)+' / '+frames);
    if(!landing&&!harbor&&!natural&&(!(opening||dialogue)||i>first))await evaluate('gameLoop(lastRender+1000/'+hz+')');
    if(slice){
     const at=await evaluate("cinema?.chapter?.hearthArrival?hearthArrivalElapsed():null");
     if(at==null||Math.abs(at*hz-i)>.001)throw Error('Hearth clock mismatch at frame '+i+': '+at);
    }
    await film.frame(i);
    if(verifyPixels)await checkDrawingBuffer();
    const {data}=await send('Page.captureScreenshot',lossless?{format:'png'}:{format:'jpeg',quality:93});
    await writeFile(path.join(dir,String(i).padStart(3,'0')+'.'+imageExt),Buffer.from(data,'base64'));
    if(harbor==='warehouse'&&[6,16,18].some(t=>i===t*hz))await captureWarehouseLaunch(evaluate,send,dir,i/hz);
    if(name==='copperfield-harbor-watch'&&i===6*hz)await captureCopperfieldWake(evaluate,send,dir);
    if(name==='copperfield-harbor-watch'&&[2,11,20].some(t=>i===t*hz))await captureCopperfieldGauge(evaluate,send,dir,i/hz);
    if(name==='copperfield-harbor-watch'&&i===Math.round(10.25*hz))await captureDimBow(evaluate,send,dir);
   }
   if(slice){
    if(errors.length)throw Error(errors.join('\n'));
    if(!first){
     await capture(name,url,'hearthSound');
     await rename(path.join(drafts,name+'.wav'),path.join(dir,'audio.wav'));
    }
    await writeApronReceipt(root,dir,slice,await film.observe(),film.radio);
    await rename(dir,values.output);
    return;
   }
   const result=await film.finish();
   if(errors.length)throw Error(errors.join('\n'));
   if(opening)await capture(name,url,visit?'workshopSound':bar?'barSound':booth?'boothSound':talk?'talkSound':hearth?'hearthSound':'havenSound');
   const transfer=landing||scenes[name].sable;
   if(transfer)await capture(name,url,'landingSound');
   if(natural)await capture(name,url,'naturalSound');
   const soundtrack=dialogue?path.join(root,film.radio[0].path):path.join(drafts,name+'.wav');
   const audio=transfer||opening||natural||dialogue?['-i',soundtrack,'-map','0:v','-map','1:a','-c:a','aac','-b:a','160k','-af','apad','-t',String(frames/hz)]:['-an'];
   execFileSync('ffmpeg',['-nostdin','-loglevel','error','-framerate',String(hz),'-i','%03d.'+imageExt,...audio,'-c:v','libx264','-crf',lossless?'15':'18','-pix_fmt','yuv420p','-movflags','+faststart',path.join(drafts,previewFilename(name))],{cwd:dir});
   if(harbor){
    const file=path.join(drafts,previewFilename(name));
    if(harbor==='warehouse'){
     console.log('Verified warehouse hull at six and sixteen seconds and propeller wash at eighteen:',verifyWarehouseLaunch(file,dir));
     console.log('Eastern steam and fixed gantry in the movie:',verifyEasternVents(file));
    }else{verifyHarborMotion(file);verifyHarborLight(file,name)}
    if(name==='copperfield-harbor-watch'){
     console.log('Verified cabin movement on '+verifyCopperfieldCadence(file)+' of 59 adjacent frame pairs');
     console.log('Verified the passing wash moves the recorder in '+verifyCopperfieldGauge(file,dir)+' encoded pixels');
     console.log('Tracked the tug across '+verifyCopperfieldPass(file,dir,hz)+' horizontal pixels in eleven seconds');
     console.log('Verified tug refraction in '+verifyCopperfieldWake(file,dir)+' encoded waterline pixels');
     console.log('Verified breaking bow wave against '+verifyCopperfieldBow(file,dir)+' live comparison pixels');
     console.log('Verified reflected hull detail against '+verifyCopperfieldMirror(file,dir)+' live comparison pixels');
     console.log('Verified the dim bow pressure ridge against '+verifyDimBow(file,dir)+' live comparison pixels');
    }
   }
   if(opening||dialogue)verifyRecordedLines(path.join(drafts,previewFilename(name)),root,film.radio,
    dialogue?{maxCueOffset:1/hz}:undefined);
   console.log('Recorded '+name+' across '+frames+' live frames ('+result+')');return;
  }
  const selector=scenes[name].clip;
  const clip=selector&&await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:Math.floor(r.left)-14,y:Math.floor(r.top)-12,width:Math.ceil(r.width)+28,height:Math.ceil(r.height)+24,scale:1}})()`);
  const stillFormat=scenes[name].losslessStill?{format:'png'}:{format:'webp',quality:90};
  const readbackStart=Date.now();
  const shot=await send('Page.captureScreenshot',{...stillFormat,...(clip?{clip}:{})},'still readback');
  const readbackMs=Date.now()-readbackStart;
  if(readbackMs>10000)console.log('Read back '+name+' in '+(readbackMs/1000).toFixed(1)+'s');
  const pixels=Buffer.from(shot.data,'base64');
  const framePath=path.join(drafts,previewFilename(name));await writeFile(framePath,pixels);
  const sample=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-threads','1','-i',framePath,'-vf','scale=32:20','-frames:v','1','-pix_fmt','gray','-f','rawvideo','pipe:1'],{timeout:15000});
  if(Math.max(...sample)-Math.min(...sample)<16)throw Error(name+' captured a blank or covered frame');
  console.log('Captured '+name);
 }catch(error){captureError=error;throw error}
 finally{
  for(const job of jobs.values())clearTimeout(job.timer);
  ws.close();
  try{await fetch(endpoint+'/json/close/'+page.id,{signal:AbortSignal.timeout(10000)})}
  catch(closeError){if(!captureError)throw closeError}
 }
}
try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 endpoint=process.env.ROOK_CDP_URL;
 let restart;
 if(!endpoint){
  const bin=process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome');
  restart=async()=>{await closeCaptureBrowser(chrome);endpoint=await launchCaptureBrowser(bin)};
  await restart();
 }
 const url='http://127.0.0.1:'+server.address().port+'/';
 if(values.audio){
  for(const name of audioPreviews){
   const radio=await capture(name,url,name);
   execFileSync('ffmpeg',['-loglevel','error','-y','-i',name+'.wav','-c:a','libmp3lame','-q:a','2',name+'.mp3'],{cwd:drafts,stdio:'inherit'});
   if(radio.length)verifyRecordedLines(path.join(drafts,name+'.mp3'),root,radio,{maxCueOffset:.25});
   await mkdir(values.output,{recursive:true});await rename(path.join(drafts,name+'.mp3'),path.join(values.output,name+'.mp3'));
   console.log('Recorded '+name+' from game audio');
  }
 }
 if(values.video){
  await capture('frostline-crossing',url,'frames');await capture('frostline-crossing',url,'sound');
  const movieSeconds=crossing.frames/30;
  execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','30','-i','%03d.jpg','-i','audio.wav','-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-af','apad','-t',String(movieSeconds),'-movflags','+faststart','frostline-crossing.mp4'],{cwd:drafts,stdio:'inherit'});
  verifyRecordedLines(path.join(drafts,'frostline-crossing.mp4'),root,crossing.radio,{maxCueOffset:.25});
  if(values.stills){
   await mkdir(values.stills,{recursive:true});
   for(const name of filmStills)await rename(path.join(drafts,name+'.webp'),path.join(values.stills,name+'.webp'));
  }
  await mkdir(values.output,{recursive:true});
  await rename(path.join(drafts,'frostline-crossing.mp4'),path.join(values.output,'frostline-crossing.mp4'));
  console.log('Recorded '+movieSeconds+' seconds of cockpit flight and game audio');
 }
 const failed=[];
 for(const name of names){
  try{
   if(scenes[name].motion)await capture(name,url);
   else await captureStill(()=>capture(name,url),restart);
  }catch(error){console.error(error.message);failed.push(name)}
 }
 if(failed.length)throw Error('Incomplete gallery: '+failed.join(', '));
 await mkdir(values.output,{recursive:true});
 if(!slice)for(const name of names)await rename(path.join(drafts,previewFilename(name)),path.join(values.output,previewFilename(name)));
}finally{
 await closeCaptureBrowser(chrome);
 server.close();server.closeAllConnections();await rm(profile,{recursive:true,force:true,maxRetries:8,retryDelay:200});await rm(drafts,{recursive:true,force:true});
}
