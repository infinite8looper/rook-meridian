import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function departures(){
 const {run}=game();
 run(`
 let draws=0;
 mountViewer=renderWorld=overlayFlight=resizeOverlay=()=>{};
 renderPortVista=()=>draws++;
 arrive('Colorado');
 const port=laneRoutePort('Pueblo Station');
 dockAt(port);
 const b=berthFrame(port),cam=dockVista.camera;
 function booked(group){
  const e=createAsterTrader(1,'transport',0,group,false,true,b.inside.slice());
  return Object.assign(e,{deliveryPort:port.name,asterLeg:'delivery',docked:true,
   npcPort:{phase:'launchqueue',age:0,duration:3,port:port.id,axis:b.axis,ticket:++portQueueTicket,berthRoute:{frame:b}}});
 }
 const lead=booked(32);
 const frameDt=1/60;
 function watch(){
  const previous=worldClock;
  updatePortDeparture(frameDt);
  updatePortVista(frameDt,previous===worldClock);
 }
 watch();
 `);
 return run;
}

function secondShift(queued){
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=renderBerthView=()=>{};
 p=newPilot('register');p.chapter=1;p.port='Manhattan';spawnLocal();
 stationPage('dispatch');
 const port=laneRoutePort(p.port),b=berthFrame(port);`);
 if(queued)run(`const lead=add('traffic','First departure',b.inside.slice(),{
  model:0,docked:true,harborBay:b.slot,harborDestination:port.id,
  npcPort:{phase:'launchqueue',port:port.id,ticket:++portQueueTicket,age:0,duration:3,axis:b.axis,berthRoute:{frame:b}}
 });`);
 run("doAction('acceptstory')");
 assert.equal(run("mode"),'cine');
 return run;
}

for(const queued of [false,true])test('Second Shift keeps its route call and helm after '+(queued?'a queued':'an immediate')+' launch',()=>{
 const run=secondShift(queued);
 run("for(let i=0;i<Story[1].scenes.length;i++)doAction('next')");
 if(queued){
  assert.ok(run("!cinema&&mode==='station'&&lastPortTab==='dispatch'&&pilotBerthQueue().ahead===1"));
  run('updatePortDeparture(1/30)');
  assert.ok(run("lead.npcPort.phase==='launch'&&flight.portRequest.kind==='launch'&&!flight.sequence"));
  run("for(let i=0;i<450&&mode==='station';i++)updatePortDeparture(1/30)");
 }
 assert.ok(run("mode==='approach'&&flight.sequence.kind==='launch'&&!flight.portRequest&&flight.view==='cockpit'"));
 run("for(let i=0;i<450&&mode==='approach';i++)approachFrame(1/30)");
 assert.ok(run("mode==='flight'&&!p.port&&!flight.sequence&&step().kind==='escort'&&valeHelmControl()?.action"));
 assert.equal(run("__spoken.filter(q=>q.via==='say'&&q.line.includes('Assignment route set')).length"),1);
});

test('skipping a briefing and cancelling the launch leaves the accepted job at Dispatch',()=>{
 const run=secondShift(true);
 run("doAction('skip')");
 assert.ok(run("mode==='station'&&flight.portRequest?.kind==='launch'"));
 run("back();for(let i=0;i<180;i++)updatePortDeparture(1/30)");
 assert.ok(run("mode==='station'&&lastPortTab==='dispatch'&&p.mission.index===1&&p.port==='Manhattan'&&!flight.portRequest&&!flight.sequence"));
 assert.ok(run("__spoken.every(q=>!q.line.includes('Assignment route set'))"));
});

test('a queued launch clears the window and Back restores the same counter without freezing traffic',()=>{
 const run=departures();
 run(`
 const view=dockVista,launchControl={textContent:'Launch',dataset:{},focus(){this.focused=true}};
 let order=null;
 const head={querySelector:key=>key==='.launch-order'?order:launchControl,appendChild:el=>order=el};
 ui.querySelectorAll=key=>key==='.viewhead'?[head]:key==='.launch-order'?(order?[order]:[]):[launchControl];
 document.createElement=()=>{
  const classes=new Set(),title={},hint={};
  return {classList:{add:k=>classes.add(k),contains:k=>classes.has(k)},style:{setProperty(){}},
   querySelector:key=>key==='strong'?title:hint,remove(){order=null}};
 };
 doAction('launch');`);
 assert.ok(run("order?.classList.contains('window-order')&&launchControl.focused&&launchControl.textContent==='Cancel launch request'"));
 assert.ok(run("order.querySelector('strong').textContent.includes('AHEAD')"));
 run('const age=lead.npcPort.age;back();watch();');
 assert.ok(run("!order&&!flight.portRequest&&mode==='station'&&dockVista===view&&launchControl.textContent==='Launch'&&lead.npcPort.age>age"));
});

test('a long transport enters the window from the side and clears the door at display cadence',()=>{
 const run=departures();
 assert.equal(run("lead.npcPort.phase"),'launch');
 // Test the bounding box of the rendered hull, including the longer stern
 // facing out on arrival. Project into a wide landscape phone viewport.
 run(`
 const hull=contactTree(vesselHullMesh(lead)),lens=Math.tan(cam.fov/2);
 const view=(pos,k)=>V.dot(V.sub(pos,cam.eye),cam.basis[k]);
 function inWindow(pos){
  const z=view(pos,2);
  return z>0&&Math.abs(view(pos,0))<z*lens*844/390&&Math.abs(view(pos,1))<z*lens;
 }
 let visible=0;
 for(const x of [hull.lo[0],hull.hi[0]])for(const y of [hull.lo[1],hull.hi[1]])
 for(const z of [hull.lo[2],hull.hi[2]])for(const sign of [-1,1]){
  if(inWindow(mountToWorld([x*sign,y,z*sign],lead.pos,b.basis,lead.scale)))visible++;
 }
 draws=0;
 // Project corners, face centres and edge midpoints. A continuous path
 // can still jump half the width of a cockpit window at grazing angles.
 const samples=[];
 for(const x of [hull.lo[0],0,hull.hi[0]])for(const y of [hull.lo[1],0,hull.hi[1]])
 for(const z of [hull.lo[2],0,hull.hi[2]])samples.push({pt:[x,y,z]});
 let jetStart=null,clearance=Infinity,turn=0,accel=0,pixelStep=0,span=0,firstFrame=null;
 for(let i=0;i<270;i++){
  const yaw=lead.yaw,vel=lead.vel.slice(),cleared=!lead.npcPort;
  watch();
  if(cleared&&jetStart===null)jetStart=dist(lead.vel,vel);
  const basis=V.basis(lead.yaw,lead.pitch,lead.roll),focal=540/lens;
  let left=Infinity,right=-Infinity;
  for(const sample of samples){
   const pos=mountToWorld(sample.pt,lead.pos,basis,lead.scale);
   const z=view(pos,2),x=focal*view(pos,0)/z,y=focal*view(pos,1)/z;
   if(inWindow(pos)){
    firstFrame??=i;
    left=Math.min(left,x);right=Math.max(right,x);
    if(sample.z>0)pixelStep=Math.max(pixelStep,Math.hypot(x-sample.x,y-sample.y));
   }
   Object.assign(sample,{x,y,z});
  }
  span=Math.max(span,right-left);
  clearance=Math.min(clearance,dist(lead.pos,cam.eye)-lead.r);
  turn=Math.max(turn,Math.abs(normAngle(lead.yaw-yaw)));
  accel=Math.max(accel,dist(lead.vel,vel));
 }
 `,30000);
 assert.equal(run('visible'),0);
 assert.equal(run('inWindow(lead.pos)'),true);
 assert.equal(run('draws'),270);
 assert.ok(run('clearance')>175);
 assert.ok(run('firstFrame>=30&&firstFrame<120&&span>560&&span<750&&pixelStep<12'),
  run('JSON.stringify({firstFrame,span,pixelStep})'));
 assert.ok(run('turn')<.05);
 assert.ok(run('jetStart>0&&jetStart<.1'));
 assert.ok(run('accel')<3);
 run(`
 for(let i=0;i<450&&!lead.musterTime;i++){
  const vel=lead.vel.slice();
  watch();
  accel=Math.max(accel,dist(lead.vel,vel));
 }
 `,30000);
 assert.ok(run('lead.musterTime>0'));
 assert.ok(run('accel')<3);
});

test('the departing transport sheds moving gas behind the hull throughout its turn',()=>{
 const run=departures();
 const stats=JSON.parse(run(`(()=>{
  const lens=Math.tan(cam.fov/2);
  const r={gl:true,cam,jets:[],canvas:{width:1920,height:1080},lens:[lens*16/9,lens],cache:new Map(),
   project:SpaceRenderer.prototype.project,mesh(k,build){if(!this.cache.has(k))this.cache.set(k,{m:build()})},glow(){}};
  let frames=0,wrongWay=0,streams=0,first=0,max=0,interrupted=0,previous=null,motion=0;
  for(let i=0;i<540;i++){
   watch();
   const basis=V.basis(lead.yaw,lead.pitch,lead.roll);
   r.jets=[];
   drawShip(lead.model,lead.pos,lead.scale,basis,null,npcDrivePower(lead),r,false,false,worldClock,null,null,0,lead);
   const jet=r.jets[0];
   if(!jet){previous=null;continue;}
   streams=Math.max(streams,r.jets.length);
   let count=0;const offsets=[];
   visitDrivePackets(jet,(pos,axis,radius,half,tint,alpha,core,age)=>{
    const d=V.dot(V.sub(pos,jet.origin),jet.axis);
    const last=previous?.[offsets.length];
    offsets.push({d,age});
    if(alpha<.001)return;
    if(!Number.isFinite(d)||d<-.1*jet.radius||V.dot(axis,basis[2])>-.8)wrongWay++;
    if(last&&age>last.age&&d>last.d)motion++;
    count++;
   });
   if(count){frames++;first||=i;max=Math.max(max,count)}
   else if(frames)interrupted++;
   previous=offsets;
  }
  return JSON.stringify({model:lead.model,ports:Models.ship(lead.model).exhaust?.length,frames,wrongWay,streams,first,max,interrupted,motion});
 })()`,30000));
 assert.ok(stats.streams===stats.ports&&stats.frames>350&&stats.max>=30,JSON.stringify(stats));
 assert.ok(stats.motion>2000&&stats.wrongWay===0&&!stats.interrupted,JSON.stringify(stats));
});

test('fast traffic across the far window stays at display cadence on either side of the near cutoff',()=>{
 const run=departures();
 run(`
 const far={kind:'traffic',r:13,vel:V.mul(cam.basis[0],565)};
 const place=(x,z)=>{far.pos=mountToWorld([x,0,z],cam.eye,cam.basis,1)};
 world=[far];draws=0;dockVista.clock=0;
 for(let i=0;i<120;i++){
  place((i-60)*565/120,1190+i*10);
  updatePortVista(1/120,false);
 }
 `);
 assert.equal(run('draws'),120);
 assert.equal(run('place(0,-2200);apronTrafficMoving(dockVista,far)'),false);
 assert.equal(run('place(4000,2200);apronTrafficMoving(dockVista,far)'),false);
 assert.equal(run('place(0,2200);far.vel=[0,0,0];apronTrafficMoving(dockVista,far)'),false);
 assert.equal(run('place(950,2200);far.vel=V.mul(cam.basis[2],565);apronTrafficMoving(dockVista,far)'),true);
 assert.equal(run('place(0,7100);far.r=8;far.vel=V.mul(cam.basis[0],565);apronTrafficMoving(dockVista,far)'),true);
 assert.equal(run('far.vel=V.mul(cam.basis[0],30);apronTrafficMoving(dockVista,far)'),false);
});

test('a distant tug turning in place, an expanding bow and a 4K crossing redraw before the idle tick',()=>{
 const run=departures();
 run(`
 const far={kind:'traffic',pos:mountToWorld([0,0,3200],cam.eye,cam.basis,1),r:70,vel:[0,0,0],yaw:Math.PI-.05};
 world=[far];draws=0;dockVista.clock=0;
 updatePortVista(1/120,false);
 for(let i=0;i<36;i++){
  far.yaw=normAngle(far.yaw+.012);
  updatePortVista(1/120,false);
 }`);
 assert.equal(run('draws'),36);
 assert.equal(run('updatePortVista(1/120,false);draws'),36);
 assert.equal(run('far.vel=V.mul(cam.basis[2],-565);apronTrafficMoving(dockVista,far)'),false);
 assert.ok(run('far.r=40;far.pos=mountToWorld([0,0,1320],cam.eye,cam.basis,1);apronTrafficMoving(dockVista,far)'));
 run('far.pos=mountToWorld([0,0,2300],cam.eye,cam.basis,1);far.vel=V.mul(cam.basis[0],20);renderer={canvas:{height:1080}}');
 assert.equal(run('apronTrafficMoving(dockVista,far)'),false);
 assert.equal(run('renderer.canvas.height=2160;apronTrafficMoving(dockVista,far)'),true);
});

test('unscheduled traffic eases through the terminal even when bound for another system',()=>{
 const run=departures();
 run(`
 const vessel={pos:[]};
 function limit(gap,pace=565){
  vessel.pos=V.add(port.pos,[0,0,port.r+gap]);
  return terminalTrafficSpeed(vessel,[port],pace);
 }
 const speeds=Array.from({length:1001},(_,i)=>limit(i));
 `);
 assert.equal(run('limit(200,35)'),35);
 assert.equal(run('limit(300,90)'),52);
 assert.equal(run('limit(450)'),52);
 assert.equal(run('limit(950)'),565);
 assert.ok(run('speeds.every((v,i)=>!i||v>=speeds[i-1]&&v-speeds[i-1]<1.55)'));
 assert.ok(run('limit(451)-limit(450)<.01&&limit(950)-limit(949)<.01'));
 assert.equal(run('terminalTrafficSpeed(vessel,[],565)'),565);
 run(`const stop={kind:'station',name:'Amber Hollow',pos:[0,0,0],r:500};
  vessel.pos=[800,0,0];
  const gate={kind:'gate',pos:[800,0,0],r:150};`);
 assert.equal(run('terminalTrafficSpeed(vessel,[gate,stop],565)'),52);
 assert.equal(run('terminalTrafficSpeed(vessel,[gate,{...stop,uninhabited:true}],565)'),565);
 assert.equal(run('terminalTrafficSpeed(vessel,[gate,{...stop,dead:true}],565)'),565);
});

test('a transport reversing its turn carries angular momentum and eases through neutral at every refresh rate',()=>{
 const run=departures();
 for(const hz of [30,60,120]){
  const result=run(`(()=>{
   const dt=1/${hz},ship={r:59};
   let peak=0,yaw=0,previous=0,initial;
   for(let i=0;i<2*${hz};i++){
    const turn=berthHelm(ship,i<${hz}?1:-1,dt);
    if(i===${hz})initial=turn;
    peak=Math.max(peak,Math.abs(turn-previous)/(dt*dt));previous=turn;yaw+=turn;
   }
   return [peak,initial,yaw,ship.berthYawRate];
  })()`);
  assert.ok(result[0]<=2.801&&result[1]>0);
  // Ramp from rest once and cross the entire range on reversal.
  const residual=1.5*.82**2/2.8;
  assert.ok(Math.abs(result[2]-residual)<.002&&result[3]<-.8);
 }
});

test('a long hull changes elevation smoothly while turning across the window',()=>{
 const run=departures();
 for(const hz of [30,60,120]){
  assert.ok(run(`(()=>{
   const dt=1/${hz},ship={r:59};
   let previous=0,peak=0;
   for(let i=0;i<2*${hz};i++){
    berthHelm(ship,1,dt);
    const turn=berthHelm(ship,i<${hz}?1:-1,dt,true);
    peak=Math.max(peak,Math.abs(turn-previous)/(dt*dt));previous=turn;
   }
   const saved=npcDriveSnapshot(ship);
   return peak<=2.801&&saved.berthPitchRate<-.8&&saved.berthYawRate>.8;
  })()`));
 }
});

test('a passing hull enters detail range with its deck fittings already located',()=>{
 const run=departures();
 run(`
 const visitor={kind:'traffic',name:'Incoming',model:6,scale:2.25,yaw:0,pitch:0,roll:0,
  pos:mountToWorld([0,0,915],cam.eye,cam.basis,1)};
 world=[visitor];
 const skin=shipMesh(visitor.model),before=JSON.stringify(visitor);
 prepareGalleryTraffic(cam);
 const unchanged=before===JSON.stringify(visitor);
 const drawReceiver={cam,mesh(){parts++}};
 let parts=0;
 renderNpcEquipment(visitor,drawReceiver);
 const distant=parts;
 visitor.pos=mountToWorld([0,0,640],cam.eye,cam.basis,1);
 meshContact=()=>{throw Error('Recomputed deck seat on entry')};
 renderNpcEquipment(visitor,drawReceiver);
 `);
 assert.ok(run('unchanged&&fixedSockets.has(skin)&&!distant&&parts>0'));
});

test('a passing delivery leaves the gallery and inspection camera open until the pilot returns',()=>{
 const run=departures();
 run(`
 let open=true,refreshes=0;
 ui.classList.contains=k=>k==='apron-view'&&open;
 ui.classList.toggle=()=>open=!open;
 refreshStation=()=>refreshes++;
 const good=U.goods.find((g,i)=>!standardDealerStock('goods').includes(i));
 function unload(){
  p.asterReceipt={port:p.port,system:p.system,lots:{[good.name]:{count:4,carrier:'Test ship'}}};
  receiveAsterLots();
 }
 const view=dockVista;
 unload();counter.view={apron:view};unload();
 `);
 assert.ok(run('dockVista===view&&open&&counter.view.apron===view&&!refreshes&&buybackLot(good).count===8'));
 assert.ok(run('counter.view=null;toggleApronView();!open&&refreshes===1&&asterLandingCard().includes(good.name)'));
 assert.ok(run('unload();refreshes===2&&buybackLot(good).count===12'));
});

test('resizing the viewing bay never exposes a parked transport, even stern first on ultrawide',()=>{
 const run=departures();
 run(`
 const mesh=vesselHullMesh(lead),surface={cam,canvas:{}};
 function exposed(w,h,sign){
  Object.assign(surface.canvas,{clientWidth:w,clientHeight:h});
  SpaceRenderer.prototype.resize.call(surface);
  const [lx,ly]=surface.lens;
  if(Math.abs(lx/ly-w/h)>1e-8)throw Error('Stretched gallery');
  for(let i=0;i<mesh.p.length;i+=3){
   const pt=[mesh.p[i]*sign,mesh.p[i+1],mesh.p[i+2]*sign];
   const delta=V.sub(mountToWorld(pt,b.inside,b.basis,lead.scale),cam.eye),z=V.dot(delta,cam.basis[2]);
   if(z>0&&Math.abs(V.dot(delta,cam.basis[0]))<z*lx&&Math.abs(V.dot(delta,cam.basis[1]))<z*ly)return true;
  }
  return false;
 }
 const ratios=[[1920,1080],[844,390],[667,275],[5120,1440]];
 const clear=ratios.every(([w,h])=>!exposed(w,h,1)&&!exposed(w,h,-1));
 surface.cam={fov:cam.fov};SpaceRenderer.prototype.resize.call(surface);
 `,20000);
 assert.ok(run('clear'));
 assert.ok(run('surface.lens[0]>1.9'));
});

test('the entire long transport starts behind one jamb in both directions at every station',()=>{
 const {run}=game();
 const total=run(`(()=>{
  mountViewer=renderWorld=overlayFlight=resizeOverlay=()=>{};
  Math.random=seeded('gallery');arrive('Colorado');
  const pad=berthFrame(laneRoutePort('Pueblo Station')).inside;
  const carrier=createAsterTrader(1,'transport',0,32,false,true,pad.slice());
  const vertices=vesselHullMesh(carrier).p;
  let bays=0;
  for(const system of systems){
   p.system=system.name;p.mission=null;p.port=null;spawnLocal();
   for(const port of world.filter(e=>e.kind==='station'&&!e.uninhabited)){
    const record=system.ports?.find(e=>e.name===port.name);
    const cam=portApronCamera(port,portVistaPlan(system,port,record)),dock=berthFrame(port);
    const delta=V.sub(dock.inside,cam.eye),side=Math.sign(V.dot(delta,cam.basis[0]));
    // If every vertex lies beyond the same side plane, even a triangle
    // spanning the entire hull stays hidden at the widest permitted lens.
    const normal=V.unit(V.sub(V.mul(cam.basis[0],side),V.mul(cam.basis[2],cam.maxHorizontalLens)));
    const centre=V.dot(delta,normal),[x,y,z]=dock.basis.map(axis=>V.dot(axis,normal)*carrier.scale);
    for(let i=0;i<vertices.length;i+=3){
     const gap=centre+vertices[i+1]*y-Math.abs(vertices[i]*x+vertices[i+2]*z);
     if(!(gap>0))throw Error(port.name+' exposes the transport at the start of launch');
    }
    bays++;
   }
  }
  return bays;
 })()`,120000);
 assert.ok(total>=166);
});

test('an incoming ship turns continuously as the braking leg gives way to the arc',()=>{
 const run=departures();
 run(`
 const craft={pos:mountToWorld([185,20,80],b.exit,b.basis,1),vel:V.mul(b.basis[0],25)};
 const route=dockingRoute(port,craft);
 const facing=t=>dockingAttitude(route,t,Math.atan2(craft.vel[0],craft.vel[2]),0,0).basis[2];
 let swing=0;
 for(let t=0;t<route.duration;t+=frameDt){
  swing=Math.max(swing,Math.acos(clamp(V.dot(facing(t),facing(t+frameDt)),-1,1)));
 }
 `);
 assert.ok(run('route.arcTime>0'));
 assert.ok(run('swing')<.09);
 assert.ok(run('V.dot(facing(route.duration),b.axis)')<-.999);
});

test('departures keep moving through the pilot queue and cockpit handoff',()=>{
 const run=departures();
 run(`
 const other=booked(34);
 doAction('launch');
 let clearance=Infinity;
 for(let i=0;i<900&&mode!=='flight';i++){
  if(mode==='station')watch();
  else approachFrame(frameDt);
  if(mode==='station')continue;
  for(const e of [lead,other])clearance=Math.min(clearance,dist(e.pos,flight.pos)-e.r);
 }
 `,30000);
 assert.equal(run('mode'),'flight');
 assert.ok(run('clearance')>60);
 assert.equal(run('lead.npcPort||other.npcPort'),null);
 assert.ok(run('dist(lead.pos,other.pos)>lead.r+other.r'));
 assert.notEqual(run('lead.musterRow'),run('other.musterRow'));
 assert.ok(run('dist(other.pos,b.exit)')>250);
 run('for(let i=0;i<240;i++){flyAsterTrade(lead,frameDt);flyAsterTrade(other,frameDt)}');
 assert.ok(run('lead.musterTime>0&&other.musterTime>0'));
 assert.ok(run('dist(lead.pos,other.pos)')>200);
});

test('freight drives spool up on release, taper before assembly and cut out inside the lock',()=>{
 const run=departures();
 run(`
 const drive=()=>npcDrivePower(lead),cold=drive();
 let previous=cold,peak=0,jump=0;
 for(let i=0;i<900&&!lead.musterTime;i++){
  watch();
  const power=drive();
  jump=Math.max(jump,Math.abs(power-previous));peak=Math.max(peak,power);previous=power;
 }
 const inlet={phase:'approach',duration:6};
 const braking=[3,4.5,5,5.5,5.9,6].map(age=>npcDrivePower({vel:[0,0,22],npcPort:{...inlet,age}}));
 `,30000);
 assert.ok(run('cold===0&&lead.musterTime>0&&drive()===0'));
 assert.ok(run('peak>1&&jump<.08'));
 assert.ok(run('braking[0]>.3&&braking.at(-2)===0&&braking.every((n,i)=>!i||n<=braking[i-1])'));
});

test('traffic keeps moving on the first approach frame and the final rail frame',()=>{
 const run=departures();
 run(`
 const arriving=booked(41);
 Object.assign(arriving,{docked:false,npcPort:null,pos:V.add(b.exit,V.mul(b.axis,70)),vel:V.mul(b.axis,-65)});
 const start=arriving.pos.slice();
 const joined=startNpcPortVisit(arriving,port,frameDt);
 const queued=arriving.npcPort?.phase==='queue'&&dist(start,arriving.pos)>.95;
 arriving.dead=true;
 // Reproduce accumulated fractional seconds at common display frequencies.
 const periods=[30,60,90,120,144],times=[];
 for(const hz of periods){
  const craft=booked(hz);
  lead.dead=true;
  updateNpcPort(craft,1/hz);
  const frames=Math.round(hz*craft.npcPort.duration);
  for(let i=0;i<frames;i++)updateNpcPort(craft,1/hz);
  const released=!craft.npcPort,exit=craft.pos.slice();
  advanceBerthTraffic(craft,port,1/hz);
  times.push({released,travel:dist(craft.pos,exit)*hz,hz});
  craft.dead=true;
 }
 const other=booked(43);
 Object.assign(other,{docked:false,npcPort:null,pos:start.slice(),vel:V.mul(b.axis,-65)});
 startNpcPortVisit(other,port,frameDt);
 `);
 assert.ok(run("joined&&queued"));
 assert.ok(run("times.every(t=>t.released&&t.travel>33)"),run("JSON.stringify(times)"));
 assert.ok(run("other.npcPort.phase==='approach'&&dist(start,other.pos)>.95"));
});

test('inbound freight stays in motion through a queued departure and cockpit launch',()=>{
 const run=departures();
 run(`
 const inbound=booked(42);
 const origin=mountToWorld([240,80,1500],b.exit,b.basis,1);
 Object.assign(inbound,{docked:false,npcPort:null,pos:origin,vel:V.mul(b.axis,-62),
  yaw:Math.atan2(-b.axis[0],-b.axis[2]),pitch:-Math.asin(b.axis[1]),routeDestination:null});
 doAction('launch');
 let stalled=0,waiting=0,launching=0;
 for(let i=0;i<660&&mode!=='flight';i++){
  const from=inbound.pos.slice();
  if(mode==='station'){watch();waiting++}
  else {approachFrame(frameDt);launching++}
  if(dist(from,inbound.pos)<1e-6&&V.len(inbound.vel)>3)stalled++;
 }
 `,30000);
 assert.ok(run('waiting>120&&launching>200&&mode==="flight"'));
 assert.equal(run('stalled'),0);
 assert.ok(run('dist(origin,inbound.pos)>150'));
});

test('a ship crossing the gallery on its way elsewhere keeps flying while Rook waits and launches',()=>{
 const run=departures();
 run(`
 const crossing=createRegionalTransport('Kishiro Technologies',mountToWorld([260,90,550],b.exit,b.basis,1),2);
 const elsewhere=world.find(e=>e.kind==='gate');
 Object.assign(crossing,{routeDestination:elsewhere.id,vel:V.mul(b.basis[0],-55),routeLaneUsed:[]});
 doAction('launch');
 const distanceByPhase={station:0,approach:0};
 let frozen=0;
 for(let i=0;i<660&&mode!=='flight';i++){
  const before=crossing.pos.slice(),phase=mode;
  if(mode==='station')watch();else approachFrame(frameDt);
  const travel=dist(before,crossing.pos);
  distanceByPhase[phase]+=travel;
  if(travel<1e-6&&V.len(crossing.vel)>3)frozen++;
 }
 `,30000);
 assert.equal(run('frozen'),0);
 assert.ok(run('distanceByPhase.station>25&&distanceByPhase.approach>25'));
 assert.ok(run('crossing.routeDestination===elsewhere.id'));
});

test('Slate crane traffic follows its orbit exactly once per frame on departure and return',()=>{
 const {run}=game();
 run(`
 mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 arrive('New Tokyo');
 const port=laneRoutePort('Shinagawa Station');
 dockAt(port);
 const loom=world.find(e=>e.slateQueue===0);
 function checkCircuit(){
  const initial=loom.craneAngle;
  for(let i=0;i<60;i++)approachFrame(1/60);
  return dist(loom.pos,slateFreightPose(0,initial+slateCraneRate).pos);
 }
 doAction('launch');
 const departureError=checkCircuit();
 for(let i=0;i<600&&mode==='approach';i++)approachFrame(1/60);
 stationTransition('dock',port,()=>{});
 const returnError=checkCircuit();
 `,30000);
 assert.equal(run('flight.sequence?.kind'),'dock');
 assert.ok(run('departureError<1e-6&&returnError<1e-6'),run('JSON.stringify([departureError,returnError])'));
});

test('clearance displays only the active transit time and follows each ship through the queue',()=>{
 const run=departures();
 run(`const second=booked(48);
 doAction('launch');
 const posted=pilotBerthQueue();
 for(let i=0;i<90;i++)watch();
 const half=pilotBerthQueue();
 for(let i=0;i<96;i++)watch();
 const next=pilotBerthQueue();
 doAction('launch');`);
 assert.ok(run("posted.ahead===2&&posted.ship===lead.name&&posted.status==='LAUNCH · 2 AHEAD'"));
 assert.ok(run("Math.abs(half.progress-.5)<.001&&half.remaining===2&&half.hint.includes('on this transit')"));
 assert.ok(run("next.ahead===1&&next.ship===second.name&&next.progress<.1"));
 assert.ok(run("!flight.portRequest&&!pilotBerthQueue()&&mode==='station'"));
});

test('a callback queued before the pilot loaded cannot skip the first part of a departure',()=>{
 const run=departures();
 run(`
 let now=1000;
 globalThis.performance={now:()=>now};
 animatePort=viewerFrame=tickSoundtrack=()=>{};
 renderer.gl={};
 save();lastRender=350;
 doAction('slot:'+p.slot);
 const restoredClock=worldClock;
 gameLoop(361);
 `);
 assert.ok(run('mode==="station"&&restoredClock===worldClock&&lastRender===1000'));
 assert.ok(run('now=1010;gameLoop(now);Math.abs(worldClock-restoredClock-.01)<1e-8'));
});

test('Canvas stall recovery covers a busy apron and its launch but ignores idle or hidden frames',()=>{
 const run=departures();
 run(`
 let now=10,reads=0;
 globalThis.performance={now:()=>now};
 renderer=Object.create(SpaceRenderer.prototype);
 Object.assign(renderer,{ctx:{getImageData(){reads++}},faces:[],groupCanvasBodies(){},drawCanvasGlows(){},drawBeams(){}});
 renderPortVista=()=>renderer.finish();
 animatePort=viewerFrame=tickSoundtrack=()=>{};
 function frame(ms){now+=ms;gameLoop(now)}
 for(let i=0;i<8;i++)frame(16);
 frame(250);frame(16);
 `);
 assert.equal(run('reads'),0);
 assert.equal(run('frame(210);frame(240);reads'),1);
 assert.equal(run("mode='approach';approachFrame=()=>renderer.finish();frame(20);reads"),2);
 assert.equal(run("mode='station';renderPortVista=()=>{};frame(300);frame(300);reads"),2);
 assert.equal(run('renderer.resolveCanvas'),false);
 assert.equal(run('document.hidden=true;renderPortVista=()=>renderer.finish();frame(300);frame(300);reads'),2);
});

for(const first of ['inbound','outbound','cancel'])test('Amber Hollow shared exit · '+first,()=>{
 const {run}=game();
 run(`Math.random=seeded('meeting');
 mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 arrive('Tau-23');const port=laneRoutePort(berylReceiver),b=berthFrame(port);
 const e=world.find(o=>o.kind==='traffic'&&!o.mission&&!o.cedarHaul&&!o.structure&&!o.patrol);
 Object.assign(e,{pos:b.inside.slice(),docked:true,vel:[0,0,0],npcPort:{
  phase:'docked',port:port.id,age:0,duration:1.25,axis:b.axis,berthRoute:{frame:b}}});
 const first='${first}';
 if(first==='outbound')updateNpcPort(e,1.26);
 const axis=V.mul(b.basis[0],-1);
 Object.assign(flight,{pos:V.add(b.exit,V.mul(axis,-340)),vel:V.mul(axis,160),speed:160,
  yaw:Math.atan2(axis[0],axis[2]),pitch:0,roll:0});
 flight.direction=V.basis(flight.yaw);
 maneuver('dock',port);updateFlight(.05);
 const reserved=flight.portRequest?.kind==='inbound',yielded=flight.trafficHold===e.id;
 let closestPass=Infinity;
 if(first==='cancel'){manualFlight();updateNpcPort(e,2)}
 else for(let i=0;i<260&&mode==='flight';i++){
  updateFlight(.05);
  if(!e.docked)closestPass=Math.min(closestPass,dist(flight.pos,e.pos)-trafficClearance(e)-pilotModelRadius());
 }`,120000);
 assert.ok(run('reserved'));
 if(first==='cancel')return assert.ok(run("!flight.portRequest&&e.npcPort.phase==='launch'"));
 assert.equal(run('yielded'),first==='outbound');
 assert.ok(run("mode==='approach'&&flight.sequence.kind==='dock'"));
 if(first==='inbound')assert.equal(run('e.npcPort.phase'),'launchqueue');
 else assert.ok(run('closestPass>30&&closestPass<Infinity'),run('closestPass'));
});

test('clearance draws the cockpit on the last queue tick without stepping the departure rail',()=>{
 const run=departures();
 run(`animatePort=viewerFrame=tickSoundtrack=()=>{};
 let seatFrames=0,firstView,hudUpdates=0;
 // The simulation stubs out showHUD. Preserve its call to updateHUD.
 showHUD=()=>updateHUD();updateHUD=()=>hudUpdates++;
 renderWorld=camera=>{seatFrames++;firstView=camera};
 doAction('launch');let now=lastRender;
 for(let i=0;i<400&&mode==='station';i++)gameLoop(now+=1000/60)`);
 assert.equal(run('mode'),'approach');
 assert.equal(run('seatFrames'),1);
 assert.equal(run('hudUpdates'),1);
 assert.ok(run(`flight.sequence.t===0&&focusId===port.id&&flight.view==='cockpit'&&
  V.dot(firstView.basis[2],b.axis)>.999&&dist(firstView.eye,flight.pos)<10`));
 run('gameLoop(now+=1000/60)');
 assert.ok(run('seatFrames===2&&Math.abs(flight.sequence.t-frameDt)<1e-8'));
});

test('the apron prepares the hidden station hull once without drawing it',()=>{
 const run=departures();
 run(`const built=[],space={cache:new Map(),gl:{},prepareMesh(k,build){built.push(k);this.cache.set(k,build())}};
 for(const change of [{kind:'planet'},{carrier:true},{lanternMine:true},{special:'arch'},{prisonWard:true}])
  stageDepartureHull({...port,...change},space);
 stageDepartureHull(port,{...space,gl:null})`);
 assert.equal(run('built.length'),0);
 run('stageDepartureHull(port,space);stageDepartureHull(port,space)');
 assert.ok(run("built.length===1&&built[0]==='s'+port.model&&space.cache.get(built[0])===Models.station(port.model)"));
});

test('direct clearance paints the outward cockpit once before revealing the mounted controls',()=>{
 const {run}=game();
 run(`
 arrive('Colorado');
 const hub=laneRoutePort('Pueblo Station');
 p.port=hub.name;mode='station';portCorridorBusy=()=>false;
 ui.style.display='grid';
 const trace=[],beforeClock=worldClock;
 showHUD=()=>trace.push(['hud',ui.style.display]);
 renderWorld=camera=>trace.push(['world',ui.style.display,V.dot(camera.basis[2],berthFrame(hub).axis)]);
 resizeOverlay=overlayFlight=()=>{};
 stationTransition('launch',hub,finishLaunch);
 `);
 assert.equal(run('trace.length'),2);
 assert.equal(run('trace[0].join()'),'hud,none');
 assert.equal(run('trace[1].slice(0,2).join()'),'world,none');
 assert.ok(run('trace[1][2]>.999'));
 assert.equal(run('ui.style.display'),'grid');
 assert.ok(run('flight.sequence.t===0&&worldClock===beforeClock'));
});

test('the review renderer accepts only local cloud maps through the launch window',()=>{
 const {run}=game();
 run("arrive('Kepler');renderer.card('art/aster-cloud-core.webp')");
 run("for(let i=0;i<3;i++)renderer.card('vent-smoke/'+i)");
 assert.throws(()=>run("renderer.card('golden-dust/0')"),/Unexpected world billboard/);
 run("p.mission={goldenVisit:{room:'canyon'}};const dust=i=>renderer.card('golden-dust/'+i,null,1,0,1,1,false);dust(0);dust(2)");
 assert.throws(()=>run("dust(3)"),/Unexpected world billboard/);
 assert.throws(()=>run("renderer.card('vent-smoke/3')"),/Unexpected world billboard/);
 assert.throws(()=>run("renderer.card('art/object-rock0.webp')"),/Unexpected world billboard/);
 assert.throws(()=>run("renderer.card('veil19-cloud/foreign/core')"),/Unexpected world billboard/);
});
