'use strict';
function npcWeaponMounts(e){
 const hull=U.ships[e.model],count=e.structure||e.capital?1:Math.max(1,hull?.mounts||1),primary=U.guns[e.gunIndex||0]?e.gunIndex||0:0;
 const pool=(localProfile?.gunCatalog||[primary]).filter(i=>U.guns[i]&&!U.guns[i].turret&&U.guns[i].tier<=(hull?.weaponClass||1));
 const seed=hash(e.name),indices=Array.from({length:count},(_,slot)=>slot===0||!pool.length?primary:pool[(seed+slot)%pool.length]);
 return indices.map((index,slot)=>({index,slot,label:'Gun '+(slot+1)}));
}
function fireNpcGuns(e,axis,victim){
 const mounts=npcWeaponMounts(e),basis=V.basis(e.yaw,e.pitch||0,e.roll||0),weight=mounts.reduce((sum,m)=>sum+U.guns[m.index].damage,0)||1,budget=5.5+Math.min(p.chapter,9)*.35;
 for(const mount of mounts){const spec=U.guns[mount.index],side=(mount.slot-(mounts.length-1)/2)*Math.min(3,e.r/(mounts.length||1)),origin=V.add(e.pos,V.add(V.mul(basis[0],side),V.mul(basis[2],e.r*.8))),damage=budget*spec.damage/weight;
  const shot={who:'enemy',ttl:2.9,radius:1.6,damage,shieldDamage:damage*(spec.shieldDamage||spec.damage)/spec.damage,col:spec.color,weaponKind:spec.kind,victim:victim?.id,source:e.id,weaponIndex:mount.index,mount:mount.slot};
  if(spec.beam){const end=V.add(origin,V.mul(axis,spec.range)),hit=projectileImpact(shot,origin,end);beamShots.push({from:origin,to:hit?.point||end,born:simTime,life:spec.beamLife||.18,color:spec.color,width:spec.beamWidth||.3,source:e.id,mount:mount.slot});if(hit)applyProjectileImpact(shot,hit);}
  else launchBolt(origin,V.mul(axis,spec.projectileSpeed*.42),shot);
 }
}
