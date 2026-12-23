'use strict';

const outerGateFix=[9493,7100,10625],outerMoonFix=[5430,3500,5290],outerLockFix=[0,0,0];
const outerFeeds=[[1000,-150,1000],[-1000,-150,1000],[1000,-150,-1000],[-1000,-150,-1000]];
const outerWatches=[[-1689,500,-1586],[2127,100,2066],[-1732,500,2081],[1955,500,-1887]];
const outerBatterySites=[
 [-700,-300,-700,-90,45,0],[700,-300,-700,-90,-45,0],[-700,-300,700,90,45,180],[700,-300,700,90,-45,180],
 [-1300,-300,-1300,90,-45,180],[1300,-300,-1300,90,45,180],[-1300,-300,1300,-90,-45,0],[1300,-300,1300,-90,45,0],
 [-225,-225,925,160,0,90],[225,-225,-925,-160,0,-90],[-225,-225,-1085,160,0,90],[-926,-225,-225,70,0,90],
 [-1085,-225,235,-70,0,-90],[235,-225,1085,-160,0,-90],[925,-225,225,-70,0,-90],[1085,-225,-235,70,0,90]
];
const outerBatteryFrames=[];
function outerBatteryBasis(i){return outerBatteryFrames[i]??=riftRockBasis(outerBatterySites[i].slice(3))}
const outerStar={pos:[-32480,12000,-6630],radius:2000,lightPos:[-32480,12000,-6630]};
// Bake a world-space mask once per graphics context. The lamp and the
// bases are in different frames (shell origin 175 m below the lock).
function wallShadowMap(){
 const map=document.createElement('canvas');
 map.width=map.height=2048;
 const ctx=map.getContext('2d'),span=81920;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,map.width,map.height);
 ctx.scale(map.width/span,map.height/span);ctx.translate(span/2,span/2);
 const [sx,sy,sz]=outerStar.lightPos;
 for(const {base:[x,y,z],w,h} of Landmarks.sphereShell().wallSites){
  const k=h/(sy+175-y-h),dx=(x-sx)*k,dz=(z-sz)*k;
  ctx.save();ctx.translate(x,z);ctx.rotate(Math.atan2(dz,dx));
  const length=Math.hypot(dx,dz),fade=ctx.createLinearGradient(0,0,length,0);
  fade.addColorStop(0,'#252525');fade.addColorStop(.7,'#606060');fade.addColorStop(1,'#999');
  ctx.fillStyle=fade;
  ctx.beginPath();
  for(const [t,r] of [[0,-1.65],[.22,-.86],[1,-.13],[1,.13],[.22,.86],[0,1.65]])ctx.lineTo(length*t,w*r);
  ctx.closePath();ctx.fill();
  const foot=ctx.createRadialGradient(0,0,1.3*w,0,0,2.3*w);
  foot.addColorStop(0,'rgba(0,0,0,.83)');foot.addColorStop(1,'transparent');
  ctx.fillStyle=foot;ctx.fillRect(-2.3*w,-2.3*w,4.6*w,4.6*w);
  ctx.restore();
 }
 return map;
}
const outerGeneratorHull=50000*.15;
const outerTowerHull=1e35;
const outerSeconds={...sphereLossSeconds,outerSight:8.08,outerWall:8.64,outerWay:4.24,outerCourse:7.76,outerLock:8.32,outerAssign:9.12,outerOne:2.72,outerTwo:6.32,
 outerThree:6.56,outerDrop:4.16,outerDoor:6.48,outerReply:1.84,outerLostAmber:3.68,outerLostKiln:4.08,outerLostLantern:3.84};
const outerDockCalls={ridgeCross:evacuationTalk.ridgeCross,run:evacuationTalk.run,outerReply:sphereTalk.outerReply};
const outerDockCallSeconds={ridgeCross:3.84,run:5.44,outerReply:1.84};
function outerSphereActive(){return p?.system==='Omicron Major'&&expeditionLeg()==='sphereBarrier'&&!!p.mission?.sphereWing}
// The gate opens above the dense layer. Let the far rim hold its silhouette
// against the sky while the trench keeps its original visibility. This is
// optical only, never change the interception or contact ranges.
function outerSphereViewFog(eye,local){
 const above=smoothStep(clamp((eye[1]-1100)/4800,0,1));
 // The outer cloud stops at the inlet. Let the distant city resolve
 // behind the leaves as they retract without changing sensor range.
 if(local.density&&eye[1]<320&&outerLockWindow(eye)){
  const inside=smoothStep(clamp((320-eye[1])/300,0,1))*
   smoothStep(clamp((260-Math.hypot(eye[0],eye[2]))/90,0,1));
  if(inside)return {...local,density:local.density*(1-inside)};
 }
 if(!local.density||!above)return local;
 return {...local,density:local.density*(1-.92*above)};
}
function placeOuterSphere(){
 const gate=expeditionPortal('gate','Omicron Minor');
 world=gate?[gate]:[];
 // The reciprocal gate releases the ship along its inward normal. Use the
 // same bearing as the wing, including the descent to the moon. A negative
 // outward pitch used to send the whole view up into empty cloud.
 const axis=V.unit(V.sub(outerMoonFix,outerGateFix));
 if(gate)Object.assign(gate,{pos:outerGateFix.slice(),yaw:Math.atan2(-axis[0],-axis[2]),pitch:-Math.asin(axis[1]),roll:-6*Math.PI/180,choirGate:true,scale:84,r:258});
 hazardZones=[{name:'Choir boundary cloud',kind:'nebula',pos:[-941,0,-1476],r:50000,color:'#3c5050',visibility:19500,fogNear:1000,cloudScatter:true,pockets:[]},
  {name:'Ochre moon atmosphere',kind:'heat',pos:[9336,3500,4509],r:800,star:{lethalRadius:800}}];
 add('planet','Ochre moon',[9336,3500,4509],{r:600,scale:600,spin:.02,texture:'desert',uninhabited:true});
 add('lairHull','Outer surface of the sphere',[0,-175,0],{spherePart:'sphereShell',r:96000});
 add('lairHull','Outer airlock',outerLockFix.slice(),{spherePart:'outerAirlock',exteriorAirlock:true,r:650});
 flight.pos=V.add(outerGateFix,V.mul(axis,180));
 flight.yaw=Math.atan2(axis[0],axis[2]);flight.pitch=Math.asin(axis[1]);
}
// Seven measured hinge keys from the original ten-leaf pressure door.
const outerDoorKeys=[[0,0],[.7,.37682],[7/6,.61602],[1.6,.82560],[31/15,1.03779],[2.6,1.26622],[10/3,1.56628]];
const outerDoorDuration=outerDoorKeys.at(-1)[0];
function outerDoorAngle(time){
 for(let i=1;i<outerDoorKeys.length;i++){
  const [end,angle]=outerDoorKeys[i],[start,previous]=outerDoorKeys[i-1];
  if(time<=end)return previous+(angle-previous)*clamp((time-start)/(end-start),0,1);
 }
 return outerDoorKeys.at(-1)[1];
}
function outerDoorTravel(s){
 const r=s.outerFlight;
 // Older saves had an unobstructed passage as soon as the shield dropped.
 // A ship already approaching or inside must retain clearance on its first frame.
 return r.doorTravel??(s.phase==='cross'&&(r.lock||dist(flight.pos,outerLockFix)<=600)?outerDoorDuration:0);
}
function updateOuterDoor(s,dt){
 const r=s.outerFlight,travel=outerDoorTravel(s);
 // The casing has a 650 m bounding radius. Keep a 50 m margin
 // outside the activation radius so drifting across it won't chatter the latch.
 const near=dist(flight.pos,outerLockFix)<=(r.doorOpening?650:600);
 const opening=!!((r.cutAt!=null||s.phase==='cross')&&(near||r.lock));
 const next=clamp(travel+(opening?dt:-dt),0,outerDoorDuration);
 if(next!==travel&&opening!==r.doorOpening)soundAt(opening?'pressureOpen':'pressureClose',outerLockFix);
 r.doorOpening=opening;r.doorTravel=next;
}
let outerDoorLastTime,outerDoorPoses;
function visitOuterDoor(e,visit){
 const time=outerDoorTravel(expeditionState());
 if(time!==outerDoorLastTime){
  const angle=outerDoorAngle(time),c=Math.cos(angle),s=Math.sin(angle);
  outerDoorPoses=Array.from({length:10},(_,i)=>{
   const az=i*Math.PI/5,x=Math.sin(az),z=Math.cos(az);
   return {hinge:[129.142*x,22.996,129.142*z],basis:[[z,0,-x],[-s*x,c,-s*z],[c*x,s,c*z]]};
  });
  outerDoorLastTime=time;
 }
 // The exterior root has the system's identity orientation and metre scale.
 visit('outerPressureSeat',e.pos,spherePartBasis(e));
 for(const {hinge,basis} of outerDoorPoses)visit('outerPressureLeaf',V.add(e.pos,hinge),basis);
}
const outerDoorFieldBasis=[[1,0,0],[0,0,1],[0,-1,0]];
const outerDoorSill=Array.from({length:10},(_,i)=>{
 const angle=(i+.5)*Math.PI/5,r=129.142/Math.cos(Math.PI/10);
 return [Math.sin(angle)*r,22.996,Math.cos(angle)*r];
});
function drawOuterDoorLight(r,s){
 if(s.phase!=='cross')return;
 const travel=outerDoorTravel(s),intensity=smoothStep(clamp((outerDoorAngle(travel)-1.05)/.51628,0,1));
 if(!intensity)return;
 // Both lights sit on the original door's own two effect sockets.
 // The clear centre leaves the folded panels and the descending ship visible.
 for(const [depth,radius,gain] of [[0,165,1],[-129.556,130,.5]]){
  r.field?.({kind:'airlockRim',pos:[0,depth,0],basis:outerDoorFieldBasis,radius,
   charge:intensity*gain,phase:s.outerFlight.clock,sill:outerDoorSill});
 }
}
function outerSphereSeals(s){
 const shield=world.find(e=>e.spherePart==='outerDome');
 if(s.phase!=='cross'&&!shield)add('lairHull','Pale shield above the airlock',[0,-75,0],{spherePart:'outerDome',r:301});
 if(s.phase==='cross'&&shield)world=world.filter(e=>e!==shield);
}
function buildOuterSphere(s){
 const r=s.outerFlight,wing=p.mission.sphereWing,pulse=U.guns.findIndex(g=>g.registry==='Nomad Laser D10');
 const oldDifficulty={109:'Cadet',160:'Normal',216:'Ace'}[r.guardHull];
 if(!r.guardHull||oldDifficulty){
  const oldHull=r.guardHull||275;
  r.guardHull=sphereInterceptorHull(oldDifficulty);
  for(const [role,ship] of Object.entries(s.ships)){
   if(!/^outer[0-3]-[0-2]$/.test(role)||!Number.isFinite(ship.health))continue;
   ship.health=r.guardHull*clamp(ship.health/oldHull,0,1);
   if(ship.maxHealth!=null)ship.maxHealth=r.guardHull;
   const report=ship.scanReport;
   if(report?.maxHull>0){
    report.hull=r.guardHull*clamp(report.hull/report.maxHull,0,1);report.maxHull=r.guardHull;
   }
  }
 }
 if(!r.generatorHull){
  for(const [role,record] of Object.entries(s.ships)){
   if(/^feed[0-3]$/.test(role)&&Number.isFinite(record.health))record.health=record.health/670*outerGeneratorHull;
  }
  r.generatorHull=true;
 }
 if(!r.permanentPlatforms){
  // Old flight records put all damage on the plinth. Keep it on the fitted emitter.
  for(let i=0;i<outerBatterySites.length;i++){
   const role='outerBattery'+i,old=s.ships[role],lost=s.lost.indexOf(role);
   if(lost>=0){s.lost.splice(lost,1);s.ships[role]={fittingHealth:{t0:0}}}
   else if(Number.isFinite(old?.health)){
    (old.fittingHealth??={}).t0=clamp(old.health/630,0,1)*sphereTowerGuns.wall.hitPoints*.15;
    delete old.health;
   }
  }
  r.permanentPlatforms=true;
 }
 outerSphereSeals(s);
 const entry=s.origin??=flight.pos.slice();
 const forward=V.unit(V.sub(outerMoonFix,outerGateFix));
 const yaw=Math.atan2(forward[0],forward[2]),pitch=Math.asin(forward[1]);
 const frame=V.basis(yaw,pitch);
 // Rook takes point beyond the gate. Orrel's old command slot is now
 // Rook's own cockpit, so give him the clear port quarter opposite Otto.
 for(const [role,name,,type,slot] of sortieOfficers)spawnWing(role,name,type,role==='orrel'?[-53,-31,-109]:slot);
 for(const [g,[name,,slot]] of sortiePairs.entries())for(let i=0;i<2;i++){
  const role='sortie'+g+'-'+i;if(!wing[role])continue;
  spawnWing(role,(g===0?'Reserve bomber · ':'')+name+(i?' Two':' Lead'),'Anubis',V.add(slot,[i*-45,0,i*14]),g,i);
 }
 function spawnWing(role,name,type,slot,group,passSlot=0){
  const seat=wing[role]?.escortFit?.gateSeat||homeGateSeat(role);
  const pos=mountToWorld(seat,entry,frame,1);
  // Open out in the same lanes until the moon order. Sending ships
  // directly back to their old patrol offsets crossed the two rear ranks.
  const lane=mountToWorld([seat[0]*4,seat[1]*3,seat[2]],outerMoonFix,frame,1);
  spawnSphereEscort(role,name,type,pos,{outerSlot:slot,outerLane:lane,outerPair:group,passSlot,
   yaw,pitch,roll:0,vel:V.mul(forward,60)},wing[role]);
 }
 for(const [i,site] of outerBatterySites.entries()){
  rescueActor('outerBattery'+i,'Outer wall turret '+(i+1),39,site.slice(0,3),outerTowerHull,true,{
   outerBattery:i,spherePart:'outerBattery',r:205,scale:1,structure:true,
   gunIndex:sphereTowerGuns.wall.index,shield:0,faction:'Nomads',blockadeFoe:true
  });
 }
 for(const [i,fix] of outerFeeds.entries()){
  rescueActor('feed'+i,'Entrance generator '+(i+1),39,fix.slice(),outerGeneratorHull,true,{spherePart:'outerSphereGenerator',feedIndex:i,r:197,scale:1,structure:true,faction:'Nomads',shield:0});
 }
 if(r.wingsAt!=null)for(const [g,fix] of outerWatches.entries()){
  const form=surveyFormation(fix,ridgeHeading,(x,y,z)=>[x,y,z]);
  for(const [i,offset] of sphereGuardSeats.entries()){
   const guard=rescueActor('outer'+g+'-'+i,'Choir barrier wing '+(g+1)+' · '+(i+1),38,form.position(offset),r.guardHull,true,
    {outerGuard:g,passSlot:i,npcHull:cityPatrolHull,pilotLevel:13,gunSlots:3,gunIndex:pulse,gunLoadout:[pulse,pulse,pulse],
     turretLoadout:[],cmStock:0,mineStock:0,missileStock:0,disruptorStock:0,cargo:{},guardBots:4,
     shield:0,maxShield:0,shieldType:'No shield fitted',faction:'Nomads',yaw:form.yaw,pitch:form.pitch});
   if(guard?.scanReport&&!guard.scanReport.activity?.endsWith('D13')){
    const weapons=scanWeaponRows(guard),active=weapons.find(row=>row.condition!==0);
    Object.assign(guard.scanReport,{weapons,weapon:active?.name||'No operational guns',weaponClass:active?.tier,
     launchers:[],ship:cityPatrolHull.name,shieldType:guard.shieldType,...outerGuardReport(guard)});
    observeWare('gun',pulse,'Ship scan');
   }
  }
 }
 for(const group of r.raids||[])buildCityPatrol(s,group);
 return outerObjective(s);
}
// The four channel floors and the well bottoms form a single height field
// between the open collar and the outer roof. Ray-test that field directly
// below roof level, excluding spires, suspended equipment and the airlock.
function buriedInPlate(shell,[x,y,z]){
 if(y>=-104||y<=-490||Math.max(Math.abs(x),Math.abs(z))>2000||Math.hypot(x,z)<465)return null;
 const roof=sphereContact(shell,[x,-103,z],[0,-1,0],309);
 return roof&&y < -103-roof.distance-.001?-103-roof.distance:null;
}
function clearTrenchFloor(from=null){
 const pos=flight.pos;
 if(pos[1]>=-104||pos[1]<=-490)return;
 const shell=world.find(e=>e.spherePart==='sphereShell');
 if(!shell)return;
 const height=buriedInPlate(shell,pos);
 if(height==null)return;
 // A roll or a second impact can press an already touching fitting into
 // the lip. Stay on the last open side rather than hopping onto the roof.
 if(from&&buriedInPlate(shell,from)==null){
  const delta=V.sub(pos,from),axis=V.unit(delta);
  const hit=sphereContact(shell,from,axis,V.len(delta)+.01);
  flight.pos=from;
  if(hit){
   const inward=V.dot(flight.vel,hit.normal);
   if(inward<0)flight.vel=V.sub(flight.vel,V.mul(hit.normal,inward));
  }
  return;
 }
 // An old checkpoint can already be inside solid plating. Approach from
 // free space with the actual hull, including its mounted equipment.
 const radius=fittedPilotSweep(pos,pos).radius;
 const start=[pos[0],height+radius+1,pos[2]];
 const hit=visitSphereHardware(shell,fittedPilotSweep(start,pos).mesh);
 flight.pos=[pos[0],start[1]-Math.max(0,(hit?.distance||0)-.3),pos[2]];
 flight.vel[1]=Math.max(0,flight.vel[1]);
}
// Sensor returns survive an intervening wall. Use the actual recessed
// shell so an open trench or a sightline over the lip stays clear.
function maskedByPlate(e,from=flight.pos){
 if(e?.feedIndex==null||!outerSphereActive())return false;
 const shell=world.find(q=>q.spherePart==='sphereShell');
 if(!shell)return false;
 const delta=V.sub(e.pos,from),range=V.len(delta);
 if(range<1)return false;
 const axis=V.mul(delta,1/range),wall=sphereContact(shell,from,axis,range);
 return !!wall&&!sphereContact(e,from,axis,wall.distance);
}
function outerObjective(s){
 const r=s.outerFlight;
 if(r.cutAt!=null||s.phase==='cross')return expeditionMark(s.aligned?'Enter the airlock':'Outer airlock · approach',s.aligned?[0,-440,0]:[0,330,0]);
 if(r.feedsMarked||r.earlyStrike)return nearest(expeditionShips().filter(e=>e.feedIndex!=null),flight.pos)||expeditionMark('Outer airlock · approach',[0,330,0]);
 if(r.wingsAt!=null)return r.course?expeditionShip('kade'):null;
 return r.course?expeditionMark('Approach beyond the ochre moon',outerMoonFix):null;
}
// The wall recirculates the pilot's fire. Feedback builds in one well
// at a time and cools when the pilot has to break away. Integrate only
// between real impacts, never once per barrel or during a reload.
// Leave enough time for one long-range lance to recharge even on the
// stock Jackal with its close-range mounts still armed.
const outerFeedHold=3.25;
function outerFeedHeat(i,r=p.mission?.expeditionState?.outerFlight){
 const circuit=r?.feedback;
 if(!circuit||circuit.feed!==i)return 0;
 return clamp(circuit.heat-Math.max(0,r.clock-circuit.last-outerFeedHold)*.55,0,1);
}
function overloadOuterFeed(e){
 const r=p.mission?.expeditionState?.outerFlight;
 if(!r||r.cutAt!=null)return;
 const previous=r.feedback,feed=e.feedIndex;
 const elapsed=previous?.feed===feed?r.clock-previous.last:Infinity;
 if(elapsed<=0)return;
 const dt=elapsed<=outerFeedHold?elapsed:0,heat=outerFeedHeat(feed,r);
 const next=Math.min(1,heat+dt/3);
 r.feedback={feed,last:r.clock,heat:next};
 // Rates are fractions of the installed capacity per second at peak.
 const rate=prefs.difficulty==='Cadet'?.025:prefs.difficulty==='Ace'?.01:.02;
 const ramp=Math.min(dt,(1-heat)*3);
 e.health-=e.maxHealth*rate*(ramp*(heat+next)*.5+dt-ramp);
}
function outerVictim(e,s){
 if(e.outerRaid!=null||e.outerGuard!=null)return sphereFighterTarget(e,s.outerFlight);
 if(e.spherePart||s.phase==='cross'&&s.aligned&&!e.expeditionFoe)return null;
 if(e.outerPair===0)return null;
 if(e.outerPair!=null){
  const sector=[1,3,2,0][e.outerPair];
  return nearest(expeditionHostiles().filter(q=>q.outerGuard===sector),e.pos);
 }
 if(e.expeditionRole==='kade'&&!s.outerFlight.centre)return null;
 return nearest(expeditionHostiles().filter(q=>(q.outerGuard!=null||q.outerRaid!=null)&&dist(q.pos,e.pos)<900),e.pos);
}
function sphereInterceptor(e){return e.outerGuard!=null||!!e.cityPatrol||!!e.gatePatrol}
function sphereInterceptorStores(e){return '7 shield batteries · '+e.guardBots+' repair nanobots'}
function outerGuardReport(e){
 return {role:e.passSlot?'Assault wing':'Assault leader',activity:'Generator defense · D13',
  magazines:sphereInterceptorStores(e)};
}
function updateSphereInterceptor(e,dt){
 if(sphereInterceptor(e))updateSphereFormationDamage(e,dt);
 const bank=npcWeaponBank(e),control=bank.guard??={
  range:600*1.1*(.7+.6*Math.random()),aimTime:0,
  slots:Array.from({length:3},()=>({burst:1+2*Math.random(),rest:.5+Math.random(),period:0,phase:0}))
 };
 control.aimTime-=dt;
 for(const slot of control.slots)slot.ready=companyFireTick(slot,false,dt);
 // One canister mends 600 of the original 4,000 hull points.
 if(control.repairDelay!=null){
  control.repairDelay-=dt;
  if(control.repairDelay>1e-8)return;
  if(control.repairing){
   e.health=Math.min(e.maxHealth,e.health+.15*e.maxHealth);e.guardBots--;
   if(e.scanReport)e.scanReport.magazines=sphereInterceptorStores(e);
   delete control.repairing;control.repairDelay=1.5;
  }else delete control.repairDelay;
 }else if(e.guardBots>0&&e.health<=.2*e.maxHealth){control.repairing=true;control.repairDelay=.2}
}
function fireSphereInterceptor(e,victim,dt){
 const control=e.weaponBank?.guard;if(!control||dist(e.pos,victim.pos)>=control.range)return;
 const targetKey=victim===flight?'pilot':victim.expeditionRole||victim.id;
 const basis=victim===flight?flight.direction:V.basis(victim.yaw,victim.pitch,victim.roll);
 const lead=intercept(victim,750,e.pos)||victim.pos;
 if(control.aimTime<=0||control.target!==targetKey){
  const point=companyAimPoint(e,victim,lead,Math.PI/60,e.pos,.7);
  control.offset=basis.map(axis=>V.dot(V.sub(point,lead),axis));
  control.target=targetKey;control.aimTime=.3;
 }
 const point=mountToWorld(control.offset,lead,basis,1);
 fireNpcGuns(e,V.unit(V.sub(point,e.pos)),victim===flight?null:victim,false,point,dt);
}
// Cinder is the reserve Ward describes on the flight deck. The two
// parallel tracks use the saved clock, so Continue doesn't reset the turn.
function cinderHoldingPoint(e,r){
 const angle=(r.clock-r.wingsAt)*.19,rad=720+e.passSlot*64;
 return V.add(outerMoonFix,[rad*Math.cos(angle),260+e.passSlot*22,rad*Math.sin(angle)]);
}
function moveOuterActor(e,s,dt){
 if(e.outerRaid!=null)return moveOuterPatrol(e,s,dt);
 if(e.outerGuard!=null)updateSphereInterceptor(e,dt);
 if(e.outerBattery!=null){
  updateSphereBattery(e,dt,sphereTowerGuns.wall);
  return true;
 }
 if(e.spherePart)return true;
 const r=s.outerFlight;
 if(e.outerPair===0&&r.cutAt!=null){steerPatrol(e,V.add([0,480,0],e.outerSlot),565,dt);return true}
 if(r.wingsAt==null){
  const speed=60+225*smoothStep(Math.min(1,r.clock/2.5));
  steerPatrol(e,e.outerLane,speed,dt);return true;
 }
 if(e.outerPair===0){steerPatrol(e,cinderHoldingPoint(e,r),285,dt);return true}
 if(e.expeditionRole==='kade'&&!r.centre){steerPatrol(e,[0,880,0],315,dt);return true}
 const victim=outerVictim(e,s);
 if(e.outerGuard!=null&&flySphereCombatStation(e,victim,dt))return true;
 if(victim&&dist(e.pos,victim.pos)>580){
  steerPatrol(e,victim.pos,e.expeditionFoe?285:330,dt);
  if(e.outerGuard!=null&&dist(e.pos,victim.pos)<e.weaponBank.guard.range){
   updateNpcEquipment(e,V.unit(V.sub(victim.pos,e.pos)),dt,victim);
   fireSphereInterceptor(e,victim,dt);
  }
  return true;
 }
 if(victim)return false;
 if(e.expeditionFoe)return true;
 if(s.phase==='cross'){steerPatrol(e,V.add([0,480,0],e.outerSlot),320,dt);return true}
 if(e.outerPair==null)followWingSlot(e,dt,e.expeditionRole==='ward'?[25,20,-100]:e.outerSlot);
 return true;
}
// The four-loss airlock trigger is enabled on system entry. Its four radio
// watchers begin later, when the first ally reaches the moon.
function outerGeneratorCount(s){return s.lost.filter(role=>/^feed[0-3]$/.test(role)).length}
function recordOuterGeneratorLoss(s){
 const r=s.outerFlight,total=outerGeneratorCount(s),previous=r.disabled||0;
 if(total<=previous)return;
 const lines=['outerOne','outerTwo','outerThree','outerDrop'];
 if(r.wingsAt!=null)for(let n=previous+1;n<=total;n++){
  const watched=n-(r.moonLosses||0);
  if(watched<1)continue;
  if(watched===1&&!r.centre){
   // Kade skips her assignment if the pilot already found the feeds.
   // Supply the next mark here without stealing a manual selection.
   r.earlyStrike=true;selectExpedition(true);
  }
  if(watched===2||watched===4)repairEvacuationWing();
  queueFlightOrders(r,lines[watched-1]);
  if(watched===4)queueFlightOrders(r,'outerDoor','outerReply');
 }
 r.disabled=total;
 if(total===4&&r.cutAt==null){
  r.cutAt=r.clock;selectExpedition();
  if(expeditionShips().some(e=>e.outerPair===0))notify('Rook to Cinder · The last feed is out. Bring them in.');
 }
}
// The airlock radio checks progress toward the door every twenty seconds.
// The fourth *completed* call fails the order. Pausing a line or reloading
// an unfinished transmission must not spend one of the four warnings.
function updateOuterDockReminder(r){
 if(r.cutAt==null||r.dockReminderOff)return false;
 const range=dist(flight.pos,outerLockFix);
 if(range<300){r.dockReminderOff=true;delete r.dockReminder;return false}
 if(!r.dockReminder&&range<=1500)return false;
 const nag=r.dockReminder??={calls:[],heard:[]};
 if(nag.heard.length>=4)return missedOuterRendezvous();
 if(nag.checkAt==null){
  if(range>1500){nag.from=range;nag.checkAt=r.clock+20}
 }else if(r.clock>=nag.checkAt){
  const slow=range>1500&&nag.from-range<900;
  if(!slow){
   delete nag.checkAt;nag.heard.length=0;
   if(radio?.orderBook!==nag)nag.calls.length=0;
  }else{
   nag.checkAt=r.clock+20;nag.from=range;
   const kade=expeditionShip('kade'),withKade=kade&&flight.autoMode==='formation'&&flight.auto===kade.id;
   if(!withKade&&!nag.calls.length)nag.calls.push(['ridgeCross','run','outerReply','ridgeCross'][nag.heard.length]);
  }
 }
 if(nag.calls.length){
  playFlightOrders(nag,outerDockCalls,outerDockCallSeconds);
 }
 return nag.heard.length>=4&&missedOuterRendezvous();
}
function missedOuterRendezvous(){
 retryExpeditionFlight('outerCheckpoint');notify('Missed the airlock rendezvous · flight recorder restored');return true;
}
function updateOuterSphere(s,dt){
 const r=s.outerFlight;r.clock+=dt;
 // A save from the previous build can contain a kill recorded before its next flight step.
 if(outerGeneratorCount(s)>(r.disabled||0)){recordOuterGeneratorLoss(s);save()}
 if(!s.outerCheckpoint&&mode==='flight'){save();s.outerCheckpoint=JSON.parse(JSON.stringify(p));save()}
 if(dist(flight.pos,outerLockFix)>18000){retryExpeditionFlight('outerCheckpoint');notify('Left the sphere operation · flight recorder restored');return}
 if(r.disabled&&!r.lock)recordSphereProgress(s,r.disabled);
 queueFlightOrders(r,'outerSight','outerWall','outerWay','outerCourse');
 updateOuterDoor(s,dt);
 if(updateOuterDockReminder(r))return;
 if(r.lock){flyOuterLock(s,dt);return}
 if(r.heard.includes('outerCourse')&&!r.course){r.course=true;selectExpedition();save()}
 if(r.wingsAt==null&&expeditionShips().some(e=>!e.expeditionFoe&&dist(e.pos,outerMoonFix)<2000)){
  r.moonLosses=outerGeneratorCount(s);r.wingsAt=r.clock;expeditionPhase(s.phase==='cross'?'cross':'approach');
 }
 const kade=expeditionShip('kade');
 if(!r.centre&&r.wingsAt!=null&&kade&&dist(kade.pos,outerLockFix)<3500){
  r.centre=true;if(!r.earlyStrike)queueFlightOrders(r,'outerLock','outerAssign');save();
 }
 if(!r.feedsMarked&&r.heard.includes('outerAssign')){r.feedsMarked=true;if(s.phase!=='cross')expeditionPhase('feeds')}
 if(r.cutAt!=null&&r.clock>=r.cutAt+5&&s.phase!=='cross'){
  expeditionPhase('cross');
  if(r.dockRequested)requestOuterLock(world.find(e=>e.spherePart==='outerAirlock'));
 }
 if(s.phase==='cross'&&!r.lock&&(!s.aligned||r.dockRequested)&&dist(flight.pos,[0,330,0])<250){
  s.aligned=true;world=world.filter(e=>!e.expeditionMark);
  if(r.dockRequested)startOuterLock(r);
  selectExpedition();save();
 }
 if(s.crossed){
  for(const key of r.calls){const [actor,line]=sphereTalk[key];recordTransmission(line,actor)}
  snapshotExpedition();p.mission.sphereWing=Object.fromEntries(expeditionShips().filter(e=>!e.expeditionFoe).map(e=>[e.expeditionRole,s.ships[e.expeditionRole]]));
  const transform=([x,y,z])=>[x,z,-y],heading=transform(flight.direction[2]),right=transform(flight.direction[0]);
  const yaw=Math.atan2(heading[0],heading[2]),pitch=Math.asin(clamp(heading[1],-1,1)),level=V.basis(yaw,pitch);
  const roll=Math.atan2(V.dot(right,level[1]),V.dot(right,level[0]));
  const release={view:flight.view,mouseFlight:flight.mouseFlight,energy:flight.energy,thruster:flight.thruster,
   yaw,pitch,roll,direction:V.basis(yaw,pitch,roll),vel:transform(flight.vel),speed:flight.speed,throttle:flight.throttle};
  const exit=V.add(innerInlet,transform(flight.pos));p.mission.insideWall=true;
  finishExpeditionLeg();spawnLocal();
  Object.assign(flight,release,{pos:exit});expeditionState().receivingMist=1.3;
  enterFlight(true,true,true);save();return;
 }
 if(mode==='flight'){updateOuterPatrols(s);playFlightOrders(r,sphereTalk,outerSeconds)}
}

function outerLockTarget(e){
 return e?.spherePart==='outerAirlock'||e?.expeditionMark==='Enter the airlock'||e?.expeditionMark==='Outer airlock · approach';
}
function requestOuterLock(e){
 if(!outerLockTarget(e)||!outerSphereActive())return false;
 const s=expeditionState(),r=s.outerFlight;
 if(s.crossed)return true;
 if(s.phase!=='cross'){
  if(r.cutAt==null){notify('Outer airlock shield is still carrying current');return true}
  r.dockRequested=true;notify('Docking clearance received · waiting for shield discharge');save();return true;
 }
 if(r.lock)return true;
 const point=[0,330,0];
 if(dist(point,flight.pos)<250||s.aligned&&Math.hypot(flight.pos[0],flight.pos[2])<195&&flight.pos[1]<330){
  startOuterLock(r);return true;
 }
 r.dockRequested=true;
 maneuver('goto',expeditionMark('Outer airlock · approach',point));return true;
}
function startOuterLock(r){
 const lock={age:0,from:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll};
 // A pilot who flew down beside the sill can still request the lock.
 // Only centre above the seat, inside the clear throat or below the
 // folded leaves. Keep the initial attitude while backing off the rim.
 const [x,y,z]=lock.from;
 if(Math.hypot(x,z)>100&&y<60&&y>-150){
  const door=world.find(e=>e.exteriorAirlock);
  const via=[[x,60,z],[x,-150,z]].find(pos=>{
   const path=fittedPilotSweep(lock.from,pos,{...flight,pos});
   return !visitSphereHardware(door,path.mesh);
  });
  if(!via){
   delete r.dockRequested;
   notify('Move clear of the pressure seat before docking.');return;
  }
  lock.via=via;lock.clearTime=Math.max(.5,Math.abs(via[1]-y)/90);
 }
 r.lock=lock;
 flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=0;flight.vel=[0,0,0];
 sound('dock');save();
}
function flyOuterLock(s,dt){
 const r=s.outerFlight,lock=r.lock;lock.age+=dt;
 const clear=lock.clearTime||0,start=lock.via||lock.from,previous=flight.pos;
 if(outerDoorTravel(s)<outerDoorDuration)lock.age=Math.min(lock.age,clear+2.4);
 const align=smoothStep(clamp((lock.age-clear)/2.4,0,1)),entry=[0,Math.min(330,start[1]),0];
 // Join the constant release speed without a sudden kick at the sill.
 const t=clamp((lock.age-clear-2.4)/5,0,1),descent=t*t*(2-t);
 const pos=lock.age<clear?V.mix(lock.from,start,smoothStep(lock.age/clear)):
  V.add(V.mix(start,entry,align),[0,(-440-entry[1])*descent,0]);
 poseCoreLock(pos,lock.yaw,lock.pitch+(-Math.PI/2-lock.pitch)*align,lock.roll*(1-align));
 if(dt>0){flight.vel=V.mul(V.sub(pos,previous),1/dt);flight.speed=V.len(flight.vel)}
 if(descent>=1){
  flight.vel=[0,(-440-entry[1])/5,0];flight.speed=V.len(flight.vel);flight.throttle=clamp(flight.speed/ship().speed,0,1);
  delete r.lock;s.crossed=true;save();
 }
}

// Look through the throat in the same frame of reference as the
// receiving ship. The sector's cloud bank ends at the pressure boundary.
function outerLockWindow(eye){
 if(expeditionState()?.phase!=='cross'||dist(eye,outerLockFix)>1450)return null;
 return {down:true,z:445,radius:277,sky:'art/sky-dyson.webp'};
}
const receivingDebris=new WeakMap();
function receivingFrame([x,y,z]){return [x,-z,y]}
function receivingStones(){
 let rocks=receivingDebris.get(flight);
 if(rocks)return rocks;
 rocks=[];
 const exit=V.add(innerInlet,[0,0,440]);
 visitSurveyCells('Choir sphere','mantleCell',[innerDebris],innerFragments,innerDebrisExcluded,
  exit,exit.map(v=>Math.floor(v/400)),new Set(),(name,pos,props)=>{
   const relative=V.sub(pos,innerInlet);
   if(relative[2]<445+props.r)return;
   // The seed uses the unrotated receiving coordinates, exactly as add().
   const geologySeed=hash(JSON.stringify([p.system,name,pos,props.model]));
   const riftAxes=asteroidBasis(props).map(receivingFrame);
   rocks.push({...props,kind:'rock',pos:receivingFrame(relative),geologySeed,riftAxes});
  });
 receivingDebris.set(flight,rocks);
 return rocks;
}
function drawReceivingCity(r,t){
 // Render the actual skyline, only visible through the mouth. Invert
 // the pilot transfer rotation. No target or collision in this sector.
 const eye=r.cam.eye;
 if(Math.hypot(eye[0],eye[2])>250||eye[1]>600)return;
 const outside=r.stellar;
 r.setPortalLight?.({...innerSun,pos:receivingFrame(V.sub(innerSun.pos,innerInlet))});
 drawLockInterior(r,t,eye);
 r.setPortalLight?.(outside);
}
function drawLockInterior(r,t,eye){
 const pos=receivingFrame(V.sub(innerCity,innerInlet)),basis=V.basis().map(receivingFrame);
 r.mesh('sphereCity',Landmarks.sphereCity,pos,2.1,basis,{mode:8,cityTime:t},'#ffffff','art/sphere-district.webp');
 r.mesh('cityField',Landmarks.cityField,pos,4650/920,basis,0,'#ffffff');
 if(eye[1]>-85||!r.lens)return;
 // The rim hides the outer cells until the camera is in the throat.
 // Grow the near fragments out of the transfer mist behind the rim.
 const weight=smoothStep(clamp((-eye[1]-85)/230,0,1));
 for(const rock of receivingStones()){
  if(distantContactOutside(rock,r.cam,r.lens))continue;
  if(!r.gl)r.canvasBody=rock;
  drawContact(weight===1?rock:{...rock,scale:rock.r*weight,r:rock.r*weight},r,r.cam,t);
 }
 r.canvasBody=null;
}
function drawSphereLockMist(w,h){
 const s=p.mission?.expeditionState;
 let density=0;
 if(s?.outerFlight&&s.phase==='cross'&&Math.hypot(flight.pos[0],flight.pos[2])<257)
  density=smoothStep(clamp((-flight.pos[1]-210)/190,0,1));
 else if(s?.receivingMist>0)density=smoothStep(clamp(s.receivingMist/1.3,0,1));
 if(!density)return;
 pen.save();pen.globalAlpha=.25*density;pen.fillStyle='#86baae';pen.fillRect(0,0,w,h);pen.restore();
}
