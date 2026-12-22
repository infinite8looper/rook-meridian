import {readFileSync,writeFileSync,copyFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fps as studyRate,last} from './motion.mjs';
import {game} from '../../game-vm.mjs';

const [work,out,shot]=process.argv.slice(2),insert=shot==='insert';
const fps=insert?game()('beckfordInsert.fps'):studyRate;
const coverage=[],distance=(a,b)=>Math.hypot(...a.map((v,i)=>b[i]-v));
for(let i=0;i<=last;i++){
 const {eyes,coverage:visible,counts}=JSON.parse(readFileSync(join(work,i+'.actor.json')));
 for(const eye of eyes){
  const span=distance(eye.center,eye.target);
  const hit=eye.center.map((x,k)=>x+eye.ray[k]*span);
  eye.missMM=distance(eye.target,hit)*1000;
  if(i>=30&&!(eye.missMM<1e-6))throw Error('Eye missed the seam at '+i);
 }
 coverage.push({i,eyes,visible,counts});
}
const clip=join(work,'turn.mp4');
execFileSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-start_number','0','-i',join(work,'%d.png'),
 '-frames:v',String(coverage.length),'-vf',insert?'crop=1672:940:0:0,setsar=1':'scale=1152:648:flags=lanczos,setsar=1',
 '-an','-c:v','libx264','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',clip]);
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-count_frames','-show_entries',
 'stream=width,height,nb_read_frames,avg_frame_rate','-of','json',clip])).streams[0];
if(Number(probe.nb_read_frames)!==coverage.length||probe.avg_frame_rate!==fps+'/1')throw Error('Unexpected frame rate or duration');
console.log(probe);
// Inspect the encoded frames as the reviewer will see them. A large
// isolated luminance change is a useful frame to inspect for a pop.
const bytes=probe.width*probe.height;
const gray=execFileSync('ffmpeg',['-v','error','-i',clip,'-pix_fmt','gray','-f','rawvideo','pipe:1'],{maxBuffer:bytes*(coverage.length+1)});
if(gray.length!==bytes*coverage.length)throw Error('Missing decoded sample');
const regions=insert?
 {eyes:[970,270,1230,420],grip:[680,296,977,538],stone:[756,485,1042,708],mouth:[990,443,1165,545]}:
 {eyes:[635,229,757,306],grip:[515,218,658,362],stone:[562,326,723,464],window:[521,29,749,99]};
for(let i=1;i<coverage.length;i++){
 const change=coverage[i].meanLumaChange={};
 for(const [name,[l,t,r,b]] of Object.entries(regions)){
  let sum=0;
  for(let y=t;y<b;y++)for(let x=l;x<r;x++){
   const q=bytes*i+y*probe.width+x;
   sum+=Math.abs(gray[q]-gray[q-bytes]);
  }
  change[name]=sum/((r-l)*(b-t));
 }
}
for(const i of [0,15,30,45])copyFileSync(join(work,i+'.png'),join(out,'frame-'+i+'.png'));
writeFileSync(join(out,'motion.json'),JSON.stringify({probe,regions,coverage},null,1)+'\n');
copyFileSync(clip,join(out,'.turn-build.mp4'));
renameSync(join(out,'.turn-build.mp4'),join(out,insert?'beckford-turn.mp4':'turn.mp4'));
if(!insert)copyFileSync('scripts/play/beckford-fit-turn/review.html.in',join(out,'index.html'));
