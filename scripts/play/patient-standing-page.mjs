export function patientPairs(views,details,turns){
 const image=(source,description,css='')=>'<img loading="lazy" class="'+css+'" alt="'+description+'" src="data:image/png;base64,'+source.toString('base64')+'">';
 function entry({id,title,focus,art,frame,old}){
  const link='./?view='+id+'&amp;focus='+focus;
  const label=id.replace('-',' ')+' · '+title;
  return '<article><header><a href="'+link+'">'+label+'</a>'+
   (old?'<a href="'+link+'&amp;previous">Earlier framing</a>':'')+'</header><div class="pair">'+
   image(art,'Painting for '+label,'art')+image(frame,'Current model for '+label,old?'current':'')+
   (old?image(old,'Previous camera for '+label,'old'):'')+'</div></article>';
 }
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Patient · Standing 08</title><style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1720px;padding:20px;background:#141d23;color:#ecede3;font:16px/1.5 system-ui}
a{color:#acdeda;text-underline-offset:4px}header,nav{display:flex;flex-wrap:wrap;gap:14px}
header{justify-content:space-between;margin-bottom:7px}nav{position:sticky;top:0;z-index:2;background:#141d23;padding:12px 0}
h2{scroll-margin-top:130px}section,aside{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(490px,100%),1fr))}
article{padding:12px;background:#223038;border-radius:8px}
.pair{display:grid;grid-template-columns:1fr 1fr;background:#706a66}
img{display:block;width:100%}img.old,.prior img.current{display:none}.prior img.old{display:block}
.overlay .pair{grid-template-columns:1fr}.overlay .pair img{grid-area:1/1}.overlay .pair img:not(.art){opacity:var(--amount,.5)}
aside{grid-template-columns:repeat(auto-fit,minmax(min(156px,100%),1fr))}
figure{margin:0;text-align:center;background:#615e5b;padding:6px}.large section{grid-template-columns:1fr}.large aside{grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr))}
@media(max-width:650px){nav{position:static}}
</style>
<h1>Patient · Standing 08</h1>
<p>Painting on the left, dressed model on the right. Open a caption to inspect layers or leave a pin. The pose stays fixed when you change cameras.</p>
<nav><a href="./">Viewer</a><a href="#standing">Standing</a><a href="#head">Portrait</a><a href="#details">Details</a><a href="#turn">Turn</a>
<label><input type="checkbox" id="prior"> Earlier standing cameras</label>
<label><input type="checkbox" id="overlay"> Overlay</label>
<label>Model opacity <input type="range" min="0" max="100" value="50" id="amount"></label>
<label><input type="checkbox" id="large"> Enlarge</label></nav>
<h2 id="standing">Standing and rear views</h2><section>${views.filter(v=>v.old).map(entry).join('')}</section>
<h2 id="head">Portraits</h2><section>${views.filter(v=>!v.old).map(entry).join('')}</section>
<h2 id="details">Details at the fitted cameras</h2><p>These crops enlarge the original painting pixels. The fold inside the collar, the nail shapes and fine surface wear are estimates.</p>
<section>${details.map(entry).join('')}</section>
<h2 id="turn">Full turn · 15° intervals</h2><aside>${turns.map(({yaw,frame})=>'<figure>'+image(frame,'Rotation '+yaw+'°')+'<figcaption>'+yaw+'°</figcaption></figure>').join('')}</aside>
<script>
const option=key=>document.getElementById(key);
for(const key of ['overlay','prior','large']){
 const flag=option(key);
 flag.oninput=()=>document.body.classList.toggle(key,flag.checked);
}
option('amount').oninput=()=>{
 option('overlay').checked=true;
 option('overlay').oninput();
 document.body.style.setProperty('--amount',option('amount').value/100);
};
</script></html>`;
}
