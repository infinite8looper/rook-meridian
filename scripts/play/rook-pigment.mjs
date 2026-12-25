// Invert the neutral studio's bilinear texture lookup on one stationary
// actor. Only shared atlas colours change. A camera never selects a map.
import {studioSpan} from './studio-silhouette.mjs';
import {grain} from './rook-canvas.mjs';
import {bakeCloth} from './rook-lapel.mjs';

const smooth=(a,b,x)=>{
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
};
const limit=(x,r)=>Math.max(-r,Math.min(r,x));

// Preserve the nail coverage from the hand scan. Each hand used to
// repeat a patch of forearm less than twenty reference pixels wide.
export function handColour(draws){
 const hands=draws.filter(d=>d.key.includes('resting hand neutral rook'));
 if(hands.length!==2||hands.some(d=>d.obj.m.swatch!=='rear'))throw Error('Expected unpainted neutral hands');
 const masks=hands.map(d=>d.obj.m.panelUV);
 const atlas=bakeCloth(hands,(_,x,y,z,p,i)=>{
  const pores=grain(.93*x,.92*y,.93*z);
  const tint=grain(x/11,y/16,z/11);
  const knuckle=1-smooth(0,21,Math.abs(y-798-.22*z));
  const value=31*pores+10*grain(x/3,y/3,z/3)+13*tint+
   4*Math.cos(.19*z-.043*y)-9*smooth(837,891,y);
  p[i]=145+value+8*knuckle;
  p[i+1]=97+value-5*knuckle;
  p[i+2]=74+value;
  p[i+3]=255;
 },'palms');
 for(const [j,d] of hands.entries()){
  const uv=d.obj.m.panelUV;
  for(let i=2;i<uv.length;i+=3)uv[i]=.84*Math.min(1,masks[j][i]/.47);
 }
 return atlas;
}

// Record only the samples that win the final depth test. The four
// subpixels of a native pixel must all belong to the same material.
export function sampleBuffer(atlases,n){
 const id=new Uint8Array(n),depth=new Float32Array(n);
 const texel=new Uint32Array(n),fx=new Float32Array(n),fy=new Float32Array(n),gain=new Float32Array(n);
 const keys=new Map(atlases.map((a,i)=>[a,i+1]));
 function record(panel,i,z,at,u,v,k){
  const key=keys.get(panel);
  id[i]=0;
  if(!key||k<.16||at%4||at/4%panel.w>=panel.w-1||at/4>=panel.w*(panel.h-1))return;
  id[i]=key;depth[i]=z;texel[i]=at;fx[i]=u;fy[i]=v;gain[i]=k;
 }
 return {id,depth,texel,fx,fy,gain,record};
}

export function samplesForView(atlases,map,cell,view,exposure=1,confidence=()=>1){
 const [left,top,w,h]=cell;
 const trace=sampleBuffer(atlases,4*w*h);
 const {pixels,depth}=view(trace.record);
 const mask=new Uint8Array(w*h);
 for(let y=0;y<h;y++){
  const edges=studioSpan(map.pixels,4*((top+y)*map.w+left),w,false);
  for(let j=0;j<edges.length;j+=2)mask.fill(1,w*y+edges[j],w*y+edges[j+1]);
 }
 const samples=atlases.map(()=>({size:0}));
 const owner=new Uint8Array(mask.length);
 const offsets=[0,1,2*w,2*w+1];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x,a=4*y*w+2*x,k=trace.id[a];
  if(!k||!mask[i]||!mask[i-1]||!mask[i+1]||!mask[i-w]||!mask[i+w])continue;
  let valid=true;
  for(const j of offsets)if(trace.id[a+j]!==k||trace.depth[a+j]!==depth[a+j])valid=false;
  if(valid){owner[i]=k;samples[k-1].size++}
 }
 for(const s of samples){
  s.index=new Uint32Array(4*s.size);
  s.mix=new Float32Array(12*s.size);
  s.target=new Float32Array(4*s.size);
  s.size=0;
 }
 for(let i=0;i<owner.length;i++){
  if(!owner[i])continue;
  const s=samples[owner[i]-1],j=4*s.size++,x=i%w,y=Math.floor(i/w);
  const a=4*y*w+2*x,ref=4*((top+y)*map.w+left+x);
  let peak=0;
  for(let c=0;c<3;c++){
   const b=4*a+c;
   const rendered=.25*(pixels[b]+pixels[b+4]+pixels[b+w*8]+pixels[b+w*8+4]);
   const diff=map.pixels[ref+c]-rendered;
   s.target[j+c]=diff;
   peak=Math.max(peak,Math.abs(diff));
  }
  // A misplaced edge can otherwise paint bright cloth onto skin.
  s.target[j+3]=confidence(x,y)*exposure*(1-.93*smooth(46,118,peak));
  for(let k=0;k<4;k++){
   const u=a+offsets[k],r=3*(j+k);
   s.index[j+k]=trace.texel[u];
   s.mix[r]=trace.fx[u];s.mix[r+1]=trace.fy[u];s.mix[r+2]=.25*trace.gain[u];
  }
 }
 return samples;
}

export function capturePigment(draws,atlases,reference,rig,decode,render){
 const sets=atlases.map(()=>[]);
 for(const {name,cells} of reference.images){
  const map=decode('rook-fit-'+name)[0];
  for(const [i,cell] of cells.entries()){
   const [yaw,cx,cy,field,pitch=0,roll=0]=rig[name][i];
   const [,,w,h]=cell;
   const view=record=>render(draws,yaw,w*2,h*2,cy,field,cx*2,pitch,roll,true,record);
   // Portraits resolve the head far better than the wide shots.
   // Feather the transition along the lower crop on the same surface.
   const confidence=(x,y)=>{
    if(name!=='face')return smooth(1.52,1.305,cy+(.5-y/h)*field);
    const central=smooth(136,65,Math.abs(x-cx))*smooth(100,153,y)*smooth(368,305,y);
    return smooth(h-1,h-70,y)*(i===0?1+18*central:1);
   };
   const samples=samplesForView(atlases,map,cell,view,name==='face'?1:name==='rear'?.67:.33,confidence);
   samples.forEach((s,j)=>{if(s.size){s.view=name+'-'+(i+1);sets[j].push(s)}});
  }
 }
 return sets;
}

// Solve for an RGB change per observed texel. Replay the same four
// bilinear samples, accumulate signed residuals back through their
// weights, then update all texels at once. No last-view-wins painting.
export function solvePigment(atlas,frames,{passes=4,prior=.075,cap=39}={}){
 const {pixels,w,h}=atlas;
 if(!frames.length||pixels.length!==4*w*h)throw Error('Missing fitting observations');
 const work=new Float32Array(pixels.length),delta=new Float32Array(pixels.length);
 const addresses=new Uint32Array(16),coefficients=new Float32Array(16);
 let active=0;
 for(let pass=0;pass<passes;pass++){
  work.fill(0);
  for(const {index,mix,target} of frames){
   for(let i=0;i<index.length;i+=4){
    let r=target[i],g=target[i+1],b=target[i+2];
    for(let j=0;j<4;j++){
     const a=index[i+j],k=3*(i+j),f=4*j;
     const x=mix[k],y=mix[k+1],gain=mix[k+2];
     addresses[f]=a;addresses[f+1]=a+4;
     addresses[f+2]=a+w*4;addresses[f+3]=a+w*4+4;
     coefficients[f]=(1-x)*(1-y)*gain;coefficients[f+1]=x*(1-y)*gain;
     coefficients[f+2]=(1-x)*y*gain;coefficients[f+3]=x*y*gain;
    }
    for(let j=0;j<16;j++){
     const a=addresses[j],k=coefficients[j];
     r-=k*delta[a];g-=k*delta[a+1];b-=k*delta[a+2];
    }
    const confidence=target[i+3]/Math.max(1,Math.abs(r)/39,Math.abs(g)/39,Math.abs(b)/39);
    for(let j=0;j<16;j++){
     const a=addresses[j],k=coefficients[j]*confidence;
     work[a]+=k*r;work[a+1]+=k*g;work[a+2]+=k*b;work[a+3]+=k;
    }
   }
  }
  for(let i=0;i<work.length;i+=4){
   const weight=work[i+3];
   if(weight<=0)continue;
   if(!pass)active++;
   for(let c=i;c<i+3;c++){
    const value=delta[c]+.86*(work[c]-prior*delta[c])/(weight+prior);
    delta[c]=Math.max(-pixels[c],Math.min(255-pixels[c],limit(value,cap)));
   }
  }
 }
 // Fade toward untouched texels in less visible areas. A mild
 // edge-aware filter keeps the weave and pore contrast underneath.
 const offsets=[-4,4,-w*4,w*4];
 work.set(delta);
 for(let i=4*w;i<pixels.length-4*w;i+=4){
  if(i%(4*w)===0||i%(4*w)===4*w-4||!pixels[i+3])continue;
  let r=0,g=0,b=0,total=0;
  for(const j of offsets){
   const a=i+j;
   if(!pixels[a+3])continue;
   const k=1/(1+Math.abs(pixels[i+1]-pixels[a+1])*.048);
   total+=k;r+=delta[a]*k;g+=delta[a+1]*k;b+=delta[a+2]*k;
  }
  const k=.18/(total||1);
  if(total){
   work[i]=.82*delta[i]+k*r;
   work[i+1]=.82*delta[i+1]+k*g;
   work[i+2]=.82*delta[i+2]+k*b;
  }
 }
 if(!active)throw Error('Atlas was never visible');
 for(let i=0;i<pixels.length;i+=4)for(let c=i;c<i+3;c++)pixels[c]+=work[c];
 return active;
}
