'use strict';

// jump_gateL.cmp, in the solar's local metre frame. Both dock points are on
// the same side of the casing. The server compares the two fitted mounts.
const builtGateDockPoint1=[1.539,1.793,-609.506],builtGateDockPoint2=[1.539,1.793,-702.500];
const builtGateDockRadius=225,builtGateDockHeading=Math.cos(Math.PI/8);

function insideBuiltGateDock(gate,pos){
 return dist(pilotHoleDockPoint(pos),builtGatePoint(gate,builtGateDockMount))<builtGateDockRadius;
}
function newBuiltGateApproach(gate){
 const b=V.basis(gate.yaw,gate.pitch,gate.roll),local=localWeaponAxis(V.sub(flight.pos,gate.pos),b);
 const [x,y,z]=local,side=x<builtGateDockPoint1[0]?-1:1;
 // DockBehavior, state 2: two thirds of the object's radius to the near
 // side, up to 128 m vertically, 136 m behind Point01. The extra aft fix
 // gives our physical hull clearance when the pilot arrives behind the gate.
 const flank=builtGateDockPoint1[0]+side*(600*2/3);
 const spread=builtGateDockPoint1[1]+(Math.random()*2-1)*128;
 const fringe=[flank,spread,builtGateDockPoint1[2]-136];
 const path=[];
 if(z>builtGateDockPoint2[2]&&z<builtGateDockMount[2]&&Math.hypot(x-builtGateDockMount[0],y-builtGateDockMount[1])<60){
  if(z<builtGateDockPoint1[2]-10)path.push(builtGateDockPoint1);
 }else{
  if(z>builtGateDockPoint2[2]){
   // Clear the rear end before traversing the flank if the ship starts
   // inside the projected cross-section. Preserve the local side otherwise.
   const rear=343+Math.max(64,pilotModelRadius()+45);
   if(z>0&&Math.abs(x)<330&&Math.abs(y)<330&&z<rear)path.push([x,y,rear]);
   if(z>0)path.push([flank,spread,Math.max(Math.min(z,rear+64),rear)]);
   path.push(fringe);
  }
  path.push(builtGateDockPoint2,builtGateDockPoint1);
 }
 path.push(builtGateDockMount);
 return {gate:gate.builtGate.id,points:path,at:0};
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
