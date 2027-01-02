import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const {run}=game({startFree:false});
run(`p=newPilot('free');p.system='New York';spawnLocal();enterFlight();flight.view='chase'`);

test('The chase camera holds its distance at lane and cruise speed',()=>{
 const gaps=JSON.parse(run(`(()=>{const out={};
  for(const speed of [60,300,2500]){
   flight.pos=[0,0,0];flight.yaw=flight.pitch=flight.roll=0;flight.cam=null;flight.camFrom=null;
   const list=[];for(let i=0;i<240;i++){flight.pos=V.add(flight.pos,[0,0,speed*Math.min(1,i/120)/60]);chaseCam(1/60);list.push(dist(flight.cam,flight.pos))}
   out[speed]={most:Math.max(...list),step:Math.max(...list.slice(1).map((v,i)=>Math.abs(v-list[i])))};
  }return JSON.stringify(out)})()`));
 for(const [speed,q] of Object.entries(gaps)){
  assert.ok(q.most<45,`${speed} m/s leaves the camera ${q.most.toFixed(1)} behind`);
  assert.ok(q.step<1.2,`${speed} m/s moves the camera ${q.step.toFixed(2)} in one frame`);
 }
});

test('The chase view closes in when a rock comes between it and the ship',()=>{
 const q=JSON.parse(run(`(()=>{const keep=world,rock=world.find(e=>e.kind==='rock'&&!e.dead);
  flight.pos=[0,0,0];flight.yaw=flight.pitch=flight.roll=0;flight.cam=flight.camFrom=null;
  const back=V.unit([0,4.7,-15.2]),see=()=>{let c;for(let i=0;i<240;i++)c=chaseCam(1/60);return dist(c.eye,flight.pos)};
  world=[];const open=see();
  const stone={...rock,scale:3,r:5,pos:V.mul(back,15)};world=[stone];const first=dist(chaseCam(1/60).eye,flight.pos),near=see();
  const axis=V.unit(V.sub(chaseCam(1/60).eye,flight.pos)),hit=entityRayHit(flight.pos,axis,stone);
  world=[];const step=dist(chaseCam(1/60).eye,flight.pos)-near,again=see();
  world=keep;return JSON.stringify({open,first,near,hit,step,again})})()`));
 assert.ok(q.hit>8&&q.hit<q.open,'the rock lies on the line of sight');
 assert.ok(q.near<q.hit&&q.first<q.hit,`the lens sits ${q.near.toFixed(1)} back with the rock at ${q.hit.toFixed(1)}`);
 assert.ok(q.step>0&&q.step<1,'the lens eases back out');
 assert.ok(Math.abs(q.again-q.open)<.1,'the usual distance returns');
});

test('A beam close astern never hides the ship unless it is against the hull',()=>{
 const rows=JSON.parse(run(`(()=>{const keep=world,rock=world.find(e=>e.kind==='rock'&&!e.dead),back=V.unit([0,4.7,-15.2]),out=[];
  for(let gap=6.2;gap<12;gap+=.4){const stone={...rock,scale:.3,r:.5,pos:V.mul(back,gap)};
   flight.pos=[0,0,0];flight.yaw=flight.pitch=flight.roll=0;flight.cam=flight.camFrom=null;world=[];for(let i=0;i<60;i++)chaseCam(1/60);
   world=[stone];const c=chaseCam(1/60),axis=V.unit(V.sub(c.eye,flight.pos)),hit=entityRayHit(flight.pos,axis,stone);
   out.push({gap,lens:dist(c.eye,flight.pos),hit})}
  world=keep;return JSON.stringify(out)})()`));
 assert.ok(rows.some(q=>q.hit!=null&&q.hit<8));
 for(const q of rows)if(q.hit!=null)assert.ok(q.lens<q.hit,JSON.stringify(q));
});

test('Traffic leans into a turn and returns to level',()=>{
 const q=JSON.parse(run(`(()=>{const e=world.find(e=>isFlightVessel(e)&&e.model!=null&&!e.capital&&!e.docked&&!e.npcPort&&!e.npcLane);
  const keep=world;world=[e];e.roll=0;e.yaw=0;e.vel=[0,0,90];
  const fly=(rate,n)=>{for(let i=0;i<n;i++){e.yaw+=rate/60;bankTraffic(1/60)}return e.roll};
  const right=fly(.5,120),level=fly(0,600),left=fly(-.5,120);
  // A controller which sets its own roll keeps it.
  for(let i=0;i<60;i++){e.yaw+=.5/60;e.roll=.3+i*.001;bankTraffic(1/60)}
  const own=e.roll;world=keep;return JSON.stringify({right,level,left,own})})()`));
 assert.ok(q.right<-.03,'a right turn rolls right');
 assert.ok(q.left>.03,'a left turn rolls left');
 assert.ok(Math.abs(q.level)<.01,'straight flight is level');
 assert.equal(q.own.toFixed(3),'0.359');
});

test('A lost ship leaves tumbling hull pieces which keep its velocity',()=>{
 const q=JSON.parse(run(`(()=>{const e=world.find(e=>isFlightVessel(e)&&e.model!=null&&!e.docked);
  hullBreaks.length=0;e.vel=[40,0,0];const from=e.pos.slice();
  e.dead=true;effect3D('detonation',e.pos,40);breakLostHulls();
  const b=hullBreaks[0],pieces=shatterMesh(b.source,b.count,b.seed);
  for(let i=0;i<60;i++)updateHullBreaks(1/60);
  const share=pieces.reduce((s,x)=>s+x.share,0);
  return JSON.stringify({pieces:pieces.length,share,moved:b.pos[0]-from[0],spin:pieces.map(x=>pieceMotion(x,b.serial,{push:b.push,spin:b.spin}).rate)})})()`));
 assert.ok(q.pieces>=6,`${q.pieces} pieces`);
 assert.ok(Math.abs(q.share-1)<.02,`the pieces hold ${q.share} of the hull`);
 assert.ok(Math.abs(q.moved-40)<.1,`the wreck moved ${q.moved}`);
 assert.ok(q.spin.every(x=>x>.1));
});

test('The idle drive burns low and spools with the throttle',()=>{
 const q=JSON.parse(run(`(()=>{flight.cruise=flight.boost=flight.engineKill=false;flight.plume=null;flight.throttle=0;
  const idle=pilotDrivePower();flight.throttle=1;worldClock+=1/60;const first=pilotDrivePower();
  for(let i=0;i<90;i++){worldClock+=1/60;pilotDrivePower()}return JSON.stringify({idle,first,full:pilotDrivePower()})})()`));
 assert.ok(q.idle<.25);assert.ok(q.first<.5);assert.ok(q.full>1.3);
});

test('Traffic gathers way into cruise and eases out of it without gaining time',()=>{
 for(const leg of [9000,3500,2200]){
  const q=JSON.parse(run(`(()=>{const fly=step=>{const e={cruise:false,cruiseCharge:0};let x=0,v=90,t=0,peak=0;
   while(${leg}-x>30&&t<200){const dt=1/60,left=${leg}-x;advanceNpcCruise(e,dt,left>500);
    const pace=Math.min(left*.8,step?(e.cruise?565:90):npcCruisePace(e,90,565,dt,left-500)),w=v+(pace-v)*(1-Math.exp(-dt*2.4));
    if(left>120)peak=Math.max(peak,Math.abs(w-v)/dt);v=w;x+=v*dt;t+=dt}
   return {t,peak}};return JSON.stringify({step:fly(true),ramp:fly(false)})})()`));
  assert.ok(q.ramp.peak<300,`${leg} m leg pulls ${q.ramp.peak.toFixed(0)} m/s2`);
  assert.ok(q.step.peak>1000);
  assert.ok(Math.abs(q.ramp.t-q.step.t)<.35,`${leg} m leg takes ${q.ramp.t.toFixed(2)} s against ${q.step.t.toFixed(2)} s`);
 }
});

test('A disrupted cruise drive drops out at once',()=>{
 assert.equal(run(`(()=>{const e={cruise:true};npcCruisePace(e,90,565,1/60);disruptNpcCruise(e);return npcCruisePace(e,90,565,1/60)})()`),90);
});

test('an offset start never throws the pilot across the berth',()=>{
 const {run}=game({startFree:false});
 const routes=JSON.parse(run(`(()=>{const out=[];p=newPilot('free');
  for(const system of ['Hokkaido','Honshu','Leeds','New York','Sigma-13']){p.system=system;spawnLocal();enterFlight();
   for(const e of world.filter(e=>['station','planet'].includes(e.kind)&&hasFixedBerth(e))){
    const b=berthFrame(e),side=V.basis(Math.atan2(b.axis[0],b.axis[2]))[0];
    for(const a of [0,.4,1.2,2.4]){
     const from=V.unit(V.add(V.mul(b.axis,Math.cos(a)),V.mul(side,Math.sin(a))));
     flight.pos=V.add(e.pos,V.mul(from,(e.r||150)+350));flight.vel=[0,0,0];
     const r=dockingRoute(e,flight),h=.1,at=t=>dockingRoutePose(r,t).pos;let peak=0;
     for(let t=h;t<r.duration-h;t+=h)peak=Math.max(peak,V.len(V.sub(V.add(at(t+h),at(t-h)),V.mul(at(t),2)))/h/h);
     out.push([e.name,a,Math.round(peak),dist(at(r.duration),b.inside)]);
    }}}
  return JSON.stringify(out)})()`));
 assert.ok(routes.length>60);
 for(const [name,a,peak,miss] of routes){
  assert.ok(peak<150,name+' from '+a+' pushes '+peak+' m/s2');
  assert.ok(miss<.5,name+' stops '+miss+' m from the berth');
 }
});

test('a wingman shares the bank of its leader and flies level on a bare course',()=>{
 const {run}=game({startFree:false});
 const [wing,level]=JSON.parse(run(`(()=>{const fly=basis=>{const e={yaw:0,pitch:0,roll:0,vel:[0,0,80],pos:[0,0,0]};for(let i=0;i<180;i++)alignWingSlot(e,1/60,5,basis);return e.roll};
  return JSON.stringify([fly(V.basis(0,0,-.33)),fly([null,null,[0,0,1]])])})()`));
 assert.ok(Math.abs(wing+.33)<.01,String(wing));
 assert.ok(Math.abs(level)<1e-9,String(level));
});

test('a ship resting against a rock works its way round and flies on',()=>{
 const {run}=game({startFree:false});
 const r=JSON.parse(run(`(()=>{p=newPilot('free');p.system='New York';spawnLocal();enterFlight();
  const ship=world.find(e=>e.kind==='traffic'&&!e.docked&&!e.npcPort),reach=vesselReach(ship);
  const face=rock=>sweepFlightSolids(V.add(rock.pos,[0,0,-(rock.r*3+reach)]),rock.pos,0,{solids:[rock],craft:{...ship,pos:rock.pos,yaw:0,pitch:0,roll:0},radius:reach,route:true});
  const rock=world.filter(e=>e.kind==='rock'&&!e.dead&&e.r>10&&e.r<60).sort((a,b)=>a.r-b.r).find(face);
  world=world.filter(e=>e===rock||e.kind!=='rock'&&!isFlightVessel(e)||e===ship);flight.pos=V.add(rock.pos,[0,900,0]);
  const goal={id:'past the rock',pos:V.add(rock.pos,[0,0,1500]),offLane:true,escortCheckpoint:true,r:0};
  // Settle the hull on the near face, as a turn beside a rock can.
  ship.pos=V.add(rock.pos,[0,0,face(rock).distance-.01-rock.r*3-reach]);Object.assign(ship,{vel:[0,0,0],yaw:0,pitch:0,roll:0,cruise:false,cruiseCharge:0});
  const start=dist(ship.pos,goal.pos);let inside=0;
  for(let i=0;i<300;i++){updateNpcRoute(ship,.1,goal);if(dist(ship.pos,rock.pos)<rock.r*.4)inside++}
  return JSON.stringify([start-dist(ship.pos,goal.pos),inside])})()`));
 assert.ok(r[0]>700,'made '+r[0]+' m in half a minute');assert.equal(r[1],0);
});

test('no lane lets a hands-off ship run into anything',()=>{
 const {run}=game({startFree:false}),slowed=[];
 const setup=`globalThis.ride=(e,after=8,keyed=false)=>{const m=getE(e.mate),axis=V.unit(V.sub(m.pos,e.pos));
  transit=warp=null;flight.auto=flight.autoMode=null;flight.pos=V.sub(e.pos,V.mul(axis,60));flight.yaw=Math.atan2(axis[0],axis[2]);flight.pitch=Math.asin(axis[1]);flight.roll=0;
  flight.direction=V.basis(flight.yaw,flight.pitch);flight.vel=V.mul(axis,20);flight.speed=20;flight.throttle=.1;p.hull=maxHull();p.shield=maxShield();
  // Passing traffic is not part of the lane.
  const clear=()=>{world=world.filter(q=>!isFlightVessel(q)||freightPatrolMoor(q))};clear();
  transitStart(e);for(let i=0;transit&&i<4000;i++){updateFlight(.05);clear()}
  const at=flight.pos.slice(),speed=V.len(flight.vel),throttle=flight.throttle,health=p.hull+p.shield;
  if(keyed)keys.add('KeyW');let low=health;
  for(let t=0;t<after;t+=.05){updateFlight(.05);clear();low=Math.min(low,p.hull+p.shield)}
  keys.delete('KeyW');
  return {released:!transit,speed,throttle,hurt:health-low,ran:dist(at,flight.pos),end:V.len(flight.vel)}}`;
 let lanes=0;
 for(const name of JSON.parse(run('JSON.stringify(Object.values(U.systems).map(s=>s.name))'))){
  run(`p=newPilot('free');p.system=${JSON.stringify(name)};spawnLocal();enterFlight();${setup}`);
  // Every lane in both directions: what lies on the line the ship will drift
  // along, and what the lane does about it.
  const rows=JSON.parse(run(`JSON.stringify(world.filter(e=>e.kind==='lane'&&getE(e.mate)).map(e=>{
   const m=getE(e.mate),axis=V.unit(V.sub(m.pos,e.pos)),t={e,axis,from:twinLaneRelay(e)?texasLaneBore(e,axis):e.pos,to:twinLaneRelay(e)?texasLaneBore(m,axis):m.pos};
   flight.vel=V.mul(axis,20);const pace=laneReleasePace(V.add(t.to,V.mul(axis,95)),axis);prepareLaneMotion(t,pace);
   const last=t.gridRide?gridLanePose(t.gridRide,t.duration):playerLanePose(t,t.duration);
   return {id:e.id,name:e.name,pace,speed:V.len(last.vel),off:dist(last.pos,t.end),marked:!!t.finishVelocity}}))`));
  lanes+=rows.length;
  for(const row of rows){
   assert.ok(Math.abs(row.speed-row.pace)<.01&&row.off<.1,JSON.stringify(row));
   assert.equal(row.marked,row.pace<60,row.name);
   if(row.pace===60)continue;
   slowed.push(row.name);
   if(/relay/.test(row.name))continue;
   const r=JSON.parse(run(`JSON.stringify(ride(getE(${JSON.stringify(row.id)})))`));
   assert.ok(r.released&&r.speed<=20.01&&r.throttle===0,row.name+JSON.stringify(r));
   assert.equal(r.hurt,0,row.name);assert.ok(r.ran<15&&r.end<.5,row.name+JSON.stringify(r));
  }
 }
 assert.ok(lanes>750,String(lanes));
 for(const name of ['Manhattan → Detroit Munitions','West Point Military Academy → Cresset Relay','Pueblo Station → Denver','Denver → Pueblo Station','Leeds jump gate → Waterloo Station','Dublin jump gate → Waterloo Station','Texas jump gate → Atka'])
  assert.ok(slowed.includes(name+' · 1'),name);
 // The throttle answers from the first frame after release. A clear lane is as before.
 run(`p=newPilot('free');p.system='New York';spawnLocal();enterFlight();${setup}`);
 const go=JSON.parse(run(`JSON.stringify(ride(world.find(e=>e.name==='Manhattan → Detroit Munitions · 1'),.5,true))`));
 assert.ok(go.end>5,JSON.stringify(go));
 const free=JSON.parse(run(`JSON.stringify(ride(world.find(e=>e.name==='Detroit Munitions → Manhattan · 1'),1))`));
 assert.ok(Math.abs(free.speed-60)<.01&&free.throttle>.5&&free.ran>50,JSON.stringify(free));
});
