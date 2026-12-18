// Neutral Rook only. One symmetric displacement field and one fixed atlas.
// Keep the mouth interior, hair, eye materials and the rig independent.
import {paintSkin,swatches} from './rook-portrait.mjs';
import {transformSurface} from './studio-volume.mjs';
const mix=(a,b,t)=>a+(b-a)*t;
function fade(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
function curve(v,c,s){return Math.exp(-(((v-c)/s)**2))}
function sculpt(head){
 const m=head.obj.m,end=m.headFaces.length*3;
 const skin={...head,obj:{m:{p:m.p.slice(0,end),n:m.n.slice(0,end)}}};
 transformSurface([skin],(xx,y,zz,q)=>{
  // Undo the standing rig translation before reflecting about the midline.
  const x=xx+5,z=zz-16,u=Math.abs(x);
  const front=fade(45,85,z);
  const jaw=fade(1489,1499,y)*fade(1519,1504,y)*curve(u,28,16)*fade(63,84,z)*fade(0,14,u);
  const tip=front*fade(37,16,u);
  const lip=curve(y,1532,4.5)*2.25-curve(y,1526,3.6)*1.65;
  // Soften the step below the lower lip without collapsing the fold.
  const blend=curve(y,1515,5.6)*fade(97,107,z)*.46;
  const cleft=blend*(109.2-z)+curve(y,1510,5)*1.42-curve(y,1507,2.8)*.76;
  const chin=curve(y,1494,10);
  const angle=curve(u,63,15)*curve(y,1514,14)*fade(0,32,z);
  const cheek=curve(y,1546,23)*fade(43,74,u)*fade(68,37,z)*fade(-10,15,z);
  const throat=curve(y,1480,24)*fade(31,60,u)*fade(98,51,z);
  q[0]=xx+Math.sign(x)*(-jaw*.55+throat*5.4-cheek*5.45);
  q[1]=y+angle*1.75-chin*curve(u,45,21)*1.2+curve(y,1488,4.5)*tip*.67;
  q[2]=zz+tip*(lip+cleft-1.3*chin)-jaw*.32+curve(y,1477,14)*fade(44,20,u)*fade(20,36,z);
 });
 const p=m.p.slice(),n=m.n.slice();
 p.set(skin.obj.m.p);n.set(skin.obj.m.n);
 const stats=checkJaw(m.p,p,end);
 head.obj.m={...m,p,n};
 return stats;
}

export function checkJaw(before,after,end){
 const normal=(p,i)=>{
  const a=p[i+3]-p[i],b=p[i+4]-p[i+1],c=p[i+5]-p[i+2];
  const d=p[i+6]-p[i],e=p[i+7]-p[i+1],f=p[i+8]-p[i+2];
  return [b*f-c*e,c*d-a*f,a*e-b*d];
 };
 let minAreaRatio=Infinity,minCosine=1;
 for(let i=0;i<end;i+=9){
  const a=normal(before,i),b=normal(after,i),l=Math.hypot(...a),r=Math.hypot(...b);
  const cosine=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(l*r);
  if(!(cosine>0&&r/l>=.5))throw Error('Folded or compressed facial triangle '+i/9);
  minAreaRatio=Math.min(minAreaRatio,r/l);
  minCosine=Math.min(minCosine,cosine);
 }
 return {triangles:end/9,minAreaRatio,minCosine};
}

// Project the fitted surface into the five approved facial swatches once.
// Front for the mouth, obliques through the corners, profiles down the jaw.
// The runtime camera never selects a texture.
function pigment(face,cameras){
 const sample=swatches(face);
 const views=cameras.map(([yaw,cx,cy,field],i)=>{
  const r=yaw*Math.PI/180,s=Math.sin(r),c=Math.cos(r),k=512/(1000*field);
  return (x,y,z,rgb)=>{
   x-=5;z+=16;
   const d=1-(x*s+z*c)/8000;
   const u=256+(cx-256-k*(x*c-z*s))/d,v=256+k*(cy*1000-y)/d;
   sample(i%3*512,i>=3?512:0,u,v,rgb);
  }
 });
 const f=[],mid=[],side=[];
 return (x,y,z,data,i)=>{
  const u=Math.abs(x),theta=Math.atan2(u,z)*180/Math.PI;
  const w=fade(1485,1494,y)*fade(1565,1547,y)*fade(3,27,z);
  if(!w)return;
  views[0](x,y,z,f);views[x>0?1:5](x,y,z,mid);views[x>0?2:4](x,y,z,side);
  const neck=fade(1507,1493,y)*fade(96,66,z)*fade(14,30,u);
  const a=fade(20,44,theta),b=Math.max(fade(39,62,theta),neck);
  for(let c=0;c<3;c++){
   const rgb=mix(mix(f[c],mid[c],a),side[c],b);
   data[i+c]=mix(data[i+c],rgb,w);
  }
 };
}

export function fitJaw(head,surface,face,cameras){
 if(!head.key.includes('arrival head rook')||!head.scale.every(s=>s===.836)||
    !head.basis.every((axis,i)=>axis.every((v,j)=>v===Number(i===j)))||
    !head.pos.every((v,i)=>v===[-.005,1.484,.016][i])||!head.obj.m.headFaces.length||
    head.obj.m.headFaces.length%3||face.w!==1536||face.h!==1024||
    ![0,35,90,180,-90,-35].every((a,i)=>cameras[i]?.[0]===a))
  throw Error('Expected Rook in the registered portrait rig');
 const stats=sculpt(head);
 paintSkin(head,surface,3,1484,1566,pigment(face,cameras));
 return stats;
}
