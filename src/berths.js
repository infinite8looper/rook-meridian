'use strict';
// All distances here are flight metres. Positive local Z points out of the mouth.
function hasFixedBerth(port){
 if(port.kind==='planet')return true;
 return port.kind==='station'&&!port.carrier&&!port.special&&!port.prisonWard&&!port.yardGantry&&!port.beckford&&!port.wagerShip&&!port.bellStation&&!port.wick&&!port.evacHeavy&&port.name!=='Willard Research Station';
}
function berthFrame(port){
 const planet=port.kind==='planet',body=planet?port.r:port.scale*2.22;
 const axis=planet&&V.len(port.pos)>1?V.unit(V.mul(port.pos,-1)):V.mul(V.basis(port.yaw,port.pitch,port.roll)[2],-1);
 const basis=lookAt([0,0,0],axis).basis,mouthRadius=body+(planet?80:34);
 const at=radius=>V.add(port.pos,V.mul(axis,radius));
 return {planet,axis,basis,body,mouthRadius,mouth:at(mouthRadius),inside:at(mouthRadius-(planet?40:22)),exit:at(mouthRadius+105)};
}
function renderBerth(port,r,t){
 const b=berthFrame(port);
 if(dist(r.cam.eye,b.mouth)>6500)return;
 r.mesh(b.planet?'landing-ring':'berth-gallery',b.planet?Landmarks.landingRing:Landmarks.berthGallery,b.mouth,1,b.basis,9);
 const seq=flight.sequence,npc=world.find(q=>!q.dead&&q.npcPort?.port===port.id&&['approach','launch'].includes(q.npcPort.phase));
 const reserved=seq?.port===port||!!npc,outbound=seq?.port===port?seq.kind==='launch':npc?.npcPort.phase==='launch';
 const activeColor=reserved?(outbound?'#ffbf6a':'#80eed4'):'#95c6d6';
 if(dist(r.cam.eye,b.mouth)>2200)return;
 for(const sign of [-1,1]){
  for(let i=0;i<5;i++){
   const local=b.planet?[sign*27,-5,12-i*5]:[sign*14,-8,7-i*7];
   const light=mountToWorld(local,b.mouth,b.basis,1),phase=t*1.4+(outbound?-i:i)/5;
   r.glow(light,activeColor,(reserved?1.35:1)+1.4*Math.max(0,Math.cos(phase*Math.PI*2))**6);
  }
 }
}
function berthHardwareContact(port,b,from,axis,limit){
 const radius=b.planet?48:66;
 const near=raySphere(from,axis,b.mouth,radius);
 if(near===null||near>limit)return null;
 return orientedMeshContact(b.planet?Landmarks.landingRing():Landmarks.berthGallery(),b.mouth,b.basis,1,from,axis,limit);
}
function berthSurface(port,from,axis,limit=Infinity){
 // Reject remote ports before constructing their local coordinate system.
 const body=port.kind==='planet'?port.r:port.scale*2.22,outer=raySphere(from,axis,port.pos,body+135);
 if(outer===null||outer>limit)return null;
 const b=berthFrame(port);let solid=null;
 const bound=raySphere(from,axis,port.pos,b.body);
 if(bound!==null&&bound<=limit){
  if(b.planet){
   const point=V.add(from,V.mul(axis,bound));
   solid={distance:bound,normal:V.unit(V.sub(point,port.pos))};
  }else solid=orientedMeshContact(Models.station(port.model),port.pos,V.basis(port.yaw,port.pitch,port.roll),port.scale,from,axis,limit);
 }
 return berthHardwareContact(port,b,from,axis,solid?.distance??limit)||solid;
}
function sweepBerths(from){
 for(const port of world){
  if(port.dead||!hasFixedBerth(port))continue;
  const travel=dist(from,flight.pos),planet=port.kind==='planet',radius=planet?port.r:port.scale*2.22;
  if(travel<1e-6||dist(from,port.pos)>travel+radius+140)continue;
  const b=berthFrame(port),hull=shipMesh(ship().model),axis=V.unit(V.sub(flight.pos,from));
  const against=(mesh,pos,basis,scale)=>sweepHullMesh(hull,from,flight.pos,flight.direction,pilotHullScale,mesh,pos,basis,scale);
  let solid=null;
  if(planet)solid=sweepHullSphere(hull,from,flight.pos,flight.direction,pilotHullScale,port.pos,radius);
  else solid=against(Models.station(port.model),port.pos,V.basis(port.yaw,port.pitch,port.roll),port.scale);
  const hardware=against(planet?Landmarks.landingRing():Landmarks.berthGallery(),b.mouth,b.basis,1);
  const first=hardware&&(!solid||hardware.distance<solid.distance)?hardware:solid;
  if(first)resolveHullImpact(from,axis,first);

 }
}
function dockingRoute(port,craft){
 const frame=berthFrame(port),from=craft.pos.slice(),velocity=craft.vel?.slice()||[0,0,0],speed=V.len(velocity),axis=frame.axis;
 // Capture existing momentum before turning. If metal is just ahead, shorten
 // the braking distance so the orbit starts on the same side of that surface.
 let brake=.46;
 if(speed>1){
  const hit=berthSurface(port,from,V.mul(velocity,1/speed),speed*brake+7);
  if(hit)brake=Math.min(brake,Math.max(.001,hit.distance-6)*2/speed);
 }
 const pivot=V.add(from,V.mul(velocity,brake*.5)),radial=V.sub(pivot,port.pos),radius=V.len(radial);
 const unit=radius>.001?V.mul(radial,1/radius):axis;
 const cos=clamp(V.dot(unit,axis),-1,1),angle=Math.acos(cos);
 let tangent=V.sub(axis,V.mul(unit,cos));
 if(V.len(tangent)<1e-7)tangent=V.cross(unit,Math.abs(unit[1])>.92?[0,0,1]:[0,1,0]);
 tangent=V.unit(tangent);
 const side=V.len(V.sub(radial,V.mul(axis,V.dot(radial,axis))));
 const onAxis=cos>0&&side<.0001&&radius<frame.mouthRadius+45;
 const close=cos>0&&side<(frame.planet?20:12)&&radius<frame.mouthRadius+45;
 const stand=onAxis?radius:close?Math.max(radius,frame.mouthRadius+10):frame.mouthRadius+45;
 const arcTime=onAxis?0:Math.max(1.1,Math.max(radius,stand)*angle/(frame.planet?140:76),Math.abs(radius-stand)/58);
 const startFinal=onAxis?pivot:V.add(port.pos,V.mul(axis,stand)),remaining=dist(startFinal,frame.inside);
 const lastTime=Math.max(1.55,remaining/(frame.planet?30:27));
 const entrySpeed=arcTime?Math.min(20,remaining/lastTime):0;
 const final={from:startFinal,end:frame.inside,startVelocity:V.mul(axis,-entrySpeed),finishVelocity:[0,0,0],axis,duration:lastTime};
 return {frame,from,velocity,brake,pivot,unit,tangent,radius,angle,stand,arcTime,entrySpeed,final,
  origin:port.pos.slice(),duration:brake+arcTime+lastTime};
}
function dockingRoutePose(route,age){
 const s=route,t=Math.max(0,age);
 if(t<s.brake){
  const q=t/s.brake;
  return {pos:V.add(s.from,V.mul(s.velocity,t*(1-q*.5))),vel:V.mul(s.velocity,1-q)};
 }
 const elapsed=t-s.brake;
 if(elapsed>=s.arcTime)return playerLanePose(s.final,elapsed-s.arcTime);
 const q=elapsed/s.arcTime,q2=q*q,blend=smoothStep(q),db=6*q*(1-q)/s.arcTime;
 // Gain clearance before sweeping across another station wing or around a planet.
 const lift=Math.max(0,s.stand-s.radius),liftQ=clamp(q/.39,0,1),rise=smoothStep(liftQ),drise=6*liftQ*(1-liftQ)/(.39*s.arcTime);
 const aq=lift>12?clamp((q-.30)/.70,0,1):q,turn=s.angle*smoothStep(aq),omega=s.angle*6*aq*(1-aq)/(s.arcTime*(lift>12?.70:1));
 const ca=Math.cos(turn),sa=Math.sin(turn),normal=V.add(V.mul(s.unit,ca),V.mul(s.tangent,sa));
 const across=V.add(V.mul(s.unit,-sa),V.mul(s.tangent,ca)),inward=Math.min(0,s.stand-s.radius);
 const r=s.radius+lift*rise+inward*blend-s.entrySpeed*s.arcTime*q2*(q-1);
 const dr=lift*drise+inward*db-s.entrySpeed*(3*q2-2*q);
 return {pos:V.add(s.origin,V.mul(normal,r)),vel:V.add(V.mul(normal,dr),V.mul(across,r*omega))};
}
function dockingAttitude(route,age,startYaw,startPitch,startRoll){
 const s=route,axis=V.mul(s.frame.axis,-1),inward=V.basis(Math.atan2(axis[0],axis[2]),Math.asin(clamp(axis[1],-1,1)));
 const initial=V.basis(startYaw,startPitch,startRoll),arc=t=>smoothStep(clamp(t,0,1));
 const forward=dockingRoutePose(s,Math.min(s.duration,age+.14)).vel;
 const moving=V.len(forward)>.1?lookAt([0,0,0],forward).basis:initial;
 const rotate=(a,b,t)=>blendCamera({eye:[0,0,0],basis:a,fov:1},{eye:[0,0,0],basis:b,fov:1},t).basis;
 const travel=rotate(initial,moving,arc(age/1.05));
 const lockAt=s.brake+s.arcTime;
 const settle=Math.min(lockAt,1.1,Math.max(.5,lockAt*.45));
 const basis=rotate(travel,inward,arc((age-lockAt+settle)/settle));
 const nose=basis[2],yaw=Math.atan2(nose[0],nose[2]),pitch=Math.asin(clamp(nose[1],-1,1)),up=V.basis(yaw,pitch);
 return {yaw,pitch,roll:Math.atan2(V.dot(basis[0],up[1]),V.dot(basis[0],up[0])),basis};
}
