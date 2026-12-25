// A read-only contact sheet served by serve-layers. The artwork stays in
// the original sheet files. All previews below come from the frozen mesh.
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {marrFinish} from './marr-material.mjs';

function image(pixels,w,h){
 const rgb=Buffer.from(pixels);
 for(let i=0;i<rgb.length;i+=4)if(!rgb[i+3])rgb.set([110,108,109,255],i);
 const png=execFileSync('ffmpeg',['-v','error','-s',w+'x'+h,'-pix_fmt','rgba','-f','rawvideo',
  '-i','pipe:0','-frames:v','1','-c:v','png','-f','image2pipe','pipe:1'],{input:rgb,maxBuffer:4e6});
 return '<img alt="" src="data:image/png;base64,'+png.toString('base64')+'">';
}

export const collarCrops=[
 ['Front points and buttons',1,141,330,262,182],['Right shoulder',2,84,321,291,191],
 ['Right profile',3,87,319,270,193],['Nape and centre seam',4,109,321,310,191],
 ['Left profile',5,145,319,270,193],['Left shoulder',6,115,321,291,191]
];

export const portraitCrops=[
 ['Front gaze',1,171,135,202,96,'gaze'],['Right eye',3,310,139,105,94,'gaze'],
 ['Left eye',5,93,139,105,94,'gaze'],['Right three-quarter gaze',2,210,135,180,99,'gaze'],
 ['Left three-quarter gaze',6,106,135,180,99,'gaze'],
 ['Right ear',3,158,150,129,152,'ear'],['Left ear',5,222,148,129,152,'ear'],
 ['Right temple and ear',2,83,148,126,158,'ear'],['Left temple and ear',6,304,146,126,158,'ear'],
 ['Front right ear',1,100,150,96,152,'ear'],['Front left ear',1,345,150,96,152],
 ['Nape and both ears',4,102,146,320,159]
];

export function marrComparison(out,{views,model,palette,sheets,before,after,report,finish=marrFinish,previous,priorFinish,revision='03'}){
 const portrait=revision==='08',locks=revision==='07',hands=revision==='06',collar=revision==='05';
 const prior=portrait?'study 07':locks?'study 06':hands?'study 05':collar?'study 04':previous?'study 03':'gallery 02';
 const crops=portrait?portraitCrops:locks?[
  ['Forelock',1,121,0,298,128],['Upper lip',1,189,237,166,95,'jaw'],
  ['Right temple',3,84,67,242,184,'ear'],['Left temple',5,166,67,245,184,'ear'],
  ['Right three-quarter',2,70,69,194,182,'ear'],['Left three-quarter',6,239,69,193,182,'ear'],
  ['Right lip in profile',3,306,232,129,93,'jaw'],['Left lip in profile',5,74,232,129,93,'jaw']
 ]:hands?[
  ['Right hand · front','body-1',70,333,86,114,'right'],['Left hand · front','body-1',290,333,86,114,'left'],
  ['Right profile','body-3',120,330,94,116,'right'],['Left profile','body-5',129,330,94,116,'left'],
  ['Left palm','body-2',222,329,94,118,'left'],['Left thumb','body-6',222,329,94,118,'left'],
  ['Right hand · rear','rear-1',355,631,182,236,'right'],['Left hand · rear','rear-2',0,631,182,236,'left'],
  ['Right sleeve','body-1',64,232,108,129,'torso'],['Left sleeve','body-1',273,232,108,129,'torso'],
  ['Right roll','rear-1',348,463,190,231,'torso'],['Left roll','rear-2',0,463,190,231,'torso']
 ]:collar?collarCrops:[
  ['Eyes and brows',1,181,142,180,80],['Upper lip',1,188,231,168,94],
  ['Temple',2,126,84,128,152],['Profile',3,310,143,144,168],
  ['Fringe',1,157,0,224,128],['Oblique',6,100,141,201,187]
 ];
 const details=previous?crops.map(([title,n,x,y,w,h,focus])=>{
  const id=hands?n:'face-'+n,v=views[id],{sin,cos,cell}=v,sheet=sheets[id.split('-')[0]];
  const art=Buffer.alloc(4*w*h);
  for(let i=0;i<h;i++){
   const start=4*((i+y+cell[1])*sheet.w+cell[0]+x);
   sheet.pixels.copy(art,4*w*i,start,start+4*w);
  }
  function crop(parts,shade){
   const show=p=>{
    const [u,t]=project(v,p);
    return [4*(u-x),4*(t-y),p[0]*sin+p[2]*cos];
   };
   const rgba=shadeConstruction(hands||collar?parts:parts.filter(m=>m.layer==='base'||m.layer==='hair'),show,palette,4*w,4*h,sin,cos,
    (...args)=>shade(...args,sheets,views,true,sin,cos));
   return image(resolveCoverage(rgba,2*w,2*h,2),2*w,2*h);
  }
  return '<a href="/?view='+id+'&outfit=all&skin'+(focus?'&focus='+focus:collar?'&focus=collar':'')+'"><b>'+title+'</b><span>'+image(art,w,h)+crop(model,finish)+crop(previous.model,priorFinish)+'</span></a>';
 }).join(''):'';

 function render(id,delta,select=()=>true,texture=true){
  const v={...views[id]},a=(v.camera[0]+delta)*Math.PI/180;
  v.sin=Math.sin(a);v.cos=Math.cos(a);
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const rgba=shadeConstruction(model.filter(select),show,palette,v.width,v.height,v.sin,v.cos,
   (...args)=>finish(...args,sheets,views,texture,v.sin,v.cos));
  return image(rgba,v.width,v.height);
 }
 const cards=group=>Object.entries(views).filter(([id])=>id.startsWith(group)).map(([id,v])=>{
  const {w,pixels}=sheets[group],[x,y,width,height]=v.cell,art=Buffer.alloc(4*width*height);
  for(let j=0;j<height;j++)pixels.copy(art,j*width*4,4*((y+j)*w+x),4*((y+j)*w+x+width));
  const stats=r=>(r.iou*100).toFixed(1)+'% · '+r.meanAbsoluteRGB.toFixed(1);
  return '<a href="/?view='+id+'&outfit=all&skin"><b>'+id+'</b> &nbsp; '+(portrait?'Study 07':locks?'Study 06':hands?'Study 05':collar?'Study 04':previous?'Study 03':'Gallery')+' '+stats(report.baseline.sameMasks[id])+
   ' → Study '+revision+' '+stats(report.results[id])+'<span>'+image(art,width,height)+image(after[id],width,height)+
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
<p>Painting on the left, study ${revision} on the right. Select a pair to turn the model or leave a pin on study ${revision}.
The numbers show silhouette overlap and mean absolute colour error per channel on shared pixels. Both use the same corrected masks.</p>
<nav>${portrait?'<a href="#portrait">Eyes & ears</a>':locks?'<a href="#locks">Curls & moustache</a>':hands?'<a href="#hands">Hands & cuffs</a>':collar?'<a href="#collar">Collar</a>':details?'<a href="#hair">Hair & eyes</a>':''}<a href="#face">Portraits</a><a href="#body">Standing</a><a href="#rear">Rear</a><a href="#turns">Turns</a><a href="#layers">Layers</a>
<label><input type="checkbox" id="old"> Show ${prior}</label>
<label><input type="checkbox" id="overlay"> Overlay</label>
<label>Model <input type="range" id="mix" min="0" max="100" value="50"> <output id="value">50%</output></label></nav>
${details?(portrait?'<h2 id="portrait">Eyes, ears and temples</h2>':locks?'<h2 id="locks">Curls and moustache</h2>':hands?'<h2 id="hands">Hands and cuffs</h2><p>The rear paintings have higher wrists. Compare spacing and surface detail separately from arm position.</p>':collar?'<h2 id="collar">Neck and collar</h2>':'<h2 id="hair">Hair and eyes</h2>')+'<p>Enlarged views use four samples per output pixel on both models. The full views below use one sample for the measurements.</p><section>'+details+'</section>':''}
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
