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
 if(azurePier(s.port))return azurePadSeconds[s.kind];
 return s.port.name==='Baden-Baden'?emberSeconds[s.kind]:s.kind==='launch'?copperfieldLaunchSeconds:copperfieldLandingSeconds;
}
function surfacePadPose(s){
 if(azurePier(s.port))return azurePadPose(s);
 if(s.port.name==='Leeds')return greyhavenLandingPose(s.surfaceAge);
 if(s.port.name==='Baden-Baden')return emberPadPose(s.kind==='launch',s.surfaceAge);
 return (s.kind==='launch'?copperfieldLaunchPose:copperfieldLandingPose)(s.surfaceAge);
}
// A surface departure keeps the same instrument panel through the climb
// and the orbital lock. The harbor camera samples the live quay beneath it.
function openSurfaceClimb(s){
 const port=s.port,here=dockVista?.port===port?dockVista:null;
 // Open the selected orbital corridor while ground control has the ship.
 // Resuming the climb extends that reservation from the current opening.
 reserveShutters(port,surfacePadDuration(s)-s.surfaceAge+3.8);
 const plan=here?.plan||portVistaPlan(sys(),port);
 const camera=portApronCamera(port,plan);
 if(here?.camera.atmosphere)camera.atmosphere=here.camera.atmosphere;
 const elapsed=here?.elapsed??p.quayClock??0;
 Art.cache(plan.horizon);
 Art.cache(port.name==='Stuttgart'?'art/copperfield-works.webp':'art/ember-open-bay.webp');
 updateSurfaceDrive(s);
 startLaunchSeat(s.surfaceAge);showHUD();ui.classList.add('approaching');
 dockVista={port,plan,camera,elapsed,surfaceLights:here?.surfaceLights||(port.name==='Baden-Baden'?emberRestApronLights:null)};
 renderPortVista();
}
// The soundtrack is recorded in a separate game run without drawing the
// harbor. Advance the drive on the simulation clock in both runs.
function updateSurfaceDrive(s){
 const pose=surfacePadPose(s);
 const previous=surfacePadPose({port:s.port,kind:'launch',surfaceAge:Math.max(0,s.surfaceAge-.05)});
 flight.speed=dist(pose.offset,previous.offset)/.05;
 flight.vel=V.mul(flight.direction[2],flight.speed);
 flight.throttle=pose.drive;
}
function surfaceClimbCamera(v,s){
 const t=s.surfaceAge,pose=surfacePadPose(s),duration=surfacePadDuration(s);
 const altitude=Math.max(0,pose.offset[1]),travel=Math.hypot(pose.offset[0],pose.offset[2]);
 const lift=clamp(altitude/(s.port.name==='Baden-Baden'?172:82),0,1);
 const climb=smoothStep(clamp(t/duration,0,1)),forward=1-Math.exp(-travel/200);
 const camera=v.camera;
 camera.surfacePan=clamp(v.plan.pan+.11*forward*v.plan.handed,0,1);
 camera.surfaceTilt=.82-.48*lift-.34*climb;
 camera.surfaceZoom=.70-.13*forward-.08*climb;
 return {altitude,pose,cloud:smoothStep(clamp((t-duration+3.2)/2.65,0,1))};
}
// Integrate a short stack of turbulent layers along the departing sight
// rays. Near wisps slide past faster and receive more light along their rim.
function climbVapor(v,cloud,w,h){
 const width=320,height=Math.min(480,Math.round(width*h/w));
 if(!v.vapor||v.vapor.height!==height){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  v.vapor={canvas,ctx,height,pixels:ctx.createImageData(width,height)};
 }
 const {canvas,ctx,pixels}=v.vapor,field=prepareVaporNoise(),sunset=v.port.name==='Baden-Baden';
 const envelope=Math.sin(Math.PI*cloud),drift=cloud*18;
 const layers=[0,1,2,3,4].map(i=>{
  const z=.38+i*.26-.92*cloud;
  return {size:Math.max(z,.03)*.43,weight:smoothStep(clamp(z/.3,0,1))*(1-i*.13),x:49*i+drift,y:87*i-drift*.3};
 });
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let sum=0;
  for(const layer of layers){
   const u=(x-width/2)*layer.size+layer.x,v=(y-height*.44)*layer.size+layer.y;
   sum+=layer.weight*(plumeNoise(field,u,v)+.35*plumeNoise(field,u*2.56,v*2.56));
  }
  const t=4*(x+y*width),light=clamp(.62+sum*.23+.22*(x/width-y/height),0,1);
  pixels.data[t]=sunset?103+152*light:91+140*light;
  pixels.data[t+1]=sunset?80+124*light:103+128*light;
  pixels.data[t+2]=sunset?112+66*light:124+99*light;
  pixels.data[t+3]=255*envelope*clamp(.81+.26*sum,0,1);
 }
 ctx.putImageData(pixels,0,0);pen.drawImage(canvas,0,0,w,h);
}
function drawSurfaceClimb(v,s,climb){
 if(!renderer.canvas.width)return;
 const [w,h]=resizeOverlay(true);
 if(!w||!h)return;
 const {cloud,altitude,pose}=climb;
 // Hold the live ground image only for this frame. Blend through a moving
 // cloud bank beneath the glass, leaving the aim reference and deck intact.
 if(cloud>0){
  pen.save();pen.globalAlpha=1-cloud;pen.drawImage(renderer.canvas,0,0,w,h);pen.restore();
  renderWorld(chaseCam(0));
  if(cloud<1)climbVapor(v,cloud,w,h);
 }
 const frame=pilotPlateFrame(w,h),labels=projectorIgnition()?.labels??1;
 if(labels&&projectorOnline()){
  const ink=windshieldInk(w,h);
  const occupied=[];
  drawFlightInstruments(w,h,ink,occupied);
  ink.save();ink.translate(w*.5,h*.38);ink.textAlign='center';
  ink.font='600 12px ui-monospace, monospace';ink.fillStyle='#b3ffed';
  const state=cloud>.24?'ORBITAL LOCK':pose.gear>0?'GEAR RETRACTING':'CLIMB';
  projectedText(ink,cloud>.24?state:state+'   '+Math.round(altitude)+' m',0,-22);
  ink.strokeStyle='#c1f4ef';ink.lineWidth=1.5;ink.beginPath();
  ink.moveTo(-26,0);ink.lineTo(-9,0);ink.lineTo(0,-7);ink.lineTo(9,0);ink.lineTo(26,0);ink.stroke();
  ink.restore();
  const harbor=v.camera.atmosphere;
  let signal=harbor?.surfaceFlight?.returnSignal;
  if(harbor?.skyline&&cloud===0&&(!signal||!harborSignalBounds(signal,w,h))){
   signal=harborLandmarkSignal(harbor.skyline,renderer.surfacePlateRect);
  }
  if(frame&&signal&&cloud<.5){
   frame.harborSignal=signal;
   paintHarborSignal(ink,frame,signal,w,h,occupied);
  }
  occupied.push({x:w*.5,y:h*.38-22,half:98},{x:w*.5,y:h*.38,half:28});
  drawPitchLadder(w,h,ink,occupied);
  exposeWindshield(w,h,frame,labels);
 }
 paintPilot(w,h,frame);
}
function openCopperfieldLanding(s){
 if(azurePier(s.port))return openAzurePier(s);
 if(s.kind==='launch')return openSurfaceClimb(s);
 leaveDeck();setBackdrop('landing',s.port);ui.className='surface-landing';
 ui.innerHTML=button('Skip landing','skipapproach','smallBtn');
 renderPortVista();transitionCover(copperfieldSurfaceCover(s));
}
function copperfieldSurfaceCover(s){
 return s.kind==='launch'?0:1-smoothStep(clamp(s.surfaceAge/.6,0,1));
}
function leaveCopperfieldSurface(s){
 const remaining=Math.max(0,surfacePadDuration(s)-s.surfaceAge);
 advanceCourierClock(remaining);p.quayClock=(p.quayClock||0)+remaining;
 s.climbElapsed=s.surfaceAge;
 delete s.surfaceAge;dockVista=null;
 s.launchDelay=azurePier(s.port)?0:planetRingTravel*(1-shutterOpening(s.port));
 if(!s.launchDelay&&remaining<1e-7&&flight.speed>0){
  // Match the last surface speed, then brake uniformly over the actual
  // distance to the handoff. The projection is already fully powered.
  s.ringEntrySpeed=flight.speed;
  s.duration=2*dist(s.start,s.end)/(s.ringEntrySpeed+s.exitSpeed);
 }else{
  // A skipped climb can still have a moving shutter ahead.
  s.duration=Math.max(3.8+s.launchDelay,projectorStartupSeconds-s.climbElapsed);
  flight.throttle=0;
 }
 approachPose(s,0);
 reserveShutters(s.port,s.duration);
 transitionCover(0);
}
function tickCopperfieldLanding(s,dt){
 if(azurePier(s.port))return tickAzurePier(s,dt);
 const launch=s.kind==='launch',duration=surfacePadDuration(s);
 const step=Math.min(dt,Math.max(0,duration-s.surfaceAge));
 advanceCourierClock(step);worldClock+=step;simTime+=step;updateRadio(step);
 s.surfaceAge+=step;
 if(launch)updateSurfaceDrive(s);
 if(!dockVista)openCopperfieldLanding(s);
 if(dockVista){dockVista.elapsed+=step;p.quayClock=dockVista.elapsed;renderPortVista()}
 transitionCover(copperfieldSurfaceCover(s));
 if(launch&&(hudClock+=step)>.15){hudClock=0;updateHUD()}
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
 const stage=s.port.name==='Leeds'?greyhavenPadStaging:ember?emberPadStaging:copperfieldPadStaging;
 const pose=stage(layout,m,t,launch,aspect,scale);
 const apron=ember&&launch?!!pose.apron:!m.wide;
 return {...pose,apron,layout,m,t,launch,ember,greyhaven:s.port.name==='Leeds'};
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
 // Moving deck shots overwrite both layers of the parked view.
 v.interiorKey=v.layoutKey=null;
 r.roomPlate=v.plan.plate;r.apronProbe=apronReflection(v);r.roomLight=(v.plan.mirror?-1:1)*2;
 const light=apronLightAt(v,floor);
 r.begin(camera,null,'#778998',prefs.quality,null,light?{pos:V.add(camera.eye,light),directional:true}:null,1,stage.landingLights||v.surfaceLights);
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
 const jets=stage.greyhaven&&apron?greyhavenJets(stage,hull):null;
 if(jets?.length)drawGreyhavenJets(r,stage,jets);
 if(m.wash>0)for(let i=0;i<12;i++){
  const phase=(t*.53+i*.37)%1,angle=i*2.39996,width=1.2+phase*3.3;
  const radius=1.4+phase*5.6,point=V.add(floor,[Math.sin(angle)*radius,.12+phase*.36,Math.cos(angle)*radius]);
  r.card('vent-smoke/'+(i%3),point,width,angle+phase*.5,i%2?1:-1,.13*m.wash*Math.sin(phase*Math.PI));
 }
 if(apron){
  drawHangarShadow(v.shadows,r,layout,sockets,light,{body,heading,stairPos});
  if(jets?.length)greyhavenPadSpill(r,v.shadows,stage,jets);
 }else if(v.shadows.width!==1)v.shadows.width=1;
 r.finish();
}

// Local metres from the pilot's eye at brake release. The short lights
// mark the lip of the platform. The outer pair stand on the breakwater.
const berthLightRows=[[14,10,25],[9,1,49],[28,23,68]];
function berthLightStations(resort,pose){
 // Ember's departure spline points down the negative Z axis of the room.
 // Rotate the dock coordinates into the forward-looking seat for the lift.
 const [x,y,z]=pose.offset,dir=resort?-1:1,stations=[];
 for(const [row,[span,height,depth]] of berthLightRows.entries()){
  const range=depth-dir*z,top=height-y;
  // All metal sits below the lantern. At this angle the whole tower
  // is below the camera, even at the nearest end of the lamp housing.
  if(range<=2||top+2<-(range+2)*.58)continue;
  for(const side of [-1,1]){
   // One revolving range light marks the end of the breakwater.
   if(row===2&&side!==(resort?1:-1))continue;
   stations.push({side,row,pos:[side*span-dir*x,top,range]});
  }
 }
 return stations;
}
function drawBerthLights(r,v,{pose}){
 const resort=v.port.name==='Baden-Baden';
 for(const {row,side,pos} of berthLightStations(resort,pose)){
  const p=mountToWorld(pos,v.camera.eye,v.camera.basis,1);
  const show=(part,basis=v.camera.basis)=>r.mesh('berth-light-'+resort+part,()=>Landmarks.berthLight(resort,part),p,1,basis,
   part==='flash'?0:7,'#ffffff',part==='flash'?null:'art/material-hull.webp');
  show(['mast','sill','beacon'][row]);
  if(row===2){
   const turn=V.basis(v.elapsed*1.25).map(axis=>mountToWorld(axis,[0,0,0],v.camera.basis,1));
   show('rotor',turn);
   continue;
  }
  // Alternating pairs sequence away from the pad on the local harbor
  // clock. The recessed marker stays on between flashes.
  if((v.elapsed+1.5-row*.32+side*.06)%1.5<.32)show('flash');
 }
}
function buildBerthLight(resort,part,{mesh,tube,box,join,cap}){
 const m=mesh(),trim=resort?'#b17e50':'#aa632e',skin=resort?'#90877c':'#464646';
 const dark='#20282d',steel='#727477',lens=resort?'#88f8e7':'#ffd68a';
 const sleeve=(a,b,r,s,col,em=0)=>tube(m,[0,a,0],[0,b,0],r,s,col,20,em);
 // A single 34 m triangle can sort in front of its own splice collars
 // on Canvas. Split the tapered skin into short courses without internal caps.
 const tower=(base,head,radius)=>{
  const ring=y=>Array.from({length:20},(_,k)=>{
   const a=k*Math.PI/10,r=radius(y);return [r*Math.cos(a),y,r*Math.sin(a)];
  });
  const inside=[0,(base+head)/2,0];
  let row=ring(base);cap(m,row,skin,0,inside);
  for(let y=base+2;y<=head;y+=2){
   const next=ring(y);join(m,row,next,skin);row=next;
  }
  cap(m,row,skin,0,inside);
 };
 const rail=(a,b,r,col)=>tube(m,a,b,r,r,col,8);
 if(part==='flash'){
  sleeve(-.48,.08,.395,.395,lens,1.75);
  return m;
 }
 m.canvasTileScale=.73;
 if(part==='rotor'){
  sleeve(-.24,.65,.5,.5,dark);
  for(const side of [-1,1]){
   box(m,[side*.84,.19,0],[1.35,.79,.64],trim);
   box(m,[side*.84,.19,side*.34],[1.13,.59,.05],dark);
   for(let j=-1;j<=1;j++)box(m,[side*.84,.19+j*.18,side*.38],[1.04,.12,.05],lens,1.7);
  }
  return m;
 }
 if(part==='beacon'){
  // Splice collars follow the taper. A conduit descends from the
  // switching cabinet under the gallery to the tide line.
  const radius=y=>1.09+(-6-y)*1.21/34;
  tower(-40,-6,radius);
  for(let y=-9;y>=-39;y-=3){
   const r=radius(y);
   sleeve(y-.08,y+.08,r+.046,r+.04,steel);
   sleeve(y-.20,y-.08,r+.031,r+.027,dark);
  }
  for(const x of [-.25,.25]){
   for(let y=-39;y<-6;y+=3)rail([x,y,-radius(y)],[x,y+3,-radius(y+3)],.058,resort?trim:steel);
   rail([x,-6,-1.09],[x,-2.2,-1.09],.058,dark);
  }
  box(m,[0,-6.7,-1.12],[.76,1.02,.29],trim);
  box(m,[0,-6.7,-1.28],[.65,.91,.065],dark);
  for(let i=0;i<6;i++)box(m,[0,-7+i*.122,-1.32],[.48,.051,.04],i===5?lens:steel,i===5?.6:0);
  sleeve(-6,-2.2,1.09,1.08,trim);
  for(let i=0;i<3;i++)sleeve(-5.8+i*1.25,-5.2+i*1.25,1.11,1.11,skin);
  sleeve(-2.2,-1,1.1,2.05,skin);
  sleeve(-1,-.86,2.12,2.12,dark);
  sleeve(-.86,-.46,.69,.69,trim);
  sleeve(-.46,.04,.59,.59,dark);
  for(let i=0;i<12;i++){
   const point=(k,y)=>[2*Math.cos(k*Math.PI/6),y,2*Math.sin(k*Math.PI/6)];
   rail(point(i,-.9),point(i,-.04),.047,trim);
   rail(point(i,-.04),point(i+1,-.04),.059,steel);
  }
  return m;
 }
 if(part==='sill'){
  sleeve(-12,-3.5,1.32,.78,skin);
  sleeve(-3.5,-1.06,.78,.58,dark);
  for(let i=0;i<4;i++)sleeve(-3.4+i*.58,-3.14+i*.58,.8,.8,trim);
 }else if(resort){
  tower(-38,-4,y=>.34+(-4-y)*.015);
  for(let y=-5;y>-36;y-=2.5){
   const r=.34+(-4-y)*.015;
   sleeve(y-.065,y+.065,r+.025,r+.022,trim);
   sleeve(y-.13,y-.065,r+.018,r+.018,dark);
  }
  sleeve(-4,-2,.34,.26,skin);
  sleeve(-2,-1.05,.26,.69,skin);
  for(const y of [-3.82,-3.63,-3.44])sleeve(y,y+.09,.36,.36,trim);
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3,x=Math.cos(a),z=Math.sin(a);
   rail([x*.35,-4,z*.35],[x*.73,-1.04,z*.73],.04,trim);
  }
 }else{
  // Open lattice with a protected service riser and bolted access bands.
  sleeve(-38,-1,.29,.29,dark);
  for(const x of [-.53,.53])for(const z of [-.49,.49])rail([x,-38,z],[x,-1,z],.088,skin);
  for(let i=0;i<18;i++){
   const y=-1-i*2;
   box(m,[0,y,0],[1.31,.11,1.22],i%3?skin:trim);
   const a=i%2?.53:-.53;
   rail([a,y,-.49],[-a,y-2,-.49],.057,steel);
   for(const x of [-.53,.53])rail([x,y,a],[x,y-2,-a],.052,skin);
  }
  for(const x of [-.16,.16])rail([x,-37,-.29],[x,-1,-.29],.065,x>0?trim:steel);
  box(m,[0,-1.55,-.6],[.85,.86,.2],dark);
  for(let i=0;i<4;i++)box(m,[0,-1.83+i*.18,-.715],[.7,.09,.055],i===3?lens:trim,i===3?.7:0);
 }
 sleeve(-1.08,-.95,.84,.84,dark);
 sleeve(-.95,-.81,.84,.64,trim);
 sleeve(-.81,-.68,.63,.63,lens,.95);
 sleeve(-.68,-.49,.64,.52,dark);
 sleeve(-.49,.09,.375,.375,resort?'#358281':'#d68c47',.25);
 for(let j=0;j<8;j++){
  const x=.46*Math.cos(j*Math.PI/4),z=.46*Math.sin(j*Math.PI/4);
  rail([x,-.5,z],[x,.1,z],.026,steel);
 }
 sleeve(.08,.18,.58,.58,dark);
 sleeve(.18,.39,.55,.18,trim);
 sleeve(.39,.88,.048,.023,steel);
 return m;
}
