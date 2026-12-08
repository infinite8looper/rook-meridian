// Record the actual apron, then expose where each horizontal scan crosses it.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {fileURLToPath} from 'node:url';
import {studyHarborCrests} from './harbor-crest-study.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const {values}=parseArgs({options:{output:{type:'string'},canvas:{type:'boolean'}}});
const out=path.resolve(values.output||'dist/review/copperfield-motion-study-current');
const name='copperfield-harbor-watch';
execFileSync(process.execPath,['scripts/generate-previews.mjs','--only',name,'--output',out,
 ...(values.canvas?['--canvas']:[])],{cwd:root,stdio:'inherit'});
const movie=name+'.mp4';
const {streams:[stream]}=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0',
 '-count_frames','-show_entries','stream=width,height,nb_read_frames,avg_frame_rate','-of','json',movie],{cwd:out}));
if(stream.width!==1280||stream.height!==800)throw Error('Re-survey the sample positions for this camera size.');
const count=Number(stream.nb_read_frames),[numerator,denominator]=stream.avg_frame_rate.split('/').map(Number);
const hz=numerator/denominator;
if(!(count>1&&hz>0&&Number.isFinite(hz)))throw Error('Missing movie timing.');
execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i',movie,'-an','-vf','crop=880:210:260:360',
 '-c:v','libx264','-crf','16','-movflags','+faststart','waterline.mp4'],{cwd:out});
// Include the fixed rail so the eye can distinguish travelling crests from camera motion.
execFileSync('ffmpeg',['-nostdin','-v','error','-y','-ss','14','-i',movie,'-t','6','-an',
 '-vf','crop=320:160:944:416','-c:v','libx264','-crf','16','-movflags','+faststart','open-water.mp4'],{cwd:out});
// Keep the two iron lips and the fixed gantry in the same frame as the steam.
execFileSync('ffmpeg',['-nostdin','-v','error','-y','-ss','2','-i',movie,'-t','9','-an',
 '-vf','crop=160:104:912:104','-c:v','libx264','-crf','15','-movflags','+faststart','east-vents.mp4'],{cwd:out});
const rows=[
 {title:'Open channel',id:'channel',x:1052,y:495,color:'0xf5cf66'},
 {title:'Tug crossing',id:'crossing',x:680,y:498,color:'0x74dcf1'},
 {title:'Quay floor',id:'floor',x:50,y:670,color:'0xe1a0da'}
];
const width=128;
function still(filter,file){
 execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i',movie,'-an','-vf',filter,'-frames:v','1',file],{cwd:out});
}
for(const {id,x,y} of rows){
 still(`format=gray,crop=${width}:1:${x}:${y},tile=1x${count}`,id+'.png');
}
still(rows.map(({x,y,color})=>`drawbox=x=${x}:y=${y-1}:w=${width}:h=3:color=${color}:t=fill`).join(','),'sample-lines.png');
const figures=rows.map(({id,title,color})=>`<figure><figcaption style="border-color:#${color.slice(2)}">${title}</figcaption><img src="${id}.png" alt="Time trace along the ${title.toLowerCase()} sample line"></figure>`).join('');
const crestStudy=studyHarborCrests(out,movie);
writeFileSync(path.join(out,'index.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Copperfield motion study</title><style>
*{box-sizing:border-box}body{background:#14191c;color:#e1e5e4;font:1rem/1.5 system-ui,sans-serif;max-width:62rem;margin:auto;padding:1rem}h1,h2{line-height:1.2}
video,.location{width:100%;height:auto}figure{margin:0;min-width:0}.traces{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem}
.traces img{width:100%;height:auto}figcaption{border-bottom:3px solid;padding-bottom:.35rem}a{color:#97d9ee}
button{font:inherit;background:#243239;color:#fff;border:1px solid #718a94;border-radius:.3rem;padding:.35rem .7rem;margin:.25rem .25rem .25rem 0}
</style><main><h1>Copperfield motion study</h1>
<video controls muted playsinline preload="metadata" src="${movie}"></video>
<div><button type="button" data-time="5.25">Bright bow at 5.25 s</button><button type="button" data-time="10.25">Dim bow at 10.25 s</button>
<button type="button" data-time="11">Wave lifts recorder at 11 s</button><button type="button" data-time="20">Water settles at 20 s</button>
<button type="button" data-time="14">Watch open-water crests at 14 s</button>
<button type="button" data-step="-1">Previous frame</button><button type="button" data-step="1">Next frame</button></div>
<details><summary>Watch the waterline close-up</summary><p>Follow the warm cabin windows down to their reflection. Watch the ripples break up the light below the cabin as the tug passes.</p><video controls muted playsinline preload="metadata" src="waterline.mp4"></video></details>
<details><summary>Follow a single crest above the right rail</summary><p>This six-second loop starts at 14 seconds in the full view. Pick a bright ridge above the rail. Watch where it forms, where its neighbors go and where it disappears. The cut back to the beginning is a replay.</p><video style="max-width:640px" controls loop muted playsinline preload="metadata" src="open-water.mp4"></video>
<p>In a <a href="https://jklymak.github.io/Phy426/lab_demos20/Waves_Holmes_Smith/#making-a-group-of-waves">wave-tank experiment</a>, a short burst sent a group across the tank. Individual crests grew at its rear and faded toward its front. Try following both an individual ridge and the patch of rougher water around it in the game.</p></details>
<h2>The two boiler vents beside the gantry</h2>
<video controls muted loop preload="metadata" style="max-width:480px" src="east-vents.mp4"></video>
<p>Follow one bright billow from a pipe mouth up toward the right. Watch for a gap to open behind it. The pipe rims and the crossbeam on the right should hold their positions.</p>
<h2>Where to look</h2><p>Watch the brass wave recorder to the right of center. The tug passes in front of it, its stern clears, then the spreading wake lifts one edge of the float. Follow its mast and its reflection until ordinary harbor motion resumes.</p>
<img class="location" src="sample-lines.png" alt="First frame of the apron view, with sample lines in gold across the open channel, blue across the tug route and pink on the quay floor.">
<h2>Motion through time</h2><p>Each row samples the same 128 pixels from one movie frame. Time runs downward from 0 to ${((count-1)/hz).toFixed(2)} seconds. Slanted streaks show features crossing the line. A fixed edge draws a vertical streak. These traces show changes in the image. Water speed requires a separate measurement.</p>
<div class="traces">${figures}</div>
${crestStudy}
<p>Compare the changing silhouette and bow contact at 30–37 seconds in the <a href="https://commons.wikimedia.org/wiki/File:Wedvaart_voor_stoomsleepboten.webm">Delfzijl tug film</a>. The <a href="https://www.cemyuksel.com/research/waveparticles/waveparticles_boat_fast.mp4">turning-boat tank demonstration</a> shows crests continuing across a boat’s earlier course.</p></main>
<script>
const video=document.querySelector('video');
for(const button of document.querySelectorAll('button[data-time]')){
 button.onclick=()=>{video.pause();video.currentTime=Number(button.dataset.time)};
}
for(const button of document.querySelectorAll('button[data-step]')){
 button.onclick=()=>{
  video.pause();
  const frame=Math.floor(video.currentTime*${hz}+1e-6)+Number(button.dataset.step);
  video.currentTime=(Math.max(0,Math.min(${count-1},frame))+.25)/${hz};
 };
}
</script></html>`);
console.log('Wrote '+path.join(out,'index.html'));
