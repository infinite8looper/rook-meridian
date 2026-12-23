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
function lairScore(s){
 const rescue=s?.colonyRescue;
 if(rescue){
  if(rescue.victory)return 'victory';
  if(rescue.heard.includes('owe'))return 'lairRelief';
  return rescue.clock>=1?'lairBattle':'chase';
 }
 const raid=s?.plasmaWatch;
 if(!raid)return null;
 if(raid.inside)return 'plasmaDanger';
 if(raid.exitAt!=null)return 'chase';
 if(raid.heard.includes('awake'))return 'lairBattle';
 return raid.heard.includes('flank')?'lairChallenge':'plasmaDanger';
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
  const rays=[];
  if(weather?.strength>0){
   // Light scattered back from the upper bank, and the cooler rim of the
   // departure aperture. Keep both in world space during the camera move.
   const r=p.mission?.expeditionState?.plasmaWatch;
   const age=r?.foldAt==null?-1:r.clock-r.foldAt;
   const flare=age<0?0:Math.sin(Math.PI*clamp(age/5,0,1))**2;
   const rim=.32+.68*clamp(1-dist(pos,cellDrop())/2400,0,1);
   const light=(axis,rgb)=>rays.push({axis:V.unit(axis),rgb:V.mul(rgb,weather.strength)});
   light([-.48,.83,-.27],[1.28,1.08,.74]);
   light([.67,.26,.69],V.mul([.46,.86,1.5],rim*(1+flare*1.5)));
   light([-.35,-.55,.76],[.12,.25,.25]);
  }
  if(weather?.power>0)rays.push({axis:weather.axis,rgb:V.mul(weather.flashColor,weather.power)});
  // The opening bell throws light down from the underside of the shell.
  // This pocket has no scattering fog to otherwise light the waiting wing.
  const watch=p.mission?.expeditionState?.plasmaWatch;
  if(watch?.exitAt!=null){
   const age=watch.clock-watch.exitAt;
   if(age<17){
    const offset=V.sub(plasmaPoint(-1373,-308,-1237),pos);
    const reach=V.len(offset);
    if(reach>1&&reach<850){
     const gain=smoothStep(clamp(age/1.2,0,1))*smoothStep(clamp((17-age)/5,0,1))*
      smoothStep(clamp((850-reach)/490,0,1));
     rays.push({axis:V.mul(offset,1/reach),rgb:V.mul([1.32,1.06,.69],gain)});
     rays.push({axis:V.unit([-.72,.24,-.64]),rgb:V.mul([.24,.58,.98],gain)});
    }
   }
  }
  return {ambient:linear?ambient.map(v=>v**2.2):ambient,rays};
 }
};
function drawReturnWingLights(e,r,basis,range){
 const watch=p.mission?.expeditionState?.plasmaWatch;
 if(watch?.exitAt==null||range>1200)return;
 const age=watch.clock-watch.exitAt;
 if(age>17)return;
 // These lamps are on the wing tips themselves. The two ships answer
 // out of phase even after a hit has taken the pilot's projector offline.
 const phase=(age+(e.expeditionRole==='kade'?.21:1.02))%1.9;
 const pulse=Math.exp(-(((phase-.34)/.086)**2))+Math.exp(-(((phase-.62)/.086)**2));
 const gain=smoothStep(clamp((17-age)/3,0,1))*smoothStep(clamp((1200-range)/450,0,1));
 for(const lamp of hullSignalSockets(shipMesh(e.model,skinFor(e)))){
  const pos=mountToWorld(lamp.pos,e.pos,basis,e.scale);
  r.glow(pos,lamp.side>0?'#66ffbb':'#ff8c52',e.scale*.58*gain);
  if(pulse>.04)r.glow(pos,'#fff6dc',e.scale*1.38*gain*pulse);
 }
}
const plasmaReturnWingFixes=[[-1420,-501,-1377],[-1020,-504,-1385]];
function plasmaAttackRange(){
 const rack=U.secondaries[p.secondary];
 const range=rack?.kind==='torpedo'&&p.missiles?Math.min(gun().range,secondaryLockRange(rack)):gun().range;
 return clamp(range*.65,150,520);
}
const plasmaReturnHeadings=[[-.0091,-.0017,.9993,.0376],[-.0091,-.0022,.9992,.0376]];
function buildPlasmaEscorts(){
 const returning=lairState().plasmaWatch.exitAt!=null;
 for(const [i,role] of ['kade','ward'].entries()){
  const q=returning?plasmaReturnHeadings[i]:[.7809,0,.6247,0];
  const frame=tidehavenBearing(q.map(n=>n/Math.hypot(...q))),level=V.basis(frame.yaw,frame.pitch);
  const up=frame.position([0,1,0]),roll=Math.atan2(-V.dot(up,level[0]),V.dot(up,level[1]));
  const fix=(returning?plasmaReturnWingFixes:plasmaWingFixes)[i];
  spawnSphereEscort(role,i?'Ellis Ward':'Nami Kade',i?'Anubis':'Defender',plasmaPoint(...fix),{
   plasmaEscort:true,yaw:frame.yaw,pitch:frame.pitch,roll
  });
 }
}
function plasmaEscortVictim(e,r){
 const returning=r.exitAt!=null;
 if(returning?r.clock-r.exitAt>=15:r.revealAt==null||r.clock-r.revealAt<1)return null;
 const watch=npcWeaponBank(e).targetWatch??={next:r.clock+Math.random(),role:null};
 const isCandidate=q=>q&&!q.dead&&!q.docked&&q.plasmaGuard&&q.plasmaReturn===returning&&q.cloak<.1&&dist(q.pos,e.pos)<5000;
 const old=watch.role&&expeditionShip(watch.role);
 if(r.clock<=watch.next)return isCandidate(old)?old:null;
 watch.next+=1+Math.floor(r.clock-watch.next);
 const contacts=world.filter(isCandidate).slice(0,16);
 // story_job_fighter_a tries its fighter tier before gunboats.
 const fighters=contacts.filter(q=>!q.plasmaGunboat);
 const selected=selectClampedPilotTarget(fighters.length?fighters:contacts,old,0,0,0);
 watch.role=selected?.expeditionRole||null;return selected;
}
function movePlasmaEscort(e,s,dt){
 const r=s.plasmaWatch,ward=e.expeditionRole==='ward';
 if(r.exitAt!=null||r.revealAt==null||r.clock-r.revealAt<1){
  // Both quick-follow orders after the lower lock name Juni's list.
  if(r.exitAt!=null?r.clock-r.exitAt<2:r.clock<19){e.vel=[0,0,0];return true}
  // If Rook explicitly joins a wingmate, let that pilot hold the
  // rendezvous. Otherwise they each keep chasing the other's tail.
  if(flight.auto===e.id&&(flight.autoMode==='formation'||flight.followContact===e.id)){
   delete e.slotLeader;delete e.slotTime;
   e.vel=[0,0,0];return true;
  }
  // The pilots start on opposite sides of the inverted launch deck.
  // Stack their crossing tracks until each is on the assigned wing.
  const cross=r.exitAt==null?clamp((22-r.clock)/1.5,0,1):0;
  const shared=r.exitAt!=null&&p.mission.lairChart<2;
  followWingSlot(e,dt,[ward&&!shared?-20:20,(ward?-48:0)*cross,-40]);
  if(shared){
   // The common following offset still leaves two solid ships in the slot.
   // Separate their clearance envelopes while preserving their shared course.
   const other=expeditionShip(ward?'kade':'ward');
   if(other){
    const delta=V.sub(e.pos,other.pos),distance=V.len(delta),clear=vesselReach(e)+vesselReach(other);
    if(distance<clear){
     const normal=distance>1e-6?V.mul(delta,1/distance):V.mul(flight.direction[0],ward?1:-1);
     e.pos=V.add(other.pos,V.mul(normal,clear));
     const closing=V.dot(V.sub(e.vel,other.vel),normal);
     if(closing<0)e.vel=V.sub(e.vel,V.mul(normal,closing));
    }
   }
  }
  return true;
 }
 const order=e.escortFit;
 if(!order.divertComplete){
  delete e.slotLeader;delete e.slotTime;
  const lead=expeditionShip(ward?'shell-S-watch2-0':'shell-S-watch0-0');
  if(lead){
   const radius=1000+e.r+lead.r;
   order.divertCruise??=dist(e.pos,lead.pos)-e.r-lead.r>1750;
   if(!flyRecoveryGoto(e,lead.pos,radius,dt,false,order.divertCruise))return true;
  }
  order.divertComplete=true;advanceNpcCruise(e,0,false);
 }
 if(plasmaEscortVictim(e,r))return false;
 coastRecoveryShip(e,dt);return true;
}
const plasmaCallSeconds={coast:10.64,weight:3.12,ferry:7.92,dropFix:7.68,flank:6.32,dropKade:4.08,
 dropEcho:9.68,shadow:5.68,pulse:6.64,awake:7.84,dropTop:9.28};
const plasmaRadioSeconds={...plasmaCallSeconds,
 wardHull70:4.8,wardHull40:4.88,wardHull10:5.52,coreCount:8.56,
 keelLoad:5.04,keelLeave:5.44,holeSignal:6.24,kadeHull70:4.72,
 kadeHull40:4.48,kadeHull10:4.32,coreSignal:4.24,coreLight:5.76,
 keelRead:3.04,keelGuard:3.44,holeRequest:6.24,holeAnswer:3.28};
function updatePlasmaApproach(s,dt){
 const r=s.plasmaWatch,chartedGuide=p.mission.lairChart>=2;r.clock+=dt;
 if(r.clock>=5)queueFlightOrders(r,'coast','weight','ferry','dropFix');
 if(chartedGuide&&s.phase==='start'&&r.heard.includes('ferry'))cellPhase('approach');
 if(r.heard.includes('dropFix')&&r.foldAt==null){
  r.foldAt=r.clock;soundAt('carrier-cloak',s.carrierPos||cellDrop());queueFlightOrders(r,'flank','dropKade');
  if(s.phase==='start')cellPhase('approach');else{buildPlasmaFeeds(s);save()}
 }
 if(r.foldAt!=null&&r.clock-r.foldAt>=5&&!p.mission.ferryClear){
  const carrier=world.find(q=>q.cellCarrier&&!q.dead);
  if(carrier){carrier.dead=true;world=world.filter(e=>e!==carrier)}
  p.mission.ferryClear=true;stationFerry('Omicron Minor');save();
 }
 if(s.phase==='approach'||chartedGuide&&s.phase==='start'){
  // Cnd_DistShip takes the two object origins. St02_lair_enter sits 100 m above the lair.
  const fromEntrance=V.sub(flight.pos,chartedGuide?plasmaPoint(-1373,100,-1237):lairCenter);
  const gapSq=V.dot(fromEntrance,fromEntrance);
  const inside=radius=>chartedGuide?Math.fround(gapSq)<radius*radius:gapSq<=radius*radius;
  if((!chartedGuide||r.heard.includes('dropKade'))&&inside(8500))queueFlightOrders(r,'dropEcho');
  if(inside(6000))queueFlightOrders(r,'shadow');
  if(r.contactAt==null&&inside(2700)){
   r.contactAt=r.clock;flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
   if(chartedGuide){
    const mark=world.find(e=>e.expeditionMark==='Plasma survey fix');
    if(mark){mark.dead=true;if(focusId===mark.id)focusId=null}
    objectiveId=null;
   }
   queueFlightOrders(r,'pulse','awake','dropTop');save();
  }
  if(r.contactAt!=null&&r.revealAt==null&&r.heard.includes('pulse')&&dist(flight.pos,plasmaPoint(-1368,124,-1249))<3000){r.revealAt=r.clock;save()}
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
function carrierDropFeedAvailable(){
 const s=p?.mission?.expeditionState,r=s?.plasmaWatch;
 return !!(r&&inLairPocket()&&!p.port&&!flight.sequence&&r.clock>0&&r.clock<42.187&&!r.heard.includes('flank'));
}
function carrierDropCameraActive(){
 // The relay has its own clock. Only the pilot can put it on the glass.
 return flight?.launchFeed==='Night Ferry'&&carrierDropFeedAvailable();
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
 const mesh=port.recoveryFerry?Models.recoveryFerry():imported?.meshes?.get('osiris')||Models.ship(37,'#617975');
 const bounds=contactTree(mesh),bow=V.basis(port.yaw,port.pitch,port.roll)[2],depth=bounds.hi[2]-bounds.lo[2];
 // The first four seconds of the outward optical field play over the visible
 // carrier. Even the last exterior frame at 5:50:11.5 still shows its stern.
 const departureEdge=port.cellCarrier?smoothStep(clamp(r.clock-r.foldAt-4,0,1)):0;
 const cut=port.cellCarrier?bounds.hi[2]-departureEdge*depth:bounds.lo[2]+fraction*depth;
 return {fraction,cut,mesh,axis:port.cellCarrier?V.mul(bow,-1):bow,scale:port.scale,
  origin:V.add(port.pos,V.mul(bow,cut*port.scale))};
}
