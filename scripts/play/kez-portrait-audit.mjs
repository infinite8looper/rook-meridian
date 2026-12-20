import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {galleryKez,png} from './kez-structure.mjs';
import {kezColors,kezFinish} from './kez-finish.mjs';
import {helpers} from './review-kez.mjs';
import {serveLayers} from './serve-layers.mjs';
import {castFinish} from './cast-material.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage,visibleHair} from './hair-coverage.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {digest,pngInfo} from './reference-set.mjs';
import {radialField,depthField} from './cast-strands.mjs';

export function checkKezRoots(model){
 const O=[-.93,1622,12],R=[80,98,96];
 const ray=radialField(model[0],O,R),front=depthField(model[0]);
 const failures=[];
 let fibres=0,longest=0;
 for(const part of model)if(part.fibre){
  fibres++;
  const p=part.vertices;
  const root=[0,1,2].map(i=>(p[0][i]+p[1][i]+p[2][i])/3);
  const q=root.map((x,j)=>(x-O[j])/R[j]);
  let inside=false;
  if(part.control==='curls'){
   try{inside=ray(q)>1}
   catch(e){if(!e.message.startsWith('Open section'))throw e}
  }
  if(!inside&&root[2]>0)inside=front(root[0],root[1])>root[2];
  if(!inside)failures.push(part.name);
  for(let i=3;i<p.length;i++)longest=Math.max(longest,Math.hypot(...p[i].map((x,j)=>x-p[i-3][j])));
 }
 return {fibres,failures,longestEdgeMm:+longest.toFixed(3)};
}

function stats(contours,art,pixels){
 const row={shared:0,missing:0,extra:0,absolute:0};
 for(let y=0;y<336;y++){
  const spans=intervals(contours,y+.5);
  for(let x=0;x<512;x++){
   const p=4*(y*512+x),ref=spans.some(([a,b])=>x+.5>=a&&x+.5<b);
   if(pixels[p+3]<128){if(ref)row.missing++;continue}
   if(!ref){row.extra++;continue}
   row.shared++;
   for(let c=0;c<3;c++)row.absolute+=Math.abs(art[p+c]-pixels[p+c]);
  }
 }
 return row;
}
function metrics(a){
 return {...a,overlap:+(a.shared/(a.shared+a.missing+a.extra)).toFixed(5),
  rgb:+(a.absolute/(3*a.shared)).toFixed(3)};
}
export function portraitAudit(site,path,out){
 const html=readFileSync(join(site,'index.html'),'utf8'),baseline=readFileSync(join(path,'index.html'),'utf8');
 for(const f of [shadeConstruction,kezFinish,...helpers])if(!html.includes(f.toString()))throw Error('Check '+f.name);
 if(!baseline.includes(castFinish.toString()))throw Error('Check gallery shader');
 const old=galleryKez(path);
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const palette=Object.fromEntries([...baseline.matchAll(/(\w+):'#(\w{6})'/g)].map(m=>[m[1],'#'+m[2]]));
 const sheets={};
 for(const name of ['body','face','rear']){
  const file=join(site,name+'.png'),meta=pngInfo(readFileSync(file));
  if(meta.hash!==digest(readFileSync(join(path,name+'.png'))))throw Error('Changed '+name);
  sheets[name]={w:meta.width,pixels:execFileSync('ffmpeg',['-v','error','-i',file,'-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:1e7})};
 }
 const report={study:serveLayers(site).study,page:digest(html),baseline:old.page,rows:[0,335],
  triangles:data.model.reduce((s,m)=>s+m.triangles.length,0),roots:checkKezRoots(data.model),views:{}};
 const totals={gallery:{},portrait:{}};
 const fig=(src,alt,w=512,h=512)=>'<img alt="'+alt+'" src="data:image/png;base64,'+png(src,w,h).toString('base64')+'">';
 function draw(study,id,parts,n=2,yaw=null,record=null){
  const v=study.views[id],angle=yaw*Math.PI/180;
  const view=yaw===null?v:{...v,center:256,sin:Math.sin(angle),cos:Math.cos(angle)};
  const {sin:s,cos:c}=view;
  const show=p=>{
   const [x,y]=project(view,p);
   return [n*x,n*y,p[0]*s+p[2]*c];
  };
  const gallery=study===old;
  const src=shadeConstruction(parts,show,gallery?palette:kezColors,512*n,512*n,s,c,(...args)=>{
   record?.(visibleHair(args[0],args[2],args[4],512,512,n));
   if(!record||n===2)(gallery?castFinish:kezFinish)(...args,sheets,study.views,true,s,c);
  });
  return resolveCoverage(src,512,512,n);
 }
 let pairs='',turns='',bare='';
 const labels=['Front','Right oblique','Right profile','Back','Left profile','Left oblique'];
 for(const [index,label] of labels.entries()){
  const id='face-'+(index+1),v=data.views[id],art=Buffer.alloc(512*512*4);
  for(let y=0;y<512;y++){
   const p=4*((y+v.cell[1])*sheets.face.w+v.cell[0]);
   sheets.face.pixels.copy(art,2048*y,p,p+2048);
  }
  const reference=fig(art,label+' painting');
  const gallery=draw(old,id,old.model),portrait=draw(data,id,data.model);
  const without=draw(data,id,data.model.filter(m=>m.layer==='base'));
  pairs+='<a href="./?view='+id+'"><strong>'+label+'</strong><section>'+reference+'<div>'+fig(gallery,'Gallery 02')+fig(portrait,'Portrait 03')+'</div></section></a>';
  bare+='<a href="./?view='+id+'&outfit=bare"><strong>'+label+'</strong>'+fig(without,label+' without hair')+'</a>';
  const row=report.views[id]={};
  for(const [name,frame] of Object.entries({gallery,portrait})){
   const raw=stats(data.detections[id].contours,art,frame);
   row[name]=metrics(raw);
   for(const [k,x] of Object.entries(raw))totals[name][k]=(totals[name][k]||0)+x;
  }
 }
 for(const [key,val] of Object.entries(totals))totals[key]=metrics(val);
 report.pooled=totals;
 for(let yaw=0;yaw<360;yaw+=15){
  const shot=draw(data,'face-1',data.model,1,yaw);
  turns+='<div><strong>'+yaw+'°</strong>'+fig(shot,'Turn '+yaw)+'</div>';
 }
 const coverage={};
 for(const n of [1,2,4])draw(data,'face-1',data.model,n,null,mask=>coverage[n]=mask);
 let sum=0,one=0,four=0;
 for(let y=0;y<160;y++)for(let x=132;x<426;x++){
  const i=512*y+x;
  sum+=coverage[4][i];one+=Math.abs(coverage[1][i]-coverage[4][i]);four+=Math.abs(coverage[2][i]-coverage[4][i]);
 }
 report.forehead={one:one/sum,four:four/sum,reduction:1-four/one};
 const page=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Kez · Portrait 03</title><style>
 body{font:16px system-ui;background:#121920;color:#e2e1d9;margin:auto;max-width:1490px;padding:1rem}
 a{color:#eac486;text-decoration:none}nav{position:sticky;top:0;z-index:2;background:#151e27;padding:1rem;display:flex;gap:1rem;flex-wrap:wrap}
 main,article{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,610px),1fr))}
 article{grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr))}
 section{display:grid;grid-template-columns:1fr 1fr}section div{display:grid}img{width:100%;display:block;background:#6c6a6b}
 section div img{grid-area:1/1}section div img:first-child,.old section div img:last-child{display:none}
 .old section div img:first-child{display:block}.overlay section{grid-template-columns:1fr}
 .overlay section>*{grid-area:1/1}.overlay section div{opacity:var(--mix,.5)}
 strong{display:block;margin:.65rem 0}h2,main{scroll-margin-top:7rem}
 </style><h1>Kez · Portrait 03</h1><p>Compare the painting on the left with the fitted head. Click a pair to turn the new model or place a pin. The neck ends above the jacket.</p>
 <nav><a href="#portrait">Pairs</a><a href="#bare">Without hair</a><a href="#turns">Turns</a><a href="./">Pin a view</a>
 <label><input id="old" type="checkbox">Gallery 02</label><label><input id="overlay" type="checkbox">Overlay</label><label>Model opacity <input id="mix" type="range" value="50"></label></nav>
 <main id="portrait">${pairs}</main><h2 id="bare">Without hair</h2><article>${bare}</article>
 <h2 id="turns">Full turn at one sample per pixel</h2><article>${turns}</article>
 <script>const el=k=>document.getElementById(k);
 for(const k of ['old','overlay'])el(k).oninput=()=>document.body.classList.toggle(k,el(k).checked);
 el('mix').oninput=()=>{el('overlay').checked=true;el('overlay').oninput();document.body.style.setProperty('--mix',+el('mix').value/100)};</script>`;
 report.comparison=digest(page);
 if(existsSync(out))throw Error('Choose a fresh report path');
 writeFileSync(join(site,'check.html'),page,{flag:'wx'});
 writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,path,out]=process.argv.slice(2);
 if(!out)throw Error('Expected NEW_STUDY KEZ_BASELINE NEW_JSON');
 portraitAudit(site,path,out);
}
