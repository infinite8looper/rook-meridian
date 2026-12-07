'use strict';

// Source survey metres, translated so the vent axis coincides with the rendered lair.
function plasmaLocal(x,y,z){return [x+1372.87,y,z+1237.02]}
function plasmaPoint(x,y,z){return lairOffset(plasmaLocal(x,y,z))}
const plasmaLaunchFix=[-5773,9663,4274],plasmaExitFix=[-969,0,10849];
const plasmaWingFixes=[[-5920,9595,4138],[-5964,9595,4333]];
function cellDrop(){return p.mission?.lairChart?plasmaPoint(...plasmaLaunchFix):cellLaunch}
function cellAperture(){return p.mission?.lairChart?plasmaPoint(...plasmaExitFix):cellHole}
function plasmaWatch(s){
 if(!p.mission?.lairChart||s.leg!=='cellRaid')return null;
 return s.plasmaWatch??={clock:0,calls:[],heard:[]};
}
// The launch volume has no stellar light source. A green ambient bath and
// intermittent light scattered by the moving cloud pick out the hull.
const plasmaCloudProfile='Silent plasma bank';
// These are display-space ambient multipliers in the original fixed-function renderer.
// The hull shader works in linear light before tone mapping.
const plasmaMistColor=[20/255,40/255,30/255],plasmaSystemAmbient=[65/255,65/255,65/255];
shelfProfiles.set(plasmaCloudProfile,{seed:plasmaCloudProfile,tile:Math.cbrt(4*Math.PI/3)*400,count:30,radius:150,
 depths:[233.3333,325],band:[200,250,400],tint:[30/255,50/255,40/255],tintB:[50/255,70/255,70/255],
 background:[40/255,80/255,60/255]});
function plasmaCloudWeather(zone,pos,depth){
 const pocket=zone.pockets[0],edge=clamp((dist(pos,pocket.pos)-pocket.r*(1-pocket.edge))/(pocket.r*pocket.edge),0,1);
 const strength=depth*smoothStep(edge),t=p?.mission?.expeditionState?.plasmaWatch?.clock??worldClock;
 const cycle=Math.floor(t/.9);
 return {key:plasmaCloudProfile,strength,drift:(2*t)%shelfProfiles.get(plasmaCloudProfile).tile,
  axis:shelfFlashAxis(cycle+11),power:.24*strength*shelfPulse(t,.9,.4),flashColor:[200/255,1,220/255],
  background:.13*depth*shelfPulse(t,1.2,.2),dustCount:75,dustTint:[.33,.55,.39]};
}
const plasmaCloudLighting={
 unlitSky:true,
 sample(pos,linear){
  const zone=hazardZones.find(z=>z.plasmaCloud),depth=zone?zoneDepth(zone,pos):0;
  const ambient=V.mix(plasmaSystemAmbient,plasmaMistColor,depth);
  const weather=zone&&depth>0?plasmaCloudWeather(zone,pos,depth):null;
  return {ambient:linear?ambient.map(v=>v**2.2):ambient,rays:weather?.power>0?
   [{axis:weather.axis,rgb:V.mul(weather.flashColor,weather.power)}]:[]};
 }
};
const plasmaEscortShield=150;
function buildPlasmaEscorts(){
 const heading=tidehavenBearing([.7809,0,.6247,0]);
 for(const [i,role] of ['kade','ward'].entries()){
  rescueActor(role,i?'Ellis Ward':'Nami Kade',i?5:6,plasmaPoint(...plasmaWingFixes[i]),i?830:900,false,{...heading,shield:plasmaEscortShield});
 }
}
function movePlasmaEscort(e,s,dt){
 if(s.plasmaWatch.revealAt!=null&&s.plasmaWatch.clock-s.plasmaWatch.revealAt>=1){
  const target=plasmaVictim(e,s);
  if(target&&dist(e.pos,target.pos)>650){steerPatrol(e,target.pos,370,dt);return true}
  return false;
 }
 if(s.plasmaWatch.clock<19){e.vel=[0,0,0];return true}
 followWingSlot(e,dt,[e.expeditionRole==='ward'?-20:20,0,-40]);return true;
}
const plasmaCallSeconds={coast:10.64,weight:3.12,ferry:7.92,dropFix:7.68,flank:6.32,dropKade:4.08,
 dropEcho:9.68,shadow:5.68,pulse:6.64,awake:7.84,dropTop:9.28};
const plasmaRadioSeconds={...plasmaCallSeconds,
 wardHull70:4.8,wardHull40:4.88,wardHull10:5.52,coreCount:8.56,
 keelLoad:5.04,keelLeave:5.44,holeSignal:6.24,kadeHull70:4.72,
 kadeHull40:4.48,kadeHull10:4.32,coreSignal:4.24,coreLight:5.76,
 keelRead:3.04,keelGuard:3.44,holeRequest:6.24,holeAnswer:3.28};
function updatePlasmaApproach(s,dt){
 const r=s.plasmaWatch;r.clock+=dt;
 if(r.clock>=5)queueFlightOrders(r,'coast','weight','ferry','dropFix');
 if(r.heard.includes('dropFix')&&r.foldAt==null){
  r.foldAt=r.clock;soundAt('carrier-cloak',s.carrierPos||cellDrop());queueFlightOrders(r,'flank','dropKade');cellPhase('approach');
 }
 if(r.foldAt!=null&&r.clock-r.foldAt>=5&&!p.mission.ferryClear){
  const carrier=world.find(q=>q.cellCarrier&&!q.dead);
  if(carrier){carrier.dead=true;world=world.filter(e=>e!==carrier)}
  p.mission.ferryClear=true;stationFerry('Omicron Minor');save();
 }
 if(s.phase==='approach'){
  const gap=dist(flight.pos,lairCenter);
  if(gap<=8500)queueFlightOrders(r,'dropEcho');
  if(gap<=6000)queueFlightOrders(r,'shadow');
  if(gap<=2700&&r.contactAt==null){
   r.contactAt=r.clock;flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
   queueFlightOrders(r,'pulse','awake','dropTop');save();
  }
  if(r.contactAt!=null&&r.revealAt==null&&r.heard.includes('pulse')&&gap<=3000){r.revealAt=r.clock;save()}
  if(r.revealAt!=null&&r.heard.includes('dropTop'))cellPhase('feeds');
 }
 playFlightOrders(r,lairTalk,plasmaRadioSeconds);
}
// Cam_1 follows Path_Cam from 30 percent to its final knot in 36.875 seconds.
const plasmaCameraPath={
 points:[
  [-85.689896,26.338867,101.477631],[-75.231155,31.868593,62.621788],[-65.390533,36.809349,23.529247],
  [-56.867748,40.504162,-15.973808],[-49.715878,42.909122,-55.843277],[-43.547993,44.389893,-95.960167],
  [-40.453144,43.032909,-136.380844],[-41.421852,37.994816,-176.514038],[-49.92804,26.338858,-214.082718],
  [-73.942848,0.366351,-253.139297],[-102.190987,-28.920418,-286.865631],[-132.423294,-59.708736,-317.592621],
  [-164.066742,-91.523491,-345.785767],[-196.153152,-123.662025,-373.198639],[-228.828278,-156.213287,-399.405029],
  [-262.074219,-189.160294,-424.398407],[-295.579102,-222.283508,-448.809387]
 ],
 orientations:[
  [0.015419,0.950106,0.047581,-0.307891],[0.019128,0.950123,0.057602,-0.305912],[0.022608,0.950015,0.067054,-0.30408],
  [0.025474,0.949801,0.074942,-0.302676],[0.027729,0.949522,0.081279,-0.301718],[0.029545,0.949207,0.0865,-0.301084],
  [0.030008,0.948903,0.08828,-0.301477],[0.028698,0.948642,0.085543,-0.303212],[0.024144,0.948374,0.074506,-0.307332],
  [0.012752,0.947423,0.04607,-0.316392],[-0.000393,0.945202,0.013069,-0.326223],[-0.014343,0.941468,-0.022048,-0.336074],
  [-0.028837,0.936068,-0.058614,-0.345703],[-0.043465,0.929012,-0.095562,-0.354844],[-0.058256,0.920222,-0.132969,-0.36348],
  [-0.073278,0.909553,-0.171013,-0.371615],[-0.08806,0.897296,-0.208487,-0.378998]
 ],
};
function carrierDropCameraActive(){
 const s=p?.mission?.expeditionState,r=s?.plasmaWatch;
 return !!(r&&inLairPocket()&&!p.port&&!s.manualCamera&&r.clock>0&&r.clock<42.187&&!r.heard.includes('flank'));
}
function carrierDropCamera(){
 const s=lairState(),t=clamp(s.plasmaWatch.clock/36.875,0,1);
 const eased=sphereFilmCurve([[0,0,0,.5],[1,1,0,0]],t);
 const {points,orientations}=plasmaCameraPath,knot=sphereFilmPathLocation(points,.3+.7*eased);
 const local=sphereFilmCubic(points,knot.i,knot.u),rows=sphereFilmPathOrientation(orientations,knot.i,knot.u);
 const [w,x,y,z]=plasmaFerryQuaternion,frame=cameraBasis([x,y,z,w]);
 const rotate=v=>sphereFilmTransform(frame,v),origin=s.carrierPos||cellDrop();
 const canvas=renderer.canvas,aspect=(canvas.clientWidth||canvas.width||16)/(canvas.clientHeight||canvas.height||9);
 return {eye:V.add(origin,rotate(local)),basis:[rotate(rows[0]),rotate(rows[1]),V.mul(rotate(rows[2]),-1)],
  fov:2*Math.atan(Math.tan(35*Math.PI/180)/aspect),near:.2,far:15000};
}
function ferryCloakPlane(port){
 if(!isFerryBerth(port))return null;
 const s=p.mission?.expeditionState,r=s?.plasmaWatch;
 let fraction;
 if(port.cellCarrier&&r?.foldAt!=null)fraction=smoothStep(clamp((r.clock-r.foldAt)/5,0,1));
 else if(s?.phase==='reveal'&&['kesselFerry','rescueHome'].includes(s.leg))fraction=1-smoothStep(clamp((s.age-(s.prisonReturn?3:0))/5,0,1));
 else return null;
 if(fraction===0)return null;
 const mesh=port.recoveryFerry?Models.recoveryFerry():imported?.meshes?.get('osiris')||Models.ship(37,'#617975'),bounds=contactTree(mesh),axis=V.basis(port.yaw,port.pitch,port.roll)[2];
 const cut=bounds.lo[2]+fraction*(bounds.hi[2]-bounds.lo[2]);
 return {fraction,cut,mesh,axis,scale:port.scale,origin:V.add(port.pos,V.mul(axis,cut*port.scale))};
}

// The Osiris shot shows a blue-white travelling rim with a diffuse violet
// afterimage over the hull it has just exposed. Trace the ring in ship space
// so a pilot who releases the camera can fly around the field.
function drawFerryCloakBand(ship,r,basis,hull,cut,fraction){
 const box=contactTree(hull),depth=box.hi[2]-box.lo[2],inv=1/ship.scale;
 const strength=Math.min(1,Math.sin(Math.PI*fraction)*4),time=(1-fraction)*8;
 const center=[(box.lo[0]+box.hi[0])*.5,(box.lo[1]+box.hi[1])*.5];
 const zStep=depth/40,level=(cut-box.lo[2])/zStep,lower=Math.floor(level);
 const low=sundialCloakBand(hull,box.lo[2]+lower*zStep);
 const high=sundialCloakBand(hull,box.lo[2]+Math.min(40,lower+1)*zStep),blend=level-lower;
 function radius(ring,i){
  if(ring[i])return ring[i].radius;
  for(let d=1;d<ring.length/2;d++){
   const left=ring[(i-d+ring.length)%ring.length],right=ring[(i+d)%ring.length];
   if(left||right)return ((left||right).radius+(right||left).radius)/2;
  }
  return 0;
 }
 for(let i=0;i<low.length;i++){
  const angle=(i+.5)*2*Math.PI/low.length-Math.PI;
  const surface=radius(low,i)*(1-blend)+radius(high,i)*blend;
  if(surface<=0)continue;
  const wave=.5+.5*Math.sin(angle*7+time*2.7+.6*Math.sin(angle*3-time));
  const root=surface+inv*(3+5*wave),cos=Math.cos(angle),sin=Math.sin(angle);
  const point=(offset,ahead,twist=0)=>mountToWorld([
   center[0]+(root+offset*inv)*(twist?Math.cos(angle+twist):cos),
   center[1]+(root+offset*inv)*(twist?Math.sin(angle+twist):sin),cut+ahead*inv
  ],ship.pos,basis,ship.scale);
  const hot=point(2,3);
  r.glow(hot,'#7479f1',(5+10*wave)*strength);
  r.glow(point(7,5),'#272776',(18+15*wave)*strength);
  if(wave>.68)r.glow(point(1,-1),'#d4d9ff',(4+5*wave)*strength);
  // Each wisp lags on the exposed (+Z) side. Let it die at the actual bow.
  const extent=Math.min((box.hi[2]-cut)*ship.scale,38+90*wave);
  for(let j=1;j<=3;j++){
   const u=j/3;
   if(extent<12||wave<.16)break;
   r.glow(point(9+8*u,extent*u,.12*u*Math.sin(angle*3+time)),
    j===1?'#38378e':j===2?'#2e2e76':'#1a235d',(27+13*wave)*(1-.22*u)*strength);
  }
 }
}
