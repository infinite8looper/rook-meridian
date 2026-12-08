import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';

export async function cueHarborCrossing(evaluate){
 return evaluate(`(()=>{
  const v=dockVista,boat=v?.camera.atmosphere?.boat;
  if(!boat||!ui.classList.contains('apron-view'))throw Error('Expected an occupied waterfront');
  const life=v.camera.atmosphere,aspect=renderer.canvas.width/renderer.canvas.height;
  const width=Math.min(1,aspect/(life.canvas.width/life.canvas.height))*v.camera.surfaceZoom;
  const middle=((1-width)*v.camera.surfacePan+.54*width)*life.water.pw;
  let best=Infinity,crossing=0;
  for(let i=0;i<100;i++){
   const t=(i/100*boat.crossing-boat.phase+1)*boat.period;
   const pose=harborVesselPose(boat,t),error=pose?Math.abs(pose.x-middle):Infinity;
   if(error<best){best=error;crossing=t}
  }
  let start=crossing-6;
  while(start<v.elapsed)start+=boat.period;
  // Pick a real crossing when a visible shore light also switches mid-shot.
  const lamp=life.water.lamps.reduce((a,b)=>Math.abs(a.cx-middle)<Math.abs(b.cx-middle)?a:b);
  let found=false;
  for(let pass=0;pass<64&&!found;pass++){
   for(let t=2;t<=9;t+=.25){
    if(Math.abs(portWindowDarkness(lamp,start+t+.5)-portWindowDarkness(lamp,start+t))>.90){found=true;break}
   }
   if(!found)start+=boat.period;
  }
  if(!found)throw Error('No harbor crossing with a visible quay light transition');
  updatePortVista(start-v.elapsed,false);renderPortVista();return v.elapsed;
 })()`);
}

// Sample the published movie, after camera crop, hangar occlusion and encoding.
// Rectangles are surveyed in the 1280 × 800 harbor-watch recipes. The median
// excludes a briefly passing ship that could otherwise conceal frozen water.
export function verifyHarborMotion(file){
 const regions=[['open channel','90:28:1090:484'],['inner basin','56:16:772:478'],['quay floor','65:20:85:658']];
 const scores=regions.map(([label,rect])=>{
  const filter='fps=3,crop='+rect+',tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-';
  const result=execFileSync('ffmpeg',['-nostdin','-v','error','-i',file,'-an','-vf',filter,'-f','null','-'],{encoding:'utf8',timeout:30000});
  const samples=Array.from(result.matchAll(/YAVG=([\d.]+)/g),m=>Number(m[1])).sort((a,b)=>a-b);
  if(samples.length<30)throw Error('Harbor movie too short to examine '+label);
  return samples[Math.floor(samples.length/2)];
 });
 if(Math.min(scores[0],scores[1])<3||scores[2]>1.5)
  throw Error('Water or shoreline motion changed in '+file+': '+regions.map(([label],i)=>label+' '+scores[i].toFixed(2)).join(', '));
 return scores;
}

// Observe the fixed fixture itself after encoding. The sustained range rejects
// a stationary lamp even in a movie whose surrounding water is already moving.
export function verifyHarborLight(file,name){
 const rect={'copperfield-harbor-watch':'6:6:368:374','ember-rest-harbor-watch':'6:6:618:405'}[name];
 if(!rect)throw Error('Missing a surveyed lamp in '+name);
 const filter='fps=4,crop='+rect+',signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-';
 const report=execFileSync('ffmpeg',['-nostdin','-v','error','-i',file,'-an','-vf',filter,'-f','null','-'],{encoding:'utf8',timeout:30000});
 const values=Array.from(report.matchAll(/YAVG=([\d.]+)/g),m=>Number(m[1])).sort((a,b)=>a-b);
 const range=values[values.length-3]-values[2];
 if(values.length<40||!(range>30))throw Error('The quay lamp did not switch in '+name);
 return range;
}

// Follow the wheelhouse in the encoded pass. The reference comes from the
// same live capture, so paint or lighting changes don't require a stored still.
export function verifyCopperfieldPass(movie,dir,hz){
 const options={cwd:dir,encoding:'utf8',timeout:30000};
 execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i','wake-on.png','-vf','crop=126:46:640:456,scale=63:23',
  '-frames:v','1','wheelhouse.pgm'],options);
 const filter=['trim=end=12',`select=not(mod(n\\,${hz}))`,'crop=1020:154:170:408','scale=510:77',
  'find_rect=object=wheelhouse.pgm:threshold=0.4:ymin=10:ymax=38','metadata=print:key=lavfi.rect.x:file=-'].join(',');
 const report=execFileSync('ffmpeg',['-nostdin','-v','error','-i',path.resolve(movie),'-an','-vf',filter,'-f','null','-'],options);
 const positions=Array.from(report.matchAll(/lavfi\.rect\.x=(\d+)/g),m=>2*Number(m[1]));
 // This broadside section is roughly 180 pixels per hull length. Allow speeds
 // from one twentieth to one third of a hull per second at the fixed camera.
 if(positions.length!==12||positions.slice(1).some((x,i)=>positions[i]-x<9||positions[i]-x>60))
  throw Error('Missing, stationary or discontinuous Copperfield tug in encoded pass: '+positions.join(', '));
 return positions[0]-positions.at(-1);
}

// This fixed rectangle sees the lit cabin panels at mid-passage. A 24 fps
// harbor baked into a 60 fps file holds the cabin still on most adjacent pairs.
export function verifyCopperfieldCadence(movie){
 const filter='trim=start=5.5:end=6.5,crop=64:22:659:475,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-';
 const output=execFileSync('ffmpeg',['-nostdin','-v','error','-i',movie,'-an','-vf',filter,'-f','null','-'],{encoding:'utf8',timeout:30000});
 const differences=Array.from(output.matchAll(/YAVG=([\d.]+)/g),m=>Number(m[1]));
 const moving=differences.filter(value=>value>1).length;
 if(differences.length!==59||moving<56)throw Error('Cabin moved on '+moving+' of '+differences.length+' adjacent frames in the 60 fps Copperfield crossing');
 return moving;
}

// The ordinary water motion and foam are present in both stills. Keep the
// camera and simulation on the same frame while toggling just the tug slopes.
async function harborStill(send,dir,file){
 const {data}=await send('Page.captureScreenshot',{format:'png'});
 await writeFile(path.join(dir,file),Buffer.from(data,'base64'));
}
export async function captureCopperfieldWake(evaluate,send,dir){
 const shot=file=>harborStill(send,dir,file);
 await shot('wake-on.png');
 await evaluate(`const wakeReviewScene=dockVista.camera.atmosphere,wakeReviewSlopes=wakeReviewScene.water.wake;
  const reviewHullMirror=paintHarborHullMirror;
  if(!wakeReviewSlopes?.active)throw Error('Expected the tug in the filmed passage');
  const drawWakeReview=slopes=>{
   wakeReviewScene.water.wake=slopes;wakeReviewScene.last=-1;
   // The camera normally uploads a new horizon on the next simulation tick.
   // We need the same tick with a different water surface.
   renderer.horizonFrame=-1;renderPortVista();
  };`);
 try{
  await evaluate('paintHarborHullMirror=paintHarborBroadsideMirror;drawWakeReview(wakeReviewSlopes);true');
  await shot('strip-mirror.png');
  await evaluate('paintHarborHullMirror=reviewHullMirror;true');
  await evaluate('drawWakeReview(null);true');
  await shot('wake-off.png');
  await evaluate('wakeReviewScene.boat.bowWave=false;drawWakeReview(wakeReviewSlopes);true');
  await shot('bow-off.png');
 }finally{
  await evaluate('paintHarborHullMirror=reviewHullMirror;wakeReviewScene.boat.bowWave=true;drawWakeReview(wakeReviewSlopes);true');
 }
}

// At the dim shoulder leave the white foam, ambient swell and stern wash in
// both stills. Compare only the water displaced by the bow at this game tick.
export async function captureDimBow(evaluate,send,dir){
 await harborStill(send,dir,'dim-bow-on.png');
 await evaluate('const restoreBowSlope=addHarborBowWave;true');
 try{
  await evaluate('addHarborBowWave=()=>{};drawWakeReview(wakeReviewSlopes);true');
  await harborStill(send,dir,'dim-bow-off.png');
 }finally{
  await evaluate('addHarborBowWave=restoreBowSlope;drawWakeReview(wakeReviewSlopes);true');
 }
}

// Keep the whole moving water and ship in both frames. Disconnect only
// the four supports of the recorder from the local wake elevation.
export async function captureCopperfieldGauge(evaluate,send,dir,seconds){
 const response=await evaluate(`(()=>{
  const w=dockVista.camera.atmosphere.water,t=dockVista.elapsed;
  if(!w.wake?.elevation)throw Error('Missing free-surface height at the gauge');
  const loaded=copperfieldGaugePose(w,t),height=w.wake.elevation;
  try{
   w.wake.elevation=null;
   const ambient=copperfieldGaugePose(w,t);
   return {lift:loaded.center[1]-ambient.center[1],tilt:V.len(V.sub(loaded.axes[1],ambient.axes[1]))};
  }finally{w.wake.elevation=height}
 })()`);
 if(seconds!==11){
  if(response.lift!==0||response.tilt!==0)throw Error('Unexpected wake at the gauge at '+seconds+' s');
  return;
 }
 if(response.lift<.05||response.tilt<.03)throw Error('The passing crest missed the gauge at '+seconds+' s');
 await harborStill(send,dir,'gauge-wash.png');
 await evaluate('const gaugeElevation=copperfieldWakeElevation;true');
 try{
  await evaluate('copperfieldWakeElevation=()=>0;drawWakeReview(wakeReviewSlopes);true');
  await harborStill(send,dir,'gauge-ambient.png');
 }finally{
  await evaluate('copperfieldWakeElevation=gaugeElevation;drawWakeReview(wakeReviewSlopes);true');
 }
}

function grayFramePatch(file,rect,time){
 return execFileSync('ffmpeg',['-nostdin','-v','error',...(time?['-ss',String(time)]:[]),'-i',file,
  '-frames:v','1','-vf','crop='+rect,'-pix_fmt','gray','-f','rawvideo','pipe:1'],{timeout:30000});
}
function verifyWaterlinePatch(movie,dir,rect,off,minimum,label,on='wake-on.png',time=6){
 // Compare the same game time to both stills only where the effect was visible.
 const wet=grayFramePatch(path.join(dir,on),rect),dry=grayFramePatch(path.join(dir,off),rect),film=grayFramePatch(movie,rect,time);
 const [width,height]=rect.split(':').map(Number);
 if([wet,dry,film].some(patch=>patch.length!==width*height))
  throw Error('Incomplete '+label+' comparison at '+time+' seconds');
 let visible=0,wetError=0,dryError=0;
 for(let i=0;i<wet.length;i++){
  if(Math.abs(wet[i]-dry[i])<5)continue;
  visible++;wetError+=Math.abs(film[i]-wet[i]);dryError+=Math.abs(film[i]-dry[i]);
 }
 if(visible<minimum||wetError>=dryError)throw Error('Missing '+label+' in encoded footage: '+visible+' pixels, error enabled '+wetError+', disabled '+dryError);
 return visible;
}

export function verifyCopperfieldWake(movie,dir){
 return verifyWaterlinePatch(movie,dir,'320:52:800:470','wake-off.png',100,'tug wake refraction');
}

export function verifyCopperfieldBow(movie,dir){
 return verifyWaterlinePatch(movie,dir,'112:44:572:490','bow-off.png',25,'breaking bow wave');
}

export function verifyCopperfieldMirror(movie,dir){
 return verifyWaterlinePatch(movie,dir,'220:44:580:506','strip-mirror.png',100,'reflected hull');
}

export function verifyDimBow(movie,dir){
 return verifyWaterlinePatch(movie,dir,'80:40:424:504','dim-bow-off.png',12,'dim bow pressure ridge','dim-bow-on.png',10.25);
}
export function verifyCopperfieldGauge(movie,dir){
 return verifyWaterlinePatch(movie,dir,'70:84:790:425','gauge-ambient.png',20,'wake response at the gauge','gauge-wash.png',11);
}

export async function captureWarehouseLaunch(evaluate,send,dir,time){
 const stem='warehouse-'+time;
 await harborStill(send,dir,stem+'.png');
 const drawing=time===18?'paintWarehousePropeller':'drawWarehouseLaunch';
 await evaluate(`window.restoreWarehouseDrawing=${drawing};
  window.refreshWarehouseFrame=()=>{dockVista.camera.atmosphere.last=-1;renderer.horizonFrame=-1;renderPortVista()}`);
 try{
  await evaluate(drawing+'=()=>{};refreshWarehouseFrame();true');
  await harborStill(send,dir,stem+'-off.png');
 }finally{
  await evaluate(drawing+'=restoreWarehouseDrawing;refreshWarehouseFrame();true');
 }
}
export function verifyWarehouseLaunch(movie,dir){
 return [[6,'190:82:613:348',180],[16,'240:82:753:348',180],[18,'320:88:690:350',16]].map(([t,rect,minimum])=>{
  const stem='warehouse-'+t;
  return verifyWaterlinePatch(movie,dir,rect,stem+'-off.png',minimum,t===18?'launch propeller wash':'warehouse launch',stem+'.png',t);
 });
}

// A boat can cross successfully while small distant vents stay baked into the
// sky. Compare each plume separately, with a nearby rigid girder as a control.
export function verifyEasternVents(movie){
 const regions=[['upper vent','22:14:953:161'],['lower vent','16:18:978:163'],['gantry','24:6:1026:164']];
 return regions.map(([name,rect])=>{
  const first=grayFramePatch(movie,rect,2);
  const [width,height]=rect.split(':').map(Number);
  const fractions=[5,8,11].map(time=>{
   const later=grayFramePatch(movie,rect,time);
   if(first.length!==width*height||later.length!==first.length)throw Error('Incomplete frame of the '+name);
   let changed=0;
   for(let i=0;i<first.length;i++)if(Math.abs(first[i]-later[i])>=4)changed++;
   return changed/first.length;
  });
  if(name==='gantry'?Math.max(...fractions)>.12:Math.min(...fractions)<.12)
   throw Error('Unexpected motion in Copperfield '+name+': '+fractions.map(f=>Math.round(100*f)+'%').join(', '));
  return {name,percent:fractions.map(f=>Math.round(100*f))};
 });
}
