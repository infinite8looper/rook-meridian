/* Films and stills from the resident browser in cast-studio.mjs.
   node scripts/play/cast-film.mjs list <scene>
   node scripts/play/cast-film.mjs film <scene> <out.mp4> [--lines 0-3] [--fps 24] [--crop x,y,w,h]
   node scripts/play/cast-film.mjs still <scene> <out.jpg> --at line:second,line:second [--crop x,y,w,h] [--cols 3]
   Crop values are fractions of the frame, from 0 to 1.
   A film plays every line at game speed with its recording underneath. */
import {spawn,execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {parseArgs} from 'node:util';

const {values:o,positionals:[job,scene,out]}=parseArgs({allowPositionals:true,options:{port:{type:'string',default:'8790'},lines:{type:'string'},fps:{type:'string',default:'24'},crop:{type:'string'},at:{type:'string'},cols:{type:'string'},width:{type:'string'},tail:{type:'string',default:'0.5'}}});
export async function page(source){
 const reply=await fetch('http://127.0.0.1:'+o.port+'/eval',{method:'POST',body:source}),{value,error}=await reply.json();
 if(error)throw Error(error);return value;
}
const crop=o.crop?.split(',').map(Number),options=extra=>JSON.stringify({crop,width:o.width&&Number(o.width),...extra});
const shot=(i,t,extra)=>page('castStudio.frame('+[JSON.stringify(scene),i,t,options(extra)]+')').then(s=>Buffer.from(s,'base64'));
const lines=await page('castStudio.ready('+JSON.stringify(scene)+')');
if(job==='list')lines.forEach((l,i)=>console.log(i,l.seconds,l.speaker+': '+l.line));
else if(job==='still'){
 const dir=await mkdtemp(path.join(tmpdir(),'cast-')),at=o.at.split(',').map(s=>s.split(':').map(Number));
 for(const [k,[i,t]] of at.entries())await writeFile(path.join(dir,String(k).padStart(3,'0')+'.jpg'),await shot(i,t));
 const cols=Number(o.cols)||Math.min(3,at.length);
 execFileSync('ffmpeg',['-v','error','-y','-i',path.join(dir,'%03d.jpg'),'-vf','tile='+cols+'x'+Math.ceil(at.length/cols)+':padding=4','-frames:v','1','-q:v','2',out]);
 await rm(dir,{recursive:true});
}else if(job==='film'){
 const [from,to=from]=(o.lines||'0-'+(lines.length-1)).split('-').map(Number),fps=Number(o.fps),tail=Number(o.tail);
 const dir=await mkdtemp(path.join(tmpdir(),'cast-')),silent=path.join(dir,'picture.mp4');
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','19','-preset','veryfast','-pix_fmt','yuv420p',silent],{stdio:['pipe','inherit','inherit']});
 const closed=new Promise(r=>ff.on('close',r)),sound=[];let frame=0;
 for(let i=from;i<=to;i++){
  const clip=await page('(l=>l?VoiceBank.clips[VoiceBank.key(l.line,l.speaker)]||null:null)(castStudio.script('+JSON.stringify(scene)+')['+i+'])');
  if(clip)sound.push([frame/fps,clip]);
  const n=Math.round((lines[i].seconds+tail)*fps);
  for(let k=0;k<n;k++,frame++)if(!ff.stdin.write(await shot(i,k/fps,{quality:.9})))await new Promise(r=>ff.stdin.once('drain',r));
 }
 ff.stdin.end();await closed;
 const voices=sound.filter(([,f])=>existsSync(f));
 if(voices.length)execFileSync('ffmpeg',['-v','error','-y','-i',silent,...voices.flatMap(([,f])=>['-i',f]),'-filter_complex',voices.map(([at],i)=>`[${i+1}:a]adelay=${Math.round(at*1000)}:all=1[a${i}]`).join(';')+';'+voices.map((_,i)=>`[a${i}]`).join('')+`amix=inputs=${voices.length}:normalize=0[a]`,'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-t',String(frame/fps),out]);
 else execFileSync('ffmpeg',['-v','error','-y','-i',silent,'-c','copy',out]);
 await rm(dir,{recursive:true});console.log(out,(frame/fps).toFixed(1)+' s',voices.length+' voices');
}
