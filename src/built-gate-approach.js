'use strict';

// jump_gateL.cmp, in the solar's local metre frame. Both dock points are on
// the same side of the casing. The server compares the two fitted mounts.
const builtGateDockPoint1=[1.539,1.793,-609.506],builtGateDockPoint2=[1.539,1.793,-702.500];
const builtGateDockRadius=225,builtGateDockHeading=Math.cos(Math.PI/8);

// Retail has one set of docking fixes. Use the same line on the near face
// for two-way pilot traffic. Old airborne approach records target the native face.
function builtGateTravelSign(gate,pos){
 const route=flight.builtApproach;
 if(route?.gate===gate.builtGate.id)return route.travelSign===-1?-1:1;
 const normal=V.basis(gate.yaw,gate.pitch,gate.roll)[2],z=V.dot(V.sub(pos,gate.pos),normal);
 if(Math.abs(z)>1e-7)return z>0?-1:1;
 const speed=V.dot(flight.vel,normal);
 return (Math.abs(speed)>.01?speed:V.dot(flight.direction[2],normal))<0?-1:1;
}
function builtGateFacePoint(point,sign){return [point[0],point[1],sign*point[2]]}
function insideBuiltGateDock(gate,pos){
 const sign=builtGateTravelSign(gate,pos),mount=builtGatePoint(gate,builtGateFacePoint(builtGateDockMount,sign));
 return dist(pilotHoleDockPoint(pos),mount)<builtGateDockRadius;
}
function builtGatePassageClear(gate,pos){
 if(!insideBuiltGateDock(gate,pos))return false;
 const basis=V.basis(gate.yaw,gate.pitch,gate.roll),sign=builtGateTravelSign(gate,pos);
 const [x,y]=localWeaponAxis(V.sub(pos,gate.pos),basis);
 if(Math.hypot(x-builtGateDockMount[0],y-builtGateDockMount[1])>=60)return false;
 const exit=builtGatePoint(gate,builtGateFacePoint(gateJumpExit,sign));
 // Keep moving traffic and solid scenery in the clearance check even when
 // F3 is pressed from inside the pickup sphere.
 return gateLaunchRouteClear(gate,pos,exit,V.mul(basis[2],sign),sign);
}
function gateLaunchRouteClear(gate,from,exit,axis,sign){
 const length=dist(from,exit),pilotRadius=pilotModelRadius();
 const nearby=world.filter(e=>isFlightVessel(e)&&dist(e.pos,from)<=length+60+pilotRadius+vesselReach(e)+V.len(e.vel||[0,0,0])*gateJumpLaunch+9);
 // Check the gate, nearby solids and protruding fittings on the same curve.
 const solids=world.filter(e=>!e.dead&&!isFlightVessel(e)&&dist(e.pos,from)<=length+96+Math.max(e.r||0,(e.scale||1)*7,hasFixedBerth(e)?berthOuterRadius(e):0));
 if(!nearby.length&&!solids.length)return true;
 const initial=cameraQuaternion(flight.direction),final=gateLaunchOrientation(gate,sign);
 const radius=fittedPilotSweep(from,from,{...flight,pos:from}).radius;
 const course=gateLaunchCourse(gate,from,exit,axis,true);
 // The quadratic axial and quartic lateral curves are continuous in velocity.
 // A chord's error is at most max|p''| * step² / 8. Bound it by half a metre,
 // including between the samples, and add that allowance to the swept radius.
 const error=.5,acceleration=2*V.len(course.axial)+8*V.len(course.lateral)/course.centerAt;
 const segments=Math.max(1,Math.ceil(Math.sqrt(acceleration/(8*error))));
 const paths=nearby.map(e=>({pos:e.pos,velocity:e.vel||[0,0,0],radius:pilotRadius+vesselReach(e)+8+error,previous:V.sub(from,e.pos)}));
 let previous=from;
 for(let i=1;i<=segments;i++){
  const fraction=i/segments,at=sampleGateLaunch(course,fraction).pos,time=fraction*gateJumpLaunch;
  if(solids.length){
   const center=sampleGateLaunch(course,(i-.5)/segments).center;
   const craft={...flight,pos:at,direction:cameraBasis(sphereFilmSlerp(initial,final,center))};
   if(sweepFlightSolids(previous,at,0,{solids,craft,radius}))return false;
  }
  previous=at;
  for(const path of paths){
   const relative=V.sub(at,V.add(path.pos,V.mul(path.velocity,time)));
   if(segmentGap(path.previous,relative,[0,0,0])<=path.radius)return false;
   path.previous=relative;
  }
 }
 return true;
}
// The swept radius covers a change of attitude during the turn. Steering
// still checks traffic and the changing geometry throughout each leg.
function abeamGateFixes(gate,travelSign,x,y,depth){
 const radius=fittedPilotSweep(flight.pos,flight.pos,flight).radius+12;
 const worldPoint=fix=>builtGatePoint(gate,builtGateFacePoint(fix,travelSign));
 function blocked(from,fix){
  const delta=V.sub(worldPoint(fix),from);
  return transitPilotContact(gate,{mesh(mesh,pos,basis,scale){
   return sweepHullSphere(mesh,pos,V.sub(pos,delta),basis,scale,from,radius);
  }});
 }
 // Bisect the blocked-to-clear interval to within one steering margin.
 function firstClear(low,high,obstructed){
  while(high-low>16){
   const mid=(high+low)/2;
   if(obstructed(mid))low=mid;
   else high=mid;
  }
  return high;
 }
 // A lateral arrival can merge just inside the admission sphere.
 // Leave space for the fitted mount. The actual admission still
 // requires a clear swept course and the correct heading.
 const outer=-builtGateDockPoint2[2],capture=-builtGateDockMount[2]+builtGateDockRadius-20;
 const join=range=>[builtGateDockMount[0],builtGateDockMount[1],-range];
 // Inside the coupling depth, use the nearest point on the line. A
 // pilot a few metres off the bore shouldn't back out to the far edge
 // of the sphere, brake, then turn through the same space again.
 const near=clamp(-depth,-builtGateDockMount[2],capture);
 if(!blocked(flight.pos,join(near)))return [join(near)];
 if(near<capture&&!blocked(flight.pos,join(capture)))return [join(capture)];
 // Find the first clear point along the axis. From farther out this
 // is often a straight shot, including the run down the centreline.
 const axial=blocked(flight.pos,builtGateDockPoint2)?null:
  join(firstClear(capture,outer,r=>blocked(flight.pos,join(r))));
 // The radial section can be blocked all the way out to the tip of
 // a long spar. Test both sides of it before flying out past the tip
 // and doubling back. Each bend is perpendicular to the approach plane,
 // so increasing the offset increases the length of both legs.
 const end=join(capture),dx=x-end[0],dy=y-end[1],cross=Math.hypot(dx,dy);
 const start=[x,y,depth];
 // A separate turn costs a short braking leg. Only add it if we save
 // at least that distance over the straight run down the gate axis.
 const budget=axial?dist(start,axial)+dist(axial,end)-90:Infinity;
 if(cross>200&&dist(start,end)<budget){
  const fraction=Math.min(.5,200/cross);
  const middle=V.mix(end,start,fraction);
  const clear=turn=>dist(start,turn)+dist(turn,end)<budget&&
   !blocked(flight.pos,turn)&&!blocked(worldPoint(turn),end);
  for(const reach of [45,90,135,180]){
   for(const side of [1,-1]){
    const turn=V.add(middle,V.mul([-dy,dx,0],side*reach/cross));
    if(clear(turn))return [turn,end];
    // Close to the casing, a line straight across the face can fit
    // where the second diagonal would still intersect the spar.
    turn[2]=end[2];
    if(clear(turn))return [turn,end];
   }
  }
 }
 if(axial)return [axial];
 // Both diagonals hit the casing. Clear its face before turning in.
 const bend=firstClear(-depth,capture,r=>blocked(worldPoint([x,y,-r]),join(capture)));
 const turn=[x,y,-Math.min(capture,bend+20)];
 if(!blocked(flight.pos,turn)&&!blocked(worldPoint(turn),join(capture)))return [turn,join(capture)];
 const escape=firstClear(-depth,outer,r=>blocked(worldPoint([x,y,-r]),builtGateDockPoint2));
 return [[x,y,-Math.min(outer,escape+20)],builtGateDockPoint2];
}
function newBuiltGateApproach(gate){
 const b=V.basis(gate.yaw,gate.pitch,gate.roll),[x,y,z]=localWeaponAxis(V.sub(flight.pos,gate.pos),b);
 const travelSign=builtGateTravelSign(gate,flight.pos),depth=z*travelSign,path=[];
 const cross=Math.hypot(x-builtGateDockMount[0],y-builtGateDockMount[1]);
 if(cross>=60){
  path.push(...abeamGateFixes(gate,travelSign,x,y,depth));
 }else{
  if(depth<=builtGateDockPoint2[2])path.push(builtGateDockPoint2);
  if(depth<builtGateDockPoint1[2]-10)path.push(builtGateDockPoint1);
 }
 path.push(builtGateDockMount);
 return {gate:gate.builtGate.id,points:path.map(point=>builtGateFacePoint(point,travelSign)),at:0,travelSign};
}
function builtGateApproachPoint(gate,dt=0){
 let route=flight.builtApproach;
 if(route?.gate!==gate.builtGate.id)route=flight.builtApproach=newBuiltGateApproach(gate);
 let point=builtGatePoint(gate,route.points[route.at]);
 if(route.at<route.points.length-1){
  const precise=route.at>=route.points.length-3;
  if(dist(flight.pos,point)<(precise?10:64)){
   route.at++;point=builtGatePoint(gate,route.points[route.at]);
  }
 }
 advanceGateLocation(gate,route,dt);
 return point;
}
