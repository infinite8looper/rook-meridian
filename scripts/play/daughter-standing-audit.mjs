import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {paint} from './cast-portrait-audit.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {png} from './cast-png.mjs';
import {serveLayers} from './serve-layers.mjs';
import {standingColors,viewerHelpers} from './daughter-standing.mjs';
import {daughterDisplay,standingFinish} from './daughter-standing-finish.mjs';
import {daughterReport} from './daughter-shirt-audit.mjs';

export function loadDaughterStanding(site){
 const page=readFileSync(join(site,'index.html'),'utf8');
 for(const f of [standingFinish,shadeConstruction,...viewerHelpers()])
  if(!page.includes(f.toString()))throw Error('Different viewer '+(f.name||'shader'));
 const {model,views,detections,joints}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const colors=standingColors(model);
 if(!page.includes('const colors='+JSON.stringify(colors)+';'))throw Error('Palette mismatch');
 const display=daughterDisplay(model);
 return {model,views,detections,joints,colors,display,page:digest(page),sheets:readShirtArt(site,['body','rear','face'])};
}

export function daughterFrame(study,v,n=2,enabled=()=>true){
 const {width:w,height:h,sin:s,cos:c}=v;
 const show=p=>{
  const [x,y]=project(v,p);
  return [x*n,y*n,p[0]*s+p[2]*c];
 };
 const meshes=study.display(enabled,show,w*n,h*n);
 const count={hand:0,nail:0,head:0,hair:0,ends:0,knit:0,coat:0,jeans:0,boots:0,technical:0,covered:0};
 const high=shadeConstruction(meshes,show,study.colors,w*n,h*n,s,c,(parts,pixels,ids,xyz,depth,W,H)=>{
  for(let i=0;i<depth.length;i++){
   if(!depth[i])continue;
   const m=parts[ids[i]],y=xyz[3*i+1];
   if(m.kind==='technical')count.technical++;
   else if(m.group==='hand'){
    count.hand++;
    if(m.kind==='nail')count.nail++;
    if(y>867)count.covered++;
   }else if(m.group==='lower')count[m.layer==='jeans'?'jeans':'boots']++;
   else if(m.group==='upper')count[m.kind==='knit'?'knit':'coat']++;
   else if(m.kind==='hair'){
    count.hair++;
    if(m.control==='ends')count.ends++;
   }else{
    count.head++;
    if(m.kind==='skin'&&y<1360)count.covered++;
   }
  }
  standingFinish(parts,pixels,ids,xyz,depth,W,H,study.sheets,study.views,true,s,c);
 });
 const pixels=resolveCoverage(high,w,h,n);
 let border=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((!x||x===w-1||!y||y===h-1)&&pixels[4*(y*w+x)+3])border++;
 return {pixels,w,h,count,border};
}

export function daughterTurn(yaw){
 return {width:456,height:1112,center:228,level:875,rollCos:1,rollSin:0,scale:.595,
  sin:Math.sin(yaw*Math.PI/180),cos:Math.cos(yaw*Math.PI/180)};
}

function metrics(contours,art,{pixels,w,h}){
 let shared=0,extra=0,missing=0,total=0;
 for(let y=0;y<h;y++){
  const spans=intervals(contours,y+.5);
  for(let x=0;x<w;x++){
   const j=4*(y*w+x),inside=spans.some(([a,b])=>x+.5>=a&&x+.5<b);
   if(pixels[j+3]<128){if(inside)missing++;continue}
   if(!inside){extra++;continue}
   shared++;
   for(let c=0;c<3;c++)total+=Math.abs(pixels[j+c]-art[j+c]);
  }
 }
 if(!shared)throw Error('Missing projected silhouette');
 return {overlap:+(shared/(shared+extra+missing)).toFixed(5),rgb:+(total/(3*shared)).toFixed(3)};
}

// The comparison is self-contained and served beside the pin viewer.
// Prior and fitted views use the very same dressed geometry.
function comparison(cards,angles){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Arrivals daughter · Compare standing 08</title><style>
:root{color-scheme:dark;font:16px/1.45 system-ui,sans-serif;background:#101a23;color:#e8edef}
body{max-width:1340px;margin:auto;padding:16px;--opacity:1}h1{font-size:1.55rem}h1,h2,p{margin:.4rem 0}
a{color:#96dcef}header,nav,.turn{display:flex;align-items:center;gap:10px 20px;flex-wrap:wrap}
nav{position:sticky;top:0;z-index:2;padding:12px;background:#213747;border-radius:7px}
input{accent-color:#8ed3ee;vertical-align:middle}output{display:inline-block;min-width:3.5rem}
section{scroll-margin-top:115px}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:15px 0}
figure{padding:8px;margin:0;background:#1d2c3e;border:1px solid #364d5d;border-radius:8px}
figure div{display:flex;background:#727073;justify-content:center}
figure img,figure span{display:block;width:50%}figure span{position:relative}span img{width:100%}
.fit,.prior{position:absolute;inset:0;opacity:var(--opacity);background:#727073}.prior{display:none}
body.old .prior{display:block}body.old .switched{display:none}
figcaption{padding:8px 3px 0}.turn{justify-content:center}#turn{width:min(420px,55vw)}
#frame{display:block;margin:14px auto;max-width:100%;max-height:85vh;background:#727073}
@media(max-width:840px){main{grid-template-columns:1fr}body{font-size:14px;padding:7px}nav{gap:5px}}
</style><body><header><h1>Arrivals daughter · Standing 08</h1><a href="./">Open pin viewer</a><a href="#heads">Portraits</a><a href="#angles">Full turn</a></header>
<p>The left image is the painting. Fade the fitted figure over it on the right. Open a caption to turn the figure, inspect details or leave a pin.</p>
<nav><label>Overlay <input id="mix" type="range" min="0" max="100" value="100"> <output id="amount">100%</output></label>
<label><input type="checkbox" id="old"> Previous standing cameras</label></nav>
<section><h2>Raincoat, jeans and boots</h2><main>${cards.slice(0,8).join('')}</main></section>
<section id="heads"><h2>Face, hair and collar</h2><main>${cards.slice(8).join('')}</main></section>
<section id="angles"><h2>Full turn</h2><p>Inspect the curl tips, hood, cuffs, fingers and shoe soles at 15° intervals.</p>
<div class="turn"><label>Angle <input id="turn" type="range" min="0" max="345" step="15" value="0"></label><output id="angle">0°</output></div>
<img id="frame" alt="Dressed figure"></section>
<script>const frames=${JSON.stringify(angles)};
(${comparisonControls.toString()})(document,frames)</script></body></html>\n`;
}

export function comparisonControls(doc,frames){
 const el=id=>doc.getElementById(id);
 const mix=el('mix'),turn=el('turn'),old=el('old');
 mix.oninput=()=>{
  doc.body.style.setProperty('--opacity',mix.value/100);
  el('amount').textContent=mix.value+'%';
 };
 turn.oninput=()=>{
  el('frame').src=frames[turn.value/15];
  el('angle').textContent=turn.value+'°';
 };
 old.oninput=()=>{
  doc.body.classList.toggle('old',old.checked);
  for(const a of doc.querySelectorAll('[data-standing]'))a.href='./?view='+a.dataset.standing+(old.checked?'&previous':'');
 };
 mix.oninput();turn.oninput();old.oninput();
}

export function auditDaughterStanding(site,save=false,capture){
 const check=join(site,'check.html'),audit=join(site,'audit.json');
 if(save&&(existsSync(check)||existsSync(audit)))throw Error('Choose a fresh daughter review');
 const study=loadDaughterStanding(site),{model,views,sheets,detections}=study;
 const report={study:'daughter-standing-08',page:study.page,log:serveLayers(site).study,
  hands:daughterReport('hands-07').page,portrait:daughterReport('portrait-03').page,pieces:model.length,vertices:model.reduce((n,m)=>n+m.vertices.length,0),
  triangles:model.reduce((n,m)=>n+m.triangles.length,0),samples:4,views:{},turn:[]};
 const cards=[],angles=[];
 function record(key,frame){
  const file=png(frame.pixels,frame.w,frame.h);
  capture?.(key,file);
  return 'data:image/png;base64,'+file.toString('base64');
 }
 const names=['Front','Right oblique','Right profile','Back','Left profile','Left oblique'];
 const keys=Object.keys(views).sort((a,b)=>Number(a.startsWith('face'))-Number(b.startsWith('face')));
 for(const id of keys){
  const v=views[id],[group,index]=id.split('-'),label=group==='rear'?(index==='1'?'Rear right':'Rear left'):names[index-1];
  const w=v.width,h=v.height,art=paint(sheets[group],v,[0,0,w,h]);
  const source=record(id+'-art',{pixels:art,w,h});
  const current=daughterFrame(study,v);
  const image=record(id,current);
  const row=report.views[id]={...metrics(detections[id].contours,art,current),
   covered:current.count.covered,hair:current.count.hair,ends:current.count.ends,hands:current.count.hand};
  let prior='';
  if(v.previous){
   const earlier=daughterFrame(study,{...v,...v.previous});
   row.previous={...metrics(detections[id].contours,art,earlier),covered:earlier.count.covered};
   prior='<img class="prior" alt="Previous camera" src="'+record(id+'-previous',earlier)+'">';
  }
  if(current.count.technical||row.covered||row.previous?.covered)throw Error('Exposed blue surface at '+id);
  const left='<img loading="lazy" alt="'+label+' painting" src="'+source+'">';
  const fit='<img class="fit'+(prior?' switched':'')+'" alt="'+label+' study" src="'+image+'">';
  const link='<a '+(prior?'data-standing="'+id+'" ':'')+'href="./?view='+id+'">'+label+'</a>';
  cards.push('<figure><div>'+left+'<span>'+left+fit+prior+'</span></div><figcaption>'+link+
   ' · '+id+' · '+v.camera[0]+'°'+(prior?' / '+v.previous.camera[0]+'°':'')+'</figcaption></figure>');
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const frame=daughterFrame(study,daughterTurn(yaw));
  angles.push(record('turn-'+yaw,frame));
  if(frame.border||frame.count.covered||frame.count.technical)throw Error('Dressed coverage failed at '+yaw);
  report.turn.push({yaw,...frame.count,border:frame.border});
 }
 const html=comparison(cards,angles);
 report.comparison=digest(html);
 if(save){
  writeFileSync(check,html);
  writeFileSync(audit,JSON.stringify(report,null,2)+'\n');
 }
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3)throw Error('Expected fresh daughter standing folder');
 auditDaughterStanding(process.argv[2],true);
}
