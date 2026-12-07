'use strict';

// EW06 assigns circle_green_lens_flare only to the blue-white companion.
// Columns are distance along the flare axis, radius multiplier and RGBA.
const gammaLensBeads=[
 [.13,1,0,1,.4,.05],[.14,.9,0,.3,2,.05],[.21,1.2,.2,.8,.3,.05],
 [.22,.5,.3,.9,.5,.10],[.33,.9,0,.9,.5,.10],[.47,.4,.2,1,.8,.10],
 [.55,.6,.2,.9,.4,.05],[.57,1.5,.4,.8,.2,.10],[.58,.5,.4,.8,.2,.10],
 [.65,.5,.4,1,.2,.05]
];
const gammaLensHistory=new WeakMap();
const gammaLensSpokes=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6),-Math.sin(i*Math.PI/6)]);
function gammaFieldObscures(eye,sun){
 // Equal X/Z radii make the source's −80° yaw immaterial.
 const scale=p=>[(p[0]-4388)/40000,p[1]/20000,(p[2]-15324)/40000];
 return segmentGap(scale(eye),scale(sun),[0,0,0])<=1;
}
function gammaLensBlockers(cam,star,depth){
 const result=[];
 for(const e of world){
  if(e===star||e.dead||e.docked||e.kind==='hole')continue;
  if(!['planet','station','rock','wreck','gate','lane'].includes(e.kind)&&!isFlightVessel(e))continue;
  const radius=isFlightVessel(e)?vesselReach(e):e.r;
  const z=V.dot(V.sub(e.pos,cam.eye),cam.basis[2]);
  if(z+radius>0&&z-radius<=depth&&radius/Math.max(.1,z)>.65*6000/depth)
   result.push(e);
 }
 if(flight.view!=='cockpit')result.push(flight);
 return result;
}
function gammaSampleVisible(eye,axis,range,blockers){
 for(const e of blockers){
  let hit;
  if(e===flight)hit=orientedMeshContact(shipMesh(ship().model),e.pos,V.basis(e.yaw,e.pitch,e.roll),pilotHullScale,eye,axis,range)?.distance;
  else if(e.kind==='planet')hit=raySphere(eye,axis,e.pos,e.r);
  else if(plainVesselHull(e))hit=vesselSurfaceContact(e,eye,axis,range)?.distance;
  else hit=entityRayHit(eye,axis,e);
  if(hit!=null&&hit<=range)return false;
 }
 return true;
}
function gammaLensFrame(r,w,h,star,time){
 const cam=r.cam,q=r.project(star.pos),x=q.x*w,y=q.y*h;
 const focal=w/(2*r.lens[0]),rad=6000*focal/Math.max(.1,q.z);
 const covered=!!(transit?.e?.kind==='lane'||gammaFieldObscures(cam.eye,star.pos));
 let state=gammaLensHistory.get(star);
 if(!state){
  state={time,zone:+covered,intensity:0,samples:Array(25).fill(0)};
  gammaLensHistory.set(star,state);
 }
 const dt=Math.max(0,time-state.time);state.time=time;
 const approach=(v,to,step)=>v+clamp(to-v,-step,step);
 state.zone=approach(state.zone,+covered,dt/2);
 const lod=rad<8?0:rad<15?1:rad<25?2:rad<40?3:rad<60?4:5;
 const from=cam.eye,range=dist(from,star.pos),margin=Math.max(50,2*rad);
 const inView=q.z>0&&x>-margin&&x<w+margin&&y>-margin&&y<h+margin;
 const blockers=inView&&state.zone<1?gammaLensBlockers(cam,star,q.z):[];
 const samples=state.samples;
 function sample(index,sx,sy,base){
  let visible=false;
  if(inView&&state.zone<1&&sx>-margin&&sx<w+margin&&sy>-margin&&sy<h+margin){
   const dir=V.unit(V.add(cam.basis[2],V.add(V.mul(cam.basis[0],(sx-w/2)/focal),V.mul(cam.basis[1],(h/2-sy)/(h/(2*r.lens[1]))))));
   visible=gammaSampleVisible(from,dir,range,blockers);
  }
  samples[index]=approach(samples[index],visible?base:0,dt*4);
 }
 sample(0,x,y,1);
 function ring(start,radius,stride){
  for(let i=0;i<12;i+=stride){
   const [c,s]=gammaLensSpokes[i],neighbor=start===1&&lod>=3?samples[13+i]:samples[0];
   sample(start+i,x+radius*c,y+radius*s,(neighbor+1)*.5);
  }
  for(let i=0;i<12;i++)if(i%stride){
   const j=i-i%stride,t=(i-j)/stride;
   samples[start+i]=(1-t)*samples[start+j]+t*samples[start+(j+stride)%12];
  }
 }
 if(lod>=3)ring(13,rad*.5,lod===5?1:2);
 if(lod>0)ring(1,rad,lod===1?4:lod<=3?2:1);
 const count=lod===0?0:lod<3?12:24;
 let visibility=samples[0];
 if(count){
  const middle=count===12?.2:.1;
  visibility*=middle;
  for(let i=1;i<=count;i++)visibility+=(1-middle)*samples[i]/count;
 }
 state.intensity=approach(state.intensity,visibility,dt);
 const fade=clamp(((x-w/2)**2+(y-h/2)**2)/((w*.1)**2),0,1);
 const visible=q.z>0?1-state.zone:0;
 const half=clamp(rad,15,100)*(1-(1-state.intensity)**2)*visible;
 return {x,y,rad,visible,visibility,zone:state.zone,half,fade,samples,lod};
}
function gammaLensLayout(frame,w,h){
 const {x,y,half,fade}=frame;
 return gammaLensBeads.map(([t,size,red,green,blue,alpha])=>({
  x:x+3*t*(w/2-x),y:y+3*t*(h/2-y),half:half*size,red,green,blue,alpha:Math.floor(255*fade*alpha)/255
 }));
}
const gammaLensSprites=new Map();
function gammaLensSprite(key,red=1,green=1,blue=1){
 if(gammaLensSprites.has(key))return gammaLensSprites.get(key);
 const img=document.createElement('canvas');img.width=img.height=96;
 const g=img.getContext('2d'),pixels=g.createImageData(96,96),glow=key==='glow';
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const u=(x-47.5)/48,v=(y-47.5)/48,d=Math.hypot(u,v),i=4*(y*96+x);
  const spike=Math.exp(-Math.abs(u*v)*55)*Math.exp(-d*6);
  const intensity=glow?(Math.exp(-d*5)+.5*spike)*Math.max(0,1-d):
   d<1?(.40+.43*Math.exp(-((d-.86)**2)/.004))*clamp((1-d)*18,0,1):0;
  // Win3DColor4f clamps each source channel when packing its ARGB vertex.
  pixels.data[i]=255*red;pixels.data[i+1]=255*green;pixels.data[i+2]=255*blue;
  pixels.data[i+3]=255*clamp(intensity,0,1);
 }
 g.putImageData(pixels,0,0);gammaLensSprites.set(key,img);return img;
}
// The donor corona shades its centre and two concentric rings independently.
// Use the same samples on the reconstructed white spike so a planet's limb
// can cover one side while the opposite side remains visible.
let gammaMaskedGlow;
function gammaGlowSprite(frame){
 const sprite=gammaLensSprite('glow');
 if(frame.lod===0||frame.visibility>1-1e-8)
  return [sprite,frame.visibility];
 if(!gammaMaskedGlow){
  const img=document.createElement('canvas');img.width=img.height=sprite.width;
  const ctx=img.getContext('2d'),size=img.width;
  const rgba=sprite.getContext('2d').getImageData(0,0,size,size);
  const alpha=new Uint8Array(size*size),sectors=new Float32Array(alpha.length),radii=new Float32Array(alpha.length);
  for(let i=0;i<alpha.length;i++){
   const x=(i%size+.5)*2/size-1,y=(Math.floor(i/size)+.5)*2/size-1;
   alpha[i]=rgba.data[i*4+3];
   sectors[i]=(Math.atan2(-y,x)*6/Math.PI+12)%12;
   radii[i]=Math.min(1,Math.hypot(x,y));
  }
  gammaMaskedGlow={img,ctx,rgba,alpha,sectors,radii};
 }
 const {img,ctx,rgba,alpha,sectors,radii}=gammaMaskedGlow,samples=frame.samples;
 for(let i=0;i<alpha.length;i++){
  const j=Math.floor(sectors[i])%12,k=(j+1)%12,f=sectors[i]-Math.floor(sectors[i]),r=radii[i];
  const edge=samples[1+j]*(1-f)+samples[1+k]*f;
  const mid=frame.lod<3?(samples[0]+edge)*.5:samples[13+j]*(1-f)+samples[13+k]*f;
  const visible=r<.5?samples[0]+(mid-samples[0])*r*2:mid+(edge-mid)*(r*2-1);
  rgba.data[i*4+3]=Math.round(alpha[i]*visible);
 }
 ctx.putImageData(rgba,0,0);return [img,1];
}
function drawGammaLens(r,g,w,h){
 const star=world.find(e=>e.gammaStar==='companion');if(!star||!w||!h)return;
 const f=gammaLensFrame(r,w,h,star,simTime);if(!f.visible)return;
 g.save();g.globalCompositeOperation='lighter';
 if(f.visibility>0){
  const half=f.rad*2;
  const [image,opacity]=gammaGlowSprite(f);
  g.globalAlpha=.5*f.visible*opacity;
  g.drawImage(image,f.x-half,f.y-half,half*2,half*2);
 }
 if(f.half>0&&f.fade>0)for(const bead of gammaLensLayout(f,w,h)){
  const {x,y,half,red,green,blue,alpha}=bead;
  if(!alpha||x+half<0||x-half>w||y+half<0||y-half>h)continue;
  g.globalAlpha=alpha;
  g.drawImage(gammaLensSprite([red,green,blue].join(),red,green,blue),x-half,y-half,2*half,2*half);
 }
 g.restore();
}
