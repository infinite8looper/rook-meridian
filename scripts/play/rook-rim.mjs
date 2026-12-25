// Neutral Rook. Extend the paired skin through the ear attachment, then
// sweep the two sides of the haircut independently over that common shape.
import {checkJaw} from './rook-jaw.mjs';
import {settleEars} from './rook-balance.mjs';
import {transformSurface} from './studio-volume.mjs';
import {verifyLocks} from './rook-fringe.mjs';
import {portraitSwatches,paintSkin} from './rook-portrait.mjs';
const fade=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+t*(b-a);
const bell=(x,width)=>Math.exp(-((x/width)**2));

// Round the free lobe under the outer rim without pushing its tip forward.
function sculptRim(head,donor){
 const before=head.obj.m;
 settleEars(head,donor);
 const m=head.obj.m,end=m.headFaces.length*3;
 const skin={...head,obj:{m:{p:m.p.slice(0,end),n:m.n.slice(0,end)}}};
 transformSurface([skin],(xx,y,zz,q)=>{
  const x=xx+5,z=zz-16,u=Math.abs(x);
  const ear=fade(65,74,u)*fade(-55,-25,z)*fade(25,5,z)*fade(1534,1554,y)*fade(1622,1595,y);
  const lower=fade(1582,1556,y);
  const lobe=bell(u-78,8)*bell(z+4,14);
  q[0]=xx+Math.sign(x)*ear*(3.45*bell(y-1569,16)-2.7*lower);
  q[1]=y+ear*lower*(-1.4-2.15*lobe+1.95*fade(82,88,u));
  q[2]=zz+ear*(z*.035-1.05);
 });
 const p=m.p.slice(),n=m.n.slice();
 p.set(skin.obj.m.p);n.set(skin.obj.m.n);
 head.obj.m={...m,p,n};
 return checkJaw(before.p,p,end);
}

function sweepRim(head){
 const m=head.obj.m,base=3*(m.e.findLastIndex(v=>v!==-10)+1);
 const lock={...head,obj:{m:{p:m.p.slice(base),n:m.n.slice(base)}}};
 transformSurface([lock],(x,y,z,q)=>{
  const u=Math.abs(x+5),height=fade(1520,1570,y)*fade(1640,1596,y);
  const w=height*fade(55,91,u)*fade(-25,14,z)*fade(57,28,z);
  const drop=fade(65,99,u)*fade(-56,-21,z)*fade(45,10,z);
  const gain=fade(96,112,u)*bell(y-1621,12)*fade(-31,10,z);
  const back=fade(80,105,u)*fade(32,-8,z);
  q[0]=x+(x>0?2.3*gain:-.44*gain)-back*(x>0?.45*bell(y-1591,14):1.4*bell(y-1617,10));
  q[1]=y+w*(1.5+6.5*fade(8,30,z))*fade(112,96,u)-2.7*drop*bell(y-1594,16)*fade(94,111,u);
  q[2]=z-w;
 });
 const p=m.p.slice(),n=m.n.slice();
 p.set(lock.obj.m.p,base);n.set(lock.obj.m.n,base);
 verifyLocks(m.p,p,base);
 head.obj.m={...m,p,n};
}

// Use the appropriate side portrait through the bowl and sideburn.
// Wrap the oblique swatch onto the forward surface of the helix.
function rimTone(head,surface,face,cameras){
 const m=head.obj.m,{panelUV:uv,p}=m;
 const views=portraitSwatches(face,cameras);
 const front=[],quarter=[],profile=[];
 const weight=(x,y,z)=>fade(61,72,Math.abs(x))*fade(-51,-29,z)*fade(40,17,z)*fade(1535,1550,y)*fade(1625,1602,y);
 paintSkin(head,surface,-51,1535,1625,(x,y,z,data,i)=>{
  const w=weight(x,y,z);if(!w)return;
  views[0](x,y,z,front);views[x>0?1:5](x,y,z,quarter);views[x>0?2:4](x,y,z,profile);
  const side=fade(66,82,Math.abs(x))*fade(-28,-11,z)*fade(17,2,z),oblique=fade(89,74,Math.abs(x));
  for(let c=0;c<3;c++){
   const rgb=mix(profile[c],mix(quarter[c],front[c],.24*oblique),side*.48);
   data[i+c]=mix(data[i+c],rgb,w);
  }
 });
 for(let i=0;i<m.headFaces.length*3;i+=3){
  if(Math.floor(uv[i+1]*surface.h)<2048)continue;
  const w=weight(836*p[i],1484+836*p[i+1],836*p[i+2]);
  uv[i+2]=mix(uv[i+2],.965,w);
 }
}

// The swept locks have isolated islands from dressFringe. Soften the
// reflected streak under the part. Interpolate the attenuation across each
// triangle to give shared vertices exactly the same value on both islands.
function undercut(head,surface){
 const {w,h,pixels}=surface,{p,panelUV:uv,fineLocks}=head.obj.m;
 const amount=i=>{
  const x=836*p[i],y=1484+836*p[i+1],z=16+836*p[i+2];
  return fade(75,103,Math.abs(x))*fade(1565,1597,y)*fade(1628,1607,y)*fade(-27,7,z)*fade(60,28,z);
 };
 for(let i=3*fineLocks;i<p.length;i+=9){
  const a=amount(i),b=amount(i+3),c=amount(i+6);
  if(!(a||b||c))continue;
  const u=uv[i]*w-.5,v=uv[i+1]*h-.5;
  const du=uv[i+3]*w-.5-u,dv=uv[i+4]*h-.5-v;
  const eu=uv[i+6]*w-.5-u,ev=uv[i+7]*h-.5-v;
  const area=du*ev-dv*eu;
  const left=Math.round(u+Math.min(0,du,eu)),right=Math.round(u+Math.max(0,du,eu));
  const top=Math.round(v+Math.min(0,dv,ev)),end=Math.round(v+Math.max(0,dv,ev));
  if(!(left>=0&&top>=2048&&right<w&&end<h&&Math.abs(area)>.5))
   throw Error('Invalid swept hair island');
  for(let y=top;y<=end;y++)for(let x=left;x<=right;x++){
   const s=((x-u)*ev-(y-v)*eu)/area,t=((y-v)*du-(x-u)*dv)/area;
   const weight=Math.max(0,Math.min(1,a+s*(b-a)+t*(c-a)));
   const at=4*(y*w+x);
   for(let j=0;j<3;j++)pixels[at+j]*=1-.28*weight;
  }
 }
}

export function fitRim(head,surface,face,cameras,donor){
 const m=head.obj.m,base=m.e.findLastIndex(v=>v!==-10)+1;
 if(!head.key.includes('arrival head rook')||!head.scale.every(s=>s===.836)||
    !head.basis.every((axis,i)=>axis.every((v,j)=>v===Number(i===j)))||
    !head.pos.every((v,i)=>v===[-.005,1.484,.016][i])||
    !m.headFaces.length||m.headFaces.length%3||base<m.headFaces.length||base%3||
    !(m.fineLocks>=base&&m.fineLocks<m.e.length&&m.fineLocks%3===0)||
    m.panelUV.length!==m.p.length||m.p.length!==3*m.e.length||
    surface.w!==2048||surface.h<=2048||surface.pixels.length!==surface.w*surface.h*4||
    face.w!==1536||face.h!==1024||face.pixels.length!==face.w*face.h*4||
    ![0,35,90,180,-90,-35].every((a,i)=>cameras[i]?.[0]===a))
  throw Error('Expected Rook with registered portrait and swept hair');
 const stats=sculptRim(head,donor);
 sweepRim(head);
 rimTone(head,surface,face,cameras);
 undercut(head,surface);
 return stats;
}
