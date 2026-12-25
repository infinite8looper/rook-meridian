import {applyVolume,crown,transformSurface} from './studio-volume.mjs';
import {solveFit} from './solve-neutral.mjs';

// The upper pole keeps its planar island. Use a cylinder around the rest.
// Wind the rear grain down the nape, then into the side grain well
// before a temple would be viewed edge-on in the original swatch.
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
function tex({w,pixels},x,y,c){
 const s=Math.floor(x),t=Math.floor(y),at=(t*w+s)*4+c,k=at+w*4;
 return mix(mix(pixels[at],pixels[at+4],x-s),mix(pixels[k],pixels[k+4],x-s),y-t);
}
function weave(m,surface,ears){
 const {p,panelUV:uv}=m,{w,pixels}=surface;
 const step=1.45,period=1800,start=112;
 const az=i=>Math.atan2(836*p[i],836*p[i+2]+16);
 const height=i=>1484+836*p[i+1];
 // Accumulate a soft envelope at 5 degree intervals.
 const r=new Float32Array(72*80);
 for(let i=0;i<p.length;i+=3){
  if(m.e[i/3]!==-10)continue;
  const a=36*az(i)/Math.PI+36,b=(height(i)-1440)*.25;
  const radius=Math.hypot(836*p[i],836*p[i+2]+16);
  for(let k=Math.max(0,Math.round(b)-4);k<=Math.min(79,Math.round(b)+4);k++){
   for(let j=Math.round(a)-3;j<=Math.round(a)+3;j++){
    const n=k*72+(j+72)%72;
    r[n]=Math.max(r[n],radius-1.8*(j-a)**2-1.2*(k-b)**2);
   }
  }
 }
 for(let pass=0;pass<3;pass++){
  const copy=r.slice();
  for(let j=0;j<72;j++)for(let i=0;i<80;i++){
   const off=i*72+j;
   r[off]=(4*copy[off]+copy[i*72+(j+71)%72]+copy[i*72+(j+1)%72]+copy[Math.max(0,i-1)*72+j]+copy[Math.min(i+1,79)*72+j])/8;
  }
 }
 // Register the outside of the four hair swatches. The grey paper
 // and the warm skin should never travel back around the hairline.
 function rim(left,top){
  const edge=new Float64Array(320);
  for(let y=0;y<320;y++)for(let x=0,run=0;x<512;x++){
   const i=((top+1024+y)*w+left+x)*4;
   run=pixels[i]-pixels[i+2]>17?run+1:0;
   if(run>=9){edge[y]=x-4;break}
  }
  return edge;
 }
 function edges(left,top){
  const l=rim(left,top),r=new Float64Array(320);
  for(let y=0;y<320;y++)for(let x=511,run=0;x>=0;x--){
   const i=((top+1024+y)*w+left+x)*4;
   run=pixels[i]-pixels[i+2]>17?run+1:0;
   if(run>=9){r[y]=x+4;break}
  }
  return (x,y)=>{
   const j=Math.max(24,Math.min(305,Math.round(y)));
   const a=Math.max(l[j-3],l[j],l[j+3])+3;
   const b=Math.min(r[j-3],r[j],r[j+3])-3;
   if(a>=b)throw Error('No usable grain in hair swatch');
   const v=x<a?a+.68*(a-x):x>b?b-.68*(x-b):x;
   return left+Math.min(b,Math.max(a,v));
  }
 }
 const front=edges(0,0),right=edges(1024,0),leftSide=edges(512,512),back=edges(0,512);
 function color(x,y,z,at){
  const side=Math.abs(x);
  const v=256+(1551-y)*1.31;
  const fold=(t,stop)=>stop-Math.sqrt((t-stop)**2+6);
  const line=x>0?62+78*ramp(13,63,x):56+36*ramp(18,60,-x);
  const ty=fold(v,line);
  const v0=ty<25?50-ty:ty,u0=front(283-1.26*x,v0);
  const v1=fold(256+(1563-y)*1.314,300);
  const u1=back(270+x*1.303,v1);
  const h=fold(v,296);
  const border=81-150*ramp(122,200,v)-10*ramp(228,268,v);
  const sx=fold(z*1.30,border);
  const sy=h<24?48-h:h;
  const coord=x>0?right(274+sx,sy):leftSide(255-sx,sy);
  // Along the temple the original reflection runs almost parallel
  // to the locks. Bring the grain over the rim from above each ear.
  const sweep=ears?ramp(98,143,h)*ramp(203,172,h)*ramp(-52,-14,z)*ramp(96,57,z):0;
  const dz=1.28*z-38*ramp(-24,65,z);
  const sub=Math.max(24,h-29);
  const temple=x>0?right(274+dz,sub):leftSide(255-dz,sub);
  const sweight=ramp(.49,.94,side/(Math.hypot(x,z+16)+.01));
  const near=ramp(-48,10,z);
  for(let c=0;c<3;c++){
   const a=tex(surface,u0,1024+v0,c);
   const b=tex(surface,u1,1536+Math.max(18,v1),c);
   const base=tex(surface,coord,x>0?1024+sy:1536+sy,c);
   const e=sweep?mix(base,
     .86*tex(surface,temple,(x>0?1024:1536)+sub,c),sweep):base;
   pixels[at+c]=mix(mix(b,a,near),e,sweight);
  }
  pixels[at+3]=255;
 }
 for(let y=0;y<495;y++){
  const level=1772-(y+.5)/step;
  const f=Math.max(0,Math.min(78.999,(level-1440)/4)),j=Math.floor(f);
  for(let x=0;x<2048;x++){
   const a=(x+.5-start)*Math.PI*2/period-Math.PI;
   const q=((x+.5-start)*72/period+72)%72,i=Math.floor(q);
   const lo=72*j+i,hi=72*j+(i+1)%72;
   const rad=mix(mix(r[lo],r[hi],q-i),mix(r[lo+72],r[hi+72],q-i),f-j);
   color(rad*Math.sin(a),level,rad*Math.cos(a)-16,4*((505+y)*w+x));
  }
 }
 for(let i=0;i<p.length;i+=9){
  if(m.e[i/3]!==-10)continue;
  // Retain the original overhead island at the pole where a lock
  // crossing the part would otherwise run the entire circumference.
  const pole=uv[i]*w>=1000&&uv[i]*w<1500&&uv[i+1]*surface.h<500;
  if(pole&&Math.hypot(836*p[i],836*p[i+2]+16)<34)continue;
  for(let j=i;j<i+9;j+=3){
   let a=az(j);
   if(a-az(i)>Math.PI)a-=2*Math.PI;
   if(az(i)-a>Math.PI)a+=2*Math.PI;
   uv[j]=Math.max(1,Math.min(2046,start+period*(a/(Math.PI*2)+.5)))/w;
   uv[j+1]=(505+Math.max(1,Math.min(493,(1772-height(j))*step)))/surface.h;
   uv[j+2]=i>=m.fineLocks*3 ? .80 : .96;
  }
 }
}
// In this study the facial feature pairs must remain fixed. Only the
// contiguous run of independent locks may follow the new crown field.
export function fitLocks(head,surface,original,setup,source,ears=false){
 const old=head.obj.m;
 const offset=3*(old.e.findLastIndex(v=>v!==-10)+1);
 if(!head.key.includes('arrival head rook')||offset<3*(old.headFaces.length+old.mouthFaces.length)||
    offset>=old.p.length||!head.scale.every(s=>s===.836)||surface.w!==2048||surface.h<2048||
    surface.pixels?.length!==4*surface.w*surface.h)
  throw Error('Expected balanced Rook with a separate hair mesh');
 const rows=solveFit([head],original,setup,source,{
  volume:crown,steps:8,stiffness:.035,
  viewWeights:{'face-1':2,'face-2':1.3,'face-3':2,'face-4':2.25,'face-5':1.4,'face-6':1.1}});
 applyVolume([head],rows,crown);
 const m=head.obj.m;
 m.p.set(old.p.subarray(0,offset));
 m.n.set(old.n.subarray(0,offset));
 m.panelUV=old.panelUV.slice();
 if(ears)tuck(head,original,setup,source,m,offset);
 weave(head.obj.m,surface,ears);
}

// Sweep the locks behind the rim, then refit only their outer surface.
// Keep the paired face and both ears fixed through each deformation.
function tuck(head,original,setup,source,m,start){
 function protect(){
  head.obj.m.p.set(m.p.subarray(0,start));
  head.obj.m.n.set(m.n.subarray(0,start));
 }
 transformSurface([head],(x,y,z,q)=>{
  const t=ramp(60,89,Math.abs(x))*ramp(1505,1568,y)*ramp(1631,1585,y);
  const v=t*ramp(-66,-18,z)*ramp(42,2,z);
  q[0]=x;
  q[1]=y+11*v*ramp(-26,0,z)*ramp(121,101,Math.abs(x));
  q[2]=z-12*v*ramp(12,-23,z)*ramp(114,98,Math.abs(x));
 });
 protect();
 const halo=solveFit([head],original,setup,source,{volume:crown,steps:8,stiffness:.014,band:[1504,1750],
   viewWeights:{'face-1':4,'face-3':3,'face-5':4},hull:{'face-1':1.0,'face-2':2,'face-3':0.6,'face-4':3,'face-5':0.7,'face-6':2.8}});
 applyVolume([head],halo,crown);
 protect();
}
