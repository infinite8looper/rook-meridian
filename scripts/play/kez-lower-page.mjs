import {shirtControls} from './kez-shirt-page.mjs';

// All comparisons share the same source pixels and inspection controls.
export function lowerSheet(tiles,turns,art){
 const titles=['Front','Right oblique','Right profile','Back','Left profile','Left oblique','Rear right','Rear left'];
 const url=s=>'data:image/png;base64,'+s;
 const defs=art.map((im,i)=>'<image id="art'+i+'" width="'+(i?1086:2172)+'" height="'+(i?1448:724)+'" href="'+url(im)+'"/>');
 const pairs=[],waists=[],boots=[];
 for(const [j,{name,cell:[x,y],w,h,top,scale,images,edge}] of tiles.entries()){
  const title=titles[j],keys=['base','colour','plain','shell'];
  for(const k of keys)defs.push('<image id="'+name+k+'" width="'+w+'" height="'+h+'" href="'+url(images[k])+'"/>');
  const source='<use href="#art'+Number(j>5)+'" transform="scale('+scale+') translate('+(-x)+' '+(-y-top)+')"/>';
  const model=keys.map(k=>'<use class="'+k+'" href="#'+name+k+'"/>').join('');
  const card=(label,y,height)=>{
   const clip='clip-'+name+'-'+y;
   defs.push('<clipPath id="'+clip+'"><rect y="'+y+'" width="'+w+'" height="'+height+'"/></clipPath>');
   const pane=im=>'<svg viewBox="0 '+y+' '+w+' '+height+'" aria-hidden="true"><g clip-path="url(#'+clip+')">'+im+'</g></svg>';
   return '<button class="tile"><span class="label">'+title+label+'</span><span class="pair">'+pane(source)+pane(model)+'</span></button>';
  };
  pairs.push(card(' · '+edge.leg.mean.toFixed(1)+' px',0,h));
  waists.push(card('',8,280));
  boots.push(card(' · '+edge.boot.mean.toFixed(1)+' px',573,235));
 }
 const spin=turns.map((im,i)=>'<button class="tile"><span class="label">'+i*15+
  '°</span><span class="pair single"><img alt="" src="'+url(im)+'"></span></button>');
 function group(id,title,guide,cards){
  return '<section id="'+id+'"><h2>'+title+'</h2><p>'+guide+'</p><div>'+cards.join('')+'</div></section>';
 }
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kez · Trousers and boots 07</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#111b24;color:#edf4fc;font:16px/1.55 system-ui}
header,main,nav{max-width:1540px;margin:auto;padding:1.1rem 3vw}header{padding-bottom:.1rem}
h1,h2{margin:.35em 0;line-height:1.16;letter-spacing:-.035em}a{color:#b4e3ff;margin-right:1.1rem}
p{margin:.3em 0 .95em;color:#c4d3df}aside{position:sticky;top:0;background:#152836;z-index:1}
nav{display:flex;flex-wrap:wrap;align-items:center;gap:.35rem 1.1rem;padding-block:.75rem;font-size:14px}
label{white-space:nowrap}input{vertical-align:middle;accent-color:#90d9ff}output{display:inline-block;width:3em}
section{scroll-margin-top:110px;margin:.2rem 0 2.5rem}section div{display:grid;grid-template-columns:1fr 1fr;gap:1.05rem}
#turns div{grid-template-columns:repeat(4,1fr)}
button{color:inherit;font:inherit;border:0;cursor:zoom-in;border-radius:7px;background:#223748;padding:0;overflow:hidden}
button:hover,button:focus-visible{outline:2px solid #94e0ff}.label{display:block;text-align:left;padding:.45em .85em;font-size:.91rem}
.pair{display:grid;grid-template-columns:1fr 1fr;align-items:center;background:#615f61}.pair svg,.pair img{width:100%;min-width:0}
.pair svg:last-child,.single{background:#656366}.mixed .pair,.single{grid-template-columns:1fr}
.mixed .pair svg{grid-area:1/1}.mixed .pair svg:last-child{opacity:var(--mix);background:transparent}
use.plain,use.shell,body.plain use.colour,body.bare use.colour{display:none}
body.plain:not(.bare) use.plain,body.bare use.shell{display:inline}
dialog{max-width:95vw;width:1450px;background:#101b23;color:inherit;border:1px solid #8194a1;border-radius:.6rem}
dialog::backdrop{background:#040709de}#close{float:right;padding:.35rem .8rem;cursor:pointer}#title{padding:.5rem}
#focus svg,#focus img{max-height:78vh;object-fit:contain}
@media(max-width:850px){section div{grid-template-columns:1fr}#turns div{grid-template-columns:1fr 1fr}section{scroll-margin-top:148px}}
</style><body><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defs.join('')}</defs></svg>
<header><a href="#lower">Trousers</a><a href="#waist">Waist</a><a href="#boots">Boots</a><a href="#turns">Turnaround</a>
<h1>Kez · Trousers and boots 07</h1>
<p>Painting on the left, fitted garments on the right. Select a pair to enlarge it. The blue hands use the 05 stance. The jacket remains at 06.</p></header>
<aside><nav><label><input type="checkbox" id="mixed"> Overlay</label>
<label>Model <input type="range" id="opacity" value="50" min="0" max="100"> <output id="amount"></output></label>
<label><input type="checkbox" id="plain"> Plain cloth and leather</label>
<label><input type="checkbox" id="bare"> Base shells only</label></nav></aside>
<main>${group('lower','Trousers','Mean outside-edge distance on the legs in native pixels. The taller rear cells have nearly twice the pixel density.',pairs)}
${group('waist','Waist and hands','Check the fly, back pockets and fingers under the jacket edge.',waists)}
${group('boots','Ankles and boots','Mean outside-edge distance in the boot rows. Compare the folded hem, laces, toe angle and heel.',boots)}
${group('turns','Turnaround','Fixed views at 15° intervals. The switches above affect only the painting comparisons.',spin)}</main>
<dialog id="zoom"><button id="close">Close</button><div id="title"></div><div id="focus"></div></dialog>
<script>(${shirtControls})(document)</script></body></html>`;
}
