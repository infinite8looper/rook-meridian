// Compare two freshly captured 60 Hz takes. Encode the crops together
// so both sides always display the same frame, even on slow devices.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [before,current]=process.argv.slice(2);
if(!current)throw Error('Pass the two rehearsal directories');
const inputs=[];
for(const take of [before,current]){
 const file=join(take,'turn.mp4');
 const {streams:[s]}=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0',
  '-show_entries','stream=width,height,nb_frames,r_frame_rate','-of','json',file]));
 if(s.width!==1672||s.height!==942||s.r_frame_rate!=='60/1'||s.nb_frames!=='160')
  throw Error('Expected the 160-frame handover in '+take);
 inputs.push('-i',file);
}
const part='trim=start_frame=68:end_frame=150,crop=744:650:604:190,setpts=4*(PTS-STARTPTS)';
execFileSync('ffmpeg',['-v','error','-y',...inputs,'-filter_complex',
 '[0:v]'+part+'[a];[1:v]'+part+'[b];[a][b]hstack=inputs=2[out]',
 '-map','[out]','-r','15','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','14',
 '-movflags','+faststart',join(current,'timing.mp4')]);
writeFileSync(join(current,'timing.html'),`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hearth · Timing comparison</title>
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
</style>
<header><h1>Kade · The reach</h1><a href="index.html">Full shot and painted guides ↗</a></header>
<section><b>Earlier timing</b><b>Elbow follows wrist</b></section>
<video controls playsinline muted loop preload="auto" src="timing.mp4"></video>
<nav>
<button id="back">−1</button><button id="next">+1</button>
<input id="seek" type="range" min="68" max="149" value="68" aria-label="Source frame">
<output id="frame">Frame 68</output>
<button id="middle">Wrist halfway</button><button id="guide">Painted pose</button>
</nav>
<p>Both sides play at quarter speed. Follow the elbow above the brass key. The wrist reaches half its travel at frame 116 on both sides. The elbow reaches halfway at frame 117 on the left and 119 on the right. The next painted pose is frame 132.</p>
<script>
const v=document.querySelector('video'),el=id=>document.getElementById(id);
const frame=()=>Math.min(149,68+Math.floor(v.currentTime*15+.0001));
function move(f){v.pause();v.currentTime=(Math.max(68,Math.min(f,149))-68+.25)/15}
el('seek').oninput=e=>move(+e.target.value);
el('back').onclick=()=>move(frame()-1);
el('next').onclick=()=>move(frame()+1);
el('middle').onclick=()=>move(116);
el('guide').onclick=()=>move(132);
function display(){el('seek').value=frame();el('frame').textContent='Frame '+frame()}
v.ontimeupdate=display;
v.onseeked=display;
</script>
</html>`);
