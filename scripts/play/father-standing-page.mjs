export function fatherPairs(frames,details,turns){
 const img=(source,label,group='')=>'<img alt="'+label+'" loading="lazy" class="'+group+'" src="data:image/png;base64,'+source.toString('base64')+'">';
 function pair({id,focus,art,frame,previous}){
  const label=id.replace('-',' ')+' · '+({left:'left hand',right:'right hand',gaze:'eyes',torso:'shirt and coat',hips:'coat hem',collar:'neckline'}[focus]||focus);
  const url='./?view='+id+'&amp;focus='+focus;
  return '<article><header><a href="'+url+'">'+label+'</a>'+
   (previous?'<a href="'+url+'&amp;previous">Earlier camera</a>':'')+
   '</header><div class="pair">'+img(art,'Painting for '+label,'art')+
   img(frame,'Standing fit for '+label,previous?'current':'')+
   (previous?img(previous,'Earlier camera for '+label,'prior'):'')+'</div></article>';
 }
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Arrivals father · Standing 08</title>
<style>
*{box-sizing:border-box}body{max-width:1680px;padding:18px;margin:auto;background:#121c24;color:#f4eddb;font:16px/1.45 system-ui}
a{color:#92dfdf;text-underline-offset:4px}header,nav{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
header{justify-content:space-between;padding-bottom:8px}nav{position:sticky;top:0;background:#121c24;padding:12px 0;z-index:1}
h2{scroll-margin-top:140px}section,aside{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(510px,100%),1fr));gap:12px}
article{background:#20323f;border-radius:8px;padding:12px}img{display:block;width:100%}
.pair{display:grid;grid-template-columns:1fr 1fr;background:#706d68}
.prior,.earlier .current{display:none}.earlier .prior{display:block}
.overlay .pair{grid-template-columns:1fr}.overlay .pair img{grid-area:1/1}.overlay .pair img:not(.art){opacity:var(--mix,.5)}
aside{grid-template-columns:repeat(auto-fit,minmax(min(167px,100%),1fr))}figure{margin:0;background:#625e5a;text-align:center;padding:5px}
.large section{grid-template-columns:1fr}.large aside{grid-template-columns:repeat(auto-fit,minmax(min(355px,100%),1fr))}
button{background:#253c4b;color:inherit;border:1px solid #557183;border-radius:4px;padding:4px 9px}
@media(max-width:730px){nav{position:static}}
</style>
<h1>Arrivals father · Standing 08</h1>
<p>Painting on the left, dressed father on the right. Open a caption to rotate the model, inspect a layer or place a pin.</p>
<nav><a href="./">Viewer</a><a href="#body">Standing</a><a href="#head">Portraits</a><a href="#detail">Details</a><a href="#turn">Turn</a>
<label><input id="earlier" type="checkbox"> Earlier standing cameras</label>
<label><input id="large" type="checkbox"> Enlarge</label>
<label><input id="overlay" type="checkbox"> Overlay</label>
<label>Model opacity <input type="range" min="0" max="100" id="amount" value="50"></label>
<button id="painting">Art</button><button id="half">50%</button><button id="model">Fit</button></nav>
<h2 id="body">Standing and rear views</h2><p>Switch cameras to compare the same stance at the original registration. The rear paintings turn the head independently.</p>
<section>${frames.filter(f=>f.previous).map(pair).join('')}</section>
<h2 id="head">Portraits</h2><section>${frames.filter(f=>!f.previous).map(pair).join('')}</section>
<h2 id="detail">Fitted details</h2><p>These crops enlarge the painted pixels. Compare the shirt opening, hood, wrist shadows and the denim drape over the boots.</p>
<section>${details.map(pair).join('')}</section>
<h2 id="turn">Full turn · 15° steps</h2>
<aside>${turns.map(({yaw,frame})=>'<figure>'+img(frame,'Turn at '+yaw+'°')+'<figcaption>'+yaw+'°</figcaption></figure>').join('')}</aside>
<script>
const find=id=>document.getElementById(id);
for(const key of ['overlay','large','earlier']){
 const box=find(key);
 box.oninput=()=>document.body.classList.toggle(key,box.checked);
}
const amount=find('amount');
amount.oninput=()=>{
 find('overlay').checked=true;
 find('overlay').oninput();
 document.body.style.setProperty('--mix',Number(amount.value)/100);
};
for(const [id,level] of Object.entries({painting:0,half:50,model:100}))
 find(id).onclick=()=>{amount.value=level;amount.oninput()};
</script></html>`;
}
