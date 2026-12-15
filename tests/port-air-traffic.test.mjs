import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('surface lighters clear both edges before repeating and follow the slope of the pass',()=>{
 const {run}=game();
 const samples=run(`(()=>{
  const camera={eye:[3,5,7],basis:V.basis(.8,.3,.1),fov:1.03};
  const original=drawShip,checks=[];
  let seen;
  drawShip=(model,pos,scale,basis)=>{seen={pos,basis}};
  try{
   for(const handed of [-1,1])for(const shipZ of [47,87])for(const aspect of [16/9,844/390,667/275,4]){
    const plan={horizon:'art/horizon-ice.webp',handed,shipZ,ship:4,trafficPhase:0};
    const r={lens:[Math.tan(camera.fov/2)*aspect]};
    const at=elapsed=>{seen=null;drawSurfaceTraffic(r,{camera,plan,elapsed});return seen};
    if(at(.001)||at(78.999)||at(79.001))throw Error('visible wrap');
    const a=at(34),b=at(34.01);
    const direction=V.unit(V.sub(b.pos,a.pos));
    if(V.dot(a.basis[2],direction)<.99999||V.dot(a.basis[1],camera.basis[1])<.99)throw Error('wrong attitude');
    checks.push(dist(a.pos,b.pos)/.01);
   }
  }finally{drawShip=original}
  return checks;
 })()`);
 assert.equal(samples.length,16);
 assert.ok(samples.every(speed=>speed>6&&speed<12));
});

test('the active lighter draws every frame and the empty surface returns to idle cadence',()=>{
 const {run}=game();
 run(`
 let draws=0;
 mountViewer=()=>{};
 renderPortVista=()=>draws++;
 arrive('Colorado');
 dockAt(laneRoutePort('Denver'));
 const view=dockVista;
 drawShip=()=>{};
 const drawAt=phase=>{
  view.elapsed=(1+phase-view.plan.trafficPhase)*79;
  drawSurfaceTraffic({lens:[1]},view);
  draws=0;view.clock=0;
  for(let i=0;i<60;i++)updatePortVista(1/60,true);
  return draws;
 };
 `);
 assert.equal(run('drawAt(.5)'),60);
 assert.equal(run('drawAt(.01)'),12);
});

test('waterfront air services enter and leave offscreen, bank along their courses and clear the vessel masts',()=>{
 const {run}=game();
 const services=run(`Object.entries(harborAirRoutes).map(([horizon,route])=>{
  const profile=portAtmospheres[route.profile],plan={horizon,trafficPhase:.4,ship:14};
  const offset=route.legs[0].duration*(.20+.45*plan.trafficPhase);
  let start=0,maxBank=0,minSpeed=Infinity,maxSpeed=0,leastClearance=Infinity,reflections=0;
  const edges=[],pauses=[],headings=[];
  for(const leg of route.legs){
   const at=s=>harborFlightPose(plan,start+s-offset);
   const first=at(.001),last=at(leg.duration-.001);
   edges.push([harborAirPhoto(route,first.pos)[0],harborAirPhoto(route,last.pos)[0]]);
   headings.push(Math.sign(first.basis[2][0]));
   for(let t=.1;t<leg.duration-.1;t+=.1){
    const hull=at(t),ahead=at(t+.001),direction=V.unit(V.sub(ahead.pos,hull.pos));
    if(V.dot(hull.basis[2],direction)<.99999)throw Error('nose disagrees with flight direction');
    minSpeed=Math.min(minSpeed,V.len(hull.vel));maxSpeed=Math.max(maxSpeed,V.len(hull.vel));
    maxBank=Math.max(maxBank,Math.abs(hull.bank));
    const [x,y,z]=hull.pos,center=harborAirPhoto(route,hull.pos),mirror=harborAirPhoto(route,[x,-y,z]);
    if(portWaterContains(profile,...mirror)&&mirror[1]<(route.profile==='industrial'?297:437))reflections++;
    if(center[0]<0||center[0]>profile.size[0])continue;
    const boat=profile.boat,top=Math.min(...boat.outline.map(p=>p[1]));
    for(let n=0;n<90;n++){
     const wake=harborVesselPose({...boat,phase:0},boat.period*boat.crossing*n/90);
     if(Math.abs(center[0]-wake.x)<49*wake.size){
      const mast=wake.y+(top-boat.anchor[1])*wake.size;
      leastClearance=Math.min(leastClearance,mast-center[1]-route.focal*2.6/z);
     }
    }
   }
   pauses.push(at(leg.duration+leg.gap*.5)===null);
   start+=leg.duration+leg.gap;
  }
  return {w:profile.size[0],edges,pauses,headings,minSpeed,maxSpeed,maxBank,leastClearance,reflections};
 })`);
 for(const service of services){
  for(const pair of service.edges)assert.ok(Math.min(...pair)<-30&&Math.max(...pair)>service.w+30);
  assert.deepEqual(Array.from(service.pauses),[true,true]);
  assert.equal(service.headings[0],-service.headings[1]);
  assert.ok(service.minSpeed>10&&service.maxSpeed<36);
  assert.ok(service.maxBank>.02&&service.maxBank<.4);
  assert.ok(service.leastClearance>42);
  assert.ok(service.reflections>20);
 }
});

test('later dispatch intervals vary while a reopened port resolves its exact airborne pose from the saved quay clock',()=>{
 const storage=new Map(),{run}=game({storage});
 run(`p=newPilot('free');p.system='Stuttgart';p.port='Stuttgart';p.quayClock=92.75;spawnLocal();
 const savedPlan=portVistaPlan(sys(),laneRoutePort('Stuttgart')),route=harborAirRoutes[savedPlan.horizon];
 const cycle=route.legs.reduce((sum,leg)=>sum+leg.duration+leg.gap,0);
 const original=harborFlightPose(savedPlan,p.quayClock);
 const delayed=harborFlightPose(savedPlan,p.quayClock+cycle);save()`);
 assert.ok(run('original&&delayed&&dist(original.pos,delayed.pos)>2'));
 const cold=game({storage,startFree:false});
 cold.run(`mountViewer=()=>{};startPilot('free')`);
 assert.equal(cold.run('dockVista.elapsed'),92.75);
 assert.equal(cold.run('JSON.stringify(harborFlightPose(dockVista.plan,dockVista.elapsed))'),run('JSON.stringify(original)'));
});

test('the same flight and mirrored hull register to industrial and resort plates through pan, portrait and the landing crop',()=>{
 const {run}=game();
 const errors=run(`Object.entries(harborAirRoutes).flatMap(([horizon,route])=>{
  const profile=portAtmospheres[route.profile],hull=harborFlightPose({horizon,trafficPhase:.5,ship:16},2);
  const xy=harborAirPhoto(route,hull.pos),[w,h]=profile.size,camera={eye:[8,-9,13],basis:V.basis(.6,-.3)};
  return [[1280,780,.54,1],[390,844,.88,.94],[960,500,.27,.82]].map(([sw,sh,pan,zoom])=>{
   const aspect=sw/sh,photoAspect=w/h,crop=Math.min(1,aspect/photoAspect)*zoom,height=crop*photoAspect/aspect;
   const r={surfacePlateRect:[(1-crop)*pan,(1-height)*.54,crop,height],lens:[.57*aspect,.57]};
   const [l,t]=r.surfacePlateRect,point=harborAirWorld(r,camera,profile,xy,hull.pos[2]);
   const local=camera.basis.map(a=>V.dot(a,V.sub(point,camera.eye)));
   return Math.hypot((l+crop*(.5+.5*local[0]/local[2]/r.lens[0]))*w-xy[0],
    (t+height*(.5-.5*local[1]/local[2]/r.lens[1]))*h-xy[1]);
  });
 })`);
 assert.ok(errors.every(e=>e<1e-9));
});

test('only the far Ember return invokes a physical depth mask, with identical section bounds on hardware and software',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const calls=[],calls2=[],r={lens:[1,.5],surfacePlateRect:[0,0,1,1],canvas:{width:960,height:540}},
   c={eye:[0,0,0],basis:V.basis()},route=harborAirRoutes['art/horizon-ember-rest.webp'];
  r.gl={colorMask:(...v)=>calls.push(v)};r.mesh=(key,build)=>calls.push([key,build().p.length]);
  harborHotelDepth(r,c,route,[610,190],170);const front=calls.length;
  harborHotelDepth(r,c,route,[610,190],267);
  r.gl=null;r.ctx={save(){},beginPath(){},rect(){},moveTo(x,y){calls2.push([x,y])},lineTo(x,y){calls2.push([x,y])},closePath(){},clip(rule){calls2.push(rule)}};
  const ctx=harborHotelDepth(r,c,route,[610,190],267);
  return {front,calls,calls2,clipped:ctx===r.ctx};
 })()`);
 assert.equal(result.front,0);
 assert.deepEqual(Array.from(result.calls[0]),[false,false,false,false]);
 assert.ok(result.calls[1][1]>250);
 assert.deepEqual(Array.from(result.calls[2]),[true,true,true,true]);
 assert.ok(result.clipped);
 assert.deepEqual(Array.from(result.calls2[0]),[632,117]);
 assert.equal(result.calls2.at(-1),'evenodd');
});
