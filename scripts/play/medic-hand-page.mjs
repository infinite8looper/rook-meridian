import {png} from './cast-png.mjs';

export function picture(pixels,w,h,label){
 return '<img alt="'+label+'" width="'+w+'" height="'+h+'" src="data:image/png;base64,'+
  png(pixels,w,h).toString('base64')+'">';
}
function mark(box,points,axis,colour){
 if(!points.length)return '';
 const [x,y,w,h]=box;
 const circles=points.map(row=>'<circle cx="'+(row[axis]-x)+'" cy="'+(row[axis+1]-y)+
  '" r="'+w*.0125+'"'+(axis===3&&(row[7]===null||Math.abs(row[7])>2.5)?' style="fill:none;stroke:#63ffdf;stroke-width:.85"':'')+
  '><title>Joint '+row[0]+'</title></circle>').join('');
 return '<svg viewBox="0 0 '+w+' '+h+'" fill="'+colour+'" stroke="#172533" stroke-width=".42">'+circles+'</svg>';
}
export function pair(title,box,{pixels,ref,ss},points=[]){
 const [,,w,h]=box;
 return '<figure><figcaption>'+title+'</figcaption><div class="pair"><div>'+
  picture(ref,w,h,'Painting '+title)+mark(box,points,1,'#ffbf42')+'</div><div>'+
  picture(pixels,w*ss,h*ss,'Model '+title)+mark(box,points,3,'#63ffdf')+'</div></div></figure>';
}
export function handPage(pairs,collars,turns,detail){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Medic · Hands 07</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:1480px;padding:2vw;background:#10171d;color:#f0f2ee;font:16px/1.52 system-ui}
small,figcaption{letter-spacing:.065em;color:#aeccda;text-transform:uppercase;font-size:13px}
h1,h2{margin:12px 0 6px}h1{font-size:clamp(24px,4vw,39px)}p{max-width:78ch;color:#bfd2dd;margin:8px 0 18px}
a{color:#81e2d0}nav,label{display:flex;align-items:center}nav{position:sticky;top:0;z-index:3;background:#182734fa;gap:10px 22px;padding:13px;flex-wrap:wrap}label{gap:6px}input{accent-color:#69ddc8}
h2{scroll-margin-top:130px}section{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:35px}
.turns{grid-template-columns:repeat(3,1fr)}figure{margin:0;border-radius:8px;background:#1e303e;overflow:hidden}
figcaption{padding:10px 14px}.pair,.two{display:grid;grid-template-columns:1fr 1fr;background:#757375}
.pair>div{position:relative}img{display:block;width:100%;height:auto}svg{display:none;width:100%;height:100%;position:absolute;left:0;top:0;z-index:1}
.tips svg{display:block}.overlay .pair,.large section{grid-template-columns:1fr}
.overlay .pair>div{grid-area:1 / 1}.overlay .pair>div+div img{opacity:var(--mix)}
@media(max-width:850px){section{grid-template-columns:1fr}.turns{grid-template-columns:1fr 1fr}}
@media(max-width:540px){.turns{grid-template-columns:1fr}h2{scroll-margin-top:180px}nav{gap:8px 15px;font-size:14px}}
</style><small>Rook Meridian / pattern room</small><h1>Slate medic · Hands 07</h1>
<p>The painting is on the left and the fitted hand on the right. Labels use the medic’s own left and right. Gold marks the detected fingertip, mint the projected fingertip surface. Hollow mint circles indicate likely occlusion or uncertain depth. A detector can infer a hidden point. The partially obscured rear palm without detections is shown without scores.</p>
<nav><label><input id="overlay" type="checkbox">Overlay</label>
<label>Model <input id="amount" type="range" min="0" max="100" value="50"><output>50%</output></label>
<label><input type="checkbox" id="tips">Show tips</label><label><input type="checkbox" id="large">Enlarge</label>
<a href="#hands">Hands</a><a href="#nails">Nails</a><a href="#collars">Collar</a><a href="#turns">Turns</a></nav>
<h2 id="hands">Wrist and hand fit</h2><section>${pairs.join('')}</section>
<h2 id="nails">Fingertip detail</h2><p>Looking up toward the finger pads. Compare the original surface on the left to the same surface with fitted nails on the right.</p>
<section>${detail.join('')}</section>
<h2 id="collars">Neck and collar</h2><p>The archived portrait meets the standing skin at 1,472 mm. The rear paintings turn the head farther than the fixed stance.</p>
<section>${collars.join('')}</section>
<h2 id="turns">Both cuffs through one turn</h2><p>Each pair shows the medic’s right hand first, then the left. The hands and sleeves are shown in isolation to reveal each palm.</p>
<section class="turns">${turns.join('')}</section>
<script>
const el=id=>document.getElementById(id);
function paint(){
 const n=el('amount').value;
 document.body.style.setProperty('--mix',n/100);
 document.querySelector('output').textContent=n+'%';
 for(const key of ['overlay','tips','large'])document.body.classList.toggle(key,el(key).checked);
}
for(const key of ['overlay','tips','large'])el(key).oninput=paint;
el('amount').oninput=()=>{el('overlay').checked=true;paint()};
paint();
</script></html>`;
}
