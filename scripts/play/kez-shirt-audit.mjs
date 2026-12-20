import {crossings} from './cast-crossings.mjs';
import {panelEdges,trimPanel} from './cast-pattern.mjs';
import {roundPart} from './kez-skin.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {canvasColors} from './kez-shirt-pigment.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {project} from './reference-tailor.mjs';

const r=v=>+v.toFixed(3);
const avg=a=>r(a.reduce((t,v)=>t+v,0)/a.length);
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
const clamp=t=>Math.min(1,Math.max(0,t));
const diff=(w,u,v,s,t)=>{
 const x=w[0]+s*u[0]-t*v[0],y=w[1]+s*u[1]-t*v[1],z=w[2]+s*u[2]-t*v[2];
 return x*x+y*y+z*z;
};

// For disjoint triangles the closest pair is on two edges or is a
// vertex and its projection onto the opposite triangle interior.
function segmentPair(a,b,c,d){
 const u=sub(b,a),v=sub(d,c),w=sub(a,c);
 const A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w);
 const det=A*C-B*B;
 let s=det>1e-12?clamp((B*E-C*D)/det):0;
 const t=C?clamp((B*s+E)/C):0;
 s=A?clamp((B*t-D)/A):0;
 return diff(w,u,v,s,t);
}
function normalFoot(p,[a,b,c]){
 const u=sub(b,a),v=sub(c,a),w=sub(a,p);
 const A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w);
 const det=A*C-B*B;
 if(det<=1e-12)return Infinity;
 const s=(B*E-C*D)/det,t=(B*D-A*E)/det;
 return s>=0&&t>=0&&s+t<=1?diff(w,u,v,s,-t):Infinity;
}
export function distanceSquared(a,b){
 let min=Infinity;
 for(let i=0;i<3;i++){
  min=Math.min(min,normalFoot(a[i],b),normalFoot(b[i],a));
  for(let j=0;j<3;j++)min=Math.min(min,segmentPair(a[i],a[(i+1)%3],b[j],b[(j+1)%3]));
 }
 return min;
}
function clearance(skin,parts){
 const cells=new Map();
 function visit(tri,gap,fn){
  const span=k=>[Math.floor((Math.min(...tri.map(p=>p[k]))-gap)/13),
                 Math.floor((Math.max(...tri.map(p=>p[k]))+gap)/13)];
  const [a,b]=span(0),[c,d]=span(1),[e,f]=span(2);
  for(let x=a;x<=b;x++)for(let y=c;y<=d;y++)for(let z=e;z<=f;z++)
   fn(x+256*y+65536*z);
 }
 for(const m of skin)for(const t of m.triangles){
  const p=t.map(i=>m.vertices[i]);
  if(!p.some(q=>q[1]>800&&q[1]<1510))continue;
  const item={p,seen:0};
  visit(p,0,k=>{if(!cells.has(k))cells.set(k,[]);cells.get(k).push(item)});
 }
 const result={};
 let sequence=0;
 for(const [id,m] of parts.entries()){
  for(const t of m.triangles){
   const p=t.map(i=>m.vertices[i]);
   const group=p[0][1]>1340?'shoulders':p[0][1]<935&&Math.abs(p[0][0])>190?'cuffs':'other';
   const entry=result[group]??={d2:64};
   sequence++;
   visit(p,Math.sqrt(entry.d2),k=>{
    for(const item of cells.get(k)||[]){
     if(item.seen===sequence)continue;
     item.seen=sequence;
     const d2=distanceSquared(item.p,p);
     if(d2<entry.d2)Object.assign(entry,{d2,part:id,name:m.name,triangle:t});
    }
   });
  }
 }
 for(const entry of Object.values(result)){
  entry.mm=r(Math.sqrt(entry.d2));
  entry.capped=entry.d2===64;
  delete entry.d2;
 }
 return result;
}

// Both possible neck halves use the identical rounded 1464 mm cut.
export function shirtSkin(fit,head){
 const {vertices,triangles,kind}=fit.skin;
 return [roundPart(trimPanel({vertices,triangles,kind},(_,y)=>1464-y)),head[0]];
}

export function checkShirt(skin,parts){
 const vertices=[],triangles=[],group=[];
 for(const [i,m] of [...skin,...parts].entries()){
  const start=vertices.length;
  for(const p of m.vertices){vertices.push(p);group.push(i-skin.length)}
  for(const abc of m.triangles)triangles.push(abc.map(k=>k+start));
 }
 const collisions={skin:0,self:0,betweenPieces:0};
 const joins={stitchOrWelt:0,metal:0,cloth:0};
 const test=crossings({vertices,triangles},({lo,hi})=>hi[1]>=815&&lo[1]<=1505,
  (a,b)=>group[a.t[0]]>=0||group[b.t[0]]>=0,(a,b)=>{
   const i=group[a.t[0]],j=group[b.t[0]];
   collisions[Math.min(i,j)<0?'skin':i===j?'self':'betweenPieces']++;
   if(i>=0&&j>=0&&i!==j){
    const kinds=[parts[i].kind,parts[j].kind];
    joins[kinds.some(k=>k==='thread'||k==='welt')?'stitchOrWelt':kinds.includes('brass')?'metal':'cloth']++;
   }
  });
 const loops=panelEdges(parts[0]).map(line=>{
  const ys=line.map(p=>p[1]);
  return {count:line.length,low:Math.min(...ys),high:Math.max(...ys)};
 });
 return {pieces:parts.length,triangles:parts.reduce((n,m)=>n+m.triangles.length,0),
  testedTriangles:test.count,loops,collisions,joins,clearance:clearance(skin,parts)};
}

export function coverage(skin,parts){
 // Exclude the open neck, hem and the ends of the sleeves. Look for
 // uncovered skin on the core garment, including the inner arm.
 const leaks=[];
 for(let angle=0;angle<360;angle+=15){
  const s=Math.sin(angle*Math.PI/180),c=Math.cos(angle*Math.PI/180);
  const show=([x,y,z])=>[270+.78*(z*s-x*c),.78*(1510-y),x*s+z*c];
  let count=0;
  shadeConstruction([skin,...parts],show,{...canvasColors,body:'#5892ce'},540,560,s,c,(_,pix,ids,xyz,depth)=>{
   for(let i=0;i<ids.length;i++)if(depth[i]&&ids[i]===0){
    const x=Math.abs(xyz[i*3]),y=xyz[i*3+1];
    if(y>(x>195?860:897)&&y<(x>93?1415:1320))count++;
   }
  });
  leaks.push(count);
 }
 return leaks;
}

export function boundaries(v,contours,pixels,w,scale,top){
 const rows=[],signed=[],region=v.name.startsWith('body')?[162,351]:[310,653];
 for(let y=region[0];y<region[1];y++){
  const spans=intervals(contours,y+.5);
  if(!spans.length)throw Error('Missing contour in '+v.name);
  const base=Math.floor((y+.5-top)*scale)*w;
  let left=0,right=w-1;
  while(left<w&&!pixels[4*(base+left)+3])left++;
  while(right>=0&&!pixels[4*(base+right)+3])right--;
  if(right<left)throw Error('Missing shirt row in '+v.name);
  const a=left/scale-spans[0][0],b=(right+1)/scale-spans.at(-1)[1];
  rows.push(Math.abs(a),Math.abs(b));signed.push(.5*(a+b));
 }
 return {rows:region,samples:rows.length,mean:avg(rows),max:r(Math.max(...rows)),centre:avg(signed)};
}
export function frontStuds(v,parts){
 const picks=[[251,205],[251,241],[250,278],[249,315],[249,350]];
 return parts.filter(p=>p.name.startsWith('Front snap')).map((m,i)=>{
  const tip=m.vertices.slice(-16);
  const point=project(v,[0,1,2].map(k=>avg(tip.map(p=>p[k]))));
  return {mark:picks[i],projected:point.map(r),distance:r(Math.hypot(...sub([...point,0],[...picks[i],0])))};
 });
}
