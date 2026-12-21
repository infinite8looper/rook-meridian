// Compare two freshly captured 60 Hz takes. Encode the crops together
// so both sides always display the same frame, even on slow devices.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [before,current]=process.argv.slice(2);
if(!current)throw Error('Pass the two rehearsal directories');
const hands=process.argv.includes('--hands');
const sleeves=process.argv.includes('--sleeves');
const shoulders=hands||sleeves||process.argv.includes('--shoulders');
const focus=hands?'Hand':sleeves?'Sleeve':'Shoulder';
const tip=hands?'Watch the thumb turn in toward the clasp, then follow the fingertips as the key slides across the counter.':sleeves?'Look at the width of the arm below the worn plate and the folds just above the turned cuff.':'Watch the gap under the plate on the right of the picture and the tilt of the other rim as Kade reaches.';
const [start,last,crop]=shoulders?[0,159,hands?'604:384:542:504':sleeves?'928:452:694:268':'800:340:820:266']:[68,149,'744:650:604:190'];
const inputs=[];
for(const take of [before,current]){
 const file=join(take,'turn.mp4');
 const {streams:[s]}=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0',
  '-show_entries','stream=width,height,nb_frames,r_frame_rate','-of','json',file]));
 if(s.width!==1672||s.height!==942||s.r_frame_rate!=='60/1'||s.nb_frames!=='160')
  throw Error('Expected the 160-frame handover in '+take);
 inputs.push('-i',file);
}
const part='trim=start_frame='+start+':end_frame='+(last+1)+',crop='+crop+',setpts=4*(PTS-STARTPTS)';
execFileSync('ffmpeg',['-v','error','-y',...inputs,'-filter_complex',
 '[0:v]'+part+'[a];[1:v]'+part+'[b];[a][b]hstack=inputs=2[out]',
 '-map','[out]','-r','15','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','14',
 '-movflags','+faststart',join(current,'timing.mp4')]);
const guides=shoulders?[[0,'Opening',''],[132,'Reach','reach/'],[159,'Push','slide/']]:[];
for(const [,name,path] of guides){
 execFileSync('ffmpeg',['-v','error','-y','-i',join(current,path,'reference.png'),
  '-vf','crop='+crop,join(current,name+'.png')]);
}
writeFileSync(join(current,'timing.html'),`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hearth · ${shoulders?focus:"Timing"} comparison</title>
<style>
*{box-sizing:border-box}
body{background:#10171c;color:#ede9de;font:16px/1.5 system-ui;margin:2vh auto;width:min(96vw,1488px)}
header,nav{display:flex;align-items:center;flex-wrap:wrap;gap:.6rem}
h1{font-size:1.25rem;margin-right:auto}
a,output{color:#99e3ea}
section{display:grid;grid-template-columns:1fr 1fr;text-align:center;color:#c2d4dd}
video{display:block;width:100%;margin:.5em auto}
button{font:inherit;color:inherit;background:#263942;padding:.35rem .8rem;border:1px solid #4e6979;border-radius:.3rem}
input{flex:1;min-width:120px;accent-color:#9fd5e3}
p{max-width:85ch}
figure{margin:1em auto;width:min(100%,800px);text-align:center}
img{display:block;width:100%;height:auto;margin:.5em auto}
</style>
<header><h1>Kade · ${shoulders?focus+" fit":"The reach"}</h1><a href="index.html">Full shot and painted guides ↗</a></header>
${hands?'<nav><a href="grip/index.html">Kade’s hand from four angles</a><a href="rook/index.html">Rook’s hands</a><a href="voice.mp4">Full shot with dialogue</a></nav>':''}
<section><b>${shoulders?'Earlier fit':'Earlier timing'}</b><b>${hands?'Full hand mesh and revised grip':sleeves?'Shaped sleeves':shoulders?'Padded mount':'Elbow follows wrist'}</b></section>
<video controls playsinline muted loop preload="auto" src="timing.mp4"></video>
<nav>
<button id="back">−1</button><button id="next">+1</button>
<input id="seek" type="range" min="${start}" max="${last}" value="${start}" aria-label="Source frame">
<output id="frame">Frame ${start}</output>
${shoulders?guides.map(([f,name])=>'<button data-frame="'+f+'">'+name+'</button>').join(''):'<button id="middle">Wrist halfway</button><button id="guide">Painted pose</button>'}
</nav>
${shoulders?'<figure><figcaption id="label">Painted opening · frame 0</figcaption><img id="painting" src="Opening.png" alt="Painted guide for the selected pose"></figure><p>Both takes play at quarter speed. Pick a pose above to compare the same frame with its painting. '+tip+'</p>':'<p>Both sides play at quarter speed. Follow the elbow above the brass key. The wrist reaches half its travel at frame 116 on both sides. The elbow reaches halfway at frame 117 on the left and 119 on the right. The next painted pose is frame 132.</p>'}
<script>
const v=document.querySelector('video'),el=id=>document.getElementById(id);
const start=${start},last=${last};
const frame=()=>Math.min(last,start+Math.floor(v.currentTime*15+.0001));
function move(f){v.pause();v.currentTime=(Math.max(start,Math.min(f,last))-start+.25)/15}
el('seek').oninput=e=>move(+e.target.value);
el('back').onclick=()=>move(frame()-1);
el('next').onclick=()=>move(frame()+1);
if(el('middle')){
 el('middle').onclick=()=>move(116);
 el('guide').onclick=()=>move(132);
}
for(const b of document.querySelectorAll('[data-frame]'))b.onclick=()=>{
 move(+b.dataset.frame);
 el('painting').src=b.textContent+'.png';
 el('label').textContent='Painted '+b.textContent.toLowerCase()+' · frame '+b.dataset.frame;
};
function display(){el('seek').value=frame();el('frame').textContent='Frame '+frame()}
v.ontimeupdate=display;
v.onseeked=display;
</script>
</html>`);
