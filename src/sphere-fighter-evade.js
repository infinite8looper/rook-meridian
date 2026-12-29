'use strict';

// The autonomous EvadeBehavior watches a nearby enemy ship. Its angular gate
// uses that ship, while DodgeMissileIdea steers against the incoming missile.
function sphereEvadeWatch(e,radius){
 let nearest=null,best=Infinity;
 function consider(ship,otherRadius){
  const gap=dist(e.pos,ship.pos);
  if(gap<best&&gap-radius-otherRadius<250){nearest=ship;best=gap}
 }
 if(p.hull>0)consider(flight,pilotModelRadius());
 for(const ship of flightActors()){
  if(ship.expeditionRole&&!ship.expeditionFoe&&!ship.dead&&!ship.docked&&isFlightVessel(ship))
   consider(ship,contactTree(vesselHullMesh(ship)).radius*ship.scale);
 }
 return nearest;
}

function sphereMissileBreakDirection(e,round){
 const sight=V.unit(V.sub(round.pos,e.pos)),[,up,forward]=V.basis(e.yaw,e.pitch,e.roll);
 // The donor's matrix column 2 points aft. The sphere uses native world XYZ.
 return V.unit(V.cross(sight,Math.abs(V.dot(sight,forward))>=Math.fround(.7)?up:V.mul(forward,-1)));
}

function flySphereMissileEvade(e,state,incoming,dt){
 if(!incoming||incoming.time>1)return false;
 const radius=contactTree(vesselHullMesh(e)).radius*e.scale;
 const watch=state.evade?.watch;
 const hostile=watch==='pilot'?p.hull>0&&flight:watch?expeditionShip(watch):sphereEvadeWatch(e,radius);
 const forward=V.basis(e.yaw,e.pitch,e.roll)[2];
 if(!hostile||hostile.docked||V.dot(forward,V.unit(V.sub(hostile.pos,e.pos)))>=Math.fround(.707))return false;
 const evade=state.evade??={watch:hostile===flight?'pilot':hostile.expeditionRole,rates:[0,0,0]};
 const desired=sphereMissileBreakDirection(e,incoming.round);
 const yawError=normAngle(Math.atan2(desired[0],desired[2])-e.yaw);
 const pitchError=Math.atan2(desired[1],Math.hypot(desired[0],desired[2]))-e.pitch;
 // Meridian's steering maps the desired banked attitude to pitch/yaw/roll.
 // Source hull torque, angular drag and inertia set the rate and response time.
 const errors=[yawError,pitchError,normAngle(-clamp(yawError,-Math.PI/2,Math.PI/2)-e.roll)];
 const lag=8400/41000,decay=Math.exp(-dt/lag);
 const turn=errors.map((error,i)=>{
  const rate=(i===2?58000:43000)/41000*clamp(error*2,-1,1);
  const prior=evade.rates[i];
  evade.rates[i]=rate+(prior-rate)*decay;
  return rate*dt+(prior-rate)*lag*(1-decay);
 });
 e.yaw=normAngle(e.yaw+turn[0]);
 e.pitch=clamp(e.pitch+turn[1],-Math.PI/2,Math.PI/2);
 e.roll=normAngle(e.roll+turn[2]);
 // Engine plus thruster (48k + 72k), mass 150, total drag 600.
 const thrust=V.mul(V.basis(e.yaw,e.pitch,e.roll)[2],200),time=150/600;
 const drag=Math.exp(-dt/time),prior=V.sub(e.vel,thrust);
 const next=V.add(e.pos,V.add(V.mul(thrust,dt),V.mul(prior,time*(1-drag))));
 const exterior=e.innerRaid==null,solids=flightActors().filter(q=>q.spherePart&&!q.dead);
 const clear=cityPatrolClear(e.pos,next,solids,radius,exterior,true)&&
  hazardZones.every(q=>!q.star?.lethalRadius||spherePatrolBodyClear(e.pos,next,q.pos,q.star.lethalRadius+radius))&&
  nearbyFlightScene(e.pos,dist(e.pos,next)+radius).every(q=>q.kind!=='rock'||q.dead||spherePatrolBodyClear(e.pos,next,q.pos,q.r+radius));
 if(clear){e.pos=next;e.vel=V.add(thrust,V.mul(prior,drag))}
 else e.vel=[0,0,0];
 return true;
}
