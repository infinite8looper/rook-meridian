// A read-only contact sheet served by serve-layers. The artwork stays in
// the original sheet files. All previews below come from the frozen mesh.
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {marrFinish} from './marr-material.mjs';

function image(pixels,w,h){
 const rgb=Buffer.from(pixels);
 for(let i=0;i<rgb.length;i+=4)if(!rgb[i+3])rgb.set([110,108,109,255],i);
 const png=execFileSync('ffmpeg',['-v','error','-s',w+'x'+h,'-pix_fmt','rgba','-f','rawvideo',
  '-i','pipe:0','-frames:v','1','-c:v','png','-f','image2pipe','pipe:1'],{input:rgb,maxBuffer:4e6});
 return '<img alt="" src="data:image/png;base64,'+png.toString('base64')+'">';
}

export function marrComparison(out,{views,model,palette,sheets,before,after,report}){
 function render(id,delta,select=()=>true,texture=true){
  const v={...views[id]},a=(v.camera[0]+delta)*Math.PI/180;
  v.sin=Math.sin(a);v.cos=Math.cos(a);
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const rgba=shadeConstruction(model.filter(select),show,palette,v.width,v.height,v.sin,v.cos,
   (...args)=>marrFinish(...args,sheets,views,texture));
  return image(rgba,v.width,v.height);
 }
 const cards=group=>Object.entries(views).filter(([id])=>id.startsWith(group)).map(([id,v])=>{
  const {w,pixels}=sheets[group],[x,y,width,height]=v.cell,art=Buffer.alloc(4*width*height);
  for(let j=0;j<height;j++)pixels.copy(art,j*width*4,4*((y+j)*w+x),4*((y+j)*w+x+width));
  const stats=r=>(r.iou*100).toFixed(1)+'% · '+r.meanAbsoluteRGB.toFixed(1);
  return '<a href="/?view='+id+'&outfit=all&skin"><b>'+id+'</b> &nbsp; Gallery '+stats(report.baseline.sameMasks[id])+
   ' → Study 03 '+stats(report.results[id])+'<span>'+image(art,width,height)+image(after[id],width,height)+
   image(before[id],width,height)+'</span></a>';
 }).join('');
 const turns=[-145,-115,-65,-18,18,65,115,145].map(yaw=>'<figure>'+render('face-1',yaw)+
  '<figcaption>'+yaw+'°</figcaption></figure>').join('');
 const layers=[['Face, no hair','face-1',m=>m.layer!=='hair'],['Plain','face-2',()=>true,false],
  ['Head profile','face-3',m=>m.layer==='base'],['Bare structure','body-1',m=>m.layer==='base',false],
  ['No fittings','body-4',m=>m.layer!=='band'],['Standing turn','body-1',()=>true,true,24]]
  .map(([title,id,select,texture,turn])=>'<figure>'+render(id,turn||0,select,texture)+'<figcaption>'+title+'</figcaption></figure>').join('');
 writeFileSync(out,`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Olin Marr · neutral comparison</title>
<style>
body{background:#10181d;color:#d7e1e5;font:15px/1.45 system-ui,sans-serif;max-width:1380px;margin:auto;padding:0 16px 44px}
h1,h2{letter-spacing:-.02em}h2{scroll-margin-top:100px}nav{position:sticky;top:0;background:#19282e;display:flex;gap:14px;align-items:center;padding:14px;flex-wrap:wrap;z-index:1}
a{color:#9cddda}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,510px),1fr));gap:22px}
section a{text-decoration:none;font-size:14px;color:#afc8d1}b{color:#e9efeb}span{display:grid;grid-template-columns:1fr 1fr;margin-top:6px}
img{display:block;width:100%}span img:last-child,.old span img:nth-child(2){display:none}.old span img:last-child{display:block}
.overlay span{grid-template-columns:1fr}.overlay span img{grid-area:1/1}.overlay span img+img{opacity:var(--mix,.5)}
aside{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:12px}
figure{margin:0}figcaption{padding:6px 0}input{accent-color:#9cddda;vertical-align:middle}
</style>
<h1>Olin Marr · Arrivals bartender</h1>
<p>Painting on the left, study 03 on the right. Select a pair to turn the model or leave a pin on study 03.
The numbers show silhouette overlap and mean absolute colour error per channel on shared pixels. Both use the same corrected masks.</p>
<nav><a href="#face">Portraits</a><a href="#body">Standing</a><a href="#rear">Rear</a><a href="#turns">Turns</a><a href="#layers">Layers</a>
<label><input type="checkbox" id="old"> Show gallery 02</label>
<label><input type="checkbox" id="overlay"> Overlay</label>
<label>Model <input type="range" id="mix" min="0" max="100" value="50"> <output id="value">50%</output></label></nav>
<h2 id="face">Portraits</h2><section>${cards('face')}</section>
<h2 id="body">Standing</h2><section>${cards('body')}</section>
<h2 id="rear">Rear obliques</h2><section>${cards('rear')}</section>
<h2 id="turns">Intermediate turns</h2><p>These views have no matching paintings. Use them to check joins and continuity.</p><aside>${turns}</aside>
<h2 id="layers">Layer checks</h2><aside>${layers}</aside>
<script>
const byId=id=>document.getElementById(id);
function refresh(){
 for(const key of ['overlay','old'])document.body.classList.toggle(key,byId(key).checked);
 document.body.style.setProperty('--mix',byId('mix').value/100);
 byId('value').textContent=byId('mix').value+'%';
}
for(const id of ['mix','overlay','old'])byId(id).oninput=()=>{if(id==='mix')byId('overlay').checked=true;refresh()};
refresh();
</script></html>`,{flag:'wx'});
}
