'use strict';
function startNpcPortVisit(e,port){
 if(e.patrol||e.mission||!['station','planet'].includes(port.kind))return false;
 const axis=V.unit(V.sub(e.pos,port.pos));if(V.len(axis)<.1)return false;
 e.npcPort={port:port.id,phase:'approach',age:0,duration:3.5,axis,start:e.pos.slice(),end:V.add(port.pos,V.mul(axis,port.r*.25)),velocity:(e.vel||[0,0,0]).slice(),yaw:e.yaw||0,pitch:e.pitch||0,roll:e.roll||0};
 if(flight.auto===e.id&&flight.autoMode==='formation'){manualFlight();flight.throttle=0;notify('Formation leader docking · request your own clearance');}
 e.routeWait=6;e.cruise=false;e.cruiseCharge=0;return true;
}
function npcPortPose(s,age){
 const q=clamp(age/s.duration,0,1),q2=q*q,q3=q2*q,exit=s.phase==='launch'?V.mul(s.axis,35):[0,0,0];
 return {pos:V.add(V.mix(s.start,s.end,3*q2-2*q3),V.add(V.mul(s.velocity,s.duration*(q3-2*q2+q)),V.mul(exit,s.duration*(q3-q2)))),vel:V.add(V.mul(V.sub(s.end,s.start),6*q*(1-q)/s.duration),V.add(V.mul(s.velocity,3*q2-4*q+1),V.mul(exit,3*q2-2*q)))};
}
function updateNpcPort(e,dt){
 const s=e.npcPort;if(!s)return false;const port=getE(s.port);
 if(!port||(!e.docked&&(e.retaliating||e.aggressed))){e.npcPort=null;e.docked=false;e.routeWait=0;e.routeDestination=null;return false;}
 s.age=Math.min(s.duration,s.age+dt);
 if(s.phase==='docked'){
  if(s.age<s.duration)return true;
  e.cargo=null;e.cargoAge={};e.cargoReleased=false;e.routeLeg=(e.routeLeg||0)+1;npcCargo(e);
  const start=V.add(port.pos,V.mul(s.axis,port.r*.25));Object.assign(s,{phase:'launch',age:0,duration:3,start,end:V.add(port.pos,V.mul(s.axis,port.r+145)),velocity:[0,0,0],yaw:Math.atan2(s.axis[0],s.axis[2]),pitch:Math.asin(s.axis[1]),roll:0});e.pos=start;e.yaw=s.yaw;e.pitch=s.pitch;e.docked=false;return true;
 }
 const pose=npcPortPose(s,s.age),heading=V.mul(s.axis,s.phase==='approach'?-1:1),blend=smoothStep(Math.min(1,s.age/1.5));
 e.pos=pose.pos;e.vel=pose.vel;e.yaw=s.yaw+normAngle(Math.atan2(heading[0],heading[2])-s.yaw)*blend;e.pitch=s.pitch+(Math.asin(clamp(heading[1],-1,1))-s.pitch)*blend;e.roll=s.roll*(1-blend);
 if(s.age>=s.duration){if(s.phase==='approach'){s.phase='docked';s.age=0;s.duration=6;e.docked=true;e.vel=[0,0,0];if(focusId===e.id)focusId=null;if(flight.auto===e.id)manualFlight();}else{e.npcPort=null;e.routeWait=0;e.routePrevious=port.id;e.routeDestination=null;e.routeLaneUsed=[];}}
 return true;
}
