// Neutral study only. Pair the fitted lids and the surrounding skin in
// local head coordinates. UV splits sometimes represent distinct layers
// after fitting, even though the original donor positions coincide.
import {checkJaw} from './rook-jaw.mjs';
import {transformSurface} from './studio-volume.mjs';
import {paintSkin,portraitSwatches} from './rook-portrait.mjs';

const fade=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const bell=(x,w)=>Math.exp(-((x/w)**2));
const mix=(a,b,t)=>a+(b-a)*t;
const distance=(v,i,j)=>Math.hypot(v[i]+v[j],v[i+1]-v[j+1],v[i+2]-v[j+2]);

// Pair by donor location first. At split locations distinguish the inner
// lid from the outer lid by the fitted separation, then normal direction.
export function skinPairs(m,donor){
 const {p,n,headFaces:ids,faceEdges:edges}=m,base=donor.length/8;
 const point=(v,s)=>[s*donor[8*v],donor[8*v+1],donor[8*v+2]].join('/');
 const key=(v,s)=>{
  if(v<base)return point(v,s);
  const k=2*(v-base);
  if(!(edges[k]<base&&edges[k+1]<base))throw Error('Missing facial edge');
  return [point(edges[k],s),point(edges[k+1],s)].sort().join(';');
 };
 const slots=new Map(),index=new Map();
 for(let i=0;i<ids.length;i++){
  const v=ids[i];if(index.has(v))continue;
  const k=key(v,1);
  if(!slots.has(k))slots.set(k,[]);
  slots.get(k).push(3*i);index.set(v,3*i);
 }
 const pairs=new Map();
 for(const [k,left] of slots){
  const opposite=key(ids[left[0]/3],-1),right=slots.get(opposite);
  if(!right||left.length!==right.length)throw Error('Unpaired facial layer');
  if(k>opposite)continue;
  const candidates=[];
  for(const i of left)for(const j of right){
   candidates.push([i,j,836*distance(p,i,j)+.01*distance(n,i,j)]);
  }
  for(const [i,j] of candidates.sort((a,b)=>a[2]-b[2])){
   if(pairs.has(i)||pairs.has(j))continue;
   pairs.set(i,j);pairs.set(j,i);
  }
 }
 return Array.from(ids,v=>[index.get(v),pairs.get(index.get(v))]);
}


// Pair after the bend. The deformation uses finite differences for its
// normals and would otherwise reintroduce asymmetric shading at the nose.
export function reflectSkin(before,donor,fitted=before){
 const pairs=skinPairs(before,donor),{p,n,panelUV}=fitted;
 const next={...before,p:before.p.slice(),n:before.n.slice(),panelUV:panelUV.slice()};
 next.p.set(p);next.n.set(n);
 const core=[];
 for(let k=0;k<pairs.length;k++){
  const [i,j]=pairs[k],at=3*k;
  const y=1484+418*(before.p[i+1]+before.p[j+1]),z=418*(before.p[i+2]+before.p[j+2]);
  const w=fade(1470,1490,y)*fade(1700,1668,y)*fade(-22,8,z);
  if(!w)continue;
  for(let c=0;c<3;c++){
   const s=c===0?-1:1;
   next.p[at+c]=mix(p[i+c],s*p[j+c],.5*w);
   next.n[at+c]=mix(n[i+c],s*n[j+c],.5*w);
  }
  const length=Math.hypot(next.n[at],next.n[at+1],next.n[at+2]);
  if(!(length>0))throw Error('Opposing skin normals');
  for(let c=0;c<3;c++)next.n[at+c]/=length;
  if(panelUV[at+1]&&panelUV[j+1])
   next.panelUV[at+2]=mix(panelUV[at+2],panelUV[j+2],.5*w);
  if(w===1)core.push([at,j]);
 }
 // Validate every triangle corner, even repeated occurrences of a seam.
 function measure(m){
  let gapMM=0,normalDegrees=0,blend=0;
  for(const [i,j] of core){
   gapMM=Math.max(gapMM,836*distance(m.p,i,j));
   normalDegrees=Math.max(normalDegrees,360/Math.PI*Math.asin(Math.min(1,.5*distance(m.n,i,j))));
   blend=Math.max(blend,Math.abs(m.panelUV[i+2]-m.panelUV[j+2]));
  }
  return {gapMM,normalDegrees,blend};
 }
 const after=measure(next);
 if(!core.length||!(after.gapMM<.001&&after.normalDegrees<.001&&after.blend<.00001))
  throw Error('Unbalanced neutral skin');
 return {next,corners:core.length,before:measure(before),after};
}

function refine(head){
 const m=head.obj.m,end=m.headFaces.length*3;
 const part={...head,obj:{m:{p:m.p.slice(0,end),n:m.n.slice(0,end)}}};
 transformSurface([part],(xx,y,zz,q)=>{
  const x=xx+5,u=Math.hypot(x,.15),z=zz-16;
  const hinge=bell(u-65,16)*bell(y-1513,17)*fade(3,22,z)*fade(72,43,z);
  const lower=bell(u-45,19)*bell(y-1503,13)*fade(10,43,z);
  const lid=bell(u-34,15)*bell(y-1610,6)*fade(75,89,z);
  const arch=bell(u-38,26)*bell(y-1618,9)*fade(63,88,z);
  const bridge=bell(u,14)*bell(y-1600,13)*fade(81,95,z);
  q[0]=xx+x/u*(3.5*hinge+.84*lower);
  q[1]=y-.8*hinge-.8*lower-.7*lid+.45*arch;
  const orbit=bell(u-34,23)*bell(y-1606,17)*fade(48,75,z);
  q[2]=zz+.8*arch-.64*bridge-4.1*orbit;
 });
 return {...m,p:part.obj.m.p,n:part.obj.m.n};
}

function alignPigment(head,surface,face,cameras){
 const views=portraitSwatches(face,cameras),front=[],quarter=[],side=[];
 paintSkin(head,surface,10,1490,1676,(x,y,z,data,i)=>{
  const u=Math.abs(x),theta=Math.atan2(u,z)*180/Math.PI;
  // Preserve the side-specific scar and the fitted jaw and ear swatches.
  const lower=fade(1589,1560,y),cheek=fade(36,57,u)*lower*fade(1535,1561,y);
  const weight=fade(1490,1513,y)*fade(1676,1657,y)*fade(26,49,z)*
   fade(81,63,u)*(1-.72*cheek)*mix(1,.15,fade(30,50,theta)*lower);
  if(!weight)return;
  views[0](x,y,z,front);views[x>0?1:5](x,y,z,quarter);views[x>0?2:4](x,y,z,side);
  const a=fade(29,51,theta),b=fade(44,61,theta);
  for(let c=0;c<3;c++){
   const color=mix(mix(front[c],quarter[c],a),side[c],b);
   data[i+c]=mix(data[i+c],color,weight);
  }
 });
}
export function fitSymmetry(head,surface,face,cameras,donor){
 const before=head.obj.m;
 if(!head.key.includes('arrival head rook')||!head.scale.every(s=>s===.836)||
    !head.basis.every((axis,i)=>axis.every((v,j)=>v===Number(i===j)))||
    !head.pos.every((v,i)=>v===[-.005,1.484,.016][i])||!before.headFaces.length||
    before.headFaces.length%3||face.w!==1536||face.h!==1024||
    ![0,35,90,180,-90,-35].every((a,i)=>cameras[i]?.[0]===a))
  throw Error('Expected Rook in the registered portrait rig');
 const {next,...stats}=reflectSkin(before,donor,refine(head));
 const mesh=checkJaw(before.p,next.p,next.headFaces.length*3);
 next.studioEye=[.0397,.1478];
 head.obj.m=next;
 alignPigment(head,surface,face,cameras);
 return {...stats,...mesh};
}
