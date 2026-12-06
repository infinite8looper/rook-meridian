'use strict';

// Local positions and axes of HpTurret01 and HpTurret02 in ast_ice_platform
// and ast_mineable_platform. Galileo uses ast_rock02_platform, a slanted slab.
const rockEmplacements={
 ice:{lo:[-25.280,-17.310,-36.748],hi:[20.735,13.442,28.894],armor:9,seats:[
  [[1.776,12.811,-7.592],[-.008725,.999810,.017453],[-.999962,-.008726,0]],
  [[-.020,-16.739,.076],[.008663,-.999013,.043554],[.999959,.008764,.002131]]]},
 ore:{lo:[-30.872,-11.605,-23.519],hi:[28.174,12.388,21.435],armor:13,seats:[
  [[-.464,12.024,.012],[0,.998135,-.061048],[-1,0,0]],
  [[1.653,-11.374,.005],[.069688,-.996195,-.052327],[.997564,.069748,.000685]]]},
 // Solar ast_planet_frag_platform. HpTurret01 is the only mounted case.
 planetFrag:{lo:[-27.345282,-52.959312,-16.792707],hi:[18.275948,4.240121,25.316971],armor:17,seats:[
  [[-7.784468,3.957385,5.200524],[-.026172,.999568,.013349],[-.999657,-.026169,-.000349]]]},
 rock2:{lo:[-25.778,-13.397,-35.468],hi:[22.452,11.625,30.678],armor:9,seats:[
  [[-10.569943,11.208299,-.068456],[-.043619,.999048,0],[-.999048,-.043619,0]],
  [[-3.277431,-13.325207,5.298275],[0,-1,0],[1,0,0]]]}
};

// Iw06_wplatform_rock2_1 through _6, in the order of the system file.
const lensLookouts=[[-43030,-35193],[-41688,-33484],[-42997,-32399],[-19109,23312],[-18669,21049],[-21107,20393]];
function placeLensLookouts(){
 for(const [i,[x,z]] of lensLookouts.entries()){
  const serial=i+1,saved=p.lensLookouts?.[serial];if(saved?.down)continue;
  const port=i<3?'Leiden Base':'Padua Base',name=port+' · lookout '+(i%3+1);
  add('traffic',name,nativeWreckPoint('Galileo',[x,0,z]),{...rockEmplacementFit('rock2',serial,saved),
   lensLookout:serial,pilotLevel:9,faction:portOwner(port)});
 }
}
// Ew03_wplatform_planet_frag_1..3 sit ten kilometres below the system plane.
const rift41Lookouts=[[-12274,-10000,4802,-90],[-9302,-10000,4732,-100],[-7242,-10000,4732,-90]];
function placeRift41Lookouts(){
 for(const [i,[x,y,z,heading]] of rift41Lookouts.entries()){
  const serial=i+1,saved=p.rift41Lookouts?.[serial];if(saved?.down)continue;
  add('traffic','Lower fragment watch '+serial,nativeWreckPoint('Omega-41',[x,y,z]),{
   ...rockEmplacementFit('planetFrag',serial,saved),yaw:heading*Math.PI/180,r:57,rift41Lookout:serial,pilotLevel:16,faction:'Corsairs'});
 }
}
function recordRegionalLookout(e){
 const ledger=e.rift41Lookout?(p.rift41Lookouts??={}):(p.lensLookouts??={});
 ledger[e.rockSerial]=e.health<=0?{down:true}:{health:e.health,aggressed:e.aggressed,retaliating:e.retaliating,
  fittingHealth:e.fittingHealth,scanned:e.scanned,scanReport:e.scanReport,trackedGun:e.trackedGun,
  damageId:e.damageId,damageContributors:e.damageContributors,batteries:e.batteries,batteryReload:e.batteryReload};
}
function saveRegionalLookouts(){
 if(p.system==='Galileo'||p.system==='Omega-41')for(const e of world)if((e.lensLookout||e.rift41Lookout)&&!e.dead)recordRegionalLookout(e);
}
function regionalLookoutOpponent(e){
 const nearby=world.filter(q=>isFlightVessel(q)&&q.faction&&factionAccord(e.faction,q.faction)<=-65&&dist(e.pos,q.pos)<1150);
 if(isHostile(e)&&dist(e.pos,flight.pos)<1150)nearby.push(flight);
 return nearest(nearby,e.pos);
}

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
  r:46,scale:1,yaw:0,vesselClass:type==='ice'?'Ice-mounted lookout':type==='rock2'?'Rock-mounted lookout':type==='planetFrag'?'Planetary fragment lookout':'Ore-mounted lookout',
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
 const texture=ice?'art/orbital-ice.webp':e.rockPlatform==='rock2'?'art/material-rock.webp':'art/orbital-stone.webp';
 r.mesh(name+' outcrop',()=>fort.skin,e.pos,1,basis,ice?10:16,'#ffffff',texture);
 r.mesh(name+' anchors',()=>fort.works,e.pos,1,basis,17);
 drawDefenseBattery(e,r,t);
}
