'use strict';

// The ship carries this emitter through the receiving brake. A short pulse
// produces the lateral flare visible from the rear camera as the air field pushes it ahead.
const emergenceKeys=[[-.05791,1.39005],[.0351,1.648],[.1059,1.377],[.1413,1.559],[.2249,1.562],
 [.2314,1.457],[.3021,1.302],[.3633,1.454],[.3761,1.594],[.4405,1.431]];
let emergenceField;
function emergenceSamples(){
 if(emergenceField)return emergenceField;
 const hz=240,dt=1/hz,decay=Math.exp(-4*dt),samples=[{speed:0,z:0}],births=[];
 let count=0;
 for(let i=1;i<=2*hz;i++){
  const t=(i-.5)*dt,q=clamp(t/.60134,0,1),a=1-q;
  // Cubic magnitude ramp, from 1002 m/s with a falling tangent to 1.24 m/s.
  const wind=a*a*a*1002+3*a*a*q*(1002-1000.25*.60134/2)+(3*a*q*q+q*q*q)*1.243;
  const prev=samples[i-1],speed=wind+(prev.speed-wind)*decay;
  const z=prev.z+wind*dt+(prev.speed-wind)*(1-decay)/4;
  samples.push({speed,z});
  const rate=225.32*(1-smoothStep(clamp((t+.003485)/.405372,0,1))),emitted=count+dt*rate;
  for(let n=Math.floor(count)+1;n<=emitted;n++){
   const birth=((i-1)+(n-count)/(emitted-count))*dt;
   let k=1;while(k<emergenceKeys.length-1&&emergenceKeys[k][0]<birth)k++;
   const [t0,v0]=emergenceKeys[k-1],[t1,v1]=emergenceKeys[k];
   const life=v0+(v1-v0)*smoothStep(clamp((birth-t0)/(t1-t0),0,1));
   births.push({birth,life});
  }
  count=emitted;
 }
 return emergenceField={hz,samples,births};
}
function emergenceMotion(time,field){
 const f=clamp(time*field.hz,0,field.samples.length-1),i=Math.floor(f),a=field.samples[i],b=field.samples[Math.min(i+1,field.samples.length-1)];
 return {speed:a.speed+(b.speed-a.speed)*(f-i),z:a.z+(b.z-a.z)*(f-i)};
}
function renderHoleEmergence(r,t){
 if(t?.passagePhase!=='in'||!r.card)return;
 const clock=t.age-holeTunnelIn;if(clock<=0||clock>=2)return;
 const field=emergenceSamples(),now=emergenceMotion(clock,field);
 for(const [i,particle] of field.births.entries()){
  const age=clock-particle.birth;if(age<0)break;if(age>=particle.life)continue;
  const birth=emergenceMotion(particle.birth,field),drag=(1-Math.exp(-4*age))/4;
  const z=now.z-birth.z-birth.speed*drag,seed=t.tunnelSeed+Math.imul(i+1,14431);
  const angle=2*Math.PI*holeHash(seed),radius=59.449+(90-59.449)*holeHash(seed+1)+.3995*drag;
  // In the photographed chase view the flare fans out either side of the keel.
  // The near and far parts of its ring overlap as they recede toward the horizon.
  const pos=mountToWorld([radius*Math.cos(angle),0,z+radius*Math.sin(angle)],flight.pos,flight.direction,1);
  const q=smoothStep(age/particle.life);
  submitHoleActivationCard(r,'exit-'+Math.round(8*q),pos,40,1-.99876*q);
 }
}
// An independent reconstruction of the soft, warm planet-flare card.
// The emitter tints it from lavender toward white as the particle expires.
function emergenceCard(name){
 const q=Number(name.slice(5))/8,n=128,canvas=document.createElement('canvas');
 canvas.width=canvas.height=n;const ctx=canvas.getContext('2d'),map=ctx.createImageData(n,n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(x+.5-n/2)/(n/2),dy=(y+.5-n/2)/(n/2),r=Math.min(1,Math.hypot(dx,dy));
  const at=4*(y*n+x),haze=Math.exp(-1.35*r*r),tint=.4902+.5098*q;
  map.data[at]=(112+136*haze)*tint;map.data[at+1]=(91+149*haze)*tint;map.data[at+2]=46+141*haze;
  map.data[at+3]=234*(1-smoothStep(r));
 }
 ctx.putImageData(map,0,0);return canvas;
}
