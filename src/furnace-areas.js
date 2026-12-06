'use strict';

// Retail BW04 population volumes. Centres, half-axes, yaw, sort order, pilot level,
// repopulation and relief times, battle size, restricted legality and encounter
// weights are from the chart. A single size is a sphere radius. Where volumes
// overlap, the smallest one containing the pilot governs, so a port approach takes
// precedence over the belt round it and the belt over open space. The chart's own
// sort order is kept for reference. Each encounter lists [kind, weight, fleets].
const furnaceAreas=[
 {key:'NordostRiemen',label:'northeast belt',at:[15690,-22312],yaw:50,size:[7000,2000,13000],sort:10,level:13,repop:20,relief:35,battle:4,
  encounters:[['scout',.56,['hessian']],['hunterAssault',.07,['hunter']]]},
 {key:'NordwestRiemen',label:'northwest belt',at:[-5682,-25450],yaw:15,size:[8000,2000,5000],sort:8,level:13,repop:20,relief:35,battle:4,
  encounters:[['scout',.56,['hessian']],['hunterAssault',.07,['hunter']]]},
 {key:'WestRiemen',label:'west belt',at:[-23848,-8558],yaw:-20,size:[5000,2000,10000],sort:3,level:13,repop:20,relief:35,battle:4,
  encounters:[['scout',.56,['hessian']],['hunterAssault',.07,['hunter']]]},
 {key:'SudwestRiemen',label:'southwest belt',at:[-24886,12851],yaw:5,size:[5000,2000,8000],sort:1,level:14,repop:20,relief:35,battle:4,
  encounters:[['scout',.61,['corsair','hessian']],['hunterAssault',.04,['hunter']]]},
 {key:'Riemen_Von_Rohe',label:'furnace rim',at:[-239,230],yaw:0,size:[18000,1000,18000],sort:13,level:13,repop:20,relief:35,battle:4,
  encounters:[['scout',.06,['hessian']],['hunterAssault',.07,['hunter']],['scavenger',.73,['hessian']]]},
 {key:'omega41_hole',port:'hole:Omega-41',at:[-25334,10182],size:4000,sort:2,level:14,repop:10,relief:15,battle:4,restrict:'lawful',
  encounters:[['defend',.21,['corsair','hessian']],['hunterAssault',.04,['hunter']],['trader',.37,['corsair','hessian']]]},
 {key:'freital',port:'Freital Base',at:[-25957,-2227],size:3800,sort:4,level:14,repop:10,relief:20,battle:6,restrict:'lawful',
  encounters:[['scout',.10,['hessian']],['defend',.18,['hessian']],['hunterAssault',.06,['hunter']],['trader',.23,['hessian']]]},
 {key:'omega5_hole',port:'hole:Omega-5',at:[-27309,-7811],size:3900,sort:5,level:14,repop:10,relief:15,battle:4,restrict:'lawful',
  encounters:[['defend',.21,['hessian']],['hunterAssault',.04,['hunter']],['trader',.37,['hessian']]]},
 {key:'omega7_hole',port:'hole:Omega-7',at:[-24169,-13587],size:4000,sort:6,level:14,repop:10,relief:15,battle:4,restrict:'lawful',
  encounters:[['defend',.21,['hessian']],['hunterAssault',.04,['hunter']],['trader',.37,['hessian']]]},
 {key:'stuttgart_hole',port:'hole:Stuttgart',at:[-3297,-28344],size:4000,sort:9,level:14,repop:10,relief:15,battle:4,restrict:'lawful',
  encounters:[['defend',.21,['hessian']],['hunterAssault',.04,['hunter']],['trader',.37,['hessian']]]},
 {key:'stuttgart_gate',port:'gate:Stuttgart',at:[12756,-24554],size:4000,sort:11,level:12,repop:10,relief:15,battle:4,restrict:'unlawful',
  encounters:[['hunterDefend',.41,['hunter']],['assault',.11,['hessian']]]},
 {key:'dresden_hole',port:'hole:Dresden',at:[19964,-20266],size:4000,sort:12,level:14,repop:10,relief:15,battle:4,restrict:'lawful',
  encounters:[['defend',.21,['hessian']],['hunterAssault',.04,['hunter']],['trader',.37,['hessian']]]},
 {key:'solarius',port:'Solarius Station',at:[-14601,-17201],size:4000,sort:7,level:12,repop:10,relief:20,battle:6,restrict:'unlawful',
  encounters:[['defend',.23,['furnace']],['transport',.08,['furnace']],['armored',.08,['furnace']]]},
 {key:'ambient',label:'open furnace',at:[-9459,-7355],yaw:-65,size:[24890,11028,45500],sort:50,level:12,repop:25,relief:35,battle:4,
  encounters:[['scout',.48,['hessian']],['hunterScout',.29,['hunter']]]}
].map(area=>({...area,center:furnacePoint([area.at[0],0,area.at[1]]),basis:V.basis((area.yaw||0)*Math.PI/180),
 volume:Array.isArray(area.size)?area.size[0]*area.size[1]*area.size[2]:area.size**3})).sort((a,b)=>a.volume-b.volume);

// Formation sizes from the encounter files. A flat formation has no junior pilots.
const furnaceAreaWings={
 scout:{name:'Cinder scout',flat:true,count:()=>Math.random()<3/7?1:2},
 hunterScout:{name:'Tin lookout',flat:true,count:()=>1},
 scavenger:{name:'Rim picker',flat:true,count:()=>1},
 defend:{name:'Fold watch',count:()=>2+Math.floor(Math.random()*2)},
 hunterDefend:{name:'Gate warrant',count:()=>1+Math.floor(Math.random()*2)},
 hunterAssault:{name:'Warrant sweep',count:()=>2+Math.floor(Math.random()*2)},
 assault:{name:'Gate raid',count:()=>3+Math.floor(Math.random()*2)}
};
const furnaceLawful=['Daumann Heavy Construction','Kruger Minerals','Bounty Hunters Guild','Independent Miners Guild'];

function insideFurnaceArea(area,pos){
 const d=V.sub(pos,area.center);
 if(!Array.isArray(area.size))return V.len(d)<=area.size;
 const [a,b,c]=area.size,x=V.dot(d,area.basis[0])/a,y=d[1]/b,z=V.dot(d,area.basis[2])/c;
 return x*x+y*y+z*z<=1;
}
function furnaceAreaAt(pos){return furnaceAreas.find(area=>insideFurnaceArea(area,pos))||null}
function furnaceAreaLabel(area){return area.label||DisplayNames.text(laneRoutePort(area.port)?.name||area.port)+' approach'}

// Leaders fly at the volume's level and junior pilots one lower. Hunters change
// hull at thirteen, the Legion changes loadout at twelve and Corsairs at fourteen.
function furnaceAreaFitting(fleet,level,junior){
 const rank=level-(junior?1:0);
 if(fleet==='furnace')return furnacePatrolFitting('furnace',junior?1:0);
 if(fleet==='hunter')return furnacePatrolFitting('hunter',rank>=13?0:1);
 if(fleet==='hessian')return {...(rank>=12?saffronFittings.hessian:saffronFittings.hessianWing),turret:'Natter Turret'};
 const spec=furnacePatrolFitting('corsair',0);
 return rank>=14?{...spec,armor:1.17,shield:5404,guns:[['Salamanca 1',2],['Angelito Mk III',4]]}:spec;
}

// A wandering flight keeps to a closed beat round the place it was met. The key
// alone rebuilds the same beat after a reload.
const furnaceAreaBeats=new Map();
function furnaceAreaRoute(key){
 if(furnaceAreaBeats.has(key))return furnaceAreaBeats.get(key);
 const [,,zone,kind,x,y,z,level]=String(key).split('/'),area=furnaceAreas.find(a=>a.key===zone),wing=furnaceAreaWings[kind];
 const anchor=[+x,+y,+z];
 if(!area||!wing||!anchor.every(Number.isFinite))return null;
 const rand=seeded(key),points=[],height=Array.isArray(area.size)?Math.min(area.size[1],320):320;
 const clearLeg=(a,b)=>segmentGap(a,b,furnaceSun.lethalCenter)>furnaceSun.lethalRadius+260&&
  !furnacePorts.some(([name])=>{const port=laneRoutePort(name);return port&&segmentGap(a,b,port.pos)<(port.r||60)+420});
 for(let i=0;i<4;i++){
  let chosen=null;
  for(let attempt=0;attempt<60&&!chosen;attempt++){
   const reach=(attempt<40?1500+rand()*2300:500+rand()*900),turn=(i+rand()*.8)*Math.PI/2+attempt*.37;
   const point=V.add(anchor,[Math.sin(turn)*reach,(rand()-.5)*height,Math.cos(turn)*reach]),from=points.at(-1)||anchor;
   if(attempt<50&&!insideFurnaceArea(area,point))continue;
   // The anchor is the fallback waypoint. Keep that leg and the eventual
   // closing leg flyable even if a later search exhausts its candidates.
   if(!clearLeg(anchor,point)||(i>0&&!clearLeg(from,point))||(i===3&&!clearLeg(point,points[0])))continue;
   chosen=point;
  }
  points.push(chosen||anchor.slice());
 }
 const legs=points.map((point,i)=>[points[(i+3)%4],point]);
 const route={key,area,kind,level:+level||area.level,flat:!!wing.flat,name:wing.name,fleet:null,closed:true,legs};
 furnaceAreaBeats.set(key,route);return route;
}
function furnaceAreaSeats(area,count){
 for(let attempt=0;attempt<24;attempt++){
  const turn=Math.random()*Math.PI*2,reach=1700+Math.random()*900+attempt*25;
  const center=V.add(flight.pos,[Math.sin(turn)*reach,(Math.random()-.5)*160,Math.cos(turn)*reach]);
  if(attempt<16&&!insideFurnaceArea(area,center))continue;
  const yaw=Math.random()*Math.PI*2,basis=V.basis(yaw);
  const seats=Array.from({length:count},(_,i)=>mountToWorld(saffronWingOffset(i),center,basis,1));
  if(seats.some(pos=>dist(pos,flight.pos)<900||dist(pos,furnaceSun.lethalCenter)<furnaceSun.lethalRadius+260||world.some(q=>!q.dead&&dist(pos,q.pos)<(q.r||0)+60)))continue;
  return {center,yaw,seats};
 }
 return null;
}
function spawnFurnaceWanderers(area,kind,fleet,state,near){
 const wing=furnaceAreaWings[kind],count=wing.count();
 if(near.length+count>area.battle)return [];
 const place=furnaceAreaSeats(area,count);if(!place)return [];
 const key=['bw04','area',area.key,kind,...place.center.map(Math.round),area.level].join('/'),route=furnaceAreaRoute(key);
 if(!route)return [];
 const group=state.next,direction=V.basis(place.yaw)[2];
 return place.seats.map((pos,i)=>{
  const e=createSaffronPatroller(route,fleet,state.next++,group,i,0,false,pos);
  e.yaw=place.yaw;e.pitch=0;e.roll=0;e.vel=V.mul(direction,75);
  if(kind==='scavenger')e.personality='merchant';
  return e;
 });
}
function nearestFurnaceLeg(legs){
 let best=0,gap=Infinity;
 for(const [i,line] of legs.entries()){const d=segmentGap(...line,flight.pos);if(d<gap){gap=d;best=i}}
 return best;
}
// Area traders use the surveyed freight paths that end at the same port.
function spawnFurnaceTrader(area,kind,near,fleet){
 if(kind==='trader'){
  const routes=furnacePackets.filter(route=>area.port===route.hub||area.port===route.fold);
  const route=routes[Math.floor(Math.random()*routes.length)];if(!route||near.length+1>area.battle)return [];
  const state=p.walkerTraffic??={system:p.system,next:0,wait:{}};
  const e=spawnWalkerPacket(route,state,nearestFurnaceLeg(route.segments),fleet);return e?[e]:[];
 }
 if(!p.diamondHarborChart)return [];
 const state=p.claimTraffic??={system:p.system,next:0,wait:{}},before=state.next;
 spawnClaimFormation(diamondRun,state,near.length,kind==='armored',nearestFurnaceLeg(diamondDispatch.legs));
 return world.filter(e=>(e.claimTrain||e.claimEscort)&&e.haulSlot>=before&&!e.dead);
}
function rollFurnaceArea(area,state,near){
 let roll=Math.random();
 for(const [kind,weight,fleets] of area.encounters){
  if((roll-=weight)>=0)continue;
  const fleet=fleets[Math.floor(Math.random()*fleets.length)],lawful=furnaceLawful.includes(saffronFactions[fleet]);
  // A crowded approach turns away further flights of the restricted legality.
  if(area.restrict&&lawful===(area.restrict==='lawful')&&near.filter(e=>furnaceLawful.includes(e.faction)===lawful).length>=4)return [];
  return furnaceAreaWings[kind]?spawnFurnaceWanderers(area,kind,fleet,state,near):spawnFurnaceTrader(area,kind,near,fleet);
 }
 return [];
}
function updateFurnaceAreas(dt){
 if(!chartedFurnace()||p.port||p.mission||transit||warp||flight.sequence)return false;
 const area=furnaceAreaAt(flight.pos);if(!area)return false;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}},timer='area/'+area.key;
 state.wait[timer]=(state.wait[timer]??area.repop)-dt;
 if(state.wait[timer]>0)return true;
 const near=world.filter(e=>isFlightVessel(e)&&dist(e.pos,flight.pos)<3000);
 state.wait[timer]=near.some(isHostile)?area.relief:area.repop;
 rollFurnaceArea(area,state,near);
 return true;
}
