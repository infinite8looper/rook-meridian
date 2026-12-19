// Limit the new cutting pattern to the back under the yoke.
// The former sin(x) mapping reversed direction in the armholes.
import {modelPoint} from './studio-volume.mjs';
import {swatch,bounce} from './rook-lapel.mjs';
import {grain} from './rook-canvas.mjs';

export function splitBack(draw){
 const m=draw.obj.m;
 const back=[],keep=[];
 const q=[];
 for(let i=0;i<m.e.length;i+=3){
  let use=m.e[i]===-1||m.e[i]===-5;
  for(let j=i;use&&j<i+3;j++){
   modelPoint(draw,3*j,q);
   use=q[1]<1378&&q[2]<8;
  }
  (use?back:keep).push(i);
 }
 if(!back.length||!keep.length)throw Error('Missing jacket panels');
 return [keep,back].map((triangles,k)=>{
  const panel={...m};
  for(const [field,n] of Object.entries({p:3,n:3,c:3,e:1,uv:2,panelUV:3})){
   const src=m[field],out=new src.constructor(triangles.length*3*n);
   let at=0;
   for(const i of triangles)for(let j=i*n;j<(i+3)*n;j++)out[at++]=src[j];
   panel[field]=out;
  }
  return {...draw,key:draw.key+(k?' back':''),obj:{...draw.obj,m:panel}};
 });
}

const bell=(x,w)=>Math.exp(-((x/w)**2));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
};

export function backLeather(rear,x,y,z,p,i){
 const u=155*Math.atan2(x,-z);
 const a=[],b=[];
 // Use full arc length around both flanks. Stagger two grain samples
 // so a reflected edge cannot create a long symmetric crack.
 const noise=grain(x/26,y/37,z/21);
 const crease=grain(x/51,y/13,z/35);
 const v=316+.761*(1323-y)+5*crease;
 swatch(rear,278+bounce(.79*u+.07*y,-36,36),bounce(v,320,538),a);
 swatch(rear,543+293+bounce(.75*u-.12*y,-32,32),bounce(v+75,320,538),b);
 const edge=u-2*crease-1*Math.sin(.033*y);
 const side=Math.abs(edge)-136-.043*(y-1155);
 const thread=Math.max(0,Math.sin(y*1.26+.45*noise));
 const seam=d=>-17*bell(d,1.35)+9*bell(d+2.9,1.55)+
  (6+25*thread)*(bell(d-4,1)+bell(d+5,1));
 const relief=seam(edge)+.7*seam(side);
 const belt=y-1000-3*crease;
 const turn=Math.abs(belt)-18;
 const piping=-18*bell(turn,2)+17*bell(turn+3,1.5)+
  21*bell(turn+6,.95)*Math.max(0,Math.cos(1.17*u));
 const wear=16*grain(x*.75,y*.88,z*.76)+10*grain(x*.23,y*.25,z*.24);
 const tone=1+7*noise+5*crease-6*smooth(102,200,Math.abs(u));
 const strap=smooth(22,15,Math.abs(belt));
 for(let k=0;k<3;k++){
  const natural=mix(a[k],b[k],.48+.68*noise);
  p[i+k]=natural+wear+tone+mix(relief,5,strap)+piping;
 }
 p[i+3]=255;
}
