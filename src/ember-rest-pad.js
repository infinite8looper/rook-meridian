'use strict';
// Pl_12_pad_land_01 and Pl_12_pad_launch_01. Positions are in the original
// Y-up room. Transform the moving ship and the viewing track together when
// fitting this choreography to the occupied Meridian pad.
const emberPad=[-73.36514,.117867,-39.11638],emberSettled=[-73.20728,-.385482,-39.36452];
const emberHover=[-68.7318,29.16964,-44.03174],emberSuspension=[-72.40665,1.082524,-39.26543];
const emberAscent=[-76.62335,134.6553,-41.14341],emberExit=[-366.5305,172.2374,-518.5696];
const emberLandStart=[-360.3852,269.7897,1023.017],emberLandFollow=[-275.777,115.5961,534.4924];
const emberLandPath=[[-930.137085,89.843079,-285.834808],[-211.020599,61.949734,-158.933014],[-70.030746,55.89069,-108.805023],[-14.611984,41.191616,-47.305817],[-4.190998,37.594788,10.964502]].map(pt=>
 mountToWorld(pt,[-102.6033,-20,-56.58241],[[.404481,0,-.914546],[-.051476,.998415,-.022766],[.913096,.056285,.40384]],1));
const emberTrack=[[-664.915649,18.446186,630.466003],[-502.577576,53.742565,321.619965],[-356.231079,75.492462,146.395309],[-90.65448,23.001345,-41.72522]].map(pt=>V.add(pt,[-83.76428,0,-53.33839]));
const emberPathSpeed=[[0,0,0,3.285714],[.679487,1,0,0],[1,1,0,0]],emberExitSpeed=[[0,0,0,.15],[1,1,0,0]];
const emberSeconds={dock:22.875,launch:14.687};
function emberProgress(t,start,length){return clamp((t-start)/length,0,1)}
function emberPadPose(launch,t){
 if(launch){
  const lift=emberProgress(t,.187,7),away=sphereFilmCurve(emberExitSpeed,emberProgress(t,7.186,9));
  const marker=V.mix(V.mix(emberPad,emberAscent,lift),emberExit,away);
  const follow=1-(1-emberProgress(t,.187,13.562))**3;
  const point=V.mix(emberPad,marker,follow);
  const turn=emberProgress(t,7.186,2);
  return {shot:'departure',offset:V.sub(point,emberPad),yaw:2.49*turn,pitch:.54*Math.sin(Math.PI*turn),
   gear:1-smoothStep(emberProgress(t,.187,4)),wash:.9*emberProgress(t,0,1.187)*(1-emberProgress(t,7,3)),
   drive:.8*emberProgress(t,5.875,3),wide:false};
 }
 let point=emberLandFollow;
 if(t<=2.75)point=V.mix(emberLandStart,emberLandFollow,emberProgress(t,0,3));
 else if(t<10){
  const u=emberProgress(t,2.75,7),marker=sphereFilmPathPoint(emberLandPath,sphereFilmCurve(emberPathSpeed,u));
  point=V.mix(V.mix(emberLandStart,emberLandFollow,2.75/3),marker,smoothStep(emberProgress(t,2.75,1.8)));
 }else if(t<12.468)point=V.mix(emberLandPath.at(-1),emberHover,smoothStep(emberProgress(t,10,2.406)));
 else if(t<18.281)point=V.mix(emberHover,emberSuspension,smoothStep(emberProgress(t,12.468,2.187)));
 else point=V.mix(emberSuspension,emberSettled,smoothStep(emberProgress(t,18.281,2.717)));
 const bank=(1-smoothStep(emberProgress(t,7,5.468)))*.21*Math.sin(1.8+t*.5);
 const wash=emberProgress(t,13.125,1.375)*(1-.5*emberProgress(t,14.687,1.561)-.4*emberProgress(t,18.125,1.562));
 return {shot:t<2.75?'entry':t<12.812?'tracking':'pad',offset:V.sub(point,emberSettled),
  yaw:1.45*(1-smoothStep(emberProgress(t,2.75,9.718))),roll:bank,gear:smoothStep(emberProgress(t,10,3.125)),
  wash,drive:.8*emberProgress(t,0,2.029)*(1-emberProgress(t,10.031,1.438)),wide:t<12.812};
}
// Frame the moving ship above the resort skyline with space ahead of its nose.
// Percentage offsets keep the composition across wide and narrow viewports.
function emberLeadCamera(eye,body,fov,aspect,weight){
 const cam=lookAt(eye,body,fov),halfHeight=dist(eye,body)*Math.tan(fov*.5)*weight;
 const aim=V.add(body,V.add(V.mul(cam.basis[0],halfHeight*aspect*.19),V.mul(cam.basis[1],-halfHeight*.46)));
 return lookAt(eye,aim,fov);
}
// Keep the whole apron in the surveyed camera until the ship rises into the
// exterior shot. A narrow screen fits the hull from farther away, so use the
// projected ascent rather than a fixed second to choose the cut.
function emberApronCrop(t){
 return 1+.11*smoothStep(emberProgress(t,0,4));
}
function emberPadStaging(layout,m,t,launch,aspect,scale){
 const {cam,floor,direction,envelope}=layout,yaw=Math.atan2(direction[2][0],direction[2][2]);
 const heading=V.basis(yaw+(m.yaw||0),m.pitch||0,m.roll||0);
 // Rotate the retail pad's forward vector (.928,0,.372) onto the parked ship.
 const axis=V.basis(yaw-Math.atan2(.928347,.371714));
 const world=(offset)=>mountToWorld(offset,floor,axis,scale);
 const body=world(m.offset);body[1]+=envelope.clearance;
 if(!launch&&m.shot==='pad')body[1]=floor[1]+envelope.clearance+m.offset[1]*Math.min(scale,dist(cam.eye,floor)*.42/29.55);
 if(!launch&&!m.wide)return {body,heading,camera:cam};
 const horizon=Math.max(.6,aspect);
 if(!launch){
  const pos=m.shot==='entry'?[-354.4306,126.3594,508.6676]:
   sphereFilmPathPoint(emberTrack,smoothStep(emberProgress(t,2.655,14.281)));
  const eye=world(V.sub(pos,emberSettled));
  return {body,heading,camera:emberLeadCamera(eye,body,2*Math.atan(Math.tan(Math.PI/18)/horizon),aspect,1)};
 }
 const ly=Math.tan(cam.fov*.5),crop=emberApronCrop(t);
 const frame=SpaceRenderer.prototype.project.call({cam,lens:[ly*aspect,ly]},body);
 if(t<5.5&&frame.z>0&&frame.y>.405)return {body,heading,camera:cam,apron:true};
 const follow=smoothStep(emberProgress(t,1.031,10.937));
 const end=V.mix([-172.4772,174.6961,-289.7281],[-205.0544,139.9278,-484.5736],smoothStep(emberProgress(t,6,5.937)));
 const eye=V.mix(cam.eye,world(V.sub(end,emberPad)),follow);
 // Match the pilot's position across the cut, then let the tracking camera
 // lead the turn. The shared CSS crop is centred at (50%,72%) on the pad.
 const fov=cam.fov+(2*Math.atan(Math.tan(Math.PI*25/360)/horizon)-cam.fov)*follow;
 const mix=smoothStep(clamp(Math.max((.405-frame.y)/.38,(t-5.5)/1.5),0,1));
 const [right,up]=lookAt(eye,body).basis,half=dist(eye,body)*Math.tan(fov/2);
 const dx=(1-2*frame.x)*crop*(1-mix)+.19*mix;
 const dy=(2*(.72-.315*crop)-1)*(1-mix)-.46*mix;
 const aim=V.add(body,V.add(V.mul(right,half*aspect*dx),V.mul(up,half*dy)));
 return {body,heading,camera:lookAt(eye,aim,fov)};
}
