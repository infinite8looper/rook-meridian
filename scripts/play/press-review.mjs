// Render unmodified production actors and tool geometry in the workshop.
// Two diagnostic cameras inspect the same scene outside the story edit.
import {once} from 'node:events';
import {execFileSync,spawn} from 'node:child_process';
import {mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {workshop} from './lantern-fit-stage.mjs';

const out=process.argv[2];
if(!out)throw Error('Pass a directory for the local press review');
mkdirSync(out,{recursive:true});
const width=1440,height=810,{run,draw}=workshop(width,height,{}, {production:true});
run(`const pressBegin=renderer.begin;let inspection;
renderer.begin=function(cam,...args){
 if(inspection)Object.assign(cam,lookAt(...inspection));
 pressBegin.call(this,cam,...args);
}`);
const shots=[
 ['grip','Kade · Grip',[[.734,1.244,.224],[.547,1.049,-.125],.68]],
 ['profile','Kade · Profile',[[.961,1.192,-.271],[.56,1.075,-.175],.75]],
 ['room','Bench',null],
 ['pull','Mair · Start',null,0,true],
 ['load','Mair · Load',null,.31,true],
 ['stop','Mair · Stop',null,.62,true],
 ['reset','Mair · Return',null,.81,true],
 ['end','Last pull',null,14.62,true],
 ['desk','Clerk · Flight board',null,0,false,9.24],
 ['pencil','Clerk · Pencil',[[-2.23,1.176,-2.25],[-2.725,.89,-1.89],.81],0,false,.48]
];
for(const [name,,cam,stroke=0,inside=false,desk] of shots){
 const clock=desk??(2+stroke*.76);
 run(`inspection=${JSON.stringify(cam)};
 Object.assign(p.mission.seatPress,{deskApproach:${Number(desk!==undefined)},travel:${stroke/5},approach:${Number(inside)},target:3,clock:${clock},age:${clock}})`);
 const {pixels}=draw(null);
 execFileSync('ffmpeg',['-threads','2','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,'-i','pipe:0','-frames:v','1',join(out,name+'.png')],{input:pixels});
}
// Record two complete strokes plus the reversal at real game speed.
// Advance the same travel, clock and crew expressions on every exposure.
async function record(name,count,initial){
 const film=join(out,'recording.mp4');
 const encoder=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba',
  '-video_size',width+'x'+height,'-framerate','60','-i','pipe:0','-c:v','libx264','-threads','2',
  '-pix_fmt','yuv420p','-crf','15','-movflags','+faststart',film],{stdio:['pipe','ignore','inherit']});
 const done=once(encoder,'close');
 try{
  run('inspection=null;Object.assign(p.mission.seatPress,'+JSON.stringify(initial)+')');
  for(let frame=0;frame<count;frame++){
   if(frame)run('advanceLanternPress(1/60)');
   const {pixels}=draw(null);
   if(!encoder.stdin.write(Buffer.from(pixels)))await once(encoder.stdin,'drain');
  }
 }finally{encoder.stdin.end()}
 const [code]=await done;
 if(code!==0)throw Error('Press film failed to encode');
 renameSync(film,join(out,name+'.mp4'));
}
await record('press',92,{age:2,clock:2,travel:0,target:1,approach:1,inside:true,deskApproach:0,atDesk:false});
// The last mark, look to the board, and return to the first row.
await record('desk',193,{age:7.7,clock:7.7,travel:0,target:0,approach:0,inside:false,deskApproach:1,atDesk:true});
writeFileSync(join(out,'index.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lantern Anchor · Playable poses</title><style>
body{background:#0b141c;color:#f7f1dd;max-width:1280px;margin:3vh auto;padding:0 2vw;font:16px/1.45 system-ui}
h1{margin:.25em 0;font-weight:560;letter-spacing:-.03em}a{color:#95d6ef}p{color:#b5cbd4;max-width:82ch}
nav{display:flex;gap:.5rem;flex-wrap:wrap;margin:1rem 0}nav a{background:#182834;padding:.5rem .84rem;border-radius:.25rem;text-decoration:none}
[aria-current]{background:#f2cf91;color:#0e1920}img,video{width:100%;height:auto;max-height:70vh;object-fit:contain;display:block}
</style><a href="../../motion.html">← Motion review</a>
<h1>Lantern Anchor · Repair press</h1>
<p>These are the playable models. Kade steadies the clamp as Mair advances the screw. The two Kade views and the pencil close-up move in for inspection. The rest use the game’s views. Compare the <a href="../">separate fitted study</a>.</p>
<nav>${shots.map(([id,name])=>'<a href="#'+id+'">'+name+'</a>').join('')}</nav>
<img src="grip.png" alt="Kade’s grip" width="1440" height="810">
<h2>Two ratchet strokes</h2>
<p>Watch the elbow on the return and the gauge during the pull. Each turn of the screw holds while Mair resets the handle.</p>
<button type="button" id="rate">Quarter speed</button>
<video muted controls playsinline loop src="press.mp4?v=${Date.now()}"></video>
<h2 id="ledger">The sixth entry</h2>
<p>Check that the tip lifts before the clerk looks at the board, then follows her eyes back to the first line.</p>
<button type="button" id="slow">Quarter speed</button>
<video id="deskFilm" muted controls playsinline loop src="desk.mp4?v=${Date.now()}"></video>
<script>
function replay(rate,film){
rate.onclick=()=>{
 film.playbackRate=film.playbackRate===1?.25:1;
 rate.textContent=film.playbackRate===1?'Quarter speed':'Normal speed';
 film.play();
};
}
replay(document.querySelector('#rate'),document.querySelector('video'));
replay(document.querySelector('#slow'),document.querySelector('#deskFilm'));
const views=Array.from(document.querySelectorAll('nav a')),picture=document.querySelector('img');
function show(){
 const current=views.find(a=>a.hash===location.hash)||views[0];
 views.forEach(a=>a===current?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
 picture.src=current.hash.slice(1)+'.png?v=${Date.now()}';picture.alt=current.textContent;
}
addEventListener('hashchange',show);show();
</script></html>`);
