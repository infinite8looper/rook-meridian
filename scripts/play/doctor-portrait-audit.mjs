// Re-render both immutable workbooks against the original portrait cells.
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {castFinish} from './cast-material.mjs';
import {project} from './reference-tailor.mjs';
import {digest,pngInfo} from './reference-set.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {comparePortrait,image,paint} from './senet-portrait-audit.mjs';
import {serveLayers} from './serve-layers.mjs';
import {doctorFinish,doctorFinish04} from './doctor-pigment.mjs';
import {dependencies,doctorPalette} from './review-doctor.mjs';

function load(site,prior){
 const page=readFileSync(join(site,'index.html'),'utf8');
 const revised=page.includes('Arrivals doctor · Portrait 04');
 const finish=prior?castFinish:revised?doctorFinish04:doctorFinish;
 for(const helper of [finish,shadeConstruction,...(prior?[]:dependencies),...(revised?[doctorFinish]:[])])
  if(!page.includes(helper.toString()))throw Error('Different render function '+helper.name);
 const {views,model,detections}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const palette=prior?Object.fromEntries([...page.matchAll(/(\w+):'#(\w{6})'/g)].map(m=>[m[1],'#'+m[2]])):doctorPalette;
 if(!prior&&!page.includes('const colors='+JSON.stringify(palette)+';'))throw Error('Palette drift');
 return {views,model,detections,palette,finish,revised,page:digest(page)};
}

function render(study,sheets,id,parts=study.model,yaw,materials=true,n=2){
 const {views,finish,palette}=study,v=views[id],r=yaw*Math.PI/180;
 const cam=yaw===undefined?v:{...v,sin:Math.sin(r),cos:Math.cos(r),rollSin:0,rollCos:1,center:256};
 const {sin:s,cos:c}=cam;
 const show=p=>{
  const [u,w]=project(cam,p);
  return [n*u,n*w,p[0]*s+p[2]*c];
 };
 const pixels=shadeConstruction(parts,show,palette,n*512,n*384,s,c,
  (...args)=>finish(...args,sheets,views,materials,s,c));
 return Buffer.from(resolveCoverage(pixels,512,384,n));
}

export function auditDoctor(site,baseline,save=false){
 const check=join(site,'check.html');
 if(save&&existsSync(check))throw Error('Choose a new study for comparison');
 const now=load(site,false),prior=load(baseline,!now.revised),sheets={};
 const archive=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/neutral-cast-02.json',import.meta.url))).doctor;
 const expected=now.revised?
  JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/doctor-portrait-03.json',import.meta.url))).page:archive.page;
 if(prior.page!==expected)throw Error('Expected preceding doctor study');
 for(const key of ['face','body','rear']){
  const file=join(site,key+'.png'),{hash,width}=pngInfo(readFileSync(file));
  if(hash!==archive.sources[key]||digest(readFileSync(join(baseline,key+'.png')))!==hash)throw Error('Changed sheet '+key);
  sheets[key]={w:width,pixels:execFileSync('ffmpeg',['-v','error','-i',file,'-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:1e7})};
 }
 const {server,study}=serveLayers(site);
 server.close();
 const report={study,page:now.page,previous:prior.page,rows:[0,359],samples:4,
  hairFibres:now.model.filter(m=>m.fibre&&m.kind==='hair').length,
  browAndLashFibres:now.model.filter(m=>m.kind==='brow').length,
  triangles:now.model.reduce((s,m)=>s+m.triangles.length,0),views:{}};
 const pairs=[],details=[],turns=[],layers=[];
 for(const [i,name] of ['Front','Right oblique','Right profile','Rear','Left profile','Left oblique'].entries()){
  const id='face-'+(i+1),view=now.views[id],crop=[0,0,512,384],mask=now.detections[id].contours;
  const ref=paint(sheets.face,view,crop);
  const gallery=render(prior,sheets,id),portrait=render(now,sheets,id);
  report.views[id]={[now.revised?'portrait03':'gallery']:comparePortrait(mask,ref,gallery),
   [now.revised?'portrait04':'portrait']:comparePortrait(mask,ref,portrait)};
  if(!save)continue;
  function pair(label,frame,rect){
   const [,,w,h]=rect;
   const pic=(raw,alt)=>image(paint({w:512,pixels:raw},{cell:[0,0]},rect),w,h,alt);
   return '<a href="/?view='+id+'&amp;focus='+frame+'"><b>'+label+'</b><div>'+pic(ref,'Painting')+
    '<span>'+pic(portrait,'Portrait 03')+pic(gallery,'Gallery 02')+'</span></div></a>';
  }
  pairs.push(pair(name,'full',crop));
  if(i===0){
   details.push(pair('Eyes and brows','gaze',[157,136,216,100]));
   details.push(pair('Nose, lips and chin','jaw',[175,207,185,154]));
  }
  if(i===2||i===4)details.push(pair(name+' ear','ear',[i===2?161:186,128,190,183]));
 }
 if(save){
  const tile=(out,label,pixels)=>out.push('<figure>'+image(pixels,512,384,label)+'<figcaption>'+label+'</figcaption></figure>');
  for(const yaw of [18,65,120,154,215,251,304,344])tile(turns,yaw+'°',render(now,sheets,'face-1',now.model,yaw));
  const bare=now.model.filter(m=>m.layer==='base');
  for(const i of [1,3,5,4]){
   const id='face-'+i;
   tile(layers,'Skin only · '+id,render(now,sheets,id,bare));
   tile(layers,'Shape · '+id,render(now,sheets,id,bare,undefined,false));
  }
  for(const n of [1,2])tile(layers,n===1?'1 sample per pixel':'4 samples per pixel',render(now,sheets,'face-2',now.model,undefined,true,n));
  let page=comparison(pairs,details,turns,layers);
  if(now.revised)page=page.replaceAll('Portrait 03','Portrait 04').replaceAll('Gallery 02','Portrait 03');
  report.comparison=digest(page);
  writeFileSync(check,page,{flag:'wx'});
 }
 return report;
}
function comparison(pairs,details,turns,layers){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Arrivals doctor · Portrait 03</title><style>
*{box-sizing:border-box}html{scroll-padding-top:8rem}body{margin:auto;max-width:1500px;color:#e6efed;background:#111d1f;font:15px/1.5 system-ui;padding:1.4em}
h1{margin:.2em 0}h2{font-size:1.3em;margin:1.6em 0 .4em}a{color:#abdfcd;text-underline-offset:4px}
nav{display:flex;flex-wrap:wrap;align-items:center;gap:.65em 1em;position:sticky;top:0;z-index:2;background:#1d3133fa;border-radius:6px;padding:.8em}
input{accent-color:#a8e8d4;vertical-align:middle}section,aside{display:grid;gap:1em;grid-template-columns:repeat(2,minmax(0,1fr))}
aside{grid-template-columns:repeat(4,minmax(0,1fr))}section a,figure{background:#1a2a2d;border-radius:7px;border:1px solid #375354;overflow:hidden;margin:0;text-decoration:none}
b,figcaption{display:block;padding:.55em .8em;font-weight:500}img{display:block;width:100%}section a:focus,section a:hover{border-color:#aff0e1}
section div{display:grid;grid-template-columns:1fr 1fr}span img:last-child,.old span img:first-child{display:none}.old span img:last-child{display:block}
.overlay div{grid-template-columns:1fr}.overlay div>*{grid-area:1/1}.overlay span{opacity:var(--opacity)}
@media(max-width:850px){section{grid-template-columns:1fr}aside{grid-template-columns:1fr 1fr}nav{font-size:13px}}
</style>
<small>Rook Meridian &nbsp; / &nbsp; Portrait 03</small><h1>Arrivals doctor</h1>
<p>The painting is on the left. Select any pair to turn the new head and place a pin. The collar is hidden for this study.</p>
<nav><a href="/">Turn and pin</a><a href="#portrait">Views</a><a href="#details">Details</a><a href="#turns">Turns</a><a href="#layers">Layers</a>
<label><input id="old" type="checkbox">Gallery 02</label><label><input id="overlay" type="checkbox">Overlay</label>
<label>Model <input type="range" id="mix" value="50" min="0" max="100"><output id="value"></output></label></nav>
<h2 id="portrait">Six matched views</h2><section>${pairs.join('')}</section>
<h2 id="details">Eyes, jaw and ears</h2><section>${details.join('')}</section>
<h2 id="turns">Free turns</h2><aside>${turns.join('')}</aside>
<h2 id="layers">Hair removed and sampling comparison</h2><aside>${layers.join('')}</aside>
<script>
const get=id=>document.getElementById(id);
function show(){
 for(const id of ['old','overlay'])document.body.classList.toggle(id,get(id).checked);
 document.body.style.setProperty('--opacity',get('mix').value/100);
 get('value').textContent=get('mix').value+'%';
}
for(const id of ['old','overlay','mix'])get(id).oninput=()=>{if(id==='mix')get('overlay').checked=true;show()};
show();
</script></html>`;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,out,mode]=process.argv.slice(2);
 if(!out||existsSync(out)||mode&&mode!=='--compare')throw Error('Expected SITE DOCTOR_02 NEW_REPORT [--compare]');
 writeFileSync(out,JSON.stringify(auditDoctor(site,baseline,mode==='--compare'),null,2)+'\n',{flag:'wx'});
}
