// Score the exported, dressed review at native resolution. Ignore neither
// missing coverage nor extra geometry. Empty paper never earns a match.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest,referenceSet} from './reference-set.mjs';
import {measure,project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {clothFinish} from './tailor-finish.mjs';
import {fibres,fibreSource} from './rook-fringe.mjs';
import {complexion} from './rook-complexion.mjs';

export function pixelCounts(view,rgba,{pixels,w}){
 const [x,y,width,height]=view.cell;
 if(width*height!==view.mask.length||rgba.length!==4*width*height)throw Error('Wrong frame size');
 let shared=0,union=0,absolute=0,exact=0;
 for(let i=0;i<view.mask.length;i++){
  const ref=view.mask[i],render=rgba[i*4+3];
  if(!ref&&!render)continue;
  union++;
  if(!ref||!render)continue;
  shared++;
  const j=4*((y+Math.floor(i/width))*w+x+i%width);
  let error=0;
  for(let c=0;c<3;c++)error+=Math.abs(pixels[j+c]-rgba[4*i+c]);
  absolute+=error;
  if(!error&&render===pixels[j+3])exact++;
 }
 if(!shared)throw Error('No common subject pixels');
 return {shared,union,absolute,exact};
}

export function summarize(counts){
 const {shared,union,exact,absolute}=counts;
 return {...counts,silhouette:shared/union,exactFraction:exact/union,meanRGB:absolute/(3*shared)};
}

export function reviewRenderer(art,site){
 const html=readFileSync(join(site,'index.html'),'utf8');
 for(const fn of [shadeConstruction,clothFinish,fibreSource(),complexion]){
  if(!html.includes(String(fn)))throw Error('Review shader differs from this checkout');
 }
 // Treat the archived page as data. Never execute code from the export.
 const serialized=html.split('const {model,views,detections,joints}=')[1].split(';\n')[0];
 const {model,views,detections,joints}=JSON.parse(serialized);
 const palette=html.match(/^const colors=\{(.+)\};$/m)[1];
 const colors=Object.fromEntries(Array.from(palette.matchAll(/(\w+):'(#[0-9a-f]{6})'/gi),m=>[m[1],m[2]]));
 if(model.some(m=>!colors[m.kind]))throw Error('Unknown review material');
 const sheets={};
 for(const image of referenceSet(art).images){
  const path=join(site,image.name+'.png');
  if(digest(readFileSync(path))!==image.hash)throw Error('Wrong sheet '+image.name);
  const pixels=execFileSync('ffmpeg',['-v','error','-i',path,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],
    {maxBuffer:4*image.width*image.height+1024});
  sheets[image.name]={pixels,w:image.width};
 }
 const hair=fibres(sheets.face,Array.from({length:6},(_,i)=>views['face-'+(i+1)].camera));
 const skin=complexion(sheets.face,views,model[0]);
 function render(v){
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  return shadeConstruction(model,show,colors,v.width,v.height,v.sin,v.cos,
    (...args)=>clothFinish(...args,hair,skin));
 }
 return {page:digest(html),views,sheets,render,detections,joints};
}

export function scoreLayers(art,site){
 const {page,views,sheets,render}=reviewRenderer(art,site);
 const total={shared:0,union:0,absolute:0,exact:0},frames={};
 for(const v of Object.values(measure(art).views)){
  const {mask,...camera}=v;
  if(JSON.stringify(camera)!==JSON.stringify(views[v.name]))throw Error('Camera mismatch for '+v.name);
  const rgba=render(v);
  const counts=pixelCounts(v,rgba,sheets[v.name.split('-')[0]]);
  for(const k of Object.keys(total))total[k]+=counts[k];
  frames[v.name]=summarize(counts);
 }
 return {page,pooled:summarize(total),frames};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected ART_FOLDER EXPORTED_REVIEW');
 console.log(JSON.stringify(scoreLayers(...process.argv.slice(2)),null,2));
}
