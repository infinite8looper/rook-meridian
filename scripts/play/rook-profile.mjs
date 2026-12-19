// Apply one physical depth correction in head space. A positive profile
// displacement advances the same point towards both profile outlines.
import {checkJaw} from './rook-jaw.mjs';
import {paintSkin} from './rook-portrait.mjs';
const fade=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const bell=(x,w)=>Math.exp(-((x/w)**2));
function bend(x,y,z){
 const bridge=-1.4*bell(y-1630,5)-.95*bell(y-1612,6)+1.3*bell(y-1589,10);
 const base=-.84*bell(y-1557,4)-.59*bell(y-1546,6);
 const fold=-.59*bell(y-1520,4);
 return (bridge+base+fold)*bell(x,15)*fade(86,103,z)*fade(1498,1515,y)*fade(1655,1637,y);
}

export function refineProfile(head){
 const m=head.obj.m,end=m.headFaces.length*3;
 const p=m.p.slice(),n=m.n.slice();
 for(let i=0;i<end;i+=3){
  const x=836*p[i],y=1484+836*p[i+1],z=836*p[i+2];
  const dz=bend(x,y,z);
  if(!dz)continue;
  p[i+2]+=dz/836;
  // Cofactor of (x, y, z + bend). Central differences keep the
  // x derivative odd across the facial midline, including x = 0.
  const a=50*(bend(x+.01,y,z)-bend(x-.01,y,z));
  const b=50*(bend(x,y+.01,z)-bend(x,y-.01,z));
  const c=1+50*(bend(x,y,z+.01)-bend(x,y,z-.01));
  n[i]=n[i]*c-n[i+2]*a;n[i+1]=n[i+1]*c-n[i+2]*b;
  const length=Math.hypot(n[i],n[i+1],n[i+2]);
  if(!(length>0&&c>0))throw Error('Invalid profile gradient');
  for(let k=0;k<3;k++)n[i+k]/=length;
 }
 const stats=checkJaw(m.p,p,end);
 head.obj.m={...m,p,n};
 return stats;
}

// Diagnostic DeckRaster views are rendered once before changing any
// texels. Each sample stores a signed RGB residual and inverse depth.
// The output remains one fixed material. No view data ships with it.
export function profileObservations(head,face,cameras,render,includeRear=false){
 if(face.w!==1536||face.h!==1024||face.pixels.length!==face.w*face.h*4||
    ![0,35,90,180,-90,-35].every((angle,i)=>cameras[i]?.[0]===angle))
  throw Error('Expected the six registered portraits');
 const frames=[];
 for(const i of includeRear?[0,1,2,3,4,5]:[0,1,2,4,5]){
  const [yaw,cx,cy,field,pitch=0,roll=0]=cameras[i];
  if(pitch||roll||!(field>0))throw Error('Expected level portrait cameras');
  const {pixels,depth}=render([head],yaw,1024,1024,cy,field,2*cx,0,0,true);
  const error=new Float32Array(512*512*3);
  const left=i%3*512,top=i>=3?512:0;
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   const a=4*((top+y)*face.w+left+x),b=8*(y*1024+x),at=3*(y*512+x);
   // Ignore mixed pixels at the edge of hair or against studio paper.
   if(!pixels[b+3]||!pixels[b+7]||!pixels[b+4099]||!pixels[b+4103])continue;
   for(let j=0;j<3;j++)
    error[at+j]=face.pixels[a+j]-.25*(pixels[b+j]+pixels[b+4+j]+pixels[b+4096+j]+pixels[b+4100+j]);
  }
  const angle=yaw*Math.PI/180;
  frames.push({cx,cy:1000*cy,scale:512/(1000*field),sin:Math.sin(angle),cos:Math.cos(angle),depth,error});
 }
 return frames;
}

const clamp=(v,d)=>Math.max(-d,Math.min(d,v));
// The visibility test uses the subpixel depth buffer at the projected
// surface point. Reject occluded samples and diminish grazing views.
export function observeSkin(frame,x,y,z,nx,ny,nz,out,hair=false){
 const {sin,cos,scale,cx,cy,depth,error}=frame;
 const range=8000-x*sin-z*cos;
 const k=8000/range;
 const u=256+(cx-256+scale*(z*sin-x*cos))*k;
 const v=256+(cy-y)*scale*k;
 if(u<.5||v<.5||u>=511.5||v>=511.5)return 0;
 const inv=depth[Math.floor(2*v)*1024+Math.floor(2*u)];
 if(!(inv>0))return 0;
 const diff=Math.abs(1000/inv-range);
 const up=cy-y,offset=(cx-256)/scale;
 const incidence=(nx*(8000*sin+offset*cos-x)+ny*up+nz*(8000*cos-offset*sin-z))/range;
 const tolerance=hair?3:1.75;
 if(diff>=tolerance||incidence<.25)return 0;
 const a=Math.floor(u-.5),b=Math.floor(v-.5),r=u-.5-a,t=v-.5-b;
 const pixel=3*(512*b+a);
 let peak=0;
 for(let j=0;j<3;j++){
  const src=pixel+j;
  out[j]=(1-t)*((1-r)*error[src]+r*error[src+3])+t*((1-r)*error[src+1536]+r*error[src+1539]);
  peak=Math.max(peak,Math.abs(out[j]));
 }
 return incidence*incidence*fade(.25,.53,incidence)*fade(tolerance,.35,diff)*
  (hair?fade(130,63,peak):fade(67,22,peak));
}

export function finishSkin(head,surface,frames){
 const {n,panelUV:uv}=head.obj.m;
 const color=[],sum=[0,0,0];
 let touched=0;
 paintSkin(head,surface,-30,1458,1678,(x,y,z,data,at,i,u,v)=>{
  const a=Math.abs(x),eye=Math.hypot((a-34)/18,(y-1607)/6);
  const w=fade(-30,-5,z)*fade(1458,1487,y)*fade(1678,1650,y)*fade(.86,1.5,eye);
  if(!w)return;
  const interp=(p,j)=>(1-u-v)*p[j]+u*p[j+3]+v*p[j+6];
  const blend=interp(uv,i+2);
  if(blend<.3)return;
  const nx=interp(n,i),ny=interp(n,i+1),nz=interp(n,i+2);
  const l=Math.hypot(nx,ny,nz);
  if(!(l>.5))return;
  let total=0;
  sum.fill(0);
  for(const frame of frames){
   const weight=(frame.sin===0?1+3.4*fade(68,24,a):1)*observeSkin(frame,x-5,y,z+16,nx/l,ny/l,nz/l,color);
   if(!weight)continue;
   total+=weight;
   for(let j=0;j<3;j++)sum[j]+=weight*clamp(color[j],27);
  }
  if(total===0)return;
  const central=fade(45,22,a)*fade(1502,1523,y)*fade(1586,1570,y);
  const gain=w*(1-.43*central)*.98*fade(.3,.65,blend)/(total+.16);
  for(let j=0;j<3;j++)data[at+j]+=gain*sum[j];
  touched++;
 });
 return touched;
}
