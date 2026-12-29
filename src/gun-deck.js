'use strict';

// A flagship that fights Rook in stages: her deck guns, which can be shot off
// one by one, then the field they power and her hull. Every number belongs to
// the chapter. None of them looks at the pilot's ship, money or record.
const sundialSeats=[
 [[.883,.436,2.25],'Starboard bow gun'],[[-.883,.436,2.25],'Port bow gun'],
 [[.80,.575,1.30],'Starboard middle gun'],[[-.80,.575,1.30],'Port middle gun'],
 [[.85,.664,.307],'Starboard aft gun'],[[-.85,.664,.307],'Port aft gun']
];
const sundialHull=3200,sundialField=1000,deckFireLines=[.6,.3];
const sundialDeck={name:'Sundial',seats:sundialSeats,gunHull:220,damage:16,hull:sundialHull,formerHull:1600,field:sundialField,reach:1700,
 mesh:()=>Landmarks.sundial(true),
 // Side, height and station of each fire. A null height looks down on the deck.
 fires:[[-1,.10,1.62],[1,.12,1.05],[1,.10,2.55],[-1,.16,.42],[-.62,null,.80],[.60,null,1.80]],
 active:s=>!!s?.fieldDeparture?.battle};
// The torpedoes open her below the bridge and bring her field down. Her crew
// abandons her once the batteries are gone.
const margravineDeck={name:'Margravine',seats:[
  [[.91,.42,.64],'Starboard beam gun'],[[-.91,.42,-.88],'Port beam gun'],
  [[.79,.312,2.15],'Starboard bow gun'],[[-.79,.312,2.15],'Port bow gun'],[[0,.604,1.80],'Upper bow gun']
 ],gunHull:300,damage:18,refire:1.6,hull:4200,formerHull:1050,field:600,reach:1700,
 mesh:()=>Landmarks.margravine(),
 fires:[[.62,null,-1.02],[-.60,null,-1.15],[-1.6,.12,1.35],[1.6,.10,.10],[.30,null,1.02],[-1.6,.05,-1.9]],
 active:s=>s?.margravineRun?.breachedAt!=null&&s.phase==='attack'&&!margravineAbandoned(s)};
// The six ships of the Veil line. Rook fights whichever he picks, and her guns
// fail as her hull does: one at the first fires, the last at the second.
const veilDecks={};
function veilDeck(e){
 return veilDecks[e.name]??=e.veilFlagship?{veil:true,name:e.name,hull:6200,formerHull:6200,field:1050,
   seats:Landmarks.veilFlagship(e.name).batterySeats.map((at,i)=>[at,i?'Port gun':'Starboard gun']),mesh:()=>Landmarks.veilFlagship(e.name),
   fires:[[.30,null,.10],[-1,.10,1.10],[1,.10,-.90],[-.30,null,-1.20],[1,.10,1.60],[-1,.10,-.20]],gunHull:420,damage:16,refire:2.2,active:veilGunsActive}:
  {veil:true,name:e.name,hull:4600,formerHull:2450,field:520,
   seats:shipMesh(37).batterySeats.map((at,i)=>[at,i?'Port gun':'Starboard gun']),mesh:()=>shipMesh(37),
   fires:[[.30,null,-.20],[-1,.02,.20],[1,.02,-1.00],[-.32,null,-1.10],[1,.02,.75],[-1,.02,-1.50]],soot:.52,gunHull:300,damage:16,refire:2.2,active:veilGunsActive};
}
function gunDeckPlan(e){return e.krellFlag?sundialDeck:e.veilPicket!=null?veilDeck(e):margravineDeck}
// Kade and Shear, who fight beside Rook here.
function sundialDefender(e){
 return !!p.mission?.expeditionState?.fieldDeparture?.battle&&!e.expeditionFoe&&(e.expeditionRole==='kade'||!!e.expeditionRole?.startsWith('shear'));
}
function deckGunMounts(e,includeDestroyed=false){
 const plan=gunDeckPlan(e);
 return plan.seats.map(([,label],slot)=>({index:e.gunIndex,slot,key:'t'+slot,turret:true,label,
  spec:U.guns[e.gunIndex],hitPoints:plan.gunHull/.15})).filter(m=>includeDestroyed||e.fittingHealth?.[m.key]!==0);
}
function fitGunDeck(e,saved,fieldUp){
 if(!e||e.gunDeck)return;
 e.gunDeck=true;const plan=gunDeckPlan(e);
 // A save from before the stronger hull keeps the same share of it.
 e.health=saved?.health!=null?saved.hullRating?saved.health:saved.health*plan.hull/plan.formerHull:plan.hull;
 e.maxHealth=e.hullRating=plan.hull;e.maxShield=plan.field;
 if(!fieldUp)e.shield=0;
}
function deckGunOpen(e,mount){
 const point=npcMountPose(e,mount).targetPoint,delta=V.sub(point,flight.pos),range=V.len(delta);
 return !orientedMeshContact(vesselHullMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,flight.pos,V.mul(delta,1/range),range-3);
}
// A round that passes close by a live gun house still counts against it. The
// guns are small marks on a ship this size.
const deckGunMargin=6;
function deckGunGraze(e,from,axis,limit){
 let near=null;
 for(const mount of deckGunMounts(e)){
  const line=V.sub(npcMountPose(e,mount).targetPoint,from),along=V.dot(line,axis);
  if(along<=0||along>limit+deckGunMargin||near&&along>near.distance)continue;
  if(V.len(V.sub(line,V.mul(axis,along)))<deckGunMargin)near={distance:Math.min(along,limit),mount};
 }
 return near;
}
// How far a gun lies off the pilot's nose, as a cosine.
function deckGunBearing(e,mount){
 return V.dot(V.unit(V.sub(npcMountPose(e,mount).targetPoint,flight.pos)),V.basis(flight.yaw,flight.pitch,flight.roll)[2]);
}
// Put the sight on a gun the pilot can see. On a pass, move on to one still
// ahead of him, so he doesn't circle the gun he has just flown over. A gun chosen by hand stays chosen.
function sightDeckGun(e,guns,dt){
 if(focusId!==e.id)return;
 if(!guns.length){delete e.trackedGun;delete e.sightedGun;return}
 const held=guns.find(m=>m.key===e.trackedGun);
 e.sightClock=(e.sightClock??1)+dt;
 if(held&&e.sightClock<.4)return;
 e.sightClock=0;
 const clear=held&&deckGunOpen(e,held);
 // A manually selected or restored gun stays selected, but it can
 // still be hidden behind the keel. Keep its firing order current.
 if(held&&e.sightedGun!==held.key){e.gunsInView=clear;return}
 if(clear&&deckGunBearing(e,held)>.5){e.gunsInView=true;return}
 const range=m=>dist(npcMountPose(e,m).targetPoint,flight.pos),open=guns.filter(m=>deckGunOpen(e,m));
 e.gunsInView=!!open.length;
 const ahead=open.filter(m=>deckGunBearing(e,m)>.7);
 if(clear&&!ahead.length)return;
 const next=(ahead.length?ahead:open.length?open:guns).sort((a,b)=>range(a)-range(b))[0];
 e.trackedGun=e.sightedGun=next.key;
}
function updateSundial(e,s,dt){
 const r=s.fieldDeparture;
 if(!r.flagField){
  // The crew raises the field once the torpedoes have opened her side. In an
  // older save where Rook was already into her hull, it stays down.
  r.flagField=true;if(e.health>=e.maxHealth*.6)e.shield=sundialField;
  e.batteryReload=sundialSeats.map((_,i)=>.5+i*.5);save();
 }
 updateGunDeck(e,s,dt,fieldBattleTarget(e,s));
}
// Friend is whoever her guns turn on while Rook is out of reach.
function updateGunDeck(e,s,dt,friend){
 const plan=gunDeckPlan(e),guns=deckGunMounts(e);
 if(guns.length&&e.shield>0)e.shield=plan.field;
 sightDeckGun(e,guns,dt);
 const share=e.health/e.maxHealth;
 if(share<.12&&s.age>=(e.nextBlast??0)){
  const seats=deckFireSeats(e),seat=seats[Math.floor(s.age)%seats.length];
  e.nextBlast=s.age+1.5;
  const pos=mountToWorld(seat.at,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  effect3D('detonation',pos,22);soundAt('explosion',pos,{size:22});
 }
 const foe=dist(flight.pos,e.pos)<plan.reach?flight:friend;
 if(foe)updateDefenseBattery(e,foe,dt);
}
// Whether a shot fired now would strike the ship where the pilot is looking.
// Once he is firing, allow for the sight wandering a little.
function deckSightOn(e){
 const spec=gun(),speed=spec.projectileSpeed||600,point=aimSolution(e,speed,flight.pos,!!spec.beam);
 if(lookingBack()||!point||dist(flight.pos,point)>spec.range)return false;
 const aim=aimAt(fireFrame(),spec,flight.pos);if(aim.blind)return false;
 const off=V.dot(V.unit(V.sub(aim.hit,flight.pos)),V.unit(V.sub(point,flight.pos)));
 return aim.assist||off>Math.cos(pilotHeld('KeyJ')||mouse.fire||stick.fire?.16:.06);
}
// What the pilot has to shoot now, for the order plate and the Orders panel.
function gunDeckStage(e){
 const plan=e?.gunDeck&&!e.dead&&gunDeckPlan(e);
 if(!plan||!plan.active(p.mission?.expeditionState))return null;
 const guns=deckGunMounts(e),total=plan.seats.length;
 if(plan.veil){
  const left='Hull '+Math.ceil(100*e.health/e.maxHealth)+'%'+(guns.length?' · '+guns.length+' of '+total+' guns firing':' · her guns are silent');
  return {name:plan.name,left,order:'Attack the '+plan.name.replace('IDS ','')+'.',detail:left+'.'};
 }
 if(guns.length){
  const gun=guns.find(m=>m.key===e.trackedGun);
  return {name:plan.name+'’s '+(gun?gun.label.toLowerCase():'guns'),left:guns.length+' of '+total+' guns left',
   order:'Shoot out the '+plan.name+'’s guns.',
   detail:guns.length+' of '+total+' left'+(e.shield>0?' · her shield holds while they have power':'')+
    (e.gunsInView===false?' · rise above her deck to see them':'')+'.'};
 }
 if(e.shield>0)return {name:plan.name+'’s shield',left:'Shield '+Math.ceil(100*e.shield/plan.field)+'%',
  order:'Break the '+plan.name+'’s shield.',detail:'Her guns are silent and the shield can’t recharge.'};
 const hull=Math.ceil(100*e.health/e.maxHealth)+'%';
 return {name:plan.name+'’s hull',left:'Hull '+hull,order:'Finish the '+plan.name+'.',detail:'Her shield is down. Hull at '+hull+'.'};
}

// Fires sit on the same plates the pilot sees: two at sixty percent hull, all
// six at thirty.
function deckFireSeats(e){
 const plan=gunDeckPlan(e);if(plan.fireSeats)return plan.fireSeats;
 const mesh=plan.mesh(),b=V.basis();
 return plan.fireSeats=plan.fires.map(([side,y,z],slot)=>{
  const from=y===null?[side,3,z]:[side*3,y,z],axis=y===null?[0,-1,0]:[-side,0,0];
  const hit=orientedMeshContact(mesh,[0,0,0],b,1,from,axis,4);
  return {slot,at:V.add(from,V.mul(axis,hit.distance)),normal:hit.normal||V.mul(axis,-1)};
 });
}
function plateAxes(normal,b){
 const n=V.unit(mountToWorld(normal,[0,0,0],b,1)),x=V.unit(V.cross(Math.abs(V.dot(b[1],n))>.92?b[2]:b[1],n));
 return [x,V.cross(n,x),n];
}
function drawDeckSmoke(r,base,n,b,scale,time,slot,strength){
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
function drawDeckFlame(r,base,n,b,size,time,slot){
 for(let k=0;k<5;k++){
  const u=(time*(1.05+slot*.06)+k/5+slot*.13)%1,sway=Math.sin(time*5+k*2+slot)*.06;
  const pos=V.add(base,V.add(V.mul(n,size*(.10+.18*u)),V.add(V.mul(b[1],size*.75*u),V.mul(b[0],size*sway))));
  r.card?.('art/fx-detonation.webp',pos,size*(.95-.5*u),k*1.3+u*.7,k%2?1:-1,.95*(1-u)**1.2*Math.min(1,u*9),true);
 }
}
function deckFireCount(e){
 const share=e.health/e.maxHealth;
 return share<=deckFireLines[1]?6:share<=deckFireLines[0]?2:0;
}
function deckSoot(e){
 return [...gunDeckPlan(e).seats.flatMap(([at],i)=>e.fittingHealth?.['t'+i]===0?[{key:'g'+i,at,size:.42*(gunDeckPlan(e).soot??1)}]:[]),
  ...deckFireSeats(e).slice(0,deckFireCount(e)).map(({at,slot})=>({key:'f'+slot,at,size:.85*(gunDeckPlan(e).soot??1)}))];
}
// One mesh for each state of a hull that several ships share.
function deckWoundKey(e){return e?.gunDeck?deckSoot(e).map(v=>'/'+v.key).join(''):''}
function deckWoundMesh(e,mesh){return Landmarks.woundedHull(mesh,deckFireCount(e)===6,deckSoot(e),lit=>lit>=.3)}
function drawDeckWounds(e,r,b,range,time){
 if(!e.gunDeck||range>3200)return;
 for(const {at,slot} of gunDeckPlan(e).seats.map(([at],slot)=>({at,slot}))){
  if(e.fittingHealth?.['t'+slot]!==0)continue;
  const base=mountToWorld(V.add(at,[0,.06,0]),e.pos,b,e.scale);
  drawHullFire(r,V.add(at,[0,.05,0]),slot,e.pos,b,e.scale*.62,time,e.scale);
  drawDeckFlame(r,base,b[1],b,e.scale*.17,time,slot);
  if(range<1500)drawDeckSmoke(r,base,b[1],b,e.scale,time+slot*.37,slot,.62);
 }
 const count=deckFireCount(e),dying=e.health/e.maxHealth<.12;
 for(const {at,normal,slot} of deckFireSeats(e).slice(0,count)){
  const axes=plateAxes(normal,b),base=mountToWorld(at,e.pos,b,e.scale);
  if(range<1300)r.mesh('sundial-scar-'+slot%4,()=>Landmarks.splitPlate(slot%4),base,e.scale*1.25,axes);
  const seat=V.add(at,V.mul(normal,.05));
  drawHullFire(r,seat,slot,e.pos,b,e.scale*(dying?1.35:1),time,e.scale);
  drawDeckFlame(r,base,axes[2],b,e.scale*(dying?.52:.36),time,slot);
  if(range<1500)drawDeckSmoke(r,base,axes[2],b,e.scale*1.2,time+slot*.53,slot,.8);
 }
}
// A lost gun leaves its burnt-out house on the ring.
function drawDeckGunWreck(r,gun,slot){
 r.mesh('deck-gun-wreck-'+slot%2,()=>Landmarks.deckGunWreck(slot%2),gun.anchor,gun.size,gun.b);
}
// Her own plates carry the soot and the dark windows. Keep one replaceable
// buffer for each piece, as the Sundial does.
function drawMargravineHull(e,r,key,build,pos,scale,axes){
 const dark=!!e.gunDeck&&deckFireCount(e)===6,soot=e.gunDeck?deckSoot(e):[];
 if(!dark&&!soot.length){r.mesh(key,build,pos,scale,axes);return}
 const open=key+'-scorched',last=r.cache?.get(open),signature=(dark?'dark':'')+soot.map(v=>'/'+v.key).join('');
 if(last&&last.m.breachKey!==signature){if(last.buf)r.gl.deleteBuffer(last.buf);r.cache.delete(open)}
 r.mesh(open,()=>{const m=Landmarks.woundedHull(build(),dark,soot,lit=>lit>=.45);m.breachKey=signature;return m},pos,scale,axes);
}
