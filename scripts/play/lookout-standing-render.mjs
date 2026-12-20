import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {project} from './reference-tailor.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {png} from './cast-png.mjs';
import {previous} from './lookout-standing.mjs';
import {standingHelpers,lookoutDisplay,finishLookoutStanding} from './lookout-standing-material.mjs';

export function readStanding(site){
 const html=readFileSync(join(site,'index.html'),'utf8');
 for(const fn of [shadeConstruction,...standingHelpers,finishLookoutStanding])
  if(!html.includes(String(fn)))throw Error('Changed standing renderer');
 for(const [key,hash] of Object.entries(previous.base.sources))
  if(digest(readFileSync(join(site,key+'.png')))!==hash)throw Error('Changed painting '+key);
 const colors=JSON.parse(html.match(/const colors=(\{.*?\});\nconst display=/)[1]);
 return {...JSON.parse(html.match(/joints\}=(.+);\n/)[1]),colors,page:digest(html)};
}
export function standingRenderer(site,{model,views,colors}){
 // Evaluate only the local helper definitions. Use the export for
 // measurements, geometry and artwork, never for executable input.
 const finish=Function("'use strict';\n"+[...standingHelpers,finishLookoutStanding].join('\n')+'\nreturn finishLookoutStanding;')();
 const display=lookoutDisplay(model),sheets=readShirtArt(site,['body','rear','face']);
 return (v,{x=0,y=0,w=v.width,h=v.height,scale=1,ss=2,enabled=()=>true,materials=true}={})=>{
  const W=w*scale,H=h*scale,n=scale*ss,S=v.sin,C=v.cos;
  const show=p=>{
   const [u,t]=project(v,p);
   return [n*(u-x),n*(t-y),p[0]*S+p[2]*C];
  };
  const meshes=display(enabled,show,W*ss,H*ss);
  const stats={blue:0,hand:0,throat:0,jacket:0,trousers:0,boots:0,nails:new Set()};
  const high=shadeConstruction(meshes,show,colors,W*ss,H*ss,S,C,(...args)=>
   finish(...args,sheets,views,materials,S,C,n*v.scale,model[0],stats));
  const pixels=resolveCoverage(high,W,H,ss);
  for(const k of ['blue','hand','throat','jacket','trousers','boots'])stats[k]/=ss*ss;
  stats.nails=[...stats.nails].sort();
  return {stats,pixels,image:png(pixels,W,H)};
 };
}
export function lookoutAngle(yaw){
 const theta=yaw*Math.PI/180;
 return {width:384,height:972,center:192,level:868,scale:.532,
  sin:Math.sin(theta),cos:Math.cos(theta),rollSin:0,rollCos:1};
}
