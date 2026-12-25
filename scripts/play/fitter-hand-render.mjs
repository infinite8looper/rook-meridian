import {fitterCuffs,fitterNeckTurns} from './fitter-cuff.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {fitterArt} from './fitter-measure.mjs';
import {fitterColors} from './fitter-portrait.mjs';
import {fitterFinish} from './fitter-pigment.mjs';
import {fitterDressed} from './fitter-shirt-review.mjs';
import {fitterDrillColors,fitterDrillFinish} from './fitter-shirt-pigment.mjs';
import {fitterLower} from './fitter-lower-review.mjs';
import {fitterLowerColors,fitterLowerFinish} from './fitter-lower-pigment.mjs';
import {fitterNails} from './fitter-nails.mjs';
import {fitterHandColors,fitterHandFinish,fitterHandAxes} from './fitter-hand-pigment.mjs';

const proof=id=>JSON.parse(readFileSync(join(fitterArt,'../fitter-'+id+'.json')));
const hash=p=>digest(JSON.stringify(p));
function select(mesh,triangles){
 const vertices=[],index=new Map();
 const get=i=>{
  if(!index.has(i))index.set(i,vertices.push(mesh.vertices[i])-1);
  return index.get(i);
 };
 return {...mesh,vertices,triangles:triangles.map(t=>t.map(get))};
}

export function fitterHandsRig(fit,portrait,stance){
 const {model:[,,...rest],parts:upper,inputs}=fitterDressed(fit,portrait,stance);
 const {vertices,triangles,areas}=fit.skin;
 const byKind={hand:[],skin:[],form:[]};
 for(const t of triangles){
  const group=t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<967)?'hand':
   t.some(i=>vertices[i][1]>1320)?'skin':'form';
  byKind[group].push(t);
 }
 const body=Object.entries(byKind).map(([kind,tris])=>
  select({kind,layer:'base',name:'Fitter · '+kind,vertices},tris));
 body[0].axes=fitterHandAxes(fit.skin);
 const lower=fitterLower(),nails=fitterNails(fit.skin);
 // Use the exact earlier triangles in one continuous head and neck
 // group so the light transport across the 03 cut has no seam.
 const cuffs=fitterCuffs(fit.skin,upper),turns=fitterNeckTurns(fit.skin);
 const model=[...body,...rest,...cuffs,...turns,...lower,...nails];
 const colors={...fitterColors,...fitterHandColors,...fitterLowerColors,...fitterDrillColors,form:'#359be0'};
 for(const p of model)if(!Object.hasOwn(colors,p.kind))throw Error('Missing material '+p.kind);
 const shirt=proof('shirt-05');
 if(hash(upper)!==shirt.mesh||hash(inputs)!==hash(shirt.inputs))throw Error('Changed Fitter 05');
 const sheets=readShirtArt(fitterArt,['body','rear','face']);
 const base={...inputs,coat:shirt.mesh,shirt:shirt.page,cuffs:hash(cuffs),turns:hash(turns),lower:hash(lower),nails:hash(nails)};
 return {model,colors,sheets,views:fit.data.views,upper,lower,cuffs,turns,nails,base};
}

export function fitterHandsFinish(...args){
 fitterFinish(...args);
 fitterDrillFinish(...args);
 fitterLowerFinish(...args);
 fitterHandFinish(...args);
}

export function fitterBands(model){
 // Keep complete materials when they need the coordinates of other
 // vertices (hair tangents and the eyes in particular).
 function band(lo,hi,arm=0){
  const parts=[];
  for(const m of model){
   if(arm&&m.kind!=='hand'&&m.kind!=='fitterNail'&&m.layer!=='coat')continue;
   const faces=m.triangles.filter(t=>t.some(i=>m.vertices[i][1]>=lo)&&t.some(i=>m.vertices[i][1]<=hi)&&
    (!arm||arm*m.vertices[t[0]][0]>0));
   if(!faces.length)continue;
   const full=m.layer==='hair'||m.kind==='roots'||m.kind==='wave'||m.kind==='eye';
   parts.push(full||faces.length===m.triangles.length?m:select(m,faces));
  }
  return parts;
 }
 return {hands:band(545,1040),neck:band(1130,1660),right:band(654,960,1),left:band(654,960,-1)};
}

export function fitterBoxes(views){
 const pick=(view,x,y,w,h)=>[Math.min(view.width-w,Math.max(0,Math.round(x-w/2))),y,w,h];
 const centers={
  'body-1':[111,334],'body-2':[151,332],'body-3':[219,null],'body-4':[294,76],
  'body-5':[null,131],'body-6':[54,244],'rear-1':[440,105],'rear-2':[432,91]
 };
 const hands=[],neck=[];
 for(const [id,pair] of Object.entries(centers)){
  const v=views[id],rear=id.startsWith('rear');
  for(const [j,x] of pair.entries())if(x!==null)hands.push({id,side:j?'left':'right',
   box:rear?pick(v,x,612,175,251):pick(v,x,317,94,132)});
  neck.push({id,box:rear?pick(v,v.center,111,329,227):pick(v,v.center,60,195,131)});
 }
 return {hands,neck};
}

function draw(rig,parts,show,w,h,S,C,inspect){
 const raw=shadeConstruction(parts,show,rig.colors,2*w,2*h,S,C,(...args)=>{
  fitterHandsFinish(...args,rig.sheets,rig.views,true,S,C);
  inspect?.(...args);
 });
 return {w,h,pixels:resolveCoverage(raw,w,h,2)};
}
export function fitterPair(rig,parts,{id,box},inspect){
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
export function fitterTurn(rig,parts,side,angle,inspect){
 const a=angle*Math.PI/180,S=Math.sin(a),C=Math.cos(a);
 const w=side?326:516,h=side?476:328,k=side?1.79:1.57;
 const show=([x,y,z])=>{
  const dx=x-(side?side==='right'?277:-279:0),dz=z-(side?side==='right'?67:52:0);
  return [w+2*k*(dz*S-dx*C),2*k*((side?918:1544)-y),dx*S+dz*C];
 };
 return draw(rig,parts,show,w,h,S,C,inspect);
}
export function fitterManicure(rig,parts,side,inspect){
 const s=side==='right'?1:-1,w=490,h=488,S=.53*s,C=Math.sqrt(1-S*S);
 const show=([x,y,z])=>{
  const dx=x-s*(s===1?259:262),dy=y-(s===1?753:750),dz=z-(s===1?72:60);
  const z0=dx*S+dz*C;
  return [w+7.2*(dz*S-dx*C),h-7.2*(.8*dy+.6*z0),.8*z0-.6*dy];
 };
 return draw(rig,parts,show,w,h,S,C,inspect);
}
