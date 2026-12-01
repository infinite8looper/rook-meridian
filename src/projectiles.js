'use strict';
// Sweep each travel segment and resolve the nearest surface, independent of world insertion order.
function projectileImpact(b,from,to){const delta=V.sub(to,from),length=V.len(delta);if(length<1e-8)return null;const axis=V.mul(delta,1/length);let nearest=null,best=length+1e-7;
 for(const e of world){if(e.dead||e.id===b.source||(b.decoy!==e.id&&!e.contraband&&!['enemy','traffic','escort','rock','planet','station','wreck','lane','hazard','mine'].includes(e.kind)))continue;
  const margin=b.who==='player'&&['enemy','traffic'].includes(e.kind)?(prefs.assist?3:1):0;
  const hit=e.kind==='lane'?laneRayHit(from,axis,e):raySphere(from,axis,e.pos,e.r+margin);if(hit!==null&&hit<=length&&hit<best){best=hit;nearest={entity:e,point:V.add(from,V.mul(axis,hit))}}
 }
 if(b.who==='enemy'){const hit=raySphere(from,axis,flight.pos,6.5);if(hit!==null&&hit<=length&&hit<best)nearest={player:true,point:V.add(from,V.mul(axis,hit))}}
 return nearest;
}
function applyProjectileImpact(b,hit){b.age=b.ttl;b.pos=hit.point.slice();if(hit.player){if(b.disrupt)disruptPlayerCruise();takeHit(b.damage,b.weaponKind);return}const e=hit.entity,player=b.who==='player';
 if(e.kind==='decoy'){e.dead=true;burst(e.pos,'#dcf9ff',8,25);return}
 if(e.kind==='mine'){detonateMine(e);return}
 if(e.contraband){damageContraband(e,b.damage);return}
 if(e.kind==='lane'){damageLane(e,b.damage);return}
 if(e.kind==='hazard'){e.health-=b.damage;if(e.health<=0)explodeHazard(e);return}
 if(e.kind==='enemy'||e.kind==='traffic'){if(b.disrupt)disruptNpcCruise(e);hurt(e,b.damage,b.shieldDamage,b.weaponKind,player);return}
 if(e.kind==='escort'){e.health-=b.damage;if(e.health<=0){buildStage(true);notify('Convoy lost. Formation checkpoint restored.')}return}
 if(e.kind==='rock'&&player){e.hp=(e.hp??26)-b.damage;burst(hit.point,'#bf9877',5,21);if(e.hp<=0){e.dead=true;let ore=U.goods.find(v=>v.name===e.good)||U.goods[0];for(let i=0;i<(e.ore||1);i++)add('salvage',ore.name+' fragment',V.add(e.pos,[i*5,0,0]),{good:ore.name,r:3,scale:2});notify('Ore released · B to tractor')}return}
 burst(hit.point,b.col||'#9edcff',3,10);
}
function updateProjectile(b,dt){if(b.age>=b.ttl)return;const travel=Math.min(dt,b.ttl-b.age),old=b.pos.slice();guideMissile(b,travel);b.age+=travel;b.pos=b.endpoint&&b.age>=b.ttl?b.endpoint.slice():V.add(old,V.mul(b.vel,travel));const hit=projectileImpact(b,old,b.pos);if(hit)applyProjectileImpact(b,hit)}
