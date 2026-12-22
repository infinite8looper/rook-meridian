// Reproduce the 1/3 second turn with an independent 3D raster at every
// sample. Keep large working frames outside the checkout.
import {spawn,execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {withHandles} from './door-fit-motion.mjs';
import {pose,supportNeck} from './door-fit-pose.mjs';
import {doorSkeleton} from './door-fit-skeleton.mjs';
import {readStanding} from './senet-standing-audit.mjs';

const [study,work,site,mode='render']=process.argv.slice(2);
if(!study||!work||!site||!['render','assemble'].includes(mode))
 throw Error('Pass SENET_07 WORK_DIR REVIEW_DIR [render|assemble] [--fixed-neck]');
mkdirSync(work,{recursive:true});
mkdirSync(site,{recursive:true});
const json=path=>JSON.parse(readFileSync(path));
const poses=json('docs/reference/tobin-door/reaction.json');
const steps=Array.from({length:23},(_,k)=>k-1);
const name=k=>k<0?'before':k>20?'after':'take-'+String(k).padStart(2,'0');
const fixedNeck=process.argv.includes('--fixed-neck');
const input=k=>fixedNeck?supportNeck(withHandles(poses,k)):withHandles(poses,k);
async function partition(id,ids){
 const file=join(work,'poses-'+id+'.json');
 writeFileSync(file,JSON.stringify(Object.fromEntries(ids.map(k=>[name(k),input(k)]))));
 const child=spawn(process.execPath,['--max-old-space-size=4096','scripts/play/door-fit-study.mjs',study,work,file,'2'],{stdio:'inherit'});
 await new Promise((resolve,reject)=>{
  child.on('error',reject);
  child.on('exit',code=>code===0?resolve():reject(Error('Frame worker exited '+code)));
 });
}
if(mode==='render'){
 const count=Number(process.env.DOOR_WORKERS??2);
 if(!Number.isInteger(count)||count<1||count>21)throw Error('Invalid worker count');
 await Promise.all(Array.from({length:count},(_,i)=>partition(i,steps.filter(k=>(k+1)%count===i))));
}
const body=doorSkeleton(readStanding(study).joints,fixedNeck);
const all=steps.map(k=>{
 const report=json(join(work,name(k)+'-marks.json')),fit=input(k);
 body.sample(k+1,pose(fit,470.5/Math.tan(report.camera.fov/2)),report);
 if(Math.abs(report.sourceFrame-fit.frame)>1e-7||report.samples!==4||report.faceSamples!==16||
    report.turnDegrees>85.2||Object.keys(report.intersections).length||report.chin.minAxisGap<0||
    report.buckles.some(b=>b.maxGap>0||b.minGap< -1.6)||
    Math.abs(report.gaze.tension-fit.tension)>1e-7)
  throw Error('Inspect pose '+k+' before encoding');
 return {k,age:report.age,head:fit.head,body:fit.body,twist:report.turnDegrees,chin:report.chin,
  intersections:report.intersections,eyes:report.gaze.anglesDegrees,brow:report.gaze.tension,blink:report.performance.blink};
});
const lengths=body.result();
writeFileSync(join(site,'skeleton.json'),JSON.stringify(body.trace));
writeFileSync(join(site,'lengths.json'),JSON.stringify(lengths,null,2)+'\n');
const frames=all.slice(1,-1),handles=[all[0],all.at(-1)];
// The exact endpoint is a separate hold still. Including it in the file
// would make a 350 ms movie and extend the dialogue by one extra frame.
const video=join(site,'senet-turn.mp4');
execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','60','-start_number','0',
 '-i',join(work,'take-%02d.png'),'-frames:v','20','-vf','pad=1672:942:0:0','-an',
 '-c:v','libx264','-threads','3','-preset','slow','-crf','11','-pix_fmt','yuv420p',
 '-movflags','+faststart',video]);
const probe=JSON.parse(execFileSync('ffprobe',['-loglevel','error','-select_streams','v:0',
 '-show_entries','stream=width,height,duration,r_frame_rate,nb_frames','-of','json',video])).streams[0];
if(probe.nb_frames!=='20'||probe.r_frame_rate!=='60/1'||Math.abs(Number(probe.duration)-1/3)>1e-5)
 throw Error('Unexpected recording duration');
for(const k of [0,20])copyFileSync(join(work,name(k)+'.png'),join(site,name(k)+'.png'));
copyFileSync('docs/reference/tobin-door/listen.webp',join(site,'guide.webp'));
const title=fixedNeck?'Senet · fixed-length neck study':'Senet finds Rook’s eyeline';
writeFileSync(join(site,'index.html'),readFileSync('scripts/play/door-fit-film.html.in','utf8').replace('Senet finds Rook’s eyeline',title));
writeFileSync(join(site,'geometry.json'),JSON.stringify({probe,frames,handles},null,2)+'\n');
console.log(video,probe);
