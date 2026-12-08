'use strict';

// All four Br02 area_scavenger encounters specify one fighter, using a wander guide.
const ironmereMollyFit={hull:'Bloodhound',frame:1900,armor:1.601613,shield:1124,type:'Graviton',powerPlant:texasNpcPower,
 guns:[['Dublin Duster Mk I',1],['Dublin Duster Mk II',1]],turret:'Angelito Mk I Turret',mines:5};
saffronFactions.ironMolly='Mollys';
const ironmereScavengerRoutes=new Map();
for(const zone of [ironmereGuildFieldZones[2],ironmereGuildFieldZones[5],...ironmereMiningAssaultZones]){
 const bases=ironmereMiningAssaults.get(zone)||[ironmereGuildHunts.get(zone)];
 const routes=bases.map(base=>{
  const molly=base.fleet==='hunter',fleet=molly?'ironMolly':base.fleet;
  const route={...base,kind:'scavenger',fleet,fitting:molly?ironmereMollyFit:base.fitting,
   key:base.key.replace('/assault/','/scavenger/').replace('/guild','/ironMolly'),
   name:base.area.label+' salvager',build:ironmereScavengerShip};
  ironmereFreightSurvey.byKey.set(route.key,route);
  return route;
 });
 ironmereScavengerRoutes.set(zone,routes);
}
function ironmereScavengerRoute(zone){
 const routes=ironmereScavengerRoutes.get(zone);
 return routes.length===1||Math.random()<zone.companyShare?routes[0]:routes[1];
}
function ironmereScavengerShip(route,pos,slot){
 const e=fitSaffronFighter(route.fleet,saffronFactions[route.fleet],pos,slot,route.fitting);
 if(!route.fitting.mines)e.mineStock=null;
 return Object.assign(e,{ironmereScavenger:true,thetaJob:'scavenger_job',patrolTargetRange:2500});
}
function ironmereScavengerRetreat(e){
 const route=currentPatrolRoute(e.saffronPatrol);
 if(fittedDamageBreakoff(e,route.fitting,.33)||e.fittingHealth&&!npcWeaponMounts(e).length)return true;
 // TargetManager counts the ranks of visible friendly and hostile contacts.
 // The scavenger's "hard" scene threshold is strictly above 85 percent hostile.
 let hostile=0,own=e.pilotLevel;
 const scan=Math.min(5000,environmentAt(e.pos).sensorRange);
 if(dist(e.pos,flight.pos)<=scan){
  if(isHostile(e))hostile+=pilotRank();
  else if(factionStanding(e.faction)>=60)own+=pilotRank();
 }
 for(const q of world){
  if(q===e||!q.pilotLevel||!isFlightVessel(q)||!q.faction||dist(q.pos,e.pos)>scan)continue;
  const reverse=factionAccord(q.faction,e.faction);
  if(reverse<=-60||factionAccord(e.faction,q.faction)<=-60)hostile+=q.pilotLevel;
  else if(reverse>=60)own+=q.pilotLevel;
 }
 return hostile>.85*(own+hostile);
}
function ironmereLootAvailable(q,order){
 return !q.dead&&ordinarySalvage(q)&&!q.tractor&&!q.frontierPrize&&!q.furnaceVein&&!q.rellTurret&&
  q.coldStoreCase==null&&(q.amount??1)>0&&q.name!==order?.canister&&!order?.parcels?.includes(q.name);
}
function scavengerItemRoom(e,q){
 if(q.repairSupply)return (npcHullSpec(e).repairCapacity||0)-(e.ironmereRecovered?.[q.repairSupply]||0);
 return q.good?demandHoldSpace(e):Number.isInteger(q.equipmentIndex)&&U.guns[q.equipmentIndex]&&!U.guns[q.equipmentIndex].npcOnly?1:0;
}
function transferIronmereLoot(e,q){
 if(q.good)return takeDemandParcel(e,q);
 const units=q.amount??1,count=Math.min(units,scavengerItemRoom(e,q));
 if(count<=0)return 0;
 // Fighter guns and repair supplies have zero hold volume. The repair bins
 // have their own limits. Store the actual unmounted gun with its condition.
 const stock=e.ironmereRecovered??={};
 if(q.repairSupply)stock[q.repairSupply]=(stock[q.repairSupply]||0)+count;
 else (stock.guns??=[]).push({index:q.equipmentIndex,wear:q.weaponWear||0});
 q.amount=units-count;q.dead=!q.amount;
 return count;
}
function describeIronmereScavenger(e,route){
 const scan=e.scanReport,stock=e.ironmereRecovered;
 scan.ship=e.vesselClass;scan.role='Field scavenger';
 scan.activity=e.fleeing?'Breaking off':e.ironmereLoot?'Recovering '+e.ironmereLoot.name:'Searching '+route.area.label;
 if(!stock)return;
 for(const key of ['bots','bats'])if(stock[key])scan.cargo[repairSupplyName[key]]=stock[key];
 for(const gun of stock.guns||[]){
  const name=U.guns[gun.index]?.name;if(name)scan.cargo[name]=(scan.cargo[name]||0)+1;
 }
}
function flyIronmereLoot(e,dt){
 const q=e.ironmereLoot;
 if(!q||q.dead||q.tractor)return false;
 const gap=dist(q.pos,e.pos);
 if(gap>tractorReach*.75){
  updateNpcRoute(e,dt,{id:q.id,pos:q.pos,offLane:true,escortCheckpoint:true,r:0});
 }else{
  advanceNpcCruise(e,dt,false);
  steerPatrol(e,q.pos,0,dt);
 }
 return true;
}
function updateIronmereScavengers(dt){
 const parcels=world.filter(q=>q.kind==='salvage'&&(q.scavengerSeekers||q.dallasTow?.route||ironmereLootAvailable(q,p.policeWatch?.order)));
 const ships=world.filter(e=>e.ironmereScavenger&&!e.dead&&!e.docked);
 for(const e of ships)e.ironmereLoot=null;
 if(!parcels.length)return;
 const free=ships.filter(e=>!e.fleeing&&flight.inspector!==e&&!(isHostile(e)&&dist(e.pos,flight.pos)<e.patrolTargetRange)&&
  !npcOpponent(e)&&demandHoldSpace(e)>.2*npcHullSpec(e).cargo);
 const ids=new Set(free.map(e=>e.patrolSlot));
 for(const q of parcels){
  const eligible=ironmereLootAvailable(q,p.policeWatch?.order);
  if(q.scavengerSeekers)q.scavengerSeekers=q.scavengerSeekers.filter(id=>eligible&&ids.has(id));
  if(q.dallasTow?.route&&(!eligible||!free.some(e=>e.saffronPatrol===q.dallasTow.route&&e.patrolSlot===q.dallasTow.slot)))delete q.dallasTow;
 }
 for(const e of free){
  const socket=mountToWorld(fixedSocket(e.model,0,'tractor').surface,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  const range=Math.min(5000,environmentAt(e.pos).sensorRange);
  let q=parcels.find(q=>q.dallasTow?.route===e.saffronPatrol&&q.dallasTow.slot===e.patrolSlot);
  if(!q){
   const eligible=parcels.filter(q=>ironmereLootAvailable(q,p.policeWatch?.order)&&!q.dallasTow&&scavengerItemRoom(e,q)>0&&
    (q.amount>1||!q.scavengerSeekers?.length||q.scavengerSeekers.includes(e.patrolSlot))&&dist(q.pos,e.pos)<=range);
   q=eligible.find(q=>q.scavengerSeekers?.includes(e.patrolSlot))||nearest(eligible,e.pos);
   for(const other of parcels)if(other!==q&&other.scavengerSeekers?.includes(e.patrolSlot))
    other.scavengerSeekers=other.scavengerSeekers.filter(id=>id!==e.patrolSlot);
   if(!q)continue;
   q.scavengerSeekers??=[];if(!q.scavengerSeekers.includes(e.patrolSlot))q.scavengerSeekers.push(e.patrolSlot);
   const gap=dist(q.pos,e.pos);
   if(gap<=tractorReach*.75&&(gap<e.r||V.dot(V.unit(V.sub(q.pos,e.pos)),V.basis(e.yaw,e.pitch,e.roll)[2])>.98))
    q.dallasTow={route:e.saffronPatrol,slot:e.patrolSlot,reach:0,haul:null};
  }
  e.ironmereLoot=q;
  if(q.dallasTow)advanceScavengerTow(e,q,socket,dt,transferIronmereLoot);
 }
}
