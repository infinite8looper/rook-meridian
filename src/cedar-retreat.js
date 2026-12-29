'use strict';

// The published chart marks the rock deep below the inhabited gallery.
const cedarLockOffset=[-49,1849,31],cedarLockLocal=[0,-98,-36],cedarRockScale=2.25;
const cedarFeedSites=[[-38214,2771,20915],[-37885,2782,20240],[-37713,2788,20742],[-38386,2765,20413]];
const cedarFeedYaw=[-26,154,64,-116].map(n=>n*Math.PI/180);
function cedarLock(port){return V.add(port.pos,cedarLockOffset)}
function cedarLocalPoint(port,point,basis=V.basis(port.yaw,port.pitch,port.roll)){
 return mountToWorld(V.sub(point,cedarLockLocal),cedarLock(port),basis,cedarRockScale);
}
function cedarPilotLocal(port){
 const basis=V.basis(port.yaw,port.pitch,port.roll);
 return V.add(cedarLockLocal,V.mul(localWeaponAxis(V.sub(flight.pos,cedarLock(port)),basis),1/cedarRockScale));
}
// The service bore is hollow from y=-610 through -158. A collision
// against its wall can leave a recording a few metres inside solid rock.
function clearCedarBore(){
 const port=archPort();
 if(!port?.cedarRetreat)return;
 const [x,y,z]=cedarPilotLocal(port),dz=z-archBoreZ,r=Math.hypot(x,dz);
 if(y< -610||y> -158||r<archBoreRadius||r>archBoreRadius+6)return;
 const safe=archBoreRadius-5-yardCraftClearance(flight)/cedarRockScale;
 flight.pos=cedarLocalPoint(port,[x*safe/r,y,archBoreZ+dz*safe/r]);
 const axis=V.unit(V.sub(cedarLocalPoint(port,[x,y,z]),flight.pos));
 flight.vel=V.sub(flight.vel,V.mul(axis,Math.max(0,V.dot(axis,flight.vel))));
}
function cedarFeedPoint(port,i){return V.add(port.pos,V.sub(cedarFeedSites[i],archChart.gallery))}
// Put the sight on the ceramic core. From below the gallery the mounting
// plate can intercept a shot aimed at the base even after the shield falls.
function cedarFeedSight(feed){
 return mountToWorld([0,6,0],feed.pos,V.basis(feed.yaw,feed.pitch,feed.roll),1);
}
function cedarFeedInSight(feed){
 const spec=gun(),aim=aimAt(fireFrame(),spec,flight.pos);
 if(aim.blind)return false;
 const axis=V.unit(V.sub(aim.hit,flight.pos));
 return !!weaponRayContact(flight.pos,axis,feed,spec.range);
}
function visitCedarRetreat(port,r,basis){
 const roof=cedarLocalPoint(port,[0,-157,0],basis);
 r.mesh('cedar-stone-span',Landmarks.cedarSpan,roof,cedarRockScale,basis,16,'#ffffff','art/material-rock.webp');
 r.mesh('cedar-pavilions',Landmarks.cedarPavilions,roof,cedarRockScale,basis,17);
 r.mesh('cedar-strata',Landmarks.cedarFoundation,cedarLocalPoint(port,[0,archStoneMid,archBoreZ],basis),cedarRockScale,basis,16,'#ffffff','art/material-rock.webp');
 // Merge only subpixel mullions on the software renderer. The notebook
 // and collision visitor always receive the complete solid facade.
 const lock=cedarLock(port);
 const distant=!r.gl&&r.cam?.eye&&r.lens&&r.canvas&&
  V.dot(V.sub(lock,r.cam.eye),r.cam.basis[2])>170+Math.max(r.canvas.width/r.lens[0],r.canvas.height/r.lens[1])*.5;
 r.mesh(distant?'cedar-distant-hall':'cedar-receiving-hall',distant?Landmarks.cedarDistantHall:Landmarks.cedarHall,lock,1,basis,17,'#ffffff','art/material-hull.webp');
 for(let i=0;i<4;i++){
  const at=cedarFeedPoint(port,i),axes=V.basis(cedarFeedYaw[i],0,port.roll);
  r.mesh('arch-feed-plinth',Landmarks.archFeedPlinth,V.add(at,V.mul(axes[1],-4)),29,axes,9);
 }
}

// The chart pin is at the foot of the mountain, almost two kilometres
// below the doors. A tangent to that sphere can run through the roof.
// Choose gates in the lock's own frame, testing every leg against the
// same span, facade, feed plinths and hangar geometry used by collision.
const cedarCourses=new WeakMap();
function cedarClearLeg(port,frame,from,to,radius){
 const delta=V.sub(to,from);
 const sweep=(mesh,pos,basis,size)=>sweepHullSphere(mesh,pos,V.sub(pos,delta),basis,size,from,radius);
 return !berthBodyContact(port,sweep)&&!sweep(frame.mesh(),frame.mouth,frame.basis,frame.scale);
}

// A hidden feed can already be within gun range. Pick a firing position
// over the arch before slowing for the target. Keep the same waypoint
// through the turn so the rim doesn't move the solution every frame.
const cedarAttackCourses=new WeakMap();
function cedarAttackPoint(feed,craft){
 const port=archPort(),from=craft.pos;
 if(!port?.cedarRetreat||!galleryFeedHidden(port,feed)){
  cedarAttackCourses.delete(craft);
  return null;
 }
 const prev=cedarAttackCourses.get(craft);
 if(prev?.feed===feed&&dist(from,prev.point)>20&&segmentGap(prev.start,prev.point,from)<80)return prev.point;
 const frame=berthFrame(port),radius=yardCraftClearance(craft)+12;
 const [x,y,z]=cedarPilotLocal(port);
 if(y< -125&&Math.hypot(x,z-archBoreZ)<archBoreRadius){
  const point=cedarLocalPoint(port,[0,-100,archBoreZ]);
  if(cedarClearLeg(port,frame,from,point,radius-12)){
   cedarAttackCourses.set(craft,{feed,start:from.slice(),point});
   return point;
  }
 }
 const outward=V.sub(from,feed.pos);outward[1]=0;
 const horizontal=V.len(outward),range=Math.min(950,gun().range*.75);
 // Try oblique shots first, then a steeper pass or a vertical climb.
 // Both the path and the firing line must clear the actual gallery.
 for(const altitude of [0.58,0.82,1,1.3]){
  const height=Math.max(from[1]-feed.pos[1],range*altitude);
  for(const stretch of [.7,.4,0]){
   const offset=V.mul(outward,Math.min(.8,range*stretch/Math.max(1,horizontal)));
   const point=V.add(feed.pos,[offset[0],height,offset[2]]);
   if(dist(point,from)<20||!cedarClearLeg(port,frame,from,point,radius))continue;
   const rim=V.add(feed.pos,V.mul(V.unit(V.sub(point,feed.pos)),feed.r));
   if(!cedarClearLeg(port,frame,point,rim,5))continue;
   cedarAttackCourses.set(craft,{feed,start:from.slice(),point});
   return point;
  }
 }
 return null;
}
function cedarApproach(port,craft,exit){
 const frame=berthFrame(port,craft),{axis,mouth,basis}=frame;
 const rel=V.sub(craft.pos,exit),along=V.dot(rel,axis);
 const cross=V.len(V.sub(rel,V.mul(axis,along)));
 const guide={mouth,up:basis[1],point:exit,axis};
 // Already in the arrival lane. Don't turn around for a distant marker.
 if(V.len(rel)<48||along>=-6&&cross<10+.13*Math.min(200,along)){
   cedarCourses.delete(craft);
   return {...guide,final:along<120};
 }
 const previous=cedarCourses.get(craft);
 if(previous?.port===port&&dist(craft.pos,previous.point)>18&&
   segmentGap(previous.start,previous.point,craft.pos)<9){
   return {...guide,point:previous.point};
 }
 const at=v=>mountToWorld(v,mouth,basis,1);
 const from=craft.pos,join=at([0,0,270]);
 const radius=fittedPilotSweep(from,from,craft).radius;
 const clear=(a,b,pad=15)=>cedarClearLeg(port,frame,a,b,radius+pad);
 const select=point=>{
   cedarCourses.set(craft,{port,start:from.slice(),point});
   return {...guide,point};
 };
 // The lock takes control 105 m off the sill. Allow a close intercept
 // above the apron instead of flying back out to the far marker.
 const near=at([0,0,160]);
 if(along>=0&&clear(from,near)&&clear(near,exit))return select(near);
 if(clear(from,join))return select(join);
 // Two openings beside the receiving hall lead from the service bore
 // to the front apron. The outer pair skirt the pillars on either side.
 const markers=[[0,100,190],[0,95,-380],[0,600,-75]];
 for(const side of [-1,1]){
   for(const [x,y,z] of [[140,25,240],[320,65,200],[615,65,-30],[320,80,-350],[110,28,-110]])
     markers.push([side*x,y,z]);
 }
 const gates=markers.map(at).sort((a,b)=>dist(from,a)+dist(a,join)-dist(from,b)-dist(b,join));
 const visible=[];
 for(const gate of gates){
   if(dist(from,gate)<=18||!clear(from,gate))continue;
   if(clear(gate,join))return select(gate);
   visible.push(gate);
 }
 for(const gate of visible)for(const bend of gates){
   if(gate!==bend&&clear(gate,bend)&&clear(bend,join))return select(gate);
 }
 // A pilot may re-engage against a wall inside the steering margin.
 // Find an outward leg with actual fitted clearance, then replan.
 for(const gate of gates)if(dist(from,gate)>18&&clear(from,gate,0))return select(gate);
 cedarCourses.delete(craft);
 return null;
}
function populateCedarGallery(port){
 // Rebuilding a station save after the assault must not repopulate the
 // four destroyed towers as independent, targetable contacts on launch.
 const stage=step();
 if(stage?.arch||stage?.archRoom==='chamber')return;
 if(!p.ondaFell)for(const [i,pos] of cedarFeedSites.entries()){
  const stored=p.cedarFeedDamage?.[i];if(stored?.down)continue;
  add('traffic',archFeedNames[i]+' shield generator',pos.slice(),{cedarGenerator:true,cedarIndependentFeed:i,archFeed:i,structure:true,
   faction:'Kusari Naval Forces',r:24,scale:1,model:35,yaw:cedarFeedYaw[i],roll:port.roll,maxHealth:380,health:380,shield:35,...stored});
 }
 const basis=V.basis(port.yaw,port.pitch,port.roll),at=mountToWorld([160,130,-610],cedarLock(port),basis,1);
 add('traffic','Ginkgo Post · gallery mail',at,{model:11,scale:3,r:9,faction:'Kishiro Technologies',
  cedarMail:true,home:at.slice(),routeDestination:port.id,routeWait:0,pace:46,personality:'merchant',cargo:{'Consumer Goods':3}});
}
function drawRetreatDamage(port,r,t){
 if(!p.ondaFell||expeditionLeg()!=='archEscape')return;
 const basis=V.basis(port.yaw,port.pitch,port.roll);
 for(const [i,local] of [[18,4,-23],[-41,-13,16],[58,-5,28],[-65,-14,-31]].entries()){
  const at=cedarLocalPoint(port,local,basis),beat=.5+.5*Math.cos(t*4.6+i*2+Math.sin(t*2+i));
  r.glow(at,'#ee6c35',13+8*beat);
  for(let k=0;k<4;k++){
   const f=(t*.33+k*.25+i*.14)%1,jet=mountToWorld([Math.sin(f*4+i)*4,8+f*32,-f*(12+i*2)],at,basis,1);
   r.glow(jet,f<.38?'#ffac58':'#a74632',(1-f)*(8+4*beat));
  }
 }
}
function drawCedarCurtain(port,r,t){
 if(expeditionLeg()!=='archAttack'||p.mission?.galleryOpen)return;
 const frame=berthFrame(port),at=local=>mountToWorld(local,frame.mouth,frame.basis,1);
 const arc=archDischarge(simTime);
 if(arc){const joint=V.add(V.mix(...arc,.5),[0,4*Math.sin(t*30),4*Math.cos(t*25)]);r.beam(arc[0],joint,'#9fb7ff',2);r.beam(joint,arc[1],'#c7e5ff',2.4)}
 for(let i=0;i<4;i++){
  if(expeditionState().lost.includes('feed'+i))continue;
  const coil=V.add(cedarFeedPoint(port,i),[0,21,0]),corner=at([i%2?21:-21,i<2?12:-12,4]);
  r.beam(coil,corner,'#5795e6',1.1);r.glow(coil,'#8bbefa',6);
 }
 for(let row=0;row<=12;row++){
  const y=-10+row*1.8,z=2.4+.5*Math.sin(row*.3+t*3);
  r.beam(at([-18,y,z]),at([18,y,z]),row%3?'#5984d2':'#9dcdf5',.28);
 }
 const scan=-10+22*((t*.51)%1);r.beam(at([-18,scan,3]),at([18,scan,3]),'#c4ecff',.55);
}
const cedarDefenseGroups=[
 {role:'capital',name:'JFS Morning Bell',at:[-38764,3000,20756],model:36,hull:6400,size:72},
 {role:'gunship',name:'Jade gunboat Midwatch',at:[-38411,3000,21552],model:35,hull:1050,size:15,level:12},
 {role:'escortCruiser',name:'JFS Crown Finch',at:[-39907,2000,17128],model:37,hull:3150,size:40,level:14}
];
const cedarScreenSlots=[[0,0,0],[-78,22,-76],[78,22,-76],[0,-42,-134]];
// MSN09_Kusari_Battleship carries two KM launch turrets and infinite power.
const cedarMissile={name:'Morning Bell guided battery',kind:'missile',hitPoints:12312,
 muzzle:66.699997,motorAccel:71.111099,motorBurn:1.875,lifetime:9.375,tracking:2.90333,
 seekerRange:1500,seekerFov:35,refire:4,turnRate:Math.PI/2,fuse:4,blast:16,warheadEnergy:0,
 ...retailGunDamage(1264)};
const cedarMissileMounts=[
 {key:'km1',slot:0,label:'Port missile turret',origin:[-28.024,-39.580,148.758],up:[-1,0,0],forward:[0,0,1]},
 {key:'km2',slot:1,label:'Starboard missile turret',origin:[28.013,-39.580,148.758],up:[1,0,0],forward:[0,0,-1]}
].map(mount=>({...mount,foot:[.625*.055,.525*.055],launcher:true,spec:cedarMissile}));
function cedarTurretPose(e,mount){
 const hull=V.basis(e.yaw,e.pitch,e.roll),size=e.scale*.055;
 const socket=cedarHullSeat(e.model,cedarCapitalBounds,mount);
 const base=socket.basis.map(axis=>worldWeaponAxis(axis,hull));
 const foot=mountToWorld(socket.surface,e.pos,hull,e.scale),pos=V.add(foot,V.mul(base[1],size*.55));
 const state=e.cedarRails?.[mount.slot];
 let localAxis=state?.axis||[0,0,1];
 if(state&&!state.flank){
  // Older saves expressed the rail heading relative to an upper-deck socket.
  const oldSocket=turretSocket(e.model,2+mount.slot*2);
  const direction=worldWeaponAxis(localAxis,oldSocket.basis);
  localAxis=localWeaponAxis(direction,socket.basis);
  if(localAxis[1]<0)localAxis=[0,0,1];
 }
 const axis=worldWeaponAxis(localAxis,base);
 const basis=equipmentAimBasis(axis,base);
 const rail=V.add(pos,V.mul(basis[1],size*.32));
 return {pos,axis,basis,base,size,rail,roundScale:size*.6,muzzle:V.add(rail,V.mul(axis,.28*size))};
}
function visitCedarMissileTurrets(e,r){
 for(const mount of npcLauncherMounts(e)){
  const {pos,axis,basis,base,size,rail,muzzle,roundScale}=cedarTurretPose(e,mount);
  const sideAxis=V.sub(axis,V.mul(base[1],V.dot(axis,base[1])));
  const yoke=equipmentAimBasis(V.len(sideAxis)>.001?V.unit(sideAxis):base[2],base);
  r.fitting?.(mount);
  r.mesh('equipment-base',Items.mountBase,pos,size,base);
  r.mesh('equipment-yoke',Items.mountYoke,pos,size,yoke);
  r.mesh('cedar-missile-carriage',()=>Items.launcherRack(cedarMissile),rail,size,basis);
  const reload=e.cedarRails?.[mount.slot]?.reload||0;
  if(reload<2){
   const feed=smoothStep(clamp(reload/2,0,1));
   r.mesh('rack-round-cedar',()=>Items.projectile(cedarMissile),V.sub(muzzle,V.mul(axis,feed*size*.8)),roundScale,basis);
  }
 }
}
// The post can hear traffic on the wing frequency, but it cannot track a
// ship through the retreat. Use the same openings that let shots through.
function cedarWatchClear(e,from,to){
 if(!e.cedarDefense)return true;
 const port=archPort();
 if(!port?.cedarRetreat)return true;
 const delta=V.sub(to,from),range=V.len(delta);
 return range<1e-6||!berthSurface(port,from,V.mul(delta,1/range),range);
}
function cedarTurretTarget(contacts,barrel,range,canPoint){
 let chosen=null;
 for(const candidate of contacts){
  const distance=dist(candidate.pos,barrel);
  if(distance>range||chosen&&distance===range||!canPoint(candidate))continue;
  range=distance;chosen=candidate;
 }
 return chosen;
}
function updateCedarMissiles(e,engaged,dt){
 const states=e.cedarRails??=[];
 const hull=V.basis(e.yaw,e.pitch,e.roll);
 e.cedarScan=engaged?(e.cedarScan||0)+dt:0;
 const scan=engaged&&e.cedarScan>1;
 if(scan)e.cedarScan%=1;
 const contacts=scan?[flight,...expeditionShips().filter(q=>!q.expeditionFoe&&!q.docked&&!q.cloak)]:[];
 let warned=false;
 for(const mount of npcLauncherMounts(e)){
  const state=states[mount.slot]??={axis:[0,0,1],flank:true,reload:0};
  state.reload=Math.max(0,state.reload-dt);
  if(!engaged){delete state.target;continue}
  const {pos,axis,base,muzzle:barrel}=cedarTurretPose(e,mount);
  if(!state.flank){state.axis=localWeaponAxis(axis,base);state.flank=true}
  if(scan){
   const chosen=cedarTurretTarget(contacts,barrel,cedarMissile.seekerRange,candidate=>{
    const bearing=V.unit(V.sub(candidate.pos,pos));
    return V.dot(bearing,base[1])>=0&&!orientedMeshContact(vesselHullMesh(e),e.pos,hull,e.scale,pos,bearing)&&cedarWatchClear(e,barrel,candidate.pos);
   });
   state.target=chosen===flight?'pilot':chosen?.expeditionRole;
  }
  const victim=state.target==='pilot'?flight:state.target&&expeditionShip(state.target);
  if(!victim||victim.docked||victim.cloak)continue;
  const delta=V.sub(victim.pos,pos);
  if(V.len(delta)>cedarMissile.seekerRange)continue;
  const desired=V.unit(delta);
  if(V.dot(desired,base[1])<0)continue;
  const aimed=trackBatteryAxis(axis,desired,base,dt,cedarMissile.turnRate);
  state.axis=localWeaponAxis(aimed,base);
  if(state.reload>0||V.dot(aimed,desired)<.995)continue;
  const {muzzle,roundScale}=cedarTurretPose(e,mount);
  if(orientedMeshContact(vesselHullMesh(e),e.pos,hull,e.scale,pos,aimed)||!cedarWatchClear(e,muzzle,victim.pos))continue;
  const {vel,...motion}=missileFlight(cedarMissile,aimed,e.vel);
  launchBolt(muzzle,vel,{...motion,who:'enemy',source:e.id,mount:mount.key,victim:victim.id,
   warhead:cedarMissile,roundScale,missileKind:'missile',weaponKind:'explosive',col:'#ffa664',
   track:cedarMissile.tracking,damage:cedarMissile.damage,shieldDamage:cedarMissile.shieldDamage});
  soundAt('missile',muzzle,{kind:'missile'});state.reload=cedarMissile.refire;warned||=victim===flight;
 }
 if(warned)sound('alert');
}
function snapshotCedarMissiles(battle){
 snapshotCedarGunRounds(battle);
 battle.rounds=bolts.filter(b=>b.warhead===cedarMissile&&b.age<b.ttl).map(b=>{
  const {warhead,source,victim,decoy,...shot}=b;
  const role=victim==null?null:getE(victim)?.expeditionRole;
  return {...shot,pos:b.pos.slice(),vel:b.vel.slice(),targetRole:role,track:decoy||victim!=null&&!role?0:b.track};
 });
}
function restoreCedarMissiles(battle){
 restoreCedarGunRounds(battle);
 if(!battle.rounds)return;
 bolts=bolts.filter(b=>b.warhead!==cedarMissile);
 const capital=expeditionShip('capital');
 for(const {targetRole,...shot} of battle.rounds){
  const victim=targetRole&&expeditionShip(targetRole);
  bolts.push({...shot,pos:shot.pos.slice(),vel:shot.vel.slice(),warhead:cedarMissile,source:capital?.id,
   victim:victim?.id,track:targetRole&&!victim?0:shot.track});
 }
 delete battle.rounds;
}
function cedarGuard(role,name,heavy,at,i,extra={}){
 return archActor(role,name,heavy?12:11,at,heavy?285:185,{foe:true,cedarDefense:true,vesselClass:heavy?'Naval heavy fighter':'Naval light fighter',gunIndex:heavy?8:6,passSlot:i,...extra});
}
function buildRetreatDefenders(s){
 const b=s.silverFlight.battle;
 for(let i=0;i<4;i++)archActor('feed'+i,archFeedNames[i]+' shield generator',35,cedarFeedSites[i].slice(),380,
  {foe:true,archFeed:i,cedarGenerator:true,structure:true,r:24,scale:1,shield:35,yaw:cedarFeedYaw[i],roll:2*Math.PI/180});
 for(const [index,group] of cedarDefenseGroups.entries()){
  const gunboat=group.role==='gunship';
  archActor(group.role,group.name,group.model,group.at.slice(),group.hull,{foe:true,cedarDefense:true,cedarPost:group.at,capital:true,blockadeFoe:true,
   archCruiser:!gunboat,gunboat,cedarMissileBattery:group.role==='capital',scale:group.size,r:group.size*1.7,yaw:.87,gunIndex:reliefGunIndex(true),
   pilotLevel:group.level,...(gunboat?{cargo:{...(s.ships[group.role]?.scanReport?.cargo||{'H-Fuel':50})}}:{})});
  if(!index)continue;
  for(let i=0;i<2;i++){
   const at=V.add(group.at,[(i?1:-1)*130,48,-150]);
   cedarGuard('escort'+index+'-'+i,group.name+' escort '+(i+1),false,at,i,{cedarPost:at});
  }
 }
 for(let i=0;i<4;i++){
  const at=V.add([-41844,2000,20296],cedarScreenSlots[i]);
  cedarGuard('galleryGuard'+i,'Cedar gallery guard '+(i+1),true,at,i,{cedarPost:at});
 }
 for(let group=0;group<2;group++)if(b.screens?.[group])buildCedarScreen(group,b.screens[group]);
 restoreCedarMissiles(b);
}
function cedarScreenPrefix(group,wave){return 'galleryWing'+group+'/'+wave+'/'}
function buildCedarScreen(group,record){
 const prefix=cedarScreenPrefix(group,record.wave),basis=V.basis(record.yaw,record.pitch,record.roll);
 for(let i=0;i<4;i++)cedarGuard(prefix+i,(group?'Jade east watch ':'Jade roof watch ')+(i+1),group===0?i>0:i===0,
  mountToWorld(cedarScreenSlots[i],record.pos,basis,1),i,{cedarWave:group});
}
function updateCedarScreens(s){
 const r=s.silverFlight,b=r.battle;
 if(b.landing||!r.heard.includes('silverShield'))return;
 b.screens??={};
 for(let group=0;group<2;group++){
  const previous=b.screens[group];
  if(group===1&&!previous&&(b.defendersLost||0)<4)continue;
  if(previous&&archActors(cedarScreenPrefix(group,previous.wave)).length)continue;
  const record=b.screens[group]={wave:(previous?.wave||0)+1,pos:V.add(flight.pos,V.mul(flight.direction[2],-2600)),yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll};
  buildCedarScreen(group,record);save();
 }
}
function cedarFleetVictim(e){
 const s=expeditionState(),b=s.silverFlight.battle;
 if(b.landing)return null;
 const nearby=expeditionShips().filter(q=>!q.expeditionFoe).sort((a,b)=>dist(e.pos,a.pos)-dist(e.pos,b.pos));
 if(e.capital)return nearby[0]&&dist(e.pos,nearby[0].pos)<dist(e.pos,flight.pos)?nearby[0]:null;
 const inRange=expeditionHostiles().filter(q=>q.cedarDefense&&!q.capital&&dist(q.pos,flight.pos)<3000);
 inRange.sort((a,b)=>dist(a.pos,flight.pos)-dist(b.pos,flight.pos));
 return inRange.indexOf(e)>=0&&inRange.indexOf(e)<3?null:nearby[0];
}
function moveCedarDefender(e,s,dt){
 const b=s.silverFlight.battle;
 const engaged=!b.landing&&(b.sighted||e.cedarPost&&dist(flight.pos,e.cedarPost)<=3200);
 if(e.cedarMissileBattery)updateCedarMissiles(e,engaged,dt);
 if(cedarGunLayout(e))updateCedarGunBattery(e,engaged,dt);
 if(b.landing){e.vel=[0,0,0];return true}
 if(e.cedarPost&&!b.sighted&&dist(flight.pos,e.cedarPost)>3200){e.vel=[0,0,0];return true}
 const victim=cedarFleetVictim(e)||flight,gap=dist(e.pos,victim.pos);
 if(e.capital){if(!cedarGunLayout(e)&&gap<1800)updateDefenseBattery(e,victim,dt);return true}
 if(e.cedarPost&&dist(victim.pos,e.cedarPost)>2400){
  steerPatrol(e,e.cedarPost,210,dt);return true;
 }
 if(e.cedarWave!=null&&dist(e.pos,flight.pos)>2480){steerPatrol(e,flight.pos,380,dt);return true}
 if(gap>850){steerPatrol(e,victim.pos,245,dt);return true}
 return false;
}

const cedarWindows={terrace:'Receiving terrace',roof:'Roof watch'};
function showCedarWindow(view){
 if(!Object.hasOwn(cedarWindows,view))return;
 showPortWindow('cedarWindow-',view,cedarWindows,'Cedar Spire','Receiving gallery','Landing deck','concourse');renderCedarWindow();
}
function renderCedarWindow(){
 const port=archPort(),basis=V.basis(port.yaw,port.pitch,port.roll);
 const roof=lastPortTab==='cedarWindow-roof';
 // Stand on the front edge of the roof walk, looking over the rail at
 // z=-40. The lower apron is at y=-5, outside the solid window backing.
 const eye=mountToWorld(roof?[-40,25,-39.35]:[42,-3.2,-10],cedarLock(port),basis,1);
 const aim=roof?cedarFeedPoint(port,1):V.add(cedarFeedPoint(port,2),V.mul(basis[0],-88));
 renderWorld(lookAt(eye,aim,1.15,basis[1]),true);
}

let cedarDeckMap;
function cedarDeckLight(hull){
 if(cedarDeckMap?.hull===hull)return cedarDeckMap;
 const w=336,h=288,pixels=new Uint8Array(w*h).fill(255);
 const map=cedarDeckMap={w,h,pixels,hull,x0:-14,z0:-10,density:12,revision:0};
 const shade=(...args)=>shadeDeckFootprint(map,pixels,...args);
 const rings=hullWireSections(hull).map(points=>{
  const xs=points.map(q=>q[0]*pilotHullScale);
  return {lo:Math.min(...xs),hi:Math.max(...xs),z:points.reduce((a,q)=>a+q[2],0)*pilotHullScale/points.length};
 });
 for(const [i,{lo,hi,z}] of rings.entries()){
  const span=(rings[i+1]?.z??z)-(rings[i-1]?.z??z);
  shade((lo+hi)/2-.24,z-.42,(hi-lo)/2+1.03,Math.abs(span)/2+1.39,.46);
 }
 for(const [x,,z] of parkedGearSockets(hull))shade(x*1.08,z*1.035,.58,.88,.79);
 shade(-6,-1,1.23,1.9,.66);
 reflectDeckLamps(map,[9,6.14,11],[-7,-3.5,0,3.5,7,10.5].flatMap(x=>[[x,2.5,-9.18],[-12.95,2.5,x]]));
 return map;
}
function renderCedarEscapeDeck(){
 const port=archPort(),b=berthFrame(port);
 const at=local=>mountToWorld(local,b.mouth,b.basis,1);
 // The tiled hall spans the standard lock floor. Its upper surface supports the ship and cart.
 const floor=-8.14,pad=at([0,floor+Landmarks.custodyPad[1],-19]),eye=at([9,-2,-8]);
 const basis=b.basis,cam=lookAt(eye,at([0,-6.7,-19]),.94,basis[1]);
 cam.closeupDetail=true;
 // The gallery, floor and ship overlap in depth. Draw all three into
 // the same depth buffer on Canvas as well as on WebGL.
 cam.opaqueDeck=true;
 renderWorld(cam,true,r=>{
  const farWall=V.add(eye,V.mul(cam.basis[2],45));
  r.mesh('cedar-service-deck',Landmarks.cedarServiceDeck,at([0,floor+.01,-19]),1,basis,37,'#ffffff','art/material-hull.webp',cedarDeckLight(shipMesh(ship().model)),null,farWall);
  const previous=r.systemLighting;
  const pulse=.5+.5*Math.sin(gameClock*4.8);
  const lamps={weight:1,ambient:[.16,.17,.21],rays:[
   {axis:V.unit(worldWeaponAxis([-.65,.55,-.7],basis)),rgb:[1.36,.78,.39]},
   {axis:V.unit(worldWeaponAxis([.32,.67,1],basis)),rgb:[.59,.84,1.14]},
   {axis:basis[0],rgb:[pulse*.8,pulse*.09,.018]}
  ]};
  r.systemLighting={sample:()=>lamps};
  drawCustodyGear(pad,basis,1);
  drawShip(ship().model,pad,pilotHullScale,basis,ship().livery||null,0,r,false,false,gameClock,null,pilotHullFinish());
  visitPlayerEquipment({pos:pad,direction:basis,mountFired:{}},r);
  drawTransferCart(r,at([-6,floor,-20]),basis,1.2,0);
  r.mesh('cedar-deck-service-case',()=>Landmarks.recoveryCase(0),at([-6,floor+.865,-20]),.36,basis);
  r.systemLighting=previous;
 });
}
function showCedarEscapeDeck(key,buttons){
 mode='station';page='station';lastPortTab='arch';setBackdrop('');overlay.style.display='none';ui.className='hearth-meeting';
 const [speaker,line]=archTalk[key];
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Cedar Spire · receiving lock</span><h1>The service lift</h1></div><nav>'+button('Flight menu','pause','smallBtn')+'</nav></header><section class="hearth-dialogue"><span class="eyebrow">'+esc(speaker)+'</span><p>'+esc(line)+'</p><div class="actions">'+buttons+'</div></section>';
 renderCedarEscapeDeck();ensurePadFocus();AudioDeck.speak(line,speaker);save();
}
