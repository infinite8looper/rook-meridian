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
 const pixels=shadeConstruction(head,p=>[...xy(p),p[0]*s+p[2]*c],palette,320,320,s,c,
  (...args)=>kadeFinish(...args,sheets,views,true));
 return image(pixels,320,alt);
}
function pair([id,x,y],label){
 const v=views['face-'+id],paper=Buffer.alloc(128*128*4);
 const {pixels,w}=sheets.face;
 for(let j=0;j<128;j++){
  const start=4*((j+y+v.cell[1])*w+x+v.cell[0]);
  pixels.copy(paper,j*512,start,start+512);
 }
 const model=render(v.sin,v.cos,p=>{
  const [a,b]=project(v,p);
  return [(a-x)*2.5,(b-y)*2.5];
 },label+' model');
 return '<a href="./?view='+v.name+'&amp;focus='+(id===1?'full':'ear')+'&amp;outfit=all&amp;skin">'+
  '<span>'+image(paper,128,label+' painting')+model+'</span>'+label+' · Open to pin ↗</a>';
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
<title>Kade · Ear comparisons</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:1rem 3vw 3rem;max-width:1530px;background:#10161b;color:#edf3f1;font:16px/1.45 system-ui}
a{color:#91e2da;text-underline-offset:.2em}p,figcaption{color:#c0cdd2}h1{margin-bottom:.25rem}h2{font-weight:550}
section,div{display:grid;grid-template-columns:repeat(3,1fr);gap:.9rem}
span{display:grid;grid-template-columns:1fr 1fr;gap:2px;margin-bottom:.4rem}
div{grid-template-columns:repeat(6,1fr);margin:1.25rem 0 2.7rem}
img{display:block;width:100%;min-width:0;background:#646263}figure{margin:0}figcaption{text-align:center;padding:.3em}
@media(max-width:900px){section{grid-template-columns:1fr}div{grid-template-columns:repeat(3,1fr)}}
</style><main><a href="./?view=face-1&amp;outfit=all&amp;skin">← Return to Kade</a>
<h1>Kade · Ear comparisons</h1>
<p>Each pair shows the painting on the left and the 3D model on the right. Open a pair to leave a pin. The six smaller views show the model alone as it turns from front to back.</p>
${side(1)}${side(-1)}</main></html>`;
writeFileSync(join(site,'check.html'),page,{flag:'wx'});
