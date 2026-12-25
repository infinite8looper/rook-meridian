// Contact shadow in metre coordinates. Project the posed hands and
// sleeves against each receiver plane from a hemisphere of directions.
import {motorDepth} from './motor-depth.mjs';

const {min,max,cos,sin}=Math;
const layers=new WeakMap();
function makeLayer(w,h,density){
 const field={w,h,density,world:true,pixels:new Uint8Array(w*h)};
 const sum=new Float32Array(w*h),depth=sum.slice(),soft=sum.slice();
 return {field,sum,depth,soft};
}

function lowTriangles(actor,{mesh:{castIndex:idx,p}}){
 const X=[],Z=[],gap=[],faces=[],ids=new Map(),c=cos(actor.yaw),s=sin(actor.yaw);
 function vertex(i){
  if(ids.has(i))return ids.get(i);
  const j=3*i,k=X.length;
  X.push(actor.pos[0]+c*p[j]+s*p[j+2]);
  Z.push(actor.pos[2]+c*p[j+2]-s*p[j]);
  gap.push(actor.pos[1]+p[j+1]);
  ids.set(i,k);
  return k;
 }
 for(let j=0;j<idx.length;j+=3){
  const a=idx[j],b=idx[j+1],d=idx[j+2];
  const y=p[3*a+1];
  if(y>1.18||y<.94)continue;
  faces.push(vertex(a),vertex(b),vertex(d));
 }
 return {faces,X,Z,gap};
}

function expose({field,sum,depth,soft},x0,z0,level,parts){
 const {w,h,pixels,density}=field;
 field.x0=x0;field.z0=z0;
 const x=[],z=[],y=[],faces=[];
 for(const part of parts){
  const base=x.length;
  for(let j=0;j<part.X.length;j++){
   x.push((part.X[j]-x0)*density-.5);z.push((part.Z[j]-z0)*density-.5);
   y.push(level-part.gap[j]);
  }
  for(const i of part.faces)faces.push(i+base);
 }
 const u=new Float32Array(x.length),v=u.slice();
 const count=23;
 sum.fill(0);
 for(let k=0;k<count;k++){
  const a=2.39996323*k,r=1.56*Math.sqrt(k/count);
  const dx=cos(a)*r*density,dz=sin(a)*r*density;
  for(let i=0;i<x.length;i++){
   u[i]=x[i]+dx*y[i];v[i]=z[i]+dz*y[i];
  }
  motorDepth(null,faces,w,u,v,y,depth);
  for(let j=0;j<depth.length;j++){
   if(depth[j]>-.16)sum[j]+=1/(1+max(0,-depth[j])*13);
  }
 }
 // Short separable reconstruction, with a narrow contact core.
 for(let j=0;j<sum.length;j++)soft[j]=.5*sum[j]+.25*((sum[j-1]||0)+(sum[j+1]||0));
 for(let j=0;j<sum.length;j++){
  const t=(.5*soft[j]+.25*((soft[j-w]||0)+(soft[j+w]||0)))/count;
  pixels[j]=Math.round(255*(1-.91*t));
 }
 return field;
}
export function contactLight(room,actors,faces){
 const {handLight:old,tag}=room;
 if(!old)return;
 const parts=room.cast.filter(a=>a.restHands).map(a=>lowTriangles(a,actors[a.role]));
 if(!layers.has(old))layers.set(old,[makeLayer(440,1180,500),makeLayer(300,480,1200)]);
 const [bench,plate]=layers.get(old);
 expose(bench,old.x0,old.z0,.9785,parts);
 expose(plate,tag[0]-.125,tag[2]-.125,tag[1]+.0088,parts);
 // The rectified key texture already contains the apron light.
 // Retain the moving occlusion while reducing the second exposure
 // from the work lamps over the top of the plate.
 // The swivel and loop extend beyond the right rail. They still
 // need the full practical light to read against the dark worktop.
 if(faces.some(d=>d.deckLight===old&&d.obj?.m?.surfaceAtlas==='art/hearth-handover.webp')){
  const {pixels,w,h,density}=plate.field;
  for(let row=0;row<h;row++){
   const z=(row+.5)/density-.125;
   const t=min(1,max(0,(z-.048)/.03));
   const gain=.58+.42*t*t*(3-2*t);
   for(let i=row*w;i<(row+1)*w;i++)pixels[i]=Math.round(pixels[i]*gain);
  }
 }
 for(const draw of faces)if(draw.deckLight===old){
  draw.deckLight=draw.mode===0?plate.field:bench.field;
 }
}
