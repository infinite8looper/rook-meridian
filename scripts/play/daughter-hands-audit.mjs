import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {crossings} from './cast-crossings.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {daughterReport} from './daughter-shirt-audit.mjs';
import {lowerAudit} from './daughter-lower-audit.mjs';
import {daughterNails} from './daughter-nails.mjs';
import {daughterHandMaps} from './daughter-hands-pigment.mjs';
import {palmField} from './daughter-palm.mjs';
import {handCards} from './daughter-hands-render.mjs';
import {coatCuff} from './daughter-coat.mjs';

const round=n=>+n.toFixed(3),mm=n=>round(n*1342/1743);
const mean=a=>a.length?round(a.reduce((s,x)=>s+x,0)/a.length):null;
function checkPlates({skin,upper,lower},nails){
 const meshes=[skin,...upper,...lower,...nails],start=meshes.length-nails.length;
 const vertices=[],triangles=[],owners=[];
 const ys=nails.flatMap(m=>m.vertices.map(p=>p[1]));
 const lo=Math.min(...ys),hi=Math.max(...ys);
 for(const [j,m] of meshes.entries()){
  const offset=vertices.length;
  for(const p of m.vertices){vertices.push(p);owners.push(j)}
  for(const t of m.triangles)if(t.some(i=>m.vertices[i][1]>=lo)&&t.some(i=>m.vertices[i][1]<=hi)){
   triangles.push(t.map(i=>i+offset));
  }
 }
 const owner=t=>owners[t.t[0]];
 const cuts={skin:0,clothes:0,otherNail:0,self:0};
 crossings({vertices,triangles},()=>true,(p,q)=>Math.max(owner(p),owner(q))>=start,(p,q)=>{
  const a=Math.min(owner(p),owner(q)),b=Math.max(owner(p),owner(q));
  cuts[!a?'skin':a<start?'clothes':a===b?'self':'otherNail']++;
 });
 if(Object.values(cuts).some(Boolean))throw Error('Check nail contact');
 const plates=nails.map(m=>{
  const edges=panelEdges(m).map(t=>t.length);
  if(edges.length!==1||m.lift[0]<=0||m.vertices.some(p=>!p.every(Number.isFinite)))throw Error('Invalid plate '+m.name);
  return {finger:m.name,widthMm:mm(m.frame.width),lengthMm:mm(m.frame.length),liftMm:m.lift.map(mm),
   vertices:m.vertices.length,faces:m.triangles.length,edges};
 });
 return {cuts,plates,mesh:digest(JSON.stringify(nails))};
}
function occlusion({sets,at,samples}){
 const info={samples};
 for(const [j,{points}] of sets.entries()){
  const band=fn=>{
   const values=points.filter(fn).map(p=>at(...p));
   return {count:values.length,mean:mean(values),peak:round(Math.max(...values))};
  };
  info[j?'left':'right']={
   fingers:band(([,y])=>y>=677&&y<740),
   palm:band(([,y])=>y>=740&&y<778),
   cuff:band(([x,y,z])=>Math.abs(y-coatCuff(x,z))<6)
  };
 }
 return info;
}
function digitErrors({skin,data,views},{side,view}){
 const marked=data.detections[view].hands[side];
 const all=[],byDigit={};
 for(const [i,key] of ['thumb','index','middle','ring','pinky'].entries()){
  const errors=[];
  for(const [k,p] of skin.digits[side+'-'+key].entries()){
   const point=marked[4*i+1+k];
   if(!point)continue;
   const [u,v]=project(views[view],p);
   errors.push(Math.hypot(point[0]-u,point[1]-v));
  }
  all.push(...errors);
  byDigit[key]=mean(errors);
 }
 return {marks:all.length,meanPx:mean(all),byDigit};
}
export function handAudit(donor,portrait,standing,shirt,lower){
 const prior=daughterReport('lower-06'),fit=lowerAudit(donor,portrait,standing,shirt);
 const {skin,report:base,views}=fit;
 if(digest(readFileSync(join(lower,'index.html')))!==prior.page||
    ['upper','lower','shape'].some(key=>base[key]!==prior[key]))throw Error('Expected the original 06 fit');
 const pigment=daughterHandMaps(),nails=daughterNails(skin),field=palmField(skin,fit.upper,fit.lower);
 const report={actor:base.actor,revision:7,source:base.source,stance:base.stance,shirt:base.shirt,jeans:prior.page,
  shape:base.shape,upper:base.upper,lower:base.lower,...checkPlates(fit,nails),occlusion:occlusion(field),
  swatches:Object.fromEntries(Object.entries(pigment).map(([name,m])=>[name,{rect:m.rect,samples:m.count,rgb:m.base.map(round)}])),
  views:{},details:{}};
 for(const card of handCards){
  const v=views[card.view];
  if(JSON.stringify(v.camera)!==JSON.stringify(prior.views[card.view].camera))throw Error('Camera drift');
  const k=v.height/724;
  const [x,y,w,h]=[card.x,card.y,76*k,102*k];
  if(x<v.cell[0]||x+w>v.cell[0]+v.width||y<v.cell[1]||y+h>v.cell[1]+v.height)throw Error('Crop outside '+card.id);
  report.views[card.id]={camera:v.camera,rectangle:[x,y,w,h],...digitErrors(fit,card)};
 }
 if(digest(JSON.stringify([skin.vertices,skin.triangles]))!==prior.shape)throw Error('04 surface changed');
 return {...fit,report,nails,pigment,field};
}
