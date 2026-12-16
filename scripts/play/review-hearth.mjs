import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

// The camera moves around the room. Compare finishes and staging, not
// registered pixels. Only the painting zooms. The other pane stays live.
export async function reviewHearth(site){
 const painting='assets/art/hearth-bar.webp';
 const digest=async file=>createHash('sha256').update(await readFile(join(site,file))).digest('hex').slice(0,16);
 const [art,pilots]=await Promise.all([digest(painting),digest('review-starts.html')]);
 const views=[
  ['Whole room',0,0,1672,941],
  ['Lamp and glass',0,0,364,324],
  ['Mug and hand',305,545,452,307],
  ['Rook',136,63,682,620],
  ['Kade',974,115,684,634],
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
main{display:grid;grid-template-columns:3fr 2fr;gap:1.5vw}
section{min-width:0}
iframe,svg{display:block;width:100%;border:1px solid #334856;background:#060c11}
iframe{aspect-ratio:16/10;min-height:390px}
svg{height:auto;aspect-ratio:16/10;overflow:hidden}
button,a{padding:8px 12px;background:#152b36;color:#beeee8;border:1px solid #3c5c68;border-radius:5px;font:600 14px/1.4 system-ui}
button{cursor:pointer}
button[aria-pressed=true],button:hover,a:hover{border-color:#eab477;color:#ffcf8c}
nav{margin-top:12px}
p{max-width:75ch;margin:.8em 0}
@media(max-width:1120px){main{grid-template-columns:1fr}svg{max-height:62vh}iframe{min-height:min(390px,65vw)}}
</style>
<header><h1>Hearth · Arrivals bar</h1><nav aria-label="Start over">
<a href="?start=nightdesk">From the entrance</a><a href="?start=askkade">At the booth</a>
<a id="expand" target="_blank" rel="noopener">Open full size</a></nav></header>
<main>
<section><h2>LIVE GAME · TEMPORARY PILOT</h2>
<iframe title="Play the arrivals bar" allowfullscreen></iframe>
<nav><button id="hud" disabled>Hide game interface</button></nav>
<p>Select the highlighted pilot. From the entrance, walk to the counter and then to Kade’s table. From the booth, choose either question.</p>
<p>For feedback, name the stop, the object and what looks wrong. Does it change when the camera moves?</p></section>
<section><h2>REFERENCE PAINTING</h2>
<svg viewBox="0 0 1672 941" role="img" aria-label="Painted bar at Hearth">
<clipPath id="area"><rect width="1672" height="941"/></clipPath>
<image clip-path="url(#area)" width="1672" height="941" href="${painting}?v=${art}"/></svg>
<nav aria-label="Inspect the painting">${buttons}</nav>
<p>Compare wear, reflections, contact shadows and the way clothing sits on the body. The game camera changes angle during the visit.</p></section>
</main>
<script>
const start=new URLSearchParams(location.search).get('start')==='askkade'?'askkade':'nightdesk';
const frame=document.querySelector('iframe'),hud=document.getElementById('hud');
frame.onload=()=>{
 const ui=frame.contentDocument?.getElementById('ui');
 hud.disabled=!ui;
 hud.textContent='Hide game interface';
 if(!ui)return;
 hud.onclick=()=>{
  const hide=ui.style.visibility!=='hidden';
  ui.style.visibility=hide?'hidden':'';
  hud.textContent=hide?'Show game interface':'Hide game interface';
 };
};
frame.src=document.getElementById('expand').href='review-starts.html?v=${pilots}&start='+start;
const views=document.querySelectorAll('[data-view]'),reference=document.querySelector('svg');
for(const key of views)key.onclick=()=>{
 reference.setAttribute('viewBox',key.dataset.view);
 const crop=reference.querySelector('rect');
 key.dataset.view.split(' ').forEach((v,i)=>crop.setAttribute(['x','y','width','height'][i],v));
 reference.setAttribute('aria-label','Hearth painting · '+key.textContent);
 for(const other of views)other.setAttribute('aria-pressed',String(key===other));
};
views[0].click();
</script></html>`);
}
