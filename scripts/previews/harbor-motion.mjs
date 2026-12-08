import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';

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

// The ordinary water motion and foam are present in both stills. Keep the
// camera and simulation on the same frame while toggling just the tug slopes.
export async function captureCopperfieldWake(evaluate,send,dir){
 const shot=async file=>{
  const {data}=await send('Page.captureScreenshot',{format:'png'});
  await writeFile(path.join(dir,file),Buffer.from(data,'base64'));
 };
 await shot('wake-on.png');
 await evaluate(`const wakeReviewScene=dockVista.camera.atmosphere,wakeReviewSlopes=wakeReviewScene.water.wake;
  if(!wakeReviewSlopes?.active)throw Error('Expected the tug in the filmed passage');
  const drawWakeReview=slopes=>{
   wakeReviewScene.water.wake=slopes;wakeReviewScene.last=-1;
   // The camera normally uploads a new horizon on the next simulation tick.
   // We need the same tick with a different water surface.
   renderer.horizonFrame=-1;renderPortVista();
  };`);
 try{
  await evaluate('drawWakeReview(null);true');
  await shot('wake-off.png');
 }finally{
  await evaluate('drawWakeReview(wakeReviewSlopes);true');
 }
}

export function verifyCopperfieldWake(movie,dir){
 // Six seconds into the 1280 × 800 watch, the tug has just passed this patch.
 // Compare the encoded frame to both stills only where the effect was visible.
 function waterline(file,time){
  return execFileSync('ffmpeg',['-nostdin','-v','error',...(time?['-ss',String(time)]:[]),'-i',file,
   '-frames:v','1','-vf','crop=320:52:800:470','-pix_fmt','gray','-f','rawvideo','pipe:1'],{timeout:30000});
 }
 const wet=waterline(path.join(dir,'wake-on.png')),dry=waterline(path.join(dir,'wake-off.png')),film=waterline(movie,6);
 let visible=0,wetError=0,dryError=0;
 for(let i=0;i<wet.length;i++){
  if(Math.abs(wet[i]-dry[i])<5)continue;
  visible++;wetError+=Math.abs(film[i]-wet[i]);dryError+=Math.abs(film[i]-dry[i]);
 }
 if(visible<100||wetError>=dryError)throw Error('Missing tug refraction in encoded footage: '+visible+' pixels, error with wake '+wetError+', without '+dryError);
 return visible;
}
