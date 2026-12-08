'use strict';

// Source ring numbers and metre positions, including the irregular spacing at ring 16.
const ironmereTradeLanes=[
 {first:10,yaw:90,from:'Birmingham Station',to:'gate:New London',rings:[[-4057,-28201],[-11557,-28201],[-19057,-28201],[-26556,-28201],[-34056,-28201],[-41556,-28200],[-49043,-28200],[-56556,-28200],[-64055,-28200],[-71555,-28201]]},
 {first:34,yaw:69,from:'Sheffield Station',to:'Birmingham Station',rings:[[33686,-14568],[26676,-17235],[19667,-19902],[12657,-22570],[5647,-25237],[-1362,-27904]]}
];
const ironmereFreightLanes=[verdantIceLane,...ironmereTradeLanes];
const ironmereLaneRoutes=ironmereTradeLanes.map(lane=>{
 const route={...ironmereConvoyRoute('custody',1,true),key:'br02/lane-transfer/'+lane.first,
  name:'Ironmere custody flight',tradeLane:lane,legs:[[lane.rings[0],lane.rings.at(-1)].map(([x,z])=>[x,0,z])]};
 ironmereFreightSurvey.byKey.set(route.key,route);return route;
});
// Retain the other encounter tickets. An unimplemented job cannot turn into
// an extra prisoner convoy simply because the local population has space.
const ironmereLaneZones=[
 {center:[-37900,0,-28075],box:[850,850,68000],angle:90,links:[0],weights:[4,18,12]},
 {center:[16269,0,-21260],box:[850,850,37000],angle:69,links:[1],weights:[5,17,12]},
 {center:[-74032,0,-28339],radius:4000,links:[0],weights:[4,1,15,10,5]},
 {center:[-2790,0,-28463],radius:5000,links:[0,1],weights:[3,5,14,9,4]},
 {center:[35089,0,-13367],radius:5000,links:[1],weights:[5,1,16,11]}
].map((z,i)=>{
 const lane=!!z.box;
 return {...z,...(lane?{box:z.box.map(n=>n*.5),basis:V.basis(z.angle*Math.PI/180),radius:Math.hypot(...z.box)*.5,priorityRadius:0}:{}),
  density:lane?6:i===2?10:9,repop:lane?15:10,battle:lane||i===2?4:6,relief:lane||i===2?15:20};
});
const ironmereLaneFreeZones=[...ironmereFreeZones,...ironmereLaneZones],ironmereLaneJobZones=[...ironmereJobZones,...ironmereLaneZones];
// The chart calls this the California gate. Its real reciprocal is Iw04 (Cortez).
const ironmereKingstonZone={center:[41896,0,-74385],radius:4000,density:9,repop:10,battle:6,relief:20,weights:[10,12,9,6]};
const ironmereKingstonFreeZones=[...ironmereLaneFreeZones,ironmereKingstonZone],ironmereKingstonJobZones=[...ironmereLaneJobZones,ironmereKingstonZone];
function ironmereLiveLaneZones(){
 if(p.ironmereDefenseSurvey&&p.ironmereFieldHuntSurvey&&p.ironmereMiningAssaultSurvey)return p.mission?ironmereMiningJobZones:ironmereMiningFreeZones;
 if(p.ironmereDefenseSurvey&&p.ironmereFieldHuntSurvey)return p.mission?ironmereFieldJobZones:ironmereFieldFreeZones;
 if(p.ironmereDefenseSurvey)return p.mission?ironmereWatchJobZones:ironmereWatchFreeZones;
 if(p.ironmereKingstonSurvey)return p.mission?ironmereKingstonJobZones:ironmereKingstonFreeZones;
 return p.mission?ironmereLaneJobZones:ironmereLaneFreeZones;
}
function ironmereLaneTrafficChart(){return p.system==='Manchester'&&p.ironmereLaneTrafficSurvey&&chartedNewgateWatch()}
function ironmereLaneEnd(lane,far){
 const number=far?lane.first+lane.rings.length-1:lane.first;
 return world.find(e=>e.verdantRing===number);
}
function rememberIronmereLaneExit(entry,end){
 if(!entry?.verdantRing||!end?.verdantRing||!ironmereLaneTrafficChart()||!p.saffronPatrols)return;
 const waits=p.saffronPatrols.laneHeadway??={};
 waits[end.verdantRing]=7;
}
function updateIronmereLaneHeadway(waits,dt){
 for(const end in waits){
  waits[end]-=dt;if(waits[end]<=0)delete waits[end];
 }
}
function ironmereLaneArrival(request,route,sites,count=3){
 const lane=route.tradeLane,first=ironmereLaneEnd(lane,false),last=ironmereLaneEnd(lane,true);
 if(!first||!last)return;
 const rings=first.gridRings.map(getE),nearestRing=nearest(rings,request.pos);
 if(dist(nearestRing.pos,request.pos)>5000)return;
 const from=nearestRing.gridIndex,terminal=from===0||from===rings.length-1;
 const outward=from===0?1:from===rings.length-1?-1:Math.random()<.5?-1:1;
 for(const direction of terminal?[outward]:[outward,-outward]){
  const exit=direction>0?first:last;
  const middle=request.pos!==flight.pos||gikkaPopulationDistance(request.zone,request.pos)>=10||!!request.zone.box&&!terminal;
  for(let i=from+direction;i>=0&&i<rings.length;i+=direction){
   const ring=rings[i];if(dist(ring.pos,request.pos)<=5000)continue;
   if((dist(exit.pos,flight.pos)<4000)===middle||laneOffline(ring)||laneOffline(exit)||sites.some(at=>dist(at,ring.pos)<10000))return;
   const nearEnd=Math.abs(exit.gridIndex-i)<=2;
   if(nearEnd&&p.saffronPatrols?.laneHeadway?.[exit.verdantRing]>0)return;
   const axis=V.unit(V.sub(rings[i-direction].pos,ring.pos)),forward=V.dot(axis,V.basis(ring.yaw)[2])<0;
   const offset=request.pos!==flight.pos&&dist(request.pos,flight.pos)>4000?0:3750;
   const seat=V.add(V.add(ring.pos,[0,forward?255:-255,0]),V.mul(axis,offset));
   if(world.some(e=>!e.dead&&!e.docked&&e.npcLane&&getE(e.npcLane.entry)?.laneRoute===first.laneRoute&&V.dot(e.npcLane.axis,axis)>.9&&dist(e.pos,seat)<=15000))return;
   const group=hudsonGroupAt(route,seat,axis,count);
   if(hudsonSeatsClear(group.seats,request.pos,false,sites,route))return {...group,entry:ring,exit,outward:exit===last};
   return;
  }
 }
}
// A lane guide can select a second connected lane, whereas bowex1 always
// follows its two signed patrol segments and their fixed terminal tiepoints.
function ironmereTradeStops(route,group){
 const lane=route.tradeLane,from=group.outward?lane.from:lane.to,to=group.outward?lane.to:lane.from;
 const stops=[from,to];
 if(route.freightKind==='armored'&&lane===verdantIceLane&&p.ironmereKingstonSurvey){
  const end=group.outward?0:1;
  if(group.dock?.name==='Kingston Border Station'||(!group.outward||!group.dock&&!group.fromGate)&&Math.random()<.5)stops[end]='Kingston Border Station';
 }
 if(group.entry&&Math.random()>=.5){
  const options=ironmereFreightLanes.filter(other=>other!==lane&&(other.from===to||other.to===to));
  if(options.length){
   const other=options[Math.floor(Math.random()*options.length)];
   stops.push(other.from===to?other.to:other.from);
  }
 }
 return stops;
}
function ironmereLaneNode(name){return name==='Kingston Border Station'?verdantIceLane.from:name}
function ironmereTradeLeg(order){
 const from=ironmereLaneNode(order.stops[order.leg]),to=ironmereLaneNode(order.stops[order.leg+1]);
 return ironmereFreightLanes.find(lane=>(lane.from===from&&lane.to===to)||(lane.to===from&&lane.from===to));
}
function placeIronmereLaneGroup(request,route,sites,count){
 const z=request.zone,methods=new Set(z.box?(request.arrival?[7,8]:[1]):request.arrival?[2,3,4,5,6,7,8]:[1,2,3,4,5,6,7,8]);
 const field={contains:q=>gikkaPopulationDistance(z,q)<=0,clearCourse:newgateLegClear};
 while(methods.size){
  let method=Math.floor(Math.random()*9);
  while(!methods.has(method))method=(method+1)%9;
  methods.delete(method);
  if(method===1){
   const group=ironmereLaneArrival(request,route,sites,count);
   if(group)return group;
  }else if(method<7){
   if(count===1){const launch=ironmereDockArrival(request,route,sites);if(launch)return launch}
   for(const dock of [2,3,4,5,6])methods.delete(dock);
  }else{
   const a=dallasArrival(field,method===8,sites,request.pos,!!request.arrival);if(!a)continue;
   const group=hudsonGroupAt(route,a.pos,V.sub(a.dest,a.pos),count);
   if(a.buzz)group.seats[0]=V.add(a.pos,[0,50,0]);
   if(group.seats.some((pt,n)=>sites.some(at=>dist(pt,at)<10000)||
    world.some(e=>!e.dead&&!e.docked&&dist(e.pos,pt)<(e.r||0)+(n<route.carriers?route.carrierRadius:12))))continue;
   group.fix={point:a.dest,range:a.buzz?401:100,buzz:a.buzz};
   group.outward=Math.random()<.5;
   return group;
  }
 }
}
function ironmereTradeTicket(zone,draw){
 const w=zone.weights;
 if(p.ironmereScavengerSurvey&&ironmereScavengerRoutes.has(zone)&&draw>=w[0]+w[1]&&draw<w[0]+w[1]+w[2])return 'scavenger';
 if(ironmereMiningAssaults.has(zone))return p.ironmereMiningAssaultSurvey&&draw>=w[0]&&draw<w[0]+w[1]?'assault':null;
 if(zone.huntField)return p.ironmereFieldHuntSurvey&&draw>=w[0]&&draw<w[0]+w[1]?'assault':null;
 if(zone.defenseFirst&&p.ironmereHoleHuntSurvey&&ironmereGuildHunts.has(zone)&&draw>=w[0]&&draw<w[0]+w[1])return 'assault';
 if(zone.defenseFirst)return p.ironmereDefenseSurvey&&draw<w[0]?'defend':null;
 if(zone===ironmereKingstonZone&&p.ironmereDefenseSurvey&&draw<w[0])return 'defend';
 if(zone===ironmereKingstonZone)return p.ironmereKingstonSurvey&&p.ironmereArmoredSurvey&&draw>=31&&draw<37?'armored':null;
 if(draw<w[0])return 'custody';
 if(!p.ironmereCommercialSurvey)return null;
 const lightAt=w[0]+(zone.box?0:w[1]);
 if(draw<lightAt)return p.ironmereDefenseSurvey?'defend':null;
 const heavyAt=lightAt+w[zone.box?1:2];
 if(draw<heavyAt)return p.ironmereLightFreightSurvey?'freighter':null;
 const armoredAt=heavyAt+w[zone.box?2:3];
 if(draw<armoredAt)return 'transport';
 return !zone.box&&w.length===5&&draw<armoredAt+w[4]&&p.ironmereArmoredSurvey?'armored':null;
}
function drawIronmereLaneTraffic(request,state,maxShips=1){
 const z=request.zone;
 if(state.battleCount>=z.battle||state.calmAge!=null&&state.calmAge<z.relief)return 0;
 const sites=p.mission?boardBattleExclusions('newgateBattleSites'):[];
 if(sites.some(at=>dist(at,request.pos)<10000||dist(at,flight.pos)<10000))return 0;
 const sum=z.weights.reduce((a,b)=>a+b,0);
 let created=0;
 while(created<maxShips){
  const kind=ironmereTradeTicket(z,Math.random()*sum);if(!kind)break;
  if(kind==='scavenger'){
   if(!drawNewgateWing(request,null,state,ironmereScavengerRoute(z)))break;
   created++;continue;
  }
  if(kind==='defend'||kind==='assault'){
   const count=kind==='defend'?drawIronmereWatch(request,state):drawNewgateWing(request,null,state,ironmereAreaAssaultRoute(z));
   if(!count)break;
   created+=count;continue;
  }
  const transfer=kind==='custody',path=z===ironmereKingstonZone?{tradeLane:verdantIceLane}:ironmereLaneRoutes[z.links[Math.floor(Math.random()*z.links.length)]];
  const {route,count}=transfer?{route:path,count:3}:ironmereLaneManifest(z,path.tradeLane,kind);
  const group=placeIronmereLaneGroup(request,route,sites,count);if(!group)break;
  const stops=ironmereTradeStops(route,group),id=state.next,fix=group.fix;
  const freight=route.commercial?ironmereManifest(route,stops):null;
  const local=dist(laneRoutePort(stops[1]).pos,group.seats[0])<dist(laneRoutePort(stops[0]).pos,group.seats[0]);
  for(const [n,pos] of group.seats.entries()){
   const e=createSaffronPatroller(route,route.fleet,state.next++,id,n,0,false,pos);
   const carrier=!transfer&&n<route.carriers;
   const job=transfer?['custody','escort_leader','escort'][n]:carrier?route.freightKind:route.senior&&n===route.carriers?'escort_leader':'escort';
   e.pilotLevel=job==='escort'&&!(kind==='freighter'&&route.carriers===2)?3:4;
   e.cargo=carrier?ironmereCargoLoad(e,freight.good):{};
   e.hudsonOrder={stops,leg:0,end:stops.at(-1),grade:e.pilotLevel,job,...(carrier?{freight:{...freight}}:{}),
    lane:!!group.entry||local,...(fix?{arrivalFix:fix}:{})};
   Object.assign(e,{yaw:group.yaw,pitch:group.pitch,roll:0,cruise:!fix?.buzz,vel:V.mul(group.axis,fix?.buzz?75:565)});
   if(group.fromGate){e.hudsonOrder.lane=false;e.cruise=false;e.vel=[0,0,0]}
   if(group.dock)ironmereLaunchFromPort(e,group);
   if(group.entry)placeHudsonLaneShip(e,group.entry,group.exit,pos);
  }
  created+=count;
 }
 return created;
}
function populateIronmereLaneArrival(pos){
 if(!ironmereLaneTrafficChart()||p.port)return false;
 const adjacent=z=>gikkaPopulationDistance(z,pos)<2000;
 if(!ironmereLaneZones.some(adjacent)&&!(p.ironmereKingstonSurvey&&adjacent(ironmereKingstonZone))&&
  !(p.ironmereDefenseSurvey&&ironmereOuterWatchZones.some(adjacent))&&
  !(p.ironmereFieldHuntSurvey&&ironmereGuildFieldZones.some(adjacent))&&
  !(p.ironmereMiningAssaultSurvey&&ironmereMiningAssaultZones.some(adjacent)))return false;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 fillRegionalArrival(ironmereLiveLaneZones(),state,pos,drawNewgateTraffic);
 return true;
}
function populateIronmereLaneExit(entry,exit){
 if(!entry?.verdantRing||!exit?.verdantRing||!ironmereLaneTrafficChart())return;
 const axis=V.unit(V.sub(exit.pos,entry.pos));
 populateIronmereLaneArrival(V.add(exit.pos,V.mul(axis,1200)));
}
