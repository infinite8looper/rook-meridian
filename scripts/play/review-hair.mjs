// Compare fixed native crops of each frozen study to the same model
// with more coverage samples. No rescaling of pre-rendered pictures.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {digest,pngInfo} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {kadeFinish} from './kade-material.mjs';
import {marrFinish} from './marr-material.mjs';
import {visibleHair,resolveCoverage} from './hair-coverage.mjs';

const [reviews,out]=process.argv.slice(2);
if(!reviews||!out)throw Error('Expected REVIEWS_DIR NEW_PAGE.html');
const width=212,height=154;
const image=(buffer,alt)=>{
 const bytes=execFileSync('ffmpeg',['-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,
  '-i','pipe:0','-frames:v','1','-c:v','png','-f','image2pipe','pipe:1'],{input:buffer});
 return '<img alt="'+alt+'" src="data:image/png;base64,'+bytes.toString('base64')+'">';
};

function panel(id,revision,finish,crops){
 const dir=join(reviews,id+'-neutral-'+revision);
 const html=readFileSync(join(dir,'index.html'),'utf8');
 const report=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/'+id+'-'+revision+'-audit.json',import.meta.url)));
 if(report.page!==digest(html)||!html.includes(finish.toString())||!html.includes(shadeConstruction.toString()))
  throw Error('Use the audited '+id+' page and its matching renderer');
 const {model,views}=JSON.parse(html.match(/const \{model,views,detections,joints\}=(.+);\n/)[1]);
 const palette=Object.fromEntries([...html.matchAll(/(\w+):'#(\w{6})'/g)].map(m=>[m[1],'#'+m[2]]));
 const sheets={};
 for(const key of ['face','body','rear']){
  const file=join(dir,key+'.png'),meta=pngInfo(readFileSync(file));
  if(meta.hash!==report.sources[key])throw Error('Changed '+id+' '+key+' sheet');
  sheets[key]={w:meta.width,pixels:execFileSync('ffmpeg',['-loglevel','error','-i',file,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:1e7})};
 }
 const head=model.filter(m=>m.vertices.some(q=>q[1]>1400));
 return crops.map(([n,x,y,label])=>{
  const v=views['face-'+n],[left,top]=v.cell;
  const ref=Buffer.alloc(width*height*4);
  for(let j=0;j<height;j++){
   const start=((top+y+j)*sheets.face.w+left+x)*4;
   sheets.face.pixels.copy(ref,j*width*4,start,start+width*4);
  }
  const frames=[1,2,4].map(samples=>{
   const w=samples*width,h=samples*height;
   let coverage;
   const show=p=>{
    const [a,b]=project(v,p);
    return [(a-x)*samples,(b-y)*samples,p[0]*v.sin+p[2]*v.cos];
   };
   const rgba=shadeConstruction(head,show,palette,w,h,v.sin,v.cos,(...args)=>{
    coverage=visibleHair(args[0],args[2],args[4],width,height,samples);
    finish(...args,sheets,views,true);
   });
   return {coverage,pixels:resolveCoverage(rgba,width,height,samples)};
  });
  const [one,two]=frames.map(({coverage})=>coverage.reduce((s,q,i)=>s+Math.abs(q-frames[2].coverage[i]),0));
  const reduction=100*(1-two/one);
  console.log(id,label,one,two,reduction.toFixed(1)+'%');
  return '<article><h3>'+label+'</h3><div>'+image(ref,label+' painting')+
   frames.map((f,i)=>image(f.pixels,label+' at '+[1,4,16][i]+' samples')).join('')+'</div>'+
   '<p>Visible hair coverage error falls from '+one.toFixed(1)+' to '+two.toFixed(1)+' pixel equivalents ('+reduction.toFixed(1)+'%).</p></article>';
 }).join('');
}
const kade=panel('kade','19',kadeFinish,[[1,83,79,'Front fringe'],[2,68,144,'Swept temple'],[5,203,119,'Short sideburn']]);
const marr=panel('marr','03',marrFinish,[[1,141,4,'Crown and curls'],[3,116,111,'Temple and ear'],[1,155,183,'Moustache and cheek']]);
writeFileSync(out,`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hair detail · Rook Meridian</title><style>
*{box-sizing:border-box}body{font:16px/1.5 system-ui;margin:2rem auto;padding:0 4%;max-width:1480px;background:#101619;color:#e2ebe9}
p{color:#bdcecb;margin:.3rem 0 1.35rem}a{color:#93e1d1}h1,h2,h3{margin:.4em 0;font-weight:580}
div,nav{display:grid;grid-template-columns:repeat(4,1fr);gap:3px}nav{position:sticky;top:0;background:#203638;text-align:center;padding:.6rem 0;font-size:clamp(10px,2vw,16px)}
img{display:block;width:100%;background:#696768}article{break-inside:avoid}section{max-width:84ch}
</style><h1>Hair at the scale of a pixel</h1>
<section>These are the same 3D models and lights at three sampling densities. Check the fringe against the forehead and the ends of individual hairs against the background.
<p>We measure the fraction of each pixel occupied by visible hair against the 16-sample render. A lower error means less aliasing. It says nothing about the accuracy of the haircut against the painting.</p></section>
<nav><b>Reference</b><b>1 sample</b><b>4 samples</b><b>16 samples</b></nav>
<h2><a href="http://127.0.0.1:9095/check.html#hair">Kade 19</a></h2>${kade}
<h2><a href="http://127.0.0.1:9101/check.html">Marr 03</a></h2>${marr}
<p>Every crop is 212 × 154 source pixels. The renderer shades the full foreground at each density, including its pixel-based contact shadows. Only hair coverage contributes to the numbers.</p></html>`,{flag:'wx'});
