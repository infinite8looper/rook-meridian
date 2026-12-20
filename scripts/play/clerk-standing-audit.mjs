import {arrangementCheck,dressedDetail} from './clerk-standing-detail.mjs';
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
import {clerkColors,clerkDisplay,clerkStandingFinish} from './clerk-standing.mjs';

export function loadStanding(site){
 const html=readFileSync(join(site,'index.html'),'utf8');
 for(const fn of [clerkDisplay,clerkStandingFinish,dressedDetail,shadeConstruction,resolveCoverage])
  if(!html.includes(fn.toString()))throw Error('Viewer mismatch at '+fn.name);
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const colors=clerkColors(data.model);
 if(!html.includes('const colors='+JSON.stringify(colors)+';'))throw Error('Palette mismatch');
 const sheets=readShirtArt(site,['body','face','rear']);
 return {...data,display:clerkDisplay(data.model),colors,sheets,page:digest(html)};
}
export function frame(study,v,n=2,enabled=()=>true){
 const {width:w,height:h,sin:S,cos:C}=v;
 const show=p=>{
  const [x,y]=project(v,p);
  return [n*x,n*y,p[0]*S+p[2]*C];
 };
 const meshes=study.display(enabled,show,n*w,n*h);
 const counts={form:0,hand:0,nail:0,head:0,hair:0,coat:0,trousers:0,boots:0};
 const render=shadeConstruction(meshes,show,study.colors,n*w,n*h,S,C,(m,p,ids,xyz,d,W,H)=>{
  for(let i=0;i<d.length;i++){
   if(!d[i])continue;
   const mesh=m[ids[i]],{kind,layer}=mesh;
   const key=layer==='base'?kind==='form'?'form':'head':layer==='hands'?kind:layer;
   counts[key]++;
  }
  clerkStandingFinish(m,p,ids,xyz,d,W,H,study.sheets,study.views,true,S,C,v.scale*n,study.model[0]);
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
<title>Motor pool clerk · Standing 08</title>
<style>
*{box-sizing:border-box}body{background:#101821;color:#e8edf1;font:16px/1.5 system-ui;margin:auto;max-width:1350px;padding:2vw;--amount:1}
h1,h2{margin:.6em 0 .2em}p{color:#bdcfdc;max-width:75ch}a{color:#8de8d5}
nav,header{display:flex;align-items:center;gap:16px;flex-wrap:wrap}nav{position:sticky;top:0;z-index:2;padding:12px;background:#192f40}
input{accent-color:#8de8d5;vertical-align:middle}section{display:grid;grid-template-columns:1fr 1fr;gap:12px}
figure{padding:8px;margin:0;background:#1d2a38}figcaption{padding-top:4px}div{display:flex;background:#6c6a6b}
span{width:50%;position:relative;display:block}img{display:block;width:100%}.fit,.prior{position:absolute;inset:0;opacity:var(--amount);background:#6c6a6b}
.prior,.old .current{display:none}.old .prior{display:block}
#turn{width:min(320px,50vw)}#frame{max-height:80vh;max-width:100%;width:auto;margin:1em auto;background:#6c6a6b}
h2{scroll-margin-top:110px}@media(max-width:790px){section{grid-template-columns:1fr}nav{gap:8px}}
</style><body>
<header><h1>Motor pool clerk · Standing 08</h1><a href="./">Pin viewer</a><a href="#head">Portraits</a><a href="#angles">Turn</a></header>
<p>Compare the paintings on the left with the motor pool clerk on the right. Fade the model over the painting or open a view to inspect details and leave a pin.</p>
<nav><label>Model <input id="mix" type="range" min="0" max="100" value="100"> <output id="amount">100%</output></label>
<label><input type="checkbox" id="previous"> Previous standing cameras</label></nav>
<h2>Standing views</h2><section>${cards.slice(0,8).join('')}</section>
<h2 id="head">Head and collar</h2><section>${cards.slice(8).join('')}</section>
<h2 id="angles">Full turn</h2><p>Inspect the shoulder tabs, zipper, finger placement and heels at 15° intervals.</p>
<label>View <input id="turn" type="range" min="0" max="345" step="15" value="0"> <output id="yaw">0°</output></label>
<img alt="Dressed turn" id="frame">
<script>const angles=${JSON.stringify(angles)};
const get=id=>document.getElementById(id);
get('mix').oninput=()=>{const t=get('mix').value;document.body.style.setProperty('--amount',t/100);get('amount').textContent=t+'%'};
get('previous').oninput=()=>{
 const first=get('previous').checked;
 document.body.classList.toggle('old',first);
 for(const a of document.querySelectorAll('[data-view]'))a.href='./?view='+a.dataset.view+(first?'&previous':'');
};
get('turn').oninput=()=>{get('frame').src=angles[get('turn').value/15];get('yaw').textContent=get('turn').value+'°'};
for(const id of ['mix','previous','turn'])get(id).oninput();
</script></body></html>`;
}
export function standingAudit(site,write=false,capture){
 const check=join(site,'check.html'),file=join(site,'audit.json');
 if(write&&(existsSync(check)||existsSync(file)))throw Error('Use a fresh review');
 const {study:log}=serveLayers(site),study=loadStanding(site);
 const {model,views,sheets,detections}=study;
 const fibres=model.filter(m=>m.fibre).length;
 const changes=arrangementCheck(model);
 if(Object.values(changes.cuts).some(Boolean))throw Error('Recheck the shoulder and collar assembly');
 changes.added=model.filter(m=>m.addition).length;
 changes.lifted=model.filter(m=>m.restore).length;
 changes.recut=model.filter(m=>m.prior).length;
 const report={changes,study:'clerk-standing-08',log,page:study.page,pieces:model.length,fibres,
  vertices:model.reduce((n,m)=>n+m.vertices.length,0),triangles:model.reduce((n,m)=>n+m.triangles.length,0),
  samples:4,views:{},turn:[]};
 const cards=[],angles=[];
 function encode(key,{pixels,w,h}){
  const image=png(pixels,w,h);
  capture?.(key,image);
  return 'data:image/png;base64,'+image.toString('base64');
 }
 const order=Object.keys(views).sort((a,b)=>a.startsWith('face')-b.startsWith('face'));
 for(const id of order){
  const v=views[id],group=id.split('-')[0],w=v.width,h=v.height;
  const art=paint(sheets[group],v,[0,0,w,h]);
  const ref=encode(id+'-art',{pixels:art,w,h});
  const current=frame(study,v);
  const row=report.views[id]={...scores(detections[id].contours,art,current),counts:current.counts};
  const fitted=encode(id,current);
  let prior='';
  if(v.previous){
   const original=frame(study,{...v,...v.previous});
   row.previous={...scores(detections[id].contours,art,original),counts:original.counts};
   prior='<img class="prior" alt="Earlier camera" src="'+encode(id+'-original',original)+'">';
  }
  if(row.counts.form||row.previous?.counts.form)throw Error('Exposed form in '+id);
  const artImage='<img loading="lazy" alt="'+id+' painting" src="'+ref+'">';
  const fit='<img alt="'+id+' model" class="fit'+(prior?' current':'')+'" src="'+fitted+'">';
  const href='<a '+(prior?'data-view="'+id+'" ':'')+'href="./?view='+id+'">'+id+'</a>';
  cards.push('<figure><div><span>'+artImage+'</span><span>'+artImage+fit+prior+'</span></div><figcaption>'+href+
   ' · '+v.camera[0]+'°'+(prior?' / '+v.previous.camera[0]+'°':'')+'</figcaption></figure>');
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const a=yaw*Math.PI/180;
  const image=frame(study,{width:470,height:1110,scale:.59,center:235,level:870,sin:Math.sin(a),cos:Math.cos(a),rollCos:1,rollSin:0});
  angles.push(encode('turn-'+yaw,image));
  if(image.border||image.counts.form)throw Error('Coverage failed at '+yaw);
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
 console.log(standingAudit(site,true,preview?(k,bytes)=>writeFileSync(join(preview,k+'.png'),bytes,{flag:'wx'}):null).comparison);
}
