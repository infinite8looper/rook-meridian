'use strict';

// The Hudson aperture, end of lane 3 and Navy patrol share the east background.
// Li04 calls the system on the other side of this gate Iw02 (Aldrin/Hudson).
const hudsonGateCenter=[22809,0,86846];
const hudsonDistrictGate={center:hudsonGateCenter,radius:4000,density:10,repop:10,battle:4,relief:15,
 encounters:[['guard',9],['freighter',11],['transport',14]]};
const hudsonDistrictLane={center:[31902,0,34886],box:[799,799,49549],basis:V.basis(170*Math.PI/180),
 radius:49562,priorityRadius:0,density:6,repop:15,battle:4,relief:15,encounters:[['freighter',15],['transport',19]]};
const hudsonDistrictEast={center:[61554,0,29394],size:[47300,8000,122170],radius:122170,basis:V.basis(-10*Math.PI/180),
 additive:false,density:3,repop:25,battle:4,relief:35,encounters:[['scout',67]]};
const hudsonFactions={hudsonNavy:'Liberty Navy',hudsonPolice:'Liberty Police, Inc.',interspace:'Interspace Commerce',
 universal:'Universal Shipping',alg:'ALG Waste Disposal',synth:'Synth Foods',republican:'Republican Shipping'};
Object.assign(saffronFactions,hudsonFactions);
const hudsonNavyFit={powerPlant:texasNpcPower,hull:'Defender',frame:1600,armor:1.3689,shield:1124,type:'Graviton',
 guns:[['Justice Mk III',1],['Vengeance Mk I',3]],turret:'Lavablade Mk I Turret',noDisruptor:true,mines:0};
const hudsonFighterFits={hudsonNavy:hudsonNavyFit,hudsonPolice:{...hudsonNavyFit,hull:'Patriot',frame:1300,shield:821,
 guns:[['Justice Mk II',3]],turret:null,launcher:'Slingshot'},rogue:{...dallasScouts.rogue[3],powerPlant:texasNpcPower},
 xeno:{...hudsonNavyFit,hull:'Starflier',frame:1100,shield:600,type:'Molecular',guns:[['Scorpion',2]],turret:null}};
const hudsonEscortFit={...hudsonNavyFit,hull:'Starflier',frame:1100,shield:600,guns:[['Heavy Starbeam',3]],turret:null};
const hudsonRhinoFit={...hudsonNavyFit,hull:'Rhino',frame:1600,guns:[['Heavy Starbeam',2]],turret:'Adv. Starbeam Turret'};
const hudsonFighterSeats=[[0,0,0],[-45,0,-14],[45,0,-14],[-90,0,-26],[90,0,-26]];
const hudsonPatrol=chartPatrolRoute({key:'li04/navy1',name:'Hudson gate Navy patrol',zones:[[30957,34844,-10,105017]],
 order:[1],fleet:'hudsonNavy',fitting:hudsonNavyFit,flat:true,level:3,wingOffsets:hudsonFighterSeats,playerSlot:[0,-50,-105],
 waypointRange:500,closed:false,cruiseArrival:true});
hudsonPatrol.populationLegs=[0];texasPatrolSurvey.byKey.set(hudsonPatrol.key,hudsonPatrol);
const texasHudsonPatrolRoutes=[...texasPatrolSurvey.routes,hudsonPatrol];
patrolMapWeights.set(hudsonPatrol.key,[['Liberty Navy',10]]);
const hudsonPatrolZone={...patrolPopulationCylinders(hudsonPatrol,false)[0],battle:4,encounters:[['patrol',33]]};
const hudsonAreaField=(title,zone)=>({field:title,pos:zone.center,axes:zone.size,radius:zone.radius,
 cos:zone.basis?.[0][0]??1,sin:zone.basis?.[0][2]??0});
const hudsonGuardField=hudsonAreaField('Hudson jump gate',hudsonDistrictGate);
const hudsonEastField=hudsonAreaField('Eastern Cinder Reach',hudsonDistrictEast);
const hudsonLocalZones=[hudsonDistrictGate,hudsonDistrictLane,hudsonPatrolZone,hudsonDistrictEast];
const hudsonCargoLists={
 interspace:'Alien Organisms|Engine Components|Food Rations|H-Fuel|Hydrocarbons|Mining Machinery|Niobium|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Super Alloy|Superconductors|Water',
 universal:'Alien Organisms|Basic Alloy|Boron|Construction Machinery|Consumer Goods|Copper|Diamonds|Engine Components|Fertilizer|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Mining Machinery|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Light Arms|Silver|Super Alloy|Superconductors|Water',
 alg:'Basic Alloy|Food Rations|H-Fuel|High-Temperature Alloy|MOX|Oxygen|Pharmaceuticals|Scrap Metal|Hull Panels|Terraforming Gases|Toxic Waste|Water',
 synth:'Engine Components|Fertilizer|Food Rations|H-Fuel|Hydrocarbons|Luxury Consumer Goods|Luxury Food|Mining Machinery|Niobium|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Super Alloy|Superconductors|Water',
 republican:'Basic Alloy|Boron|Cobalt|Construction Machinery|Consumer Goods|Copper|Diamonds|Engine Components|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Mining Machinery|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Hull Panels|Light Arms|Silver|Super Alloy|Superconductors|Terraforming Gases|Water',
};
function hudsonAreaRoute(kind,fleet,count=1){
 const key='li04/hudson/'+kind+'/'+fleet+'/'+count;
 if(texasPatrolSurvey.byKey.has(key))return texasPatrolSurvey.byKey.get(key);
 const trade=kind==='transport'||kind==='freighter',field=kind==='scout'?hudsonEastField:hudsonGuardField;
 const twin=count===2,rheinland=fleet==='alg'||fleet==='republican';
 const offsets=kind==='transport'?[[0,0,0],...(twin?[[0,rheinland?0:-50,-300]]:[]),...asterFreightSeats]:hudsonFighterSeats;
 const route={key,name:(hudsonFactions[fleet]||saffronFactions[fleet])+' '+({freighter:'freighter',transport:'transport',guard:'gate defense',scout:'scout'})[kind],
  kind,fleet,level:3,flat:!trade,area:{label:field.field},field,wander:dallasWander,fitting:hudsonFighterFits[fleet]||hudsonEscortFit,
  wingOffsets:offsets,playerSlot:kind==='transport'?(twin?[26,50,-13]:[55,-40,-80]):[0,-50,-105],
  hudsonCargo:trade?count:0,build:trade?buildHudsonCargoHull:null};
 texasPatrolSurvey.byKey.set(key,route);return route;
}
// Register every stable role before reconstructing an already airborne save.
for(const fleet of Object.keys(hudsonFighterFits))hudsonAreaRoute('scout',fleet);
hudsonAreaRoute('guard','hudsonNavy');
for(const fleet of Object.keys(hudsonCargoLists))for(const count of [1,2]){
 hudsonAreaRoute('transport',fleet,count);
 if(fleet==='interspace'||fleet==='universal')hudsonAreaRoute('freighter',fleet,count);
}

function buildHudsonCargoHull(route,pos,slot,seat){
 const faction=hudsonFactions[route.fleet];
 if(seat>=route.hudsonCargo)return fitSaffronFighter(route.fleet,faction,pos,slot,hudsonEscortFit);
 if(route.kind==='freighter'){
  const e=fitSaffronFighter(route.fleet,faction,pos,slot,hudsonRhinoFit);
  e.turretLoadout=Array(5).fill(e.turretLoadout[0]);e.personality='merchant';e.cmStock=0;return e;
 }
 return createRegionalTransport(faction,pos,slot);
}
function hudsonGateActor(e){
 const order=e.hudsonOrder;
 if(currentPatrolRoute(e.saffronPatrol)?.tradeLane)return laneRoutePort(order.end);
 return laneRoutePort(order.end==='gate'?'gate:'+(order.gate||'Hudson'):(order.port||'Houston'));
}
function hudsonLaneEnd(gateSide,gate='Hudson'){
 const number=gate==='Bering'?(gateSide?19:12):(gateSide?33:20);
 return world.find(e=>e.texasRing===number);
}
function hudsonJobSeat(route,seat,senior){return seat<route.hudsonCargo?route.kind:senior&&seat===route.hudsonCargo?'escort_leader':'escort'}
function hudsonShipGrade(job,route){return job==='freighter'?2:job==='escort'&&!(route.kind==='freighter'&&route.hudsonCargo===2)?2:3}

function hudsonManifest(kind){
 if(kind==='patrol')return {route:hudsonPatrol,seats:3};
 if(kind==='guard'||kind==='scout'){
  const fleets=[['hudsonNavy',33],['hudsonPolice',22],['rogue',22],['xeno',22]];
  let pick=Math.random()*99;
  const fleet=kind==='guard'?'hudsonNavy':fleets.find(([,w])=>(pick-=w)<=0)[0];
  return {route:hudsonAreaRoute(kind,fleet),seats:kind==='guard'?2+Math.floor(Math.random()*2):Math.random()<3/7?1:2};
 }
 const companies=kind==='transport'?['alg','interspace','synth','republican','universal']:['interspace','universal'];
 const fleet=companies[Math.floor(Math.random()*companies.length)],double=Math.random()>=(kind==='freighter'?.5:5/8);
 const senior=Math.random()<.5,carriers=double?2:1,juniors=Math.floor(Math.random()*(kind==='transport'&&double?2:3));
 return {route:hudsonAreaRoute(kind,fleet,carriers),seats:carriers+Number(senior)+juniors,senior};
}
function hudsonSeatsClear(seats,origin,initial,exclusions,route){
 return seats.every((pos,i)=>{
  const r=route.carrierRadius&&i<route.carriers?route.carrierRadius:route.kind==='transport'&&i<route.hudsonCargo?59:12;
  return dist(pos,flight.pos)>r+20&&dist(pos,origin)>(initial?200:2500)&&
   (!route.clearSeat||route.clearSeat(pos,r))&&!exclusions.some(center=>dist(pos,center)<10000)&&!world.some(e=>!e.dead&&!e.docked&&
   (isFlightVessel(e)||['station','planet','rock','gate','hole','sun'].includes(e.kind))&&dist(e.pos,pos)<(e.r||0)+r);
 });
}
function hudsonGroupAt(route,lead,heading,count){
 const axis=V.unit(heading),yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(axis[1]),basis=V.basis(yaw,pitch);
 return {yaw,pitch,axis,seats:Array.from({length:count},(_,n)=>mountToWorld(saffronWingOffset(n,route),lead,basis,1))};
}
function hudsonPatrolArrival(request,route,count,exclusions,leg=request.zone.leg??0){
 const [from,to]=route.legs[leg],dir=V.unit(V.sub(to,from)),length=dist(from,to),origin=request.pos;
 const nearest=clamp(V.dot(V.sub(origin,from),dir),0,length),step=Math.random()<.5?1:-1;
 for(const sign of [step,-step])for(let i=0;i<15;i++){
  const along=nearest+sign*i*200;if(along<0||along>length)break;
  const group=hudsonGroupAt(route,V.add(from,V.mul(dir,along)),V.mul(dir,-sign),count);
  if(hudsonSeatsClear(group.seats,origin,request.arrival,exclusions,route))return {...group,reverse:sign>0};
 }
}
function hudsonFreightArrival(request,route,count,exclusions){
 const name=request.zone.gate||'Hudson',gate=laneRoutePort('gate:'+name),end=hudsonLaneEnd(true,name),hub=hudsonLaneEnd(false,name);if(!gate||!end||!hub)return;
 const gateward=Math.random()<.5,axis=V.unit(V.sub(end.pos,gate.pos)),right=V.basis(Math.atan2(axis[0],axis[2]))[0];
 // The gate area's two nearby issuers are the gate and lane 3. A lane-only
 // encounter is born riding the lane rather than parked at a random relay.
 if(request.zone.box){
  const entry=gateward?hub:end,exit=gateward?end:hub,dir=V.unit(V.sub(exit.pos,entry.pos)),length=dist(exit.pos,entry.pos);
  if(laneOffline(entry))return;
  const along=V.dot(V.sub(request.pos,entry.pos),dir);
  for(const sign of [1,-1])for(let i=1;i<=5;i++){
   const s=clamp(along+sign*((request.arrival?300:2800)+i*180),300,length-300);
   const lead=V.add(texasLaneBore(entry,dir),V.mul(dir,s)),group=hudsonGroupAt(route,lead,dir,count);
   if(hudsonSeatsClear(group.seats,request.pos,request.arrival,exclusions,route))return {...group,gateward,entry,exit};
  }
  return;
 }
 for(let i=0;i<24;i++){
  const origin=gateward?end.pos:gate.pos,heading=V.mul(axis,gateward?-1:1);
  const lead=V.add(V.add(origin,V.mul(heading,330+i%8*180)),V.mul(right,(i%2?1:-1)*(120+Math.floor(i/8)*90)));
  const group=hudsonGroupAt(route,lead,heading,count);
  if(hudsonSeatsClear(group.seats,request.pos,request.arrival,exclusions,route))return {...group,gateward};
 }
}
function drawHudsonShips(request,[kind],state){
 const exclusions=texasBattleExclusions(),manifest=request.zone.manifest||hudsonManifest,{route,seats,senior}=manifest(kind);
 if(kind==='guard'||kind==='scout')return spawnDallasWing(route,state,seats,exclusions,request.pos)?seats:0;
 const path=kind==='patrol'||kind==='pathHauler';
 const traversals=request.zone.traversals;
 const leg=traversals?traversals[Math.floor(Math.random()*traversals.length)]:request.zone.leg??0;
 const group=path?hudsonPatrolArrival(request,route,seats,exclusions,leg):hudsonFreightArrival(request,route,seats,exclusions);
 if(!group)return 0;
 const id=state.next,bering=request.zone.gate==='Bering',gateward=path?!group.reverse:group.gateward;
 // The chosen route determines whether the far side contributes a market.
 const cargo=route.hudsonCargo&&texasGateManifest(route,gateward,bering,path);
 const end=route.holeFixes?texasAssaultEnd(route,group.reverse):group.reverse?0:route.legs?.length;
 for(const [n,where] of group.seats.entries()){
  const e=createSaffronPatroller(route,route.fleet,state.next++,id,n,leg,!!group.reverse,where);
  Object.assign(e,{yaw:group.yaw,pitch:group.pitch,roll:0,cruise:true,vel:V.mul(group.axis,565)});
  if(route.patrolHole)e.thetaEnd=end;
  if(!route.hudsonCargo)continue;
  const job=hudsonJobSeat(route,n,senior),grade=path?(job==='escort'?1:route.level):hudsonShipGrade(job,route);
  e.hudsonOrder={job,grade,end:gateward?'gate':(route.port||'Houston'),lane:path||!!group.entry||gateward,
   ...(bering?{gate:'Bering'}:{}),...(route.port?{port:route.port,pathFix:true}:{})};e.pilotLevel=grade;
  // FitCargoToHold reserves 80% of the stock hull and subtracts the
  // one-unit pick already in the manifest before computing its final count.
  if(n<route.hudsonCargo){e.hudsonOrder.good=cargo.returnGood;e.cargo=cargo.good?{[cargo.good]:route.kind==='transport'?799999:63}:{}}
  if(group.entry)placeHudsonLaneShip(e,group.entry,group.exit,where);
 }
 return seats;
}
function texasGateManifest(route,gateward,bering,path){
 if(path)return {};
 const allowed=hudsonCargoLists[route.fleet].split('|'),stock=CommodityMarkets.stock('Texas','Houston');
 const pick=goods=>goods[Math.floor(Math.random()*goods.length)];
 if(bering&&route.fleet==='synth'){
  // Both markets buy their own exports (transaction type 0) as well as
  // demand-only goods. Synth is present at Freeport 2 on the Bering side.
  const other=CommodityMarkets.stock('Bering','Freeport 2');
  const outbound=allowed.filter(g=>stock.includes(g)&&(other.includes(g)||g==='Fertilizer'));
  const inbound=allowed.filter(g=>other.includes(g)&&stock.includes(g));
  // GenerateCargo sets just TradeGood on a successful match. Its return
  // slot stays empty when the guide swaps targets after the first delivery.
  return {good:pick(gateward?outbound:inbound)};
 }
 const good=pick(allowed.filter(g=>stock.includes(g)));
 return {good:gateward?good:null,returnGood:good};
}
function drawHudsonEncounter(request,state,max=1){
 const exclusions=texasBattleExclusions();
 if(exclusions.some(site=>dist(request.pos,site)<10000||dist(flight.pos,site)<10000))return 0;
 const {zone}=request;
 if(!zone.encounters){
  if(state.battleCount>=4||state.calmAge!=null&&state.calmAge<zone.relief)return 0;
  const first=state.next;
  if(zone.field)spawnDallasEncounter(zone.field,state,exclusions,request.pos);
  else if(zone.role)placeSaffronWing(zone.role,zone.leg,state,2+Math.floor(Math.random()*2),exclusions,request.pos);
  return state.next-first;
 }
 return drawRegionalPopulation(request,state,max,zone.drawShips||drawHudsonShips);
}
function hudsonDistrictActive(pos){
 return p.texasHudsonSurvey&&texasCivilianFlight()&&p.system==='Texas'&&dist(pos,hudsonGateCenter)<hudsonDistrictGate.radius+4000;
}
function updateHudsonDistrict(state,zones=hudsonLocalZones){
 const requests=regionalPopulationRequests(zones,flight.pos,V.basis(flight.yaw,flight.pitch,flight.roll));
 for(const q of requests){
  const spare=q.limit-gikkaNearShips(q.pos).length;
  if(spare>0&&Math.random()<spare/q.zone.repop&&drawHudsonEncounter(q,state))break;
 }
 return requests.length>0;
}
function populateHudsonArrival(pos){
 const zones=texasDistrictZones(pos);
 if(!zones||p.port)return;
 const state=p.saffronPatrols??={system:'Texas',next:0,wait:{}};
 fillRegionalArrival(zones,state,pos,drawHudsonEncounter);
}
function populateHudsonLaneExit(entry,exit){
 if(!p.texasHudsonSurvey||entry?.texasRing==null||exit?.texasRing==null)return;
 const axis=V.unit(V.sub(exit.pos,entry.pos)),pos=V.add(exit.pos,V.mul(axis,1200));
 if([19,33].includes(exit.texasRing)||nearTexasXenoField(pos)||nearTexasAssault(pos))populateHudsonArrival(pos);
}

// A group already in transit is sampled on its route from the original entry.
// Starting a fresh spline from the sighting would send the ship backwards.
function placeHudsonLaneShip(e,entry,exit,where){
 const axis=V.unit(V.sub(exit.pos,entry.pos)),bore=texasLaneBore(entry,axis),delta=V.sub(where,bore);
 const along=V.dot(delta,axis),offset=V.sub(delta,V.mul(axis,along));
 const from=V.add(bore,offset),end=V.add(V.add(texasLaneBore(exit,axis),offset),V.mul(axis,70));
 const lane=npcLaneFromEntry({...e,pos:from,vel:V.mul(axis,80)},entry,exit);
 lane.gridRide=gridLaneRide(entry,from,V.mul(axis,80),end,axis,90,offset);
 lane.duration=lane.gridRide.duration;lane.end=end;e.npcLane=lane;
 let lo=0,hi=lane.duration;
 for(let i=0;i<24;i++){
  const t=(lo+hi)/2;
  if(V.dot(V.sub(npcLanePose(lane,t).pos,bore),axis)<along)lo=t;else hi=t;
 }
 lane.age=(lo+hi)/2;Object.assign(e,npcLanePose(lane,lane.age));e.cruise=false;
}
function flyHudsonFreight(e,route,leader,dt){
 const order=e.hudsonOrder,finish=hudsonGateActor(e);
 if(!finish)return;
 if(e.npcPort){updateNpcPort(e,dt);return}
 if(order.stops&&order.lane&&!order.arrivalFix&&order.leg+2<order.stops.length){order.leg++;order.lane=false}
 const tradeLane=order.stops&&ironmereTradeLeg(order);
 const gateward=tradeLane?order.stops[order.leg+1]===tradeLane.to:order.end==='gate';
 const entry=tradeLane?ironmereLaneEnd(tradeLane,!gateward):hudsonLaneEnd(!gateward,order.gate);
 const exit=tradeLane?ironmereLaneEnd(tradeLane,gateward):hudsonLaneEnd(gateward,order.gate);
 if(!entry||!exit)return;
 let target=finish,point;
 if(order.arrivalFix){
  point=order.arrivalFix.point;
  if(dist(e.pos,point)<order.arrivalFix.range){delete order.arrivalFix;point=null}
 }
 if(order.pathFix){
  point=route.legs[0][gateward?1:0];
  if(dist(e.pos,point)<500){delete order.pathFix;point=null}
 }
 if(!point&&!order.lane){
  const axis=V.unit(V.sub(exit.pos,entry.pos));
  // After a disruption choose the next functioning relay ahead on this leg.
  const next=entry.gridRings.map(getE).filter(r=>r&&r!==exit&&!laneOffline(r)&&V.dot(V.sub(r.pos,e.pos),axis)>-120)
   .sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0];
  if(next){
   target=next;point=texasLaneBore(next,axis);
   if(dist(e.pos,point)<35&&startNpcLane(e,next,exit)){order.lane=true;return}
  }else order.lane=true;
 }
 if(!point&&finish.kind==='gate'){
  const basis=V.basis(finish.yaw,finish.pitch,finish.roll);
  order.face??=V.dot(V.sub(e.pos,finish.pos),basis[2])>0?-1:1;
  holdBuiltGate(finish,e.pos);
  const gateFix=order.aligned?builtGateDockMount:builtGateDockPoint2;
  point=builtGatePoint(finish,builtGateFacePoint(gateFix,order.face));
  if(dist(e.pos,point)<(order.aligned?40:70)){
   if(!order.aligned)order.aligned=true;
   else {e.dead=true;releasePatrolLeader(e)}
   return;
  }
 }else if(!point){
  point=berthFrame(finish,e).exit;
  if(dist(e.pos,point)<45&&queueNpcBerth(e,finish,true))return;
 }
 const following=leader&&!leader.docked&&!leader.npcLane&&leader.hudsonOrder?.end===order.end&&leader.hudsonOrder.lane===order.lane&&
    dist(e.pos,point)>600&&dist(leader.pos,point)>550;
 if(following){
  point=mountToWorld(saffronWingOffset(e.patrolPlace,route),leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1);
 }
 const delta=V.sub(point,e.pos),gap=V.len(delta),avoid=npcSceneryDetour(e,target,V.unit(delta),gap);
 advanceNpcCruise(e,dt,!avoid&&(following?(leader.cruise||leader.cruiseCharge>0||gap>650):gap>650));
 const pace=following?Math.min(e.cruise?650:220,V.len(leader.vel)+gap*.85):e.cruise?565:Math.min(90,Math.max(8,gap));
 steerPatrol(e,avoid?V.add(e.pos,V.mul(avoid,160)):point,pace,dt);
}
function hudsonFreightLaunch(e){
 const order=e.hudsonOrder;
 if(order.freight){
  if(order.departingMoor){delete order.departingMoor;e.cargo=order.freight.good?{[order.freight.good]:799999}:{};return}
  const load=order.freight;[load.good,load.back]=[load.back,load.good];[load.from,load.to]=[load.to,load.from];
 }
 if(order.stops){order.stops=order.stops.slice().reverse();order.end=order.stops.at(-1);order.lane=false;order.leg=0;e.cargo=order.freight?.good?{[order.freight.good]:799999}:{};return}
 order.end='gate';order.lane=!!order.port;if(order.port)order.pathFix=true;delete order.aligned;delete order.face;
 e.cargo=order.good?{[order.good]:order.job==='transport'?799999:63}:{};
}
function saveHudsonFreight(e){
 const lane=e.npcLane;
 return {hudsonOrder:{...e.hudsonOrder},...(e.hudsonOrder.freight?{cargo:{...e.cargo},cargoAge:{...e.cargoAge}}:{}),harborBay:e.harborBay,hudsonBerth:savedNpcBerth(e),...(e.npcPort?{hudsonPortName:getE(e.npcPort.port)?.name}:{}),
  hudsonLane:lane?{...lane,entry:gridKey(getE(lane.entry)),exit:gridKey(getE(lane.exit))}:null};
}
// The patrols respawn before Texas builds its lane relays and orbital berths.
function restoreHudsonFlight(){
 if((p.system!=='Texas'||!p.texasHudsonSurvey)&&!ironmereLaneTrafficChart())return;
 for(const e of world){
  if(e.hudsonOrder)restoreHudsonFreight(e);
  if(e.aldrinBerth){restoreNpcBerth(e,laneRoutePort('Beaumont Base'),e.aldrinBerth);delete e.aldrinBerth}
 }
}
function restoreHudsonFreight(e){
 e.pilotLevel=e.hudsonOrder.grade;
 if(e.hudsonBerth){
  const port=laneRoutePort(e.hudsonPortName||e.hudsonOrder.port||'Houston');
  if(port)restoreNpcBerth(e,port,e.hudsonBerth);
  delete e.hudsonBerth;
 }
 if(e.hudsonLane){
  const lane=e.hudsonLane,entry=gridRing(lane.entry),exit=gridRing(lane.exit);
  if(entry&&exit)e.npcLane={...lane,entry:entry.id,exit:exit.id};
  delete e.hudsonLane;
 }
}
