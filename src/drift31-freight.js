'use strict';

Object.assign(saffronFactions,{cedarGuild:drift31Guild,reclamation:drift31Project});
const cedarFreightStops={
 cedarGuild:[['Holman Outpost',0],...drift31Extractors.filter(s=>s.faction===drift31Guild).map(s=>[s.name,3])],
 reclamation:[['Harris',0],['Reclamation Water Five',2],...drift31Extractors.filter(s=>s.faction===drift31Guild).map(s=>[s.name,3])]
};
const cedarFreightPaths=[
 {key:'bw10/planetform2',name:'Reclamation water flight',fleet:'reclamation',zones:[[-32257,2320,33,5116],[-28821,6815,41,6230],[-18317,16100,51,21873]],heights:[0,0,60]},
 {key:'bw10/img1',name:'Cedar Guild shipment',fleet:'cedarGuild',zones:[[14913,23600,-104,3257],[2043,22839,-92,22593],[-9862,22989,-50,1597]],heights:[120,120,120]}
];
function registerMiningTradePaths(system,enabled,records){
 registerFrontierPatrolSurvey(system,enabled,records.map(route=>({waypointRange:500,cruiseArrival:true,closed:false,...route})),updateCedarFreight);
 const survey=frontierPatrolSurveys.get(system);
 for(const route of survey.routes){
  for(const [i,line] of route.legs.entries())for(const pt of line)pt[1]=route.heights[i];
  const points=[route.legs[0][0],...route.legs.slice(1).map((line,i)=>V.mix(route.legs[i][1],line[0],.5)),route.legs.at(-1)[1]];
  route.guideLegs=route.legs.map((_,i)=>[points[i],points[i+1]]);
  patrolMapWeights.set(route.key,[[saffronFactions[route.fleet],10]]);
  route.carriers=1;route.wingOffsets=[[0,0,0],...asterFreightSeats];route.playerSlot=[55,-40,-80];
  const twin={...route,key:route.key+'/pair',carriers:2,wingOffsets:[[0,0,0],[0,-50,-300],...asterFreightSeats],playerSlot:[26,50,-13]};
  survey.byKey.set(twin.key,twin);
 }
 survey.freightZones=survey.routes.flatMap(route=>patrolPopulationCylinders(route,true)
  .map(zone=>({...zone,battle:4,repop:90,encounters:[['transport',33]]})));
 return survey;
}
const cedarFreightSurvey=registerMiningTradePaths('Tau-31',()=>!!p.drift31ExtractionSurvey,
 cedarFreightPaths.map(route=>({...route,order:[1,2,3],level:10,build:cedarFreightHull})));
const cedarFreightZones=cedarFreightSurvey.freightZones;
function cedarCouplingBusy(port,npc){
 const size=npc?npc.mooring:ship().mooring,request=flight.portRequest?.port===port.id?flight.portRequest:null;
 // A berthed hull must be able to release before any waiting hull enters.
 if(npc?.npcPort?.phase==='launchqueue'||!npc&&p.port===port.name)return false;
 const ticket=npc?.npcPort?.ticket??request?.ticket??Infinity;
 if(npc&&size===ship().mooring&&(p.port===port.name||flight.sequence?.port===port||request&&request.ticket<ticket))return true;
 return world.some(e=>e!==npc&&!e.dead&&e.mooring===size&&e.npcPort?.port===port.id&&
  (['approach','docked','launch'].includes(e.npcPort.phase)||e.npcPort.ticket<ticket));
}
function cedarFreightHull(route,pos,slot,seat){
 const guild=route.fleet==='cedarGuild',company=saffronFactions[route.fleet];
 if(seat>=route.carriers)return fitSaffronFighter(route.fleet,company,pos,slot,guild?saffronFittings.guild:saffronFittings.company);
 const e=createRegionalTransport(company,pos,slot);
 if(guild){
  const health=Math.round(420*(prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1));
  Object.assign(e,{model:Models.names.indexOf('Train'),scale:32,r:83,vesselClass:'Ore train',maxHealth:health,health,
   turretLoadout:Array(6).fill(e.gunIndex)});
 }
 e.cargo={};return e;
}
function cedarFreightPort(name){return laneRoutePort(name)||world.find(e=>freightPatrolMoor(e)&&e.name===name)}
function cedarFreightCenter(name){
 const e=cedarFreightPort(name);return e.landingRing||e.pos;
}
function cedarChooseStops(route){
 const stops=cedarFreightStops[route.fleet],pick=arr=>arr[Math.floor(Math.random()*arr.length)];
 const receiving=pick(stops),departure=pick(stops.filter(s=>dist(cedarFreightCenter(s[0]),cedarFreightCenter(receiving[0]))>=5000));
 return [departure,receiving];
}
function launchCedarFreight(e){
 const plan=e.cedarHaul,from=plan.to;plan.to=plan.from;plan.from=from;plan.final=false;
 const stops=cedarFreightStops[e.patrolFleet],first=stops.find(s=>s[0]===from)[1],last=stops.find(s=>s[0]===plan.to)[1];
 e.patrolReverse=last<first;e.patrolLeg=clamp(e.patrolReverse?first-1:first,0,currentPatrolRoute(e.saffronPatrol).legs.length-1);
 // The original mining encounter dispatches a patrol_path guide. Only a
 // trade guide runs GenerateCargo; neither fitted transport carries stock.
 e.cargo={};
}
function cedarFreightOrder(e,route,leader,dt){
 const plan=e.cedarHaul;if(e.npcPort)return updateNpcPort(e,dt);
 const dest=cedarFreightPort(plan.to),leg=route.guideLegs[e.patrolLeg],fix=e.patrolLeg+(e.patrolReverse?0:1);
 if(!plan.final){
  const last=cedarFreightStops[e.patrolFleet].find(s=>s[0]===plan.to)[1];
  if(leader?.cedarHaul?.final||!leader&&fix===last&&dist(e.pos,leg[e.patrolReverse?0:1])<510)plan.final=true;
  if(!plan.final)return false;
 }
 // Fighters cannot plug into the medium freight sockets. They stay on
 // screen duty outside the couplings and rejoin their own departing transport.
 if(freightPatrolMoor(dest)&&!e.mooring){
  if(leader&&leader.cedarHaul.to!==plan.to){Object.assign(plan,{to:leader.cedarHaul.to,from:leader.cedarHaul.from,final:false});e.patrolReverse=leader.patrolReverse;e.patrolLeg=leader.patrolLeg;return false}
  if(!leader){launchCedarFreight(e);return false}
  advanceNpcCruise(e,dt,false);
  const spot=mountToWorld([e.patrolPlace*65,110,630],dest.pos,V.basis(dest.yaw),1);
  steerPatrol(e,spot,clamp(dist(e.pos,spot)*.6,0,95),dt);return true;
 }
 const frame=berthFrame(dest,e),gap=dist(frame.exit,e.pos),goal={id:dest.id,pos:frame.exit,offLane:true,escortCheckpoint:true,r:0};
 if(gap<170&&queueNpcBerth(e,dest,true,dt))return true;
 updateNpcRoute(e,dt,goal);return true;
}
function drawCedarFreight(request,entry,state){
 const {role,leg}=request.zone,near=gikkaNearShips(request.pos);
 if(near.some(e=>e.cedarHaul))return 0;
 const route=Math.random()<5/8?role:currentPatrolRoute(role.key+'/pair');
 const senior=Math.random()<.5,count=route.carriers+Number(senior)+Math.floor(Math.random()*3);
 const [from,to]=cedarChooseStops(route),reverse=to[1]<from[1],dir=V.unit(V.sub(route.legs[leg][reverse?0:1],route.legs[leg][reverse?1:0]));
 const id=state.next;
 if(!placeSaffronWing(route,leg,state,count,[],request.pos,route.fleet,senior,reverse))return 0;
 for(const e of world)if(e.saffronPatrol===route.key&&e.patrolGroup===id){
  const seat=e.patrolPlace,job=seat<route.carriers?'transport':senior&&seat===route.carriers?'escort_leader':'escort';
  e.pilotLevel=job==='escort'?route.level-1:route.level;e.cedarHaul={from:from[0],to:to[0],job,final:false};e.cargo={};
  // If admission occurred beyond an intermediate destination, approach the
  // chosen target from the other side of its fix, as the patrol guide does.
  if(leg<Math.min(from[1],to[1])||leg>=Math.max(from[1],to[1])){
   e.patrolReverse=leg>=to[1];const axis=V.mul(dir,e.patrolReverse===reverse?1:-1);e.yaw=Math.atan2(axis[0],axis[2]);e.vel=V.mul(axis,565);
  }
 }
 return count;
}
function updateCedarFreight(routes,state,dt){
 state.cedarHeartbeat??=3;
 const zones=frontierPatrolSurveys.get(p.system).freightZones;
 updateRegionalPopulation(zones,state,'cedarHeartbeat',dt,(q,s)=>drawRegionalPopulation(q,s,1,drawCedarFreight));
 return zones.some(zone=>gikkaPopulationDistance(zone,flight.pos)<2000);
}
