'use strict';

// Timing and dimensions of the four attached emitters in gf_jumpgate.ale.
// The first four stages draw from three emission curves. Each curve settles
// to a constant rate, so a gate occupied for hours costs the same as a new one.
const gateGlowStreams=[
 {at:1,z:-490.196,radius:130,life:3,from:0,to:79.591,begin:.00294,end:3.00958},
 {at:3,z:-328.605,radius:130,life:.305897,from:350.696,to:49.723,begin:1.97585,end:5.04914},
 {at:5,z:-100.968,radius:130,life:.305897,from:350.696,to:49.723,begin:1.97585,end:5.04914},
 {at:7,z:120.500,radius:70,life:2,from:70.274,to:20.187,begin:2.462,end:4.019}
];
function gateGlowBirthCount(stream,t){
 if(t<=0)return 0;
 const span=stream.end-stream.begin,u=clamp((t-stream.begin)/span,0,1);
 // Integral of a cubic Hermite rate with zero slopes at its two knots.
 return stream.from*Math.min(t,stream.end)+(stream.to-stream.from)*span*u*u*u*(1-u*.5)+stream.to*Math.max(0,t-stream.end);
}
function gateGlowBirthTime(stream,number){
 const endCount=gateGlowBirthCount(stream,stream.end);
 if(number>endCount)return stream.end+(number-endCount)/stream.to;
 if(!stream.births){
  stream.births=[0];
  for(let i=1;i<=endCount;i++){
   let lo=stream.births[i-1],hi=stream.end;
   for(let step=0;step<18;step++){const mid=(lo+hi)*.5;if(gateGlowBirthCount(stream,mid)<i)lo=mid;else hi=mid}
   stream.births.push((lo+hi)*.5);
  }
 }
 return stream.births[number];
}
function gateGlowEnvelope(q,peak){return q<peak?q/peak:(1-q)/(1-peak)}
function drawBuiltGateGlow(e,r,t){
 const door=e.builtDoor;
 if(!door||!r.card||builtGateDoorTime(e,t)<=0)return;
 const origin=door.lightStart??door.start,elapsed=t-origin,allowed=Math.min(t,door.lightStop??door.closeAt)-origin;
 if(allowed<=1)return;
 const basis=V.basis(e.yaw,e.pitch,e.roll),seed=hash(e.builtGate.id),scale=e.builtScale??1;
 const point=(x,y,z)=>mountToWorld([1.039+x,-.136+y,z],e.pos,basis,scale);
 for(const [stage,stream] of gateGlowStreams.entries()){
  if(allowed<=stream.at)break;
  const clock=elapsed-stream.at,first=Math.floor(gateGlowBirthCount(stream,clock-stream.life))+1,last=Math.floor(gateGlowBirthCount(stream,clock));
  for(let i=first;i<=last;i++){
   const age=clock-gateGlowBirthTime(stream,i),q=age/stream.life;
   if(q<=0||q>=1)continue;
   const angle=2*Math.PI*holeHash(seed+stage*19841+Math.imul(i,4967));
   // The 700 m/s air field acts along the bore, with a one-second response.
   const z=stream.z+(stage===0?700*(age+Math.expm1(-age)):0);
   const radius=stream.radius+(stage===3?-60:stage===0?.1:-.05956)*age;
   const pos=point(radius*Math.cos(angle),radius*Math.sin(angle),z);
   const knee=stage===3?.19176:.22248,initial=stage===3?19.839:80,smaller=stage===3?11.867:10.547;
   const size=stage===1||stage===2?50*(1-q):q<knee?initial+(smaller-initial)*q/knee:smaller*(1-q)/(1-knee);
   const alpha=gateGlowEnvelope(q,stage===1||stage===2?.47265:.12872);
   submitHoleActivationCard(r,'gate-'+Math.round(8*q),pos,2*size*scale,alpha);
  }
 }
 if(allowed<=9)return;
 const age=elapsed-9;
 if(age<.199){
  const size=500*gateGlowEnvelope(age/.199,.493);
  submitHoleActivationCard(r,'ring',point(0,0,120.5),2*size*scale,1);
 }
 // The end vortex uses planes normal to the velocity of a spherical emitter.
 const hz=17.957;
 for(let i=Math.floor(Math.max(0,age-2)*hz)+1;i<=Math.floor(age*hz);i++){
  const life=age-i/hz,q=life/2,angle=2*Math.PI*holeHash(seed+Math.imul(i,10567));
  const y=2*holeHash(seed+Math.imul(i,6491))-1,radial=Math.sqrt(1-y*y);
  const dir=[radial*Math.cos(angle),y,radial*Math.sin(angle)],extent=1+10*life;
  const side=V.unit(V.cross(dir,Math.abs(y)<.95?[0,1,0]:[1,0,0])),up=V.cross(dir,side);
  const plane=[side,up].map(axis=>worldWeaponAxis(axis,basis));
  submitHoleActivationCard(r,'gate-vortex',point(dir[0]*extent,dir[1]*extent,120.5+dir[2]*extent),1200*q*scale,1-q,plane);
 }
}

let gateVortexMaterial,gateVortexQueued=false;
function gateVortexImage(rows=256){
 const side=256;
 if(!gateVortexMaterial){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=side;
  const ctx=canvas.getContext('2d');
  gateVortexMaterial={canvas,ctx,pixels:ctx.createImageData(side,side),row:0};
 }
 const material=gateVortexMaterial,{canvas,ctx,pixels}=material;
 if(!pixels)return canvas;
 const end=Math.min(side,material.row+rows);
 for(let y=material.row;y<end;y++)for(let x=0;x<side;x++){
  const u=2*(x+.5)/side-1,v=2*(y+.5)/side-1,r=Math.hypot(u,v),a=Math.atan2(v,u);
  const twist=a+3.7*r+1.1*(holeNoise(4*u+3,4*v-7)-.5);
  const xRing=r*Math.cos(twist),yRing=r*Math.sin(twist);
  const cloud=holeCloudGrain(xRing*9+12,yRing*14-4);
  const grit=holeNoise(xRing*39+11,yRing*58-17);
  const knots=clamp((cloud+.21*grit-.42)*2.6,0,1);
  const arms=(.5+.5*Math.cos(3*twist+7*cloud))**3;
  const glow=Math.exp(-1.7*r*r)*clamp(1-r,0,1)**1.4*(.03+knots*knots*(.16+.68*arms));
  // The emitter's yellow tint multiplies a pale blue-gray cloud texture.
  const cool=clamp(1-r,0,1),i=4*(y*side+x);
  pixels.data[i]=204*(1-.15*cool);pixels.data[i+1]=204*(1-.11*cool);
  pixels.data[i+2]=130;pixels.data[i+3]=255*glow;
 }
 material.row=end;
 if(end<side)return null;
 ctx.putImageData(pixels,0,0);material.pixels=null;return canvas;
}

// Spread the texture bake across idle slices before an occupied terminal needs it.
function warmGateVortex(){
 if(gateVortexQueued||typeof HTMLCanvasElement==='undefined')return;
 gateVortexQueued=true;
 const schedule=typeof requestIdleCallback==='function'?fn=>requestIdleCallback(fn,{timeout:180}):fn=>setTimeout(fn,16);
 const advance=()=>{if(!gateVortexImage(12))schedule(advance)};
 schedule(advance);
}
