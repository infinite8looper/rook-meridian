import {readFile,writeFile} from 'node:fs/promises';
import {game} from './seed-chapter.mjs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

// Keep the pilot's actual pose, timing, lighting and materials. Only the
// local comparison page can point the live camera at a detail in the booth.
function boothLenses(game,controls){
 if(typeof game?.hearthBarParty!=='function'||typeof game.lookAt!=='function')return;
 const original=game.hearthBarParty;
 const shots={
  'Lamp and glass':[[-12.94,1.345,21.21],.176],
  'Mug and hand':[[-14.23,.855,20.59],.135],
  'Rook':[[-13.80,1.185,20.65],.225],
  'Kade':[[-13.82,1.173,19.80],.225],
  'Crossed hands':[[-14.085,.853,19.764],.137],
  'Patrons and apron':[[-13.34,1.36,20.32],.245]
 };
 game.hearthBarParty=function(place,...args){
  // Sample the live rig without changing the pilot, dialogue or audio clock.
  const frame=controls.reviewFrame(place);
  if(frame!=null){
   const take=controls.take;
   args=take?[4+frame,take.speaker,take.line,frame,4+frame]:[frame,'','',frame,frame];
  }
  // Only the frame being measured returns to the four-second mark.
  // Use the quiet two-shot. An active speaker can cut to a close-up.
  // Leave the actual conversation and all clocks alone.
  if(place==='booth'&&controls.capture)args=[4,'','',4,4];
  // Preview the counter from the temporary booth pilot. The saved
  // conversation, room clock and comparison capture stay at the booth.
  const counter=place==='booth'&&!controls.capture&&frame!=null&&controls.take?.speaker==='Olin Marr';
  const room=original(counter?'counter':place,...args),shot=shots[controls.label];
  if(place!=='booth'||controls.capture||!controls.enabled)return room;
  const eyes=controls.label==='Rook eye detail'||controls.label==='Kade eye detail';
  const role=counter?'bartender':eyes||controls.label.endsWith(' head-on')?(controls.label.startsWith('Rook')?'rook':'kade'):null;
  if(role){
   const actor=room.cast.find(a=>a.role===role);
   if(!actor)return room;
   // Stay aligned to the live skull, including head roll. Orbit about
   // the philtrum or eyes without changing the speech, gaze or light sources.
   const {origin,basis:[side,up,front],scale}=game.arrivalActor(actor,room.age,{measureHead:true});
   const height=counter?.127:eyes?(role==='rook'?.1454:.154):.105;
   const at=origin.map((v,i)=>v+scale*(height*up[i]+.101*front[i]));
   const angle=controls.shift*Math.PI/2;
   const eye=at.map((v,i)=>v+.79*(Math.cos(angle)*front[i]+Math.sin(angle)*side[i]));
   Object.assign(room.camera,game.lookAt(eye,at,counter?.45:eyes?.176:.405,up));
  }else if(shot){
   const eye=[-16.24,1.188,20.04+controls.shift];
   Object.assign(room.camera,game.lookAt(eye,...shot));
  }
  return room;
 };
}

// Review only. Read the actual flight canvas in the same draw call,
// before WebGL releases the back buffer. Never save a frame in the site.
function compareFrame(game,controls,source){
 const sample=document.getElementById('sample'),panel=document.getElementById('comparison');
 if(typeof game.renderHearthArrival!=='function'||!sample)return;
 const draw=game.renderHearthArrival;
 const display=document.getElementById('proof'),slider=document.getElementById('split');
 const delta=document.getElementById('delta'),score=document.getElementById('error');
 const wipe=document.getElementById('wipe'),caption=document.getElementById('caption');
 const painting=new Image();painting.src=source;
 const width=1672,height=941;
 const context=canvas=>{canvas.width=width;canvas.height=height;return canvas.getContext('2d')};
 const output=context(display),live=context(document.createElement('canvas'));
 // Draw matched parts of one captured frame, keeping both subjects
 // at the same pixel scale even as the live conversation continues.
 const crops={rook:[288,76,400,400],kade:[1052,82,400,400],
  jacket:[167,311,624,325],patrol:[968,318,586,338],
  mug:[180,543,546,282],hands:[1086,527,514,242],
  rookEyes:[495,246,145,83],kadeEyes:[1133,278,181,103],
  fist:[377,611,198,165],fingers:[1235,582,286,175],
  collar:[294,345,390,264],neck:[1100,322,340,207],cuff:[30,542,393,234],
  smile:[465,302,182,123],lips:[554,356,54,19],armor:[1377,360,236,163],stripes:[966,360,184,172],
  jaw:[436,392,124,59],seam:[1224,417,80,70],ear:[1304,366,29,54]};
 const choices=panel.querySelectorAll('[data-pair]');
 let difference,focus='',summary='';
 const errors={};
 for(const choice of choices)choice.onclick=()=>{
  focus=choice.dataset.pair;
  for(const button of choices)button.setAttribute('aria-pressed',String(choice===button));
  paint();
 };
 function paint(){
  const paired=focus&&!wipe.checked&&!delta.checked;
  wipe.disabled=!focus||delta.checked;
  slider.disabled=!!paired||delta.checked;
  caption.textContent=delta.checked?'Absolute differences at 3× brightness':
    paired?'Game on the left, painting on the right':'Slide to the right to reveal the game or left to reveal the painting.';
  const [x,y,w,h]=crops[focus]||[0,0,width,height];
  score.textContent=focus?'Mean absolute RGB error out of 255  ·  Selected area '+errors[focus]+'  ·  '+w+' × '+h+' pixels':summary;
  if(paired){
   display.width=w*2+2;display.height=h;
   output.drawImage(live.canvas,x,y,w,h,0,0,w,h);
   output.drawImage(painting,x,y,w,h,w+2,0,w,h);
   output.fillStyle='#ffce89';output.fillRect(w,0,2,h);
   return;
  }
  // Both sides use the same source rectangle and the same pixel
  // scale. Moving the divider must never refit the face to its half.
  if(display.width!==w||display.height!==h){display.width=w;display.height=h}
  if(delta.checked){output.putImageData(difference,-x,-y);return}
  const split=Math.round(w*Number(slider.value)/100);
  if(split>0)output.drawImage(live.canvas,x,y,split,h,0,0,split,h);
  if(split<w)output.drawImage(painting,x+split,y,w-split,h,split,0,w-split,h);
  if(split&&split<w){output.fillStyle='#ffce89';output.fillRect(split,0,1,h)}
 }
 function measure(canvas){
  context(display);
  live.drawImage(canvas,0,0,width,height);
  output.drawImage(painting,0,0,width,height);
  const actual=live.getImageData(0,0,width,height).data;
  difference=output.getImageData(0,0,width,height);
  const data=difference.data;
  for(let i=0;i<data.length;i+=4)for(let c=i;c<i+3;c++)data[c]=Math.abs(actual[c]-data[c]);
  const mean=(x,y,w,h)=>{
   let sum=0;
   for(let j=y;j<y+h;j++)for(let i=(j*width+x)*4,end=i+w*4;i<end;i+=4)sum+=data[i]+data[i+1]+data[i+2];
   return (sum/(w*h*3)).toFixed(1);
  };
  // Measure the same captured pixels used by the wipe, before the
  // diagnostic brightness boost clips the largest differences.
  for(const [key,rect] of Object.entries(crops))errors[key]=mean(...rect);
  summary='Mean absolute RGB error out of 255  ·  Rook '+mean(340,112,290,320)+'  ·  Kade '+mean(1104,128,296,318)+'  ·  Full frame '+mean(0,0,width,height)+'  ·  Source '+canvas.width+' × '+canvas.height;
  for(let i=0;i<data.length;i+=4)for(let c=i;c<i+3;c++)data[c]*=3;
  panel.hidden=false;paint();panel.scrollIntoView({block:'start'});
 }
 slider.oninput=paint;
 wipe.onchange=delta.onchange=paint;
 document.getElementById('back').onclick=()=>{panel.hidden=true;sample.focus()};
 sample.onclick=()=>{
  if(!painting.naturalWidth)return;
  document.querySelector('[data-view]').click();
  controls.capture=true;
 };
 game.renderHearthArrival=function(t,room){
  sample.disabled=room?.place!=='booth'||!room.cast?.some(a=>a.role==='rook')||!painting.naturalWidth;
  if(!controls.capture||room?.place!=='booth')return draw.apply(this,arguments);
  const canvas=game.document.getElementById('space'),style=canvas.style.cssText;
  const density=canvas.width/Math.max(1,canvas.clientWidth);
  try{
   canvas.style.width=Math.round(width/density)+'px';
   canvas.style.height=Math.round(height/density)+'px';
   const result=draw.apply(this,arguments);
   measure(canvas);
   return result;
  }finally{
   controls.capture=false;canvas.style.cssText=style;
  }
 };
}

export async function reviewHearth(site){
 const painting='assets/art/hearth-bar.webp';
 const digest=async file=>createHash('sha256').update(await readFile(join(site,file))).digest('hex').slice(0,16);
 const [art,pilots]=await Promise.all([digest(painting),digest('review-starts.html')]);
 const {run}=game({startFree:false});
 const takes=run(`[...hearthMeetings.bar.slice(1),hearthCounterLines.concern,
   ...Object.values(hearthConcerns).flatMap(c=>[['Elias Rook',c.ask],['Kade',c.answer]]),hearthMeetings.bar[0]].map(([speaker,line])=>{
   const clip=VoiceBank.clips[VoiceBank.key(line,speaker)];
   return {speaker,line,clip,seconds:hearthBoothPhones[clip].seconds};
 })`);
 const views=[
  ['Whole room',0,0,1672,941],
  ['Lamp and glass',0,0,364,324],
  ['Mug and hand',305,545,452,307],
  ['Rook',136,63,682,620],
  ['Kade',974,115,684,634],
  ['Rook head-on',288,76,400,400],
  ['Kade head-on',1052,82,400,400],
  ['Rook eye detail',495,246,145,83],
  ['Kade eye detail',1133,278,181,103],
  ['Crossed hands',1086,527,514,242],
  ['Patrons and apron',644,0,454,511]
 ];
 const buttons=views.map(([label,...bounds])=>`<button data-view="${bounds.join(' ')}">${label}</button>`).join('');
 await writeFile(join(site,'review-hearth.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hearth arrivals bar · Art review</title>
<style>
*{box-sizing:border-box}
body{margin:2vw;background:#0b141c;color:#d4e1e7;font:16px/1.5 system-ui}
header,nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header{justify-content:space-between}
h1{margin:0;font-size:24px}
h2{margin:12px 0 6px;color:#eec692;font:600 13px/1.5 monospace;letter-spacing:.09em}
main{display:grid;grid-template-columns:1fr 1fr;gap:1.5vw}
section{min-width:0}
iframe,svg{display:block;width:100%;border:1px solid #334856;background:#060c11}
iframe{aspect-ratio:1672/941}
svg{height:auto;aspect-ratio:1672/941;overflow:hidden}
select{max-width:100%;margin:4px 0}
button,a,select{padding:8px 12px;background:#152b36;color:#beeee8;border:1px solid #3c5c68;border-radius:5px;font:600 14px/1.4 system-ui}
button{cursor:pointer}
button[aria-pressed=true],button:hover,a:hover{border-color:#eab477;color:#ffcf8c}
nav{margin-top:12px}
fieldset{margin:12px 0 0;border:1px solid #334856;min-width:0}
fieldset input{vertical-align:middle}
output{display:inline-block;min-width:6ch;font-variant-numeric:tabular-nums}
button:disabled{opacity:.55;cursor:default}
p{max-width:75ch;margin:.8em 0}
@media(max-width:1120px){main{grid-template-columns:1fr}svg{max-height:62vh}}
</style>
<header><h1>Hearth · Arrivals bar</h1><nav aria-label="Start over">
<a href="?start=nightdesk">From the entrance</a><a href="?start=askkade">At the booth</a>
<a href="?start=askkade&amp;perform=marr">Marr at the counter</a>
<a id="expand" target="_blank" rel="noopener">Open full size</a></nav></header>
<main>
<section><h2>LIVE GAME · TEMPORARY PILOT</h2>
<iframe title="Play the arrivals bar" allowfullscreen></iframe>
<nav><button id="hud" disabled>Hide game interface</button>
<button id="match" aria-pressed="false" disabled>Match booth detail</button>
<button id="sample" disabled>Compare at 4 s</button>
<label id="slide" hidden>Camera angle <input id="shift" type="range" min="-40" max="40" step="1" value="0"></label></nav>
<fieldset id="reach" disabled><legend>Bar performances</legend>
<label>Performance <select id="take"><option value="">Taking a seat</option>
${takes.map(({speaker,line},index)=>'<option value="'+index+'">'+speaker+' · '+line.split(/[.?!]/)[0]+'</option>').join('')}</select></label>
<button id="listen" disabled>Play voice</button>
<button id="slow">Replay at ¼ speed</button>
<label>Pose <input id="scrub" type="range" min="0" max="240" step="1" value="0"></label>
<output id="instant" for="scrub">Live</output>
<button id="live" disabled>Return to live</button>
<div id="transcript" aria-live="polite"></div>
</fieldset>
<p>Select the highlighted pilot. From the entrance, walk to the counter and then to Kade’s table. From the booth, choose either question.</p>
<p>Before choosing a question, select a performance. Select Olin Marr to visit the counter. Play voice follows the recording. Replay at ¼ speed and Pose are silent. Give the line, time and camera angle with your feedback.</p></section>
<section id="boothRef"><h2>REFERENCE PAINTING</h2>
<svg viewBox="0 0 1672 941" role="img" aria-label="Painted bar at Hearth">
<clipPath id="area"><rect width="1672" height="941"/></clipPath>
<image clip-path="url(#area)" width="1672" height="941" href="${painting}?v=${art}"/></svg>
<nav aria-label="Inspect the painting">${buttons}</nav>
<p>Choose a painted detail. At the booth, use <b>Match booth detail</b> to inspect the same subject in 3D. Select <b>Taking a seat</b> and use the eye detail views to check Rook’s blink at 1.78 s and Kade’s at 2.55 s. Use a head-on view to check facial symmetry during a line. Slide the camera to check contact and depth. Choose <b>Game camera</b> to see the normal shot again.</p></section>
<section id="marrRef" hidden><h2>OLIN MARR · CHARACTER REFERENCE</h2>
<svg viewBox="512 0 512 1024" style="aspect-ratio:1/2;max-width:340px" role="img" aria-label="Olin Marr, front and profile">
<image width="1024" height="1024" href="assets/art/hearth-bar-cast.webp"/></svg>
<p>Drag Camera angle to see the temples and jaw. Scrub to 4.28 s for “pilot” or 6.74 s for “money”. Return to live to resume at the booth.</p></section>
</main>
<section id="comparison" hidden>
<h2>BOOTH AT FOUR SECONDS</h2>
<nav aria-label="Matched crops at four seconds">
<button data-pair="" aria-pressed="true">Full frame</button>
<button data-pair="rook" aria-pressed="false">Rook’s face</button>
<button data-pair="kade" aria-pressed="false">Kade’s face</button>
<button data-pair="jacket" aria-pressed="false">Rook’s jacket</button>
<button data-pair="patrol" aria-pressed="false">Kade’s harness</button>
<button data-pair="mug" aria-pressed="false">Rook’s grip</button>
<button data-pair="hands" aria-pressed="false">Kade’s hands</button>
<button data-pair="fist" aria-pressed="false">Rook’s fingers</button>
<button data-pair="fingers" aria-pressed="false">Kade’s fingers</button>
<button data-pair="rookEyes" aria-pressed="false">Rook’s eyes</button>
<button data-pair="kadeEyes" aria-pressed="false">Kade’s eyes</button>
<button data-pair="smile" aria-pressed="false">Rook’s smile</button>
<button data-pair="lips" aria-pressed="false">Rook’s lips and teeth</button>
<button data-pair="collar" aria-pressed="false">Rook’s collar</button>
<button data-pair="cuff" aria-pressed="false">Rook’s cuff</button>
<button data-pair="neck" aria-pressed="false">Kade’s neckline</button>
<button data-pair="armor" aria-pressed="false">Kade’s armor</button>
<button data-pair="stripes" aria-pressed="false">Striped shoulder</button>
<button data-pair="jaw" aria-pressed="false">Rook’s jaw</button>
<button data-pair="seam" aria-pressed="false">Kade’s collar seam</button>
<button data-pair="ear" aria-pressed="false">Below Kade’s ear</button>
</nav>
<nav><label><input type="checkbox" id="wipe" disabled> Wipe detail</label>
<label>Split <input type="range" id="split" min="0" max="100" value="50"></label>
<label><input type="checkbox" id="delta"> Show differences at 3× brightness</label>
<button id="back">Back to game</button></nav>
<p id="caption" aria-live="polite"></p><p id="error"></p>
<canvas id="proof" style="width:100%;height:auto" aria-label="Captured game frame compared with the painting"></canvas>
</section>
<script>
const start=new URLSearchParams(location.search).get('start')==='askkade'?'askkade':'nightdesk';
const frame=document.querySelector('iframe'),hud=document.getElementById('hud');
const match=document.getElementById('match'),shift=document.getElementById('shift'),slide=document.getElementById('slide');
const lens={enabled:false,label:'Whole room',shift:0};
const marrRef=document.getElementById('marrRef'),boothRef=document.getElementById('boothRef');
const reach=document.getElementById('reach'),scrub=document.getElementById('scrub'),instant=document.getElementById('instant');
const slow=document.getElementById('slow'),live=document.getElementById('live');
const takes=${JSON.stringify(takes).replaceAll('<','\\u003c')};
const take=document.getElementById('take'),listen=document.getElementById('listen'),transcript=document.getElementById('transcript');
let started=null,pose=null,voice=null;
let requestMarr=new URLSearchParams(location.search).get('perform')==='marr';
function stopReview(){
 if(voice){voice.pause();voice=null}
 started=null;
 listen.textContent='Play voice';
}
function showPose(t){
 pose=t;
 live.disabled=t==null;
 scrub.value=t==null?0:Math.round(t*60);
 instant.textContent=t==null?'Live':t.toFixed(2)+' s';
}
take.onchange=()=>{
 stopReview();
 const previous=lens.take;
 lens.take=takes[take.value]||null;
 const counter=lens.take?.speaker==='Olin Marr';
 marrRef.hidden=!counter;boothRef.hidden=counter;
 if(counter){
  views[0].click();
  lens.label='Olin Marr';
  match.onclick();
 }else if(lens.take){
  const actor=lens.take.speaker==='Kade'?'Kade':'Rook';
  [...views].find(button=>button.textContent===actor).click();
  if(!lens.enabled)match.onclick();
 }else if(previous){
  chooseLens(false);
  if(hud.textContent==='Show game interface')hud.onclick();
 }
 listen.disabled=!lens.take;
 transcript.textContent=lens.take?.line||'';
 scrub.max=Math.ceil((lens.take?.seconds||4)*60);
 showPose(0);
};
live.onclick=()=>{take.value='';take.onchange();showPose(null)};
scrub.oninput=()=>{stopReview();showPose(Number(scrub.value)/60)};
slow.onclick=()=>{stopReview();started=performance.now();showPose(0)};
listen.onclick=()=>{
 if(voice){stopReview();return}
 stopReview();
 showPose(0);
 const audio=voice=new Audio(lens.take.clip);
 audio.volume=.72;
 listen.textContent='Stop voice';
 audio.onended=()=>{if(voice===audio){showPose(lens.take.seconds);stopReview()}};
 audio.play().catch(()=>{
  if(voice===audio){stopReview();transcript.textContent='Unable to play '+lens.take.clip}
 });
};
lens.reviewFrame=place=>{
 reach.disabled=place!=='booth';
 if(reach.disabled&&pose!=null)live.onclick();
 if(!reach.disabled&&requestMarr){
  requestMarr=false;
  take.value=String(takes.findIndex(t=>t.speaker==='Olin Marr'));
  take.onchange();
 }
 if(voice)showPose(voice.currentTime);
 if(started!=null){
  const duration=Number(scrub.max)/60;
  showPose(Math.min(duration,(performance.now()-started)/4000));
  if(pose>=duration)started=null;
 }
 return pose;
};
function chooseLens(enabled){
 lens.enabled=enabled;
 match.textContent=enabled?'Game camera':lens.take?.speaker==='Olin Marr'?'Marr close-up':'Match booth detail';
 match.setAttribute?.('aria-pressed',String(enabled));
 slide.hidden=!enabled;
}
frame.onload=()=>{
 live.onclick();reach.disabled=true;
 const ui=frame.contentDocument?.getElementById('ui');
 hud.disabled=!ui;
 hud.textContent='Hide game interface';
 if(!ui)return;
 (${boothLenses})(frame.contentWindow,lens);
 (${compareFrame})(frame.contentWindow,lens,'${painting}?v=${art}');
 match.disabled=!frame.contentWindow?.hearthBarParty;
 match.onclick=()=>{
  if(!lens.enabled&&lens.label==='Whole room')views[2].click();
  chooseLens(!lens.enabled);
  if(lens.enabled&&ui.style.visibility!=='hidden')hud.onclick();
 };
 shift.oninput=()=>{lens.shift=Number(shift.value)/100};
 hud.onclick=()=>{
  const hide=ui.style.visibility!=='hidden';
  ui.style.visibility=hide?'hidden':'';
  if(!hide)chooseLens(false);
  hud.textContent=hide?'Show game interface':'Hide game interface';
 };
};
frame.src=document.getElementById('expand').href='review-starts.html?v=${pilots}&start='+start;
const views=document.querySelectorAll('[data-view]'),reference=document.querySelector('svg');
for(const key of views)key.onclick=()=>{
 lens.label=key.textContent;
 lens.shift=0;shift.value='0';
 if(key===views[0])chooseLens(false);
 reference.setAttribute('viewBox',key.dataset.view);
 const crop=reference.querySelector('rect');
 key.dataset.view.split(' ').forEach((v,i)=>crop.setAttribute(['x','y','width','height'][i],v));
 reference.setAttribute('aria-label','Hearth painting · '+key.textContent);
 for(const other of views)other.setAttribute('aria-pressed',String(key===other));
};
views[0].click();
</script></html>`);
}
