'use strict';
// Retail Bw03 path_label order. Each cylinder gives X, Z, forward bearing and length
// in metres. A negative leg number flies the same cylinder in the opposite direction.
const saffronPatrolRoutes = [
 {key:'kruger2',name:'Assay perimeter',fleet:'assay',closed:true,order:[1, 2, 3],
  zones:[
   [12466, -8939, 12, 13592],
   [19721, -1748, 85, 11763],
   [18420, -8350, -135, 20223],
  ]},
 {key:'daumann2',name:'Furnace watch',fleet:'furnace',closed:true,order:[1, 2, 3, 4],
  zones:[
   [24778, 8613, 43, 6290],
   [22266, 11277, -85, 9382],
   [16735, 8808, -163, 5953],
   [19213, 6072, 87, 6884],
  ]},
 {key:'bounty1',name:'Five Bells warrant',fleet:'hunter',closed:true,order:[1, 2, 3, 4, 5],
  zones:[
   [-5096, 2042, 55, 2346],
   [7465, 2847, 89, 23207],
   [20647, 4893, 39, 4969],
   [10552, 6470, -92, 23357],
   [-3464, 3731, -136, 6702],
  ]},
 {key:'bounty2',name:'Western warrant',fleet:'hunter',closed:true,order:[1, 2, 3, 4, 5, 6],
  zones:[
   [-3557, 6038, 18, 11085],
   [-6821, 13440, -67, 10884],
   [-20394, 14632, -96, 17242],
   [-28976, 9265, -180, 8842],
   [-17924, 4144, 94, 22174],
   [-6299, 2342, 153, 2472],
  ]},
 {key:'hessians3',name:'Broken compass',fleet:'mixed',closed:true,order:[1, 2, 3, 4, 5],
  zones:[
   [-16568, 16407, 90, 8508],
   [-12560, 8657, -178, 15473],
   [-19838, 602, -93, 14078],
   [-27960, 6956, -9, 13529],
   [-24918, 14975, 72, 8687],
  ]},
 {key:'hessians4',name:'Indigo sweep',fleet:'hessian',closed:true,order:[1, 2, 3, 4, 5],
  zones:[
   [25042, 8066, 151, 13232],
   [20911, -5234, -136, 21025],
   [12701, -6075, -7, 13463],
   [16147, 405, 93, 8622],
   [21280, 7010, 7, 13703],
  ]},
 {key:'hessians5',name:'Long return',fleet:'hessian',closed:false,order:[1],
  zones:[
   [16692, -812, -159, 31354],
  ]},
 {key:'hessians6',name:'Copper hook',fleet:'hessian',closed:true,order:[1, 2, 3, 4, -1],
  zones:[
   [22088, 10984, -179, 6015],
   [21561, 4074, -173, 7861],
   [16410, 351, -88, 9359],
   [16920, 4235, 54, 12747],
  ]},
 {key:'hessians7',name:'Amber sound',fleet:'hessian',closed:false,order:[1],
  zones:[
   [22739, 9963, 167, 8329],
  ]},
 {key:'corsairs1',name:'Castaway circuit',fleet:'corsair',closed:true,order:[1, 2, 3, 4, 5, 6, 7],
  zones:[
   [-17482, 14957, 116, 7258],
   [-13826, 3126, 178, 20527],
   [-7990, -8312, 102, 11152],
   [97, -6755, 44, 7603],
   [1732, -723, -17, 6885],
   [642, 7708, -1, 10275],
   [-10011, 14743, -80, 21468],
  ]},
 {key:'img3',name:'Silver claim watch',fleet:'guild',closed:true,order:[1, 2, 3, 4, 5],
  zones:[
   [-5380, -3488, 179, 10879],
   [-3944, -9247, 103, 2765],
   [140, -6828, 45, 7747],
   [2290, -1989, -16, 4361],
   [-1951, 1130, -74, 7584],
  ]},
 {key:'corsairs3',name:'Crooked needle',fleet:'corsair',closed:true,order:[1, 2, 3, 4, -1],
  zones:[
   [-12525, 13425, 109, 17453],
   [-525, 6443, 137, 11131],
   [9519, 2099, 92, 12569],
   [5732, 6175, -67, 21910],
  ]},
].map(route=>chartPatrolRoute({...route,leaderLevel:['assay','furnace','guild'].includes(route.fleet)?11:12}));
function chartPatrolRoute(route,translate){
 const lines=route.zones.map(([x,z,bearing,length])=>{
  const center=translate?translate([x,0,z]):[x,0,z],axis=V.basis(bearing*Math.PI/180)[2],half=V.mul(axis,length/2);
  return [V.sub(center,half),V.add(center,half)];
 });
 const legs=route.order.map(number=>number>0?lines[number-1]:lines[-number-1].slice().reverse());
 return {...route,legs};
}

// Frontier systems already laid out in retail coordinates can share the native
// cylinder, formation and save logic without moving legacy campaign charts.
const frontierPatrolSurveys=new Map();
function registerFrontierPatrolSurvey(system,enabled,records,populate){
 const routes=records.map(record=>{
  const route=chartPatrolRoute(record,record.translate);
  // A return traversal reuses the same cylinder. Each distinct volume runs its own clock.
  const physicalLegs=route.order.map(Math.abs);
  route.populationLegs=route.zones.map((_,i)=>physicalLegs.indexOf(i+1));
  return route;
 });
 frontierPatrolSurveys.set(system,{enabled,populate,routes,byKey:new Map(routes.map(r=>[r.key,r]))});
}
function activePatrolRoutes(){
 const survey=frontierPatrolSurveys.get(p.system);
 if(survey?.enabled())return survey.chartRoutes?survey.chartRoutes():survey.routes;
 if(chartedFurnace())return furnaceRoutes;
 if(chartedWalker()&&p.saffronTerminalChart)return saffronPatrolRoutes;
 return null;
}

const saffronFactions={
 assay:'Kruger Minerals',furnace:'Daumann Heavy Construction',guild:'Independent Miners Guild',
 zoner:'Zoners',rogue:'Liberty Rogues',xeno:'Xenos',junker:'Junkers',hunter:'Bounty Hunters Guild',outcast:'Outcasts',hessian:'Red Hessians',corsair:'Corsairs'
};
const saffronFittings={
 company:{hull:'Hawk',frame:3300,armor:1.601613,shield:1539,type:'Graviton',guns:[['Adv. Flashpoint',4]],mines:20},
 guild:{hull:'Hawk',frame:3300,armor:1.601613,shield:2884,type:'Positron',guns:[['Vampire 2',3]],launcher:'Catapult',mines:20},
 hunter:{hull:'Barracuda',frame:3600,armor:1.873887,shield:2884,type:'Molecular',guns:[['Winchester Mk II',5],['Winchester Mk I',1]],mines:5},
 corsair:{hull:'Centurion',frame:9200,armor:.854701,shield:3948,type:'Positron',guns:[['Angelito Mk III',4],['Angelito Mk II',2]],mines:5},
 hessian:{hull:'Stiletto',frame:4900,armor:1.873887,shield:3948,type:'Positron',guns:[['Natterturn',3],['RoterBlitz',3]],mines:20},
 hessianWing:{hull:'Stiletto',frame:4900,armor:1.17,shield:2884,type:'Positron',guns:[['RoterBlitz',1],['Natter Zwei',5]],mines:20}
};
function fitSaffronFighter(fit,faction,pos,slot,spec=saffronFittings[fit]){
 const hull=spec.utilityHull||U.ships.find(h=>h.registry===spec.hull);
 const fittedHull=spec.powerPlant?{...hull,powerPlant:spec.powerPlant}:spec.utilityHull;
 const guns=spec.guns.flatMap(([name,n])=>Array(n).fill(U.guns.findIndex(w=>w.registry===name)));
 const e=makeEnemy(pos,false,slot%4,{model:hull.model}),scale=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const health=Math.round(spec.frame*spec.armor*.04*scale),shield=Math.round(spec.shield*.15*scale);
 return Object.assign(e,{kind:'traffic',model:hull.model,...(fittedHull?{npcHull:fittedHull}:{}),faction,vesselClass:hull.name,hullIndex:U.ships.indexOf(hull),health,maxHealth:health,
  shield,maxShield:shield,shieldType:spec.type,gunSlots:guns.length,gunIndex:guns[0],gunLoadout:guns,turretLoadout:spec.turret?[U.guns.findIndex(w=>w.registry===spec.turret)]:[],fitClass:Math.max(7,...guns.map(i=>U.guns[i].tier)),
  launcherIndex:spec.launcher?U.secondaries.findIndex(w=>w.registry===spec.launcher):null,missileStock:spec.launcher?(spec.missiles??20):0,
  disruptorIndex:spec.noDisruptor?null:U.secondaries.findIndex(w=>w.registry==='Wasp'),disruptorStock:spec.noDisruptor?0:5,mineStock:spec.mines,mineDelay:8,cmStock:20,
  cargo:{},aggressed:false,retaliating:false,laneTarget:null});
}
function createSaffronPatroller(route,fleet,slot,group,place,leg,reverse,pos,escortLead=false,restoredModel=null){
 const fit=fleet==='assay'||fleet==='furnace'?'company':fleet==='hessian'&&place?'hessianWing':fleet;
 const spec=fleet==='zoner'?(place?thetaZonerEscort:thetaFreighter):(place&&route.wingFitting)||route.fitting||(route.area?furnaceAreaFitting(fleet,route.level,!route.flat&&place>0):route.key.startsWith('bw04/')?furnacePatrolFitting(fleet,place):saffronFittings[fit]);
 const e=route.build?route.build(route,pos,slot,place,restoredModel):fitSaffronFighter(fit,saffronFactions[fleet],pos,slot,spec);
 if(route.patrolHole){
  const duty=route.patrolDuty||'assault';e.thetaJob=duty+(place?'_job':'_leader_job');
  if(route.targetRange)e.patrolTargetRange=route.targetRange;
 }
 if(route.hole){
  e.thetaJob=fleet==='corsair'?'trader_job':!place?'freighter_job':escortLead&&place===1?'escort_leader_job':'escort_job';
  if(fleet==='zoner'&&!place){e.turretLoadout=Array(5).fill(e.turretLoadout[0]);e.personality='merchant';e.scale=4.8}
 }
 return Object.assign(e,{saffronPatrol:route.key,pilotLevel:(route.leaderLevel??route.level)-(place>0&&!route.flat&&e.thetaJob!=='escort_leader_job'?1:0),patrolFleet:fleet,patrolSlot:slot,patrolGroup:group,patrolPlace:place,
  patrolLeg:leg,patrolReverse:reverse,name:route.callsigns?.[place]||route.callsign||route.name+' '+(group+1)+'–'+(place+1)});
}
function saffronWingOffset(place,route){
 if(route?.wingOffsets)return route.wingOffsets[place];
 return place===0?[0,0,0]:[(place%2?-1:1)*(45+11*place),8+4*place,-49-27*place];
}
function spawnSaffronPatrol(route,leg,state,near){
 const furnace=route.key.startsWith('bw04/');
 if(near.length>=3)return;
 if(frontierPatrolSurveys.has(p.system)){
  // Only the lead ship carries class_patroller. A surviving wing takes its place.
  const occupied=new Set();
  for(const e of world){
   // Ore shuttles share the route controller but never reserve a patrol beat.
   if(!e.saffronPatrol||worksCarrier(e)||e.driftWorker||e.dead||occupied.has(e.patrolGroup))continue;
   occupied.add(e.patrolGroup);
   if(insideSaffronLeg(route.legs[leg],e.pos))return;
  }
 }else if(near.some(e=>furnace?e.saffronPatrol===route.key:e.saffronPatrol))return;
 const count=(route.fleet==='hunter'?2:3)+Math.floor(Math.random()*2);
 if(near.length+count>4)return;
 return placeSaffronWing(route,leg,state,count);
}
function placeSaffronWing(route,leg,state,count,exclusions=[],origin=flight.pos,fleet=route.fleet,escortLead=false,sourceReverse=null){
 const furnace=route.key.startsWith('bw04/');
 const [from,to]=(route.guideLegs||route.legs)[leg],delta=V.sub(to,from),length=V.len(delta),axis=V.mul(delta,1/length);
 const reverse=sourceReverse??Math.random()<.5,along=V.dot(V.sub(origin,from),axis),direction=V.mul(axis,reverse?-1:1);
 const yaw=Math.atan2(direction[0],direction[2]),basis=V.basis(yaw);
 if(fleet==='mixed')fleet=Math.random()<.5?'corsair':'hessian';
 for(let attempt=0;attempt<12;attempt++){
  const d=clamp(along+(attempt%2?-1:1)*(950+attempt*70),220,length-220);
  const center=V.add(V.add(from,V.mul(axis,d)),V.mul(basis[0],(attempt%3-1)*170));
  const seats=Array.from({length:count},(_,i)=>mountToWorld(saffronWingOffset(i,route),center,basis,1));
  if(exclusions.some(site=>seats.some(pos=>dist(site,pos)<10000)))continue;
  if(seats.some(pos=>dist(pos,flight.pos)<500||furnace&&dist(pos,furnaceSun.lethalCenter)<furnaceSun.lethalRadius+80||world.some(q=>!q.dead&&dist(pos,q.pos)<(q.r||0)+40)))continue;
  const group=state.next,end=route.patrolHole?thetaAssaultEnd(route):null;
  for(const [place,pos] of seats.entries()){
   const e=createSaffronPatroller(route,fleet,state.next++,group,place,leg,reverse,pos,escortLead);
   if(end!=null)e.thetaEnd=end;
   e.yaw=yaw;e.pitch=0;e.roll=0;e.cruise=!!route.cruiseArrival;e.vel=V.mul(direction,e.cruise?565:75);
  }
  return true;
 }
 return false;
}
// Retail patrol volumes have flat end caps, including the two open-ended beats.
function insideSaffronLeg(line,pos,radius=750){
 const [a,b]=line,ab=V.sub(b,a),ap=V.sub(pos,a),t=V.dot(ap,ab)/V.dot(ab,ab);
 return t>=0&&t<=1&&V.len(V.sub(ap,V.mul(ab,t)))<=radius;
}
function updateSaffronPatrols(dt){
 const routes=activePatrolRoutes();
 if(!routes||p.port||transit||warp||flight.sequence)return false;
 const thetaJob=p.system==='Omicron Theta'&&p.thetaPatrolChart&&p.mission?.source==='job';
 if(p.mission&&!thetaJob&&!(p.mission.source==='job'&&chartedNewgateWatch())&&(p.system!=='Texas'||!texasCivilianFlight()))return false;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 for(const e of world)if(e.saffronPatrol&&!e.dead){
  if(!e.tern&&!e.longhand&&!worksCarrier(e)&&dist(e.pos,flight.pos)>22500){e.dead=true;releasePatrolLeader(e)}
  else layPatrolMine(e,dt,'mooring');
 }
 if(p.saffronPatrols?.furnaceClock!=null&&chartedFurnace())return false;
 const populate=frontierPatrolSurveys.get(p.system)?.populate;
 if(populate)return populate(routes,state,dt);
 let inside=false;
 for(const route of routes){
  const legs=route.populationLegs?route.populationLegs.filter(i=>insideSaffronLeg(route.legs[i],flight.pos)):
   [route.legs.findIndex(line=>insideSaffronLeg(line,flight.pos))];
  for(const leg of legs){
   if(leg<0)continue;
   inside=true;
   const timer=route.populationLegs?route.key+'/'+Math.abs(route.order[leg]):route.key;
   state.wait[timer]=(state.wait[timer]??90)-dt;
   if(state.wait[timer]>0)continue;
   const near=world.filter(e=>isFlightVessel(e)&&dist(e.pos,flight.pos)<3000);
   state.wait[timer]=near.some(isHostile)?30:90;
   if(Math.random()<(route.fleet==='hunter'?.4:.29))spawnSaffronPatrol(route,leg,state,near);
  }
 }
 if(state.driftHeartbeat!=null&&driftWatchActive())return updateRegionalPopulation(driftWatchZones,state,'driftHeartbeat',dt,drawDriftWatch);
 return inside;
}
const saffronRouteByKey=new Map(saffronPatrolRoutes.map(r=>[r.key,r]));
function currentPatrolRoute(key){
 const survey=frontierPatrolSurveys.get(p.system);
 if(survey?.enabled())return survey.byKey.get(key);
 if(!chartedFurnace())return saffronRouteByKey.get(key);
 return furnaceRouteByKey.get(key)||(String(key).startsWith('bw04/area/')?furnaceAreaRoute(key):undefined);
}
// The leader has already moved this tick. Match its velocity and close
// the remaining spacing error in the moving frame. Steering straight at
// the slot snaps a wingman to 220 m/s when the lead drops out of cruise,
// and can spin it around when a turn carries the slot behind the ship.
function flyPatrolWing(e,leader,delta,dt){
 if(!(dt>0))return;
 const spacing=V.sub(delta,V.mul(leader.vel,dt));
 const request=V.add(leader.vel,V.mul(spacing,1.6));
 const speed=V.len(request),limit=e.cruise?650:220;
 const target=speed>limit?V.mul(request,limit/speed):request;
 const response=1-Math.exp(-6*dt);
 e.vel=V.mix(e.vel,target,response);
 e.pos=V.add(e.pos,V.mul(e.vel,dt));
 e.slotLeader=leader.id;e.slotTime=simTime;
 alignWingSlot(e,dt,V.len(spacing),V.basis(leader.yaw,leader.pitch,leader.roll));
}
function flySaffronPatrol(e,dt){
 // At a station simTime stands still. Drop the previous slot before a
 // detour or promotion can leave a detached ship marked as following.
 if(e.slotLeader!=null&&e.slotLeader!=='pilot'){delete e.slotLeader;delete e.slotTime}
 if(p.saffronPatrols?.riftCall&&flyRiftCall(e,dt))return;
 if(e.tern){flyTern(e,dt);return}
 if(e.longhand){flyLonghand(e,dt);return}
 if(e.ironmereScavenger&&flyIronmereLoot(e,dt))return;
 if(e.ironmereAssault)e.ironmereEngaged=false;
 const route=currentPatrolRoute(e.saffronPatrol);
 const leader=world.find(q=>q.saffronPatrol&&q.patrolGroup===e.patrolGroup&&q.patrolPlace<e.patrolPlace&&!q.dead);
 if(e.newgateDuty&&e.npcPort){updateNpcPort(e,dt);return}
 if(beringRaidHold(e,route))return;
 if(worksCarrier(e)){flyWorksCarrier(e,dt);return}
 if(e.cedarHaul&&cedarFreightOrder(e,route,leader,dt))return;
 if(e.aldrinOrder){flyAldrinTrade(e,leader,dt);return}
 if(e.hudsonOrder){flyHudsonFreight(e,route,leader,dt);return}
 if((route.hole||route.patrolHole)&&thetaTerminalOrder(e,route,leader,dt))return;
 let point,waypoint;
 if(leader){
  e.patrolLeg=leader.patrolLeg;e.patrolReverse=leader.patrolReverse;
  if(route.wander)e.wanderOrder=leader.wanderOrder;
  point=mountToWorld(saffronWingOffset(e.patrolPlace,route),leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1);
  waypoint=leader.id;
 }else if(route.wander){
  point=route.wander(e,dt);if(!point)return;waypoint=route.key;
 }else{
  point=(route.guideLegs||route.legs)[e.patrolLeg][e.patrolReverse?0:1];
  if(dist(e.pos,point)<(route.waypointRange??85)){
   const next=e.patrolLeg+(e.patrolReverse?-1:1);
   if(!route.closed&&(next<0||next>=route.legs.length))e.patrolReverse=!e.patrolReverse;
   else e.patrolLeg=(next+route.legs.length)%route.legs.length;
   point=(route.guideLegs||route.legs)[e.patrolLeg][e.patrolReverse?0:1];
  }
  waypoint=route.key+'/'+e.patrolLeg+'/'+e.patrolReverse;
 }
 e.speed=V.len(e.vel);
 const target={id:waypoint,pos:point,offLane:true,escortCheckpoint:true,r:0};
 const pass=walkerPassage(target,e,point);
 if(pass)target.pos=pass;
 if(!leader||pass||dist(point,e.pos)>400){updateNpcRoute(e,dt,target);return}
 const delta=V.sub(point,e.pos),gap=V.len(delta);
 const avoid=gap>1&&npcSceneryDetour(e,leader,V.mul(delta,1/gap),gap);
 advanceNpcCruise(e,dt,(leader.cruise||leader.cruiseCharge>0)&&!avoid);
 if(avoid)steerPatrol(e,V.add(e.pos,V.mul(avoid,150)),Math.min(220,V.len(leader.vel)+gap*.85),dt);
 else flyPatrolWing(e,leader,delta,dt);
}
function saveSaffronPatrols(){
 const state=p.saffronPatrols;if(!state||!activePatrolRoutes())return;
 const attached=transit?.formation&&getE(transit.formation);
 state.hudsonRide=attached?.hudsonOrder||attached?.tern||attached?.longhand||attached?.cedarHaul?.mill||attached?.cedarHaul?.shift?surveyedRideRecord():null;
 // F2 tracks a visible hostile. Preserve that explicit order only while
 // it still owns the sight, even if a save precedes the next flight tick.
 const tracking=flight.autoMode==='track'&&flight.auto===focusId&&canTrackContact(target());
 const hunt=(tracking||['goto','formation'].includes(flight.autoMode))&&!p.port&&!transit&&!flight.sequence&&getE(flight.auto);
 if(hunt?.ironmereAssault)state.guildHelm={mode:flight.autoMode,slot:hunt.patrolSlot,vel:flight.vel.slice(),throttle:flight.throttle,
  thruster:flight.thruster,charge:flight.charge,cruise:flight.cruise};
 else delete state.guildHelm;
 state.follow=state.hudsonRide?attached.patrolSlot:flight.autoMode==='formation'?getE(flight.auto)?.patrolSlot??null:null;
 // A lane ride carries the velocity but used to reset the throttle lever.
 // The pilot may be inspecting a different ship while holding formation.
 if(state.hudsonRide)Object.assign(state.hudsonRide,{throttle:flight.throttle,thruster:flight.thruster});
 const mark=target();
 if(!p.mission&&!p.port&&!warp&&!flight.sequence&&['flight','menu'].includes(mode)&&
    (state.follow!=null||!transit&&!flight.auto)&&
    (mark?.saffronPatrol||state.follow!=null&&manualChartMark(mark))){
  state.patrolSight=chartHelmContact(mark);
 }else delete state.patrolSight;
 // Manual flight saves exclude active orders. Preserve our own momentum
 // as well as the leader's, including a partially charged cruise drive.
 state.formationDrive=state.follow!=null&&!transit&&!p.port&&!flight.sequence?pilotDriveRecord():null;
 state.ships=world.filter(e=>e.saffronPatrol&&!e.dead).map(e=>({...combatShipSnapshot(e),route:e.saffronPatrol,fleet:e.patrolFleet,
  slot:e.patrolSlot,group:e.patrolGroup,place:e.patrolPlace,leg:e.patrolLeg,reverse:e.patrolReverse,
  ...(e.wanderOrder?{wanderOrder:e.wanderOrder}:{}),...((e.newgateDuty||e.ironmereAssault||e.ironmereScavenger||e.saffronPatrol.startsWith('li04/')||e.saffronPatrol.startsWith('bw07/')||e.saffronPatrol.startsWith('ew04/'))&&e.cargo?{cargo:{...e.cargo},cargoAge:{...e.cargoAge}}:{}),
  ...(e.tern?{ternLane:saveFreightLane(e)}:{}),
  ...(e.cedarHaul?.mill||e.cedarHaul?.shift||e.longhand?{millLane:saveFreightLane(e)}:{}),
  ...(e.driftWorker?{cargo:{...e.cargo},cargoAge:{...e.cargoAge},driftRun:e.driftRun,returnMouth:e.returnMouth,driftVisit:savedNpcBerth(e)}:{}),
  ...(e.newgateDuty&&e.npcPort?{newgateBerth:savedNpcBerth(e)}:{}),
  ...(e.ironmereRecovered?{ironmereRecovered:e.ironmereRecovered}:{}),
  ...(e.ironmereAssault?{ironmereEngaged:e.ironmereEngaged}:{}),
  ...(e.newgateDuty&&e.asterRetreatBearing?{asterRetreatBearing:e.asterRetreatBearing}:{}),
  ...(e.cedarHaul?{cedarHaul:{...e.cedarHaul},pilotLevel:e.pilotLevel,cedarVisit:savedNpcBerth(e),cargo:{...e.cargo},cargoAge:{...e.cargoAge}}:{}),
  ...(e.aldrinOrder?{aldrinOrder:{...e.aldrinOrder},aldrinBerth:savedNpcBerth(e),harborBay:e.harborBay}:{}),
  ...(e.hudsonOrder?saveHudsonFreight(e):{}),
  ...(e.thetaJob?{thetaJob:e.thetaJob,thetaEnd:e.thetaEnd,thetaTerminal:e.thetaTerminal,thetaBerth:e.aldrinOrder?null:savedNpcBerth(e),asterRetreatBearing:e.asterRetreatBearing}:{}),
  ...(e.gikkaTrade?{gikkaTrade:e.gikkaTrade,gikkaBerth:savedNpcBerth(e),asterRetreatBearing:e.asterRetreatBearing}:{}),
  mineStock:e.mineStock,mineDelay:e.mineDelay,missileStock:e.missileStock,retaliating:e.retaliating,aggressed:e.aggressed,fleeing:!!e.fleeing,cruise:e.cruise,cruiseCharge:e.cruiseCharge}));
 state.mines=world.filter(e=>e.saffronMine&&!e.dead).map(e=>({slot:e.patrolOwner,...mineFlightRecord(e)}));
}
function restoreSaffronPatrols(restore,arrival){
 const state=p.saffronPatrols;if(!state)return;
 if((state.system||'Omega-7')!==p.system||!activePatrolRoutes()||arrival||!restore){delete p.saffronPatrols;return}
 for(const {route:key,fleet,slot,group,place,leg,reverse,...data} of state.ships||[]){
  const route=currentPatrolRoute(key);
  if(!route||(!route.wander&&!route.legs[leg])||!saffronFactions[fleet]||!data.pos?.every(Number.isFinite))continue;
  const e=Object.assign(createSaffronPatroller(route,fleet,slot,group,place,leg,reverse,data.pos,data.thetaJob==='escort_leader_job',data.model),data);
  if(e.cedarHaul&&e.scanReport){
   // Early freight scans appended the pilot grade twice. Keep the work order
   // as it was observed, including its leg, berth phase and inspection time.
   if(e.scanReport.activity)e.scanReport.activity=e.scanReport.activity.replace(/( · D\d+)\1$/,'$1');
   if(route.freightKind==='custody'&&e.cedarHaul.job==='escort'&&e.scanReport.role==='Trade escort')e.scanReport.role='Custody escort';
  }
  if(data.newgateBerth)restoreNpcBerth(e,laneRoutePort('BPA Newgate'),data.newgateBerth);
  if(data.cedarVisit&&!e.cedarHaul?.campus&&!e.cedarHaul?.mill&&!e.cedarHaul?.shift)restoreNpcBerth(e,cedarFreightPort(data.cedarHaul.final?data.cedarHaul.to:data.cedarHaul.from),data.cedarVisit);
  if(data.thetaBerth)restoreNpcBerth(e,laneRoutePort('Freeport 9'),data.thetaBerth);
  if(data.gikkaBerth)restoreNpcBerth(e,gikkaTradeEndpoint(true),data.gikkaBerth);
 }
 const mine=Hardware.mine.find(m=>m.id==='mooring');
 for(const m of state.mines||[])restorePatrolMine(mine,m,m.slot,'saffron');
}

// The station moves to its surveyed position after the roster is restored.
// Resolving the berth sooner can launch a loaded save from the old map.
function restoreDriftBerths(){
 // The campus survey replaces both station positions and the planetary
 // ring orientation after ships load. Bind the saved rail to that frame.
 for(const e of world)if(e.millLane){restoreFreightLane(e,e.millLane);delete e.millLane}
 for(const e of world)if((e.cedarHaul?.campus||e.cedarHaul?.mill||e.cedarHaul?.shift)&&e.cedarVisit){
  const hub=laneRoutePort(e.cedarHaul.final?e.cedarHaul.to:e.cedarHaul.from);
  if(hub)restoreNpcBerth(e,hub,e.cedarVisit);
  delete e.cedarVisit;
 }
 for(const e of world)if(e.driftWorker&&e.driftVisit){
  const service=currentPatrolRoute(e.saffronPatrol)?.service;
  const port=service&&laneRoutePort(service.station);
  if(port)restoreNpcBerth(e,port,e.driftVisit);
  delete e.driftVisit;
 }
}

const saffronCompanyEnemies=['Bundschuh','Red Hessians','Xenos','Nomads'];
const saffronEnemies={
 outcast:factionRivals('Outcasts'),
 assay:[...saffronCompanyEnemies,'Gas Miners Guild'],furnace:saffronCompanyEnemies,guild:['Corsairs','Outcasts','Nomads'],
 hunter:['Blood Dragons','Bundschuh','Corsairs','Gaians','Golden Chrysanthemums','Lane Hackers','Liberty Rogues','LWB','Mollys','Outcasts','Red Hessians','Unioners','Xenos','Nomads'],
 hessian:['Bretonia Armed Forces','Bretonia Police','Rheinland Military','Rheinland Police','Daumann Heavy Construction','Kruger Minerals','Corsairs','Outcasts','Xenos','Gas Miners Guild','Nomads','Liberty Navy','Kusari Naval Forces','Bounty Hunters Guild'],
 corsair:['Liberty Navy','Liberty Security Force','Liberty Police, Inc.','Bretonia Armed Forces','Bretonia Police','Kusari Naval Forces','Kusari State Police','Rheinland Military','Rheinland Police','Farmers Alliance','LWB','Mollys','Outcasts','Red Hessians','Unioners','Xenos','Gas Miners Guild','Nomads','Independent Miners Guild','Bounty Hunters Guild']
};
function saffronOpponent(e,fleet){
 if(p.nightRegister?.phase==='guard'){const rival=registerTarget(e);if(rival)return rival}
 const rivals=saffronEnemies[fleet]||factionRivals(e.faction);
 return nearest(flightActors().filter(q=>isFlightVessel(q)&&rivals.includes(q.faction)&&dist(q.pos,e.pos)<(e.patrolTargetRange??1200)&&
  (!e.ironmereGuard||ironmereWatchCandidate(e,q.pos))),e.pos)||null;
}

function resumeSaffronFormation(){
 const state=p.saffronPatrols;if(!state||!activePatrolRoutes())return;
 const approach=state.guildHelm;
 if(approach){
  const ship=world.find(e=>e.ironmereAssault&&e.patrolSlot===approach.slot&&!e.dead&&!e.docked);
  if(ship&&sensorVisible(ship)&&(approach.mode==='goto'||approach.mode==='formation'&&!isHostile(ship)||
     approach.mode==='track'&&canTrackContact(ship))){
   maneuver(approach.mode,ship);if(flight.auto===ship.id)restoreManualDrive(approach);
  }
  return;
 }
 if(state.follow!=null)resumePatrolLeader(state);
 if(!p.mission&&!p.port&&state.patrolSight){
  const mark=chartHelmEntity(state.patrolSight);
  if(mark?.saffronPatrol?state.patrolSight.ship!=null&&sensorVisible(mark):manualChartMark(mark)&&chartContactVisible(mark))focusId=mark.id;
 }
}
function resumePatrolLeader(state){
 const leader=world.find(e=>e.saffronPatrol&&e.patrolSlot===state.follow&&!e.dead&&!e.docked);
 if(!leader||isHostile(leader))return;
 const ride=state.hudsonRide;
 if(ride&&leader.npcLane){
  const entry=getE(leader.npcLane.entry);coupleFormation(leader,entry);
  if(Number.isFinite(ride.throttle))flight.throttle=clamp(ride.throttle,0,1);
  if(Number.isFinite(ride.thruster))flight.thruster=clamp(ride.thruster,0,100);
  Object.assign(transit,ride.motion);flight.vel=ride.velocity.slice();flight.speed=V.len(flight.vel);flight.boost=transit.age>0;
 }else{
  maneuver('formation',leader);
  if(flight.auto===leader.id&&state.formationDrive)restoreManualDrive(state.formationDrive);
 }
}
