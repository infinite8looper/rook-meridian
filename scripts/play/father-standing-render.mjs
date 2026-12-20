// Reproduce the viewer's matched, resting frame from its exported
// measurements. Only definitions from the local modules are executed.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {png} from './cast-png.mjs';
import {fatherDisplay,finishFatherStanding,standingHelpers} from './father-standing-material.mjs';

export const fatherReport=id=>JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/father-'+id+'.json',import.meta.url)));
export function readStanding(site){
 const html=readFileSync(join(site,'index.html'),'utf8');
 for(const fn of [shadeConstruction,resolveCoverage,...standingHelpers,finishFatherStanding])
  if(!html.includes(String(fn)))throw Error('Changed father viewer '+(fn.name||'materials'));
 for(const [sheet,hash] of Object.entries(fatherReport('shirt-05').sources)){
  if(digest(readFileSync(join(site,sheet+'.png')))!==hash)throw Error('Changed father painting '+sheet);
 }
 const colors=JSON.parse(html.match(/const colors=(\{.*?\});\nconst display=/)[1]);
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 return {...data,colors,page:digest(html)};
}

export function standingRenderer(site,{model,views,colors},sheets=readShirtArt(site,['body','rear','face'])){
 const display=fatherDisplay(model);
 const finish=Function("'use strict';\n"+[...standingHelpers,finishFatherStanding].join('\n')+'\nreturn finishFatherStanding;')();
 return (v,{x=0,y=0,w=v.width,h=v.height,scale=1,ss=2,enabled=()=>true,materials=true}={})=>{
  const W=w*scale,H=h*scale,n=ss*scale,S=v.sin,C=v.cos;
  const show=p=>{
   const [u,t]=project(v,p);
   return [(u-x)*n,(t-y)*n,p[0]*S+p[2]*C];
  };
  const meshes=display(enabled,show,W*ss,H*ss);
  const stats={blue:0,hand:0,throat:0,shirt:0,coat:0,jeans:0,boots:0,nails:new Set()};
  const high=shadeConstruction(meshes,show,colors,W*ss,H*ss,S,C,(parts,p,ids,xyz,d,width,height)=>{
   const cloth=parts.map(m=>m.layer==='lower'?(m.kind.startsWith('shoe')?'boots':'jeans'):
    m.layer==='coat'||m.layer==='shirt'?m.layer:null);
   for(let i=0;i<d.length;i++)if(d[i]&&cloth[ids[i]])stats[cloth[ids[i]]]++;
   finish(parts,p,ids,xyz,d,width,height,sheets,views,materials,S,C,n*v.scale,model[0],stats);
  });
  for(const k of Object.keys(stats))if(k!=='nails')stats[k]/=ss*ss;
  stats.nails=[...stats.nails].sort();
  const pixels=resolveCoverage(high,W,H,ss);
  let border=0;
  for(let i=0;i<W*H;i++){
   const u=i%W,t=Math.floor(i/W);
   if((!u||u===W-1||!t||t===H-1)&&pixels[i*4+3])border++;
  }
  return {stats,border,pixels,image:png(pixels,W,H)};
 };
}

// The frozen crest sits at 1733.745 mm and both soles meet y=0.
// Use the same centre and scale for every angle, including profiles.
export function fatherAngle(yaw){
 const a=yaw*Math.PI/180;
 return {width:382,height:962,center:191,level:867,scale:.526,
  sin:Math.sin(a),cos:Math.cos(a),rollSin:0,rollCos:1};
}
