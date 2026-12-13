import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Copperfield uses its own camera cut, full descent, gear deployment and shutdown',()=>{
 const {run}=game();
 run("p.system='Stuttgart';p.port=null;spawnLocal()");
 assert.equal(run("hasCopperfieldLanding(laneRoutePort('Stuttgart'))"),true);
 assert.equal(run("hasCopperfieldLanding(laneRoutePort('Baden-Baden'))"),true);
 assert.equal(run("hasCopperfieldLanding({name:'Stuttgart',kind:'planet'})"),false);
 assert.equal(run('copperfieldLandingPose(6.2).wide'),true);
 assert.equal(run('copperfieldLandingPose(6.201).wide'),false);
 for(const t of [0,4.9,6.687])assert.equal(run(`copperfieldLandingPose(${t}).wash`),0);
 assert.ok(run('copperfieldLandingPose(8.21).wash>.99 && copperfieldLandingPose(8.21).gear===1'));
 assert.ok(run('copperfieldLandingPose(0).offset[1]>80&&copperfieldLandingPose(5).offset[1]===45'));
 assert.ok(run('Array.from({length:157},(_,i)=>copperfieldLandingPose(i/10).offset[1]).every((y,i,a)=>i===0||y<=a[i-1]+1e-9)'));
 assert.ok(run('copperfieldLandingPose(14.242).offset.every(v=>!v)&&copperfieldLandingPose(14.242).drive===0&&copperfieldLandingPose(14.242).turn===1'));
});

test('a saved surface clearance keeps the active shot and the harbor clock through touchdown or skip',()=>{
 const storage=new Map(),first=game({storage});
 first.run(`p=newPilot('free');p.system='Stuttgart';p.port=null;spawnLocal();enterFlight();
 const port=laneRoutePort('Stuttgart');stationTransition('dock',port,()=>dockAt(port));
 const sequence=flight.sequence;sequence.t=sequence.duration;sequence.surfaceAge=8.27;
 p.quayClock=67.2;save()`);
 for(const skip of [false,true]){
  const {run}=game({storage:new Map(storage),startFree:false});
  run(`mountViewer=()=>{};startPilot('free')`);
  assert.equal(run('flight.sequence.surfaceAge'),8.27);
  assert.equal(run('dockVista.elapsed'),67.2);
  run(skip?'finishApproach()':'approachFrame(50)');
  assert.equal(run('mode'),'station');
  assert.equal(run('p.port'),'Stuttgart');
  assert.ok(run('Math.abs(p.quayClock-(67.2+15.656-8.27))<1e-8'));
  assert.equal(run('flight.sequence'),null);
 }
});

test('the surface departure lifts to the authored hover marker, withdraws the gear and accelerates down the outbound spline',()=>{
 const {run}=game();
 run('const outPose=copperfieldLaunchPose');
 assert.ok(run('outPose(0).offset.every(v=>!v)&&outPose(0).gear===1&&outPose(0).drive===0'));
 assert.deepEqual(JSON.parse(run('JSON.stringify(outPose(2).offset)')),[2.41872,39.17109,13.2384]);
 assert.ok(run('outPose(3.1).gear===0&&outPose(3.65).drive>.89&&outPose(6.125).wash===0'));
 assert.ok(run('outPose(9.25).offset[2]>215&&outPose(9.25).offset[1]>78'));
});

test('launch Continue remembers the same surface shot, orbit opens the selected shutter and the projector runs in the cockpit',()=>{
 const storage=new Map(),first=game({storage});
 first.run(`mountViewer=()=>{};p.system=p.port='Stuttgart';spawnLocal();stationPage('concourse');launch();
 for(let i=0;i<1500&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.04);
 approachFrame(3.19);save()`);
 for(const skip of [false,true]){
  const {run}=game({storage:new Map(storage),startFree:false});
  run("mountViewer=()=>{};startPilot('free')");
  assert.equal(run('flight.sequence.kind'),'launch');
  assert.equal(run('flight.sequence.surfaceAge'),3.19);
  assert.ok(run("flight.view==='cockpit'&&Math.abs(simTime-flight.projectorLaunchAt-3.19)<.001&&projectorIgnition().labels>0&&projectorIgnition().wires===0"));
  run('const powerOn=flight.projectorLaunchAt');
  const slot=run('p.planetRingBay');
  run(skip?'finishApproach()':'approachFrame(9.25-3.19)');
  assert.equal(run('flight.sequence.surfaceAge'),undefined);
  assert.equal(run('flight.sequence.t'),0);
  assert.equal(run('p.planetRingBay'),slot);
  assert.ok(run('flight.projectorLaunchAt===powerOn && flight.sequence.port.planetRingCycles[planetRingSlot(flight.sequence.port)]'));
  if(skip)assert.ok(run('flight.sequence.launchDelay>0&&flight.speed===0'));
  else assert.ok(run('flight.sequence.launchDelay===0&&flight.speed>35'));
  run('finishApproach()');
  assert.equal(run('p.port'),null);
  assert.equal(run('mode'),'flight');
  assert.ok(run("dist(flight.pos,berthFrame(laneRoutePort('Stuttgart')).exit)<.001"));
 }
});

for(const name of ['Stuttgart','Baden-Baden'])test(name+' keeps the flight deck running through the climb and an orbital save',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p.system='Stuttgart';p.port='${name}';spawnLocal();stationPage('concourse');launch();
 for(let i=0;i<1500&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.04);
 const power=flight.projectorLaunchAt,s=flight.sequence;
 const tracks=[];
 for(let i=0;i<10;i++){
  approachFrame(surfacePadDuration(s)*.095);
  tracks.push([s.surfaceAge,flight.speed,dockVista.camera.surfaceTilt,copperfieldSurfaceCover(s),flight.projectorLaunchAt,flight.view]);
 }`);
 assert.ok(run("tracks.every(([age,speed,tilt,cover,initial,view])=>age>0&&speed>=0&&tilt>=0&&tilt<=1&&!cover&&initial===power&&view==='cockpit')"));
 assert.ok(run("tracks[0][2]>tracks[8][2]&&tracks.some(row=>row[1]>1)&&sensorReadout().includes('Orbital lock')"));
 run(`approachFrame(surfacePadDuration(s)-s.surfaceAge);
 const entry=flight.speed;
 approachFrame(.7);
 const elapsed=simTime-power,legSpeed=flight.speed,point=flight.pos.slice();save();startPilot("free")`);
 assert.ok(run('s.launchDelay===0&&entry===s.ringEntrySpeed&&legSpeed>35&&legSpeed<entry'));
 assert.ok(run('dist(point,flight.pos)<.001&&shutterOpening(flight.sequence.port)===1'));
 assert.ok(run(`Array.from({length:61},(_,i)=>{
  approachPose(flight.sequence,i/60);
  return [dist(flight.pos,s.start),V.dot(flight.vel,flight.direction[2])];
 }).every(([d,v],i,all)=>v>=34.999&&(!i||d>all[i-1][0]&&v<=all[i-1][1]))&&dist(flight.pos,s.end)<.001`));
 assert.ok(run("flight.sequence.surfaceAge==null&&flight.view==='cockpit'&&Math.abs(simTime-flight.projectorLaunchAt-elapsed)<1e-5&&projectorIgnition()===null"));
});

test('near lights fall faster than the breakwater and disappear below the sill before overflight',()=>{
 const {run}=game();
 run(`function rangeLights(resort,t){
  return berthLightStations(resort,resort?emberPadPose(true,t):copperfieldLaunchPose(t));
 }`);
 for(const resort of [true,false]){
  const at=t=>run('rangeLights('+resort+','+t+')');
  const initial=at(0),raised=at(.5);
  assert.equal(initial.length,5);
  const rise=(group,row)=>{
   const [,y,z]=group.find(s=>s.row===row).pos;
   return y/z;
  };
  const drift=row=>rise(initial,row)-rise(raised,row);
  assert.ok(drift(0)>drift(2)&&drift(2)>0);
  assert.equal(initial[4].side,resort?1:-1);
  assert.ok(run(`Array.from({length:450},(_,i)=>rangeLights(${resort},i/30)).every((row,i,frames)=>
   row.every(s=>s.pos[2]>3)&&(!i||frames[i-1].length>=row.length))`));
  assert.equal(at(6).length,0);
 }
});

test('the breakwater lens rotates on its spindle and both pairs flash in sequence',()=>{
 const {run}=game();
 run(`function lightsAt(t){
  const lamps=[];
  const fake={mesh(key,build,pos,scale,basis){
   const mesh=build();if(!mesh.p.length||!mesh.p.every(Number.isFinite))throw Error(key);
   lamps.push({key,pos,forward:basis[2]});
  }};
  drawBerthLights(fake,{elapsed:t,camera:{basis:V.basis(),eye:[0,0,0]},port:{name:'Stuttgart'}},{pose:copperfieldLaunchPose(0)});
  return lamps;
 }
 const early=lightsAt(.15),later=lightsAt(.48),glass=a=>a.find(x=>x.key.endsWith('rotor'));
 const flashes=a=>a.filter(x=>x.key.endsWith('flash')).map(x=>x.pos[2]);`);
 assert.ok(run("flashes(early).join()==='25,25'&&flashes(later).join()==='49,49'"));
 assert.ok(run('dist(glass(early).pos,glass(later).pos)===0&&dist(glass(early).forward,glass(later).forward)>.3'));
});

test('Canvas uses the same panel pitch along tall towers and keeps illuminated lenses clear',()=>{
 const {run}=game();
 const check=run(`(()=>{
  const beacon=Landmarks.berthLight(true,'beacon'),uv=coreMaterialUV(beacon);
  const strip={p:[-1,-2,0,0,2,0,1,-2,0],n:[0,0,-1,0,0,-1,0,0,-1],e:[0,0,0],c:Array(9).fill(.5)};
  const chamber=coreMaterialUV(strip);
  const m={...strip,canvasTileScale:beacon.canvasTileScale},metal=coreMaterialUV(m);
  const layers=[],pattern={setTransform(){}},r=Object.create(SpaceRenderer.prototype);
  r.cam=lookAt([0,0,-5],[0,0,0]);r.lens=[1,1];r.canvas={width:800,height:600};
  r.ctx={beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){layers.push(this.fillStyle)}};
  r.canvasMappedMaterial=()=>({plating:{image:{width:32,height:32},pattern,samples:new Uint8Array(64*64*4).fill(150)}});
  const o={obj:{m,radius:3},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:7,texture:'sheet',lights:emberRestApronLights.sample()};
  r.drawCanvasMesh(o);
  const mapped=layers.includes(pattern),ink=layers.at(-1);
  layers.length=0;m.e.fill(.95);r.drawCanvasMesh(o);
  return {cached:uv===coreMaterialUV(beacon),finite:uv.every(Number.isFinite),mapped,ink,
   glass:!layers.includes(pattern),panelSpan:metal[3]-metal[1],wallSpan:chamber[3]-chamber[1]};
 })()`);
 assert.ok(check.cached&&check.finite&&check.mapped&&check.glass);
 assert.ok(Math.abs(check.panelSpan-4*.73)<1e-5);
 assert.ok(Math.abs(check.wallSpan-4*.009)<1e-5);
 assert.ok(parseInt(check.ink.slice(1,3),16)>145,check.ink);
});
