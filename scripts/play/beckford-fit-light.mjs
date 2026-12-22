// Screen-space ambient visibility combined with a material grain anchored
// to world coordinates. Sample the common depth buffer across all actors.
function hash(x,y){
 let j=Math.imul(x,7524071)^Math.imul(y,557927);
 j=Math.imul(j^(j>>>15),0x45d9f3b);
 return ((j^(j>>>15))>>>0)/4294967296;
}
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const bell=x=>Math.exp(-x*x);
const lerp=(a,b,t)=>a+(b-a)*t;
function noise(x,y){
 const u=Math.floor(x),v=Math.floor(y);
 let a=x-u,b=y-v;
 a=a*a*(3-2*a);b=b*b*(3-2*b);
 return lerp(lerp(hash(u,v),hash(u+1,v),a),lerp(hash(u,v+1),hash(u+1,v+1),a),b);
}
export function assayLight(pixels,state,n){
 const {room:{camera:{eye,basis:[u,v,w]}},raster:{depth},f}=state;
 const W=1672*n,H=941*n;
 const {source,direction,center}=state.beam??{
  source:[-.12894,1.04406,-.11206],direction:[-.0349,-.70667,.70667],center:[-.132,.982,-.05]
 };
 const taps=Array.from({length:24},(_,i)=>{
  const a=i*2.39996,r=(3+i*1.16)*n;
  return Math.round(r*Math.sin(a))*W+Math.round(r*Math.cos(a));
 });
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const k=j*W+i,l=k*4,z=depth[k];
  const h=(i+.5-W/2)/f,t=(H/2-j-.5)/f;
  const d=z?1/z:800;
  const x=eye[0]+(w[0]+u[0]*h+v[0]*t)*d,y=eye[1]+(w[1]+u[1]*h+v[1]*t)*d;
  const a=eye[2]+(w[2]+u[2]*h+v[2]*t)*d;
  let r=pixels[l],g=pixels[l+1],b=pixels[l+2];
  if(!z){
   const X=10*(x-eye[0])/d,Y=10*(y-eye[1])/d;
   let K=0;
   for(let q=1;q<25;q*=2)K+=(noise(X*q,Y*q))*.43/Math.sqrt(q);
   r+=K*156;g+=K*210;b+=K*191;
  }else{
   let occlusion=0;
   for(const offset of taps){
    const delta=depth[k+offset]-z;
    if(delta>0)occlusion+=Math.min(1,delta*100)*Math.max(0,1-delta*6);
   }
   const near=d<2.8,board=Math.abs(y-.82)<.0003;
   const monitor=a<-3.1&&x<-1.59&&x>-2.28&&y>1.25&&y<1.655;
   const wear=near&&!board&&(y<.918||y>1.289&&x<-.42);
   const grit=wear?(.55*noise(70*x+38*a,73*y+47*a)+.45*noise(368*x+272*a,457*y+342*a))-.5:0;
   let light=(1-.023*occlusion)*(1+.54*grit);
   light*=d>8?1.28:monitor?.58:board?1.07:near?.97:.74;
   if(board){
    for(const offset of taps)if(depth[k+offset]-z>.013)light*=.979;
   }
   if(x>.05&&y>.875&&d<2.1)light*=.892;
   if(x<-.41&&y>1.28&&d<2.3&&r>190)light*=1.21;
   r=r*light*1.057;g*=light;b*=light*.983;
   if(monitor){b+=22;r+=6;g+=3}
  }
  // The bulb is 26.8 mm down the optical axis. Use a finite emitter
  // and a soft cone on the nearest 3-D surface, followed by a very
  // short warm bounce off the specimen onto the inspector's beard.
  if(x>-.42&&x<.063&&y>.785&&y<1.21&&a>-.31&&a<.13){
   const dx=x-source[0],dy=y-source[1],dz=a-source[2];
   const sx=x-center[0],sy=y-center[1],sz=a-center[2];
   const along=direction[0]*dx+direction[1]*dy+direction[2]*dz;
   const offset=Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-along*along));
   const radius=.013+.62*Math.max(0,along);
   const beam=smooth(along/.006)*smooth((1.4-offset/radius)/.79)/(1+235*along*along);
   const bounce=bell((sx+.020)/.068)*bell((sy-.033)/.061)*bell((sz+.045)/.065);
   const specimen=state.raster.mineral?.[k]===z;
   const power=(specimen?.65:.78)*beam+(specimen?.076:.36)*bounce;
   r+=(277-0.59*r)*power;g+=(158-.32*g)*power;b+=(63-.09*b)*power;
   if(specimen){
    const height=clamp(.55+11.8*sy);
    const glint=bell((sy-.032)/.008)*height;
    const seam=sy+1.19*sx+.19*sz-.003;
    const violet=bell(seam/.00124)+.27*bell(seam/.0062)+.14*bell(seam/.013);
    const flare=bell((sx+.006)/.0054)*bell((sy+.004)/.006);
    r+=29*height+31*glint+violet*123+flare*48;
    g+=17*height+28*glint+violet*75+flare*35;
    b+=22*height+23*glint+violet*196+flare*45;
   }
  }
  if(d>8&&z){
   const far=smooth((d-8)/20);
   r=lerp(r,25+.44*r,far);g=lerp(g,38+.47*g,far);b=lerp(b,33+.41*b,far);
  }
  const edge=h*h+t*t,fall=1-.55*edge;
  pixels[l]=r*fall;pixels[l+1]=g*fall;pixels[l+2]=b*fall;
 }
}
