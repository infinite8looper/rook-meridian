'use strict';
// Retail docking_ringx2_lod.cmp, in metres. Docking point A02 is outermost.
// Slot A keeps the published Golden Hollow approach and its existing orientation.
// The inbound pilot faces −Z in this local frame. Retail +X is cockpit right.
const planetRingSockets=[-98.968,99.547],planetRingTravel=4;
function planetRingSlot(port,craft=flight){
 if(craft===flight)return p.planetRingBay===1?1:0;
 return craft?.harborBay===0?0:1;
}
function planetRingFrame(port,craft=flight){
 const slot=planetRingSlot(port,craft),chart=port.orbitalChart,basis=lookAt([0,0,0],chart.axis).basis,axis=basis[2];
 const ringCenter=V.sub(port.landingRing,mountToWorld([planetRingSockets[0],-1.133,88.219],[0,0,0],basis,1));
 const at=z=>mountToWorld([planetRingSockets[slot],-1.133,z],ringCenter,basis,1);
 const mouth=at(88.219),exit=at(200.355);
 return {planet:true,axis,basis,body:port.r,ringCenter,slot,mouth,inside:mouth,entry:at(123.139),exit,
  origin:V.sub(mouth,V.mul(axis,chart.mouthRadius)),mouthRadius:chart.mouthRadius,scale:1,key:'planet-ring',bound:295,mesh:null};
}
function nominatePlanetRing(port,craft){
 if(craft===flight&&(flight.portRequest?.port===port.id||flight.sequence?.port===port||p.port===port.name))return;
 const occupied=[0,0];
 if(craft!==flight&&(flight.sequence?.port===port||flight.portRequest?.port===port.id||flight.auto===port.id&&flight.autoMode==='dock'))occupied[planetRingSlot(port,flight)]++;
 for(const other of world)if(other!==craft&&!other.dead&&other.npcPort?.port===port.id&&other.npcPort.phase!=='docked')occupied[planetRingSlot(port,other)]++;
 const slot=occupied[0]===occupied[1]?Number(craft!==flight):Number(occupied[1]<occupied[0]);
 if(craft===flight)p.planetRingBay=slot;else craft.harborBay=slot;
}
function planetRingOpening(port,slot){
 const cycle=port.planetRingCycles?.[slot];if(!cycle)return 0;
 const opened=t=>clamp(cycle.from+(t-cycle.start)/planetRingTravel,0,1);
 return worldClock<=cycle.until?opened(worldClock):Math.max(0,opened(cycle.until)-(worldClock-cycle.until)/planetRingTravel);
}
function reservePlanetRing(port,duration,slot){
 const from=planetRingOpening(port,slot);
 (port.planetRingCycles??={})[slot]={from,start:worldClock,until:worldClock+duration+.8};
}
function planetRingAudioState(){
 if(!p||mode!=='flight'&&mode!=='approach'||warp||transit||flight.sequence?.surfaceAge!=null)return null;
 const port=world.find(e=>e.planetRingCycles&&dist(e.landingRing,flight.pos)<1550);
 if(!port)return null;
 const b=planetRingFrame(port),states=[];
 for(const slot of [0,1]){
  const cycle=port.planetRingCycles[slot];if(!cycle)continue;
  const fraction=planetRingOpening(port,slot),closing=worldClock>cycle.until;
  if(closing?fraction<=0:fraction>=1)continue;
  const source=mountToWorld([planetRingSockets[slot],0,12],b.ringCenter,b.basis,1);
  const offset=V.sub(source,flight.pos),range=V.len(offset);if(range>=1200)continue;
  const falloff=1-smoothStep(clamp((range-350)/850,0,1));
  states.push({slot,closing,age:planetRingTravel*(closing?1-fraction:fraction),gain:.29*falloff,
   pan:V.dot(flight.direction[0],V.mul(offset,1/Math.max(1,range)))});
 }
 return states;
}
function planetRingSurface(port,b,against,skip=null){
 let nearest=null;
 planetRingParts(port,b,(key,build,pos,basis,scale,mount)=>{
  if(mount&&mount===skip)return;
  const hit=against(build(),pos,basis,scale);
  if(hit&&(!nearest||hit.distance<nearest.distance))nearest=mount?{...hit,mount}:hit;
 });
 return nearest;
}
function planetRingDockRoute(port,craft){
 const frame=planetRingFrame(port,craft),axis=frame.axis,zero=[0,0,0],inward=V.mul(axis,-25);
 const align={from:craft.pos.slice(),end:frame.exit,startVelocity:craft.vel?.slice()||zero,finishVelocity:zero,
  brakeTime:.15,duration:Math.max(.4,dist(craft.pos,frame.exit)/32)};
 const hold=Math.max(0,planetRingTravel*(1-planetRingOpening(port,frame.slot))-align.duration);
 const receive={from:frame.exit,end:frame.entry,startVelocity:zero,finishVelocity:inward,duration:dist(frame.exit,frame.entry)/25};
 const final={from:frame.entry,end:frame.mouth,startVelocity:inward,finishVelocity:zero,duration:dist(frame.entry,frame.mouth)/18};
 return {frame,align,hold,receive,final,duration:align.duration+hold+receive.duration+final.duration};
}
function planetRingDockPose(route,age){
 if(age<route.align.duration)return playerLanePose(route.align,age);
 const moving=age-route.align.duration-route.hold;
 if(moving<0)return {pos:route.align.end.slice(),vel:[0,0,0]};
 return moving<route.receive.duration?playerLanePose(route.receive,moving):playerLanePose(route.final,moving-route.receive.duration);
}
function rememberPlanetRingPort(){
 const visits={};
 for(const port of world){
  if(!port.planetRing)continue;
  const visitors=saveCobaltVisitors(port),doors=[];
  for(const [slot,cycle] of Object.entries(port.planetRingCycles||{})){
   if(worldClock<cycle.until||planetRingOpening(port,slot)>0)doors.push([Number(slot),{
    from:cycle.from,start:cycle.start-worldClock,until:cycle.until-worldClock}]);
  }
  if(visitors.length||doors.length)visits[port.ringBattery.id]={visitors,doors};
 }
 if(Object.keys(visits).length)p.planetRingVisits=visits;else delete p.planetRingVisits;
 delete p.planetRingVisit;
}
function restorePlanetRingPort(){
 for(const port of world){
  if(!port.planetRing)continue;
  const visit=p.planetRingVisits?.[port.ringBattery.id]||(p.system==='Omicron Gamma'&&p.planetRingVisit);
  if(!visit)continue;
  restoreCobaltVisitors(port,visit.visitors);
  port.planetRingCycles=Object.fromEntries((visit.doors||[]).map(([slot,c])=>[slot,{from:c.from,start:worldClock+c.start,until:worldClock+c.until}]));
 }
}
