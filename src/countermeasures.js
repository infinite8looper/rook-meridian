'use strict';
// The three workshop dispensers and the scripted Ashby pursuit retain their own lures.
const npcLureChance=.7;
function countermeasureThreat(b,owner){return b.age<b.ttl&&b.track>0&&!b.decoy&&(owner?(b.who==='player'?b.lock===owner.id:b.victim===owner.id):b.who==='enemy')}
function flareShooterMatches(b,e){
 return e.ownerEntity?b.source===e.ownerEntity.id:b.who==='player';
}
// The same-owner collision group lasts two seconds even though a flare can
// never divert its own shooter's guidance. Check both clocks along the sweep.
function retailFlareImpact(b,e,from,to,pilotFraction,travel){
 const duration=travel>0&&pilotFraction>0?travel/pilotFraction:0,start=simTime-duration;
 const after=flareShooterMatches(b,e)?e.safeUntil:e.ejectedAt,until=e.ejectedAt+e.flareSpec.lifetime;
 if(start+travel<after||start>=until)return null;
 const first=travel?clamp((after-start)/travel,0,1):0,last=travel?clamp((until-start)/travel,0,1):1;
 if(last<first)return null;
 const previous=vesselStepOrigins?.get(e)||e.pos;
 const movingUntil=Math.min(simTime,until),movingFrom=Math.max(start,e.ejectedAt);
 const relative=fraction=>{
  const moved=movingUntil>movingFrom?clamp((start+travel*fraction-movingFrom)/(movingUntil-movingFrom),0,1):1;
  return V.sub(V.mix(from,to,fraction),V.mix(previous,e.pos,moved));
 };
 const fuse=guidedWarhead(b)?.fuse||0;
 const contact=guidedSphereFraction(relative(first),relative(last),[0,0,0],e.r+fuse);
 if(contact===null)return null;
 const fraction=first+(last-first)*contact;
 return {entity:e,fraction,point:V.mix(from,to,fraction),proximity:fuse>0};
}
function divertRetailMissiles(flare){
 const spec=flare.flareSpec;
 let candidates=0;
 for(const b of bolts){
  const turn=guidedWarhead(b)?.tracking||b.track;
  if(b.age>=b.ttl||!turn||dist(b.pos,flare.pos)>spec.radius)continue;
  if(++candidates>30)break;
  if(flareShooterMatches(b,flare))continue;
  // Retail maps the 15-bit rand() to integers 0–99 and includes the threshold.
  const roll=Math.floor(Math.floor(Math.random()*32768)*100/32768);
  if(roll>Math.round(spec.chance*100))continue;
  b.track=turn;b.decoy=flare.id;
 }
}
function attractMissiles(decoy){
 for(const b of bolts){
  if(!countermeasureThreat(b,decoy.ownerEntity)||dist(b.pos,decoy.pos)>decoy.coverage)continue;
  if(decoy.tested){
   if(decoy.tested.has(b))continue;
   decoy.tested.add(b);if(Math.random()>=decoy.chance)continue;
  }
  b.decoy=decoy.id;
 }
}
function deployCountermeasure(owner,spec=Hardware.countermeasure[0],rack=null){
 const position=owner?owner.pos:flight.pos,basis=owner?V.basis(owner.yaw,owner.pitch,owner.roll):flight.direction,axis=basis[2],velocity=(owner?owner.vel:flight.vel)||[0,0,0];
 const pos=rack?rack.outlet:V.add(position,V.mul(axis,-12)),aft=rack?rack.aft:V.mul(axis,-1);
 const vel=spec.cartridge?V.add(velocity,V.mul(aft,spec.ejection)):V.add(V.mul(velocity,.4),V.mul(aft,35));
 const decoy=add('decoy',spec.cartridge||'Countermeasure',pos,{ownerEntity:owner,flareSpec:spec.cartridge?spec:null,vel,life:spec.lifetime||4,coverage:spec.radius,r:4,chance:spec.chance,ejectedAt:simTime,safeUntil:simTime+(spec.ownerSafe||0),tested:!spec.cartridge&&spec.chance?new WeakSet():null});
 if(spec.cartridge)divertRetailMissiles(decoy);else attractMissiles(decoy);
 burst(decoy.pos,'#dcf9ff',12,35);return decoy;
}
function fittedFlareSnapshot(e){
 return {id:e.id,type:e.flareSpec.id,pos:e.pos.slice(),vel:e.vel.slice(),life:e.life,age:simTime-e.ejectedAt,safe:Math.max(0,e.safeUntil-simTime)};
}
function restoreFittedFlare(f,owner){
 const spec=Hardware.countermeasure.find(h=>h.id===f.type);if(!spec)return;
 return add('decoy',spec.cartridge,f.pos.slice(),{ownerEntity:owner,savedFlareId:f.id,flareSpec:spec,vel:f.vel.slice(),life:f.life,
  coverage:spec.radius,r:4,chance:spec.chance,ejectedAt:simTime-f.age,safeUntil:simTime+f.safe});
}
function updateCountermeasure(e,dt){
 const duration=Math.min(dt,Math.max(0,e.life));
 e.life-=dt;
 const drag=e.flareSpec?.drag||0,glide=drag?-Math.expm1(-drag*duration)/drag:duration;
 e.pos=V.add(e.pos,V.mul(e.vel,glide));if(drag)e.vel=V.mul(e.vel,Math.exp(-drag*duration));
 if(e.life<=0){e.dead=true;e.expired=true}else if(!e.flareSpec)attractMissiles(e);
}
function updateNpcCountermeasures(e,dt,chance=npcLureChance,sphereEscort=false){
 if(e.escortFit&&!sphereEscort)return;
 if(!['enemy','traffic','escort'].includes(e.kind)||e.dead||e.structure||e.capital)return;
 e.cmStock??=3;e.cmCooldown=Math.max(0,(e.cmCooldown||0)-dt);
 if(!e.cmStock||e.cmCooldown||e.fittingHealth?.countermeasure===0)return;
 const scripted=chance===1,spec=scripted?{...Hardware.countermeasure[0],chance}:Hardware.countermeasure.find(x=>x.id===(sphereEscort?'whitecap':'spangle'));
 const incoming=bolts.some(b=>{
  if(!countermeasureThreat(b,e))return false;
  const gap=dist(b.pos,e.pos);
  return scripted?gap<250:gap<spec.aiRange&&gap<=Math.min(environmentAt(e.pos).sensorRange,environmentAt(b.pos).sensorRange);
 });
 if(!incoming)return;
 if(!scripted){
  const bank=npcWeaponBank(e),cost=gunPowerPercent(spec,npcWeaponHull(e)||U.ships[0]);
  if(bank.energy<cost)return;
  bank.energy-=cost;
 }
 const rack=sphereEscort?sphereEscortDispenser(e,'countermeasure'):e.writFit||e.cutterFit||e.lanternHeavy||e.commandFit||patrolDefenderFit(e)?iceDispenser(e,'countermeasure'):null;
 e.cmStock--;e.cmCooldown=scripted?5:spec.refire;deployCountermeasure(e,spec,rack);
 if(sphereEscort){e.escortFit.countermeasureFeed=(e.escortFit.countermeasureFeed||0)+1;if(e.scanReport)updateSphereEscortReport(e)}
}
