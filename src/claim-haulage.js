'use strict';

const claimRuns=[
 {rig:0,name:'Silver weigh train',center:[-3455,0,-3480],yaw:-24,length:9811},
 {rig:2,name:'Copper weigh train',center:[-2268,0,-2257],yaw:-45,length:9229},
 {port:'Elbich Mining Facility',faction:'Kruger Minerals',name:'Assay line',center:[19468,0,-6830],yaw:47,length:21190,
  goods:['Consumer Goods','Diamonds','Food Rations','H-Fuel','Mining Machinery','Oxygen','Pharmaceuticals','Silver','Water']},
 {port:'Briesen Mining Facility',faction:'Daumann Heavy Construction',name:'Furnace line',center:[25450,0,3878],yaw:147,length:6987,
  goods:['Boron','Cobalt','Consumer Goods','Copper','Diamonds','Food Rations','H-Fuel','High-Temperature Alloy','Hydrocarbons','Mining Machinery','MOX','Niobium','Oxygen','Pharmaceuticals','Polymers','Light Arms','Water']}
].map(run=>{
 const a=run.yaw*Math.PI/180,half=[-Math.sin(a)*run.length/2,0,-Math.cos(a)*run.length/2];
 return {...run,line:[V.sub(run.center,half),V.add(run.center,half)]};
});
const diamondDispatch=chartPatrolRoute({name:'Diamond dispatch',port:'Solarius Station',faction:'Daumann Heavy Construction',
 goods:claimRuns[3].goods,order:[1,2,3],zones:[[-14517,-18573,157,5398],[-9178,-22607,110,9134],[3654,-24307,91,17069]]},furnacePoint);
const diamondRun=claimRuns.push(diamondDispatch)-1;
const freightPaint=[
 ['#8b7662','#91794f','#8b806d','#797464'],
 ['#547778','#6a8582','#506b70','#72857d'],
 ['#ad7659','#a26b4e','#967054','#b4815c']
];
function freightLivery(e){
 const fleet=clamp((e.claimRoute??0)-1,0,2);
 return freightPaint[fleet][hash(e.name||e.faction||'freight')%4];
}
function claimMoorOwner(port,slot,except=null){
 if(!p.claimTraffic)return null;
 return world.find(e=>e!==except&&!e.claimArmored&&!e.dead&&e.claimVisit?.port===port.name&&e.claimVisit.slot===slot)||null;
}
function claimJawClosure(e){
 const s=e.claimVisit;if(!s)return 0;
 if(s.phase==='unload'||s.phase==='load')return 1;
 if(s.phase==='release')return 1-smoothStep(clamp(s.age/freightLatchTime,0,1));
 return smoothStep(clamp((s.age-s.duration+freightLatchTime)/freightLatchTime,0,1));
}
function claimFreightPort(e){
 const run=claimRuns[e.claimRoute];
 if(run.port)return laneRoutePort(e.toFace?run.port:'gate:Stuttgart');
 return e.toFace?world.find(q=>q.walkerRig===claimRuns[e.claimRoute].rig):laneRoutePort('Freistadt Base');
}
function claimFreightFrame(port,slot,craft){
 if(craft.claimArmored){
  const b=saffronBayFrame(port,slot);b.inside=V.sub(b.mouth,V.mul(b.axis,44));return b;
 }
 if(guildMoor(port)){
  const b=walkerMoorFrame(port,craft);
  // Trains need their turning and braking envelope outside the excavator's arms.
  if(!port.saffronStacked)b.exit=V.add(b.inside,V.mul(b.axis,300));
  return b;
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
 claimClearings=claimRuns.filter(run=>run!==diamondDispatch).map(run=>{
  const rig=run.port?laneRoutePort(run.port):world.find(e=>e.walkerRig===run.rig),b=claimFreightFrame(rig,0,craft);
  return [run.line[0],b.exit,b.mouth];
 });
}
function freeClaimMoor(port,e){
 if(e.claimArmored){
  const slot=assignSaffronBay(port,e);
  return saffronBayOccupied(port,slot,e)?null:slot;
 }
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
 const run=claimRuns[e.claimRoute],seed=hash(e.name+'/'+(e.haulTrip||0));
 if(run.port){
  const stock=atFace?CommodityMarkets.stock(p.system,run.port):null;
  const goods=stock?run.goods.filter(name=>stock.includes(name)):run.goods;
  return {name:goods[seed%goods.length],quantity:64+seed%129};
 }
 const rig=world.find(q=>q.walkerRig===run.rig);
 const goods=['Oxygen','Food Rations','Engine Components','H-Fuel'];
 return {name:atFace?rig.walkerMineral:goods[seed%goods.length],quantity:64+seed%129};
}
function createClaimTrain(route,slot,group,pos,toFace,armored=false,large=false){
 const model=Models.names.indexOf(armored?'Armored Transport':large?'Large Train':'Train');
 const gun=U.guns.findIndex(w=>w.registry===(armored?'Adv. Starbeam Turret':'Freight train turret'));
 const turrets=Array(6).fill(gun);if(armored)turrets.push(...Array(3).fill(U.guns.findIndex(w=>w.registry==='Starbeam Turret')));
 const e=makeEnemy(pos,false,slot%4,{model}),strength=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const health=Math.round((armored?2600*4.1084:10500)*.04*strength);
 Object.assign(e,{kind:'traffic',pilotLevel:route===diamondRun?12:11,claimRoute:route,claimTrain:true,largeTrain:large,claimArmored:armored,haulSlot:slot,haulGroup:group,toFace,name:claimRuns[route].name+(armored?' bond carrier ':' ')+(slot+1),
  faction:claimRuns[route].faction||'Independent Miners Guild',vesselClass:armored?'Armored transport':large?'Long freight train':'Ore train',model,hullIndex:U.ships.findIndex(h=>h.registry==='Humpback'),scale:armored?15:32,r:armored?38:large?115:83,mooring:armored?null:'medium',personality:'merchant',
  health,maxHealth:health,shield:0,maxShield:0,shieldType:'Unshielded freight frame',fitClass:5,gunSlots:0,gunIndex:gun,gunLoadout:[],turretLoadout:turrets,
  launcherIndex:null,disruptorIndex:null,disruptorStock:0,missileStock:0,cmStock:0,retaliating:false,aggressed:false,laneTarget:null,haulTrip:0});
 const lot=claimShipment(e,!toFace);e.cargo={[lot.name]:lot.quantity};assignFreightCrew(e);
 return e;
}
function createClaimEscort(route,slot,group,pos,place,senior=false){
 const faction=claimRuns[route].faction||'Independent Miners Guild',fit=claimRuns[route].port?'company':'guild';
 const e=fitSaffronFighter(fit,faction,pos,slot,route===diamondRun?furnacePatrolFitting('furnace',senior?0:1):saffronFittings[fit]);
 Object.assign(e,{claimEscort:true,pilotLevel:(route===diamondRun?12:11)-(senior?0:1),claimRoute:route,haulSlot:slot,haulGroup:group,escortPlace:place,escortSenior:senior,name:(route===diamondRun?'Dispatch escort ':'Assay flight ')+(slot+1)});
 assignFreightCrew(e);return e;
}
function claimOpponent(e){
 return saffronOpponent(e,claimRuns[e.claimRoute].port?(e.faction==='Kruger Minerals'?'assay':'furnace'):'guild');
}
function flyClaimEscort(e,dt){
 if(e.claimPassage){flyFreightGate(e,dt);return}
 const leader=world.find(q=>q.claimTrain&&q.haulGroup===e.haulGroup&&!q.dead);
 if(!leader){
  if(claimRuns[e.claimRoute].port){flyFreightGate(e,dt);return}
  const hub=laneRoutePort('Freistadt Base');
  if(e.routePrevious===hub?.id)e.dead=true;else if(hub)updateNpcRoute(e,dt,hub);
  return;
 }
 const slot=e.escortPlace,side=slot%2?-1:1;
 const offset=leader.claimVisit?[side*(260+slot*40),110+slot*31,80]:[side*(107+slot*30),23+slot*17,-125-slot*52];
 const point=mountToWorld(offset,leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1);
 const leaderWantsCruise=leader.cruise||leader.cruiseCharge>0;
 if(dist(point,e.pos)<12){advanceNpcCruise(e,dt,leaderWantsCruise);e.vel=V.mul(e.vel,Math.exp(-3*dt));e.pos=V.add(e.pos,V.mul(e.vel,dt));return}
 const delta=V.sub(point,e.pos),range=V.len(delta),avoid=npcSceneryDetour(e,leader,V.mul(delta,1/range),range);
 advanceNpcCruise(e,dt,leaderWantsCruise&&!avoid);
 const speed=Math.min(e.cruise?640:175,Math.max(15,V.len(leader.vel)+range*.75));
 steerPatrol(e,avoid?V.add(e.pos,V.mul(avoid,250)):point,speed,dt);
}
function beginClaimTransfer(e,port,slot){
 const s={port:port.name,slot,phase:'dock',age:0,duration:9+freightLatchTime,from:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll};
 e.claimVisit=s;e.cruise=false;e.cruiseCharge=0;
 if(e.claimArmored){e.harborBay=slot;reserveShutters(port,s.duration,slot)}
 if(flight.auto===e.id&&flight.autoMode==='formation'){manualFlight();flight.throttle=0;notify('Train docking · hold clear of the loading arm')}
}
function claimStackedApproach(s,b,time){
 // Pass the inner hold on the mooring axis, even when the train arrived
 // off-centre at the outer hold. Both legs share velocity at the join.
 const outer=dist(s.from,b.entry),inner=dist(b.entry,b.inside),first=time*outer/(outer+inner);
 const join=V.mul(b.axis,-(outer+inner)/time);
 if(s.age<first)return playerLanePose({from:s.from,end:b.entry,startVelocity:s.vel,finishVelocity:join,duration:first},s.age);
 return playerLanePose({from:b.entry,end:b.inside,startVelocity:join,finishVelocity:[0,0,0],duration:time-first},Math.min(time,s.age)-first);
}
function advanceClaimTransfer(e,port,dt){
 const s=e.claimVisit,b=claimFreightFrame(port,s.slot,e),axis=b.axis;
 const inwardYaw=Math.atan2(-axis[0],-axis[2]),inwardPitch=Math.asin(-axis[1]);s.age=Math.min(s.duration,s.age+dt);
 if(s.phase==='dock'){
  const time=s.duration-freightLatchTime,q=clamp(s.age/time,0,1),turn=smoothStep(clamp(s.age/2.4,0,1));
  const pose=port.saffronStacked?claimStackedApproach(s,b,time):playerLanePose({from:s.from,end:b.inside,startVelocity:s.vel,finishVelocity:[0,0,0],duration:time},q*time);
  Object.assign(e,pose,{yaw:s.yaw+normAngle(inwardYaw-s.yaw)*turn,pitch:s.pitch+(inwardPitch-s.pitch)*turn,roll:s.roll*(1-turn)});
  if(s.age>=s.duration){
   s.phase='unload';s.age=0;s.duration=8;s.incoming={...e.cargo};s.outgoing=claimShipment(e,e.toFace);
  }
 }else if(s.phase==='release'){
  const time=s.duration-freightLatchTime,q=clamp((s.age-freightLatchTime)/time,0,1);
  const pose=playerLanePose({from:b.inside,end:b.exit,startVelocity:[0,0,0],finishVelocity:V.mul(axis,35),duration:time},q*time);
  const turn=smoothStep(clamp((q-.45)/.5,0,1));
  Object.assign(e,pose,{yaw:inwardYaw+Math.PI*turn,pitch:inwardPitch*(1-2*turn),roll:0});
  if(s.age>=s.duration){e.claimVisit=null;e.toFace=!e.toFace;e.haulTrip++;if(e.claimRoute===diamondRun)e.claimLeg=0}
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
   if(q>=1){
    s.phase='release';s.age=0;s.duration=9+freightLatchTime;
    if(e.claimArmored)reserveShutters(port,s.duration,s.slot);
   }
  }
 }
}
function flyClaimTrain(e,dt){
 const port=claimFreightPort(e);if(!port)return;
 if(e.claimRoute===diamondRun&&diamondDispatch.legs[e.claimLeg]){
  const point=diamondDispatch.legs[e.claimLeg][e.toFace?0:1];
  if(dist(e.pos,point)<105){e.claimLeg+=e.toFace?-1:1;return}
  const fix={id:'diamond dispatch '+e.claimLeg,pos:point,r:0,offLane:true,escortCheckpoint:true};
  e.speed=V.len(e.vel);const pass=walkerPassage(fix,e,point);if(pass)fix.pos=pass;
  updateNpcRoute(e,dt,fix);return;
 }
 if(port.kind==='gate'){flyFreightGate(e,dt);return}
 if(!guildMoor(port)&&!port.saffronTerminal)return;
 if(e.claimVisit){advanceClaimTransfer(e,port,dt);return}
 const available=freeClaimMoor(port,e),slot=available??0,b=claimFreightFrame(port,slot,e);
 const point=available!=null?b.exit:mountToWorld([220+(e.haulSlot%3)*85,115,210],b.exit,b.basis,1);
 if(dist(e.pos,point)<35&&available!=null){beginClaimTransfer(e,port,available);return}
 updateNpcRoute(e,dt,{id:-1,pos:point,offLane:true,escortCheckpoint:true,r:0});
}
function flyFreightGate(e,dt){
 const gate=laneRoutePort('gate:Stuttgart'),axis=V.basis(gate.yaw,gate.pitch,gate.roll)[2];
 const pre=V.sub(gate.pos,V.mul(axis,340));
 if(!e.claimPassage){
  const busy=world.some(q=>q!==e&&!q.dead&&q.claimPassage)||transit?.e===gate;
  const fix=busy?mountToWorld([(e.haulSlot%2?1:-1)*(170+35*(e.haulSlot%3)),68,-160],pre,V.basis(gate.yaw),1):pre;
  if(busy||dist(e.pos,fix)>25){updateNpcRoute(e,dt,{id:-1,offLane:true,escortCheckpoint:true,r:0,pos:fix});return}
  e.claimPassage={age:0,from:e.pos.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll};
  e.cruise=false;e.cruiseCharge=0;
  if(flight.autoMode==='formation'&&flight.auto===e.id){manualFlight();flight.throttle=0;notify('Gate clearance · hold for the departing convoy')}
 }
 const s=e.claimPassage;s.age+=dt;
 const q=smoothStep(clamp(s.age/2.5,0,1));
 e.yaw=s.yaw+normAngle(gate.yaw-s.yaw)*q;e.pitch=s.pitch+(gate.pitch-s.pitch)*q;e.roll=s.roll+(gate.roll-s.roll)*q;
 if(s.age<2.5){e.pos=V.mix(s.from,pre,q);e.vel=V.mul(V.sub(pre,s.from),6*(s.age/2.5)*(1-s.age/2.5)/2.5);return}
 const pose=playerLanePose({from:pre,end:V.add(gate.pos,V.mul(axis,118)),startVelocity:[0,0,0],finishVelocity:V.mul(axis,150),duration:6},Math.min(6,s.age-2.5));
 Object.assign(e,pose);gate.chargedUntil=worldClock+.6;
 if(s.age>=8.5){e.dead=true;burst(gate.pos,'#9ccaff',14,25);soundAt('jump',gate.pos,{transit:'gate'})}
}
function updateClaimTraffic(dt){
 const furnace=chartedFurnace()&&p.diamondHarborChart;
 if(!(furnace||chartedWalker()&&p.saffronTerminalChart)||p.port||p.mission||transit||warp||flight.sequence)return false;
 const state=p.claimTraffic??={system:p.system,next:0,wait:{}},active=world.filter(e=>(e.claimTrain||e.claimEscort)&&!e.dead);
 for(const e of active){
  if(dist(e.pos,flight.pos)>22500)e.dead=true;
  else if(e.claimEscort&&!e.docked)layPatrolMine(e,dt,'mooring');
 }
 if(p.saffronPatrols?.furnaceClock!=null&&chartedFurnace())return false;
 let inside=false;
 for(const [i,run] of claimRuns.entries()){
  if((i===diamondRun)!==!!furnace)continue;
  const leg=furnace?run.legs.findIndex(line=>insideSaffronLeg(line,flight.pos)):0;
  if(leg<0||!furnace&&segmentGap(...run.line,flight.pos)>750)continue;
  const interval=run.port?30:90;
  inside=true;state.wait[i]=(state.wait[i]??interval)-dt;
  if(state.wait[i]>0)continue;
  const near=world.filter(e=>isFlightVessel(e)&&dist(e.pos,flight.pos)<4200);
  state.wait[i]=near.some(isHostile)?20:interval;
  if(near.some(e=>e.claimRoute===i))continue;
  const roll=Math.random();if(roll>=(run.port ? .35 : .33))continue;
  spawnClaimFormation(i,state,near.length,!!run.port&&roll>=.25,leg);
 }
 return inside;
}
function spawnClaimFormation(i,state,nearbyCount,armored=false,leg=0,origin=flight.pos,encounter=null){
 const run=claimRuns[i],line=run.legs?run.legs[leg]:run.line,length=dist(...line);
 const axis=V.unit(V.sub(line[1],line[0])),side=V.unit(V.cross([0,1,0],axis));
 const along=V.dot(V.sub(origin,line[0]),axis),toFace=state.next%2===0,count=armored||Math.random()<5/8?1:2,group=state.next;
 const senior=Math.floor(Math.random()*2);
 // Armored patrols always carry a junior escort. At the port they may arrive
 // alone. Two port transports have only one optional junior between them.
 const minJunior=armored&&encounter!=='area'?1:0;
 const maxJunior=encounter==='area'&&count===2?1:2;
 const escorts=senior+minJunior+Math.floor(Math.random()*(1+maxJunior-minJunior));
 if(!encounter&&count+escorts+nearbyCount>(i===diamondRun?4:5))return;
 const cruise=encounter==='path',pace=cruise?565:65;
 for(let attempt=0;attempt<10;attempt++){
  const d=clamp(along+(attempt%2?-1:1)*(1200+attempt*55),190,length-190);
  const lead=V.add(line[0],V.mul(axis,d)),positions=Array.from({length:count},(_,j)=>V.add(lead,V.add(V.mul(side,(attempt%3-1)*150+j*165),V.mul(axis,-j*230))));
  const guardSlots=Array.from({length:escorts},(_,j)=>V.add(lead,V.add(V.mul(side,(j%2?-1:1)*(200+j*48)),V.add([0,56+j*30,0],V.mul(axis,-175-j*75)))));
  if([...positions,...guardSlots].some(pos=>dist(pos,flight.pos)<600||i===diamondRun&&dist(pos,furnaceSun.lethalCenter)<furnaceSun.lethalRadius+145||world.some(q=>!q.dead&&dist(q.pos,pos)<q.r+145)))continue;
  const dir=V.mul(axis,(toFace?1:-1)*(i===diamondRun?-1:1));
  for(const pos of positions){
   const large=i===diamondRun&&!armored&&Math.random()<.5;
   const e=createClaimTrain(i,state.next++,group,pos,toFace,armored,large);if(i===diamondRun)e.claimLeg=leg;
   e.yaw=Math.atan2(dir[0],dir[2]);e.pitch=0;e.cruise=cruise;e.vel=V.mul(dir,pace);
  }
  for(const [j,pos] of guardSlots.entries()){
   const e=createClaimEscort(i,state.next++,group,pos,j,!!senior&&j===0);
   e.yaw=Math.atan2(dir[0],dir[2]);e.pitch=0;e.cruise=cruise;e.vel=V.mul(dir,pace);
  }
  return;
 }
}
function advanceDockedClaimTraffic(dt){
 if(p.claimTraffic||p.saffronPatrols)for(const e of world)if(!e.dead){
  if(e.saffronPatrol)flySaffronPatrol(e,dt);
  else if(e.claimTrain||e.claimEscort)advanceParkedClaim(e,dt);
 }
 ageNpcCruiseDisruptions(dt);
}
function advanceParkedClaim(e,dt){
 if(e.claimEscort){if(!e.npcPort||!updateNpcPort(e,dt))flyClaimEscort(e,dt)}else flyClaimTrain(e,dt);
}
function alertClaimFormation(e){
 for(const wing of world)if(!wing.dead&&wing.haulGroup===e.haulGroup)wing.retaliating=true;
}
function saveClaimTraffic(){
 const state=p.claimTraffic;if(!state||!(chartedWalker()||chartedFurnace()))return;
 state.follow=flight.autoMode==='formation'?getE(flight.auto)?.haulSlot??null:null;
 state.doors=[];
 for(const e of world){
  if(e.dead||!e.claimArmored||!e.claimVisit)continue;
  const s=e.claimVisit,door=claimFreightPort(e)?.harborCycles?.[s.slot];
  if(door)state.doors.push({port:s.port,slot:s.slot,from:door.from,elapsed:worldClock-door.start,remaining:door.until-worldClock});
 }
 state.trains=world.filter(e=>(e.claimTrain||e.claimEscort)&&!e.dead).map(e=>({...combatShipSnapshot(e),route:e.claimRoute,slot:e.haulSlot,group:e.haulGroup,toFace:e.toFace,place:e.escortPlace,senior:e.escortSenior,large:!!e.largeTrain,claimLeg:e.claimLeg,missileStock:e.missileStock,mineStock:e.mineStock,mineDelay:e.mineDelay,
  cargo:{...e.cargo},armored:!!e.claimArmored,freightCrew:e.freightCrew||null,haulTrip:e.haulTrip,claimVisit:e.claimVisit,claimPassage:e.claimPassage,retaliating:e.retaliating,aggressed:e.aggressed,cruise:e.cruise,cruiseCharge:e.cruiseCharge}));
 state.mines=world.filter(e=>e.claimMine&&!e.dead).map(e=>({slot:e.claimOwner,...mineFlightRecord(e)}));
}
function restoreClaimTraffic(restore,arrival){
 const state=p.claimTraffic;if(!state)return;
 if((state.system||'Omega-7')!==p.system||!(chartedFurnace()&&p.diamondHarborChart||chartedWalker()&&p.saffronTerminalChart)||arrival||!restore){delete p.claimTraffic;return}
 for(const {route,slot,group,toFace,place,armored,large,senior,...data} of state.trains||[]){
  if(!claimRuns[route]||(route===diamondRun)!==chartedFurnace()||!data.pos?.every(Number.isFinite))continue;
  const e=Object.assign(place!=null?createClaimEscort(route,slot,group,data.pos,place,senior):createClaimTrain(route,slot,group,data.pos,toFace,armored,large),data);
  if(armored&&e.claimVisit)e.harborBay=e.claimVisit.slot;
 }
 for(const door of state.doors||[]){
  const port=laneRoutePort(door.port);if(!port?.saffronTerminal)continue;
  (port.harborCycles??={})[door.slot]={from:door.from,start:worldClock-door.elapsed,until:worldClock+door.remaining};
 }
 const mine=Hardware.mine.find(m=>m.id==='mooring');
 for(const m of state.mines||[])restorePatrolMine(mine,m,m.slot,'claim');
}

function resumeClaimFormation(){
 const slot=p.claimTraffic?.follow;if(slot==null)return;
 const leader=world.find(e=>(e.claimTrain||e.claimEscort)&&e.haulSlot===slot&&!e.dead&&!e.claimVisit);
 if(leader&&!isHostile(leader))maneuver('formation',leader);
}
