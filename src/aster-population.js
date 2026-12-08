'use strict';

// The seven registered Iw05 encounters share one SpacePop heartbeat.
const asterPopulationZones=[
 {name:'South lane',center:asterTradeCenter,yaw:asterTradeYaw,length:19010,density:6,repop:15,battle:4,relief:15,weights:{company:33}},
 {name:'North lane',center:asterNorthCenter,yaw:asterNorthYaw,length:15260,density:6,repop:15,battle:4,relief:15,weights:{company:24,zoner:11}},
 {name:'Shikoku',center:asterGateZones.Shikoku.center,radius:4000,density:10,repop:10,battle:4,relief:15,weights:{navy:8,company:19,zoner:9}},
 {name:'Colorado',center:asterGateZones.Colorado.center,radius:4000,density:10,repop:10,battle:4,relief:15,weights:{navy:11,company:24}},
 {name:'Ames',center:asterFreeportCenter,radius:4000,density:9,repop:10,battle:0,relief:20,weights:{guard:4,company:22,zoner:10}},
 {name:'Nome',center:asterCobaltCenter,radius:7000,density:9,repop:10,battle:6,relief:20,weights:{'cobalt-scout':7,'cobalt-guard':23,'cobalt-trader':33}},
 {name:'Galileo',center:asterGalileoCenter,radius:4000,density:9,repop:10,battle:4,relief:15,weights:{'hole-guard':24,'hole-trader':41}}
];

function asterZoneDistance(zone,pos){
 if(!zone.length)return dist(pos,zone.center)-zone.radius;
 const [x,y,z]=V.sub(pos,zone.center),c=Math.cos(zone.yaw),s=Math.sin(zone.yaw);
 return Math.hypot(Math.max(0,Math.abs(x*c-z*s)-260),Math.max(0,Math.abs(y)-260),
  Math.max(0,Math.abs(x*s+z*c)-zone.length));
}
function asterZoneInView(zone,pos,basis){
 // Retail's frustum query uses the bounding sphere for both spheres and boxes.
 const delta=V.sub(zone.center,pos),radius=zone.radius??Math.hypot(260,260,zone.length);
 const z=V.dot(delta,basis[2]);
 if(z < -radius||z>4000+radius)return false;
 const h=1.2217305/2,v=.967091/2;
 return Math.abs(V.dot(delta,basis[0]))*Math.cos(h)-z*Math.sin(h)<=radius&&
  Math.abs(V.dot(delta,basis[1]))*Math.cos(v)-z*Math.sin(v)<=radius;
}
function asterPopulationNeighborhood(pos,basis){
 const near=[],ahead=[];
 let at=null;
 for(const zone of asterPopulationZones){
  const distance=asterZoneDistance(zone,pos);
  if(distance<2000){
   near.push(zone);
   // An elongated "Tradelane" box has priority radius zero.
   if(distance<10&&(!at||(zone.radius||0)<(at.radius||0)))at=zone;
  }else if(basis&&distance<=4000&&asterZoneInView(zone,pos,basis))ahead.push(zone);
 }
 return {at,others:near.filter(zone=>zone!==at),ahead};
}
function asterPopulationRequests(pos,basis){
 const {at,others,ahead}=asterPopulationNeighborhood(pos,basis);
 let limit=at?.density||0;
 for(const zone of others)if(limit<Math.fround(.6)*zone.density)limit=zone.density;
 const requests=(at?[at,...others]:others).map(zone=>({zone,pos,limit}));
 const aheadPos=V.add(pos,V.mul(basis[2],5000));
 for(const zone of ahead)requests.push({zone,pos:aheadPos,limit:Math.floor(zone.density*.33)});
 return requests;
}
function spawnAsterPopulationRow(zone,state,role,pos){
 // Density gates the draw. A successful formation can take the count over the limit.
 if(zone.length)spawnAsterTrade(state,Infinity,zone.center===asterTradeCenter,role==='zoner',pos);
 else if(asterGateZones[zone.name])spawnAsterGateTraffic(zone.name,state,Infinity,role==='navy',role==='zoner');
 else if(zone.name==='Ames'){
  if(role==='guard')spawnAsterGuard(state,Infinity);
  else spawnAsterPortFreight(state,Infinity,role==='zoner');
 }else spawnAsterHoleGroup(zone.name==='Nome'?asterCobaltPocket:asterGalileoPocket,state,Infinity,role);
}
function asterPopulationRelieved(zone,state){
 return (!state.battleCount||state.battleCount<zone.battle)&&(state.calmAge==null||state.calmAge>=zone.relief);
}
function drawAsterPopulation(zone,pos,state,maxShips){
 const pool=Object.entries(zone.weights);
 let created=0;
 while(pool.length&&created<maxShips){
  let roll=Math.random()*pool.reduce((sum,[,weight])=>sum+weight,0);
  const picked=pool.findIndex(([,weight])=>(roll-=weight)<=0),index=picked<0?pool.length-1:picked;
  const first=world.length;
  spawnAsterPopulationRow(zone,state,pool[index][0],pos);
  // The instant population pass can draw a successful row again; blocked
  // rows leave the pool. Each formation stays together if it exceeds its share.
  const ships=world.slice(first).filter(isFlightVessel).length;
  if(ships)created+=ships;
  else pool.splice(index,1);
 }
 return created;
}
function tryAsterPopulation(request,state){
 const {zone,pos,limit}=request;
 if(asterArrivalExcluded(pos)||!asterPopulationRelieved(zone,state))return false;
 const count=world.filter(e=>isFlightVessel(e)&&dist(e.pos,pos)<=3750).length;
 if(count>=limit||Math.random()>=(limit-count)/zone.repop)return false;
 return drawAsterPopulation(zone,pos,state,1)>0;
}
// SpacePop::PopulateAround and PopulateArrival use only the occupied and nearby
// zones. Unlike the periodic draw, single-player arrivals do not subtract the
// existing traffic or roll a spawn chance (Populators.cpp:420–505).
function populateAsterArrival(pos){
 if(!chartedAster()||!asterCivilianFlight()||p.port)return;
 const state=p.asterTraffic??={heartbeat:3,next:0};
 if(state.heartbeat==null)return; // preserve the schedule of an older active visit
 asterBattleAtPilot(); // arm an active job's site before testing the request position
 if(asterArrivalExcluded(pos))return;
 const {at,others}=asterPopulationNeighborhood(pos);
 const zones=at?[at,...others]:others;
 if(!zones.length)return;
 const budget=Math.max(at?.density||0,...others.map(z=>Math.floor(.6*z.density)));
 // Each raw weight is budget × mean repopulation time / zone repopulation
 // time. The first two factors cancel when the weights are normalized.
 const rate=zones.reduce((sum,z)=>sum+1/z.repop,0);
 let total=0;
 updateAsterCombat(state,0);
 for(const zone of zones){
  const target=Math.max(1,Math.fround(budget*Math.fround((1/zone.repop)/rate)));
  let filled=0;
  while(filled<target&&asterPopulationRelieved(zone,state)){
   const ships=drawAsterPopulation(zone,pos,state,Math.floor(target));
   if(!ships)break;
   filled+=ships;
   updateAsterCombat(state,0);
  }
  total+=filled;
  if(total>=budget)break;
 }
}
function populateAsterLaneEnd(entry,exit){
 if(!chartedAster()||!entry?.gridRings||!exit)return;
 const ids=entry.gridRings,index=ids.indexOf(exit.id);
 if(index<0)return;
 // The source prepares the terminal as soon as the player enters the lane.
 const forward=index>entry.gridIndex;
 const end=getE(forward?ids.at(-1):ids[0]),neighbor=getE(forward?ids.at(-2):ids[1]);
 if(end&&neighbor)populateAsterArrival(V.add(end.pos,V.mul(V.unit(V.sub(end.pos,neighbor.pos)),1200)));
}
function updateAsterCombat(state,dt,maxRelief=20){
 // The contact counter increments on entry. Individual departures remove the
 // contact, but the accumulated count resets only when the last contact leaves.
 const contacts=[];
 for(const e of world){
  if(!isFlightVessel(e)||dist(e.pos,flight.pos)>2500)continue;
  if(!(e.aggressed||e.retaliating||e.mission&&e.kind==='enemy'||wantedByConcord(e.faction)||piratePursuer(e)||e.policeSlot!=null&&policeHostileTo(e.faction)||
     (e.faction?factionStanding(e.faction)<=-60:e.kind==='enemy')))continue;
  contacts.push(combatAttackerId(e));
 }
 if(contacts.length){
  state.battleCount=(state.battleCount||0)+contacts.filter(key=>!state.contacts?.includes(key)).length;
  state.calmAge=null;
 }else if(state.battleCount){state.battleCount=0;state.calmAge=0}
 else if(state.calmAge!=null)state.calmAge=Math.min(maxRelief,state.calmAge+dt);
 state.contacts=contacts;
}
function updateAsterPopulation(dt){
 if(!chartedAster()||p.port||!asterCivilianFlight())return;
 const state=p.asterTraffic??={heartbeat:3,next:0};
 if(state.heartbeat==null){
  // Preserve a previous release's in-flight rolls until that pilot leaves Kepler.
  updateAsterGateTraffic(dt);updateAsterHoleTraffic(dt);updateAsterFreeport(dt);
  updateAsterTrade(dt);updateAsterTrade(dt,false);return;
 }
 if(warp||flight.sequence||transit&&!transit.lane)return;
 const blocked=asterBattleAtPilot();
 updateAsterCombat(state,dt);
 state.heartbeat-=dt;
 if(state.heartbeat>1e-8)return;
 state.heartbeat+=3*(1+Math.floor(-state.heartbeat/3+1e-8));
 if(blocked||transit)return;
 const requests=asterPopulationRequests(flight.pos,V.basis(flight.yaw,flight.pitch,flight.roll));
 for(const request of requests)if(tryAsterPopulation(request,state))return;
}

// IW05 encounter formations assign a job to each ship row, independently
// of its fitted hull and pilot level. The Ames guards share escort fittings.
function asterPilotJob(e){
 switch(e.asterTrade){
  case 'hole-trader':case 'cobalt-trader':return 'trader_job';
  case 'transport':return 'transport_job';
  case 'freighter':return 'freighter_job';
  case 'cobalt-scout':return 'scout_job';
  case 'escort':case 'wing':
   if(e.asterLeg!=='guard')return e.asterTrade==='escort'?'escort_leader_job':'escort_job';
   return e.asterSlot?'defend_job':'defend_leader_job';
  case 'hole-guard':case 'cobalt-guard':case 'naval':
   return e.asterSlot?'defend_job':'defend_leader_job';
  default:return null;
 }
}
function asterDamageBreakoff(e,job){
 if(job==='transport_job')return e.health<e.maxHealth*.5; // Unshielded four-pod transport.
 if(job!=='trader_job'&&job!=='freighter_job')return false;
 const fit=e.gikkaTrade?gikkaCorsairFit:job==='freighter_job'?asterZonerFittings.freighter:e.asterCobalt?asterXenoFit:asterHackerFits[0];
 return fittedDamageBreakoff(e,fit,job==='trader_job'?.75:.5);
}
function fittedDamageBreakoff(e,fit,threshold){
 // The game scales hull and shield into different units. Weight each remaining
 // fraction by its fitted capacity before comparing the original job threshold.
 const hull=fit.frame*fit.armor,shield=e.maxShield>0?fit.shield:0;
 const remaining=hull*e.health/e.maxHealth+(shield?shield*e.shield/e.maxShield:0);
 return remaining<(hull+shield)*threshold;
}
function asterRetreatThreat(e){
 const rival=npcOpponent(e);
 if(!isHostile(e))return rival;
 return rival&&dist(e.pos,rival.pos)<dist(e.pos,flight.pos)?rival:flight;
}
