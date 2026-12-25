// Offline primary-camera review. Render 90 independent times, no pose
// interpolation or retiming in the encoder. Each worker owns its game VM.
import {spawn,execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {footboard} from './apron-scene.mjs';
const [patient,bin,out,jobs='1',slot,tmp]=process.argv.slice(2);
const workers=Number(jobs),width=1280,height=720,hz=60,count=90;
if(!out||!Number.isInteger(workers)||workers<1||workers>count)throw Error('Pass patient-standing-08, the crew cache, output folder and worker count');
if(slot!==undefined){
 const study=footboard(patient,{width,height,crew:bin});
 for(let i=Number(slot);i<count;i+=workers){
  const shot=study.render(26+i/hz);
  const roles=new Set(shot.meshes.map(m=>m.role));
  for(const role of ['patient','porter','orderly','rook','kez','doctor','father','daughter'])
   if(!roles.has(role))throw Error('Missing '+role);
  writeFileSync(join(tmp,i+'.rgba'),shot.pixels);
  console.log('Frame',i,'at',26+i/hz);
 }
}else{
 mkdirSync(out,{recursive:true});
 const dir=mkdtempSync(join(bin,'walk-'));
 try{
  const runs=Array.from({length:workers},(_,k)=>new Promise((resolve,reject)=>{
   const proc=spawn(process.execPath,['--max-old-space-size=5000',fileURLToPath(import.meta.url),
    patient,bin,out,jobs,String(k),dir],{stdio:'inherit'});
   proc.once('error',reject);
   proc.once('exit',code=>code===0?resolve():reject(Error('Worker '+k+' failed')));
  }));
  const results=await Promise.allSettled(runs);
  for(const result of results)if(result.status==='rejected')throw result.reason;
  execFileSync('ffmpeg',['-v','error','-y','-f','image2','-framerate',String(hz),'-vcodec','rawvideo',
   '-pixel_format','rgba','-video_size',width+'x'+height,'-i',join(dir,'%d.rgba'),'-an',
   '-vcodec','libx264','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',join(out,'walk.mp4')]);
 }finally{
  rmSync(dir,{recursive:true,force:true});
 }
}
