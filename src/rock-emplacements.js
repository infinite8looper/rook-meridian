'use strict';

// Local positions and axes of HpTurret01 and HpTurret02 in ast_ice_platform
// and ast_mineable_platform. The station charts use the unrotated model.
const rockEmplacements={
 ice:{lo:[-25.280,-17.310,-36.748],hi:[20.735,13.442,28.894],armor:9,seats:[
  [[1.776,12.811,-7.592],[-.008725,.999810,.017453],[-.999962,-.008726,0]],
  [[-.020,-16.739,.076],[.008663,-.999013,.043554],[.999959,.008764,.002131]]]},
 ore:{lo:[-30.872,-11.605,-23.519],hi:[28.174,12.388,21.435],armor:13,seats:[
  [[-.464,12.024,.012],[0,.998135,-.061048],[-1,0,0]],
  [[1.653,-11.374,.005],[.069688,-.996195,-.052327],[.997564,.069748,.000685]]]}
};

const rockGunCase={name:'Fragment turret Mk III',hitPoints:23076};
const rockGunMounts=['Dorsal turret','Ventral turret'].map((label,slot)=>({
 key:'t'+slot,slot,label,turret:true,spec:rockGunCase
}));
function rockGunPose(e,mount){
 const gun=defenseBatteryPose(e,mount.slot);
 // The midpoint of the twin bores is empty space. Track the armored breech.
 const targetPoint=mountToWorld([0,.23,-.17],gun.breech,gun.aim,gun.size);
 return {...gun,center:gun.breech,targetPoint};
}
function rockEmplacementFit(type,serial,saved){
 const maxHealth=batteryHull(rockEmplacements[type].armor);
 // Legacy visits stored remaining hull as an absolute value and a shield.
 return {shelfBattery:true,rockPlatform:type,rockSerial:serial,structure:true,yardBattery:true,model:0,
  r:46,scale:1,yaw:0,vesselClass:type==='ice'?'Ice-mounted lookout':'Ore-mounted lookout',
  gunIndex:reliefGunIndex(true),...saved,...(saved?.fittingHealth&&{fittingHealth:{...saved.fittingHealth}}),
  maxHealth,health:clamp(saved?.health??maxHealth,0,maxHealth),shield:0};
}
function rockTurretMount(e,i,basis){
 const [position,normal,facing]=rockEmplacements[e.rockPlatform].seats[i];
 const up=worldWeaponAxis(normal,basis),forward=worldWeaponAxis(facing,basis),right=V.unit(V.cross(up,forward));
 return {anchor:mountToWorld(position,e.pos,basis,1),b:[right,up,V.cross(right,up)]};
}
function visitRockEmplacement(e,r,basis,t){
 const name=e.rockPlatform+' lookout '+e.rockSerial,ice=e.rockPlatform==='ice';
 const fort=Landmarks.rockEmplacement(e.rockPlatform,e.rockSerial);
 r.mesh(name+' outcrop',()=>fort.skin,e.pos,1,basis,ice?10:16,'#ffffff',ice?'art/orbital-ice.webp':'art/orbital-stone.webp');
 r.mesh(name+' anchors',()=>fort.works,e.pos,1,basis,17);
 drawDefenseBattery(e,r,t);
}
