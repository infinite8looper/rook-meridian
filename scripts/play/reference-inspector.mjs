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
#stage[data-mode=split] #render{clip-path:inset(0 0 0 var(--split))}
#stage[data-mode=blend] #render{opacity:var(--mix)}
#stage[data-mode=diff] #render{mix-blend-mode:difference}
#stage[data-mode=art] #render,#stage[data-mode=model] #art{visibility:hidden}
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
<p id="stats"></p>
<div id="scroll"><div id="stage"><img id="art" alt="Reference"><img id="render" alt="Game render"></div></div>
<p>Difference uses browser compositing. The counts above include alpha and every native pixel.</p>
</main>
<script>
const {subject,images,report}=${data};
const el=id=>document.getElementById(id),stage=el('stage');
el('title').textContent=subject;
report.results.forEach((row,i)=>el('view').add(new Option(row.filename+' · '+(row.view??i+1),i)));
function adjust(){
 const row=report.results[el('view').selectedIndex],mode=el('mode').value;
 const [x,y,w,h]=row.cell;
 const k=+el('zoom').value||Math.min(1,el('scroll').clientWidth/w,innerHeight*.70/h);
 stage.style.width=w*k+'px';stage.style.height=h*k+'px';
 const art=el('art');
 art.style.width=images[row.reference].width*k+'px';art.style.left=-x*k+'px';art.style.top=-y*k+'px';
 stage.dataset.mode=mode;
 el('slider').disabled=!['split','blend'].includes(mode);
 stage.style.setProperty('--split',el('slider').value+'%');
 stage.style.setProperty('--mix',el('slider').value/100);
}
function select(){
 const row=report.results[el('view').selectedIndex];
 el('art').src=images[row.reference].url;el('render').src=images[row.render].url;
 el('stats').textContent=row.differentPixels+' of '+row.pixels+' pixels differ · mean RGB error '+row.meanAbsoluteRGB.toFixed(3)+' · largest channel error '+row.maxDelta+(row.worstPixel?' at ('+row.worstPixel.join(', ')+')':'');
 el('scroll').scrollTo(0,0);adjust();
}
el('view').onchange=select;
el('mode').onchange=el('zoom').onchange=el('slider').oninput=adjust;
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
