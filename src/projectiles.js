'use strict';
// Sweep each travel segment and resolve the nearest surface, independent of world insertion order.
function projectileImpact(b,from,to){const delta=V.sub(to,from),length=V.len(delta);if(length<1e-8)return null;const axis=V.mul(delta,1/length);let nearest=null,best=length+1e-7;
 for(const e of world){if(e.dead||e.docked||e.id===b.source||(b.decoy!==e.id&&!e.oreAid&&!e.contraband&&!['enemy','traffic','escort','rock','planet','station','wreck','lairHull','kesselFrame','kesselWreck','gate','lane','hazard','rangeMine','mine','torpedo'].includes(e.kind)))continue;
  const margin=b.who==='player'&&['enemy','traffic'].includes(e.kind)?(prefs.assist?3:1):0;
  const hit=entityRayHit(from,axis,e,margin);if(hit!==null&&hit<=length&&hit<best){best=hit;nearest={entity:e,point:V.add(from,V.mul(axis,hit))}}
 }
 if(b.who==='enemy'){const hit=raySphere(from,axis,flight.pos,6.5);if(hit!==null&&hit<=length&&hit<best)nearest={player:true,point:V.add(from,V.mul(axis,hit))}}
 return nearest;
}
function applyProjectileImpact(b,hit){b.age=b.ttl;b.pos=hit.point.slice();if(b.missileModel||b.track){const size=b.missileKind==='torpedo'?55:19;effect3D('detonation',b.pos,size);soundAt('explosion',b.pos,{size})}if(hit.player){if(b.disrupt)disruptPlayerCruise();takeHit(b.damage,b.weaponKind);return}const e=hit.entity,player=b.who==='player';
 if(e.depot){strikeDepot(e,b);return}
 if(e.kind==='decoy'){e.dead=true;burst(e.pos,'#dcf9ff',8,25);return}
 if(e.torpedoSerial){clearDefenseTorpedo(e);return}
 if(e.bellCharge){detonateBellCharge(e);return}
 if(hitBellStation(e,b.damage,b.shieldDamage,b.weaponKind,player))return;
 if(e.kind==='mine'){detonateMine(e);return}
 if(e.contraband){damageContraband(e,b.damage);return}
 if(e.kind==='lane'){damageLane(e,b.damage);return}
 if(e.kind==='hazard'){e.health-=b.damage;if(e.health<=0)explodeHazard(e);return}
 if(e.kind==='station'){hitWatchPort(e,b.damage,getE(b.source),b.missileModel);defenseImpact(e,b.damage)}
 if(e.kind==='enemy'||e.kind==='traffic'){if(player&&e.watchRole==='survey'&&hitSurveyDrive(e,b.damage,V.unit(b.vel),b.disrupt,player))return;if(b.disrupt)disruptNpcCruise(e);hurt(e,b.damage,b.shieldDamage,b.weaponKind,player);return}
 if(e.kind==='escort'){damageEscort(e,b.damage);return}
 if(e.kind==='rock'&&player){e.hp=(e.hp??26)-b.damage;burst(hit.point,'#bf9877',5,21);if(e.hp<=0){e.dead=true;let ore=U.goods.find(v=>v.name===e.good)||U.goods[0];for(let i=0;i<(e.ore||1);i++)add('salvage',ore.name+' fragment',V.add(e.pos,[i*5,0,0]),{good:ore.name,r:3,scale:2});notify('Ore released · B to tractor')}return}
 burst(hit.point,b.col||'#9edcff',3,10);
}
function updateProjectile(b,dt){if(b.age>=b.ttl)return;const travel=Math.min(dt,b.ttl-b.age),old=b.pos.slice();guideMissile(b,travel);b.age+=travel;b.pos=b.endpoint&&b.age>=b.ttl?b.endpoint.slice():V.add(old,V.mul(b.vel,travel));const hit=projectileImpact(b,old,b.pos);if(hit)applyProjectileImpact(b,hit)}
