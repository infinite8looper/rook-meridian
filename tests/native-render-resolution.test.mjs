import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('native rendering follows display density, respects both GPU limits, and keeps the camera aspect',()=>{
 const {run}=game();
 run(`devicePixelRatio=3;const panel={clientWidth:400,clientHeight:300};
  const surface={canvas:panel,cam:{fov:Math.PI/2},
   gl:{MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,getParameter:k=>k===1?[2048,1600]:1800}};
  const size=q=>{SpaceRenderer.prototype.resize.call(surface,q);return [panel.width,panel.height]};
  const high=size(1),native=size('native');panel.clientWidth=800;const gpu=size('native');
  panel.clientWidth=400;panel.clientHeight=900;const tall=size('native');
  surface.gl=null;delete surface.nativeLimits;panel.clientWidth=2048;panel.clientHeight=1024;
  const software=size('native');`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([high,native,gpu,tall,software])')),[
  [720,540],[1200,900],[1800,675],[711,1600],[4096,2048]
 ]);
 assert.ok(Math.abs(run('surface.lens[0]/surface.lens[1]')-2)<1e-9);
});

test('the projected HUD tracks both dimensions of a hardware-limited portrait buffer',()=>{
 const {run}=game();
 run(`prefs.quality='native';devicePixelRatio=3;
  renderer={canvas:{clientWidth:281,clientHeight:2001,width:575,height:4096}};
  overlay.clientWidth=281;overlay.clientHeight=2001;
  resizeOverlay(true);const first=[overlay.width,overlay.height];
  renderer.canvas.clientWidth=overlay.clientWidth=332;renderer.canvas.width=680;
  resizeOverlay(true);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(first)')),[575,4096]);
 assert.deepEqual(JSON.parse(run('JSON.stringify([overlay.width,overlay.height])')),[680,4096]);
});

test('the default close-up uses the display density and shares the software sample budget across portrait and landscape',()=>{
 const {run}=game();
 run(`devicePixelRatio=3;const surface={cam:{fov:1,closeupDetail:true},canvas:{clientWidth:390,clientHeight:844},
  gl:{MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,getParameter:k=>k===1?[8192,8192]:8192}};
  const size=q=>{SpaceRenderer.prototype.resize.call(surface,q);return [surface.canvas.width,surface.canvas.height]};
  const hardware=size(1);surface.gl=null;delete surface.nativeLimits;const portrait=size(1);
  Object.assign(surface.canvas,{clientWidth:844,clientHeight:390});const landscape=size(1),native=size('native');
  const low=size(.6);surface.cam.closeupDetail=false;const flightSize=size(1);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(hardware)')),[1170,2532]);
 assert.ok(run('portrait[1]>2100&&Math.abs(portrait[0]*portrait[1]-1920*1080)<2000'));
 assert.ok(run('landscape[0]===portrait[1]&&landscape[1]===portrait[0]'));
 assert.deepEqual(JSON.parse(run('JSON.stringify([native,low,flightSize])')),[[2532,1170],[912,421],[1519,702]]);
});

test('the chart renders at display density and a scrolled map still picks the visible system',()=>{
 const {run}=game();
 run(`devicePixelRatio=3;
  const canvas=document.querySelector('#chart');
  let top=140;
  canvas.getBoundingClientRect=()=>({left:20,top,width:351,height:360.90625});
  canvas.setPointerCapture=()=>{};
  const ctx=new Proxy({}, {get:(_,k)=>k==='createRadialGradient'?()=>({addColorStop(){}}):
   k==='measureText'?()=>({width:28}):()=>{}});
  canvas.getContext=()=>ctx;
  mapChoice=p.system;chart.level='sector';paintChart();
  const node=projectedNodes.find(n=>n.e.name==='Colorado');
  top-=90;
  const tap={pointerId:1,clientX:20+node.pt[0],clientY:top+node.pt[1]};
  canvas.onpointerdown(tap);canvas.onpointerup(tap);`);
 assert.equal(run('mapChoice'),'Colorado');
 assert.deepEqual(JSON.parse(run('JSON.stringify([canvas.width,canvas.height])')),[1053,1083]);
});

test('a busy gallery defers new GPU uploads without dropping existing maps or delaying flight',()=>{
 const {run}=game();
 run(`
 let ms=0,uploads=0;
 globalThis.performance={now:()=>ms};
 const gl={createTexture:()=>({id:++uploads}),bindTexture(){},texImage2D(){ms+=6},texParameteri(){}};
 const surface=Object.assign(Object.create(SpaceRenderer.prototype),{gl,images:new Map(),apronUploads:{remaining:3}});
 Art.image=path=>path==='loading'?null:{width:15,height:15};
 `);
 assert.ok(run("!surface.tex('loading')&&surface.tex('deck').id===1&&!surface.tex('ship')"));
 assert.equal(run("surface.tex('deck').id"),1);
 assert.ok(run("surface.apronUploads={remaining:3};surface.tex('ship').id===2"));
 assert.ok(run("surface.apronUploads=null;surface.tex('rock').id===3&&surface.tex('planet').id===4"));
});

test('a parked hull keeps its previous frame until the new maps have uploaded, independent of the moving sky',()=>{
 const {run}=game();
 run(`
 const uploaded=[],paths=['plate','paint','hull','atlas'],ready=[true,false,true,true];
 const deck={images:new Map(),tex(path){
  uploaded.push(path);this.images.set(path,1);this.apronUploads.remaining-=4;
 }};
 const stage=()=>stageHangarMaterials(deck,paths,ready);
 `);
 for(const name of ['plate','hull','atlas']){
  assert.equal(run('stage()'),false);
  assert.equal(run('uploaded.at(-1)'),name);
  assert.equal(run('deck.apronUploads'),null);
 }
 assert.ok(run('stage()&&uploaded.length===3'));
 assert.ok(run("ready[1]=true;!stage()&&uploaded.at(-1)==='paint'&&stage()"));
});

test('a parked ship repaints at the new display density and when its visible missile rack changes',()=>{
 const {run}=game();
 const sizes=JSON.parse(run(`JSON.stringify((()=>{
  p=newPilot('free');p.secondary=0;p.missiles=4;prefs.quality=1;devicePixelRatio=1;
  spawnLocal();
  const samples=[],v={plan:portVistaPlan(sys(),world.find(e=>e.kind==='planet')),shadows:{}};
  hangarRenderer={canvas:{clientWidth:800,clientHeight:450,style:{}},nativeLimits:[8192,8192],
   gl:{},begin(camera,sky,tint,quality){this.cam=camera;SpaceRenderer.prototype.resize.call(this,quality)},
   mesh(){},finish(){samples.push([this.canvas.width,this.canvas.height])}};
  drawShip=()=>{};drawHangarShadow=()=>{};
  drawHangarInterior(v);drawHangarInterior(v);
  devicePixelRatio=3;drawHangarInterior(v);
  p.missiles=3;drawHangarInterior(v);drawHangarInterior(v);
  p.missiles=50;drawHangarInterior(v);p.missiles=49;drawHangarInterior(v);
  return samples;
 })())`));
 assert.deepEqual(sizes,[[800,450],[2400,1350],[2400,1350],[2400,1350]]);
});

test('late hull textures repaint the parked ship without rebuilding the deck and shadow',()=>{
 const {run}=game();
 run(`p=newPilot('free');spawnLocal();
  const v={plan:portVistaPlan(sys(),world.find(e=>e.kind==='planet')),shadows:{}};
  let paint=0,casts=0,layouts=0;
  const layout=parkedLayout;
  parkedLayout=(...args)=>{layouts++;return layout(...args)};
  hangarRenderer={canvas:{clientWidth:800,clientHeight:450,style:{}},begin(){},mesh(){},finish(){paint++}};
  drawShip=()=>{};drawHangarShadow=()=>casts++;
  const ready=new Set();
  Art.image=key=>ready.has(key)?{}:null;
  drawHangarInterior(v);
  for(const key of ['art/material-hull-surface.webp','art/material-hull.webp','art/deck-engineering.webp']){
   ready.add(key);drawHangarInterior(v);
  }`);
 assert.equal(run('[paint,layouts,casts].join()'),'4,1,1');
 assert.equal(run('hangarRenderer.canvas.clientWidth=960;drawHangarInterior(v);[paint,layouts,casts].join()'),'5,2,2');
});

test('home preparation stops before uploading a decoded texture if the pilot has left',async()=>{
 const {run}=game();
 const result=await run(`(async()=>{
  mode='home';
  let frames=0;
  const uploaded=[],bay={gl:{},images:new Map(),tex:path=>uploaded.push(path)};
  Art.cache=path=>Art.images.set(path,{decode:async()=>{}});
  globalThis.requestAnimationFrame=fn=>{if(++frames===2)mode='flight';fn()};
  await warmBayMaterials(bay,renderer);
  return [frames,...uploaded].join();
 })()`);
 assert.equal(result,'2,art/material-hull-surface.webp');
});

test('the approaching pilot prepares one buffer or map per frame without drawing the bay early',()=>{
 const {run}=game();
 run(`arrive('Colorado');
  const port=laneRoutePort('Pueblo Station'),planet=world.find(e=>e.kind==='planet');
  let paints=0,shadows=0,builds=0,uploads=0;
  renderer.gl={};Object.assign(renderer.canvas,{clientWidth:800,clientHeight:450,getContext(){}});
  drawHangarShadow=()=>shadows++;renderWorld=prepareGalleryTraffic=()=>{};
  Art.cache=()=>{};Art.image=()=>({});
  hangarRenderer={gl:{},cache:new Map(),images:new Map(),canvas:{clientWidth:800,clientHeight:450,style:{}},
   tex(path){uploads++;this.images.set(path,1)},
   prepareMesh(key,build){builds++;this.cache.set(key,{m:typeof build==='function'?build():build})},
   begin(){},mesh(){},finish(){paints++}};
  prepareArrivalDeck(planet);
  for(let i=0;i<100;i++){
   const before=uploads+builds;
   prepareArrivalDeck(port);
   if(uploads+builds>before+1)throw Error('Multiple uploads');
  }
  const prep=arrivalDecks.get(port);
  drawShip=()=>{};`);
 assert.ok(run('!arrivalDecks.has(planet)&&prep.complete&&builds>4&&uploads===5&&shadows===1&&paints===0'));
 assert.ok(run(`mode='station';openPortVista(port);
  !arrivalDecks.has(port)&&dockVista.parked===prep.parked&&dockVista.shadows===prep.shadows&&paints===1&&shadows===1`));
 assert.ok(run(`hangarRenderer.canvas.clientWidth=960;drawHangarInterior(dockVista);
  dockVista.parked!==prep.parked&&paints===2&&shadows===2`));
 assert.ok(run(`p.ship=1;drawHangarInterior(dockVista);paints===3&&shadows===3`));
});

test('skipping an approach after layout still paints the ship and its contact shadow on arrival',()=>{
 const {run}=game();
 run(`arrive('Colorado');const port=laneRoutePort('Pueblo Station');
  let paints=0,shadows=0;
  renderer.gl={};Object.assign(renderer.canvas,{clientWidth:800,clientHeight:450,getContext(){}});
  hangarRenderer={gl:{},canvas:{clientWidth:800,clientHeight:450,style:{}},begin(){},mesh(){},finish(){paints++}};
  drawHangarShadow=()=>shadows++;renderWorld=prepareGalleryTraffic=drawShip=()=>{};
  prepareArrivalDeck(port);prepareArrivalDeck(port);
  mode='station';openPortVista(port);`);
 assert.ok(run('paints===1&&shadows===1&&dockVista.interiorKey&&dockVista.shadows&&!arrivalDecks.has(port)'));
});

test('Greyhaven projects the mounted rail lamp onto the raised walk as the camera changes position',()=>{
 const {run}=game();
 const samples=JSON.parse(run(`JSON.stringify((()=>{
  const lamp=tobinWalkLights.find(v=>v[1]<1),eye=[-3.12,1.53,.81],second=[-2.5,1.53,.81];
  function imagePoint(eye){
   const distance=eye[1]-tobinWalkTop;
   return V.mix(eye,lamp,distance/(distance+lamp[1]-tobinWalkTop));
  }
  const map=tobinWalkReflections(eye),first=imagePoint(eye);
  const read=([x,,z])=>map.lamps[Math.floor((z-map.z0)*map.density)*map.w+Math.floor((x-map.x0)*map.density)];
  const peak=read(first),revision=map.revision;
  tobinWalkReflections(eye);const cached=revision===map.revision;
  tobinWalkReflections(second);
  const mesh=Landmarks.tobinWalk();
  return {peak,cached,moved:map.revision>revision,newPeak:read(imagePoint(second)),oldPeak:read(first),
   top:Math.max(...mesh.p.filter((_,i)=>i%3===1)),plane:map.planeY};
 })())`));
 assert.ok(samples.peak>200&&samples.newPeak>200);
 assert.ok(samples.cached&&samples.moved&&samples.oldPeak<samples.peak/2);
 assert.equal(samples.top,samples.plane);
});

test('software close-ups interpolate between adjacent texel centres and clamp the edge of the atlas',()=>{
 const {run}=game();
 const values=JSON.parse(run(`JSON.stringify((()=>{
  const raster=Object.create(DeckRaster.prototype);
  Object.assign(raster,{width:8,height:8,sx:4,sy:4,depth:new Float32Array(64),
   frame:{data:new Uint8ClampedArray(256)},closeupDetail:true});
  const uv=(x,y,u,v)=>[x,y,1,u,v,1,0,0,0];
  const pixels=new Uint8ClampedArray([0,0,0,255,255,0,0,255,0,0,0,255,255,0,0,255]);
  raster.triangle(uv(-1,1,0,0),uv(1,1,1,0),uv(-1,-1,0,1),[1,1,1],0,[{w:2,h:2,pixels}]);
  return [0,3,4,6].map(x=>raster.frame.data[x*4]);
 })())`));
 assert.deepEqual(values,[0,96,159,255]);
});

test('a moving iris passes under the stationary shadow cast by the eyelid',()=>{
 const {run}=game();
 const values=JSON.parse(run(`JSON.stringify((()=>{
  const raster=Object.create(DeckRaster.prototype);
  Object.assign(raster,{width:8,height:8,sx:4,sy:4,depth:new Float32Array(64),fittedEyes:true,
   frame:{data:new Uint8ClampedArray(256)}});
  const size=256,u=.87,v=.60,pixels=new Uint8ClampedArray(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=(y*size+x)*4;
   pixels.set([200,y===Math.floor(v*size)?10:190,0,y===Math.floor(v*size)?128:255],i);
  }
  const vertex=(x,y)=>[x,y,1,u,v,1,0,0,0];
  function sample(eyes){
   raster.eyes=eyes;raster.depth.fill(0);
   raster.triangle(vertex(-1,1),vertex(1,1),vertex(-1,-1),[1,1,1],0,[{w:size,h:size,pixels}]);
   return Array.from(raster.frame.data.slice(0,2));
  }
  return [sample(null),sample([.42,0])];
 })())`));
 assert.deepEqual(values,[[100,5],[100,95]]);
});

test('the Greyhaven jamb wrap keeps the paint scale around the section and through the mid-height joint',()=>{
 const {run}=game();
 const measurements=JSON.parse(run(`(()=>{
  const mesh=Landmarks.tobinYardJambs(),widths=[],heights=[];
  for(let i=0;i<mesh.p.length;i+=9){
   for(let edge=0;edge<3;edge++){
    const a=i/3+edge,b=i/3+(edge+1)%3;
    const delta=[0,1,2].map(k=>mesh.p[3*a+k]-mesh.p[3*b+k]);
    const px=Math.abs(mesh.uv[2*a]-mesh.uv[2*b])*2048;
    const py=Math.abs(mesh.uv[2*a+1]-mesh.uv[2*b+1])*2048;
    if(py>1800&&px<.001)heights.push(py/Math.abs(delta[1]));
    if(px>65&&py<.001&&Math.abs(delta[1])<.001)widths.push(px/Math.hypot(delta[0],delta[2]));
   }
  }
  return JSON.stringify({widths,heights})
 })()`));
 assert.ok(measurements.widths.length>=16&&measurements.heights.length>=32);
 const densities=[...measurements.widths,...measurements.heights];
 assert.ok(Math.min(...densities)>1600&&Math.max(...densities)/Math.min(...densities)<1.15);
});

test('ship dealer and notebook honour the selected resolution while the model turns',()=>{
 const {run}=game();
 run(`mode='station';const frames=[];
  counter.view={mesh:{},el:{isConnected:true},size:1};counter.spin=true;counter.heading=0;
  modelRenderer={begin(cam,sky,tint,quality){frames.push([quality,cam.closeupDetail,...cam.eye])},mesh(){},finish(){}};
  for(const quality of ['native',1,.8,.6]){prefs.quality=quality;viewerFrame(.5)}
  mode='flight';page='notebook';viewerFrame(.5);`);
 const frames=JSON.parse(run('JSON.stringify(frames)'));
 assert.deepEqual(frames.map(f=>f[0]),['native',1,.8,.6,.6]);
 assert.ok(frames.every(f=>f[1]));
 assert.notDeepEqual(frames[0].slice(2),frames[4].slice(2));
});

test('sub-centimetre effects preserve their vertex offsets in a far system without moving their simulation coordinates',()=>{
 const {run}=game();
 const same=run(`(()=>{
  const origin=[0,0,0],outer=[937500,-612500,859375];
  for(const stride of [7,9]){
   const effects=[.003,-.009,.024,.7,.2,.9,.6,-1,.1].slice(0,stride);
   const vertices=[...effects,...effects.map((v,i)=>i<3?2*v:v)];
   const placed=vertices.map((v,i)=>i%stride<3?v+outer[i%stride]:v);
   const world=placed.slice(),local=relativeVertexBuffer(vertices,stride,origin),far=relativeVertexBuffer(placed,stride,outer);
   if(far.some((v,i)=>v!==local[i])||placed.some((v,i)=>v!==world[i]))return false;
  }
  return true;
 })()`);
 assert.ok(same);
});
