import {joints,depths} from './rook-hand-rest.mjs';
const ramp=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)};
const mix=(a,b,t)=>a+t*(b-a);
function palm(x,y,z,side,K){
 const [cx,cy,cz,roll,tilt,lean,width,depth,length,curl,oppose]=K;
 const root=ramp(42,-4,z);
 const [tx,ty,tz]=joints[0][0];
 // Fade through the thumb web, clear of the index pad.
 const thumb=ramp(-22,-53,x)*ramp(22,61,z)*ramp(-9,-29,y)*ramp(115,103,z);
 const theta=thumb*oppose;
 const line=(x-tx)*Math.cos(theta)+(z-tz)*Math.sin(theta);
 const dist=(z-tz)*Math.cos(theta)-(x-tx)*Math.sin(theta);
 const amt=thumb*.328;
 const long=(tz+dist*Math.cos(amt)-(y-ty)*Math.sin(amt))*length;
 // Gather the splayed fingers gradually beyond the knuckles.
 const gather=(1-thumb)*Math.max(0,z-90)*(.115+.0054*Math.min(48,Math.max(-29,x))-.071*ramp(0,-25,x));
 const a=(tx+line-gather)*mix(width,1.15,root);
 const d=(ty+(y-ty)*Math.cos(amt)+dist*Math.sin(amt)+6*root)*mix(depth,1.23,root);

 // Transport each cross section along the finger arc.
 const from=Math.max(0,long-88)*(1-thumb);
 const bend=from*curl;
 const t=d*Math.cos(bend)+(Math.cos(bend)-1)/curl;
 const along=long-from+(d+1/curl)*Math.sin(bend);
 const phi=roll*(1-.6*root);
 const radial=Math.cos(phi)*t+Math.sin(phi)*a+7*ramp(-10,49,z)*ramp(162,94,z);
 const forward=Math.sin(phi)*t-Math.cos(phi)*a;
 const rise=along*Math.cos(tilt)-forward*Math.sin(tilt);
 const z0=cz+along*Math.sin(tilt)+forward*Math.cos(tilt);
 return [side*(cx+Math.cos(lean)*radial+Math.sin(lean)*rise),cy-Math.cos(lean)*rise+Math.sin(lean)*radial,z0];
}
// Standing wrist centres (mm), orientation (rad), three local scales,
// then bend per mm and thumb opposition. Shared by all fourteen cameras.
const right=[240,878,35,.29,.212,-.146,1.025,1.48,.987,.0031,.287];
const left=[236,880,45,.30,.29,-.166,1.03,1.44,.996,.0028,.291];
function world(d,p,i){
 return d.pos.map((v,k)=>1000*(v+d.basis.reduce((s,a,j)=>s+a[k]*p[i+j]*d.scale[j],0)));
}
function local(d,v,j){
 return d.basis[j].reduce((s,c,k)=>s+(v[k]*.001-d.pos[k])*c,0)/d.scale[j];
}
function underBand(v){
 const [x,y,z]=v;
 const t=y-882-.22*(z-28);
 const u=x-238-.09*t,b=z-28+.205*t;
 const r=Math.hypot(u/25,b/29);
 const w=ramp(36,14,Math.abs(t));
 const s=mix(1,Math.min(1.25,.97/Math.max(.01,r)),w);
 v[0]=x+u*(s-1);
 v[2]=z+b*(s-1);
}
// A continuous hospital band. Its section follows the tilted forearm
// and leaves room for the wrist underneath the rolled edges.
function cuff(d){
 const m=d.obj.m,start=m.e.indexOf(0);
 if(start<=0||!m.e.slice(start).every(v=>v===0))throw Error('Unexpected wrist topology');
 const p=Array.from(m.p.slice(0,start*3)),c=Array.from(m.c.slice(0,start*3));
 const n=Array.from(m.n.slice(0,start*3)),e=Array.from(m.e.slice(0,start));
 for(let i=0;i<p.length;i+=3){
  const v=world(d,p,i);
  underBand(v);
  const t=v[1]-882-.22*(v[2]-28);
  if(t<0){
   v[0]=mix(v[0],238,.23*ramp(0,-12,t));
   v[2]=mix(v[2],28,.23*ramp(0,-12,t));
  }
  for(let j=0;j<3;j++)p[i+j]=local(d,v,j);
 }
 const rings=[[-11,1.025],[-11,1.085],[-10,1.12],[-8,1.12],[-7,1.105],
  [-5,1.105],[4,1.105],[6,1.105],[7,1.12],[9,1.12],[10,1.085],[10,1.025],[-11,1.025]];
 const bands=[.48,.75,.79,.43,.79,.82,.82,.52,.75,.79,.73,.46];
 const steps=96;
 function corner(k,r,tone){
  const angle=2*Math.PI*k/steps,[t,s]=rings[r];
  const z=28-.205*t+29*s*Math.sin(angle);
  const v=[238+.09*t+25*s*Math.cos(angle),882+t+.22*(z-28)-.14*25*s*Math.cos(angle),z];
  for(let j=0;j<3;j++)p.push(local(d,v,j));
  c.push(.98*tone,tone,1.017*tone);
  e.push(0);
 }
 for(let r=0;r<bands.length;r++)for(let k=0;k<steps;k++){
  const tone=r===5&&(k<6||k>90)&&k%3!==0?.29:bands[r];
  for(const [a,b] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]])corner(k+a,r+b,tone);
  for(let i=p.length-18;i<p.length;i+=9){
   const f=cross(p,i),len=Math.hypot(...f);
   for(let j=0;j<3;j++)n.push(...f.map(v=>v/len));
  }
 }
 const panelUV=new Float32Array(p.length);
 panelUV.set(m.panelUV.subarray(0,start*3));
 d.obj.m={...m,p:Float64Array.from(p),n:Float64Array.from(n),c,e,panelUV};
}
function cross(p,i){
 return [0,1,2].map(k=>{
  const a=i+(k+1)%3,b=i+(k+2)%3;
  return (p[a+3]-p[a])*(p[b+6]-p[b])-(p[b+3]-p[b])*(p[a+6]-p[a]);
 });
}

// Preserve the fitted wrist inside the cuff and transform the scanned
// vertices as a continuous hand. Normals are area-weighted at each
// welded vertex. The left hand reverses the triangle winding.
export function hands(draws,source,faces,nails){
 const band=draws.find(d=>d.key.includes('rook1 rolled wrist'));
 const pair=draws.filter(d=>d.key.includes('resting hand neutral rook'));
 if(!band||pair.length!==2||pair[0].pos[0]*pair[1].pos[0]>=0||
    source.length!==6*depths.length||nails.length!==2*depths.length||
    pair.some(d=>d.obj.m.p.length!==faces.length*3))throw Error('Unexpected standing hand geometry');
 cuff(band);
 for(const d of pair){
  const m=d.obj.m,side=Math.sign(d.pos[0]),K=side>0?right:left;
  const p=m.p.slice(),n=m.n.slice(),panelUV=new Float32Array(p.length);
  const ids=faces.map((id,k)=>side===1||k%3===0?id:faces[k+(k%3===1?1:-1)]);
  const normals=new Float64Array(source.length/2);
  for(let i=0;i<ids.length;i++){
   const at=ids[i]*6;
   const x=source[at]*.1,y=depths[ids[i]]*.1,z=source[at+2]*.1;
   const v=palm(x,y,z,side,K);
   const weight=ramp(-32,8,z);
   for(let j=0;j<3;j++){
    const u=local(d,v,j);
    p[i*3+j]=mix(p[i*3+j],u,weight);
   }
   const q=world(d,p,3*i);
   if(side>0){
    underBand(q);
    const tuck=.25*ramp(0,11,q[1]-882-.22*(q[2]-28));
    q[0]=mix(q[0],238,tuck);
    q[2]=mix(q[2],28,tuck);
   }
   else if(z<30){
    const s=ramp(31,-3,z);
    q[0]=mix(q[0],-232+.73*(q[0]+232),s);
    q[2]=mix(q[2],43+.62*(q[2]-43),s);
   }
   for(let j=0;j<3;j++)p[3*i+j]=local(d,q,j);
   // Use the same patch of the forearm in every view and leave the nail visible.
   const nail=nails[2*ids[i]]/255;
   panelUV.set([(415+9*Math.sin(.049*x))/1086,(598+7*Math.sin(.052*z))/1448,.47*(1-.8*nail)],3*i);
  }
  for(let i=0;i<p.length;i+=9){
   const f=cross(p,i);
   for(let k=0;k<3;k++){
    const value=f[k];
    for(let j=0;j<3;j++)normals[3*ids[i/3+j]+k]+=value;
   }
  }
  for(let i=0;i<ids.length;i++){
   const j=3*ids[i],len=Math.hypot(normals[j],normals[j+1],normals[j+2]);
   if(len>0)for(let k=0;k<3;k++)n[3*i+k]=normals[j+k]/len;
  }
  d.obj.m={...m,p,n,swatch:'rear',panelUV};
 }
}

// Intersect a horizontal ray through each hand vertex with the trousers.
// Signed X clearance in mm, sampled at vertices, not a full collision test.
export function clearance(draws){
 const points=d=>{
  const p=d.obj.m.p,out=new Float64Array(p.length);
  for(let i=0;i<p.length;i+=3)out.set(world(d,p,i),i);
  return out;
 };
 const pants=points(draws.find(d=>d.key.includes('trouser seat')));
 const result={};
 for(const d of draws.filter(d=>d.key.includes('resting hand neutral rook'))){
  const side=Math.sign(d.pos[0]),p=points(d),patches=[];
  for(let j=0;j<pants.length;j+=9){
   const a=pants[j+1],b=pants[j+4],c=pants[j+7];
   const l=pants[j+2],m=pants[j+5],n=pants[j+8];
   if(Math.max(a,b,c)<610||Math.min(a,b,c)>1000)continue;
   const det=(b-a)*(n-l)-(c-a)*(m-l);
   if(Math.abs(det)<1e-9)continue;
   patches.push({j,a,b,c,l,m,n,det,y0:Math.min(a,b,c),y1:Math.max(a,b,c),z0:Math.min(l,m,n),z1:Math.max(l,m,n)});
  }
  let gap=Infinity;
  const seen=new Set();
  for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2],key=[x,y,z].join('/');
   if(seen.has(key))continue;
   seen.add(key);
   for(const t of patches){
    if(y<t.y0||y>t.y1||z<t.z0||z>t.z1)continue;
    const {j,a,b,c,l,m,n,det}=t;
    const u=((y-a)*(n-l)-(z-l)*(c-a))/det;
    const v=((b-a)*(z-l)-(m-l)*(y-a))/det;
    if(u>=0&&v>=0&&u+v<=1)gap=Math.min(gap,side*(x-pants[j]*(1-u-v)-pants[j+3]*u-pants[j+6]*v));
   }
  }
  if(!Number.isFinite(gap)||gap<=0)throw Error('Invalid hand clearance '+gap);
  result[side>0?'right':'left']=gap;
 }
 if(Object.keys(result).length!==2)throw Error('Missing standing hand');
 return result;
}
