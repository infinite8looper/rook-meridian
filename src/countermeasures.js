'use strict';
// Lures remain physical targets until impact or expiry. Numeric tuning is provisional.
// An NPC's generic lure diverts each guided round with the 70% chance of the basic retail flare. A certain lure
// meant a pilot's missile could only strike a ship that still carried one by flying through the ship on its way.
const npcLureChance=.7;
function countermeasureThreat(b,owner){return b.age<b.ttl&&b.track>0&&!b.decoy&&(owner?(b.who==='player'?b.lock===owner.id:b.victim===owner.id):b.who==='enemy')}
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
 const position=owner?owner.pos:flight.pos,axis=owner?V.basis(owner.yaw||0,owner.pitch||0)[2]:flight.direction[2],velocity=owner?owner.vel:flight.vel;
 const pos=rack?rack.outlet:V.add(position,V.mul(axis,-12)),vel=rack?V.add(velocity,V.mul(rack.aft,10)):V.add(V.mul(velocity||[0,0,0],.4),V.mul(axis,-35));
 const decoy=add('decoy',spec.cartridge||'Countermeasure',pos,{ownerEntity:owner,flareSpec:spec.cartridge?spec:null,vel,life:spec.lifetime||4,coverage:spec.radius,r:4,chance:spec.chance,tested:spec.chance?new WeakSet():null});
 attractMissiles(decoy);burst(decoy.pos,'#dcf9ff',12,35);return decoy;
}
function updateCountermeasure(e,dt){e.life-=dt;if(e.life<=0){e.dead=true;return}
 const drag=e.flareSpec?.drag||0,glide=drag?(1-Math.exp(-drag*dt))/drag:dt;
 e.pos=V.add(e.pos,V.mul(e.vel,glide));if(drag)e.vel=V.mul(e.vel,Math.exp(-drag*dt));attractMissiles(e)}
function updateNpcCountermeasures(e,dt,chance=npcLureChance){if(!['enemy','traffic','escort'].includes(e.kind)||e.dead||e.structure||e.capital)return;e.cmStock=e.cmStock??3;e.cmCooldown=Math.max(0,(e.cmCooldown||0)-dt);if(!e.cmStock||e.cmCooldown)return;
 if(!bolts.some(b=>countermeasureThreat(b,e)&&dist(b.pos,e.pos)<250))return;e.cmStock--;e.cmCooldown=5;deployCountermeasure(e,{...Hardware.countermeasure[0],chance})}
