'use strict';

const newgatePoliceFit={hull:'Cavalier',frame:2100,armor:1.3689,shield:3948,type:'Positron',powerPlant:texasNpcPower,
 guns:[['Adv. Ripper',2],['Ripper',1]],launcher:'Javelin',missiles:20,mines:5};
saffronFactions.newgatePolice='Bretonia Police';
function newgateOfficer(route,pos,slot,seat){
 const e=fitSaffronFighter(route.fleet,saffronFactions.newgatePolice,pos,slot,newgatePoliceFit);
 e.newgateDuty=route.flat?'scout_job':seat?'defend_job':'defend_leader_job';
 e.policeSlot='newgate/'+slot;e.patrolTargetRange=5000;
 return e;
}
// HasReadyWeaponSlot tests munition kinds 0–2 and the case's disabled/destroyed
// flags. The ordinary seeker counts even with an empty magazine; the disruptor does not.
function newgateDisarmed(e){
 return !!e.fittingHealth&&!npcWeaponMounts(e).length&&!npcLauncherMounts(e).some(m=>m.key==='launcher');
}
function newgateRole(key,name,volume,flat){
 const route={key:'br02/newgate/'+key,name,level:6,flat,fleet:'newgatePolice',fitting:newgatePoliceFit,area:{label:name},
  wingOffsets:hudsonFighterSeats,playerSlot:[0,-50,-105],build:newgateOfficer,wander:newgateWander,
  field:{pos:volume.pos,contains:pos=>insideIronmereClearing(volume,pos),clearCourse:newgateLegClear}};
 ironmereFreightSurvey.byKey.set(route.key,route);return route;
}
const newgateDefenders=newgateRole('defend','Golden Harbor prison watch',newgatePocket,false);
const newgateScouts=newgateRole('scout','Golden Harbor channel scout',newgatePass,true);
const newgateWatchZones=[
 {role:newgateDefenders,center:newgatePocket.pos,radius:1500,density:9,repop:10,battle:6,relief:20,encounters:[['defend',.4]]},
 {role:newgateScouts,center:newgatePass.pos,box:newgatePass.half,basis:V.basis(newgatePass.angle),
  radius:Math.hypot(...newgatePass.half),density:5,repop:20,battle:4,relief:30,encounters:[['scout',.67]]}
];
const newgateTrafficZones=[...ironmereFreightSurvey.freightZones,...newgateWatchZones];
const newgateMineOffset=newgateField.grid*.5*Math.max(...newgateField.stones.map(stone=>V.len(stone.offset)));
function newgateLegClear(from,to,clearance=15){
 // Mine streaming follows the player. Evaluate the same deterministic cube seats
 // beyond the streaming bubble before clearing a course for a police fighter.
 const size=newgateField.grid,trigger=newgateField.trigger+clearance,reach=trigger+newgateMineOffset;
 if([newgatePocket,newgatePass].some(v=>insideIronmereClearing(v,from,-reach)&&insideIronmereClearing(v,to,-reach)))return true;
 const min=from.map((x,i)=>Math.floor((Math.min(x,to[i])-reach)/size)),max=from.map((x,i)=>Math.floor((Math.max(x,to[i])+reach)/size));
 for(let x=min[0];x<=max[0];x++)for(let y=min[1];y<=max[1];y++)for(let z=min[2];z<=max[2];z++){
  const c=[x,y,z].map(n=>(n+.5)*size);
  if(!newgateField.contains(c)||segmentGap(from,to,c)>reach)continue;
  const cube=rift41Cube(c,0,newgateField.turns);if(!cube)continue;
  for(const stone of newgateField.stones){
   const pos=mountToWorld(stone.offset,c,cube.basis,size/2);
   if(segmentGap(from,to,pos)<=trigger)return false;
  }
 }
 return true;
}
// The small visitor exit lies inside the station's 600 m broad-phase sphere.
// Test the physical wings and four leaves before rejecting the scout's outbound leg.
function newgateWanderClear(e,to,bodies){
 const delta=V.sub(to,e.pos);
 return bodies.every(body=>{
  if(!body.newgatePrison)return dallasClear(e.pos,to,[body]);
  if(segmentGap(e.pos,to,body.pos)>body.r+e.r)return true;
  return !berthBodyContact(body,(mesh,pos,axes,size)=>sweepHullSphere(mesh,pos,V.sub(pos,delta),axes,size,e.pos,e.r));
 })&&newgateLegClear(e.pos,to,62);
}
function newgateWander(e,dt){
 const {field}=currentPatrolRoute(e.saffronPatrol);let bodies;
 const obstacles=()=>bodies??=dallasObstacles();
 return fieldWanderPoint(e,dt,field.pos,field.contains,{obstacles,
  clear:point=>newgateWanderClear(e,point,obstacles())});
}
function chartedNewgateWatch(){return chartedNewgate()&&p.newgateWatchSurvey}
function newgateScoutLaunch(request,route,state,sites){
 const port=laneRoutePort('BPA Newgate');
 if(request.arrival||!port||dist(request.pos,port.pos)>2700||sites.some(at=>dist(at,port.pos)<10000))return false;
 const frame=newgateBerth(port,{}),slot=state.next++,e=createSaffronPatroller(route,route.fleet,slot,slot,0,0,false,frame.inside.slice());
 e.docked=true;e.vel=[0,0,0];e.npcPort={port:port.id,committed:true,ticket:++portQueueTicket,
  phase:'launchqueue',age:0,duration:0,axis:frame.axis,berthRoute:{frame}};
 return true;
}
function drawNewgateWing(request,entry,state,route=request.zone.role){
 const count=route.kind==='scavenger'?1:route.flat?(Math.random()*7<3?1:2):(route.minWingmates??1)+1+Math.floor(Math.random()*2);
 const sites=p.mission?boardBattleExclusions('newgateBattleSites'):[];
 if(sites.some(site=>dist(request.pos,site)<10000))return 0;
 // Placement tries a random start among the nine arrival methods and wraps
 // to the next permitted method. A station can launch a lone scout mid-flight.
 const methods=new Set([2,3,5,6,7,8]);
 while(methods.size){
  let method=Math.floor(Math.random()*9);
  while(!methods.has(method))method=(method+1)%9;
  if(method<7){
   if(count===1&&newgateScoutLaunch(request,route,state,sites))return 1;
   for(const dock of [2,3,5,6])methods.delete(dock);
   continue;
  }
  methods.delete(method);
  const a=dallasArrival(route.field,method===8,sites,request.pos,!!request.arrival);if(!a)continue;
  const group=hudsonGroupAt(route,a.pos,V.sub(a.dest,a.pos),count);
  if(a.buzz)group.seats[0]=V.add(group.seats[0],[0,50,0]);
  if(group.seats.some(pt=>sites.some(site=>dist(pt,site)<10000)||world.some(q=>!q.dead&&!q.docked&&dist(pt,q.pos)<(q.r||0)+15)||
   !newgateLegClear(pt,a.dest,60)))continue;
  const id=state.next;
  for(const [n,pt] of group.seats.entries()){
   const e=createSaffronPatroller(route,route.fleet,state.next++,id,n,0,false,pt);
   Object.assign(e,{yaw:group.yaw,pitch:group.pitch,roll:0,cruise:!a.buzz,vel:V.mul(group.axis,a.buzz?75:565),
    wanderOrder:{point:a.dest.slice(),range:a.buzz?401:100}});
  }
  return count;
 }
 return 0;
}
function drawNewgateTraffic(request,state,maxShips=1){
 if(request.zone.weights)return drawIronmereLaneTraffic(request,state,maxShips);
 return drawRegionalPopulation(request,state,maxShips,request.zone.spawn||(request.zone.role.fleet==='newgatePolice'?drawNewgateWing:drawCedarFreight));
}
ironmereFreightSurvey.populate=function(routes,state,dt){
 if(!chartedNewgateWatch())return updateCedarFreight(routes,state,dt);
 const zones=p.ironmereLaneTrafficSurvey?ironmereLiveLaneZones():p.ironmereTransferSurvey?(p.mission?ironmereJobZones:ironmereFreeZones):(p.mission?newgateWatchZones:newgateTrafficZones);
 state.cedarHeartbeat??=3;updateRegionalPopulation(zones,state,'cedarHeartbeat',dt,drawNewgateTraffic);
 return zones.some(zone=>gikkaPopulationDistance(zone,flight.pos)<2000);
};
function populateNewgateDeparture(){
 if(!chartedNewgate()||!p.newgatePostSurvey||populateIronmereLaneArrival(flight.pos))return;
 if(dist(flight.pos,newgatePocket.pos)<2000)p.newgateWatchSurvey=1;
 else if(!p.ironmereTransferSurvey||dist(flight.pos,ironmereConvoyPath.legs[1][1])>3000)return;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 fillRegionalArrival(p.ironmereTransferSurvey?ironmereJobZones:newgateWatchZones,state,flight.pos,drawNewgateTraffic);
}
