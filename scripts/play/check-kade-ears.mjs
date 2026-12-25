// Read-only contact sheet from the immutable review export. The extra
// rotations have no corresponding paintings and are labelled separately.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {kadeFinish} from './kade-material.mjs';
import {pngInfo} from './reference-set.mjs';

const site=process.argv[2];
if(!site)throw Error('Expected Kade review directory');
const html=readFileSync(join(site,'index.html'),'utf8');
if(!html.includes(kadeFinish.toString())||!html.includes(shadeConstruction.toString()))
 throw Error('Use the renderer matching the Kade export');
const {model,views}=JSON.parse(html.match(/const \{model,views,detections,joints\}=(.+);\n/)[1]);
const palette=Object.fromEntries([...html.matchAll(/(\w+):'#(\w{6})'/g)].map(m=>[m[1],'#'+m[2]]));
const sheets={};
for(const k of ['body','face']){
 const path=join(site,k+'.png');
 const {width}=pngInfo(readFileSync(path));
 sheets[k]={w:width,pixels:execFileSync('ffmpeg',['-v','error','-i',path,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:1e7})};
}
const head=model.filter(m=>m.vertices.some(p=>p[1]>1450));
function image(pixels,size,alt){
 const data=execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pix_fmt','rgba','-s',size+'x'+size,
  '-i','pipe:0','-frames:v','1','-c:v','png','-f','image2pipe','pipe:1'],{input:pixels});
 return '<img alt="'+alt+'" src="data:image/png;base64,'+data.toString('base64')+'">';
}
function render(s,c,xy,alt){
 // The tips of the swept locks are thinner than one preview pixel.
 // Resolve their coverage against the skin and transparent background.
 const samples=3,side=320*samples;
 const pixels=shadeConstruction(head,p=>[...xy(p).map(v=>v*samples),p[0]*s+p[2]*c],palette,side,side,s,c,
  (...args)=>kadeFinish(...args,sheets,views,true));
 const out=new Uint8ClampedArray(320*320*4);
 for(let y=0;y<320;y++)for(let x=0;x<320;x++){
  const i=4*(y*320+x);
  let a=0,r=0,g=0,b=0;
  for(let t=0;t<samples;t++)for(let u=0;u<samples;u++){
   const q=4*((y*samples+t)*side+x*samples+u),w=pixels[q+3];
   a+=w;r+=pixels[q]*w;g+=pixels[q+1]*w;b+=pixels[q+2]*w;
  }
  if(a){out[i]=r/a;out[i+1]=g/a;out[i+2]=b/a;out[i+3]=a/(samples*samples)}
 }
 return image(out,320,alt);
}
function pair([id,x,y],label,size=128,focus=id===1?'full':'ear'){
 const v=views['face-'+id],paper=Buffer.alloc(size*size*4);
 if(x<0||y<0||x+size>v.width||y+size>v.height)throw Error('Invalid crop '+label);
 const {pixels,w}=sheets.face;
 for(let j=0;j<size;j++){
  const start=4*((j+y+v.cell[1])*w+x+v.cell[0]);
  pixels.copy(paper,j*size*4,start,start+size*4);
 }
 const model=render(v.sin,v.cos,p=>{
  const [a,b]=project(v,p);
  return [(a-x)*320/size,(b-y)*320/size];
 },label+' model');
 return '<a href="./?view='+v.name+'&amp;focus='+focus+'&amp;outfit=all&amp;skin">'+
  '<span>'+image(paper,size,label+' painting')+model+'</span>'+label+' · Open to pin ↗</a>';
}
function jaw(){
 const crops=[[1,150,179],[2,162,168],[6,118,170],[3,223,168],[5,77,165]];
 const names=['Front','Right three-quarter','Left three-quarter','Right profile','Left profile'];
 return '<h2 id="jaw">Jaw and mouth</h2><section>'+
  crops.map((c,i)=>pair(c,names[i],224,'jaw')).join('')+'</section>';
}
function hair(){
 const crops=[[1,74,0],[2,64,0],[6,82,0],[3,68,0],[4,84,0],[5,102,0]];
 const names=['Front','Right three-quarter','Left three-quarter','Right profile','Back','Left profile'];
 return '<h2 id="hair">Hairline and neckline</h2><section>'+
  crops.map((c,i)=>pair(c,names[i],360,'full')).join('')+'</section>';
}
function side(s){
 const right=s>0,title=right?'Right':'Left';
 const crops=right?[[1,122,164],[2,111,168],[3,179,154]]:[[1,327,164],[6,300,159],[5,240,140]];
 const pairs=crops.map((c,i)=>pair(c,['Front','Three-quarter','Profile'][i]));
 const turns=[20,55,79,114,137,161].map(angle=>{
  const r=angle*s*Math.PI/180,S=Math.sin(r),C=Math.cos(r);
  const frame=render(S,C,([x,y,z])=>[160+2.32*(z*S-(x-s*66)*C),151-(y-1590)*2.32],title+' ear at '+angle+' degrees');
  return '<figure>'+frame+'<figcaption>'+angle+'°</figcaption></figure>';
 });
 return '<h2>'+title+' ear</h2><section>'+pairs.join('')+'</section><div>'+turns.join('')+'</div>';
}
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kade · Portrait comparisons</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:1rem 3vw 3rem;max-width:1530px;background:#10161b;color:#edf3f1;font:16px/1.45 system-ui}
a{color:#91e2da;text-underline-offset:.2em}p,figcaption{color:#c0cdd2}h1{margin-bottom:.25rem}h2{font-weight:550}
section,div{display:grid;grid-template-columns:repeat(3,1fr);gap:.9rem}
span{display:grid;grid-template-columns:1fr 1fr;gap:2px;margin-bottom:.4rem}
div{grid-template-columns:repeat(6,1fr);margin:1.25rem 0 2.7rem}
img{display:block;width:100%;min-width:0;background:#646263}figure{margin:0}figcaption{text-align:center;padding:.3em}
aside{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:1.4rem;flex-wrap:wrap;background:#1c292f;padding:.85rem;border-bottom:1px solid #718b90}
label{cursor:pointer}input{accent-color:#91e2da;vertical-align:middle}input[type=range]{width:min(34vw,22rem)}
.overlay span{grid-template-columns:1fr}.overlay span img{grid-area:1/1}.overlay span img+img{opacity:var(--mix,.5)}
section{align-items:start}section a{min-width:0}h2{scroll-margin-top:8rem}
@media(max-width:900px){section{grid-template-columns:1fr}div{grid-template-columns:repeat(3,1fr)}}
</style><main><a href="./?view=face-1&amp;outfit=all&amp;skin">← Return to Kade</a>
<h1>Kade · Portrait comparisons</h1>
<p>The painting is on the left and the 3D model is on the right. Open a pair to leave a pin. The small ear rotations show only the model.</p>
<aside><label><input type="checkbox" id="align"> Overlay pairs</label>
<label>Painting <input type="range" id="mix" aria-label="Model opacity" value="50" min="0" max="100"> Model</label>
<a href="#jaw">Jaw</a><a href="#ears">Ears</a><a href="#hair">Hair</a></aside>
${jaw()}<article id="ears">${side(1)}${side(-1)}
<h2>Behind the lobes</h2><section>
${pair([4,109,168],'Left from behind',128,'full')}
${pair([4,317,164],'Right from behind',128,'full')}
</section></article>${hair()}</main>
<script>
const align=document.getElementById('align'),mix=document.getElementById('mix');
function refresh(){
 document.body.classList.toggle('overlay',align.checked);
 document.body.style.setProperty('--mix',mix.value/100);
}
align.onchange=refresh;
mix.oninput=()=>{align.checked=true;refresh()};
refresh();
</script></html>`;
writeFileSync(join(site,'check.html'),page,{flag:'wx'});
