// Usage: node scripts/compare-ignition.mjs EARLIER_TAKE CURRENT_TAKE NEW_DIRECTORY
// Both inputs must come from record-launch.mjs with RELAUNCH=1. Keep the
// actual timing of both films. Compare stills by phase, never by video time.
import {copyFileSync,mkdirSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';

const [before,after,out]=process.argv.slice(2);
assert.ok(out&&resolve(before)!==resolve(after),'Supply two separate captures and a fresh output directory');
const shots=['launch-0','launch-1','launch-2','launch-3','launch-4','launch-6','forward','second-grid','second-lock'];
const labels=['First light','Major lines','Minor lines','Labels','Wireframes','Full field','Manual flight','Restart','Second lock'];
const takes=[before,after].map(dir=>{
 const log=JSON.parse(readFileSync(join(dir,'log.json'),'utf8'));
 assert.equal(log.name,'record-launch');
 assert.equal(log.errors.length,0);
 const stamp=log.notes.find(row=>row.text.startsWith('{"launchSource":'));
 assert.ok(stamp,'Recapture using the current record-launch driver');
 const {pilot,bundle}=JSON.parse(stamp.text).launchSource;
 assert.match(pilot,/^[a-f0-9]{64}$/);
 assert.match(bundle,/^[a-f0-9]{16}$/);
 const traces=log.notes.filter(row=>row.text.startsWith('{"launchTrace":')).map(row=>JSON.parse(row.text).launchTrace);
 assert.equal(traces.length,2,'Record both launches');
 for(const trace of traces){
  assert.ok(trace.done&&!trace.issue&&trace.frames>0);
  assert.deepEqual(trace.stages.map(s=>s.phase),[0,1,2,3]);
 }
 for(const shot of shots)assert.ok(log.screenshots.some(s=>s.name===shot),'Missing '+shot);
 assert.ok(statSync(join(dir,'launch.mp4')).size>0);
 return {pilot,bundle,viewport:log.viewport,renderer:log.renderer,started:log.startedAt,stages:traces[0].stages.map(s=>s.t.toFixed(2))};
});
assert.deepEqual(takes[0].viewport,takes[1].viewport);
assert.equal(takes[0].renderer,takes[1].renderer);
assert.equal(takes[0].pilot,takes[1].pilot,'Repeat the flight with exactly the same pilot file');
assert.notEqual(takes[0].bundle,takes[1].bundle,'Both takes came from the same build');
assert.notEqual(takes[0].started,takes[1].started);
const {width,height}=takes[1].viewport;
const latest=JSON.parse(readFileSync(join(after,'log.json'),'utf8'));
const rails=latest.notes.filter(row=>row.text.startsWith('{"launchTrace":')).map(row=>JSON.parse(row.text).launchTrace.rails);
const closed=rails.every(samples=>samples?.some(sample=>sample.index<-62));
const starter=width<height&&latest.screenshots.some(s=>s.name==='starter');
// Align the replay to the recorded charge, independently of load time.
const exposure=name=>latest.screenshots.find(s=>s.name===name)?.filmSeconds;
const pulseStart=Math.max(0,(exposure('launch-1')??1.8)-.35);
const pulseEnd=(exposure('launch-3')??4.15)-.25;
const earlier=JSON.parse(readFileSync(join(before,'log.json'),'utf8'));
// Each fresh Sable pilot starts its simulation clock at launch. Estimate the
// film offset from several compositor bookmarks so a slow first readback
// cannot put one ignition a tenth of a second ahead of the other.
const starts=[earlier,latest].map((log,i)=>{
 const offsets=log.screenshots.filter(s=>/^launch-[0-5]$/.test(s.name)&&s.simTime>=0&&s.simTime<7)
  .map(s=>s.filmSeconds-s.simTime).filter(Number.isFinite).sort((a,b)=>a-b);
 if(offsets.length<4)return;
 return Math.max(0,offsets[Math.floor(offsets.length/2)]+Number(takes[i].stages[0]));
});
const end=exposure('launch-5');
const paired=starts.every(Number.isFinite)&&Number.isFinite(end)&&end>starts[1];
assert.ok(pulseEnd>pulseStart);
mkdirSync(out);
if(starter)copyFileSync(join(after,'starter.png'),join(out,'starter.png'));
for(const [i,dir] of [before,after].entries()){
 for(const file of ['launch.mp4',...shots.map(name=>name+'.png')])copyFileSync(join(dir,file),join(out,i+'-'+file));
}
writeFileSync(join(out,'takes.json'),JSON.stringify(takes,null,2)+'\n');
writeFileSync(join(out,'index.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sable Anchor · Canopy review</title><link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}body{background:#080f15;color:#e8f2f3;font:16px/1.45 system-ui;margin:auto;padding:clamp(12px,3vw,48px);max-width:1800px}
header,nav,footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.5em}
h1{font-size:clamp(1.5rem,3vw,2.5rem);margin:.1em 0 .4em}header span{font:600 .84rem monospace;letter-spacing:.15em;color:#edbc74}
p{color:#b7c6ca;margin:.5em 0 1em;max-width:85ch}button,a{font:inherit;color:#a5e3eb}button{border:1px solid #354650;background:#101e26;padding:.45em .8em;cursor:pointer;border-radius:4px}
button[aria-pressed=true]{color:#111d26;background:#efc68b}nav{justify-content:start}
figure{position:relative;margin:1em 0 0;background:#020409}img,video{width:100%;display:block}video{max-height:72vh} [hidden]{display:none!important}
${width<height?'figure,footer,video{max-width:min(100%,'+(76*width/height)+'vh);margin-inline:auto}footer{gap:.5em}':''}
#earlier{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--x)) 0 0)}
figure:after{content:'';position:absolute;inset:0 auto 0 var(--x);width:1px;background:#f4bd77;pointer-events:none}
figure input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}figure:focus-within{outline:2px solid #efc68b}
#clock{display:flex;align-items:center;flex-wrap:wrap;gap:.6em;font-variant-numeric:tabular-nums;color:#efc68b}
#elapsed{accent-color:#efc68b;flex:1 1 11rem;min-width:0;height:2rem;margin:0;cursor:ew-resize}
#stamp{min-width:19ch}
#moment[hidden]{display:inline!important;visibility:hidden}
@media(max-width:640px){#elapsed{order:1;flex-basis:100%}}
footer{margin:.6em 0 1.8em}summary{cursor:pointer;color:#edbc74}summary+video{margin-top:.8em}details{margin:1em 0}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
.pair details{order:-1;margin:0}.pair summary{display:none}.pair video{margin:0}
.pair canvas{display:block;width:100%;height:auto;margin:.55em auto 0;border:1px solid #466574}
.pair div:before,.pair details:before{display:block;color:#edbc74;font:600 .88rem monospace;padding:.6em 0}
.pair div:before{content:'Current'}.pair details:before{content:'Earlier'}
${width>=height?'@media(max-width:760px){.pair{grid-template-columns:100%}.pair video{max-height:35vh}}':''}
</style>
<header><div><span>ROOK MERIDIAN &nbsp; / &nbsp; SABLE ANCHOR</span><h1>Canopy ignition</h1></div><a href="1-launch.mp4">Open new film ↗</a></header>
<p>${starter?'Watch the <a href="starter.png">NAV lamp under the windshield</a>. The charge should spread from its center and the fine lines should return to it.':'Watch the field grow around the windshield. Check the side panes, the distance marks and the line where glass meets metal.'} The second launch follows the return to the same berth.</p>
<nav aria-label="Replay current departure"><button data-rate="1">Replay from launch</button><button data-rate=".5">Half speed</button><button data-rate=".25">Quarter speed</button></nav>
${rails.every(samples=>samples?.length)?`<p><button id="follow" aria-pressed="false">Loop the pulse</button> Follow the light from the center lamp down both side windows at half speed.${closed?' Watch the two sparks meet below the switches just before the labels appear.':''}</p>`:''}
${paired?'<p><button id="pair" aria-pressed="false">Compare both starts</button> <button id="hold" hidden>Pause both</button> <button id="slow" aria-pressed="false" hidden>Half speed for both</button> '+(closed?'<button id="join">Inspect the lower arc</button> ':'')+'Watch both fields at flight speed first. Slow them down to follow the light around the seat.</p>':''}
<div id="clock" hidden><label for="elapsed">From first light</label><input id="elapsed" type="range" min="0" step=".05" value="0" aria-label="Seconds from first light in both films"><span id="stamp"></span><a id="moment" hidden>Link to this moment</a></div>
<section id="films"><div><video poster="${starter?'starter':'1-launch-0'}.png" controls muted playsinline preload="metadata" src="1-launch.mp4"></video></div>
<details><summary>Watch the previous departure</summary><video poster="0-launch-0.png" controls muted playsinline preload="none" src="0-launch.mp4"></video></details>
</section>
<h2>Compare a phase</h2>
<p>Drag across the cockpit or use the arrow keys on the divider. Both runs use the same pilot and viewport. The stills show corresponding stages. Their capture times can differ slightly.</p>
<nav>${labels.map((s,i)=>'<button data-step="'+i+'">'+s+'</button>').join('')}</nav>
<figure style="--x:50%"><img id="current" alt="Current canopy"><img id="earlier" alt="Earlier canopy"><input aria-label="Portion showing earlier canopy" type="range" value="50" min="0" max="100"></figure>
<footer><a id="left">Earlier frame ↗</a><button id="reset">Centre divider</button><a id="right">Current frame ↗</a></footer>
<script>
const shots=${JSON.stringify(shots)},pick=s=>document.querySelector(s),slider=pick('figure input');
slider.oninput=()=>pick('figure').style.setProperty('--x',slider.value+'%');
pick('#reset').onclick=()=>{slider.value=50;slider.oninput()};
function select(i){
 for(const button of document.querySelectorAll('[data-step]'))button.setAttribute('aria-pressed',String(+button.dataset.step===i));
 pick('#earlier').src=pick('#left').href='0-'+shots[i]+'.png';
 pick('#current').src=pick('#right').href='1-'+shots[i]+'.png';
}
for(const button of document.querySelectorAll('[data-step]'))button.onclick=()=>select(+button.dataset.step);
const follow=pick('#follow'),film=pick('video'),pulseStart=${pulseStart},pulseEnd=${pulseEnd};
const pair=pick('#pair'),hold=pick('#hold'),slow=pick('#slow'),previous=pick('details video'),both=[previous,film];
const starts=${JSON.stringify(starts)},end=${end??0};
const clock=pick('#clock'),elapsed=pick('#elapsed'),stamp=pick('#stamp'),moment=pick('#moment');
// Times are relative to each composited exposure of first light. A slider
// move must not change the actual delay between ignition and the first tags.
const stages=${JSON.stringify(takes[1].stages.map(t=>Number(t)-Number(takes[1].stages[0])))};
function markTime(seconds){
 elapsed.value=Math.max(0,seconds);
 const stage=stages.findLastIndex(t=>t<=Math.max(0,seconds)+1e-6);
 const text=Math.max(0,seconds).toFixed(2)+' s · '+(seconds>=5?'Full field':['Major lines','Minor lines','Labels','Wireframes'][stage]);
 stamp.textContent=text;elapsed.setAttribute('aria-valuetext',text);
 moment.href='?at='+Number(elapsed.value).toFixed(2);
}
function clearLenses(){
 for(const v of both){
  v.onloadedmetadata=v.onseeked=null;
  v.parentNode.querySelector('canvas')?.remove();
 }
}
function startFilm(video){
 // A scrub can pause a pending play before its first frame is decoded.
 video.play().catch(error=>{
  if(error.name!=='AbortError'||!video.paused)throw error;
 });
}
function playPair(){
 clearLenses();
 moment.hidden=true;
 hold.textContent='Pause both';
 for(const v of both)startFilm(v);
}
function resetPair(){
 both.forEach((v,i)=>{v.currentTime=starts[i]});
}
function stopPair(){
 if(!pair||pair.getAttribute('aria-pressed')!=='true')return;
 clearLenses();
 pair.setAttribute('aria-pressed','false');hold.hidden=slow.hidden=clock.hidden=true;
 pick('#films').classList.remove('pair');pick('details').open=false;
 film.ontimeupdate=null;
 for(const v of both){v.pause();v.controls=true;v.playbackRate=1}
}
if(pair){
 function pairSpeed(half){
  slow.setAttribute('aria-pressed',String(half));
  for(const v of both)v.playbackRate=half?.5:1;
 }
 slow.onclick=()=>pairSpeed(slow.getAttribute('aria-pressed')!=='true');
 elapsed.max=Math.floor((end-starts[1])*20)/20;
 elapsed.oninput=()=>{
  const time=Number(elapsed.value);
  clearLenses();
  both.forEach((v,i)=>{
   v.pause();
   const seek=()=>{v.onloadedmetadata=null;v.currentTime=starts[i]+time};
   if(v.readyState)seek();
   else{v.onloadedmetadata=seek;v.preload='auto';v.load()}
  });
  moment.hidden=false;
  hold.textContent='Resume both';markTime(time);
 };
 function showPair(){
  loop(false);
  pair.setAttribute('aria-pressed','true');hold.hidden=slow.hidden=clock.hidden=false;markTime(0);
  pairSpeed(false);
  pick('#films').classList.add('pair');pick('details').open=true;
  for(const v of both)v.controls=false;
  // Start both films at their own first ignition phase. Keep real timing
  // between exposures, even when a compositor dropped a frame.
  resetPair();
  film.ontimeupdate=()=>{
   if(film.seeking||previous.seeking||film.paused)return;
   if(film.currentTime>end){resetPair();markTime(0);return}
   markTime(film.currentTime-starts[1]);
   const target=starts[0]+film.currentTime-starts[1];
   if(Math.abs(previous.currentTime-target)>.065)previous.currentTime=Math.max(0,target);
  };
 }
 pair.onclick=()=>{
  if(pair.getAttribute('aria-pressed')==='true'){stopPair();return}
  showPair();playPair();
 };
 hold.onclick=()=>{
  if(film.paused){playPair();return}
  for(const v of both)v.pause();
  moment.hidden=false;
  markTime(film.currentTime-starts[1]);
  hold.textContent='Resume both';
 };
 const join=pick('#join');
 if(join)join.onclick=()=>{
  if(pair.getAttribute('aria-pressed')!=='true')showPair();
  clearLenses();
  // Hold both recordings just inside the label pass. Use the phase
  // observed in each flight since startup frame times can differ.
  const phases=${JSON.stringify(takes.map(t=>Number(t.stages[2])-Number(t.stages[0])))};
  moment.hidden=false;
  markTime(phases[1]+.055);
  both.forEach((v,i)=>{
   v.pause();
   const target=starts[i]+phases[i]+.055;
   v.onseeked=()=>{
    if(v.seeking||Math.abs(v.currentTime-target)>.05)return;
    v.onseeked=null;
    const lens=document.createElement('canvas');
    lens.setAttribute('aria-label',(i?'Current':'Earlier')+' lower rail at first lettering');
    const w=lens.width=Math.round(Math.min(v.videoWidth*.48,v.videoHeight*.56));
    const h=lens.height=Math.round(v.videoHeight*.09);
    lens.getContext('2d').drawImage(v,(v.videoWidth-w)/2,v.videoHeight-h,w,h,0,0,w,h);
    v.after(lens);
   };
   // The previous film has preload="none". Inspect can be the very first
   // click, before the browser has a video timeline to seek on.
   if(v.readyState)v.currentTime=target;
   else{
    v.onloadedmetadata=()=>{v.onloadedmetadata=null;v.currentTime=target};
    v.preload='auto';v.load();
   }
  });
  hold.textContent='Resume both';
 };
 const at=new URLSearchParams(location.search).get('at');
 if(at&&Number.isFinite(Number(at))&&Number(at)>=0&&Number(at)<=Number(elapsed.max)){
  showPair();elapsed.value=at;elapsed.oninput();
  clock.scrollIntoView({block:'start'});
 }
}
function loop(on){
 if(follow)follow.setAttribute('aria-pressed',String(on));
 film.ontimeupdate=on?()=>{if(!film.seeking&&film.currentTime>pulseEnd)film.currentTime=pulseStart}:null;
}
if(follow)follow.onclick=()=>{
 stopPair();
 const on=follow.getAttribute('aria-pressed')!=='true';
 loop(on);
 pick('details video').pause();
 film.playbackRate=on?.5:1;
 if(on)film.currentTime=pulseStart;
 startFilm(film);
};
for(const button of document.querySelectorAll('[data-rate]'))button.onclick=()=>{
 stopPair();
 loop(false);
 pick('details video').pause();
 film.currentTime=0;
 film.playbackRate=Number(button.dataset.rate);
 startFilm(film);
};
select(0);
</script></html>`);
