'use strict';

function azurePier(port){
 return !!(port?.azureHarbour&&port.landingRing&&port.name==='Kyushu');
}
const azurePadSeconds={dock:10.5,launch:7.6};
function azurePadPose(s){
 const launch=s.kind==='launch',t=s.surfaceAge,u=clamp(t/azurePadSeconds[s.kind],0,1);
 // Aim for the painted circle 165 metres behind the lip. A continuous
 // braking run leads into a slower vertical settle on the landing gear.
 const coast=launch?u*u:(1-u)**2;
 const x=launch?0:-16.5*coast;
 const altitude=launch?148*coast:38*coast+50*coast*coast;
 const z=165+(launch?490:-740)*coast;
 const eye=[x,18+altitude,z],pitch=launch?-.016+.244*smoothStep(u):-.021-.063*smoothStep(Math.min(1,coast*3));
 const cloud=smoothStep(clamp((launch?t-5.1:2.5-t)/2.4,0,1));
 // Derive speed from the tangent in quay coordinates, independent of frame rate.
 const rate=2*Math.sqrt(coast)/azurePadSeconds[s.kind];
 const speed=rate*(launch?Math.hypot(490,148):Math.hypot(740,16.5,38+100*coast));
 return {eye,pitch,cloud,speed,offset:[x,altitude,z-165],gear:1-smoothStep(clamp(altitude/36,0,1)),drive:.82*Math.sqrt(coast)};
}
function azurePierCamera(s,aspect){
 const pose=azurePadPose(s),{eye,pitch}=pose;
 const fov=2*Math.atan(.462*clamp((16/9)/aspect,.76,1.4));
 const camera=lookAt(eye,V.add(eye,V.basis(0,pitch)[2]),fov);
 // Register the far shoreline in the matte with the end of the sea plane.
 // The water below it is replaced by the live reflected surface.
 const line=.5+Math.tan(pitch+Math.atan2(eye[1],3200-eye[2]))/(2*Math.tan(fov/2));
 const span=Math.min(1,.91*aspect*Math.tan(fov/2)/.821),height=span*1.777/aspect;
 const t=s.surfaceAge;
 camera.surfacePan=.5;
 camera.surfaceRect=[.5-.5*span,.783-line*height,span,height];
 // The passenger boat runs west, well clear of the pier. A single
 // waterline position drives its physical hull and the two waterjets.
 const ferry=[-172-14*t,.135*Math.sin(2.3*t),s.kind==='launch'?522:219];
 camera.azureWake=[t,ferry[0],ferry[2],pose.gear];
 return {camera,pose,ferry};
}
function warmAzurePier(){
 Art.cache(azureFjordArt);Art.cache(azureQuayArt);
}
function openAzurePier(s){
 warmAzurePier();
 if(s.kind==='launch')startLaunchSeat(s.surfaceAge);
 else{
  // Retain the current projection. Never replay the startup during capture.
  Object.assign(flight,{view:'cockpit',rearLook:false,consoleLean:0});
  clearWindshieldBuffer();
 }
 dockVista=null;transitionCover(0);
 if(!ui.classList.contains('flight'))showHUD();else updateHUD();
 ui.classList.add('approaching');
 drawAzurePier(s);
}
function tickAzurePier(s,dt){
 const remaining=azurePadSeconds[s.kind]-s.surfaceAge;
 const step=Math.max(0,Math.min(dt,remaining));
 advanceCourierClock(step);worldClock+=step;simTime+=step;updateRadio(step);
 s.surfaceAge+=step;p.quayClock=(p.quayClock||0)+step;
 drawAzurePier(s);
 if((hudClock+=step)>.15){hudClock=0;updateHUD()}
 if(remaining<=step+1e-7)finishApproach();
}
// Never serialize vapor canvases with the landing controller.
const azureMist=new WeakMap();
function drawAzurePier(s){
 const r=renderer,launch=s.kind==='launch',t=s.surfaceAge;
 const {camera,pose,ferry}=azurePierCamera(s,(r.canvas.clientWidth||16)/(r.canvas.clientHeight||9));
 const transfer=launch?1:smoothStep(clamp(t/1.25,0,1));
 flight.speed=pose.speed*transfer;flight.throttle=pose.drive*transfer;
 flight.vel=V.mul(flight.direction[2],flight.speed);
 const ready=Art.image(azureFjordArt)&&Art.image(azureQuayArt);
 const cloud=ready?pose.cloud:1;
 if(cloud<1){
  const scene=Landmarks.azureQuay();
  r.fog=null;r.spaceDust=null;r.canvasBody=null;r.projectorContacts=null;r.projectorContact=null;
  r.begin(camera,azureFjordArt,'#8ab5ce',prefs.quality);
  const place=(key,pos=[0,0,0],basis=V.basis())=>r.mesh('azure '+key,()=>scene[key],pos,1,basis,27);
  place('sea');place('pier');
  place('ferry',ferry,V.basis(Math.PI,0,.009*Math.cos(t*2.3)));
  place('sock',scene.anchor,V.basis(.084*Math.sin(3*t)+.023*Math.sin(t*7.1)));
  for(const x of [-40,40])for(let i=0;i<18;i++){
   const z=11+i*26;
   if(z>pose.eye[2]+10)r.glow([x,12.58,z-.46],'#ff982f',4.8+1.15*Math.sin(t*5-z*.036));
  }
  r.finish(true);
 }
 const [w,h]=resizeOverlay(true);
 if(!w||!h)return;
 if(cloud>0){
  if(cloud<1){pen.save();pen.globalAlpha=1-cloud;pen.drawImage(r.canvas,0,0,w,h);pen.restore()}
  renderWorld(chaseCam(0));
  if(cloud<1){
   if(!azureMist.has(s))azureMist.set(s,{port:s.port});
   climbVapor(azureMist.get(s),launch?cloud:1-cloud,w,h);
  }
 }
 const frame=pilotPlateFrame(w,h),labels=projectorIgnition()?.labels??1;
 if(labels&&projectorOnline()){
  const ink=windshieldInk(w,h),occupied=[];
  drawFlightInstruments(w,h,ink,occupied);
  const altitude=Math.ceil(pose.offset[1]);
  const text=cloud>.48?'ORBITAL LOCK':(launch?'CLIMB':pose.speed<1?'TOUCHDOWN':pose.gear===1?'GEAR DOWN':'FERRY PIER')+'   '+altitude+' m';
  const y=h*.30;
  ink.save();ink.translate(w*.5,y);ink.textAlign='center';
  ink.font='600 12px ui-monospace, monospace';ink.fillStyle='#d2fffa';
  ink.shadowColor='#0c253e';ink.shadowBlur=4;
  projectedText(ink,text,0,0);
  ink.strokeStyle=ink.fillStyle;ink.lineWidth=1.4;ink.beginPath();
  ink.moveTo(-28,11);ink.lineTo(-9,11);ink.lineTo(0,16);ink.lineTo(9,11);ink.lineTo(28,11);ink.stroke();
  ink.restore();occupied.push({x:w*.5,y:y+5,half:84});
  // The pad and boat are surface returns. Never project the
  // charted orbital objects into this cockpit.
  if(!launch&&!cloud){
   const mark=r.project([0,12.14,165]);
   if(mark.z>18&&mark.y<.62){
    const x=mark.x*w,y=mark.y*h,d=Math.max(6,h*.026);
    ink.save();ink.translate(x,y);ink.lineWidth=1.6;ink.strokeStyle='#b3fff6';
    ink.shadowColor='#042632';ink.shadowBlur=3;
    ink.beginPath();ink.moveTo(-d,-5);ink.lineTo(0,1);ink.lineTo(d,-5);ink.stroke();ink.restore();
    occupied.push({x,y,half:d});
   }
   const boat=r.project(ferry);
   if(boat.x>.085&&boat.x<.345&&boat.z>0&&w>=740){
    const x=boat.x*w,y=boat.y*h-Math.min(70,h*19/boat.z)-9;
    if(y<h*.46){
     ink.save();ink.font='600 11px ui-monospace,monospace';ink.textAlign='center';
     ink.fillStyle='#b7f4ea';ink.shadowColor='#061f2a';ink.shadowBlur=4;
     ink.globalAlpha=smoothStep(clamp((boat.x-.085)/.045,0,1));
     projectedText(ink,'FERRY   '+Math.round(dist(pose.eye,ferry))+' m',x,y);ink.restore();
     occupied.push({x,y,half:55});
    }
   }
  }
  drawPitchLadder(w,h,ink,occupied,cloud>.6?null:{pitch:pose.pitch,fov:camera.fov});
  exposeWindshield(w,h,frame,labels);
 }
 paintPilot(w,h,frame);
}
