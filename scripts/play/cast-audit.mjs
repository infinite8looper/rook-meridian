// Compare the exact model embedded in a review site, without fitting
// again or relying on the current working copy of a donor mesh.
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {digest,pngInfo} from './reference-set.mjs';
import {roles} from './cast-gallery.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {castFinish} from './cast-material.mjs';

export function statistics(frame,reference,v,contours){
 const [left,top,w,h]=v.cell;
 let shared=0,missing=0,extra=0,error=0,exact=0;
 for(let y=0;y<h;y++){
  const spans=intervals(contours,y+.5);
  for(let x=0;x<w;x++){
   const i=4*(y*w+x),j=4*((y+top)*reference.w+x+left);
   const paint=spans.some(([l,r])=>x+.5>=l&&x+.5<r);
   if(!frame[i+3]){if(paint)missing++;continue}
   if(!paint){extra++;continue}
   shared++;
   let delta=0;
   for(let k=0;k<3;k++)delta+=Math.abs(frame[i+k]-reference.pixels[j+k]);
   error+=delta;
   if(!delta)exact++;
  }
 }
 if(!shared)throw Error('No common foreground in '+v.name);
 return {shared,missing,extra,exact,iou:shared/(shared+missing+extra),meanAbsoluteRGB:error/(shared*3)};
}

export function audit(dir,finish=castFinish,inspect,capture){
 const html=readFileSync(join(dir,'index.html'),'utf8');
 const raw=html.match(/const \{model,views,detections,joints\}=(.+);\n/);
 if(!raw||!html.includes(finish.toString())||!html.includes(shadeConstruction.toString()))
  throw Error('Use the corresponding renderer version for this study');
 const {model,views,detections}=JSON.parse(raw[1]);
 const palette=Object.fromEntries([...html.matchAll(/(\w+):'#(\w{6})'/g)].map(m=>[m[1],'#'+m[2]]));
 const sheets={},sources={},results={};
 for(const k of ['body','face','rear']){
  const path=join(dir,k+'.png');
  const {width,hash}=pngInfo(readFileSync(path));
  sources[k]=hash;
  sheets[k]={w:width,pixels:execFileSync('ffmpeg',['-v','error','-i',path,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:1e7})};
 }
 for(const v of Object.values(views)){
  const {name,width,height,sin,cos}=v;
  const show=p=>[...project(v,p),p[0]*sin+p[2]*cos];
  const pixels=shadeConstruction(model,show,palette,width,height,sin,cos,(...args)=>{
   inspect?.(v,show,palette,...args);
   finish(...args,sheets,views,true,sin,cos);
  });
  capture?.(name,pixels,detections[name],v,sheets[name.split('-')[0]]);
  results[name]=statistics(pixels,sheets[name.split('-')[0]],v,detections[name].contours);
  const original=detections[name].originalContours;
  if(original)results[name].originalMask=statistics(pixels,sheets[name.split('-')[0]],v,original);
 }
 return {page:digest(html),sources,results};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [root,report]=process.argv.slice(2);
 if(!root||!report)throw Error('Expected GALLERY_FOLDER NEW_REPORT.json');
 const results={};
 for(const role of roles){
  results[role]=audit(join(root,role));
  console.log(role,Object.keys(results[role].results).length,'views');
 }
 writeFileSync(report,JSON.stringify(results,null,2)+'\n',{flag:'wx'});
}
