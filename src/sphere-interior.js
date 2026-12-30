'use strict';

// The receiving airlock and city have their own coordinate system and sun.
const innerInlet=[-25000,0,0],innerCity=[-18412,0,18955];
const innerSun={pos:[0,0,0],radius:2000,color:'#c8ffbe',choir:true};
const innerDebris={name:'Choir mantle',fragmentName:'Choir mantle fragment',pos:innerSun.pos,r:80000,reach:2000,empty:.5,ore:'Alien Organisms'};
const innerFragments=[[.6,.2,-.2,90],[.2,.8,.3,60],[-.3,-.3,.8,30],[-.6,-.8,.7,10]];
const innerDebrisOpenings=[{pos:innerCity,r:8000},{pos:innerInlet,r:300},{pos:innerSun.pos,r:10000}];
function innerDebrisExcluded(pos,r){
 return innerDebrisOpenings.some(gap=>dist(pos,gap.pos)<gap.r+r);
}
function updateInnerDebris(dt){
 streamSurveyStones('Choir sphere','mantleCell',[innerDebris],innerFragments,innerDebrisExcluded);
 const at=flight.pos;
 if(V.len(at)>innerDebris.r+150||innerDebrisExcluded(at,-150)){delete flight.mantleDrift;return}
 flight.mantleDrift=driftingFragments(flight.mantleDrift,dt,'Choir mantle',10,150,10,2);
}
function drawInnerDrift(r){
 for(const piece of flight.mantleDrift||[]){
  if(V.len(piece.pos)>innerDebris.r||innerDebrisExcluded(piece.pos,piece.size))continue;
  const size=piece.size*smoothStep(clamp((150-dist(piece.pos,flight.pos))/25,0,1));
  if(size>.05)r.mesh('loose choir chip '+piece.model,()=>Landmarks.mantleFragment(piece.model,true),piece.pos,size,V.basis(piece.yaw,.26,piece.roll),3,'#ffffff','art/material-rock.webp');
 }
}
const innerCrystals=[
 [-12155.06,0.66,17538.96],
 [-16247.31,0.66,24563.04],
 [-23351.99,0.66,22568.33],
 [-24787.49,0.66,17654.23],
 [-18156.79,0.66,13442.07]
];
const innerPlatforms=[
 [-12505.16,-28.65,15998.43],[-10607.89,-28.65,17178.33],[-11793.13,-28.65,19073.49],
 [-14779.8,-28.65,23934.01],[-15594.19,-28.65,26014.53],[-17673.6,-28.65,25194.5],
 [-22406.53,-28.65,23839.74],[-24616.92,-28.65,23514.24],[-24285.67,-28.65,21303.66],
 [-25125.96,-28.65,19198.24],[-26330.45,-28.65,17316.49],[-24444.78,-28.65,16116.21],
 [-19720.0,-28.65,13294.49],[-18011.56,-28.65,11854.69],[-16575.42,-28.65,13567.56]
];
// Solar archetype hit points, expressed on the same gauge as incoming rounds.
const innerCrystalHull=75000*.15,innerPlatformHull=150000*.15;
const innerSeconds={...sphereLossSeconds,"innerRoof":6.72,"innerLight":5.84,"innerShell":7.6,"innerWork":10.0,"innerBearing":7.2,"innerFleet":8.32,"innerRadar":4.88,"innerWake":6.96,"innerSplit":6.64,"innerPair":3.36,"innerDebt":6.32,"innerStreets":5.52,"innerGlass":7.76,"innerBusy":7.6,"innerFive":7.76,"innerCover":7.52,"innerFirst":6.56,"innerSecond":5.6};
const innerIntro=['innerRoof','innerLight','innerShell','innerWork','innerBearing','innerFleet','innerRadar','innerWake','innerSplit','innerPair','innerDebt'];
function innerSphereActive(){return p?.system==='Omicron Major'&&expeditionLeg()==='sphereCity'&&!!p.mission.insideWall}
function restoreSphereEntry(){
 const s=p.mission.expeditionState;
 // A pre-handoff autosave can contain the outer lock's local coordinates,
 // velocities and combat contacts. The actual entry is 25 km from there.
 if(!innerSphereActive()||s?.innerFlight?.clock!==0||s.innerCheckpoint||
    !p.loc?.pos||Math.hypot(...p.loc.pos)>1000)return;
 delete p.mission.expeditionState;
 Object.assign(p.loc,{pos:V.add(innerInlet,[0,0,440]),yaw:0,pitch:0,roll:0});
}
function placeInnerSphere(){
 world=[];hazardZones=[{name:'Central star corona',kind:'radiation',pos:[0,0,0],r:11000,star:{lethalRadius:10000}}];
 add('lairHull','Receiving airlock',innerInlet.slice(),{spherePart:'outerAirlock',pitch:Math.PI/2,r:650});
 add('lairHull','Choir city',innerCity.slice(),{spherePart:'sphereCity',r:6100,scale:2.1});
 flight.pos=V.add(innerInlet,[0,0,440]);
 flight.direction=V.basis();
}
function innerSeal(s){
 const field=world.find(q=>q.spherePart==='cityField');
 if(!field&&s.innerFlight.opened==null)add('lairHull','City shield',innerCity.slice(),{spherePart:'cityField',r:4650,scale:4650/920});
 if(field&&s.innerFlight.opened!=null)world=world.filter(q=>q!==field);
}
function buildInnerSphere(s){
 const r=s.innerFlight,wing=p.mission.sphereWing;
 // Earlier saves could queue the first sight of the shield on the automated
 // approach, after Kade had already announced its collapse.
 if(r.opened!=null){
  const collapse=r.calls.indexOf('innerSecond');
  r.calls=r.calls.filter((key,i)=>i<collapse||!['innerStreets','innerGlass'].includes(key));
 }else if(r.marked){
  // Previous perimeter saves could also leave the first sight of the
  // city queued behind the attack order. Finish an exchange in progress.
  const sight=r.calls.indexOf('innerStreets');
  if(sight>0&&sight>r.calls.indexOf('innerBusy'))r.calls=r.calls.filter(key=>key!=='innerStreets'&&key!=='innerGlass');
 }
 if(!r.solarHull){
  // Older flight records saved current hull without a maximum. Keep the
  // fraction already destroyed, including in the entry checkpoint on retry.
  for(const [role,ship] of Object.entries(s.ships)){
   if(!Number.isFinite(ship.health))continue;
   if(/^crystal[0-4]$/.test(role))ship.health=ship.health/920*innerCrystalHull;
   if(/^cityGun\d+$/.test(role))ship.health=ship.health/1500*innerPlatformHull;
  }
  r.solarHull=true;
 }
 innerSeal(s);
 const pilots=[...sortieOfficers.map(([role,name,,model],i)=>[role,name,model,25*(i+1)])];
 for(const [group,[name]] of sortiePairs.entries())for(let i=0;i<2;i++){
  const role='sortie'+group+'-'+i;
  if(wing[role])pilots.push([role,name+(i?' Two':' Lead'),'Anubis',[-100,-50,-75,-25][group],group,i]);
 }
 for(const [role,name,type,height,group,i] of pilots){
  const slot=[group==null?0:group%2?65:-65,height,i?-60:0];
  spawnSphereEscort(role,name,type,V.add(innerInlet,V.add(slot,[0,0,540])),{innerSlot:slot,innerGroup:group,passSlot:i||0},wing[role]);
 }
 for(const [i,pos] of innerCrystals.entries())rescueActor('crystal'+i,'City power crystal '+(i+1),39,pos.slice(),innerCrystalHull,true,
  {innerCrystal:i,spherePart:'cityPowerSupply',r:485,scale:1,structure:true,shield:0,faction:'Nomads'});
 for(const [i,pos] of innerPlatforms.entries()){
  const platform=rescueActor('cityGun'+i,'Choir gun platform '+(i+1),39,pos.slice(),innerPlatformHull,true,
   {cityGun:i,spherePart:'cityGun',r:470,scale:1,structure:true,shield:0,blockadeFoe:true,faction:'Nomads',gunIndex:sphereTowerGuns.city.index});
  if(platform?.scanReport&&platform.scanReport.weapons?.length!==8){
   const weapons=scanWeaponRows(platform),active=weapons.find(row=>row.condition!==0);
   Object.assign(platform.scanReport,{weapons,weapon:active?.name||'No operational guns',weaponClass:active?.tier,
    launchers:[],ship:platform.name,capacitor:null,shieldType:'No shield fitted'});
   observeWare('gun',platform.gunIndex,'Ship scan');
  }
  if(platform?.scanReport)observeContact(platform,'Ship scan');
 }
 for(const wave of r.raids||[]){
  if(wave.goal){buildCityPatrol(s,wave);continue}
  const gun=U.guns.findIndex(g=>g.name==='Ghost Current');
  for(let i=0;i<wave.count;i++){
   const role='innerRaid'+wave.id+'-'+i;
   rescueActor(role,'Choir city interceptor '+(wave.id+1)+' · '+(i+1),38,V.add(wave.at,[(i%3-1)*67,40*Math.floor(i/3),i*30]),285,true,
    {innerRaid:wave.id,passSlot:i,shield:0,faction:'Nomads',gunIndex:gun,gunLoadout:[gun,gun,gun]});
  }
 }
 return innerObjective(s);
}
function maskedByCityField(e,from=flight.pos){
 if(e?.innerCrystal==null||!innerSphereActive())return false;
 const field=world.find(o=>o.spherePart==='cityField');
 if(!field)return false;
 const delta=V.sub(e.pos,from),range=V.len(delta);
 return range>0&&!!sphereContact(field,from,V.mul(delta,1/range),range);
}
function innerObjective(s){
 const r=s.innerFlight;
 if(r.opened!=null)return null;
 if(s.phase==='feeds'){
  const crystals=expeditionShips().filter(e=>e.innerCrystal!=null);
  return nearest(crystals.filter(e=>!maskedByCityField(e)))||nearest(crystals);
 }
 return r.bearing?world.find(e=>e.spherePart==='sphereCity'):null;
}
function innerSupplyMarked(e){
 if(e?.innerCrystal==null||e.dead)return false;
 const r=p?.mission?.expeditionState?.innerFlight;
 return !!r?.marked&&r.opened==null;
}
function innerSupplyLosses(s){return s.lost.filter(k=>/^crystal[0-4]$/.test(k)).length}
function recordInnerSupplyLoss(s){
 const r=s.innerFlight;
 if(!r.intro||r.first)return;
 const total=innerSupplyLosses(s);
 if(total<=(r.lossesAtBriefing||0))return;
 r.first=true;
 // Ward can cancel an armed timer. If Rook fires from outside the 9 km
 // perimeter, crossing it later can still start the tactical briefing.
 r.briefingCancelled=r.near!=null&&!r.marked;
 queueFlightOrders(r,'innerFirst');
}
function innerVictim(e,s){
 const r=s.innerFlight;
 if(r.opened!=null||e.innerCrystal!=null)return null;
 if(e.cityGun!=null){
  if(!r.bearing)return null;
  return nearest([flight,...expeditionShips().filter(q=>!q.expeditionFoe)],e.pos);
 }
 if(e.innerRaid!=null)return sphereFighterTarget(e,r);
 return nearest(expeditionHostiles().filter(q=>q.innerRaid!=null&&dist(q.pos,e.pos)<1800),e.pos);
}
// The city wings converge on the same intercept and cross again when
// recalled. Use actual travel, including ships that held still this step.
function separateInnerTraffic(traffic,playerFrom,dt){
 if(!(dt>0))return;
 const wings=traffic.filter(([e])=>e.expeditionRole&&isFlightVessel(e));
 for(const [e,start] of wings)e.vel=V.mul(V.sub(e.pos,start),1/dt);
 separateRidgeTraffic(wings,playerFrom,dt);
 const solids=flightActors().filter(q=>q.spherePart&&!q.dead);
 for(const [e,start] of wings){
  const delta=V.sub(e.pos,start),length=V.len(delta),radius=vesselReach(e);
  if(length<1e-6)continue;
  // A lateral break must also clear the gun platforms and the field.
  // The field is a continuous hemisphere between the visible meridians.
  const near=solids.filter(q=>dist(start,q.pos)<=q.r+radius+length);
  if(!near.length||cityPatrolClear(start,e.pos,near,radius,false,true))continue;
  let first;
  for(const q of near){
   const hit=q.spherePart==='cityField'?
    sphereContact({...q,r:q.r+radius},start,V.mul(delta,1/length),length):
    visitSphereHardware(q,(mesh,pos,basis,scale)=>sweepHullSphere(mesh,pos,V.sub(pos,delta),basis,scale,start,radius));
   if(hit&&(!first||hit.distance<first.distance))first=hit;
  }
  e.pos=start.slice();
  if(first){
   const t=clamp((first.distance-.1)/length,0,1);
   const end=V.add(start,V.sub(delta,V.mul(first.normal,(1-t)*V.dot(delta,first.normal))));
   if(cityPatrolClear(start,end,near,radius,false,true))e.pos=end;
  }
  e.vel=V.mul(V.sub(e.pos,start),1/dt);
 }
}
function moveInnerActor(e,s,dt){
 const r=s.innerFlight;
 if(e.cityGun!=null){
  if(r.bearing&&r.opened==null)updateSphereBattery(e,dt,sphereTowerGuns.city);
  return true;
 }
 if(e.spherePart)return true;
 if(r.opened!=null){
  if(e.innerRaid!=null){
   if(s.phase!=='stream')e.vel=[0,0,0];
  }else followWingSlot(e,dt,e.innerSlot);
  return true;
 }
 if(e.cityPatrol){
  updateSphereInterceptor(e,dt);
  if(flyCityPatrolArrival(e,s,dt))return true;
 }
 const victim=innerVictim(e,s);
 if(e.cityPatrol&&flySphereCombatStation(e,victim,dt))return true;
 if(r.split&&(e.expeditionRole==='kade'||e.expeditionRole==='ward')){
  // Both escort orders name the same port-aft point on the player's ship.
  // Leave one hull-width of clearance on each side while both are alive.
  const lead=e.expeditionRole==='kade',other=expeditionShip(lead?'ward':'kade');
  const clearance=other?(e.r+other.r)*(lead?-1:1):0;
  followWingSlot(e,dt,[-100+clearance,50,-200]);
  if(victim){
   prepareNpc(e);e.fire-=dt;
   const aim=intercept(victim,U.guns[e.gunIndex].projectileSpeed,e.pos)||victim.pos;
   updateNpcEquipment(e,V.unit(V.sub(aim,e.pos)),dt,victim);
   fireCombatSalvo(e,aim,victim,dt);
  }
  return true;
 }
 if(victim){
  if(dist(e.pos,victim.pos)>650){
   steerPatrol(e,victim.pos,e.innerRaid!=null?325:310,dt);
   if(e.cityPatrol&&dist(e.pos,victim.pos)<e.weaponBank.guard.range){
    updateNpcEquipment(e,V.unit(V.sub(victim.pos,e.pos)),dt,victim);
    fireSphereInterceptor(e,victim,dt);
   }
   return true;
  }
  return false;
 }
 if(e.cityPatrol)return flySpherePatrolWander(e,s,dt);
 if(e.innerRaid!=null)return true;
 if(r.depart&&e.expeditionRole!=='kade'&&e.expeditionRole!=='ward'){
  const dir=V.unit(V.sub(innerInlet,innerCity)),goal=V.add(innerCity,V.add(V.mul(dir,4900),e.innerSlot));
  steerPatrol(e,goal,310,dt);
 }else{e.vel=[0,0,0]}
 return true;
}
const innerCoupling=V.add(innerCity,[0,520,0]);
function innerOrders(s){
 const r=s.innerFlight;
 if(r.opened!=null)return ['Stand by on the core channel.',s.phase==='watch'?'Regroup with Kade':'Hypergate coupling'];
 if(cityHoldingCourse(getE(flight.auto))){
  if(s.phase==='feeds'||r.first&&r.briefingCancelled)return [r.first?'Break one more power crystal.':'Break any two of the five marked crystals.','Take manual control and change height to dodge fire.'];
  return ['Circling the perimeter while Ward draws off the patrol.','Take manual control to break away.'];
 }
 if(s.phase==='feeds')return [sphereAttackCue(true),innerSupplyLosses(s)+' / 2 broken · Two drop the city shield'];
 if(r.first&&r.briefingCancelled)return ['Break one more city power crystal.','1 / 2 broken · Two drop the city shield'];
 if(r.near!=null&&r.bearing)return ['Stay mobile while Ward draws off the patrol.',r.marked?'Watch for Kade’s five marks.':'Change height above the perimeter.'];
 return [r.bearing?'Fly to Ward’s coordinates. N → F2 to approach the city.':'Listen to the flight over the receiving lock.',innerObjective(s)?.name||''];
}
const cityPerimeter=9000;
function cityHoldingCourse(e){
 return e?.spherePart==='sphereCity'&&flight.auto===e.id&&flight.autoMode==='goto'&&
  p.mission?.expeditionState?.innerFlight?.near!=null&&dist(flight.pos,innerCity)<cityPerimeter+1000;
}
// Fly a rising arc outside the shield until the pilot breaks off. Aim
// ahead on the circumference, so the director and avoidance test agree.
function cityHoldingPoint(from){
 const offset=V.sub(from,innerCity),angle=Math.atan2(offset[2],offset[0])+.11;
 const radius=7900;
 const goal=[Math.cos(angle)*radius,1700+700*Math.sin(3*angle),Math.sin(angle)*radius];
 // A steep approach from either pole must not cut across the dome.
 const outward=V.unit(offset),lift=Math.max(0,6500-V.dot(goal,outward));
 return V.add(innerCity,V.add(goal,V.mul(outward,lift)));
}
function slowCityApproach(){
 flight.charge=0;flight.cruise=false;
}
function updateInnerSphere(s,dt){
 if(s.phase==='portalFilm'){advanceSphereFilm(s,dt);return}
 const r=s.innerFlight;r.clock+=dt;
 if(!s.innerCheckpoint&&mode==='flight'){save();s.innerCheckpoint=JSON.parse(JSON.stringify(p));save()}
 const destroyed=innerSupplyLosses(s);
 if(r.clock>=2&&!r.intro){r.intro=true;r.lossesAtBriefing=destroyed;queueFlightOrders(r,...innerIntro);save()}
 if(!r.bearing&&r.heard.includes('innerBearing')){r.bearing=true;selectExpedition(true);save()}
 if(!r.depart&&r.heard.includes('innerFleet')){r.depart=true;save()}
 if(!r.split&&r.heard.includes('innerSplit')){r.split=true;save()}
 const range=dist(flight.pos,innerCity);
 updateCityPatrols(s);
 if(range<cityPerimeter&&r.near==null){
  r.near=r.clock;
  if(cityHoldingCourse(getE(flight.auto)))slowCityApproach();
  if(r.bearing&&r.opened==null)notify('City perimeter · Keep moving and change height.');
  save();
 }
 // The rising holding arc can stay just outside 8 km through the entire
 // briefing. Establish the city and its shield before assigning targets.
 const briefingDue=r.near!=null&&r.clock-r.near>=60;
 if(!r.city&&!r.marked&&destroyed<2&&r.opened==null&&
    (range<8000||range<cityPerimeter&&(cityHoldingCourse(getE(flight.auto))||briefingDue))){
  r.city=true;queueFlightOrders(r,'innerStreets','innerGlass');save();
 }
 // Recover a hit saved between its damage event and the next flight update.
 if(!r.first&&destroyed>(r.lossesAtBriefing||0))recordInnerSupplyLoss(s);
 if(r.opened==null&&briefingDue&&!(r.briefingCancelled??r.first)&&!r.marked){
  r.marked=true;queueFlightOrders(r,'innerBusy','innerFive','innerCover');save()
 }
 if(r.opened==null&&destroyed>=2){
  r.opened=r.clock;queueFlightOrders(r,'innerSecond');expeditionPhase('commit',true);
 }
 // The five contacts are visible during the transmission. The attack order
 // enters the nav computer only when Kade finishes speaking.
 if(s.phase==='start'&&r.heard.includes('innerFive'))expeditionPhase('feeds',true);
 if(r.opened==null&&(s.phase==='feeds'||destroyed===1))recordSphereProgress(s,destroyed);
 if(mode==='flight')playFlightOrders(r,sphereTalk,innerSeconds);
 if(s.phase==='commit'&&r.heard.includes('innerSecond')){
  beginSphereFilm(s);return;
 }
 if(s.phase==='coupling'){
  const t=smoothStep(clamp(s.age/27,0,1)),top=V.add(innerCoupling,[0,270,0]);
  const path=V.mix(r.entry,top,t);path[1]+=Math.sin(t*Math.PI)*1100;
  const dir=V.unit(V.sub(innerCoupling,path));
  poseCoreLock(path,r.entryYaw+normAngle(Math.atan2(dir[0],dir[2])-r.entryYaw)*t,r.entryPitch+(Math.asin(dir[1])-r.entryPitch)*t,0);
  if(t===1&&r.heard.includes('committed')){
   p.folioMounted=false;p.cellCustody='Hypergate';sound('hypergate');effect3D('jump',innerCoupling,180);
   queueFlightOrders(r,'light','network','fold');beginCityTransfer(s,0);expeditionPhase('stream');
  }
 }else if(s.phase==='stream'){
  const arrived=advanceCityTransfer(s);
  if(arrived&&s.age>=24&&r.heard.includes('fold')){
   queueFlightOrders(r,'still','watch','where','home');expeditionPhase('watch');
  }
 }else if(s.phase==='watch'&&r.heard.includes('home'))finishExpeditionLeg();
}
function innerFinalCamera(chase){
 const s=expeditionState(),blend=smoothStep(clamp(s.age/2.25,0,1));
 if(s.phase==='stream')return blendCamera(chase,cityStreamCamera(s.age),blend);
 const after=s.phase==='watch',aim=after?V.mix(flight.pos,expeditionShip('kade')?.pos||flight.pos,.4):flight.pos;
 return blendCamera(chase,lookAt(V.add(aim,after?[50,24,-73]:[180,75,-220]),aim,.96),blend);
}
