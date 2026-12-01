'use strict';
// Lures remain physical targets until impact or expiry. Numeric tuning is provisional.
function countermeasureThreat(b,owner){return b.age<b.ttl&&b.track>0&&!b.decoy&&(owner?(b.who==='player'?b.lock===owner.id:b.victim===owner.id):b.who==='enemy')}
function attractMissiles(decoy){for(const b of bolts){if(!countermeasureThreat(b,decoy.ownerEntity)||dist(b.pos,decoy.pos)>decoy.coverage)continue;b.decoy=decoy.id}}
function deployCountermeasure(owner,spec=Hardware.countermeasure[0]){const position=owner?owner.pos:flight.pos,axis=owner?V.basis(owner.yaw||0,owner.pitch||0)[2]:flight.direction[2],velocity=owner?owner.vel:flight.vel;
 const decoy=add('decoy','Countermeasure',V.add(position,V.mul(axis,-12)),{ownerEntity:owner,vel:V.add(V.mul(velocity||[0,0,0],.4),V.mul(axis,-35)),life:4,coverage:spec.radius,r:4});attractMissiles(decoy);burst(decoy.pos,'#dcf9ff',12,35);return decoy}
function updateCountermeasure(e,dt){e.life-=dt;if(e.life<=0){e.dead=true;return}e.pos=V.add(e.pos,V.mul(e.vel,dt));attractMissiles(e)}
function updateNpcCountermeasures(e,dt){if(!['enemy','traffic','escort'].includes(e.kind)||e.dead||e.structure||e.capital)return;e.cmStock=e.cmStock??3;e.cmCooldown=Math.max(0,(e.cmCooldown||0)-dt);if(!e.cmStock||e.cmCooldown)return;
 if(!bolts.some(b=>countermeasureThreat(b,e)&&dist(b.pos,e.pos)<250))return;e.cmStock--;e.cmCooldown=5;deployCountermeasure(e)}
