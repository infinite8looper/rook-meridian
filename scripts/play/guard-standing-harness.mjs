// Smooth the path of the 05 tapes through the shoulder break. Sample
// both sides of the web crest in the original jacket height field.
// Leave the waist and the buried termination faces in their seats.
import {depthField} from './cast-strands.mjs';

export function guardRefit(parts){
 const jacket=parts.find(m=>m.name==='Guard · tactical jacket');
 const above=depthField({triangles:jacket.triangles,vertices:jacket.vertices.map(([x,y,z])=>[x,z,y])});
 const {min,max,abs,exp}=Math;
 const bell=t=>exp(-t*t);
 const smooth=(l,h,x)=>{const t=min(1,max(0,(x-l)/(h-l)));return t*t*(3-2*t)};
 function contour([x,y,z]){
  if(y<1395||z<-109||z>94)return [x,y,z];
  const a=abs(x),s=Math.sign(x);
  const front=smooth(27,80,z),rear=smooth(-60,-96,z);
  const bias=smooth(1395,1418,y)*smooth(94,78,z)*smooth(-109,-92,z);
  const apex=above(x,z);
  if(!Number.isFinite(apex))return [x,y,z];
  let rise=0,n=0;
  for(let k=-4;k<=4;k++)for(let j=-1;j<=1;j++){
   const dz=k*4.1,dx=s*j*4.3;
   const h=above(x+dx,z+dz);
   if(!Number.isFinite(h)||abs(h-apex)>39)continue;
   const w=bell(dz/13)*bell(dx/5.2);
   rise+=w*(h-apex);n+=w;
  }
  const dy=bias*max(-2.13,min(1.82,rise/n-.085));
  const shoulder=bell((a-117)/26)*bell((z-34)/34);
  const lip=smooth(64,83,z)*smooth(95,86,z)*smooth(1421,1403,y);
  const edges=max(0,abs(a-105)-11);
  return [x+s*(1.56*shoulder+front*bias*.72),
   y+dy+.09*lip*edges**2,z+.74*bias*(front-rear)-.057*lip*edges**2].map(v=>+v.toFixed(3));
 }
 // Follow the rise of the collar under the teeth rather than the
 // slope of the jacket underneath it. Keep a thin raised tape and
 // both rounded binding edges overlapping the folded stand.
 const field=name=>depthField(parts.find(m=>m.name===name));
 const stand=field('Stand collar'),tape=field('Centre zip placket');
 function seat([x,y,z]){
  if(y<=1417)return [x,y,z];
  const row=max(1422,min(y,1462));
  const dz=stand(0,row)+.96-tape(0,row);
  return [x,y,+(z+min(0,dz)*smooth(1417,1423,y)).toFixed(3)];
 }
 return parts.map(m=>{
  if(m.layer==='coat'&&/^(Centre zip placket|Zip |Zipper tape|Pull|Slider)/.test(m.name)&&m.vertices.some(p=>p[1]>1417))
   return {...m,earlier:m.vertices,vertices:m.vertices.map(seat)};
  if(m.layer!=='coat'||!/^(Left|Right) (harness|web |anchor |strap welt |keeper)/.test(m.name))return m;
  const vertices=m.vertices.map(contour);
  if(!vertices.some((p,i)=>p.some((q,j)=>q!==m.vertices[i][j])))return m;
  return {...m,vertices,earlier:m.vertices};
 });
}
