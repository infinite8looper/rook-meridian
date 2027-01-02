'use strict';
// All distances here are flight metres. Positive local Z points out of the mouth.
function isFerryBerth(port){return port.carrier&&port.name==='Battleship Night Ferry';}
function usesFleetHangar(port){return port.fleetBerth||isFerryBerth(port)}
function hasSideReceivingLock(port){return port.carrier&&(port.name==='Battleship Platte'||port.name==='Battleship Broadland');}
function isResearchBerth(port){return port.name==='Willard Research Station';}
function hasFixedBerth(port){
 if(guildMoor(port)||port.wick)return true;
 if(port.kind==='planet')return !port.gasGiant&&!port.uninhabited;
 if(port.kind!=='station')return false;
 return port.cedarRetreat||port.collectorBerth||port.yardGantry||port.prisonWard||port.wagerShip||port.bellStation||hasSideReceivingLock(port)||usesFleetHangar(port)||isResearchBerth(port)||(!port.carrier&&!port.special&&!port.beckford&&!port.wick&&!port.evacHeavy);
}
function berthBodyRadius(port){
 if(port.recoveryFerry||port.newgatePrison)return port.r;
 if(isGasRefinery(port))return port.winterRig?395:350;
 if(guildMoor(port)||port.saffronTerminal)return port.r;
 if(port.cedarRetreat)return 2800;
 if(port.wick)return wickHullRadius(port);
 if(port.kind==='planet')return port.r;
 if(port.rift5Docks||port.shelfBerth||port.slateLanding||port.lanternMine||port.hollowRelay||port.verdantGate||port.silverSpire||port.brassSpire||port.badlandsQuay||port.amberRest)return port.r;
 if(port.collectorBerth)return port.r*.82*1.42;
 if(isResearchBerth(port))return port.r*.68*1.65;
 if(port.prisonWard)return port.scale*2.82;
 if(port.bellStation)return port.scale*2.75;
 if(port.wagerShip)return port.scale*2.3;
 if(port.yardGantry)return port.shipyardHub?port.r:port.scale*6.15;
 return port.scale*(usesFleetHangar(port)?2.4:2.22);
}
function berthOuterRadius(port){
 const body=berthBodyRadius(port);
 if(ironmereMoorPort(port))return Math.max(body+140,port.name==='Sheffield Station'?500:150);
 return port.landingRing?Math.max(body,dist(port.pos,port.landingRing)+(port.planetRing?440:50)):body+140;
}
function berthFrame(port,craft=flight){
 if(ironmereMoorShip(port,craft))return ironmereMoorFrame(port,craft.hudsonOrder.moor??ironmereMoorSlot(port,craft),craft);
 if(port.newgatePrison)return newgateBerth(port,craft);
 if(port.planetRing)return planetRingFrame(port,craft);
 if(port.recoveryFerry)return recoveryFerryFrame(port);
 if(isFragmentDock(port))return cobaltDockFrame(port,cobaltBaySlot(craft,port),craft);
 if(port.saffronTerminal)return saffronBayFrame(port,saffronBaySlot(port,craft));
 if(guildMoor(port))return walkerMoorFrame(port,craft?.mooring?craft:ship());
 const planet=port.kind==='planet',body=berthBodyRadius(port),rotation=V.basis(port.yaw,port.pitch,port.roll);
 const stern=[V.mul(rotation[0],-1),rotation[1],V.mul(rotation[2],-1)];
 let origin=port.pos,basis=stern,mouthRadius=body+34,depth=22,scale=1,mesh=Landmarks.berthGallery,key='berth-gallery',bound=66;
 if(port.riftPier){
  bound=72;key='rift-gallery-'+port.riftPier;mesh=riftPierWorks[port.riftPier].gallery;
 }else if(port.wick){
  // The pilot backs onto this open apron facing the launch lane. Zero is the parked sill.
  const pad=wickDeckPose(port);origin=pad.pos;basis=pad.basis;mouthRadius=36;depth=36;mesh=null;bound=0;
 }else if(planet){
  const chart=port.orbitalChart;
  if(chart)origin=chart.berthOrigin||chart.origin;
  const axis=chart?chart.axis:port.landingRing?V.unit(V.sub(port.landingRing,port.pos)):V.len(port.pos)>1?V.unit(V.mul(port.pos,-1)):stern[2];
  basis=lookAt([0,0,0],axis).basis;mouthRadius=chart?chart.mouthRadius:port.landingRing?dist(port.pos,port.landingRing):body+80;depth=40;mesh=Landmarks.landingRing;key='landing-ring';bound=48;
  if(port.digBerth){mesh=p.digRingLost?null:Landmarks.surveyCollar;scale=38;bound=45}
 }else if(port.cedarRetreat){
  origin=cedarLock(port);mouthRadius=0;
 }else if(port.shelfBerth){
  mouthRadius=196;
 }else if(port.silverSpire){
  mouthRadius=112;
 }else if(port.brassSpire){
  mouthRadius=171;mesh=Landmarks.spireGallery;key='spire-gallery';
 }else if(port.badlandsQuay||port.amberRest){
  mouthRadius=171;
 }else if(port.verdantGate){
  mouthRadius=146;mesh=Landmarks.verdantGallery;key='verdant-gallery';
 }else if(port.slateLanding){
  mouthRadius=112;mesh=Landmarks.slateGallery;key='slate-gallery';
 }else if(port.hollowRelay){
  mouthRadius=112;
 }else if(port.lanternMine){
  mouthRadius=160;
 }else if(port.collectorBerth){
  scale=.82;origin=V.add(port.pos,V.mul(rotation[1],-port.r*.28));
  mouthRadius=port.r*.92;depth=20*scale;bound=66*scale;
 }else if(port.yardGantry){
  basis=[rotation[2],rotation[1],V.mul(rotation[0],-1)];
  origin=mountToWorld([0,.18,.98],yardWorksCenter(port,rotation),rotation,port.scale);
  mouthRadius=.74*port.scale+34;depth=22;mesh=Landmarks.yardVisitorBerth;key='yard-visitor-berth';bound=47;
 }else if(usesFleetHangar(port)){
  scale=clamp(port.scale/43,.76,1.45);
  origin=V.add(origin,V.mul(rotation[1],-.26*port.scale-8.6*scale));
  mouthRadius=1.7*port.scale;depth=20*scale;mesh=Landmarks.carrierHangar;key='carrier-hangar';bound=45*scale;
 }else if(port.wagerShip){
  basis=[V.mul(rotation[2],-1),rotation[1],rotation[0]];
  origin=mountToWorld([0,9,0],port.pos,rotation,1);
  mouthRadius=76;depth=21;mesh=Landmarks.wagerBerth;key='wager-berth';bound=64;
 }else if(hasSideReceivingLock(port)){
  // Starboard receiving lock low on the keel. Preserve the deck's up axis.
  basis=[V.mul(rotation[2],-1),rotation[1],rotation[0]];
  origin=mountToWorld([0,-.28*port.scale-8.1,.20*port.scale],port.pos,rotation,1);
  mouthRadius=.56*port.scale;depth=Landmarks.custodyPad[2]-Landmarks.custodyMouth[2];
  mesh=Landmarks.custodyBerth;key='custody-berth';bound=55;
 }else if(port.prisonWard){
  basis=rotation;scale=port.scale/37;mouthRadius=2.46*port.scale;depth=25*scale;mesh=Landmarks.prisonLock;key='prison-lock';bound=62*scale;
 }else if(isResearchBerth(port)||port.bellStation){
  scale=port.bellStation?port.scale:port.r*.68;basis=rotation;mouthRadius=1.16*scale;depth=.31*scale;mesh=null;bound=0;
 }
 const axis=basis[2],at=radius=>V.add(origin,V.mul(axis,radius));
 return {planet,axis,basis,body,origin,mouthRadius,mouth:at(mouthRadius),inside:at(mouthRadius-depth),exit:at(mouthRadius+105),scale,mesh,key,bound,sternFirst:!!port.wick};
}
// A planet broadcasts the range and bearing to its orbital landing ring.
function contactFix(e){return e.cedarRetreat?cedarLock(e):e.landingRing||e.pos}
// Keep the survey, discovery and traffic coordinates fixed. Only the pilot's
// sight follows a docking assignment, including a bay allocated by traffic.
function pilotSightFix(e){
 if(e.kind!=='station'&&!(flight.sequence?.iceLift&&flight.sequence.port===e))return contactFix(e);
 const s=flight.sequence;
 if(s?.kind==='dock'&&s.port.id===e.id&&s.berthRoute){
  // Lead the sight smoothly down the lock before the mouth passes the eye.
  const {mouth,inside}=s.berthRoute.frame;
  if(s.iceLift){
   const pad=mountToWorld([copperPadX,0,5.56],s.iceLift.origin,s.iceLift.frame.basis,1);
   return V.mix(mouth,pad,smoothStep(clamp((s.t/s.iceLift.ringTime-.33)/.39,0,1)));
  }
  const t=smoothStep(clamp(1-dist(flight.pos,inside)/Math.max(1,3*dist(mouth,inside)),0,1));
  return V.add(mouth,V.mul(V.sub(inside,mouth),t));
 }
 if(!s&&flight.auto===e.id&&flight.autoMode==='dock'&&hasFixedBerth(e))return berthFrame(e).mouth;
 if(!s&&e.prisonWard&&p.mission?.expeditionState?.prisonArrival&&nearBerthEntry(e,flight.pos))return berthFrame(e).mouth;
 return contactFix(e);
}
// Authored encounters use the published sector coordinates for the port.
function chartOrigin(e){return e.orbitalChart?.origin||e.pos}
function navigationPoint(e){
 if(e.spherePart==='sphereCity'&&cityHoldingCourse(e))return cityHoldingPoint(flight.pos);
 if(surveyedHolePassage(e)&&flight.auto===e.id&&(flight.autoMode==='dock'||flight.autoMode==='use'))return holeDockMount(e);
 if(twinLaneRelay(e))return texasLaneApproach(e,flight.pos);
 if(e.ashwick||e.daybell||e.texasSun||e.gammaStar||e.veil19Star!=null){
  const star=e.ashwick?ashwick:e.daybell?daybell:e.veil19Star!=null?veil19Suns[e.veil19Star]:e.gammaStar?gammaStars[e.gammaStar]:texasSun;
  const axis=V.unit(V.sub(flight.pos,e.pos));
  return V.add(e.pos,V.mul(V.len(axis)?axis:[0,1,0],star.atmosphere+800));
 }
 if(e.neutronStar){
  const star=rift41Star,axis=V.unit(V.sub(flight.pos,star.lethalCenter));
  return V.add(star.lethalCenter,V.mul(V.len(axis)?axis:[0,1,0],star.lethalRadius+800));
 }
 if(e.gasGiant||e.uninhabited){const radial=V.unit(V.sub(flight.pos,e.pos));return V.add(e.pos,V.mul(radial,e.r+1100))}
 if(e.oreFrame!==undefined&&bellLeg()==='station'&&e===bellLane())return oreApproachPoint(e);
 if(e.strikeCore){
  const outward=V.sub(flight.pos,e.pos),axis=V.len(outward)>.001?V.unit(outward):[0,1,0];
  return V.add(e.pos,V.mul(axis,strikeRadius(e)+90));
 }
 // Maintenance traffic stops off the ring and above the construction rails.
 if(e.constructionFrame)return mountToWorld([3.2,3.4,7],e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
 if(e.channelLamp)return V.add(e.pos,[0,70,0]);
 // The freighters sweep in from negative X and cross the usual exit fix.
 // Keep the waiting pilot on the far shoulder of the approach. The last
 // turn still uses the actual centreline and pressure door in dockingRoute.
 if(isResearchBerth(e)&&p?.mission?.passage?.stationOrders&&step()?.convoyStop){
  const b=berthFrame(e);
  return mountToWorld([98,48,130],b.mouth,b.basis,1);
 }
 // The returning harbour patrol arcs through the centreline exit while
 // Rook waits for a ticket. Hold above the rail until the doors are free.
 if(e.amberRest&&p?.mission?.expeditionState?.amberDefense&&p.mission.expeditionState.phase==='berth'){
  const b=berthFrame(e);
  return mountToWorld([30,100,160],b.mouth,b.basis,1);
 }
 // Otto approaches Night Ferry from negative local X, then brakes on
 // the exit beacon. Wait below the opposite rail until he is inside.
 if(isFerryBerth(e)){
  const s=p?.mission?.expeditionState;
  if(s?.tidalFlight&&!s.tidalFlight.landed&&s.phase==='berth'){
   const b=berthFrame(e);
   return mountToWorld([100,-55,140],b.mouth,b.basis,1);
  }
 }
 if(hasFixedBerth(e))return berthFrame(e).exit;
 // Legacy campaign carriers receive ships above their advertised hull radius.
 if(e.kind==='station')return mountToWorld([0,0,-e.r-145],e.pos,V.basis(e.yaw,e.pitch,e.roll),1);
 return e.pos;
}
function nearBerthEntry(port,pos){return (guildMoor(port)||port.kind==='station'||port.kind==='planet')&&dist(pos,navigationPoint(port))<48}
// Capture the centreline outside the berth, then sight a point down
// the line. This is a steering cue only. Clearance is still measured at
// the real berth and obstacle checks must follow the curved approach.
function berthInterceptCourse(port,craft,exit){
 const {axis,basis,mouth}=berthFrame(port,craft),rel=V.sub(craft.pos,exit);
 const along=V.dot(rel,axis),cross=V.len(V.sub(rel,V.mul(axis,along)));
 // A ring approached from behind needs more room for the reversal.
 // Keep the outer aim until the craft has passed abeam of the ring.
 const join=smoothStep(clamp(port.kind==='planet'?(cross-180)/480:(cross-550)/1350,0,1));
 const offset=clamp(along-290,0,2750)*(1-join)+2750*join;
 return {point:V.add(exit,V.mul(axis,offset)),up:basis[1],mouth};
}
// A short final inside a mountain may start inverted with a full
// turn still to fly. Scale both the roll limit and its settling rate.
function levelWithBerth(craft,up,dt,rate=.7){
 const [right,top]=craft.direction;
 const x=V.dot(up,right),y=V.dot(up,top);
 if(Math.hypot(x,y)<.25)return;
 const error=normAngle((craft.controlBank||0)-Math.atan2(x,y));
 craft.roll=normAngle(craft.roll+clamp(error*rate/.7,-rate,rate)*dt);
 craft.direction=V.basis(craft.yaw,craft.pitch,craft.roll);
}
function deckRoll(basis){
 const nose=basis[2],upright=V.basis(Math.atan2(nose[0],nose[2]),Math.asin(clamp(nose[1],-1,1)));
 return Math.atan2(V.dot(basis[0],upright[1]),V.dot(basis[0],upright[0]));
}
const shutterTravelTime=1.35;
function hasShutters(port){return !!port.riftPier||port.planetRing||port.veil19Miner===0||port.rift5Docks||port.saffronTerminal||port.cedarRetreat||port.shelfBerth||port.slateLanding||port.verdantGate||port.silverSpire||port.brassSpire||port.badlandsQuay||port.amberRest||port.lanternMine||port.collectorBerth||port.yardGantry||port.prisonWard||port.wagerShip||port.bellStation||hasSideReceivingLock(port)||usesFleetHangar(port)||isResearchBerth(port);}
function shutterOpening(port,slot){
 if(port.newgatePrison){
  const cycle=port.shutterCycle;if(!cycle)return 0;
  return worldClock>cycle.until?clamp(1-(worldClock-cycle.until)/(10/3),0,1):clamp(cycle.from+(worldClock-cycle.start)/(10/3),0,1);
 }
 if(port.planetRing)return planetRingOpening(port,slot??planetRingSlot(port));
 if(isFragmentDock(port)&&externalBay(port,slot??cobaltBaySlot(flight,port)))return 1;
 const cycle=isFragmentDock(port)?port.harborCycles?.[slot??cobaltBaySlot(flight,port)]:port.saffronTerminal?port.harborCycles?.[slot??saffronBaySlot(port)]:port.shutterCycle;if(!cycle)return 0;
 const travel=isFragmentDock(port)?fragmentShutterTime(port):shutterTravelTime;
 if(worldClock>cycle.until)return 1-smoothStep(clamp((worldClock-cycle.until)/travel,0,1));
 return cycle.from+(1-cycle.from)*smoothStep(clamp((worldClock-cycle.start)/travel,0,1));
}
function reserveShutters(port,duration,slot){
 if(port.newgatePrison){
  if((slot??newgateBerth(port,flight).newgateSlot)==='A')port.shutterCycle={from:shutterOpening(port),start:worldClock,until:worldClock+duration+.8};
  return;
 }
 if(port.planetRing){reservePlanetRing(port,duration,slot??planetRingSlot(port));return}
 if(isFragmentDock(port)||port.saffronTerminal){
  slot??=isFragmentDock(port)?cobaltBaySlot(flight,port):saffronBaySlot(port);
  if(isFragmentDock(port)&&externalBay(port,slot))return;
  (port.harborCycles??={})[slot]={from:shutterOpening(port,slot),start:worldClock,until:worldClock+duration+.8};return;
 }
 if(hasShutters(port))port.shutterCycle={from:shutterOpening(port),start:worldClock,until:worldClock+duration+.8};
}
function releaseShutters(port){
 if(port.planetRing)return;
 const cycle=isFragmentDock(port)?port.harborCycles?.[cobaltBaySlot(flight,port)]:port.saffronTerminal?port.harborCycles?.[saffronBaySlot(port)]:port.shutterCycle;
 if(cycle)cycle.until=Math.min(cycle.until,worldClock+shutterTravelTime+.8);
}
function usesInsetShutter(port){return port.bellStation||isResearchBerth(port);}
function shutterLeaves(port,b,visit){
 if(!hasShutters(port)||isFragmentDock(port)||port.saffronTerminal||port.planetRing)return;
 if(port.recoveryFerry){recoveryFerryShutters(port,b,visit);return}
 if(hasSideReceivingLock(port)){
  const open=shutterOpening(port),mouth=Landmarks.custodyMouth;
  for(let j=0;j<8;j++){
   const y=(.57+j*1.13)*(1-open)+(9.65+j*.15)*open;
   visit(Landmarks.custodyShutter(),mountToWorld([mouth[0],y-mouth[1],-.35-j*.18],b.mouth,b.basis,1),b.basis,1);
  }
  return;
 }
 if(port.prisonWard){
  const lift=17.5*shutterOpening(port);
  for(const sign of [1,-1]){
   const basis=[V.mul(b.basis[0],sign),V.mul(b.basis[1],sign),b.axis];
   visit(Landmarks.prisonDoor(),mountToWorld([0,sign*lift,-1.7],b.mouth,b.basis,b.scale),basis,b.scale);
  }
  return;
 }
 const lab=usesInsetShutter(port),half=lab?.35:17.35,width=half/6,open=shutterOpening(port),mesh=port.riftPier?Landmarks.riftLeaf():port.lanternMine?Landmarks.lanternShutter():Landmarks.shutterLeaf(lab);
 for(const sign of [-1,1])for(let i=0;i<6;i++){
  const x=(i+.5)*width*(1-open)+(half+width*.51)*open;
  const z=port.riftPier?-.55-i*.78:(lab?-.038:-1.25)-i*width*.18;
  const leaf=port.brassSpire?Landmarks.spireLeaf(i===0):port.verdantGate?Landmarks.verdantLeaf(i<2):mesh;
  visit(leaf,mountToWorld([sign*x,0,z],b.mouth,b.basis,b.scale),b.basis,b.scale);
 }
}
function shutterContact(port,b,against){
 let hit=null;
 shutterLeaves(port,b,(...part)=>{const next=against(...part);if(next&&(!hit||next.distance<hit.distance))hit=next;});
 return hit;
}
function renderBerth(port,r,t){
 if(isFragmentDock(port)||port.saffronTerminal||guildMoor(port))return;
 const b=berthFrame(port);
 if(port.planetRing){if(dist(r.cam.eye,b.ringCenter)<15000)renderPlanetRing(port,b,r,t);return}
 if(port.digBerth&&p.digRingLost)return;
 if(dist(r.cam.eye,b.mouth)>6500)return;
 const cut=ferryCloakPlane(port);if(cut?.fraction===1)return;
 if(hasCopperWorks(port))drawCopperWorks(port,b,r,t);
 const collar=b.mesh===Landmarks.landingRing;
 // Projecting past the asteroid's radius, the lock misses the main
 // Canvas assembly. Depth-test all twelve moving leaves with the lock
 // itself so the back wall cannot paint over the closed pressure door.
 const separateLock=(port.verdantGate||port.slateLanding||port.brassSpire)&&!r.gl,owner=r.canvasBody;
 if(separateLock)r.canvasBody=b.mesh();
 if(collar&&dist(r.cam.eye,b.mouth)>1450)r.mesh('landing-ring-far',Landmarks.landingRingFar,b.mouth,b.scale,b.basis,9,'#ffffff');
 else if(b.mesh&&!port.digBerth)r.mesh(b.key,b.mesh,b.mouth,b.scale,b.basis,9,'#ffffff',null,0,cut);
 const mouthRange=dist(r.cam.eye,b.mouth);
 const shadow=!r.gl&&!cut&&hasShutters(port)&&mouthRange<Math.max(90,b.bound);
 if(shadow&&b.mesh&&!port.digBerth)(r.canvasShutters??=[]).push({mesh:b.mesh(),pos:b.mouth,basis:b.basis,scale:b.scale});
 if(mouthRange<3500)shutterLeaves(port,b,(mesh,pos,basis,scale)=>{
  const key=port.lanternMine?'lantern-shutter':port.riftPier?'rift-shutter':hasSideReceivingLock(port)?'custody-shutter':port.recoveryFerry||port.verdantGate||port.brassSpire?mesh.doorKey:port.prisonWard?'prison-door':usesInsetShutter(port)?'lab-shutter':'ferry-shutter';
  r.mesh(key,mesh,pos,scale,basis,usesInsetShutter(port)?0:9,'#ffffff',null,0,cut);
  if(shadow)(r.canvasShutters??=[]).push({mesh,pos,basis,scale});
 });
 if(separateLock)r.canvasBody=owner;
 const seq=flight.sequence,npc=world.find(q=>!q.dead&&q.npcPort?.port===port.id&&['approach','launch'].includes(q.npcPort.phase));
 const reserved=seq?.port===port||!!npc,outbound=seq?.port===port?seq.kind==='launch':npc?.npcPort.phase==='launch';
 const activeColor=reserved?(outbound?'#ffbf6a':'#80eed4'):'#95c6d6';
 if(dist(r.cam.eye,b.mouth)>2200)return;
 if(port.brassSpire&&mouthRange<320){
  const light=(x,y,z,c,d)=>r.glow(mountToWorld([x,y,z],b.mouth,b.basis,1),c,d);
  const depth=V.dot(V.sub(r.cam.eye,b.mouth),b.axis);
  for(const side of [-1,1]){
   if(depth>8){
    light(side*17.83,1.65,9,activeColor,2.18);
    light(side*17.83,-7.29,9,activeColor,2.18);
   }
   if(depth>-33){
    light(side*8.65,.04,-33.56,'#59fff2',1.08);
    for(const y of [-5.71,5.8])light(side*7.96,y,-33.5,'#ffba57',1.38);
   }
   // Pulse the inset row toward the pilot's destination. The timing
   // reverses with departure clearance, including a departing NPC.
   for(let k=0;k<6;k++){
    const z=2.48-k*6.45;
    if(depth<z-9)continue;
    const phase=t*4.4+(outbound?1:-1)*k*.88;
    light(side*15.26,.12,z+.9,activeColor,1+(reserved?1.6*Math.max(0,Math.cos(phase))**5:0));
    light(side*9,8.68,z+.87,'#ffe0a2',1.5);
   }
  }
 }
 if(port.slateLanding&&mouthRange<190&&V.dot(V.sub(r.cam.eye,b.mouth),b.axis)>-33){
  const light=(x,y,z,c,d)=>r.glow(mountToWorld([x,y,z],b.mouth,b.basis,1),c,d);
  for(const [i,[u,v]] of Landmarks.slateDogCenters.entries()){
   const wave=.5+.5*Math.cos(t*3-i*Math.PI/4);
   light((887-u)*24/1774,(443.5-v)*12/887,-33.88,'#16bfde',.65+.33*wave);
  }
  for(const x of [-5.5,5.5])for(const y of [-6.55,6.55])light(x,y,-33.5,'#ffc578',1.5);
 }
 if(port.verdantGate&&V.dot(V.sub(r.cam.eye,b.mouth),b.axis)>0){
  for(const sign of [-1,1]){
   for(const [x,y,z] of [[9.7,9.33,5.56],[16.1,.34,4.81],[14.05,-7.93,4.93]]){
    r.glow(mountToWorld([sign*x,y,z],b.mouth,b.basis,1),'#fff4da',1.6);
   }
  }
 }
 if(port.prisonWard&&V.dot(V.sub(r.cam.eye,b.mouth),b.axis)>0){
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   const light=mountToWorld([18.75*Math.cos(a),18.75*Math.sin(a),1.38],b.mouth,b.basis,b.scale);
   const pulse=reserved?.8*Math.max(0,Math.cos(t*5-i*Math.PI/2))**4:0;
   if(!cut||V.dot(V.sub(light,cut.origin),cut.axis)>=0)r.glow(light,activeColor,(1.28+pulse)*b.scale);
  }
 }
 if(isFerryBerth(port)&&b.key==='carrier-hangar'){
  if(dist(r.cam.eye,b.mouth)<480)
   r.mesh('night-ferry-stern',Landmarks.sternFittings,b.mouth,b.scale,b.basis,9,'#ffffff',null,0,cut);
  if(V.dot(V.sub(r.cam.eye,b.mouth),b.axis)>0)for(const s of [-1,1]){
   const lamp=mountToWorld([12*s,9,.86],b.mouth,b.basis,b.scale);
   if(!cut||V.dot(V.sub(lamp,cut.origin),cut.axis)>=0)r.glow(lamp,'#fff9e5',3.3*b.scale);
  }
 }
 if(collar){
  // Sweep toward the active exit along the bore, with the lamps on the
  // plating rather than suspended in the pilot's path.
  const side=V.dot(V.sub(r.cam.eye,b.mouth),b.axis)>0?1:-1;
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a);
   const beacon=mountToWorld([41.65*x,41.65*y,side*7.36],b.mouth,b.basis,1);
   r.glow(beacon,'#ffab52',2.1+3.6*Math.max(0,Math.cos(t*4.5-i*Math.PI/2))**8);
   if(i%2!==0||!reserved)continue;
   for(let j=-2;j<=2;j++){
    const pulse=Math.max(0,Math.cos((t*1.12+(outbound?-j:j)/5)*Math.PI*2))**4;
    r.glow(mountToWorld([29.8*x,29.8*y,2.85*j],b.mouth,b.basis,1),activeColor,1.1+3.7*pulse);
   }
  }
  return;
 }
 for(const sign of [-1,1]){
  for(let i=0;i<5;i++){
   let local=b.planet?[sign*27,-5,12-i*5]:[sign*14,-8,7-i*7];
   if(port.verdantGate)local=[sign*12.7,-8.47,3-i*7];
   if(port.riftPier)local=[sign*11.6,-8.49,5.5-i*5];
   if(hasSideReceivingLock(port))local=[Landmarks.custodyMouth[0]-sign*15.6,.33-Landmarks.custodyMouth[1],-2-i*5.4];
   if(port.prisonWard)local=V.mul([sign*12,-10.5,-5-i*7],b.scale);
   if(port.wagerShip)local=[sign*15.6,-7.9,-1-i*6.3];
   if(port.yardGantry)local=[sign*15.5,-6.96,-2-i*6.2];
   if(port.recoveryFerry)local=[sign*16.05,14,-3.1-i*7.1];
   else if(usesFleetHangar(port))local=V.mul([sign*15.5,-6.35,-2-i*6.2],b.scale);
   if(usesInsetShutter(port))local=V.mul(port.bellStation?[sign*.31,-.168,-.06-i*.126]:[sign*.32,-.12,-.07-i*.12],b.scale);
   // Higher lamp indices are deeper inside the tunnel.
   const light=mountToWorld(local,b.mouth,b.basis,1),phase=t*1.4+(outbound?i:-i)/5;
   if(cut&&V.dot(V.sub(light,cut.origin),cut.axis)<0)continue;
   r.glow(light,activeColor,(usesInsetShutter(port)?.46:1)*((reserved?1.35:1)+1.4*Math.max(0,Math.cos(phase*Math.PI*2))**6));
  }
 }
}
function berthHardwareContact(port,b,from,axis,limit){
 if(port.planetRing){
  const near=raySphere(from,axis,b.ringCenter,b.bound);
  return near!=null&&near<=limit?planetRingSurface(port,b,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,axis,limit)):null;
 }
 if(!b.mesh)return null;
 const radius=b.bound;
 const near=raySphere(from,axis,b.mouth,radius);
 if(near===null||near>limit)return null;
 return orientedMeshContact(b.mesh(),b.mouth,b.basis,b.scale,from,axis,limit);
}
function galleryCarPose(port,t){
 if(port.kind!=='station'||port.newgatePrison||isGasRefinery(port)||port.rift5Docks||port.carrier||port.special||port.wick||port.beckford||port.yardGantry||port.prisonWard||port.bellStation||port.shelfBerth||port.slateLanding||port.hollowRelay||port.verdantGate||port.silverSpire||port.brassSpire||port.badlandsQuay||port.amberRest||isResearchBerth(port))return null;
 const kind=Math.abs(Math.floor(port.model)||0)%3;if(kind===1)return null;
 const span=Math.PI*2/(kind===2?6:8),phase=(t+hash(port.name)%27)%32;
 // Six seconds at each platform and ten seconds under way, with gentle braking.
 const progress=phase<6?0:phase<16?smoothStep((phase-6)/10):phase<22?1:1-smoothStep((phase-22)/10);
 const a=.16+(span-.32)*progress,basis=V.basis(port.yaw,port.pitch,port.roll);
 return {pos:mountToWorld([1.92*Math.cos(a),.183,1.92*Math.sin(a)],port.pos,basis,port.scale),
  basis:V.basis(-a).map(axis=>worldWeaponAxis(axis,basis)),scale:port.scale};
}
// Share the visible station surfaces between weapon rays and moving hulls.
function berthBodyContact(port,against,includeHoists=true){
 if(guildMoor(port))return walkerRigContact(port,against);
 const basis=V.basis(port.yaw,port.pitch,port.roll);
 if(port.wick)return wickHullContact(port,against);
 if(port.collectorBerth)return against(Landmarks.collectionStation(),port.pos,basis,port.r*.82);
 if(isGasRefinery(port)||port.rift5Docks||port.saffronTerminal||port.cedarRetreat||port.yardGantry||port.bellStation||port.shelfBerth||port.slateLanding||port.lanternMine||port.hollowRelay||port.verdantGate||port.silverSpire||port.brassSpire||port.badlandsQuay||port.amberRest){
  let first=null,fitting=null;
  const visitor={fitting:mount=>{fitting=mount},mesh(key,build,pos,size,axes){
   const hit=against(build(),pos,axes,size);
   if(hit&&(!first||hit.distance<first.distance))first=fitting?{...hit,mount:fitting}:hit;
  }};
  if(isGasRefinery(port))visitVeil19Miner(port,visitor,basis);
  else if(port.rift5Docks)visitRift5Base(port,visitor,basis);
  else if(port.saffronTerminal)visitSaffronTerminal(port,visitor);
  else if(port.cedarRetreat)visitCedarRetreat(port,visitor,basis);
  else if(port.shelfBerth)visitShelfWorks(port,visitor,basis);
  else if(port.slateLanding)visitSlateLanding(port,visitor,basis);
  else if(port.silverSpire)visitSilverSpire(port,visitor,basis);
  else if(port.badlandsQuay)visitBadlandsQuay(port,visitor,basis);
  else if(port.amberRest)visitAmberRest(port,visitor,basis);
  else if(port.brassSpire)visitBrassSpire(port,visitor,basis);
  else if(port.verdantGate)visitVerdantGate(port,visitor,basis);
  else if(port.hollowRelay)visitHollowRelay(port,visitor,basis);
  else if(port.lanternMine)visitLanternMine(port,visitor,basis);
  else if(port.bellStation)visitBellHardware(port,visitor,basis,includeHoists);
  else visitYardHardware(port,visitor,basis,includeHoists);
  return first;
 }
 if(port.newgatePrison){
  let best=against(Landmarks.newgateStation(),port.pos,basis,1);
  visitNewgateHatch(port,(key,build,pos,size,axes)=>{const h=against(build(),pos,axes,size);if(h&&(!best||h.distance<best.distance))best=h});
  return best;
 }
 if(port.prisonWard)return against(Landmarks.prisonWard(),port.pos,basis,port.scale);
 if(isResearchBerth(port)){
  const hit=rock=>against(Landmarks.researchLab(rock),port.pos,basis,port.r*.68);
  const stone=hit(true),lab=hit(false);
  return lab&&(!stone||lab.distance<stone.distance)?lab:stone;
 }
 let body=against(port.recoveryFerry?Models.recoveryFerry():port.carrier?shipMesh(port.model):Models.station(port.model),port.pos,basis,port.scale);
 if(port.tidalGuns){
  let fitting=null;
  visitTidalGuns(port,{fitting:value=>{fitting=value},mesh(key,build,pos,scale,axes){
   const hit=against(build(),pos,axes,scale);if(hit&&(!body||hit.distance<body.distance))body={...hit,mount:fitting};
  }},ferryCloakPlane(port));
 }
 const car=galleryCarPose(port,worldClock);if(car){
  const hit=against(Models.galleryCar(),car.pos,car.basis,car.scale);if(hit&&(!body||hit.distance<body.distance))body=hit;
 }
 if(ironmereMoorPort(port))visitIronmereMoors(port,{mesh(key,build,pos,size,axes){
  const hit=against(build(),pos,axes,size);if(hit&&(!body||hit.distance<body.distance))body=hit;
 }});
 if(port.asterFreeport)visitAsterDocks(port,{mesh(key,build,pos,size,axes){
  const hit=against(build(),pos,axes,size);if(hit&&(!body||hit.distance<body.distance))body=hit;
 }});
 if(!port.wagerShip)return body;
 const gallery=against(Landmarks.wagerGallery(),port.pos,basis,port.scale);
 return gallery&&(!body||gallery.distance<body.distance)?gallery:body;
}
function berthSurface(port,from,axis,limit=Infinity){
 // Reject remote ports before constructing their local coordinate system.
 const radius=berthOuterRadius(port);
 if(volleyBounds&&!volleyBounds.has(port))rememberVolleyHull(port,radius);
 const outer=raySphere(from,axis,port.pos,radius);
 if(outer===null||outer>limit)return null;
 const b=berthFrame(port);let solid=null;
 const bound=raySphere(from,axis,port.pos,port.asterFreeport||isFragmentDock(port)||ironmereMoorPort(port)?berthOuterRadius(port):b.body);
 if(bound!==null&&bound<=limit){
  if(b.planet){
   const point=V.add(from,V.mul(axis,bound));
   solid={distance:bound,normal:V.unit(V.sub(point,port.pos))};
  }else solid=berthBodyContact(port,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,axis,limit));
 }
 if(hasCopperWorks(port)){
  const center=copperWorksOrigin(port,b),reach=solid?.distance??limit;
  const near=raySphere(from,axis,center,490);
  if(near!=null&&near<=reach)solid=orientedMeshContact(Landmarks.copperWorks(),center,b.basis,1,from,axis,reach)||solid;
 }
 const casing=berthHardwareContact(port,b,from,axis,solid?.distance??limit)||solid;
 if(port.planetRing||!hasShutters(port))return casing;
 const distance=casing?.distance??limit,entry=raySphere(from,axis,b.mouth,(usesInsetShutter(port)?.48:port.prisonWard?36:port.recoveryFerry||hasSideReceivingLock(port)?28:22)*b.scale);
 if(entry===null||entry>distance)return casing;
 return shutterContact(port,b,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,axis,distance))||casing;
}
function berthPilotContact(port,from,to,travel,sweep,includeHoists=true,holdDoors=true,reach=pilotModelRadius()){
 const b=berthFrame(port),cycle=port.shutterCycle;
 if(holdDoors&&(port.saffronTerminal||isFragmentDock(port)))for(const [index,door] of Object.entries(port.harborCycles||{})){
  if(door.until<worldClock-.15||door.until>=worldClock+.5)continue;
  const bay=isFragmentDock(port)?cobaltDockFrame(port,Number(index),null):saffronBayFrame(port,Number(index)),rel=V.sub(to,bay.mouth);
  if(Math.abs(V.dot(rel,bay.axis))<14&&Math.abs(V.dot(rel,bay.basis[0]))<27&&Math.abs(V.dot(rel,bay.basis[1]))<20)door.until=worldClock+.8;
 }
 if(holdDoors&&cycle&&cycle.until>=worldClock-.15&&cycle.until<worldClock+.5){
  const rel=V.sub(to,b.mouth),lab=usesInsetShutter(port);
  if(Math.abs(V.dot(rel,b.axis))<14&&Math.abs(V.dot(rel,b.basis[0]))<(lab?.36:hasSideReceivingLock(port)?24:18)*b.scale+6&&Math.abs(V.dot(rel,b.basis[1]))<(lab?.22:port.recoveryFerry?20:port.prisonWard?17:9)*b.scale+4)cycle.until=worldClock+.8;
 }
 if(!sweep)return null;
 const against=sweep.mesh;
 const solid=b.planet?sweep.sphere(port.pos,b.body):berthBodyContact(port,against,includeHoists);
 const hardware=port.planetRing&&dist(from,b.ringCenter)<b.bound+travel+reach?planetRingSurface(port,b,against):b.mesh?against(b.mesh(),b.mouth,b.basis,b.scale):null;
 let first=hardware&&(!solid||hardware.distance<solid.distance)?hardware:solid;
 if(port.azureHarbour&&segmentGap(from,to,port.pos)<port.r+azureRidgeHeight+reach){
  const shore=azureIslandContact(port,against);
  if(shore&&(!first||shore.distance<first.distance))first=shore;
 }
 if(hasCopperWorks(port)){
  const center=copperWorksOrigin(port,b);
  if(dist(from,center)<500+travel+reach){
   const surface=against(Landmarks.copperWorks(),center,b.basis,1);
   if(surface&&(!first||surface.distance<first.distance))first=surface;
  }
 }
 if(hasShutters(port)&&dist(from,b.mouth)<travel+Math.max(25,reach)+(usesInsetShutter(port)?.48:port.prisonWard?36:port.recoveryFerry||hasSideReceivingLock(port)?28:22)*b.scale){
  const shutters=shutterContact(port,b,against);
  if(shutters&&(!first||shutters.distance<first.distance))first=shutters;
 }
 return first;
}
function yardCraftClearance(craft){
 if(craft===flight)return fittedPilotSweep(craft.pos,craft.pos).radius+1.2;
 return contactTree(shipMesh(craft.model??ship().model)).radius*(craft.scale||pilotHullScale)+1.2;
}
function yardCorridorContact(port,frame,start,delta,clearance){
 const test=(mesh,pos,basis,size)=>sweepHullSphere(mesh,pos,V.sub(pos,delta),basis,size,start,clearance);
 // Bellwether and research berths have their tunnels built into the station.
 // Only a separate gallery needs a second sweep.
 const body=berthBodyContact(port,test),shed=frame.mesh?test(frame.mesh(),frame.mouth,frame.basis,frame.scale):null;
 return shed&&(!body||shed.distance<body.distance)?shed:body;
}
// Inside an open truss the radial turn used at a closed station can cross a
// crane. Test exits in yard coordinates and leave the truss before turning.
function yardEscapeLeg(port,frame,start,craft){
 const rel=V.sub(start,frame.origin),stand=frame.body+dist(port.pos,frame.origin)+26;
 if(V.len(rel)>=stand||V.dot(rel,frame.axis)>frame.mouthRadius-25)return null;
 const rot=V.basis(port.yaw,port.pitch,port.roll),clearance=yardCraftClearance(craft);
 const directions=[V.unit(rel),rot[0],rot[2],V.mul(rot[2],-1),rot[1],V.mul(rot[1],-1),frame.axis];
 for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1]){
  if(Math.abs(x)+Math.abs(y)+Math.abs(z)>1)directions.push(V.unit(mountToWorld([x,y,z],[0,0,0],rot,1)));
 }
 for(const axis of directions){
  if(V.len(axis)<.99)continue;
  const along=V.dot(rel,axis),length=-along+Math.sqrt(along*along+stand*stand-V.dot(rel,rel));
  const delta=V.mul(axis,length),end=V.add(start,delta);
  if(yardCorridorContact(port,frame,start,delta,clearance))continue;
  return {from:start,end,axis,length,duration:Math.max(1.1,length/42)};
 }
 return false;
}
// Already lined up on the approach beacon. Match lateral velocity while
// the shutters retract, then run straight in from outside the door frame.
// The normal orbital route can back away from a recessed lock because its
// stand-off is measured from the centre of the whole ship or station.
function inboundGlide(port,frame,from,velocity){
 const {axis,mouth,basis,inside,key}=frame;
 if(!['berth-gallery','carrier-hangar','custody-berth','spire-gallery','verdant-gallery','slate-gallery'].includes(key)||
    !ringAttitudeReady(flight.direction,V.mul(axis,-1),basis[1]))return null;
 const local=V.sub(from,mouth),depth=V.dot(local,axis),speed=-V.dot(velocity,axis);
 if(depth<105||depth>165||speed<0||speed>90)return null;
 const side=V.sub(local,V.mul(axis,depth)),drift=V.add(velocity,V.mul(axis,speed));
 if(V.len(side)>9||V.len(drift)>18)return null;
 const gap=45,entrySpeed=30,run=depth-gap;
 const duration=Math.max(shutterTravelTime+.15,run/clamp((speed+entrySpeed)/2,47,54));
 // Bound the entire Hermite segment by its Bezier control polygon.
 // The last two controls lie on the lock axis. Reject an overshoot or
 // any projecting metal in the swept envelope, including fitted weapons.
 if((speed+entrySpeed)*duration>3*run)return null;
 const radius=Math.max(V.len(side),V.len(V.add(side,V.mul(drift,duration/3))));
 const start=V.add(mouth,V.mul(axis,depth));
 if(radius>13||yardCorridorContact(port,frame,start,V.mul(axis,-run),yardCraftClearance(flight)+radius))return null;
 const end=V.add(mouth,V.mul(axis,gap)),join=V.mul(axis,-entrySpeed);
 const glide={from,end,startVelocity:velocity,finishVelocity:join,duration};
 const final={from:end,end:inside,startVelocity:join,finishVelocity:[0,0,0],axis,duration:dist(end,inside)/29};
 return {frame,from,velocity,glide,brake:duration,hold:0,arcTime:0,entrySpeed,final,duration:duration+final.duration};
}
function dockingRoute(port,craft){
 if(port.planetRing)return planetRingDockRoute(port,craft);
 if(port.recoveryFerry)return recoveryFerryDockRoute(port,craft);
 const frame=berthFrame(port,craft),from=craft.pos.slice(),velocity=craft.vel?.slice()||[0,0,0],speed=V.len(velocity),axis=frame.axis;
 // A free-standing ring can face along the traffic lane. A ship arriving
 // from the far hemisphere first rounds the physical globe to the outer fix.
 if(port.orbitalChart&&dist(from,frame.exit)>700){
  const outward=V.unit(V.sub(frame.exit,port.pos));
  const approach={...port,orbitalChart:null,landingRing:V.add(frame.exit,V.mul(outward,40))};
  const transfer=dockingRoute(approach,craft);
  const local=dockingRoute(port,{...craft,pos:frame.exit,vel:[0,0,0],pilot:craft===flight});
  local.transfer=transfer;local.duration+=transfer.duration;return local;
 }
 if(craft===flight&&!frame.planet&&!port.newgatePrison&&!isFragmentDock(port)&&!port.saffronTerminal&&!guildMoor(port)){
  const glide=inboundGlide(port,frame,from,velocity);
  if(glide)return glide;
 }
 // Capture existing momentum before turning. If metal is just ahead, shorten
 // the braking distance so the orbit starts on the same side of that surface.
 let brake=.46;
 if(speed>1){
  const hit=port.yardGantry
   ?yardCorridorContact(port,frame,from,V.mul(velocity,brake*.5),yardCraftClearance(craft))
   :berthSurface(port,from,V.mul(velocity,1/speed),speed*brake+7);
  if(hit)brake=Math.min(brake,Math.max(.001,hit.distance-6)*2/speed);
 }
 const pivot=V.add(from,V.mul(velocity,brake*.5)),escape=port.yardGantry?yardEscapeLeg(port,frame,pivot,craft):null;
 if(escape===false)return null;
 const arcStart=escape?.end||pivot,radial=V.sub(arcStart,frame.origin),radius=V.len(radial);
 const unit=radius>.001?V.mul(radial,1/radius):axis;
 const cos=clamp(V.dot(unit,axis),-1,1),angle=Math.acos(cos);
 let tangent=V.sub(axis,V.mul(unit,cos));
 if(V.len(tangent)<1e-7)tangent=V.cross(unit,Math.abs(unit[1])>.92?[0,0,1]:[0,1,0]);
 tangent=V.unit(tangent);
 const side=V.len(V.sub(radial,V.mul(axis,V.dot(radial,axis))));
 const onAxis=cos>0&&side<.0001&&radius<frame.mouthRadius+45;
 const close=cos>0&&side<(frame.planet?20:12)&&radius<frame.mouthRadius+45;
 const approachClearance=port.cedarRetreat?78:port.orbitalChart?.body??(frame.body+dist(frame.origin,port.pos));
 const orbit=Math.max(frame.mouthRadius+45,approachClearance+24);
 const outboundTurn=(port.lensDocks||port.rift5Docks||isGasRefinery(port))&&angle>.05;
 const stagedEntry=port.newgatePrison||isFragmentDock(port)||surveyedOreMoor(port);
 const stand=outboundTurn?Math.max(frame.mouthRadius,orbit):stagedEntry?frame.mouthRadius:onAxis?radius:close?Math.max(radius,frame.mouthRadius+10):orbit;
 // The eased arc peaks at 1.5 times its average pace. Leave a long
 // arriving transport enough time to bring the stern around the gallery.
 const heavy=craft.kind==='traffic'&&craft.r>=30&&port.name===asterDeliveryPort(p.system);
 // A short sidestep at that pace would throw the pilot across the berth.
 // Hold the peak push of the eased arc to 80 m/s2. A climb to a wider
 // orbit has only the first part of the arc, and may push harder.
 const climb=stand-radius,across=Math.max(radius,stand)*angle;
 const easy=craft!==flight&&!craft.pilot?0:climb>12?Math.max(Math.sqrt(6*climb/140)/.39,Math.sqrt(6*across/80)/.7):
  Math.sqrt(6*V.len([across,climb])/80);
 const arcTime=(stagedEntry?dist(arcStart,frame.exit)<.1:onAxis)?0:Math.max(heavy?2:1.1,easy,
  Math.max(radius,stand)*angle/(frame.planet?140:heavy?56:76),Math.abs(radius-stand)/(heavy?42:58));
 const startFinal=stagedEntry?frame.exit:onAxis?arcStart:V.add(frame.origin,V.mul(axis,stand)),remaining=dist(startFinal,frame.inside);
 const lastTime=Math.max(1.55,remaining/(frame.planet?30:27));
 const entrySpeed=arcTime?Math.min(20,remaining/lastTime):0;
 const final={from:startFinal,end:frame.inside,startVelocity:V.mul(axis,-entrySpeed),finishVelocity:[0,0,0],axis,duration:lastTime};
 if(stagedEntry){
  // Carry one pace through the joins, so the craft does not surge on each leg.
  const inward=V.mul(V.unit(V.sub(frame.entry,startFinal)),27);
  const first=dist(startFinal,frame.entry)/27,second=dist(frame.entry,frame.inside)/21;
  final.end=frame.entry;final.finishVelocity=inward;final.duration=first;
  final.receiving={from:frame.entry,end:frame.inside,startVelocity:inward,finishVelocity:[0,0,0],duration:second};
 }
 let outerLeg;
 if(outboundTurn&&stand>frame.mouthRadius+.1){
  const outer=V.add(frame.origin,V.mul(axis,stand)),duration=dist(outer,frame.exit)/37;
  outerLeg={from:outer,end:frame.exit,startVelocity:V.mul(axis,-entrySpeed),finishVelocity:V.mul(axis,-27),duration};
  final.startVelocity=outerLeg.finishVelocity;
 }
 const hold=frame.newgateSlot==='A'?Math.max(0,(10/3)*(1-shutterOpening(port))-brake):frame.sternFirst?1.8:hasShutters(port)?Math.max(0,(isFragmentDock(port)?fragmentShutterTime(port):shutterTravelTime)*(1-shutterOpening(port,frame.slot))-brake):0;
 return {frame,from,velocity,brake,hold,pivot,escape,unit,tangent,radius,angle,stand,arcTime,entrySpeed,outerLeg,final,
  origin:frame.origin.slice(),duration:brake+hold+(escape?.duration||0)+arcTime+(outerLeg?.duration||0)+final.duration+(final.receiving?.duration||0)};
}
function dockingRoutePose(route,age){
 const s=route;
 if(s.align)return planetRingDockPose(s,age);
 if(s.transfer&&age<s.transfer.duration)return dockingRoutePose(s.transfer,age);
 const t=Math.max(0,age-(s.transfer?.duration||0));
 if(t<s.brake){
  if(s.glide)return playerLanePose(s.glide,t);
  const q=t/s.brake;
  return {pos:V.add(s.from,V.mul(s.velocity,t*(1-q*.5))),vel:V.mul(s.velocity,1-q)};
 }
 if(t<s.brake+s.hold)return {pos:s.pivot.slice(),vel:[0,0,0]};
 let elapsed=t-s.brake-s.hold;
 if(s.escape){
  const leg=s.escape;
  if(elapsed<leg.duration){
   const q=elapsed/leg.duration;
   return {pos:V.mix(leg.from,leg.end,smoothStep(q)),vel:V.mul(leg.axis,leg.length*6*q*(1-q)/leg.duration)};
  }
  elapsed-=leg.duration;
 }
 if(elapsed>=s.arcTime){
  if(s.outerLeg&&elapsed<s.arcTime+s.outerLeg.duration)return playerLanePose(s.outerLeg,elapsed-s.arcTime);
  const age=elapsed-s.arcTime-(s.outerLeg?.duration||0);
  return s.final.receiving&&age>=s.final.duration?playerLanePose(s.final.receiving,age-s.final.duration):playerLanePose(s.final,age);
 }
 const q=elapsed/s.arcTime,q2=q*q,blend=smoothStep(q),db=6*q*(1-q)/s.arcTime;
 // Gain clearance before sweeping across another station wing or around a planet.
 const lift=Math.max(0,s.stand-s.radius),liftQ=clamp(q/.39,0,1),rise=smoothStep(liftQ),drise=6*liftQ*(1-liftQ)/(.39*s.arcTime);
 const aq=lift>12?clamp((q-.30)/.70,0,1):q,turn=s.angle*smoothStep(aq),omega=s.angle*6*aq*(1-aq)/(s.arcTime*(lift>12?.70:1));
 const ca=Math.cos(turn),sa=Math.sin(turn),normal=V.add(V.mul(s.unit,ca),V.mul(s.tangent,sa));
 const across=V.add(V.mul(s.unit,-sa),V.mul(s.tangent,ca)),inward=Math.min(0,s.stand-s.radius);
 const r=s.radius+lift*rise+inward*blend-s.entrySpeed*s.arcTime*q2*(q-1);
 const dr=lift*drise+inward*db-s.entrySpeed*(3*q2-2*q);
 return {pos:V.add(s.origin,V.mul(normal,r)),vel:V.add(V.mul(normal,dr),V.mul(across,r*omega))};
}
function dockingAttitude(route,age,startYaw,startPitch,startRoll){
 if(route.transfer&&age<route.transfer.duration)return dockingAttitude(route.transfer,age,startYaw,startPitch,startRoll);
 if(route.transfer){
  const end=dockingAttitude(route.transfer,route.transfer.duration,startYaw,startPitch,startRoll);
  const {transfer,...local}=route;local.duration-=transfer.duration;
  return dockingAttitude(local,age-transfer.duration,end.yaw,end.pitch,end.roll);
 }
 const s=route,b=s.frame.basis,inward=s.frame.sternFirst?b:[V.mul(b[0],-1),b[1],V.mul(b[2],-1)];
 const initial=V.basis(startYaw,startPitch,startRoll),arc=t=>smoothStep(clamp(t,0,1));
 const lookAhead=.14;
 const forward=dockingRoutePose(s,Math.min(s.duration,age+lookAhead)).vel;
 const moving=s.faceLock&&age<s.brake+s.hold+s.arcTime?
  lookAt(dockingRoutePose(s,age).pos,s.frame.inside).basis:
  V.len(forward)>.1?lookAt([0,0,0],forward).basis:initial;
 const rotate=(a,b,t)=>blendCamera({eye:[0,0,0],basis:a,fov:1},{eye:[0,0,0],basis:b,fov:1},t).basis;
 // The incoming and orbital tangents can be almost opposite at the
 // braking point. Start the turn when the look-ahead reaches the arc,
 // so a zero-speed hold cannot consume the turn before it even begins.
 const turnAt=s.align?0:Math.max(0,s.brake+s.hold-lookAhead);
 const travel=rotate(initial,moving,arc((age-turnAt)/1.05));
 const lockAt=s.align?s.align.duration+s.hold:s.brake+s.hold+(s.escape?.duration||0)+s.arcTime;
 const settle=Math.min(lockAt,1.1,Math.max(.5,lockAt*.45));
 const basis=rotate(travel,inward,arc((age-lockAt+settle)/settle));
 const nose=basis[2],yaw=Math.atan2(nose[0],nose[2]),pitch=Math.asin(clamp(nose[1],-1,1)),up=V.basis(yaw,pitch);
 const roll=Math.atan2(V.dot(basis[0],up[1]),V.dot(basis[0],up[0]));
 // Lean into the push while the arc carries the craft across, and sit level
 // again before it lines up with the berth.
 const level=s.align||s.faceLock||s.escape?0:arc((age-turnAt)/.6)*arc((lockAt-.25-age)/.9);
 if(level>0){
  const span=.35,push=V.mul(V.sub(dockingRoutePose(s,age+span).vel,dockingRoutePose(s,Math.max(0,age-span)).vel),1/(2*span));
  const lean=roll-level*clamp(V.dot(push,up[0])/95,-.42,.42);
  return {yaw,pitch,roll:lean,basis:V.basis(yaw,pitch,lean)};
 }
 return {yaw,pitch,roll,basis};
}
