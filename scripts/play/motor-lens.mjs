// Integrate the upper window light along the ray, up to the closest
// visible surface. Use the motor pool's real row of clerestory panes.
const {max,min,abs,floor}=Math;
const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
const direction=[.33,-.325,1];
function windowLight(x,y,z){
 const d=z+9;
 if(d<0)return 0;
 const h=y-d*direction[1]-6.94;
 const ht=abs(h);
 if(ht>.76)return 0;
 const u=(x-d*direction[0]+9.03)/2.96;
 const strip=Math.round(u);
 if(strip<0||strip>1)return 0;
 const edge=abs(u-strip)*2.96;
 // The wide end rails cast broad shadows. Narrow mullions throw
 // softer parallel bands as the light travels across the room.
 const side=smooth((1.53-edge)/.23);
 const rail=.17+.83*smooth(abs(edge-.47)/.206);
 return side*rail*smooth((.74-ht)/.39);
}
let lastField;
function shafts(room,w,h,focal){
 const [right,up,forward]=room.camera.basis,eye=room.camera.eye;
 const key=[...right,...up,...forward,...eye,w,h,focal].join();
 const known=lastField;
 if(known?.key===key)return known;
 const cols=Math.ceil(w/8)+1,rows=Math.ceil(h/8)+1,steps=56,step=.45;
 const data=new Float32Array(cols*rows*steps);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const u=(i*8+.5-w/2)/focal,v=(h/2-j*8-.5)/focal;
  const [rx,ry,rz]=forward.map((a,k)=>a+u*right[k]+v*up[k]);
  let total=0;
  for(let k=1;k<steps;k++){
   const s=(k-.5)*step;
   const x=eye[0]+rx*s,y=eye[1]+ry*s,z=eye[2]+rz*s;
   if(x>79.45&&x<102.5&&y>0&&y<6.4)total+=step*windowLight(x-90,y,z);
   data[(j*cols+i)*steps+k]=total;
  }
 }
 const field={key,cols,steps,step,data};
 lastField=field;
 return field;
}
export function hangarAir(room,raster){
 const {width:w,height:h,sx:f,depth,frame:{data:pixels}}=raster;
 const {cols,steps,step,data}=shafts(room,w,h,f);
 const stride=steps*cols;
 for(let j=0;j<h;j++){
  const y=j/8,b=floor(y),dy=y-b;
  for(let i=0;i<w;i++){
   const k=j*w+i,d=depth[k]>0?1/depth[k]:35;
   if(d<2.25)continue;
   const x=i/8,a=floor(x),dx=x-a,t=min(steps-1.00001,d/step),n=floor(t);
   const base=(b*cols+a)*steps+n;
   let air=0;
   for(let q=0;q<2;q++){
    const l=base+q;
    air+=(q?t-n:1-t+n)*((1-dy)*(data[l]*(1-dx)+data[l+steps]*dx)+dy*(data[l+stride]*(1-dx)+data[l+steps+stride]*dx));
   }
   const haze=min(1,(d-2.25)/16);
   const fill=1-Math.exp(-.095*air);
   const gain=1-.27*smooth((d-2.25)/10)-.12*fill;
   pixels[4*k]=pixels[4*k]*gain+6*haze+71*fill;
   pixels[4*k+1]=pixels[4*k+1]*gain+11*haze+106*fill;
   pixels[4*k+2]=pixels[4*k+2]*gain+20*haze+149*fill;
  }
 }
 focus(raster);bench(room,raster);
}

// Focus stays on the two people at the counter. Defocus the more
// distant bay without letting sky or steel bleed into a moving face.
function focus(raster){
 const {width:w,height:h,depth,frame:{data:p}}=raster;
 const q=new Uint8ClampedArray(p.length);
 const radius=Math.round(2.75*w/1672);
 for(const horizontal of [true,false]){
  const step=horizontal?1:w,src=horizontal?p:q,dst=horizontal?q:p;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=j*w+i,near=depth[k];
   if(near>=1/2.25)continue;
   const v=horizontal?i:j,limit=horizontal?w:h;
   const r=Math.ceil(radius*(1-2.25*near));
   let R=0,G=0,B=0,weight=0;
   for(let m=max(-r,-v);m<=min(r,limit-1-v);m++){
    const at=k+step*m;
    if(depth[at]>=1/2.25)continue;
    const a=(r+1-Math.abs(m));
    R+=src[4*at]*a;G+=src[4*at+1]*a;B+=src[4*at+2]*a;weight+=a;
   }
   dst[k*4]=R/weight;dst[k*4+1]=G/weight;dst[k*4+2]=B/weight;
  }
 }
}

// Worn metal. Reconstruct the point on the actual surface, so every
// scratch stays on the bench and all nearer objects occlude reflections.
function grain(x,z){
 let n=Math.imul(x,1597334677)^Math.imul(z,3812015801);
 n=Math.imul(n^(n>>>16),2246822507);
 return ((n^(n>>>13))>>>0)/4294967296-.5;
}
function noise(x,z){
 const X=floor(x),Z=floor(z),u=smooth(x-X),v=smooth(z-Z);
 return (1-v)*((1-u)*grain(X,Z)+u*grain(X+1,Z))+v*((1-u)*grain(X,Z+1)+u*grain(X+1,Z+1));
}
function bench(room,{width:w,height:h,sx:f,depth,frame:{data:p}}){
 const {eye,basis:[right,up,forward]}=room.camera;
 for(let j=0;j<h;j++){
  const s=(h/2-j-.5)/f;
  const y=forward[1]+s*up[1],x=forward[0]+s*up[0],z=forward[2]+s*up[2];
  const plane=.9785-eye[1];
  if(abs(plane)<1e-6||abs(right[1])<1e-8&&plane*y<0)continue;
  for(let i=0;i<w;i++){
   const k=j*w+i,t=(i+.5-w/2)/f,q=depth[k];
   if(q<=0||abs(y+t*right[1]-plane*q)>.00008*q)continue;
   const X=eye[0]+(x+t*right[0])/q,Z=eye[2]+(z+t*right[2])/q;
   if(X<93.705+room.benchShift||X>94.535+room.benchShift||Z<1.73||Z>4.61)continue;
   const a=X-94-room.benchShift;
   const fine=noise(a*520,Z*235);
   const scuff=noise(a*120,Z*24),streak=noise(a*270,Z*8);
   const rough=noise(a*28,Z*12);
   const wear=.93+.19*fine+.26*scuff+.26*rough+.15*streak;
   const micro=.20*fine+.11*scuff+.08*rough+.08*streak;
   let hot=0;
   for(const lamp of room.lamps){
    const u=(X-lamp[0])/(lamp[1]-.9785),v=(Z-lamp[2])/(lamp[1]-.9785);
    const v1=(eye[0]-X)/-plane,v2=(eye[2]-Z)/-plane;
    const h1=(v1-u)*.33+micro,h2=(v2-v)*.43+.68*micro;
    hot+=lamp[3]*70/(1+3*h1*h1+12*h2*h2)**2;
   }
   const centre=(Z-eye[2])/(eye[0]-X)+micro*.54;
   const sky=56/(1+21*centre*centre)**2;
   const light=(hot+sky)*(.6+2.1*max(-.22,micro));
   const at=4*k,mask=min(1,p[at]/44)**2;
   p[at]=p[at]*wear+mask*(light*.91+hot*.4);
   p[at+1]=p[at+1]*wear+mask*light*.92;
   p[at+2]=p[at+2]*wear+mask*(light+sky*.10);
  }
 }
}
