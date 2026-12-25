'use strict';

// The Sundial fights in three stages: six deck guns, the field they power,
// then her hull. Every number here belongs to this chapter. None of them
// looks at the pilot's ship, money or record.
const sundialHull=3200,formerSundialHull=1600,sundialField=1000,sundialGunHull=220;
const sundialReach=1700,sundialFireLines=[.6,.3];
const sundialSeats=[
 [[.883,.436,2.25],'Starboard bow gun'],[[-.883,.436,2.25],'Port bow gun'],
 [[.80,.575,1.30],'Starboard middle gun'],[[-.80,.575,1.30],'Port middle gun'],
 [[.85,.664,.307],'Starboard aft gun'],[[-.85,.664,.307],'Port aft gun']
];
// Kade and Shear, who fight beside Rook here.
function sundialDefender(e){
 return !!p.mission?.expeditionState?.fieldDeparture?.battle&&!e.expeditionFoe&&(e.expeditionRole==='kade'||!!e.expeditionRole?.startsWith('shear'));
}
function sundialGunMounts(e,includeDestroyed=false){
 return sundialSeats.map(([,label],slot)=>({index:e.gunIndex,slot,key:'t'+slot,turret:true,label,
  spec:U.guns[e.gunIndex],hitPoints:sundialGunHull/.15})).filter(m=>includeDestroyed||e.fittingHealth?.[m.key]!==0);
}
function fitSundial(e,saved){
 if(!e||e.gunDeck)return;
 e.gunDeck=true;
 // A save from before the stronger hull keeps the same share of it.
 e.health=saved?saved.hullRating?saved.health:saved.health*sundialHull/formerSundialHull:sundialHull;
 e.maxHealth=sundialHull;e.hullRating=sundialHull;e.maxShield=sundialField;
 if(!expeditionState().fieldDeparture.flagField)e.shield=0;
}
function sundialGunOpen(e,mount){
 const point=npcMountPose(e,mount).targetPoint,delta=V.sub(point,flight.pos),range=V.len(delta);
 return !orientedMeshContact(vesselHullMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,flight.pos,V.mul(delta,1/range),range-3);
}
// A round that passes close by a live gun house still counts against it. The
// guns are small marks on a ship this size.
const sundialGunMargin=6;
function sundialGunGraze(e,from,axis,limit){
 let near=null;
 for(const mount of sundialGunMounts(e)){
  const line=V.sub(npcMountPose(e,mount).targetPoint,from),along=V.dot(line,axis);
  if(along<=0||along>limit+sundialGunMargin||near&&along>near.distance)continue;
  if(V.len(V.sub(line,V.mul(axis,along)))<sundialGunMargin)near={distance:Math.min(along,limit),mount};
 }
 return near;
}
// How far a gun lies off the pilot's nose, as a cosine.
function sundialGunBearing(e,mount){
 return V.dot(V.unit(V.sub(npcMountPose(e,mount).targetPoint,flight.pos)),V.basis(flight.yaw,flight.pitch,flight.roll)[2]);
}
// Put the sight on a gun the pilot can see. On a pass, move on to one still
// ahead of him, so he doesn't circle the gun he has just flown over. A gun chosen by hand stays chosen.
function sightSundialGun(e,guns,dt){
 if(focusId!==e.id)return;
 if(!guns.length){delete e.trackedGun;delete e.sightedGun;return}
 const held=guns.find(m=>m.key===e.trackedGun);
 if(held&&e.sightedGun!==held.key)return;
 e.sightClock=(e.sightClock??1)+dt;
 if(held&&e.sightClock<.4)return;
 e.sightClock=0;
 const clear=held&&sundialGunOpen(e,held);
 if(clear&&sundialGunBearing(e,held)>.5){e.gunsInView=true;return}
 const range=m=>dist(npcMountPose(e,m).targetPoint,flight.pos),open=guns.filter(m=>sundialGunOpen(e,m));
 e.gunsInView=!!open.length;
 const ahead=open.filter(m=>sundialGunBearing(e,m)>.7);
 if(clear&&!ahead.length)return;
 const next=(ahead.length?ahead:open.length?open:guns).sort((a,b)=>range(a)-range(b))[0];
 e.trackedGun=e.sightedGun=next.key;
}
function updateSundial(e,s,dt){
 const r=s.fieldDeparture,guns=sundialGunMounts(e);
 if(!r.flagField){
  // The crew raises the field once the torpedoes have opened her side. In an
  // older save where Rook was already into her hull, it stays down.
  r.flagField=true;if(e.health>=e.maxHealth*.6)e.shield=sundialField;
  e.batteryReload=sundialSeats.map((_,i)=>.5+i*.5);save();
 }
 if(guns.length&&e.shield>0)e.shield=sundialField;
 sightSundialGun(e,guns,dt);
 const share=e.health/e.maxHealth;
 if(share<.12&&s.age>=(e.nextBlast??0)){
  const seats=sundialFireSeats(),seat=seats[Math.floor(s.age)%seats.length];
  e.nextBlast=s.age+1.5;
  const pos=mountToWorld(seat.at,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  effect3D('detonation',pos,22);soundAt('explosion',pos,{size:22});
 }
 const foe=dist(flight.pos,e.pos)<sundialReach?flight:fieldBattleTarget(e,s);
 if(foe)updateDefenseBattery(e,foe,dt);
}
// What the pilot has to shoot now, for the order plate and the Orders panel.
function sundialStage(e){
 if(!e?.gunDeck||e.dead||!p.mission?.expeditionState?.fieldDeparture?.battle)return null;
 const guns=sundialGunMounts(e);
 if(guns.length){
  const gun=guns.find(m=>m.key===e.trackedGun);
  return {name:gun?'Sundial’s '+gun.label.toLowerCase():'Sundial’s guns',left:guns.length+' of 6 guns left',
   order:'Shoot out the Sundial’s guns.',
   detail:guns.length+' of 6 left'+(e.shield>0?' · her shield holds while they have power':'')+
    (e.gunsInView===false?' · rise above her deck to see them':'')+'.'};
 }
 if(e.shield>0)return {name:'Sundial’s shield',left:'Shield '+Math.ceil(100*e.shield/sundialField)+'%',
  order:'Break the Sundial’s shield.',detail:'Her guns are silent and the shield can’t recharge.'};
 const hull=Math.ceil(100*e.health/e.maxHealth)+'%';
 return {name:'Sundial’s hull',left:'Hull '+hull,order:'Finish the Sundial.',detail:'Her shield is down. Hull at '+hull+'.'};
}

// Fires sit on the same plates the pilot sees: two at sixty percent hull, all
// six at thirty.
let sundialFires=null;
function sundialFireSeats(){
 if(sundialFires)return sundialFires;
 const mesh=Landmarks.sundial(true),b=V.basis();
 return sundialFires=[[-1,.10,1.62],[1,.12,1.05],[1,.10,2.55],[-1,.16,.42],[-.62,null,.80],[.60,null,1.80]].map(([side,y,z],slot)=>{
  const from=y===null?[side,3,z]:[side*3,y,z],axis=y===null?[0,-1,0]:[-side,0,0];
  const hit=orientedMeshContact(mesh,[0,0,0],b,1,from,axis,4);
  return {slot,at:V.add(from,V.mul(axis,hit.distance)),normal:hit.normal||V.mul(axis,-1)};
 });
}
function plateAxes(normal,b){
 const n=V.unit(mountToWorld(normal,[0,0,0],b,1)),x=V.unit(V.cross(Math.abs(V.dot(b[1],n))>.92?b[2]:b[1],n));
 return [x,V.cross(n,x),n];
}
function drawSundialSmoke(r,base,n,b,scale,time,slot,strength){
 if(!r.card)return;
 const direction=V.unit(V.add(V.mul(n,.55),V.add(V.mul(b[1],.7),V.mul(b[2],-.35))));
 const last=Math.floor(time*7);
 for(let k=last;k>last-20;k--){
  const u=(time-k/7)/2.9,a=k*2.4+slot*1.77,spread=scale*u*u*.16;
  const pos=V.add(base,V.add(V.mul(direction,scale*(.05+u*1.15)),V.add(V.mul(b[0],spread*Math.cos(a)),V.mul(b[2],spread*Math.sin(a)))));
  r.card('vent-smoke/'+(((slot+k)%3+3)%3),pos,scale*(.07+u*.36),a+u,k%2?1:-1,strength*(1-u)**1.35*Math.min(1,u*18),true);
 }
}
// Rolling flame over a fire seat, leaning the way the smoke goes.
function drawSundialFlame(r,base,n,b,size,time,slot){
 for(let k=0;k<5;k++){
  const u=(time*(1.05+slot*.06)+k/5+slot*.13)%1,sway=Math.sin(time*5+k*2+slot)*.06;
  const pos=V.add(base,V.add(V.mul(n,size*(.10+.18*u)),V.add(V.mul(b[1],size*.75*u),V.mul(b[0],size*sway))));
  r.card?.('art/fx-detonation.webp',pos,size*(.95-.5*u),k*1.3+u*.7,k%2?1:-1,.95*(1-u)**1.2*Math.min(1,u*9),true);
 }
}
function sundialFireCount(e){
 const share=e.health/e.maxHealth;
 return share<=sundialFireLines[1]?6:share<=sundialFireLines[0]?2:0;
}
function sundialSoot(e){
 return [...sundialSeats.flatMap(([at],i)=>e.fittingHealth?.['t'+i]===0?[{key:'g'+i,at,size:.42}]:[]),
  ...sundialFireSeats().slice(0,sundialFireCount(e)).map(({at,slot})=>({key:'f'+slot,at,size:.85}))];
}
function drawSundialWounds(e,r,b,range,time){
 if(!e.gunDeck||range>3200)return;
 for(const {at,slot} of sundialSeats.map(([at],slot)=>({at,slot}))){
  if(e.fittingHealth?.['t'+slot]!==0)continue;
  const base=mountToWorld(V.add(at,[0,.06,0]),e.pos,b,e.scale);
  drawHullFire(r,V.add(at,[0,.05,0]),slot,e.pos,b,e.scale*.62,time,e.scale);
  drawSundialFlame(r,base,b[1],b,e.scale*.17,time,slot);
  if(range<1500)drawSundialSmoke(r,base,b[1],b,e.scale,time+slot*.37,slot,.62);
 }
 const count=sundialFireCount(e),dying=e.health/e.maxHealth<.12;
 for(const {at,normal,slot} of sundialFireSeats().slice(0,count)){
  const axes=plateAxes(normal,b),base=mountToWorld(at,e.pos,b,e.scale);
  if(range<1300)r.mesh('sundial-scar-'+slot%4,()=>Landmarks.splitPlate(slot%4),base,e.scale*1.25,axes);
  const seat=V.add(at,V.mul(normal,.05));
  drawHullFire(r,seat,slot,e.pos,b,e.scale*(dying?1.35:1),time,e.scale);
  drawSundialFlame(r,base,axes[2],b,e.scale*(dying?.52:.36),time,slot);
  if(range<1500)drawSundialSmoke(r,base,axes[2],b,e.scale*1.2,time+slot*.53,slot,.8);
 }
}
// A lost gun leaves its burnt-out house on the ring.
function drawSundialGunWreck(r,gun,slot){
 r.mesh('sundial-gun-wreck-'+slot%2,()=>Landmarks.sundialGunWreck(slot%2),gun.anchor,gun.size,gun.b);
}
