'use strict';
function npcWeaponMounts(e){
 const hull=U.ships[e.model],count=e.structure||e.capital?1:Math.max(1,hull?.mounts||1),primary=U.guns[e.gunIndex||0]?e.gunIndex||0:0;
 const pool=(localProfile?.gunCatalog||[primary]).filter(i=>U.guns[i]&&!U.guns[i].turret&&U.guns[i].tier<=(hull?.weaponClass||1));
 const seed=hash(e.name),indices=Array.from({length:count},(_,slot)=>slot===0||!pool.length?primary:pool[(seed+slot)%pool.length]);
 const mounts=indices.map((index,slot)=>({index,slot,key:String(slot),turret:false,label:'Gun '+(slot+1)}));
 const turrets=U.guns.map((g,index)=>({g,index})).filter(({g})=>g.turret&&g.tier<=(hull?.weaponClass||1));
 if(!e.structure&&!e.capital&&turrets.length)for(let slot=0;slot<(hull?.turrets||0);slot++)mounts.push({index:turrets[(seed+slot)%turrets.length].index,slot,key:'t'+slot,turret:true,label:'Turret '+(slot+1)});
 return mounts;
}
function fireNpcGuns(e,axis,victim,turretsOnly=false){
 if(e.dead||e.docked||e.cruise||e.cruiseCharge>0)return 0;
 let fired=0;
 const mounts=npcWeaponMounts(e),basis=V.basis(e.yaw,e.pitch||0,e.roll||0),weight=mounts.reduce((sum,m)=>sum+U.guns[m.index].damage,0)||1,budget=5.5+Math.min(p.chapter,9)*.35;
 for(const mount of mounts){if(!mount.turret&&(turretsOnly||!e.structure&&!e.capital&&V.dot(basis[2],axis)<Math.cos(Math.PI/5)))continue;const spec=U.guns[mount.index],familyCount=mounts.filter(m=>m.turret===mount.turret).length,side=(mount.slot-(familyCount-1)/2)*Math.min(3,e.r/familyCount),origin=V.add(e.pos,V.add(V.mul(basis[0],side),V.mul(mount.turret?basis[1]:basis[2],e.r*.8))),damage=budget*spec.damage/weight;
  const shot={who:'enemy',ttl:2.9,radius:1.6,damage,shieldDamage:damage*(spec.shieldDamage||spec.damage)/spec.damage,col:spec.color,weaponKind:spec.kind,victim:victim?.id,source:e.id,weaponIndex:mount.index,mount:mount.key};
  if(spec.beam){const end=V.add(origin,V.mul(axis,spec.range)),hit=projectileImpact(shot,origin,end);beamShots.push({from:origin,to:hit?.point||end,born:simTime,life:spec.beamLife||.18,color:spec.color,width:spec.beamWidth||.3,source:e.id,mount:mount.key});if(hit)applyProjectileImpact(shot,hit);}
  else launchBolt(origin,V.mul(axis,spec.projectileSpeed*.42),shot);
  fired++;
 }
 return fired;
}

function defendNpcRetreat(e,dt){
 e.fire=Math.max(0,(e.fire??1)-dt);
 if(e.fire>0||e.cruise||e.cruiseCharge>0||!isHostile(e))return;
 const delta=V.sub(flight.pos,e.pos);if(V.len(delta)>680)return;
 if(fireNpcGuns(e,V.unit(delta),null,true))e.fire=2.5;
}
