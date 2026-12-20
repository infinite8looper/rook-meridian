// Self-contained for the read-only archive. All controls work offline.
export function fatherHandsControls(){
 const mix=document.getElementById('mix'),tips=document.getElementById('tips');
 function refresh(){
  document.body.style.setProperty('--opacity',mix.value/100);
  document.body.classList.toggle('marks',tips.checked);
  document.getElementById('strength').textContent=mix.value+'%';
 }
 mix.oninput=tips.onchange=refresh;
 refresh();
}

export function fatherHandsPage(report,images){
 function image(key,alt,cls=''){
  return '<img loading="lazy" class="'+cls+'" alt="'+alt+'" src="data:image/png;base64,'+images.get(key)+'">';
 }
 function marks(row,key){
  if(!row.tips?.length)return '';
  const [x,y,w,h]=row.box;
  const points=row.tips.map(t=>'<circle cx="'+(t[key][0]-x)+'" cy="'+(t[key][1]-y)+'" r="'+(w/71)+'"/>').join('');
  return '<svg aria-hidden="true" class="'+key+'" viewBox="0 0 '+w+' '+h+'">'+points+'</svg>';
 }
 function pair(row){
  const name=row.id+(row.side?' · '+row.side:'');
  const note=row.tips?.length?' · '+(row.tips.reduce((s,t)=>s+t.px,0)/row.tips.length).toFixed(1)+' px mean':
   row.side?' · no detected tips':'';
  return '<figure><figcaption>'+name+(row.partial?' · partial':'')+note+'</figcaption><div class="pair">'+
   '<div>'+image(row.painting,name+' painting')+marks(row,'detected')+'</div><div>'+
   image(row.painting,name+' registration')+image(row.png,name+' assembled','model')+marks(row,'joint')+
   '</div></div></figure>';
 }
 const {results,collar,errors,turns,detail}=report;
 const ordered=[...collar.slice(8),...collar.slice(0,8)];
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Father · 07 Hands and collar</title>
<style>
:root{color-scheme:dark;scroll-padding-top:9rem}body{background:#171a20;color:#e5e4dc;font:16px/1.5 system-ui;margin:0 auto;max-width:1340px;padding:0 2.5% 3rem}
h1,h2{font-weight:540;line-height:1.15;letter-spacing:-.02em;margin:1.3em 0 .5em}h1{font-size:clamp(1.75rem,4vw,3rem)}
a,h2,output{color:#f1c693}output{display:inline-block;width:3.1em}p{max-width:86ch;color:#bbc4cf}
nav{position:sticky;top:0;background:#171a20f5;display:flex;gap:.6em 1em;align-items:center;flex-wrap:wrap;padding:.7em 0;border-bottom:1px solid #474951;z-index:2}
label{display:flex;align-items:center;gap:.4em}input{accent-color:#f1c693}section{display:grid;gap:1.1rem;grid-template-columns:repeat(2,minmax(0,1fr))}
figure{margin:0;min-width:0}figcaption{padding:.45em 0;font-size:.94em;font-variant-numeric:tabular-nums}
img{display:block;width:100%;background:#7c7b7d}.pair,.turn{display:grid;grid-template-columns:1fr 1fr;gap:2px}
.pair>div{position:relative}.model,svg{position:absolute;inset:0;width:100%;height:100%}.model{opacity:var(--opacity,1)}
svg{display:none;stroke:#13161a;stroke-width:.45;fill:#ffe05c}.marks svg{display:block}.joint{fill:#6af2fc}
.turn{grid-template-columns:1fr 1fr 1.28fr;align-items:center;background:#7c7b7d;gap:1px}.turn img+img{border-left:1px solid #555}
#angles figure{max-width:1140px;margin:auto auto 1.2em}
@media(max-width:820px){section{grid-template-columns:1fr}nav{font-size:.86rem}input[type=range]{width:6em}}
</style><body>
<h1>Father · 07 Hands and collar</h1>
<p>Left is the painting. Right is the fitted model at the same camera and crop. Lower the model opacity to check alignment. Sides refer to the father’s own hands.</p>
<nav><a href="#hands">Hands</a><a href="#collar">Collar</a><a href="#plates">Nails</a><a href="#angles">24 turns</a>
<label>Model <input id="mix" type="range" min="0" max="100" value="100"><output id="strength">100%</output></label>
<label><input type="checkbox" id="tips">Tip markers</label></nav>
<h2 id="hands">Hands at rest</h2>
<p>Gold dots mark detected fingertips. Cyan dots mark projected rig endpoints. Mean separation in original pixels is ${errors.body.meanPx} across ${errors.body.tips} standing tips and ${errors.rear.meanPx} across ${errors.rear.tips} larger rear tips. The two far hands are partly hidden. The detector estimates one set of hidden tips and misses the other.</p>
<section>${results.map(pair).join('')}</section>
<h2 id="collar">Throat and collar</h2>
<p>Compare the rear stand, the checks folded inside the V and the shadow beneath the jaw. The neckline uses new returns and shorter lapels on the 05 jacket. The 04 skin stays in place.</p>
<section>${ordered.map(pair).join('')}</section>
<h2 id="plates">Fingertips from below</h2>
<p>Isolated hands tilted 55° to show the ten nail plates. The plate shapes follow the fitted fingertips. Colour comes from the two small thumbnail patches in body-1. Nail folds and ridges are inferred.</p>
<section>${detail.map(r=>'<figure><figcaption>'+r.side+'</figcaption>'+image(r.png,r.side+' fingertips')+'</figure>').join('')}</section>
<div id="angles"><h2>24 turns</h2>
<p>Right cuff, left cuff and assembled collar, every 15°. Each hand is shown separately to reveal the inner fingers. The paired views above retain the jeans and the opposite arm wherever visible.</p>
${turns.map(t=>'<figure><figcaption>'+t.angle+'°</figcaption><div class="turn">'+['right','left','collar'].map(k=>image(t[k].png,k+' '+t.angle+' degrees')).join('')+'</div></figure>').join('')}</div>
<script>(${fatherHandsControls})();</script></body></html>`;
}
