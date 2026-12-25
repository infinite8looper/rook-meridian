import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {game} from './helpers/legacy-game.mjs';
import {legacyPassageGame} from './helpers/flight-fixtures.mjs';

test('every charted planet has reproducible individual geography and weather in flight and the notebook',()=>{
 const run=game(true);
 const records=run(`systems.flatMap(system=>{
  p.system=system.name;p.mission=null;spawnLocal();
  return world.filter(e=>e.kind==='planet'&&!e.neutronStar).map(body=>{
   observeContact(body,'Visual identification');
   const entry=Object.values(p.notebook).find(e=>e.type==='planet'&&e.name===body.name&&e.system===p.system);
   const path=planetSurfacePath(body,p.system);
   const model=entry&&notebookModel(entry,{sphere:sphereMesh()});
   if((model?.mesh?.surfaceAtlas||model?.texture)!==path)throw Error('Notebook geography differs for '+body.name);
   return [worldMaps.get(path),worldMaps.get(orbitalMaterials[path][2])];
  });
 })`);
 assert.ok(records.length>40);
 const painter=vm.runInNewContext(fs.readFileSync('src/world-atlas.js','utf8')+';worldAtlasPainter',{Math});
 function digest({identity,kind,weather}){
  const atlas=painter(identity,kind,weather,48,24);
  for(let y=0;y<24;y++)atlas.row(y);
  return createHash('sha256').update(atlas.pixels).digest('hex');
 }
 for(const kind of ['terran','ice','desert','volcanic','gas']){
  for(let i=0;i<20;i++)records.push([false,true].map(weather=>({identity:'Sample '+i,kind,weather})));
 }
 for(const layer of [0,1]){
  const active=records.filter(([surface,weather])=>{
   assert.equal(!!weather,!['crater','redMoon','blueMoon','whiteStar','redStar','blueStar','yellowStar'].includes(surface.kind));
   return layer===0||weather;
  });
  const hashes=active.map(pair=>digest(pair[layer]));
  assert.equal(new Set(hashes).size,active.length);
  assert.equal(digest(records[0][layer]),hashes[0]);
 }
});
test('a returning campaign pilot can cross the optional hole, dock at both surveyed worlds and go home',()=>{
 const run=game(true);
 run(`const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:13,pardonGranted:true,solitaryStar:true,port:null,system:'New York',mission:null});
 spawnLocal();enterFlight();
 function flyLeg(to){
  const door=world.find(e=>e.destination===to);flight.pos=door.pos.slice();transitStart(door);
  if(!transit)throw Error('Crossing refused '+p.system+' → '+to);
  for(let frame=0;frame<30*20&&transit;frame++)updateTransit(1/30);
  if(transit||p.system!==to)throw Error('Wrong arrival on the way to '+to);
 }
 const route=systemPath(p.system,'Unknown Gamma');for(const to of route.slice(1))flyLeg(to);
 const homeHole=world.find(e=>e.destination==='Omicron Gamma'),first=laneRoutePort('Primus'),second=laneRoutePort('Gammu');
 const entryRanges=[first,second].map(e=>dist(homeHole.pos,berthFrame(e).mouth));
 const groundClear=[first,second].map(e=>dist(e.pos,berthFrame(e).mouth)-e.r);
 const large=first.r===42000&&second.r===56000;
 const measured=dist(first.pos,second.pos),clear=dist(first.pos,berthFrame(first).mouth)>first.r&&dist(second.pos,berthFrame(second).mouth)>second.r;
 for(const name of ['Primus','Gammu']){
  const body=laneRoutePort(name);dockAt(body);save();startPilot('classic');
  if(p.port!==name||!p.pardonGranted)throw Error('Lost planetary berth after reload');
  launch();if(flight.sequence)approachFrame(flight.sequence.duration+.01);
 }
 for(const to of route.slice(0,-1).reverse())flyLeg(to);`);
 assert.ok(run("route.includes('Omicron Gamma')&&dist(homeHole.pos,[3882,0,19991])===0&&measured>100000&&large&&clear&&entryRanges.every(d=>d>15000&&d<17000)&&groundClear.every(d=>d>350&&d<400)"));
 assert.ok(run("p.system==='New York'&&!p.mission&&['Primus','Gammu'].every(n=>Object.values(p.notebook).some(e=>e.name===n&&e.landed))"));
});
test('docking on a large world requires its ring and an old in-flight save retains its local layout',()=>{
 const run=game(true);
 run(`p.system='Unknown Gamma';p.port=null;p.loc={pos:[600,0,350]};spawnLocal(true);
 const preserved=!p.twinWorldSurvey&&dist(flight.pos,p.loc.pos)===0&&!laneRoutePort('Primus').landingRing;
 p.port='Primus';spawnLocal(true);const body=laneRoutePort('Primus'),frame=berthFrame(body);
 const opposite=V.sub(body.pos,V.mul(frame.axis,body.r+80));`);
 assert.ok(run("preserved&&p.twinWorldSurvey&&!inInteractionRange(body,opposite)&&inInteractionRange(body,frame.exit)"));
});
test('the two outer horizons retain their docking fixes, open routes and off-world contract sites',()=>{
 const run=game(true);
 for(const [system,port,ringHeight] of [['Omicron Gamma','Crete',300],['Unknown Alpha','Survey 01',80]]){
  run(`p.system=${JSON.stringify(system)};p.port=null;p.loc={pos:[30,60,90]};delete p.outerHorizonSurvey;spawnLocal(true)`);
  const ring=run(`berthFrame(laneRoutePort(${JSON.stringify(port)})).mouth`);
  assert.equal(run(`laneRoutePort(${JSON.stringify(port)}).r`),1140);
  run(`p.port=${JSON.stringify(port)};spawnLocal(true)`);
  assert.ok(run(`(()=>{
   const body=laneRoutePort(p.port),ring=${JSON.stringify(ring)};
   if(body.r!==42000||dist(berthFrame(body).mouth,ring)>1e-7||Math.abs(dist(ring,body.pos)-body.r-${ringHeight})>1e-7)return false;
   const ports=world.filter(e=>['planet','station','gate','hole','wreck','rock','lane'].includes(e.kind)&&e!==body);
   if(ports.some(e=>dist(e.pos,body.pos)<=body.r+e.r))return false;
   for(let seed=0;seed<12;seed++){
    const survey=fieldSurveyLayout({def:{fieldSeed:seed,steps:[{targetName:p.port}]}});
    const sites=[...Object.values(survey.sites),...contractFlightSites(p.port,seed,3)];
    if(sites.some(pos=>dist(pos,body.pos)<body.r+1300))return false;
   }
   return true;
  })()`));
 }
});
test('Hearth keeps its physical ring, traffic chart and docking duration as its horizon grows',()=>{
 const run=game(true);run(`p=newPilot('classic');delete p.hearthHorizon;p.loc={pos:[200,240,60]};spawnLocal(true);
 const oldHome=laneRoutePort('Manhattan'),frame=berthFrame(oldHome),earlier=oldHome.r;
 const earlierRings=world.filter(e=>e.kind==='lane').map(e=>e.pos.slice());
 const craft={pos:V.add(frame.mouth,[25,50,75]),vel:[-12,-15,0]},arrival=dockingRoute(oldHome,craft);
 p.port='Manhattan';spawnLocal(true);const home=laneRoutePort('Manhattan'),now=berthFrame(home),route=dockingRoute(home,craft);
 const lanes=world.filter(e=>e.kind==='lane'),solids=world.filter(e=>e!==home&&['station','planet','gate','hole','wreck','rock','lane'].includes(e.kind));`);
 assert.ok(run("earlier===1140&&home.r===42000&&dist(frame.exit,now.exit)<.001&&dist(frame.mouth,now.mouth)<.001&&V.dot(frame.axis,now.axis)>.999999"));
 assert.ok(run("lanes.length===earlierRings.length&&lanes.every((e,i)=>dist(e.pos,earlierRings[i])<.001)&&solids.every(e=>dist(e.pos,home.pos)>home.r+e.r)"));
 assert.ok(run("Math.abs(route.duration-arrival.duration)<1e-8&&dist(dockingRoutePose(route,route.duration/2).pos,dockingRoutePose(arrival,arrival.duration/2).pos)<.001"));
});
test('frontier globes preserve the old approach and keep static traffic, lanes and generated jobs above ground',()=>{
 const run=game(true);
 run(`for(const [system,[radius]] of Object.entries(frontierHorizons)){
   p=newPilot('free');p.system=system;p.loc={pos:[125,10,35]};delete p.frontierHorizons;
   spawnLocal(true);
   const old=world.find(e=>e.kind==='planet'),frame=berthFrame(old);
   if(old.r!==1140)throw Error('Moved older pilot at '+system);
   p.port=old.name;spawnLocal(true);const body=laneRoutePort(p.port),ring=berthFrame(body);
   if(body.r!==radius)throw Error('Incorrect expanded radius '+system);
   if(system==='Sigma-19'){
    // Arrival at a berth activates the surveyed Hiran ring for the next launch.
    const datum=V.add([988,0,19607],[-460,50,-16392]),axis=V.unit([-702,0,-2595]);
    if(dist(ring.mouth,V.add(datum,V.mul(axis,2084)))>1e-6||V.dot(ring.axis,axis)<.999999)throw Error('Shifted surveyed Hiran approach');
   }else if(dist(frame.exit,ring.exit)>1e-6||V.dot(frame.axis,ring.axis)<.999999)throw Error('Shifted approach '+system);
   for(const e of world.filter(e=>e!==body)){
    if(dist(e.pos,body.pos)<=body.r+e.r)throw Error('Buried '+e.name);
    const mate=getE(e.mate);
    if(mate&&segmentGap(e.pos,mate.pos,body.pos)<=body.r+60)throw Error('Buried lane '+e.name);
   }
   for(let seed=0;seed<16;seed++){
    const layout=fieldSurveyLayout({def:{fieldSeed:seed,steps:[{targetName:body.name}]}});
    const sites=[...Object.values(layout.sites),...contractFlightSites(body.name,seed,3)];
    if(sites.some(pos=>dist(pos,body.pos)<=body.r+1300))throw Error('Buried job at '+system+' seed '+seed);
   }
  }`);
});

test('a merchant cruises around the far hemisphere and requests a slot only at the ring',()=>{
 const run=game(true);run(`const body=laneRoutePort('Manhattan'),b=berthFrame(body),merchant=world.find(e=>e.kind==='traffic');
 world=[body,laneRoutePort('Newark Station'),merchant];const axis=V.unit(V.sub(b.mouth,body.pos));
 merchant.pos=V.sub(body.pos,V.mul(axis,body.r+300));merchant.vel=[0,0,0];merchant.routeWait=0;
 let slotRange=Infinity,clearance=Infinity,tookCruise=false;
 for(let i=0;i<3500&&!merchant.docked;i++){
  updateNpcRoute(merchant,.1,body);tookCruise||=merchant.cruise;
  clearance=Math.min(clearance,dist(merchant.pos,body.pos)-body.r);
  if(merchant.npcPort&&slotRange===Infinity)slotRange=dist(merchant.pos,b.exit);
 }`);
 assert.ok(run("merchant.docked&&tookCruise&&clearance>25&&slotRange<22&&dist(merchant.pos,b.inside)<.001"));
});
test('the standby dial uses the rolled ship axes and separates a rear return from a centred contact',()=>{
 const run=game(true);
 run(`const axes=V.basis(.7,-.33,.89),bearing=delta=>standbyBearing(delta,axes);
  const ahead=bearing(axes[2]),behind=bearing(V.mul(axes[2],-1)),above=bearing(axes[1]);
  const side=bearing(V.add(axes[2],axes[0])),lower=bearing(V.sub(axes[2],axes[1]));`);
 assert.ok(run('!ahead.aft&&Math.hypot(ahead.dx,ahead.dy)<.001'));
 assert.ok(run('behind.aft&&behind.dx===19&&behind.yaw===180'));
 assert.ok(run('above.dy<0&&above.yaw===0&&Math.abs(above.pitch-90)<.001'));
 assert.ok(run('side.dx>0&&Math.abs(side.yaw-45)<.001&&lower.dy>0&&Math.abs(lower.pitch+45)<.001'));
 assert.ok(run('Object.values(bearing([0,0,0])).every(v=>v===false||Number.isFinite(v))'));
});

test('calls leave local hostiles on the order plate, even with a failed projector',()=>{
 const run=game(true);
 run(`mode='flight';flight.view='cockpit';flight.direction=V.basis(.7,-.33,.89);
  prefs.difficulty='Ace';p.shield=0;takeHit(maxHull()*.60,'laser');
  const makeReturn=(id,n,extra={})=>({id,name:id,kind:'enemy',mission:true,r:5,
   pos:V.add(flight.pos,V.mul(flight.direction[0],n)),...extra});
  const close=makeReturn('close',-310),far=makeReturn('far',890);
  world=[far,close,makeReturn('veil',10,{cloak:1}),makeReturn('base',40,{structure:true}),
   makeReturn('dead',50,{dead:true}),makeReturn('gone',60,{docked:true}),
   makeReturn('neutral',70,{kind:'traffic',mission:false}),makeReturn('lost',3000)];
  // Keep the ship's own damage off the plate. It has tests of its own.
  p.hull=maxHull()*.5;p.bats=0;focusId=null;radio={time:5};AudioDeck.unlock=()=>{};const plate=()=>currentTask(),press=()=>doAction(taskControl(plate().action).press)`);
 assert.ok(run("!projectorOnline()&&plate().contact==='close'&&plate().action.verb==='Target'&&focusId===null"));
 assert.match(run('plate().progress'),/^310 m to port · 2 hostiles$/);
 // Asking for the nearest hostile cannot lock a return that has vanished.
 run("close.cloak=1;focusId='far';doAction('taskselect:close')");
 assert.equal(run('focusId'),'far','a stale press cannot lock a vanished return');
 run('focusId=null;press()');
 assert.equal(run('focusId'),'far','the next return on the sensors is marked instead');
 run('close.cloak=0;focusId=null;press()');
 assert.equal(run('focusId'),'close');
 // A target the pilot chose is not swapped for a nearer one.
 run("focusId='far'");
 assert.equal(run('plate().contact'),'far');
 // The plate stands apart from the calls and the console pages.
 run("focusId='close';flight.consolePage='Nav'");
 assert.equal(run('plate().contact'),'close');
 run('flight.consolePage=null;radio.time=0');
 assert.equal(run('plate().contact'),'close');
 // With no hostile left on the sensors it stops reporting one.
 run('world=world.filter(e=>e!==close&&e!==far)');
 assert.equal(run('plate()?.contact'),undefined);
});

test('the cabin projector starts online, survives shield hits and needs service after penetrating damage',()=>{
 const run=game(true,{sphereProjector:false});
 run(`mountViewer=()=>{};updateFlightConsole=()=>{};const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 consoleCommand('Backslash');takeHit(1,'laser');`);
 assert.ok(run("projectorOnline()&&projectorIntegrity()===1&&flight.projectorCheckUntil>simTime&&flight.projectorHitAt===simTime"));
 run(`prefs.difficulty='Ace';p.shield=0;takeHit(maxHull()*.60,'laser');save();const savedSlot=p.slot;startPilot(savedSlot)`);
 assert.ok(run("p.hull>0&&!projectorOnline()"));
 run("AudioDeck.unlock=()=>{};p.hull=maxHull();p.credits=1000;const quote=supplies().repair[1];doAction('supply:repair')");
 assert.ok(run("!p.port&&!projectorOnline()&&p.credits===1000"));
 run("dockAt(laneRoutePort(sys().base));doAction('service');doAction('supply:repair')");
 assert.ok(run("quote>0&&projectorIntegrity()===1&&p.credits===1000-quote&&supplies().repair[1]===0"));
 assert.ok(run("projectorGraticule().every(arc=>arc.every(point=>Math.abs(V.len(point)-projectorRadius)<1e-9))"));
});
test('the winding moves with the eye while contacts stay on their glass bearings as the pilot turns and leans',()=>{
 const run=game();run(`flight.direction=V.basis();const w=1200,h=750,optics=aft=>cockpitOptics(w,h,{aft});
 const aligned=(aft,bank,lean)=>{
  renderer.cam.basis=V.basis(aft?Math.PI:0,.09,.06);flight.controlBank=bank;flight.consoleLean=lean;
  const opt=optics(aft),local=shellPoint(aft?Math.PI-.12:.12,.21),xyz=renderer.cam.basis.map(axis=>V.dot(local,axis));
  const q={x:.5+.5*xyz[0]/(renderer.lens[0]*xyz[2]),y:.5-.5*xyz[1]/(renderer.lens[1]*xyz[2]),z:7000};
  const contact=opt.contact(q);
  return Math.hypot(w*q.x-contact[0],h*q.y-contact[1])<1e-7;
 };`);
 assert.ok(run('aligned(false,0,0)&&aligned(false,.6,.9)&&aligned(true,-.5,0)'));
 run("renderer.cam.basis=V.basis();flight.consoleLean=0;flight.controlBank=0;const angle=shellPoint(.42,.32),rest=optics(false).field(angle);flight.consoleLean=1;const shifted=optics(false).field(angle)");
 assert.ok(run('Math.hypot(rest[0]-shifted[0],rest[1]-shifted[1])>2&&optics(false).field([0,0,-.28])===null'));
 assert.ok(run(`projectorGraticule().some(arc=>arc.some((p,i)=>{
  if(i<4||i+4>=arc.length)return false;
  const [a,b,c]=[arc[i-4],p,arc[i+4]].map(optics(false).field);
  if(!a||!b||!c||[a,b,c].some(q=>q[0]<0||q[0]>w||q[1]<0||q[1]>h))return false;
  return Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/Math.hypot(c[0]-a[0],c[1]-a[1])>2;
 }))`));
});
test('the port emitter wakes once on launch, reaches the pilot first and the aft quarters last',()=>{
 const run=game();
 run(`const port=world.find(e=>e.kind==='station');p.port=port.name;mode='station';simTime=7;
 stationTransition('launch',port,()=>enterFlight(true));const powerAt=flight.projectorLaunchAt;
 const frontView=()=>{renderer.cam.basis=flight.direction;return cockpitOptics(1200,750,{aft:false})};
 const q=frontView().field(V.mul(projectorEmitter,projectorRadius)),head=frontView().emitterAngle(2*q[0]/1200-1,1-2*q[1]/750);
 renderer.cam.basis=[V.mul(flight.direction[0],-1),flight.direction[1],V.mul(flight.direction[2],-1)];
 const aft=cockpitOptics(1200,750,{aft:true}).emitterAngle(0,0);`);
 assert.equal(run('powerAt'),7);assert.equal(run('projectorIgnition().front'),0);
 assert.ok(run('head<.002&&aft>2.5&&projectorGraticule(true).length>=100'));
 // At 0.8 s the wave must still be crossing the glass, not already
 // behind the pilot. Check actual sight lines through the seat optics.
 run(`simTime=powerAt+.8;const pane=frontView(),wave=projectorIgnition().front`);
 assert.ok(run('pane.emitterAngle(0,0)<wave&&wave<pane.emitterAngle(.6,.5)'));
 run('simTime=powerAt');
 run('simTime+=.95;const early=projectorIgnition();finishApproach();checkProjector()');
 assert.ok(run('early.front>head&&early.front<aft&&flight.projectorLaunchAt===powerAt&&projectorIgnition().front===early.front'));
 assert.ok(run('early.minor===0&&early.labels===0&&early.wires===0'));
 run('simTime=powerAt+1.9;const grid=projectorIgnition()');
 assert.ok(run('grid.front===Math.PI&&grid.minor>0&&grid.minor<1&&grid.labels===0&&grid.wires===0'));
 run('simTime=powerAt+3.1;const textPhase=projectorIgnition()');
 assert.ok(run('textPhase.minor===1&&textPhase.labels>0&&textPhase.labels<1&&textPhase.wires===0'));
 run('simTime=powerAt+4.4;const images=projectorIgnition()');
 assert.ok(run('images.labels===1&&images.wires>0&&images.wires<1'));
 run('simTime=powerAt+5.21;flight.view="chase";flight.view="cockpit"');
 assert.equal(run('projectorIgnition()'),null);
 run('stationTransition("dock",port,()=>{});');assert.equal(run('flight.projectorLaunchAt'),7);
});
test('windshield tags, bearings and sights share projector power while the physical cockpit remains visible',()=>{
 const run=game();
 run(`let plates=0,flashes=0,passes=[];
 resizeOverlay=()=>[1080,676];pilotPlateFrame=()=>({});
 screenEffects=portalVFX=drawCoreLock=drawSphereLockMist=()=>{};
 paintPilot=()=>plates++;drawFlightFlash=()=>flashes++;
 drawFlightSymbology=(w,h,frame,canopy,progress)=>passes.push([canopy,progress]);
 flight.view='cockpit';flight.projectorLaunchAt=10;simTime=10.7;overlayFlight();
 simTime=12.2;overlayFlight();`);
 assert.equal(run('plates'),2);assert.equal(run('passes.length'),0);
 run('simTime=13;overlayFlight();simTime=14;overlayFlight()');
 assert.ok(run('passes[0][0]&&passes[0][1]>0&&passes[0][1]<1&&passes[1][1]===1'));
 run("simTime=20;p.projectorIntegrity=0;overlayFlight();flight.view='chase';overlayFlight()");
 assert.ok(run('plates===6&&flashes===6&&passes.length===3&&!passes[2][0]&&passes[2][1]===1'));
});
test('successive projector fields expose alternating pixel rows in scan order',()=>{
 const run=game();
 run(`const rows=(progress,up=false)=>{
  renderer.lens=[.45,.6];
  let clip=0,center,edge=8,end=8;
  const visible=Array(8).fill(1),ctx={
   save(){},restore(){clip=0;end=8},beginPath(){},moveTo(){},stroke(){},closePath(){},
   lineTo(x,y){if(x===3)center=y;edge=y},
   clip(){if(edge)clip=Math.ceil(center);else end=Math.floor(center)},
   clearRect(x,y,w,h){if(y+h>clip&&y<end)visible.fill(0,Math.max(clip,y),Math.min(end,y+h))}
  };
  rasterProjectorInk(ctx,6,8,progress,up);return visible.join('');
 };`);
 assert.equal(run('rows(0)'),'00000000');assert.equal(run('rows(.125)'),'10000000');
 assert.equal(run('rows(.25)'),'10001000');assert.equal(run('rows(.5)'),'11001100');
 assert.equal(run('rows(.75)'),'11101110');assert.equal(run('rows(1)'),'11111111');
 assert.equal(run('rows(.125,true)'),'00001000');assert.equal(run('rows(.375,true)'),'10001100');
});
test('projector copies include straddling bands, trailing strokes and the join margin',()=>{
 const run=game();
 run(`globalThis.matchMedia=()=>({matches:false});
  let shifts=0,fades=0,strokes=0;
  const ctx={save(){},restore(){},fillRect(){fades++},drawImage(){shifts++},
    beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},stroke(){strokes++}};
  const scan=field=>disturbProjectorInk(ctx,{},800,500,{field},1,{hit:1,strength:1,start:55,shift:2});
  scan(()=>null);scan(()=>[-60,251]);scan(()=>[320,610]);`);
 assert.equal(run('shifts'),0);
 run(`scan(point=>[point[0]<0?-40:900,211]);scan(()=>[60,72]);scan(()=>[-30,251]);
  const trailing=new Set(projectorRasterRow(61));
  scan(point=>trailing.has(point)?[100,499]:[100,580]);`);
 assert.equal(run('shifts'),4);
 assert.equal(run('strokes'),12);
 assert.equal(run('fades'),7);
});
test('a shield hit interrupts the glass ink and shell on the same raster clock',()=>{
 const run=game();run(`simTime=3;const idle=projectorInterference();takeHit(3,'laser');
  const hit=projectorInterference();simTime+=.16;const half=projectorInterference();
  simTime+=.18;const clear=projectorInterference();
  globalThis.matchMedia=()=>({matches:true});
  let fades=[],shifts=0;const ctx={save(){},restore(){},fillRect(){fades.push(this.fillStyle)},drawImage(){shifts++}};
  disturbProjectorInk(ctx,{},800,500,null,1,hit);disturbProjectorInk(ctx,{},800,500,null,1,half);
  const recorded=[];disturbProjectorInk=(g,img,w,h,optics,factor,fault)=>recorded.push([img===canopyProjection.layer,fault.start]);
  simTime=3;const k={save(){},restore(){},fillRect(){}};
  canopyProjection={layer:{width:800},ink:k,mask:null};pen.save=pen.restore=pen.drawImage=()=>{};
  exposeWindshield(800,500,{aft:false},1);`);
 assert.equal(run('idle'),null);assert.equal(run('hit.hit'),1);assert.ok(Math.abs(run('half.hit')-.5)<1e-8);assert.equal(run('clear'),null);
 assert.ok(run('hit.start===84&&half.start>=60&&half.start<=61'));
 assert.equal(run('shifts'),0);assert.equal(run('fades.length'),2);assert.ok(run("fades[0].startsWith('rgba(0,0,0,0.3')"));
 assert.ok(run('recorded.length===1&&recorded[0][0]&&recorded[0][1]===hit.start'));
});
test('the projector derives its wire sections from each hull’s own vertices',()=>{
 const run=game();run(`const hull=Models.ship(0),sections=hullWireSections(hull);
 const points=new Set();
 for(let i=0;i<hull.p.length;i+=3)points.add(hull.p.slice(i,i+3).join(','));
 const unique=new Set(sections.flat().map(p=>p.join(',')));`);
 assert.ok(run("sections.length>=3&&sections.every(r=>r.length===8)&&unique.size>9&&[...unique].every(v=>points.has(v))"));
 assert.ok(run("hullWireSections(hull)===sections&&hullWireSections(Models.ship(1))!==sections"));
});
test('looking aft in the cockpit turns around the pilot seat and keeps each hull’s own rear glass',()=>{
 const run=game();run(`flight.pos=[15,108,90];flight.yaw=.42;flight.pitch=.23;flight.roll=-.31;
 flight.view='cockpit';const front=chaseCam(0);flight.rearLook=true;const aft=chaseCam(0);
 const frames=new Map();
 for(const [i,hull] of U.ships.entries()){
  const fit=cockpitFit(hull),path='art/cockpit-aft-'+fit.frame+'.webp';
  if(frames.has(fit.frame))continue;
  p.ship=i;Art.images.set(path,{complete:true,naturalWidth:1672});frames.set(fit.frame,pilotPlateFrame(1280,800).im===Art.image(path));
 }
 flight.view='chase';flight.cam=null;const exterior=chaseCam(0);`);
 assert.ok(run("dist(front.eye,aft.eye)<1e-8&&V.dot(front.basis[2],aft.basis[2])<-.9999&&V.dot(front.basis[1],aft.basis[1])>.9999"));
 assert.ok(run("frames.size===4&&[...frames.values()].every(Boolean)&&dist(exterior.eye,aft.eye)>10"));
});
test('rear warning lamps stay on screen when a handset crops the aft frame',()=>{
 const run=game();
 const rows=run(`(()=>{const out=[];flight.view='cockpit';flight.rearLook=true;flight.controlBank=0;
  for(const [w,h] of [[390,844],[844,390],[874,338],[1440,900]])for(const [i,hull] of U.ships.entries()){
   const fit=cockpitFit(hull);p.ship=i;Art.images.set('art/cockpit-aft-'+fit.frame+'.webp',{complete:true,naturalWidth:1672,naturalHeight:941});
   const f=pilotPlateFrame(w,h),size=f.height*.08,raw=[f.left+f.width*.1,f.top+f.height*.11];
   out.push({w,h,frame:fit.frame,size,raw,lamps:aftLampCenters(w,h,f,.1,.11,size)});
  }
  flight.rearLook=false;return out})()`);
 assert.ok(rows.length>12);
 for(const r of rows){
  for(const [x,y] of r.lamps)assert.ok(Math.abs(x)<=r.w/2-r.size/2&&Math.abs(y)<=r.h/2-r.size/2,r.frame+' lamp at '+x+','+y+' on '+r.w+'×'+r.h);
  assert.ok(r.lamps[0][0]<0&&r.lamps[1][0]>0,'one lamp on each side');
  // A desktop frame is not cropped there, so its lamps stay where the yard painted them.
  if(r.w===1440)assert.deepEqual(Array.from(r.lamps[0]),Array.from(r.raw));
 }
});
test('an upright handset keeps the whole center glass and switch rail of every flight deck on screen',()=>{
 const run=game();
 const spans=run(`(()=>{const out=[];
  for(const [w,h] of [[390,844],[412,915],[320,568]])for(const [i,hull] of U.ships.entries()){
   const fit=cockpitFit(hull);p.ship=i;Art.images.set(fit.path,{complete:true,naturalWidth:1672,naturalHeight:941});
   flight.view='cockpit';flight.rearLook=false;flight.consolePage=null;flight.consoleLean=0;flight.controlBank=0;
   const f=pilotPlateFrame(w,h),deck=flightDecks[fit.frame];
   const x=[...deck.center,...deck.rail].map(q=>w/2+f.left+f.width*q[0]/700);
   out.push({frame:fit.frame,w,low:Math.min(...x),high:Math.max(...x),height:f.height,top:h/2+f.top,h});
  }
  return out;})()`);
 assert.ok(spans.length>12&&new Set(spans.map(s=>s.frame)).size===4);
 for(const s of spans){
  assert.ok(s.low>=0&&s.high<=s.w,s.frame+' glass spans '+s.low.toFixed(1)+' to '+s.high.toFixed(1)+' of '+s.w);
  assert.ok(s.high-s.low>s.w*.8,s.frame+' glass uses the width');
  assert.ok(s.top<=0&&s.top+s.height>=s.h-1,s.frame+' plate still covers the screen height');
 }
 // A wide screen keeps the yard's own proportions and seat offset.
 const wide=run("(()=>{p.ship=0;const fit=cockpitFit(ship()),f=pilotPlateFrame(1280,800);return [f.width/f.height,f.left+f.width*(.5+fit.seat)]})()");
 assert.ok(Math.abs(wide[0]-1.6)<1e-9&&Math.abs(wide[1])<1e-9);
});
test('both legacy gate faces align to the bore and keep the arrival tunnel continuous',()=>{
 for(const side of [-1,1]){
  const run=legacyPassageGame();run(`const gate=world.find(e=>e.kind==='gate'&&e.destination==='California');
  const b=V.basis(gate.yaw,gate.pitch,gate.roll);
  flight.pos=mountToWorld([1.3,.7,${side}*3.4],gate.pos,b,gate.scale);transitStart(gate);
  const duration=transit.duration;updateTransit(transit.align);`);
  assert.ok(run('dist(flight.pos,transit.pre)<1e-7&&V.dot(flight.direction[2],transit.axis)>.9999'));
  assert.ok(run('Math.abs(V.dot(V.sub(flight.pos,gate.pos),b[0]))<1e-7'));
  assert.ok(run('gateFieldState(gate,worldClock).charge>.999'));
  run('updateTransit(duration*.77)');assert.ok(run('jumpPresentation().opacity>.99'));
  run('updateTransit(duration*.23+.001)');assert.equal(run('p.system'),'California');
  assert.equal(run('jumpPresentation().phase'),run('duration'));
  run('updateFlight(.5)');assert.ok(run('jumpPresentation().opacity>0&&jumpPresentation().opacity<1'));
 }
});
test('gate metal stops a swept hull and projectiles while its energized opening remains flyable',()=>{
 const run=game();run(`world=[];const gate=add('gate','Bench gate',[0,0,100],{scale:25,yaw:0,r:55});
 const sweep=x=>{flight.pos=[x,0,145];flight.direction=V.basis();flight.vel=[0,0,150];sweepFlightSolids([x,0,50],flight.pos);return flight.pos[2]};`);
 assert.equal(run('sweep(0)'),145);assert.ok(run('sweep(52)<100'));
 assert.equal(run("projectileImpact({who:'player'},[0,0,0],[0,0,180])"),null);
 assert.equal(run("projectileImpact({who:'player'},[52,0,0],[52,0,180]).entity===gate"),true);
});

test('maneuver controls follow the selected contact, coupling, cancellation and cruise disruption',()=>{
 const run=game();
 run("let leader=world.find(e=>e.kind==='traffic'&&!isHostile(e)),lane=world.find(e=>e.kind==='lane');focusId=leader.id;pilotCommand('wing')");
 assert.equal(run('currentManeuver()'),'wing');
 run("keyFlight('F4',{})");assert.equal(run('currentManeuver()'),'manual');
 assert.equal(run("pilotControlState('dock',leader,'manual').available"),false);
 run("focusId=lane.id;flight.pos=V.add(lane.pos,[0,0,-350]);keyFlight('F3',{})");
 assert.equal(run('currentManeuver()'),'dock');run("pilotCommand('dock')");
 assert.equal(run('currentManeuver()'),'manual');
 run("flight.pos=lane.pos.slice();keyFlight('F3',{});");
 assert.equal(run('currentManeuver()'),'dock');
 assert.equal(run("pilotControlState('cruise',lane,'dock').available"),false);
 run('damageLane(lane,180);updateTransit(.02)');assert.equal(run('currentManeuver()'),'manual');
 run("pilotCommand('cruise');");assert.ok(run("pilotControlState('cruise',null,'manual').selected"));
 run("disruptPlayerCruise();keyFlight('Space',{})");assert.equal(run("pilotControlState('cruise',null,'manual').available"),false);
 assert.equal(run("pilotControlState('mouse',null,'manual').selected"),true);
 run("p.cruiseDisabled=0;focusId=leader.id;pilotCommand('goto');leader.dead=true");
 assert.equal(run('currentManeuver()'),'manual');assert.equal(run("pilotControlState('wing',target(),'manual').available"),false);
});

test('oblique legacy jumps from either face cross on the signed normal with matching chase and hull axes',()=>{
 for(const side of [-1,1]){
  const run=legacyPassageGame();run(`const gate=world.find(e=>e.kind==='gate');gate.yaw=.93;gate.pitch=.34;gate.roll=-.47;
  const b=V.basis(gate.yaw,gate.pitch,gate.roll),sign=${side};
  flight.pos=mountToWorld([1.95,.64,sign*.35],gate.pos,b,gate.scale);
  flight.vel=V.mul(b[2],-sign*145);flight.yaw=2.4;flight.roll=.47;
  transitStart(gate);const path=transit,axis=V.mul(b[2],-sign);
  let crossed=false,early=false,worst=0,skew=0;
  for(let i=0;transit&&transit.age<path.align+path.duration-.02;i++){
   updateTransit(.01);const rel=V.sub(flight.pos,gate.pos),z=V.dot(rel,axis);
   if(z>=0){crossed=true;early||=transit.age<path.align;worst=Math.max(worst,V.len(V.sub(rel,V.mul(axis,z))));
    skew=Math.max(skew,dist(axis,flight.direction[2]),dist(axis,chaseCam(.01).basis[2]),dist(axis,V.unit(flight.vel)))}
  }`);
  assert.equal(run('crossed&&!early'),true);assert.ok(run('worst')<1e-8);assert.ok(run('skew')<1e-10);
 }
});
test('in-plane legacy gate entry honors forward or reverse momentum and uses the nose at rest',()=>{
 const run=legacyPassageGame();run(`const gate=world.find(e=>e.kind==='gate');gate.yaw=1.12;gate.pitch=.26;const b=V.basis(gate.yaw,gate.pitch);
 flight.pos=mountToWorld([1,0,0],gate.pos,b,gate.scale);flight.direction=b;`);
 for(const speed of [-24,0,10]){
  run(`transit=null;flight.vel=V.mul(b[2],${speed});transitStart(gate)`);
  assert.ok(run('V.dot(b[2],transit.axis)')*(speed<0?-1:1)>1-1e-10);
 }
});
test('every catalog hull has a stable cockpit fit and all projected display corners land on their bezels',()=>{
 const run=game();run(`const fits=U.ships.map(cockpitFit);let error=0,depth=1;
 for(const fit of fits)for(const quad of Object.values(deckCorners(fit))){
  const w=480,h=222,m=deckProjection(quad,w,h),corners=[[0,0],[w,0],[w,h],[0,h]];
  corners.forEach(([x,y],i)=>{
   const z=m[3]*x+m[7]*y+1;depth=Math.min(depth,z);
   error=Math.max(error,Math.hypot((m[0]*x+m[4]*y+m[12])/z-quad[i][0],(m[1]*x+m[5]*y+m[13])/z-quad[i][1]));
  });
 }`);
 assert.equal(run('new Set(fits.map(f=>JSON.stringify(f))).size'),run('U.ships.length'));
 assert.equal(run('fits.every((f,i)=>f===cockpitFit(U.ships[i]))'),true);
 assert.equal(run('new Set(fits.map(f=>f.frame)).size'),4);
 assert.ok(run('error')<1e-10);assert.ok(run('depth')>.4);
});

test('civilian and player dock through the same fixed aperture from either side of a station or planet',()=>{
 for(const kind of ['station','planet']){
  const run=game();run(`const port=world.find(e=>e.kind==='${kind}'&&hasFixedBerth(e)),b=berthFrame(port);
   const signs=[[0,0,1],[.7,.6,-.2],[0,0,-1],[.95,-.02,.28]];
   let strike=null,alignment=1,crossings=0,maxEntryError=0,maxVelocityError=0,maxSide=0;
   for(const [i,offset] of signs.entries()){
    const dir=V.unit(mountToWorld(offset,[0,0,0],b.basis,1));
    flight.pos=V.add(port.pos,V.mul(dir,port.r+83));flight.vel=V.mul(dir,-38);
    const craft={pos:flight.pos.slice(),vel:flight.vel.slice(),yaw:.6,pitch:-.18,roll:.19};
    const route=dockingRoute(port,craft),trader=add('traffic','Visiting freighter',craft.pos.slice(),{...craft,model:7,scale:4.8});
    startNpcPortVisit(trader,port);
    maxEntryError=Math.max(maxEntryError,dist(route.final.end,trader.npcPort.end),dist(route.final.end,b.inside));
    const origin=dockingRoutePose(route,0);maxEntryError=Math.max(maxEntryError,dist(origin.pos,craft.pos),dist(origin.vel,craft.vel));
    let prev=origin.pos;
    // Check the aperture at flight-frame intervals even after a long orbital arc.
    const times=new Set(Array.from({length:240},(_,j)=>route.duration*(j+1)/240));
    for(let remain=.05;remain<Math.min(2,route.duration);remain+=.05)times.add(route.duration-remain);
    if(route.transfer){
     const endOfArc=route.transfer.duration+route.brake+route.hold+route.arcTime;
     for(let age=endOfArc;age<route.duration;age+=.05)times.add(age);
    }
    let j=0;
    for(const age of [...times].sort((a,b)=>a-b)){
     j++;const pose=dockingRoutePose(route,age),delta=V.sub(pose.pos,prev),at=V.sub(pose.pos,b.mouth);
     if(V.len(delta)>1e-5&&berthSurface(port,prev,V.unit(delta),V.len(delta)))strike=[i,j,age];
     if(age>(route.transfer?.duration||0)+route.brake+route.hold+route.arcTime&&V.dot(at,b.axis)<9&&V.dot(at,b.axis)>-12){
      const heading=dockingAttitude(route,age,craft.yaw,craft.pitch,craft.roll).basis[2];alignment=Math.min(alignment,-V.dot(heading,b.axis));
      maxSide=Math.max(maxSide,V.len(V.sub(at,V.mul(b.axis,V.dot(at,b.axis)))));crossings++;
     }
     if(j%19===0){const eps=.00001,derivative=V.mul(V.sub(dockingRoutePose(route,age+eps).pos,dockingRoutePose(route,age-eps).pos),.5/eps);maxVelocityError=Math.max(maxVelocityError,dist(derivative,pose.vel));}
     prev=pose.pos;
    }
    trader.dead=true;
   }`);
  assert.equal(run('strike'),null);assert.ok(run('crossings')>3);
  assert.ok(run('alignment')>1-1e-9);assert.ok(run('maxSide')<1e-7);assert.ok(run('maxEntryError')<1e-8);assert.ok(run('maxVelocityError')<1e-4);
 }
});
test('the planetary ring catches swept wings but the center remains clear and opens toward the planet',()=>{
 const run=game();run(`const port=world.find(e=>e.kind==='planet'),b=berthFrame(port),ray=V.mul(b.axis,-1);
  const cast=x=>berthSurface(port,mountToWorld([x,0,24],b.mouth,b.basis,1),ray,45);
  const from=mountToWorld([31,0,24],b.mouth,b.basis,1);flight.pos=V.add(from,V.mul(ray,48));flight.vel=V.mul(ray,160);flight.direction=lookAt(from,flight.pos).basis;sweepFlightSolids(from,flight.pos);`);
 assert.equal(run('cast(0)'),null);assert.ok(run('cast(32).distance')<31);assert.ok(run('dist(from,flight.pos)')<24);
});

test('full hull sweep catches a thin strut between probes and permits flight past its edge',()=>{
 const run=game();run(`const face=(a,b,c)=>({p:[...a,...b,...c]});
 const wing=face([-6,-2,0],[6,-2,0],[0,3,0]),strut=face([0,-.25,0],[.15,.2,0],[-.12,.22,0]);
 const b=V.basis(.43,-.27,.19),from=[230,16,-81],to=mountToWorld([0,0,25],from,b,1);
 const sweep=x=>sweepHullMesh(wing,from,to,b,1,strut,mountToWorld([x,.65,10],from,b,1),b,1);
 const contact=sweep(2.2),outside=sweep(8);
 const flatA=[[0,0,0],[1,0,0],[0,1,0]],flatB=[[2,0,0],[3,0,0],[2,1,0]];
 const plane=sweptTriangleContact(flatA,flatB,[2,0,0]),miss=sweptTriangleContact(flatA,flatB,[0,2,0]);
 const globe=(x,y)=>sweepHullSphere(wing,from,to,b,1,mountToWorld([x,y,15],from,b,1),3);`);
 assert.ok(Math.abs(run('contact.distance')-10)<1e-7);assert.ok(run('V.dot(contact.normal,b[2])')<-.99);assert.equal(run('outside'),null);
 assert.ok(Math.abs(run('plane.time')-.5)<1e-8);assert.equal(run('miss'),null);
 assert.ok(Math.abs(run('globe(2,.55).distance')-12)<1e-7);
 assert.ok(Math.abs(run('globe(0,4).distance')-(15-Math.sqrt(8)))<1e-7);
 assert.ok(Math.abs(run('globe(0,-3).distance')-(15-Math.sqrt(8)))<1e-7);
 assert.equal(run('globe(12,0)'),null);
});

test('Go To plans a tangent before a large planet enters the old center range and avoids transit hardware',()=>{
 const run=game();run(`world=[];const navFix=add('beacon','Far fix',[0,0,5000],{r:1}),planet=add('planet','Large world',[0,0,1750],{r:1120,scale:1120});
 flight.pos=[0,0,0];flight.speed=500;const turn=autopilotObstacle(navFix,flight);
 const tangent=V.unit(V.sub(turn,flight.pos)),closest=V.len(V.sub(planet.pos,V.mul(tangent,V.dot(planet.pos,tangent))));
 planet.dead=true;const gate=add('gate','Crossing',[0,0,300],{r:80,scale:30,yaw:0,pitch:0,roll:0});
 flight.speed=90;const aperture=autopilotObstacle(navFix,flight);
 const blocked=Array.from({length:31},(_,i)=>i+42).find(x=>{flight.pos=[x,0,0];navFix.pos=[x,0,700];return transitFrameContact(gate,flight.pos,[0,0,1],700)});
 flight.pos=[blocked,0,0];navFix.pos=[blocked,0,700];const avoid=autopilotObstacle(navFix,flight);`);
 assert.ok(run('turn!==null&&closest>=planet.r'));assert.equal(run('aperture'),null);assert.ok(run('Number.isFinite(blocked)&&!!avoid'));
 run(`gate.dead=true;planet.dead=false;navFix.pos=[0,0,5000];flight.pos=[0,0,0];flight.vel=[0,0,500];flight.speed=500;flight.yaw=0;flight.pitch=0;flight.throttle=1;
  maneuver('goto',navFix);let clearance=Infinity;
  for(let i=0;i<1800&&flight.auto;i++){updateFlight(1/30);clearance=Math.min(clearance,dist(flight.pos,planet.pos)-planet.r);}`);
 assert.equal(run('flight.auto'),null);assert.ok(run('clearance')>10);assert.ok(run('dist(flight.pos,navFix.pos)')<80);
});

test('rocks sharing a geological template keep individual fractures and bedding after a return flight',()=>{
 const run=game(true);
 run(`p.system='New York';spawnLocal();const field=world.filter(e=>e.kind==='rock'),twins=field.filter(e=>e.model===field[0].model).slice(0,2);
 const [a,b]=twins,[ma,mb]=twins.map(asteroidMesh),v=asteroidVariant(a),base=asteroidTemplate(a),seed=a.geologySeed;`);
 assert.ok(run('twins.length===2&&a.geologySeed!==b.geologySeed&&asteroidTemplate(b)===base'));
 assert.ok(run('ma.p.some((x,i)=>Math.abs(x-mb.p[i])>.16)&&ma.c.some((x,i)=>Math.abs(x-mb.c[i])>.06)'));
 assert.ok(run(`Array.from({length:32},(_,j)=>j*39).every(i=>dist(cleavedRockPoint(base.p.slice(i,i+3),v),ma.p.slice(i,i+3))<1e-6&&Math.abs(V.len(ma.n.slice(i,i+3))-1)<1e-6)`));
 run("p=JSON.parse(JSON.stringify(p));p.system='California';spawnLocal();p.system='New York';spawnLocal(true);const after=world.find(e=>e.geologySeed===seed),recovered=asteroidMesh(after)");
 assert.ok(run('after!==a&&ma.p.every((x,i)=>x===recovered.p[i])&&ma.c.every((x,i)=>x===recovered.c[i])'));
});
test('asteroid shots and moving hulls follow the same rotating rock surface as the renderer',()=>{
 const run=game();run(`world=[];const rock=add('rock','Ice outcrop',[0,0,50],{model:4,ice:true,scale:20,r:30,yaw:.6,spin:.12});
 const ray=[0,0,1],from=[0,0,0],depth=()=>entityRayHit(from,ray,rock);
 const initialDepth=depth(),outerGap=entityRayHit([29,0,0],ray,rock);
 worldClock+=5;const later=depth(),reference=orientedMeshContact(asteroidMesh(rock),rock.pos,asteroidBasis(rock),20,from,ray).distance;
 flight.direction=V.basis();flight.vel=[0,0,200];flight.pos=[0,0,85];sweepFlightSolids(from,flight.pos);`);
 assert.equal(run('outerGap'),null);assert.ok(Math.abs(run('later-reference'))<1e-8);assert.ok(Math.abs(run('later-initialDepth'))>.01);
 assert.ok(run('flight.pos[2]>0&&flight.pos[2]<later'));assert.ok(run('asteroidMesh(rock)!==Models.rock(15,true)&&asteroidMesh(rock)===asteroidMesh(rock)'));
});

test('a moving fitted freighter strikes an idle pilot and clears the same pilot overhead',()=>{
 for(const height of [0,22]){
  const run=game();run(`world=[];flight.engineKill=true;flight.throttle=0;flight.pos=[0,0,0];p.shield=maxShield();
   const ferry=add('traffic','Ferry',[-35,${height},0],{model:7,scale:4.6,r:13,pace:95,yaw:Math.PI/2,vel:[95,0,0]});
   for(let i=0;i<100;i++)updateFlight(1/120);`);
  assert.equal(run('p.shield<maxShield()'),height===0);
  assert.equal(run('flight.pos[0]>40&&flight.vel[0]>40'),height===0);
 }
});

test('pilots can fly repeated loops in either direction without a camera flip at the poles',()=>{
 const run=game();run(`world=[add('waypoint','Far buoy',[0,0,20000])];spawnClock=1e7;`);
 for(const view of ['cockpit','chase'])for(const sign of [-1,1]){
  const result=run(`(()=>{flight=newFlight();flight.view='${view}';keys.clear();keys.add(${sign}===1?'ArrowUp':'ArrowDown');
   let previous=flight.direction,camera=chaseCam(1/120),arc=0,minDot=1,high=0,low=0;
   for(let i=0;i<3000&&arc<4*Math.PI;i++){updateFlight(1/120);const next=flight.direction,now=chaseCam(1/120);
    arc+=Math.atan2(V.len(V.cross(previous[2],next[2])),V.dot(previous[2],next[2]));
    minDot=Math.min(minDot,...now.basis.map((axis,k)=>V.dot(axis,camera.basis[k])));
    high=Math.max(high,next[2][1]);low=Math.min(low,next[2][1]);previous=next;camera=now;
   }return {arc,minDot,high,low,forward:previous[2][2]};})()`);
  assert.ok(result.arc>=4*Math.PI&&result.minDot>.995&&result.high>.999&&result.low<-.999&&result.forward>.999);
 }
});

test('Go To takes the short arc across either pole and keeps the cockpit upright relative to its own deck',()=>{
 for(const sign of [-1,1]){
  const run=game(),result=run(`(()=>{
   const sign=${sign};world=[];const origin=flight.pos.slice();
   flight.vel=[0,0,0];flight.pitch=sign*Math.PI*85/180;flight.yaw=0;flight.roll=flight.controlBank=0;
   flight.direction=V.basis(0,flight.pitch);const right=flight.direction[0];
   const goal=add('waypoint','Polar fix',V.add(origin,V.mul(V.basis(Math.PI,flight.pitch)[2],3000)),{r:0});
   flight.auto=goal.id;flight.autoMode='goto';let length=0,minimumRight=1;
   for(let i=0;i<120;i++){
    const before=flight.direction;updateFlight(1/120);
    length+=Math.atan2(V.len(V.cross(before[2],flight.direction[2])),V.dot(before[2],flight.direction[2]));
    minimumRight=Math.min(minimumRight,V.dot(right,flight.direction[0]));
   }
   return [length,minimumRight,V.dot(flight.direction[2],V.unit(V.sub(goal.pos,flight.pos))),flight.direction[2][2]];
  })()`);
  assert.ok(result[0]>.12&&result[0]<.20&&result[1]>.999&&result[2]>.999&&result[3]<0);
 }
});

test('an inverted pilot reloads with the same orientation and can yaw at the zenith',()=>{
 const run=game(true);run(`flight.yaw=.37;flight.pitch=Math.PI/2;flight.roll=Math.PI;flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  const right=flight.direction[0],nose=flight.direction[2];steerPilot(flight,.15,0,-.1,1/60);
  const before=flight.direction;let stored;localStorage.setItem=(k,v)=>{if(k===slotKey('free'))stored=v};save();
  localStorage.getItem=k=>k===slotKey('free')?stored:null;startPilot('free');`);
 assert.ok(run('V.dot(before[2],right)>.14&&V.dot(before[2],nose)>.98'));
 assert.ok(run('before.every((axis,k)=>V.dot(axis,flight.direction[k])>.999999)'));
});

test('the Leeds gate releases outside the Waterloo lane hardware with steering and throttle available',()=>{
 const run=game();run(`p.system='Leeds';spawnLocal();enterFlight();const gate=world.find(e=>e.kind==='gate'&&e.destination==='New London');
  flight.pos=builtGatePoint(gate,builtGateDockMount);flight.mouseFlight=true;keys.add('KeyW');
  maneuver('dock',gate);while(transit)updateTransit(.05);const stopped=flight.speed===0&&flight.throttle===0;
  const release=flight.pos.slice(),axis=flight.direction[2];mouse.inside=false;
  for(let i=0;i<360;i++)updateFlight(1/120);`);
 assert.ok(run("p.system==='New London'&&!transit&&stopped&&flight.mouseFlight&&keys.has('KeyW')"));
 assert.ok(run('flight.speed>70&&V.dot(V.sub(flight.pos,release),axis)>125&&flight.lastHit<0'));
});

test('system gate and jump hole release corridors clear nearby planets, stations, rocks and lane hardware',()=>{
 const run=game();
 assert.deepEqual(JSON.parse(run(`JSON.stringify((()=>{
  let count=0;const blocked=[];
  for(const system of systems){p.system=system.name;spawnLocal();
   for(const gate of world.filter(e=>e.kind==='gate'||e.kind==='hole')){
    const inward=V.unit(V.mul(gate.pos,-1)),axis=gate.kind==='gate'?gateTravelAxis(gate,inward,inward):inward;
    const from=portalReleasePosition(gate,axis),to=V.add(from,V.mul(axis,180));count++;
    for(const e of world)if(e!==gate&&['gate','lane','station','rock','planet'].includes(e.kind)){
     const radius=hasFixedBerth(e)?berthBodyRadius(e):e.kind==='rock'?e.scale*1.4:e.r;
     if(segmentGap(from,to,e.pos)<radius+10)blocked.push(system.name+' / '+e.name);
    }
   }
  }
  return {surveyed:count>200,blocked};
 })())`)),{surveyed:true,blocked:[]});
});

test('Go To approaches the station berth and planetary ring from the far side',()=>{
 for(const kind of ['station','planet']){
  const run=game();run(`const port=world.find(e=>e.kind==='${kind}'),frame=berthFrame(port);
   world=[port];spawnClock=1e6;flight.pos=V.sub(port.pos,V.mul(frame.axis,frame.body+1700));
   const deadline=120+Math.PI*port.r/565;
   maneuver('goto',port);for(let seconds=0;seconds<deadline&&flight.auto;seconds+=.05)updateFlight(.05);
   const gap=dist(flight.pos,frame.exit);maneuver('dock',port);`);
  assert.ok(run("gap<25&&flight.lastHit<0&&mode==='approach'&&flight.sequence.port===port"));
 }
});

test('courier trials retain their long turning legs and timer across reload and retry',()=>{
 const run=game(true);run(`p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Courier circuit',
  system:p.system,steps:[{kind:'race',count:8,system:p.system},{kind:'dock',targetName:world[0].name,system:p.system}]}};
  buildStage(false);const c=p.mission.courierCourse,layout=JSON.stringify(c.gates);
  const gaps=c.gates.slice(1).map((e,i)=>dist(e.pos,c.gates[i].pos));
  const g=world.find(e=>e.courierGate),axis=V.basis(g.yaw,g.pitch)[2];const before=V.sub(g.pos,V.mul(axis,60)),after=V.add(g.pos,V.mul(axis,60));
  flight.pos=after.slice();updateLocalWorld(.1,before);updateLocalWorld(2);
  const remaining=c.remaining;flight.pos=[500,700,900];buildStage(false);`);
 assert.ok(run('gaps.length===7&&Math.min(...gaps)>=830&&Math.max(...gaps)>1300&&dist(c.gates[0].pos,c.gates[7].pos)>4000'));
 assert.ok(run('p.mission.n===1&&ringTime===remaining&&remaining<c.limit'));
 assert.ok(run('!passedCourierGate(g,after,before)&&!passedCourierGate(g,V.add(before,[0,150,0]),V.add(after,[0,150,0]))'));
 run(`let stored;localStorage.setItem=(k,v)=>{if(k===slotKey('free'))stored=v};save();localStorage.getItem=k=>k===slotKey('free')?stored:null;
  startPilot('free');`);
 assert.ok(run('p.mission.n===1&&JSON.stringify(p.mission.courierCourse.gates)===layout&&Math.abs(ringTime-remaining)<.001'));
 run('ringTime=.1;updateLocalWorld(.2);updateLocalWorld(10)');
 assert.ok(run('p.mission.n===0&&JSON.stringify(p.mission.courierCourse.gates)===layout&&ringTime===c.limit'));
});

test('Go To yields to crossing traffic then reaches the selected waypoint',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,-190];flight.vel=[0,0,90];flight.speed=90;
  const ferry=add('traffic','Slate ferry',[-85,0,0],{model:7,scale:4.6,r:13,pace:43,yaw:Math.PI/2,vel:[43,0,0]});
  const fix=add('waypoint','Watch buoy',[0,0,420],{r:1});maneuver('goto',fix);
  let held=0,gap=Infinity,named=false;for(let i=0;i<1800&&flight.auto;i++){
   updateFlight(1/120);gap=Math.min(gap,dist(ferry.pos,flight.pos));
   if(flight.trafficHold===ferry.id){held++;named ||= flightDriveStatus().includes(ferry.name)&&pilotHoldCaption()?.full==='YIELDING · Slate ferry';}
  }`);
 assert.ok(run('held>100&&named&&gap>40&&flight.lastHit<0'));
 assert.ok(run('!flight.auto&&!flight.trafficHold&&dist(flight.pos,fix.pos)<85'));
 assert.equal(run('pilotHoldCaption()'),undefined);
});

test('Go To passes an oncoming routed freighter and returns to its original heading',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,-240];flight.vel=[0,0,85];flight.speed=85;
  const south=add('station','South landing',[0,0,-1100],{r:40});add('station','Outward',[1300,0,900],{r:35});
  const ferry=add('traffic','Southbound',[0,0,160],{model:7,r:13,scale:4.6,yaw:Math.PI,vel:[0,0,-80],routeDestination:south.id});
  const fix=add('waypoint','North buoy',[0,0,520],{r:1});maneuver('goto',fix);
  let gap=Infinity,detour=0;for(let i=0;i<2000&&flight.auto;i++){
   updateFlight(1/120);gap=Math.min(gap,dist(ferry.pos,flight.pos));detour=Math.max(detour,Math.abs(flight.pos[0]));
  }`);
 assert.ok(run('flight.lastHit<0&&gap>30&&detour>20&&!flight.auto&&dist(fix.pos,flight.pos)<85'));
});

test('two mobile ships share a swept impact even when they cross in one step',()=>{
 const run=game();run(`world=[];flight.pos=[1000,0,0];
  const left=add('traffic','Eastbound',[18,0,0],{model:0,yaw:Math.PI/2,scale:2,vel:[90,0,0]});
  const right=add('traffic','Westbound',[-18,0,0],{model:0,yaw:-Math.PI/2,scale:2,vel:[-90,0,0]});
  resolveMovingTraffic([[right,[18,0,0]],[left,[-18,0,0]]],null,.4);`);
 assert.ok(run('left.pos[0]<right.pos[0]&&left.vel[0]<90&&right.vel[0]>-90'));
 assert.ok(run('V.len(V.add(left.vel,right.vel))<1e-7'));
});

test('pilots starting embedded can separate without being caught by interior faces',()=>{
 const run=game();run(`world=[];flight.pos=[1000,0,0];
  const a=add('traffic','Returning escort',[-.2,0,0],{model:5,scale:3,r:7});
  const b=add('traffic','Wing pilot',[.2,0,0],{model:5,scale:3,r:7});
  a.trafficContact={id:b.id,normal:[-1,0,0]};b.trafficContact={id:a.id,normal:[1,0,0]};
  let previous=0,opening=true;for(let i=0;i<48;i++){
   updateLocalWorld(1/60);const gap=dist(a.pos,b.pos);opening &&= gap>=previous-.0001;previous=gap;
  }`);
 assert.ok(run('opening&&previous>20'));
});

test('routed freighters resolve a crossing with one yielding and both continuing',()=>{
 const run=game();run(`world=[];flight.pos=[0,1500,0];
  const east=add('station','East pier',[900,0,0],{r:35}),north=add('station','North pier',[0,0,900],{r:35});
  const a=add('traffic','Alder',[-150,0,0],{model:7,r:13,scale:4.6,yaw:Math.PI/2,vel:[75,0,0],routeDestination:east.id});
  const b=add('traffic','Birch',[0,0,-150],{model:7,r:13,scale:4.6,yaw:0,vel:[0,0,75],routeDestination:north.id});
  let gap=Infinity,holds=0,both=false;for(let i=0;i<540;i++){
   updateLocalWorld(1/60);if(b.trafficHold===a.id)holds++;both ||= !!(a.trafficHold&&b.trafficHold);
   gap=Math.min(gap,dist(a.pos,b.pos));
  }`);
 assert.ok(run('holds>10&&!both&&gap>30'));
 assert.ok(run('a.pos[0]>100&&b.pos[2]>100'));
});

test('contact warmup yields between meshes and abandons a previous flight',()=>{
 const run=game();run(`const idle=[];globalThis.requestIdleCallback=fn=>idle.push(fn);
  p.system='Honshu';spawnLocal();const stale=idle.shift();spawnLocal();
  const ready={didTimeout:false,timeRemaining:()=>10},busy={didTimeout:false,timeRemaining:()=>0};
  stale(ready);const afterStale=idle.length;
  idle.shift()(busy);const before=meshContactTrees.has(Landmarks.yardHoist());
  let turns=0;while(idle.length&&turns++<40)idle.shift()(ready);`);
 assert.equal(run('afterStale'),1);assert.equal(run('before'),false);
 assert.ok(run('turns>3&&turns<40&&idle.length===0&&meshContactTrees.has(Landmarks.yardHoist())&&meshContactTrees.has(shipMesh(ship().model))'));
});

test('the Waylark launcher catches a crane cable on a pass where its hull clears',()=>{
 const run=game();run(`p.system='Honshu';spawnLocal();enterFlight();
  const yard=laneRoutePort('Yukawa Shipyard');world=[yard];flight.direction=V.basis(0,1.55,0);
  const rot=V.basis(yard.yaw,yard.pitch,yard.roll),cable=mountToWorld([4.7604,1.57,2.506],yardWorksCenter(yard,rot),rot,yard.scale);
  // Stop 43 cm earlier along the cable pass to clear the broader wing.
  const from=V.add(cable,[1,-3.5,-10.8]),end=V.add(from,[0,0,10]);flight.pos=from;flight.speed=90;
  const avoid=autopilotObstacle({pos:end},flight),sight=berthSurface(yard,from,[0,0,1],10);flight.pos=end;
  const contact=(part,anchor,axes,size)=>berthBodyContact(yard,(fixed,pos,basis,scale)=>
   sweepHullMesh(part,V.sub(anchor,[0,0,10]),anchor,axes,size,fixed,pos,basis,scale));
  const hull=contact(shipMesh(ship().model),end,flight.direction,pilotHullScale);
  const rack=missileRackFrame(),launcher=contact(rack.model(),rack.pos,rack.basis,.36);
  const oldEnd=V.add(cable,[1,-3.5,-.37]),shift=V.sub(oldEnd,end);
  const oldHull=contact(shipMesh(ship().model),oldEnd,flight.direction,pilotHullScale);
  const oldLauncher=contact(rack.model(),V.add(rack.pos,shift),rack.basis,.36);
  const fitted=berthBodyContact(yard,fittedPilotSweep(from,end).mesh);
  flight.vel=[0,0,120];const shield=p.shield;sweepFlightSolids(from,end);
  const stop=dist(from,flight.pos),damaged=p.shield<shield;
  const sparks=debris.filter(q=>q.streak),nearCable=sparks.every(q=>Math.hypot(q.pos[0]-cable[0],q.pos[2]-cable[2])<1.7);
  flight.pos=V.add(end,[6,0,0]);const clear=flight.pos.slice();sweepFlightSolids(V.add(from,[6,0,0]),clear);`);
 assert.ok(run('oldLauncher.distance>8&&oldLauncher.distance<oldHull.distance&&oldHull.distance<10'));
 assert.equal(run('hull'),null);assert.equal(run('sight'),null);assert.ok(run('!!avoid'));assert.ok(run('launcher.distance>8&&launcher.distance<10'));
 assert.ok(run("fitted.fitting==='Launcher'&&stop<=fitted.distance&&stop>fitted.distance-.6&&damaged"));
 assert.ok(run('dist(clear,flight.pos)<.0001&&sparks.length>0&&nearCable'));
 // Bank around the direction of travel so the wing clears the cable while
 // the straight muzzle still just grazes it. Keep the same pass for slew.
 run(`flight.direction=V.basis(0,0,.9);flight.pos=[0,0,0];flight.mountAim={0:{axis:[0,0,1]}};
  const muzzle=playerMountPose(0,false,U.guns[0]).muzzle;
  const gunStart=V.sub(V.add(cable,[.07,.25,-9.7]),muzzle);flight.pos=V.add(gunStart,[0,0,9.57]);
  const graze=()=>berthBodyContact(yard,fittedPilotSweep(gunStart,flight.pos).mesh);
  flight.mountAim={0:{axis:[0,0,1]}};const barrel=graze();
  flight.mountAim[0].axis=V.unit([.7,0,.714]);const slewed=graze();`);
 assert.equal(run('barrel.fitting'),'Gun 1');assert.equal(run('slewed'),null);
});

test('weapon fire and a fitted ship distinguish Amber Rest slip crossbars from open bays',()=>{
 const run=game();run(`world=[];const frame=add('kesselFrame','Fitting slip 1',[0,0,0],{size:[12,18,205],r:105});
  const down=[0,-1,0],ray=z=>entityRayHit([0,30,z],down,frame);
  const metal=ray(0),opening=ray(5.22);const pass=(z,roll=0)=>{
   const start=[.1,30,z],end=[.1,-30,z];flight.pos=end;flight.direction=V.basis(0,0,roll);flight.vel=V.mul(down,110);
   sweepFlightSolids(start,end);return dist(start,flight.pos);
  };
  // The inner edge of the right rail is at x=3.6. At x=.1 the Waylark
  // wingtip reaches x=3.74 at .4 rad of bank and x=3.58 at .5 rad.
  const stopped=pass(0),level=pass(5.22),shallow=pass(5.22,.4),through=pass(5.22,.5);
  const far=add('kesselFrame','Far crossbar',[0,-15,0],{size:[12,18,205],r:105});
  world=[far,frame];const reversed=pass(0);`);
 assert.ok(run('metal>20&&metal<23&&opening===null'));assert.ok(run('stopped<metal&&level<60&&Math.abs(through-60)<.0001'));
 assert.ok(run('level<shallow&&shallow<60'));
 assert.ok(run('Math.abs(reversed-stopped)<.0001'));
});

test('Quiet Landing cranes, boarding car and retracting bridge share flight and weapon collision surfaces',()=>{
 const run=game();run(`p.system='Honshu';spawnLocal();enterFlight();const yard=laneRoutePort('Yukawa Shipyard');world=[yard];
  const rot=V.basis(yard.yaw,yard.pitch,yard.roll),local=(x,y,z)=>mountToWorld([x,y,z],yardWorksCenter(yard,rot),rot,yard.scale),down=V.mul(rot[1],-1);
  const depth=(x,z)=>entityRayHit(local(x,3.2,z),down,yard);
  const crane=depth(4.66,2.6),gap=depth(3,1.25),bridge=depth(2.505,.28);
  p.mission={expeditionState:{leg:'yardRaid',phase:'board',age:6.5}};const cabin=depth(2.505,.28);
  p.mission=null;p.heronSecured=true;const retracted=depth(2.505,.28);
  const cross=x=>{const start=local(x,3.2,x===3?1.25:2.6),end=V.add(start,V.mul(down,220));
   flight.pos=start;flight.speed=90;const avoid=autopilotObstacle({pos:end},flight);
   flight.direction=rot;flight.vel=V.mul(down,200);flight.pos=end;sweepFlightSolids(start,flight.pos);
   return {avoid:!!avoid,travel:dist(start,flight.pos)};};
  const metal=cross(4.66),clear=cross(3);`);
 assert.ok(run('crane>0&&gap===null&&cabin<bridge&&bridge>0&&retracted===null'));
 assert.ok(run('metal.avoid&&metal.travel<crane&&!clear.avoid&&Math.abs(clear.travel-220)<.001'));
 run(`const mark=add('waypoint','Opposite side of crane',local(4.65,-4,2.6),{r:1});
  flight=newFlight();flight.pos=local(4.65,3.8,2.6);flight.pitch=-1.49;flight.direction=V.basis(0,flight.pitch);
  let impacts=0;const resolve=resolveHullImpact;resolveHullImpact=(...args)=>{impacts++;resolve(...args)};
  maneuver('goto',mark);for(let i=0;i<1800&&flight.auto;i++)updateFlight(1/30);`);
 assert.ok(run('!flight.auto&&impacts===0&&dist(flight.pos,mark.pos)<80'));
});

test('Go To clears the visitor side of the cranes on its way to the outer siding',()=>{
 const run=game();
 run(`p.system='Honshu';p.ship=U.ships.findIndex(h=>h.weaponClass===5&&h.mounts>=3);spawnLocal();enterFlight();
  const yard=laneRoutePort('Yukawa Shipyard'),center=yardWorksCenter(yard,V.basis(yard.yaw,yard.pitch,yard.roll));
  world=[yard];flight.pos=V.add(center,[-29,-4,53]);flight.yaw=.65;flight.pitch=.4;
  flight.direction=V.basis(flight.yaw,flight.pitch);flight.throttle=0;
  const mark=add('waypoint','Outer siding',V.add(center,[1300,40,-1400]),{r:6});
  maneuver('goto',mark);for(let i=0;i<800&&flight.auto;i++)updateFlight(.05);`);
 assert.ok(run('!flight.auto&&dist(flight.pos,mark.pos)<80'));
});

test('a freighter starting between the cranes clears the gantry before its visitor approach',()=>{
 const run=game();run(`p.system='Honshu';p.ship=U.ships.findIndex(s=>s.name==='Bale');spawnLocal();
  const yard=laneRoutePort('Yukawa Shipyard'),rot=V.basis(yard.yaw,yard.pitch,yard.roll);
  for(const point of [[1.837,1.098,.581],[2.931,.857,-1.286]]){
   const craft={pos:mountToWorld(point,yardWorksCenter(yard,rot),rot,yard.scale),vel:[0,0,0],yaw:0,pitch:0,roll:0};
   const route=dockingRoute(yard,craft);if(!route?.escape)throw Error('Missing escape from '+point);
   const legEnd=route.brake+route.hold+route.escape.duration;
   if(dist(dockingRoutePose(route,legEnd).pos,route.escape.end)>.001)throw Error('Discontinuous escape');
   let prev=craft.pos;
   for(let i=1;i<=80;i++){
    const t=route.duration*i/80,next=dockingRoutePose(route,t).pos,att=dockingAttitude(route,t,0,0,0);
    const hit=berthBodyContact(yard,(mesh,pos,basis,size)=>sweepHullMesh(shipMesh(ship().model),prev,next,att.basis,pilotHullScale,mesh,pos,basis,size));
    if(hit)throw Error('Hit gantry from '+point+' at '+t);prev=next;
   }
   if(dist(prev,route.frame.inside)>.001)throw Error('Missed visitor berth');
  }`);
});

test('campaign berths clear the equipped Bale, open their pressure shutters and retain deck roll on departure',()=>{
 for(const [name,scale,r,flag] of [['Battleship Night Ferry',43,88,'carrier'],['Battleship Wager',32,104,'wagerShip'],['Bellwether Mine',90,98,'bellStation'],['Willard Research Station',43,46,'special'],['Prison Station Mitchell',37,118,'prisonWard'],['Battleship Platte',74,162,'carrier'],['Yukawa Shipyard',45,277,'yardGantry']]){
  const model=['Battleship Platte','Battleship Wager'].includes(name)?36:37;
  const portData={scale,r,model,yaw:.62,pitch:.15,roll:-.28,carrier:flag==='wagerShip'||flag==='carrier',[flag]:true};
  const run=game();const result=run(`(()=>{
   p.ship=U.ships.findIndex(h=>h.model===45);
   const port=add('station',${JSON.stringify(name)},[400,64,-32],${JSON.stringify(portData)});
   const b=berthFrame(port),inward=V.mul(b.axis,-1),origin=mountToWorld([0,0,18],b.mouth,b.basis,1);
   const ray=()=>berthSurface(port,origin,inward,200)?.distance;
   const closed=ray(),saved=renderer.mesh,models=new Map(),parts=[];
   // Record the same hardware geometry and orientations used by the flight renderer.
   renderer.mesh=(key,make,pos,scale,basis)=>{if(!models.has(key))models.set(key,typeof make==='function'?make():make);parts.push([models.get(key),pos,scale,basis]);};
   const contacts=[];
   for(const off of [[0,0,1],[0,0,-1],[.7,.7,-.2]]){
    const outward=V.unit(mountToWorld(off,[0,0,0],b.basis,1)),at=V.add(port.pos,V.mul(outward,b.body+65));
    const craft={pos:at,vel:V.mul(outward,-26),yaw:.22,pitch:.12,roll:.25};
    const route=dockingRoute(port,craft),start=worldClock;reserveShutters(port,route.duration);
    let prev=at;
    for(let i=1;i<=72;i++){
     const t=i*route.duration/72;worldClock=start+t;
     const next=dockingRoutePose(route,t).pos,att=dockingAttitude(route,t,craft.yaw,craft.pitch,craft.roll);
     const delta=V.sub(next,prev);parts.length=0;
     parts.push([shipMesh(ship().model),next,pilotHullScale,att.basis]);
     renderPlayerEquipment({...flight,pos:next,direction:att.basis});
     for(const [mesh,point,scale,basis] of parts){
      const against=(obstacle,base,orientation,size)=>sweepHullMesh(mesh,V.sub(point,delta),point,basis,scale,obstacle,base,orientation,size);
      if(berthBodyContact(port,against)||(b.mesh&&against(b.mesh(),b.mouth,b.basis,b.scale))||shutterContact(port,b,against)){
       contacts.push({off,i});break;
      }
     }
     prev=next;
    }
    worldClock+=4;
   }
   renderer.mesh=saved;reserveShutters(port,8);worldClock+=shutterTravelTime/2;const half=shutterOpening(port);worldClock+=shutterTravelTime/2;
   const open=ray();worldClock+=10;const closedAgain=ray();stationTransition('launch',port,()=>{});
   const seq=flight.sequence;approachPose(seq,.1/seq.duration);const held=dist(flight.pos,b.inside);
   approachPose(seq,1);return {contacts,closed,open,closedAgain,half,held,align:V.dot(flight.direction[1],b.basis[1]),exit:dist(flight.pos,b.exit),equipment:models.size};
  })()`);
  assert.deepEqual(Array.from(result.contacts),[],name+' approach clearance');assert.ok(result.open>result.closed+4);
  assert.ok(Math.abs(result.closedAgain-result.closed)<1e-7);assert.ok(Math.abs(result.half-.5)<1e-7);
  assert.ok(result.held<1e-8&&result.exit<1e-8&&result.align>.9999&&result.equipment>=4);
 }
});

test('an active formation seat still yields a collision warning when its pilot drifts across the bow',()=>{
 const run=game();
 run(`flight.pos=[0,0,0];flight.vel=[0,0,100];
 const wingmate={pos:[35,0,35],vel:[-100,0,0],r:6,slotLeader:'pilot',slotTime:simTime};
 const risk=()=>trafficConflict(wingmate,flight,[0,0,1],100,600);`);
 assert.ok(run('risk()'));
 run("wingmate.vel=[0,0,100];wingmate.pos=[0,0,45]");
 assert.equal(run('risk()'),null);
 run("wingmate.slotTime-=1;wingmate.vel=[0,0,0]");
 assert.ok(run('risk()'));
});

test('the canopy covers every corner during a bank and an instrument lean',()=>{
 const run=game();
 run(`flight.view='cockpit';flight.consolePage='Nav';
 for(const [i,hull] of U.ships.entries()){
  p.ship=i;const fit=cockpitFit(hull);
  Art.images.set(fit.path,{complete:true,naturalWidth:1672});
  for(const [w,h] of [[390,844],[360,740],[740,360],[1024,768],[1440,900],[2560,1080]]){
   for(const bank of [-1,0,1])for(const lean of [0,.5,1]){
    flight.controlBank=bank;flight.consoleLean=lean;flight.consoleFrame=0;
    const f=pilotPlateFrame(w,h),c=Math.cos(f.roll),s=Math.sin(f.roll);
    for(const x of [-w/2,w/2])for(const y of [-h/2,h/2]){
     const u=x*c+y*s-f.left,v=y*c-x*s-f.top;
     if(u<.99||v<.99||u>f.width-.99||v>f.height-.99)throw Error(hull.name+' sky gap at '+w+' by '+h);
    }
   }
  }
 }`);
});

test('the first dark ignition frame hides old projector ink without allocating new layers',()=>{
 const run=game();
 run(`renderer.canvas.width=800;flight.projectorLaunchAt=simTime;
  projectorLayer={hidden:false};projectorSample={};projectorField=projectorFringe=null;
  drawCockpitProjector(800,500,{});`);
 assert.ok(run('projectorLayer.hidden&&!projectorSample&&!projectorField&&!projectorFringe'));
});

test('the whole active sight frame is deferred until the projector is in front of the hull',()=>{
 const r=game();
 r(`p.projectorIntegrity=1;flight.view='cockpit';simTime=100;
  const glassLayer={width:800,height:500},inkFrame={aft:false};
  const copies=[];canopyProjection={layer:glassLayer,ink:{save(){},restore(){},fillRect(){}},mask:null};
  pen.drawImage=()=>{throw Error('HUD behind the seat')};
  exposeWindshield(800,500,inkFrame,1);
  compositeFlightInk({save(){},restore(){},globalCompositeOperation:'destination-in',drawImage(...args){if(this.globalCompositeOperation!=='source-over')throw Error('Masked sight');copies.push(args)}},inkFrame.hudLayer,800,500);`);
 assert.ok(r("copies.length===2&&copies.every(row=>row[0]===glassLayer)&&copies[1].slice(1).join()==='0,0,800,500'"));
});
