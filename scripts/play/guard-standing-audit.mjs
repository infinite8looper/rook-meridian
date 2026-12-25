import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {paint} from './cast-portrait-audit.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {png} from './cast-png.mjs';
import {serveLayers} from './serve-layers.mjs';
import {guardStandingHelpers,guardDisplay} from './guard-standing.mjs';
import {guardStandingFinish} from './guard-standing-finish.mjs';

export function loadGuardStanding(site){
 const html=readFileSync(join(site,'index.html'),'utf8');
 for(const fn of [...guardStandingHelpers,guardStandingFinish,shadeConstruction,resolveCoverage])
  if(!html.includes(fn.toString()))throw Error('Viewer mismatch at '+fn.name);
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const colors=JSON.parse(html.match(/const colors=(\{.*?\});\nconst display=/)[1]);
 if(!data.model.every(m=>Object.hasOwn(colors,m.kind)))throw Error('Palette mismatch');
 const sheets=readShirtArt(site,['body','face','rear']);
 return {...data,display:guardDisplay(data.model),colors,sheets,page:digest(html)};
}
export function frame(study,v,n=2,enabled=()=>true){
 const {width:w,height:h,sin:S,cos:C}=v;
 const show=p=>{
  const [x,y]=project(v,p);
  return [n*x,n*y,p[0]*S+p[2]*C];
 };
 const meshes=study.display(enabled,show,n*w,n*h);
 const counts={form:0,hand:0,nail:0,head:0,hair:0,coat:0,hardware:0,helmet:0,laces:0,trousers:0,boots:0};
 const render=shadeConstruction(meshes,show,study.colors,n*w,n*h,S,C,(m,p,ids,xyz,d,W,H)=>{
  for(let i=0;i<d.length;i++){
   if(!d[i])continue;
   const mesh=m[ids[i]],{kind,layer}=mesh;
   const key=layer==='base'?['form','hand'].includes(kind)?kind:'head':layer==='nails'?'nail':
    layer==='lower'?['bootBrass','bootLace'].includes(kind)?'laces':
     kind.startsWith('boot')?'boots':'trousers':
    layer==='coat'&&['brass','tooth','hardware'].includes(kind)?'hardware':layer==='wardrobe'?'helmet':layer;
   if(!Object.hasOwn(counts,key))throw Error('Missing count for '+kind);
   counts[key]++;
  }
  guardStandingFinish(m,p,ids,xyz,d,W,H,study.sheets,study.views,true,S,C,v.scale,study.model[0],enabled('pattern'));
 });
 const pixels=resolveCoverage(render,w,h,n);
 let border=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if((!j||!i||j===h-1||i===w-1)&&pixels[4*(j*w+i)+3])border++;
 return {pixels,w,h,counts,border};
}
function scores(raw,art,{pixels,w,h}){
 let overlap=0,union=0,error=0;
 for(let y=0;y<h;y++){
  const spans=intervals(raw,y+.5);
  for(let x=0;x<w;x++){
   const i=(y*w+x)*4,marked=spans.some(([a,b])=>a<=x+.5&&b>x+.5),drawn=pixels[i+3]>=128;
   if(marked||drawn)union++;
   if(marked&&drawn){
    overlap++;
    for(let k=0;k<3;k++)error+=Math.abs(art[i+k]-pixels[i+k]);
   }
  }
 }
 if(!overlap)throw Error('Missing silhouette');
 return {overlap:+(overlap/union).toFixed(5),rgb:+(error/(3*overlap)).toFixed(3)};
}

function compare(cards,angles){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Station guard · Standing 08</title>
<style>
*{box-sizing:border-box}body{background:#101821;color:#e8edf1;font:16px/1.5 system-ui;margin:auto;max-width:1350px;padding:2vw;--amount:1}
h1,h2{margin:.6em 0 .2em}p{color:#bdcfdc;max-width:75ch}a{color:#8de8d5}
nav,header{display:flex;align-items:center;gap:16px;flex-wrap:wrap}nav{position:sticky;top:0;z-index:2;padding:12px;background:#192f40}
input{accent-color:#8de8d5;vertical-align:middle}section{display:grid;grid-template-columns:1fr 1fr;gap:12px}
figure{padding:8px;margin:0;background:#1d2a38}figcaption{padding-top:4px}div{display:flex;background:#6c6a6b}
span{width:50%;position:relative;display:block}img{display:block;width:100%;height:auto}.fit,.prior{position:absolute;inset:0;opacity:var(--amount);background:#6c6a6b}
.prior,.old .current{display:none}.old .prior{display:block}
#turn{width:min(320px,50vw)}#frame{max-height:80vh;max-width:100%;width:auto;margin:1em auto;background:#6c6a6b}
h2{scroll-margin-top:110px}@media(max-width:790px){section{grid-template-columns:1fr}nav{gap:8px}}
</style><body>
<header><h1>Station guard · Standing 08</h1><a href="./">Pin viewer</a><a href="#head">Portraits</a><a href="#angles">Turn</a></header>
<p>Compare the paintings on the left with the guard on the right. Fade the model over the painting or open a view to inspect details and leave a pin.</p>
<nav><label>Model <input id="mix" type="range" min="0" max="100" value="100"> <output id="amount">100%</output></label>
<label><input type="checkbox" id="previous"> Previous standing cameras or 07 harness and collar in portraits</label></nav>
<h2>Standing views</h2>
<p>The near sole projects below its painted position in the fixed 04 framing. Open a view and select Feet to inspect the full boots, or use the <a href="#angles">full turn</a>. Switching cameras keeps the same stance.</p>
<section>${cards.slice(0,8).join('')}</section>
<h2 id="head">Portraits and collar</h2><p>The checkbox above restores the earlier pattern and finish here. The six portrait cameras stay fixed. In the pin viewer, use 08 harness &amp; finish.</p><section>${cards.slice(8).join('')}</section>
<h2 id="angles">Full turn</h2><p>Inspect the helmet, collar, webbing, wrists, cargo pockets and boots at 15° intervals.</p>
<label>View <input id="turn" type="range" min="0" max="345" step="15" value="0"> <output id="yaw">0°</output></label>
<img alt="Dressed turn" id="frame">
<script>const angles=${JSON.stringify(angles)};
const get=id=>document.getElementById(id);
get('mix').oninput=()=>{const t=get('mix').value;document.body.style.setProperty('--amount',t/100);get('amount').textContent=t+'%'};
get('previous').oninput=()=>{
 const first=get('previous').checked;
 document.body.classList.toggle('old',first);
 for(const a of document.querySelectorAll('[data-view]'))a.href='./?view='+a.dataset.view+(first&&!a.dataset.view.startsWith('face-')?'&previous':'');
};
get('turn').oninput=()=>{get('frame').src=angles[get('turn').value/15];get('yaw').textContent=get('turn').value+'°'};
for(const id of ['mix','previous','turn'])get(id).oninput();
</script></body></html>`;
}
export function guardStandingAudit(site,write=false,capture){
 const check=join(site,'check.html'),file=join(site,'audit.json');
 if(write&&(existsSync(check)||existsSync(file)))throw Error('Use a fresh review');
 const {study:log}=serveLayers(site),study=loadGuardStanding(site);
 const {model,views,sheets,detections}=study;
 const body=model[0],geometry=digest(JSON.stringify([body.vertices,body.triangles]));
 const report={study:'guard-standing-08',log,page:study.page,pieces:model.length,geometry,
  inputs:body.review,axes:digest(JSON.stringify(body.axes)),joints:digest(JSON.stringify(study.joints)),
  vertices:model.reduce((n,m)=>n+m.vertices.length,0),triangles:model.reduce((n,m)=>n+m.triangles.length,0),
  samples:4,views:{},turn:[]};
 const cards=[],angles=[];
 function encode(key,{pixels,w,h}){
  const image=png(pixels,w,h);
  capture?.(key,image);
  return 'data:image/png;base64,'+image.toString('base64');
 }
 const order=['body','rear','face'].flatMap(group=>Array.from({length:group==='rear'?2:6},(_,i)=>group+'-'+(i+1)));
 if(order.length!==Object.keys(views).length||order.some(id=>!views[id]||!!views[id].previous===id.startsWith('face')))
  throw Error('Expected eight registered standing cameras with prior views and six portraits');
 for(const id of order){
  const v=views[id],group=id.split('-')[0],w=v.width,h=v.height;
  const art=paint(sheets[group],v,[0,0,w,h]);
  const ref=encode(id+'-art',{pixels:art,w,h});
  const current=frame(study,v);
  const row=report.views[id]={...scores(detections[id].contours,art,current),border:current.border,counts:current.counts};
  const fitted=encode(id,current);
  let prior='';
  if(v.previous){
   const original=frame(study,{...v,...v.previous});
   row.previous={...scores(detections[id].contours,art,original),border:original.border,counts:original.counts};
   prior='<img loading="lazy" class="prior" alt="Earlier camera" src="'+encode(id+'-original',original)+'">';
  }
  if(!v.previous){
   const before=frame(study,v,2,key=>key!=='pattern');
   row.earlier={...scores(detections[id].contours,art,before),border:before.border,counts:before.counts};
   prior='<img loading="lazy" class="prior" alt="Earlier harness" src="'+encode(id+'-earlier',before)+'">';
  }
  if(row.counts.form||row.previous?.counts.form||row.earlier?.counts.form)throw Error('Exposed form in '+id+' '+JSON.stringify(row));
  const artImage='<img width="'+w+'" height="'+h+'" loading="lazy" alt="'+id+' painting" src="'+ref+'">';
  const fit='<img loading="lazy" alt="'+id+' model" class="fit'+(prior?' current':'')+'" src="'+fitted+'">';
  const href='<a '+(v.previous?'data-view="'+id+'" ':'')+'href="./?view='+id+'">'+id+'</a>';
  cards.push('<figure><div><span>'+artImage+'</span><span>'+artImage+fit+prior+'</span></div><figcaption>'+href+
   ' · '+v.camera[0]+'°'+(v.previous?' / '+v.previous.camera[0]+'°':'')+'</figcaption></figure>');
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const a=yaw*Math.PI/180;
  const image=frame(study,{width:466,height:1116,scale:.594,center:233,level:870,sin:Math.sin(a),cos:Math.cos(a),rollCos:1,rollSin:0});
  angles.push(encode('turn-'+yaw,image));
  if(image.border||image.counts.form)throw Error('Coverage failed at '+yaw+' '+JSON.stringify([image.border,image.counts]));
  report.turn.push({yaw,...image.counts,border:image.border});
 }
 const html=compare(cards,angles);
 report.comparison=digest(html);
 if(write){
  writeFileSync(check,html,{flag:'wx'});
  writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,preview]=process.argv.slice(2);
 if(!site)throw Error('Expected NEW_SITE [PREVIEW_FOLDER]');
 console.log(guardStandingAudit(site,true,preview?(k,bytes)=>writeFileSync(join(preview,k+'.png'),bytes,{flag:'wx'}):null).comparison);
}
