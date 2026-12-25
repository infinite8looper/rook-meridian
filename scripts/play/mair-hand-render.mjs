import {mairFacing,mairKeep} from './mair-facing.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {mairArt} from './mair-measure.mjs';
import {mairColors} from './mair-portrait.mjs';
import {mairFinish} from './mair-pigment.mjs';
import {mairDressed} from './mair-shirt-review.mjs';
import {mairCoatColors,mairCoatFinish} from './mair-coat-pigment.mjs';
import {mairLower} from './mair-lower.mjs';
import {mairLowerColors,mairLowerFinish} from './mair-lower-pigment.mjs';
import {mairNails} from './mair-nails.mjs';
import {mairHandColors,mairHandFinish,mairHandAxes} from './mair-hand-pigment.mjs';

const proof=id=>JSON.parse(readFileSync(join(mairArt,'../mair-'+id+'.json')));
const hash=p=>digest(JSON.stringify(p));
function select(mesh,triangles){
 const vertices=[],index=new Map();
 const get=i=>{
  if(!index.has(i))index.set(i,vertices.push(mesh.vertices[i])-1);
  return index.get(i);
 };
 return {...mesh,vertices,triangles:triangles.map(t=>t.map(get))};
}

export function mairHandsRig(fit,portrait,stance){
 const {model:[,,...rest],parts:upper,inputs}=mairDressed(fit,portrait,stance);
 const {vertices,triangles,areas}=fit.skin;
 const byKind={hand:[],skin:[],form:[]};
 for(const t of triangles){
  const group=t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<1000)?'hand':
   t.some(i=>vertices[i][1]>1340)?'skin':'form';
  byKind[group].push(t);
 }
 const body=Object.entries(byKind).map(([kind,tris])=>
  select({kind,layer:'base',name:'Mair · '+kind,vertices},tris));
 body[0].axes=mairHandAxes(fit.skin);
 const lower=mairLower(fit.skin),nails=mairNails(fit.skin);
 // Join the exact 03 vertices to their 04 neighbours for continuous
 // lighting. Give the inside of the knit a reverse material pass wherever
 // a view through the collar can see its far side.
 const shell=upper[0];
 const reverse=select(shell,shell.triangles.filter(t=>t.some(i=>shell.vertices[i][1]>1290)).map(([a,b,c])=>[a,c,b]));
 reverse.name='Mair · inner knit';
 const facing=mairFacing();const model=[...body,...rest.filter(mairKeep),reverse,...facing,...lower,...nails];
 const colors={...mairColors,...mairHandColors,...mairLowerColors,...mairCoatColors,form:'#359be0'};
 for(const p of model)if(!Object.hasOwn(colors,p.kind))throw Error('Missing material '+p.kind);
 const shirt=proof('shirt-05');
 if(hash(upper)!==shirt.mesh||hash(inputs)!==hash(shirt.inputs))throw Error('Changed Mair 05');
 const sheets=readShirtArt(mairArt,['body','rear','face']);
 const base={...inputs,coat:shirt.mesh,shirt:shirt.page,facing:hash(facing),lower:hash(lower),nails:hash(nails)};
 return {model,colors,sheets,views:fit.data.views,upper,lower,facing,nails,base};
}

export function mairHandsFinish(...args){
 mairFinish(...args);
 mairCoatFinish(...args);
 mairLowerFinish(...args);
 mairHandFinish(...args);
}

export function mairBands(model){
 // Keep complete materials when they need the coordinates of other
 // vertices (hair tangents, horn holes and seam contact in particular).
 function band(lo,hi,arm=0){
  const parts=[];
  for(const m of model){
   if(arm&&m.kind!=='hand'&&m.kind!=='mairNail'&&m.kind!=='sleeveKnit'&&m.kind!=='cuffBuff')continue;
   const faces=m.triangles.filter(t=>t.some(i=>m.vertices[i][1]>=lo)&&t.some(i=>m.vertices[i][1]<=hi)&&
    (!arm||arm*m.vertices[t[0]][0]>0));
   if(!faces.length)continue;
   const full=m.layer==='hair'||m.kind==='roots'||m.kind==='curl'||m.kind==='brownHorn';
   parts.push(full||faces.length===m.triangles.length?m:select(m,faces));
  }
  return parts;
 }
 return {hands:band(480,1090),neck:band(1140,1670),right:band(650,985,1),left:band(650,985,-1)};
}

export function mairBoxes(views){
 const pick=(view,x,y,w,h)=>[Math.min(view.width-w,Math.max(0,Math.round(x-w/2))),y,w,h];
 const centers={
  'body-1':[126,336],'body-2':[116,260],'body-3':[166,null],'body-4':[272,65],
  'body-5':[null,158],'body-6':[68,239],'rear-1':[440,105],'rear-2':[433,97]
 };
 const hands=[],neck=[];
 for(const [id,pair] of Object.entries(centers)){
  const v=views[id],rear=id.startsWith('rear');
  for(const [j,x] of pair.entries())if(x!==null)hands.push({id,side:j?'left':'right',
   box:rear?pick(v,x,602,167,248):pick(v,x,310,98,144)});
  neck.push({id,box:rear?pick(v,v.center,133,329,239):pick(v,v.center,75,192,133)});
 }
 return {hands,neck};
}

function draw(rig,parts,show,w,h,S,C,inspect){
 const raw=shadeConstruction(parts,show,rig.colors,2*w,2*h,S,C,(...args)=>{
  mairHandsFinish(...args,rig.sheets,rig.views,true,S,C);
  inspect?.(...args);
 });
 return {w,h,pixels:resolveCoverage(raw,w,h,2)};
}
export function mairPair(rig,parts,{id,box},inspect){
 const v=rig.views[id],S=v.sin,C=v.cos,[x,y,w,h]=box;
 const k=id.startsWith('rear')?2:3;
 const show=p=>{
  const [u,b]=project(v,p);
  return [(u-x)*2*k,(b-y)*2*k,p[0]*S+p[2]*C];
 };
 const {w:stride,pixels}=rig.sheets[id.split('-')[0]],ref=Buffer.alloc(4*w*h);
 for(let j=0;j<h;j++){
  const n=4*(v.cell[0]+x+stride*(v.cell[1]+y+j));
  pixels.copy(ref,4*j*w,n,n+4*w);
 }
 return {...draw(rig,parts,show,w*k,h*k,S,C,inspect),ref};
}
export function mairTurn(rig,parts,side,angle,inspect){
 const a=angle*Math.PI/180,S=Math.sin(a),C=Math.cos(a);
 const w=side?326:516,h=side?476:328,k=side?1.79:1.57;
 const show=([x,y,z])=>{
  const dx=x-(side?side==='right'?263:-260:0),dz=z-(side?side==='right'?41:23:0);
  return [w+2*k*(dz*S-dx*C),2*k*((side?955:1527)-y),dx*S+dz*C];
 };
 return draw(rig,parts,show,w,h,S,C,inspect);
}
export function mairManicure(rig,parts,side,inspect){
 const s=side==='right'?1:-1,w=490,h=488,S=.53*s,C=Math.sqrt(1-S*S);
 const show=([x,y,z])=>{
  const dx=x-s*(s===1?258:253),dy=y-(s===1?759:763),dz=z-(s===1?57:37);
  const z0=dx*S+dz*C;
  return [w+8.3*(dz*S-dx*C),h-8.3*(.8*dy+.6*z0),.8*z0-.6*dy];
 };
 return draw(rig,parts,show,w,h,S,C,inspect);
}
