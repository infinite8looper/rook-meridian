'use strict';

const furnaceWatchPosts=[
 {name:'Brindle Eye',fix:[-25836,0,408],yaw:90,call:'Brindle Eye. See the white windows under the gun? Turn wide. My father still sleeps down there between shifts.',
  note:'The gun sits on six rock bolts. Below it there are white windows with blackout shutters. The lowest shutter has a bent slat; somebody can still see out.'},
 {name:'Last Stitch',fix:[-27699,0,139],yaw:90,call:'Last Stitch here. My brother stitched the two halves of this rock together. He comes back every winter to listen to the bolts.',
  note:'Two clean rows of bolt heads follow a crack across the stone. The bolts have little brass tags with dates picked into them.'},
 {name:'Sixpence Watch',fix:[-23562,0,-586],yaw:100,call:'Sixpence Watch. Keep the lit tower on your left going in. We moved the antenna after the last freighter clipped it.',
  note:'The tall mast has a pale band where a cargo boom scraped the paint. The spare mast is lashed flat to the roof.'}
];
const furnaceWatchCaptain='Ilse Dahn',furnaceWatchHostile='Our doors are sealed. I have a gun crew upstairs. Turn your ship away.';
function hailFurnaceWatch(e){
 if(!e.furnaceWatch)return false;
 say(isHostile(e)?furnaceWatchHostile:furnaceWatchPosts[e.furnaceWatch-1].call,furnaceWatchCaptain,1);
 return true;
}
function placeFurnaceWatch(){
 for(const [i,post] of furnaceWatchPosts.entries()){
  const saved=p.shelfBatteries?.[post.name];if(saved?.down)continue;
  const hp=1600*7.698679/10;
  add('traffic',post.name,furnacePoint(post.fix),{furnaceWatch:i+1,shelfBattery:true,yardBattery:true,structure:true,
   vesselClass:'Armed fragment watch',model:0,scale:1,r:300,yaw:post.yaw*Math.PI/180,
   faction:'Red Hessians',maxHealth:hp,health:hp,shield:0,gunIndex:reliefGunIndex(true),...saved});
 }
}
function visitFurnaceWatch(e,r,basis,t){
 const fort=Landmarks.furnaceWatch(e.furnaceWatch),key='furnace watch '+e.furnaceWatch;
 r.mesh(key+' fragment',()=>fort.skin,e.pos,1,basis,16,'#ffffff','art/orbital-stone.webp');
 r.mesh(key+' quarters',()=>fort.works,e.pos,1,basis,23);
 const closed=e.watchShutter??0;
 r.mesh(key+' shutters',()=>fort.shutters,mountToWorld([0,-2.3*closed,0],e.pos,basis,1),1,basis,23);
 if(closed>.05&&r.glow)r.glow(mountToWorld(fort.alarm,e.pos,basis,1),'#f89966',.65+.35*Math.cos(t*5));
 const mast=mountToWorld(fort.mast,e.pos,basis,1),turn=V.basis(t*.24+e.furnaceWatch,.36);
 r.mesh('furnace watch receiver',Landmarks.hollowTrackingDish,mast,3.2,turn.map(v=>worldWeaponAxis(v,basis)),17);
 if(r.glow&&(t+e.furnaceWatch*.7)%3<.25)r.glow(V.add(mast,V.mul(basis[1],1.6)),'#ef9565',1.4);
 drawDefenseBattery(e,r,t);
}
const shelfWatchSites=[[614,0,-13363],[2381,0,13005]];
const duskLight={pos:[0,30000,0],directional:true};
function placeShelfWatch(){
 const hub=laneRoutePort('Ruiz Base'),gun=reliefGunIndex(true);
 Object.assign(hub,{shelfBerth:true,scale:1,r:215,faction:'Outcasts',gunIndex:gun});
 for(const [i,pos] of shelfWatchSites.entries()){
  const name=i?'South fold watch':'North fold watch',saved=p.shelfBatteries?.[name];if(saved?.down)continue;
  add('traffic',name,pos.slice(),{shelfBattery:true,yardBattery:true,structure:true,model:0,scale:1,r:32,
   faction:'Outcasts',yaw:i*Math.PI,maxHealth:batteryHull(17),health:batteryHull(17),shield:0,gunIndex:gun,...saved});
 }
}
function visitShelfWorks(e,r,basis,t=worldClock){
 if(e.lensDocks){visitLensBase(e,r,basis);return}
 if(e.rockPlatform){visitRockEmplacement(e,r,basis,t);return}
 if(e.furnaceWatch){visitFurnaceWatch(e,r,basis,t);return}
 const base=!!e.shelfBerth,key=base?'shelf mining berth':'shelf passage watch';
 r.mesh(key+' stone',()=>Landmarks.gloamingShell(base),e.pos,1,basis,16,'#ffffff','art/orbital-stone.webp');
 r.mesh(key+' quarters',()=>Landmarks.gloamingWorks(base),e.pos,1,basis,17);
 if(base){
  for(const side of [-1,1]){
   const floor=14+side*57*Math.sin(.11*t+.8);
   r.mesh('shelf ore lift',Landmarks.gloamingLift,mountToWorld([side*94,floor,-186],e.pos,basis,1),1,basis,17);
  }
  const local=V.basis(.48*Math.sin(t*.07),.52+.10*Math.cos(t*.08));
  r.mesh('shelf survey dish',Landmarks.hollowTrackingDish,mountToWorld([-94,87,-186],e.pos,basis,1),14,local.map(axis=>worldWeaponAxis(axis,basis)),17);
 }
 if(e.cobaltDocks)visitCobaltDocks(e,r);
 drawDefenseBattery(e,r,t);
 if(base&&r.glow){
  const pts=[[-83,11,-175],[83,11,-175],[-56,-20,-184],[56,-20,-184]];
  pts.forEach((q,i)=>{const beat=(t+(i>>1)*.34)%2.8;if(beat<.18||beat>.28&&beat<.41)r.glow(mountToWorld(q,e.pos,basis,1),i%2?'#addafb':'#ec8172',1.5)});
 }
}
function shelfOpponent(e){
 if(isHostile(e)&&dist(e.pos,flight.pos)<1500)return flight;
 return nearest(world.filter(q=>q.shelfRole==='miner'&&!q.dead&&dist(q.pos,e.pos)<1300),e.pos)||npcOpponent(e);
}
function shelfWeapon(e,base){
 if(e.rockPlatform)return {...base,...retailGunDamage(131.800003),kind:'laser',color:'#f2ac92',rate:2,projectileSpeed:1222.199951,range:1222.199951*.9};
 const station=!!(e.shelfBerth||e.stationGuns),velocity=station?1000:1222.2;
 return {...base,rate:2,projectileSpeed:velocity,range:velocity*(station?1.2:.9)};
}
function shelfCanTrain(e,anchor,axis){
 // A gun mounted on one side of an inhabited rock cannot fire through it.
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 if(e.rockPlatform){
  const fort=Landmarks.rockEmplacement(e.rockPlatform,e.rockSerial);
  return ![fort.skin,fort.works].some(mesh=>orientedMeshContact(mesh,e.pos,basis,1,V.add(anchor,V.mul(axis,.2)),axis,e.r*2));
 }
 if(e.asterFreeport)return !orientedMeshContact(Models.station(e.model),e.pos,basis,e.scale,V.add(anchor,V.mul(axis,.2)),axis,e.r*3);
 if(e.furnaceWatch){
  const fort=Landmarks.furnaceWatch(e.furnaceWatch),origin=V.add(defenseBatteryPose(e,0).muzzle,V.mul(axis,.3));
  return ![fort.skin,fort.works].some(mesh=>orientedMeshContact(mesh,e.pos,basis,1,origin,axis,e.r*2));
 }
 return !orientedMeshContact(Landmarks.gloamingShell(!!e.shelfBerth),e.pos,basis,1,V.add(anchor,V.mul(axis,.2)),axis,e.r*2.1);
}

function scanShelfWorks(e){
 const base=!!e.shelfBerth,spec=shelfWeapon(e,U.guns[e.gunIndex]),count=defenseGunCount(e),name=e.veil19Miner!=null||e.lensDocks==='A'||e.rift5Docks?'Quarry turret Mk III':e.rockPlatform?'Fragment turret Mk III':e.asterFreeport?'Freeport turret Mk III':e.stationGuns?'Quarry turrets Mk II and III':e.furnaceWatch?'Fragment turret Mk III':base?'Quarry turret Mk III':e.picket?'Picket turret Mk III':'Fold turret Mk III';
 const weapons=Array.from({length:count},(_,i)=>({key:'t'+i,label:'Emplacement '+(i+1),name:e.shelfBerth&&e.stationGuns?'Quarry turret Mk '+(e.stationGuns[i]===2?'II':'III'):name,rate:2,range:Math.round(spec.range)}));
 if(e.rockPlatform||e.rift5Docks||e.veil19Miner!=null)for(const [i,row] of weapons.entries()){
  const mount=e.rift5Docks||e.veil19Miner!=null?rift5StationMounts(e,true)[i]:rockGunMounts[i],hp=e.fittingHealth?.[mount.key],capacity=npcFittingStrength(mount);
  row.label=mount.label;row.condition=hp==null?100:ceilCaseReading(100*hp/capacity);
 }
 e.scanned=true;e.scanStarted=simTime;e.scanReport={time:simTime,weapons,weapon:name,ship:e.name,
  role:e.veil19Miner!=null?e.vesselClass:e.rift5Docks?'Excavated ice base':e.rockPlatform?e.vesselClass:e.asterFreeport?'Freeport':e.furnaceWatch?'Armed fragment watch':base?'Excavated mining berth':e.picket?e.vesselClass:'Armed fold watch',faction:e.faction,shield:0,shieldType:e.veil19Miner!=null?'Refinery pressure hull':e.rift5Docks||e.rockPlatform==='ice'?'Ice and structural armour':'Stone armouring',
  hull:e.health,maxHull:e.maxHealth,cargo:{}};
 observeContact(e,'Installation scan');say(count+(count===1?' emplacement signature. ':' emplacement signatures. ')+name+'. Effective range '+Math.round(spec.range)+' metres.','Scanner');
 notify('Survey complete · '+count+(count===1?' turret · ':' turrets · ')+Math.round(spec.range)+' m',4200);save();return true;
}
