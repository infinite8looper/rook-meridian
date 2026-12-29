/* Run against a dedicated Chrome --headless=new --remote-debugging-port=9226
   profile and a local preview on port 8080. Uses Node 22's built-in WebSocket. */
import assert from 'node:assert/strict';
const canvasFallback=process.argv.includes('--canvas'),noPlanetGradients=process.argv.includes('--no-planet-gradients');
const endpoint=process.env.ROOK_CDP_URL||'http://127.0.0.1:9226';
const url=process.env.ROOK_PREVIEW_URL||'http://127.0.0.1:8080';
const page=await(await fetch(endpoint+'/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json();
const ws=new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
let id=0;const pending=new Map(),exceptions=[];
ws.onmessage=event=>{const message=JSON.parse(event.data);if(message.id){const job=pending.get(message.id);if(!job)return;pending.delete(message.id);clearTimeout(job.timeout);message.error?job.reject(message.error):job.resolve(message.result)}else if(message.method==='Runtime.exceptionThrown')exceptions.push(message.params.exceptionDetails)};
const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;const timeout=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout: '+method))},10000);pending.set(n,{resolve,reject,timeout});ws.send(JSON.stringify({id:n,method,params}))});
const evaluate=async expression=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});assert.ok(!result.exceptionDetails,JSON.stringify(result.exceptionDetails));return result.result.value};
try{
 await send('Runtime.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});await send('Page.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 if(canvasFallback)await send('Page.addScriptToEvaluateOnNewDocument',{source:`const originalContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:originalContext.call(this,type,...args)}`});
 if(noPlanetGradients)await send('Page.addScriptToEvaluateOnNewDocument',{source:`const originalExtension=WebGLRenderingContext.prototype.getExtension;WebGLRenderingContext.prototype.getExtension=function(name){return ['OES_standard_derivatives','EXT_shader_texture_lod'].includes(name)?null:originalExtension.call(this,name)}`});
 // Use a fresh pilot and camera preference without writing to an existing save slot.
 await send('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(window,'localStorage',{get:()=>sessionStorage})"});
 await send('Page.navigate',{url});await send('Page.bringToFront');
 for(let i=0;i<300;i++){if(await evaluate(`document.readyState==="complete"&&typeof showHome==="function"&&!!document.querySelector('[data-action="slot:free"]')`))break;await new Promise(r=>setTimeout(r,100));}
 const layout=await evaluate(`({rules:document.styleSheets[0].cssRules.length,width:document.querySelector('#game').getBoundingClientRect().width,height:document.querySelector('#game').getBoundingClientRect().height,overflow:getComputedStyle(document.body).overflow})`);
 assert.ok(layout.rules>100,'Game stylesheet did not parse');assert.equal(layout.width,1440);assert.equal(layout.height,900);assert.equal(layout.overflow,'hidden');
 await evaluate(`ui.querySelector('[data-action="slot:free"]').click();flight.throttle=0;flight.vel=[0,0,0]`);
 assert.equal(await evaluate('mode'),'flight');
 assert.equal(await evaluate('flight.view'),'cockpit');
 await new Promise(r=>setTimeout(r,500));
 const testRecovery=!canvasFallback&&process.argv.includes('--context-recovery');
 const pressMouse=(type,button,buttons,x,y)=>send('Input.dispatchMouseEvent',{type,button,buttons,x,y,pointerType:'mouse',clickCount:type==='mouseMoved'?0:1});
 for(const [first,mask,second] of [['left',1,'right'],['right',2,'left']]){
  await pressMouse('mousePressed',first,mask,710,320);
  await pressMouse('mouseMoved','none',mask,865,290);
  await pressMouse('mousePressed',second,3,865,290);
  const active=await evaluate(`(()=>{
   const yaw=flight.yaw;flight.gunTimers=[];flight.energy=100;updateFlight(1/30);
   return [mouse.steer,mouse.fire,Math.abs(normAngle(flight.yaw-yaw))>0,Object.values(flight.mountFired||{}).includes(simTime)];
  })()`);
  assert.deepEqual(active,[true,true,true,true],first+' first: steering and shooting together');
  if(testRecovery){
   const recovery=await evaluate(`(async()=>{
    const pilot=p,original=renderer,canvas=original.canvas,loss=original.gl.getExtension('WEBGL_lose_context');
    const event=name=>new Promise(resolve=>canvas.addEventListener(name,resolve,{once:true}));
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const lost=event('webglcontextlost');
    loss.loseContext();await lost;await frame();await frame();
    const fallback=renderer.ctx?.canvas===document.querySelector('#space')&&renderer.canvasDrawn;
    const restored=event('webglcontextrestored');
    loss.restoreContext();await restored;await frame();await frame();
    return [fallback,renderer!==original,renderer.canvas===canvas,renderer.gl?.isProgram(renderer.geo),
      renderer.cache.size>0,p===pilot,mouse.fire,mouse.steer,mode,document.querySelectorAll('#space').length];
   })()`);
   assert.deepEqual(recovery,[true,true,true,true,true,true,true,true,'flight',1]);
  }
  await pressMouse('mouseReleased',first,3-mask,865,290);
  assert.deepEqual(await evaluate('[mouse.steer,mouse.fire]'),[mask===2,mask===1]);
  await pressMouse('mouseReleased',second,0,865,290);
  assert.deepEqual(await evaluate('[mouse.steer,mouse.fire]'),[false,false]);
 }
 // A second right tap over a cockpit switch must still belong to the original drag.
 const switchPoint=await evaluate(`(()=>{const r=ui.deck.rail.querySelector('button').getBoundingClientRect();
  return [r.left+r.width/2,r.top+r.height/2]})()`);
 await pressMouse('mousePressed','left',1,710,320);
 await evaluate('if(ui.hasPointerCapture(flightPointer))ui.releasePointerCapture(flightPointer)');
 await pressMouse('mouseMoved','none',1,...switchPoint);
 for(let i=0;i<2;i++){
  const before=await evaluate('flight.gunTimers=[];flight.energy=100;Number(flight.mountFired?.[0]??-1)');
  await pressMouse('mousePressed','right',3,...switchPoint);
  await pressMouse('mouseReleased','right',1,...switchPoint);
  const after=await evaluate('updateFlight(1/30);[mouse.steer,mouse.fire,flight.mountFired[0]]');
  assert.deepEqual(after.slice(0,2),[true,false]);assert.ok(after[2]>before,'tap fired during captured drag');
 }
 await pressMouse('mouseReleased','left',0,...switchPoint);
 // Mouse Flight keeps steering over the opaque dash, including its switches.
 const lower=await evaluate(`(()=>{const r=ui.deck.stage.querySelector('.deck-center').getBoundingClientRect();
  return [r.left+r.width/2,r.top+r.height/2]})()`);
 await evaluate("flight.mouseFlight=true;flight.pitch=0");
 await pressMouse('mouseMoved','none',0,...lower);
 assert.ok(await evaluate("const lowerPitch=flight.pitch;updateFlight(1/30);mouse.inside&&mouse.y>.15&&flight.pitch<lowerPitch"));
 await pressMouse('mouseMoved','none',0,...switchPoint);
 assert.ok(await evaluate('mouse.inside&&mouse.y>.15&&!mouse.steer'));
 await evaluate('flight.mouseFlight=false');
 await pressMouse('mousePressed','left',1,...lower);
 assert.ok(await evaluate('mouse.steer&&mouse.inside'));
 await pressMouse('mouseReleased','left',0,...lower);
 const deckCheck=await evaluate(`(async()=>{
  flight.view='cockpit';const img=Art.images.get(cockpitFit(ship()).path);await img.decode();overlayFlight();updateHUD();
  const deck=ui.deck,button=deck.rail.querySelector('[data-mode="mouse"]'),box=button.getBoundingClientRect();
  const hit=document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)?.closest('button')===button;
  button.click();const active=flight.mouseFlight&&button.getAttribute('aria-pressed')==='true';button.click();
  deck.starboard.querySelector('[data-action="deckpage:weapons"]').click();const equipment=getComputedStyle(deck.starboard.querySelector('.gear')).display!=='none';
  flight.view='chase';overlayFlight();updateHUD();
  return {hit,active,equipment,restored:!ui.deck&&ui.contains(button)&&!button.closest('.deck-stage')};
 })()`);
 assert.deepEqual(deckCheck,{hit:true,active:true,equipment:true,restored:true});
 const controls=await evaluate(`(()=>{
   const btn=id=>document.querySelector('[data-mode="'+id+'"]'),pressed=id=>btn(id).getAttribute('aria-pressed')==='true';
   focusId=world.find(e=>e.kind==='gate').id;updateHUD();
   const formationDisabled=btn('wing').disabled;btn('goto').click();const engaged=pressed('goto')&&flight.auto===focusId;
   keyFlight('F2',{});btn('mouse').click();const steering=pressed('mouse');keyFlight('Space',{});
   return {formationDisabled,engaged,steering,released:pressed('manual')&&!pressed('mouse')};
 })()`);
 assert.ok(Object.values(controls).every(Boolean),'HUD modes diverged from the flight controls');
 await evaluate(`keys.add('Tab')`);await new Promise(r=>setTimeout(r,300));
 const thrustReadout=await evaluate(`updateHUD();({fuel:flight.thruster,text:document.querySelector('#thrusterval').textContent,value:document.querySelector('#thrustermeter').getAttribute('aria-valuenow'),status:document.querySelector('#speedline').textContent})`);
 assert.ok(thrustReadout.fuel<100&&thrustReadout.fuel>0);assert.equal(thrustReadout.text,Math.ceil(thrustReadout.fuel)+'%');assert.equal(Number(thrustReadout.value),Math.ceil(thrustReadout.fuel));assert.match(thrustReadout.status,/AFTERBURNER/);
 await evaluate(`keys.delete('Tab');flight.throttle=0;flight.vel=[0,0,0]`);
 const flightState=await evaluate(`({mode,width:space.width,height:space.height,webgl:!!renderer.gl})`);
 assert.equal(flightState.mode,'flight');assert.equal(flightState.width,1440);assert.equal(flightState.height,900);assert.equal(flightState.webgl,!canvasFallback);
 if(noPlanetGradients&&!canvasFallback){assert.equal(await evaluate('renderer.planetGradients'),false);assert.equal(await evaluate(`(()=>{const gl=renderer.gl,worlds=[...renderer.images].filter(([key])=>key.startsWith('art/worlds/generated/terran/')&&key.includes('/terrain'));if(!worlds.length)return false;return worlds.every(([,t])=>{gl.bindTexture(gl.TEXTURE_2D,t);return gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER)===gl.LINEAR})})()`),true);}
 await evaluate(`p.cargo['Luxury Food']=2;p.cargoAge={'Luxury Food':99.95}`);await new Promise(r=>setTimeout(r,300));
 assert.equal(await evaluate(`p.cargo['Luxury Food']`),1);
 await evaluate(`openPage('cargo');let smokeFreshness=p.cargoAge['Luxury Food']`);await new Promise(r=>setTimeout(r,150));
 assert.equal(await evaluate(`p.cargoAge['Luxury Food']===smokeFreshness&&!!document.querySelector('progress[aria-label="Cargo freshness"]')`),true);
 await evaluate(`delete p.cargo['Luxury Food'];delete p.cargoAge['Luxury Food'];back()`);
 await evaluate(`let smokeDestination=world.find(e=>e.kind==='gate'&&e.destination==='California');chart.level='local';chart.selected=smokeDestination.id;mapChoice=p.system;openPage('map');document.querySelector('[data-action^="localcourse:"]').click()`);
 assert.equal(await evaluate('!!flight.localCourse'),true);
 await evaluate(`let smokeSavedAuto=flight.auto,smokeSavedCourse=flight.localCourse,smokeSavedCamera=flight.cam;openPage('map');document.querySelector('[data-action="back"]').click();let smokeResumeState={mode,retained:flight.auto===smokeSavedAuto&&flight.localCourse===smokeSavedCourse&&flight.cam===smokeSavedCamera}`);
 assert.equal(await evaluate('smokeResumeState.mode'),'flight');assert.equal(await evaluate('smokeResumeState.retained'),true);

 await evaluate(`openPage('map');document.querySelector('[data-action="clearroute"]').click()`);assert.equal(await evaluate('flight.localCourse'),null);await evaluate('enterFlight()');
 await evaluate(`let smokeChartOrigin=flight.pos.slice();flight.pos=[23000,250,-31000];chart.level='local';openPage('map');document.querySelector('[data-action="navship"]').click()`);
 assert.ok(await evaluate(`(()=>{const r=document.querySelector('#chart').getBoundingClientRect();return dist(chartWaypointPosition(r.width/2,r.height/2,r.width,r.height),flight.pos)<.001})()`));
 await evaluate('flight.pos=smokeChartOrigin;chart.offset=[0,0]');
 await evaluate(`chart.level='local';chart.filter='all';openPage('map');document.querySelector('[data-action="waypointplace"]').click()`);
 for(let i=0;i<40;i++){if(await evaluate(`typeof document.querySelector('#chart')?.onpointerup==='function'`))break;await new Promise(r=>setTimeout(r,50));}
 assert.equal(await evaluate(`typeof document.querySelector('#chart')?.onpointerup`),'function');
 const markerPoint=await evaluate(`(()=>{const r=document.querySelector('#chart').getBoundingClientRect();return {x:r.left+r.width*.78,y:r.top+r.height*.2}})()`);
 await send('Input.dispatchMouseEvent',{type:'mousePressed',...markerPoint,button:'left',clickCount:1});
 await send('Input.dispatchMouseEvent',{type:'mouseReleased',...markerPoint,button:'left',clickCount:1});
 assert.equal(await evaluate(`world.filter(e=>e.kind==='waypoint').length`),1);
 assert.equal(await evaluate(`getE(chart.selected)?.kind`),'waypoint');
 await evaluate(`document.querySelector('[data-action^="localcourse:"]').click()`);
 assert.equal(await evaluate(`getE(flight.localCourse?.destination)?.kind`),'waypoint');
 await evaluate(`openPage('map');document.querySelector('[data-action^="waypointremove:"]').click()`);
 assert.equal(await evaluate(`world.filter(e=>e.kind==='waypoint').length`),0);
 assert.equal(await evaluate('flight.localCourse'),null);await evaluate('enterFlight()');
 await evaluate(`let smokeLane=world.find(e=>e.kind==='lane'),smokeOrigin=flight.pos.slice();
   let smokeTrader=add('traffic','Outbound courier',[900,600,900],{model:1,r:7,scale:3,vel:[0,0,30],routeDestination:world[0].id});
   let smokeTraderBefore=smokeTrader.pos.slice();transitStart(smokeLane);
   for(let frame=0;frame<30;frame++)updateFlight(1/60)`);
 assert.ok(await evaluate('dist(smokeTraderBefore,smokeTrader.pos)>1'),'Uncoupled traffic froze during player transit');
 assert.equal(await evaluate('!!transit'),true);await evaluate('manualFlight();flight.pos=smokeOrigin;flight.vel=[0,0,0];flight.throttle=0');
 if(process.argv.includes('--benchmark')){
  const benchmark=await evaluate(`(()=>{
   const originalWorld=world.slice(),results=[];
   for(const scenario of ['starting scene','12 additional nearby ships']){
    if(scenario!=='starting scene')for(let i=0;i<12;i++)makeEnemy(forwardPoint(150+Math.floor(i/4)*80,((i%4)-1.5)*65,20));
    const times=[],camera=chaseCam(.016);for(let i=0;i<65;i++){const start=performance.now();renderWorld(camera);if(i>=5)times.push(performance.now()-start)}times.sort((a,b)=>a-b);
    results.push({scenario,objects:world.length,medianMs:times[30],p95Ms:times[57]});
   }
   world=originalWorld;return {renderer:renderer.gl?'WebGL':'Canvas',width:space.width,height:space.height,results};
  })()`);console.log('CPU render submission benchmark (not displayed frame rate): '+JSON.stringify(benchmark));
 }
 const tractor=await evaluate(`(()=>{
  beamShots=[];const camera=chaseCam(.016),gl=renderer.gl;
  const before=new Uint8Array(space.width*space.height*4),after=new Uint8Array(before.length);
  const cargo=add('salvage','Smoke cargo',forwardPoint(90,40,0),{r:3,scale:2,good:'Scrap Metal'}),spare=add('salvage','Unselected cargo',forwardPoint(70,-30,0),{r:3,scale:2,good:'Water'});focusId=cargo.id;updateHUD();
  const switchNode=document.querySelector('[data-action="tractortarget"]');
  cargo.pos=V.add(cargo.pos,[1,0,0]);updateHUD();
  if(!switchNode.isConnected||switchNode!==document.querySelector('[data-action="tractortarget"]'))throw Error('Tractor switch replaced during a range update');
  switchNode.click();
  const starting=cargo.pos.slice();simTime+=.35;updateSalvageTractor(.35);
  const moving=cargo.tractor&&dist(starting,cargo.pos)>1&&!cargo.dead,targets=flight.tractorTargets;
  flight.tractorTargets=null;renderWorld(camera);if(gl)gl.readPixels(0,0,space.width,space.height,gl.RGBA,gl.UNSIGNED_BYTE,before);else before.set(renderer.ctx.getImageData(0,0,space.width,space.height).data);
  flight.tractorTargets=targets;renderWorld(camera);if(gl)gl.readPixels(0,0,space.width,space.height,gl.RGBA,gl.UNSIGNED_BYTE,after);else after.set(renderer.ctx.getImageData(0,0,space.width,space.height).data);
  let changed=0;for(let i=0;i<before.length;i+=4)if(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])>20)changed++;
  const beams=flight.tractorTargets.size;updateSalvageTractor(1);
  const result={moving,recovered:cargo.dead,sparePreserved:!spare.dead,cargo:p.cargo['Scrap Metal'],beams,changed};beamShots=[];return result;
 })()`);
 assert.equal(!!tractor.moving,true);assert.equal(tractor.recovered,true);assert.equal(tractor.sparePreserved,true);assert.equal(tractor.cargo,1);assert.ok(tractor.beams>0);assert.ok(tractor.changed>100,'Tractor effect did not change visible canvas pixels');
 await evaluate(`let smokePort=world.find(e=>e.kind==='station'),smokeArrival=add('traffic','Clearance traffic',V.add(smokePort.pos,[0,0,smokePort.r+100]),{r:6,model:0,vel:[0,0,-20],faction:'Zoners'});startNpcPortVisit(smokeArrival,smokePort);flight.pos=V.add(smokePort.pos,[0,0,-fieldRange(smokePort)+1]);maneuver('dock',smokePort)`);
 assert.equal(await evaluate('mode'),'flight');assert.equal(await evaluate('flight.dockingWait===smokePort.id'),true);
 for(let i=0;i<450;i++){if(await evaluate('mode==="station"'))break;await new Promise(r=>setTimeout(r,100));}
 assert.equal(await evaluate('mode'),'station');await evaluate(`stationPage('ships')`);
 assert.equal(await evaluate('lastPortTab'),'ships');
 if(testRecovery){
  for(const target of ['hangarRenderer','modelRenderer']){
   const result=await evaluate(`(async()=>{
    const original=${target},canvas=original.canvas,loss=original.gl.getExtension('WEBGL_lose_context');
    const event=name=>new Promise(resolve=>canvas.addEventListener(name,resolve,{once:true}));
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const before=lastRender,lost=event('webglcontextlost');
    loss.loseContext();await lost;await frame();await frame();
    const fallback=!!${target}.ctx&&${target}.showroom&&lastRender>before;
    const restored=event('webglcontextrestored');
    loss.restoreContext();await restored;await frame();await frame();
    return [fallback,${target}!==original,${target}.canvas===canvas,${target}.showroom,
      ${target}.gl.isProgram(${target}.geo),modelCanvas===modelRenderer.canvas];
   })()`);
   assert.deepEqual(result,[true,true,true,true,true,true],target);
  }
 }
 await evaluate(`openPage('saves');document.querySelector('#saveName').value='Browser smoke checkpoint';document.querySelector('[data-action="savepilot"]').click();let smokeSaveId=namedPilotSaves()[0].id,smokeSaveCredits=p.credits;p.credits+=777;document.querySelector('[data-action="loadpilot:'+smokeSaveId+'"]').click()`);
 assert.equal(await evaluate('p.credits===smokeSaveCredits'),true);assert.equal(await evaluate('recoveryPilotSave().pilot.credits===smokeSaveCredits+777'),true);
 await evaluate(`openPage('saves');document.querySelector('[data-action="deletepilot:'+smokeSaveId+'"]').click()`);assert.equal(await evaluate('namedPilotSaves().some(row=>row.id===smokeSaveId)'),false);
 await evaluate(`p=newPilot('free');spawnLocal();enterFlight();let scanContact=world.find(e=>e.kind==='traffic');scanContact.pos=V.add(flight.pos,[0,0,200]);scanContact.cargo={Water:7};focusId=scanContact.id;openPage('contacts');document.querySelector('[data-action="contactscan:'+scanContact.id+'"]').click()`);
 assert.equal(await evaluate('scanContact.scanReport.cargo.Water'),7);assert.match(await evaluate('ui.textContent'),/Scan report/);
 await evaluate(`scanContact.cargo.Water=3;document.querySelector('[data-action="contactscan:'+scanContact.id+'"]').click()`);assert.equal(await evaluate('scanContact.scanReport.cargo.Water'),3);
 await evaluate(`scanContact.pos=V.add(flight.pos,[0,0,2001+scanContact.r]);contactsPage()`);assert.equal(await evaluate(`document.querySelector('[data-action="contactscan:'+scanContact.id+'"]').disabled`),true);
 // An ordinary constructed gate launches the ship before the outgoing tunnel
 // starts. The map switches at the end of the tunnel, under the full-screen wash.
 const jump=await evaluate(`(()=>{
   p=newPilot('free');spawnLocal();enterFlight();
   const gate=world.find(e=>e.kind==='gate'&&e.destination==='Texas'&&surveyedBuiltGate(e));
   if(!gate)throw Error('Missing surveyed New York–Texas gate');
   flight.pos=builtGatePoint(gate,builtGateDockMount);transitStart(gate);
   const launch=transit?.passagePhase;
   updateTransit(transit.duration);
   const outgoing=transit?.passagePhase,epsilon=1e-6;
   updateTransit(transit.duration-epsilon);
   const frame=()=>{
     renderFlightFrame(0);
     const wash=getComputedStyle(document.querySelector('#game'),'::after');
     return {system:p.system,phase:transit?.passagePhase,tunnel:jumpPresentation()?.opacity,
       white:Math.round(255*Number(wash.opacity)),background:wash.backgroundColor,content:wash.content};
   };
   const before=frame();updateTransit(epsilon);const after=frame();
   return {launch,outgoing,before,after};
 })()`);
 assert.equal(jump.launch,'launch');assert.equal(jump.outgoing,'out');
 for(const [frame,system,phase] of [[jump.before,'New York','out'],[jump.after,'Texas','in']]){
   assert.equal(frame.system,system);assert.equal(frame.phase,phase);
   assert.equal(frame.tunnel,1);assert.equal(frame.white,255);
   assert.equal(frame.background,'rgb(255, 255, 255)');assert.equal(frame.content,'""');
 }
 if(!canvasFallback){
   assert.ok(await evaluate(`(async()=>{
    const path='art/transit-filaments.webp';Art.cache(path);await Art.images.get(path).decode();
    const gl=renderer.gl;gl.bindTexture(gl.TEXTURE_2D,renderer.tex(path));
    return gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER)===gl.LINEAR;
   })()`),'Wrapped tunnel coordinates must not select a distant mip level at the seam');
   const cold=await evaluate(`(()=>{const path='art/transit-filaments.webp',tex=renderer.tex;
    renderer.tex=function(p){return p===path?null:tex.call(this,p)};
    try{renderWorld(chaseCam(0));return {drawn:renderer.jumpDrawn,error:renderer.gl.getError()}}
    finally{renderer.tex=tex}
   })()`);
   assert.equal(cold.drawn,true,'Waiting for tunnel material changed renderers');assert.equal(cold.error,0);
 }
 const surfaceCheck=await evaluate(`(async()=>{
  const maps=['terran','ice','desert','volcanic','gas'].map(kind=>'art/planet-'+kind+'.webp');
  const local=world.find(e=>e.kind==='planet');
  if(!local)throw Error('No local procedural planet to inspect');
  const localMap=planetSurfacePath(local,p.system),materials=[...maps,localMap].map(map=>[map,orbitalMaterials[map]]);
  const paths=new Set(materials.flatMap(([map,[detail,,weather]])=>[map,detail,...(weather?[weather]:[]),...(maps.includes(map)?[map.replace('planet-','disc-')]:[])]));
  for(const path of paths)Art.cache(path);
  await Promise.all([...paths].map(path=>Art.images.get(path).decode()));
  const original=Art.opacity,scale=1150,center=[0,0,0],eye=V.mul(V.unit([-.53,.41,-.74]),scale+75);
  const camera=lookAt(eye,center),results=[];
  function gradient(){
   const w=256,h=144,x=(space.width-w)>>1,y=(space.height-h)>>1,gl=renderer.gl;
   const data=new Uint8Array(w*h*4);
   if(gl)gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
   else data.set(renderer.ctx.getImageData(x,y,w,h).data);
   let difference=0;
   for(let row=0;row<h;row++)for(let col=1;col<w;col++){const i=4*(row*w+col);for(let c=0;c<3;c++)difference+=Math.abs(data[i+c]-data[i+c-4]);}
   return difference/(h*(w-1)*3);
  }
  try{
   for(const [map] of materials){
    const energies=[];
    for(const enabled of [false,true]){
     Art.opacity=path=>path.startsWith('art/orbital-')?Number(enabled):1;
     renderer.begin(camera,'art/sky-liberty.webp','#343e51',1);
     renderer.mesh('sphere',renderer.sphere,center,scale,V.basis(),1,'#728e9c',map);
     renderer.finish();energies.push(gradient());
    }
    results.push(energies);
   }
   if(renderer.gl?.getError())throw Error('Low-orbit material GL error');
   return results;
  }finally{Art.opacity=original;}
 })()`);
 assert.equal(surfaceCheck.length,6);assert.ok(surfaceCheck.every(([base,detail])=>Number.isFinite(base)&&detail>.1));
 assert.ok(surfaceCheck.filter(([base,detail])=>detail>base*1.25).length>=3,'Low orbit lost relief: '+JSON.stringify(surfaceCheck));
 const handover=await evaluate(`(async()=>{
   const read=readStore,write=save;
   try{
     readStore=(key,fallback)=>key===slotKey('classic')?null:read(key,fallback);
     save=()=>{};
     const click=action=>ui.querySelector('[data-action="'+action+'"]').click();
     showHome();click('campaigns');click('slot:classic');
     if(!cinema?.chapter.haven)throw Error('Missing opening flight');click('skip');
     if(!cinema?.chapter.hearthArrival||p.port!=='Manhattan')throw Error('Missing medical arrival');
     updateHearthArrival(3.1,false);click('next');
     if(cinema.frames[cinema.index].speaker!=='Meridian Wire'||cinema.index!==2)throw Error('Arrival dialogue did not advance');
     click('skip');
     const [host,greeting]=hearthMeetings.bar[0];
     const audio=await fetch(VoiceBank.clips[VoiceBank.key(greeting,host)]);
     const pcm=await new OfflineAudioContext(1,1,24000).decodeAudioData(await audio.arrayBuffer());
     for(const place of ['counter','aisle','booth']){
       click('hearth:next');
       if(hearthBarVisit.place!==place)throw Error('Could not reach '+place+' from the bar door');
     }
     click('hearth:window');
     if(!p.recruitment.watchingWard)throw Error('Ward window unavailable from booth');
     click('hearth:window');click('hearth:skip');click('hearth:lonner');click('dock:outfit');
     const views=new Set(),roomLine=motorPoolVisit.line;
     for(const view of ['airframe','gun','tag','bench']){
       click('hearth:view-'+view);
       if(p.recruitment.bayView!==view||motorPoolVisit.line!==roomLine)throw Error('Lost handover during '+view);
       if(view!=='bench'&&!ui.querySelector('.hearth-inspection-readout').getClientRects().length)throw Error('Missing inspection readout');
       const glError=renderer.gl?.getError();
       if(glError)throw Error('Motor pool '+view+' WebGL error '+glError);
       views.add(renderer.cam.eye.join(','));
     }
     click('hearth:skip');click('hearth:next');click('hearth:accept');
     const docked=mode==='station'&&p.port==='Manhattan'&&!p.recruitment;
     click('launch');finishApproach();
     return {docked,mission:step().kind,mode,choice:p.hearthConcern,views:views.size,duration:pcm.duration};
   }finally{readStore=read;save=write}
 })()`);
 assert.ok(handover.docked&&handover.views===4&&handover.duration>1);
 assert.equal(handover.mode,'flight');assert.equal(handover.mission,'meet');assert.equal(handover.choice,'lonner');
 const bench=await evaluate(`(()=>{
   const write=save;
   try{
     save=()=>{};p=newPilot('classic');p.chapter=3;p.system='New York';p.port='Beckford Research Station';
     p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.labMeeting),n:0,departureRevision:2,system:p.system};
     spawnLocal();showBeckford();
     const click=id=>{
       const b=ui.querySelector('[data-action="beckford:'+id+'"]');
       if(!b||!b.getClientRects().length)throw Error('Unreachable laboratory control '+id);
       b.click();
     };
     while(p.mission.labLine!==beckfordTalk.door.length)click('next');
     const wide=renderer.cam.eye.slice();click('bench');click('lamp');click('left');renderBeckfordLab(1);
     const dark=!p.mission.labBench.observed;
     click('lamp');click('right');renderBeckfordLab(1);const near=renderer.cam.eye.slice();
     if(renderer.gl?.getError())throw Error('Optical bench WebGL error');
     click('bench');renderBeckfordLab(1);click('next');
     return {dark,observed:p.mission.labBench.observed,views:dist(wide,near),returned:dist(wide,renderer.cam.eye)<.001,line:p.mission.labLine};
   }finally{save=write}
 })()`);
 assert.ok(bench.dark&&bench.observed&&bench.views>.8&&bench.returned&&bench.line===8,'Laboratory controls '+JSON.stringify(bench));
 const press=await evaluate(`(()=>{
   const write=save;
   try{
     save=()=>{};p=newPilot('classic');p.chapter=3;p.system='Magellan';p.port='Mactan Base';p.wayfarerSurvey=1;
     p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.refugeRoom==='lantern'),n:0,departureRevision:2,system:p.system};
     spawnLocal();showOutlawRoom();
     const click=k=>ui.querySelector('[data-action="refuge:'+k+'"]').click();
     click('next');click('inspect');click('stroke');renderLanternWorkshop(.2);
     const mid=ui.querySelector('[data-action="refuge:stroke"]').disabled;
     for(let i=0;i<3;i++){
       if(i)click('stroke');
       renderLanternWorkshop(4);
     }
     const aligned=ui.querySelector('.hearth-inspection-readout').textContent.includes('aligned');
     if(renderer.gl?.getError())throw Error('Lantern seat press WebGL error');
     click('inspect');click('next');click('desk');renderLanternWorkshop(2);
     const counted=ui.querySelector('.hearth-inspection-readout').textContent.includes('5 home');
     click('desk');renderLanternWorkshop(2);
     return {mid,aligned,counted,returned:p.mission.refugeLine===2&&!p.mission.seatPress.inside&&!p.mission.seatPress.atDesk};
   }finally{save=write}
 })()`);
 assert.deepEqual(press,{mid:true,aligned:true,counted:true,returned:true});
 const tin=await evaluate(`(()=>{
   const write=save;
   try{
     save=()=>{};p=newPilot('classic');Object.assign(p,{chapter:3,system:'Leeds',port:'Leeds',greyhavenSurvey:1});
     p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.refugeRoom==='tobin'),n:0,departureRevision:2,system:p.system,greyhavenArrival:{calls:[],heard:[]}};
     const before=p.credits;spawnLocal();showOutlawRoom();
     const click=k=>ui.querySelector('[data-action="refuge:'+k+'"]').click();
     renderTobinWorkshop(5.2);click('next');click('next');click('next');click('quiet');click('next');click('next');click('tin');
     click('lift');renderTobinWorkshop(.45);const held=ui.querySelector('[data-action="refuge:lift"]').disabled;
     renderTobinWorkshop(2);click('lift');renderTobinWorkshop(2);
     const receipt=ui.querySelector('.hearth-inspection-readout').textContent.includes('25,000');
     click('tin');click('next');
     if(renderer.gl?.getError())throw Error('Greyhaven tool tin WebGL error');
     return {held,receipt,paid:p.credits-before,returned:roomDialogue('tobin')[p.mission.refugeLine]==='loan'};
   }finally{save=write}
 })()`);
 assert.deepEqual(tin,{held:true,receipt:true,paid:25000,returned:true});
 const panels=await evaluate(`(()=>{
   const write=save;
   try{
     save=()=>{};p=newPilot('classic');Object.assign(p,{chapter:4,system:'Leeds',port:'Leeds',senetPanels:'aboard'});
     p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),n:0,system:p.system,quillRevision:1,wickPassage:true};
     spawnLocal();showExpeditionRoom();const click=action=>ui.querySelector('[data-action="'+action+'"]').click();
     while(tobinHomeLines[p.mission.quillLine||0]!=='shopRack'){updateTobinHome(2.8);click('expedition:next')}
     updateTobinHome(2);const visit=p.mission.shopVisit,held=p.senetPanels==='aboard'&&!counter.view;
     const angle=visit.heading,zoom=visit.zoom;click('orbit:right');click('orbit:in');updateTobinHome(.02);
     const turned=visit.heading>angle&&visit.zoom>zoom;
     click('orbit:spin');updateTobinHome(.10);const spinning=visit.spin;
     click('expedition:receipt');updateTobinHome(1.1);const writing=visit.signature>0&&visit.signature<1;
     updateTobinHome(2);const signed=p.senetPanels==='delivered'&&visit.signature===1;
     if(renderer.gl?.getError())throw Error('Greyhaven receiving WebGL error');
     return {held,turned,spinning,writing,signed};
   }finally{save=write}
 })()`);
 assert.deepEqual(panels,{held:true,turned:true,spinning:true,writing:true,signed:true});
 // A real hit test catches regressions in the warped glass and its touch capture.
 await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});
 await evaluate(`p=newPilot('free');spawnLocal();enterFlight();world=[];flight.throttle=0;
  flight.view='cockpit';flight.mouseFlight=false;flight.auto=null;radio=null;overlayFlight();updateHUD();`);
 const consolePoint=action=>evaluate(`(()=>{
  const button=ui.querySelector(':is(.flight-console,.deck-instruments) [data-action="'+${JSON.stringify(action)}+'"]');
  const rect=button.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  const hit=document.elementFromPoint(x,y);if(hit!==button)throw Error('Missed '+button.textContent+' at '+x+','+y+' over '+(hit?.dataset.action||hit?.className||hit?.tagName));
  return {x,y};
 })()`);
 const touch=(type,touchPoints=[])=>send('Input.dispatchTouchEvent',{type,touchPoints});
 // A tap's click and the frame that answers it arrive just after the touch ends.
 const comes=async expression=>{
  for(let i=0;i<40;i++){if(await evaluate(expression))return true;await new Promise(r=>setTimeout(r,50))}
  return false;
 };
 // The console takes its new seat a moment after a view change. Tap it at rest.
 const restingPoint=async action=>{
  let last=await consolePoint(action);
  for(let i=0;i<20;i++){
   await new Promise(r=>setTimeout(r,180));const next=await consolePoint(action);
   if(Math.hypot(next.x-last.x,next.y-last.y)<1)return next;last=next;
  }
  assert.fail('Console control never came to rest: '+action);
 };
 const tapConsole=async action=>{await touch('touchStart',[await restingPoint(action)]);await touch('touchEnd')};
 const seatAt=async open=>{
  const settled=open?'flight.consoleLean>=.98':'(flight.consoleLean||0)<=.02';
  for(let i=0;i<80;i++){if(await evaluate(settled))return;await new Promise(r=>setTimeout(r,50))}
  assert.fail('Cockpit seat did not settle');
 };
 // A phone asks once how to steer. Answer it before working the console beneath.
 const steering=await evaluate(`(()=>{const button=document.querySelector('[data-action="tiltdrag"]'),r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  if(document.elementFromPoint(x,y)!==button)throw Error('Steering question is covered');return {x,y}})()`);
 await touch('touchStart',[steering]);await touch('touchEnd');
 assert.ok(await comes(`!document.querySelector('[data-action="tiltdrag"]')`),'Steering question stayed up');
 await tapConsole('deckinstrument:hull');
 // The hull instrument opens the pilot's own schematic over the flight.
 assert.ok(await comes("document.querySelector('.ship-reader')?.subject===flight"),'Hull instrument did not open the ship schematic');
 assert.ok(await evaluate("!flight.consolePage&&!mouse.fire&&!mouse.steer"));
 const readerClose=await evaluate(`(()=>{const button=document.querySelector('.ship-reader .scope-close'),r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  if(r.width<44||r.height<44)throw Error('Schematic Close is too small to tap: '+r.width+'x'+r.height);
  if(document.elementFromPoint(x,y)!==button)throw Error('Schematic Close is covered');return {x,y}})()`);
 await touch('touchStart',[readerClose]);await touch('touchEnd');
 assert.ok(await comes("!document.querySelector('.ship-reader')&&!mouse.fire&&!mouse.steer"),'Ship schematic stayed up');
 await seatAt(false);
 await tapConsole('deckinstrument:role');
 assert.equal(await evaluate('flight.consolePage'),'Helm');
 await seatAt(true);
 const boost={...await consolePoint('flighthold:Tab'),id:1},lift={...await consolePoint('flighthold:KeyI'),id:2};
 await touch('touchStart',[boost]);await touch('touchStart',[boost,lift]);
 assert.ok(await evaluate("updateFlight(1/60);flight.boost&&pilotHeld('KeyI')"));
 await touch('touchEnd',[boost]);assert.ok(await evaluate("!pilotHeld('Tab')&&pilotHeld('KeyI')"));
 await touch('touchEnd');assert.ok(await evaluate("!consoleHolds.size&&!mouse.fire&&!bolts.length"));
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 // An upright phone shows only the card that asks for landscape.
 assert.ok(await comes("!!document.elementFromPoint(195,422)?.closest('#phone-turn')"),'Upright phone is missing its turn card');
 await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});
 assert.ok(await comes("!document.getElementById('phone-turn').open"),'Turn card stayed up in landscape');
 await evaluate('renderWorld(flightCamera(1/60));overlayFlight();updateHUD()');
 await tapConsole('console:Mounts');await tapConsole('flightcmd:bank/0');
 assert.ok(await comes("!weaponEnabled('0')"));
 await tapConsole('flighthold:mount/0');
 assert.ok(await evaluate(`for(let i=0;i<30;i++){simTime+=1/60;updateFlight(1/60)};flight.mountFired?.['0']!=null`));
 await tapConsole('console:Ship');await tapConsole('flightcmd:F5');
 assert.ok(await evaluate("overlayFlight();flight.view==='chase'&&ui.querySelector('.external-instruments>.flight-console')?.getBoundingClientRect().height>0"));
 await tapConsole('console:Nav');assert.ok(await comes("flight.consolePage==='Nav'"));
 // The sailing clock belongs on center glass, clear of the port instrument.
 await evaluate(`p.mission={source:'job',step:2,n:0,system:p.system,def:{title:'Priority courier',reward:2750,steps:courierSteps(1,p.system,'Newark Station',p.system,'Newark Station','portrait')}};
  Object.assign(courierState(),{remaining:45,aboard:true});flight.view='cockpit';flight.consolePage=null;flight.consoleLean=0;radio=null;showHUD();overlayFlight();updateHUD();`);
 const clockPoint=await evaluate(`(()=>{
  const button=ui.querySelector('.deck-center>.courier-clock'),box=button.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2;
  if(document.elementFromPoint(x,y)!==button)throw Error('Sailing switch outside the visible cockpit');
  return {x,y};
 })()`);
 await touch('touchStart',[clockPoint]);await touch('touchEnd');
 assert.ok(await evaluate("!!ui.querySelector('.courier-waybill')&&!mouse.fire&&!mouse.steer"));
 assert.deepEqual(exceptions,[]);
 console.log('Chrome '+(canvasFallback?'Canvas':'WebGL')+' smoke passed: parsed CSS, full viewport, waypoint placement/course/removal, traffic during transit, visible tractor recovery, timed docking, low-orbit surfaces, ship dealer, voiced recruitment and first launch, mobile multi-touch, the upright turn card, mount triggers and chase controls, no uncaught exceptions.');
}finally{await fetch(endpoint+'/json/close/'+page.id);ws.close();}
