'use strict';

// Scripted ships follow a position in time. Heading, bank, pitch and drive
// power are derived from that motion, so a craft leans into the turn it is
// making and burns only while it is gaining speed.

// A cubic B-spline through the neighbourhood of its control points. The
// curvature is continuous, which keeps the bank free of sudden jumps. The
// first and last points are reached exactly.
function splinePath(points){
 const c=[points[0],points[0],...points,points.at(-1),points.at(-1)],spans=c.length-3,steps=Math.max(64,spans*64);
 const at=u=>{
  const s=clamp(u,0,1)*spans,i=Math.min(spans-1,Math.floor(s)),t=s-i,t2=t*t,t3=t2*t;
  const w=[(1-3*t+3*t2-t3)/6,(4-6*t2+3*t3)/6,(1+3*t+3*t2-3*t3)/6,t3/6];
  return [0,1,2].map(k=>w[0]*c[i][k]+w[1]*c[i+1][k]+w[2]*c[i+2][k]+w[3]*c[i+3][k]);
 };
 const reach=[0];let last=at(0);
 for(let i=1;i<=steps;i++){const q=at(i/steps);reach.push(reach[i-1]+dist(last,q));last=q}
 return {length:reach[steps],at(s){
  if(s>=reach[steps]){
   // Carry on along the final heading instead of stopping at the last point.
   const a=at(1-1/steps);return V.add(last,V.mul(V.unit(V.sub(last,a)),s-reach[steps]));
  }
  if(s<=0)return at(0);
  let lo=0,hi=steps;while(hi-lo>1){const m=(lo+hi)>>1;if(reach[m]<=s)lo=m;else hi=m}
  return at((lo+(s-reach[lo])/Math.max(1e-9,reach[hi]-reach[lo]))/steps);
 }};
}
// Distance covered under a list of [time,speed] marks. Speed eases from one
// mark to the next, so acceleration begins and ends at zero.
function speedCourse(marks){
 return t=>{
  let s=0;
  if(t<=marks[0][0])return 0;
  for(let i=1;i<marks.length;i++){
   const [t0,v0]=marks[i-1],[t1,v1]=marks[i],d=t1-t0,q=clamp((t-t0)/d,0,1);
   s+=d*(v0*q+(v1-v0)*(q**3-q**4/2));
   if(t<t1)return s;
  }
  return s+(t-marks.at(-1)[0])*marks.at(-1)[1];
 };
}
// place(t) gives a position. `hold` fixes the heading while the ship is
// berthed or sliding sideways on its thrusters: {axis,from,to}.
function flyPose(place,t,{gravity=26,bank=1.05,hold=null}={}){
 const h=.22,wide=.55,pos=place(t),vel=V.mul(V.sub(place(t+h),place(t-h)),1/(2*h));
 const push=V.mul(V.add(V.sub(place(t+wide),pos),V.sub(place(t-wide),pos)),1/(wide*wide));
 const speed=V.len(vel);
 let nose=speed>.01?V.mul(vel,1/speed):null;
 if(hold){
  const free=smoothStep(clamp((t-hold.from)/(hold.to-hold.from),0,1));
  nose=free<=0||!nose?hold.axis:V.unit(V.mix(hold.axis,nose,free));
 }
 nose??=[0,0,1];
 const yaw=Math.atan2(nose[0],nose[2]),pitch=Math.asin(clamp(nose[1],-1,1)),flat=V.basis(yaw,pitch);
 const roll=clamp(-Math.atan2(V.dot(push,flat[0]),gravity),-bank,bank);
 return {pos,vel,speed,push:V.dot(push,nose),slide:V.dot(push,flat[0]),basis:V.basis(yaw,pitch,roll),yaw,pitch,roll};
}
// Drive plume from forward acceleration, with a little power to cruise.
function drivePower(pose,cruise=.34,full=14){return clamp(cruise+pose.push/full,.06,1.35)}
// A straight run at one speed, for craft seen only while crossing a view.
function steadyTrack(from,to,speed,seconds){
 const delta=V.sub(to,from),axis=V.unit(delta);
 return {pos:V.add(from,V.mul(axis,clamp(speed*seconds,0,V.len(delta)))),basis:V.basis(Math.atan2(axis[0],axis[2]),Math.asin(axis[1]))};
}

// Traffic and patrol routes steer with yaw and pitch alone. Lean each hull
// into its turn unless its own controller sets the roll, as fighters, berths
// and formations do. Heavy ships lean less and more slowly.
const bankRecords=new WeakMap();
function bankTraffic(dt){
 if(!(dt>0))return;
 for(const e of world){
  if(e.dead||e.docked||e.model==null||!isFlightVessel(e))continue;
  const yaw=e.yaw||0,roll=e.roll||0;
  let q=bankRecords.get(e);
  if(!q){bankRecords.set(e,{yaw,roll,owned:0,rate:0});continue}
  const turn=clamp(normAngle(yaw-q.yaw)/dt,-2.5,2.5);
  q.yaw=yaw;
  if(Math.abs(normAngle(roll-q.roll))>1e-9)q.owned=1.5;
  q.owned=Math.max(0,q.owned-dt);
  const speed=V.len(e.vel||[0,0,0]);
  if(q.owned||e.npcPort||e.npcLane||e.retired){q.roll=roll;q.rate=0;continue}
  const heavy=e.capital?2:e.scale>4.5?1:0,most=[.95,.36,.10][heavy];
  q.rate+=(turn-q.rate)*(1-Math.exp(-dt*5));
  const lean=speed<10?0:clamp(-Math.atan2(speed*q.rate,[38,70,160][heavy]),-most,most);
  // A level ship which is not turning keeps its exact attitude.
  if(Math.abs(lean)<1e-3&&Math.abs(roll)<1e-3){q.roll=roll;continue}
  e.roll=q.roll=roll+(lean-roll)*(1-Math.exp(-dt*[3,1.8,.8][heavy]));
 }
}
