// The rehearsal is served as static files. Carry a single mark in a
// shareable link to this take, without moving pins between versions.
export function frameMark(video,el,move,last,host,showGuide){
 const mark=el('mark'),hit=el('place'),dot=el('dot'),link=el('marked');
 let shown=0,pin=null;
 const display=n=>{
  shown=n;
  dot.hidden=!pin||pin.frame!==n;
 };
 function placing(on){
  hit.hidden=!on;
  mark.textContent=on?'Cancel mark':'Mark frame';
  mark.setAttribute('aria-pressed',String(on));
 }
 function set(frame,x,y){
  pin={frame,x,y};
  dot.style.left=x/100+'%';
  dot.style.top=y/100+'%';
  link.href='#frame='+frame+'&x='+x+'&y='+y;
  link.textContent='Link to frame '+frame+' · '+(x<5000?'earlier':'revised');
  link.hidden=false;
  display(shown);
 }
 mark.onclick=()=>{
  if(!hit.hidden){placing(false);return}
  // Use the frame that reached the display, even if the playback
  // clock has advanced by the time the reviewer clicks.
  move(shown);
  placing(true);
 };
 hit.onclick=e=>{
  const {left,top,width,height}=hit.getBoundingClientRect();
  const scale=t=>Math.max(0,Math.min(10000,Math.round(t*10000)));
  set(shown,scale((e.clientX-left)/width),scale((e.clientY-top)/height));
  placing(false);
 };
 video.onplay=()=>placing(false);
 function open(){
  const match=/^#frame=([0-9]{1,3})(?:&x=([0-9]{1,5})&y=([0-9]{1,5}))?$/.exec(host.location.hash);
  placing(false);
  if(!match||+match[1]>last||+match[2]>10000||+match[3]>10000)return;
  const n=+match[1];
  let guide;
  for(const b of host.document.querySelectorAll('[data-frame]')){
   if(!guide||Math.abs(b.dataset.frame-n)<Math.abs(guide.dataset.frame-n))guide=b;
  }
  if(guide)showGuide(guide);
  move(n);
  if(match[2])set(n,+match[2],+match[3]);
  else{pin=null;dot.hidden=link.hidden=true}
 }
 if(host.location){
  if(video.readyState>=1)open();
  else video.onloadedmetadata=open;
  host.addEventListener('hashchange',open);
  link.onclick=()=>{if(link.hash===host.location.hash)open()};
 }
 return display;
}

// Reuse the same mark coordinates on grip and shoulder comparisons.
export function markedStage(overlay='',control=''){
 return {
  open:'<div class="stage">',
  close:overlay+'<span id="dot" hidden></span><div id="place" hidden></div></div>',
  button:control+'<button id="mark" aria-pressed="false">Mark frame</button><a id="marked" hidden></a>',
  style:'.stage{align-self:start;grid-column:2;grid-row:4;position:relative;margin:.4em 0 .8em}.stage video{margin:0}.stage svg{position:absolute;inset:0;width:100%;pointer-events:none;filter:drop-shadow(0 1px 2px #08101a)}#dot{position:absolute;width:19px;height:19px;transform:translate(-50%,-50%);border:2px solid #ffb44e;box-shadow:0 0 0 1px #111,inset 0 0 0 1px #111;border-radius:50%;pointer-events:none}#place{position:absolute;inset:0;cursor:crosshair;box-shadow:inset 0 0 0 2px #ffb44e}#mark[aria-pressed=true],#joints[aria-pressed=true]{background:#286175}',
  script:`
const paintMark=(${frameMark})(v,el,move,last,globalThis,showGuide);
`
 };
}

// Use the displayed frame, independent of the static guide selected
// alongside the movie. Never blend a painting over a different pose.
export function paintingMix(video,el,guides){
 const mix=el('mix'),label=el('opacity'),layers=guides.map(([n])=>[n,el('guide'+n)]);
 let shown=0;
 function update(n){
  shown=n;
  const available=video.paused&&!video.seeking&&layers.some(([at])=>at===n);
  mix.disabled=!available;
  if(!available)mix.value=0;
  label.textContent=available?mix.value+'%':'Select a painted pose';
  for(const [at,image] of layers)
   image.hidden=at!==n||!available||!Number(mix.value);
  el('paintLayer').style.opacity=Number(mix.value)/100;
 }
 mix.oninput=()=>update(shown);
 // Retain the frame marker's own play handler.
 video.addEventListener('play',()=>update(shown));
 video.addEventListener('pause',()=>update(shown));
 video.addEventListener('seeking',()=>update(shown));
 update(0);
 return update;
}
