// Keep every control on the read-only sheet local. The comparison
// and its detail crops reuse the same rendered images and transforms.
export function shirtControls(doc){
 const el=id=>doc.getElementById(id);
 function update(){
  doc.body.classList.toggle('plain',el('plain').checked);
  doc.body.classList.toggle('bare',el('bare').checked);
  doc.body.classList.toggle('mixed',el('mixed').checked);
  el('opacity').disabled=!el('mixed').checked;
  doc.body.style.setProperty('--mix',el('opacity').value/100);
  el('amount').textContent=el('opacity').value+'%';
 }
 for(const id of ['plain','bare','mixed','opacity'])el(id).oninput=update;
 for(const button of doc.querySelectorAll('button.tile')){
  button.onclick=()=>{
   const copy=button.querySelector('.pair').cloneNode(true);
   el('focus').replaceChildren(copy);
   el('title').textContent=button.querySelector('.label').textContent;
   el('zoom').showModal();
  };
 }
 el('close').onclick=()=>el('zoom').close();
 update();
}
export function shirtSheet(tiles,turns,art){
 const titles=['Front','Right oblique','Right profile','Back','Left profile','Left oblique','Rear right','Rear left'];
 const url=s=>'data:image/png;base64,'+s;
 const data=art.map((im,i)=>'<image id="art'+i+'" width="'+(i?1086:2172)+'" height="'+(i?1448:724)+'" href="'+url(im)+'"/>');
 const all=[],collars=[],cuffs=[];
 for(const [j,{name,cell:[x,y],w,h,top,scale,images,edge}] of tiles.entries()){
  const title=titles[j];
  for(const k of ['base','plain','colour'])
   data.push('<image id="'+name+k+'" width="'+w+'" height="'+h+'" href="'+url(images[k])+'"/>');
  const ref='<use href="#art'+Number(j>5)+'" transform="scale('+scale+') translate('+(-x)+' '+(-y-top)+')"/>';
  const model=['base','colour','plain'].map(k=>'<use class="'+k+'" href="#'+name+k+'"/>').join('');
  function card(label,box){
   const clip='crop'+name+'-'+box[1];
   data.push('<clipPath id="'+clip+'"><rect y="'+box[1]+'" width="'+box[2]+'" height="'+box[3]+'"/></clipPath>');
   const svg=s=>'<svg viewBox="'+box.join(' ')+'" aria-hidden="true"><g clip-path="url(#'+clip+')">'+s+'</g></svg>';
   return '<button class="tile"><span class="label">'+label+'</span><span class="pair">'+svg(ref)+svg(model)+'</span></button>';
  }
  all.push(card(title+' · '+edge.mean.toFixed(1)+' px',[0,0,w,h]));
  collars.push(card(title,[0,20,w,282]));
  cuffs.push(card(title,[0,445,w,239]));
 }
 const grid=items=>'<div class="grid">'+items.join('')+'</div>';
 const spin=turns.map((image,i)=>'<button class="tile"><span class="label">'+i*15+
  '°</span><span class="pair single"><img alt="" src="'+url(image)+'"></span></button>');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kez · Work jacket 06</title>
<style>
*{box-sizing:border-box}body{--mix:.5;background:#111b24;color:#e8ecf0;margin:0;font:16px/1.5 system-ui}
main,header,.bar{max-width:1540px;margin:auto;padding:1.2rem 3vw}h1,h2{letter-spacing:-.03em;line-height:1.15;margin:.45em 0}
nav,.bar{display:flex;gap:.5rem 1.25rem;flex-wrap:wrap;align-items:center}nav a{color:#a4dffd}p{color:#c1d0dc;margin:.4em 0 1em}
aside{background:#152836;position:sticky;top:0;z-index:1;box-shadow:0 4px 12px #0c131950}.bar{font-size:14px;padding-block:.75rem}
input{vertical-align:middle;accent-color:#9ad5f3}label{white-space:nowrap}output{display:inline-block;width:2.8em}
.grid{display:grid;gap:1rem;grid-template-columns:repeat(2,minmax(0,1fr))}
section{scroll-margin-top:100px;margin-bottom:3rem}
button{display:block;border:none;border-radius:.45rem;overflow:hidden;color:inherit;font:inherit;background:#253746;padding:0;cursor:zoom-in}
button:hover,button:focus-visible{outline:2px solid #9bd6f3}.label{display:block;padding:.45rem .85rem;text-align:left;font-size:.92rem}
.pair{display:grid;grid-template-columns:1fr 1fr;align-items:center;background:#615f61}
.pair svg,.pair img{display:block;width:100%;min-width:0}
.pair svg:last-child{background:#656366}use.plain,body.plain use.colour,body.bare use.colour,body.bare use.plain{display:none}
body.plain:not(.bare) use.plain{display:inline}
.single,.mixed .pair{grid-template-columns:1fr}
.mixed .pair svg{grid-area:1/1}.mixed .pair svg:last-child{opacity:var(--mix);background:transparent}
#turns .grid{grid-template-columns:repeat(4,minmax(0,1fr))}
dialog{background:#101b23;color:#e8ecf0;max-width:95vw;border:1px solid #637987;border-radius:.6rem;width:1180px}
dialog::backdrop{background:#060b10dd}#close{padding:.4em .95em;cursor:pointer;float:right}#title{padding:.45rem}
#focus svg,#focus img{max-height:77vh;object-fit:contain}#focus .single{background:#656366}
@media(max-width:800px){.grid{grid-template-columns:1fr}#turns .grid{grid-template-columns:repeat(2,minmax(0,1fr))}.bar{font-size:13px;gap:.4rem}section{scroll-margin-top:140px}}
</style><body><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${data.join('')}</defs></svg>
<header><nav><a href="#jacket">Work jacket</a><a href="#collar">Collar and yoke</a><a href="#cuffs">Cuffs and hem</a><a href="#turns">Turnaround</a></nav>
<h1>Kez · Work jacket 06</h1><p>Painting on the left, fitted jacket on the right. Select a pair to enlarge. The blue mannequin uses the standing 05 cameras and the 04 head.</p></header>
<aside><div class="bar"><label><input type="checkbox" id="mixed"> Overlay</label>
<label>Model <input type="range" id="opacity" value="50" min="0" max="100"> <output id="amount"></output></label>
<label><input type="checkbox" id="plain"> Plain cloth</label>
<label><input type="checkbox" id="bare"> Hide jacket</label></div></aside>
<main><section id="jacket"><h2>Eight measured views</h2><p>Mean outside-edge distance in each painting’s native pixels. Rear cells have nearly twice the pixel density.</p>
${grid(all)}</section><section id="collar"><h2>Collar and yoke</h2><p>Inspect the points, back fold and shoulder seams. Plain cloth isolates the raised details.</p>${grid(collars)}</section>
<section id="cuffs"><h2>Cuffs and hem</h2><p>Compare the wrist angles, sleeve vents and waist snaps. Watch the lower edge on the two rear views.</p>${grid(cuffs)}</section>
<section id="turns"><h2>Turnaround</h2><p>Fixed material checks every 15°. These thumbnails stay dressed and show no reference overlay.</p>${grid(spin)}</section></main>
<dialog id="zoom"><button id="close">Close</button><div id="title"></div><div id="focus"></div></dialog>
<script>(${shirtControls})(document)</script></body></html>`;
}
