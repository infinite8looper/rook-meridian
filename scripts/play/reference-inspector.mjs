// Local, self-contained comparison. The native PNGs are embedded unchanged.
// The preview uses browser compositing. Exact channel errors come from the CLI.
export function inspector(subject,images,report){
 const data=JSON.stringify({subject,images,report}).replaceAll('<','\\u003c');
 return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rook Meridian · Reference comparison</title>
<style>
*{box-sizing:border-box}
body{margin:0;color:#e8f2f4;background:#10161d;font:15px system-ui}
main{max-width:1800px;padding:18px 3vw;margin:auto}
h1{font-size:22px;margin:0 0 12px}
small{color:#f2c784;letter-spacing:.12em;text-transform:uppercase}
fieldset{border:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:10px;align-items:center}
select,button{font:inherit;padding:7px;background:#1e2a36;color:inherit;border:1px solid #56626c;border-radius:4px}
input{accent-color:#f2c784;width:min(45vw,360px)}
#stats{color:#bdd0db;font:14px/1.45 ui-monospace,monospace}
#scroll{overflow:auto;max-height:72svh;background:#080d11}
#stage{position:relative;margin:auto;isolation:isolate;overflow:hidden;background:#282828}
img{position:absolute;display:block;max-width:none;pointer-events:none}
#render{inset:0;width:100%;height:100%}
#mirror{display:none;inset:0;width:100%;height:100%;transform:scaleX(-1);opacity:var(--mix)}
#stage[data-mode=mirror] #mirror{display:block}
#mirrorHelp a{color:#f2c784}
#stage[data-mode=split] #render{clip-path:inset(0 0 0 var(--split))}
#stage[data-mode=blend] #render{opacity:var(--mix)}
#stage[data-mode=diff] #render{mix-blend-mode:difference}
#stage[data-mode=art] #render,#stage[data-mode=model] #art{visibility:hidden}
#stage[data-mode=shape] img{visibility:hidden}
#shape{display:none;width:100%;height:100%;image-rendering:pixelated}
#stage[data-mode=shape] #shape{display:block}
#stage[data-mode=outline] #shape{display:block;position:absolute;inset:0;z-index:1;pointer-events:none}
</style>
<main><small>Rook Meridian / Art review</small><h1 id="title"></h1>
<fieldset>
<select id="view" aria-label="View"></select>
<select id="mode" aria-label="Comparison mode">
<option value="split">Reference left · Render right</option>
<option value="blend">Overlay</option>
<option value="diff">Visual difference</option>
<option value="art">Reference only</option>
<option value="model">Render only</option></select>
<input id="slider" aria-label="Split position or render opacity" type="range" value="50">
<select id="zoom" aria-label="Scale"><option value="1">1× native</option><option value="2">2×</option><option value="0">Fit</option></select>
</fieldset>
<p id="stats"></p><p hidden id="legend"><b style="color:#ffb95c">Amber</b> is missing from the model · <b style="color:#5ce1ff">Blue</b> extends past the reference · <span id="counts"></span></p>
<p hidden id="mirrorHelp">Slide from the original render to its reflection about the eyes. The scar, hair and lighting change sides. The scores still compare the original with the artwork. <a href="./#rook/face-1/sheet">Pin feedback on the original</a></p>
<div id="scroll"><div id="stage"><canvas id="shape" aria-label="Shape differences"></canvas><img id="art" alt="Reference"><img id="render" alt="Game render"><img id="mirror" alt=""></div></div>
<p>Difference uses browser compositing. The counts above include alpha and every native pixel.</p>
</main>
<script>
const {subject,images,report}=${data};
const el=id=>document.getElementById(id),stage=el('stage');
el('title').textContent=subject;
report.results.forEach((row,i)=>el('view').add(new Option(row.filename+' · '+(row.view??i+1),i)));
const reflected=report.results.findIndex(r=>Number.isFinite(images[r.render].mirrorX));
const mirrorOption=new Option('Mirror front portrait','mirror');
if(reflected>=0){
 el('mode').add(mirrorOption);
 if(new URLSearchParams(location.search).get('mode')==='mirror'){
  el('view').selectedIndex=reflected;el('mode').value='mirror';
 }
}
if(report.results.every(r=>images[r.render].spans)){
 el('mode').add(new Option('Silhouette','shape'));
 el('mode').add(new Option('Shape errors on model','outline'));
 const requested=new URLSearchParams(location.search).get('mode');
 if(['shape','outline'].includes(requested))el('mode').value=requested;
}
function drawShape(row){
 const spans=images[row.render].spans;
 if(!spans)return;
 const canvas=el('shape'),ctx=canvas.getContext('2d');
 const overlay=el('mode').value==='outline';
 const {shared,missing,extra}=row.silhouette;
 const union=shared+missing+extra;
 el('counts').textContent=missing+' missing · '+extra+' extra · '+shared+' shared'+
   (overlay?'':' (gray)')+' · 99.5% allows '+Math.floor(union/200)+' differences at this size';
 canvas.width=row.cell[2];canvas.height=row.cell[3];
 const flags=new Uint8Array(canvas.width);
 const colors=['#11181d','#ffb95c','#5ce1ff','#69767e'];
 spans.forEach(([a,b],y)=>{
   flags.fill(0);
   for(let i=0;i<a.length;i+=2)flags.fill(1,a[i],a[i+1]);
   for(let i=0;i<b.length;i+=2)for(let x=b[i];x<b[i+1];x++)flags[x]+=2;
   let start=0;
   for(let x=1;x<=flags.length;x++)if(flags[x]!==flags[start]){
    if(!overlay||flags[start]===1||flags[start]===2){
     ctx.fillStyle=colors[flags[start]];ctx.fillRect(start,y,x-start,1);
    }
    start=x;
   }
 });
}
function adjust(){
 const row=report.results[el('view').selectedIndex],mode=el('mode').value;
 const [x,y,w,h]=row.cell;
 const k=+el('zoom').value||Math.min(1,el('scroll').clientWidth/w,innerHeight*.70/h);
 stage.style.width=w*k+'px';stage.style.height=h*k+'px';
 const art=el('art');
 art.style.width=images[row.reference].width*k+'px';art.style.left=-x*k+'px';art.style.top=-y*k+'px';
 stage.dataset.mode=mode;
 el('legend').hidden=mode!=='shape'&&mode!=='outline';
 el('mirrorHelp').hidden=mode!=='mirror';
 el('slider').disabled=!['split','blend','mirror'].includes(mode);
 el('slider').ariaLabel=mode==='mirror'?'Reflection opacity':'Split position or render opacity';
 stage.style.setProperty('--split',el('slider').value+'%');
 stage.style.setProperty('--mix',el('slider').value/100);
}
function select(){
 const row=report.results[el('view').selectedIndex];
 const frame=images[row.render];
 mirrorOption.disabled=!Number.isFinite(frame.mirrorX);
 if(!mirrorOption.disabled){
  el('mirror').src=frame.url;
  el('mirror').style.transformOrigin=(100*frame.mirrorX/row.cell[2])+'% 50%';
 }else if(el('mode').value==='mirror')el('mode').value='split';
 el('art').src=images[row.reference].url;el('render').src=images[row.render].url;
 drawShape(row);
 const pct=v=>(100*v).toFixed(3)+'%';
 const outline=row.silhouette?(row.coverageHash?' · Render coverage vs estimated reference ':' · Estimated silhouette ')+pct(row.silhouette.iou):'';
 const subject=row.subject?.pixels?' · Shared foreground '+row.subject.exact+' / '+row.subject.pixels+' exact · foreground RGB error '+row.subject.meanAbsoluteRGB.toFixed(3):'';
 el('stats').textContent='Exact RGBA '+pct(1-row.differentPixels/row.pixels)+outline+subject+
  (row.meetsTarget?' · 99.5% target met':' · Below 99.5% target')+' · '+row.differentPixels+' of '+row.pixels+' pixels differ · mean RGB error '+row.meanAbsoluteRGB.toFixed(3)+' · largest channel error '+row.maxDelta+(row.worstPixel?' at ('+row.worstPixel.join(', ')+')':'');
 el('scroll').scrollTo(0,0);adjust();
}
el('view').onchange=select;
el('mode').onchange=()=>{drawShape(report.results[el('view').selectedIndex]);adjust()};
el('zoom').onchange=el('slider').oninput=adjust;
addEventListener('resize',adjust);
function openView(){
 const i=report.results.findIndex(r=>r.filename===location.hash.slice(1)+'.png');
 if(i>=0)el('view').selectedIndex=i;
 select();
}
addEventListener('hashchange',openView);
openView();
</script></html>`;
}
