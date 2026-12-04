'use strict';

const shelfWatchSites=[[614,0,-13363],[2381,0,13005]];
const duskLight={pos:[0,30000,0],directional:true};
function placeShelfWatch(){
 const hub=laneRoutePort('Ruiz Base'),gun=reliefGunIndex(true);
 Object.assign(hub,{shelfBerth:true,scale:1,r:215,faction:'Outcasts',gunIndex:gun});
 for(const [i,pos] of shelfWatchSites.entries()){
  const name=i?'South fold watch':'North fold watch',saved=p.shelfBatteries?.[name];if(saved?.down)continue;
  add('traffic',name,pos.slice(),{shelfBattery:true,yardBattery:true,structure:true,model:0,scale:1,r:32,
   faction:'Outcasts',yaw:i*Math.PI,maxHealth:680,health:680,shield:0,gunIndex:gun,...saved});
 }
}
function visitShelfWorks(e,r,basis,t=worldClock){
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
 const station=!!e.shelfBerth,velocity=station?1000:1222.2;
 return {...base,rate:2,projectileSpeed:velocity,range:velocity*(station?1.2:.9)};
}
function shelfCanTrain(e,anchor,axis){
 // A gun mounted on one side of an inhabited rock cannot fire through it.
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 return !orientedMeshContact(Landmarks.gloamingShell(!!e.shelfBerth),e.pos,basis,1,V.add(anchor,V.mul(axis,.2)),axis,e.r*2.1);
}

function scanShelfWorks(e){
 const base=!!e.shelfBerth,spec=shelfWeapon(e,U.guns[e.gunIndex]),count=defenseGunCount(e),name=base?'Quarry turret Mk III':'Fold turret Mk III';
 const weapons=Array.from({length:count},(_,i)=>({key:'t'+i,label:'Emplacement '+(i+1),name,rate:2,range:Math.round(spec.range)}));
 e.scanned=true;e.scanStarted=simTime;e.scanReport={time:simTime,weapons,weapon:name,ship:e.name,
  role:base?'Excavated mining berth':'Armed fold watch',faction:e.faction,shield:0,shieldType:'Stone armouring',
  hull:e.health,maxHull:e.maxHealth,cargo:{}};
 observeContact(e,'Installation scan');say(count+' emplacement signatures. '+name+'. Effective range '+Math.round(spec.range)+' metres.','Scanner');
 notify('Survey complete · '+count+' turrets · '+Math.round(spec.range)+' m',4200);save();return true;
}
