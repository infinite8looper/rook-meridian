'use strict';

function storyCombatCondition(e){
 return {...(patrolDefenderFit(e)?defenderStores(e):e.commandFit?commandStores(e):{}),...(e.fittingHealth?.shield===0?{maxShield:0}:{}),damageId:e.damageId,damageContributors:e.damageContributors,fittingHealth:e.fittingHealth,
  weaponBank:e.weaponBank&&{...e.weaponBank,ready:{...e.weaponBank.ready}},
  cargo:e.cargo,cargoAge:e.cargoAge,generatedCargo:e.generatedCargo,scanned:e.scanned,scanReport:e.scanReport};
}

function storyUsesAssignedCargo(e){
 return e.returnPilot||e.outlawFoe||e.bellFoe||e.expeditionFoe||e.escapeRole&&e.blockadeFoe;
}

function storySalvageReceipts(mission){
 if(mission.phantomReceipts)return mission.phantomReceipts;
 // In older saves these mission receipts also consumed the ship's salvage roll.
 const paid={watch:mission.customs?.credited,passage:mission.passageBounties,return:mission.sunwardFlight?.paid,defense:mission.defense?.paid,
  blockade:mission.escapeFlight?.paid,outlaw:mission.wayfarerKills,bell:mission.paidBell,expedition:mission.expeditionPaid};
 const receipts=[];
 for(const [family,roles] of Object.entries(paid)){
  for(const role of roles||[])receipts.push(family+'/'+role);
 }
 if(mission.passage?.lost?.includes('wing'))receipts.push('passage/wing');
 return mission.phantomReceipts=receipts;
}

// A story warship is the hard part of its battle, and several of those orders
// pay nothing. Its repair lockers always leave enough to refit after the fight.
function dropFlagshipStores(e){
 if(!e.capital||!(e.maxHealth>=1000))return [];
 const count=clamp(Math.ceil((p.mission.index+1)/2),2,6);
 return ['bots','bats'].map((stock,i)=>repairSupplyCanister(stock,count,V.add(e.pos,[i?26:-26,12,-22])));
}
function dropStorySalvage(e,family,role,combatLoot=true){
 const receipts=storySalvageReceipts(p.mission),key=family+'/'+role;
 const earned=!receipts.includes(key)&&playerEarnedPhantomLoot(e);
 if(earned){
  receipts.push(key);
  if(combatLoot){dropShipEquipment(e);dropPhantomLoot(e);dropFlagshipStores(e)}
 }
 // These three encounters have always assigned a cargo hold when the pilot scans or destroys the ship.
 // Other named ships release their assigned stores, including a manifest scanned in an older save.
 if(!e.cargo&&e.scanReport?.cargo)e.cargo={...e.scanReport.cargo};
 const defaultHold=e.watchRaider||e.passageFoe||e.defenseFoe;
 if(e.cargo||defaultHold)dropNpcCargo(e,earned);
}

function restoreStoryCombatPilot(point){
 const pilot=Registry.pilot(JSON.parse(JSON.stringify(point)));
 // Full-pilot retries rewind stores and loose freight. An earned roll stays spent.
 pilot.mission.phantomReceipts=[...new Set([...storySalvageReceipts(pilot.mission),...storySalvageReceipts(p.mission)])];
 return pilot;
}
