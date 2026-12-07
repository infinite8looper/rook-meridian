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
function buildPlasmaEscorts(){
 const heading=tidehavenBearing([.7809,0,.6247,0]);
 for(const [i,role] of ['kade','ward'].entries()){
  rescueActor(role,i?'Ellis Ward':'Nami Kade',i?5:6,plasmaPoint(...plasmaWingFixes[i]),i?830:900,false,heading);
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
  r.foldAt=r.clock;queueFlightOrders(r,'flank','dropKade');cellPhase('approach');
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
function carrierDropCameraActive(){
 const s=p?.mission?.expeditionState,r=s?.plasmaWatch;
 return !!(r&&inLairPocket()&&!p.port&&!s.manualCamera&&r.clock>0&&!r.heard.includes('flank'));
}
function carrierDropCamera(chase){
 const r=lairState().plasmaWatch,b=tidehavenBearing([.75,0,.6,0]),basis=V.basis(b.yaw,b.pitch),origin=cellDrop();
 const eye=mountToWorld([181+Math.min(r.clock,55)*.26,43,112],origin,basis,1);
 const fade=r.foldAt==null?1:1-smoothStep(clamp((r.clock-r.foldAt-4)/3,0,1));
 return blendCamera(chase,lookAt(eye,origin,.93),fade*smoothStep(clamp(r.clock/2,0,1)));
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
