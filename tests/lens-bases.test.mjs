import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function enter(){
 const {run}=game();
 run(`arrive('Galileo');renderer.card=()=>{};mountViewer=()=>{counter.view=null};
 p.rep['Lane Hackers']=p.rep['Liberty Rogues']=0;
 const port=name=>laneRoutePort(name),reload=()=>{save();startPilot('free')};
 const place=(base,slot)=>{const b=cobaltDockFrame(base,slot);flight.pos=b.exit.slice();flight.vel=[0,0,0];focusId=base.id;keyFlight('F3',{})};
 const advance=t=>{const s=flight.sequence;s.t=t;worldClock+=t;approachPose(s,t/s.duration)};
 const state=()=>JSON.stringify([flight.pos,flight.vel,flight.yaw,flight.pitch,flight.roll,flight.sequence?.t,flight.sequence?.port.name,p.cobaltBay]);`);
 return run;
}
for(const name of ['Leiden Base','Padua Base']){
 test(name+' has two working fighter doors and an external medium coupling on their native fixes',()=>{
  const run=enter();const fits=JSON.parse(run(`const base=()=>port('${name}');JSON.stringify([0,1,2].map(slot=>{
   const b=cobaltDockFrame(base(),slot,null),local=v=>V.sub(v,base().pos);
   const sight=()=>berthSurface(base(),b.entry,V.unit(V.sub(b.mount,b.entry)),dist(b.entry,b.mount)-.3);
   const closed=!!sight();reserveShutters(base(),10,slot);worldClock+=10/3;
   return [local(b.mount),local(b.entry),local(b.exit),b.trigger,closed,!!sight()];
  }))`));
  const original=[
   [[-29.879,-37.653,7.475],[-85.110,-55.564,7.457],[-116.502,-65.926,7.458]],
   [[46.949,-12.282,-1.697],[89.610,-49.937,9.858],[113.781,-71.515,16.412]],
   [[-124.162,3.066,5.615],[-374.403,2.487,4.599],[-425.112,2.370,4.393]]
  ];
  for(const [i,row] of fits.entries()){
   for(let j=0;j<3;j++)assert.ok(Math.hypot(...row[j].map((v,k)=>v-original[i][j][k]))<1e-7);
   assert.deepEqual(row.slice(3),[i===2?5:2.5,i!==2,false]);
  }
  for(const slot of [0,1,2]){
   if(slot===2)run("p.ship=U.ships.findIndex(h=>h.mooring==='medium')");
   assert.ok(run(`place(base(),${slot});mode==='approach'&&p.cobaltBay===${slot}`));
   assert.ok(run(`advance(flight.sequence.duration*.42);globalThis.inbound=state();reload();state()===inbound`));
   assert.ok(run(`finishApproach();reload();mode==='station'&&p.port==='${name}'`));
   assert.ok(run(`launch();advance(flight.sequence.duration*.46);globalThis.outbound=state();reload();state()===outbound`));
   assert.ok(run(`finishApproach();!p.port&&dist(flight.pos,cobaltDockFrame(base(),${slot}).exit)<.01`));
  }
 });
 test(name+' scans four graded guns and fires one correctly attributed shot per ready, unobstructed barrel',()=>{
  const run=enter();
  run(`const base=port('${name}'),observedShots=[];
   focusId=base.id;flight.pos=V.add(base.pos,[0,315,0]);keyFlight('KeyO',{});
   const grades=base.scanReport.weapons.map(row=>row.name),book=Object.values(p.notebook).find(e=>e.name===base.name);
   const pieces=[];notebookModel(book,{mesh:(key,make)=>pieces.push(make())}).extra();
   for(let i=0;i<4;i++){
    const g=lensGunPose(base,i),normal=g.base[1];
    flight.pos=V.add(g.pivot,V.mul(normal,380));flight.vel=[0,0,0];
    for(let n=0;n<100;n++)updateLensBaseGuns(base,flight,.02);
    const b=bolts.filter(b=>b.source===base.id&&b.mount==='t'+i).at(-1),aim=lensGunPose(base,i);
    observedShots.push([b?.damage,b?.ttl,b?V.len(b.vel):0,b?.damageOwner,b?dist(b.pos,aim.muzzle):null]);
   }
   const fired=bolts.find(b=>b.source===base.id);fired.age=.23;const pos=fired.pos.slice(),identity=fired.damageOwner;
   const rotations=JSON.stringify(base.batteries),reloading=JSON.stringify(base.batteryReload);
   angerAsterStation(base);reload();const rebuilt=port('${name}'),restored=bolts.find(b=>b.age===.23&&b.source===rebuilt.id);
  `);
  const grades=name==='Leiden Base'?[2,3,2,3]:[3,3,3,3];
  assert.deepEqual(JSON.parse(run('JSON.stringify(grades)')),grades.map(i=>'Quarry turret Mk '+('I'.repeat(i))));
  const rows=JSON.parse(run('JSON.stringify(observedShots)'));
  for(const [i,[damage,ttl,v,id,error]] of rows.entries()){
   assert.ok(Math.abs(damage-(grades[i]===2?158:263.5)*.15)<1e-7,'damage '+i);
   assert.equal(ttl,1.2);assert.ok(Math.abs(v-1000)<1e-6);assert.equal(id,'station/Galileo/'+name);assert.ok(error<.01);
  }
  assert.ok(run("pieces.includes(Landmarks.lensFragment(base.lensDocks))&&restored.damageOwner===identity&&dist(pos,restored.pos)===0"));
  assert.ok(run('rotations===JSON.stringify(rebuilt.batteries)&&reloading===JSON.stringify(rebuilt.batteryReload)&&isHostile(rebuilt)&&!dockingAllowed(rebuilt)'));
 });
}
test('each station restores its own regional landing tickets and the pilot waiting for an occupied bay',()=>{
 const run=enter();
 run(`const north=()=>port('Leiden Base'),south=()=>port('Padua Base'),guest=slot=>world.find(e=>e.regionalSlot===slot);
 const dispatch=(e,b,i)=>{e.pos=cobaltDockFrame(b,i,e).exit;e.vel=[0,0,0];if(e.patrol)queueNpcBerth(e,b,true);else startNpcPortVisit(e,b);updateNpcPort(e,.64)};
 dispatch(guest(0),north(),0);dispatch(guest(1),north(),1);dispatch(guest(3),south(),0);
 place(north(),0);const packed=()=>JSON.stringify([0,1,3].map(slot=>{const e=guest(slot);return [getE(e.npcPort.port).name,e.pos,e.npcPort.age,e.npcPort.ticket,e.harborBay]}));
 const before=packed(),ticket=flight.portRequest.ticket;reload();`);
 assert.ok(run('before===packed()&&flight.portRequest.port===north().id&&ticket===flight.portRequest.ticket'));
 assert.ok(run("updateNpcPort(guest(0),guest(0).npcPort.duration);updateFlight(.025);mode==='approach'&&flight.sequence.port===north()&&p.cobaltBay===0"));
});
test('a pre-layout pilot finishes the current surveyed visit before the new berths appear',()=>{
 const {run}=game();
 run(`p=newPilot('free');p.system='Galileo';p.outerWreckSurveys={Galileo:true};p.port=null;p.loc={pos:[-200,90,700]};spawnLocal(true);
 const old=world.every(e=>!e.lensDocks),pos=laneRoutePort('Leiden Base').pos;save();startPilot('free');const preserved=world.every(e=>!e.lensDocks);
 arrive('Colorado');arrive('Galileo');const current=world.filter(e=>e.lensDocks);save();startPilot('free');`);
 assert.ok(run("old&&preserved&&current.length===2&&dist(pos,laneRoutePort('Leiden Base').pos)===0&&world.filter(e=>e.lensDocks).length===2"));
});
test('a clearance from behind the station rounds the rock before passing the two native fixes',()=>{
 const run=enter();
 for(const name of ['Leiden Base','Padua Base']){
  const rows=JSON.parse(run(`JSON.stringify([0,1].map(slot=>{
   const base=port('${name}');p.cobaltBay=slot;const b=cobaltDockFrame(base,slot);
   flight.pos=V.add(base.pos,V.mul(b.axis,-400));flight.vel=[0,0,0];
   const route=dockingRoute(base,flight),rock=Landmarks.lensFragment(base.lensDocks);
   let contact=false,previous=flight.pos;
   for(let t=.1;t<route.duration;t+=.1){
    const current=dockingRoutePose(route,t).pos,delta=V.sub(current,previous),length=V.len(delta);
    if(length>1e-6&&orientedMeshContact(rock,base.pos,V.basis(base.yaw),1,previous,V.mul(delta,1/length),length))contact=true;
    previous=current;
   }
   const t=route.brake+route.hold+route.arcTime+route.outerLeg.duration;
   return [contact,dist(dockingRoutePose(route,t).pos,b.exit),dist(dockingRoutePose(route,t+route.final.duration).pos,b.entry)];
  }))`));
  for(const [hit,exit,entry] of rows){assert.equal(hit,false);assert.ok(exit<1e-6&&entry<1e-6)}
 }
});

test('the Sable Anchor apron looks out past the rock and launch stays in the pilot seat from ignition through release',()=>{
 const run=enter();
 run(`p.ship=U.ships.findIndex(h=>h.registry==='Kestrel Expedition');p.cobaltBay=2;
 const base=port('Padua Base'),plan=portVistaPlan(sys(),base),berth=berthFrame(base);
 const apron=dockVista={plan,port:base,camera:portApronCamera(base,plan)};
 let camera,cinematic,drawn;renderWorld=(cam,shot)=>{camera=cam;cinematic=shot};
 drawHangarInterior=v=>drawn=v;renderPortVista();`);
 assert.ok(run('ship().mooring==="medium"&&camera.interiorPort===base&&V.dot(camera.basis[2],berth.axis)>.90&&drawn===apron'));
 run(`p.port=base.name;mode='station';flight.view='turret';flight.rearLook=true;flight.consoleLean=1;
 overlay.style.opacity='0';ui.style.opacity='0';overlayFlight=()=>{};updateHUD=()=>{};
 launch();const power=simTime;`);
 assert.ok(run('flight.sequence.mooring&&flight.projectorLaunchAt===power&&flight.view==="cockpit"&&!lookingBack()&&!flight.consoleLean'));
 assert.equal(run('berthLatchReading(base)'),null);
 for(const t of [.05,.75,1.84,3,4.3,5.3,7.65]){
  run('approachFrame('+t+'-flight.sequence.t)');
  assert.ok(run(`!cinematic&&!overlay.style.opacity&&!ui.style.opacity&&
   V.dot(camera.basis[2],berth.axis)>.9999&&V.dot(flight.vel,berth.axis)>=0&&flight.projectorLaunchAt===power`),'heading and HUD at '+t);
 }
 assert.ok(run('flight.miningCells?.size>0&&projectorIgnition()===null'));
});

test('a returning pilot sees the freight latch from the seat and the radiation warning clears inside the shelter',()=>{
 const run=enter();
 run(`p.ship=U.ships.findIndex(h=>h.registry==='Kestrel Expedition');
 const base=port('Padua Base');flight.view='cockpit';place(base,2);flight.throttle=.41;
 const end=flight.sequence.berthRoute.duration;
 function indicator(){
  let light;
  visitCobaltDocks(base,{mesh:(name,make)=>{if(name.startsWith('Cobalt indicator '))light=make()}});
  return light;
 }
 let camera,cinematic;renderWorld=(cam,shot)=>{camera=cam;cinematic=shot};
 overlayFlight=()=>{};updateHUD=()=>{};environment.radiation=.6;`);
 for(const offset of [-1.4,-.4,.2,.85]){
  run('approachFrame(end+('+offset+')-flight.sequence.t)');
  assert.ok(run(`!cinematic&&Number(ui.style.opacity||1)===1&&Number(overlay.style.opacity||1)===1&&
   V.dot(camera.basis[2],flight.direction[2])>.999&&dist(camera.eye,flight.pos)<12`),'latch offset '+offset);
  assert.ok(run('indicator()===Landmarks.freightFace('+(offset>.8)+')'));
  if(offset>0){
   assert.ok(run('flight.speed<1e-6&&flight.throttle<1e-6'));
   assert.ok(run('Math.abs(berthLatchReading(base).closure-cobaltJawClosure(base,2))<1e-6'));
   assert.equal(run('berthLatchReading(base).caption'),offset>.8?'BERTH SECURE':'LATCHING');
  }
 }
 assert.ok(run('environment.radiation<.01'));
});

test('each fighter liner follows the excavation with a clear 40 by 26 metre passage',()=>{
 const run=enter();
 for(const type of ['A','B'])for(const i of [0,1]){
  const fits=run(`(()=>{
   const seat=lensDockSeat(${i}),m=Landmarks.lensQuarter('${type}');
   const at=(x,y,z)=>mountToWorld([x,y,z],seat.local,seat.basis,1);
   for(let x=-20;x<=20;x+=2)for(let y=-13;y<=13;y+=2)
    if(meshContact(m,at(x,y,0),seat.basis[2],170))return false;
   for(const d of [-1,1])for(const z of [31,47,55]){
    const hit=i=>meshContact(m,at(0,0,z),V.mul(seat.basis[i],d),24)?.distance;
    if(!(hit(0)>20&&hit(0)<23&&hit(1)>13&&hit(1)<15))return false;
   }
   return true;
  })()`);
  assert.ok(fits,type+' bay '+i);
 }
});

test('the two inhabited faces follow their own stone and keep independent room lights off the approach axis',()=>{
 const run=enter();
 for(const type of ['A','B']){
  const rows=JSON.parse(run(`JSON.stringify((()=>{
   const type='${type}',stone=Landmarks.lensFragment(type),quarter=Landmarks.lensQuarter(type);
   const seat=lensDockSeat(2),patterns=new Set();
   for(let t=0;t<180;t++)patterns.add(quarter.rooms.map(r=>Number(lensRoomLit(r,t))).join(''));
   const ok=quarter.rooms.every(({light},i)=>{
    const d=stone.decks[i],v=V.sub(light.p.slice(0,3),seat.local);
    // A sightline through either lit pane must first touch the glazing.
    // Catch pipes and walkways crossing windows on a steep setback.
    for(const u of [-3.8,3.8]){
     const from=mountToWorld([d.x+u,d.y-d.height/2+1.9,d.z+16],seat.local,seat.basis,1);
     const hit=meshContact(quarter,from,V.mul(seat.basis[2],-1),17);
     if(!hit||Math.abs(hit.distance-14.57)>1e-5)return false;
    }
    return light.p.length===36&&Math.abs(V.dot(v,seat.basis[0]))>32&&
     Math.abs(V.dot(v,seat.basis[2])-d.z-1.46)<1e-6&&d.z>=d.base+9-.001;
   });
   return [ok,quarter.rooms.length,patterns.size,stone.c.every(n=>n>=0&&Number.isFinite(n))];
  })())`));
  assert.ok(rows[0]&&rows[3]);
  assert.equal(rows[1],type==='A'?11:6);
  assert.ok(rows[2]>10);
 }
});

test('both freight collars have continuous steel contact and short texture courses around the full bore',()=>{
 const run=enter();
 for(const type of ['A','B']){
  const ok=run(`(()=>{
   const seat=lensDockSeat(2),m=Landmarks.lensQuarter('${type}'),uv=m.canvasPanelUV;
   const end='${type}'==='A'?46:-2;
   if(uv.length!==24*(end+42)/2*12||!uv.every(Number.isFinite))return false;
   for(let i=0;i<uv.length;i+=12){
    if(uv[i+4]-uv[i]!==.5||uv[i+3]-uv[i+1]!==.25)return false;
    const at=i/2*3;
    if(Math.abs(dist(m.p.slice(at,at+3),m.p.slice(at+3,at+6))-2)>.001)return false;
   }
   for(let i=0;i<24;i++){
    const a=(i+.5)*Math.PI/12;
    const radial=V.add(V.mul(seat.basis[0],Math.cos(a)),V.mul(seat.basis[1],Math.sin(a)));
    for(const z of [-35.4,(end-35)/2,end-.6]){
     const hit=meshContact(m,mountToWorld([0,0,z],seat.local,seat.basis,1),radial,18);
     if(!hit||hit.distance<14.8||hit.distance>15.81)return false;
    }
   }
   return true;
  })()`);
  assert.ok(ok,type);
 }
});

test('both inhabited collars share their physical surfaces with the notebook and keep the freight channel clear',()=>{
 const run=enter();
 for(const name of ['Padua Base','Leiden Base']){
  const result=JSON.parse(run(`JSON.stringify((()=>{
   const base=port('${name}'),quarter=Landmarks.lensQuarter(base.lensDocks),socket=lensDockSeat(2);
   const pos=(x,y,z)=>mountToWorld([x,y,z],socket.local,socket.basis,1);
   const ray=V.mul(socket.basis[2],-1);
   const rayHit=(x,y)=>meshContact(quarter,pos(x,y,110),ray,125);
   const blocked=[0,5,10,14].some(r=>Array.from({length:24},(_,i)=>i*Math.PI/12).some(a=>rayHit(r*Math.cos(a),r*Math.sin(a))));
   const pieces=[];berthBodyContact(base,m=>{pieces.push(m)});
   const model=[];notebookModel({name:base.name,kind:'station',system:p.system,lensDocks:base.lensDocks,model:base.model},{mesh:(key,build)=>model.push(build())})?.extra?.();
   return [blocked,pieces.includes(quarter),model.includes(quarter),!!rayHit(26,0),quarter.p.every(Number.isFinite),quarter.n.every(Number.isFinite)];
  })())`));
  assert.deepEqual(result,[false,true,true,true,true,true],name);
 }
});

test('both cliffs preserve projected area and the new plate runs leave windows and liner coordinates intact',()=>{
 const run=enter();
 for(const type of ['A','B']){
  const report=run(`(()=>{
   const rock=Landmarks.lensFragment('${type}'),deck=Landmarks.lensQuarter('${type}');
   const mapped=lensDeckUV(deck),cliff=coreMaterialUV(rock);
   const minRatio=(m,uv,scale,start)=>{
    let worst=1,count=0;
    for(let i=start;i<m.p.length;i+=9){
     const j=i/3*2;
     if(uv[j]===-1)continue;
     if(m===deck&&m.e[i/3])throw Error('paint on light or window');
     const p=m.p,a=p.slice(i,i+3),b=V.sub(p.slice(i+3,i+6),a),c=V.sub(p.slice(i+6,i+9),a);
     const area=V.len(V.cross(b,c))*scale*scale;
     if(area<1e-8)continue;
     const projected=Math.abs((uv[j+2]-uv[j])*(uv[j+5]-uv[j+1])-(uv[j+3]-uv[j+1])*(uv[j+4]-uv[j]));
     worst=Math.min(worst,projected/area);count++;
    }
    return {worst,count};
   };
   return {
    cached:mapped===lensDeckUV(deck)&&cliff===coreMaterialUV(rock),
    prefix:deck.canvasPanelUV.every((v,i)=>mapped[i]===v),
    decks:deck.canvasDeckRuns.length,
    stone:minRatio(rock,cliff,rock.canvasTileScale,0),
    metal:minRatio(deck,mapped,1/12,deck.canvasPanelUV.length*1.5)
   };
  })()`);
  assert.ok(report.prefix&&report.cached);
  assert.equal(report.decks,3);
  assert.ok(report.stone.count>12000&&report.metal.count>500,JSON.stringify(report));
  // The best orthographic plane of a triangle covers at least 1/sqrt(3)
  // of its area. Allow for quantisation near small cut edges.
  assert.ok(report.stone.worst>.57&&report.metal.worst>.57,JSON.stringify(report));
 }
});

test('Continue restores the Sable projector clock and heading before the first HUD update',()=>{
 const run=enter();
 run(`p.ship=U.ships.findIndex(h=>h.registry==='Kestrel Expedition');p.cobaltBay=2;
 p.port='Padua Base';mode='station';launch();
 const phase=()=>{const boot=projectorIgnition();return boot?[boot.focus,boot.minor,boot.labels,boot.wires].findIndex(f=>f>0&&f<1):4};
 let firstPaint;
 const paint=showHUD;
 showHUD=()=>{
  if(mode==='approach'&&firstPaint==null)firstPaint=[phase(),flight.view,lookingBack(),V.dot(flight.direction[2],berthFrame(port('Padua Base')).axis)>.9999];
  paint();
 };`);
 for(const [stage,t] of [.7,1.8,3,4.3,6.2].entries()){
  run(`advance(${t});firstPaint=null;reload()`);
  assert.deepEqual(JSON.parse(run('JSON.stringify(firstPaint)')),[stage,'cockpit',false,true],'first HUD after reloading at '+t);
  assert.equal(run('phase()'),stage);
 }
});
