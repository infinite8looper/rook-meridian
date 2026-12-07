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
function asterPopulationRequests(pos,basis){
 const near=[],ahead=[];
 let at=null;
 for(const zone of asterPopulationZones){
  const distance=asterZoneDistance(zone,pos);
  if(distance<2000){
   near.push(zone);
   // An elongated "Tradelane" box has priority radius zero.
   if(distance<10&&(!at||(zone.radius||0)<(at.radius||0)))at=zone;
  }else if(distance<=4000&&asterZoneInView(zone,pos,basis))ahead.push(zone);
 }
 const others=near.filter(zone=>zone!==at);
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
function tryAsterPopulation(request,state){
 const {zone,pos,limit}=request;
 if(asterArrivalExcluded(pos))return false;
 if(state.battleCount>0&&state.battleCount>=zone.battle)return false;
 if(state.calmAge!=null&&state.calmAge<zone.relief)return false;
 const count=world.filter(e=>isFlightVessel(e)&&dist(e.pos,pos)<=3750).length;
 if(count>=limit||Math.random()>=(limit-count)/zone.repop)return false;
 const pool=Object.entries(zone.weights),serial=state.next;
 while(pool.length){
  let roll=Math.random()*pool.reduce((sum,[,weight])=>sum+weight,0);
  const index=pool.findIndex(([,weight])=>(roll-=weight)<=0);
  const [role]=pool.splice(index<0?pool.length-1:index,1)[0];
  spawnAsterPopulationRow(zone,state,role,pos);
  if(state.next!==serial)return true;
 }
 return false;
}
function updateAsterCombat(state,dt){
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
 else if(state.calmAge!=null)state.calmAge=Math.min(20,state.calmAge+dt);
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
