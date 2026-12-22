'use strict';

// The closing exchange can start on any remaining line. Every camera, hull
// and jet transform is a function of the cue clock alone, in local metres.
// The survey places Foundry's orbital collar 1,699 m from its centre.
function homewardConvoyShot({id,age,elapsed}){
 const t=Math.max(0,elapsed??age);
 const separation=Math.hypot(1583,618);
 const ships=[];
 const add=(role,pos,vel,power,bank=0)=>{
  const forward=V.unit(vel),yaw=Math.atan2(forward[0],forward[2]),pitch=Math.asin(forward[1]);
  ships.push({role,pos,vel,power,yaw,pitch,roll:bank,basis:V.basis(yaw,pitch,bank)});
 };
 let planet,ring,eye,at,fov;
 if(id===2||id===3){
  // The private call is one tracking shot. Ward rolls before he pulls
  // out, then unwinds as his transverse acceleration falls away. Integrate
  // the velocity profile explicitly, so seeking doesn't change the flight.
  const a=id===3?Math.max(0,age-3.61):0,duration=3.48;
  const u=clamp(a/duration,0,1),speed=smoothStep(u);
  const along=duration*u*u*u*(1-.5*u)+Math.max(0,a-duration);
  const bank=-.71*Math.sin(Math.PI*clamp((a+.41*speed)/duration,0,1))**2;
  const distance=42*t;
  const drift=.43*Math.sin(t*.34),lead=.29*Math.sin(.52*t);
  add('pilot',[-6.92,drift,distance],[0,.1462*Math.cos(.34*t),42],.62,-.04);
  add('ward',[6.75+19*along,1.22+lead+5*along,4+distance+13*along],
   [19*speed,.1508*Math.cos(.52*t)+5*speed,42+13*speed],.57+.85*speed,bank);
  const dolly=1-Math.exp(-.23*t),returning=smoothStep(clamp((a-1.4)/2.94,0,1));
  eye=[-5.6+7.3*dolly-3*returning,7.96-2.18*dolly,distance-23.4+3.14*dolly];
  at=[.43+1.12*speed-8.37*returning,.26,distance+2.38];
  fov=.766;
  planet=[693,-2010,3780];
  ring=V.add(planet,V.mul(V.unit([-892,1702,-3860]),separation));
 }else if(id===8){
  // Brake toward the live collar, approaching the same mouth as the pilot.
  // Long dialogue holds cannot push the ship through the receiving plane.
  const approach=Math.exp(-t*.19),distance=54+208*approach;
  add('pilot',[0,0,-distance],[0,0,39.52*approach],.18+.31*approach,-.038*approach);
  ring=[0,0,0];planet=[0,0,separation];
  eye=[-8.97+1.2*approach,2.91,-distance-18.83];
  at=[-1.65,1.81,-distance+5.82];fov=.741;
 }else{
  // Outbound ore traffic uses a different lane. No Ward or incoming
  // player hull is part of this shot, even when it opens the epilogue.
  const f=1-Math.exp(-.17*t);
  const z=39*t-18*f/.17,vz=21+18*f;
  for(const [i,x,y,trail] of [[0,0,0,0],[1,-143,-60,27],[2,-306,-142,27]]){
   add('ore'+i,[x,y,z-trail],[0,0,vz],.8-.24*f);
  }
  eye=[110-8*f,21-3*f,z-64-10*f];
  at=[0,-12,z-16];fov=.597;
  planet=[-1021,-1918,504];
 }
 // Keep all active hulls above the lower third on short landscape phones.
 const ratio=typeof innerWidth==='number'&&typeof innerHeight==='number'?innerWidth/innerHeight:16/9;
 if(ratio<1.6)fov=2*Math.atan(Math.tan(.5*fov)*1.6/ratio);
 if(typeof innerHeight==='number'&&innerHeight<530){
  at[1]-=dist(eye,at)*(id===8?.062:.046);
  fov*=1.068;
 }
 const camera=lookAt(eye,at,fov);
 camera.closeupDetail=true;
 return {t,ships,planet,ring,camera};
}

function homewardCollar(r,ring,planet,t){
 const basis=lookAt(planet,ring).basis;
 const range=dist(r.cam.eye,ring);
 if(range>1450){
  r.mesh('landing-ring-far',Landmarks.landingRingFar,ring,1,basis,9);
  return;
 }
 r.mesh('landing-ring',Landmarks.landingRing,ring,1,basis,9);
 // Same inset lamps, colour and inbound cadence as the docking pilot.
 for(let i=0;i<8;i++){
  const x=Math.cos(i*Math.PI/4),y=Math.sin(i*Math.PI/4);
  const at=(radius,z)=>mountToWorld([radius*x,radius*y,z],ring,basis,1);
  r.glow(at(41.65,7.36),'#ffab52',2.1+3.6*Math.max(0,Math.cos(t*4.5-i*Math.PI/2))**8);
  if(i%2)continue;
  for(let j=-2;j<=2;j++){
   const pulse=Math.max(0,Math.cos((t*1.12+j/5)*Math.PI*2))**4;
   r.glow(at(29.8,j*2.85),'#80eed4',1.1+3.7*pulse);
  }
 }
}

function drawHomewardVessel(r,v,t){
 const pilot=v.role==='pilot',ward=v.role==='ward',lead=v.role==='ore0';
 const hull=pilot?ship():null;
 const model=pilot?hull.model:ward?6:Models.names.indexOf(lead?'Four-pod Transport':'Two-pod Transport');
 const scale=pilot?pilotHullScale:ward?3:lead?18:14;
 const finish=pilot?pilotHullFinish():hullFinish(hash(ward?'Ellis Ward / Gamma Six':'Foundry / ore '+v.role));
 // Keep history on the renderer only. Reusing a live mission actor here
 // would drag the previous jet trail into its first frame after a reload.
 const wakes=r.homewardWakes??=Object.create(null);
 const drive=wakes[v.role]??={id:hash(v.role)%997};
 drive.vel=v.vel;
 r.canvasBody=v;
 drawShip(model,v.pos,scale,v.basis,pilot?hull.livery||null:ward?'#4d9c85':'#ce984a',
  v.power,r,false,false,t,null,finish,0,drive);
 if(pilot)visitPlayerEquipment({pos:v.pos,direction:v.basis},r);
 else if(ward){
  const gun=U.guns.findIndex(g=>g.registry==='Justice Mk I');
  renderNpcEquipment({...v,name:'Ellis Ward · Gamma Six',model,scale,r:7,kind:'traffic',faction:'Liberty Security Force',
   gunIndex:gun,gunSlots:2,gunLoadout:[gun,gun],turretSlots:0},r);
 }else{
  const train=U.guns.findIndex(g=>g.registry==='Freight train turret');
  const pursuit=U.guns.findIndex(g=>g.registry==='Transport U3 turret');
  renderNpcEquipment({...v,name:v.role,model,scale,kind:'escort',r:lead?59:32,faction:'Deep Space Engineering',
   hullIndex:shipyardIndex(model),gunSlots:0,turretLoadout:[train,train,train,train,pursuit],cmStock:0},r);
 }
 r.canvasBody=null;
}

function renderHomewardConvoy(cue){
 const r=renderer,{t,camera,ships,planet,ring}=homewardConvoyShot(cue);
 const sunAxis=V.unit([.53,.68,-.38]);
 const warm={weight:1,ambient:[.107,.131,.19],rays:[
  {axis:sunAxis,rgb:[1.89,1.24,.72]},
  {axis:V.unit([-.86,-.34,.51]),rgb:[.23,.41,.68]}
 ]};
 if(!r.gl){
  warm.ambient=warm.ambient.map(Math.sqrt);
  for(const ray of warm.rays)ray.rgb=ray.rgb.map(c=>Math.sqrt(c)*.77);
 }
 const terrain={weight:1,ambient:[.055,.049,.06],rays:[
  {axis:V.unit([-.57,.77,-.46]),rgb:[.93,.74,.66]}]};
 const sun={pos:V.add(camera.eye,V.mul(sunAxis,3600)),radius:31,color:'#ffdfa2'};
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;
 r.canvasBody=null;r.riftDetail=null;
 r.begin(camera,'art/sky-liberty.webp','#88a6d1',prefs.quality,null,sun,.57,{sample:pos=>pos===planet?terrain:warm});
 const body=homewardPlanet(),earth=planetSurfacePath(body,'New York');
 const radius=body.r||1500;
 if(radius!==1500){
  if(cue.id===8&&body.landingRing)planet[2]=dist(body.pos,body.landingRing);
  else{
   const ratio=radius/1500;
   for(const pos of [planet,ring])if(pos)for(let i=0;i<3;i++)pos[i]*=ratio;
  }
 }
 r.mesh('large-planet',()=>sphereMesh(144,96),planet,radius,V.basis(1.295647+.001*t),1,'#aed1eb',earth);
 if(ring)homewardCollar(r,ring,planet,t);
 for(const v of ships)drawHomewardVessel(r,v,t);
 r.finish();
}
