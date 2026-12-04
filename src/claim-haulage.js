'use strict';

const claimRuns=[
 {rig:0,name:'Silver weigh train',center:[-3455,0,-3480],yaw:-24,length:9811},
 {rig:2,name:'Copper weigh train',center:[-2268,0,-2257],yaw:-45,length:9229}
].map(run=>{
 const a=run.yaw*Math.PI/180,half=[-Math.sin(a)*run.length/2,0,-Math.cos(a)*run.length/2];
 return {...run,line:[V.sub(run.center,half),V.add(run.center,half)]};
});
function claimMoorOwner(port,slot,except=null){
 if(!p.claimTraffic)return null;
 return world.find(e=>e!==except&&!e.dead&&e.claimVisit?.port===port.name&&e.claimVisit.slot===slot)||null;
}
function claimJawClosure(e){
 const s=e.claimVisit;if(!s)return 0;
 if(s.phase==='unload'||s.phase==='load')return 1;
 if(s.phase==='release')return 1-smoothStep(clamp(s.age/freightLatchTime,0,1));
 return smoothStep(clamp((s.age-s.duration+freightLatchTime)/freightLatchTime,0,1));
}
function claimFreightPort(e){
 return e.toFace?world.find(q=>q.walkerRig===claimRuns[e.claimRoute].rig):laneRoutePort('Freistadt Base');
}
function claimFreightFrame(port,slot,craft){
 if(guildMoor(port)){
  const b=walkerMoorFrame(port,craft);
  // Trains need their turning and braking envelope outside the excavator's arms.
  b.exit=V.add(b.inside,V.mul(b.axis,300));return b;
 }
 const spec=saffronHarbors[port.saffronTerminal-1],moor=spec.moors[slot],b=V.basis(port.yaw,port.pitch,port.roll);
 const basis=V.basis(moor.angle).map(v=>worldWeaponAxis(v,b)),axis=basis[2],center=V.add(port.pos,V.mul(b[1],moor.y));
 const mouth=V.add(center,V.mul(axis,moor.radius)),socket=freightSocket(craft);
 const inside=V.add(V.add(mouth,V.mul(axis,socket.reach)),V.sub(V.mul(basis[0],socket.seat[0]),V.mul(basis[1],socket.seat[1])));
 return {axis,basis,mouth,inside,exit:V.add(inside,V.mul(axis,148))};
}
// Surveyors keep a train-width cut from the guild to each loading rig. The
// wider encounter cylinder still contains rock, including both shoulders.
let claimClearings=[];
function surveyClaimClearings(){
 const craft={model:Models.names.indexOf('Train'),scale:32,mooring:'medium'};
 claimClearings=claimRuns.map(run=>{
  const rig=world.find(e=>e.walkerRig===run.rig),b=claimFreightFrame(rig,0,craft);
  return [run.line[0],b.exit,b.mouth];
 });
}
function freeClaimMoor(port,e){
 const count=guildMoor(port)?1:saffronHarbors[port.saffronTerminal-1].moors.filter(m=>m.type===e.mooring).length;
 let best=null,score=Infinity;
 for(let i=0;i<count;i++){
  if(claimMoorOwner(port,i,e))continue;
  if(guildMoor(port)&&ship().mooring==='medium'&&(p.port===port.name||flight.sequence?.port===port||flight.autoMode==='dock'&&flight.auto===port.id&&dist(port.pos,flight.pos)<900))continue;
  const gap=dist(e.pos,claimFreightFrame(port,i,e).exit);if(gap<score){score=gap;best=i}
 }
 return best;
}
function claimShipment(e,atFace){
 const rig=world.find(q=>q.walkerRig===claimRuns[e.claimRoute].rig),seed=hash(e.name+'/'+(e.haulTrip||0));
 const goods=['Oxygen','Food Rations','Engine Components','H-Fuel'];
 return {name:atFace?rig.walkerMineral:goods[seed%goods.length],quantity:64+seed%129};
}
function createClaimTrain(route,slot,group,pos,toFace){
 const model=Models.names.indexOf('Train'),gun=U.guns.findIndex(w=>w.registry==='Freight train turret');
 const e=makeEnemy(pos,false,slot%4,{model}),strength=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const health=Math.round(10500*.04*strength);
 Object.assign(e,{kind:'traffic',claimRoute:route,claimTrain:true,haulSlot:slot,haulGroup:group,toFace,name:claimRuns[route].name+' '+(slot+1),
  faction:'Independent Miners Guild',vesselClass:'Ore train',model,hullIndex:U.ships.findIndex(h=>h.registry==='Humpback'),scale:32,r:83,mooring:'medium',personality:'merchant',
  health,maxHealth:health,shield:0,maxShield:0,shieldType:'Unshielded freight frame',fitClass:5,gunSlots:0,gunIndex:gun,gunLoadout:[],turretLoadout:Array(6).fill(gun),
  launcherIndex:null,disruptorIndex:null,disruptorStock:0,missileStock:0,cmStock:0,retaliating:false,aggressed:false,laneTarget:null,haulTrip:0});
 const lot=claimShipment(e,!toFace);e.cargo={[lot.name]:lot.quantity};
 return e;
}
function createClaimEscort(route,slot,group,pos,place){
 const hull=U.ships.find(h=>h.registry==='Hawk'),gun=U.guns.findIndex(w=>w.registry==='Vampire 2');
 const e=makeEnemy(pos,false,slot%4,{model:hull.model}),strength=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const health=Math.round(3300*1.601613*.04*strength),shield=Math.round(2884*.15*strength);
 return Object.assign(e,{kind:'traffic',claimEscort:true,claimRoute:route,haulSlot:slot,haulGroup:group,escortPlace:place,name:'Assay flight '+(slot+1),
  faction:'Independent Miners Guild',vesselClass:hull.name,model:hull.model,hullIndex:U.ships.indexOf(hull),health,maxHealth:health,shield,maxShield:shield,shieldType:'Positron',
  gunSlots:3,gunLoadout:[gun,gun,gun],gunIndex:gun,turretLoadout:[],fitClass:7,launcherIndex:U.secondaries.findIndex(w=>w.registry==='Catapult'),
  disruptorIndex:U.secondaries.findIndex(w=>w.registry==='Wasp'),missileStock:20,disruptorStock:5,mineStock:20,mineDelay:8,cmStock:20,cargo:{},aggressed:false,retaliating:false,laneTarget:null});
}
function claimOpponent(e){
 const rivals=['Corsairs','Outcasts','Nomads'];
 return nearest(world.filter(q=>q!==e&&!q.dead&&!q.docked&&isFlightVessel(q)&&rivals.includes(q.faction)&&dist(q.pos,e.pos)<1200),e.pos)||null;
}
function flyClaimEscort(e,dt){
 const leader=world.find(q=>q.claimTrain&&q.haulGroup===e.haulGroup&&!q.dead);
 if(!leader){
  const hub=laneRoutePort('Freistadt Base');
  if(e.routePrevious===hub?.id)e.dead=true;else if(hub)updateNpcRoute(e,dt,hub);
  return;
 }
 const slot=e.escortPlace,side=slot%2?-1:1;
 const offset=leader.claimVisit?[side*(260+slot*40),110+slot*31,80]:[side*(107+slot*30),23+slot*17,-125-slot*52];
 const point=mountToWorld(offset,leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1);
 if(dist(point,e.pos)<12){e.vel=V.mul(e.vel,Math.exp(-3*dt));e.pos=V.add(e.pos,V.mul(e.vel,dt));return}
 const delta=V.sub(point,e.pos),range=V.len(delta),avoid=npcSceneryDetour(e,leader,V.mul(delta,1/range),range);
 e.cruise=!!leader.cruise&&!avoid;
 const speed=Math.min(e.cruise?640:175,Math.max(15,V.len(leader.vel)+range*.75));
 steerPatrol(e,avoid?V.add(e.pos,V.mul(avoid,250)):point,speed,dt);
}
function beginClaimTransfer(e,port,slot){
 const s={port:port.name,slot,phase:'dock',age:0,duration:9+freightLatchTime,from:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll};
 e.claimVisit=s;e.cruise=false;e.cruiseCharge=0;
 if(flight.auto===e.id&&flight.autoMode==='formation'){manualFlight();flight.throttle=0;notify('Train docking · hold clear of the loading arm')}
}
function advanceClaimTransfer(e,port,dt){
 const s=e.claimVisit,b=claimFreightFrame(port,s.slot,e),axis=b.axis;
 const inwardYaw=Math.atan2(-axis[0],-axis[2]),inwardPitch=Math.asin(-axis[1]);s.age=Math.min(s.duration,s.age+dt);
 if(s.phase==='dock'){
  const time=s.duration-freightLatchTime,q=clamp(s.age/time,0,1),turn=smoothStep(clamp(s.age/2.4,0,1));
  const pose=playerLanePose({from:s.from,end:b.inside,startVelocity:s.vel,finishVelocity:[0,0,0],duration:time},q*time);
  Object.assign(e,pose,{yaw:s.yaw+normAngle(inwardYaw-s.yaw)*turn,pitch:s.pitch+(inwardPitch-s.pitch)*turn,roll:s.roll*(1-turn)});
  if(s.age>=s.duration){
   s.phase='unload';s.age=0;s.duration=8;s.incoming={...e.cargo};s.outgoing=claimShipment(e,e.toFace);
  }
 }else if(s.phase==='release'){
  const time=s.duration-freightLatchTime,q=clamp((s.age-freightLatchTime)/time,0,1);
  const pose=playerLanePose({from:b.inside,end:b.exit,startVelocity:[0,0,0],finishVelocity:V.mul(axis,35),duration:time},q*time);
  Object.assign(e,pose,{yaw:inwardYaw+Math.PI*smoothStep(clamp((q-.45)/.5,0,1)),pitch:inwardPitch,roll:0});
  if(s.age>=s.duration){e.claimVisit=null;e.toFace=!e.toFace;e.haulTrip++}
 }else{
  e.pos=b.inside.slice();e.vel=[0,0,0];e.yaw=inwardYaw;e.pitch=inwardPitch;e.roll=0;
  const q=s.age/s.duration;
  if(s.phase==='unload'){
   for(const [name,total] of Object.entries(s.incoming)){
    const remaining=total-Math.floor(total*q);if(remaining)e.cargo[name]=remaining;else delete e.cargo[name];
   }
   if(q>=1){s.phase='load';s.age=0;s.duration=10}
  }else{
   const count=Math.floor(s.outgoing.quantity*q);if(count)e.cargo[s.outgoing.name]=count;
   if(q>=1){s.phase='release';s.age=0;s.duration=9+freightLatchTime}
  }
 }
}
function flyClaimTrain(e,dt){
 const port=claimFreightPort(e);if(!port||(!guildMoor(port)&&!port.saffronTerminal))return;
 if(e.claimVisit){advanceClaimTransfer(e,port,dt);return}
 const available=freeClaimMoor(port,e),slot=available??0,b=claimFreightFrame(port,slot,e);
 const point=available!=null?b.exit:mountToWorld([220+(e.haulSlot%3)*85,115,210],b.exit,b.basis,1);
 if(dist(e.pos,point)<35&&available!=null){beginClaimTransfer(e,port,available);return}
 updateNpcRoute(e,dt,{id:-1,pos:point,offLane:true,escortCheckpoint:true,r:0});
}
function updateClaimTraffic(dt){
 if(!chartedWalker()||!p.saffronTerminalChart||p.port||p.mission||transit||warp||flight.sequence)return false;
 const state=p.claimTraffic??={next:0,wait:{}},active=world.filter(e=>(e.claimTrain||e.claimEscort)&&!e.dead);
 for(const e of active){
  if(dist(e.pos,flight.pos)>22500)e.dead=true;
  else if(e.claimEscort&&!e.docked)layPatrolMine(e,dt,'mooring');
 }
 let inside=false;
 for(const [i,run] of claimRuns.entries()){
  if(segmentGap(...run.line,flight.pos)>750)continue;
  inside=true;state.wait[i]=(state.wait[i]??90)-dt;
  if(state.wait[i]>0)continue;
  const near=world.filter(e=>isFlightVessel(e)&&dist(e.pos,flight.pos)<4200);
  state.wait[i]=near.some(isHostile)?20:90;
  if(near.some(e=>e.claimRoute===i)||Math.random()>=.33)continue;
  spawnClaimFormation(i,state,near.length);
 }
 return inside;
}
function spawnClaimFormation(i,state,nearbyCount){
 const run=claimRuns[i],axis=V.unit(V.sub(run.line[1],run.line[0])),side=V.unit(V.cross([0,1,0],axis));
 const along=V.dot(V.sub(flight.pos,run.line[0]),axis),toFace=state.next%2===0,count=Math.random()<5/8?1:2,group=state.next;
 const escorts=Math.floor(Math.random()*2)+Math.floor(Math.random()*3);
 if(count+escorts+nearbyCount>5)return;
 for(let attempt=0;attempt<10;attempt++){
  const d=clamp(along+(attempt%2?-1:1)*(1200+attempt*55),190,run.length-190);
  const lead=V.add(run.line[0],V.mul(axis,d)),positions=Array.from({length:count},(_,j)=>V.add(lead,V.add(V.mul(side,(attempt%3-1)*150+j*165),V.mul(axis,-j*230))));
  const guardSlots=Array.from({length:escorts},(_,j)=>V.add(lead,V.add(V.mul(side,(j%2?-1:1)*(200+j*48)),V.add([0,56+j*30,0],V.mul(axis,-175-j*75)))));
  if([...positions,...guardSlots].some(pos=>dist(pos,flight.pos)<600||world.some(q=>!q.dead&&dist(q.pos,pos)<q.r+145)))continue;
  for(const pos of positions){
   const e=createClaimTrain(i,state.next++,group,pos,toFace),dir=V.mul(axis,toFace?1:-1);
   e.yaw=Math.atan2(dir[0],dir[2]);e.pitch=0;e.vel=V.mul(dir,65);
  }
  for(const [j,pos] of guardSlots.entries()){
   const e=createClaimEscort(i,state.next++,group,pos,j),dir=V.mul(axis,toFace?1:-1);
   e.yaw=Math.atan2(dir[0],dir[2]);e.pitch=0;e.vel=V.mul(dir,65);
  }
  return;
 }
}
function advanceDockedClaimTraffic(dt){
 if(!p.claimTraffic)return;
 for(const e of world)if((e.claimTrain||e.claimEscort)&&!e.dead)advanceParkedClaim(e,dt);
}
function advanceParkedClaim(e,dt){
 if(e.claimEscort){if(!e.npcPort||!updateNpcPort(e,dt))flyClaimEscort(e,dt)}else flyClaimTrain(e,dt);
}
function alertClaimFormation(e){
 for(const wing of world)if(!wing.dead&&wing.haulGroup===e.haulGroup)wing.retaliating=true;
}
function saveClaimTraffic(){
 const state=p.claimTraffic;if(!state||!chartedWalker())return;
 state.trains=world.filter(e=>(e.claimTrain||e.claimEscort)&&!e.dead).map(e=>({...combatShipSnapshot(e),route:e.claimRoute,slot:e.haulSlot,group:e.haulGroup,toFace:e.toFace,place:e.escortPlace,missileStock:e.missileStock,mineStock:e.mineStock,mineDelay:e.mineDelay,
  cargo:{...e.cargo},haulTrip:e.haulTrip,claimVisit:e.claimVisit,retaliating:e.retaliating,aggressed:e.aggressed,cruise:e.cruise,cruiseCharge:e.cruiseCharge}));
 state.mines=world.filter(e=>e.claimMine&&!e.dead).map(e=>({slot:e.claimOwner,pos:e.pos.slice(),vel:e.vel.slice(),life:e.life,safe:Math.max(0,e.safeUntil-simTime)}));
}
function restoreClaimTraffic(restore,arrival){
 const state=p.claimTraffic;if(!state)return;
 if(!chartedWalker()||!p.saffronTerminalChart||arrival||!restore){delete p.claimTraffic;return}
 for(const {route,slot,group,toFace,place,...data} of state.trains||[]){
  if(!claimRuns[route]||!data.pos?.every(Number.isFinite))continue;
  Object.assign(place!=null?createClaimEscort(route,slot,group,data.pos,place):createClaimTrain(route,slot,group,data.pos,toFace),data);
 }
 const mine=Hardware.mine.find(m=>m.id==='mooring');
 for(const m of state.mines||[])patrolMine(mine,m.pos,m.vel,m.life,m.safe,m.slot,'claim');
}
