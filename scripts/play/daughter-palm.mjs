import {sub,dot,unit,cross} from './daughter-nails.mjs';

// A static, world-space occlusion field. Measure the fraction of the
// outward hemisphere blocked by the actual fingers, cuff, coat and
// denim. Integrate at the 04 vertices and interpolate without moving
// the surface. Trim outside the wrist inspection area before drawing.
const samples=42,w=316,size=w*w;
function normals(hand){
 const n=hand.vertices.map(()=>[0,0,0]);
 for(const t of hand.triangles){
  const [a,b,c]=t.map(i=>hand.vertices[i]);
  const v=cross(sub(b,a),sub(c,a));
  for(const i of t)for(let k=0;k<3;k++)n[i][k]+=v[k];
 }
 return n.map(unit);
}
function patch(meshes,side){
 const hand={vertices:[],triangles:[]};
 const points=[],faces=[];
 for(const [j,m] of meshes.entries()){
  const map=new Map();
  for(const tri of m.triangles){
   if(!tri.some(i=>{
    const [x,y,z]=m.vertices[i];
    return side*x>92&&y>614&&y<879&&z> -43;
   }))continue;
   if(!j&&!tri.every(i=>m.areas[i].endsWith('arm')))continue;
   const local=tri.map(i=>{
    if(!map.has(i))map.set(i,points.push(m.vertices[i])-1);
    return map.get(i);
   });
   faces.push(local);
  }
  if(!j){
   hand.vertices=points.slice();
   hand.triangles=faces.slice();
  }
 }
 const n=normals(hand),m=hand.vertices.length;
 const weight=new Float64Array(m),sum=new Float64Array(m);
 const origin=[side*198,748,67],centred=points.map(p=>sub(p,origin));
 const depth=new Float32Array(size);
 for(let j=0;j<samples;j++){
  const a=2.399963229728653*j,h=1-(j+.5)*2/samples,r=Math.sqrt(1-h*h);
  const d=[r*Math.cos(a),h,r*Math.sin(a)],u=unit(cross(d,[0,1,0])),v=cross(u,d);
  const p=centred.map(q=>[w/2+dot(q,u)*1.31,w/2+dot(q,v)*1.31,dot(q,d)]);
  depth.fill(-1e4);
  for(const [A,B,C] of faces){
   const [x,y,z]=p[A],[x1,y1,z1]=p[B],[x2,y2,z2]=p[C];
   const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-dy*ex;
   if(Math.abs(det)<1e-9)continue;
   const x0=Math.max(0,Math.ceil(Math.min(x,x1,x2))),x3=Math.min(w-1,Math.floor(Math.max(x,x1,x2)));
   for(let b=Math.max(0,Math.ceil(Math.min(y,y1,y2)));b<=Math.min(w-1,Math.max(y,y1,y2));b++){
    for(let a=x0;a<=x3;a++){
     const f=((a-x)*ey-(b-y)*ex)/det,g=((b-y)*dx-(a-x)*dy)/det;
     if(f<0||g<0||f+g>1)continue;
     const k=b*w+a;
     depth[k]=Math.max(depth[k],z+f*(z1-z)+g*(z2-z));
    }
   }
  }
  for(let i=0;i<m;i++){
   const light=dot(n[i],d);
   if(light<=0)continue;
   const [x,y,z]=p[i];
   if(x<0||y<0||x>w-1||y>w-1)continue;
   const k=Math.round(y)*w+Math.round(x);
   const dz=depth[k]-z;
   weight[i]+=light;
   if(dz>1.25)sum[i]+=light*Math.min(1,(dz-1.25)*.71)/(1+(dz/53)**2);
  }
 }
 const occ=Array.from(sum,(s,i)=>s/(weight[i]||1));
 return {points:hand.vertices,occ};
}

export function palmField(skin,upper,lower){
 const sets=[1,-1].map(s=>patch([skin,...upper,...lower.filter(m=>m.layer==='jeans')],s));
 const nx=70,ny=114,nz=76,cells=nx*ny*nz;
 const bins=sets.map(({points,occ})=>{
  const weight=new Float32Array(cells),sum=new Float32Array(cells);
  for(const [i,[x,y,z]] of points.entries()){
   const X=(Math.abs(x)-125)*.5,Y=(y-648)*.5,Z=z*.5;
   for(let l=Math.floor(Z)-1;l<=Z+2;l++)for(let k=Math.floor(Y)-1;k<=Y+2;k++)for(let j=Math.floor(X)-1;j<=X+2;j++){
    if(j<0||k<0||l<0||j>=nx||k>=ny||l>=nz)continue;
    const p=j+nx*(k+ny*l),w=Math.exp(-.76*((j-X)**2+(k-Y)**2+(l-Z)**2));
    weight[p]+=w;sum[p]+=w*occ[i];
   }
  }
  return sum.map((n,i)=>n/(weight[i]||1));
 });
 function at(x,y,z){
  const field=bins[x>0?0:1];
  const X=(Math.abs(x)-125)*.5,Y=(y-648)*.5,Z=z*.5;
  if(X<0||X>=nx-1||Y<0||Y>=ny-1||Z<0||Z>=nz-1)return 0;
  const j=Math.floor(X),k=Math.floor(Y),l=Math.floor(Z),i=j+nx*(k+ny*l);
  const a=X-j,b=Y-k,c=Z-l;
  const line=p=>field[p]*(1-a)+field[p+1]*a;
  const plane=p=>line(p)*(1-b)+line(p+nx)*b;
  return plane(i)*(1-c)+plane(i+nx*ny)*c;
 }
 return {at,sets,bins,samples};
}
