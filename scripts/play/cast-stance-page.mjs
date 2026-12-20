// The static page only receives the painted sheets, flat construction
// overlays and projected marks. All geometry stays in the offline fit.
import {pngInfo} from './reference-set.mjs';

export function stanceControls(doc){
 const el=id=>doc.getElementById(id);
 const cards=doc.querySelectorAll('[data-cell]');
 const dialog=el('enlarged');
 function update(){
  const prior=el('prior').checked,raw=el('raw').checked;
  const mode=raw?(prior?'initial':'camerasOnly'):(prior?'stanceOnly':'current');
  doc.body.style.setProperty('--mix',el('opacity').value/100);
  el('amount').textContent=el('opacity').value+'%';
  doc.body.classList.toggle('show',el('points').checked);
  for(const card of cards){
   const key=card.dataset.cell+'-'+mode;
   card.querySelector('use.overlay').setAttribute('href','#'+key);
   card.querySelector('small').textContent=el(key).dataset.label;
  }
  for(const row of doc.querySelectorAll('[data-summary]'))row.hidden=row.dataset.summary!==mode;
 }
 for(const id of ['prior','raw','points','opacity'])el(id).oninput=update;
 for(const card of cards)card.onclick=()=>{
  el('zoom').replaceChildren(card.querySelector('svg').cloneNode(true));
  el('caption').textContent=card.textContent.trim();
  dialog.showModal();
 };
 el('close').onclick=()=>dialog.close();
 update();
}

export function stancePage({sheets,tiles,report,clothing,footnote}){
 const data=src=>'data:image/png;base64,'+src;
 const dimensions={},defs=[];
 for(const [name,src] of Object.entries(sheets)){
  const {width,height}=dimensions[name]=pngInfo(Buffer.from(src,'base64'));
  defs.push('<image id="'+name+'" width="'+width+'" height="'+height+'" href="'+data(src)+'"/>');
 }
 const density=dimensions.body.height*2===dimensions.rear.height?
  'Rear cells have nearly twice the pixel density.':'Compare distances separately for the standing and rear sheets. Their scales differ.';
 const labels=['Front','Right oblique','Right profile','Back','Left profile','Left oblique','Rear right','Rear left'];
 const sections={stance:[],hands:[],shoulders:[],feet:[]};
 for(const [j,[id,tile]] of Object.entries(tiles).entries()){
  const [x,y,w,h]=tile.cell,source=id.split('-')[0],r=h/724;
  if(x<0||y<0||w<=0||h<=0||x+w>dimensions[source].width||y+h>dimensions[source].height)
   throw Error('Stance crop outside the source sheet at '+id);
  const label=labels[j];
  for(const [i,[mode,{image,pairs,yaw}]] of Object.entries(tile.images).entries()){
   const {pose,fingers}=report.views[id];
   const stats=yaw+'° · '+pose[i].toFixed(1)+' / '+fingers[i].toFixed(1)+' px';
   const dots=pairs.map(([key,u,v,a,b])=>{
    const size=key.includes('-hand-') ? .88 : 2.5;
    return '<line x1="'+u+'" y1="'+v+'" x2="'+a+'" y2="'+b+'" stroke="#faf8dc" stroke-width="'+r*.45+'"/>'+
     '<circle cx="'+u+'" cy="'+v+'" r="'+r*size+'" fill="#ffba51"/>'+
     '<circle cx="'+a+'" cy="'+b+'" r="'+r*size+'" fill="#b4fff6" stroke="#173952" stroke-width="'+r*.34+'"/>';
   }).join('');
   defs.push('<g id="'+id+'-'+mode+'" data-label="'+stats+'"><image class="blue" width="'+w+'" height="'+h+
    '" href="'+data(image)+'"/><g class="dots">'+dots+'</g></g>');
  }
  function card(group,box,title=label){
   const clip='tile-'+group+'-'+sections[group].length;
   defs.push('<clipPath id="'+clip+'"><rect x="'+box[0]+'" y="'+box[1]+'" width="'+box[2]+'" height="'+box[3]+'"/></clipPath>');
   sections[group].push('<button data-cell="'+id+'" type="button"><svg viewBox="'+box.join(' ')+
    '" aria-hidden="true"><g clip-path="url(#'+clip+')"><use href="#'+source+'" x="'+(-x)+'" y="'+(-y)+'"/><use class="overlay"/></g></svg>'+
    '<span>'+title+' <small></small></span></button>');
  }
  card('stance',[0,0,w,h]);
  card('shoulders',[0,92*r,w,154*r]);
  card('feet',[0,582*r,w,h-582*r]);
  for(const [side,points] of Object.entries(tile.hands)){
   if(!points.length)continue;
   const [u,v]=points[0];
   card('hands',[Math.max(0,Math.min(u-47*r,w-94*r)),v-23*r,94*r,108*r],label+' · '+side);
  }
 }
 function group(id,title,notes){
  return '<section id="'+id+'"><h2>'+title+'</h2><p>'+notes+'</p><div class="grid">'+sections[id].join('')+'</div></section>';
 }
 const bottoms=['rear-1','rear-2'].map(id=>report.views[id].nearHand.current.bottomError.toFixed(1));
 const handOffsets=bottoms.some(v=>Number(v)<0)?
  'The projected fingertip rows differ from the paintings by '+bottoms[0]+' and '+bottoms[1]+' native pixels in the two rear views. Negative values place the tips above the painted hands.':
  'In the current fit, the near fingertips extend '+bottoms[0]+' and '+bottoms[1]+' native pixels below the painted hands in the two rear cells.';
 const rows=report.order.map(mode=>{
  const cells=['body','rear'].map(sheet=>{
   const s=report.sheets[sheet][mode];
   return '<b>'+(sheet==='body'?'Standing':'Rear')+'</b> '+s.pose.mean.toFixed(2)+' / '+s.fingers.mean.toFixed(2)+' px';
  });
  return '<div data-summary="'+mode+'">'+cells.join(' &nbsp; · &nbsp; ')+'</div>';
 }).join('');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${report.actor} · Standing 0${report.revision}</title><style>
*{box-sizing:border-box}body{margin:0;background:#101a23;color:#e2ebf0;font:16px/1.45 system-ui;--mix:.56}
main,header,.bar{max-width:1480px;margin:auto;padding:16px 3vw}header{padding-bottom:8px}
nav,.bar{display:flex;flex-wrap:wrap;align-items:center;gap:9px 22px}
nav a{color:#8fddfc}h1,h2{letter-spacing:-.035em;margin:.3em 0}p{color:#b9cbd6;margin:.45em 0 1em}
aside{position:sticky;top:0;z-index:1;background:#142433fa;box-shadow:0 2px 16px #030a1077}
.bar{font-size:14px}.bar label{white-space:nowrap}.bar input{vertical-align:middle;accent-color:#8fd6ff}
output{display:inline-block;width:3em}section{scroll-margin-top:128px;margin-bottom:3.2rem}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
button{background:#213545;cursor:zoom-in;display:block;font:inherit;color:inherit;border:0;border-radius:8px;padding:0;overflow:hidden}
button:hover,button:focus-visible{outline:2px solid #9ae6ff}
button svg{width:100%;display:block;background:#596069}#stance svg{height:clamp(250px,44vw,615px)}
button span{display:block;padding:.65em;font-size:14px;text-align:left}small{display:block;color:#adcadc;font-variant-numeric:tabular-nums}
.blue{opacity:var(--mix)}.dots{display:none}.show .dots{display:inline}.ref{color:#ffba51}.fit{color:#b4fff6}
dialog{border:1px solid #46677a;background:#101a23;color:inherit;padding:1em;width:90vw;border-radius:10px}
dialog::backdrop{background:#03090de6}#zoom svg{display:block;margin:auto;max-height:77vh;max-width:100%;width:100%}
#close{float:right;cursor:pointer;padding:.45em .9em}#caption{padding:.45em}
@media(max-width:880px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}#stance svg{height:78vw}.bar{padding:9px;gap:6px 12px}}
@media(max-width:540px){section{scroll-margin-top:190px}.bar{font-size:12px}button span{font-size:12px}.grid{gap:7px}}
</style><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defs.join('')}</defs></svg>
<header><nav><a href="#stance">Stance</a><a href="#hands">Hands</a><a href="#shoulders">Shoulders</a><a href="#feet">Feet</a></nav>
<h1>${report.actor} · Standing 0${report.revision}</h1><p>Blue construction overlay on the painted turnarounds. Both bodies carry the same 0${report.revision-1} head. Select a view to enlarge it.</p></header>
<aside><div class="bar"><label><input id="raw" type="checkbox"> Initial body</label>
<label><input id="prior" type="checkbox"> Prior cameras</label><label><input id="points" type="checkbox"> Landmarks</label>
<label>Overlay <input id="opacity" type="range" value="56" min="0" max="100"> <output id="amount"></output></label>${rows}</div></aside>
<main>${group('stance','Eight views','Each caption shows yaw and mean pose / finger distance in native pixels. Gold marks show detections and mint marks show the fit. '+density)}
${group('hands','Wrists and thumbs','Detected hands only. Check the thumb gap and the bend of the fingers at both cuffs. Profile and rear views show the near hand. Some hidden joints were inferred by the detector. '+handOffsets)}
${group('shoulders','Shoulder slope','Check how the underlying shoulder sits inside the painted '+clothing+'. The sleeves hide the exact joint centres.')}
${group('feet','Boot alignment',footnote)}
</main><dialog id="enlarged"><button id="close">Close</button><div id="caption"></div><div id="zoom"></div></dialog>
<script>(${stanceControls})(document)</script></body></html>`;
}
