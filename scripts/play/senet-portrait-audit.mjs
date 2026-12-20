// Native comparisons above the collar, using immutable viewer snapshots.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {castFinish} from './cast-material.mjs';
import {helpers} from './review-senet.mjs';
import {senetFinish} from './senet-pigment.mjs';
import {pngInfo,digest} from './reference-set.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {serveLayers} from './serve-layers.mjs';

function loadStudy(path,finish,dependencies){
 const html=readFileSync(join(path,'index.html'),'utf8');
 for(const f of [finish,shadeConstruction,...dependencies])
  if(!html.includes(f.toString()))throw Error('Expected matching '+f.name+' renderer');
 const {model,views,detections}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const palette=Object.fromEntries([...html.matchAll(/(\w+):'#(\w{6})'/g)].map(m=>[m[1],'#'+m[2]]));
 return {model,views,detections,palette,finish,page:digest(html)};
}

const details=[
 ['Brow and lashes',1,'gaze',167,164,216,103],
 ['Freckles and mouth',1,'jaw',179,229,201,136],
 ['Right temple',3,'ear',191,103,187,201],
 ['Left temple',5,'ear',148,100,191,203],
 ['Loose lock',2,'ear',157,81,170,248],
 ['Upper curls',4,'full',108,0,314,243]
];
function shot(study,sheets,id,crop,samples,yaw,show){
 const {views,model,palette,finish}=study;
 const cam=views[id],angle=yaw*Math.PI/180;
 const view=yaw===undefined?cam:{...cam,center:256,rollSin:0,rollCos:1,sin:Math.sin(angle),cos:Math.cos(angle)};
 const {sin:s,cos:c}=view,[l,t,w,h]=crop;
 const render=p=>{
  const [x,y]=project(view,p);return [(x-l)*samples,(y-t)*samples,p[0]*s+p[2]*c];
 };
 const parts=show?model.filter(show):model;
 const high=shadeConstruction(parts,render,palette,w*samples,h*samples,s,c,
  (...args)=>finish(...args,sheets,views,true,s,c));
 return resolveCoverage(high,w,h,samples);
}

export function paint(sheet,view,[x,y,w,h]){
 const p=Buffer.alloc(w*h*4);
 for(let i=0;i<h;i++){
  const j=4*((view.cell[1]+y+i)*sheet.w+view.cell[0]+x);
  sheet.pixels.copy(p,i*4*w,j,j+w*4);
 }
 return p;
}

export function comparePortrait(contours,art,pixels){
 // Only scan the 360 rows above the shirt. Count partial samples at
 // the half-coverage contour. Report colour separately on shared pixels.
 let shared=0,missing=0,extra=0,error=0;
 for(let y=0;y<360;y++){
  const spans=intervals(contours,y+.5);
  for(let x=0;x<512;x++){
   const p=4*(y*512+x),ref=spans.some(([a,b])=>x+.5>=a&&x+.5<b);
   if(pixels[p+3]<128){if(ref)missing++;continue}
   if(!ref){extra++;continue}
   shared++;
   for(let c=0;c<3;c++)error+=Math.abs(pixels[p+c]-art[p+c]);
  }
 }
 if(!shared)throw Error('No overlap');
 return {shared,missing,extra,iou:shared/(shared+missing+extra),sharedRGB:error/(3*shared)};
}
export function image(raw,w,h,alt){
 const pixels=Buffer.from(raw);
 for(let i=0;i<pixels.length;i+=4){
  const a=pixels[i+3]/255;
  for(let c=0;c<3;c++)pixels[i+c]=Math.round(a*pixels[i+c]+(1-a)*[116,114,115][c]);
  pixels[i+3]=255;
 }
 const png=execFileSync('ffmpeg',['-v','error','-s',w+'x'+h,'-pix_fmt','rgba','-f','rawvideo',
  '-i','pipe:0','-frames:v','1','-c:v','png','-f','image2pipe','pipe:1'],{input:pixels,maxBuffer:3e6});
 return '<img alt="'+alt+'" src="data:image/png;base64,'+png.toString('base64')+'">';
}

export function senetPortraitAudit(site,baseline,save){
 const path=join(site,'check.html');
 if(save&&existsSync(path))throw Error('Use a fresh study for comparison');
 const previous=loadStudy(baseline,castFinish,[]),current=loadStudy(site,senetFinish,helpers);
 const archive=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/neutral-cast-02.json',import.meta.url))).senet;
 if(archive.page!==previous.page)throw Error('Expected Senet 02');
 const sheets={};
 for(const key of ['face','body','rear']){
  const file=join(site,key+'.png');
  const {width,hash}=pngInfo(readFileSync(file));
  if(archive.sources[key]!==hash||digest(readFileSync(join(baseline,key+'.png')))!==hash)throw Error('Changed '+key);
  sheets[key]={w:width,pixels:execFileSync('ffmpeg',['-v','error','-i',file,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:1e7})};
 }
 const {study,server}=serveLayers(site);
 server.close();
 const report={study,page:current.page,previous:previous.page,rows:[0,359],samples:4,
  fibres:current.model.filter(m=>m.fibre).length,triangles:current.model.reduce((s,m)=>s+m.triangles.length,0),results:{}};
 const card=(title,n,focus='full',crop=[0,0,512,380],detail=false)=>{
  const id='face-'+n,v=current.views[id],w=crop[2],h=crop[3];
  const ref=paint(sheets.face,v,crop);
  const old=shot(previous,sheets,id,crop,2),now=shot(current,sheets,id,crop,2);
  if(!detail){
   const mask=current.detections[id].contours;
   report.results[id]={gallery:comparePortrait(mask,ref,old),portrait:comparePortrait(mask,ref,now)};
  }
  if(!save)return '';
  return '<a href="/?view='+id+'&amp;focus='+focus+'"><strong>'+title+'</strong><div>'+
   image(ref,w,h,'Painting')+'<span>'+image(now,w,h,'Senet 03')+image(old,w,h,'Gallery 02')+'</span></div></a>';
 };
 const full=['Front','Right three-quarter','Right profile','Back','Left profile','Left three-quarter'].map((label,i)=>card(label,i+1)).join('');
 if(!save)return report;
 const crops=details.map(([label,i,key,...crop])=>card(label,i,key,crop,true)).join('');
 const turns=[18,61,113,147,201,247,300,345].map(yaw=>
  '<figure>'+image(shot(current,sheets,'face-1',[40,0,432,386],2,yaw),432,386,yaw+'°')+'<figcaption>'+yaw+'°</figcaption></figure>').join('');
 const layers=[['No loose locks',m=>m.control!=='ends'],['No brows or lashes',m=>m.control!=='brows'],
  ['Hair volume',m=>!m.control||m.control==='mass'],['Skin and eyes',m=>m.layer==='base']].map(([label,show])=>
  '<figure>'+image(shot(current,sheets,'face-1',[40,0,432,386],2,0,show),432,386,label)+'<figcaption>'+label+'</figcaption></figure>').join('');
 writeFileSync(path,portraitPage(full,crops,turns,layers),{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,out,mode]=process.argv.slice(2);
 if(!out||existsSync(out)||mode&&mode!=='--compare')throw Error('Expected SITE SENET_02 NEW_REPORT [--compare]');
 writeFileSync(out,JSON.stringify(senetPortraitAudit(site,baseline,mode==='--compare'),null,2)+'\n',{flag:'wx'});
}

function portraitPage(full,crops,turns,layers){
 return `<!DOCTYPE html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mara Senet · Portrait 03</title>
<style>
*{box-sizing:border-box}html{scroll-padding-top:6rem}body{background:#10171e;color:#e7eff4;font:15px/1.55 system-ui,sans-serif;max-width:1500px;margin:auto;padding:16px 3vw 56px}
h1,h2{margin:1.1em 0 .4em}h1{font-size:clamp(26px,4vw,38px);margin-top:4px}h2{font-size:20px}
header,nav{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:9px 18px}
small,figcaption,strong{color:#adc5d3;letter-spacing:.035em;font-weight:500}small{text-transform:uppercase;letter-spacing:.14em}
a{color:#87e8dc;text-underline-offset:4px}p{color:#c2d0d8;margin:3px 0 16px;max-width:76ch}
nav{position:sticky;top:0;z-index:1;padding:12px;background:#17232ff7;border:1px solid #394750;border-radius:6px}
label{display:flex;gap:.5em;align-items:center}input{accent-color:#92e0cd}output{min-width:44px}
section,aside{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}aside{grid-template-columns:repeat(4,minmax(0,1fr))}
section a,figure{margin:0;border:1px solid #334758;border-radius:8px;overflow:hidden;background:#16212b;text-decoration:none}
section a:hover,section a:focus{border-color:#a1ebe0}strong,figcaption{display:block;padding:8px 12px}
section a div{display:grid;grid-template-columns:1fr 1fr;align-items:center}img{display:block;width:100%}span img:last-child,.old span img:first-child{display:none}.old span img:last-child{display:block}
.overlay section a div{grid-template-columns:1fr}.overlay div>*{grid-area:1/1}.overlay div span{opacity:var(--mix)}
@media(max-width:820px){section{grid-template-columns:1fr}aside{grid-template-columns:1fr 1fr}nav{font-size:13px;gap:6px 10px}html{scroll-padding-top:9rem}}
</style>
<header><small>Rook Meridian &nbsp; / &nbsp; Cast study 03</small><a href="/?view=face-1">Turn the head &amp; pin notes ↗</a></header>
<h1>Mara Senet</h1>
<p>The painting is on the left. Select a pair to inspect the new model and leave a pin. The comparison covers the head and neck. Clothing and equipment are still in progress.</p>
<nav><a href="#portrait">Portraits</a><a href="#detail">Details</a><a href="#turns">Turns</a><a href="#layers">Layers</a>
<label><input type="checkbox" id="old">Show gallery 02</label>
<label><input type="checkbox" id="overlay">Overlay</label>
<label>Model <input id="mix" type="range" min="0" max="100" value="50"><output id="readout"></output></label></nav>
<h2 id="portrait">Matched views</h2><section>${full}</section>
<h2 id="detail">Eyes, ears and curls</h2><section>${crops}</section>
<h2 id="turns">Intermediate turns</h2><aside>${turns}</aside>
<h2 id="layers">Hair layers</h2><aside>${layers}</aside>
<script>
const el=id=>document.getElementById(id);
function refresh(){
 for(const k of ['overlay','old'])document.body.classList.toggle(k,el(k).checked);
 document.body.style.setProperty('--mix',el('mix').value/100);
 el('readout').textContent=el('mix').value+'%';
}
for(const k of ['mix','overlay','old'])el(k).oninput=()=>{if(k==='mix')el('overlay').checked=true;refresh()};
refresh();
</script></html>`;
}
