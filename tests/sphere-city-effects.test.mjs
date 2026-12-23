import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function city(legacyPatrols=false){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();const state=()=>expeditionState().innerFlight;
  if(${legacyPatrols})delete state().population;updateSphereFlight(2);
  const cityBody=()=>world.find(q=>q.spherePart==='sphereCity');
  function effects(){
   const v={cam:cityStreamCamera(0),rays:[],lights:[],fields:[],mesh(){},
    beam(a,b,color,width){this.rays.push({a,b,color,width})},glow(at,color,size){this.lights.push({at,color,size})},
    field(field){this.fields.push(field)}};
   drawSpherePart(cityBody(),v,state().clock);return v;
  }
  function lose(i){hurt(expeditionShip('crystal'+i),1e6)}
  function reopen(){save();startPilot('classic')}`);
 return run;
}

test('the four tramways share their recessed end bays with collision and leave the camera path clear',()=>{
 const run=city();
 run(`const mesh=sphereGeometry(cityBody()),calls=[];
  drawSpherePart(cityBody(),{mesh:(...args)=>calls.push(args),beam(){},glow(){},field(){},cam:cityStreamCamera(0)},8.2);
  const endBay=(a,dx,y)=>meshContact(mesh,
   [Math.cos(a)*2100-Math.sin(a)*dx,y,Math.sin(a)*2100+Math.cos(a)*dx],[-Math.cos(a),0,-Math.sin(a)],300)?.distance;`);
 assert.ok(run("calls[0][1]()===mesh&&calls[0][5].cityTime===8.2&&calls[0][7]==='art/sphere-district.webp'"));
 assert.ok(run(`[0,1,2,3].every(i=>{
  const a=i*Math.PI/2+.29;
  return Math.abs(endBay(a,0,-75)-193.5)<.01&&Math.abs(endBay(a,100,-75)-203)<.01&&!endBay(a,0,136);
 })`));
 assert.ok(run(`Array.from({length:866},(_,i)=>sphereFilmCamera(i/10)).every(({eye,basis})=>{
  const pos=V.mul(V.sub(eye,innerCity),1/cityBody().scale);
  return !meshContact(mesh,pos,basis[2],20);
 })`));
});

test('five city sockets beam to their own generator lights, and only the lost connection fizzles across a reload',()=>{
 const run=city();
 run(`const original=effects(),expected=[[3242.9,.66,-720.2],[997.36,.66,2725.1],[-2377.68,.66,1703.11],[-3333.60,.66,-637.01],[8.60,.66,-2386.13]];
  const matches=original.rays.every((ray,i)=>{
   const origin=V.add(innerCity,expected[i]),lamp=V.add(innerCrystals[i],[.3018,3.11684,12.4331]);
   const axis=V.unit(V.sub(lamp,origin)),advance=V.dot(V.sub(ray.a,origin),axis);
   return dist(ray.b,lamp)<.0001&&dist(ray.a,V.add(origin,V.mul(axis,advance)))<.0001&&
    (i<3?Math.abs(advance)<.0001:advance>0&&advance<dist(origin,lamp));
  });
  lose(2);updateSphereFlight(.18);const killed=effects(),length=dist(killed.rays[2].a,killed.rays[2].b);
  reopen();const saved=effects();updateSphereFlight(.6);`);
 assert.equal(run('original.rays.length'),5);
 assert.ok(run('matches&&original.fields.length===0&&saved.rays.length===5&&killed.rays[2].color===saved.rays[2].color&&length===dist(saved.rays[2].a,saved.rays[2].b)&&length<800'));
 assert.equal(run('effects().rays.length'),4);
 assert.equal(run('state().wormholeAt'),undefined);
});

test('a clear beam-width corridor reaches each lens on the physical city mesh',()=>{
 const run=city();
 const checks=run(`effects().rays.map(({a,b})=>{
  const forward=V.unit(V.sub(b,a)),right=V.unit(V.cross(forward,[0,1,0])),up=V.cross(right,forward);
  const length=dist(a,b);
  // Reverse the beam, including its perimeter. The first city surface
  // must be the emitter, with its face perpendicular to the light.
  return Array.from({length:9},(_,i)=>{
   const angle=i*Math.PI/4;
   const offset=V.add(V.mul(right,8*Math.cos(angle)),V.mul(up,8*Math.sin(angle)));
   const hit=sphereContact(cityBody(),i?V.add(b,offset):b,V.mul(forward,-1),length+1);
   return hit&&Math.abs(hit.distance-length)<.001&&V.dot(hit.normal,forward)>.9999;
  });
 })`);
 assert.equal(checks.length,5);
 checks.forEach((hits,i)=>assert.ok(hits.every(Boolean),`socket ${i} has a missing or obstructed lens`));
});

test('the second loss starts the 10535 m shaft at once, opens the aperture after five seconds and releases debris at 9.9 seconds',()=>{
 const run=city();
 run(`lose(0);updateSphereFlight(1);lose(4);const start=state().clock;
  const shaft=effects().rays.find(ray=>ray.color==='#98ebce');
  const mount=V.add(innerCity,[-.025,-570.583,28.862]),tip=V.add(mount,[0,10535,0]);
  updateSphereFlight(4.999);const before=effects();reopen();const saved=effects();
  updateSphereFlight(.002);const opening=effects();updateSphereFlight(4.898);const late=effects();
  updateSphereFlight(.002);const stable=effects();reopen();const restored=effects();`);
 assert.ok(run('dist(shaft.a,mount)<.0001&&dist(shaft.b,tip)<.0001&&state().wormholeAt===start'));
 assert.ok(run('!before.fields.length&&!saved.fields.length&&opening.fields.length===1&&dist(opening.fields[0].pos,tip)<.0001'));
 assert.ok(run("!late.rays.some(q=>q.color==='#bde1bb')&&stable.rays.some(q=>q.color==='#bde1bb')"));
 assert.deepEqual(run('JSON.stringify(stable.fields)'),run('JSON.stringify(restored.fields)'));
 assert.ok(run(`stable.fields[0].charge===1&&[mount,tip].every(q=>{
  const c=cityStreamCamera(10),d=V.sub(q,c.eye);return V.dot(d,c.basis[2])>0&&Math.abs(V.dot(d,c.basis[1])/V.dot(d,c.basis[2]))<Math.tan(c.fov/2)
 })`));
});

test('the fallback projects distant city beams at their physical widths',()=>{
 const run=city();
 run(`const widths=[],r={cam:{eye:[0,0,0],basis:V.basis()},lens:[1,.5],canvas:{height:600},beam:(a,b,c,w)=>widths.push(w)};
  cityEffectBeam(r,[-10,0,1000],[10,0,1000],'#fff',10);
  cityEffectBeam(r,[-10,0,10000],[10,0,10000],'#fff',10);
  r.gl=true;cityEffectBeam(r,[-10,0,10000],[10,0,10000],'#fff',10);`);
 assert.equal(run('widths[0]'),2);
 assert.equal(run('widths[1]'),.24);
 assert.equal(run('widths[2]'),10);
});

test('surviving interceptors cross the elevated aperture separately, with a continuous path after reloading mid-flight',()=>{
 const run=city(true);
 run(`const s=()=>expeditionState(),raider=i=>expeditionShip('innerRaid0-'+i);
  state().raids=[{id:0,at:V.add(innerCity,[2300,460,-5200]),count:3}];buildInnerSphere(s());
  hurt(raider(1),1e6);lose(0);lose(1);
  const tick=dt=>{updateSphereFlight(dt);updateRadio(dt)};
  for(let i=0;i<300&&s().phase!=='portalFilm';i++)tick(1);
  if(s().phase!=='portalFilm')throw Error('The core did not reach the coupling');
  tick(37.631);const tracks=state().transferShips;
  const initial=raider(0).pos.slice(),waiting=raider(2).pos.slice();
  tick(.90);const before=dist(initial,raider(0).pos);
  tick(4.031);const midpoint=raider(0).pos.slice(),radius=dist(initial,cityWormhole);
  const originalCue=tracks[0].start;
  const poseBefore=[raider(0).yaw,raider(0).pitch,raider(0).roll];
  reopen();tick(0);const poseAfter=[raider(0).yaw,raider(0).pitch,raider(0).roll];
  const restored=dist(midpoint,raider(0).pos),otherWaited=dist(waiting,raider(2).pos);
  const jumps=[],makeEffect=effect3D;
  effect3D=(kind,at,size)=>{if(kind==='jump'&&size===38)jumps.push(at.slice());return makeEffect(kind,at,size)};
  tick(4.01);const firstThrough=!raider(0)&&!!raider(2);
  reopen();tick(6);const gone=!raider(2)&&!raider(1);
  const losses=s().lost.filter(k=>k.startsWith('innerRaid0-'));`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(tracks.map(t=>t.role))')),['innerRaid0-0','innerRaid0-2']);
 assert.ok(run("before<.001&&otherWaited<.001&&Math.abs(originalCue-38.562)<.0001"));
 assert.ok(run("Math.abs(dist(initial,midpoint)/radius-.25)<.0001&&restored<.001"));
 assert.ok(run("poseBefore.every((v,i)=>Math.abs(v-poseAfter[i])<.0001)"));
 assert.ok(run("firstThrough&&gone&&new Set(losses).size===3&&jumps.length===2&&jumps.every(at=>dist(at,cityWormhole)<.001)"));
});

test('an old mid-stream save starts each remaining transfer from its live position',()=>{
 const run=city(true);
 run(`const s=expeditionState(),r=state();
  r.raids=[{id:0,at:V.add(innerCity,[6500,870,-3500]),count:1}];buildInnerSphere(s);
  const at=expeditionShip('innerRaid0-0').pos.slice();
  r.opened=0;s.phase='stream';s.age=23;r.heard.push('fold');
  reopen();const current=expeditionState();updateSphereFlight(1);
  const held=current.phase==='stream'&&dist(expeditionShip('innerRaid0-0').pos,at)<.001;
  updateSphereFlight(10);`);
 assert.ok(run("held&&current.phase==='watch'&&!expeditionShip('innerRaid0-0')"));
});

test('an early strike keeps descriptions of the intact city shield out of the transfer radio',()=>{
 const run=city();
 run(`const r=state();flight.pos=V.add(innerCity,[8050,0,0]);lose(0);lose(1);
  updateSphereFlight(.1);flight.pos=V.add(innerCity,[7500,0,0]);updateSphereFlight(.1);
  const atCity=r.calls.slice();
  r.calls=['innerStreets','innerSecond','innerGlass','fold'];reopen();
  const recovered=state().calls.slice();
  state().heard.push('innerSecond');state().calls=['innerGlass','fold'];reopen();`);
 assert.ok(run("!atCity.includes('innerStreets')&&!atCity.includes('innerGlass')"));
 assert.deepEqual(JSON.parse(run('JSON.stringify(recovered)')),['innerStreets','innerSecond','fold']);
 assert.deepEqual(JSON.parse(run('JSON.stringify(state().calls)')),['fold']);
});

test('a crowded city transfer uses the four late fighter paths before scheduling additional survivors',()=>{
 const run=city(true);
 run(`const s=expeditionState(),r=state();
  r.raids=Array.from({length:4},(_,id)=>({id,at:V.add(innerCity,[1200*id,100,-3200]),count:4}));
  buildInnerSphere(s);beginCityTransfer(s,0);
  const arrivals=r.transferShips.map(ship=>Math.round((37.631+ship.start)*1000));`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(arrivals.slice(8,13))')),[49187,50437,51430,54027,56624]);
 assert.ok(run('arrivals.length===16&&arrivals.every((v,i)=>i===0||v>arrivals[i-1])'));
});

test('the film freezes the battle, delivers the mounted core on impact and resumes at the saved frame',()=>{
 const run=city();
 run(`const m=p.mission;
  mountViewer=()=>{};lose(1);lose(4);state().heard.push('innerSecond');updateFlight(.1);
  const s=activeSphereFilm();if(!s)throw Error('Expected a film after the second acknowledgment');
  const clock=state().clock,health=p.hull,ammo=p.missiles;
  updateFlight(29.093);const deliveredEarly=!p.folioMounted;
  updateFlight(1.624);const cell=p.cellCustody;
  updateFlight(18.5);const at=s.age,shot=sphereFilmCamera(at).shot,caption=sphereFilmCaption(at);
  reopen();const restored=activeSphereFilm();
  const same=at===restored.age&&shot===sphereFilmCamera(restored.age).shot&&JSON.stringify(caption)===JSON.stringify(sphereFilmCaption(restored.age));
  const frozen=clock===state().clock&&health===p.hull&&ammo===p.missiles;
  const opening=restored.age;updateFlight(86.499-opening);const finalFrame=!!activeSphereFilm();
  updateFlight(.002);const home=p.mission.step;finishSphereFilm(restored);reopen();`);
 assert.ok(run('!deliveredEarly&&same&&frozen&&finalFrame'));
 assert.equal(run('cell'),'Hypergate');
 assert.ok(run("home===8&&p.mission.step===home&&p.port==='Manhattan'&&!activeSphereFilm()&&p.cellCustody==='Hypergate'"));
});

test('skipping directly from the warning empties the cradle and reaches the same home bulletin',()=>{
 const run=city();
 run(`mountViewer=()=>{};lose(0);lose(2);state().heard.push('innerSecond');updateSphereFlight(.1);
  const film=activeSphereFilm();updateFlight(8);const before=p.credits;
  leaveFlightBroadcast();const after=p.credits;finishSphereFilm(film);reopen();`);
 assert.ok(run("!p.folioMounted&&p.cellCustody==='Hypergate'&&p.port==='Manhattan'&&evacuationRoom()==='home'"));
 assert.ok(run("before===after&&after===p.credits&&evacuationLine('home')==='bulletin'"));
});

test('the gallery skyline fits the opening camera and the core stays centered on the strike plate',()=>{
 const run=city();
 run(`const cityModel=sphereGeometry(cityBody()),cam=sphereFilmCamera(4.25,16/9);
  const project=pos=>{
   const ray=V.sub(pos,cam.eye),depth=V.dot(cam.basis[2],ray);
   const f=.5/(depth*Math.tan(cam.fov*.5));
   return [.5+V.dot(ray,cam.basis[0])*f*9/16,.5-V.dot(ray,cam.basis[1])*f];
  };
  const rods=[];
  for(let i=0;i<cityModel.e.length;i++){
   if(cityModel.e[i]<1.7)continue;
   rods.push(project(V.add(innerCity,V.mul(cityModel.p.slice(3*i,3*i+3),cityBody().scale))));
  }
  const focusPoint=V.sub(sphereCellReceiver(),innerCity);
 `);
 // The skyline study uses a slightly wider film gate than a 16:9 display.
 for(const [x,y] of [[.12,.38],[.36,.33],[.455,.265],[.472,.21],[.497,.29],[.55,.37],[.82,.46]]){
  const gap=run(`Math.min(...rods.map(([a,b])=>Math.hypot(a-${x},b-${y})))`);
  assert.ok(gap<.052,`Beacon drifted by ${gap} near ${x}, ${y}`);
 }
 assert.ok(run('dist(focusPoint,[0,-472*cityBody().scale,0])<1e-6'));
});

test('Canvas gallery lights respect the depth of the near window in either draw order',()=>{
 const run=city();
 assert.ok(run(`[sphereGeometry(cityBody()),cityPlatformMesh(),Landmarks.cityPowerSupply(1)]
  .every(m=>m.canvasDepth&&m.canvasAssembly&&m.canvasTileScale>0)`));
 assert.ok(run(`(()=>{
  const r=Object.assign(Object.create(DeckRaster.prototype),{width:8,height:8,sx:4,sy:4,
   depth:new Float32Array(64),frame:{data:new Uint8ClampedArray(256)}});
  function draw(z,warm,cool){
   const pt=(x,y)=>[x*z,y*z,z,0,0,1];
   r.triangle(pt(-1,1),pt(1,1),pt(-1,-1),[0,0,0],0,[{gallery:true,w:1,h:1,pixels:[0,warm,cool,255]}],true);
  }
  const channel=c=>r.frame.data[36+c];
  draw(3,0,200);if(channel(2)!==200)return false;
  draw(1,200,0);draw(3,0,200);
  return channel(0)===200&&channel(2)===84;
 })()`));
});
