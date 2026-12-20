import {shirtControls} from './kez-shirt-page.mjs';
import {residuals} from './cast-stance-audit.mjs';

const title=['Front','Right oblique','Right profile','Back','Left profile','Left oblique'];
const url=image=>'data:image/png;base64,'+image;
const human=id=>{
 const [name,i]=id.split('-');
 return name==='rear'?(i==='1'?'Rear right':'Rear left'):title[Number(i)-1];
};
export function handsSheet(fit,tiles,spins,art){
 const defs=Object.entries(art).map(([name,image])=>{
  const [w,h]=name==='face'?[1536,1024]:name==='body'?[2172,724]:[1086,1448];
  return '<image id="'+name+'" width="'+w+'" height="'+h+'" href="'+url(image)+'"/>';
 });
 const cards={hands:[],neck:[],portrait:[],turns:[]};
 for(const [id,{frame,image,plain,markers,v,side}] of tiles.entries()){
  const [kind]=v.name.split('-'),[x,y,cw,ch]=v.cell;
  const {scale,left,top,width:w,height:h}=frame;
  const crop='crop'+id;
  defs.push('<clipPath id="'+crop+'"><rect x="'+(-left*scale)+'" y="'+(-top*scale)+'" width="'+cw*scale+'" height="'+ch*scale+'"/></clipPath>');
  const reference='<g clip-path="url(#'+crop+')"><use href="#'+kind+'" transform="scale('+scale+') translate('+(-x-left)+' '+(-y-top)+')"/></g>';
  const layer=(name,raw)=>'<image class="'+name+'" width="'+w+'" height="'+h+'" href="'+url(raw)+'"/>';
  const model=layer('finish',image)+layer('construction',plain);
  const marks=markers?residuals(v,fit.marks[v.name],fit.joints).filter(p=>p.name.startsWith(side+'-hand-')):[];
  function pane(content,gold){
   const circles=marks.map(p=>{
    const [a,b]=gold?p.observed:p.point;
    return '<circle cx="'+((a-left)*scale).toFixed(2)+'" cy="'+((b-top)*scale).toFixed(2)+'" r="3.6"/>';
   }).join('');
   return '<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'">'+content+'<g fill="'+(gold?'#ffd274':'#8effdb')+'">'+circles+'</g></svg>';
  }
  const label=human(v.name)+(markers?' · '+side+' hand · '+markers.mean.toFixed(1)+' px':'');
  const group=markers?'hands':kind==='face'?'portrait':'neck';
  cards[group].push('<button class="tile"><span class="label">'+label+'</span><span class="pair">'+pane(reference,true)+pane(model,false)+'</span></button>');
 }
 for(const {yaw,image,side} of spins){
  cards.turns.push('<button class="tile"><span class="label">'+yaw+'° · '+side+'</span><span class="pair single"><img alt="" src="'+url(image)+'"></span></button>');
 }
 function group(id,title,copy){
  return '<section id="'+id+'"><h2>'+title+'</h2><p>'+copy+'</p><div class="grid">'+cards[id].join('')+'</div></section>';
 }
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kez · Hands and neck 08</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#111b24;color:#edf4fc;font:16px/1.5 system-ui}
header,main,nav{max-width:1570px;margin:auto;padding:1.1rem 3vw}header{padding-bottom:.1rem}
h1,h2{margin:.35em 0;line-height:1.16;letter-spacing:-.035em}a{color:#b4e3ff;margin-right:1.1rem}
p{margin:.3em 0 .95em;color:#c4d3df}aside{position:sticky;top:0;background:#152836;z-index:1}
nav{display:flex;flex-wrap:wrap;align-items:center;gap:.35rem 1.1rem;padding-block:.75rem;font-size:14px}
label{white-space:nowrap}input{vertical-align:middle;accent-color:#90d9ff}output{display:inline-block;width:3em}
section{scroll-margin-top:100px;margin:.2rem 0 2.5rem}.grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
#turns .grid{grid-template-columns:repeat(6,1fr)}#hands .grid{grid-template-columns:repeat(3,1fr)}
button{color:inherit;font:inherit;border:0;cursor:zoom-in;border-radius:7px;background:#223748;padding:0;overflow:hidden}
button:hover,button:focus-visible{outline:2px solid #94e0ff}.label{display:block;text-align:left;padding:.45em .85em;font-size:.91rem}
.pair{display:grid;grid-template-columns:1fr 1fr;align-items:center;background:#615f61}.pair svg,.pair img{width:100%;min-width:0}
.pair svg:last-child,.single{background:#656366}.mixed .pair,.single{grid-template-columns:1fr}
.mixed .pair svg{grid-area:1/1}.mixed .pair svg:last-child{opacity:var(--mix);background:transparent}
.construction,.plain .finish,circle{display:none}.plain .construction,.bare circle{display:inline}
circle{stroke:#233745;stroke-width:1}
dialog{max-width:95vw;width:1370px;background:#101b23;color:inherit;border:1px solid #8194a1;border-radius:.6rem}
dialog::backdrop{background:#040709de}#close{float:right;padding:.35rem .8rem;cursor:pointer}#title{padding:.5rem}
#focus svg,#focus img{max-height:78vh;object-fit:contain}
@media(max-width:1050px){#hands .grid{grid-template-columns:1fr 1fr}#turns .grid{grid-template-columns:repeat(4,1fr)}}
@media(max-width:730px){.grid,#hands .grid{grid-template-columns:1fr}#turns .grid{grid-template-columns:1fr 1fr}section{scroll-margin-top:148px}}
</style><body><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defs.join('')}</defs></svg>
<header><a href="#hands">Hands</a><a href="#neck">Collar</a><a href="#portrait">Portrait crops</a><a href="#turns">Turnaround</a>
<h1>Kez · Hands and neck 08</h1><p>Painting on the left, fitted model on the right. Select a pair to enlarge. The stance, jacket and trousers stay fixed.</p></header>
<aside><nav><label><input type="checkbox" id="mixed"> Overlay</label>
<label>Model <input type="range" id="opacity" value="50" min="0" max="100"> <output id="amount"></output></label>
<label><input type="checkbox" id="plain"> Construction</label><label><input type="checkbox" id="bare"> Hand landmarks</label></nav></aside>
<main>${group('hands','Hands and wrists','Gold marks show detections, mint marks show projected joints. The label gives mean finger error in original pixels. The two rear cells have nearly twice the pixel density.')}
${group('neck','Neck and collar','Inspect the open collar, nape and neck at the standing angles. Construction switches off the portrait and skin finish.')}
${group('portrait','Portrait crops','Same fit at the three portrait cameras. Compare the chin and throat with the higher resolution source.')}
${group('turns','Turnaround','The nearest hand every 15°. Fixed renders keep the skin finish on.')}</main>
<dialog id="zoom"><button id="close">Close</button><div id="title"></div><div id="focus"></div></dialog>
<script>(${shirtControls})(document)</script></body></html>`;
}
