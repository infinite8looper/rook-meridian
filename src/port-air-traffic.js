'use strict';
// Quay survey coordinates: metres across the channel, above water, and away
// from the apron. The focal length is expressed in the painting's design pixels.
const harborAirRoutes={
 'art/horizon-industrial.webp':{profile:'industrial',eye:8,focal:515,
  legs:[
   {duration:23,gap:14,points:[[-264,24,188],[-125,20,146],[50,22,151],[269,39,222]]},
   {duration:28,gap:21,points:[[269,50,205],[105,47,150],[-125,38,142],[-256,30,180]]}
  ]},
 'art/horizon-ember-rest.webp':{profile:'ember-rest',eye:17,focal:485,
  legs:[
   {duration:32,gap:17,points:[[264,43,217],[102,37,153],[-85,29,171],[-272,42,231]]},
   {duration:39,gap:19,points:[[-370,110,298],[-108,72,265],[80,58,259],[380,76,320]]}
  ]}
};
// Surveyed cross sections of the central hotel. Only flights beyond its quay
// need depth coverage; its near flyby passes in front of the original painting.
const harborHotelRows=[
 [117,632,675],[123,592,698],[130,568,713],[137,516,767],[144,502,782],
 [150,512,776],[155,535,760],[160,527,766],[167,485,792],[173,469,806],
 [179,475,797],[184,538,760],[192,504,754],[198,499,758],[205,538,709],
 [212,560,655],[223,573,644],[235,576,640],[255,574,642],[275,570,646],
 [300,564,652],[307,553,660],[313,538,676]
];
function harborFlightPose(plan,time){
 const route=harborAirRoutes[plan.horizon];if(!route)return null;
 const period=route.legs.reduce((n,l)=>n+l.duration+l.gap,0);
 // The same service clock survives an equipment visit or a saved port.
 const clock=time+route.legs[0].duration*(.20+.45*plan.trafficPhase),service=Math.floor(clock/period);
 let t=clock-service*period;
 for(const leg of route.legs){
  // Dispatch can wait for a free slot on later runs. Its variation is fixed
  // to the service number, so reopening the dock preserves the flight.
  const hold=service?Math.min(10,leg.gap-3)*(.5-.5*Math.cos(service*2.39996+plan.trafficPhase*6.28+leg.gap)):0;
  if(t<hold)return null;
  if(t<=hold+leg.duration){
   const u=(t-hold)/leg.duration,v=1-u,[a,b,c,d]=leg.points;
   const pos=a.map((x,k)=>v*v*v*x+3*v*v*u*b[k]+3*v*u*u*c[k]+u*u*u*d[k]);
   const vel=a.map((x,k)=>3*(v*v*(b[k]-x)+2*u*v*(c[k]-b[k])+u*u*(d[k]-c[k]))/leg.duration);
   const acc=a.map((x,k)=>6*(v*(c[k]-2*b[k]+x)+u*(d[k]-2*c[k]+b[k]))/(leg.duration**2));
   const axis=V.unit(vel),yaw=Math.atan2(axis[0],axis[2]);
   const bank=-Math.atan2(V.dot(acc,[Math.cos(yaw),0,-Math.sin(yaw)]),9.81);
   return {route,pos,vel,basis:V.basis(yaw,Math.asin(axis[1]),bank),model:plan.ship,
    scale:pilotHullScale,bank,drive:clamp(.16+V.len(vel)/72+axis[1]*.6,.2,.65)};
  }
  if(t<leg.duration+leg.gap)return null;
  t-=leg.duration+leg.gap;
 }
 return null;
}
function harborAirPhoto(route,[x,y,z]){
 const profile=portAtmospheres[route.profile],f=route.focal/z;
 return [profile.size[0]*.5+x*f,profile.waterSurvey.horizon+(route.eye-y)*f];
}
function harborAirWorld(r,camera,profile,[x,y],z){
 const [u,v,w,h]=r.surfacePlateRect;
 return mountToWorld([(2*(x/profile.size[0]-u)/w-1)*r.lens[0]*z,
  (1-2*(y/profile.size[1]-v)/h)*r.lens[1]*z,z],camera.eye,camera.basis,1);
}
function harborHotelMesh(){
 const m={p:[],n:[],c:[],e:[]};
 for(let i=1;i<harborHotelRows.length;i++){
  const [a,l,r]=harborHotelRows[i-1],[b,s,t]=harborHotelRows[i];
  for(const [x,y] of [[l,a],[r,a],[s,b],[s,b],[r,a],[t,b]]){
   m.p.push(x,-y,0);m.n.push(0,0,-1);m.c.push(0,0,0);m.e.push(0);
  }
 }
 return m;
}
function harborHotelDepth(r,camera,route,photo,z){
 const distance=route.eye*route.focal/(313-portAtmospheres['ember-rest'].waterSurvey.horizon);
 if(route.profile!=='ember-rest'||z<distance||photo[0]<445||photo[0]>830||photo[1]<100||photo[1]>330)return null;
 const profile=portAtmospheres[route.profile],[u,v,w,h]=r.surfacePlateRect,[pw,ph]=profile.size;
 if(r.gl){
  const scale=[2*r.lens[0]*distance/(w*pw),2*r.lens[1]*distance/(h*ph),1];
  r.gl.colorMask(false,false,false,false);
  try{r.mesh('harbor-hotel-depth',harborHotelMesh,harborAirWorld(r,camera,profile,[0,0],distance),scale,camera.basis)}
  finally{r.gl.colorMask(true,true,true,true)}
  return null;
 }
 const ctx=r.ctx;
 ctx.save();ctx.beginPath();ctx.rect(0,0,r.canvas.width,r.canvas.height);
 const put=(x,y,first)=>ctx[first?'moveTo':'lineTo']((x/pw-u)*r.canvas.width/w,(y/ph-v)*r.canvas.height/h);
 harborHotelRows.forEach(([y,l],i)=>put(l,y,i===0));
 for(let i=harborHotelRows.length-1;i>=0;i--){const [y,,right]=harborHotelRows[i];put(right,y,false)}
 ctx.closePath();ctx.clip('evenodd');return ctx;
}
function drawHarborAircraft(r,v,air){
 const profile=portAtmospheres[air.route.profile],photo=harborAirPhoto(air.route,air.pos),z=air.pos[2];
 const pos=harborAirWorld(r,v.camera,profile,photo,z);
 const scale=2*r.lens[1]*air.route.focal/(profile.size[1]*r.surfacePlateRect[3]);
 const basis=air.basis.map(axis=>mountToWorld(axis,[0,0,0],v.camera.basis,1));
 const clip=harborHotelDepth(r,v.camera,air.route,photo,z);
 drawShip(air.model,pos,air.scale*scale,basis,null,air.drive,r,false,false,v.elapsed);
 return clip;
}
// The reflected silhouette comes from the assigned hull, including an imported
// model if fitted. The water pass clips these moving crests to the shoreline
// and draws vessels over them. An aircraft this high leaves no impact wake.
const harborHullProfiles=new WeakMap();
function harborHullOutline(mesh){
 if(harborHullProfiles.has(mesh))return harborHullProfiles.get(mesh);
 const out=[];
 for(let k=0;k<12;k++){
  const angle=k*Math.PI/6,x=Math.cos(angle),z=Math.sin(angle);
  let best=-Infinity,at=0;
  for(let i=0;i<mesh.p.length;i+=3){
   const projection=x*mesh.p[i]+z*mesh.p[i+2];
   if(projection>best){best=projection;at=i}
  }
  out.push(mesh.p.slice(at,at+3));
 }
 harborHullProfiles.set(mesh,out);return out;
}
function paintHarborAircraftOnWater(scene,time,g){
 const air=scene.surfaceFlight;if(!air||!scene.water)return;
 const hull=harborHullOutline(shipMesh(air.model)).map(vertex=>mountToWorld(vertex,air.pos,air.basis,air.scale));
 const silhouette=hull.map(([x,y,z])=>[...harborAirPhoto(air.route,[x,y,z]),harborAirPhoto(air.route,[x,0,z])[1]]);
 paintHarborCastShadow(g,scene.water,silhouette);
 const outline=hull.map(([x,y,z])=>harborAirPhoto(air.route,[x,-y,z]));
 const bottom=Math.max(...outline.map(p=>p[1])),top=Math.min(...outline.map(p=>p[1]));
 const left=Math.min(...outline.map(p=>p[0]))-5,right=Math.max(...outline.map(p=>p[0]))+5;
 if(bottom<scene.band.top/scene.sy||top>(scene.band.top+scene.band.strip.height)/scene.sy)return;
 const w=scene.water,wave=[0,0,0],x=(left+right)*.5;
 g.save();g.fillStyle='rgb(34,43,48)';
 for(let y=Math.floor(top);y<=bottom;y+=1.2){
  portWaterWave(x,y,time,w.survey,w.pw*.5,w.phase,wave);
  const dx=wave[0]*.95;
  g.save();g.beginPath();g.rect(left,y,right-left,.55+.28*(1+wave[2]));g.clip();
  g.globalAlpha=.20+.085*wave[2];g.beginPath();
  outline.forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](a+dx,b+.28*wave[1]));
  g.closePath();g.fill();g.restore();
 }
 g.restore();
}
