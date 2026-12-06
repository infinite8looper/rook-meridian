/* Staging helpers for play-driver scenarios. Each takes the `play` object and
   runs page-side source through play.stage(). They ARRANGE a scene with the
   game's own functions (arrive, makeEnemy, add + prepareNpc, refitBank,
   refitTurret, repairSupplyCanister); the play itself must then be driven by
   real input. Nothing here presses a key or advances the simulation. */

/** [{name, display, house, links, ports}] for every star system. `name` is the id the game functions take. */
export const listSystems=play=>play.stage(()=>systems.map(s=>({name:s.name,display:DisplayNames.text(s.name),house:s.house,links:s.links,ports:(s.ports||[]).length})));

/** [{id, name, role, weaponClass, mounts, turrets, hull, shield, speed, turn, cargo}] for every player hull. */
export const listHulls=play=>play.stage(()=>U.ships.map((s,id)=>({id,name:s.name,role:s.role,weaponClass:s.weaponClass,mounts:s.mounts,turrets:s.turrets||0,hull:s.hull,shield:s.shield,speed:s.speed,turn:s.turn,cargo:s.cargo})));

/** [{id, name, kind, tier, turret, damage, range, rate}] for every gun. */
export const listGuns=play=>play.stage(()=>U.guns.map((g,id)=>({id,name:g.name,kind:g.kind,tier:g.tier,turret:!!g.turret,damage:g.damage,shieldDamage:g.shieldDamage,range:g.range,rate:g.rate})));

/** {secondaries:[{id,name,kind}], mine:[ids], countermeasure:[ids], thruster:[ids]} */
export const listOrdnance=play=>play.stage(()=>({secondaries:U.secondaries.map((s,id)=>({id,name:s.name,kind:s.kind,damage:s.damage})),mine:Hardware.mine.map(o=>o.id),countermeasure:Hardware.countermeasure.map(o=>o.id),thruster:Hardware.thruster.map(o=>o.id)}));

/** Local faction facts: the system's lawful faction, its rival, and the player's standing with each. */
export const localFactions=play=>play.stage(()=>({system:p.system,faction:localProfile.faction,rival:localProfile.rival,standing:{[localProfile.faction]:factionStanding(localProfile.faction),[localProfile.rival]:factionStanding(localProfile.rival)},hostileByDefault:[...initialHostileFactions]}));

/** Jump to a system with the game's own arrival function (rebuilds the local world, stays in flight). */
export const gotoSystem=(play,name)=>play.stage(name=>{
 if(!systemByName(name))throw Error('Unknown system '+name+'. See listSystems().');
 arrive(name);return {system:p.system,mode,contacts:world.length,pos:flight.pos.map(Math.round)};
},name);

/** Put the player somewhere. pos is absolute [x,y,z]; yaw/pitch in radians; speed in m/s along the nose; throttle 0..1.
    Omitted fields are left alone. Cancels autopilot and cruise so manual input has authority. */
export const placePlayer=(play,spot={})=>play.stage(spot=>{
 const f=flight;
 if(spot.pos)f.pos=spot.pos.slice();
 if(spot.yaw!=null)f.yaw=spot.yaw;if(spot.pitch!=null)f.pitch=spot.pitch;if(spot.yaw!=null||spot.pitch!=null){f.roll=0;f.direction=V.basis(f.yaw,f.pitch)}
 if(spot.throttle!=null)f.throttle=spot.throttle;
 if(spot.speed!=null){f.vel=V.mul(V.basis(f.yaw,f.pitch)[2],spot.speed);f.speed=spot.speed}
 f.auto=null;f.autoMode=null;f.cruise=false;f.charge=0;f.engineKill=false;f.cam=null;
 return {pos:f.pos.map(Math.round),yaw:f.yaw,pitch:f.pitch,throttle:f.throttle};
},spot);

/** Remove ships (enemy, traffic, escort) and loose shots within `radius` of the player, for a quiet arena.
    Stations, planets, rocks and lanes stay. Returns the number removed. */
export const clearShips=(play,radius=4000)=>play.stage(radius=>{
 const before=world.length;
 world=world.filter(e=>!(['enemy','traffic','escort','mine','decoy','salvage'].includes(e.kind)&&dist(e.pos,flight.pos)<radius));bolts=[];
 if(!getE(focusId))focusId=null;
 return before-world.length;
},radius);

/** Set the player's standing with a faction (-100..100; <= -40 is hostile). */
export const setStanding=(play,faction,value)=>play.stage((faction,value)=>{p.rep[faction]=value;return factionStanding(faction)},faction,value);

// __playShip(e) is installed by the driver: {id, kind, name, display, faction, standing, hostile, friendly, hull, shield, model, dist, pos}.

/** Spawn one NPC ship relative to the player's nose.
    stance  'hostile' (default): makeEnemy(), the game's own raider factory. Faction defaults to the system rival.
            'neutral' | 'friendly': add('traffic') + prepareNpc(), as the faction tests do, with standing 0 / +60.
    faction optional faction name; for a hostile ship the standing is forced to -60 so it stays hostile.
    ahead/side/up  metres from the player along the nose, right and up (default 400, 0, 0).
    model   optional hull model index; hull/shield optional overrides; target:true selects it.
    passive:true keeps it from opening fire for 1e6 s (target practice).
    Returns {id, kind, name, faction, standing, hostile, friendly, hull, shield, dist}. */
export const spawnShip=(play,options={})=>play.stage(o=>{
 const stance=o.stance||'hostile',pos=forwardPoint(o.ahead??400,o.side||0,o.up||0);let e;
 if(stance==='hostile'){
  e=makeEnemy(pos,false,o.index||0,o.model!=null?{model:o.model}:null);
  if(o.faction){e.faction=o.faction;e.name=o.name||o.faction+' interceptor'}
  if(factionStanding(e.faction)>-40)p.rep[e.faction]=-60;
 }else if(stance==='neutral'||stance==='friendly'){
  const faction=o.faction||localProfile.faction;
  e=add('traffic',o.name||faction+' patrol',pos,{faction,r:8,scale:2.7,pace:30,model:o.model??5,yaw:flight.yaw+Math.PI});e.home=e.pos.slice();
  prepareNpc(e);p.rep[faction]=stance==='friendly'?60:0;
 }else throw Error('stance must be hostile, neutral or friendly');
 if(o.name)e.name=o.name;
 if(stance==='hostile')e.yaw=Math.atan2(flight.pos[0]-e.pos[0],flight.pos[2]-e.pos[2]);
 if(o.hull!=null)e.health=e.maxHealth=o.hull;if(o.shield!=null)e.shield=o.shield;
 if(o.passive)e.fire=1e6;
 if(o.target)focusId=e.id;
 return __playShip(e);
},options);

/** Nearest live ship matching {stance:'hostile'|'friendly'|'neutral', faction, kind, maxDist}; null when none. */
export const findShip=(play,query={})=>play.stage(q=>{
 const list=world.filter(e=>['enemy','traffic','escort'].includes(e.kind)&&!e.dead&&!e.docked&&(!q.kind||e.kind===q.kind)&&(!q.faction||e.faction===q.faction)&&dist(e.pos,flight.pos)<(q.maxDist||1e9)
  &&(!q.stance||(q.stance==='hostile'?isHostile(e):q.stance==='friendly'?isFriendly(e)&&factionStanding(e.faction)>=40:!isHostile(e))));
 const e=nearest(list);if(e&&q.target)focusId=e.id;return e?__playShip(e):null;
},query);

/** Every live ship within maxDist, nearest first. */
export const listShips=(play,maxDist=6000)=>play.stage(maxDist=>{
 return world.filter(e=>['enemy','traffic','escort'].includes(e.kind)&&!e.dead&&!e.docked&&dist(e.pos,flight.pos)<maxDist).sort((a,b)=>dist(a.pos,flight.pos)-dist(b.pos,flight.pos)).map(__playShip);
},maxDist);

/** Select a contact by id (what T / R / a left click do). */
export const setTarget=(play,id)=>play.stage(id=>{focusId=id;return !!target()},id);

/** Put the player in a hull (id or name from listHulls). Applies the same state changes as the dealer's
    purchaseShip() without the price or market checks, then optionally fits guns:
    gun     gun id, or 'best' for the highest-tier non-turret gun the hull accepts; fills every forward mount
    turret  gun id, or 'best'; fills every turret mount (hulls with turrets only)
    Returns {ship, mounts:[gun names], turrets:[gun names], hull, shield}. */
export const giveShip=(play,hull,fit={})=>play.stage((hull,fit)=>{
 const id=typeof hull==='number'?hull:U.ships.findIndex(s=>s.name===hull);const s=U.ships[id];
 if(!s)throw Error('Unknown hull '+hull+'. See listHulls().');
 p.ship=id;p.shipyardFittings=true;p.weaponStandby={};delete p.discountedHull;
 p.turretMounts=(p.turretMounts||[]).filter(i=>U.guns[i]?.turret&&U.guns[i].tier<=s.weaponClass).slice(0,s.turrets||0);
 p.mounts=(p.mounts||[p.gun]).filter(i=>U.guns[i]&&U.guns[i].tier<=s.weaponClass).slice(0,s.mounts);
 if(!p.mounts.length){p.mounts=[0];p.gunStock=p.gunStock||{};p.gunStock[0]=Math.max(1,p.gunStock[0]||0);if(!p.gunOwned.includes(0))p.gunOwned.push(0)}
 p.gun=p.mounts[0];
 const pick=(want,turret)=>{
  if(want==null)return null;
  if(want!=='best'){if(!U.guns[want]||!!U.guns[want].turret!==turret||U.guns[want].tier>s.weaponClass)throw Error('Gun '+want+' does not fit '+(turret?'a turret':'a forward mount')+' on '+s.name);return want}
  let best=-1;U.guns.forEach((g,i)=>{if(!!g.turret===turret&&g.tier<=s.weaponClass&&(best<0||g.tier>U.guns[best].tier))best=i});return best<0?null:best;
 };
 const stock=(index,count)=>{const have=inventoryCounts();have[index]=Math.max(have[index]||0,count);if(!p.gunOwned.includes(index))p.gunOwned.push(index)};
 const gun=pick(fit.gun,false),turret=s.turrets?pick(fit.turret,true):null;
 if(gun!=null){stock(gun,s.mounts);for(let slot=0;slot<s.mounts;slot++)if(!refitBank(gun,slot))throw Error('refitBank refused gun '+gun+' in slot '+slot)}
 if(turret!=null){stock(turret,s.turrets);p.turretMounts=[];for(let slot=0;slot<s.turrets;slot++)if(!refitTurret(turret))throw Error('refitTurret refused gun '+turret)}
 p.hull=maxHull();p.projectorIntegrity=1;p.shield=maxShield();p.shieldRecovery=0;flight.energy=100;flight.gunTimers=[];
 if(mode==='flight'){if(flight.view==='turret'&&!s.turrets)flight.view=prefs.pilotView;flight.cam=null;showHUD()}
 return {ship:s.name,mounts:(p.mounts||[]).map(i=>U.guns[i]?.name),turrets:(p.turretMounts||[]).map(i=>U.guns[i]?.name),hull:p.hull,shield:p.shield};
},hull,fit);

/** Stock expendables. Any of {missiles, mines, cm, bots, bats} as counts;
    secondary: launcher id from listOrdnance(); mine / countermeasure / thruster: hardware id. */
export const giveAmmo=(play,stock={})=>play.stage(stock=>{
 for(const k of ['missiles','mines','cm','bots','bats'])if(stock[k]!=null)p[k]=stock[k];
 if(stock.secondary!=null){if(!U.secondaries[stock.secondary])throw Error('Unknown launcher '+stock.secondary);p.secondary=stock.secondary;p.launcherOwned??=[];if(!p.launcherOwned.includes(stock.secondary))p.launcherOwned.push(stock.secondary)}
 for(const type of ['mine','countermeasure','thruster'])if(stock[type]!=null){
  if(!Hardware[type].some(o=>o.id===stock[type]))throw Error('Unknown '+type+' '+stock[type]);
  p.hardware[type]=stock[type];p.hardwareOwned??={};p.hardwareOwned[type]??=[];if(!p.hardwareOwned[type].includes(stock[type]))p.hardwareOwned[type].push(stock[type]);
  if(hardwareSpec(type).id!==stock[type])throw Error(stock[type]+' does not fit '+ship().name);
 }
 flight.missileCD=0;
 return {missiles:p.missiles,mines:p.mines,cm:p.cm,bots:p.bots,bats:p.bats,secondary:U.secondaries[p.secondary]?.name??null,mine:hardwareSpec('mine').id,countermeasure:hardwareSpec('countermeasure').id,thruster:hardwareSpec('thruster').id};
},stock);

/** Set the player's condition as fractions of the maximum: {hull:0..1, shield:0..1, energy:0..1}. */
export const setCondition=(play,state={})=>play.stage(state=>{
 if(state.hull!=null)p.hull=Math.max(1,maxHull()*state.hull);
 if(state.shield!=null){p.shield=maxShield()*state.shield;p.shieldRecovery=0}
 if(state.energy!=null)flight.energy=100*state.energy;
 return {hull:p.hull,maxHull:maxHull(),shield:p.shield,maxShield:maxShield(),energy:flight.energy};
},state);

/** Float a repair-supply canister (kind 'bots' or 'bats') ahead of the player for tractor checks,
    using the game's repairSupplyCanister(). Returns {id, name, dist}. */
export const spawnLoot=(play,options={})=>play.stage(o=>{
 const e=repairSupplyCanister(o.kind||'bots',o.count||1,forwardPoint(o.ahead??120,o.side||0,o.up||0));
 if(!e)throw Error('repairSupplyCanister refused '+JSON.stringify(o));
 if(o.target)focusId=e.id;
 return {id:e.id,kind:e.kind,name:e.name,dist:Math.round(dist(e.pos,flight.pos))};
},options);

/** Park one hostile raider as a target that stays where it is put. makeEnemy() builds it; its position and
    velocity are then pinned so the AI's pursuit course is discarded and there is no lead to solve. Any earlier
    parked target is removed. at: absolute [x,y,z], or ahead/side/up metres from the player's nose.
    passive:true (default) keeps it from firing; passive:false leaves its guns live. hull/shield set its health.
    Returns {id, name, faction, pos}. */
export const parkTarget=(play,options={})=>play.stage(o=>{
 world=world.filter(e=>!e.playTarget);
 const e=makeEnemy(o.at||forwardPoint(o.ahead??260,o.side||0,o.up||0),false,0,o.model!=null?{model:o.model}:null);e.playTarget=true;
 if(o.passive!==false)e.fire=1e6;
 e.health=e.maxHealth=o.hull??4000;e.shield=o.shield??600;if(o.shield!=null)e.maxShield=Math.max(e.maxShield||0,o.shield);
 if(factionStanding(e.faction)>-40)p.rep[e.faction]=-60;
 const anchor=e.pos.slice();
 Object.defineProperty(e,'pos',{get:()=>anchor.slice(),set(){},enumerable:true,configurable:true});
 Object.defineProperty(e,'vel',{get:()=>[0,0,0],set(){},enumerable:true,configurable:true});
 if(o.target!==false)focusId=e.id;
 return {id:e.id,name:e.name,faction:e.faction,pos:anchor.map(Math.round)};
},options);

/** Screen position (CSS pixels) of a contact, or of the selected target, for pointing the real cursor at it.
    Returns {x, y, z, onScreen}; z <= 0 means behind the camera. */
export const screenOf=(play,id=null)=>play.stage(id=>{
 const e=id==null?target():getE(id);if(!e)return null;
 const q=renderer.project(e.pos),box=overlay.getBoundingClientRect();
 return {x:Math.round(box.left+q.x*box.width),y:Math.round(box.top+q.y*box.height),z:q.z,onScreen:q.z>0&&q.x>0&&q.x<1&&q.y>0&&q.y<1};
},id);
