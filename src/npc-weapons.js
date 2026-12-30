'use strict';
// Regional opposition follows the equipment economy. A pilot can outgrow an
// early patrol, or enter a frontier system before their ship is ready for it.
const regionalCombatProfiles=new WeakMap(),trainingMarket={shipCatalog:[0],gunCatalog:[0],security:1};
function regionalCombatProfile(region=localProfile||trainingMarket){
 let cached=regionalCombatProfiles.get(region);
 if(cached?.ships===region.shipCatalog&&cached?.guns===region.gunCatalog)return cached;
 const median=(values,fallback)=>values.length?values.sort((a,b)=>a-b)[Math.floor((values.length-1)/2)]:fallback;
 const guns=region.gunCatalog.map(i=>U.guns[i]).filter(g=>g&&!g.turret);
 const ships=region.shipCatalog.map(i=>U.ships[i]).filter(Boolean);
 const market=median(guns.map(g=>g.tier),median(ships.map(s=>s.weaponClass),4));
 const security=region.security??.5;
 const tier=clamp(Math.round(market*(1.18-.64*security)+2*Math.max(0,.65-security)),1,10);
 cached={ships:region.shipCatalog,guns:region.gunCatalog,tier,pools:new Map(),turrets:new Map(),hull:median(ships.map(s=>s.hull),160),shield:median(ships.map(s=>s.shield),110)};
 regionalCombatProfiles.set(region,cached);return cached;
}
// Plan around a plausible purchase at each stop, never the player's current
// ship, credits, damage or kills. One step covers a refit, not a new pilot
// rank. The same fit can cover several chapters without a market break.
const progressionFits=[
 ['Waylark','Writ Mk I'],['Waylark','Writ Mk II'],
 // The Lance bought for the Needlefish moves to the Velite with its owner. No
 // class 5 gun on the route matches its output.
 ['Nightjar','Writ Mk III'],['Needlefish','Violet Lance IV','Hooktooth'],
 ['Velite','Violet Lance IV','Tuned Hooktooth'],['Lurcher','Longwatch Lance'],
 ['Lintel','Violet Lance VII','Windrow Mk III'],
 // First independent expeditions. Both returns reached Hearth at rank 20
 // with ~210k. Price a complete, legal mixed bank at the home yard, with
 // cash left for stores. The last number is the regional enemy gun ceiling.
 // Frontier fleets keep their own equipment as the pilot travels outward.
 ['Kestrel Vanguard','Violet Lance VII','Daybreak 6',8],
 ['Anvil Vanguard','Violet Lance VII','Sunline VII',9],
 ['Breakwater Siege','Violet Lance VII','Sunline VII',10]
].map(([ship,gun,secondaryGun,oppositionTier])=>{
 const hull=U.ships.find(s=>s.name===ship),weapon=U.guns.find(g=>g.name===gun);
 // A full bank of instantaneous Lances is a specialist refit. Size the
 // opposition for a mixed bank when a second weapon is specified.
 const standard=secondaryGun?U.guns.find(g=>g.name===secondaryGun):weapon;
 const output=g=>g.damage*g.rate,field=g=>(g.shieldDamage||g.damage)*g.rate;
 // A purchased ship carries its yard generator. Expansion hulls with no
 // listed kit use their own field, just as hullShieldKit does at launch.
 const shield=ShieldMarkets.kit(hull)?.shieldPoints??hull.shield;
 return {hull,shield,weapon,standard,homeRefit:oppositionTier!=null,tier:oppositionTier??Math.min(hull.weaponClass,Math.max(weapon.tier,standard.tier)),
  armorDps:output(weapon)+(hull.mounts-1)*output(standard),
  shieldDps:field(weapon)+(hull.mounts-1)*field(standard)};
});
const storyFitSteps=[1,2,2,3,4,5,5,6,6,7,7,7,7];
// First ordinary visit. Empty systems inherit the outfit brought in by
// their approach route. The outer groups are independent exploration.
const regionalFitSteps=new Map([
 ['New York'],
 ['Colorado','California','Texas','Bering'],
 ['Hudson','Magellan','Cortez','Kepler','Galileo','Leeds','New London','Manchester'],
 ['Cambridge','Omega-3','Edinburgh','Dublin'],
 ['Tau-31','Tau-29','Tau-23','Kyushu','New Tokyo','Shikoku'],
 ['Honshu','Hokkaido','Chugoku','Tohoku'],
 ['Sigma-13','New Berlin','Frankfurt','Hamburg','Stuttgart','Alaska','Omicron Beta','Omicron Minor','Omicron Major'],
 ['Dresden','Omega-5','Omega-7','Sigma-17','Sigma-19','Tau-37'],
 ['Omega-11','Omega-41','Omicron Alpha','Omicron Theta','Omicron Gamma'],
 ['Unknown Alpha','Unknown Gamma']
].flatMap((names,i)=>names.map(name=>[name,i+1])));
// Returned pilots can take a reinforced patrol in the early systems.
// Its schedule and fire limits are fixed at signing, even on Continue.
const veteranPatrolStep=4;
function patrolBenchmark(system){
 return progressionFits[regionalFitSteps.get(system)-1];
}
// Board commissions and raider bounties by the same order of first visits, so
// work beyond the home systems keeps up with the ships flying there. Combat
// carries the whole premium. Surveys, courier runs and time trials carry less.
const regionalPay={
 combat:[1,1.1,1.5,1.8,2.4,3,3.8,5.5,8,10],
 peaceful:[1,1.05,1.25,1.4,1.7,2,2.4,3.2,4.5,5.5]
};
function regionalPayScale(system,peaceful=false){
 return regionalPay[peaceful?'peaceful':'combat'][(regionalFitSteps.get(system)||1)-1];
}
// Contract emplacements are armoured for seconds of steady hits from the
// region's planned bank, a quarter of them on the field. The order carries the
// revision, so platforms signed for earlier keep the hull they were posted with.
function fortifyPlatform(e,seconds){
 const fit=patrolBenchmark(p.system);if(!fit)return;
 const work=seconds*(prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1);
 e.maxHealth=e.health=Math.round(Math.max(e.health,.75*work*fit.armorDps));
 e.shield=Math.round(Math.max(e.shield,.25*work*fit.shieldDps));
 const gun=e.perimeterGun;if(!gun)return;
 // Four carriages all finding their mark would open the planned ship in ten
 // seconds. The deck masks some of them and a strafing pilot dodges the rest.
 const damage=Math.max(gun.damage,(fit.hull.hull+fit.shield)/(10*.78*.39*4*gun.rate));
 Object.assign(gun,{damage,shieldDamage:damage*(gun.shieldDamage||gun.damage)/gun.damage});
}
// Raiders and patrols pay by where they fly. A ship that belongs to a story
// order or a contract keeps the flat fee, because the order has its own pay.
function raiderBounty(e){
 const fee=85+p.chapter*12;
 return e.kind==='enemy'&&!e.mission?Math.round(fee*regionalPayScale(p.system)):fee;
}
function terminalPlatformSeconds(level){return clamp(6+.8*(level-8),6,28)}
function expectedCombatFit(e){
 if(e.veteranPatrol)return progressionFits[veteranPatrolStep-1];
 const chapter=p.mission?.index??p.chapter;
 const story=e.mission&&p.mission?.source==='story'&&storyFitSteps[chapter];
 return story?progressionFits[story-1]:patrolBenchmark(p.system);
}
function npcCombatTier(e){
 if(e.frontierSlot!=null)return 10;
 const local=regionalCombatProfile().tier;
 const fit=expectedCombatFit(e);
 // Security and market variety still matter within one refit of the
 // route. The stock at a late port may include salvage-only guns.
 if(fit&&prefs.difficulty!=='Ace')return clamp(local,Math.max(1,fit.tier-1),fit.tier);
 const campaign=e.mission&&p.mission?.source==='story'?1+Math.floor(p.chapter*.65):1;
 return Math.max(local,campaign);
}
function regionalPatrolModels(fleet,tier){
 const low=prefs.difficulty==='Ace'?0:tier-2,high=tier+2;
 const matches=fleet.filter(model=>{
  const level=hullForModel(model)?.weaponClass;
  return level>=low&&level<=high;
 });
 if(matches.length||prefs.difficulty==='Ace')return matches.length?matches:fleet;
 // Several inner fleets have no class 1–3 hull. An empty shortlist
 // used to re-admit their heaviest ship right outside the launch bay.
 const gaps=fleet.map(model=>Math.abs((hullForModel(model)?.weaponClass??Infinity)-tier));
 const nearest=Math.min(...gaps);
 return fleet.filter((_,i)=>gaps[i]===nearest);
}
function localCombatGuns(e,hull){
 const market=regionalCombatProfile(),cap=Math.min(e.fitClass??10,hull?.weaponClass||1),tier=Math.min(cap,npcCombatTier(e)),key=cap*16+tier;
 if(!market.pools.has(key)){
  const legal=market.guns.filter(i=>U.guns[i]&&!U.guns[i].turret&&U.guns[i].tier<=tier);
  const nearby=legal.filter(i=>U.guns[i].tier>=tier-2);
  // Frontier bases may stock only heavier classes. A light fighter still
  // carries ordinary service weapons compatible with its hardpoints.
  const service=nearby.length?nearby:U.guns.flatMap((g,i)=>!g.turret&&g.kind!=='nomad'&&g.tier<=tier&&g.tier>=tier-1?[i]:[]);
  market.pools.set(key,service.length?service:legal.length?legal:[0]);
 }
 return market.pools.get(key);
}
function fitRegionalFighter(e,hull,difficulty,slot){
 const region=regionalCombatProfile(),tier=npcCombatTier(e),strength=(.42+.062*tier)*difficulty;
 const packageHull=shipyardFrame(hull),kit=ShieldMarkets.kit(packageHull);
 // Match the durability the pilot gets from the same refit. Use the
 // donor's conversion into flight damage units, as repair canisters do.
 const armorRatio=hull.expansion?hull.hull/packageHull.hull:1;
 if((!e.mission||p.mission?.source==='job')&&packageHull.retailHull&&kit){
  // The region selects the class of ship it fields. Its armour and generator
  // then come from that ship, on the same scale as the incoming gun rounds.
  e.maxHealth=e.health=Math.round(packageHull.retailHull*.15*armorRatio*difficulty);
  e.shield=Math.round(kit.shieldPoints*difficulty);e.shieldType=kit.technology;
 }else{
  e.maxHealth=e.health=Math.round((.78*hull.hull+.22*region.hull)*strength);
  e.shield=Math.round((.78*hull.shield+.22*region.shield)*strength);
 }
 if(hull.shield===0){e.shield=0;e.shieldType='No shield fitted'}
 // Unshielded local scouts otherwise fall to less than a single
 // volley from a late-game bank. Keep their lack of a shield and
 // allow a second pass without changing any scripted ship or save.
 if(!e.mission&&!e.shield&&prefs.difficulty!=='Ace'){
  const fit=expectedCombatFit(e);
  if(fit){
   const volley=fit.hull.mounts*fit.weapon.damage;
   e.maxHealth=e.health=Math.max(e.health,Math.ceil(2*volley*difficulty));
  }
 }
 const guns=localCombatGuns(e,hull);e.gunIndex=guns[(hash(e.name)+slot)%guns.length];
}
// Only generated raiders and ordinary board opponents get the regional
// defensive refit. A courier, a named wing or a hand-fitted ship keeps
// its own equipment. Apply once at spawn, never on a save restore or hit.
function equipRegionalRaider(e,difficulty){
 const fit=expectedCombatFit(e);
 if(!fit)return;
 const seconds=e.health/fit.armorDps+e.shield/fit.shieldDps;
 // Move partway towards four seconds of uninterrupted, neutral hits.
 // Keep the hull's shield ratio and some of the difference between models.
 // Missed shots, evasion and shield types still determine real fight time.
 const target=4*difficulty;
 // On early routes the stock hull can take over ten seconds of direct
 // hits from starter guns. Ease that excess too, without giving those
 // ships the faster opening response or reducing Ace defences.
 if(seconds<=0||seconds>=target&&prefs.difficulty==='Ace')return;
 // Starter hulls can last twice as long as frontier hulls against their
 // respective banks. Keep extra room for projectile misses during
 // the campaign. Home refits can land most of a bank in one pass.
 const tighten=prefs.difficulty==='Pilot'&&(seconds>target||fit.weapon===fit.standard||fit.homeRefit);
 const exponent=tighten ? .9 : .75;
 const gain=(target/seconds)**exponent;
 e.maxHealth=e.health=Math.round(e.health*gain);
 e.shield=Math.round(e.shield*gain);
 // If the pilot shoots first, let this fighter answer before the next
 // pass. Preserve the normal grace period for a pilot who hasn't fired.
 if(seconds<target&&prefs.difficulty!=='Cadet')e.openingWatch=simTime+e.fire;
}
// Free-flight raiders turn up singly. Contract wings, patrols and scripted
// ships bring company and keep their own rate of fire. Pilot level only.
// Twelve seconds and a .6 s pause killed 14 of 32 simulated pilots with poor
// aim once a second raider arrived. Sixteen and .9 killed two of the same 32.
const loneRaiderSeconds=16;
// The same measure for wings and contract flights that meet a fast field.
const quickPatrolSeconds=10;
// And the least time one ship of an early wing needs.
const earlyPatrolSeconds=[28,16];
function loneRaider(e){
 return !!e.ambientRaider&&!e.mission&&!p.mission&&prefs.difficulty==='Pilot';
}
// A ship met with others about, or on a contract, keeps its wing discipline after
// the rest are gone. The last one never hits harder than it did in company.
function fliesInWing(e){
 return e.inWing||=!!p.mission||world.some(q=>q!==e&&q.kind==='enemy'&&!q.dead);
}
function npcSalvoDamage(e,weapon,count){
 if(e.escortFit||e.writFit||e.cutterFit||e.lanternHeavy||e.commandFit||patrolDefenderFit(e)||e.foundryPass!==undefined||e.prisonBatteries||sphereInterceptor(e)||e.frontierSlot!=null)return weapon.damage;
 // Different guns retain their individual yield. Multiple mounts add firepower
 // while sharing the power supply of one ship.
 const output=Math.min(.88,.60+.030*npcCombatTier(e));
 const damage=weapon.damage*output/Math.sqrt(Math.max(1,count)*.65+.35);
 if(e.kind!=='enemy'||e.structure||e.capital||prefs.difficulty==='Ace'||!count||!(weapon.rate>0))return damage;
 const fit=expectedCombatFit(e);
 if(!fit)return damage;
 // Benchmark one uninterrupted fighter bank in neutral flight units.
 // Keep unusually fast beams from spending both bars in a single pass.
 // The actual difficulty, shield matchup and crossfire apply at impact.
 const donor=shipyardFrame(fit.hull);
 const hullFactor=weapon.munitionHull>0?weapon.munitionHull/weapon.damage*
  (donor.retailHull?donor.hull/donor.retailHull:.15):1;
 const shieldFactor=(weapon.shieldDamage||weapon.damage)/weapon.damage;
 // Use the stronger conversion on each socket. Otherwise mixing a
 // shield breaker with an armour gun can exceed both individual limits.
 // Regional patrols meet the off-the-lot ship. Keep the lower story
 // limit for legacy pilots and long, scripted waves with allied escorts.
 const patrol=!e.mission||p.mission?.source==='job';
 const field=patrol?fit.shield:Math.min(fit.shield,fit.hull.shield);
 // The Lintel and the expedition hulls recharge more than three times as fast
 // as a yard's own generator. Between passes that repaired everything a patrol
 // built for the slower field could do. Arm patrols there for what it restores.
 const quick=patrol&&(ShieldMarkets.kit(fit.hull)||shieldFallback).regen>.05;
 const restored=quick?field*8*shieldFallback.regen:0;
 const protection=(fit.hull.hull+field+restored)/Math.max(hullFactor,shieldFactor);
 const pilotGain=.78*.39; // pilotDamageGain × pilotIncomingFireScale, independent of current preference
 const rate=pilotGain*count*weapon.rate;
 // From Colorado to the Edge the wings fly agile fighters against a pilot with
 // a small, slow field. Three of them cost simulated pilots more hull there
 // than any wing further out, so together they hold back. One alone does not.
 // Kusari's inner systems come halfway back.
 const early=patrol&&!e.veteranPatrol&&!loneRaider(e)&&fit.tier>1&&fit.tier<6&&fliesInWing(e);
 const ceiling=protection/((early?earlyPatrolSeconds[fit.tier<5?0:1]:8)*rate);
 // A lightly armed patrol gets at most a quarter more output. Avoid
 // boosting authored encounters or changing the damage of friendly guns.
 // A lone raider keeps its guns on the pilot for only a fraction of
 // each circuit, while the field recharges throughout. Set its armament by
 // the region's planned refit so that one ship is still worth fighting.
 const service=loneRaider(e)&&!quick?protection/(loneRaiderSeconds*rate):quick?protection/(quickPatrolSeconds*rate):patrol?Math.min(damage*1.25,protection/(24*rate)):0;
 return Math.min(ceiling,Math.max(damage,service));
}
function npcWeaponMounts(e,includeDestroyed=false){
 if(e.plasmaFeed)return [];
 if(e.cityGun!=null||e.outerBattery!=null||e.plasmaBattery)return Array.from({length:defenseGunCount(e)},(_,i)=>sphereEmitterMount(e,i))
  .filter(m=>includeDestroyed||e.fittingHealth?.[m.key]!==0);
 if(armedDockSolar(e))return builtGateGunMounts(e,includeDestroyed);
 if(isGasRefinery(e)||e.rift5Docks)return rift5StationMounts(e,includeDestroyed);
 if(e.companyPlatform)return companyPlatformMounts(e,false,includeDestroyed);
 if(e.rockPlatform)return rockGunMounts.filter(m=>m.slot<defenseGunCount(e)&&(includeDestroyed||e.fittingHealth?.[m.key]!==0));
 if(cedarGunLayout(e))return cedarBatteryMounts(e,includeDestroyed);
 if(e.gunDeck)return deckGunMounts(e,includeDestroyed);
 if(e.foundryBattery)return Landmarks.foundryBattery().seats.map((seat,slot)=>({
  index:e.gunIndex,slot,key:'t'+slot,turret:true,label:(seat[1]>0?'Upper':'Keel')+' carriage '+(slot+1),
  // The exposed carriage drive has one tenth the armor of a complete yard gun.
  ...(e.perimeterGun?{spec:e.perimeterGun,hitPoints:e.perimeterGun.hitPoints/10}:{})
 })).filter(m=>includeDestroyed||e.fittingHealth?.[m.key]!==0);
 if(twinBatteryShip(e))return [0,1].map(slot=>({index:e.gunIndex,slot,key:'t'+slot,turret:true,label:slot?'Port battery':'Starboard battery'}));
 const hull=npcHullSpec(e),count=e.structure||e.capital?1:e.gunSlots===0?0:Math.max(1,Math.min(e.gunSlots??Infinity,hull?.mounts||1)),primary=U.guns[e.gunIndex||0]?e.gunIndex||0:0;
 const pool=localCombatGuns(e,hull);
 const seed=hash(e.loadoutName||e.name),indices=Array.from({length:count},(_,slot)=>e.gunLoadout?.[slot]??(slot===0||!pool.length?primary:pool[(seed+slot)%pool.length]));
 const mounts=indices.map((index,i)=>{
  const slot=e.escortFit?.role==='otto'&&i===2?4:i;
  return {index,slot,key:String(i),turret:false,label:'Gun '+(slot+1)};
 });
 const cache=regionalCombatProfile().turrets,limit=Math.min(e.fitClass??10,hull?.weaponClass||1,npcCombatTier(e));
 if(!cache.has(limit)){
  const available=i=>U.guns[i].turret&&!U.guns[i].missionLoot&&U.guns[i].tier<=limit;
  const local=regionalCombatProfile().guns.filter(available);
  cache.set(limit,local.length?local:U.guns.flatMap((g,i)=>available(i)?[i]:[]));
 }
 const turrets=cache.get(limit);
 const turretCount=e.turretLoadout?.length??Math.min(e.turretSlots??Infinity,hull?.turrets||0);
 if(!e.structure&&!e.capital&&(e.turretLoadout||turrets.length))for(let slot=0;slot<turretCount;slot++)mounts.push({index:e.turretLoadout?.[slot]??e.turretIndex??turrets[(seed+slot)%turrets.length],slot,key:'t'+slot,turret:true,label:'Turret '+(slot+1)});
 return includeDestroyed||!e.fittingHealth?mounts:mounts.filter(m=>e.fittingHealth[m.key]!==0);
}
// Surveyed loadouts identify the launcher separately from its magazine. The two
// racks stay on distinct sockets even when the opposite case is destroyed.
function npcLauncherMounts(e,includeDestroyed=false){
 if(e.escortFit)return sphereEscortLaunchers(e).filter(m=>includeDestroyed||e.fittingHealth?.[m.key]!==0);
 if(isGasRefinery(e)||e.rift5Docks||armedDockSolar(e))return [];
 if(e.companyPlatform)return companyPlatformMounts(e,true,includeDestroyed);
 if(e.cedarMissileBattery)return cedarMissileMounts.filter(m=>includeDestroyed||e.fittingHealth?.[m.key]!==0);
 const mounts=[];
 if(e.depotTube){
  if(includeDestroyed||e.fittingHealth?.depotTube!==0)mounts.push({key:'depotTube',index:depotTorpedoIndex,label:'Keel torpedo tube',launcher:true});
  return mounts;
 }
 if((e.lanternHeavy||e.larchFit?.ward)&&(includeDestroyed||e.fittingHealth?.torpedo!==0))mounts.push({key:'torpedo',index:depotTorpedoIndex,label:'Keel torpedo tube',launcher:true});
 if(e.launcherIndex==null&&e.disruptorIndex==null)return mounts;
 for(const [key,index,label] of [['launcher',e.launcherIndex,'Secondary launcher'],['disruptor',e.disruptorIndex,'Cruise disruptor']]){
  if(U.secondaries[index]&&(includeDestroyed||e.fittingHealth?.[key]!==0))mounts.push({key,index,label,launcher:true});
 }
 return mounts;
}
function npcLauncherRack(e,key){
 if(e.lanternHeavy||patrolDefenderFit(e))return lanternRack(e,key);
 if(e.escortFit)return sphereEscortRack(e,key);
 if(e.companyPlatform)return companyGunPose(e,companyMounts.find(m=>m.key===key));
 if(e.cedarMissileBattery)return cedarTurretPose(e,cedarMissileMounts.find(m=>m.key===key));
 if(key==='depotTube'||key==='torpedo')return starkillerRack(e);
 const side=key==='disruptor'&&U.secondaries[e.launcherIndex]?true:'starboard';
 const spec=U.secondaries[key==='disruptor'?e.disruptorIndex:e.launcherIndex];
 return portableRackFrame(e.model,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,side,.39,spec,.26,false,vesselHullMesh(e));
}
function npcFittingStrength(mount){
 if(mount.spec)return (mount.hitPoints??mount.spec.hitPoints)*.15;
 return mount.launcher?U.secondaries[mount.index].hitPoints*.15:fittingStrength(mount.index);
}
function npcFittingConditionScale(mount){
 return mount.spec||mount.launcher?npcFittingStrength(mount):gunConditionScale(mount.index);
}
function hasTargetableFittings(e){
 if(e.cityGun!=null||e.recoveryCapital&&cedarGunLayout(e))return true;
 if(e.tidalPursuit||e.companyPlatform||isGasRefinery(e)||e.rift5Docks||armedDockSolar(e))return true;
 if(e.rockPlatform||e.perimeterWatch||e.gunDeck)return true;
 return (e.kind==='enemy'||e.kind==='traffic'||e.kind==='escort'&&e.depotTube)&&isFlightVessel(e)&&
  !e.capital&&!e.prisonTransport&&!e.kesselHull&&!twinBatteryShip(e)&&!!npcHullSpec(e);
}
// Existing saves, salvage canisters and mission snapshots express a gun's
// wear in these units. A given fraction has the same meaning on any hull.
function gunConditionScale(index){
 return 12+4*U.guns[index].tier;
}
function fittingStrength(index){
 const hp=U.guns[index].hitPoints;
 return hp===undefined?gunConditionScale(index):hp*.15;
}
function pilotGunStrength(index){
 const hp=U.guns[index].hitPoints;
 return hp===undefined?gunConditionScale(index):pilotHullUnits(hp);
}
function ceilCaseReading(value){
 // Case conversion can turn an exact percentage or credit into the next float.
 const nearest=Math.round(value);
 return nearest>0&&Math.abs(value-nearest)<=16*Number.EPSILON*value?nearest:Math.ceil(value);
}
function caseAfterImpact(remaining,damage,capacity){
 // Converting a partially damaged case through save units can leave a few
 // ulps on an exact final shot. Zero ends the mount's firing and salvage.
 const after=remaining-damage;
 return Math.abs(after)<=capacity*1e-12?0:after;
}
function hitNpcFitting(e,mount,damage,point,playerCredit,attacker=playerCredit?'player':null,zone=false){
 // The Sundial's gun houses stand clear of her field.
 if(!mount||!zone&&e.shield>0&&!e.gunDeck||damage<=0)return damage;
 const condition=e.fittingHealth??={};
 const capacity=npcFittingStrength(mount),scale=npcFittingConditionScale(mount);
 const unit=capacity/scale,before=condition[mount.key]==null?capacity:condition[mount.key]*unit;
 if(before<=0)return damage;
 const generator=mount.key==='shield',externalCase=generator||mount.dispenser;
 let after=caseAfterImpact(before,damage,capacity);
 if(externalCase){
  const floor=storyFittingFloor(e,playerCredit)*capacity;
  after=Math.max(after,Math.min(before,floor));
  if(generator&&!after)e.shield=e.maxShield=0;
 }
 condition[mount.key]=Math.max(0,after)/unit;
 recordCombatDamage(e,attacker,before-Math.max(0,after));
 if(point)burst(point,'#ffb879',condition[mount.key]?4:12,19);
 if(!condition[mount.key]&&e.trackedGun===mount.key)delete e.trackedGun;
 if(!condition[mount.key]&&playerCredit)notify(e.name+' · '+mount.label+' destroyed');
 return externalCase?0:Math.max(0,-after);
}
function updateNpcEquipment(e,axis,dt,targetShip=null){
 if((!['enemy','traffic'].includes(e.kind)&&e.freightSlot===undefined&&e.depotFlight==null&&!e.prisonBatteries)||e.structure||e.capital)return;
 const basis=V.basis(e.yaw,e.pitch||0,e.roll||0),states=e.mountAim||(e.mountAim={});
 const mounts=npcWeaponMounts(e),error=.018/(1+npcCombatTier(e)*.19);
 for(const mount of mounts){
  // Returning a fixed mount to neutral only needs its local axes. Leave
  // surface fitting to the first sighting, contact or tracking request.
  const socket=axis||targetShip||mount.turret?npcSocket(e,mount,basis):null;
  let track=axis?localWeaponAxis(axis,socket.basis):[0,0,1];
  if(targetShip){
   const spec=U.guns[mount.index],anchor=socket.anchor;
   const point=spec.beam?targetShip.pos:intercept(targetShip,spec.projectileSpeed,anchor)||targetShip.pos;
   track=localWeaponAxis(V.unit(V.sub(point,anchor)),socket.basis);
   const phase=simTime*2.1+e.id+mount.slot*.37;
   if(!e.weaponBank?.company)track=V.unit([track[0]+Math.sin(phase)*error,track[1]+Math.sin(phase*.79)*error,track[2]]);
  }
  if(socket?.fixture){
   states[mount.key]=armoredTurretAim(socket.fixture,states[mount.key],track,dt,U.guns[mount.index].turnRate);continue;
  }
  const state=dampMountAim(states[mount.key]||{yaw:0,pitch:0},track,dt,mount.turret,mount.slot,Math.cos(Math.PI/5),U.guns[mount.index].turnRate);
  states[mount.key]=mount.turret?clearTurretBarrel(state,e.model,mount.slot,e.scale||pilotHullScale,e.prisonBatteries?Landmarks.prisonTransport():undefined,e.commandFit||patrolDefenderFit(e)?commandSeat(e,mount.key):e.lanternHeavy?lanternSeat(e,mount.key):undefined):state;
 }
}
function npcMountPose(e,mount,mounts,fallback){
 if(e.cityGun!=null||e.outerBattery!=null||e.plasmaBattery||e.perimeterWatch||e.gunDeck){
  const pose=defenseBatteryPose(e,mount.slot);
  // Stay on the same barrel's reinforcing band as the two tubes alternate.
  // A line from the pivot to the active muzzle can pass between the tubes.
  const targetPoint=e.gunDeck?mountToWorld([0,.16,.13],pose.breech,pose.aim,pose.size):e.perimeterWatch?mountToWorld([-.24,.19,1.38],pose.breech,pose.aim,pose.size):V.mix(pose.breech,pose.muzzle,.55);
  return {...pose,center:pose.breech,targetPoint,socketBasis:pose.b};
 }
 if(armedDockSolar(e))return builtGateGunPose(e,mount);
 if(isGasRefinery(e)||e.rift5Docks)return rift5StationGunPose(e,mount);
 if(e.companyPlatform)return companyGunPose(e,mount);
 if(e.rockPlatform)return rockGunPose(e,mount);
 if(mount.spec&&cedarGunLayout(e))return cedarGunPose(e,mount);
 const basis=V.basis(e.yaw,e.pitch||0,e.roll||0),socket=npcSocket(e,mount,basis),state=e.mountAim?.[mount.key];
 let axis=socket.fixture?worldWeaponAxis(state?.armoredSeat?state.axis:[0,0,1],socket.basis):state?worldWeaponAxis(state.axis,socket.basis):fallback||e.mountAxes?.[mount.key]||socket.basis[2];
 if(socket.shoe?.stop){
  // Name the rest bearing exactly. Turning it through a banked hull and
  // back leaves rounding error that would miss the casting's stored stop.
  const aim=fallback||e.mountAxes?.[mount.key];
  const local=state?.axis||(aim?localWeaponAxis(aim,socket.basis):[0,0,1]);
  axis=worldWeaponAxis(socket.shoe.stop(local),socket.basis);
 }
 const center=V.sub(socket.anchor,V.mul(axis,mountRecoil(e,mount.key)*(socket.shoe?.stop?.10:1)));
 return {shoe:socket.shoe,fixture:socket.fixture,anchor:socket.anchor,center,axis,muzzle:V.add(center,V.mul(axis,.72)),socketBasis:socket.basis};
}
// The first yard entry using a mesh is the base design. Repaints are
// selected only by an explicit catalogue index. Service craft never go on sale.
const shipyardModels=new Map();
Universe.ships.forEach((h,i)=>{if(!shipyardModels.has(h.model))shipyardModels.set(h.model,i)});
function shipyardIndex(model){return shipyardModels.get(model)??-1}
const serviceFrames=new Map();
function serviceFrame(mesh,name,spec){
 const model=Models.names.indexOf(mesh);
 if(model<0)throw Error('Missing service hull '+mesh);
 serviceFrames.set(model,{registry:mesh,model,name,...spec});
}
// A small independent salvage hold is separate from the industrial
// collectors on the field routes. Both have two forward mounts and one turret.
serviceFrame('CSV','Cargo salvage vehicle',{role:'Salvage ship',hull:360,shield:210,speed:88,turn:1.24,
 cargo:60,mounts:2,turrets:1,weaponClass:4,powerPlant:{capacity:1800,recharge:183}});
serviceFrame('Nomad Fighter','Choir interceptor',{...cityPatrolHull,hull:360,shield:0,speed:105,turn:1.8,cargo:800});
const transportFrame={role:'Freighter',hull:450,shield:190,speed:78,turn:.82,cargo:160,mounts:2,turrets:3,weaponClass:5,
 powerPlant:{capacity:2900,recharge:290}};
serviceFrame('Armored Transport','Armored transport',transportFrame);
serviceFrame('Transport','Freight transport',{...transportFrame,cargo:400,turn:.65});
for(const [mesh,cargo] of [['Train',1200],['Large Train',2400],['Two-pod Transport',2000],['Four-pod Transport',4000]])
 serviceFrame(mesh,mesh,{...transportFrame,cargo,speed:68,turn:.48});
function hullForModel(model){return U.ships[shipyardIndex(model)]||serviceFrames.get(model)}
function npcHullSpec(e){return e.npcHull||U.ships[e.hullIndex]||hullForModel(e.model)}
// Scripted batteries and patrols may specify just the installed equipment.
function npcFlightHull(e){
 const spec=npcHullSpec(e);
 return spec?.turn&&spec.speed?spec:hullForModel(e.model)||U.ships[e.hullIndex]||U.ships[0];
}
function npcWeaponHull(e){
 return e.structure||e.capital?null:npcHullSpec(e);
}
function npcWeaponRecharge(e){
 const hull=npcWeaponHull(e);
 return hull?reactorRechargePercent(hull):13+2*npcCombatTier(e);
}
// Weapon timers use elapsed simulation time, including time spent out of arc,
// in transit or away from combat. Idle ships need no weapon state.
function npcWeaponBank(e){
 return e.weaponBank??={time:0,ready:{},energy:100,recharge:npcWeaponRecharge(e),first:0};
}
function advanceNpcWeapons(e,dt){
 advanceCompanyFighterGuns(e,dt);
 if(e.escortFit){npcWeaponBank(e);advanceSphereEscortGuns(e,dt)}
 if(e.rackFeed>0)e.rackFeed=Math.max(0,e.rackFeed-dt);
 if(e.frontierSlot!=null)updateSphereInterceptor(e,dt);
 const bank=e.weaponBank;if(!bank)return;
 bank.time+=dt;
 bank.recharge=npcWeaponRecharge(e);
 bank.energy=Math.min(100,bank.energy+dt*bank.recharge);
}
// Pike's wing and Shear often converge on a single target. Check the actual
// muzzle line in each friend's moving frame, only as far as the target.
// A ship turning into a round after launch still takes normal crossfire.
function bellEscortBlocked(e,victim,origin,axis,speed,limit){
 const shear=sundialDefender(e)&&victim?.expeditionFoe;
 if(!shear&&(!e.bellRole?.startsWith('pike')||!victim?.bellFoe))return false;
 const mark=(speed&&intercept(victim,speed,origin))||victim.pos;
 const reach=Math.min(limit,dist(origin,mark)),time=speed?reach/speed:0;
 const travel=V.mul(axis,reach);
 const relative=ship=>time&&ship.vel?V.sub(travel,V.mul(ship.vel,time)):travel;
 if(pilotShotContact(origin,V.add(origin,relative(flight))))return true;
 for(const ally of world){
  if((shear?!sundialDefender(ally):!ally.bellRole||ally.bellFoe)||ally===e||ally.dead||ally.docked)continue;
  const path=relative(ally),length=V.len(path);
  if(length>1e-8&&weaponRayContact(origin,V.mul(path,1/length),ally,length))return true;
 }
 return false;
}
function fireNpcGuns(e,axis,victim,turretsOnly=false,aimPoint=null,dt=0,companyOffset=null){
 if(e.dead||e.docked||e.cruise||e.cruiseCharge>0)return 0;
 const bank=npcWeaponBank(e);
 const hull=npcWeaponHull(e),mounts=npcWeaponMounts(e,true),basis=V.basis(e.yaw,e.pitch||0,e.roll||0);
 let fired=0,firstWeapon,waiting=null;
 for(let n=0;n<mounts.length;n++){
  const slot=(bank.first+n)%mounts.length,mount=mounts[slot],spec=U.guns[mount.index],ready=bank.ready[mount.key];
  if(e.escortFit&&(!e.escortFit.guns?.[mount.key]?.ready||!aimPoint||dist(e.pos,aimPoint)>=spec.range*e.escortFit.rangeFactor))continue;
  if(e.fittingHealth?.[mount.key]===0||ready>bank.time+1e-8)continue;
  if(!mount.turret&&(turretsOnly||!e.structure&&!e.capital&&V.dot(basis[2],axis)<Math.cos(Math.PI/5)))continue;
  const pose=npcMountPose(e,mount,mounts,axis),origin=pose.muzzle;
  let shotAxis=pose.axis;
  if(companyOffset){
   shotAxis=companyFighterShotAxis(e,mount,pose,victim||flight,companyOffset);if(!shotAxis)continue;
  }else if(sphereInterceptor(e)||e.frontierSlot!=null){
   if(!aimPoint||!bank.guard?.slots[slot]?.ready)continue;
   const direction=V.unit(V.sub(aimPoint,origin));
   if(V.dot(shotAxis,direction)<Math.cos(Math.PI/60))continue;
   shotAxis=direction;
  }else if(aimPoint&&dist(origin,aimPoint)>spec.range)continue;
  if(mount.turret&&!e.capital){
   const mesh=e.prisonBatteries?Landmarks.prisonTransport():shipMesh(e.model);
   const targetShip=victim||(aimPoint===flight.pos?flight:null);
   const point=pose.fixture&&targetShip&&!spec.beam?(intercept(targetShip,spec.projectileSpeed,pose.anchor)||aimPoint):aimPoint;
   const direction=pose.fixture&&point?V.unit(V.sub(point,pose.anchor)):axis;
   if(pose.fixture){
    const local=localWeaponAxis(direction,pose.socketBasis),aim=e.mountAim?.[mount.key];
    if(!armoredArcAllows(pose.fixture,local))continue;
    const error=Math.PI/60;
    if(Math.abs(normAngle(Math.atan2(local[0],local[2])-(aim?.armoredSeat?aim.yaw:0)))>=error||
       Math.abs(Math.asin(clamp(local[1],-1,1))-(aim?.armoredSeat?aim.pitch:0))>=error)continue;
   }else if(!weaponArcAllows(axis,true,mount.slot,pose.socketBasis))continue;
   const seat=e.commandFit||patrolDefenderFit(e)?commandSeat(e,mount.key):e.lanternHeavy?lanternSeat(e,mount.key):pose.fixture||undefined;
   if(turretHullMask(e.model,mount.slot,e.scale||pilotHullScale,localWeaponAxis(shotAxis,basis),Infinity,mesh,seat)||turretHullMask(e.model,mount.slot,e.scale||pilotHullScale,localWeaponAxis(direction,basis),Infinity,mesh,seat))continue;
  }
  if((e.freightSlot!==undefined||e.prisonBatteries||e.depotFlight!=null)&&victim){
   const interceptPoint=intercept(victim,spec.projectileSpeed,origin)||victim.pos;
   const travel=V.sub(interceptPoint,origin);
   if(V.dot(shotAxis,V.unit(travel))<.997)continue;
   const blocked=projectileImpact({who:'enemy',source:e.id},origin,V.add(origin,V.mul(shotAxis,V.len(travel))));
   if(blocked?.player||(blocked?.entity&&blocked.entity!==victim&&!isHostile(blocked.entity))){
    bank.ready[mount.key]=bank.time+.12;continue;
   }
  }
  if(bellEscortBlocked(e,victim,origin,shotAxis,spec.beam?0:spec.projectileSpeed,spec.range)){
   bank.ready[mount.key]=bank.time+.12;continue;
  }
  const draw=gunPowerPercent(spec,hull);
  if(bank.energy+1e-8<draw){waiting??=slot;continue}
  // Keep a fractional tick of cadence during continuous fire. Never bank
  // missed shots while a mount is masked, unpowered or out of range.
  const lastDeadline=ready!==undefined&&ready>bank.time-dt-1e-8?ready:bank.time;
  bank.ready[mount.key]=lastDeadline+1/spec.rate;
  bank.energy=Math.max(0,bank.energy-draw);
  const damage=npcSalvoDamage(e,spec,mounts.length);
  markMountFired(e,mount.key);e.mountAxes=e.mountAxes||{};e.mountAxes[mount.key]=shotAxis.slice();
  const shot={who:'enemy',ttl:spec.range/spec.projectileSpeed,radius:1.6,damage,shieldDamage:damage*(spec.shieldDamage||spec.damage)/spec.damage,col:spec.color,weaponKind:spec.kind,victim:victim?.id,source:e.id,weaponIndex:mount.index,mount:mount.key};
  if(e.lanternHeavy){shot.lanternHeavyRound=e.outlawRole;shot.lanternHeavyTarget=lanternTargetRole(victim||flight)}
  else if(companyOffset)shot.companyRound=e.weaponBank.company.target;
  if(e.escortFit){shot.escortRound=e.escortFit.role;shot.escortTarget=victim?.expeditionRole}
  if(sphereInterceptor(e)){shot.emitterRole=e.expeditionRole;shot.emitterTarget=victim?.expeditionRole||'pilot'}
  if(e.frontierSlot!=null)shot.frontierGunSlot=e.frontierSlot;
  if(e.raidPilot&&e.outlawRole==='wing0')shot.lanternRaidLeader=true;
  if(spec.beam){const end=V.add(origin,V.mul(shotAxis,spec.range)),hit=projectileImpact(shot,origin,end);beamShots.push({from:origin,to:hit?.point||end,born:simTime,life:spec.beamLife||.18,color:spec.color,width:spec.beamWidth||.3,split:spec.splitBeam?equipmentAimBasis(shotAxis,basis,mount.turret&&mount.slot%2===1)[0]:null,source:e.id,mount:mount.key});if(hit)applyProjectileImpact(shot,hit);}
  else launchBolt(origin,V.mul(shotAxis,spec.projectileSpeed),shot);
  firstWeapon??=spec;fired++;
 }
 if(waiting!==null)bank.first=waiting;
 if(fired&&dist(e.pos,flight.pos)<2000)soundAt('laser',e.pos,{kind:weaponSound(firstWeapon)});
 return fired;
}

function fireCombatSalvo(e,aimPoint,victim,dt){
 if(e.escortFit){fireSphereEscortGuns(e,victim,dt);return}
 if(sphereInterceptor(e)||e.frontierSlot!=null){fireSphereInterceptor(e,victim||flight,dt);return}
 const company=e.weaponBank?.company;
 if(company){
  fireCompanyFighter(e,victim||flight,dt);
  if(e.lanternHeavy||e.commandFit||patrolDefenderFit(e)||!(e.missileStock>0||e.disruptorStock>0&&!victim&&(flight.charge>0||flight.cruise)))return;
 }
 if(e.fire>0)return;
 const vec=V.sub(aimPoint,e.pos),range=V.len(vec),axis=V.unit(vec),tier=npcCombatTier(e),bank=e.weaponBank;
 if(e.foundryPass!==undefined){fireFoundryBurst(e,axis,aimPoint,victim,dt);return}
 const patrol=!p.mission&&!e.mission&&!e.capital&&!e.structure;
 const pause=()=>(loneRaider(e)?.9:patrol?1.4:e.structure?2.3:2.25-.08*tier)+Math.random()*.65;
 if(bank?.triggerUntil!==undefined&&bank.time>=bank.triggerUntil){
  delete bank.triggerUntil;e.fire=pause();return;
 }
 const starting=bank?.triggerUntil===undefined;
 const fittedDisruptor=U.secondaries[e.disruptorIndex];
 const disrupt=e.fittingHealth?.disruptor!==0&&starting&&!victim&&!e.structure&&!e.capital&&range<=(fittedDisruptor?secondaryLockRange(fittedDisruptor):1200)&&(flight.cruise||flight.charge>0)&&(e.disruptorStock??3)>0;
 const missile=disrupt||!e.lanternHeavy&&e.fittingHealth?.launcher!==0&&starting&&!e.structure&&victim?.kind!=='lane'&&range<560&&(e.missileStock??1)>0&&Math.random()<.10;
 if(missile){
  const index=disrupt?e.disruptorIndex:e.launcherIndex,launcher=U.secondaries[index];
  const surveyed=launcher?.muzzle!==undefined,fitted=launcher&&(surveyed||e.siltRole||e.shelfRole||e.walkerPacket||e.claimEscort||e.saffronPatrol),speed=fitted&&!surveyed?secondarySpeed(launcher):disrupt?700:190;
  const damage=fitted?launcher.damage:disrupt?2:launcher?.damage??12+tier*1.8;
  let origin=e.pos,heading=axis;
  if(launcher){
   const rack=npcLauncherRack(e,disrupt?'disruptor':'launcher');
   if(V.dot(rack.basis[2],axis)<Math.max(.65,surveyed?secondarySeekerCos(launcher):0))return;
   origin=rack.pos;heading=rack.basis[2];
  }
  const flown=surveyed?missileFlight(launcher,heading,e.vel):{vel:V.mul(heading,speed),speed,ttl:fitted?Math.max(6.5,secondaryLockRange(launcher)/speed+.25):4};
  // Limit the launch check to the first second at initial speed. Beyond
  // that a turning seeker is poorly described by a straight muzzle line.
  if(bellEscortBlocked(e,victim,origin,surveyed?V.unit(flown.vel):heading,flown.speed,Math.min(120,flown.speed))){
   e.fire=.12;return;
  }
  if(disrupt)e.disruptorStock=(e.disruptorStock??3)-1;
  else if(launcher){e.missileStock--;e.rackFeed=1.4}
  launchBolt(origin,flown.vel,{who:'enemy',...(fitted?{missileModel:true,missileIndex:index,roundScale:.26}:{}),radius:3,...flown,disrupt,damage,shieldDamage:launcher?.shieldDamage,missileKind:disrupt?'disruptor':launcher?.kind||'missile',col:'#ef9355',weaponKind:launcher?.kind==='emp'?'emp':'explosive',lanternRaidLeader:e.raidPilot&&e.outlawRole==='wing0',track:disrupt&&!surveyed?2.6:launcher?.tracking??.8,victim:victim?.id,source:e.id});
  soundAt('missile',e.pos,{kind:disrupt?'disruptor':launcher?.kind||'missile'});
  if(!victim)callIncomingMissile();
  e.fire=pause();return;
 }
 if(company){e.fire=.12;return}
 const fired=fireNpcGuns(e,axis,victim,false,aimPoint,dt);
 if(!starting)return;
 if(!fired){e.fire=.12;return}
 if(e.structure||e.capital){e.fire=pause();return}
 e.weaponBank.triggerUntil=e.weaponBank.time+(patrol?.75+tier*.08:tier>=5?.55:.30);
}
function defendNpcRetreat(e,dt){
 const target=e.asterRetreatBearing?asterRetreatThreat(e):flight;
 const axis=target?V.unit(V.sub(target.pos,e.pos)):null;
 updateNpcEquipment(e,axis,dt,target);
 e.fire=Math.max(0,(e.fire??1)-dt);
 if(e.fire>0||e.cruise||e.cruiseCharge>0||!target||target===flight&&!isHostile(e))return;
 if(fireNpcGuns(e,axis,target===flight?null:target,true,target.pos,dt))e.fire=2.5;
}
