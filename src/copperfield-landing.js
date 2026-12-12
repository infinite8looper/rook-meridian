'use strict';
// Rh03_01_Cityscape's room clock starts after the orbital ring receives the ship.
const copperfieldLandingSeconds=15.656;
const copperfieldLandingCut=6.201;
function hasCopperfieldLanding(port){
 return p.system==='Stuttgart'&&['Stuttgart','Baden-Baden'].includes(port?.name)&&!!port.planetRing&&!!port.orbitalChart;
}
function copperfieldLandingPose(time){
 const t=clamp(time,0,copperfieldLandingSeconds);
 const inbound=clamp(t/5,0,1),lower=clamp((t-5)/11.375,0,1);
 // The original controller is steep at entry, slows above the pad, and
 // eases out gently. These are its two interior free-form timing knots.
 const knots=[[0,0,3.285714],[.394231,.819042,.65],[.548077,.964744,.260870],[1,1,0]];
 const i=lower<knots[1][0]?0:lower<knots[2][0]?1:2;
 const [x,a,da]=knots[i],[z,b,db]=knots[i+1],span=z-x,u=(lower-x)/span;
 const descent=clamp(a+(b-a)*smoothStep(u)+span*u*(1-u)*(da*(1-u)-db*u),0,1);
 const settled=smoothStep(clamp((t-12.2)/(14.242-12.2),0,1));
 const height=t<5?80.69172+(45-80.69172)*inbound:45*(1-descent)*(1-settled);
 const groundWash=smoothStep(clamp((t-6.687)/1.4,0,1))*(1-smoothStep(clamp((t-12.8)/1.442,0,1)));
 return {wide:t<copperfieldLandingCut,offset:[-58.20774*(1-inbound),height,234.44084*(1-inbound)],
  turn:smoothStep(clamp((t-5)/(14.242-5),0,1)),gear:smoothStep(clamp((t-4.8)/3.3,0,1)),
  drive:(.62-.41*smoothStep(clamp((t-5.031)/5,0,1)))*(1-smoothStep(clamp((t-13.282)/.96,0,1))),wash:groundWash};
}
const copperfieldLaunchSeconds=9.25;
// Rh03_01 ship-follow spline, relative to its first marker on the pad.
// The third knot falls after the filmed 9.25-second cut to the orbital ring.
const copperfieldOutboundPath=[[2.41872,39.17109,13.23840],[-22.02016,63.67199,92.53453],[-76.78191,82.74803,253.78859]];
function copperfieldLaunchPose(time){
 const t=clamp(time,0,copperfieldLaunchSeconds),lift=clamp(t/2,0,1);
 const knots=copperfieldOutboundPath,u=Math.max(0,(t-2)/7.875)*2,i=Math.floor(u),f=u-i;
 const a=knots[i],b=knots[i+1],chord=V.sub(b,a),through=V.mul(V.sub(knots[2],knots[0]),.5);
 const from=i===0?chord:through,to=i===0?through:chord;
 const offset=t<=2?V.mul(knots[0],smoothStep(lift)):V.add(V.mix(a,b,smoothStep(f)),
  V.mul(V.sub(V.mul(from,1-f),V.mul(to,f)),f*(1-f)));
 return {offset,wide:false,gear:1-smoothStep(clamp((t-.72)/2.35,0,1)),
  drive:.56*smoothStep(clamp(t/.405,0,1))+.34*smoothStep(clamp((t-3.25)/.4,0,1)),
  wash:smoothStep(clamp(t/.46,0,1))*(1-smoothStep(clamp((t-1.3)/4.825,0,1)))};
}
function surfacePadDuration(s){
 return s.port.name==='Baden-Baden'?emberSeconds[s.kind]:s.kind==='launch'?copperfieldLaunchSeconds:copperfieldLandingSeconds;
}
function surfacePadPose(s){
 if(s.port.name==='Baden-Baden')return emberPadPose(s.kind==='launch',s.surfaceAge);
 return (s.kind==='launch'?copperfieldLaunchPose:copperfieldLandingPose)(s.surfaceAge);
}
function openCopperfieldLanding(s){
 leaveDeck();setBackdrop('landing',s.port);ui.className='surface-landing';
 ui.innerHTML=button(s.kind==='launch'?'Skip liftoff':'Skip landing','skipapproach','smallBtn');
 renderPortVista();transitionCover(copperfieldSurfaceCover(s));
}
function copperfieldSurfaceCover(s){
 return s.kind==='launch'?smoothStep(clamp((s.surfaceAge-surfacePadDuration(s)+.65)/.65,0,1)):1-smoothStep(clamp(s.surfaceAge/.6,0,1));
}
function leaveCopperfieldSurface(s){
 const remaining=Math.max(0,surfacePadDuration(s)-s.surfaceAge);
 advanceCourierClock(remaining);p.quayClock=(p.quayClock||0)+remaining;
 delete s.surfaceAge;
 // Traffic can clear the shutters while the surface camera follows the ship.
 s.launchDelay=planetRingTravel*(1-shutterOpening(s.port));
 s.duration=Math.max(3.8+s.launchDelay,projectorStartupSeconds);
 reserveShutters(s.port,s.duration);flight.projectorLaunchAt=simTime;
 showHUD();ui.classList.add('approaching');transitionCover(1);
}
function tickCopperfieldLanding(s,dt){
 const launch=s.kind==='launch',duration=surfacePadDuration(s);
 const step=Math.min(dt,Math.max(0,duration-s.surfaceAge));
 advanceCourierClock(step);worldClock+=step;simTime+=step;updateRadio(step);
 s.surfaceAge+=step;
 if(!dockVista)openCopperfieldLanding(s);
 if(dockVista){dockVista.elapsed+=step;p.quayClock=dockVista.elapsed;renderPortVista()}
 transitionCover(copperfieldSurfaceCover(s));
 if(s.surfaceAge>=duration-1e-7){if(launch)leaveCopperfieldSurface(s);else finishApproach()}
}
function copperfieldPadStaging(layout,m,t,launch,aspect,scale){
 const {cam:parkCam,floor,direction,envelope}=layout,at=offset=>V.add(floor,V.mul(offset,scale));
 const hullYaw=Math.atan2(direction[2][0],direction[2][2]);
 const steer=smoothStep(clamp((t-.2)/2.6,0,1));
 const heading=launch?V.basis(hullYaw+(-.23-hullYaw)*steer,(.16+.2*smoothStep(clamp((t-2)/2.1,0,1)))*steer,-.065*Math.sin(Math.PI*steer)):
  V.basis(hullYaw+(1-m.turn)*1.38,0,(1-smoothStep(clamp(t/5,0,1)))*-.055);
 const body=at([m.offset[0],m.offset[1],(launch?1:-1)*m.offset[2]]);
 // The second camera shares the settled concourse's perspective and deck
 // marks. Fit the vertical glide to the overhead clearance of this hull's bay.
 if(!m.wide){
  const height=Math.min(scale,dist(parkCam.eye,floor)*.40/45)*m.offset[1];
  // Beyond the overhang the route clears the waterfront roofs and climbs
  // away over the quay. Match the near lift at the spline's first knot.
  const climb=launch?scale*.34*Math.max(0,m.offset[2]-copperfieldOutboundPath[0][2]):0;
  body[1]=floor[1]+height+climb;
 }
 body[1]+=envelope.clearance;
 let camera=parkCam;
 if(m.wide){
  const u=smoothStep(clamp((t-2.062)/3.937,0,1));
  const eye=at(V.mix([15.80212,104.7396,-369.66204],[2.87816,77.39904,-175.96364],u));
  // Keep a little lead room on the inbound track in the telephoto shot.
  const target=V.add(body,[scale*3,scale*1.3,scale*3]);
  const width=2*Math.atan(Math.tan(Math.PI/20)/Math.max(.55,aspect));
  camera=lookAt(eye,target,clamp(width,.16,.47));
 }
 return {body,heading,camera};
}
function surfacePadStage(v,s){
 const r=hangarRenderer;if(!r)return;
 const aspect=r.canvas.clientWidth/Math.max(1,r.canvas.clientHeight);
 if(!v.landingLayout||v.landingAspect!==aspect){
  v.landingLayout=parkedLayout(v,aspect);v.landingAspect=aspect;
 }
 const layout=v.landingLayout;
 if(!layout){r.canvas.style.visibility='hidden';return}
 const {envelope}=layout,t=s.surfaceAge,launch=s.kind==='launch';
 const ember=s.port.name==='Baden-Baden',m=surfacePadPose(s);
 const scale=clamp((envelope.hi[2]-envelope.lo[2])/30,.34,1.8);
 const pose=(ember?emberPadStaging:copperfieldPadStaging)(layout,m,t,launch,aspect,scale);
 const apron=ember&&launch?!!pose.apron:!m.wide;
 return {...pose,apron,layout,m,t,launch,ember};
}
function drawCopperfieldLanding(v,stage){
 const r=hangarRenderer;if(!r||!stage)return;
 r.canvas.style.visibility='visible';
 const {body,heading,camera,apron,layout,m,t,launch,ember}=stage;
 const {floor,direction,envelope,service}=layout;
 camera.closeupDetail=true;
 v.frame.style.visibility=apron?'visible':'hidden';
 const mark=backdrop.querySelector('.apron-stencil');if(mark)mark.style.visibility=v.frame.style.visibility;
 if(!launch&&t>=(ember?22.68:15.45)){drawHangarInterior(v);return}
 r.roomPlate=v.plan.plate;r.apronProbe=apronReflection(v);r.roomLight=(v.plan.mirror?-1:1)*2;
 const light=apronLightAt(v,floor);
 r.begin(camera,null,'#778998',prefs.quality,null,light?{pos:V.add(camera.eye,light),directional:true}:null,1,v.surfaceLights);
 const hull=shipMesh(ship().model),sockets=parkedGearSockets(hull);
 let stairPos;
 if(apron){
  const where=V.add(floor,service.offset);r.mesh('apron service '+service.type+service.finish,service.mesh,where,1,V.basis());
  const paid=launch?1-smoothStep(clamp(t/1.25,0,1)):smoothStep(clamp((t-(ember?21:14.242))/(ember?1.65:1.2),0,1));
  drawApronLead(r,layout,sockets,paid);
  if(envelope.steps){
   // Tow the stair in only after the wheels settle.
   const steps=envelope.steps,slide=launch?smoothStep(clamp(t/1.35,0,1)):1-smoothStep(clamp((t-(ember?18.281:13.25))/(ember?3.9:2.2),0,1));
   stairPos=drawBoardingSteps(r,steps,floor,direction,Math.sign(steps.at[0])*4*slide);
  }
 }
 if(m.gear>0){
  const gearBottom=V.sub(body,[0,envelope.clearance*m.gear,0]);
  r.mesh('landed-'+ship().model+'-'+envelope.clearance.toFixed(3),()=>Landmarks.parkedUndercarriage(sockets,envelope.clearance),gearBottom,[1,m.gear,1],heading);
 }
 drawShip(ship().model,body,pilotHullScale,heading,ship().livery||null,m.drive,r,false,false,v.elapsed,null,pilotHullFinish());
 visitPlayerEquipment({pos:body,direction:heading},r);
 if(m.wash>0)for(let i=0;i<12;i++){
  const phase=(t*.53+i*.37)%1,angle=i*2.39996,width=1.2+phase*3.3;
  const radius=1.4+phase*5.6,point=V.add(floor,[Math.sin(angle)*radius,.12+phase*.36,Math.cos(angle)*radius]);
  r.card('vent-smoke/'+(i%3),point,width,angle+phase*.5,i%2?1:-1,.13*m.wash*Math.sin(phase*Math.PI));
 }
 if(apron){
  drawHangarShadow(v.shadows,r,layout,sockets,light,{body,heading,stairPos});
 }else if(v.shadows.width!==1)v.shadows.width=1;
 r.finish();
}
