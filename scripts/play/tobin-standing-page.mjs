export function comparison(frames,crops,angles){
 const img=(buffer,alt,cls='')=>'<img loading="lazy" class="'+cls+'" alt="'+alt+'" src="data:image/png;base64,'+buffer.toString('base64')+'">';
 function pair({id,reference,image,focus,previous}){
  const label=id.replace('-',' ')+' · '+focus;
  const link='/?view='+id+'&amp;focus='+focus;
  return '<article><header><a href="'+link+'">'+label+'</a>'+(previous?
   '<a href="'+link+'&amp;previous">Previous camera</a>':'')+'</header><div class="pair">'+
   img(reference,'Painting '+label,'art')+img(image,'Dressed fit '+label,previous?'new':'')+
   (previous?img(previous,'Earlier framing '+label,'old'):'')+'</div></article>';
 }
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tobin · Standing 09 comparisons</title>
<style>
*{box-sizing:border-box}body{background:#171c1f;color:#f1ebda;font:16px/1.45 system-ui;margin:auto;padding:20px;max-width:1650px}
a{color:#edc899;text-underline-offset:4px}header,nav{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap}
nav{position:sticky;top:0;background:#171c1f;z-index:2;justify-content:flex-start;padding:10px 0}
h2{scroll-margin-top:98px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(540px,100%),1fr));gap:15px}
article{min-width:0;background:#303b42;padding:12px;border-radius:8px}header{margin-bottom:10px}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));background:#696666}
img{min-width:0;width:100%;height:auto;display:block}img.old,.prior img.new{display:none}.prior img.old{display:block}
.overlay .pair{grid-template-columns:minmax(0,1fr)}.overlay .pair img{grid-area:1/1}.overlay img:not(.art){opacity:var(--mix,.5)}
aside{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}
figure{margin:0;padding:7px;background:#655f59}figcaption{text-align:center}
</style><h1>Tobin · Standing 09</h1>
<p>Each pair shows the painting on the left and the dressed model on the right. Select a caption to turn the model or place a pin. All cameras use the same pose. Compare the spring calipers, tie, sleeve edges, fingers and heels across angles.</p>
<nav><a href="/">Viewer</a><a href="#standing">Standing</a><a href="#faces">Portraits</a><a href="#detail">Details</a><a href="#turn">Turn</a>
<label><input id="previous" type="checkbox"> Previous standing cameras</label>
<label><input type="checkbox" id="overlay"> Overlay pairs</label>
<label>Model opacity <input type="range" min="0" max="100" value="50" id="mix"></label></nav>
<h2 id="standing">Standing and rear views</h2><section>${frames.filter(f=>f.previous).map(pair).join('')}</section>
<h2 id="faces">Portraits</h2><section>${frames.filter(f=>!f.previous).map(pair).join('')}</section>
<h2 id="detail">Details · fitted cameras</h2><p>Magnified crops use the same painting pixels. The rear views hide the far fingers. Fine threads and nail wear are inferred.</p><section>${crops.map(pair).join('')}</section>
<h2 id="turn">Full turn · 15° steps</h2><aside>${angles.map(({yaw,image})=>'<figure>'+img(image,yaw+' degrees')+'<figcaption>'+yaw+'°</figcaption></figure>').join('')}</aside>
<script>
const el=k=>document.getElementById(k),body=document.body;
el('previous').oninput=()=>body.classList.toggle('prior',el('previous').checked);
el('overlay').oninput=()=>body.classList.toggle('overlay',el('overlay').checked);
el('mix').oninput=()=>{el('overlay').checked=true;el('overlay').oninput();body.style.setProperty('--mix',el('mix').value/100)};
</script></html>`;
}
